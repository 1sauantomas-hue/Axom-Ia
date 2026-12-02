// Service worker mínimo: permite instalar AXOM como app en el celular.
// No guarda datos viejos: siempre muestra la información actualizada.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(
    fetch(e.request).catch(() =>
      new Response(
        '<html lang="es"><meta name="viewport" content="width=device-width"><body style="background:#000;color:#ccc;font-family:sans-serif;text-align:center;padding:40px">' +
        "<h2>Sin conexión a internet</h2><p>Revisá tu conexión y volvé a abrir AXOM.</p></body></html>",
        { headers: { "Content-Type": "text/html; charset=utf-8" } }
      )
    )
  );
});
