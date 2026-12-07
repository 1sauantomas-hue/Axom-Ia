// Webhook de WhatsApp Cloud API (oficial de Meta).
// Meta llama a esta dirección cada vez que alguien le escribe a un número del bot.
import crypto from "crypto";
import { procesarMensaje } from "@/lib/bot/cerebro";
import { enviar, enviarBotonLink, marcarLeido } from "@/lib/bot/whatsapp";
import { nichoDelNegocio } from "@/lib/negocioDatos";
import { avisarNegocio } from "@/lib/push";
import { chatEnPausa } from "@/lib/bot/intervencion";
import { getAjustes } from "@/lib/ajustes";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { urlBase } from "@/lib/urls";
import {
  obtenerNegocio, guardarMensajeEntrante, guardarRespuesta, leerHistorial, guardarEventos,
  buscarDuenoPorTelefono, linkCambiarClave, marcarWebhookRecibido,
} from "@/lib/bot/datos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

// 1) Verificación: Meta comprueba que el webhook es tuyo
export async function GET(req) {
  const p = new URL(req.url).searchParams;
  const { whatsapp_verify_token } = await getAjustes({ fresco: true });
  if (p.get("hub.mode") === "subscribe" && whatsapp_verify_token && p.get("hub.verify_token") === whatsapp_verify_token) {
    return new Response(p.get("hub.challenge"), { status: 200 });
  }
  return new Response("La palabra de verificación no coincide con la de Ajustes", { status: 403 });
}

function firmaValida(cuerpo, firma, secreto) {
  if (!secreto) return true; // sin clave secreta cargada no se verifica (recomendado cargarla)
  if (!firma) return false;
  const esperada = "sha256=" + crypto.createHmac("sha256", secreto).update(cuerpo).digest("hex");
  return esperada.length === firma.length && crypto.timingSafeEqual(Buffer.from(esperada), Buffer.from(firma));
}

const limpiar = (s = "") => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const pideCambiarClave = (t) => /olvide (mi )?(contrasena|clave)|cambiar (mi )?(contrasena|clave)/.test(limpiar(t));

// 2) Llega un mensaje
export async function POST(req) {
  const cuerpo = await req.text();
  const ajustes = await getAjustes();
  if (!firmaValida(cuerpo, req.headers.get("x-hub-signature-256"), ajustes.whatsapp_app_secret)) {
    return new Response("Firma inválida", { status: 401 });
  }
  if (!supabaseAdmin) return new Response("ok");

  let datos;
  try { datos = JSON.parse(cuerpo); } catch { return new Response("ok"); }
  const base = urlBase(req);

  for (const entrada of datos.entry || []) {
    for (const cambio of entrada.changes || []) {
      const v = cambio.value || {};
      const phoneId = v.metadata?.phone_number_id;
      if (v.messages?.length) await marcarWebhookRecibido().catch(() => {});
      for (const msg of v.messages || []) {
        try {
          await atender({ msg, phoneId, base, nombre: v.contacts?.find((c) => c.wa_id === msg.from)?.profile?.name });
        } catch (e) {
          console.error("Error atendiendo mensaje:", e);
        }
      }
    }
  }
  return new Response("ok", { status: 200 }); // siempre 200 para que Meta no reintente
}

async function atender({ msg, phoneId, nombre, base }) {
  const telefono = msg.from;
  const texto = msg.type === "text" ? msg.text?.body?.trim() : null;
  const botonId = msg.type === "interactive" ? msg.interactive?.button_reply?.id : null;

  const dueno = await buscarDuenoPorTelefono(telefono);

  // "Olvidé mi contraseña": si lo escribe el dueño de un negocio, le mandamos el link
  if (texto && pideCambiarClave(texto)) {
    if (dueno) {
      const link = await linkCambiarClave(dueno.perfil.email, base);
      await enviar(phoneId, telefono, link
        ? `Recibimos tu solicitud para cambiar la contraseña.\n\nIngresá a este link para elegir una nueva (vence en 1 hora):\n${link}\n\nTu email de acceso es: ${dueno.perfil.email}`
        : "No pudimos generar el link en este momento. Intentá nuevamente en un minuto.");
      return;
    }
  }

  // El dueño le escribe a su bot pero todavía no cargó sus precios: le avisamos
  if (dueno && !dueno.negocio.datos_completos) {
    await enviarBotonLink(phoneId, telefono,
      `Hola. Te escribe el asistente de ${dueno.negocio.nombre}.\n\nTe falta cargar tus precios para que tu bot venda bien. Son 3 pasos y lleva menos de 3 minutos.`,
      "Cargar mis precios", `${base}/mi-negocio`);
    return;
  }

  const encontrado = await obtenerNegocio(phoneId);
  if (!encontrado) { console.error("Mensaje para un número que no está asignado a ningún cliente:", phoneId); return; }
  const { negocio } = encontrado;
  const nicho = nichoDelNegocio(encontrado.nicho, negocio);

  const textoGuardado = texto || (botonId ? `[Tocó: ${msg.interactive.button_reply.title}]` : `[${msg.type}]`);
  const historial = await leerHistorial({ negocioId: negocio.id, telefono });
  const esNuevo = await guardarMensajeEntrante({ negocioId: negocio.id, telefono, nombre, texto: textoGuardado, wamid: msg.id });
  if (!esNuevo) return; // mensaje repetido, ya se respondió

  marcarLeido(phoneId, msg.id).catch(() => {});
  const quien = nombre || `+${telefono}`;
  const urlChat = `/panel?negocio=${negocio.id}&chat=${telefono}`;

  // Este chat está esperando al dueño: el bot no responde, solo le recuerda al dueño
  if (await chatEnPausa(negocio.id, telefono)) {
    await avisarNegocio(negocio.id, { titulo: "Se necesita tu intervención", texto: `${quien}: "${textoGuardado.slice(0, 120)}"`, url: urlChat, tag: `chat-${telefono}` }).catch(() => {});
    return;
  }

  const r = await procesarMensaje({ nicho, negocio, nombreCliente: nombre, texto, botonId, historial });
  await guardarEventos({ eventos: r.eventos, negocio, nicho, telefono });

  if (r.silencio) {
    // El bot no le dice nada al cliente: avisa al dueño para que intervenga desde el CRM
    const motivo = r.eventos[0]?.tipo === "precio_a_confirmar" ? "Pregunta por un precio que no está cargado" : "Hace falta que respondas vos";
    await avisarNegocio(negocio.id, { titulo: "Se necesita tu intervención en el chat", texto: `${quien} · ${motivo}: "${textoGuardado.slice(0, 100)}"`, url: urlChat, tag: `chat-${telefono}` }).catch((e) => console.error("Aviso push:", e.message));
    return;
  }

  await enviar(phoneId, telefono, r.respuesta, r.botones);
  await guardarRespuesta({ negocioId: negocio.id, telefono, texto: r.respuesta });
}
