// LOS 7 AGENTES. Cada uno tiene un "ciclo": mira cómo está todo, elige LA tarea más importante
// que tiene ahora, la hace y la anota. El motor los hace girar sin parar:
// Buscar -> Crear -> Publicar -> Medir -> Mejorar -> Repetir.
// No hay horarios: cada vuelta cada agente agarra lo que más rinde EN ESE MOMENTO.
import { supabaseAdmin as db } from "@/lib/supabaseAdmin";
import { preguntarIA } from "@/lib/bot/groq";
import { enviar } from "@/lib/bot/whatsapp";
import { getAjustes } from "@/lib/ajustes";
import * as shopify from "./shopify";
import { anotar, ahora, pedirAprobacion, reglas, ganancia, pesos, hace } from "./registro";
import { contestar, ventanaAbierta } from "./chat";

// Ventanas para MEDIR (no son horarios: son cuánta evidencia hace falta para decidir)
const MEDIR = {
  carritoAbandonadoMin: 15,     // sin pagar 15 min = abandonado -> se sale a buscar
  sinVentasParaMejorarH: 12,    // publicado 12 h sin ventas -> cambiar título/precio/oferta
  sinVentasParaCortarH: 48,     // 48 h y ya se cambió 2 veces -> se corta
  ganadorVentas24h: 3,          // 3+ ventas en 24 h = ganador -> más fuerza
  videoPegoVistas: 10000,       // 10.000+ vistas o alguna venta = pegó -> 3 parecidos
  videoFlopVistas: 1000,        // menos de 1.000 vistas a las 24 h = descartar y hacer otro
  colaIdeas: 6,                 // ideas de producto esperando turno
  colaVideos: 6,                // videos listos esperando ser publicados
};

const horas = (f) => (Date.now() - new Date(f).getTime()) / 3600000;
const margen = (p, comision) => (p.precio ? (Number(p.precio) - Number(p.costo || 0) - Number(p.precio) * comision) / Number(p.precio) : 0);
const ia = (sistema, usuario, op = {}) => preguntarIA([{ role: "system", content: sistema }, { role: "user", content: usuario }], { rapido: true, max_tokens: 700, temperature: 0.8, ...op });

// ======================= JEFE / CEO =======================
// Mira qué vende y qué no, y mueve a cada agente adonde más se vende.
export async function jefe(ctx) {
  await ahora("jefe", "Revisando qué vende y qué no", { ciclo: true });
  const { data: ventas } = await db.from("tienda_ventas").select("items, total, created_at").gte("created_at", hace(24 * 60));
  const porProducto = {};
  for (const v of ventas || []) for (const it of v.items || []) porProducto[it.titulo] = (porProducto[it.titulo] || 0) + it.cantidad;
  const ranking = Object.entries(porProducto).sort((a, b) => b[1] - a[1]);
  const top = ranking[0];
  const ganador = top && top[1] >= MEDIR.ganadorVentas24h ? top[0] : null;

  const { count: carritos } = await db.from("tienda_carritos").select("id", { count: "exact", head: true }).in("estado", ["abierto", "abandonado"]);
  const { count: casos } = await db.from("tienda_casos").select("id", { count: "exact", head: true }).neq("estado", "resuelto");

  const foco = {
    contenido: ganador ? `Más videos de "${ganador}" (es el que más vende)` : top ? `Empujar "${top[0]}"` : "Videos de los productos nuevos",
    investigador: ganador ? `Productos parecidos a "${ganador}"` : "Productos nuevos del rubro",
    gerente: ranking.length ? "Mejorar los que no venden y cortar lo que pierde" : "Subir productos y dejar la tienda lista para vender",
    chat: carritos ? `Recuperar ${carritos} carrito${carritos > 1 ? "s" : ""}` : "Responder al instante y cerrar ventas",
    atencion: casos ? `${casos} caso${casos > 1 ? "s" : ""} abierto${casos > 1 ? "s" : ""}` : "Todo resuelto, atento a reclamos",
    finanzas: "Cortar lo que pierde, empujar lo que gana",
  };
  for (const [id, f] of Object.entries(foco)) {
    const { data } = await db.from("tienda_agentes").select("foco").eq("id", id).maybeSingle();
    if (data?.foco !== f) {
      await db.from("tienda_agentes").upsert({ id, foco: f });
      // Solo se anotan los cambios de estrategia (los contadores de chat/atención cambian todo el tiempo)
      if (["contenido", "investigador", "gerente"].includes(id)) await anotar("jefe", `Orden para ${id.toUpperCase()}: ${f}.`, "orden");
    }
  }
  ctx.ganador = ganador;
  ctx.top = top?.[0] || null;
  await ahora("jefe", ganador ? `Poniendo toda la fuerza en "${ganador}"` : "Coordinando: todos trabajando", { hecha: true, foco: ganador ? `Ganador: ${ganador}` : "Buscar el primer ganador" });
}

