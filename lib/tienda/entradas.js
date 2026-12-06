// Lo que entra desde Shopify (ventas, carritos, clientes) se guarda en el CRM al instante.
import { supabaseAdmin as db } from "@/lib/supabaseAdmin";
import { telArgentino } from "@/lib/usuarios";
import { anotar, pesos } from "./registro";

const gid = (tipo, id) => (String(id).startsWith("gid://") ? String(id) : `gid://shopify/${tipo}/${id}`);
const tel = (t) => (t ? telArgentino(t) : null);

export async function guardarCliente({ shopify_id, nombre, email, telefono, origen = "tienda" }) {
  telefono = tel(telefono);
  let existente = null;
  if (shopify_id) existente = (await db.from("tienda_clientes").select("*").eq("shopify_id", shopify_id).maybeSingle()).data;
  if (!existente && telefono) existente = (await db.from("tienda_clientes").select("*").eq("telefono", telefono).maybeSingle()).data;
  if (!existente && email) existente = (await db.from("tienda_clientes").select("*").eq("email", email).limit(1).maybeSingle()).data;
  if (existente) {
    const cambios = { ultimo_contacto: new Date().toISOString() };
    if (shopify_id && !existente.shopify_id) cambios.shopify_id = shopify_id;
    if (nombre && !existente.nombre) cambios.nombre = nombre;
    if (email && !existente.email) cambios.email = email;
    if (telefono && !existente.telefono) cambios.telefono = telefono;
    await db.from("tienda_clientes").update(cambios).eq("id", existente.id);
    return { ...existente, ...cambios, nuevo: false };
  }
  const { data } = await db.from("tienda_clientes")
    .insert({ shopify_id, nombre, email, telefono, origen, ultimo_contacto: new Date().toISOString() }).select().single();
  if (data) await anotar("chat", `Cliente nuevo en el CRM: ${nombre || email || telefono || "sin nombre"} (${origen}).`, "info");
  return { ...data, nuevo: true };
}

// Una venta nueva (desde el aviso de Shopify o desde la revisión de respaldo)
export async function guardarVenta(v) {
  const { data: ya } = await db.from("tienda_ventas").select("id").eq("shopify_id", v.shopify_id).maybeSingle();
  if (ya) return null;

  const cliente = v.cliente ? await guardarCliente({ ...v.cliente, origen: "compra" }) : null;

  // Costo de lo vendido, con los costos que cargó el Investigador
  let costo = 0;
  for (const it of v.items || []) {
    if (!it.producto) continue;
    const { data: p } = await db.from("tienda_productos").select("id, costo, ventas, ingresos, estado").eq("shopify_id", it.producto).maybeSingle();
    if (!p) continue;
    costo += Number(p.costo || 0) * it.cantidad;
    await db.from("tienda_productos").update({
      ventas: (p.ventas || 0) + it.cantidad, ingresos: Number(p.ingresos || 0) + it.total,
      ultima_venta: new Date().toISOString(), estado: p.estado === "cortado" ? "cortado" : "vendiendo", updated_at: new Date().toISOString(),
    }).eq("id", p.id);
  }

  // ¿Viene de un carrito que el Vendedor de chat salió a buscar?
  let recuperada = false;
  if (cliente?.email || cliente?.telefono) {
    const filtro = [cliente.email && `email.eq.${cliente.email}`, cliente.telefono && `telefono.eq.${cliente.telefono}`].filter(Boolean).join(",");
    const { data: carritos } = await db.from("tienda_carritos").select("id, estado").or(filtro).in("estado", ["abandonado", "contactado", "abierto"]);
    for (const c of carritos || []) {
      if (c.estado === "contactado") recuperada = true;
      await db.from("tienda_carritos").update({ estado: c.estado === "contactado" ? "recuperado" : "comprado", updated_at: new Date().toISOString() }).eq("id", c.id);
    }
  }

  await db.from("tienda_ventas").insert({
    shopify_id: v.shopify_id, numero: v.numero, cliente_id: cliente?.id || null, cliente: cliente?.nombre || cliente?.email || "Cliente",
    total: v.total, costo, items: v.items, recuperada, canal: recuperada ? "carrito recuperado" : "tienda", created_at: v.created_at || new Date().toISOString(),
  });
  if (cliente?.id) {
    const compras = (cliente.compras || 0) + 1;
    await db.from("tienda_clientes").update({ compras, gastado: Number(cliente.gastado || 0) + v.total, estado: compras > 1 ? "recurrente" : "compro" }).eq("id", cliente.id);
  }
  const que = (v.items || []).map((i) => `${i.cantidad}× ${i.titulo}`).join(", ");
  await anotar("finanzas", `💰 VENTA ${v.numero || ""}: ${pesos(v.total)} — ${que}${recuperada ? " (carrito recuperado por el Vendedor de chat)" : ""}`, "venta");
  return true;
}

// Aviso de Shopify con un pedido (formato REST de los webhooks)
export function ventaDesdeAviso(o) {
  const c = o.customer || {};
  return {
    shopify_id: o.admin_graphql_api_id || gid("Order", o.id),
    numero: o.name,
    created_at: o.created_at,
    total: Number(o.total_price || 0),
    cliente: {
      shopify_id: c.admin_graphql_api_id || (c.id ? gid("Customer", c.id) : null),
      nombre: [c.first_name, c.last_name].filter(Boolean).join(" ") || o.billing_address?.name,
      email: o.email || c.email, telefono: o.phone || c.phone || o.billing_address?.phone || o.shipping_address?.phone,
    },
    items: (o.line_items || []).map((l) => ({ titulo: l.title, cantidad: l.quantity, producto: l.product_id ? gid("Product", l.product_id) : null, total: Number(l.price || 0) * l.quantity })),
  };
}

// Carrito / checkout (formato REST de los webhooks)
export async function guardarCarrito(ch) {
  const shopify_id = String(ch.token || ch.id);
  const nombre = [ch.customer?.first_name, ch.customer?.last_name].filter(Boolean).join(" ") || ch.billing_address?.name || null;
  const fila = {
    shopify_id, cliente: nombre, email: ch.email || ch.customer?.email || null,
    telefono: tel(ch.phone || ch.customer?.phone || ch.shipping_address?.phone || ch.billing_address?.phone),
    total: Number(ch.total_price || 0), link: ch.abandoned_checkout_url || null,
    items: (ch.line_items || []).map((l) => ({ titulo: l.title, cantidad: l.quantity })), updated_at: new Date().toISOString(),
  };
  const { data: ya } = await db.from("tienda_carritos").select("id, estado").eq("shopify_id", shopify_id).maybeSingle();
  if (ch.completed_at) {
    if (ya) await db.from("tienda_carritos").update({ estado: ya.estado === "contactado" ? "recuperado" : "comprado", updated_at: fila.updated_at }).eq("id", ya.id);
    return;
  }
  if (ya) await db.from("tienda_carritos").update(fila).eq("id", ya.id);
  else {
    await db.from("tienda_carritos").insert({ ...fila, estado: "abierto" });
    if (fila.email || fila.telefono) await guardarCliente({ nombre, email: fila.email, telefono: fila.telefono, origen: "carrito" });
  }
}
