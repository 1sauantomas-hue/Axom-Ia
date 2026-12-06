// Todo lo que hacen los agentes queda anotado acá: es lo que ves en LA OFICINA y en el CRM.
import { supabaseAdmin as db } from "@/lib/supabaseAdmin";
import { getAjustes } from "@/lib/ajustes";

export const AGENTES = [
  { id: "jefe", nombre: "JEFE", rol: "CEO · coordina a todos" },
  { id: "investigador", nombre: "INVESTIGADOR", rol: "Busca productos ganadores" },
  { id: "gerente", nombre: "GERENTE DE TIENDA", rol: "Shopify: sube, mejora, corta" },
  { id: "contenido", nombre: "VENDEDOR DE CONTENIDO", rol: "Videos que venden" },
  { id: "chat", nombre: "VENDEDOR DE CHAT", rol: "Cierra ventas y recupera carritos" },
  { id: "atencion", nombre: "ATENCIÓN", rol: "Reclamos, envíos y devoluciones" },
  { id: "finanzas", nombre: "FINANCIERO", rol: "Controla la plata" },
];

export const pesos = (n) => "$" + Math.round(Number(n) || 0).toLocaleString("es-AR");

export async function anotar(agente, texto, tipo = "info") {
  await db.from("tienda_actividad").insert({ agente, texto: String(texto).slice(0, 500), tipo });
}

// "Qué está haciendo ahora" de cada agente
export async function ahora(agente, tarea, extra = {}) {
  const base = AGENTES.find((a) => a.id === agente) || {};
  const { data } = await db.from("tienda_agentes").select("ciclos, hechas").eq("id", agente).maybeSingle();
  await db.from("tienda_agentes").upsert({
    id: agente, nombre: base.nombre, rol: base.rol, estado: extra.estado || "trabajando", tarea,
    ...(extra.foco !== undefined ? { foco: extra.foco } : {}),
    ciclos: (data?.ciclos || 0) + (extra.ciclo ? 1 : 0),
    hechas: (data?.hechas || 0) + (extra.hecha ? 1 : 0),
    latido: new Date().toISOString(),
  });
}

export async function pedirAprobacion({ agente, tipo, titulo, detalle, ref_id, urgente = false }) {
  if (ref_id) {
    const { data } = await db.from("tienda_aprobaciones").select("id").eq("ref_id", ref_id).eq("tipo", tipo).eq("estado", "pendiente").maybeSingle();
    if (data) return;
  }
  await db.from("tienda_aprobaciones").insert({ agente, tipo, titulo, detalle, ref_id, urgente });
}

export async function reglas() {
  const a = await getAjustes();
  return {
    nombre: a.tienda_nombre || "la tienda",
    rubro: a.tienda_rubro || "productos útiles para el hogar y regalos",
    margenMinimo: Number(a.tienda_margen_minimo || 35) / 100, // ganancia mínima sobre el precio
    comision: Number(a.tienda_comision_pct || 6) / 100,        // pasarela de pago + extras
    autonomo: a.tienda_autonomo === "si",                       // si = publica productos sin esperar tu OK
  };
}

// Ganancia de una venta: total - costo de lo vendido - comisión
export function ganancia(venta, comision) {
  return Number(venta.total || 0) - Number(venta.costo || 0) - Number(venta.total || 0) * comision;
}

export const hace = (min) => new Date(Date.now() - min * 60000).toISOString();
