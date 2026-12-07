"use client";
// Las secciones del panel del dueño: Turnos, Ventas y Mensajes. Todo grande y claro.
import { useEffect, useMemo, useRef, useState } from "react";
import { etiquetaTipo } from "@/lib/config";
import { formatear, filtrar, haceCuanto } from "@/lib/metricas";
import { getSupabase, apiFetch } from "@/lib/supabase";
import { IconoCalendario, IconoVentas, IconoMensajes } from "./Iconos";

const ZONA = "America/Argentina/Buenos_Aires";
const diaClave = (d) => new Date(d).toLocaleDateString("es-AR", { timeZone: ZONA });
const hora = (d) => new Date(d).toLocaleTimeString("es-AR", { timeZone: ZONA, hour: "2-digit", minute: "2-digit", hour12: false });
const fechaLarga = (d) => new Date(d).toLocaleDateString("es-AR", { timeZone: ZONA, weekday: "long", day: "numeric", month: "long" });
const wa = (tel) => `https://wa.me/${String(tel || "").replace(/\D/g, "")}`;

function Vacio({ Icono, texto }) {
  return (
    <div className="rounded-2xl border border-borde bg-superficie p-10 text-center">
      <Icono size={40} className="mx-auto mb-4 text-neutral-600" />
      <p className="text-lg text-neutral-400">{texto}</p>
    </div>
  );
}

function BotonWhatsApp({ telefono, texto = "Enviar WhatsApp" }) {
  if (!telefono || telefono === "prueba") return null;
  return (
    <a href={wa(telefono)} target="_blank" rel="noreferrer"
      className="inline-flex items-center justify-center gap-2 rounded-xl border border-borde hover:border-marino-500 text-neutral-200 text-base font-medium px-4 py-2.5">
      <IconoMensajes size={18} /> {texto}
    </a>
  );
}