// ======================= INVESTIGADOR =======================
// Busca productos sin parar. Si encuentra uno mejor, lo manda a subir.
export async function investigador(ctx) {
  const r = await reglas();
  await ahora("investigador", "Buscando productos", { ciclo: true });
  const { data: cola } = await db.from("tienda_productos").select("id, titulo, puntaje, created_at").in("estado", ["investigando", "subiendo"]);
  if ((cola || []).length >= MEDIR.colaIdeas) {
    // Cola llena: descarta la peor idea vieja para hacer lugar a algo mejor
    const vieja = (cola || []).filter((p) => horas(p.created_at) > 6).sort((a, b) => (a.puntaje || 0) - (b.puntaje || 0))[0];
    if (vieja) {
      await db.from("tienda_productos").update({ estado: "cortado", motivo: "Idea vieja con poco puntaje: le hice lugar a una mejor" }).eq("id", vieja.id);
      await anotar("investigador", `Descarté la idea "${vieja.titulo}" (puntaje ${vieja.puntaje}) para buscar algo mejor.`, "corte");
    }
    await ahora("investigador", "Comparando ideas: me quedo con las mejores");
    return;
  }
  const { data: todos } = await db.from("tienda_productos").select("titulo").order("created_at", { ascending: false }).limit(60);
  const { data: yo } = await db.from("tienda_agentes").select("foco").eq("id", "investigador").maybeSingle();
  const idea = await ia(
    `Sos un investigador de productos para e-commerce en Argentina (dropshipping / proveedores mayoristas locales).
Buscás productos con: problema claro que resuelven, efecto "wow" en video corto, precio de venta entre $15.000 y $80.000 ARS, costo bajo, fácil de enviar.
Respondé SOLO JSON: {"titulo":"nombre vendedor del producto (máx 60 letras)","categoria":"...","porque":"por qué va a vender, 1 línea","donde_conseguirlo":"tipo de proveedor y qué buscar","costo":numero_ARS,"precio":numero_ARS,"precio_tachado":numero_ARS_mayor,"puntaje":1-100,"descripcion":"descripción de venta en 3-4 líneas, beneficios"}`,
    `Tienda: ${r.nombre}. Rubro: ${r.rubro}.
Foco que me dio el Jefe: ${yo?.foco || "productos nuevos del rubro"}.
Ya tenemos o descartamos (NO repetir): ${(todos || []).map((p) => p.titulo).join(" | ") || "nada todavía"}.
Dame UN producto nuevo, el mejor que se te ocurra ahora.`
  );
  if (!idea?.titulo) return;
  const p = { titulo: String(idea.titulo).slice(0, 120), categoria: idea.categoria, costo: Number(idea.costo) || null, precio: Math.round(Number(idea.precio) || 0) || null, precio_tachado: Math.round(Number(idea.precio_tachado) || 0) || null, puntaje: Math.max(1, Math.min(100, Number(idea.puntaje) || 50)) };
  const m = margen(p, r.comision);
  const sirve = p.precio && m >= r.margenMinimo && p.puntaje >= 65;
  const { data: nuevo } = await db.from("tienda_productos").insert({
    ...p, descripcion: idea.descripcion, estado: sirve ? "subiendo" : "investigando",
    motivo: `${idea.porque || ""}${idea.donde_conseguirlo ? ` · Proveedor: ${idea.donde_conseguirlo}` : ""} · Margen ${Math.round(m * 100)}%`,
  }).select().single();
  await anotar("investigador", sirve
    ? `💡 Encontré uno bueno: "${p.titulo}" (puntaje ${p.puntaje}, margen ${Math.round(m * 100)}%). Lo mando a subir YA.`
    : `Encontré "${p.titulo}" (puntaje ${p.puntaje}, margen ${Math.round(m * 100)}%). Queda en observación.`, "idea");
  await ahora("investigador", `Encontré "${p.titulo}"`, { hecha: true });
  if (sirve) ctx.subir = nuevo?.id;
}

