// Llama a la IA de Groq (gratis). Devuelve el JSON que arma el modelo.
// Si Groq da de baja un modelo, prueba solo con el siguiente de la lista.
import { getAjustes } from "@/lib/ajustes";

const BASE = process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1";
const MODELOS_RESPALDO = ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"];

async function llamar(clave, modelo, mensajes) {
  return fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: modelo, messages: mensajes, temperature: 0.4, max_tokens: 1200, response_format: { type: "json_object" } }),
  });
}

export async function preguntarIA(mensajes) {
  const a = await getAjustes();
  const clave = (a.groq_api_key || "").trim();
  if (!clave) throw new Error("Falta la clave de Groq: cargala en Ajustes");

  const modelos = [...new Set([a.groq_model, ...MODELOS_RESPALDO].filter(Boolean))];
  let ultimoError = "";
  for (const modelo of modelos) {
    const r = await llamar(clave, modelo, mensajes);
    if (r.ok) {
      const data = await r.json();
      const texto = data.choices?.[0]?.message?.content || "{}";
      try { return JSON.parse(texto); } catch { return { respuesta: texto }; }
    }
    ultimoError = `Groq respondió ${r.status} con ${modelo}: ${(await r.text()).slice(0, 200)}`;
    // Modelo dado de baja o sin acceso: probamos el siguiente. Otros errores (clave mala, límite) cortan acá.
    if (![400, 404].includes(r.status) || !/model/i.test(ultimoError)) break;
    console.error(ultimoError, "→ probando otro modelo");
  }
  throw new Error(ultimoError);
}
