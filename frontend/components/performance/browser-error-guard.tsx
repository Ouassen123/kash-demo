'use client';

import { useEffect } from 'react';

const METAMASK_ERROR_MESSAGE = 'Failed to connect to MetaMask';
const METAMASK_EXTENSION_PREFIX = 'chrome-extension://nkbihfbeogaeaoehlefnkodbefgpgknn';

export function BrowserErrorGuard() {
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      const message = event.message ?? '';
      const filename = event.filename ?? '';

      if (message.includes(METAMASK_ERROR_MESSAGE) || filename.includes(METAMASK_EXTENSION_PREFIX)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const message = typeof reason === 'string'
        ? reason
        : reason && typeof reason === 'object' && 'message' in reason
          ? String((reason as { message?: unknown }).message ?? '')
          : '';

      if (message.includes(METAMASK_ERROR_MESSAGE)) {
        event.preventDefault();
      }
    };

    window.addEventListener('error', handleError, true);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleError, true);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  return null;
}
