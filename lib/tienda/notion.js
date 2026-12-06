// Espejo de LA OFICINA en Notion (opcional y gratis): una página que se reescribe sola con el estado en vivo.
// Necesita en Ajustes: notion_token (integración interna) y notion_pagina (link o ID de la página compartida con la integración).
import { supabaseAdmin as db } from "@/lib/supabaseAdmin";
import { getAjustes } from "@/lib/ajustes";

const API = "https://api.notion.com/v1";
const SECCIONES = ["⚡ PANEL EN VIVO", "🤖 QUÉ HACEN LOS AGENTES AHORA", "📦 PRODUCTOS", "🎬 CONTENIDO", "💬 CLIENTES", "💰 DINERO", "✅ PARA APROBAR"];

function idPagina(x) {
  const m = String(x || "").replace(/-/g, "").match(/[0-9a-f]{32}(?=[^0-9a-f]*$)/i);
  return m ? m[0] : null;
}

async function llamar(token, ruta, metodo, cuerpo) {
  const r = await fetch(`${API}${ruta}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${token}`, "Notion-Version": "2022-06-28", "Content-Type": "application/json" },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  if (!r.ok) throw new Error(`Notion ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

const texto = (t) => [{ type: "text", text: { content: String(t).slice(0, 1990) } }];

export async function sincronizarNotion(resumen) {
  const a = await getAjustes();
  const pagina = idPagina(a.notion_pagina);
  if (!a.notion_token || !pagina) return false;
  const { data: guardado } = await db.from("ajustes").select("valor").eq("clave", "notion_bloques").maybeSingle();
  let bloques = guardado?.valor ? JSON.parse(guardado.valor) : null;
  if (bloques?.pagina !== pagina) bloques = null;

  if (!bloques) {
    const hijos = [];
    for (const s of SECCIONES) {
      hijos.push({ object: "block", type: "heading_2", heading_2: { rich_text: texto(s) } });
      hijos.push({ object: "block", type: "code", code: { language: "plain text", rich_text: texto("…") } });
    }
    const r = await llamar(a.notion_token, `/blocks/${pagina}/children`, "PATCH", { children: hijos });
    bloques = { pagina, ids: r.results.filter((b) => b.type === "code").map((b) => b.id) };
    await db.from("ajustes").upsert({ clave: "notion_bloques", valor: JSON.stringify(bloques) });
  }
  for (let i = 0; i < SECCIONES.length; i++) {
    await llamar(a.notion_token, `/blocks/${bloques.ids[i]}`, "PATCH", { code: { language: "plain text", rich_text: texto(resumen[i] || "-") } });
  }
  return true;
}