// ======================= GERENTE DE TIENDA =======================
// Está en Shopify: sube, mejora títulos, cambia precios, pone ofertas, saca lo que no vende.
export async function gerente(ctx) {
  const r = await reglas();
  await ahora("gerente", "Revisando la tienda", { ciclo: true });
  if (!(await shopify.shopifyConfigurado())) { await ahora("gerente", "Esperando que conectes Shopify", { estado: "esperando" }); return; }

  // 0) Sincroniza lo que hay en Shopify (precios y estados reales), como mucho cada 5 min
  const { data: sync } = await db.from("ajustes").select("valor").eq("clave", "gerente_sync").maybeSingle();
  const enShopify = !sync?.valor || horas(sync.valor) * 60 >= 5 ? await shopify.listarProductos() : [];
  if (enShopify.length || !sync?.valor) await db.from("ajustes").upsert({ clave: "gerente_sync", valor: new Date().toISOString() });
  const dominio = (await getAjustes()).shopify_tienda;
  for (const sp of enShopify) {
    const { data: local } = await db.from("tienda_productos").select("id, estado").eq("shopify_id", sp.shopify_id).maybeSingle();
    const link = sp.handle ? `https://${String(dominio).replace(/^https?:\/\//, "").replace(/\/.*$/, "")}/products/${sp.handle}` : null;
    if (local) await db.from("tienda_productos").update({ titulo: sp.titulo, precio: sp.precio, precio_tachado: sp.precio_tachado, ...(sp.costo != null ? { costo: sp.costo } : {}), ...(link ? { link } : {}), ...(sp.status === "ACTIVE" && local.estado !== "cortado" ? { estado: "vendiendo" } : {}) }).eq("id", local.id);
    else await db.from("tienda_productos").insert({ shopify_id: sp.shopify_id, variante_id: sp.variante_id, titulo: sp.titulo, precio: sp.precio, precio_tachado: sp.precio_tachado, costo: sp.costo, link, estado: sp.status === "ACTIVE" ? "vendiendo" : "cortado", publicado_at: sp.created_at, motivo: "Ya estaba en tu Shopify" });
  }

  // 1) Lo que el Financiero mandó a cortar: se corta YA
  const { data: aCortar } = await db.from("tienda_productos").select("*").eq("estado", "a_cortar").limit(3);
  for (const p of aCortar || []) {
    if (p.shopify_id) await shopify.editarProducto(p.shopify_id, { status: "DRAFT" });
    await db.from("tienda_productos").update({ estado: "cortado", updated_at: new Date().toISOString() }).eq("id", p.id);
    await anotar("gerente", `✂️ Corté "${p.titulo}" de la tienda: ${p.motivo || "no vende"}.`, "corte");
    await ahora("gerente", `Corté "${p.titulo}"`, { hecha: true });
    return;
  }

  // 2) Subir lo que mandó el Investigador
  const { data: subir } = await db.from("tienda_productos").select("*").eq("estado", "subiendo").is("shopify_id", null).order("puntaje", { ascending: false }).limit(1);
  if (subir?.[0]) {
    const p = subir[0];
    await ahora("gerente", `Subiendo "${p.titulo}" a Shopify`);
    const textos = await ia(
      "Sos experto en copywriting y SEO para e-commerce en Argentina. Respondé SOLO JSON: {\"titulo\":\"título SEO vendedor, máx 70 letras\",\"descripcion_html\":\"<p>…</p> con beneficios en lista <ul><li>, prueba social, garantía y llamado a la acción\"}",
      `Producto: ${p.titulo}\nCategoría: ${p.categoria}\nDescripción base: ${p.descripcion}`
    ).catch(() => ({}));
    const titulo = String(textos.titulo || p.titulo).slice(0, 120);
    const ids = await shopify.crearProducto({ titulo, descripcion: textos.descripcion_html || `<p>${p.descripcion || ""}</p>`, precio: p.precio, precio_tachado: p.precio_tachado, costo: p.costo, categoria: p.categoria, activo: r.autonomo });
    await db.from("tienda_productos").update({ ...ids, titulo, estado: r.autonomo ? "vendiendo" : "subiendo", publicado_at: r.autonomo ? new Date().toISOString() : null, updated_at: new Date().toISOString() }).eq("id", p.id);
    if (r.autonomo) await anotar("gerente", `🚀 Publiqué "${titulo}" a ${pesos(p.precio)} (antes ${pesos(p.precio_tachado)}).`, "info");
    else {
      await pedirAprobacion({ agente: "gerente", tipo: "publicar_producto", titulo: `Publicar "${titulo}"`, detalle: `${pesos(p.precio)} · costo ${pesos(p.costo)} · ${p.motivo || ""}`, ref_id: p.id });
      await anotar("gerente", `Dejé "${titulo}" cargado en Shopify como borrador. Te lo dejé para aprobar; mientras, sigo con lo demás.`, "info");
    }
    await ahora("gerente", `Subí "${titulo}"`, { hecha: true });
    return;
  }

  // 3) Lo que no vende: se cambia en el momento (título, precio, oferta) y si sigue sin vender, se corta
  const { data: activos } = await db.from("tienda_productos").select("*").eq("estado", "vendiendo").not("shopify_id", "is", null);
  const quietos = (activos || []).filter((p) => {
    const desde = p.ultima_venta || p.publicado_at || p.created_at;
    return horas(desde) >= MEDIR.sinVentasParaMejorarH && (!p.ultimo_cambio || horas(p.ultimo_cambio) >= MEDIR.sinVentasParaMejorarH);
  }).sort((a, b) => (a.cambios || 0) - (b.cambios || 0));
  const p = quietos[0];
  if (p) {
    if ((p.cambios || 0) >= 2 && horas(p.ultima_venta || p.publicado_at || p.created_at) >= MEDIR.sinVentasParaCortarH) {
      if (r.autonomo) {
        await shopify.editarProducto(p.shopify_id, { status: "DRAFT" });
        await db.from("tienda_productos").update({ estado: "cortado", motivo: "No vendió ni después de 2 cambios" }).eq("id", p.id);
        await anotar("gerente", `✂️ Corté "${p.titulo}": no vendió ni con 2 cambios. Le dejo el lugar a otro.`, "corte");
      } else {
        await pedirAprobacion({ agente: "gerente", tipo: "cortar_producto", titulo: `Cortar "${p.titulo}"`, detalle: "No vendió ni después de 2 cambios de título/precio/oferta.", ref_id: p.id });
        await db.from("tienda_productos").update({ ultimo_cambio: new Date().toISOString() }).eq("id", p.id);
      }
      await ahora("gerente", `Saqué "${p.titulo}"`, { hecha: true });
      return;
    }
    await ahora("gerente", `Mejorando "${p.titulo}" (no vende)`);
    const mejora = await ia(
      "Sos gerente de e-commerce en Argentina. Un producto no vende. Proponé UN cambio fuerte. Respondé SOLO JSON: {\"titulo\":\"nuevo título más vendedor, máx 70 letras\",\"descripcion_html\":\"<p>…</p>\",\"precio\":numero_ARS,\"precio_tachado\":numero_ARS_mayor,\"cambio\":\"qué cambiaste y por qué, 1 línea\"}",
      `Producto: ${p.titulo}\nPrecio actual: ${p.precio}\nCosto: ${p.costo}\nCambios anteriores: ${p.cambios || 0}\nMargen mínimo aceptado: ${Math.round(r.margenMinimo * 100)}%`
    );
    let precio = Math.round(Number(mejora.precio) || p.precio);
    const minimo = p.costo ? Math.ceil(Number(p.costo) / (1 - r.margenMinimo - r.comision)) : 0;
    if (precio < minimo) precio = minimo; // nunca por debajo del margen mínimo
    const tachado = Math.max(Math.round(Number(mejora.precio_tachado) || 0), Math.round(precio * 1.3));
    await shopify.editarProducto(p.shopify_id, { titulo: mejora.titulo, descripcion: mejora.descripcion_html });
    await shopify.cambiarPrecio({ productoId: p.shopify_id, varianteId: p.variante_id, precio, precio_tachado: tachado });
    await db.from("tienda_productos").update({ titulo: mejora.titulo || p.titulo, precio, precio_tachado: tachado, cambios: (p.cambios || 0) + 1, ultimo_cambio: new Date().toISOString() }).eq("id", p.id);
    await anotar("gerente", `🔧 "${p.titulo}" no vendía → ${mejora.cambio || "cambié título y precio"}. Ahora ${pesos(precio)} (antes ${pesos(tachado)}).`, "info");
    await ahora("gerente", `Mejoré "${mejora.titulo || p.titulo}"`, { hecha: true });
    return;
  }
  await ahora("gerente", activos?.length ? `Vigilando ${activos.length} productos a la venta` : "Esperando productos del Investigador");
}

