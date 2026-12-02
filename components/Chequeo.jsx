"use client";
// "Probar que todo funciona": verde = Todo OK, rojo = qué falta y dónde conseguirlo.
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/supabase";
import { IconoCheck, IconoError, IconoAlerta, IconoCopiar } from "./Iconos";

function Copiar({ texto, etiqueta = "Copiar" }) {
  const [ok, setOk] = useState(false);
  return (
    <button onClick={async () => { try { await navigator.clipboard.writeText(texto); setOk(true); setTimeout(() => setOk(false), 2000); } catch {} }}
      className="inline-flex items-center gap-2 rounded-lg border border-borde hover:border-marino-500 text-neutral-200 text-sm px-3 py-2">
      <IconoCopiar size={16} /> {ok ? "Copiado" : etiqueta}
    </button>
  );
}
export { Copiar };

export default function Chequeo({ alTerminar, accionesExtra }) {
  const [res, setRes] = useState(null);
  const [probando, setProbando] = useState(false);
  const [preparando, setPreparando] = useState(false);
  const [msg, setMsg] = useState("");

  const revisar = useCallback(async (probar = false) => {
    setProbando(true);
    const r = await apiFetch(`/api/instalar${probar ? "?probar=1" : ""}`);
    setProbando(false);
    if (r.status === 401) { setMsg("Ingresá con tu usuario de administrador para hacer la prueba completa."); return; }
    setRes(r);
    alTerminar?.(r);
  }, [alTerminar]);

  useEffect(() => { revisar(false); }, [revisar]);

  // Si faltan las tablas, se preparan solas
  useEffect(() => {
    if (res?.checks?.some((c) => c.accion === "preparar") && !preparando) preparar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [res]);

  async function preparar() {
    setPreparando(true);
    setMsg("Preparando la base de datos. Esto tarda unos segundos…");
    const r = await apiFetch("/api/instalar", { method: "POST", body: JSON.stringify({ accion: "preparar" }) });
    setMsg(r.ok ? "" : r.error || "No pudimos prepararla automáticamente.");
    setPreparando(false);
    if (r.ok) revisar(false);
  }

  const faltan = res?.checks?.filter((c) => c.estado === "falta") || [];

  return (
    <div className="space-y-4">
      {res && (
        <div className={`rounded-2xl border p-5 flex items-center gap-4 ${faltan.length ? "border-red-900 bg-red-950/30" : "border-emerald-900 bg-emerald-950/30"}`}>
          {faltan.length ? <IconoError size={36} className="text-red-400 shrink-0" /> : <IconoCheck size={36} className="text-emerald-400 shrink-0" />}
          <div>
            <div className={`text-xl font-semibold ${faltan.length ? "text-red-200" : "text-emerald-200"}`}>
              {faltan.length ? `Falta completar ${faltan.length} ${faltan.length === 1 ? "paso" : "pasos"}` : "Todo OK"}
            </div>
            <div className="text-base text-neutral-400">{faltan.length ? "Seguí las indicaciones en rojo." : "El sistema está funcionando correctamente."}</div>
          </div>
        </div>
      )}

      {msg && <div className="rounded-xl border border-borde px-4 py-3 text-base text-neutral-300">{msg}</div>}

      <div className="rounded-2xl border border-borde bg-superficie divide-y divide-borde">
        {!res && <div className="p-5 text-neutral-500">Revisando…</div>}
        {res?.checks?.map((c) => (
          <div key={c.id} className="p-4 flex gap-3">
            {c.estado === "ok" ? <IconoCheck size={24} className="text-emerald-400 shrink-0 mt-0.5" />
              : c.estado === "aviso" ? <IconoAlerta size={24} className="text-amber-400 shrink-0 mt-0.5" />
              : <IconoError size={24} className="text-red-400 shrink-0 mt-0.5" />}
            <div className="flex-1 min-w-0">
              <div className="text-base font-medium text-white">{c.titulo}</div>
              <div className={`text-base mt-0.5 break-words ${c.estado === "falta" ? "text-red-200" : "text-neutral-400"}`}>{c.mensaje}</div>
              <div className="flex flex-wrap gap-2 mt-2">
                {c.link && (
                  <a href={c.link} target="_blank" rel="noreferrer" className="rounded-lg bg-marino-700 hover:bg-marino-600 text-white text-sm px-3 py-2">{c.linkTexto || "Abrir"}</a>
                )}
                {c.copiar && <Copiar texto={c.copiar} etiqueta="Copiar dirección" />}
                {c.accion === "preparar" && (
                  <button onClick={preparar} disabled={preparando} className="rounded-lg bg-marino-700 hover:bg-marino-600 disabled:opacity-60 text-white text-sm px-3 py-2">
                    {preparando ? "Preparando…" : "Preparar base de datos"}
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {res?.sql && (
        <div className="rounded-2xl border border-borde bg-superficie p-5 space-y-3">
          <div className="text-base font-medium text-white">Preparar la base de datos a mano (2 minutos)</div>
          <ol className="text-base text-neutral-300 space-y-1.5 list-decimal pl-5">
            <li>Tocá “Copiar instrucciones”.</li>
            <li>Abrí <a className="underline" href="https://supabase.com/dashboard/project/_/sql/new" target="_blank" rel="noreferrer">el editor de Supabase</a>.</li>
            <li>Pegá (mantené apretado y “Pegar”, o Ctrl+V) y tocá el botón verde <b>Run</b>.</li>
            <li>Volvé acá y tocá “Probar que todo funciona”.</li>
          </ol>
          <Copiar texto={res.sql} etiqueta="Copiar instrucciones" />
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <button onClick={() => revisar(true)} disabled={probando}
          className="flex-1 rounded-xl bg-marino-700 hover:bg-marino-600 disabled:opacity-60 text-white text-lg font-medium px-5 py-4">
          {probando ? "Probando…" : "Probar que todo funciona"}
        </button>
        {accionesExtra}
      </div>
    </div>
  );
}
