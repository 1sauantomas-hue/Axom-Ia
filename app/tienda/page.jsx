"use client";
// LA OFICINA: una sola página viva. Se actualiza sola cada vez que un agente hace algo.
import { useEffect, useState } from "react";
import Link from "next/link";
import { Cargando } from "@/components/ui";
import { useSesion } from "@/components/useSesion";
import { useOficina, pesos, haceCuanto } from "@/components/useOficina";
import { apiFetch } from "@/lib/supabase";

const COLOR_TIPO = { venta: "text-emerald-300", alerta: "text-amber-300", corte: "text-rose-300", idea: "text-sky-300", orden: "text-violet-300", info: "text-neutral-300" };
const COLUMNAS = [["investigando", "🔎 Investigando"], ["subiendo", "⬆️ Subiendo"], ["vendiendo", "💸 Vendiendo"], ["cortado", "✂️ Cortados"]];
const ESTADO_VIDEO = { creando: "Creando", listo: "Listo para publicar", publicado: "Publicado · midiendo", pego: "🔥 PEGÓ", descartado: "Descartado" };

const Caja = ({ titulo, extra, children, className = "" }) => (
  <section className={`rounded-2xl border border-borde bg-superficie p-4 ${className}`}>
    <div className="flex items-center justify-between mb-3"><h2 className="text-sm font-semibold tracking-wider text-neutral-300 uppercase">{titulo}</h2>{extra}</div>
    {children}
  </section>
);
const Kpi = ({ t, v, s, c = "text-white" }) => (
  <div className="rounded-xl border border-borde bg-black p-3"><div className="text-xs text-neutral-500">{t}</div><div className={`text-2xl font-semibold ${c}`}>{v}</div>{s && <div className="text-xs text-neutral-500 mt-0.5">{s}</div>}</div>
);