// ======================= VENDEDOR DE CONTENIDO =======================
// Crea videos sin parar. Si uno pega, hace 3 parecidos. Si no funciona, lo descarta y crea otro.
export async function contenido(ctx) {
  await ahora("contenido", "Pensando el próximo video", { ciclo: true });

  // Medir: pegó o no pegó
  const { data: publicados } = await db.from("tienda_contenido").select("*").eq("estado", "publicado");
  for (const v of publicados || []) {
    if (v.vistas >= MEDIR.videoPegoVistas || v.ventas > 0) {
      await db.from("tienda_contenido").update({ estado: "pego", updated_at: new Date().toISOString() }).eq("id", v.id);
      await anotar("contenido", `🔥 PEGÓ el video "${v.gancho}" (${v.vistas.toLocaleString("es-AR")} vistas). Hago 3 parecidos YA.`, "venta");
    } else if (horas(v.updated_at) >= 24 && v.vistas < MEDIR.videoFlopVistas) {
      await db.from("tienda_contenido").update({ estado: "descartado", updated_at: new Date().toISOString() }).eq("id", v.id);
      await anotar("contenido", `Descarté "${v.gancho}" (${v.vistas} vistas en 24 h). Ya estoy con otro.`, "corte");
    }
  }

  // Prioridad 1: clonar lo que pegó (3 parecidos por cada uno)
  const { data: pegaron } = await db.from("tienda_contenido").select("*").eq("estado", "pego");
  for (const v of pegaron || []) {
    const { count } = await db.from("tienda_contenido").select("id", { count: "exact", head: true }).eq("padre_id", v.id);
    if ((count || 0) < 3) return crearVideo({ base: v, numero: (count || 0) + 1 });
  }

  // Prioridad 2: mantener la cola de videos listos llena
  const { count: listos } = await db.from("tienda_contenido").select("id", { count: "exact", head: true }).eq("estado", "listo");
  if ((listos || 0) >= MEDIR.colaVideos) { await ahora("contenido", `${listos} videos listos para publicar, puliendo ganchos`); return; }

  let producto = null;
  if (ctx.ganador) producto = (await db.from("tienda_productos").select("*").eq("titulo", ctx.ganador).maybeSingle()).data;
  if (!producto) {
    const { data: candidatos } = await db.from("tienda_productos").select("*").in("estado", ["vendiendo", "subiendo"]).order("ventas", { ascending: false }).limit(5);
    producto = candidatos?.[Math.floor(Math.random() * (candidatos?.length || 1))] || null;
  }
  if (!producto) { await ahora("contenido", "Esperando el primer producto para filmar"); return; }
  return crearVideo({ producto });
}

