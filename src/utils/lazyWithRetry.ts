import { lazy, ComponentType, LazyExoticComponent } from 'react';

/**
 * Enhanced React.lazy wrapper that handles dynamic import failures.
 * When a new deployment occurs, older chunk filenames on the server change.
 * If a client requests a removed chunk (e.g., FocusModule-[oldhash].js),
 * this helper automatically clears the local cache, unregisters stale service workers,
 * and reloads the page to retrieve the fresh build.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      return await factory();
    } catch (error: any) {
      console.warn('[lazyWithRetry] Dynamic chunk import failed. Triggering recovery reload...', error);

      const reloadKey = 'levelup_chunk_retry_timestamp';
      const lastAttempt = parseInt(sessionStorage.getItem(reloadKey) || '0', 10);
      const now = Date.now();

      // Only attempt automated reload once every 10 seconds to prevent rapid infinite reload loops
      if (now - lastAttempt > 10000) {
        sessionStorage.setItem(reloadKey, String(now));

        if ('serviceWorker' in navigator) {
          try {
            const registrations = await navigator.serviceWorker.getRegistrations();
            await Promise.all(registrations.map(r => r.unregister()));
          } catch {}
        }

        if ('caches' in window) {
          try {
            const keys = await caches.keys();
            await Promise.all(keys.map(k => caches.delete(k)));
          } catch {}
        }

        // Reload page with a cache-busting timestamp parameter
        const url = new URL(window.location.href);
        url.searchParams.set('v', String(now));
        window.location.replace(url.toString());

        // Return a promise that never resolves while the page is reloading
        return new Promise<{ default: T }>(() => {});
      }

      // If already reloaded recently and still failing, rethrow so ErrorBoundary handles it
      throw error;
    }
  });
}
