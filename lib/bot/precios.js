// Control anti-invento de precios: revisa cada monto que escribe la IA
// y lo compara con los precios reales de nichos.json.

// Convierte "$12.000", "12000", "12 mil", "$ 12.000,50" en números
export function montosEnTexto(texto = "") {
  const montos = [];
  const t = texto.toLowerCase();
  const patrones = [
    /\$\s*(\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?(\s*mil\b)?/g,          // $12.000 / $12000 / $12 mil
    /\b(\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?\s*(mil\b)?\s*(?:pesos|ars)\b/g, // 12.000 pesos / 12 mil pesos
    /\b(\d+(?:,\d+)?)\s*(mil)\b/g,                                     // 12 mil
    /\b(\d{1,3}(?:\.\d{3})+)\b/g,                                      // 12.000 suelto
  ];
  for (const re of patrones) {
    for (const m of t.matchAll(re)) {
      let n = Number(m[1].replace(/\./g, "").replace(",", "."));
      if (m[2] && m[2].includes("mil")) n *= 1000;
      if (n >= 100) montos.push(Math.round(n));
    }
  }
  return [...new Set(montos)];
}

// Todos los montos "permitidos" para un nicho
export function montosPermitidos(nicho) {
  const base = (nicho.servicios || []).map((s) => Number(s.precio)).filter(Boolean);
  const permitidos = new Set();
  for (const p of base) for (let n = 1; n <= 6; n++) permitidos.add(p * n); // cantidades
  for (const a of base) for (const b of base) permitidos.add(a + b);         // combos de 2
  // Montos que vos escribiste en los mensajes de venta o en la info (descuentos, etc.)
  const textos = [...(nicho.mensajes_venta || []), nicho.info || "", nicho.saludo || ""].join(" ");
  for (const m of montosEnTexto(textos)) permitidos.add(m);
  // Descuentos en % que vos escribiste ("10% OFF") aplicados a cada precio
  const porcentajes = [...textos.matchAll(/(\d{1,2})\s*%/g)].map((m) => Number(m[1]));
  for (const pct of porcentajes) for (const p of base) {
    permitidos.add(Math.round(p * (1 - pct / 100)));
    permitidos.add(Math.round((p * (1 - pct / 100)) / 100) * 100); // redondeado a $100
  }
  return permitidos;
}

// Devuelve los montos que la IA dijo y que NO existen en tu catálogo
// extra: montos que el dueño ya dijo en este chat (cuentan como confirmados)
export function preciosInventados(texto, nicho, extra = []) {
  const ok = montosPermitidos(nicho);
  for (const m of extra) ok.add(m);
  return montosEnTexto(texto).filter((m) => !ok.has(m));
}

// Busca un servicio del catálogo por nombre (tolerante a mayúsculas, acentos, "y" / "+").
// No confunde "tintura de barba" con "Barba": solo acepta coincidencias casi exactas.
const normalizar = (t = "") => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/\+/g, " y ").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
export function buscarServicio(nombre, nicho) {
  if (!nombre) return null;
  const n = normalizar(nombre);
  const lista = nicho.servicios || [];
  const exacto = lista.find((s) => normalizar(s.nombre) === n);
  if (exacto) return exacto;
  // "corte clasico" encuentra "Corte clásico premium" solo si es el único que empieza así
  const empiezan = lista.filter((s) => normalizar(s.nombre).startsWith(n + " "));
  return empiezan.length === 1 ? empiezan[0] : null;
}
