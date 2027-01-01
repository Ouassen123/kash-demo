'use client';

import { useEffect, useRef, useState } from 'react';
import { createFaceDetector } from '@/lib/face-detection';

type FaceStatus = 'detected' | 'missing' | 'unsupported' | 'searching';

/**
 * Lightweight camera monitor used during the written tests (K/A/S).
 * Opens the webcam once for the whole journey, shows a live preview,
 * and reports face presence plus browser focus events. It does not record.
 * Face detection uses the native FaceDetector API when available and falls
 * back to MediaPipe (CDN) on Firefox/Safari.
 */
export function CameraMonitor() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [faceStatus, setFaceStatus] = useState<FaceStatus>('searching');
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [focusLost, setFocusLost] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let detector: Awaited<ReturnType<typeof createFaceDetector>> = null;
    let interval: ReturnType<typeof setInterval> | null = null;

    async function start() {
      try {
        const media = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        if (cancelled) {
          media.getTracks().forEach((t) => t.stop());
          return;
        }
        setStream(media);
        if (videoRef.current) {
          videoRef.current.srcObject = media;
        }

        detector = await createFaceDetector();
        if (!detector) {
          setFaceStatus('unsupported');
          return;
        }
        interval = setInterval(async () => {
          if (!videoRef.current || !detector) return;
          const hit = await detector.detect(videoRef.current);
          setFaceStatus(hit.found ? 'detected' : 'missing');
        }, 1500);
      } catch {
        setPermissionDenied(true);
      }
    }

    void start();

    const onBlur = () => setFocusLost((n) => n + 1);
    window.addEventListener('blur', onBlur);

    return () => {
      cancelled = true;
      window.removeEventListener('blur', onBlur);
      if (interval) clearInterval(interval);
      setStream((s) => {
        s?.getTracks().forEach((t) => t.stop());
        return null;
      });
    };
  }, []);

  const badge =
    faceStatus === 'detected'
      ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
      : faceStatus === 'missing'
        ? 'border-rose-300 bg-rose-50 text-rose-700'
        : faceStatus === 'unsupported'
          ? 'border-slate-300 bg-slate-50 text-slate-500'
          : 'border-blue-300 bg-blue-50 text-blue-700';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Caméra de surveillance</p>
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${badge}`}>
          <span className={`h-2 w-2 rounded-full ${faceStatus === 'detected' ? 'bg-emerald-500 animate-pulse' : faceStatus === 'missing' ? 'bg-rose-500' : 'bg-slate-400'}`} />
          {faceStatus === 'detected'
            ? 'Visage détecté'
            : faceStatus === 'missing'
              ? 'Visage absent'
              : faceStatus === 'unsupported'
                ? 'Caméra active — analyse côté serveur'
                : 'Recherche visage…'}
        </span>
        {focusLost > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-700">
            {focusLost} perte(s) de focus
          </span>
        )}
      </div>
      {permissionDenied ? (
        <p className="text-xs text-slate-500 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2">
          Caméra non autorisée — le test continue, mais la surveillance du visage est désactivée.
        </p>
      ) : (
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="w-full max-w-[220px] rounded-lg border border-slate-200 bg-slate-100 aspect-video object-cover"
        />
      )}
    </div>
  );
}
