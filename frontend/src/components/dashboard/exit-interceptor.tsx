import { useEffect } from 'react';

interface ExitInterceptorProps {
  enabled: boolean;
  hasActiveEnvs: boolean;
  userId: string | null;
}

export function ExitInterceptor({
  enabled,
  hasActiveEnvs,
  userId,
}: ExitInterceptorProps) {
  useEffect(() => {
    if (!enabled || !hasActiveEnvs || !userId) {
      return;
    }

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';

      // Use sendBeacon for reliable cleanup on page unload
      // This API is designed to send data even when the page is unloading
      const apiUrl = '/api/envs/bulkDelete';
      const payload = JSON.stringify({ userId });

      // Try sendBeacon first (most reliable)
      if (navigator.sendBeacon) {
        const blob = new Blob([payload], { type: 'application/json' });
        navigator.sendBeacon(apiUrl, blob);
      } else {
        // Fallback to fetch with keepalive
        fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true,
        }).catch(() => {
          // Ignore errors during unload
        });
      }

      return 'Your environments will be automatically cleaned up when you close this window.';
    };

    // Also handle visibilitychange for better reliability
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && hasActiveEnvs && userId) {
        const apiUrl = '/api/envs/bulkDelete';
        const payload = JSON.stringify({ userId });

        if (navigator.sendBeacon) {
          const blob = new Blob([payload], { type: 'application/json' });
          navigator.sendBeacon(apiUrl, blob);
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [enabled, hasActiveEnvs, userId]);

  return null;
}
