import "./globals.css";
import { entorno } from "@/lib/entorno";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "AXOM IA",
  description: "Tu negocio, tus turnos y tus ventas en el celular",
  appleWebApp: { capable: true, title: "AXOM", statusBarStyle: "black" },
  icons: { icon: "/icono-192.png", apple: "/apple-touch-icon.png" },
};

export const viewport = { themeColor: "#000000", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }) {
  // Claves PÚBLICAS de Supabase (las secretas nunca llegan al navegador)
  const { supabaseUrl, clavePublica } = entorno();
  const config = JSON.stringify({ url: supabaseUrl, clave: clavePublica }).replace(/</g, "\\u003c");
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
        <script dangerouslySetInnerHTML={{ __html: `window.__AXOM__=${config};if("serviceWorker" in navigator){addEventListener("load",function(){navigator.serviceWorker.register("/sw.js").catch(function(){})})}` }} />
      </head>
      <body className="bg-black font-sans antialiased">{children}</body>
    </html>
  );
}