async function crearVideo({ producto, base, numero }) {
  const r = await reglas();
  if (base && !producto && base.producto_id) producto = (await db.from("tienda_productos").select("*").eq("id", base.producto_id).maybeSingle()).data;
  await ahora("contenido", base ? `Haciendo el parecido ${numero}/3 de "${base.gancho}"` : `Creando video de "${producto?.titulo}"`);
  const v = await ia(
    `Sos creador de videos cortos que VENDEN (TikTok, Reels, Shorts) para una tienda argentina. Usás: hooks virales en los primeros 2 segundos, storytelling (problema -> descubrimiento -> resultado), copywriting persuasivo, prueba social y llamado a la acción claro. SEO: palabras que la gente busca.
Respondé SOLO JSON: {"gancho":"frase de los primeros 2 segundos","guion":"escena por escena con tiempos (0-2s, 2-6s, ...), qué se ve y qué se dice, 15-30 s en total","texto_post":"texto para la publicación con CTA","hashtags":"#... (6 a 10)"}`,
    base
      ? `Este video PEGÓ: gancho "${base.gancho}". Guion: ${base.guion}\nHacé una variación ${numero} del mismo estilo pero con otro gancho y otro ángulo. Producto: ${producto?.titulo || ""}. Tienda: ${r.nombre}.`
      : `Producto: ${producto.titulo}. Precio ${pesos(producto.precio)}${producto.precio_tachado ? ` (antes ${pesos(producto.precio_tachado)})` : ""}. ${producto.descripcion || ""}\nTienda: ${r.nombre}. Hacé un video nuevo, con un ángulo distinto a los de siempre.`
  );
  if (!v?.gancho) return;
  await db.from("tienda_contenido").insert({ producto_id: producto?.id || null, padre_id: base?.id || null, estado: "listo", gancho: v.gancho, guion: v.guion, texto_post: v.texto_post, hashtags: v.hashtags });
  await anotar("contenido", base ? `🎬 Variación ${numero}/3 lista: "${v.gancho}"` : `🎬 Video listo para "${producto.titulo}": "${v.gancho}"`, "idea");
  await ahora("contenido", `Terminé: "${v.gancho}". Empiezo el siguiente`, { hecha: true });
}

