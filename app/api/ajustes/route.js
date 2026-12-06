import { getAjustes, guardarAjustes, CLAVES_AJUSTES } from "@/lib/ajustes";
import { usuarioDeLaPeticion, respuestaNoAutorizado } from "@/lib/usuarios";
import { urlBase } from "@/lib/urls";
import crypto from "crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SECRETAS = ["groq_api_key", "whatsapp_token", "whatsapp_app_secret", "shopify_client_secret", "notion_token"];
const tapar = (v) => (v ? `••••••••${v.slice(-4)}` : "");

export async function GET(req) {
  const u = await usuarioDeLaPeticion(req);
  if (u?.perfil?.rol !== "admin") return respuestaNoAutorizado();
  let a = await getAjustes({ fresco: true });
  // La palabra de verificación se crea sola la primera vez
  if (!a.whatsapp_verify_token) {
    await guardarAjustes({ whatsapp_verify_token: "axom-" + crypto.randomBytes(4).toString("hex") });
    a = await getAjustes({ fresco: true });
  }
  const salida = {};
  for (const k of CLAVES_AJUSTES) salida[k] = SECRETAS.includes(k) ? tapar(a[k]) : a[k];
  return Response.json({ ajustes: salida, urlWebhook: `${urlBase(req)}/api/whatsapp` });
}

export async function POST(req) {
  const u = await usuarioDeLaPeticion(req);
  if (u?.perfil?.rol !== "admin") return respuestaNoAutorizado();
  const cambios = await req.json().catch(() => ({}));
  // No pisar una clave con el valor tapado "••••"
  for (const k of Object.keys(cambios)) if (String(cambios[k]).startsWith("••••")) delete cambios[k];
  try {
    await guardarAjustes(cambios);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: "No pude guardar. Probá de nuevo." }, { status: 500 });
  }
}
