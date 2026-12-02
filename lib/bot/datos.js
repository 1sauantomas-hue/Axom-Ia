// Lee y guarda en Supabase lo que necesita el bot.
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getNicho } from "@/lib/config";
import { mismoTelefono } from "@/lib/usuarios";
import bot from "@/config/bot.json";

// Qué negocio es, según el número de WhatsApp que recibió el mensaje
export async function obtenerNegocio(phoneId) {
  if (!supabaseAdmin) return null;
  let { data } = await supabaseAdmin.from("negocios").select("*").eq("whatsapp_phone_id", phoneId).maybeSingle();
  if (!data) {
    // Si tenés UN solo cliente y todavía no le pusiste el número del bot, se usa ese
    const { data: todos } = await supabaseAdmin.from("negocios").select("*").limit(2);
    if (todos?.length === 1) data = todos[0];
  }
  if (!data || !getNicho(data.nicho)) return null;
  return { negocio: data, nicho: getNicho(data.nicho) };
}

// ¿El que escribe es el dueño de algún negocio? (para "olvidé mi contraseña")
export async function buscarDuenoPorTelefono(telefono) {
  const { data: negocios } = await supabaseAdmin.from("negocios").select("id, nombre, whatsapp_humano, datos_completos");
  const negocio = negocios?.find((n) => mismoTelefono(n.whatsapp_humano, telefono));
  if (!negocio) return null;
  const { data: perfil } = await supabaseAdmin.from("perfiles").select("*").eq("negocio_id", negocio.id).eq("rol", "dueno").maybeSingle();
  return perfil ? { negocio, perfil } : null;
}

export async function linkCambiarClave(email, base) {
  const { data, error } = await supabaseAdmin.auth.admin.generateLink({ type: "recovery", email });
  if (error || !data?.properties?.hashed_token) return null;
  return `${base}/cambiar-clave?t=${data.properties.hashed_token}`;
}

export async function marcarWebhookRecibido() {
  await supabaseAdmin.from("ajustes").upsert({ clave: "ultimo_webhook", valor: new Date().toISOString() });
}

// Guarda el mensaje del cliente. Devuelve false si ya estaba (Meta a veces reenvía el mismo).
export async function guardarMensajeEntrante({ negocioId, telefono, nombre, texto, wamid }) {
  const { error } = await supabaseAdmin.from("mensajes").insert({ negocio_id: negocioId, telefono, nombre, rol: "user", texto, wamid });
  if (error?.code === "23505") return false;
  if (error) console.error("Error guardando mensaje:", error.message);
  return true;
}

export async function guardarRespuesta({ negocioId, telefono, texto }) {
  await supabaseAdmin.from("mensajes").insert({ negocio_id: negocioId, telefono, rol: "assistant", texto });
}

export async function leerHistorial({ negocioId, telefono }) {
  const { data } = await supabaseAdmin.from("mensajes").select("rol, texto, created_at")
    .eq("telefono", telefono).eq("negocio_id", negocioId)
    .gte("created_at", new Date(Date.now() - 2 * 86400000).toISOString())
    .order("created_at", { ascending: false }).limit(bot.max_mensajes_historial);
  return (data || []).reverse();
}

export async function guardarEventos({ eventos, negocio, nicho, telefono }) {
  if (!supabaseAdmin || !eventos.length) return [];
  const filas = eventos.map((e) => ({ ...e, negocio_id: negocio.id, nicho: nicho.id, telefono }));
  const { data, error } = await supabaseAdmin.from("eventos").insert(filas).select();
  if (error) console.error("Error guardando eventos:", error.message);
  return data || [];
}
