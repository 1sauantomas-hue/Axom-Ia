// Quién está usando la API (a partir de la sesión del navegador)
import { supabaseAdmin } from "./supabaseAdmin";

export async function usuarioDeLaPeticion(req) {
  if (!supabaseAdmin) return null;
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data } = await supabaseAdmin.auth.getUser(token);
  if (!data?.user) return null;
  const { data: perfil } = await supabaseAdmin.from("perfiles").select("*").eq("user_id", data.user.id).maybeSingle();
  return { user: data.user, perfil };
}

export async function hayAdmin() {
  if (!supabaseAdmin) return false;
  const { count, error } = await supabaseAdmin.from("perfiles").select("user_id", { count: "exact", head: true }).eq("rol", "admin");
  return !error && count > 0;
}

export function respuestaNoAutorizado() {
  return Response.json({ error: "Tenés que entrar con tu usuario de administrador." }, { status: 401 });
}

// Contraseña fácil de dictar: "Turno-4821"
export function claveTemporal() {
  const palabras = ["Mate", "Turno", "Gol", "Tango", "Asado", "Sol", "Rio", "Pampa", "Faro", "Lima"];
  return `${palabras[Math.floor(Math.random() * palabras.length)]}-${Math.floor(1000 + Math.random() * 9000)}`;
}

// Normaliza teléfonos argentinos para compararlos (últimos 10 dígitos)
export function mismoTelefono(a, b) {
  const n = (x) => String(x || "").replace(/\D/g, "").slice(-10);
  return n(a).length === 10 && n(a) === n(b);
}

// Convierte "11 2345-6789" o "+54 9 11..." en "5491123456789"
export function telArgentino(x) {
  let d = String(x || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("0")) d = d.slice(1);
  if (d.startsWith("54")) d = d.slice(2);
  if (d.startsWith("9")) d = d.slice(1);
  if (d.length === 12) d = d.replace(/^(\d{2,4})15/, "$1"); // saca el 15 (ej: 11 15 2345 6789)
  return "549" + d;
}


// Para el número del bot: acepta argentinos y también los de prueba de Meta (+1 555...)
export function telFlexible(x) {
  const d = String(x || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.length === 11 && d.startsWith("1")) return d; // EE.UU. (número de prueba de Meta)
  return telArgentino(d);
}
