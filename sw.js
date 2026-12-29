// Service Worker da Central PS5
// Habilita instalação nativa em 1 clique no Chrome/Edge e funcionamento offline no GitHub Pages.

const CACHE_NAME = 'central-ps5-v1';

// Arquivos essenciais do painel na mesma origem
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.png',
];

// Instalação: faz cache dos arquivos principais sem travar caso algum opcional falhe
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        CORE_ASSETS.map((asset) => cache.add(asset))
      )
    )
  );
  self.skipWaiting();
});

// Ativação: remove caches antigos e assume controle imediato das abas abertas
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Interceptação de requisições:
// Atua SOMENTE em requisições GET da mesma origem (nunca interfere nos IPs locais do PS5 nem em sites externos).
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin) return;

  // Estratégia Network-First com fallback para cache (garante atualizações rápidas do GitHub Pages)
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.ok) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() =>
        caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return new Response('Offline', { status: 503, statusText: 'Offline' });
        })
      )
  );
});