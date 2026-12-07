"use client";
// Ventas: agente de Reclutación (busca negocios) + agente de Ventas (escribe el mensaje).
// El envío es desde el WhatsApp del vendedor, de a uno, para cuidar el número.
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/supabase";
import { listaDeNichos, getNicho } from "@/lib/config";
import { numeroWhatsApp } from "@/lib/telefono";
import { Aviso } from "./ui";
import { IconoMas, IconoEnviar, IconoCopiar } from "./Iconos";

const nichos = listaDeNichos();
const btnP = "rounded-xl bg-marino-700 hover:bg-marino-600 disabled:opacity-50 text-white text-base font-medium px-5 py-3";
const btnS = "rounded-xl border border-borde hover:border-marino-500 text-neutral-200 text-sm px-3.5 py-2.5";
const FILTROS = [
  ["todos", "Todos"], ["nuevo", "Nuevos"], ["mensaje_listo", "Mensaje listo"], ["contactado", "Contactados"],
  ["interesado", "Les interesó"], ["cliente", "Clientes"], ["no_interesado", "No les interesó"], ["descartado", "Descartados"],
];
const ESTADO = {
  nuevo: ["Nuevo", "border-borde text-neutral-300"], mensaje_listo: ["Mensaje listo", "border-marino-600 text-blue-200"],
  contactado: ["Contactado", "border-amber-800 text-amber-300"], interesado: ["Le interesó", "border-emerald-800 text-emerald-300"],
  cliente: ["Cliente", "border-emerald-600 text-emerald-200"], no_interesado: ["No le interesó", "border-borde text-neutral-500"],
  descartado: ["Descartado", "border-borde text-neutral-600"],
};

