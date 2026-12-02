import Link from "next/link";
import Logo from "./Logo";

export default function Sidebar({ nichos, actual, onCambiar, modoDemo }) {
  return (
    <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-borde bg-black min-h-screen sticky top-0 h-screen">
      <div className="px-6 h-16 flex items-center border-b border-borde">
        <Logo />
      </div>
      <div className="px-4 pt-6 pb-2 text-[11px] uppercase tracking-widest text-neutral-500">Nichos</div>
      <nav className="flex-1 overflow-y-auto px-3 space-y-1">
        {nichos.map((n) => {
          const activo = n.id === actual;
          return (
            <button
              key={n.id}
              onClick={() => onCambiar(n.id)}
              className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-left transition-colors ${
                activo ? "bg-[var(--primario)] text-white" : "text-neutral-400 hover:bg-superficie hover:text-neutral-200"
              }`}
            >
              <span className="truncate">{n.nombre}</span>
            </button>
          );
        })}
      </nav>
      <div className="px-3 pb-3">
        <Link href="/entrar" className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-neutral-300 border border-borde hover:border-[var(--acento)]">
          Ingresar a mi panel
        </Link>
      </div>
      <div className="p-4 border-t border-borde">
        <EstadoConexion modoDemo={modoDemo} />
      </div>
    </aside>
  );
}

export function EstadoConexion({ modoDemo }) {
  return modoDemo ? (
    <div className="flex items-center gap-2 text-xs text-neutral-400 whitespace-nowrap">
      <span className="h-2 w-2 rounded-full bg-neutral-500" />
      Demostración
    </div>
  ) : (
    <div className="flex items-center gap-2 text-xs text-neutral-300 whitespace-nowrap">
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--acento)] opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--acento)]" />
      </span>
      En vivo · conectado a Supabase
    </div>
  );
}
