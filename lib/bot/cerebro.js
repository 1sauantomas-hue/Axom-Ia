// El "cerebro" del bot: arma las instrucciones para la IA a partir de nichos.json y bot.json,
// le pregunta a Groq y aplica los controles (precios reales, registro, hablar con humano).
// No envía nada ni guarda nada: eso lo hacen /api/whatsapp y /api/probar.
import bot from "@/config/bot.json";
import { preguntarIA } from "./groq";
import { preciosInventados, buscarServicio, montosEnTexto } from "./precios";

const ZONA = "America/Argentina/Buenos_Aires";
const pesos = (n) => "$" + Number(n).toLocaleString("es-AR");
const TIPOS_SIN_MONTO = ["consulta", "lead", "visita", "reserva"];

function ahoraEnArgentina() {
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: ZONA, weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit",
  }).format(new Date());
}

function rellenar(texto, datos) {
  return texto.replace(/\{(\w+)\}/g, (_, k) => datos[k] ?? "").replace(/\s+([,!.])/g, "$1").replace(/ {2,}/g, " ");
}


export function armarInstrucciones(nicho, negocio, notasDueno = []) {
  const nombreNegocio = negocio?.nombre || nicho.nombre;
  const catalogo = (nicho.servicios || []).map((s) => `- ${s.nombre}: ${s.precio ? pesos(s.precio) : "precio NO cargado: completá precio_desconocido, no digas nada sobre consultar"}`).join("\n");
  return `${rellenar(bot.personalidad, { negocio: nombreNegocio })}

FECHA Y HORA ACTUAL (Argentina): ${ahoraEnArgentina()}

NEGOCIO: ${nombreNegocio} (${nicho.nombre})
HORARIOS: ${nicho.horarios || "consultar"}
INFO: ${nicho.info || "-"}
DATOS QUE NO ESTÁN ACÁ (dirección, pagos, promos): NO los inventes, poné quiere_humano = true.
${nicho.profesionales?.length ? `EQUIPO: ${nicho.profesionales.join(", ")}` : ""}

CATÁLOGO (únicos precios que existen):
${catalogo}
${notasDueno.length ? `
LO QUE EL DUEÑO LE ESCRIBIÓ A ESTE CLIENTE EN ESTA CHARLA (es información CONFIRMADA, vale igual que el catálogo; si el dueño ofreció algo que no está en la lista, SÍ se ofrece y se puede agendar):
${notasDueno.map((t) => `- "${t}"`).join("\n")}` : ""}

PREGUNTAS PARA AGENDAR (de a una):
${(nicho.preguntas_para_agendar || []).map((p) => `- ${p}`).join("\n")}

MENSAJES DE VENTA (usá uno solo si viene bien):
${(nicho.mensajes_venta || []).map((p) => `- ${p}`).join("\n")}

SALUDO DE REFERENCIA (si es el primer mensaje, saludá parecido): ${nicho.saludo || ""}

REGLAS:
${bot.reglas.map((r) => `- ${r}`).join("\n")}
- Los mensajes que empiezan con [Dueño] los escribió el dueño en persona: lo que dijo (precios, horarios, servicios) vale como dato CONFIRMADO, usalo sin marcar precio_desconocido. Nunca escribas [Dueño] vos.

TIPOS DE REGISTRO PERMITIDOS: ${(nicho.registros || []).join(", ")}

RESPONDÉ SIEMPRE con un JSON así, sin nada más:
{
  "respuesta": "el mensaje para el cliente",
  "quiere_humano": false,
  "precio_desconocido": null,
  "registro": null
}
- "precio_desconocido": texto con lo que preguntaron si NO está en el catálogo; si no, null.
- "registro": SOLO cuando el cliente confirmó todo. Formato:
  {"tipo": "uno de los permitidos", "servicio": "nombre exacto del catálogo", "fecha": "AAAA-MM-DDTHH:MM" o null, "cliente": "nombre", "profesional": "nombre o null", "nota": "detalles extra o null"}`;
}

function convertirFecha(f) {
  if (!f) return null;
  const conZona = /[zZ]|[+-]\d\d:?\d\d$/.test(f) ? f : `${f.length === 16 ? f + ":00" : f}-03:00`;
  const d = new Date(conZona);
  return isNaN(d) ? null : d.toISOString();
}

// Si el servicio no está en la lista pero el dueño dio el precio en el chat, se usa ese precio
function precioDelDueno(servicio, notasDueno) {
  const limpiar = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const palabras = limpiar(servicio).split(/\W+/).filter((w) => w.length > 3);
  for (const nota of [...notasDueno].reverse()) {
    if (palabras.some((w) => limpiar(nota).includes(w))) { const m = montosEnTexto(nota); if (m.length) return m[0]; }
  }
  return null;
}