export default function Ventas() {
  const [lista, setLista] = useState(null);
  const [firma, setFirma] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [soloTel, setSoloTel] = useState(false);
  const [buscar, setBuscar] = useState({ nicho: "barberia", ciudad: "Mar del Plata" });
  const [ocupado, setOcupado] = useState("");
  const [aviso, setAviso] = useState({});
  const [manual, setManual] = useState(null);

  const cargar = useCallback(async () => {
    const r = await apiFetch("/api/prospectos");
    if (r.ok) { setLista(r.prospectos); setFirma((f) => f || r.firma || ""); } else setAviso({ error: r.error || "No pude cargar la lista." });
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  async function post(body) { return apiFetch("/api/prospectos", { method: "POST", body: JSON.stringify(body) }); }

  async function reclutar() {
    setOcupado("buscar"); setAviso({});
    const r = await post({ accion: "buscar", ...buscar });
    setOcupado("");
    if (!r.ok) return setAviso({ error: r.error });
    setAviso({ ok: r.encontrados ? `Encontré ${r.encontrados} negocios (${r.nuevos} nuevos en tu lista, ${r.conTelefono} con teléfono).` : "No encontré negocios de ese rubro en esa ciudad. Probá con otro rubro o ciudad." });
    cargar();
  }

  const visibles = useMemo(() => (lista || [])
    .filter((p) => filtro === "todos" ? !["descartado"].includes(p.estado) : p.estado === filtro)
    .filter((p) => !soloTel || p.telefono), [lista, filtro, soloTel]);

  async function redactarVarios() {
    const ids = visibles.filter((p) => !p.mensaje && p.telefono).slice(0, 8).map((p) => p.id);
    if (!ids.length) return setAviso({ error: "No hay negocios con teléfono y sin mensaje en esta vista." });
    setOcupado("redactar"); setAviso({});
    const r = await post({ accion: "redactar", ids });
    setOcupado("");
    setAviso(r.ok ? { ok: `El agente de Ventas escribió ${r.hechos} mensajes.` } : { error: r.error });
    cargar();
  }

  async function guardarFirma() {
    await post({ accion: "firma", firma });
    setAviso({ ok: "Firma guardada. Los próximos mensajes van a salir con tu nombre." });
  }

  const cuenta = (e) => (lista || []).filter((p) => (e === "todos" ? p.estado !== "descartado" : p.estado === e)).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Ventas</h1>
        <p className="text-base text-neutral-400">Tus agentes buscan negocios que pueden usar AXOM y les escriben un mensaje a medida. Vos lo enviás desde tu WhatsApp con un toque.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-2xl border border-borde bg-superficie p-5">
          <div className="text-sm text-neutral-500">Agente de Reclutación</div>
          <div className="text-lg text-white font-medium mt-0.5">Busca negocios en tu ciudad</div>
          <div className="grid grid-cols-2 gap-2 mt-4">
            <select value={buscar.nicho} onChange={(e) => setBuscar({ ...buscar, nicho: e.target.value })} className="rounded-xl bg-black border border-borde px-3 py-3 text-base text-white">
              {nichos.filter((n) => n.mapa).map((n) => <option key={n.id} value={n.id}>{n.nombre}</option>)}
            </select>
            <input value={buscar.ciudad} onChange={(e) => setBuscar({ ...buscar, ciudad: e.target.value })} placeholder="Ciudad" className="rounded-xl bg-black border border-borde px-3 py-3 text-base text-white" />
          </div>
          <button onClick={reclutar} disabled={!!ocupado} className={`${btnP} w-full mt-3`}>{ocupado === "buscar" ? "Buscando en el mapa…" : "Buscar negocios"}</button>
          <button onClick={() => setManual({ nombre: "", telefono: "", instagram: "", nicho: buscar.nicho, ciudad: buscar.ciudad })} className="mt-2 w-full text-sm text-neutral-400 hover:text-white flex items-center justify-center gap-1.5"><IconoMas size={15} /> Agregar uno a mano</button>
        </div>
        <div className="rounded-2xl border border-borde bg-superficie p-5">
          <div className="text-sm text-neutral-500">Agente de Ventas</div>
          <div className="text-lg text-white font-medium mt-0.5">Escribe un mensaje a medida para cada uno</div>
          <label className="block mt-4 text-sm text-neutral-400">Firma (tu nombre)</label>
          <div className="flex gap-2 mt-1">
            <input value={firma} onChange={(e) => setFirma(e.target.value)} placeholder="Ej.: Tomás" className="flex-1 min-w-0 rounded-xl bg-black border border-borde px-3 py-3 text-base text-white" />
            <button onClick={guardarFirma} className={btnS}>Guardar</button>
          </div>
          <button onClick={redactarVarios} disabled={!!ocupado} className={`${btnP} w-full mt-3`}>{ocupado === "redactar" ? "Escribiendo mensajes…" : "Escribir mensajes (hasta 8)"}</button>
        </div>
      </div>

      {manual && (
        <div className="rounded-2xl border border-borde bg-superficie p-5 space-y-3">
          <div className="text-lg text-white font-medium">Agregar negocio a mano</div>
          {[["nombre", "Nombre del negocio"], ["telefono", "WhatsApp (ej.: 223 512 3456)"], ["instagram", "Instagram (opcional, sin @)"], ["ciudad", "Ciudad"]].map(([k, t]) => (
            <input key={k} value={manual[k]} onChange={(e) => setManual({ ...manual, [k]: e.target.value })} placeholder={t} className="w-full rounded-xl bg-black border border-borde px-3 py-3 text-base text-white" />
          ))}
          <select value={manual.nicho} onChange={(e) => setManual({ ...manual, nicho: e.target.value })} className="w-full rounded-xl bg-black border border-borde px-3 py-3 text-base text-white">
            {nichos.map((n) => <option key={n.id} value={n.id}>{n.nombre}</option>)}
          </select>
          <div className="flex gap-2">
            <button onClick={async () => { const r = await post({ accion: "agregar", ...manual }); if (r.ok) { setManual(null); cargar(); } else setAviso({ error: r.error }); }} className={btnP}>Guardar</button>
            <button onClick={() => setManual(null)} className={btnS}>Cancelar</button>
          </div>
        </div>
      )}

      {aviso.ok && <Aviso tipo="ok">{aviso.ok}</Aviso>}
      <Aviso>{aviso.error}</Aviso>

      <div className="rounded-xl border border-borde px-4 py-3 text-sm text-neutral-400">
        Los mensajes salen <b className="text-neutral-200">desde tu WhatsApp, de a uno</b>. WhatsApp bloquea los números que mandan mensajes automáticos masivos a gente que no les escribió, y así tu número queda a salvo. Respetá a quien te diga que no le interesa, y no le escribas a quien esté anotado en el Registro “No Llame”.
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTROS.map(([id, t]) => (
          <button key={id} onClick={() => setFiltro(id)} className={`rounded-lg px-3 py-2 text-sm border ${filtro === id ? "border-marino-500 bg-marino-900/60 text-white" : "border-borde text-neutral-400"}`}>{t} <span className="opacity-60">{cuenta(id)}</span></button>
        ))}
        <label className="flex items-center gap-2 text-sm text-neutral-400 ml-auto"><input type="checkbox" checked={soloTel} onChange={(e) => setSoloTel(e.target.checked)} /> Solo con teléfono</label>
      </div>

      {lista === null ? <div className="text-neutral-500">Cargando…</div> : !visibles.length ? (
        <div className="rounded-2xl border border-borde bg-superficie p-10 text-center text-neutral-400">
          {lista.length ? "No hay negocios en esta vista." : "Todavía no hay negocios. Elegí un rubro y tocá “Buscar negocios”."}
        </div>
      ) : (
        <div className="space-y-3">
          {visibles.slice(0, 150).map((p) => <TarjetaProspecto key={p.id} p={p} post={post} recargar={cargar} />)}
          {visibles.length > 150 && <div className="text-center text-sm text-neutral-500">Mostrando 150 de {visibles.length}. Usá los filtros para ver el resto.</div>}
        </div>
      )}
    </div>
  );
}

