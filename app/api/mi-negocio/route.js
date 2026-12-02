// Datos de mi negocio: los carga el dueño desde el celular (3 pasos)
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { usuarioDeLaPeticion, respuestaNoAutorizado } from "@/lib/usuarios";
import { getNicho } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function negocioPermitido(req, idPedido) {
  const u = await usuarioDeLaPeticion(req);
  if (!u?.perfil) return null;
  const id = u.perfil.rol === "admin" ? idPedido : u.perfil.negocio_id;
  if (!id) return null;
  const { data } = await supabaseAdmin.from("negocios").select("*").eq("id", id).maybeSingle();
  return data;
}

export async function GET(req) {
  const negocio = await negocioPermitido(req, new URL(req.url).searchParams.get("id"));
  if (!negocio) return respuestaNoAutorizado();
  const nicho = getNicho(negocio.nicho) || {};
  return Response.json({
    negocio,
    sugerido: {
      servicios: nicho.servicios || [],
      horarios: nicho.horario_base || [{ dias: [1, 2, 3, 4, 5, 6], desde: "09:00", hasta: "19:00" }],
      promos: nicho.mensajes_venta || [],
    },
    nicho: { nombre: nicho.nombre, emoji: nicho.emoji },
  });
}

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function POST(req) {
  const b = await req.json().catch(() => ({}));
  const negocio = await negocioPermitido(req, b.id);
  if (!negocio) return respuestaNoAutorizado();
  const c = {};

  if (typeof b.nombre === "string" && b.nombre.trim()) c.nombre = b.nombre.trim().slice(0, 80);
  if (typeof b.direccion === "string") c.direccion = b.direccion.trim().slice(0, 160);
  if (Array.isArray(b.servicios)) {
    c.servicios = b.servicios
      .filter((s) => s && String(s.nombre || "").trim())
      .slice(0, 30)
      .map((s) => ({ nombre: String(s.nombre).trim().slice(0, 60), precio: Math.max(0, Math.round(Number(s.precio) || 0)), activo: s.activo !== false }));
  }
  if (Array.isArray(b.medios_pago)) c.medios_pago = b.medios_pago.map(String).slice(0, 10);
  if (Array.isArray(b.promos)) c.promos = b.promos.map((p) => String(p).slice(0, 200)).slice(0, 10);
  if (Array.isArray(b.horarios)) {
    c.horarios = b.horarios
      .filter((f) => Array.isArray(f.dias) && f.dias.length && HORA.test(f.desde) && HORA.test(f.hasta))
      .slice(0, 4)
      .map((f) => ({ dias: [...new Set(f.dias.map(Number).filter((d) => d >= 0 && d <= 6))], desde: f.desde, hasta: f.hasta }));
  }
  if (b.omitir) c.datos_omitidos_at = new Date().toISOString();
  if (b.completar) {
    const final = { ...negocio, ...c };
    const activos = (final.servicios || []).filter((s) => s.activo !== false);
    if (!activos.length) return Response.json({ error: "Dejá prendido al menos un servicio." }, { status: 400 });
    if (activos.some((s) => !(s.precio > 0))) return Response.json({ error: "Hay un servicio sin precio. Poné el precio o apagalo." }, { status: 400 });
    if (!final.horarios?.length) return Response.json({ error: "Elegí al menos un día que abras." }, { status: 400 });
    c.datos_completos = true;
  }

  const { data, error } = await supabaseAdmin.from("negocios").update(c).eq("id", negocio.id).select().single();
  if (error) return Response.json({ error: "No pude guardar. Revisá tu internet y probá de nuevo." }, { status: 500 });
  return Response.json({ ok: true, negocio: data });
}
