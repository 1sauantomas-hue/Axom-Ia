// Utilidades de teléfono que se usan en el servidor y en la pantalla
// Número para abrir WhatsApp (wa.me). Celulares argentinos llevan 9; fijos no.
export function numeroWhatsApp(tel) {
  let d = String(tel || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("54")) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  if (d.startsWith("9") && d.length === 11) return "54" + d;                  // ya es celular (9 + área + número)
  if (d.length === 12 && /^(\d{2,4})15/.test(d)) return "549" + d.replace(/^(\d{2,4})15/, "$1"); // 0223 15 xxx
  return "54" + d;
}

