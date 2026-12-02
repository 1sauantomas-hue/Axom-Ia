// Simulador: probar el bot desde el navegador, sin WhatsApp. Solo para el administrador.
import { procesarMensaje } from "@/lib/bot/cerebro";
import { getNicho } from "@/lib/config";
import { getAjustes } from "@/lib/ajustes";
import { usuarioDeLaPeticion, respuestaNoAutorizado } from "@/lib/usuarios";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req) {
  const u = await usuarioDeLaPeticion(req);
  if (u?.perfil?.rol !== "admin") return respuestaNoAutorizado();
  const { nicho: nichoId, texto, botonId, historial = [], nombre = "Cliente de prueba" } = await req.json();
  const nicho = getNicho(nichoId);
  if (!nicho) return Response.json({ error: "Ese rubro no existe" }, { status: 400 });
  const negocio = { id: null, nombre: nicho.nombre, nicho: nicho.id, whatsapp_humano: "5491100000000" };
  const r = await procesarMensaje({ nicho, negocio, nombreCliente: nombre, texto, botonId, historial });
  const { groq_api_key } = await getAjustes();
  return Response.json({ ...r, groqConfigurado: Boolean(groq_api_key) });
}
