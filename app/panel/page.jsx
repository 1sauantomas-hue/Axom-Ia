"use client";
// Panel del dueño del negocio. Botones grandes, nada escondido. Se actualiza solo.
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Logo from "@/components/Logo";
import PanelNicho from "@/components/PanelNicho";
import BotonInstalarApp from "@/components/BotonInstalarApp";
import BotonAvisos from "@/components/BotonAvisos";
import { VistaAgenda, VistaVentas, VistaMensajes } from "@/components/VistasDueno";
import { Cargando, Aviso } from "@/components/ui";
import { useSesion } from "@/components/useSesion";
import { getSupabase } from "@/lib/supabase";
import { getNicho, getPanel } from "@/lib/config";
import { IconoInicio, IconoCalendario, IconoVentas, IconoMensajes, IconoNegocio, IconoAlerta, IconoSalir } from "@/components/Iconos";

// Sonido corto de aviso (sin archivos externos)
function sonar() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.18].forEach((t) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.15);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.16);
    });
  } catch {}
}

export default function Panel() {
  const router = useRouter();
  const { cargando, perfil, salir } = useSesion();
  const [negocio, setNegocio] = useState(null);
  const [eventos, setEventos] = useState([]);
  const [vista, setVista] = useState("inicio");
  const [nuevoId, setNuevoId] = useState(null);
  const [error, setError] = useState("");
  const [chat, setChat] = useState(null);       // chat a abrir en "Mis mensajes"
  const [alerta, setAlerta] = useState(null);   // aviso grande: "Se necesita tu intervención"
  const timer = useRef(null);

  // Si se entra desde una notificación (?chat=...), abrir ese chat
  useEffect(() => {
    const c = new URLSearchParams(location.search).get("chat");
    if (c) { setChat(c); setVista("mensajes"); }
  }, []);
  const abrirChat = (tel) => { setChat(tel); setVista("mensajes"); setAlerta(null); window.scrollTo({ top: 0 }); };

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
          if (["humano", "precio_a_confirmar"].includes(c.new.tipo) && c.new.estado === "pendiente") {
            setAlerta(c.new);
            sonar();
          }
          setNuevoId(c.new.id);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setNuevoId(null), 2500);
        } else if (c.eventType === "UPDATE") setEventos((prev) => prev.map((e) => (e.id === c.new.id ? c.new : e)));
        else if (c.eventType === "DELETE") setEventos((prev) => prev.filter((e) => e.id !== c.old.id));
      })
      .subscribe();
    return () => { vivo = false; sb.removeChannel(canal); };
  }, [cargando, perfil, negocioId, router]);

  // Chats en pausa esperando al dueño (misma regla que el bot: pendientes de las últimas 24 hs)
  const enPausa = useMemo(() => new Set(eventos
    .filter((e) => ["humano", "precio_a_confirmar"].includes(e.tipo) && e.estado === "pendiente" && e.telefono && Date.now() - new Date(e.created_at) < 24 * 3600000)
    .map((e) => e.telefono)), [eventos]);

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
          <div className="flex flex-col sm:flex-row gap-2">
            <BotonAvisos negocioId={negocio.id} />
            <BotonInstalarApp />
          </div>
        </div>

        {/* Aviso grande cuando un chat necesita al dueño (llega en tiempo real, con sonido) */}
        {alerta && (
          <div className="sticky top-2 z-20 mb-6 rounded-2xl border-2 border-amber-500 bg-amber-950/90 backdrop-blur p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3 shadow-2xl">
            <IconoAlerta size={30} className="text-amber-400 shrink-0" />
            <div className="flex-1">
              <div className="text-lg font-semibold text-amber-50">Se necesita tu intervención en el chat</div>
              <div className="text-base text-amber-100/80">{alerta.cliente || `+${alerta.telefono}`}{alerta.nota ? ` · ${alerta.nota}` : ""}</div>
            </div>
            <div className="flex gap-2">
              <button onClick={() => abrirChat(alerta.telefono)} className="flex-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-base font-semibold px-5 py-3">Ir al chat</button>
              <button onClick={() => setAlerta(null)} className="rounded-xl border border-amber-700 text-amber-100 px-4 py-3" aria-label="Cerrar">✕</button>
            </div>
          </div>
        )}

        {/* Aviso del bot si faltan los datos */}
        {!negocio.datos_completos && (
          <div className="mb-6 rounded-2xl border border-borde border-l-4 border-l-amber-500 bg-superficie p-5 flex flex-col sm:flex-row sm:items-center gap-4">
            <IconoAlerta size={28} className="text-amber-400 shrink-0" />
            <div className="flex-1">
              <div className="text-lg text-white font-medium">Te falta cargar tus precios para que tu bot venda bien</div>
              <div className="text-base text-neutral-400 mt-1">Mientras tanto, si un cliente consulta un precio, te vamos a avisar para que respondas vos.</div>
            </div>
            <Link href={linkMiNegocio} className="rounded-xl bg-marino-700 hover:bg-marino-600 text-white text-lg font-medium px-6 py-3.5 text-center">Cargar precios</Link>
          </div>
        )}

        {/* Botones grandes (en compu arriba; en celular quedan fijos abajo) */}
        <nav className="hidden lg:grid grid-cols-5 gap-3 mb-8">
          {botones.map(([id, Icono, texto]) => (
            <button key={id} onClick={() => { setVista(id); if (id !== "mensajes") setChat(null); }}
              className={`flex items-center justify-center gap-2.5 rounded-xl px-4 py-4 text-base font-medium border transition-colors ${vista === id ? "bg-marino-700 border-marino-600 text-white" : "border-borde bg-superficie text-neutral-300 hover:border-marino-600"}`}>
              <Icono size={20} /> {texto}
              {id === "mensajes" && enPausa.size > 0 && <span className="rounded-full bg-amber-500 text-black text-xs font-bold px-2 py-0.5">{enPausa.size}</span>}
            </button>
          ))}
          <Link href={linkMiNegocio} className="flex items-center justify-center gap-2.5 rounded-xl px-4 py-4 text-base font-medium border border-borde bg-superficie text-neutral-300 hover:border-marino-600"><IconoNegocio size={20} /> Mi negocio</Link>
        </nav>

        {vista === "inicio" && (
          <>
            <div className="lg:hidden mb-6">
              <Link href={linkMiNegocio} className="flex items-center justify-center gap-2.5 rounded-xl border border-borde bg-superficie text-neutral-200 text-base font-medium px-5 py-4"><IconoNegocio size={20} /> Mi negocio: precios y horarios</Link>
            </div>
            <PanelNicho nichoId={negocio.nicho} eventos={eventos} nuevoId={nuevoId} onAbrirChat={abrirChat} />
          </>
        )}
        {vista === "agenda" && <VistaAgenda eventos={eventos} nicho={nicho} titulo={(panel.boton_principal || "Ver mis turnos").replace(/^Ver m/, "M")} />}
        {vista === "ventas" && <VistaVentas eventos={eventos} />}
        {vista === "mensajes" && <VistaMensajes negocioId={negocio.id} chatInicial={chat} enPausa={enPausa} />}
      </div>

      {/* Barra fija abajo en el celular */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 bg-black/95 backdrop-blur border-t border-borde grid grid-cols-4">
        {botones.map(([id, Icono, , corto]) => (
          <button key={id} onClick={() => { setVista(id); window.scrollTo({ top: 0 }); }} aria-current={vista === id}
            className={`flex flex-col items-center justify-center gap-1.5 py-3 min-h-[70px] border-t-2 ${vista === id ? "text-white border-marino-500" : "text-neutral-500 border-transparent"}`}>
            <span className="relative"><Icono size={24} />
              {id === "mensajes" && enPausa.size > 0 && <span className="absolute -top-2 -right-3 rounded-full bg-amber-500 text-black text-[11px] font-bold px-1.5">{enPausa.size}</span>}</span>
            <span className="text-[13px] leading-tight text-center px-1">{corto}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
