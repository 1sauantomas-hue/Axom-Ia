// Lee los archivos de configuración. NO hace falta tocar este archivo:
// para agregar un nicho, editá config/nichos.json (y opcionalmente config/panel-por-nicho.json).
import nichos from "@/config/nichos.json";
import paneles from "@/config/panel-por-nicho.json";

export function listaDeNichos() {
  return Object.entries(nichos).map(([id, n]) => ({ id, ...n }));
}

export function getNicho(id) {
  return nichos[id] ? { id, ...nichos[id] } : null;
}

// Si el nicho no tiene panel propio, usa el panel "default" (así un nicho nuevo funciona igual).
export function getPanel(id) {
  return paneles[id] || paneles.default;
}

// Nombre lindo para cada tipo de registro
export const ETIQUETAS_TIPO = {
  turno: "Turno",
  consulta: "Consulta",
  membresia: "Membresía",
  reserva_clase: "Reserva de clase",
  pedido: "Pedido",
  reserva: "Reserva de mesa",
  visita: "Visita",
  lead: "Lead",
  venta: "Venta",
  humano: "Pidió humano",
  precio_a_confirmar: "Precio a confirmar",
};

export function etiquetaTipo(tipo) {
  return ETIQUETAS_TIPO[tipo] || (tipo ? tipo.charAt(0).toUpperCase() + tipo.slice(1).replace(/_/g, " ") : "Registro");
}
