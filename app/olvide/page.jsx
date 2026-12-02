"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Pantalla, Tarjeta } from "@/components/ui";

export default function Olvide() {
  const [numero, setNumero] = useState(null);
  useEffect(() => { fetch("/api/olvide").then((r) => r.json()).then((d) => setNumero(d.numero || "")).catch(() => setNumero("")); }, []);
  const link = numero ? `https://wa.me/${numero}?text=${encodeURIComponent("Olvidé mi contraseña")}` : null;

  return (
    <Pantalla>
      <Tarjeta>
        <h1 className="text-2xl font-semibold text-white">Recuperar contraseña</h1>
        <p className="text-base text-neutral-400 mt-2">Te enviamos un link por WhatsApp para que elijas una contraseña nueva.</p>
        {numero === null ? null : link ? (
          <>
            <ol className="mt-6 space-y-3 text-lg text-neutral-200">
              <li><b>1.</b> Tocá “Recibir link por WhatsApp”.</li>
              <li><b>2.</b> Se abre WhatsApp con el mensaje escrito. Tocá <b>enviar</b>.</li>
              <li><b>3.</b> Te llega un link. Tocalo y elegí tu contraseña nueva.</li>
            </ol>
            <a href={link} className="mt-6 block w-full rounded-xl bg-marino-700 hover:bg-marino-600 text-white text-center text-lg font-medium px-5 py-4">
              Recibir link por WhatsApp
            </a>
            <p className="text-sm text-neutral-500 mt-3">Enviá el mensaje desde el número de WhatsApp registrado en tu cuenta.</p>
          </>
        ) : (
          <p className="mt-6 text-base text-neutral-300">Comunicate con tu proveedor de AXOM y solicitale una contraseña nueva.</p>
        )}
        <Link href="/entrar" className="block mt-6 text-center text-neutral-400 hover:text-white">Volver a ingresar</Link>
      </Tarjeta>
    </Pantalla>
  );
}