export default function LaOficina() {
  const { cargando } = useSesion({ requerido: "admin" });
  const { datos: d, error, accion } = useOficina(!cargando);
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);

  if (cargando || (!d && !error)) return <Cargando texto="Abriendo la oficina…" />;
  if (!d) return <div className="min-h-screen bg-black text-red-300 p-8">{error}</div>;

  const hacer = async (cuerpo, ok) => {
    setOcupado(true);
    const r = await accion(cuerpo);
    setOcupado(false);
    setAviso(r.ok ? (typeof ok === "function" ? ok(r) : ok) : `⚠️ ${r.error || "No salió. Probá de nuevo."}`);
  };
  const vivo = d.motor.encendido && d.motor.ultimaRonda && Date.now() - new Date(d.motor.ultimaRonda) < 3 * 60000;

  return (
    <div className="min-h-screen bg-black text-neutral-200 pb-10">
      {/* Barra de arriba */}
      <header className="sticky top-0 z-10 border-b border-borde bg-black/90 backdrop-blur">
        <div className="max-w-[1600px] mx-auto px-4 py-3 flex flex-wrap items-center gap-3">
          <b className="text-white text-lg tracking-wide">LA OFICINA</b>
          <span className="text-neutral-500 text-sm">{d.reglas.nombre}</span>
          <span className={`flex items-center gap-2 text-sm px-3 py-1 rounded-full border ${vivo ? "border-emerald-700 text-emerald-300" : d.motor.encendido ? "border-amber-700 text-amber-300" : "border-neutral-700 text-neutral-400"}`}>
            <span className={`h-2 w-2 rounded-full ${vivo ? "bg-emerald-400 animate-pulse" : d.motor.encendido ? "bg-amber-400" : "bg-neutral-500"}`} />
            {vivo ? `Trabajando sin parar · vuelta ${d.motor.rondas.toLocaleString("es-AR")} · ${haceCuanto(d.motor.ultimaRonda)}` : d.motor.encendido ? "Encendida · esperando el próximo latido" : "Apagada"}
          </span>
          <span className="text-sm text-neutral-500">Gasto del sistema: <b className="text-emerald-300">$0</b></span>
          <div className="ml-auto flex gap-2">
            {d.motor.encendido
              ? <button disabled={ocupado} onClick={() => hacer({ accion: "ronda" }, "Vuelta extra hecha.")} className="rounded-xl border border-borde px-3 py-2 text-sm hover:border-marino-500">Empujar ya</button>
              : null}
            <button disabled={ocupado} onClick={() => hacer({ accion: d.motor.encendido ? "apagar" : "encender" }, (r) => d.motor.encendido ? "Oficina en pausa." : r.despertador ? "¡Encendida! El despertador quedó prendido en Supabase: trabaja aunque apagues la PC." : `Encendida. Ojo: no pude prender el despertador automático (${r.motivo || "sin conexión directa"}). Mirá OFICINA.md, paso "Despertador".`)}
              className={`rounded-xl px-4 py-2 text-sm font-medium ${d.motor.encendido ? "border border-borde text-neutral-300" : "bg-emerald-700 hover:bg-emerald-600 text-white"}`}>
              {d.motor.encendido ? "Pausar" : "▶ ENCENDER LA OFICINA"}
            </button>
            <Link href="/crm" className="rounded-xl border border-borde px-3 py-2 text-sm">CRM 📱</Link>
            <Link href="/admin" className="rounded-xl border border-borde px-3 py-2 text-sm">Salir</Link>
          </div>
        </div>
        {aviso && <div className="max-w-[1600px] mx-auto px-4 pb-2 text-sm text-sky-200" onClick={() => setAviso("")}>{aviso}</div>}
      </header>

      <main className="max-w-[1600px] mx-auto px-4 pt-4 grid gap-4 xl:grid-cols-12">
        {!d.shopify && <Conexiones className="xl:col-span-12" alGuardar={() => hacer({ accion: "conectar_shopify" }, (r) => `Conectado a ${r.tienda}.`)} />}

        {d.aprobaciones.length > 0 && (
          <Caja titulo={`Para aprobar (${d.aprobaciones.length}) · nadie se frena esperando`} className="xl:col-span-12 border-amber-800/60">
            <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
              {d.aprobaciones.map((a) => (
                <div key={a.id} className={`rounded-xl border p-3 bg-black ${a.urgente ? "border-rose-700" : "border-borde"}`}>
                  <div className="text-sm text-white">{a.urgente && "🔴 "}{a.titulo}</div>
                  <div className="text-xs text-neutral-500 mt-1 line-clamp-3">{a.detalle}</div>
                  <div className="flex gap-2 mt-2">
                    <button onClick={() => hacer({ accion: "aprobar", id: a.id, si: true }, "Listo.")} className="rounded-lg bg-emerald-700 px-3 py-1.5 text-sm text-white">{a.tipo === "caso" ? "Ya lo resolví" : "Aprobar"}</button>
                    {a.tipo !== "caso" && <button onClick={() => hacer({ accion: "aprobar", id: a.id, si: false }, "Rechazado.")} className="rounded-lg border border-borde px-3 py-1.5 text-sm">No</button>}
                  </div>
                </div>
              ))}
            </div>
          </Caja>
        )}

        {/* PANEL EN VIVO */}
        <Caja titulo="⚡ Panel en vivo" className="xl:col-span-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <Kpi t="Ventas de hoy" v={pesos(d.dinero.ventasHoy)} s={`${d.dinero.pedidosHoy} pedidos`} c="text-emerald-300" />
            <Kpi t="Ganancia de hoy" v={pesos(d.dinero.gananciaHoy)} s={`comisión ${Math.round(d.reglas.comision * 100)}% descontada`} />
            <Kpi t="Recuperado de carritos" v={pesos(d.dinero.recuperadoHoy)} s="hoy" c="text-sky-300" />
            <Kpi t="Productos a la venta" v={d.productos.filter((p) => p.estado === "vendiendo").length} s={`${d.productos.filter((p) => ["investigando", "subiendo"].includes(p.estado)).length} en camino`} />
          </div>
          <div className="text-xs text-neutral-500 mb-1">SE ESTÁ VENDIENDO AHORA (últimas 3 h)</div>
          <div className="flex flex-wrap gap-2 mb-4">
            {d.vendiendoAhora.length ? d.vendiendoAhora.map(([t, n]) => <span key={t} className="rounded-full bg-emerald-950 border border-emerald-800 px-3 py-1 text-sm text-emerald-200">{t} · {n}</span>)
              : <span className="text-sm text-neutral-500">Esperando la próxima venta…</span>}
          </div>
          <div className="text-xs text-neutral-500 mb-1">LO QUE PASA EN LA OFICINA</div>
          <ul className="space-y-1 max-h-80 overflow-y-auto pr-2">
            {d.actividad.map((a) => (
              <li key={a.id} className="text-sm flex gap-2"><span className="text-neutral-600 shrink-0 w-20">{haceCuanto(a.created_at)}</span><span className="text-neutral-500 shrink-0 w-24 uppercase text-xs pt-0.5">{a.agente}</span><span className={COLOR_TIPO[a.tipo] || ""}>{a.texto}</span></li>
            ))}
            {!d.actividad.length && <li className="text-sm text-neutral-500">Todavía nada. Tocá “Encender la oficina”.</li>}
          </ul>
        </Caja>

        {/* AGENTES AHORA */}
        <Caja titulo="🤖 Qué hacen los agentes AHORA" className="xl:col-span-4">
          <div className="space-y-2">
            {d.agentes.map((a) => {
              const activo = a.latido && Date.now() - new Date(a.latido) < 3 * 60000;
              const color = a.estado === "reintentando" ? "bg-rose-400" : a.estado === "esperando" ? "bg-amber-400" : activo ? "bg-emerald-400 animate-pulse" : "bg-neutral-600";
              return (
                <div key={a.id} className="rounded-xl border border-borde bg-black p-3">
                  <div className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${color}`} /><b className="text-sm text-white">{a.nombre}</b><span className="text-xs text-neutral-500 ml-auto">{(a.hechas || 0).toLocaleString("es-AR")} tareas · {haceCuanto(a.latido)}</span></div>
                  <div className="text-sm text-neutral-300 mt-1">{a.tarea || "Arrancando…"}</div>
                  {a.foco && <div className="text-xs text-violet-300 mt-0.5">Foco: {a.foco}</div>}
                </div>
              );
            })}
          </div>
        </Caja>

        {/* PRODUCTOS */}
        <Caja titulo="📦 Productos" className="xl:col-span-12">
          <div className="grid md:grid-cols-4 gap-3">
            {COLUMNAS.map(([estado, titulo]) => {
              const lista = d.productos.filter((p) => (estado === "cortado" ? ["cortado", "a_cortar"].includes(p.estado) : p.estado === estado));
              return (
                <div key={estado}>
                  <div className="text-xs text-neutral-400 mb-2">{titulo} · {lista.length}</div>
                  <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                    {lista.slice(0, 30).map((p) => (
                      <div key={p.id} className="rounded-xl border border-borde bg-black p-3">
                        <div className="text-sm text-white">{p.link ? <a href={p.link} target="_blank" className="hover:underline">{p.titulo}</a> : p.titulo}</div>
                        <div className="text-xs text-neutral-400 mt-1">{pesos(p.precio)}{p.precio_tachado ? <s className="ml-1 text-neutral-600">{pesos(p.precio_tachado)}</s> : null}{p.costo ? ` · costo ${pesos(p.costo)}` : ""}{p.puntaje ? ` · ⭐ ${p.puntaje}` : ""}</div>
                        {p.ventas > 0 && <div className="text-xs text-emerald-300">{p.ventas} vendidos · {pesos(p.ingresos)}</div>}
                        {p.motivo && <div className="text-xs text-neutral-500 mt-1 line-clamp-2">{p.motivo}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Caja>

        {/* CONTENIDO */}
        <Caja titulo="🎬 Contenido · videos que se están creando" className="xl:col-span-7">
          <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
            {d.contenido.map((v) => <Video key={v.id} v={v} producto={d.productos.find((p) => p.id === v.producto_id)} hacer={hacer} />)}
            {!d.contenido.length && <div className="text-sm text-neutral-500">El agente de contenido arranca apenas haya un producto.</div>}
          </div>
        </Caja>

        {/* CLIENTES */}
        <Caja titulo="💬 Clientes · respondiendo ahora" className="xl:col-span-5">
          <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
            {d.conversaciones.map((c) => (
              <details key={c.telefono} className="rounded-xl border border-borde bg-black p-3">
                <summary className="cursor-pointer text-sm"><b className="text-white">{c.nombre || c.telefono}</b> <span className="text-neutral-500 text-xs">{haceCuanto(c.mensajes.at(-1)?.created_at)}</span>
                  <div className="text-neutral-400 truncate">{c.mensajes.at(-1)?.texto}</div></summary>
                <div className="mt-2 space-y-1">
                  {c.mensajes.map((m) => <div key={m.id} className={`text-sm rounded-lg px-2 py-1 ${m.rol === "user" ? "bg-neutral-900" : "bg-marino-900 ml-6"}`}>{m.rol !== "user" && <span className="text-xs text-sky-300">{m.agente === "atencion" ? "Atención" : "Vendedor"}: </span>}{m.texto}</div>)}
                </div>
              </details>
            ))}
            {!d.conversaciones.length && <div className="text-sm text-neutral-500">Sin chats todavía. Cuando alguien escriba al WhatsApp de la tienda, lo ves acá en el momento.</div>}
            {d.casos.filter((c) => c.estado !== "resuelto").map((c) => (
              <div key={c.id} className={`rounded-xl border p-3 text-sm ${c.estado === "necesita_al_dueno" ? "border-rose-700" : "border-borde"}`}>
                <b>{c.tipo?.toUpperCase()}</b> · {c.cliente || c.telefono}<div className="text-neutral-400">{c.resumen}</div>
                <button onClick={() => hacer({ accion: "caso_resuelto", id: c.id }, "Caso cerrado.")} className="mt-1 text-xs text-emerald-300">Marcar resuelto</button>
              </div>
            ))}
          </div>
        </Caja>

        {/* DINERO */}
        <Caja titulo="💰 Dinero" className="xl:col-span-12">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-3">
            <Kpi t="Ventas hoy" v={pesos(d.dinero.ventasHoy)} />
            <Kpi t="Ganancia hoy" v={pesos(d.dinero.gananciaHoy)} c="text-emerald-300" />
            <Kpi t="Ventas 30 días" v={pesos(d.dinero.ventas30)} />
            <Kpi t="Ganancia 30 días" v={pesos(d.dinero.ganancia30)} c="text-emerald-300" />
            <Kpi t="Gasto del sistema" v="$0" s="todo en planes gratis" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm"><thead><tr className="text-left text-neutral-500"><th className="py-1">Pedido</th><th>Cliente</th><th>Total</th><th>Ganancia</th><th>Canal</th><th>Cuándo</th></tr></thead>
              <tbody>{d.ventas.slice(0, 15).map((v) => (
                <tr key={v.id} className="border-t border-borde"><td className="py-1.5">{v.numero}</td><td>{v.cliente}</td><td>{pesos(v.total)}</td><td className="text-emerald-300">{pesos(v.total - v.costo - v.total * d.reglas.comision)}</td><td>{v.canal}</td><td className="text-neutral-500">{haceCuanto(v.created_at)}</td></tr>
              ))}</tbody></table>
            {!d.ventas.length && <div className="text-sm text-neutral-500 py-2">Todavía no hay ventas. Apenas entre una, aparece acá al instante.</div>}
          </div>
        </Caja>

        {d.shopify && <Conexiones className="xl:col-span-12" plegado alGuardar={() => hacer({ accion: "conectar_shopify" }, (r) => `Conectado a ${r.tienda}.`)} />}
      </main>
    </div>
  );
}

function Video({ v, producto, hacer }) {
  const [vistas, setVistas] = useState(v.vistas || "");
  return (
    <details className={`rounded-xl border bg-black p-3 ${v.estado === "pego" ? "border-emerald-700" : "border-borde"}`}>
      <summary className="cursor-pointer">
        <span className="text-xs text-neutral-500">{ESTADO_VIDEO[v.estado] || v.estado}{v.padre_id ? " · variación de uno que pegó" : ""}{producto ? ` · ${producto.titulo}` : ""}{v.vistas ? ` · ${v.vistas.toLocaleString("es-AR")} vistas` : ""}</span>
        <div className="text-sm text-white">“{v.gancho}”</div>
      </summary>
      <pre className="whitespace-pre-wrap text-sm text-neutral-300 mt-2 font-sans">{v.guion}</pre>
      <div className="text-sm text-neutral-400 mt-2">{v.texto_post}</div>
      <div className="text-xs text-sky-300 mt-1">{v.hashtags}</div>
      <div className="flex flex-wrap items-center gap-2 mt-3">
        <button onClick={() => navigator.clipboard?.writeText(`${v.texto_post}\n\n${v.hashtags}`)} className="rounded-lg border border-borde px-3 py-1.5 text-xs">Copiar texto</button>
        {v.estado === "listo" && <button onClick={() => hacer({ accion: "video", id: v.id, estado: "publicado" }, "Marcado como publicado. Lo empiezo a medir.")} className="rounded-lg bg-marino-700 px-3 py-1.5 text-xs text-white">Ya lo publiqué</button>}
        {["publicado", "pego"].includes(v.estado) && (
          <>
            <input value={vistas} onChange={(e) => setVistas(e.target.value)} inputMode="numeric" placeholder="vistas" className="w-24 rounded-lg bg-black border border-borde px-2 py-1 text-xs" />
            <button onClick={() => hacer({ accion: "video", id: v.id, vistas }, "Vistas guardadas.")} className="rounded-lg border border-borde px-3 py-1.5 text-xs">Guardar vistas</button>
          </>
        )}
      </div>
    </details>
  );
}

// Conexiones: Shopify, WhatsApp de la tienda, Notion y reglas
const CAMPOS = [
  ["tienda_nombre", "Nombre de la tienda", "Ej.: Casa Bonita"],
  ["tienda_rubro", "¿Qué vende? (rubro)", "Ej.: deco y organización para el hogar"],
  ["shopify_tienda", "Tu tienda Shopify", "tutienda.myshopify.com"],
  ["shopify_client_id", "Shopify · Client ID", ""],
  ["shopify_client_secret", "Shopify · Client secret", ""],
  ["tienda_whatsapp_phone_id", "WhatsApp de la tienda · Phone number ID", "de Meta → WhatsApp → API Setup"],
  ["notion_token", "Notion · token de integración (opcional)", "ntn_…"],
  ["notion_pagina", "Notion · link de la página (opcional)", "https://www.notion.so/…"],
  ["tienda_margen_minimo", "Ganancia mínima por producto (%)", "35"],
  ["tienda_comision_pct", "Comisión de cobro (%)", "6"],
];
function Conexiones({ className, plegado, alGuardar }) {
  const [abierto, setAbierto] = useState(!plegado);
  const [v, setV] = useState({});
  const [autonomo, setAutonomo] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (!abierto) return;
    apiFetch("/api/ajustes").then((r) => {
      if (r.ok) { setV(Object.fromEntries(CAMPOS.map(([k]) => [k, r.ajustes[k] || ""]))); setAutonomo(r.ajustes.tienda_autonomo === "si"); }
    });
  }, [abierto]);
  if (!abierto) return <button onClick={() => setAbierto(true)} className={`${className} rounded-2xl border border-borde p-3 text-sm text-neutral-400 text-left`}>⚙️ Conexiones y reglas (Shopify, WhatsApp, Notion)</button>;
  const guardar = async () => {
    setMsg("Guardando…");
    // Las claves tapadas (••••) no se pisan: el servidor las ignora
    const cambios = { ...Object.fromEntries(Object.entries(v).filter(([, x]) => x !== "")), tienda_autonomo: autonomo ? "si" : "no" };
    const r = await apiFetch("/api/ajustes", { method: "POST", body: JSON.stringify(cambios) });
    if (!r.ok) return setMsg(r.error || "No pude guardar.");
    setMsg("Guardado.");
    if (v.shopify_tienda && v.shopify_client_id) alGuardar();
  };
  return (
    <Caja titulo="⚙️ Conexiones y reglas" className={className} extra={plegado && <button onClick={() => setAbierto(false)} className="text-xs text-neutral-500">cerrar</button>}>
      <p className="text-sm text-neutral-400 mb-3">Pegá las claves y tocá Guardar. Cómo conseguir cada una, paso a paso: <b>OFICINA.md</b>.</p>
      <div className="grid md:grid-cols-2 gap-3">
        {CAMPOS.map(([k, t, ph]) => (
          <label key={k} className="block text-sm"><span className="text-neutral-300">{t}</span>
            <input value={v[k] ?? ""} placeholder={ph} onChange={(e) => setV({ ...v, [k]: e.target.value })} className="mt-1 w-full rounded-lg bg-black border border-borde px-3 py-2" /></label>
        ))}
      </div>
      <label className="flex items-center gap-2 mt-3 text-sm"><input type="checkbox" checked={!!autonomo} onChange={(e) => setAutonomo(e.target.checked)} />
        Modo 100% automático: los agentes publican y cortan productos sin esperar mi OK (si está apagado, te lo dejan para aprobar y siguen con lo demás)</label>
      <div className="flex items-center gap-3 mt-3"><button onClick={guardar} className="rounded-xl bg-marino-700 px-5 py-2.5 text-white">Guardar</button><span className="text-sm text-neutral-400">{msg}</span></div>
    </Caja>
  );
}
