import { readFileSync, writeFileSync } from 'node:fs';
import { PREGUNTAS_DICO } from '../src/lib/preguntasPlataforma.js';
import { PLANES_COMERCIALES } from '../src/lib/planesPlataforma.js';

// Supabase empaqueta solo el directorio de la función.
const destino = new URL('../platform/functions/consulta-dico/conocimiento.ts', import.meta.url);
const ficha = [
  'Planes en pesos argentinos, por local, sin IVA. anualPorMes es el equivalente mensual con pago anual, null si no está disponible.',
  ...PLANES_COMERCIALES.map(({ nombre, mensual, anualPorMes, incluye }) =>
    JSON.stringify({ nombre, mensual, anualPorMes, incluye })),
  ...PREGUNTAS_DICO.map(p => p.pregunta + ' ' + p.respuesta),
].join('\n');
const tarifas = PLANES_COMERCIALES.map(({ nombre, mensual, anualPorMes }) => ({ nombre, mensual, anualPorMes }));
const contenido = '// Generado con node scripts/conocimiento-dico.mjs\nexport const conocimiento = ' + JSON.stringify(ficha) +
  ';\nexport const tarifas = ' + JSON.stringify(tarifas) + ';\n';
if (process.argv.includes('--check')) {
  if (readFileSync(destino, 'utf8').replaceAll('\r\n', '\n') !== contenido) {
    throw new Error('Actualizá la guía con node scripts/conocimiento-dico.mjs y desplegá consulta-dico.');
  }
} else writeFileSync(destino, contenido);
