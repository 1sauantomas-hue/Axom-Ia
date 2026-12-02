"use client";
// Instalación guiada: se prepara sola y te dice qué falta, en criollo.
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Chequeo from "@/components/Chequeo";
import { Pantalla, Tarjeta, Campo, Boton, Aviso } from "@/components/ui";
import { apiFetch, getSupabase } from "@/lib/supabase";

export default function Instalar() {
  const router = useRouter();
  const [estado, setEstado] = useState(null);
  const [email, setEmail] = useState("");
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [creando, setCreando] = useState(false);

  const faltaAdmin = estado?.checks?.some((c) => c.id === "admin" && c.estado === "falta");
  const baseLista = estado?.checks?.some((c) => c.id === "tablas" && c.estado === "ok");

  async function crearAdmin(e) {
    e.preventDefault();
    setError("");
    setCreando(true);
    const r = await apiFetch("/api/instalar", { method: "POST", body: JSON.stringify({ accion: "crear_admin", email, clave }) });
    if (!r.ok) { setCreando(false); return setError(r.error || "No pudimos crear el usuario."); }
    await getSupabase()?.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: clave });
    router.replace("/admin?seccion=ajustes");
  }

  return (
    <Pantalla ancho="max-w-2xl">
      <h1 className="text-[28px] font-semibold text-white">Instalación de AXOM IA</h1>
      <p className="text-base text-neutral-400 mt-2 mb-8">Esta pantalla revisa todo y te indica qué falta. Lo que se puede hacer automáticamente, se hace solo.</p>

      {faltaAdmin && baseLista && (
        <Tarjeta className="mb-6">
          <h2 className="text-xl font-semibold text-white">Creá tu usuario de administrador</h2>
          <p className="text-base text-neutral-400 mt-1 mb-5">Con este usuario vas a administrar tus clientes. Guardá la contraseña en un lugar seguro.</p>
          <form onSubmit={crearAdmin} className="space-y-5">
            <Campo etiqueta="Tu email" type="email" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder={estado?.emailAdmin ? "El mismo que pusiste al instalar" : "nombre@gmail.com"} />
            <Campo etiqueta="Elegí una contraseña" type="text" required value={clave} onChange={(e) => setClave(e.target.value)} ayuda="Mínimo 8 caracteres, con letras y números." />
            <Aviso>{error}</Aviso>
            <Boton disabled={creando}>{creando ? "Creando…" : "Crear usuario"}</Boton>
          </form>
        </Tarjeta>
      )}

      <Chequeo alTerminar={setEstado}
        accionesExtra={!faltaAdmin && baseLista ? (
          <Link href="/entrar" className="flex-1 rounded-xl border border-borde text-neutral-200 text-lg text-center px-5 py-4 hover:border-marino-500">Ingresar</Link>
        ) : null} />
    </Pantalla>
  );
}
