"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";
import { listaDeNichos, getPanel, etiquetaTipo } from "@/lib/config";
import { formatear } from "@/lib/metricas";
import { apiFetch } from "@/lib/supabase";
import { useSesion } from "@/components/useSesion";
import { Cargando } from "@/components/ui";

const nichos = listaDeNichos();
const SUGERENCIAS = ["Hola", "¿Qué precios tienen?", "Quiero sacar turno para mañana", "¿Cuánto sale algo que no está en la lista?", "Quiero hablar con una persona"];

function resumenEvento(e) {
  const partes = [etiquetaTipo(e.tipo)];
  if (e.servicio) partes.push(e.servicio);
  if (e.monto) partes.push(formatear(e.monto, "pesos"));
  if (e.fecha) partes.push(new Date(e.fecha).toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires", weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" }));
  if (e.cliente) partes.push(e.cliente);
  return partes.join(" · ");
}

export default function Probar() {
  const { cargando } = useSesion({ requerido: "admin" });
  const [nichoId, setNichoId] = useState(nichos[0].id);
  const [chat, setChat] = useState([]);
  const [texto, setTexto] = useState("");
  const [nombre, setNombre] = useState("Juan Pérez");
  const [pensando, setPensando] = useState(false);
  const [aviso, setAviso] = useState("");
  const abajo = useRef(null);
  const panel = getPanel(nichoId);

  useEffect(() => {
    try { const g = localStorage.getItem("axom-nicho"); if (g && nichos.some((n) => n.id === g)) setNichoId(g); } catch {}
  }, []);
  useEffect(() => { if (chat.length) abajo.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [chat, pensando]);

  const cambiarNicho = (id) => { setNichoId(id); setChat([]); setAviso(""); };

  async function mandar({ msg, botonId, tituloBoton }) {
    if (pensando || (!msg && !botonId)) return;
    const historial = chat.filter((m) => m.rol !== "sistema").map((m) => ({ rol: m.rol, texto: m.texto }));
    setChat((c) => [...c, { rol: "user", texto: msg || tituloBoton }]);
    setTexto("");
    setPensando(true);
    try {
      const r = await apiFetch("/api/probar", {
        method: "POST",
        body: JSON.stringify({ nicho: nichoId, texto: msg, botonId, historial, nombre }),
      });
      if (r.status === 401) setAviso("Tu sesión venció. Volvé a ingresar.");
      else if (!r.groqConfigurado) setAviso("Te falta la clave de la IA (Groq). Cargala en Administración → Ajustes.");
      else if (r.error) setAviso(`Error de la IA: ${r.error}`);
      else setAviso("");
      setChat((c) => [...c, r.silencio
        ? { rol: "sistema", texto: "El bot no responde en este chat: le llega al dueño el aviso “Se necesita tu intervención” en su CRM.", eventos: r.eventos || [] }
        : { rol: "assistant", texto: r.respuesta, botones: r.botones || [], eventos: r.eventos || [] }]);
    } catch {
      setAviso("No hay conexión. Revisá tu internet e intentá de nuevo.");
    }
    setPensando(false);
  }

  if (cargando) return <Cargando />;
  return (
    <div className="min-h-screen bg-black" style={{ "--primario": panel.colores?.primario, "--acento": panel.colores?.acento }}>
      <header className="border-b border-borde">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Logo chico />
          <Link href="/admin" className="text-base text-neutral-400 hover:text-white">Volver a administración</Link>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6">
        {/* Opciones */}
        <aside className="space-y-5">
          <div>
            <h1 className="text-xl font-semibold text-white">Probar el bot</h1>
            <p className="text-sm text-neutral-500 mt-1">Escribí como si fueras un cliente. Usa la misma IA que en WhatsApp, con los precios de ejemplo del rubro. No se guarda nada.</p>
          </div>
          <label className="block">
            <span className="text-xs uppercase tracking-wider text-neutral-500">Rubro</span>
            <select value={nichoId} onChange={(e) => cambiarNicho(e.target.value)}
              className="mt-1.5 w-full bg-superficie border border-borde rounded-lg text-sm px-3 py-2 text-neutral-200">
              {nichos.map((n) => <option key={n.id} value={n.id}>{n.nombre}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-xs uppercase tracking-wider text-neutral-500">Nombre del cliente</span>
            <input value={nombre} onChange={(e) => setNombre(e.target.value)}
              className="mt-1.5 w-full bg-superficie border border-borde rounded-lg text-sm px-3 py-2 text-neutral-200" />
          </label>
          <button onClick={() => { setChat([]); setAviso(""); }} className="text-sm text-neutral-400 hover:text-white border border-borde rounded-lg px-3 py-2 w-full">
            Nueva conversación
          </button>
        </aside>

        {/* Chat */}
        <section className="rounded-xl border border-borde bg-superficie flex flex-col h-[75vh] min-h-[480px]">
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {!chat.length && (
              <div className="h-full flex flex-col items-center justify-center text-center gap-4">
                <p className="text-sm text-neutral-500">Escribí un mensaje o elegí uno de estos:</p>
                <div className="flex flex-wrap justify-center gap-2 max-w-md">
                  {SUGERENCIAS.map((s) => (
                    <button key={s} onClick={() => mandar({ msg: s })}
                      className="text-xs text-neutral-300 border border-borde rounded-full px-3 py-1.5 hover:border-[var(--acento)]">{s}</button>
                  ))}
                </div>
              </div>
            )}
            {chat.map((m, i) => (
              <div key={i} className={`flex flex-col ${m.rol === "user" ? "items-end" : m.rol === "sistema" ? "items-center" : "items-start"}`}>
                <div className={`max-w-[85%] sm:max-w-[70%] rounded-2xl px-3.5 py-2 text-sm whitespace-pre-wrap break-words ${
                  m.rol === "user" ? "bg-[var(--primario)] text-white rounded-br-sm" : m.rol === "sistema" ? "bg-amber-950/40 border border-amber-700/50 text-amber-100 text-xs italic" : "bg-black border border-borde text-neutral-200 rounded-bl-sm"}`}>
                  {m.texto}
                </div>
                {m.botones?.map((b) => (
                  <button key={b.id} onClick={() => mandar({ botonId: b.id, tituloBoton: b.titulo })}
                    className="mt-1.5 max-w-[85%] sm:max-w-[70%] w-full sm:w-auto text-xs text-blue-200/90 border border-borde rounded-lg px-3 py-1.5 hover:border-[var(--acento)]">
                    {b.titulo}
                  </button>
                ))}
                {m.eventos?.map((e, j) => (
                  <div key={j} className={`mt-1.5 text-[11px] rounded-md px-2.5 py-1 border ${
                    e.estado === "pendiente" ? "border-amber-700/50 text-amber-300/90" : "border-[var(--primario)] text-neutral-300"}`}>
                    {e.estado === "pendiente" ? "Queda pendiente: " : "Se registraría: "}{resumenEvento(e)}
                  </div>
                ))}
              </div>
            ))}
            {pensando && <div className="text-xs text-neutral-500">Escribiendo…</div>}
            <div ref={abajo} />
          </div>
          {aviso && <div className="mx-4 mb-2 text-xs text-amber-300/90 border border-amber-700/40 rounded-lg px-3 py-2">{aviso}</div>}
          <form onSubmit={(e) => { e.preventDefault(); mandar({ msg: texto.trim() }); }} className="border-t border-borde p-3 flex gap-2">
            <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escribí un mensaje…"
              className="flex-1 min-w-0 bg-black border border-borde rounded-lg px-3 py-2 text-sm text-neutral-200 placeholder:text-neutral-600" />
            <button disabled={pensando} className="rounded-lg bg-[var(--primario)] hover:bg-[var(--acento)] disabled:opacity-50 text-white text-sm px-4">Enviar</button>
          </form>
        </section>
      </div>
    </div>
  );
}
