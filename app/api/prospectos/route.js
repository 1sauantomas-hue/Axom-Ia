// Clientes potenciales: buscar (agente de Reclutación), escribir mensajes (agente de Ventas) y seguimiento.
// Solo para el administrador.
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { usuarioDeLaPeticion, respuestaNoAutorizado } from "@/lib/usuarios";
import { prepararBase } from "@/lib/instalacion";
import { buscarNegocios, redactarMensaje } from "@/lib/prospectos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const ESTADOS = ["nuevo", "mensaje_listo", "contactado", "interesado", "no_interesado", "cliente", "descartado"];

// Si la tabla todavía no existe (instalación anterior), se crea sola
async function conTabla(fn) {
  let r = await fn();
  if (r.error && /prospectos|PGRST205|42P01/i.test(`${r.error.code} ${r.error.message}`)) {
    await prepararBase();
    r = await fn();
  }
  return r;
}

async function firma() {
  const { data } = await supabaseAdmin.from("ajustes").select("valor").eq("clave", "firma_ventas").maybeSingle();
  return data?.valor || "";
}

export async function GET(req) {
  const u = await usuarioDeLaPeticion(req);
  if (u?.perfil?.rol !== "admin") return respuestaNoAutorizado();
  const { data, error } = await conTabla(() => supabaseAdmin.from("prospectos").select("*").order("created_at", { ascending: false }).limit(1000));
  if (error) return Response.json({ error: "No pude preparar la lista. Probá recargar en un minuto." }, { status: 500 });
  return Response.json({ prospectos: data, firma: await firma() });
}

export async function POST(req) {
  const u = await usuarioDeLaPeticion(req);
  if (u?.perfil?.rol !== "admin") return respuestaNoAutorizado();
  const b = await req.json().catch(() => ({}));

  if (b.accion === "buscar") {
    let encontrados;
    try { encontrados = await buscarNegocios(b.nicho, String(b.ciudad || "").trim() || "Mar del Plata"); }
    catch (e) { return Response.json({ error: e.message || "No pude buscar en el mapa. Probá de nuevo en un minuto." }, { status: 502 }); }
    if (!encontrados.length) return Response.json({ ok: true, encontrados: 0, nuevos: 0 });
    const { data, error } = await conTabla(() => supabaseAdmin.from("prospectos")
      .upsert(encontrados, { onConflict: "origen_id", ignoreDuplicates: true }).select("id"));
    if (error) return Response.json({ error: "No pude guardar los resultados." }, { status: 500 });
    return Response.json({ ok: true, encontrados: encontrados.length, nuevos: data?.length || 0, conTelefono: encontrados.filter((x) => x.telefono).length });
  }

  if (b.accion === "agregar") {
    const nombre = String(b.nombre || "").trim();
    if (!nombre) return Response.json({ error: "Escribí el nombre del negocio." }, { status: 400 });
    const fila = {
      origen_id: `manual:${Date.now()}`, nombre, nicho: b.nicho || null, ciudad: String(b.ciudad || "").trim() || null,
      telefono: String(b.telefono || "").trim() || null, instagram: String(b.instagram || "").replace(/^@/, "").trim() || null,
    };
    const { error } = await conTabla(() => supabaseAdmin.from("prospectos").insert(fila));
    if (error) return Response.json({ error: "No pude guardarlo." }, { status: 500 });
    return Response.json({ ok: true });
  }

  if (b.accion === "redactar") {
    const ids = (b.ids || []).slice(0, 8);
    const { data: lista } = await supabaseAdmin.from("prospectos").select("*").in("id", ids);
    const f = await firma();
    let hechos = 0, errores = 0;
    for (const p of lista || []) {
      try {
        const mensaje = await redactarMensaje(p, f);
        await supabaseAdmin.from("prospectos").update({ mensaje, estado: p.estado === "nuevo" ? "mensaje_listo" : p.estado }).eq("id", p.id);
        hechos++;
      } catch (e) { errores++; console.error("Error redactando:", e.message); }
    }
    return Response.json({ ok: true, hechos, errores });
  }

  if (b.accion === "guardar") {
    const c = {};
    if (typeof b.mensaje === "string") c.mensaje = b.mensaje.slice(0, 2000);
    if (typeof b.notas === "string") c.notas = b.notas.slice(0, 1000);
    if (typeof b.telefono === "string") c.telefono = b.telefono.trim() || null;
    if (ESTADOS.includes(b.estado)) {
      c.estado = b.estado;
      if (b.estado === "contactado") c.contactado_at = new Date().toISOString();
    }
    const { error } = await supabaseAdmin.from("prospectos").update(c).eq("id", b.id);
    if (error) return Response.json({ error: "No pude guardar." }, { status: 500 });
    return Response.json({ ok: true });
  }

  if (b.accion === "firma") {
    await supabaseAdmin.from("ajustes").upsert({ clave: "firma_ventas", valor: String(b.firma || "").trim().slice(0, 60) });
    return Response.json({ ok: true });
  }

  if (b.accion === "borrar") {
    await supabaseAdmin.from("prospectos").delete().eq("id", b.id);
    return Response.json({ ok: true });
  }

  return Response.json({ error: "Acción desconocida." }, { status: 400 });
}