// ======================= VENDEDOR DE CHAT =======================
// Recupera carritos en el momento que abandonan y no deja ningún mensaje sin respuesta.
export async function chat(ctx) {
  await ahora("chat", "Revisando carritos y chats", { ciclo: true });
  const a = await getAjustes();
  const phoneId = a.tienda_whatsapp_phone_id;

  // Mensajes que quedaron sin respuesta (por si algo falló): se contestan ya
  if (phoneId) {
    const { data: ultimos } = await db.from("tienda_chats").select("telefono, nombre, rol, texto, created_at").gte("created_at", hace(24 * 60)).order("created_at", { ascending: false }).limit(200);
    const visto = new Set();
    for (const m of ultimos || []) {
      if (visto.has(m.telefono)) continue;
      visto.add(m.telefono);
      if (m.rol === "user" && horas(m.created_at) * 60 > 1) {
        const r = await contestar({ telefono: m.telefono, nombre: m.nombre, texto: m.texto });
        await enviar(phoneId, m.telefono, r.respuesta);
        await db.from("tienda_chats").insert({ telefono: m.telefono, nombre: m.nombre, rol: "assistant", agente: r.agente, texto: r.respuesta });
        await anotar("chat", `Le contesté a ${m.nombre || m.telefono}, que había quedado sin respuesta.`);
        await ahora("chat", `Contesté a ${m.nombre || m.telefono}`, { hecha: true });
        return;
      }
    }
  }

  // Carritos abandonados: se salen a buscar en el momento
  const { data: carritos } = await db.from("tienda_carritos").select("*").eq("estado", "abierto").lte("created_at", hace(MEDIR.carritoAbandonadoMin)).limit(5);
  for (const c of carritos || []) {
    const que = (c.items || []).map((i) => i.titulo).join(", ");
    if (phoneId && c.telefono && (await ventanaAbierta(c.telefono))) {
      const nombre = (c.cliente || "").split(" ")[0];
      const texto = `¡Hola${nombre ? ` ${nombre}` : ""}! Vi que te quedó ${que || "tu compra"} en el carrito 🛒 ¿Te surgió alguna duda? Te lo dejo acá para terminarla en 1 minuto: ${c.link || ""}`;
      await enviar(phoneId, c.telefono, texto);
      await db.from("tienda_chats").insert({ telefono: c.telefono, nombre: c.cliente, rol: "assistant", agente: "chat", texto });
      await db.from("tienda_carritos").update({ estado: "contactado", contactado_at: new Date().toISOString() }).eq("id", c.id);
      await anotar("chat", `🛒 Salí a buscar el carrito de ${c.cliente || c.telefono} (${pesos(c.total)}) por WhatsApp.`, "venta");
    } else {
      // Fuera de las 24 h de WhatsApp escribir cuesta plata: lo cubre el mail automático GRATIS de Shopify
      await db.from("tienda_carritos").update({ estado: "abandonado" }).eq("id", c.id);
      await anotar("chat", `🛒 Carrito abandonado de ${c.cliente || c.email || "un cliente"} (${pesos(c.total)}). Le llega el mail gratis de Shopify; si escribe, lo cierro yo.`, "alerta");
    }
    await ahora("chat", `Recuperando carrito de ${c.cliente || c.email || c.telefono}`, { hecha: true });
    return;
  }
  await ahora("chat", phoneId ? "Atento: respondo apenas alguien escribe" : "Esperando que conectes el WhatsApp de la tienda", phoneId ? {} : { estado: "esperando" });
}

