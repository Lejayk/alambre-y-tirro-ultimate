// Service Worker: cachea el App Shell para que la aplicacion abra sin conexion.
// Subir CACHE_VERSION en cada despliegue para invalidar la cache anterior.
const CACHE_VERSION = 'alambre-tirro-2026-12-04-3';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/logo.svg',
  './assets/icons/qr-instalar.svg',
  './docs/qr-para-imprimir.html'
];

self.addEventListener('install', (evento) => {
  evento.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    const urls = new Set(APP_SHELL);

    // Toma los scripts y estilos reales de index.html para no mantener una lista a mano.
    try {
      const respuesta = await fetch('./index.html', { cache: 'reload' });
      if (respuesta.ok) {
        const html = await respuesta.clone().text();
        const patron = /(?:src|href)="(\.\/[^"]+)"/g;
        let coincidencia = patron.exec(html);
        while (coincidencia) {
          urls.add(coincidencia[1]);
          coincidencia = patron.exec(html);
        }
        await cache.put('./index.html', respuesta);
      }
    } catch (error) {
      // si falla, se cachea lo basico
    }

    await Promise.all([...urls].map(async (url) => {
      if (url === './index.html') return;
      try {
        const archivo = await fetch(url, { cache: 'reload' });
        if (archivo.ok) await cache.put(url, archivo);
      } catch (error) {
        // se ignora el archivo que no se pudo cachear
      }
    }));
  })());

  self.skipWaiting();
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil((async () => {
    const claves = await caches.keys();
    await Promise.all(
      claves.filter((clave) => clave !== CACHE_VERSION).map((clave) => caches.delete(clave))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (evento) => {
  const peticion = evento.request;
  if (peticion.method !== 'GET') return;

  // En desarrollo no se intercepta: evita servir JS viejo al editar.
  const desarrollo = self.location.hostname === 'localhost' ||
    self.location.hostname === '127.0.0.1';
  if (desarrollo) return;

  const url = new URL(peticion.url);
  if (url.origin !== self.location.origin) return;

  if (peticion.mode === 'navigate') {
    evento.respondWith((async () => {
      const cache = await caches.open(CACHE_VERSION);
      const portada = await cache.match('./index.html');
      return portada || fetch(peticion);
    })());
    return;
  }

  evento.respondWith((async () => {
    const cache = await caches.open(CACHE_VERSION);
    const guardado = await cache.match(peticion);
    if (guardado) return guardado;

    try {
      const respuesta = await fetch(peticion);
      if (respuesta.ok) cache.put(peticion, respuesta.clone());
      return respuesta;
    } catch (error) {
      return Response.error();
    }
  })());
});
