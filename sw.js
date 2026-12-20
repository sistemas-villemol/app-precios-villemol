// Service worker: la app abre sin internet y siempre recibe la última versión publicada.
const CACHE = 'villemol-v6';
const ARCHIVOS = [
    './',
    './index.html',
    './manifest.json',
    './vendor/papaparse.min.js',
    './vendor/zxing-reader.js',
    './vendor/zxing_reader.wasm',
    './icons/logo-320.png',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
    e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
    e.waitUntil(
        caches.keys()
            .then(claves => Promise.all(claves.filter(k => k !== CACHE).map(k => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', e => {
    const req = e.request;
    const url = new URL(req.url);
    // Google Sheets y cualquier otro sitio externo van directo a internet (sin caché)
    if (req.method !== 'GET' || url.origin !== self.location.origin) return;

    // La lista de precios nunca se guarda en caché: siempre va a internet
    if (url.pathname.endsWith('/precios.csv')) {
        e.respondWith(fetch(req, { cache: 'no-store' }));
        return;
    }

    // La página: primero internet (para recibir mejoras), si no hay conexión usa la copia guardada
    if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html')) {
        e.respondWith(
            fetch(req)
                .then(resp => { const copia = resp.clone(); caches.open(CACHE).then(c => c.put(req, copia)); return resp; })
                .catch(() => caches.match(req).then(r => r || caches.match('./index.html')))
        );
        return;
    }

    // Archivos estáticos (lector, íconos): primero la copia guardada, es lo más rápido
    e.respondWith(caches.match(req).then(r => r || fetch(req)));
});
