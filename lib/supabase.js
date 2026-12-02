"use client";
// Cliente de Supabase para el navegador. Las claves públicas llegan desde el servidor
// (window.__AXOM__), así funciona aunque conectes Supabase después de publicar.
import { createClient } from "@supabase/supabase-js";

let cliente = null;

export function configPublica() {
  if (typeof window === "undefined") return {};
  return window.__AXOM__ || {};
}

export function getSupabase() {
  if (cliente) return cliente;
  const { url, clave } = configPublica();
  if (!url || !clave) return null;
  cliente = createClient(url, clave, { auth: { persistSession: true, autoRefreshToken: true } });
  return cliente;
}

// Para llamar a nuestras APIs con el usuario logueado
export async function apiFetch(ruta, opciones = {}) {
  const sb = getSupabase();
  const token = sb ? (await sb.auth.getSession()).data.session?.access_token : null;
  const r = await fetch(ruta, {
    ...opciones,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(opciones.headers || {}) },
  });
  let datos = {};
  try { datos = await r.json(); } catch {}
  return { ok: r.ok, status: r.status, ...datos };
}