// ======================= ATENCIÓN =======================
export async function atencion() {
  await ahora("atencion", "Revisando reclamos, envíos y devoluciones", { ciclo: true });
  const { data: casos } = await db.from("tienda_casos").select("*").neq("estado", "resuelto").order("created_at").limit(20);
  // Un caso sin mensajes nuevos del cliente en 48 h se da por resuelto
  for (const c of casos || []) {
    if (c.estado === "abierto" && horas(c.updated_at) > 48) {
      const { count } = await db.from("tienda_chats").select("id", { count: "exact", head: true }).eq("telefono", c.telefono).eq("rol", "user").gte("created_at", c.updated_at);
      if (!count) {
        await db.from("tienda_casos").update({ estado: "resuelto", updated_at: new Date().toISOString() }).eq("id", c.id);
        await anotar("atencion", `✅ Cerré el caso de ${c.cliente || c.telefono} (${c.tipo}): no volvió a reclamar.`);
        await ahora("atencion", `Cerré el caso de ${c.cliente || c.telefono}`, { hecha: true });
        return;
      }
    }
  }
  const urgentes = (casos || []).filter((c) => c.estado === "necesita_al_dueno").length;
  await ahora("atencion", casos?.length ? `${casos.length} caso${casos.length > 1 ? "s" : ""} abierto${casos.length > 1 ? "s" : ""}${urgentes ? ` (${urgentes} te necesita${urgentes > 1 ? "n" : ""})` : ""}` : "Sin reclamos. Atento al WhatsApp");
}

// ======================= FINANCIERO =======================
// Si algo pierde plata, lo corta. Si algo gana, le dice al Jefe que le ponga más fuerza.
export async function finanzas(ctx) {
  const r = await reglas();
  await ahora("finanzas", "Controlando la plata", { ciclo: true });
  const { data: activos } = await db.from("tienda_productos").select("*").in("estado", ["vendiendo", "subiendo"]);
  for (const p of activos || []) {
    if (!p.precio || p.costo == null) continue;
    const m = margen(p, r.comision);
    if (m < 0) {
      await db.from("tienda_productos").update({ estado: "a_cortar", motivo: `Pierde plata: margen ${Math.round(m * 100)}%` }).eq("id", p.id);
      await anotar("finanzas", `🚨 "${p.titulo}" PIERDE plata (margen ${Math.round(m * 100)}%). Lo mando a cortar ya.`, "alerta");
      await ahora("finanzas", `Corté "${p.titulo}" (pierde plata)`, { hecha: true });
      return;
    }
  }
  const { data: ventas } = await db.from("tienda_ventas").select("total, costo, created_at").gte("created_at", hace(24 * 60));
  const ganancia24 = (ventas || []).reduce((s, v) => s + ganancia(v, r.comision), 0);
  if (ctx.ganador) {
    const { data: yo } = await db.from("tienda_agentes").select("tarea").eq("id", "finanzas").maybeSingle();
    const aviso = `"${ctx.ganador}" gana plata: Jefe, ponele más fuerza`;
    if (!yo?.tarea?.includes(ctx.ganador)) await anotar("finanzas", `📈 ${aviso}.`, "venta");
    await ahora("finanzas", aviso, { hecha: true });
    return;
  }
  await ahora("finanzas", `Ganancia últimas 24 h: ${pesos(ganancia24)}`);
}

export const ORDEN = [["jefe", jefe], ["finanzas", finanzas], ["investigador", investigador], ["gerente", gerente], ["contenido", contenido], ["chat", chat], ["atencion", atencion]];
