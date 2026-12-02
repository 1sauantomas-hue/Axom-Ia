// Instalador automático y chequeo "¿Funciona todo?"
import { Client } from "pg";
import { entorno } from "./entorno";
import { supabaseAdmin } from "./supabaseAdmin";
import { SCHEMA } from "./schema";
import { getAjustes } from "./ajustes";
import { hayAdmin } from "./usuarios";
import { getNicho } from "./config";

// Crea las tablas solo, usando la conexión que pone Vercel al conectar Supabase.
export async function prepararBase() {
  const { postgresUrl } = entorno();
  if (!postgresUrl) return { ok: false, manual: true };
  const url = new URL(postgresUrl);
  url.searchParams.delete("sslmode");
  url.searchParams.delete("supa");
  const db = new Client({ connectionString: url.toString(), ssl: { rejectUnauthorized: false } });
  try {
    await db.connect();
    await db.query(SCHEMA);
    return { ok: true };
  } catch (e) {
    console.error("Error creando tablas:", e.message);
    return { ok: false, error: e.message };
  } finally {
    await db.end().catch(() => {});
  }
}

export async function tablasListas() {
  if (!supabaseAdmin) return false;
  const { error } = await supabaseAdmin.from("perfiles").select("user_id").limit(1);
  return !error;
}

export async function crearAdmin(email, clave) {
  email = String(email || "").trim().toLowerCase();
  const { adminEmail } = entorno();
  if (adminEmail && email !== adminEmail) {
    return { ok: false, error: `Tenés que usar el email que pusiste al instalar (${adminEmail.replace(/(.{2}).+(@.+)/, "$1…$2")}).` };
  }
  if (await hayAdmin()) return { ok: false, error: "Ya hay un administrador creado. Entrá con tu email y contraseña." };
  if (!email.includes("@")) return { ok: false, error: "Escribí un email válido." };
  if (String(clave || "").length < 8) return { ok: false, error: "La contraseña tiene que tener al menos 8 letras o números." };

  let { data, error } = await supabaseAdmin.auth.admin.createUser({ email, password: clave, email_confirm: true });
  if (error && /already|registered|exists/i.test(error.message)) {
    // El usuario ya existía (por ejemplo, de un intento anterior): lo reutilizamos
    const lista = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
    const existente = lista.data?.users?.find((u) => u.email === email);
    if (existente) {
      await supabaseAdmin.auth.admin.updateUserById(existente.id, { password: clave });
      data = { user: existente };
      error = null;
    }
  }
  if (error) return { ok: false, error: traducirError(error.message) };
  const { error: e2 } = await supabaseAdmin.from("perfiles").upsert({ user_id: data.user.id, rol: "admin", email });
  if (e2) return { ok: false, error: traducirError(e2.message) };
  return { ok: true };
}

export function traducirError(msg = "") {
  if (/password/i.test(msg) && /weak|short|least/i.test(msg)) return "La contraseña es muy débil. Usá al menos 8 caracteres, mezclando letras y números.";
  if (/invalid login|invalid credentials/i.test(msg)) return "El email o la contraseña no coinciden.";
  if (/already|registered|exists|duplicate/i.test(msg)) return "Ese email ya está registrado.";
  if (/email/i.test(msg) && /invalid/i.test(msg)) return "Ese email no es válido.";
  if (/rate limit|too many/i.test(msg)) return "Demasiados intentos seguidos. Esperá un minuto y probá de nuevo.";
  if (/fetch failed|network|ENOTFOUND|ECONNREFUSED/i.test(msg)) return "No me pude conectar. Revisá tu internet y probá de nuevo.";
  return "Algo no salió bien. Probá de nuevo en un minuto.";
}

const LINKS = {
  vercel: "https://vercel.com/dashboard",
  groq: "https://console.groq.com/keys",
  meta: "https://developers.facebook.com/apps",
  metaUsuarios: "https://business.facebook.com/settings/system-users",
};

