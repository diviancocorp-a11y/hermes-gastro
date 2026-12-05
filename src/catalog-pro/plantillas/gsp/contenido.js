// src/catalog-pro/plantillas/gsp/contenido.js
// Contenido de la web de GSP Tecnole (plantilla exclusiva `gsp`, tenant gsptecnole).
// Sale del brief de Divianco y de la presentacion de la Fausto Valve del cliente.
// Es DATO, no UI: los componentes leen de aca y no escriben textos propios.
//
// Decisiones sobre las dudas abiertas del brief (3/dic/2026):
// - Gravedad API: la presentacion dice ">25" y ">=18" en la misma lamina. No se
//   publica hasta que GSP confirme (no esta en la lista de requisitos del brief).
// - Nombre del pozo: B37-1 o BE37-1. No se nombra: "pozo en yacimiento maduro".
// - Linea de salud y seguridad laboral (Instagram): fuera hasta que GSP confirme.
// - Proveedores (Parveen / ACT): no se nombran. Precios y orden de compra: nunca.
// - Contacto: sale de la ultima lamina de la presentacion. A CONFIRMAR antes de
//   publicar (ver PENDIENTES_DE_CONFIRMAR).
// - Las descripciones de servicio son texto propuesto por Divianco: GSP las
//   tiene que revisar. Solo dicen que es el servicio, sin cifras ni promesas.

export const EMPRESA = {
  nombre: "GSP Tecnole",
  razonSocial: "GSP TECNOLE, C.A.",
  rif: "J-31339188-3",
  rubro: "Levantamiento artificial y producción de pozos",
  experiencia: "Más de 20 años de experiencia",
  bajada:
    "Servicios y tecnología para levantamiento artificial y producción de pozos petroleros en Venezuela.",
  presentacion: "Desde Anaco, Venezuela, GSP Tecnole combina servicios de campo, suministro de equipos y desarrollo de tecnología para producción petrolera.",
  instagram: "gsp_tecnole",
};

export const SERVICIOS = [
  {
    slug: "reparacion-de-cabillas",
    titulo: "Reparación de cabillas de succión",
    resumen: "Recuperamos cabillas de succión para que vuelvan a operar en el pozo.",
    detalle: [
      "Reparación de cabillas de succión de sistemas de bombeo, para devolverlas a operación y evitar reemplazos innecesarios.",
      "Coordinamos la evaluación de las piezas y la entrega según el plan de trabajo de la operadora.",
    ],
    imagen: "campo-maniobra",
  },
  {
    slug: "sensores-de-fondo",
    titulo: "Suministro de sensores de fondo",
    resumen: "Sensores para conocer lo que pasa dentro del pozo.",
    detalle: [
      "Suministro de sensores de fondo para el monitoreo de las condiciones del pozo.",
      "Acompañamos la selección del sensor según el método de producción y las condiciones del pozo.",
    ],
    imagen: "campo-manometro",
  },
  {
    slug: "separador-de-gas-dinamico",
    titulo: "Separador de gas dinámico",
    resumen: "Separación del gas antes de la bomba para cuidar su eficiencia.",
    detalle: [
      "Separador de gas dinámico para retirar el gas libre antes de la entrada de la bomba de fondo.",
      "Menos gas en la bomba significa una operación más estable del sistema de levantamiento.",
    ],
    imagen: "campo-linea",
  },
  {
    slug: "instalacion-de-bomba-bcp",
    titulo: "Instalación de bomba BCP",
    resumen: "Instalación de bombas de cavidad progresiva (BCP).",
    detalle: [
      "Instalación de sistemas de bombeo de cavidad progresiva (BCP) en el pozo.",
      "Planificamos la instalación con la operadora para reducir el tiempo de pozo parado.",
    ],
    imagen: "campo-cabezal",
  },
  {
    slug: "mandriles-y-valvulas-de-gas-lift",
    titulo: "Suministro de mandriles y válvulas de gas lift",
    resumen: "Mandriles y válvulas para levantamiento artificial por gas.",
    detalle: [
      "Suministro de mandriles y válvulas de gas lift para pozos con levantamiento artificial por gas.",
      "Válvulas de 1\" en acero inoxidable 316L, fabricadas según API 19G2, con latch BK-2 según API 19G3.",
    ],
    imagen: "campo-carta",
  },
];

