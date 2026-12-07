// Service worker de AXOM: permite instalarla como app y recibir avisos.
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

// Aviso del bot al dueño
self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data.json(); } catch { d = { titulo: "AXOM", texto: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.titulo || "AXOM", {
    body: d.texto || "", icon: "/icono-192.png", badge: "/icono-192.png", data: { url: d.url || "/panel" }, tag: d.tag, renotify: true,
  }));
});

// Al tocar el aviso, abre el panel
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = e.notification.data?.url || "/panel";
  e.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const v of ventanas) if ("focus" in v) { await v.navigate(url).catch(() => {}); return v.focus(); }
    return self.clients.openWindow(url);
  })());
});
