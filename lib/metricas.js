// Calcula KPIs, gráficos y actividad a partir de la lista de eventos guardados.

const pesos = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
const numero = new Intl.NumberFormat("es-AR");

export function formatear(valor, formato) {
  if (formato === "pesos") return pesos.format(valor || 0);
  return numero.format(valor || 0);
}

// Fecha que cuenta para el KPI: la del turno/visita si existe, si no la de creación.
export function fechaDe(e) {
  return new Date(e.fecha || e.created_at);
}

function inicioDelDia(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function rango(periodo) {
  const hoy = inicioDelDia(new Date());
  if (periodo === "hoy") {
    const fin = new Date(hoy); fin.setDate(fin.getDate() + 1);
    return [hoy, fin];
  }
  if (periodo === "semana") {
    // Semana calendario: de lunes a domingo
    const ini = new Date(hoy);
    const dia = (ini.getDay() + 6) % 7; // lunes = 0
    ini.setDate(ini.getDate() - dia);
    const fin = new Date(ini); fin.setDate(fin.getDate() + 7);
    return [ini, fin];
  }
  if (periodo === "mes") {
    // Últimos 30 días (incluye turnos ya agendados para los próximos días)
    const ini = new Date(hoy); ini.setDate(ini.getDate() - 29);
    const fin = new Date(hoy); fin.setDate(fin.getDate() + 8);
    return [ini, fin];
  }
  return [null, null]; // total
}

function coincideTipo(e, tipo) {
  if (!tipo) return true;
  return Array.isArray(tipo) ? tipo.includes(e.tipo) : e.tipo === tipo;
}

export function filtrar(eventos, { tipo, filtro, periodo } = {}) {
  const [ini, fin] = rango(periodo);
  return eventos.filter((e) => {
    if (!coincideTipo(e, tipo)) return false;
    if (filtro) {
      for (const [campo, valor] of Object.entries(filtro)) {
        if (e[campo] !== valor) return false;
      }
    }
    if (ini) {
      const f = fechaDe(e);
      if (f < ini || f >= fin) return false;
    }
    return true;
  });
}

function contarPor(eventos, campo) {
  const mapa = {};
  for (const e of eventos) {
    const v = e[campo];
    if (v === null || v === undefined || v === "") continue;
    mapa[v] = (mapa[v] || 0) + 1;
  }
  return Object.entries(mapa).sort((a, b) => b[1] - a[1]);
}

// Devuelve { valor, detalle } listo para mostrar en la tarjeta
export function calcularKpi(kpi, eventos) {
  const lista = filtrar(eventos, kpi);
  const nombrePeriodo = { hoy: "hoy", semana: "esta semana", mes: "últimos 30 días", total: "en total" }[kpi.periodo || "total"];

  switch (kpi.calculo) {
    case "sumar": {
      const total = lista.reduce((acc, e) => acc + (Number(e[kpi.campo]) || 0), 0);
      return { valor: formatear(total, kpi.formato), detalle: `${lista.length} registros ${nombrePeriodo}` };
    }
    case "top": {
      const ranking = contarPor(lista, kpi.campo);
      if (!ranking.length) return { valor: "—", detalle: `Sin datos ${nombrePeriodo}` };
      const [nombre, cant] = ranking[0];
      return { valor: nombre, detalle: `${cant} ${kpi.unidad || "veces"} ${nombrePeriodo}`, esTexto: true };
    }
    case "unicos": {
      const set = new Set(lista.map((e) => e[kpi.campo]).filter(Boolean));
      return { valor: formatear(set.size), detalle: nombrePeriodo };
    }
    case "contar":
    default:
      return { valor: formatear(lista.length, kpi.formato), detalle: nombrePeriodo };
  }
}

const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

export function datosGrafico(grafico, eventos) {
  const base = filtrar(eventos, { tipo: grafico.tipo_evento, filtro: grafico.filtro });
  const sumar = grafico.valor === "monto";

  if (grafico.agrupar === "dia") {
    const n = grafico.dias || 7;
    const hoy = inicioDelDia(new Date());
    const filas = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(hoy); d.setDate(d.getDate() - i);
      filas.push({ clave: d.toDateString(), nombre: `${DIAS[d.getDay()]} ${d.getDate()}`, valor: 0 });
    }
    const indice = Object.fromEntries(filas.map((f, i) => [f.clave, i]));
    for (const e of base) {
      const k = inicioDelDia(fechaDe(e)).toDateString();
      if (k in indice) filas[indice[k]].valor += sumar ? Number(e.monto) || 0 : 1;
    }
    return filas;
  }

  // Agrupar por un campo (servicio, profesional, etc.)
  const lista = filtrar(base, { periodo: grafico.periodo });
  return contarPor(lista, grafico.agrupar)
    .slice(0, grafico.maximo || 6)
    .map(([nombre, valor]) => ({ nombre, valor }));
}

export function actividadReciente(actividad, eventos) {
  return eventos
    .filter((e) => coincideTipo(e, actividad.tipos))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, actividad.cantidad || 8);
}

export function haceCuanto(fecha) {
  const seg = Math.max(0, (Date.now() - new Date(fecha).getTime()) / 1000);
  if (seg < 60) return "recién";
  if (seg < 3600) return `hace ${Math.floor(seg / 60)} min`;
  if (seg < 86400) return `hace ${Math.floor(seg / 3600)} h`;
  const d = Math.floor(seg / 86400);
  return d === 1 ? "ayer" : `hace ${d} días`;
}
