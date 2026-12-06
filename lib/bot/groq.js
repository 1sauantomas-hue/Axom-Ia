// Llama a la IA de Groq (gratis). Devuelve el JSON que arma el modelo.
const BASE = process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1";
import { getAjustes } from "@/lib/ajustes";

// opciones: { rapido: true } usa el modelo chico (más pedidos gratis por día), { max_tokens, temperature }
export async function preguntarIA(mensajes, opciones = {}) {
  const a = await getAjustes();
  const clave = a.groq_api_key;
  const MODELO = opciones.rapido
    ? a.groq_model_rapido || "llama-3.1-8b-instant"
    : a.groq_model || "llama-3.3-70b-versatile";
  if (!clave) throw new Error("Falta la clave de Groq: cargala en Ajustes");

  const r = await fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODELO,
      messages: mensajes,
      temperature: opciones.temperature ?? 0.4,
      max_tokens: opciones.max_tokens ?? 500,
      response_format: { type: "json_object" },
    }),
  });
  if (!r.ok) throw new Error(`Groq respondió ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const data = await r.json();
  const texto = data.choices?.[0]?.message?.content || "{}";
  try {
    return JSON.parse(texto);
  } catch {
    return { respuesta: texto };
  }
}
