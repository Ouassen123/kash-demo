'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * Charge une ressource depuis le navigateur. Le jeton vit dans localStorage : un rendu serveur
 * partirait sans lui et l'API répondrait 401, ou le profil de démonstration en mode debug.
 */
export function useResource<T>(load: () => Promise<T>, key = '') {
  const [state, setState] = useState<{ data: T | null; error: boolean; loading: boolean }>({
    data: null,
    error: false,
    loading: true,
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setState({ data: null, error: false, loading: true });
    load()
      .then((data) => active && setState({ data, error: false, loading: false }))
      .catch(() => active && setState({ data: null, error: true, loading: false }));
    return () => {
      active = false;
    };
    // `load` est une fonction de module ; `key` porte ce qui varie.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, retry };
}
