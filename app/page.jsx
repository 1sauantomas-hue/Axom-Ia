"use client";
// Portada: manda a cada uno a su lugar (instalar, entrar, admin o panel del negocio)
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { Cargando } from "@/components/ui";

export default function Inicio() {
  const router = useRouter();
  useEffect(() => {
    (async () => {
      const sb = getSupabase();
      if (!sb) return router.replace("/instalar");
      const { data } = await sb.auth.getSession();
      if (!data.session) {
        const estado = await fetch("/api/instalar").then((r) => r.json()).catch(() => ({}));
        return router.replace(estado.todoOk === false && estado.checks?.some((c) => ["base", "tablas", "admin"].includes(c.id) && c.estado === "falta") ? "/instalar" : "/entrar");
      }
      const { data: perfil } = await sb.from("perfiles").select("rol").eq("user_id", data.session.user.id).maybeSingle();
      router.replace(perfil?.rol === "admin" ? "/admin" : "/panel");
    })();
  }, [router]);
  return <Cargando />;
}
