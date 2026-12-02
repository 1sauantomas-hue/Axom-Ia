import { etiquetaTipo } from "@/lib/config";
import { formatear, haceCuanto } from "@/lib/metricas";

export default function Actividad({ items, nuevoId }) {
  if (!items.length) {
    return <div className="py-10 text-center text-sm text-neutral-500">Sin actividad todavía.</div>;
  }
  return (
    <ul className="divide-y divide-borde">
      {items.map((e) => (
        <li
          key={e.id}
          className={`py-3 flex items-start gap-3 transition-colors duration-1000 ${e.id === nuevoId ? "bg-[color-mix(in_srgb,var(--primario)_30%,transparent)] -mx-2 px-2 rounded-lg" : ""}`}
        >
          <div className="mt-0.5 h-8 w-8 shrink-0 rounded-full bg-black border border-borde flex items-center justify-center text-[11px] font-semibold text-neutral-400">
            {(e.cliente || "?").split(" ").map((p) => p[0]).slice(0, 2).join("")}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm text-neutral-200 truncate">{e.cliente || e.telefono || "Cliente"}</span>
              <span className="text-[10px] uppercase tracking-wide rounded px-1.5 py-0.5 bg-[color-mix(in_srgb,var(--primario)_45%,transparent)] text-blue-100/80 border border-[var(--primario)]">
                {etiquetaTipo(e.tipo)}
              </span>
            </div>
            <div className="text-xs text-neutral-500 truncate mt-0.5">
              {e.servicio || e.nota || "—"}
              {e.profesional ? ` · ${e.profesional}` : ""}
            </div>
          </div>
          <div className="text-right shrink-0">
            {e.monto ? <div className="text-xs text-neutral-300">{formatear(e.monto, "pesos")}</div> : null}
            <div className="text-[11px] text-neutral-600">{haceCuanto(e.created_at)}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}
