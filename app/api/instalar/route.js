import { revisarTodo, prepararBase, crearAdmin, tablasListas } from "@/lib/instalacion";
import { hayAdmin, usuarioDeLaPeticion, respuestaNoAutorizado } from "@/lib/usuarios";
import { SCHEMA } from "@/lib/schema";
import { urlBase } from "@/lib/urls";
import { entorno } from "@/lib/entorno";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Estado de la instalación (verde / rojo)
export async function GET(req) {
  const probar = new URL(req.url).searchParams.get("probar") === "1";
  if (probar && (await hayAdmin())) {
    const u = await usuarioDeLaPeticion(req);
    if (u?.perfil?.rol !== "admin") return respuestaNoAutorizado();
  }
  try {
    const checks = await revisarTodo({ probar, urlWebhook: `${urlBase(req)}/api/whatsapp` });
    const manual = checks.some((c) => c.accion === "manual");
    return Response.json({
      checks,
      todoOk: checks.every((c) => c.estado !== "falta"),
      sql: manual ? SCHEMA : undefined,
      emailAdmin: entorno().adminEmail || "",
    });
  } catch (e) {
    console.error(e);
    return Response.json({ checks: [{ id: "x", estado: "falta", titulo: "Error", mensaje: "No pude revisar la instalación. Probá recargar la página." }] });
  }
}

export async function POST(req) {
  const { accion, email, clave } = await req.json().catch(() => ({}));
  // Si ya hay admin, solo el admin puede tocar la instalación
  if (await hayAdmin()) {
    const u = await usuarioDeLaPeticion(req);
    if (u?.perfil?.rol !== "admin") return respuestaNoAutorizado();
  }
  if (accion === "preparar") {
    const r = await prepararBase();
    if (r.ok || (await tablasListas())) return Response.json({ ok: true });
    return Response.json({ ok: false, error: "No pude preparar la base de datos sola. Usá la opción de copiar y pegar que aparece abajo." }, { status: 500 });
  }
  if (accion === "crear_admin") {
    const r = await crearAdmin(email, clave);
    return Response.json(r, { status: r.ok ? 200 : 400 });
  }
  return Response.json({ error: "Acción desconocida" }, { status: 400 });
}
