import Logo from "@/components/Logo";

export const metadata = { title: "Política de privacidad · AXOM IA" };

// Editá los datos de contacto antes de publicar.
export default function Privacidad() {
  return (
    <main className="min-h-screen bg-black px-4 py-10">
      <div className="max-w-2xl mx-auto text-sm leading-relaxed text-neutral-300 space-y-4">
        <Logo />
        <h1 className="text-2xl font-semibold text-white pt-4">Política de privacidad</h1>
        <p>Este servicio responde automáticamente los mensajes que los clientes envían por WhatsApp a los negocios que lo usan.</p>
        <h2 className="text-white font-medium pt-2">Qué datos guardamos</h2>
        <p>Número de teléfono, nombre de perfil de WhatsApp, el texto de los mensajes y los datos que el cliente brinda para agendar (servicio, día, horario, nombre).</p>
        <h2 className="text-white font-medium pt-2">Para qué</h2>
        <p>Únicamente para responder consultas, registrar turnos, pedidos o reservas y que el negocio pueda atender al cliente. No vendemos ni compartimos datos con terceros con fines comerciales.</p>
        <h2 className="text-white font-medium pt-2">Proveedores</h2>
        <p>Los mensajes se procesan mediante WhatsApp Cloud API (Meta), se almacenan en Supabase y se generan respuestas con un modelo de inteligencia artificial de Groq.</p>
        <h2 className="text-white font-medium pt-2">Tus derechos</h2>
        <p>Podés pedir acceder, corregir o borrar tus datos escribiendo al negocio o a nuestro contacto. Ley 25.326 de Protección de Datos Personales (Argentina). La Agencia de Acceso a la Información Pública es el órgano de control.</p>
        <h2 className="text-white font-medium pt-2">Contacto</h2>
        <p>Email: <span className="text-white">tu-email@ejemplo.com</span> (reemplazar)</p>
      </div>
    </main>
  );
}
