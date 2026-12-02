// Envío de mensajes con WhatsApp Cloud API OFICIAL de Meta.
// Responder a un cliente dentro de las 24 hs desde su último mensaje es gratis.
const VERSION = process.env.WHATSAPP_API_VERSION || "v23.0";
const BASE = process.env.WHATSAPP_BASE_URL || "https://graph.facebook.com";

import { getAjustes } from "@/lib/ajustes";

async function llamar(phoneId, cuerpo) {
  const { whatsapp_token } = await getAjustes();
  const r = await fetch(`${BASE}/${VERSION}/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${whatsapp_token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", ...cuerpo }),
  });
  if (!r.ok) console.error("WhatsApp error", r.status, await r.text());
  return r.ok;
}

// Envía texto + botones (máximo 3 botones, títulos de hasta 20 letras)
export async function enviar(phoneId, para, texto, botones = []) {
  if (botones.length && texto.length <= 1000) {
    return llamar(phoneId, {
      to: para,
      type: "interactive",
      interactive: {
        type: "button",
        body: { text: texto },
        action: {
          buttons: botones.slice(0, 3).map((b) => ({ type: "reply", reply: { id: b.id, title: b.titulo.slice(0, 20) } })),
        },
      },
    });
  }
  return llamar(phoneId, { to: para, type: "text", text: { body: texto.slice(0, 4000) } });
}

export async function marcarLeido(phoneId, mensajeId) {
  return llamar(phoneId, { status: "read", message_id: mensajeId });
}

// Mensaje con un botón que abre un link (ej: "Cargar mis precios")
export async function enviarBotonLink(phoneId, para, texto, tituloBoton, url) {
  return llamar(phoneId, {
    to: para,
    type: "interactive",
    interactive: { type: "cta_url", body: { text: texto }, action: { name: "cta_url", parameters: { display_text: tituloBoton.slice(0, 20), url } } },
  });
}