function armarEvento(registro, nicho, nombreCliente, notasDueno = []) {
  if (!registro || !nicho.registros?.includes(registro.tipo)) return null;
  const servicio = buscarServicio(registro.servicio, nicho);
  const tipo = registro.tipo;
  return {
    tipo,
    servicio: servicio?.nombre || registro.servicio || null,
    // El monto SIEMPRE sale de nichos.json, nunca de lo que dice la IA
    monto: TIPOS_SIN_MONTO.includes(tipo) ? null : servicio?.precio ? Number(servicio.precio) : precioDelDueno(registro.servicio, notasDueno),
    fecha: convertirFecha(registro.fecha),
    cliente: registro.cliente || nombreCliente || null,
    profesional: registro.profesional && nicho.profesionales?.includes(registro.profesional) ? registro.profesional : null,
    estado: tipo === "membresia" ? "activa" : tipo === "lead" ? "nuevo" : "confirmado",
    nota: registro.nota || null,
  };
}

/**
 * Procesa un mensaje entrante.
 * @returns {{ respuesta: string|null, silencio?: boolean, botones: Array, eventos: Array }}
 */
export async function procesarMensaje({ nicho, negocio, nombreCliente, texto, botonId, historial = [] }) {
  const primerNombre = (nombreCliente || "").split(" ")[0];
  const nombreNegocio = negocio?.nombre || nicho.nombre;
  // Cuando hace falta una persona: el bot NO le dice nada al cliente. Se queda en silencio en ese chat
  // y en el CRM del dueño aparece "Se necesita tu intervención". El dueño responde desde el CRM.
  const intervencion = (tipo, motivo, servicio = null) => ({
    respuesta: null,
    silencio: true,
    botones: [],
    eventos: [{ tipo, estado: "pendiente", cliente: nombreCliente || null, servicio, nota: motivo }],
  });
  const avisarAlDueno = (motivo) => intervencion("humano", motivo);

  // (compatibilidad: botón viejo "Hablar con humano" de mensajes anteriores)
  if (botonId === "humano") {
    const ultimo = [...historial].reverse().find((m) => m.rol === "user")?.texto;
    return avisarAlDueno(ultimo ? `Último mensaje: "${ultimo}"` : "Pidió hablar con una persona");
  }
  if (!texto) return { respuesta: bot.mensaje_no_texto, botones: [], eventos: [] };

  // 2) Le preguntamos a la IA
  let ia;
  try {
    const mensajes = [
      { role: "system", content: armarInstrucciones(nicho, negocio, historial.filter((m) => m.rol === "dueno").map((m) => m.texto).slice(-5)) },
      ...historial.slice(-bot.max_mensajes_historial).map((m) => ({ role: m.rol === "user" ? "user" : "assistant", content: m.rol === "dueno" ? `[Dueño]: ${m.texto}` : m.texto })),
      { role: "user", content: nombreCliente ? `[${nombreCliente}]: ${texto}` : texto },
    ];
    ia = await preguntarIA(mensajes);
  } catch (e) {
    console.error("Error IA:", e.message);
    // Si la IA falla, el dueño se entera para responderle él
    return { ...avisarAlDueno(`El bot no pudo responder: "${texto}"`), error: e.message };
  }

  // 3) Pidió humano (o está enojado)
  if (ia.quiere_humano) return avisarAlDueno(`Consulta: "${texto}"`);

  const respuesta = String(ia.respuesta || "").trim();
  if (!respuesta) return avisarAlDueno(`El bot no supo qué responder: "${texto}"`);
  const eventos = [];

  // 4) Control de precios: si preguntan algo sin precio cargado, o la IA quiso inventar un monto,
  //    el bot no responde y el dueño interviene.
  const montosDelDueno = historial.filter((m) => m.rol === "dueno").flatMap((m) => montosEnTexto(m.texto));
  const inventados = preciosInventados(respuesta, nicho, montosDelDueno);
  // Si el dueño ya habló de eso en este chat (ej. "la tintura sale $9.000"), no es desconocido
  const limpiarTxt = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const textoDueno = limpiarTxt(historial.filter((m) => m.rol === "dueno").map((m) => m.texto).join(" "));
  const yaLoRespondioElDueno = typeof ia.precio_desconocido === "string" && textoDueno &&
    limpiarTxt(ia.precio_desconocido).split(/\W+/).some((w) => w.length > 3 && textoDueno.includes(w));
  if (inventados.length || (ia.precio_desconocido && !yaLoRespondioElDueno)) {
    return intervencion("precio_a_confirmar",
      `Preguntó: "${texto}"` + (inventados.length ? ` (la IA quiso decir ${inventados.map(pesos).join(", ")}, que no está en tu lista)` : ""),
      typeof ia.precio_desconocido === "string" ? ia.precio_desconocido : null);
  }

  // 5) Registro confirmado (turno, pedido, reserva...)
  const evento = armarEvento(ia.registro, nicho, nombreCliente, historial.filter((m) => m.rol === "dueno").map((m) => m.texto));
  if (evento) eventos.push(evento);

  return { respuesta, botones: [], eventos };
}
