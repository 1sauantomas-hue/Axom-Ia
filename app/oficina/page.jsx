"use client";
// Penthouse AXOM IA en Miami: la oficina de tus agentes de IA.
// Todo lo que muestra (cristales, barras, pantallas, frases) sale del estado REAL del sistema.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import "./oficina.css";
import { Cargando } from "@/components/ui";
import { useSesion } from "@/components/useSesion";
import { apiFetch } from "@/lib/supabase";

const AGENTES = [
  ["valen", "GERENTA VALEN", "AGENTE IA · SUPERVISORA", "#c9a46a"],
  ["bruno", "BRUNO", "AGENTE IA · SECRETARÍA", "#8aa4c8"],
  ["franco", "FRANCO", "AGENTE IA · FINANZAS", "#b9b3a6"],
  ["agus", "AGUS", "AGENTE IA · MARKETING 1", "#e3c08d"],
  ["mili", "MILI", "AGENTE IA · MARKETING 2", "#c49b86"],
  ["tomi", "TOMI", "AGENTE IA · TÉCNICO", "#a9b8a3"],
  ["nico", "NICO", "AGENTE IA · TÉCNICO", "#b7a2c4"],
];
const COLOR = { ok: "#34d058", aviso: "#facc15", error: "#ef4444" };
const BARRA = { ok: "linear-gradient(90deg,#1f9d55,#4ade80)", aviso: "linear-gradient(90deg,#a16207,#facc15)", error: "linear-gradient(90deg,#991b1b,#ef4444)" };

function horaArgentina() {
  return new Date().toLocaleTimeString("es-AR", { timeZone: "America/Argentina/Buenos_Aires", hour: "2-digit", minute: "2-digit", hour12: false });
}

export default function Oficina() {
  const { cargando } = useSesion({ requerido: "admin" });
  const fondo = useRef(null), escena = useRef(null), motor = useRef(null);
  const [datos, setDatos] = useState(null);
  const [sel, setSel] = useState(null);
  const [vel, setVel] = useState(1);
  const [hora, setHora] = useState("");

  // Armar la escena 3D
  useEffect(() => {
    if (cargando) return;
    let cancelado = false;
    import("@/lib/penthouse").then(({ construirPenthouse }) => {
      if (cancelado || !escena.current) return;
      motor.current = construirPenthouse(escena.current, fondo.current);
    });
    return () => { cancelado = true; motor.current?.destruir(); motor.current = null; };
  }, [cargando]);

  // Datos reales, cada minuto
  useEffect(() => {
    if (cargando) return;
    const cargar = () => apiFetch("/api/oficina").then((r) => { if (r.ok) setDatos(r); });
    cargar();
    const t = setInterval(cargar, 60000);
    setHora(horaArgentina());
    const h = setInterval(() => setHora(horaArgentina()), 15000);
    return () => { clearInterval(t); clearInterval(h); };
  }, [cargando]);

  useEffect(() => {
    if (!datos) return;
    const aplicar = () => motor.current ? motor.current.setEstado({ agentes: datos.estados, control: datos.control }) : setTimeout(aplicar, 300);
    aplicar();
  }, [datos]);

  if (cargando) return <Cargando />;

  const elegir = (id) => { setSel(id); motor.current?.elegir(id); };
  const verTodo = () => { setSel(null); motor.current?.verTodo(); };
  const ficha = sel && datos?.agentes?.[sel];
  const agente = AGENTES.find((a) => a[0] === sel);
  const sistemaOk = datos?.control?.todoOk;

  return (
    <div className="ph-raiz">
      <canvas ref={fondo} className="ph-fondo" />
      <div ref={escena} className="ph-escena" />

      <div className="ph-arriba">
        <div className="ph-marca ph-panel">
          <b>AXOM IA</b><span className="sub">Penthouse · Miami Beach</span><span className="ph-reloj">{hora}</span>
          {[1, 2, 3].map((v) => (
            <button key={v} className={`ph-vel ${vel === v ? "on" : ""}`} onClick={() => { setVel(v); motor.current?.setVelocidad(v); }}>{"▶".repeat(v)}</button>
          ))}
        </div>
        <div className="ph-ind ph-panel">
          <span className="ph-chip oro">Gasto del mes: $0</span>
          {datos && (
            <Link href="/admin?seccion=estado" className={`ph-chip ${sistemaOk ? "ok" : "aviso"}`}>
              ● {sistemaOk ? "Sistema: todo en verde" : `Sistema: ${datos.control.pendientes} pendiente${datos.control.pendientes > 1 ? "s" : ""}`}
            </Link>
          )}
          <Link href="/admin" className="ph-chip btn">Salir</Link>
        </div>
      </div>

      {ficha && agente && (
        <div className="ph-ficha ph-panel">
          <button className="ph-cerrar" onClick={verTodo} aria-label="Cerrar">×</button>
          <h3>{agente[1]}</h3>
          <div className="rol">{agente[2]} · <span style={{ color: COLOR[ficha.estado] }}>● {ficha.texto}</span></div>
          {ficha.barras.map(([n, v]) => (
            <div key={n} className="ph-barra">{n}<div><span style={{ width: `${v}%`, background: BARRA[v >= 70 ? "ok" : v >= 35 ? "aviso" : "error"] }} /></div>{v}%</div>
          ))}
          <div className="ph-frase">“{ficha.frase}”</div>
        </div>
      )}

      <div className="ph-abajo">
        <div className="ph-agentes ph-panel">
          {AGENTES.map(([id, nombre, , c]) => (
            <div key={id} className={`ph-ag ${sel === id ? "sel" : ""}`} onClick={() => elegir(id)} style={{ "--c": COLOR[datos?.estados?.[id] || "ok"] }}>
              <i style={{ background: c }}>{nombre.split(" ").pop().slice(0, 2)}</i>{nombre.split(" ").pop()}
            </div>
          ))}
        </div>
        <div className="ph-vertodo ph-panel" onClick={verTodo}>Ver todo</div>
      </div>
    </div>
  );
}
