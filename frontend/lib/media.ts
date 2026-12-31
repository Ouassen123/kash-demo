/** Caméra et micro choisis par le candidat. Vide : ceux du navigateur par défaut. */
export type MediaChoice = { cameraId?: string; microphoneId?: string };

/** `ideal` et non `exact` : si l'appareil a été débranché, le navigateur en prend un autre. */
export function mediaConstraints({ cameraId, microphoneId }: MediaChoice = {}): MediaStreamConstraints {
  return {
    video: cameraId ? { deviceId: { ideal: cameraId } } : true,
    audio: microphoneId ? { deviceId: { ideal: microphoneId } } : true,
  };
}

/** Traduit les erreurs du navigateur en une consigne que le candidat peut suivre. */
export function mediaErrorMessage(error: unknown): string {
  const name = error instanceof Error || error instanceof DOMException ? error.name : '';
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'L’accès à la caméra ou au micro est bloqué. Clique sur l’icône à gauche de l’adresse du site, autorise la caméra et le micro, puis réessaie.';
    case 'NotFoundError':
      return 'Il manque une caméra ou un micro. Branche l’appareil, puis réessaie.';
    case 'NotReadableError':
    case 'AbortError':
      return 'La caméra ou le micro est déjà utilisé. Ferme les autres applications qui s’en servent (Teams, Zoom…), puis réessaie.';
    default:
      return error instanceof Error && error.message
        ? error.message
        : 'La caméra n’a pas pu démarrer. Réessaie.';
  }
}
