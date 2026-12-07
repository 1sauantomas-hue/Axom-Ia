import { etiquetaTipo } from "@/lib/config";
import { haceCuanto } from "@/lib/metricas";
import { IconoMensajes } from "./Iconos";

// Chats donde el bot se quedó esperando al dueño (pidió una persona, precio sin cargar, etc.)
export default function Atencion({ items, onAbrirChat }) {
  return (
    <div className={`rounded-xl border bg-superficie p-5 mb-6 ${items.length ? "border-amber-700/60" : "border-borde"}`}>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-medium text-neutral-200">Necesitan tu intervención</h2>
        <span className={`text-xs rounded-full px-2 py-0.5 border ${items.length ? "border-amber-700/50 text-amber-300/90" : "border-borde text-neutral-500"}`}>
          {items.length ? `${items.length} chat${items.length > 1 ? "s" : ""} esperando` : "Todo al día"}
        </span>
      </div>
      {!items.length ? (
        <p className="text-sm text-neutral-500">El bot está resolviendo todo solo. Cuando un chat necesite que respondas vos, aparece acá y te llega un aviso.</p>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {items.map((e) => (
            <li key={e.id} className="rounded-lg border border-borde bg-black p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-neutral-200 truncate">{e.cliente || (e.telefono ? `+${e.telefono}` : "Cliente")}</span>
                <span className="text-[11px] text-neutral-600 shrink-0">{haceCuanto(e.created_at)}</span>
              </div>
              <div className="mt-1 text-[10px] uppercase tracking-wide text-amber-300/80">
                {e.tipo === "humano" ? "Necesita que respondas vos" : etiquetaTipo(e.tipo)}
              </div>
              {e.nota && <p className="mt-1 text-xs text-neutral-400 line-clamp-2">{e.nota}</p>}
              {e.telefono && e.telefono !== "prueba" && onAbrirChat && (
                <button onClick={() => onAbrirChat(e.telefono)}
                  className="mt-2 inline-flex items-center gap-1.5 text-sm text-white bg-marino-700 hover:bg-marino-600 rounded-md px-3 py-1.5">
                  <IconoMensajes size={15} /> Ir al chat
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
