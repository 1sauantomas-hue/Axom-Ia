// Chats que esperan al dueño: mientras haya una intervención pendiente, el bot no responde en ese chat.
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const TIPOS_INTERVENCION = ["humano", "precio_a_confirmar"];

export async function chatEnPausa(negocioId, telefono) {
  const desde = new Date(Date.now() - 24 * 3600000).toISOString(); // la pausa dura como máximo 24 hs
  const { count } = await supabaseAdmin.from("eventos").select("id", { count: "exact", head: true })
    .eq("negocio_id", negocioId).eq("telefono", telefono).eq("estado", "pendiente")
    .in("tipo", TIPOS_INTERVENCION).gte("created_at", desde);
  return (count || 0) > 0;
}

// El dueño terminó: el bot vuelve a atender ese chat
export async function devolverAlBot(negocioId, telefono) {
  const { error } = await supabaseAdmin.from("eventos").update({ estado: "resuelto" })
    .eq("negocio_id", negocioId).eq("telefono", telefono).eq("estado", "pendiente").in("tipo", TIPOS_INTERVENCION);
  if (error) throw new Error(error.message);
}
