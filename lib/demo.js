// Genera datos de ejemplo para cualquier nicho usando lo que dice nichos.json.
// Se usa cuando todavía no conectaste Supabase (MODO DEMO).

const NOMBRES = ["Juan Pérez", "Sofía Gómez", "Martín López", "Valentina Díaz", "Lucas Fernández",
  "Camila Romero", "Santiago Torres", "Micaela Ruiz", "Federico Álvarez", "Agustina Benítez",
  "Tomás Acosta", "Julieta Medina", "Facundo Herrera", "Rocío Castro", "Nicolás Silva",
  "Brenda Molina", "Gonzalo Ríos", "Antonella Sosa", "Ezequiel Vera", "Florencia Ojeda"];

// Generador "pseudoaleatorio" con semilla: los datos demo son siempre iguales para cada nicho.
function rng(semilla) {
  let s = 0;
  for (const c of semilla) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const TIPOS_SIN_MONTO = ["consulta", "lead", "visita", "reserva"];
const TIPOS_CON_FECHA = ["turno", "visita", "reserva", "reserva_clase"];

export function crearEvento(nicho, r = Math.random, fechaCreacion = new Date()) {
  const elegir = (arr) => arr[Math.floor(r() * arr.length)];
  const registros = nicho.registros?.length ? nicho.registros : ["consulta"];
  // El primer tipo de la lista es el más común
  const tipo = r() < 0.6 ? registros[0] : elegir(registros);
  const servicio = elegir(nicho.servicios || [{ nombre: "Consulta", precio: 0 }]);
  const cliente = elegir(NOMBRES);

  const fecha = new Date(fechaCreacion);
  if (TIPOS_CON_FECHA.includes(tipo)) {
    fecha.setDate(fecha.getDate() + Math.floor(r() * 3));
    fecha.setHours(10 + Math.floor(r() * 10), r() < 0.5 ? 0 : 30, 0, 0);
  }

  return {
    id: `demo-${fechaCreacion.getTime()}-${Math.floor(r() * 1e6)}`,
    nicho: nicho.id,
    tipo,
    cliente,
    telefono: "54911" + String(10000000 + Math.floor(r() * 89999999)),
    servicio: servicio.nombre,
    monto: TIPOS_SIN_MONTO.includes(tipo) ? null : servicio.precio,
    profesional: nicho.profesionales?.length ? elegir(nicho.profesionales) : null,
    estado: tipo === "membresia" ? (r() < 0.8 ? "activa" : "vencida") : tipo === "lead" ? "nuevo" : "confirmado",
    fecha: fecha.toISOString(),
    created_at: fechaCreacion.toISOString(),
  };
}

export function generarDemo(nicho) {
  const r = rng(nicho.id);
  const eventos = [];
  const ahora = new Date();
  for (let dia = 40; dia >= 0; dia--) {
    const cantidad = 3 + Math.floor(r() * 8);
    for (let i = 0; i < cantidad; i++) {
      const creado = new Date(ahora);
      creado.setDate(creado.getDate() - dia);
      creado.setHours(8 + Math.floor(r() * 13), Math.floor(r() * 60), 0, 0);
      if (creado > ahora) creado.setTime(ahora.getTime() - Math.floor(r() * 3600000));
      eventos.push(crearEvento(nicho, r, creado));
    }
  }
  // Algunos pendientes de ejemplo para la sección "Necesitan tu respuesta"
  const hace = (min) => new Date(ahora.getTime() - min * 60000).toISOString();
  eventos.push(
    { id: "demo-p1", nicho: nicho.id, tipo: "precio_a_confirmar", estado: "pendiente", cliente: "Rocío Castro", telefono: "5491134567890",
      servicio: "Algo fuera del catálogo", nota: 'Preguntó: "¿Cuánto sale si somos 3 juntos?"', created_at: hace(12), fecha: hace(12) },
    { id: "demo-p2", nicho: nicho.id, tipo: "humano", estado: "pendiente", cliente: "Gonzalo Ríos", telefono: "5491176543210",
      nota: 'Pidió humano: "Necesito cambiar el día, ¿me llaman?"', created_at: hace(48), fecha: hace(48) },
  );
  return eventos;
}