// Revisa todo y devuelve una lista con verde (ok) / rojo (falta) / amarillo (aviso)
export async function revisarTodo({ probar = false, urlWebhook = "" } = {}) {
  const r = [];
  const { supabaseUrl, claveSecreta, clavePublica, postgresUrl } = entorno();
  const agregar = (x) => r.push(x);

  // 1. Base de datos
  if (!supabaseUrl || !claveSecreta || !clavePublica) {
    agregar({
      id: "base", estado: "falta", titulo: "Base de datos",
      mensaje: "Te falta conectar la base de datos (Supabase). Entrá a Vercel → tu proyecto → pestaña “Storage” → “Create Database” → elegí “Supabase” → “Connect”. Después tocá “Redeploy”.",
      link: LINKS.vercel, linkTexto: "Abrir Vercel",
    });
    return r; // sin base no se puede revisar lo demás
  }
  agregar({ id: "base", estado: "ok", titulo: "Base de datos", mensaje: "Conectada." });

  // 2. Tablas
  const tablas = await tablasListas();
  agregar(tablas
    ? { id: "tablas", estado: "ok", titulo: "Tablas", mensaje: "Creadas." }
    : { id: "tablas", estado: "falta", titulo: "Tablas", accion: postgresUrl ? "preparar" : "manual",
        mensaje: postgresUrl ? "Falta preparar la base de datos. Tocá el botón “Preparar base de datos”." : "Falta preparar la base de datos. Seguí los pasos de abajo (copiar y pegar)." });
  if (!tablas) return r;

  // 3. Administrador
  agregar((await hayAdmin())
    ? { id: "admin", estado: "ok", titulo: "Tu usuario", mensaje: "Creado." }
    : { id: "admin", estado: "falta", titulo: "Tu usuario", accion: "crear_admin", mensaje: "Falta crear tu usuario de administrador. Completalo acá abajo." });

  const a = await getAjustes({ fresco: true });

  // 4. Groq
  if (!a.groq_api_key) {
    agregar({ id: "groq", estado: "falta", titulo: "Inteligencia artificial (Groq)", mensaje: "Te falta la clave de Groq. Conseguila gratis acá y pegala en Ajustes → “Clave de la IA”.", link: LINKS.groq, linkTexto: "Conseguir clave de Groq" });
  } else if (probar) {
    const ok = await fetch("https://api.groq.com/openai/v1/models", { headers: { Authorization: `Bearer ${a.groq_api_key}` } })
      .then((x) => x.status).catch(() => 0);
    agregar(ok === 200
      ? { id: "groq", estado: "ok", titulo: "Inteligencia artificial (Groq)", mensaje: "Funciona." }
      : { id: "groq", estado: "falta", titulo: "Inteligencia artificial (Groq)",
          mensaje: ok === 401 ? "La clave de Groq no es válida. Creá una nueva acá y pegala en Ajustes." : "No pude conectarme con Groq. Probá de nuevo en un rato.",
          link: LINKS.groq, linkTexto: "Conseguir clave de Groq" });
  } else {
    agregar({ id: "groq", estado: "ok", titulo: "Inteligencia artificial (Groq)", mensaje: "Clave cargada." });
  }

  // 5. WhatsApp
  if (!a.whatsapp_token) {
    agregar({ id: "wa_token", estado: "falta", titulo: "WhatsApp: clave", mensaje: "Te falta la clave de WhatsApp (token). Seguí el Paso 5 de INSTALAR.md y pegala en Ajustes → “Clave de WhatsApp”.", link: LINKS.metaUsuarios, linkTexto: "Abrir Meta" });
  } else if (probar) {
    const ok = await fetch("https://graph.facebook.com/v23.0/me", { headers: { Authorization: `Bearer ${a.whatsapp_token}` } })
      .then((x) => x.status).catch(() => 0);
    agregar(ok === 200
      ? { id: "wa_token", estado: "ok", titulo: "WhatsApp: clave", mensaje: "Funciona." }
      : { id: "wa_token", estado: "falta", titulo: "WhatsApp: clave", mensaje: "La clave de WhatsApp no funciona (puede estar vencida). Generá una nueva “que no venza nunca” (Paso 5 de INSTALAR.md) y pegala en Ajustes.", link: LINKS.metaUsuarios, linkTexto: "Abrir Meta" });
  } else {
    agregar({ id: "wa_token", estado: "ok", titulo: "WhatsApp: clave", mensaje: "Clave cargada." });
  }
  agregar(a.whatsapp_app_secret
    ? { id: "wa_secret", estado: "ok", titulo: "WhatsApp: clave secreta de la app", mensaje: "Cargada." }
    : { id: "wa_secret", estado: "aviso", titulo: "WhatsApp: clave secreta de la app", mensaje: "Recomendado: pegá la “clave secreta de la app” de Meta en Ajustes. Protege tu bot de mensajes falsos.", link: LINKS.meta, linkTexto: "Abrir Meta" });

  // 6. Clientes
  const { data: negocios } = await supabaseAdmin.from("negocios").select("id, nombre, nicho, whatsapp_phone_id, whatsapp_humano");
  if (!negocios?.length) {
    agregar({ id: "clientes", estado: "aviso", titulo: "Clientes", mensaje: "Todavía no cargaste ningún cliente. Andá a “Mis clientes” → “Agregar cliente”." });
  } else {
    const sinNumero = negocios.filter((n) => !n.whatsapp_phone_id);
    const nichoMalo = negocios.filter((n) => !getNicho(n.nicho));
    agregar(nichoMalo.length
      ? { id: "clientes", estado: "falta", titulo: "Clientes", mensaje: `Estos clientes tienen un rubro que no existe en nichos.json: ${nichoMalo.map((n) => n.nombre).join(", ")}.` }
      : sinNumero.length
        ? { id: "clientes", estado: "aviso", titulo: "Clientes", mensaje: `${negocios.length} cargados. A estos les falta el número del bot de WhatsApp: ${sinNumero.map((n) => n.nombre).join(", ")}.` }
        : { id: "clientes", estado: "ok", titulo: "Clientes", mensaje: `${negocios.length} cargado${negocios.length > 1 ? "s" : ""}, todos con WhatsApp.` });
  }

  // 7. ¿Llegan mensajes de WhatsApp?
  const { data: ultimo } = await supabaseAdmin.from("ajustes").select("valor").eq("clave", "ultimo_webhook").maybeSingle();
  agregar(ultimo?.valor
    ? { id: "webhook", estado: "ok", titulo: "WhatsApp: mensajes entrando", mensaje: `Último mensaje recibido: ${new Date(ultimo.valor).toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" })}.` }
    : { id: "webhook", estado: "aviso", titulo: "WhatsApp: mensajes entrando", mensaje: `Todavía no llegó ningún mensaje. En Meta, la “URL de devolución de llamada” tiene que ser: ${urlWebhook} y la “palabra de verificación” la de Ajustes.`, copiar: urlWebhook });

  return r;
}
