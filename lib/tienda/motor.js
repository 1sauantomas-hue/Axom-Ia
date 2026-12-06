// EL MOTOR: hace girar a los 7 agentes en bucle, sin horarios.
// - Lo que entra (mensajes, ventas, carritos) se atiende AL INSTANTE por los avisos de WhatsApp y Shopify.
// - Además, cada vuelta cada agente busca su próxima tarea solo. Si queda trabajo, encadena otra vuelta en el acto.
// - Un "despertador" gratis en la base de datos (pg_cron de Supabase) lo vuelve a empujar cada minuto,
//   por si se cortó: así nunca se queda quieto, aunque tengas la PC apagada.
import crypto from "crypto";
import { Client } from "pg";
import { supabaseAdmin as db } from "@/lib/supabaseAdmin";
import { entorno } from "@/lib/entorno";
import { ORDEN } from "./agentes";
import * as shopify from "./shopify";
import { guardarVenta } from "./entradas";
import { anotar } from "./registro";
import { estadoOficina, resumenTexto } from "./estado";
import { sincronizarNotion } from "./notion";

async function leer(clave) {
  const { data } = await db.from("ajustes").select("valor, updated_at").eq("clave", clave).maybeSingle();
  return data;
}
const guardar = (clave, valor) => db.from("ajustes").upsert({ clave, valor: String(valor), updated_at: new Date().toISOString() });

export async function secretoMotor() {
  const s = await leer("motor_secreto");
  if (s?.valor) return s.valor;
  const nuevo = crypto.randomBytes(24).toString("hex");
  await guardar("motor_secreto", nuevo);
  return nuevo;
}

// Un solo motor girando a la vez (si no, dos agentes podrían subir el mismo producto)
async function tomarTurno() {
  const { error } = await db.from("ajustes").insert({ clave: "motor_lock", valor: "ocupado" });
  if (!error) return true;
  const l = await leer("motor_lock");
  if (l && Date.now() - new Date(l.updated_at) > 120000) { // trabado hace más de 2 min: se libera
    await db.from("ajustes").delete().eq("clave", "motor_lock");
    return !(await db.from("ajustes").insert({ clave: "motor_lock", valor: "ocupado" })).error;
  }
  return false;
}
const soltarTurno = () => db.from("ajustes").delete().eq("clave", "motor_lock");

export async function motorEncendido() {
  return (await leer("motor_encendido"))?.valor === "si";
}

// UNA vuelta completa de la oficina. Devuelve si quedó trabajo para seguir en el acto.
export async function ronda() {
  if (!db) return { ok: false, motivo: "sin base de datos" };
  if (!(await motorEncendido())) return { ok: false, motivo: "apagado" };
  if (!(await tomarTurno())) return { ok: false, motivo: "ya hay una vuelta en curso" };
  const ctx = {};
  const inicio = Date.now();
  try {
    // Respaldo: trae ventas de Shopify por si algún aviso no llegó
    if (await shopify.shopifyConfigurado()) {
      try {
        const ultima = await leer("motor_ultima_ronda");
        const desde = new Date(Math.min(Date.now() - 2 * 3600000, new Date(ultima?.valor || 0).getTime() || Date.now()) - 600000).toISOString();
        for (const v of await shopify.ventasDesde(desde)) await guardarVenta(v);
      } catch (e) { await anotar("gerente", `No pude leer las ventas de Shopify: ${e.message}`, "alerta"); }
    }
    for (const [id, ciclo] of ORDEN) {
      try { await ciclo(ctx); }
      catch (e) {
        console.error(`Agente ${id}:`, e);
        await db.from("tienda_agentes").upsert({ id, estado: "reintentando", tarea: `Se trabó: ${String(e.message).slice(0, 140)}. Sigo con lo demás y reintento.`, latido: new Date().toISOString() });
      }
    }
    const n = Number((await leer("motor_rondas"))?.valor || 0) + 1;
    await guardar("motor_rondas", n);
    await guardar("motor_ultima_ronda", new Date().toISOString());

    // Notion: como mucho cada 2 minutos (para respetar el límite gratis de Notion)
    const nt = await leer("notion_ultima");
    if (!nt?.valor || Date.now() - new Date(nt.valor) > 120000) {
      try {
        if (await sincronizarNotion(resumenTexto(await estadoOficina()))) await guardar("notion_ultima", new Date().toISOString());
      } catch (e) {
        await db.from("ajustes").delete().eq("clave", "notion_bloques"); // si borraron bloques, se recrean
        await anotar("jefe", `No pude actualizar Notion: ${e.message}`, "alerta");
        await guardar("notion_ultima", new Date().toISOString());
      }
    }
    return { ok: true, ms: Date.now() - inicio, sigue: await hayTrabajo() };
  } finally {
    await soltarTurno();
  }
}

// ¿Quedó algo para hacer ya mismo? Entonces se encadena otra vuelta sin esperar.
async function hayTrabajo() {
  const [a, b, c] = await Promise.all([
    db.from("tienda_productos").select("id", { count: "exact", head: true }).in("estado", ["a_cortar"]),
    db.from("tienda_productos").select("id", { count: "exact", head: true }).eq("estado", "subiendo").is("shopify_id", null),
    db.from("tienda_carritos").select("id", { count: "exact", head: true }).eq("estado", "abierto").lte("created_at", new Date(Date.now() - 15 * 60000).toISOString()),
  ]);
  return (a.count || 0) + (b.count || 0) + (c.count || 0) > 0;
}

// Prende el despertador gratis dentro de Supabase (pg_cron + pg_net). No es un horario de tareas:
// es un "latido" que empuja al motor si se quedó quieto.
export async function encender(url) {
  await guardar("motor_encendido", "si");
  const secreto = await secretoMotor();
  const { postgresUrl } = entorno();
  if (!postgresUrl) return { ok: true, despertador: false, motivo: "sin conexión directa a la base" };
  const u = new URL(postgresUrl);
  u.searchParams.delete("sslmode"); u.searchParams.delete("supa");
  const pg = new Client({ connectionString: u.toString(), ssl: { rejectUnauthorized: false } });
  try {
    await pg.connect();
    await pg.query("create extension if not exists pg_cron with schema pg_catalog");
    await pg.query("create extension if not exists pg_net");
    await pg.query("select cron.unschedule(jobid) from cron.job where jobname = 'axom-oficina'");
    const cuerpo = `select net.http_post(url := ${lit(url)}, headers := ${lit(JSON.stringify({ "Content-Type": "application/json", "x-motor": secreto }))}::jsonb, body := '{}'::jsonb, timeout_milliseconds := 60000)`;
    await pg.query("select cron.schedule('axom-oficina', '* * * * *', $1)", [cuerpo]);
    return { ok: true, despertador: true };
  } catch (e) {
    return { ok: true, despertador: false, motivo: e.message };
  } finally {
    await pg.end().catch(() => {});
  }
}

export async function apagar() {
  await guardar("motor_encendido", "no");
  const { postgresUrl } = entorno();
  if (!postgresUrl) return;
  const u = new URL(postgresUrl);
  u.searchParams.delete("sslmode"); u.searchParams.delete("supa");
  const pg = new Client({ connectionString: u.toString(), ssl: { rejectUnauthorized: false } });
  try { await pg.connect(); await pg.query("select cron.unschedule(jobid) from cron.job where jobname = 'axom-oficina'"); }
  catch {} finally { await pg.end().catch(() => {}); }
}

const lit = (s) => `'${String(s).replace(/'/g, "''")}'`;
