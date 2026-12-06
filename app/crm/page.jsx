"use client";
// CRM en el celular: se actualiza solo, todo el día. Clientes nuevos, ventas nuevas, carritos recuperados.
// Se instala como app: en el celular, menú del navegador → "Agregar a la pantalla de inicio".
import { useState } from "react";
import Link from "next/link";
import { Cargando } from "@/components/ui";
import { useSesion } from "@/components/useSesion";
import { useOficina, pesos, haceCuanto } from "@/components/useOficina";

const PESTANAS = [["inicio", "Hoy"], ["ventas", "Ventas"], ["clientes", "Clientes"], ["carritos", "Carritos"], ["chats", "Chats"]];
const ESTADO_CARRITO = { abierto: "En curso", abandonado: "Abandonado", contactado: "Lo estamos buscando", recuperado: "✅ Recuperado", comprado: "Compró", perdido: "Perdido" };

export default function Crm() {
  const { cargando } = useSesion({ requerido: "admin" });
  const { datos: d, error, accion } = useOficina(!cargando);
  const [tab, setTab] = useState("inicio");
  if (cargando || (!d && !error)) return <Cargando />;
  if (!d) return <div className="min-h-screen bg-black text-red-300 p-6">{error}</div>;

  const hoy = new Date().toLocaleDateString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" });
  const esHoy = (f) => new Date(f).toLocaleDateString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" }) === hoy;
  const nuevosHoy = d.clientes.filter((c) => esHoy(c.created_at));
  const recuperados = d.carritos.filter((c) => c.estado === "recuperado");

  return (
    <div className="min-h-screen bg-black text-neutral-200 pb-24">
      <header className="sticky top-0 z-10 bg-black/95 border-b border-borde px-4 pt-4 pb-3">
        <div className="flex items-center justify-between">
          <b className="text-white text-lg">CRM · {d.reglas.nombre}</b>
          <span className={`text-xs flex items-center gap-1.5 ${d.motor.encendido ? "text-emerald-300" : "text-neutral-500"}`}>
            <span className={`h-2 w-2 rounded-full ${d.motor.encendido ? "bg-emerald-400 animate-pulse" : "bg-neutral-600"}`} />{d.motor.encendido ? "Agentes trabajando" : "Oficina apagada"}
          </span>
        </div>
      </header>

      <main className="px-4 pt-4 space-y-3">
        {tab === "inicio" && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Dato t="Vendido hoy" v={pesos(d.dinero.ventasHoy)} s={`${d.dinero.pedidosHoy} pedidos`} c="text-emerald-300" />
              <Dato t="Ganancia hoy" v={pesos(d.dinero.gananciaHoy)} />
              <Dato t="Clientes nuevos hoy" v={nuevosHoy.length} />
              <Dato t="Recuperado hoy" v={pesos(d.dinero.recuperadoHoy)} c="text-sky-300" />
            </div>
            {d.aprobaciones.length > 0 && (
              <div className="rounded-2xl border border-amber-800/60 p-3">
                <div className="text-sm text-amber-200 mb-2">Para aprobar ({d.aprobaciones.length}) — los agentes siguen trabajando igual</div>
                {d.aprobaciones.slice(0, 5).map((a) => (
                  <div key={a.id} className="py-2 border-t border-borde first:border-0">
                    <div className="text-base">{a.urgente && "🔴 "}{a.titulo}</div>
                    <div className="text-sm text-neutral-500">{a.detalle}</div>
                    <div className="flex gap-2 mt-2">
                      <button onClick={() => accion({ accion: "aprobar", id: a.id, si: true })} className="flex-1 rounded-xl bg-emerald-700 py-3 text-white">{a.tipo === "caso" ? "Resuelto" : "Aprobar"}</button>
                      {a.tipo !== "caso" && <button onClick={() => accion({ accion: "aprobar", id: a.id, si: false })} className="flex-1 rounded-xl border border-borde py-3">No</button>}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="rounded-2xl border border-borde p-3">
              <div className="text-xs text-neutral-500 mb-2">LO ÚLTIMO</div>
              {d.actividad.slice(0, 15).map((a) => <div key={a.id} className="text-sm py-1.5 border-t border-borde first:border-0"><span className="text-neutral-500 text-xs">{haceCuanto(a.created_at)} · {a.agente}</span><div>{a.texto}</div></div>)}
            </div>
          </>
        )}

        {tab === "ventas" && d.ventas.map((v) => (
          <Fila key={v.id} arriba={`${v.numero || "Venta"} · ${v.cliente}`} abajo={(v.items || []).map((i) => `${i.cantidad}× ${i.titulo}`).join(", ")} derecha={pesos(v.total)} chip={v.recuperada ? "Recuperada" : null} cuando={v.created_at} />
        ))}
        {tab === "clientes" && d.clientes.map((c) => (
          <Fila key={c.id} arriba={c.nombre || c.email || c.telefono} abajo={[c.telefono, c.email, c.origen].filter(Boolean).join(" · ")} derecha={c.compras ? `${c.compras} compra${c.compras > 1 ? "s" : ""}` : c.estado} chip={esHoy(c.created_at) ? "Nuevo" : null} cuando={c.created_at}
            link={c.telefono ? `https://wa.me/${c.telefono}` : null} />
        ))}
        {tab === "carritos" && (
          <>
            <div className="text-sm text-neutral-400">Recuperados: <b className="text-sky-300">{recuperados.length}</b> · {pesos(recuperados.reduce((s, c) => s + Number(c.total), 0))}</div>
            {d.carritos.map((c) => <Fila key={c.id} arriba={c.cliente || c.email || c.telefono || "Sin datos"} abajo={(c.items || []).map((i) => i.titulo).join(", ")} derecha={pesos(c.total)} chip={ESTADO_CARRITO[c.estado]} cuando={c.updated_at} />)}
          </>
        )}
        {tab === "chats" && d.conversaciones.map((c) => (
          <Fila key={c.telefono} arriba={c.nombre || c.telefono} abajo={c.mensajes.at(-1)?.texto} cuando={c.mensajes.at(-1)?.created_at} link={`https://wa.me/${c.telefono}`} />
        ))}
        {tab !== "inicio" && <Vacio tab={tab} d={d} />}
        <Link href="/tienda" className="block text-center text-sm text-neutral-500 pt-4">Abrir LA OFICINA completa</Link>
      </main>

      <nav className="fixed bottom-0 inset-x-0 bg-black border-t border-borde grid grid-cols-5">
        {PESTANAS.map(([id, t]) => <button key={id} onClick={() => setTab(id)} className={`py-4 text-sm ${tab === id ? "text-white font-semibold" : "text-neutral-500"}`}>{t}</button>)}
      </nav>
    </div>
  );
}

const Dato = ({ t, v, s, c = "text-white" }) => (
  <div className="rounded-2xl border border-borde bg-superficie p-3"><div className="text-xs text-neutral-500">{t}</div><div className={`text-2xl font-semibold ${c}`}>{v}</div>{s && <div className="text-xs text-neutral-500">{s}</div>}</div>
);
function Fila({ arriba, abajo, derecha, chip, cuando, link }) {
  const cont = (
    <div className="rounded-2xl border border-borde bg-superficie p-3 flex gap-3">
      <div className="min-w-0 flex-1"><div className="text-base text-white truncate">{arriba}</div><div className="text-sm text-neutral-400 line-clamp-2">{abajo}</div><div className="text-xs text-neutral-600 mt-1">{haceCuanto(cuando)}</div></div>
      <div className="text-right shrink-0">{derecha && <div className="text-base text-emerald-300">{derecha}</div>}{chip && <div className="text-xs mt-1 rounded-full border border-borde px-2 py-0.5">{chip}</div>}</div>
    </div>
  );
  return link ? <a href={link} target="_blank" className="block">{cont}</a> : cont;
}
function Vacio({ tab, d }) {
  const n = { ventas: d.ventas, clientes: d.clientes, carritos: d.carritos, chats: d.conversaciones }[tab];
  return n?.length ? null : <div className="text-center text-neutral-500 py-10">Todavía nada. Aparece acá solo, en el momento.</div>;
}
