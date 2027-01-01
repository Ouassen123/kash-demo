'use client';

import { Camera, CircleDot, FileText, Mic, Square } from 'lucide-react';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import type { ForwardedRef } from 'react';
import { createFaceDetector } from '@/lib/face-detection';
import type { FaceDetectorAdapter } from '@/lib/face-detection';

export interface WebcamAudioRecorderProps {
  onCaptureComplete: (audioBase64: string, videoFramesBase64: string[], transcript: string) => void;
  onTranscriptChange?: (transcript: string) => void;
  onRecordingStateChange?: (isRecording: boolean) => void;
  onFaceDetectionChange?: (status: FaceTrackingStatus) => void;
  onVoiceActivity?: (level: number) => void;
  onSpeechSupportChange?: (supported: boolean) => void;
  snapshotIntervalMs?: number;
  className?: string;
  title?: string;
}

export interface WebcamAudioRecorderHandle {
  stopRecording: () => void;
  resetTranscript: () => void;
}

export type FaceTrackingStatus = 'searching' | 'detected' | 'moving' | 'missing' | 'unsupported';

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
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
  onVoiceActivity,
  onSpeechSupportChange,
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
  const faceDetectorRef = useRef<FaceDetectorAdapter | null>(null);
  const faceDetectorInitRef = useRef(false);
  const lastFaceCenterRef = useRef<{ x: number; y: number } | null>(null);
  const elapsedTimerRef = useRef<number | null>(null);
  const snapshotTimerRef = useRef<number | null>(null);
  const audioLevelTimerRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const emitResultRef = useRef(false);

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
    if (audioLevelTimerRef.current !== null) {
      window.clearInterval(audioLevelTimerRef.current);
      audioLevelTimerRef.current = null;
    }
    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => undefined);
      audioContextRef.current = null;
    }
  }, []);

  const detectFacePresence = useCallback(async () => {
    const video = videoRef.current;
    if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || video.videoWidth === 0 || video.videoHeight === 0) {
      return;
    }

    if (!faceDetectorRef.current && !faceDetectorInitRef.current) {
      faceDetectorInitRef.current = true;
      faceDetectorRef.current = await createFaceDetector();
      if (!faceDetectorRef.current) {
        syncFaceTrackingStatus('unsupported');
        return;
      }
    }

    const detector = faceDetectorRef.current;
    if (!detector) {
      syncFaceTrackingStatus('unsupported');
      return;
    }

    try {
      const hit = await detector.detect(video);
      if (!hit.found) {
        lastFaceCenterRef.current = null;
        syncFaceTrackingStatus('missing');
        return;
      }

      if (hit.cx === undefined || hit.cy === undefined) {
        syncFaceTrackingStatus('detected');
        return;
      }

      const currentCenter = { x: hit.cx, y: hit.cy };

      const previousCenter = lastFaceCenterRef.current;
      lastFaceCenterRef.current = currentCenter;

      if (!previousCenter) {
        syncFaceTrackingStatus('detected');
        return;
      }

      const delta = Math.hypot(currentCenter.x - previousCenter.x, currentCenter.y - previousCenter.y);
      syncFaceTrackingStatus(delta > 0.045 ? 'moving' : 'detected');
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
    currentTranscriptRef.current = '';
    lastFaceCenterRef.current = null;
    setLiveTranscript('');
    onTranscriptChange?.('');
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
    onCaptureComplete(audioBase64, frames, transcript);
  }, [clearTimers, detachStream, onCaptureComplete, onTranscriptChange]);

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

      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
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

      const AudioContextCtor = window.AudioContext
        ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioContextCtor && onVoiceActivity) {
        try {
          const audioContext = new AudioContextCtor();
          audioContextRef.current = audioContext;
          const source = audioContext.createMediaStreamSource(stream);
          const analyser = audioContext.createAnalyser();
          analyser.fftSize = 512;
          source.connect(analyser);
          const timeData = new Uint8Array(analyser.fftSize);
          audioLevelTimerRef.current = window.setInterval(() => {
            analyser.getByteTimeDomainData(timeData);
            let sum = 0;
            for (let i = 0; i < timeData.length; i += 1) {
              const v = (timeData[i] - 128) / 128;
              sum += v * v;
            }
            onVoiceActivity(Math.sqrt(sum / timeData.length));
          }, 150);
        } catch {
          // Level metering is best-effort; recording continues without it.
        }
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
      onSpeechSupportChange?.(Boolean(recognition));
      recognitionStopRequestedRef.current = false;
      transcriptRef.current = '';
      resetTranscript();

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
          Array.from(event.results).forEach((result) => {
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
      resetTranscript();
      setCapturedFrameCount(0);
      syncRecordingState(false);
      syncFaceTrackingStatus('searching');
      setElapsedSeconds(0);
      setError(captureError instanceof Error ? captureError.message : 'Impossible de démarrer l’entretien');
    } finally {
      setIsInitializing(false);
    }
  }, [captureFrame, clearTimers, detectFacePresence, detachStream, finalizeCapture, isInitializing, isRecording, onSpeechSupportChange, onTranscriptChange, onVoiceActivity, resetTranscript, snapshotIntervalMs, syncFaceTrackingStatus, syncRecordingState, syncTranscript]);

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

  return (
    <section className={`rounded-3xl border border-white/10 bg-slate-950/80 p-6 text-white shadow-2xl shadow-cyan-950/20 backdrop-blur ${className ?? ''}`}>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-4 lg:max-w-2xl">
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-[0.35em] text-cyan-200/70">Habits Phase 6</p>
            <h2 className="text-2xl font-semibold text-white">{title}</h2>
            <p className="max-w-2xl text-sm leading-6 text-slate-300">
              Parle à voix haute, puis arrête l’enregistrement pour valider automatiquement la réponse. La caméra reste active afin de capturer des signaux d’attention.
            </p>
          </div>

          <div className="overflow-hidden rounded-2xl border border-white/10 bg-black/30">
            <div className="relative aspect-video bg-slate-900">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="h-full w-full object-cover"
              />

              {!isRecording && !isInitializing && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/65 text-center">
                  <Camera className="h-10 w-10 text-cyan-300" />
                  <p className="text-sm text-slate-200">Prêt à démarrer l’entretien</p>
                  <p className="text-xs text-slate-400">Clique sur &quot;Démarrer l’entretien&quot; pour demander l’accès caméra et micro.</p>
                </div>
              )}

              {isRecording && (
                <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-rose-400/30 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-100">
                  <span className="inline-flex h-2.5 w-2.5 animate-pulse rounded-full bg-rose-400" />
                  <CircleDot className="h-3.5 w-3.5" />
                  REC
                </div>
              )}

              <div className="absolute right-4 top-4 rounded-full border border-white/10 bg-black/50 px-3 py-1 text-xs text-slate-100 backdrop-blur">
                Visage : {faceTrackingStatus === 'detected' ? 'détecté' : faceTrackingStatus === 'moving' ? 'en mouvement' : faceTrackingStatus === 'missing' ? 'absent' : faceTrackingStatus === 'unsupported' ? 'analyse serveur' : 'recherche...'}
              </div>

              <div className="absolute bottom-4 left-4 rounded-full border border-white/10 bg-black/50 px-3 py-1 text-xs text-slate-100 backdrop-blur">
                {formattedTime}
              </div>

              <div className="absolute bottom-4 right-4 rounded-full border border-white/10 bg-black/50 px-3 py-1 text-xs text-slate-100 backdrop-blur">
                {capturedFrameCount} frame{capturedFrameCount > 1 ? 's' : ''}
              </div>
            </div>
          </div>

          <canvas ref={canvasRef} aria-hidden="true" className="hidden" />

          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300">
            <p className="flex items-center gap-2 font-medium text-slate-100">
              <FileText className="h-4 w-4 text-cyan-300" />
              Transcription vocale
            </p>
            <p className="mt-1 leading-5 text-slate-300">
              {liveTranscript || 'La transcription de ta réponse apparaîtra ici pendant que tu parles.'}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300">
            <p className="flex items-center gap-2 font-medium text-slate-100">
              <Camera className="h-4 w-4 text-cyan-300" />
              Visage en direct
            </p>
            <p className="mt-1 leading-5 text-slate-300">
              {faceTrackingStatus === 'detected' && 'Visage détecté en temps réel.'}
              {faceTrackingStatus === 'moving' && 'Visage détecté avec mouvement.'}
              {faceTrackingStatus === 'missing' && 'Aucun visage détecté sur les dernières frames.'}
              {faceTrackingStatus === 'unsupported' && 'Caméra active — les frames sont analysées côté serveur.'}
              {faceTrackingStatus === 'searching' && 'Recherche du visage en cours...'}
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-sm text-rose-100">
              {error}
            </div>
          )}
        </div>

        <div className="flex w-full flex-col gap-4 lg:max-w-sm">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Mic className="h-4 w-4 text-cyan-300" />
              Enregistrement vocal + surveillance
            </div>

            <ul className="space-y-2 text-sm text-slate-300">
              <li>• Réponse vocale transcrite automatiquement</li>
              <li>• Audio enregistré via <span className="font-medium text-slate-100">MediaRecorder</span></li>
              <li>• Snapshots vidéo capturés toutes les {snapshotIntervalMs < 1000 ? `${snapshotIntervalMs} ms` : `${Math.round(snapshotIntervalMs / 1000)} s`}</li>
              <li>• Détection faciale live si le navigateur le supporte</li>
              <li>• Détection des changements d’onglet/focus côté navigateur</li>
            </ul>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
            <button
              type="button"
              onClick={isRecording ? stopRecording : startRecording}
              disabled={isInitializing}
              className={`inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                isRecording
                  ? 'bg-rose-500 text-white hover:bg-rose-400'
                  : 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
              } disabled:cursor-not-allowed disabled:opacity-60`}
            >
              {isRecording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              {isRecording ? 'Arrêter' : isInitializing ? 'Activation...' : 'Démarrer l’entretien'}
            </button>

            <div className="rounded-xl border border-white/10 bg-slate-950/40 p-3 text-xs text-slate-300">
              <p className="font-medium text-slate-100">Conseil</p>
              <p className="mt-1 leading-5">
                Parle naturellement face à la caméra. Ce composant renvoie un <span className="font-medium text-slate-100">audioBase64</span>, une transcription et des frames vidéo à l’API Habits.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export const WebcamAudioRecorder = forwardRef<WebcamAudioRecorderHandle, WebcamAudioRecorderProps>(WebcamAudioRecorderBase);
