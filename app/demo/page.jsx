"use client";
// DEMO para mostrarle a un posible cliente: datos de ejemplo, cambia de rubro con un toque.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Sidebar from "@/components/Sidebar";
import Logo from "@/components/Logo";
import PanelNicho from "@/components/PanelNicho";
import { listaDeNichos, getNicho, getPanel } from "@/lib/config";
import { generarDemo, crearEvento } from "@/lib/demo";

const nichos = listaDeNichos();

export default function Demo() {
  const [nichoId, setNichoId] = useState(nichos[0]?.id);
  const [eventos, setEventos] = useState([]);
  const [nuevoId, setNuevoId] = useState(null);
  const timer = useRef(null);

  useEffect(() => {
    const deUrl = new URLSearchParams(window.location.search).get("nicho");
    if (deUrl && getNicho(deUrl)) setNichoId(deUrl);
  }, []);
  useEffect(() => { const n = getNicho(nichoId); if (n) setEventos(generarDemo(n)); }, [nichoId]);

  const cambiarNicho = (id) => {
    setNichoId(id);
    const url = new URL(window.location.href);
    url.searchParams.set("nicho", id);
    window.history.replaceState(null, "", url);
  };
  const simular = () => {
    const e = crearEvento(getNicho(nichoId));
    setEventos((prev) => [e, ...prev]);
    setNuevoId(e.id);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNuevoId(null), 2500);
  };

  const nicho = getNicho(nichoId);
  const panel = getPanel(nichoId);
  if (!nicho) return null;

  return (
    <div className="flex min-h-screen bg-black" style={{ "--primario": panel.colores?.primario, "--acento": panel.colores?.acento }}>
      <Sidebar nichos={nichos} actual={nichoId} onCambiar={cambiarNicho} modoDemo />
      <main className="flex-1 min-w-0">
        <div className="lg:hidden flex items-center justify-between gap-3 px-4 h-14 border-b border-borde">
          <Logo chico />
          <select value={nichoId} onChange={(e) => cambiarNicho(e.target.value)}
            className="bg-superficie border border-borde rounded-lg text-base px-2 py-1.5 text-neutral-200 max-w-[55%]">
            {nichos.map((n) => <option key={n.id} value={n.id}>{n.nombre}</option>)}
          </select>
        </div>
        <div className="px-4 sm:px-8 py-6 sm:py-8 max-w-7xl mx-auto">
          <div className="mb-4 rounded-xl border border-marino-700 bg-marino-900/50 px-4 py-2.5 text-sm text-blue-100">
            Demostración con datos de ejemplo.{" "}
            <Link href="/entrar" className="underline">Entrar a mi panel real</Link>
          </div>
          <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
            <div>
              <div className="text-xs uppercase tracking-widest text-neutral-500 mb-2">{nicho.nombre}</div>
              <h1 className="text-2xl sm:text-3xl font-semibold text-white">{panel.titulo}</h1>
              <p className="text-sm text-neutral-500 mt-1">{panel.subtitulo}</p>
            </div>
            <button onClick={simular} className="rounded-xl bg-[var(--primario)] hover:bg-[var(--acento)] text-white text-base font-medium px-5 py-3">
              Simular mensaje entrante
            </button>
          </header>
          <PanelNicho nichoId={nichoId} eventos={eventos} nuevoId={nuevoId} />
        </div>
      </main>
    </div>
  );
}
