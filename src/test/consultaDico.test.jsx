// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import ConsultaDico from '../components/landing/ConsultaDico';
import { WHATSAPP_URL } from '../lib/contactoPlataforma';
import { PREGUNTAS_DICO } from '../lib/preguntasPlataforma';

afterEach(cleanup);

function abrirConsulta() {
  const onClose = vi.fn();
  const onDiagnostico = vi.fn();
  render(<ConsultaDico onClose={onClose} onDiagnostico={onDiagnostico} />);
  return { dialogo: within(screen.getByRole('dialog', { name: 'Preguntale a Dico' })), onClose, onDiagnostico };
}

function preguntar(dialogo, texto) {
  fireEvent.change(dialogo.getByRole('textbox', { name: 'Tu pregunta' }), { target: { value: texto } });
  fireEvent.click(dialogo.getByRole('button', { name: 'Enviar pregunta' }));
}

it('contesta las preguntas sugeridas con respuestas publicadas', () => {
  const { dialogo } = abrirConsulta();
  const sugerida = PREGUNTAS_DICO.find(({ id }) => id === 'precio');
  fireEvent.click(dialogo.getByRole('button', { name: sugerida.pregunta }));
  expect(dialogo.getByText(sugerida.respuesta)).toBeVisible();
});

it('encuentra una respuesta publicada a partir de una consulta escrita', () => {
  const { dialogo } = abrirConsulta();
  preguntar(dialogo, '¿Hay modo offline?');
  expect(dialogo.getByText('¿Hay modo offline?')).toBeVisible();
  expect(dialogo.getByText(PREGUNTAS_DICO.find(({ id }) => id === 'internet').respuesta)).toBeVisible();
});

it('deriva a WhatsApp si la consulta no coincide con las respuestas publicadas', () => {
  const { dialogo } = abrirConsulta();
  preguntar(dialogo, 'astronomía satélites');
  expect(dialogo.getByText('astronomía satélites')).toBeVisible();
  expect(dialogo.getByRole('link', { name: /Hablar por WhatsApp/ })).toHaveAttribute('href', WHATSAPP_URL);
  PREGUNTAS_DICO.forEach(({ respuesta }) => {
    expect(dialogo.queryByText(respuesta)).toBeNull();
  });
});

it('delega el diagnóstico al flujo de la portada', () => {
  const { dialogo, onDiagnostico } = abrirConsulta();
  fireEvent.click(dialogo.getByRole('button', { name: '¿Cómo empiezo?' }));
  fireEvent.click(dialogo.getByRole('button', { name: 'Empezar mi diagnóstico' }));
  expect(onDiagnostico).toHaveBeenCalledTimes(1);
});

it('permite cerrar la consulta con Escape desde el campo de preguntas', () => {
  const { dialogo, onClose } = abrirConsulta();
  fireEvent.keyDown(dialogo.getByRole('textbox', { name: 'Tu pregunta' }), { key: 'Escape' });
  expect(onClose).toHaveBeenCalledTimes(1);
});
