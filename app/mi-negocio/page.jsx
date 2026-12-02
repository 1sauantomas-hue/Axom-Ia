"use client";
// Datos del negocio: 3 pasos con todo pre-cargado según el rubro. Fácil de completar, con diseño formal.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Logo from "@/components/Logo";
import { Aviso, Cargando } from "@/components/ui";
import { IconoCheck, IconoMas } from "@/components/Iconos";
import { useSesion } from "@/components/useSesion";
import { apiFetch } from "@/lib/supabase";
import { textoHorarios, ORDEN_DIAS } from "@/lib/horarios";

const NOMBRE_DIA = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const CORTO_DIA = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MEDIOS = ["Efectivo", "Transferencia", "Mercado Pago", "Débito", "Crédito"];
const HORAS = [...Array(48)].map((_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
const ATAJOS = [["09:00", "18:00"], ["10:00", "20:00"], ["08:00", "22:00"], ["09:00", "13:00"]];
const paso = (n) => Math.max(500, 10 ** (String(Math.round(n || 0)).length - 2));

const PASOS = [
  { titulo: "Información del negocio", bajada: "Nombre y dirección, tal como los va a informar tu asistente." },
  { titulo: "Servicios y precios", bajada: "Cargamos los servicios habituales de tu rubro. Corregí los precios y desactivá los que no ofrecés." },
  { titulo: "Horarios", bajada: "Seleccioná los días y el horario de atención." },
];

const claseInput = "w-full rounded-xl bg-black border border-borde px-4 py-4 text-lg text-white placeholder:text-neutral-600 focus:outline-none focus:border-marino-500";

export default function MiNegocio() {
  const router = useRouter();
  const { cargando, perfil } = useSesion();
  const [idNegocio, setIdNegocio] = useState(null);
  const [datos, setDatos] = useState(null);
  const [rubro, setRubro] = useState("");
  const [promosSugeridas, setPromosSugeridas] = useState([]);
  const [numeroBot, setNumeroBot] = useState("");
  const [p, setP] = useState(0); // 0, 1, 2 = pasos · 3 = finalizado
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (cargando) return;
    const id = new URLSearchParams(location.search).get("id");
    setIdNegocio(id);
    apiFetch(`/api/mi-negocio${id ? `?id=${id}` : ""}`).then((r) => {
      if (!r.ok) return setError("No pudimos cargar tus datos. Recargá la página.");
      const n = r.negocio;
      setRubro(r.nicho?.nombre || "");
      setPromosSugeridas(r.sugerido.promos || []);
      setNumeroBot(n.whatsapp_numero_bot || "");
      setDatos({
        nombre: n.nombre || "",
        direccion: n.direccion || "",
        servicios: (n.servicios?.length ? n.servicios : r.sugerido.servicios).map((s) => ({ nombre: s.nombre, precio: s.precio || 0, activo: s.activo !== false })),
        medios_pago: n.medios_pago || ["Efectivo", "Transferencia", "Mercado Pago"],
        promos: n.promos || [],
        horarios: n.horarios?.length ? n.horarios : r.sugerido.horarios,
      });
    });
  }, [cargando]);

  if (cargando || (!datos && !error)) return <Cargando />;
  if (!datos) return <div className="min-h-screen bg-black p-6"><Aviso>{error}</Aviso></div>;

  const cambiar = (campo, valor) => { setDatos((d) => ({ ...d, [campo]: valor })); setError(""); };
  const cambiarServicio = (i, c) => cambiar("servicios", datos.servicios.map((s, j) => (j === i ? { ...s, ...c } : s)));
  const cambiarFranja = (i, c) => cambiar("horarios", datos.horarios.map((f, j) => (j === i ? { ...f, ...c } : f)));
  const alternar = (lista, item) => (lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item]);
  const volverAlPanel = () => router.push(perfil?.rol === "admin" && idNegocio ? `/panel?negocio=${idNegocio}` : "/panel");

  async function guardar(extra = {}) {
    setGuardando(true);
    const r = await apiFetch("/api/mi-negocio", { method: "POST", body: JSON.stringify({ id: idNegocio, ...datos, ...extra }) });
    setGuardando(false);
    if (!r.ok) { setError(r.error || "No pudimos guardar. Revisá tu conexión."); return false; }
    return true;
  }

  async function continuar() {
    if (p === 0 && !datos.nombre.trim()) return setError("Ingresá el nombre del negocio.");
    if (p === 1) {
      const activos = datos.servicios.filter((s) => s.activo);
      if (!activos.length) return setError("Dejá activo al menos un servicio.");
      const sinPrecio = activos.find((s) => !(s.precio > 0));
      if (sinPrecio) return setError(`Ingresá el precio de “${sinPrecio.nombre || "el servicio nuevo"}” o desactivalo.`);
    }
    if (p === 2 && !datos.horarios.some((f) => f.dias.length)) return setError("Seleccioná al menos un día de atención.");
    if (await guardar(p === 2 ? { completar: true } : {})) { setP(p + 1); window.scrollTo({ top: 0 }); }
  }

  async function despues() {
    await guardar({ omitir: true });
    volverAlPanel();
  }

  return (
    <main className="min-h-screen bg-black pb-36">
      <header className="sticky top-0 z-10 bg-black border-b border-borde">
        <div className="max-w-xl mx-auto px-4 h-16 flex items-center justify-between">
          <Logo chico />
          {p < 3 && <button onClick={despues} className="text-base text-neutral-400 hover:text-white">Lo cargo después</button>}
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 pt-6">
        {p < 3 && (
          <>
            <div className="flex items-center justify-between text-sm text-neutral-400 mb-2">
              <span>Paso {p + 1} de 3</span>
              <span>{PASOS[p].titulo}</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-borde overflow-hidden mb-8">
              <div className="h-full bg-marino-500 transition-all duration-500" style={{ width: `${((p + 1) / 3) * 100}%` }} />
            </div>
            <h1 className="text-[26px] leading-tight font-semibold text-white">{PASOS[p].titulo}</h1>
            <p className="text-base text-neutral-400 mt-2 mb-7">{PASOS[p].bajada}</p>
          </>
        )}

        {/* PASO 1 · Información del negocio */}
        {p === 0 && (
          <div className="space-y-6">
            <label className="block">
              <span className="block text-base font-medium text-neutral-200 mb-2">Nombre del negocio</span>
              <input value={datos.nombre} onChange={(e) => cambiar("nombre", e.target.value)} placeholder="Ej.: Barbería Don Pepe" className={claseInput} />
            </label>
            <label className="block">
              <span className="block text-base font-medium text-neutral-200 mb-2">Dirección</span>
              <input value={datos.direccion} onChange={(e) => cambiar("direccion", e.target.value)} placeholder="Ej.: Av. Rivadavia 1234, Caballito" className={claseInput} />
              <span className="block text-sm text-neutral-500 mt-2">Si atendés a domicilio o en línea, podés dejarlo vacío.</span>
            </label>
          </div>
        )}

        {/* PASO 2 · Servicios y precios */}
        {p === 1 && (
          <div className="space-y-8">
            <section>
              {rubro && <div className="text-sm text-neutral-500 mb-3">Servicios sugeridos para {rubro.toLowerCase()}</div>}
              <div className="rounded-2xl border border-borde bg-superficie divide-y divide-borde">
                {datos.servicios.map((s, i) => (
                  <div key={i} className={`p-4 ${s.activo ? "" : "opacity-50"}`}>
                    <div className="flex items-center gap-3">
                      <input value={s.nombre} onChange={(e) => cambiarServicio(i, { nombre: e.target.value })} placeholder="Nombre del servicio"
                        className="flex-1 min-w-0 bg-transparent text-lg text-white font-medium focus:outline-none border-b border-transparent focus:border-marino-500 py-1" />
                      <button onClick={() => cambiarServicio(i, { activo: !s.activo })} role="switch" aria-checked={s.activo} aria-label={s.activo ? "Desactivar" : "Activar"}
                        className={`shrink-0 w-14 h-8 rounded-full relative transition-colors ${s.activo ? "bg-marino-500" : "bg-neutral-700"}`}>
                        <span className={`absolute top-1 h-6 w-6 rounded-full bg-white transition-all ${s.activo ? "left-7" : "left-1"}`} />
                      </button>
                    </div>
                    {s.activo && (
                      <div className="mt-3 flex items-center gap-2">
                        <button onClick={() => cambiarServicio(i, { precio: Math.max(0, (s.precio || 0) - paso(s.precio)) })} aria-label="Bajar precio"
                          className="h-12 w-12 shrink-0 rounded-xl border border-borde text-2xl text-neutral-300 hover:border-marino-500">−</button>
                        <div className="flex-1 relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg text-neutral-500">$</span>
                          <input inputMode="numeric" aria-label={`Precio de ${s.nombre}`} value={s.precio ? Number(s.precio).toLocaleString("es-AR") : ""} placeholder="0"
                            onChange={(e) => cambiarServicio(i, { precio: Number(e.target.value.replace(/\D/g, "")) || 0 })}
                            className="w-full h-12 rounded-xl bg-black border border-borde pl-9 pr-3 text-xl text-white text-center font-semibold tabular-nums focus:outline-none focus:border-marino-500" />
                        </div>
                        <button onClick={() => cambiarServicio(i, { precio: (s.precio || 0) + paso(s.precio) })} aria-label="Subir precio"
                          className="h-12 w-12 shrink-0 rounded-xl border border-borde text-2xl text-neutral-300 hover:border-marino-500">+</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <button onClick={() => cambiar("servicios", [...datos.servicios, { nombre: "", precio: 0, activo: true }])}
                className="mt-3 w-full flex items-center justify-center gap-2 rounded-xl border border-borde py-3.5 text-base text-neutral-300 hover:border-marino-500">
                <IconoMas size={18} /> Agregar servicio
              </button>
            </section>

            <section>
              <h2 className="text-lg font-medium text-white mb-3">Medios de pago</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {MEDIOS.map((m) => {
                  const on = datos.medios_pago.includes(m);
                  return (
                    <button key={m} onClick={() => cambiar("medios_pago", alternar(datos.medios_pago, m))} aria-pressed={on}
                      className={`rounded-xl px-4 py-3.5 text-base border text-left flex items-center gap-2 transition-colors ${on ? "border-marino-500 bg-marino-900/60 text-white" : "border-borde text-neutral-400"}`}>
                      <span className={`h-5 w-5 shrink-0 rounded border flex items-center justify-center text-xs ${on ? "bg-marino-500 border-marino-500 text-white" : "border-neutral-600"}`}>{on ? "✓" : ""}</span>
                      {m}
                    </button>
                  );
                })}
              </div>
            </section>

            {promosSugeridas.length > 0 && (
              <section>
                <h2 className="text-lg font-medium text-white">Promociones <span className="text-neutral-500 font-normal text-base">(opcional)</span></h2>
                <p className="text-sm text-neutral-500 mb-3">Tu asistente solo va a ofrecer las promociones que actives.</p>
                <div className="space-y-2">
                  {promosSugeridas.map((pr) => {
                    const on = datos.promos.includes(pr);
                    return (
                      <button key={pr} onClick={() => cambiar("promos", alternar(datos.promos, pr))} aria-pressed={on}
                        className={`w-full text-left rounded-xl px-4 py-3.5 text-base border flex items-start gap-3 transition-colors ${on ? "border-marino-500 bg-marino-900/60 text-white" : "border-borde text-neutral-400"}`}>
                        <span className={`mt-0.5 h-5 w-5 shrink-0 rounded border flex items-center justify-center text-xs ${on ? "bg-marino-500 border-marino-500 text-white" : "border-neutral-600"}`}>{on ? "✓" : ""}</span>
                        <span>{pr.replace(/\s*\p{Extended_Pictographic}+/gu, "")}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}

        {/* PASO 3 · Horarios */}
        {p === 2 && (
          <div className="space-y-4">
            {datos.horarios.map((f, i) => (
              <div key={i} className="rounded-2xl border border-borde bg-superficie p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-base font-medium text-neutral-200">{i === 0 ? "Días de atención" : "Horario adicional"}</span>
                  {datos.horarios.length > 1 && (
                    <button onClick={() => cambiar("horarios", datos.horarios.filter((_, j) => j !== i))} className="text-sm text-neutral-400 hover:text-white">Eliminar</button>
                  )}
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {ORDEN_DIAS.map((d) => {
                    const on = f.dias.includes(d);
                    return (
                      <button key={d} aria-label={NOMBRE_DIA[d]} aria-pressed={on} onClick={() => cambiarFranja(i, { dias: alternar(f.dias, d) })}
                        className={`h-12 rounded-xl text-sm font-medium transition-colors ${on ? "bg-marino-600 text-white" : "bg-black border border-borde text-neutral-500"}`}>
                        {CORTO_DIA[d]}
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-2 gap-3 mt-4">
                  {[["desde", "Apertura"], ["hasta", "Cierre"]].map(([campo, etiqueta]) => (
                    <label key={campo} className="block">
                      <span className="block text-sm text-neutral-400 mb-1.5">{etiqueta}</span>
                      <select value={f[campo]} onChange={(e) => cambiarFranja(i, { [campo]: e.target.value })}
                        className="w-full h-12 rounded-xl bg-black border border-borde px-3 text-lg text-white tabular-nums">
                        {HORAS.map((h) => <option key={h} value={h}>{h} hs</option>)}
                      </select>
                    </label>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  {ATAJOS.map(([a, b]) => (
                    <button key={a + b} onClick={() => cambiarFranja(i, { desde: a, hasta: b })}
                      className={`rounded-lg px-3 py-2 text-sm border ${f.desde === a && f.hasta === b ? "border-marino-500 text-white bg-marino-900/60" : "border-borde text-neutral-400"}`}>
                      {a} a {b}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <button onClick={() => cambiar("horarios", [...datos.horarios, { dias: [6], desde: "09:00", hasta: "13:00" }])}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-borde py-3.5 text-base text-neutral-300 hover:border-marino-500">
              <IconoMas size={18} /> Agregar otro horario
            </button>
            {textoHorarios(datos.horarios) && (
              <div className="rounded-xl border border-borde px-4 py-3">
                <div className="text-sm text-neutral-500">Así lo va a informar tu asistente</div>
                <div className="text-base text-white mt-1">{textoHorarios(datos.horarios)}</div>
              </div>
            )}
          </div>
        )}

        {/* FINALIZADO */}
        {p === 3 && (
          <div className="pt-8">
            <IconoCheck size={56} className="text-emerald-400" />
            <h1 className="text-[26px] leading-tight font-semibold text-white mt-5">Listo. Tu bot ya sabe todo de tu negocio.</h1>
            <p className="text-base text-neutral-400 mt-2">Los datos quedaron guardados. Podés modificarlos cuando quieras desde “Mi negocio”.</p>
            <dl className="mt-8 rounded-2xl border border-borde bg-superficie divide-y divide-borde">
              {[
                ["Negocio", datos.nombre + (datos.direccion ? ` · ${datos.direccion}` : "")],
                ["Servicios", `${datos.servicios.filter((s) => s.activo).length} con precio cargado`],
                ["Horarios", textoHorarios(datos.horarios)],
                ["Medios de pago", datos.medios_pago.join(", ") || "—"],
              ].map(([k, v]) => (
                <div key={k} className="px-4 py-3.5 flex justify-between gap-4">
                  <dt className="text-base text-neutral-400 shrink-0">{k}</dt>
                  <dd className="text-base text-white text-right">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-8 space-y-3">
              {numeroBot ? (
                <a href={`https://wa.me/${numeroBot}?text=${encodeURIComponent("Hola, ¿qué precios tienen?")}`}
                  className="block w-full rounded-xl bg-marino-700 hover:bg-marino-600 text-white text-lg font-medium text-center px-5 py-4">
                  Probar mi bot en WhatsApp
                </a>
              ) : (
                <div className="rounded-xl border border-borde px-4 py-3.5 text-base text-neutral-400">
                  Tu número de WhatsApp todavía se está conectando. Cuando esté listo, vas a poder probar tu bot desde acá.
                </div>
              )}
              <button onClick={volverAlPanel} className="w-full rounded-xl border border-borde text-neutral-200 text-lg px-5 py-4 hover:border-marino-500">
                Ir a mi panel
              </button>
            </div>
          </div>
        )}

        {p < 3 && <div className="mt-6"><Aviso>{error}</Aviso></div>}
      </div>

      {p < 3 && (
        <div className="fixed bottom-0 inset-x-0 bg-black border-t border-borde">
          <div className="max-w-xl mx-auto px-4 py-3 flex gap-3">
            {p > 0 && (
              <button onClick={() => { setP(p - 1); setError(""); }} className="w-1/3 rounded-xl border border-borde text-neutral-200 text-lg py-4">Atrás</button>
            )}
            <button onClick={continuar} disabled={guardando}
              className="flex-1 rounded-xl bg-marino-700 hover:bg-marino-600 disabled:opacity-60 text-white text-lg font-medium py-4">
              {guardando ? "Guardando…" : p === 2 ? "Guardar" : "Continuar"}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
