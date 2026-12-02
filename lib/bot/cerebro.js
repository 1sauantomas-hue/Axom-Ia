// El "cerebro" del bot: arma las instrucciones para la IA a partir de nichos.json y bot.json,
// le pregunta a Groq y aplica los controles (precios reales, registro, hablar con humano).
// No envía nada ni guarda nada: eso lo hacen /api/whatsapp y /api/probar.
import bot from "@/config/bot.json";
import { preguntarIA } from "./groq";
import { preciosInventados, buscarServicio } from "./precios";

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

export function linkHumano(numero) {
  const digitos = String(numero || "").replace(/\D/g, "");
  if (!digitos) return "";
  return `https://wa.me/${digitos}`;
}

export function armarInstrucciones(nicho, negocio) {
  const nombreNegocio = negocio?.nombre || nicho.nombre;
  const catalogo = (nicho.servicios || []).map((s) => `- ${s.nombre}: ${s.precio ? pesos(s.precio) : "precio NO cargado (decí que lo confirmás con el dueño)"}`).join("\n");
  return `${rellenar(bot.personalidad, { negocio: nombreNegocio })}

FECHA Y HORA ACTUAL (Argentina): ${ahoraEnArgentina()}

NEGOCIO: ${nombreNegocio} (${nicho.nombre})
HORARIOS: ${nicho.horarios || "consultar"}
INFO: ${nicho.info || "-"}
DATOS QUE NO ESTÁN ACÁ (dirección, pagos, promos): NO los inventes, decí que lo consultás.
${nicho.profesionales?.length ? `EQUIPO: ${nicho.profesionales.join(", ")}` : ""}

CATÁLOGO (únicos precios que existen):
${catalogo}

PREGUNTAS PARA AGENDAR (de a una):
${(nicho.preguntas_para_agendar || []).map((p) => `- ${p}`).join("\n")}

MENSAJES DE VENTA (usá uno solo si viene bien):
${(nicho.mensajes_venta || []).map((p) => `- ${p}`).join("\n")}

SALUDO DE REFERENCIA (si es el primer mensaje, saludá parecido): ${nicho.saludo || ""}

REGLAS:
${bot.reglas.map((r) => `- ${r}`).join("\n")}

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

function armarEvento(registro, nicho, nombreCliente) {
  if (!registro || !nicho.registros?.includes(registro.tipo)) return null;
  const servicio = buscarServicio(registro.servicio, nicho);
  const tipo = registro.tipo;
  return {
    tipo,
    servicio: servicio?.nombre || registro.servicio || null,
    // El monto SIEMPRE sale de nichos.json, nunca de lo que dice la IA
    monto: servicio?.precio && !TIPOS_SIN_MONTO.includes(tipo) ? Number(servicio.precio) : null,
    fecha: convertirFecha(registro.fecha),
    cliente: registro.cliente || nombreCliente || null,
    profesional: registro.profesional && nicho.profesionales?.includes(registro.profesional) ? registro.profesional : null,
    estado: tipo === "membresia" ? "activa" : tipo === "lead" ? "nuevo" : "confirmado",
    nota: registro.nota || null,
  };
}

/**
 * Procesa un mensaje entrante.
 * @returns {{ respuesta: string, botones: Array, eventos: Array }}
 */
export async function procesarMensaje({ nicho, negocio, nombreCliente, texto, botonId, historial = [] }) {
  const primerNombre = (nombreCliente || "").split(" ")[0];
  const nombreNegocio = negocio?.nombre || nicho.nombre;
  const botonHumano = { id: "humano", titulo: bot.boton_humano };

  const derivarAHumano = (motivo) => {
    const link = linkHumano(negocio?.whatsapp_humano);
    const plantilla = link ? bot.mensaje_humano : bot.mensaje_humano_sin_link;
    return {
      respuesta: rellenar(plantilla, { nombre: primerNombre, negocio: nombreNegocio, link_humano: link }),
      botones: [],
      eventos: [{ tipo: "humano", estado: "pendiente", cliente: nombreCliente || null, nota: motivo }],
    };
  };

  // 1) Tocó el botón "Hablar con humano"
  if (botonId === "humano") {
    const ultimo = [...historial].reverse().find((m) => m.rol === "user")?.texto;
    return derivarAHumano(ultimo ? `Último mensaje: "${ultimo}"` : "Pidió hablar con una persona");
  }
  if (!texto) return { respuesta: bot.mensaje_no_texto, botones: [botonHumano], eventos: [] };

  // 2) Le preguntamos a la IA
  let ia;
  try {
    const mensajes = [
      { role: "system", content: armarInstrucciones(nicho, negocio) },
      ...historial.slice(-bot.max_mensajes_historial).map((m) => ({ role: m.rol === "user" ? "user" : "assistant", content: m.texto })),
      { role: "user", content: nombreCliente ? `[${nombreCliente}]: ${texto}` : texto },
    ];
    ia = await preguntarIA(mensajes);
  } catch (e) {
    console.error("Error IA:", e.message);
    return { respuesta: bot.mensaje_error, botones: [botonHumano], eventos: [], error: e.message };
  }

  // 3) Pidió humano (o está enojado)
  if (ia.quiere_humano) return derivarAHumano(`Pidió humano: "${texto}"`);

  let respuesta = String(ia.respuesta || "").trim() || bot.mensaje_error;
  const eventos = [];

  // 4) Control de precios: si la IA dijo un monto que no está en nichos.json, se reemplaza
  const inventados = preciosInventados(respuesta, nicho);
  if (inventados.length || ia.precio_desconocido) {
    if (inventados.length) respuesta = bot.mensaje_sin_precio;
    eventos.push({
      tipo: "precio_a_confirmar",
      estado: "pendiente",
      cliente: nombreCliente || null,
      servicio: typeof ia.precio_desconocido === "string" ? ia.precio_desconocido : null,
      nota: `Preguntó: "${texto}"` + (inventados.length ? ` (bloqueado: la IA quiso decir ${inventados.map(pesos).join(", ")})` : ""),
    });
  }

  // 5) Registro confirmado (turno, pedido, reserva...)
  const evento = armarEvento(ia.registro, nicho, nombreCliente);
  if (evento) eventos.push(evento);

  return { respuesta, botones: [botonHumano], eventos };
}
