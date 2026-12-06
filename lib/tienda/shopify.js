// Conexión con Shopify (API oficial, gratis). La usan el Gerente de Tienda y el Financiero.
// Se conecta con el "Client ID" y el "Client secret" de una app creada en el Dev Dashboard de Shopify.
import crypto from "crypto";
import { getAjustes } from "@/lib/ajustes";

const VERSION = process.env.SHOPIFY_API_VERSION || "2026-10";
let token = null, tokenVence = 0, tokenTienda = "";

function dominio(t) {
  let d = String(t || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  if (d && !d.includes(".")) d += ".myshopify.com";
  return d;
}

export async function shopifyConfigurado() {
  const a = await getAjustes();
  return Boolean(a.shopify_tienda && a.shopify_client_id && a.shopify_client_secret);
}

async function obtenerToken() {
  const a = await getAjustes();
  const tienda = dominio(a.shopify_tienda);
  if (token && tokenTienda === tienda && Date.now() < tokenVence) return { token, tienda };
  const r = await fetch(`https://${tienda}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: a.shopify_client_id, client_secret: a.shopify_client_secret }),
  });
  if (!r.ok) throw new Error(`Shopify no aceptó las claves (${r.status}). Revisá Client ID y Client secret.`);
  const d = await r.json();
  token = d.access_token;
  tokenTienda = tienda;
  tokenVence = Date.now() + Math.max(60, (d.expires_in || 3600) - 300) * 1000;
  return { token, tienda };
}

export async function gql(query, variables = {}) {
  const { token: t, tienda } = await obtenerToken();
  const r = await fetch(`https://${tienda}/admin/api/${VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": t },
    body: JSON.stringify({ query, variables }),
  });
  if (!r.ok) throw new Error(`Shopify respondió ${r.status}`);
  const d = await r.json();
  if (d.errors?.length) throw new Error(d.errors.map((e) => e.message).join("; "));
  return d.data;
}

const errores = (x) => {
  const e = x?.userErrors || [];
  if (e.length) throw new Error(e.map((u) => u.message).join("; "));
};

// Firma de los avisos (webhooks) que manda Shopify
export async function webhookValido(cuerpo, firma) {
  const { shopify_client_secret } = await getAjustes();
  if (!shopify_client_secret || !firma) return false;
  const esperada = crypto.createHmac("sha256", shopify_client_secret).update(cuerpo, "utf8").digest("base64");
  return esperada.length === firma.length && crypto.timingSafeEqual(Buffer.from(esperada), Buffer.from(firma));
}

// Le pide a Shopify que avise AL INSTANTE cada venta, carrito y cliente nuevo
const TEMAS = ["ORDERS_CREATE", "CHECKOUTS_CREATE", "CHECKOUTS_UPDATE", "CUSTOMERS_CREATE"];
export async function registrarAvisos(url) {
  const d = await gql(`{ webhookSubscriptions(first: 50) { nodes { id topic uri } } }`);
  const ya = new Set((d.webhookSubscriptions?.nodes || []).filter((w) => w.uri === url).map((w) => w.topic));
  const creados = [];
  for (const topic of TEMAS) {
    if (ya.has(topic)) continue;
    const r = await gql(
      `mutation($topic: WebhookSubscriptionTopic!, $w: WebhookSubscriptionInput!) {
        webhookSubscriptionCreate(topic: $topic, webhookSubscription: $w) { webhookSubscription { id } userErrors { message } } }`,
      { topic, w: { uri: url } }
    );
    errores(r.webhookSubscriptionCreate);
    creados.push(topic);
  }
  return creados;
}

export async function infoTienda() {
  const d = await gql(`{ shop { name currencyCode myshopifyDomain } }`);
  return d.shop;
}

