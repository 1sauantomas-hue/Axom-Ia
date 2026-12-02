"use client";
// Piezas visuales grandes y simples, para usar con el dedo en el celular.
import Logo from "./Logo";

export function Pantalla({ children, ancho = "max-w-md" }) {
  return (
    <main className="min-h-screen bg-black px-4 py-10 flex flex-col items-center">
      <div className="mb-8"><Logo /></div>
      <div className={`w-full ${ancho}`}>{children}</div>
    </main>
  );
}

export function Tarjeta({ children, className = "" }) {
  return <div className={`rounded-2xl border border-borde bg-superficie p-5 sm:p-6 ${className}`}>{children}</div>;
}

export function Campo({ etiqueta, ayuda, ...props }) {
  return (
    <label className="block">
      <span className="block text-base text-neutral-200 mb-1.5">{etiqueta}</span>
      <input
        {...props}
        className="w-full rounded-xl bg-black border border-borde px-4 py-3.5 text-lg text-white placeholder:text-neutral-600 focus:outline-none focus:border-marino-500"
      />
      {ayuda && <span className="block text-sm text-neutral-500 mt-1.5">{ayuda}</span>}
    </label>
  );
}

export function Boton({ children, variante = "principal", className = "", ...props }) {
  const estilos = {
    principal: "bg-marino-700 hover:bg-marino-600 text-white",
    secundario: "border border-borde text-neutral-200 hover:border-marino-500 bg-black",
    whatsapp: "bg-[#1f7a4d] hover:bg-[#23895a] text-white",
  };
  return (
    <button
      {...props}
      className={`w-full rounded-xl px-5 py-4 text-lg font-medium transition-colors disabled:opacity-50 ${estilos[variante]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Aviso({ tipo = "error", children }) {
  if (!children) return null;
  const c = {
    error: "border-red-800/60 bg-red-950/40 text-red-200",
    ok: "border-emerald-800/60 bg-emerald-950/40 text-emerald-200",
    info: "border-marino-700 bg-marino-900/60 text-blue-100",
  }[tipo];
  return <div className={`rounded-xl border px-4 py-3 text-base ${c}`}>{children}</div>;
}

export function Cargando({ texto = "Cargando…" }) {
  return <div className="min-h-screen bg-black flex items-center justify-center text-neutral-500 text-lg">{texto}</div>;
}
