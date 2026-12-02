// Devuelve el número de WhatsApp al que hay que escribir "Olvidé mi contraseña"
import { getAjustes } from "@/lib/ajustes";
export const dynamic = "force-dynamic";
export async function GET() {
  const { numero_bot } = await getAjustes();
  return Response.json({ numero: String(numero_bot || "").replace(/\D/g, "") });
}
