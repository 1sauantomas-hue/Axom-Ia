"use client";
// Administración (vos, el que vende AXOM): clientes, ajustes y estado del sistema.
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";
import Chequeo, { Copiar } from "@/components/Chequeo";
import { Campo, Aviso, Cargando } from "@/components/ui";
import { IconoClientes, IconoAjustes, IconoCheck, IconoProbar, IconoSalir, IconoMas, IconoEnviar } from "@/components/Iconos";
import { useSesion } from "@/components/useSesion";
import { apiFetch } from "@/lib/supabase";
import { listaDeNichos, getNicho } from "@/lib/config";

const nichos = listaDeNichos();
const btnPrimario = "rounded-xl bg-marino-700 hover:bg-marino-600 disabled:opacity-60 text-white text-base font-medium px-5 py-3.5";
const btnSecundario = "rounded-xl border border-borde hover:border-marino-500 text-neutral-200 text-base px-4 py-3";

export default function Admin() {
  const { cargando, salir } = useSesion({ requerido: "admin" });
  const [seccion, setSeccion] = useState("clientes");

  useEffect(() => {
    const s = new URLSearchParams(location.search).get("seccion");
    if (["clientes", "ajustes", "estado"].includes(s)) setSeccion(s);
  }, []);

  if (cargando) return <Cargando />;

  const secciones = [
    ["clientes", IconoClientes, "Mis clientes"],
    ["ajustes", IconoAjustes, "Ajustes"],
    ["estado", IconoCheck, "Estado del sistema"],
  ];

  return (
    <div className="min-h-screen bg-black pb-12">
      <header className="border-b border-borde">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3"><Logo chico /><span className="hidden sm:inline text-sm text-neutral-500 border-l border-borde pl-3">Administración</span></div>
          <button onClick={salir} className="flex items-center gap-2 rounded-xl border border-borde text-neutral-300 text-base px-4 py-2.5"><IconoSalir size={18} /> Salir</button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 pt-6">
        <nav className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
          {secciones.map(([id, Icono, texto]) => (
            <button key={id} onClick={() => setSeccion(id)}
              className={`flex items-center justify-center gap-2.5 rounded-xl px-4 py-4 text-base font-medium border transition-colors ${seccion === id ? "bg-marino-700 border-marino-600 text-white" : "border-borde bg-superficie text-neutral-300 hover:border-marino-600"}`}>
              <Icono size={20} /> {texto}
            </button>
          ))}
        </nav>
        <div className="flex flex-wrap gap-3 mb-8">
          <Link href="/probar" className={`${btnSecundario} flex items-center gap-2`}><IconoProbar size={18} /> Probar el bot</Link>
          <Link href="/demo" className={btnSecundario}>Ver demostración para clientes</Link>
          <Link href="/tienda" className={`${btnSecundario} border-emerald-700 text-emerald-200`}>LA OFICINA (tienda)</Link>
          <Link href="/crm" className={btnSecundario}>CRM 📱</Link>
          <Link href="/oficina" className={btnSecundario}>Penthouse 3D</Link>
        </div>

        {seccion === "clientes" && <Clientes />}
        {seccion === "ajustes" && <Ajustes />}
        {seccion === "estado" && (
          <>
            <h1 className="text-2xl font-semibold text-white mb-1">Estado del sistema</h1>
            <p className="text-base text-neutral-400 mb-6">Revisá que todo esté conectado. Si algo falta, te indicamos dónde conseguirlo.</p>
            <Chequeo />
          </>
        )}
      </div>
    </div>
  );
}

