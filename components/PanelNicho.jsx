"use client";
// Resumen del negocio: pendientes, 4 KPIs, gráfico y actividad. Se arma según panel-por-nicho.json
import { useMemo } from "react";
import KpiCard from "./KpiCard";
import Grafico from "./Grafico";
import Actividad from "./Actividad";
import Atencion from "./Atencion";
import { getPanel } from "@/lib/config";
import { calcularKpi, datosGrafico, actividadReciente } from "@/lib/metricas";

export const TIPOS_PENDIENTES = ["humano", "precio_a_confirmar"];

export default function PanelNicho({ nichoId, eventos, nuevoId, onAbrirChat }) {
  const panel = getPanel(nichoId);
  const kpis = useMemo(() => panel.kpis.map((k) => ({ ...k, ...calcularKpi(k, eventos) })), [panel, eventos]);
  const grafico = useMemo(() => datosGrafico(panel.grafico, eventos), [panel, eventos]);
  const actividad = useMemo(() => actividadReciente(panel.actividad, eventos), [panel, eventos]);
  const pendientes = useMemo(() => eventos
    .filter((e) => TIPOS_PENDIENTES.includes(e.tipo) && e.estado === "pendiente" && Date.now() - new Date(e.created_at) < 7 * 86400000)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 6), [eventos]);

  return (
    <>
      <Atencion items={pendientes} onAbrirChat={onAbrirChat} />
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {kpis.map((k, i) => <KpiCard key={i} {...k} />)}
      </section>
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 rounded-xl border border-borde bg-superficie p-5 flex flex-col">
          <h2 className="text-base font-medium text-neutral-200 mb-4">{panel.grafico.titulo}</h2>
          <Grafico config={panel.grafico} datos={grafico} colores={panel.colores} />
        </div>
        <div className="rounded-xl border border-borde bg-superficie p-5">
          <h2 className="text-base font-medium text-neutral-200 mb-2">{panel.actividad.titulo}</h2>
          <Actividad items={actividad} nuevoId={nuevoId} />
        </div>
      </section>
    </>
  );
}
