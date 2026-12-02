// Junta lo general del rubro (nichos.json) con lo que cargó el dueño en "Mi negocio".
// Regla de oro: el bot NUNCA usa precios, promos ni datos de ejemplo con clientes reales.
import { textoHorarios } from "./horarios";

export function nichoDelNegocio(nicho, negocio) {
  if (!negocio || negocio.id === null || negocio.id === undefined) return nicho; // simulador del admin: usa los ejemplos
  const n = { ...nicho };
  const cargados = Array.isArray(negocio.servicios) && negocio.servicios.length
    ? negocio.servicios.filter((s) => s.activo !== false && s.nombre)
    : nicho.servicios || [];
  n.servicios = cargados.map((s) => ({
    nombre: s.nombre,
    // Si no completó sus datos, los precios de ejemplo NO se usan: el bot dice "te lo confirmo"
    precio: negocio.datos_completos && Number(s.precio) > 0 ? Number(s.precio) : null,
  }));
  n.horarios = textoHorarios(negocio.horarios) || (negocio.datos_completos ? nicho.horarios : "a confirmar con el negocio");
  const info = [];
  if (negocio.direccion) info.push(`Dirección: ${negocio.direccion}`);
  if (negocio.medios_pago?.length) info.push(`Medios de pago: ${negocio.medios_pago.join(", ")}`);
  n.info = info.join(". ");
  n.mensajes_venta = Array.isArray(negocio.promos) ? negocio.promos : [];
  n.profesionales = [];
  n.preguntas_para_agendar = (nicho.preguntas_para_agendar || []).filter((p) => !/preferencia/i.test(p));
  return n;
}
