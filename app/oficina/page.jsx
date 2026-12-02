"use client";
// La oficina de AXOM IA: maqueta 3D + el equipo. Lo que dicen las pantallas es real.
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import Logo from "@/components/Logo";
import { Cargando } from "@/components/ui";
import { useSesion } from "@/components/useSesion";
import { apiFetch } from "@/lib/supabase";

const Oficina3D = dynamic(() => import("@/components/Oficina3D"), { ssr: false, loading: () => <div className="h-full flex items-center justify-center text-neutral-500">Armando la oficina…</div> });

// Qué hace cada uno DE VERDAD hoy dentro de AXOM
const TAREAS = {
  jefe: ["Ves todo desde Administración: clientes, ajustes y estado.", "activo"],
  valen: ["Resumen del día con los números de todos los clientes.", "proximo"],
  bruno: ["El bot toma turnos solo y los anota en “Ver mis turnos” de cada cliente.", "activo"],
  franco: ["Calcula las ventas de cada cliente con sus precios reales (“Ver mis ventas”).", "activo"],
  agus: ["Responder DMs y comentarios de Instagram con la misma IA del bot.", "proximo"],
  mili: ["Publicar y medir contenido de Instagram (vistas, likes, guardados).", "proximo"],
  tomi: ["Revisa el sistema real: bot de WhatsApp, panel, base de datos e IA.", "activo"],
  nico: ["Copias de seguridad automáticas y aviso si algo falla.", "proximo"],
};

function resumir(r) {
  const c = Object.fromEntries((r?.checks || []).map((x) => [x.id, x.estado]));
  const ok = (...ids) => ids.length > 0 && ids.every((id) => c[id] === "ok");
  const lineas = [
    ["BOT WHATSAPP", ok("wa_token", "webhook")],
    ["CRM / PANEL", ok("tablas", "admin") && c.clientes !== "falta" && Boolean(c.clientes)],
    ["BASE DE DATOS", ok("base", "tablas")],
    ["IA (GROQ)", ok("groq")],
  ];
  const pendientes = lineas.filter(([, v]) => !v).length;
  return { lineas, pendientes, todoOk: pendientes === 0 };
}

export default function Oficina() {
  const { cargando, perfil } = useSesion({ requerido: "admin" });
  const [estado, setEstado] = useState(null);
  const [equipo, setEquipo] = useState([]);

  useEffect(() => {
    import("@/components/Oficina3D").then((m) => setEquipo(m.EQUIPO));
    if (cargando) return;
    const revisar = () => apiFetch("/api/instalar").then((r) => setEstado(resumir(r)));
    revisar();
    const t = setInterval(revisar, 60000); // cada minuto
    return () => clearInterval(t);
  }, [cargando]);

  if (cargando || !perfil) return <Cargando />;

  return (
    <div className="min-h-screen bg-black">
      <header className="border-b border-borde">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3"><Logo chico /><span className="hidden sm:inline text-sm text-neutral-500 border-l border-borde pl-3">Oficina</span></div>
          <Link href="/admin" className="rounded-xl border border-borde text-neutral-300 text-base px-4 py-2.5">Volver a administración</Link>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-6">
        <section className="rounded-2xl border border-borde overflow-hidden h-[48vh] min-h-[360px] sm:h-[62vh] xl:h-[78vh] relative">
          <Oficina3D estado={estado} />
          <div className="absolute bottom-3 left-3 text-xs text-neutral-500 bg-black/70 rounded-lg px-3 py-1.5">Girá con el dedo o el mouse · pellizcá para acercar</div>
        </section>

        <aside className="space-y-4">
          <div className={`rounded-2xl border p-4 ${!estado ? "border-borde" : estado.todoOk ? "border-emerald-900 bg-emerald-950/20" : "border-amber-900 bg-amber-950/20"}`}>
            <div className="text-sm text-neutral-400">Pantalla de Tomi y Nico</div>
            <div className={`text-xl font-semibold mt-1 ${!estado ? "text-neutral-300" : estado.todoOk ? "text-emerald-300" : "text-amber-300"}`}>
              {!estado ? "Revisando…" : estado.todoOk ? "Control del sistema: todo en verde" : `Control del sistema: ${estado.pendientes} pendiente${estado.pendientes > 1 ? "s" : ""}`}
            </div>
            {estado && !estado.todoOk && (
              <Link href="/admin?seccion=estado" className="inline-block mt-3 rounded-lg bg-marino-700 hover:bg-marino-600 text-white text-sm px-3 py-2">Ver qué falta</Link>
            )}
          </div>

          <div className="rounded-2xl border border-borde bg-superficie divide-y divide-borde">
            {equipo.map((p) => {
              const [texto, est] = TAREAS[p.id];
              return (
                <div key={p.id} className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-base font-semibold text-white">{p.nombre}</span>
                      <span className="text-sm text-neutral-500"> · {p.rol}</span>
                    </div>
                    <span className={`shrink-0 text-xs rounded-md border px-2 py-0.5 ${est === "activo" ? "border-emerald-900 text-emerald-300" : "border-borde text-neutral-400"}`}>
                      {est === "activo" ? "Activo" : "Próximamente"}
                    </span>
                  </div>
                  <p className="text-sm text-neutral-400 mt-1">{texto}</p>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
