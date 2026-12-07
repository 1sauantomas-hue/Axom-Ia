// Agentes de RECLUTACIÓN (busca negocios en el mapa público y gratuito de OpenStreetMap)
// y de VENTAS (escribe un mensaje a medida para ofrecerles AXOM). Todo gratis.
import { getNicho } from "./config";
import { preguntarIA } from "./bot/groq";
export { numeroWhatsApp } from "./telefono";

const UA = { "User-Agent": "AXOM-IA/1.0 (buscador de negocios)" };
const OVERPASS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

async function json(url, opciones = {}, ms = 30000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { ...opciones, headers: { ...UA, ...(opciones.headers || {}) }, signal: ctl.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally { clearTimeout(t); }
}

// Ciudad → recuadro del mapa
export async function ubicarCiudad(ciudad) {
  const q = new URLSearchParams({ q: `${ciudad}, Argentina`, format: "json", limit: "1" });
  const r = await json(`https://nominatim.openstreetmap.org/search?${q}`);
  if (!r?.length) return null;
  const [sur, norte, oeste, este] = r[0].boundingbox.map(Number);
  return { sur, norte, oeste, este, nombre: r[0].display_name.split(",")[0] };
}

const tag = (t, ...claves) => { for (const k of claves) if (t?.[k]) return String(t[k]).trim(); return null; };

function aProspecto(origenId, nombre, t, nichoId, ciudad, direccionAlt) {
  const calle = [tag(t, "addr:street"), tag(t, "addr:housenumber")].filter(Boolean).join(" ");
  let ig = tag(t, "contact:instagram", "instagram");
  if (ig) ig = ig.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/[/?].*$/, "").replace(/^@/, "");
  return {
    origen_id: origenId,
    nombre,
    nicho: nichoId,
    ciudad,
    direccion: calle || direccionAlt || null,
    telefono: tag(t, "contact:whatsapp", "contact:mobile", "phone", "contact:phone", "mobile"),
    web: tag(t, "website", "contact:website"),
    instagram: ig || null,
    email: tag(t, "email", "contact:email"),
  };
}

function pasaFiltro(nombre, t, mapa) {
  if (!mapa.nombre_contiene?.length) return true;
  const n = (nombre || "").toLowerCase();
  if (mapa.nombre_contiene.some((x) => n.includes(x))) return true;
  return Boolean(mapa.o_etiqueta && t?.[mapa.o_etiqueta[0]] === mapa.o_etiqueta[1]);
}

// Fuente 1: Overpass (más completa). Prueba varios servidores.
async function buscarOverpass(caja, mapa) {
  const { sur, oeste, norte, este } = caja;
  const partes = mapa.etiquetas.map(([k, v]) => `nwr["${k}"="${v}"](${sur},${oeste},${norte},${este});`).join("");
  const consulta = `[out:json][timeout:25];(${partes});out center tags 400;`;
  let ultimo;
  for (const servidor of OVERPASS) {
    try {
      const r = await json(`${servidor}?${new URLSearchParams({ data: consulta })}`, {}, 35000);
      return (r.elements || []).filter((e) => e.tags?.name).map((e) => ({ id: `osm:${e.type}/${e.id}`, nombre: e.tags.name, tags: e.tags }));
    } catch (e) { ultimo = e; }
  }
  throw ultimo || new Error("Sin respuesta del mapa");
}

// Fuente 2 (respaldo): Nominatim
async function buscarNominatim(caja, mapa) {
  const vb = `${caja.oeste},${caja.norte},${caja.este},${caja.sur}`;
  const res = [];
  for (const [, valor] of mapa.etiquetas) {
    const q = new URLSearchParams({ q: `[${valor}]`, format: "jsonv2", limit: "50", viewbox: vb, bounded: "1", extratags: "1", addressdetails: "1" });
    const r = await json(`https://nominatim.openstreetmap.org/search?${q}`);
    for (const x of r || []) {
      if (!x.name) continue;
      const a = x.address || {};
      res.push({ id: `osm:${x.osm_type}/${x.osm_id}`, nombre: x.name, tags: x.extratags || {}, direccion: [a.road, a.house_number].filter(Boolean).join(" ") });
    }
    await new Promise((ok) => setTimeout(ok, 1100)); // regla de uso: 1 consulta por segundo
  }
  return res;
}

export async function buscarNegocios(nichoId, ciudad) {
  const nicho = getNicho(nichoId);
  const mapa = nicho?.mapa;
  if (!mapa) throw new Error("Ese rubro no tiene configurada la búsqueda en el mapa.");
  const caja = await ubicarCiudad(ciudad);
  if (!caja) throw new Error(`No encontré la ciudad “${ciudad}”. Probá escribiéndola de otra forma.`);
  let crudos;
  try { crudos = await buscarOverpass(caja, mapa); }
  catch { crudos = await buscarNominatim(caja, mapa); }
  const vistos = new Set();
  return crudos
    .filter((x) => pasaFiltro(x.nombre, x.tags, mapa))
    .filter((x) => (vistos.has(x.id) ? false : vistos.add(x.id)))
    .map((x) => aProspecto(x.id, x.nombre, x.tags, nichoId, caja.nombre, x.direccion));
}

// Agente de VENTAS: mensaje a medida, sin links, en criollo
export async function redactarMensaje(p, firma) {
  const nicho = getNicho(p.nicho);
  const quien = firma?.trim() || "el equipo de AXOM IA";
  const ia = await preguntarIA([
    {
      role: "system",
      content: `Sos un vendedor argentino de AXOM IA y escribís un primer mensaje de WhatsApp a un negocio que no te conoce.
Hablás natural, con voseo, cordial y breve (4 a 6 líneas). Máximo 1 emoji. Sin links, sin precios, sin exagerar ni prometer cosas que no se dicen acá.
QUÉ ES AXOM IA: un asistente de WhatsApp con inteligencia artificial para negocios. Responde consultas y precios al instante, las 24 hs; toma turnos, pedidos o reservas solo; y el dueño ve todo en un panel desde el celular. Cuando hace falta, le avisa al dueño para que intervenga.
ESTRUCTURA: saludo usando el nombre del negocio · quién escribe (firmás como "${quien}, de AXOM IA") · un beneficio concreto para un/a ${nicho?.nombre?.toLowerCase() || "negocio"} · pregunta suave si le interesa que le cuentes · última línea: "Si no te interesa, avisame y no te escribo más 🙏".
Respondé SOLO JSON: {"mensaje": "..."}`,
    },
    { role: "user", content: `Negocio: ${p.nombre}${p.direccion ? ` (${p.direccion}, ${p.ciudad || ""})` : p.ciudad ? ` (${p.ciudad})` : ""}. Rubro: ${nicho?.nombre || p.nicho || "comercio"}.` },
  ], { temperature: 0.7, max_tokens: 400 });
  const msg = String(ia?.mensaje || "").trim().replace(/https?:\/\/\S+/g, "").trim();
  if (!msg) throw new Error("La IA no devolvió un mensaje.");
  return msg;
}
