// El dueño interviene en un chat desde su CRM: responde por el número del bot y después se lo devuelve al bot.
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { usuarioDeLaPeticion, respuestaNoAutorizado } from "@/lib/usuarios";
import { enviar } from "@/lib/bot/whatsapp";
import { devolverAlBot } from "@/lib/bot/intervencion";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req) {
  const u = await usuarioDeLaPeticion(req);
  if (!u?.perfil) return respuestaNoAutorizado();
  const { accion, telefono, texto, negocioId: pedido } = await req.json().catch(() => ({}));
  const negocioId = u.perfil.rol === "admin" ? pedido : u.perfil.negocio_id;
  const tel = String(telefono || "").replace(/\D/g, "");
  if (!negocioId || !tel) return Response.json({ error: "Faltan datos." }, { status: 400 });

  const { data: negocio } = await supabaseAdmin.from("negocios").select("id, whatsapp_phone_id").eq("id", negocioId).maybeSingle();
  if (!negocio) return Response.json({ error: "No encontré el negocio." }, { status: 404 });

  if (accion === "responder") {
    const t = String(texto || "").trim();
    if (!t) return Response.json({ error: "Escribí un mensaje." }, { status: 400 });
    if (!negocio.whatsapp_phone_id) return Response.json({ error: "Este negocio todavía no tiene WhatsApp conectado." }, { status: 400 });
    const ok = await enviar(negocio.whatsapp_phone_id, tel, t);
    if (!ok) return Response.json({ error: "WhatsApp no aceptó el mensaje. Si pasaron más de 24 hs desde que el cliente escribió, WhatsApp no deja responderle hasta que vuelva a escribir." }, { status: 502 });
    await supabaseAdmin.from("mensajes").insert({ negocio_id: negocio.id, telefono: tel, rol: "dueno", texto: t });
    return Response.json({ ok: true });
  }

  if (accion === "devolver") {
    await devolverAlBot(negocio.id, tel);
    return Response.json({ ok: true });
  }

  return Response.json({ error: "Acción desconocida." }, { status: 400 });
}
