'use client';

import { Camera, Check, Mic } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { mediaConstraints, mediaErrorMessage } from '@/lib/media';
import type { MediaChoice } from '@/lib/media';

/** Niveau sonore (0 à 1) à partir duquel on considère que le candidat a parlé. */
const VOICE_LEVEL = 0.12;

type Status = 'idle' | 'starting' | 'ready';

/**
 * Essai de la caméra et du micro avant l'entretien.
 * Rien n'est enregistré ni envoyé : l'image et le son restent dans la page.
 */
export function CameraCheck({ onReady }: { onReady: (choice: MediaChoice) => void }) {
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string | null>(null);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [microphones, setMicrophones] = useState<MediaDeviceInfo[]>([]);
  const [choice, setChoice] = useState<MediaChoice>({});
  const [voiceHeard, setVoiceHeard] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const levelRef = useRef<HTMLDivElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const frameRef = useRef(0);
  // Une demande plus récente (ou la fermeture) annule celles encore en attente.
  const requestRef = useRef(0);

  const release = useCallback(() => {
    requestRef.current += 1;
    cancelAnimationFrame(frameRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    void audioContextRef.current?.close().catch(() => undefined);
    audioContextRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  useEffect(() => release, [release]);

  const watchLevel = useCallback((stream: MediaStream) => {
    const context = new AudioContext();
    audioContextRef.current = context;
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);

    const tick = () => {
      analyser.getByteTimeDomainData(samples);
      let sum = 0;
      samples.forEach((sample) => {
        sum += ((sample - 128) / 128) ** 2;
      });
      const level = Math.min(1, Math.sqrt(sum / samples.length) * 4);
      // Écrit directement dans la page : pas de rendu React à chaque image.
      if (levelRef.current) levelRef.current.style.transform = `scaleX(${level})`;
      if (level > VOICE_LEVEL) setVoiceHeard(true);
      frameRef.current = requestAnimationFrame(tick);
    };
    tick();
  }, []);

  const start = useCallback(
    async (nextChoice: MediaChoice) => {
      release();
      const request = requestRef.current;
      setError(null);
      setVoiceHeard(false);
      setStatus('starting');
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Ce navigateur ne donne pas accès à la caméra ici. Ouvre le site en https avec Chrome ou Edge.');
        }
        const stream = await navigator.mediaDevices.getUserMedia(mediaConstraints(nextChoice));
        if (request !== requestRef.current) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        stream.getTracks().forEach((track) => {
          track.addEventListener('ended', () => {
            if (streamRef.current !== stream) return;
            release();
            setStatus('idle');
            setError('La caméra ou le micro s’est déconnecté. Rebranche l’appareil, puis réessaie.');
          });
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        // Le nom des appareils n'est lisible qu'une fois l'accès autorisé.
        const devices = await navigator.mediaDevices.enumerateDevices();
        if (request !== requestRef.current) return;
        setCameras(devices.filter((device) => device.kind === 'videoinput' && device.deviceId));
        setMicrophones(devices.filter((device) => device.kind === 'audioinput' && device.deviceId));
        setChoice({
          cameraId: stream.getVideoTracks()[0]?.getSettings().deviceId,
          microphoneId: stream.getAudioTracks()[0]?.getSettings().deviceId,
        });
        watchLevel(stream);
        setStatus('ready');
      } catch (startError) {
        if (request !== requestRef.current) return;
        release();
        setStatus('idle');
        setError(mediaErrorMessage(startError));
      }
    },
    [release, watchLevel]
  );

  const finish = () => {
    release();
    onReady(choice);
  };

  const ready = status === 'ready';

  return (
    <section aria-labelledby="camera-check-title" className="space-y-5">
      <div>
        <h3 id="camera-check-title" className="font-display text-xl font-semibold leading-snug">
          Vérifie ta caméra et ton micro
        </h3>
        <p className="mt-1 text-ink-soft">Cet essai n’est ni enregistré ni envoyé.</p>
      </div>

      <div className="relative aspect-video overflow-hidden rounded-lg bg-ink">
        {/* Effet miroir : le candidat se voit comme dans une glace. */}
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          aria-label="Aperçu de ta caméra"
          className="h-full w-full -scale-x-100 object-cover"
        />
        {!ready && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center text-white">
            <Camera className="h-9 w-9" aria-hidden />
            <p>{status === 'starting' ? 'Accepte la demande de ton navigateur.' : 'Ton image apparaîtra ici.'}</p>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-danger-tint px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}

      {ready && (
        <>
          <div>
            <p role="status" className={`flex items-center gap-2 font-medium ${voiceHeard ? 'text-positive' : ''}`}>
              {voiceHeard ? <Check size={18} aria-hidden /> : <Mic size={18} aria-hidden />}
              {voiceHeard ? 'Ton micro fonctionne' : 'Dis quelques mots : la barre doit bouger'}
            </p>
            <div className="meter mt-2" aria-hidden>
              <div ref={levelRef} className="h-full origin-left rounded-full bg-positive" style={{ transform: 'scaleX(0)' }} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <DeviceSelect
              id="camera-device"
              label="Caméra"
              devices={cameras}
              value={choice.cameraId}
              onChange={(cameraId) => void start({ ...choice, cameraId })}
            />
            <DeviceSelect
              id="microphone-device"
              label="Micro"
              devices={microphones}
              value={choice.microphoneId}
              onChange={(microphoneId) => void start({ ...choice, microphoneId })}
            />
          </div>
        </>
      )}

      {ready ? (
        <button type="button" onClick={finish} className="btn-primary w-full sm:w-auto">
          Passer aux questions
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void start(choice)}
          disabled={status === 'starting'}
          className="btn-primary w-full sm:w-auto"
        >
          <Camera size={16} aria-hidden />
          {status === 'starting' ? 'Activation…' : error ? 'Réessayer' : 'Activer ma caméra'}
        </button>
      )}
    </section>
  );
}

function DeviceSelect({
  id,
  label,
  devices,
  value,
  onChange,
}: {
  id: string;
  label: string;
  devices: MediaDeviceInfo[];
  value?: string;
  onChange: (deviceId: string) => void;
}) {
  // Un seul appareil : rien à choisir.
  if (devices.length < 2) return null;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      <select id={id} value={value ?? ''} onChange={(event) => onChange(event.target.value)} className="field mt-2 w-full">
        {devices.map((device, index) => (
          <option key={device.deviceId} value={device.deviceId}>
            {device.label || `${label} ${index + 1}`}
          </option>
        ))}
      </select>
    </div>
  );
}
