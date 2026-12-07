// Notificaciones al celular del dueño (Web Push: gratis, sin servicios pagos).
// Las suscripciones se guardan en la tabla "ajustes" (solo el servidor las puede leer).
import crypto from "crypto";
import webpush from "web-push";
import { supabaseAdmin } from "./supabaseAdmin";

async function leer(clave) {
  const { data } = await supabaseAdmin.from("ajustes").select("valor").eq("clave", clave).maybeSingle();
  return data?.valor || null;
}

// Claves propias para firmar los avisos. Se crean solas la primera vez.
export async function clavesPush() {
  let publica = await leer("vapid_publica"), privada = await leer("vapid_privada");
  if (!publica || !privada) {
    const k = webpush.generateVAPIDKeys();
    publica = k.publicKey; privada = k.privateKey;
    await supabaseAdmin.from("ajustes").upsert([{ clave: "vapid_publica", valor: publica }, { clave: "vapid_privada", valor: privada }]);
  }
  return { publica, privada };
}

export async function guardarSuscripcion({ suscripcion, negocioId, userId }) {
  const id = crypto.createHash("sha1").update(suscripcion.endpoint).digest("hex").slice(0, 20);
  const { error } = await supabaseAdmin.from("ajustes").upsert({
    clave: `push:${id}`,
    valor: JSON.stringify({ suscripcion, negocioId, userId }),
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

// Manda un aviso a todos los celulares que activaron avisos para ese negocio
export async function avisarNegocio(negocioId, { titulo, texto, url = "/panel", tag }) {
  if (!supabaseAdmin || !negocioId) return 0;
  const { publica, privada } = await clavesPush();
  webpush.setVapidDetails("mailto:avisos@axom-ia.app", publica, privada);
  const { data } = await supabaseAdmin.from("ajustes").select("clave, valor").like("clave", "push:%");
  let enviados = 0;
  for (const fila of data || []) {
    let s; try { s = JSON.parse(fila.valor); } catch { continue; }
    if (s.negocioId !== negocioId) continue;
    try {
      await webpush.sendNotification(s.suscripcion, JSON.stringify({ titulo, texto, url, tag }), { TTL: 86400, urgency: "high" });
      enviados++;
    } catch (e) {
      // El celular ya no acepta avisos (desinstaló la app o los apagó): se borra
      if (e.statusCode === 404 || e.statusCode === 410) await supabaseAdmin.from("ajustes").delete().eq("clave", fila.clave);
      else console.error("Error enviando aviso:", e.statusCode, e.body);
    }
  }
  return enviados;
}
