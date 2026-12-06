// Foto completa de LA OFICINA en este momento (la usan la página de la PC, el CRM del celular y Notion).
import { supabaseAdmin as db } from "@/lib/supabaseAdmin";
import { AGENTES, reglas, ganancia, pesos } from "./registro";

const ZONA = "America/Argentina/Buenos_Aires";
function inicioDeHoy() {
  const hoy = new Date().toLocaleDateString("en-CA", { timeZone: ZONA }); // AAAA-MM-DD
  return new Date(`${hoy}T00:00:00-03:00`).toISOString();
}

export async function estadoOficina() {
  const r = await reglas();
  const desdeHoy = inicioDeHoy();
  const hace30 = new Date(Date.now() - 30 * 86400000).toISOString();
  const [agentes, actividad, productos, contenido, clientes, ventas, carritos, chats, casos, aprobaciones, motor] = await Promise.all([
    db.from("tienda_agentes").select("*"),
    db.from("tienda_actividad").select("*").order("created_at", { ascending: false }).limit(80),
    db.from("tienda_productos").select("*").order("updated_at", { ascending: false }).limit(200),
    db.from("tienda_contenido").select("*").order("created_at", { ascending: false }).limit(60),
    db.from("tienda_clientes").select("*").order("created_at", { ascending: false }).limit(100),
    db.from("tienda_ventas").select("*").gte("created_at", hace30).order("created_at", { ascending: false }).limit(2000),
    db.from("tienda_carritos").select("*").order("updated_at", { ascending: false }).limit(60),
    db.from("tienda_chats").select("*").order("created_at", { ascending: false }).limit(120),
    db.from("tienda_casos").select("*").order("created_at", { ascending: false }).limit(40),
    db.from("tienda_aprobaciones").select("*").eq("estado", "pendiente").order("created_at", { ascending: false }),
    db.from("ajustes").select("clave, valor").in("clave", ["motor_encendido", "motor_ultima_ronda", "motor_rondas"]),
  ]);
  const listaVentas = ventas.data || [];
  const hoy = listaVentas.filter((v) => v.created_at >= desdeHoy);
  const suma = (l, f) => l.reduce((s, x) => s + f(x), 0);
  const m = Object.fromEntries((motor.data || []).map((x) => [x.clave, x.valor]));

  // Lo que se está vendiendo AHORA (últimas 3 h)
  const recientes = {};
  for (const v of listaVentas.filter((v) => Date.now() - new Date(v.created_at) < 3 * 3600000))
    for (const it of v.items || []) recientes[it.titulo] = (recientes[it.titulo] || 0) + it.cantidad;

  // Conversaciones agrupadas por cliente
  const convs = {};
  for (const c of chats.data || []) {
    (convs[c.telefono] ||= { telefono: c.telefono, nombre: c.nombre, mensajes: [] }).mensajes.unshift(c);
    if (c.nombre && !convs[c.telefono].nombre) convs[c.telefono].nombre = c.nombre;
  }

  const porAgente = Object.fromEntries((agentes.data || []).map((a) => [a.id, a]));
  return {
    reglas: r,
    motor: { encendido: m.motor_encendido === "si", ultimaRonda: m.motor_ultima_ronda || null, rondas: Number(m.motor_rondas || 0) },
    agentes: AGENTES.map((a) => ({ ...a, ...(porAgente[a.id] || {}), nombre: a.nombre, rol: a.rol })),
    actividad: actividad.data || [],
    productos: productos.data || [],
    contenido: contenido.data || [],
    clientes: clientes.data || [],
    ventas: listaVentas.slice(0, 50),
    carritos: carritos.data || [],
    conversaciones: Object.values(convs).slice(0, 20),
    casos: casos.data || [],
    aprobaciones: aprobaciones.data || [],
    vendiendoAhora: Object.entries(recientes).sort((a, b) => b[1] - a[1]).slice(0, 5),
    dinero: {
      ventasHoy: suma(hoy, (v) => Number(v.total)),
      pedidosHoy: hoy.length,
      gananciaHoy: suma(hoy, (v) => ganancia(v, r.comision)),
      ventas30: suma(listaVentas, (v) => Number(v.total)),
      ganancia30: suma(listaVentas, (v) => ganancia(v, r.comision)),
      recuperadoHoy: suma(hoy.filter((v) => v.recuperada), (v) => Number(v.total)),
      gastoSistema: 0,
    },
  };
}

// Versión en texto para Notion (una sección por bloque)
export function resumenTexto(e) {
  const hora = new Date().toLocaleString("es-AR", { timeZone: ZONA });
  const d = e.dinero;
  const prod = (est) => e.productos.filter((p) => p.estado === est).slice(0, 10).map((p) => `  • ${p.titulo} — ${pesos(p.precio)}${p.ventas ? ` · ${p.ventas} vendidos` : ""}`).join("\n") || "  —";
  return [
    `Actualizado: ${hora}\nVentas de hoy: ${pesos(d.ventasHoy)} (${d.pedidosHoy} pedidos)\nGanancia de hoy: ${pesos(d.gananciaHoy)}\nSe está vendiendo ahora: ${e.vendiendoAhora.map(([t, n]) => `${t} (${n})`).join(", ") || "esperando la próxima venta"}\nÚltimo: ${e.actividad.slice(0, 5).map((a) => a.texto).join("\n        ")}`,
    e.agentes.map((a) => `${a.nombre}: ${a.tarea || "arrancando"}${a.foco ? `  [foco: ${a.foco}]` : ""}`).join("\n"),
    `INVESTIGANDO:\n${prod("investigando")}\nSUBIENDO:\n${prod("subiendo")}\nVENDIENDO:\n${prod("vendiendo")}\nCORTADOS:\n${prod("cortado")}`,
    e.contenido.slice(0, 10).map((v) => `[${v.estado}] ${v.gancho}${v.vistas ? ` · ${v.vistas} vistas` : ""}`).join("\n") || "—",
    e.conversaciones.slice(0, 8).map((c) => `${c.nombre || c.telefono}: “${c.mensajes.at(-1)?.texto?.slice(0, 80)}”`).join("\n") || "—",
    `Hoy: ventas ${pesos(d.ventasHoy)} · ganancia ${pesos(d.gananciaHoy)} · recuperado de carritos ${pesos(d.recuperadoHoy)}\n30 días: ventas ${pesos(d.ventas30)} · ganancia ${pesos(d.ganancia30)}\nGasto del sistema: $0`,
    e.aprobaciones.map((a) => `${a.urgente ? "🔴 " : ""}${a.titulo} — ${a.detalle || ""}`).join("\n") || "Nada pendiente. Los agentes siguen trabajando.",
  ];
}
