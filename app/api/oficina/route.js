// Datos REALES para el penthouse: estado del sistema + números de todos los clientes.
// Con esto cada agente muestra su cristal (verde / amarillo / rojo), sus barras y lo que "dice".
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { usuarioDeLaPeticion, respuestaNoAutorizado } from "@/lib/usuarios";
import { revisarTodo } from "@/lib/instalacion";
import { urlBase } from "@/lib/urls";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ZONA = "America/Argentina/Buenos_Aires";
const TIPOS_AGENDA = ["turno", "pedido", "reserva", "visita", "reserva_clase", "membresia"];
const pesos = (n) => "$" + Math.round(n || 0).toLocaleString("es-AR");
const diaAR = (d) => new Date(d).toLocaleDateString("es-AR", { timeZone: ZONA });
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 100);

function haceCuanto(fecha) {
  const min = Math.max(0, Math.round((Date.now() - new Date(fecha)) / 60000));
  if (min < 1) return "recién";
  if (min < 60) return `hace ${min} min`;
  if (min < 1440) return `hace ${Math.round(min / 60)} h`;
  return `hace ${Math.round(min / 1440)} días`;
}

export async function GET(req) {
  const u = await usuarioDeLaPeticion(req);
  if (u?.perfil?.rol !== "admin") return respuestaNoAutorizado();

  const checks = await revisarTodo({ probar: false, urlWebhook: `${urlBase(req)}/api/whatsapp` });
  const c = Object.fromEntries(checks.map((x) => [x.id, x.estado]));
  const ok = (...ids) => ids.every((id) => c[id] === "ok");
  const lineas = [
    ["BOT WHATSAPP", ok("wa_token", "webhook")],
    ["CRM / PANEL", ok("tablas", "admin") && Boolean(c.clientes) && c.clientes !== "falta"],
    ["BASE DE DATOS", ok("base", "tablas")],
    ["IA (GROQ)", ok("groq")],
  ];
  const lineasOk = lineas.filter(([, v]) => v).length;
  const control = { lineas, pendientes: 4 - lineasOk, todoOk: lineasOk === 4 };
  const faltan = lineas.filter(([, v]) => !v).map(([t]) => t.toLowerCase());

  // Números reales
  let clientes = 0, turnosHoy = 0, turnosHoyConfirmados = 0, ventas30 = 0, pendientes = 0, mensajesHoy = 0, ultimoMensaje = null;
  if (supabaseAdmin && c.tablas === "ok") {
    const hace30 = new Date(Date.now() - 30 * 86400000).toISOString();
    const hoy = diaAR(new Date());
    const [{ count: nClientes }, { data: eventos }, { data: msgs }, { data: ult }] = await Promise.all([
      supabaseAdmin.from("negocios").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("eventos").select("tipo, monto, fecha, estado, created_at").gte("created_at", hace30).limit(20000),
      supabaseAdmin.from("mensajes").select("created_at").eq("rol", "user").gte("created_at", new Date(Date.now() - 86400000).toISOString()).limit(20000),
      supabaseAdmin.from("ajustes").select("valor").eq("clave", "ultimo_webhook").maybeSingle(),
    ]);
    clientes = nClientes || 0;
    for (const e of eventos || []) {
      if (Number(e.monto) > 0) ventas30 += Number(e.monto);
      if (["humano", "precio_a_confirmar"].includes(e.tipo) && e.estado === "pendiente") pendientes++;
      if (TIPOS_AGENDA.includes(e.tipo) && diaAR(e.fecha || e.created_at) === hoy) {
        turnosHoy++;
        if (e.estado === "confirmado" || e.estado === "activa") turnosHoyConfirmados++;
      }
    }
    mensajesHoy = (msgs || []).filter((m) => diaAR(m.created_at) === hoy).length;
    ultimoMensaje = ult?.valor || null;
  }

  const baseOk = c.base === "ok" && c.tablas === "ok";
  const conexion = pct(lineasOk, 4);
  const energia = (e) => (e === "ok" ? 100 : e === "aviso" ? 50 : 10);
  const ficha = (estado, texto, tareas, conex, frase) => {
    const barras = [["Energía", energia(estado)], ["Tareas", tareas], ["Conexión", conex]];
    const animo = Math.round(barras.reduce((a, [, v]) => a + v, 0) / barras.length);
    return { estado, texto, frase, barras: [barras[0], barras[1], ["Ánimo", animo], barras[2]] };
  };

  const agentes = {
    valen: ficha(baseOk ? "ok" : "error", baseOk ? "Supervisando" : "Sin base de datos", Math.max(0, 100 - pendientes * 10), conexion,
      baseOk
        ? `Hoy van ${mensajesHoy} mensajes y ${turnosHoy} turnos entre tus ${clientes} cliente${clientes === 1 ? "" : "s"}. ${pendientes ? `Hay ${pendientes} cosa${pendientes > 1 ? "s" : ""} para que mires vos, te las dejé en cada panel.` : "Todo bajo control, ni una queja."}`
        : "Sin la base de datos no puedo ver nada. Fijate en “Estado del sistema”."),
    bruno: ficha(baseOk ? "ok" : "error", baseOk ? "Trabajando" : "Sin base de datos", pct(turnosHoyConfirmados, turnosHoy), conexion,
      turnosHoy ? `Hoy hay ${turnosHoy} turno${turnosHoy > 1 ? "s" : ""} anotado${turnosHoy > 1 ? "s" : ""} entre todos tus clientes. Los ven al toque en su panel.` : "Por ahora no hay turnos para hoy. Apenas el bot agende uno, queda anotado."),
    franco: ficha(baseOk ? "ok" : "error", baseOk ? "Trabajando" : "Sin base de datos", 100, conexion,
      `En los últimos 30 días el bot registró ${pesos(ventas30)} en ventas. Gasto del sistema: $0, como tiene que ser.`),
    agus: ficha("aviso", "Esperando Instagram", 0, 0, "Todavía no me conectaron Instagram. Apenas lo hagan, arranco con los DMs y los comentarios."),
    mili: ficha("aviso", "Esperando Instagram", 0, 0, "Estoy lista para medir vistas, likes y guardados, pero falta conectar Instagram."),
    tomi: ficha(!baseOk ? "error" : control.todoOk ? "ok" : "aviso", control.todoOk ? "Todo en verde" : "Revisando", conexion, conexion,
      control.todoOk ? "Bot, CRM, base de datos e IA en verde. Tranqui, está todo andando." : `Falta resolver: ${faltan.join(", ")}. Lo ves en “Estado del sistema”.`),
    nico: ficha(c.webhook === "ok" ? "ok" : "aviso", c.webhook === "ok" ? "Vigilando WhatsApp" : "Esperando WhatsApp", c.webhook === "ok" ? 100 : 40, conexion,
      ultimoMensaje ? `Último mensaje de WhatsApp: ${haceCuanto(ultimoMensaje)}. El bot está atento.` : "Todavía no entró ningún mensaje de WhatsApp. Cuando conectes el número, lo vigilo."),
  };

  return Response.json({
    control,
    agentes,
    estados: Object.fromEntries(Object.entries(agentes).map(([k, v]) => [k, v.estado])),
  });
}