function TarjetaProspecto({ p, post, recargar }) {
  const [mensaje, setMensaje] = useState(p.mensaje || "");
  const [tel, setTel] = useState(p.telefono || "");
  const [escribiendo, setEscribiendo] = useState(false);
  const [copiado, setCopiado] = useState(false);
  useEffect(() => { setMensaje(p.mensaje || ""); }, [p.mensaje]);

  const num = numeroWhatsApp(tel);
  const [etiqueta, color] = ESTADO[p.estado] || ESTADO.nuevo;
  const estado = async (e) => { await post({ accion: "guardar", id: p.id, estado: e, mensaje }); recargar(); };

  async function escribir() {
    setEscribiendo(true);
    await post({ accion: "redactar", ids: [p.id] });
    setEscribiendo(false); recargar();
  }
  async function enviar() {
    window.open(`https://wa.me/${num}?text=${encodeURIComponent(mensaje)}`, "_blank");
    await post({ accion: "guardar", id: p.id, estado: "contactado", mensaje, telefono: tel });
    recargar();
  }

  return (
    <div className="rounded-2xl border border-borde bg-superficie p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-lg text-white font-medium truncate">{p.nombre}</div>
          <div className="text-sm text-neutral-500">{[getNicho(p.nicho)?.nombre, p.direccion, p.ciudad].filter(Boolean).join(" · ")}</div>
          <div className="flex flex-wrap gap-x-3 text-sm mt-1">
            {p.instagram && <a className="text-blue-300 underline" href={`https://instagram.com/${p.instagram}`} target="_blank" rel="noreferrer">@{p.instagram}</a>}
            {p.web && <a className="text-blue-300 underline truncate max-w-[14rem]" href={p.web} target="_blank" rel="noreferrer">Web</a>}
            {p.contactado_at && <span className="text-neutral-500">Contactado el {new Date(p.contactado_at).toLocaleDateString("es-AR")}</span>}
          </div>
        </div>
        <span className={`shrink-0 text-xs rounded-md border px-2 py-1 ${color}`}>{etiqueta}</span>
      </div>

      <div className="mt-3 flex gap-2">
        <input value={tel} onChange={(e) => setTel(e.target.value)} onBlur={() => tel !== (p.telefono || "") && post({ accion: "guardar", id: p.id, telefono: tel })}
          placeholder="Sin teléfono: buscalo y pegalo acá" className="flex-1 min-w-0 rounded-xl bg-black border border-borde px-3 py-2.5 text-base text-white placeholder:text-neutral-600" />
        {!tel && <a href={`https://www.google.com/search?q=${encodeURIComponent(`${p.nombre} ${p.ciudad || ""} teléfono whatsapp`)}`} target="_blank" rel="noreferrer" className={btnS}>Buscar teléfono</a>}
      </div>

      {mensaje ? (
        <textarea value={mensaje} onChange={(e) => setMensaje(e.target.value)} onBlur={() => mensaje !== (p.mensaje || "") && post({ accion: "guardar", id: p.id, mensaje })} rows={6}
          className="mt-3 w-full rounded-xl bg-black border border-borde px-3 py-2.5 text-sm text-neutral-200" />
      ) : null}

      <div className="mt-3 flex flex-wrap gap-2">
        {!mensaje ? (
          <button onClick={escribir} disabled={escribiendo} className={btnP}>{escribiendo ? "Escribiendo…" : "Escribir mensaje"}</button>
        ) : (
          <>
            <button onClick={enviar} disabled={!num} title={!num ? "Falta el teléfono" : ""} className={`${btnP} flex items-center gap-2`}><IconoEnviar size={16} /> Enviar por WhatsApp</button>
            <button onClick={async () => { await navigator.clipboard.writeText(mensaje); setCopiado(true); setTimeout(() => setCopiado(false), 1500); }} className={`${btnS} flex items-center gap-1.5`}><IconoCopiar size={15} /> {copiado ? "Copiado" : "Copiar (para Instagram)"}</button>
            <button onClick={escribir} disabled={escribiendo} className={btnS}>{escribiendo ? "Escribiendo…" : "Escribir otro"}</button>
          </>
        )}
        {["contactado", "interesado", "no_interesado"].includes(p.estado) && (
          <>
            <button onClick={() => estado("interesado")} className={btnS}>Le interesó</button>
            <button onClick={() => estado("cliente")} className={btnS}>Se hizo cliente</button>
            <button onClick={() => estado("no_interesado")} className={btnS}>No le interesó</button>
          </>
        )}
        {p.estado !== "descartado" && p.estado !== "cliente" && <button onClick={() => estado("descartado")} className="text-sm text-neutral-500 hover:text-neutral-300 px-2">Descartar</button>}
        {p.estado === "descartado" && <button onClick={() => estado("nuevo")} className={btnS}>Recuperar</button>}
      </div>
    </div>
  );
}
