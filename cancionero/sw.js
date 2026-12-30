// Guarda la página (no las canciones) para que abra sin internet; con internet siempre busca primero lo nuevo
const C = 'cancionero-38', F = ['./', 'index.html', 'entrada.js?v=6', 'afinador.js?v=1', 'editor.js?v=4', 'config.js', 'tapa.jpg', 'qr/invitacion.png', 'manifest.json', 'icono-192.png',
  'letras/source-sans-3-latin-700-normal.woff2', 'letras/source-sans-3-extra-700-normal.woff2', 'letras/inconsolata-latin-700-normal.woff2', 'letras/iosevka-flechas-700-normal.woff2', 'letras/alegreya-latin-400-normal.woff2', 'letras/alegreya-latin-700-normal.woff2', 'letras/alegreya-latin-400-italic.woff2', 'letras/archivo-black-latin-400-normal.woff2'];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(F))); });
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('cancionero-') && n !== C).map(n => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  const mio = u.origin === location.origin || u.href.startsWith('https://www.gstatic.com/firebasejs/');
  if (e.request.method !== 'GET' || !mio) return;
  e.respondWith((u.origin === location.origin && e.request.mode !== 'navigate' ? fetch(e.request, { cache: 'no-cache' }) : fetch(e.request)).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