// ---------------- CLIENTES ----------------
function Clientes() {
  const [lista, setLista] = useState(null);
  const [formulario, setFormulario] = useState(false);
  const [resultado, setResultado] = useState(null); // mensaje de acceso listo para enviar
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    const r = await apiFetch("/api/clientes");
    if (r.ok) setLista(r.clientes); else setError(r.error || "No pudimos cargar tus clientes.");
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  async function nuevaClave(c) {
    if (!confirm(`¿Generar una contraseña nueva para ${c.nombre}? La anterior deja de funcionar.`)) return;
    const r = await apiFetch("/api/clientes", { method: "PATCH", body: JSON.stringify({ id: c.id, accion: "nueva_clave" }) });
    if (r.ok) { setResultado({ titulo: `Nueva contraseña para ${c.nombre}`, ...r }); window.scrollTo({ top: 0, behavior: "smooth" }); }
    else setError(r.error);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-white">Mis clientes</h1>
          <p className="text-base text-neutral-400">Cada cliente entra a su panel con un link, su email y su contraseña.</p>
        </div>
        {!formulario && (
          <button onClick={() => { setFormulario(true); setResultado(null); }} className={`${btnPrimario} flex items-center justify-center gap-2`}>
            <IconoMas size={18} /> Agregar cliente
          </button>
        )}
      </div>

      <Aviso>{error}</Aviso>

      {resultado && (
        <div className="rounded-2xl border border-emerald-900 bg-emerald-950/20 p-5 space-y-4">
          <div className="flex items-center gap-3">
            <IconoCheck size={28} className="text-emerald-400" />
            <div className="text-lg font-semibold text-white">{resultado.titulo}</div>
          </div>
          <p className="text-base text-neutral-300">Enviale este mensaje por WhatsApp. Tiene el link, el email y la contraseña.</p>
          <pre className="whitespace-pre-wrap rounded-xl bg-black border border-borde p-4 text-sm text-neutral-300 font-sans">{resultado.texto}</pre>
          <div className="flex flex-col sm:flex-row gap-3">
            <a href={resultado.linkWhatsApp} target="_blank" rel="noreferrer" className={`${btnPrimario} flex items-center justify-center gap-2`}>
              <IconoEnviar size={18} /> Enviar acceso por WhatsApp
            </a>
            <Copiar texto={resultado.texto} etiqueta="Copiar mensaje" />
          </div>
        </div>
      )}

      {formulario && (
        <FormularioCliente
          alCancelar={() => setFormulario(false)}
          alCrear={(r, nombre) => { setFormulario(false); setResultado({ titulo: `${nombre} fue dado de alta`, ...r }); cargar(); }} />
      )}

      {lista === null ? <div className="text-neutral-500">Cargando…</div> : !lista.length && !formulario ? (
        <div className="rounded-2xl border border-borde bg-superficie p-10 text-center">
          <IconoClientes size={40} className="mx-auto mb-4 text-neutral-600" />
          <p className="text-lg text-neutral-300">Todavía no tenés clientes.</p>
          <p className="text-base text-neutral-500 mt-1">Tocá “Agregar cliente” para dar de alta el primero.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {lista.map((c) => <TarjetaCliente key={c.id} c={c} alNuevaClave={() => nuevaClave(c)} alGuardar={cargar} />)}
        </div>
      )}
    </div>
  );
}

