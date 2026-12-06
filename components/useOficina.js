"use client";
// Datos de LA OFICINA en vivo: se actualizan solos apenas un agente hace algo (tiempo real de Supabase).
import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch, getSupabase } from "@/lib/supabase";

const TABLAS = ["tienda_actividad", "tienda_agentes", "tienda_ventas", "tienda_clientes", "tienda_carritos", "tienda_chats", "tienda_productos", "tienda_contenido", "tienda_aprobaciones", "tienda_casos"];

export function useOficina(activo) {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState("");
  const espera = useRef(null);

  const cargar = useCallback(async () => {
    const r = await apiFetch("/api/tienda/oficina");
    if (r.ok) { setDatos(r); setError(""); } else setError(r.error || "No pude cargar la oficina.");
  }, []);

  useEffect(() => {
    if (!activo) return;
    cargar();
    const pedir = () => { clearTimeout(espera.current); espera.current = setTimeout(cargar, 800); };
    const sb = getSupabase();
    const canal = sb?.channel("oficina-en-vivo");
    if (canal) {
      for (const t of TABLAS) canal.on("postgres_changes", { event: "*", schema: "public", table: t }, pedir);
      canal.subscribe();
    }
    const t = setInterval(cargar, 20000); // por si el tiempo real se corta
    return () => { clearInterval(t); clearTimeout(espera.current); if (canal) sb.removeChannel(canal); };
  }, [activo, cargar]);

  const accion = useCallback(async (cuerpo) => {
    const r = await apiFetch("/api/tienda/oficina", { method: "POST", body: JSON.stringify(cuerpo) });
    cargar();
    return r;
  }, [cargar]);

  return { datos, error, cargar, accion };
}

export const pesos = (n) => "$" + Math.round(Number(n) || 0).toLocaleString("es-AR");
export function haceCuanto(f) {
  if (!f) return "—";
  const s = Math.max(0, Math.round((Date.now() - new Date(f)) / 1000));
  if (s < 45) return "ahora";
  if (s < 3600) return `hace ${Math.round(s / 60)} min`;
  if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  return `hace ${Math.round(s / 86400)} d`;
}
