// Service worker de Planificacion (Fase 2, encargo P8, 2026-11-25).
// Lo registra solo planificacion.html, con alcance ./planificacion.html: index.html (Ventas)
// y la raiz del sitio quedan fuera y no pasan por aqui.
// F2-14a: sin conexion solo el cascaron. Guarda en su cache UNICAMENTE los archivos de
// CASCARON, al instalar. Nunca guarda respuestas de la base ni de otro origen, no tiene cola
// de escrituras, no hace peticiones propias a la base ni usa ubicacion o segundo plano.
// Para los archivos del cascaron va primero a la red y, sin red, responde con la copia.
// Todo lo demas sigue su camino normal, sin tocarlo.
// Version: cada cambio en un archivo del cascaron sube VERSION aqui y en la linea
// "Version de la app" de planificacion.html (F2P-66 exige que coincidan). Al activarse una
// version nueva se borran solo las caches de PREFIJO que no son la actual (sw-medico-fotos
// de Ventas y cualquier otra quedan intactas).
"use strict";
const VERSION = "p9rev";
const PREFIJO = "sw-medico-plan-";
const CACHE = PREFIJO + VERSION;
const CASCARON = ["./planificacion.html", "./planificacion-manifest.json", "./planificacion-icono-192.png", "./planificacion-icono-512.png"];
const PROPIAS = new Set(CASCARON.map((f) => new URL(f, self.location.href).href));

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(CASCARON.map((f) => new Request(f, {cache: "reload"}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((nombres) => Promise.all(nombres
      .filter((n) => n.startsWith(PREFIJO) && n !== CACHE)
      .map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin) return;
  const clave = u.origin + u.pathname;          // sin ?v=...: la copia es una sola
  if (!PROPIAS.has(clave)) return;              // no es del cascaron: no se toca
  event.respondWith(fetch(req).catch(() => caches.open(CACHE)
    .then((c) => c.match(clave))
    .then((r) => r || Response.error())));
});
