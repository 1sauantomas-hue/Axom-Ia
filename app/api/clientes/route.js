// Tus clientes (negocios): listar, agregar, mandar acceso y cambiar contraseña
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { usuarioDeLaPeticion, respuestaNoAutorizado, claveTemporal, telArgentino, telFlexible } from "@/lib/usuarios";
import { traducirError } from "@/lib/instalacion";
import { getNicho } from "@/lib/config";
import { urlBase } from "@/lib/urls";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const soloDigitos = (x) => String(x || "").replace(/\D/g, "");

async function admin(req) {
  const u = await usuarioDeLaPeticion(req);
  return u?.perfil?.rol === "admin" ? u : null;
}

export async function GET(req) {
  if (!(await admin(req))) return respuestaNoAutorizado();
  const { data: negocios } = await supabaseAdmin.from("negocios").select("*").order("created_at", { ascending: false });
  const { data: perfiles } = await supabaseAdmin.from("perfiles").select("negocio_id, email").eq("rol", "dueno");
  const lista = (negocios || []).map((n) => ({ ...n, email: perfiles?.find((p) => p.negocio_id === n.id)?.email || "" }));
  return Response.json({ clientes: lista });
}

function mensajeAcceso({ nombre, url, email, clave }) {
  return `Hola. Ya está habilitado el panel de ${nombre}.\n\nIngresá en: ${url}/entrar\nEmail: ${email}\nContraseña: ${clave}\n\nAl ingresar, podés tocar “Instalar en mi celular” para tenerlo como una aplicación.`;
}

export async function POST(req) {
  if (!(await admin(req))) return respuestaNoAutorizado();
  const b = await req.json().catch(() => ({}));
  const email = String(b.email || "").trim().toLowerCase();
  if (!b.nombre?.trim()) return Response.json({ error: "Escribí el nombre del negocio." }, { status: 400 });
  if (!getNicho(b.nicho)) return Response.json({ error: "Elegí el rubro del negocio." }, { status: 400 });
  if (!email.includes("@")) return Response.json({ error: "Escribí el email del dueño." }, { status: 400 });
  const whatsapp = telArgentino(b.whatsapp_humano);
  if (whatsapp.length < 12) return Response.json({ error: "Escribí el WhatsApp del dueño (con código de área, ej: 11 2345 6789)." }, { status: 400 });

  const { data: negocio, error } = await supabaseAdmin.from("negocios").insert({
    nombre: b.nombre.trim(), nicho: b.nicho, whatsapp_humano: whatsapp,
    whatsapp_phone_id: soloDigitos(b.whatsapp_phone_id) || null,
    whatsapp_numero_bot: b.whatsapp_numero_bot ? telFlexible(b.whatsapp_numero_bot) : null,
  }).select().single();
  if (error) return Response.json({ error: /phone_id/.test(error.message) ? "Ese número de bot ya está asignado a otro cliente." : traducirError(error.message) }, { status: 400 });

  const clave = claveTemporal();
  const { data: creado, error: e2 } = await supabaseAdmin.auth.admin.createUser({ email, password: clave, email_confirm: true });
  if (e2) {
    await supabaseAdmin.from("negocios").delete().eq("id", negocio.id);
    return Response.json({ error: traducirError(e2.message) }, { status: 400 });
  }
  await supabaseAdmin.from("perfiles").insert({ user_id: creado.user.id, rol: "dueno", negocio_id: negocio.id, email });

  const texto = mensajeAcceso({ nombre: negocio.nombre, url: urlBase(req), email, clave });
  return Response.json({ ok: true, negocio, clave, texto, linkWhatsApp: `https://wa.me/${whatsapp}?text=${encodeURIComponent(texto)}` });
}

// Editar datos del bot o generar nueva contraseña
export async function PATCH(req) {
  if (!(await admin(req))) return respuestaNoAutorizado();
  const b = await req.json().catch(() => ({}));
  const { data: negocio } = await supabaseAdmin.from("negocios").select("*").eq("id", b.id).maybeSingle();
  if (!negocio) return Response.json({ error: "No encontré ese cliente." }, { status: 404 });

  if (b.accion === "nueva_clave") {
    const { data: perfil } = await supabaseAdmin.from("perfiles").select("*").eq("negocio_id", negocio.id).eq("rol", "dueno").maybeSingle();
    if (!perfil) return Response.json({ error: "Ese cliente no tiene usuario." }, { status: 404 });
    const clave = claveTemporal();
    const { error } = await supabaseAdmin.auth.admin.updateUserById(perfil.user_id, { password: clave });
    if (error) return Response.json({ error: traducirError(error.message) }, { status: 400 });
    const texto = mensajeAcceso({ nombre: negocio.nombre, url: urlBase(req), email: perfil.email, clave });
    return Response.json({ ok: true, clave, texto, linkWhatsApp: `https://wa.me/${negocio.whatsapp_humano}?text=${encodeURIComponent(texto)}` });
  }

  const cambios = {};
  if ("whatsapp_phone_id" in b) cambios.whatsapp_phone_id = soloDigitos(b.whatsapp_phone_id) || null;
  if ("whatsapp_numero_bot" in b) cambios.whatsapp_numero_bot = b.whatsapp_numero_bot ? telFlexible(b.whatsapp_numero_bot) : null;
  if ("whatsapp_humano" in b) cambios.whatsapp_humano = telArgentino(b.whatsapp_humano);
  if ("nombre" in b && b.nombre.trim()) cambios.nombre = b.nombre.trim();
  const { error } = await supabaseAdmin.from("negocios").update(cambios).eq("id", negocio.id);
  if (error) return Response.json({ error: /phone_id/.test(error.message) ? "Ese número de bot ya está asignado a otro cliente." : traducirError(error.message) }, { status: 400 });
  return Response.json({ ok: true });
}
