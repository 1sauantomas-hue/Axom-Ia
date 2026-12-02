"use client";
// Botón "Instalar en mi celular": en Android instala con 1 toque,
// en iPhone muestra cómo hacerlo (Apple no deja hacerlo con un botón).
import { useEffect, useState } from "react";
import { IconoCelular } from "./Iconos";

export default function BotonInstalarApp() {
  const [evento, setEvento] = useState(null);
  const [instalada, setInstalada] = useState(true);
  const [esIphone, setEsIphone] = useState(false);
  const [ayuda, setAyuda] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
    setInstalada(Boolean(standalone));
    setEsIphone(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const guardar = (e) => { e.preventDefault(); setEvento(e); };
    window.addEventListener("beforeinstallprompt", guardar);
    window.addEventListener("appinstalled", () => setInstalada(true));
    return () => window.removeEventListener("beforeinstallprompt", guardar);
  }, []);

  if (instalada) return null;

  const instalar = async () => {
    if (evento) {
      evento.prompt();
      const r = await evento.userChoice;
      if (r.outcome === "accepted") setInstalada(true);
    } else {
      setAyuda(true);
    }
  };

  return (
    <>
      <button onClick={instalar}
        className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl border border-borde hover:border-marino-500 text-neutral-200 px-5 py-3 text-base font-medium">
        <IconoCelular size={20} /> Instalar en mi celular
      </button>
      {ayuda && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-4" onClick={() => setAyuda(false)}>
          <div className="w-full max-w-sm rounded-2xl border border-borde bg-superficie p-6 text-neutral-200" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-xl font-semibold text-white mb-4">Instalar en tu celular</h3>
            {esIphone ? (
              <ol className="space-y-3 text-lg">
                <li>1. Abrí esta página en <b>Safari</b>.</li>
                <li>2. Tocá el botón <b>Compartir</b> (el cuadrado con una flecha hacia arriba, en la parte inferior).</li>
                <li>3. Tocá <b>“Agregar a inicio”</b>.</li>
                <li>4. Tocá <b>“Agregar”</b>. El ícono de AXOM queda en tu pantalla de inicio.</li>
              </ol>
            ) : (
              <ol className="space-y-3 text-lg">
                <li>1. Abrí esta página en <b>Chrome</b>.</li>
                <li>2. Tocá el menú <b>⋮</b> (arriba a la derecha).</li>
                <li>3. Tocá <b>“Agregar a pantalla principal”</b> o <b>“Instalar app”</b>.</li>
                <li>4. Tocá <b>“Instalar”</b>.</li>
              </ol>
            )}
            <button onClick={() => setAyuda(false)} className="mt-6 w-full rounded-xl bg-marino-700 text-white py-3.5 text-lg">Entendido</button>
          </div>
        </div>
      )}
    </>
  );
}