function Estado({ ok, si, no }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-sm ${ok ? "border-emerald-900 text-emerald-300" : "border-amber-900 text-amber-300"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${ok ? "bg-emerald-400" : "bg-amber-400"}`} /> {ok ? si : no}
    </span>
  );
}

function TarjetaCliente({ c, alNuevaClave, alGuardar }) {
  const [editando, setEditando] = useState(false);
  const [phoneId, setPhoneId] = useState(c.whatsapp_phone_id || "");
  const [numero, setNumero] = useState(c.whatsapp_numero_bot || "");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    setGuardando(true);
    const r = await apiFetch("/api/clientes", { method: "PATCH", body: JSON.stringify({ id: c.id, whatsapp_phone_id: phoneId, whatsapp_numero_bot: numero }) });
    setGuardando(false);
    if (!r.ok) return setError(r.error);
    setEditando(false);
    alGuardar();
  }

  return (
    <div className="rounded-2xl border border-borde bg-superficie p-5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <div className="text-xl font-semibold text-white">{c.nombre}</div>
          <div className="text-base text-neutral-400">{getNicho(c.nicho)?.nombre || c.nicho} · {c.email || "sin usuario"}</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Estado ok={c.datos_completos} si="Datos completos" no="Faltan precios" />
          <Estado ok={Boolean(c.whatsapp_phone_id)} si="WhatsApp conectado" no="WhatsApp sin conectar" />
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
        <Link href={`/panel?negocio=${c.id}`} className={`${btnSecundario} text-center`}>Ver panel</Link>
        <Link href={`/mi-negocio?id=${c.id}`} className={`${btnSecundario} text-center`}>Datos del negocio</Link>
        <button onClick={() => setEditando(!editando)} className={btnSecundario}>Conectar WhatsApp</button>
        <button onClick={alNuevaClave} className={btnSecundario}>Nueva contraseña</button>
      </div>
      {editando && (
        <div className="mt-4 rounded-xl border border-borde bg-black p-4 space-y-4">
          <Campo etiqueta="Identificador del número de teléfono" inputMode="numeric" value={phoneId} onChange={(e) => setPhoneId(e.target.value)}
            ayuda="Lo encontrás en Meta → WhatsApp → Configuración de la API. Es un número largo (ej.: 123456789012345)." />
          <Campo etiqueta="Número de WhatsApp del bot" inputMode="tel" value={numero} onChange={(e) => setNumero(e.target.value)}
            ayuda="El número al que le escriben los clientes. Ej.: 11 2345 6789. Se usa para el botón “Probar mi bot”." />
          <Aviso>{error}</Aviso>
          <div className="flex gap-3">
            <button onClick={guardar} disabled={guardando} className={btnPrimario}>{guardando ? "Guardando…" : "Guardar"}</button>
            <button onClick={() => setEditando(false)} className={btnSecundario}>Cancelar</button>
          </div>
        </div>
      )}
    </div>
  );
}

function FormularioCliente({ alCancelar, alCrear }) {
  const [d, setD] = useState({ nombre: "", nicho: "", email: "", whatsapp_humano: "", whatsapp_phone_id: "", whatsapp_numero_bot: "" });
  const [masWhatsApp, setMasWhatsApp] = useState(false);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const cambiar = (k) => (e) => { setD({ ...d, [k]: e.target.value }); setError(""); };

  async function guardar(e) {
    e.preventDefault();
    if (!d.nicho) return setError("Elegí el rubro del negocio.");
    setGuardando(true);
    const r = await apiFetch("/api/clientes", { method: "POST", body: JSON.stringify(d) });
    setGuardando(false);
    if (!r.ok) return setError(r.error || "No pudimos crear el cliente.");
    alCrear(r, d.nombre);
  }

  return (
    <form onSubmit={guardar} className="rounded-2xl border border-borde bg-superficie p-5 sm:p-6 space-y-5">
      <h2 className="text-xl font-semibold text-white">Nuevo cliente</h2>
      <Campo etiqueta="Nombre del negocio" required value={d.nombre} onChange={cambiar("nombre")} placeholder="Ej.: Barbería Don Pepe" />
      <div>
        <span className="block text-base text-neutral-200 mb-2">Rubro</span>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {nichos.map((n) => (
            <button type="button" key={n.id} onClick={() => { setD({ ...d, nicho: n.id }); setError(""); }} aria-pressed={d.nicho === n.id}
              className={`rounded-xl px-4 py-3.5 text-base border text-left transition-colors ${d.nicho === n.id ? "border-marino-500 bg-marino-900/60 text-white" : "border-borde text-neutral-300"}`}>
              {n.nombre}
            </button>
          ))}
        </div>
      </div>
      <Campo etiqueta="Email del dueño" type="email" inputMode="email" required value={d.email} onChange={cambiar("email")} placeholder="dueño@gmail.com" ayuda="Con este email va a ingresar a su panel." />
      <Campo etiqueta="WhatsApp del dueño" inputMode="tel" required value={d.whatsapp_humano} onChange={cambiar("whatsapp_humano")} placeholder="11 2345 6789"
        ayuda="Para enviarle el acceso, recuperar su contraseña y derivarle clientes que pidan hablar con una persona." />
      <button type="button" onClick={() => setMasWhatsApp(!masWhatsApp)} className="text-base text-neutral-300 underline underline-offset-4">
        {masWhatsApp ? "Ocultar conexión de WhatsApp" : "Conexión de WhatsApp (opcional, se puede completar después)"}
      </button>
      {masWhatsApp && (
        <div className="space-y-5">
          <Campo etiqueta="Identificador del número de teléfono (Meta)" inputMode="numeric" value={d.whatsapp_phone_id} onChange={cambiar("whatsapp_phone_id")} />
          <Campo etiqueta="Número de WhatsApp del bot" inputMode="tel" value={d.whatsapp_numero_bot} onChange={cambiar("whatsapp_numero_bot")} />
        </div>
      )}
      <Aviso>{error}</Aviso>
      <div className="flex flex-col sm:flex-row gap-3">
        <button disabled={guardando} className={`${btnPrimario} sm:flex-1`}>{guardando ? "Guardando…" : "Guardar cliente"}</button>
        <button type="button" onClick={alCancelar} className={btnSecundario}>Cancelar</button>
      </div>
    </form>
  );
}

// ---------------- AJUSTES ----------------
const CAMPOS = [
  { clave: "groq_api_key", etiqueta: "Clave de la IA (Groq)", ayuda: "Gratis. Empieza con gsk_", link: "https://console.groq.com/keys", linkTexto: "Conseguir clave" },
  { clave: "whatsapp_token", etiqueta: "Clave de WhatsApp (token de Meta)", ayuda: "Empieza con EAA. Usá un token que no venza (Paso 5 de INSTALAR.md).", link: "https://business.facebook.com/settings/system-users", linkTexto: "Abrir Meta" },
  { clave: "whatsapp_app_secret", etiqueta: "Clave secreta de la app (Meta)", ayuda: "Meta → tu app → Configuración de la app → Básica.", link: "https://developers.facebook.com/apps", linkTexto: "Abrir Meta" },
  { clave: "numero_bot", etiqueta: "Número de WhatsApp para recuperar contraseñas", ayuda: "El número del bot al que tus clientes escriben “Olvidé mi contraseña”. Ej.: 11 2345 6789.", publico: true },
];

function Ajustes() {
  const [datos, setDatos] = useState(null);
  const [valores, setValores] = useState({});
  const [estado, setEstado] = useState({});

  useEffect(() => { apiFetch("/api/ajustes").then((r) => { if (r.ok) { setDatos(r); setValores({ numero_bot: r.ajustes.numero_bot || "" }); } }); }, []);

  async function guardar() {
    setEstado({ guardando: true });
    const cambios = Object.fromEntries(Object.entries(valores).filter(([k, v]) => k === "numero_bot" || v));
    if (cambios.numero_bot) {
      let d = cambios.numero_bot.replace(/\D/g, "").replace(/^0/, "");
      if (d.length === 10) d = "549" + d; // número argentino sin código de país
      cambios.numero_bot = d;
    }
    const r = await apiFetch("/api/ajustes", { method: "POST", body: JSON.stringify(cambios) });
    setEstado(r.ok ? { ok: "Ajustes guardados." } : { error: r.error || "No pudimos guardar." });
    if (r.ok) {
      const n = await apiFetch("/api/ajustes");
      if (n.ok) { setDatos(n); setValores({ numero_bot: n.ajustes.numero_bot || "" }); }
    }
  }

  if (!datos) return <div className="text-neutral-500">Cargando…</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Ajustes</h1>
        <p className="text-base text-neutral-400">Pegá acá las claves. Se guardan de forma segura y no hace falta tocar nada más.</p>
      </div>

      <div className="rounded-2xl border border-borde bg-superficie p-5 sm:p-6 space-y-6">
        {CAMPOS.map((c) => (
          <div key={c.clave}>
            <Campo etiqueta={c.etiqueta} value={valores[c.clave] || ""} autoComplete="off" spellCheck={false}
              onChange={(e) => setValores({ ...valores, [c.clave]: e.target.value })}
              placeholder={!c.publico && datos.ajustes[c.clave] ? `Cargada (${datos.ajustes[c.clave]}). Pegá una nueva para cambiarla.` : "Pegá acá"}
              ayuda={c.ayuda} />
            {c.link && <a href={c.link} target="_blank" rel="noreferrer" className="inline-block mt-2 text-sm text-neutral-300 underline underline-offset-4">{c.linkTexto}</a>}
          </div>
        ))}
        {estado.ok && <Aviso tipo="ok">{estado.ok}</Aviso>}
        <Aviso>{estado.error}</Aviso>
        <button onClick={guardar} disabled={estado.guardando} className={`${btnPrimario} w-full sm:w-auto`}>{estado.guardando ? "Guardando…" : "Guardar"}</button>
      </div>

      <div className="rounded-2xl border border-borde bg-superficie p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-white">Datos para conectar WhatsApp en Meta</h2>
          <p className="text-base text-neutral-400">Copialos y pegalos en Meta → WhatsApp → Configuración → Webhook (Paso 5 de INSTALAR.md).</p>
        </div>
        {[["URL de devolución de llamada", datos.urlWebhook], ["Token de verificación", datos.ajustes.whatsapp_verify_token]].map(([t, v]) => (
          <div key={t}>
            <div className="text-sm text-neutral-400 mb-1.5">{t}</div>
            <div className="flex flex-col sm:flex-row gap-2">
              <code className="flex-1 rounded-xl bg-black border border-borde px-4 py-3 text-base text-white break-all">{v}</code>
              <Copiar texto={v} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
