'use client';

import { Camera, Mic, Square } from 'lucide-react';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import type { ForwardedRef } from 'react';

import { mediaConstraints, mediaErrorMessage } from '@/lib/media';
import type { MediaChoice } from '@/lib/media';

export interface WebcamAudioRecorderProps {
  onCaptureComplete: (audioBase64: string, videoFramesBase64: string[], transcript: string) => void;
  onTranscriptChange?: (transcript: string) => void;
  onRecordingStateChange?: (isRecording: boolean) => void;
  onFaceDetectionChange?: (status: FaceTrackingStatus) => void;
  snapshotIntervalMs?: number;
  className?: string;
  title?: string;
  /** Appareils choisis pendant l'essai caméra. */
  devices?: MediaChoice;
}

export interface WebcamAudioRecorderHandle {
  stopRecording: () => void;
  resetTranscript: () => void;
  /** Vrai tant qu'un enregistrement n'a pas encore été remis via `onCaptureComplete`. */
  hasPendingCapture: () => boolean;
}

export type FaceTrackingStatus = 'searching' | 'detected' | 'moving' | 'missing' | 'unsupported';

type FaceDetectorLike = {
  detect: (input: HTMLVideoElement) => Promise<Array<{ boundingBox?: DOMRectReadOnly }>>;
};

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { resultIndex: number; results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

const DEFAULT_SNAPSHOT_INTERVAL_MS = 500;

function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

function pickSupportedAudioMimeType(): string {
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
  if (typeof MediaRecorder === 'undefined') return '';
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? '';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error('Impossible de lire le blob audio'));
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Résultat de lecture invalide'));
        return;
      }
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.readAsDataURL(blob);
  });
}

