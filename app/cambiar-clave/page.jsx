"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getSupabase } from "@/lib/supabase";
import { Pantalla, Tarjeta, Campo, Boton, Aviso } from "@/components/ui";

export default function CambiarClave() {
  const router = useRouter();
  const [listo, setListo] = useState(false); // link válido
  const [error, setError] = useState("");
  const [clave, setClave] = useState("");
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    (async () => {
      const sb = getSupabase();
      const t = new URLSearchParams(location.search).get("t");
      if (!sb || !t) return setError("Este link no es válido. Pedí uno nuevo.");
      const { error } = await sb.auth.verifyOtp({ token_hash: t, type: "recovery" });
      if (error) return setError("Este link ya se usó o venció (duran 1 hora). Pedí uno nuevo.");
      setListo(true);
    })();
  }, []);

  async function guardar(e) {
    e.preventDefault();
    if (clave.length < 8) return setError("Usá al menos 8 letras o números.");
    setGuardando(true);
    const { error } = await getSupabase().auth.updateUser({ password: clave });
    if (error) { setGuardando(false); return setError("No pude guardarla. Probá con otra contraseña más larga."); }
    router.replace("/");
  }

  return (
    <Pantalla>
      <Tarjeta>
        <h1 className="text-2xl font-semibold text-white">Elegí tu contraseña nueva</h1>
        {listo ? (
          <form onSubmit={guardar} className="space-y-5 mt-6">
            <Campo etiqueta="Contraseña nueva" type="text" autoComplete="new-password" value={clave} onChange={(e) => { setClave(e.target.value); setError(""); }} ayuda="Mínimo 8 letras o números. Anotala en algún lado." />
            <Aviso>{error}</Aviso>
            <Boton disabled={guardando}>{guardando ? "Guardando…" : "Guardar"}</Boton>
          </form>
        ) : (
          <div className="mt-6 space-y-5">
            {error ? <Aviso>{error}</Aviso> : <p className="text-neutral-400 text-lg">Revisando el link…</p>}
            {error && <Link href="/olvide" className="block text-center text-base text-neutral-300 underline underline-offset-4">Solicitar un link nuevo</Link>}
          </div>
        )}
      </Tarjeta>
    </Pantalla>
  );
}
