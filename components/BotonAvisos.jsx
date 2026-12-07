"use client";
// "Activar avisos": notificaciones en el celular/compu cuando un chat necesita al dueño. Gratis (Web Push).
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/supabase";

const aBytes = (b64) => {
  const p = "=".repeat((4 - (b64.length % 4)) % 4);
  const s = atob((b64 + p).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...s].map((c) => c.charCodeAt(0)));
};

export default function BotonAvisos({ negocioId }) {
  const [estado, setEstado] = useState("cargando"); // cargando | apagado | activado | bloqueado | iphone | nosoportado
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      const iphone = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const instalada = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        return setEstado(iphone && !instalada ? "iphone" : "nosoportado");
      }
      if (Notification.permission === "denied") return setEstado("bloqueado");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      setEstado(sub && Notification.permission === "granted" ? "activado" : "apagado");
    })().catch(() => setEstado("apagado"));
  }, []);

  async function activar() {
    setMsg("");
    try {
      const permiso = await Notification.requestPermission();
      if (permiso !== "granted") return setEstado(permiso === "denied" ? "bloqueado" : "apagado");
      const { publica } = await fetch("/api/push").then((r) => r.json());
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(publica) }));
      const r = await apiFetch("/api/push", { method: "POST", body: JSON.stringify({ suscripcion: sub.toJSON(), negocioId, prueba: true }) });
      if (!r.ok) throw new Error(r.error);
      setEstado("activado");
      setMsg("Listo. Te mandamos un aviso de prueba.");
    } catch {
      setMsg("No se pudieron activar. Probá de nuevo.");
    }
  }

  if (estado === "cargando" || estado === "nosoportado") return null;
  const base = "w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl border px-5 py-3 text-base font-medium";
  return (
    <div className="flex flex-col gap-1">
      {estado === "activado" ? (
        <button onClick={activar} className={`${base} border-emerald-900 text-emerald-300`}>🔔 Avisos activados</button>
      ) : estado === "bloqueado" ? (
        <div className={`${base} border-borde text-neutral-400`}>Avisos bloqueados en este navegador (activalos en su configuración)</div>
      ) : estado === "iphone" ? (
        <div className={`${base} border-borde text-neutral-300`}>Para recibir avisos en iPhone: primero tocá “Instalar en mi celular”</div>
      ) : (
        <button onClick={activar} className={`${base} border-amber-600 bg-amber-950/40 text-amber-100 hover:bg-amber-900/40`}>🔔 Activar avisos</button>
      )}
      {msg && <span className="text-xs text-neutral-400">{msg}</span>}
    </div>
  );
}