function WebcamAudioRecorderBase({
  onCaptureComplete,
  snapshotIntervalMs = DEFAULT_SNAPSHOT_INTERVAL_MS,
  className,
  title = 'Entretien webcam & audio',
  onTranscriptChange,
  onRecordingStateChange,
  onFaceDetectionChange,
  devices,
}: WebcamAudioRecorderProps, ref: ForwardedRef<WebcamAudioRecorderHandle>) {
  const [isInitializing, setIsInitializing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [capturedFrameCount, setCapturedFrameCount] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [faceTrackingStatus, setFaceTrackingStatus] = useState<FaceTrackingStatus>('searching');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const speechRecognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const recognitionStopRequestedRef = useRef(false);
  const isRecordingRef = useRef(false);
  const audioMimeTypeRef = useRef<string>('');
  const audioChunksRef = useRef<Blob[]>([]);
  const videoFramesRef = useRef<string[]>([]);
  const transcriptRef = useRef('');
  const currentTranscriptRef = useRef('');
  const faceDetectorRef = useRef<FaceDetectorLike | null>(null);
  const lastFaceCenterRef = useRef<{ x: number; y: number } | null>(null);
  const elapsedTimerRef = useRef<number | null>(null);
  const snapshotTimerRef = useRef<number | null>(null);
  const emitResultRef = useRef(false);
  // `recorder.onstop` est posé au démarrage : sans cette référence, il appellerait la version de l'époque.
  const onCaptureCompleteRef = useRef(onCaptureComplete);
  useEffect(() => {
    onCaptureCompleteRef.current = onCaptureComplete;
  }, [onCaptureComplete]);

  const formattedTime = useMemo(() => formatDuration(elapsedSeconds), [elapsedSeconds]);

  const syncTranscript = useCallback((nextTranscript: string) => {
    currentTranscriptRef.current = nextTranscript;
    setLiveTranscript(nextTranscript);
    onTranscriptChange?.(nextTranscript);
  }, [onTranscriptChange]);

  const syncRecordingState = useCallback((nextIsRecording: boolean) => {
    setIsRecording(nextIsRecording);
    isRecordingRef.current = nextIsRecording;
    onRecordingStateChange?.(nextIsRecording);
  }, [onRecordingStateChange]);

  const syncFaceTrackingStatus = useCallback((nextStatus: FaceTrackingStatus) => {
    setFaceTrackingStatus(nextStatus);
    if (nextStatus === 'unsupported') {
      faceDetectorRef.current = null;
    }
    onFaceDetectionChange?.(nextStatus);
  }, [onFaceDetectionChange]);

  const resetTranscript = useCallback(() => {
    syncTranscript('');
  }, [syncTranscript]);

  const clearTimers = useCallback(() => {
    if (elapsedTimerRef.current !== null) {
      window.clearInterval(elapsedTimerRef.current);
      elapsedTimerRef.current = null;
    }
    if (snapshotTimerRef.current !== null) {
      window.clearInterval(snapshotTimerRef.current);
      snapshotTimerRef.current = null;
    }
  }, []);

  const detectFacePresence = useCallback(async () => {
    const video = videoRef.current;
    if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || video.videoWidth === 0 || video.videoHeight === 0) {
      return;
    }

    if (!faceDetectorRef.current) {
      const FaceDetectorCtor = (window as typeof window & { FaceDetector?: new () => FaceDetectorLike }).FaceDetector;
      if (!FaceDetectorCtor) {
        syncFaceTrackingStatus('unsupported');
        return;
      }
      try {
        faceDetectorRef.current = new FaceDetectorCtor();
      } catch {
        syncFaceTrackingStatus('unsupported');
        return;
      }
    }

    try {
      const faces = await faceDetectorRef.current.detect(video);
      if (!faces.length) {
        lastFaceCenterRef.current = null;
        syncFaceTrackingStatus('missing');
        return;
      }

      const box = faces[0]?.boundingBox;
      if (!box) {
        syncFaceTrackingStatus('detected');
        return;
      }

      const currentCenter = {
        x: box.x + box.width / 2,
        y: box.y + box.height / 2,
      };

      const previousCenter = lastFaceCenterRef.current;
      lastFaceCenterRef.current = currentCenter;

      if (!previousCenter) {
        syncFaceTrackingStatus('detected');
        return;
      }

      const delta = Math.hypot(currentCenter.x - previousCenter.x, currentCenter.y - previousCenter.y);
      syncFaceTrackingStatus(delta > 14 ? 'moving' : 'detected');
    } catch {
      // If the detector fails on a specific frame, keep the last known state.
    }
  }, [syncFaceTrackingStatus]);

  const detachStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const captureFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || video.videoWidth === 0 || video.videoHeight === 0) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    if (!context) return;

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    const base64 = dataUrl.includes(',') ? dataUrl.split(',', 2)[1] : dataUrl;
    if (base64) {
      videoFramesRef.current.push(base64);
      setCapturedFrameCount(videoFramesRef.current.length);
    }
  }, []);

  const finalizeCapture = useCallback(async () => {
    const chunks = audioChunksRef.current.slice();
    const frames = videoFramesRef.current.slice();
    const transcript = transcriptRef.current.trim();
    const mimeType = audioMimeTypeRef.current || pickSupportedAudioMimeType() || 'audio/webm';

    audioChunksRef.current = [];
    videoFramesRef.current = [];
    transcriptRef.current = '';
    lastFaceCenterRef.current = null;
    setCapturedFrameCount(0);
    setElapsedSeconds(0);
    clearTimers();
    detachStream();

    if (!emitResultRef.current) {
      emitResultRef.current = false;
      recorderRef.current = null;
      audioMimeTypeRef.current = '';
      return;
    }

    emitResultRef.current = false;
    recorderRef.current = null;
    audioMimeTypeRef.current = '';
    const audioBlob = new Blob(chunks, { type: mimeType });
    const audioBase64 = await blobToBase64(audioBlob);
    onCaptureCompleteRef.current(audioBase64, frames, transcript);
  }, [clearTimers, detachStream]);

  const stopRecording = useCallback(() => {
    if (!isRecording) return;

    syncRecordingState(false);
    clearTimers();

    const recognition = speechRecognitionRef.current;
    if (recognition) {
      recognitionStopRequestedRef.current = true;
      try {
        recognition.stop();
      } catch {
        // Ignore recognition teardown errors.
      }
    }

    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        if (!recognition) {
          recorder.stop();
        } else {
          // La reconnaissance vocale a pu déjà s'arrêter (réseau, accès refusé) : `onend` ne viendrait jamais.
          window.setTimeout(() => {
            if (recorder.state !== 'inactive') recorder.stop();
          }, 1500);
        }
      } catch (err) {
        emitResultRef.current = false;
        detachStream();
        setError(err instanceof Error ? err.message : 'Impossible d’arrêter l’enregistrement');
      }
      return;
    }

    emitResultRef.current = false;
    detachStream();
  }, [clearTimers, detachStream, isRecording, syncRecordingState]);

  useImperativeHandle(ref, () => ({
    stopRecording,
    resetTranscript,
    hasPendingCapture: () => recorderRef.current !== null,
  }));

  const startRecording = useCallback(async () => {
    if (isRecording || isInitializing) return;

    setError(null);
    setIsInitializing(true);

    try {
      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        throw new Error('La capture média n’est pas supportée par ce navigateur.');
      }

      if (typeof MediaRecorder === 'undefined') {
        throw new Error('MediaRecorder n’est pas disponible dans ce navigateur.');
      }

      const stream = await navigator.mediaDevices.getUserMedia(mediaConstraints(devices));
      streamRef.current = stream;

      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play().catch(() => undefined);
      }

      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) {
        throw new Error('Aucun micro n’a été détecté.');
      }

      const audioOnlyStream = new MediaStream(audioTracks);
      const mimeType = pickSupportedAudioMimeType();
      const recorder = mimeType ? new MediaRecorder(audioOnlyStream, { mimeType }) : new MediaRecorder(audioOnlyStream);
      audioMimeTypeRef.current = recorder.mimeType || mimeType || 'audio/webm';

      const SpeechRecognitionCtor = (window as typeof window & {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      }).SpeechRecognition ?? (window as typeof window & {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      }).webkitSpeechRecognition;

      const recognition = SpeechRecognitionCtor ? new SpeechRecognitionCtor() : null;
      speechRecognitionRef.current = recognition;
      recognitionStopRequestedRef.current = false;
      transcriptRef.current = '';

      audioChunksRef.current = [];
      videoFramesRef.current = [];
      setCapturedFrameCount(0);
      setElapsedSeconds(0);

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      recorder.onstop = () => {
        void finalizeCapture().catch((captureError) => {
          setError(captureError instanceof Error ? captureError.message : 'Échec de finalisation de l’entretien');
        });
      };
      recorder.onerror = () => {
        setError('Une erreur est survenue pendant l’enregistrement audio.');
      };

      recorderRef.current = recorder;
      emitResultRef.current = true;
      recorder.start();

      syncFaceTrackingStatus('searching');

      if (recognition) {
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'fr-FR';
        recognition.onresult = (event) => {
          let finalTranscript = '';
          let interimTranscript = '';
          // `results` contient toute la session : sans `resultIndex`, chaque phrase serait recomptée.
          Array.from(event.results).slice(event.resultIndex).forEach((result) => {
            const transcript = result[0]?.transcript ?? '';
            if (result.isFinal) {
              finalTranscript += `${transcript} `;
            } else {
              interimTranscript += `${transcript} `;
            }
          });
          const nextSessionTranscript = `${transcriptRef.current} ${finalTranscript}`.trim();
          const nextQuestionTranscript = `${currentTranscriptRef.current} ${finalTranscript}`.trim();
          const displayTranscript = `${nextQuestionTranscript} ${interimTranscript}`.trim();
          transcriptRef.current = nextSessionTranscript;
          currentTranscriptRef.current = nextQuestionTranscript;
          setLiveTranscript(displayTranscript);
          onTranscriptChange?.(displayTranscript);
        };
        recognition.onerror = (event) => {
          if (event.error === 'no-speech') {
            return;
          }
          setError(event.error ? `Reconnaissance vocale: ${event.error}` : 'Erreur de reconnaissance vocale');
        };
        recognition.onend = () => {
          if (recognitionStopRequestedRef.current) {
            const currentRecorder = recorderRef.current;
            if (currentRecorder && currentRecorder.state !== 'inactive') {
              try {
                currentRecorder.stop();
              } catch {
                // Ignore teardown errors.
              }
            }
          } else if (isRecordingRef.current) {
            window.setTimeout(() => {
              const currentRecognition = speechRecognitionRef.current;
              if (!currentRecognition || recognitionStopRequestedRef.current || !isRecordingRef.current) return;
              try {
                currentRecognition.start();
              } catch {
                // Ignore restart errors; browser may already be processing audio.
              }
            }, 200);
          }
        };
        recognition.start();
      } else {
        setError('La reconnaissance vocale native n’est pas disponible dans ce navigateur. Utilise Chrome ou Edge, ou une transcription serveur pour Firefox.');
      }

      syncRecordingState(true);

      elapsedTimerRef.current = window.setInterval(() => {
        setElapsedSeconds((current) => current + 1);
      }, 1000);
      captureFrame();
      void detectFacePresence();
      snapshotTimerRef.current = window.setInterval(() => {
        captureFrame();
        void detectFacePresence();
      }, snapshotIntervalMs);
    } catch (captureError) {
      clearTimers();
      detachStream();
      recorderRef.current = null;
      speechRecognitionRef.current = null;
      audioMimeTypeRef.current = '';
      audioChunksRef.current = [];
      videoFramesRef.current = [];
      transcriptRef.current = '';
      lastFaceCenterRef.current = null;
      setCapturedFrameCount(0);
      syncRecordingState(false);
      syncFaceTrackingStatus('searching');
      setElapsedSeconds(0);
      setError(mediaErrorMessage(captureError));
    } finally {
      setIsInitializing(false);
    }
  }, [captureFrame, clearTimers, detectFacePresence, detachStream, devices, finalizeCapture, isInitializing, isRecording, onTranscriptChange, snapshotIntervalMs, syncFaceTrackingStatus, syncRecordingState]);

  useEffect(() => {
    return () => {
      emitResultRef.current = false;
      clearTimers();
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // Ignore teardown errors.
        }
      }
      const recognition = speechRecognitionRef.current;
      if (recognition) {
        recognitionStopRequestedRef.current = true;
        try {
          recognition.stop();
        } catch {
          // Ignore teardown errors.
        }
      }
      detachStream();
    };
  }, [clearTimers, detachStream]);

  const faceLabel = {
    detected: 'Visage détecté',
    moving: 'Visage en mouvement',
    missing: 'Visage absent',
    unsupported: 'Détection indisponible',
    searching: 'Recherche du visage',
  }[faceTrackingStatus];

  return (
    <section aria-label={title} className={className}>
      <div className="relative aspect-video overflow-hidden rounded-lg bg-ink">
        <video ref={videoRef} autoPlay muted playsInline className="h-full w-full object-cover" />
        {!isRecording && !isInitializing && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center text-white">
            <Camera className="h-9 w-9" aria-hidden />
            <p>{devices ? 'Lis la question, puis démarre quand tu es prêt.' : 'Ton navigateur va demander l’accès à la caméra et au micro.'}</p>
          </div>
        )}
        {isRecording && (
          <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2 text-sm font-medium text-white">
            <span className="flex items-center gap-2 rounded-md bg-ink/85 px-2.5 py-1 tabular-nums">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" aria-hidden />
              <span className="sr-only">Enregistrement en cours</span>
              {formattedTime}
            </span>
            <span className="rounded-md bg-ink/85 px-2.5 py-1">{faceLabel}</span>
          </div>
        )}
      </div>
      <canvas ref={canvasRef} aria-hidden="true" className="hidden" />

      <button
        type="button"
        onClick={isRecording ? stopRecording : startRecording}
        disabled={isInitializing}
        className={`${isRecording ? 'btn-secondary' : 'btn-primary'} mt-4 w-full sm:w-auto`}
      >
        {isRecording ? <Square size={16} aria-hidden /> : <Mic size={16} aria-hidden />}
        {isRecording ? 'Mettre en pause' : isInitializing ? 'Activation…' : 'Démarrer l’entretien'}
      </button>
      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-danger-tint px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
    </section>
  );
}

export const WebcamAudioRecorder = forwardRef<WebcamAudioRecorderHandle, WebcamAudioRecorderProps>(WebcamAudioRecorderBase);