// ---------- TURNOS / PEDIDOS / VISITAS ----------
export function VistaAgenda({ eventos, nicho, titulo }) {
  const tipos = (nicho?.registros || []).filter((t) => t !== "consulta");
  const grupos = useMemo(() => {
    const lista = eventos.filter((e) => tipos.includes(e.tipo));
    const hoy = diaClave(new Date());
    const manana = diaClave(new Date(Date.now() + 86400000));
    const g = { Hoy: [], Mañana: [], "Próximos días": [], Anteriores: [] };
    for (const e of lista) {
      const f = e.fecha || e.created_at;
      const k = diaClave(f);
      if (k === hoy) g.Hoy.push(e);
      else if (k === manana) g["Mañana"].push(e);
      else if (new Date(f) > new Date()) g["Próximos días"].push(e);
      else if (Date.now() - new Date(f) < 30 * 86400000) g.Anteriores.push(e);
    }
    const porFecha = (a, b) => new Date(a.fecha || a.created_at) - new Date(b.fecha || b.created_at);
    g.Hoy.sort(porFecha); g["Mañana"].sort(porFecha); g["Próximos días"].sort(porFecha);
    g.Anteriores.sort((a, b) => -porFecha(a, b));
    g.Anteriores = g.Anteriores.slice(0, 30);
    return g;
  }, [eventos, tipos.join()]);

  const total = Object.values(grupos).reduce((a, g) => a + g.length, 0);
  if (!total) return <Vacio Icono={IconoCalendario} texto="Todavía no hay registros. Cuando el asistente tome un turno o un pedido, va a aparecer acá al instante." />;

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-semibold text-white">{titulo}</h2>
      {Object.entries(grupos).map(([nombre, lista]) => lista.length > 0 && (
        <section key={nombre}>
          <h3 className="text-lg text-neutral-400 mb-3">{nombre} <span className="text-neutral-600">({lista.length})</span></h3>
          <div className="space-y-3">
            {lista.map((e) => (
              <div key={e.id} className="rounded-2xl border border-borde bg-superficie p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="shrink-0 sm:w-24 text-center rounded-xl bg-black border border-borde py-2">
                  <div className="text-2xl font-semibold text-white tabular-nums">{hora(e.fecha || e.created_at)}</div>
                  {nombre === "Próximos días" || nombre === "Anteriores"
                    ? <div className="text-xs text-neutral-500 capitalize">{fechaLarga(e.fecha || e.created_at).split(",")[0]} {new Date(e.fecha || e.created_at).getDate()}</div>
                    : null}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xl text-white truncate">{e.cliente || "Cliente"}</div>
                  <div className="text-base text-neutral-400">
                    {etiquetaTipo(e.tipo)} · {e.servicio || "—"}{e.profesional ? ` · ${e.profesional}` : ""}
                  </div>
                  {e.nota && <div className="text-sm text-neutral-500 mt-1">{e.nota}</div>}
                </div>
                <div className="flex sm:flex-col items-center sm:items-end gap-3 justify-between">
                  {e.monto ? <div className="text-xl font-semibold text-white">{formatear(e.monto, "pesos")}</div> : <span />}
                  <BotonWhatsApp telefono={e.telefono} />
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

// ---------- VENTAS ----------
export function VistaVentas({ eventos }) {
  const conMonto = eventos.filter((e) => Number(e.monto) > 0);
  const suma = (periodo) => filtrar(conMonto, { periodo }).reduce((a, e) => a + Number(e.monto), 0);
  const cajas = [["Hoy", suma("hoy")], ["Esta semana", suma("semana")], ["Últimos 30 días", suma("mes")]];
  const lista = [...conMonto].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 40);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold text-white">Mis ventas</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {cajas.map(([t, v]) => (
          <div key={t} className="rounded-2xl border border-borde bg-superficie p-5">
            <div className="text-base text-neutral-400">{t}</div>
            <div className="text-3xl font-semibold text-white mt-1 tabular-nums">{formatear(v, "pesos")}</div>
          </div>
        ))}
      </div>
      <p className="text-sm text-neutral-500">Calculado según los precios cargados en “Mi negocio” y las operaciones registradas por el asistente.</p>
      {!lista.length ? <Vacio Icono={IconoVentas} texto="Todavía no hay ventas registradas." /> : (
        <div className="rounded-2xl border border-borde bg-superficie divide-y divide-borde">
          {lista.map((e) => (
            <div key={e.id} className="p-4 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="text-lg text-white truncate">{e.servicio || etiquetaTipo(e.tipo)}</div>
                <div className="text-sm text-neutral-500 truncate">{e.cliente || "Cliente"} · {haceCuanto(e.created_at)}</div>
              </div>
              <div className="text-lg font-semibold text-white">{formatear(e.monto, "pesos")}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- MENSAJES ----------
// enPausa: teléfonos de los chats que esperan la intervención del dueño (el bot está callado ahí)
export function VistaMensajes({ negocioId, chatInicial, enPausa = new Set() }) {
  const [mensajes, setMensajes] = useState(null);
  const [abierto, setAbierto] = useState(chatInicial || null);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const abajo = useRef(null);

  useEffect(() => { if (chatInicial) setAbierto(chatInicial); }, [chatInicial]);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !negocioId) return;
    sb.from("mensajes").select("*").eq("negocio_id", negocioId).order("created_at", { ascending: false }).limit(800)
      .then(({ data }) => setMensajes(data || []));
    const canal = sb.channel(`mensajes-${negocioId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "mensajes", filter: `negocio_id=eq.${negocioId}` },
        (c) => setMensajes((prev) => (prev || []).some((m) => m.id === c.new.id) ? prev : [c.new, ...(prev || [])]))
      .subscribe();
    return () => { sb.removeChannel(canal); };
  }, [negocioId]);

  const charlas = useMemo(() => {
    const mapa = new Map();
    for (const m of mensajes || []) {
      if (!mapa.has(m.telefono)) mapa.set(m.telefono, { telefono: m.telefono, nombre: null, ultimo: m, lista: [] });
      const c = mapa.get(m.telefono);
      c.lista.push(m);
      if (!c.nombre && m.nombre) c.nombre = m.nombre;
    }
    // primero los que esperan al dueño
    return [...mapa.values()].sort((a, b) => (enPausa.has(b.telefono) ? 1 : 0) - (enPausa.has(a.telefono) ? 1 : 0));
  }, [mensajes, enPausa]);

  useEffect(() => { abajo.current?.scrollIntoView({ block: "end" }); }, [abierto, mensajes]);

  async function responder(e) {
    e.preventDefault();
    if (!texto.trim() || enviando) return;
    setEnviando(true); setError("");
    const r = await apiFetch("/api/chat", { method: "POST", body: JSON.stringify({ accion: "responder", telefono: abierto, texto, negocioId }) });
    setEnviando(false);
    if (!r.ok) return setError(r.error || "No se pudo enviar.");
    setTexto("");
  }
  async function devolver() {
    setError("");
    const r = await apiFetch("/api/chat", { method: "POST", body: JSON.stringify({ accion: "devolver", telefono: abierto, negocioId }) });
    if (!r.ok) setError(r.error || "No se pudo.");
  }

  if (mensajes === null) return <div className="text-lg text-neutral-500">Cargando mensajes…</div>;
  if (!charlas.length) return <Vacio Icono={IconoMensajes} texto="Todavía no hay mensajes. Cuando un cliente escriba a tu WhatsApp, vas a ver la conversación acá." />;

  const charla = charlas.find((c) => c.telefono === abierto);
  if (charla) {
    const pausa = enPausa.has(charla.telefono);
    const etiqueta = { user: "Cliente", dueno: "Vos", assistant: "Asistente" };
    return (
      <div>
        <button onClick={() => setAbierto(null)} className="mb-4 rounded-xl border border-borde text-neutral-200 text-base px-5 py-3">Volver a mis mensajes</button>
        <div className="rounded-2xl border border-borde bg-superficie p-4">
          <div className="mb-4">
            <div className="text-xl text-white">{charla.nombre || "Cliente"}</div>
            <div className="text-sm text-neutral-500">+{charla.telefono}</div>
          </div>
          {pausa && (
            <div className="mb-4 rounded-xl border border-amber-700/60 bg-amber-950/30 px-4 py-3 text-base text-amber-100">
              <b>Se necesita tu intervención.</b> El asistente está en pausa en este chat: respondé vos desde acá abajo.
            </div>
          )}
          <div className="space-y-2">
            {[...charla.lista].reverse().map((m) => (
              <div key={m.id} className={`flex ${m.rol === "user" ? "justify-start" : "justify-end"}`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-base whitespace-pre-wrap break-words ${
                  m.rol === "user" ? "bg-black border border-borde text-neutral-200" : m.rol === "dueno" ? "bg-emerald-900/70 text-white" : "bg-marino-700 text-white"}`}>
                  {m.texto}
                  <div className="text-[11px] opacity-60 mt-1 text-right">{etiqueta[m.rol] || "Asistente"} · {hora(m.created_at)}</div>
                </div>
              </div>
            ))}
            <div ref={abajo} />
          </div>
          <form onSubmit={responder} className="mt-4 border-t border-borde pt-4 space-y-3">
            <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={2} placeholder="Escribí tu respuesta al cliente…"
              className="w-full rounded-xl bg-black border border-borde px-4 py-3 text-base text-white placeholder:text-neutral-600 focus:outline-none focus:border-marino-500" />
            {error && <div className="text-sm text-red-300">{error}</div>}
            <div className="flex flex-col sm:flex-row gap-2">
              <button disabled={enviando || !texto.trim()} className="flex-1 rounded-xl bg-marino-700 hover:bg-marino-600 disabled:opacity-50 text-white text-base font-medium px-5 py-3">
                {enviando ? "Enviando…" : "Enviar por WhatsApp"}
              </button>
              {pausa && (
                <button type="button" onClick={devolver} className="rounded-xl border border-borde hover:border-marino-500 text-neutral-200 text-base px-5 py-3">
                  Listo, que siga el bot
                </button>
              )}
            </div>
            <p className="text-xs text-neutral-500">El cliente lo recibe desde el número del negocio, en la misma conversación.</p>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-semibold text-white">Mis mensajes</h2>
      <div className="rounded-2xl border border-borde bg-superficie divide-y divide-borde">
        {charlas.map((c) => (
          <button key={c.telefono} onClick={() => setAbierto(c.telefono)} className="w-full text-left p-4 flex items-center gap-3 hover:bg-black">
            <div className="h-12 w-12 shrink-0 rounded-full bg-black border border-borde flex items-center justify-center text-lg text-neutral-400">
              {(c.nombre || "?").split(" ").map((x) => x[0]).slice(0, 2).join("")}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between gap-2">
                <span className="text-lg text-white truncate">{c.nombre || `+${c.telefono}`}</span>
                <span className="text-sm text-neutral-500 shrink-0">{haceCuanto(c.ultimo.created_at)}</span>
              </div>
              {enPausa.has(c.telefono) && <div className="text-xs uppercase tracking-wide text-amber-300">Necesita tu intervención</div>}
              <div className="text-base text-neutral-400 truncate">{{ assistant: "Asistente: ", dueno: "Vos: " }[c.ultimo.rol] || ""}{c.ultimo.texto}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
