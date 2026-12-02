"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { Pantalla, Tarjeta, Campo, Boton, Aviso } from "@/components/ui";

export default function Entrar() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [clave, setClave] = useState("");
  const [ver, setVer] = useState(false);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(location.search).get("error") === "sinperfil")
      setError("Tu usuario no tiene un negocio asignado. Pedile ayuda a quien te dio el acceso.");
  }, []);

  async function entrar(e) {
    e.preventDefault();
    setError("");
    const sb = getSupabase();
    if (!sb) return router.replace("/instalar");
    setCargando(true);
    const { data, error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: clave });
    if (error) {
      setCargando(false);
      return setError(/invalid/i.test(error.message) ? "El email o la contraseña no coinciden. Revisalos y probá de nuevo." : "No pude entrar. Revisá tu internet y probá de nuevo.");
    }
    const { data: perfil } = await sb.from("perfiles").select("rol").eq("user_id", data.user.id).maybeSingle();
    router.replace(perfil?.rol === "admin" ? "/admin" : "/panel");
  }

  return (
    <Pantalla>
      <Tarjeta>
        <h1 className="text-2xl font-semibold text-white">Entrar a mi panel</h1>
        <p className="text-neutral-400 mt-1 mb-6">Ingresá con el email y la contraseña que recibiste.</p>
        <form onSubmit={entrar} className="space-y-5">
          <Campo etiqueta="Tu email" type="email" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nombre@gmail.com" />
          <div>
            <Campo etiqueta="Tu contraseña" type={ver ? "text" : "password"} autoComplete="current-password" required value={clave} onChange={(e) => setClave(e.target.value)} />
            <button type="button" onClick={() => setVer(!ver)} className="mt-2 text-sm text-neutral-400 hover:text-white">{ver ? "Ocultar contraseña" : "Mostrar contraseña"}</button>
          </div>
          <Aviso>{error}</Aviso>
          <Boton disabled={cargando}>{cargando ? "Entrando…" : "Entrar"}</Boton>
        </form>
        <Link href="/olvide" className="block mt-5 text-center text-base text-neutral-300 hover:text-white underline underline-offset-4">Olvidé mi contraseña</Link>
      </Tarjeta>
    </Pantalla>
  );
}
