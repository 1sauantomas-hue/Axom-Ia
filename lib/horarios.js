// Convierte los horarios tocados en el celular a texto: "Lun a Sáb de 10:00 a 20:00"
export const DIAS_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
export const ORDEN_DIAS = [1, 2, 3, 4, 5, 6, 0]; // la semana arranca el lunes

function textoDias(dias) {
  const orden = ORDEN_DIAS.filter((d) => dias.includes(d));
  if (orden.length === 7) return "Todos los días";
  // Agrupar días seguidos: [1,2,3,4,5] → "Lun a Vie"
  const grupos = [];
  for (const d of orden) {
    const ultimo = grupos[grupos.length - 1];
    const pos = ORDEN_DIAS.indexOf(d);
    if (ultimo && ORDEN_DIAS.indexOf(ultimo[ultimo.length - 1]) === pos - 1) ultimo.push(d);
    else grupos.push([d]);
  }
  const partes = grupos.map((g) => g.length >= 3 ? `${DIAS_CORTOS[g[0]]} a ${DIAS_CORTOS[g[g.length - 1]]}` : g.map((x) => DIAS_CORTOS[x]).join(", "));
  return partes.length > 1 ? partes.slice(0, -1).join(", ") + " y " + partes[partes.length - 1] : partes[0];
}

export function textoHorarios(franjas = []) {
  const validas = franjas.filter((f) => f?.dias?.length && f.desde && f.hasta);
  if (!validas.length) return "";
  return validas.map((f) => `${textoDias(f.dias)} de ${f.desde} a ${f.hasta}`).join(" · ");
}
