"use client";
import {
  ResponsiveContainer, BarChart, Bar, LineChart, Line, AreaChart, Area,
  PieChart, Pie, Cell, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from "recharts";

const TONOS = ["#3358c4", "#1e3a8a", "#5b74d6", "#2a3f8f", "#8193dc", "#16255a"];

const estiloTooltip = {
  contentStyle: { background: "#0a0c12", border: "1px solid #1a1f2b", borderRadius: 8, color: "#e5e7eb", fontSize: 12 },
  itemStyle: { color: "#e5e7eb" },
  labelStyle: { color: "#9ca3af" },
  cursor: { fill: "rgba(51,88,196,0.08)" },
};

export default function Grafico({ config, datos, colores }) {
  const acento = colores?.acento || "#3358c4";
  // Recharts necesita los ejes como lista (no acepta fragmentos <>)
  const ejes = [
    <CartesianGrid key="g" stroke="#1a1f2b" vertical={false} />,
    <XAxis key="x" dataKey="nombre" stroke="#6b7280" fontSize={11} tickLine={false} axisLine={false} interval={config.agrupar === "dia" ? "preserveStartEnd" : 0} tickFormatter={(t) => (String(t).length > 16 ? String(t).slice(0, 15) + "…" : t)} />,
    <YAxis key="y" stroke="#6b7280" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} width={32} />,
    <Tooltip key="t" {...estiloTooltip} formatter={(v) => [v, "Cantidad"]} />,
  ];

  let contenido;
  if (!datos.length) {
    return <div className="h-full min-h-72 flex items-center justify-center text-sm text-neutral-500">Todavía no hay datos para mostrar.</div>;
  }
  if (config.tipo === "linea") {
    contenido = (
      <LineChart data={datos}>{ejes}
        <Line type="monotone" dataKey="valor" stroke={acento} strokeWidth={2.5} dot={{ r: 3, fill: acento }} />
      </LineChart>
    );
  } else if (config.tipo === "area") {
    contenido = (
      <AreaChart data={datos}>{ejes}
        <Area type="monotone" dataKey="valor" stroke={acento} strokeWidth={2} fill={acento} fillOpacity={0.18} />
      </AreaChart>
    );
  } else if (config.tipo === "torta") {
    contenido = (
      <PieChart>
        <Pie data={datos} dataKey="valor" nameKey="nombre" innerRadius="55%" outerRadius="85%" paddingAngle={2} stroke="none">
          {datos.map((_, i) => <Cell key={i} fill={TONOS[i % TONOS.length]} />)}
        </Pie>
        <Tooltip {...estiloTooltip} />
        <Legend wrapperStyle={{ fontSize: 12 }} formatter={(v) => <span style={{ color: "#9ca3af" }}>{v}</span>} />
      </PieChart>
    );
  } else {
    contenido = (
      <BarChart data={datos}>{ejes}
        <Bar dataKey="valor" fill={acento} radius={[4, 4, 0, 0]} maxBarSize={42} />
      </BarChart>
    );
  }

  return (
    <div className="flex-1 min-h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">{contenido}</ResponsiveContainer>
    </div>
  );
}
