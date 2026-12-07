// Activar avisos en el celular del dueño
import { usuarioDeLaPeticion, respuestaNoAutorizado } from "@/lib/usuarios";
import { clavesPush, guardarSuscripcion, avisarNegocio } from "@/lib/push";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const { publica } = await clavesPush();
  return Response.json({ publica });
}

export async function POST(req) {
  const u = await usuarioDeLaPeticion(req);
  if (!u?.perfil) return respuestaNoAutorizado();
  const { suscripcion, negocioId: pedido, prueba } = await req.json().catch(() => ({}));
  const negocioId = u.perfil.rol === "admin" ? pedido : u.perfil.negocio_id;
  if (!negocioId || !suscripcion?.endpoint) return Response.json({ error: "Faltan datos" }, { status: 400 });
  await guardarSuscripcion({ suscripcion, negocioId, userId: u.user.id });
  if (prueba) {
    await avisarNegocio(negocioId, { titulo: "Avisos activados ✅", texto: "Cuando un cliente necesite una persona, te aviso acá.", url: u.perfil.rol === "admin" ? `/panel?negocio=${negocioId}` : "/panel" });
  }
  return Response.json({ ok: true });
}
