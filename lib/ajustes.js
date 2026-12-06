// Ajustes del sistema guardados en la base de datos (claves de Groq y WhatsApp).
// Se cargan desde la página de Ajustes: no hace falta tocar Vercel.
import { supabaseAdmin } from "./supabaseAdmin";

const DESDE_ENTORNO = {
  groq_api_key: "GROQ_API_KEY",
  groq_model: "GROQ_MODEL",
  whatsapp_token: "WHATSAPP_TOKEN",
  whatsapp_app_secret: "WHATSAPP_APP_SECRET",
  whatsapp_verify_token: "WHATSAPP_VERIFY_TOKEN",
  numero_bot: "NUMERO_BOT",
  // LA OFICINA (tienda)
  groq_model_rapido: "GROQ_MODEL_RAPIDO",
  shopify_tienda: "SHOPIFY_TIENDA",
  shopify_client_id: "SHOPIFY_CLIENT_ID",
  shopify_client_secret: "SHOPIFY_CLIENT_SECRET",
  tienda_nombre: "TIENDA_NOMBRE",
  tienda_rubro: "TIENDA_RUBRO",
  tienda_whatsapp_phone_id: "TIENDA_WHATSAPP_PHONE_ID",
  tienda_margen_minimo: "TIENDA_MARGEN_MINIMO",
  tienda_comision_pct: "TIENDA_COMISION_PCT",
  tienda_autonomo: "TIENDA_AUTONOMO",
  notion_token: "NOTION_TOKEN",
  notion_pagina: "NOTION_PAGINA",
};
export const CLAVES_AJUSTES = Object.keys(DESDE_ENTORNO);

let cache = null;
let cacheHora = 0;

export async function getAjustes({ fresco = false } = {}) {
  if (!fresco && cache && Date.now() - cacheHora < 30000) return cache;
  const valores = {};
  for (const [clave, env] of Object.entries(DESDE_ENTORNO)) valores[clave] = process.env[env] || "";
  if (supabaseAdmin) {
    const { data } = await supabaseAdmin.from("ajustes").select("clave, valor");
    for (const f of data || []) if (f.valor) valores[f.clave] = f.valor;
  }
  cache = valores;
  cacheHora = Date.now();
  return valores;
}

export async function guardarAjustes(cambios) {
  const filas = Object.entries(cambios)
    .filter(([k]) => CLAVES_AJUSTES.includes(k))
    .map(([clave, valor]) => ({ clave, valor: String(valor ?? "").trim(), updated_at: new Date().toISOString() }));
  if (!filas.length) return;
  const { error } = await supabaseAdmin.from("ajustes").upsert(filas);
  if (error) throw new Error(error.message);
  cache = null;
}
