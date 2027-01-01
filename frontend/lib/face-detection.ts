/**
 * Détection de visage cross-browser :
 * - Chrome/Edge : API native FaceDetector
 * - Firefox/Safari : MediaPipe Face Detection chargée depuis le CDN jsDelivr
 *   (aucun binaire dans le repo — le wasm est résolu via locateFile)
 */

export type FaceHit = { found: boolean; cx?: number; cy?: number };
export type FaceDetectorAdapter = {
  detect: (video: HTMLVideoElement) => Promise<FaceHit>;
};

const MEDIAPIPE_VERSION = '0.4.1646425229';
const MEDIAPIPE_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/face_detection@${MEDIAPIPE_VERSION}`;

let scriptPromise: Promise<void> | null = null;

function loadScript(src: string): Promise<void> {
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Impossible de charger ${src}`));
    document.head.appendChild(script);
  });
  return scriptPromise;
}

function createNativeAdapter(Ctor: new (opts?: object) => {
  detect: (input: HTMLVideoElement) => Promise<Array<{ boundingBox?: DOMRectReadOnly }>>;
}): FaceDetectorAdapter | null {
  try {
    const detector = new Ctor({ fastMode: true, maxDetectedFaces: 1 });
    return {
      detect: async (video) => {
        try {
          const faces = await detector.detect(video);
          const box = faces[0]?.boundingBox;
          return {
            found: faces.length > 0,
            cx: box && video.videoWidth ? (box.x + box.width / 2) / video.videoWidth : undefined,
            cy: box && video.videoHeight ? (box.y + box.height / 2) / video.videoHeight : undefined,
          };
        } catch {
          return { found: false };
        }
      },
    };
  } catch {
    return null;
  }
}

async function createMediaPipeAdapter(): Promise<FaceDetectorAdapter | null> {
  const w = window as unknown as Record<string, any>;
  try {
    await loadScript(`${MEDIAPIPE_BASE}/face_detection.js`);
    const FdCtor = w.FaceDetection;
    if (!FdCtor) return null;

    const fd = new FdCtor({
      locateFile: (file: string) => `${MEDIAPIPE_BASE}/${file}`,
    });
    fd.setOptions({ model: 'short', minDetectionConfidence: 0.5 });

    let pending: ((results: any) => void) | null = null;
    fd.onResults((results: any) => {
      const resolver = pending;
      pending = null;
      resolver?.(results);
    });

    return {
      detect: async (video) => {
        if (pending) return { found: false };
        const results = await new Promise<any>((resolve) => {
          const timer = window.setTimeout(() => { pending = null; resolve(null); }, 4000);
          pending = (r) => { window.clearTimeout(timer); resolve(r); };
          try {
            void fd.send({ image: video });
          } catch {
            window.clearTimeout(timer);
            pending = null;
            resolve(null);
          }
        });
        const detection = results?.detections?.[0];
        const box = detection?.boundingBox;
        return {
          found: Boolean(detection),
          cx: box ? box.xCenter : undefined,
          cy: box ? box.yCenter : undefined,
        };
      },
    };
  } catch {
    return null;
  }
}

/** Retourne un détecteur de visage, ou null si aucun moteur n'est disponible. */
export async function createFaceDetector(): Promise<FaceDetectorAdapter | null> {
  const w = window as unknown as Record<string, any>;
  if (w.FaceDetector) {
    const native = createNativeAdapter(w.FaceDetector);
    if (native) return native;
  }
  return createMediaPipeAdapter();
}
