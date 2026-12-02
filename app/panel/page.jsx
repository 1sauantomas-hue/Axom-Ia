"use client";
// Panel del dueño del negocio. Botones grandes, nada escondido. Se actualiza solo.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Logo from "@/components/Logo";
import PanelNicho from "@/components/PanelNicho";
import BotonInstalarApp from "@/components/BotonInstalarApp";
import { VistaAgenda, VistaVentas, VistaMensajes } from "@/components/VistasDueno";
import { Cargando, Aviso } from "@/components/ui";
import { useSesion } from "@/components/useSesion";
import { getSupabase } from "@/lib/supabase";
import { getNicho, getPanel } from "@/lib/config";
import { IconoInicio, IconoCalendario, IconoVentas, IconoMensajes, IconoNegocio, IconoAlerta, IconoSalir } from "@/components/Iconos";

export default function Panel() {
  const router = useRouter();
  const { cargando, perfil, salir } = useSesion();
  const [negocio, setNegocio] = useState(null);
  const [eventos, setEventos] = useState([]);
  const [vista, setVista] = useState("inicio");
  const [nuevoId, setNuevoId] = useState(null);
  const [error, setError] = useState("");
  const timer = useRef(null);

  // Qué negocio mostrar: el del dueño, o el que eligió el admin
  const negocioId = perfil?.rol === "admin"
    ? (typeof window !== "undefined" ? new URLSearchParams(location.search).get("negocio") : null)
    : perfil?.negocio_id;

  useEffect(() => {
    if (cargando || !perfil) return;
    if (!negocioId) { router.replace(perfil.rol === "admin" ? "/admin" : "/entrar"); return; }
    const sb = getSupabase();
    let vivo = true;
    (async () => {
      const { data: n, error: e1 } = await sb.from("negocios").select("*").eq("id", negocioId).maybeSingle();
      if (!vivo) return;
      if (e1 || !n) return setError("No encontré tu negocio. Recargá la página o pedí ayuda.");
      // La primera vez que entra el dueño, lo llevamos a cargar sus datos
      if (perfil.rol === "dueno" && !n.datos_completos && !n.datos_omitidos_at) { router.replace("/mi-negocio"); return; }
      setNegocio(n);
      const { data } = await sb.from("eventos").select("*").eq("negocio_id", negocioId).order("created_at", { ascending: false }).limit(5000);
      if (vivo) setEventos(data || []);
    })();

    // Tiempo real: lo que guarda el bot aparece al instante
    const canal = sb.channel(`eventos-${negocioId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "eventos", filter: `negocio_id=eq.${negocioId}` }, (c) => {
        if (c.eventType === "INSERT") {
          setEventos((prev) => [c.new, ...prev]);
          setNuevoId(c.new.id);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setNuevoId(null), 2500);
        } else if (c.eventType === "UPDATE") setEventos((prev) => prev.map((e) => (e.id === c.new.id ? c.new : e)));
        else if (c.eventType === "DELETE") setEventos((prev) => prev.filter((e) => e.id !== c.old.id));
      })
      .subscribe();
    return () => { vivo = false; sb.removeChannel(canal); };
  }, [cargando, perfil, negocioId, router]);

  if (error) return <div className="min-h-screen bg-black p-6"><Aviso>{error}</Aviso></div>;
  if (cargando || !negocio) return <Cargando />;

  const nicho = getNicho(negocio.nicho);
  const panel = getPanel(negocio.nicho);
  const linkMiNegocio = perfil.rol === "admin" ? `/mi-negocio?id=${negocio.id}` : "/mi-negocio";
  const botones = [
    ["inicio", IconoInicio, "Inicio", "Inicio"],
    ["agenda", IconoCalendario, panel.boton_principal || "Ver mis turnos", (panel.boton_principal || "Ver mis turnos").replace(/^Ver m/, "M")],
    ["ventas", IconoVentas, "Ver mis ventas", "Mis ventas"],
    ["mensajes", IconoMensajes, "Ver mis mensajes", "Mis mensajes"],
  ];

  return (
    <div className="min-h-screen bg-black pb-28 lg:pb-10" style={{ "--primario": panel.colores?.primario, "--acento": panel.colores?.acento }}>
      <header className="border-b border-borde">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Logo chico />
          <div className="flex items-center gap-2">
            {perfil.rol === "admin" && <Link href="/admin" className="rounded-xl border border-borde text-neutral-300 text-base px-4 py-2.5">← Mis clientes</Link>}
            <button onClick={salir} className="flex items-center gap-2 rounded-xl border border-borde text-neutral-300 text-base px-4 py-2.5"><IconoSalir size={18} /> Salir</button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 pt-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <div className="text-sm uppercase tracking-widest text-neutral-500">{nicho?.nombre}</div>
            <h1 className="text-3xl font-semibold text-white mt-1">{negocio.nombre}</h1>
          </div>
          <BotonInstalarApp />
        </div>

        {/* Aviso del bot si faltan los datos */}
        {!negocio.datos_completos && (
          <div className="mb-6 rounded-2xl border border-borde border-l-4 border-l-amber-500 bg-superficie p-5 flex flex-col sm:flex-row sm:items-center gap-4">
            <IconoAlerta size={28} className="text-amber-400 shrink-0" />
            <div className="flex-1">
              <div className="text-lg text-white font-medium">Te falta cargar tus precios para que tu bot venda bien</div>
              <div className="text-base text-neutral-400 mt-1">Mientras tanto, si un cliente consulta un precio, el asistente le va a responder que lo confirmás vos.</div>
            </div>
            <Link href={linkMiNegocio} className="rounded-xl bg-marino-700 hover:bg-marino-600 text-white text-lg font-medium px-6 py-3.5 text-center">Cargar precios</Link>
          </div>
        )}

        {/* Botones grandes (en compu arriba; en celular quedan fijos abajo) */}
        <nav className="hidden lg:grid grid-cols-5 gap-3 mb-8">
          {botones.map(([id, Icono, texto]) => (
            <button key={id} onClick={() => setVista(id)}
              className={`flex items-center justify-center gap-2.5 rounded-xl px-4 py-4 text-base font-medium border transition-colors ${vista === id ? "bg-marino-700 border-marino-600 text-white" : "border-borde bg-superficie text-neutral-300 hover:border-marino-600"}`}>
              <Icono size={20} /> {texto}
            </button>
          ))}
          <Link href={linkMiNegocio} className="flex items-center justify-center gap-2.5 rounded-xl px-4 py-4 text-base font-medium border border-borde bg-superficie text-neutral-300 hover:border-marino-600"><IconoNegocio size={20} /> Mi negocio</Link>
        </nav>

        {vista === "inicio" && (
          <>
            <div className="lg:hidden mb-6">
              <Link href={linkMiNegocio} className="flex items-center justify-center gap-2.5 rounded-xl border border-borde bg-superficie text-neutral-200 text-base font-medium px-5 py-4"><IconoNegocio size={20} /> Mi negocio: precios y horarios</Link>
            </div>
            <PanelNicho nichoId={negocio.nicho} eventos={eventos} nuevoId={nuevoId} />
          </>
        )}
        {vista === "agenda" && <VistaAgenda eventos={eventos} nicho={nicho} titulo={(panel.boton_principal || "Ver mis turnos").replace(/^Ver m/, "M")} />}
        {vista === "ventas" && <VistaVentas eventos={eventos} />}
        {vista === "mensajes" && <VistaMensajes negocioId={negocio.id} />}
      </div>

      {/* Barra fija abajo en el celular */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 bg-black/95 backdrop-blur border-t border-borde grid grid-cols-4">
        {botones.map(([id, Icono, , corto]) => (
          <button key={id} onClick={() => { setVista(id); window.scrollTo({ top: 0 }); }} aria-current={vista === id}
            className={`flex flex-col items-center justify-center gap-1.5 py-3 min-h-[70px] border-t-2 ${vista === id ? "text-white border-marino-500" : "text-neutral-500 border-transparent"}`}>
            <Icono size={24} />
            <span className="text-[13px] leading-tight text-center px-1">{corto}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
