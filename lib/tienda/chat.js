// VENDEDOR DE CHAT + ATENCIÓN: contestan al instante cada mensaje que entra al WhatsApp de la tienda.
// El vendedor vende y maneja objeciones; atención resuelve reclamos, envíos y devoluciones. Tono argentino.
import { supabaseAdmin as db } from "@/lib/supabaseAdmin";
import { preguntarIA } from "@/lib/bot/groq";
import { enviar, marcarLeido } from "@/lib/bot/whatsapp";
import { anotar, ahora, pedirAprobacion, reglas, pesos } from "./registro";
import { guardarCliente } from "./entradas";

const VENTANA_GRATIS = 24 * 3600 * 1000; // WhatsApp: responder dentro de las 24 hs es gratis

async function catalogo() {
  const { data } = await db.from("tienda_productos").select("titulo, precio, precio_tachado, link, ventas")
    .eq("estado", "vendiendo").order("ventas", { ascending: false }).limit(15);
  return (data || []).map((p) => `- ${p.titulo}: ${pesos(p.precio)}${p.precio_tachado ? ` (antes ${pesos(p.precio_tachado)})` : ""}${p.link ? ` → ${p.link}` : ""}`).join("\n") || "- (catálogo cargándose: ofrecé ayudar y pedí qué busca)";
}

async function historial(telefono) {
  const { data } = await db.from("tienda_chats").select("rol, texto").eq("telefono", telefono)
    .gte("created_at", new Date(Date.now() - 3 * 86400000).toISOString()).order("created_at", { ascending: false }).limit(12);
  return (data || []).reverse();
}

export async function contestar({ telefono, nombre, texto }) {
  const r = await reglas();
  const instrucciones = `Sos el equipo de ventas y atención de "${r.nombre}" (tienda online de ${r.rubro}) por WhatsApp.
Hablás en argentino (vos, che, dale, genial), cálido, corto (máx 3-4 líneas), con 1 emoji como mucho.
CATÁLOGO REAL (no inventes productos ni precios fuera de esta lista):
${await catalogo()}

Elegí quién responde:
- "vendedor": consultas, dudas, precios, "¿lo tienen?", objeciones (caro, desconfianza, envío). Objetivo: CERRAR la venta. Respondé la objeción, mostrá el beneficio, mandá el link del producto y proponé el siguiente paso ("¿te lo reservo?", "¿te paso el link para pagar?").
- "atencion": reclamos, dónde está mi pedido, cambios, devoluciones, problemas. Pedí número de pedido si falta, mostrá empatía, explicá el próximo paso. Si es plata devuelta, un enojo fuerte o algo que no podés resolver, marcá necesita_dueno=true y decí que lo pasás al encargado.
Nunca prometas cosas que no están acá (descuentos, plazos exactos de envío).

Respondé SOLO con JSON: {"agente":"vendedor"|"atencion","respuesta":"...","caso":null | {"tipo":"reclamo"|"envio"|"devolucion"|"otro","resumen":"...","necesita_dueno":true|false},"intencion_compra":0-100}`;
  const h = await historial(telefono);
  const salida = await preguntarIA([
    { role: "system", content: instrucciones },
    ...h.map((m) => ({ role: m.rol === "user" ? "user" : "assistant", content: m.texto })),
    { role: "user", content: `${nombre ? `[${nombre}] ` : ""}${texto}` },
  ], { max_tokens: 400 });
  return {
    agente: salida.agente === "atencion" ? "atencion" : "chat",
    respuesta: String(salida.respuesta || "¡Hola! Ya te respondo 🙌").slice(0, 1500),
    caso: salida.caso || null,
    intencion: Number(salida.intencion_compra || 0),
  };
}

// Mensaje entrante del WhatsApp de la tienda (lo llama /api/whatsapp)
export async function atenderMensajeTienda({ phoneId, msg, nombre }) {
  const telefono = msg.from;
  const texto = msg.type === "text" ? msg.text?.body?.trim()
    : msg.type === "interactive" ? msg.interactive?.button_reply?.title : `[${msg.type}]`;
  const { error } = await db.from("tienda_chats").insert({ telefono, nombre, rol: "user", texto: texto || "[mensaje]", wamid: msg.id });
  if (error?.code === "23505") return; // repetido
  marcarLeido(phoneId, msg.id).catch(() => {});

  const cliente = await guardarCliente({ nombre, telefono, origen: "whatsapp" });
  if (cliente?.estado === "nuevo") await db.from("tienda_clientes").update({ estado: "conversando" }).eq("id", cliente.id);

  await ahora("chat", `Respondiendo a ${nombre || telefono}`);
  const r = await contestar({ telefono, nombre, texto: texto || "" });
  await enviar(phoneId, telefono, r.respuesta);
  await db.from("tienda_chats").insert({ telefono, nombre, rol: "assistant", agente: r.agente, texto: r.respuesta });
  await ahora(r.agente, `Le contesté a ${nombre || telefono}`, { hecha: true });

  if (r.caso) {
    const estado = r.caso.necesita_dueno ? "necesita_al_dueno" : "abierto";
    const { data: caso } = await db.from("tienda_casos").insert({ telefono, cliente: nombre, tipo: r.caso.tipo, estado, resumen: r.caso.resumen }).select().single();
    await anotar("atencion", `Caso de ${r.caso.tipo} de ${nombre || telefono}: ${r.caso.resumen}`, r.caso.necesita_dueno ? "alerta" : "info");
    if (r.caso.necesita_dueno) await pedirAprobacion({ agente: "atencion", tipo: "caso", titulo: `${nombre || telefono}: ${r.caso.tipo}`, detalle: r.caso.resumen, ref_id: caso?.id, urgente: true });
  } else if (r.intencion >= 70) {
    await anotar("chat", `🔥 ${nombre || telefono} está por comprar (intención ${r.intencion}%). Cerrando.`, "venta");
  }
}

export async function ventanaAbierta(telefono) {
  if (!telefono) return false;
  const { data } = await db.from("tienda_chats").select("created_at").eq("telefono", telefono).eq("rol", "user")
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  return data ? Date.now() - new Date(data.created_at) < VENTANA_GRATIS : false;
}
