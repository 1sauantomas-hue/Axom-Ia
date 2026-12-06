// El motor de LA OFICINA. Lo empujan: el despertador de Supabase, los avisos de Shopify y la propia oficina.
// Si al terminar una vuelta queda trabajo, se llama a sí mismo en el acto (bucle).
import { after } from "next/server";
import { ronda, secretoMotor } from "@/lib/tienda/motor";
import { usuarioDeLaPeticion, respuestaNoAutorizado } from "@/lib/usuarios";
import { urlBase } from "@/lib/urls";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_SEGUIDAS = 5; // vueltas encadenadas como máximo antes de esperar el próximo latido

async function autorizado(req) {
  const secreto = await secretoMotor();
  if (req.headers.get("x-motor") === secreto) return true;
  const u = await usuarioDeLaPeticion(req);
  return u?.perfil?.rol === "admin";
}

export async function POST(req) {
  if (!(await autorizado(req))) return respuestaNoAutorizado();
  const cadena = Number(req.headers.get("x-cadena") || 0);
  const r = await ronda();
  if (r.ok && r.sigue && cadena < MAX_SEGUIDAS) {
    const url = `${urlBase(req)}/api/tienda/motor`;
    const secreto = await secretoMotor();
    after(() => fetch(url, { method: "POST", headers: { "x-motor": secreto, "x-cadena": String(cadena + 1) } }).catch(() => {}));
  }
  return Response.json(r);
}
export const GET = POST;
