export default function KpiCard({ titulo, valor, detalle, esTexto }) {
  return (
    <div className="rounded-xl border border-borde bg-superficie p-5 relative overflow-hidden">
      <div className="absolute left-0 top-0 h-full w-1 bg-[var(--primario)]" />
      <div className="text-xs uppercase tracking-wider text-neutral-500">{titulo}</div>
      <div className={`mt-3 font-semibold text-white truncate ${esTexto ? "text-xl" : "text-3xl"}`} title={String(valor)}>
        {valor}
      </div>
      <div className="mt-1.5 text-xs text-neutral-500">{detalle}</div>
    </div>
  );
}
