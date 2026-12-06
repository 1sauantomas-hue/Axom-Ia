// API de LA OFICINA (PC) y del CRM (celular). Solo para vos (administrador).
import { after } from "next/server";
import { supabaseAdmin as db } from "@/lib/supabaseAdmin";
import { usuarioDeLaPeticion, respuestaNoAutorizado } from "@/lib/usuarios";
import { prepararBase } from "@/lib/instalacion";
import { urlBase } from "@/lib/urls";
import { estadoOficina } from "@/lib/tienda/estado";
import { encender, apagar, ronda } from "@/lib/tienda/motor";
import { anotar } from "@/lib/tienda/registro";
import * as shopify from "@/lib/tienda/shopify";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function tablasDeTienda() {
  const { error } = await db.from("tienda_agentes").select("id").limit(1);
  if (!error) return true;
  const r = await prepararBase(); // crea las tablas nuevas solas
  return r.ok;
}

export async function GET(req) {
  const u = await usuarioDeLaPeticion(req);
  if (u?.perfil?.rol !== "admin") return respuestaNoAutorizado();
  if (!(await tablasDeTienda())) return Response.json({ error: "No pude crear las tablas de la oficina. Entrá a /instalar y tocá “Preparar base de datos”." }, { status: 500 });
  const e = await estadoOficina();
  e.shopify = await shopify.shopifyConfigurado();
  return Response.json(e);
}

export async function POST(req) {
  const u = await usuarioDeLaPeticion(req);
  if (u?.perfil?.rol !== "admin") return respuestaNoAutorizado();
  const b = await req.json().catch(() => ({}));
  const base = urlBase(req);
  try {
    switch (b.accion) {
      case "encender": {
        const r = await encender(`${base}/api/tienda/motor`);
        await anotar("jefe", "🟢 Oficina ENCENDIDA. Todos a trabajar, sin parar.", "orden");
        after(() => ronda().catch(() => {}));
        return Response.json({ ok: true, ...r });
      }
      case "apagar":
        await apagar();
        await anotar("jefe", "⏸ Oficina en pausa por pedido del dueño.", "orden");
        return Response.json({ ok: true });
      case "ronda": {
        const r = await ronda();
        return Response.json({ ok: true, ...r });
      }
      case "conectar_shopify": {
        const tienda = await shopify.infoTienda();
        const creados = await shopify.registrarAvisos(`${base}/api/tienda/shopify`);
        await anotar("gerente", `Conectado a Shopify: ${tienda.name}. Avisos al instante activados (${creados.length ? creados.join(", ") : "ya estaban"}).`, "info");
        return Response.json({ ok: true, tienda: tienda.name, moneda: tienda.currencyCode });
      }
      case "aprobar":
        return Response.json(await resolverAprobacion(b.id, b.si !== false));
      case "video": {
        const cambios = { updated_at: new Date().toISOString() };
        if (b.estado) cambios.estado = b.estado;
        if (b.vistas != null) cambios.vistas = Math.max(0, Number(b.vistas) || 0);
        if (b.ventas != null) cambios.ventas = Math.max(0, Number(b.ventas) || 0);
        if (b.link) cambios.link = String(b.link).slice(0, 500);
        await db.from("tienda_contenido").update(cambios).eq("id", b.id);
        return Response.json({ ok: true });
      }
      case "caso_resuelto":
        await db.from("tienda_casos").update({ estado: "resuelto", updated_at: new Date().toISOString() }).eq("id", b.id);
        await db.from("tienda_aprobaciones").update({ estado: "aprobado", resuelto_at: new Date().toISOString() }).eq("ref_id", b.id).eq("estado", "pendiente");
        return Response.json({ ok: true });
      default:
        return Response.json({ error: "Acción desconocida" }, { status: 400 });
    }
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}

async function resolverAprobacion(id, si) {
  const { data: a } = await db.from("tienda_aprobaciones").select("*").eq("id", id).maybeSingle();
  if (!a || a.estado !== "pendiente") return { ok: true };
  const { data: p } = a.ref_id ? await db.from("tienda_productos").select("*").eq("id", a.ref_id).maybeSingle() : { data: null };
  if (a.tipo === "publicar_producto" && p) {
    if (si) {
      if (p.shopify_id) await shopify.editarProducto(p.shopify_id, { status: "ACTIVE" });
      await db.from("tienda_productos").update({ estado: "vendiendo", publicado_at: new Date().toISOString() }).eq("id", p.id);
      await anotar("gerente", `🚀 Aprobaste "${p.titulo}": ya está a la venta.`, "info");
    } else {
      await db.from("tienda_productos").update({ estado: "cortado", motivo: "No lo aprobaste" }).eq("id", p.id);
      await anotar("gerente", `Descarté "${p.titulo}" porque no lo aprobaste. Busco otro.`, "corte");
    }
  }
  if (a.tipo === "cortar_producto" && p) {
    if (si) {
      if (p.shopify_id) await shopify.editarProducto(p.shopify_id, { status: "DRAFT" });
      await db.from("tienda_productos").update({ estado: "cortado", motivo: "No vendía (aprobaste cortarlo)" }).eq("id", p.id);
      await anotar("gerente", `✂️ Corté "${p.titulo}".`, "corte");
    } else {
      await db.from("tienda_productos").update({ cambios: 0, ultimo_cambio: new Date().toISOString() }).eq("id", p.id);
      await anotar("gerente", `Sigo con "${p.titulo}": le doy otra chance con cambios nuevos.`, "info");
    }
  }
  if (a.tipo === "caso" && si) await db.from("tienda_casos").update({ estado: "resuelto", updated_at: new Date().toISOString() }).eq("id", a.ref_id);
  await db.from("tienda_aprobaciones").update({ estado: si ? "aprobado" : "rechazado", resuelto_at: new Date().toISOString() }).eq("id", id);
  return { ok: true };
}
