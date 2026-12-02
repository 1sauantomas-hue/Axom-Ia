import { etiquetaTipo } from "@/lib/config";
import { haceCuanto } from "@/lib/metricas";

// Lo que el bot no resolvió solo: pedidos de humano y precios que no estaban cargados
export default function Atencion({ items }) {
  return (
    <div className="rounded-xl border border-borde bg-superficie p-5 mb-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-medium text-neutral-200">Necesitan tu respuesta</h2>
        <span className={`text-xs rounded-full px-2 py-0.5 border ${items.length ? "border-amber-700/50 text-amber-300/90" : "border-borde text-neutral-500"}`}>
          {items.length ? `${items.length} pendiente${items.length > 1 ? "s" : ""}` : "Todo al día"}
        </span>
      </div>
      {!items.length ? (
        <p className="text-sm text-neutral-500">El bot resolvió todo solo. Cuando alguien pida hablar con una persona o pregunte un precio que no cargaste, aparece acá.</p>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {items.map((e) => (
            <li key={e.id} className="rounded-lg border border-borde bg-black p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-neutral-200 truncate">{e.cliente || "Cliente"}</span>
                <span className="text-[11px] text-neutral-600 shrink-0">{haceCuanto(e.created_at)}</span>
              </div>
              <div className="mt-1 text-[10px] uppercase tracking-wide text-amber-300/80">{etiquetaTipo(e.tipo)}</div>
              {e.nota && <p className="mt-1 text-xs text-neutral-400 line-clamp-2">{e.nota}</p>}
              {e.telefono && e.telefono !== "prueba" && (
                <a href={`https://wa.me/${e.telefono}`} target="_blank" rel="noreferrer"
                  className="mt-2 inline-block text-xs text-blue-200/90 border border-[var(--primario)] rounded-md px-2.5 py-1 hover:bg-[var(--primario)]">
                  Responder por WhatsApp
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
