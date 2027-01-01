import { expect, it } from 'vitest';
import { conocimiento, tarifas } from '../../platform/functions/consulta-dico/conocimiento.ts';
import { PLANES_COMERCIALES } from '../lib/planesPlataforma';
import { PREGUNTAS_DICO } from '../lib/preguntasPlataforma';

it('mantiene el precio publicado en sincronía con la grabación de Pipo en precio.mp3', () => {
  const paris = PLANES_COMERCIALES.find(plan => plan.id === 'digital');
  expect(paris.mensual).toBe(14999);
});

it('mantiene la ficha de la IA en sincronía con la web (node scripts/conocimiento-dico.mjs)', () => {
  expect(tarifas).toEqual(PLANES_COMERCIALES.map(({ nombre, mensual, anualPorMes }) =>
    ({ nombre, mensual, anualPorMes })));
  for (const { pregunta, respuesta } of PREGUNTAS_DICO) {
    expect(conocimiento).toContain(pregunta + ' ' + respuesta);
  }
  for (const plan of PLANES_COMERCIALES) {
    expect(conocimiento).toContain(JSON.stringify(plan.incluye));
  }
});