// Ventas recientes (respaldo por si se perdió algún aviso)
export async function ventasDesde(desdeISO) {
  const d = await gql(
    `query($q: String) { orders(first: 50, sortKey: CREATED_AT, reverse: true, query: $q) { nodes {
      id name createdAt totalPriceSet { shopMoney { amount } }
      customer { id firstName lastName email phone }
      lineItems(first: 20) { nodes { title quantity product { id } originalTotalSet { shopMoney { amount } } } }
    } } }`,
    { q: `created_at:>'${desdeISO}'` }
  );
  return (d.orders?.nodes || []).map((o) => ({
    shopify_id: o.id,
    numero: o.name,
    created_at: o.createdAt,
    total: Number(o.totalPriceSet?.shopMoney?.amount || 0),
    cliente: o.customer ? { shopify_id: o.customer.id, nombre: [o.customer.firstName, o.customer.lastName].filter(Boolean).join(" "), email: o.customer.email, telefono: o.customer.phone } : null,
    items: o.lineItems.nodes.map((l) => ({ titulo: l.title, cantidad: l.quantity, producto: l.product?.id || null, total: Number(l.originalTotalSet?.shopMoney?.amount || 0) })),
  }));
}

export async function listarProductos() {
  const d = await gql(`{ products(first: 100, sortKey: UPDATED_AT, reverse: true) { nodes {
    id title handle status createdAt
    variants(first: 1) { nodes { id price compareAtPrice inventoryItem { unitCost { amount } } } }
  } } }`);
  return (d.products?.nodes || []).map((p) => {
    const v = p.variants.nodes[0] || {};
    return {
      shopify_id: p.id, variante_id: v.id || null, titulo: p.title, handle: p.handle, status: p.status, created_at: p.createdAt,
      precio: v.price ? Number(v.price) : null, precio_tachado: v.compareAtPrice ? Number(v.compareAtPrice) : null,
      costo: v.inventoryItem?.unitCost?.amount ? Number(v.inventoryItem.unitCost.amount) : null,
    };
  });
}

let canalTienda = null;
async function idTiendaOnline() {
  if (canalTienda) return canalTienda;
  const d = await gql(`{ publications(first: 20) { nodes { id name } } }`);
  canalTienda = (d.publications?.nodes || []).find((p) => /online store|tienda online/i.test(p.name))?.id || null;
  return canalTienda;
}

// Crea el producto en Shopify. activo=false lo deja como borrador (espera tu aprobación)
export async function crearProducto({ titulo, descripcion, precio, precio_tachado, costo, categoria, activo }) {
  const r = await gql(
    `mutation($p: ProductCreateInput!) { productCreate(product: $p) {
      product { id variants(first: 1) { nodes { id } } } userErrors { message } } }`,
    { p: { title: titulo, descriptionHtml: descripcion || "", productType: categoria || "", status: activo ? "ACTIVE" : "DRAFT", tags: ["axom-oficina"] } }
  );
  errores(r.productCreate);
  const producto = r.productCreate.product;
  const varianteId = producto.variants.nodes[0]?.id;
  await cambiarPrecio({ productoId: producto.id, varianteId, precio, precio_tachado, costo });
  if (activo) await publicar(producto.id);
  return { shopify_id: producto.id, variante_id: varianteId };
}

export async function cambiarPrecio({ productoId, varianteId, precio, precio_tachado, costo }) {
  if (!varianteId) return;
  const v = { id: varianteId };
  if (precio != null) v.price = String(precio);
  if (precio_tachado !== undefined) v.compareAtPrice = precio_tachado ? String(precio_tachado) : null;
  if (costo != null) v.inventoryItem = { cost: String(costo), tracked: false };
  const r = await gql(
    `mutation($id: ID!, $v: [ProductVariantsBulkInput!]!) { productVariantsBulkUpdate(productId: $id, variants: $v) { userErrors { message } } }`,
    { id: productoId, v: [v] }
  );
  errores(r.productVariantsBulkUpdate);
}

export async function editarProducto(productoId, { titulo, descripcion, status }) {
  const p = { id: productoId };
  if (titulo) p.title = titulo;
  if (descripcion) p.descriptionHtml = descripcion;
  if (status) p.status = status;
  const r = await gql(`mutation($p: ProductUpdateInput!) { productUpdate(product: $p) { userErrors { message } } }`, { p });
  errores(r.productUpdate);
  if (status === "ACTIVE") await publicar(productoId);
}

export async function publicar(productoId) {
  const canal = await idTiendaOnline();
  if (!canal) return;
  const r = await gql(
    `mutation($id: ID!, $c: [PublicationInput!]!) { publishablePublish(id: $id, input: $c) { userErrors { message } } }`,
    { id: productoId, c: [{ publicationId: canal }] }
  );
  errores(r.publishablePublish);
}