export const FAUSTO = {
  nombre: "Fausto Valve",
  titular: "Recuperación de producción en pozos maduros",
  bajada: "Tecnología insignia de GSP Tecnole, de desarrollo propio y patentada, para optimizar la producción intermitente.",
  queEs:
    "Mecanismo patentado que optimiza la producción en pozos que ya no son económicamente rentables en yacimientos maduros. Abre y cierra el pozo de forma autónoma (producción intermitente) según la presión de línea y la presión de cabezal.",
  comoFunciona: [
    { titulo: "Dos sensores de presión", texto: "Controlan la apertura y el cierre alterno de la producción del pozo." },
    { titulo: "Abre con alta presión", texto: "Cuando el pozo acumuló presión suficiente para llevar el tapón de fluido a superficie, el sensor de alta presión lo abre." },
    { titulo: "Cierra con baja presión", texto: "Una vez producido el tapón de líquido, el sensor de baja presión lo cierra y el pozo restaura presión." },
    { titulo: "El ciclo se repite", texto: "Sin intervención: el pozo produce por ciclos según su propia presión." },
  ],
  ventajas: [
    "Instalación en superficie",
    "Rápida instalación con mínimo recurso humano",
    "Sin alimentación eléctrica ni control en superficie",
    "Resistente: acero AISI 304/316",
    "Se puede reinstalar en otros pozos",
  ],
  candidatos: [
    "Pozos que acumulan presión en cabezal",
    "Pozos con obstrucción en tubería",
    "Pozos intermitentes",
    "Pozos comunicados",
    "Producción de gas con ahogamiento por líquido",
  ],
  resultado: {
    titulo: "Caso de campo",
    lugar: "Venezuela",
    destacados: [
      { valor: "+20", unidad: "BPD", texto: "Petróleo · promedio" },
      { valor: "+358", unidad: "MPCD", texto: "Gas · promedio" },
    ],
    acumulado: { meses: 8, petroleo: "4.060 BP", gas: "85.740 MPC" },
    // Historial mensual de la presentacion (meses 1 y 2: antes de la instalacion).
    mensual: [
      { mes: 1, bpd: 0, mpc: 0 },
      { mes: 2, bpd: 0, mpc: 0 },
      { mes: 3, bpd: 30, mpc: 410 },
      { mes: 4, bpd: 20, mpc: 313 },
      { mes: 5, bpd: 22, mpc: 364 },
      { mes: 6, bpd: 19, mpc: 352 },
      { mes: 7, bpd: 14, mpc: 364 },
      { mes: 8, bpd: 17, mpc: 377 },
    ],
  },
  requisitos: {
    valores: [
      { etiqueta: "Presión mínima de cabezal", valor: "300 psi" },
      { etiqueta: "Profundidad mínima", valor: "5.000 ft" },
    ],
    campo: [
      "Caja de choque",
      "Punto de conexión para manómetro en cabezal y línea de producción",
      "Facilidades de prueba y medición",
    ],
  },
  despliegue: [
    "Levantamiento técnico",
    "Simulación",
    "Pre comisionado",
    "Simulación final",
    "Instalación",
    "Seguimiento mensual",
  ],
  seguimiento: {
    titulo: "Seguimiento mensual",
    frecuencia: "Mensual",
    pasos: [
      { titulo: "Revisión", texto: "Revisión mensual del funcionamiento de la Fausto Valve." },
      { titulo: "Recalibración", texto: "Reajuste de los parámetros de operación cuando hace falta, para mantener el mayor caudal." },
      { titulo: "Reporte", texto: "Reporte con los parámetros de operación y los ciclos diarios de la válvula." },
    ],
    campo: "Gracias a la autonomía del sistema, la presencia en campo es de un día al mes.",
  },
};

export const EQUIPO = [
  {
    nombre: "Ing. Johnny Patete",
    cargo: "Presidente",
    texto: "Dirige GSP Tecnole.",
    foto: "retrato-patete",
  },
  {
    nombre: "Jean Faustinelli",
    cargo: "Mgtr. Ingeniero en Petróleo",
    texto: "Especialista en métodos de producción y en levantamiento artificial por gas lift. Precursor de la tecnología Fausto Valve.",
    foto: "retrato-faustinelli",
  },
];

// A CONFIRMAR con GSP antes de publicar (salen de la presentacion de la Fausto Valve).
export const CONTACTO = {
  whatsapp: "584146347345",
  whatsappVisible: "+58 414 634 73 45",
  telefono: "+58 282 425 69 90",
  email: "admigsp70@gmail.com",
  direccion: "Calle Los Cedros, Edf. GSP, piso 1, oficina 92-4, sector El Paraíso, Anaco, estado Anzoátegui, Venezuela",
  horario: null,
};

export const PENDIENTES_DE_CONFIRMAR = [
  "Datos de contacto (WhatsApp, teléfono, email, dirección) y horario",
  "Textos de los cinco servicios",
  "Gravedad API mínima (>25° o ≥18°)",
  "Nombre del pozo del resultado (B37-1 o BE37-1)",
  "Si la web incluye la línea de salud y seguridad laboral",
  "Fotos del equipo",
];
