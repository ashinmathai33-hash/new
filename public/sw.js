const CACHE_NAME = 'levelup-cache-v5';
const PRECACHE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/apple-touch-icon.png',
  '/logo.png',
  '/icons.svg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      let extraAssets = [];
      try {
        const manifestRes = await fetch('/precache-manifest.json', { cache: 'no-cache' });
        if (manifestRes.ok) {
          const parsed = await manifestRes.json();
          if (Array.isArray(parsed.assets)) {
            extraAssets = parsed.assets;
          }
        }
      } catch {
        // Offline or dev server without emitted manifest
      }

      const allAssets = Array.from(new Set([...PRECACHE_ASSETS, ...extraAssets]));
      return Promise.allSettled(
        allAssets.map(url =>
          fetch(url, { cache: 'no-cache' })
            .then(res => {
              if (res.ok) return cache.put(url, res);
            })
            .catch(() => {})
        )
      );
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => {
          console.log('[SW] Purging outdated cache:', key);
          return caches.delete(key);
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (event.data && event.data.action === 'skipWaiting') {
    self.skipWaiting();
  }
  if (event.data && event.data.action === 'clearCache') {
    caches.keys().then(keys => Promise.all(keys.map(k => caches.delete(k))));
  }
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clients => {
      if (clients.length > 0) {
        return clients[0].focus();
      }
      return self.clients.openWindow('/');
    })
  );
});

self.addEventListener('fetch', event => {
  // Only intercept standard GET requests
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Skip browser extensions or cross-origin requests
  if (url.origin !== self.location.origin) return;

  const isNavigation = event.request.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname.endsWith('/index.html') ||
    (event.request.headers.get('accept') || '').includes('text/html');

  // 1. NAVIGATION REQUESTS: Network-First Strategy
  // Guarantees mobile users receive fresh HTML with updated bundle chunk hashes when online.
  // Falls back to cached index.html when offline.
  if (isNavigation) {
    event.respondWith(
      fetch(event.request)
        .then(networkResponse => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then(cache => {
              cache.put(event.request, responseClone);
              // Also update /index.html cache
              cache.put('/index.html', networkResponse.clone());
            });
          }
          return networkResponse;
        })
        .catch(() => {
          // Offline fallback
          return caches.match(event.request)
            .then(cached => cached || caches.match('/index.html') || caches.match('/'));
        })
    );
    return;
  }

  // 2. IMMUTABLE VERSIONED ASSETS (/assets/): Cache-First Strategy
  // Vite emits hashed filenames (e.g. /assets/index-B5k3j.js). Once cached, they are immutable.
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(event.request).then(cachedResponse => {
        if (cachedResponse) {
          return cachedResponse;
        }
        return fetch(event.request).then(networkResponse => {
          if (networkResponse && networkResponse.status === 404) {
            console.warn('[SW] Outdated chunk requested (404):', url.pathname);
            self.clients.matchAll().then(clients => {
              clients.forEach(c => c.postMessage({ type: 'CHUNK_NOT_FOUND', url: url.href }));
            });
          }
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then(cache => {
              cache.put(event.request, responseClone);
            });
          }
          return networkResponse;
        });
      })
    );
    return;
  }

  // 3. OTHER STATIC ASSETS (icons, manifests, images): Stale-While-Revalidate Strategy
  event.respondWith(
    caches.match(event.request).then(cachedResponse => {
      const fetchPromise = fetch(event.request).then(networkResponse => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      }).catch(() => null);

      return cachedResponse || fetchPromise;
    })
  );
});
