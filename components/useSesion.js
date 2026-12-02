"use client";
// Revisa si hay alguien logueado y qué es (admin o dueño). Si no, lo manda a /entrar.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

export function useSesion({ requerido } = {}) {
  const router = useRouter();
  const [estado, setEstado] = useState({ cargando: true, sesion: null, perfil: null });

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) { router.replace("/instalar"); return; }
    let vivo = true;
    (async () => {
      const { data } = await sb.auth.getSession();
      const sesion = data.session;
      if (!sesion) { router.replace("/entrar"); return; }
      const { data: perfil } = await sb.from("perfiles").select("*").eq("user_id", sesion.user.id).maybeSingle();
      if (!vivo) return;
      if (!perfil) { await sb.auth.signOut(); router.replace("/entrar?error=sinperfil"); return; }
      if (requerido === "admin" && perfil.rol !== "admin") { router.replace("/panel"); return; }
      setEstado({ cargando: false, sesion, perfil });
    })();
    return () => { vivo = false; };
  }, [router, requerido]);

  const salir = async () => { await getSupabase()?.auth.signOut(); router.replace("/entrar"); };
  return { ...estado, salir };
}
