// Logo AXOM: gris plano mate, sin brillos ni 3D.
export default function Logo({ chico = false }) {
  const alto = chico ? 22 : 28;
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg width={alto} height={alto} viewBox="0 0 32 32" aria-hidden="true">
        <rect x="1" y="1" width="30" height="30" rx="7" fill="none" stroke="#8b9099" strokeWidth="2" />
        <path d="M9 23 L16 9 L23 23" fill="none" stroke="#8b9099" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M11.8 18 H20.2" stroke="#8b9099" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      <span className={`font-semibold tracking-[0.28em] text-mate ${chico ? "text-base" : "text-lg"}`}>AXOM</span>
      <span className="text-[10px] font-medium tracking-widest text-neutral-500 border border-borde rounded px-1.5 py-0.5">IA</span>
    </div>
  );
}
