// Avisos AL INSTANTE de Shopify: cada venta, carrito y cliente nuevo entra al CRM en el momento.
import { after } from "next/server";
import { webhookValido } from "@/lib/tienda/shopify";
import { guardarVenta, ventaDesdeAviso, guardarCarrito, guardarCliente } from "@/lib/tienda/entradas";
import { secretoMotor } from "@/lib/tienda/motor";
import { urlBase } from "@/lib/urls";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(req) {
  const cuerpo = await req.text();
  if (!(await webhookValido(cuerpo, req.headers.get("x-shopify-hmac-sha256")))) return new Response("Firma inválida", { status: 401 });
  let d;
  try { d = JSON.parse(cuerpo); } catch { return new Response("ok"); }
  const tema = req.headers.get("x-shopify-topic");
  try {
    if (tema === "orders/create") {
      await guardarVenta(ventaDesdeAviso(d));
      // Una venta mueve todo: el Jefe y el Financiero reaccionan ya, no en la próxima vuelta
      const url = `${urlBase(req)}/api/tienda/motor`;
      const secreto = await secretoMotor();
      after(() => fetch(url, { method: "POST", headers: { "x-motor": secreto } }).catch(() => {}));
    } else if (tema === "checkouts/create" || tema === "checkouts/update") {
      await guardarCarrito(d);
    } else if (tema === "customers/create") {
      await guardarCliente({ shopify_id: d.admin_graphql_api_id, nombre: [d.first_name, d.last_name].filter(Boolean).join(" "), email: d.email, telefono: d.phone, origen: "tienda" });
    }
  } catch (e) {
    console.error("Aviso de Shopify:", e);
  }
  return new Response("ok");
}
