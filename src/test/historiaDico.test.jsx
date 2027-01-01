// @vitest-environment jsdom
import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { createElement } from 'react';
import HistoriaDico from '../components/landing/HistoriaDico';

afterEach(() => {
  cleanup();
  window.history.replaceState(null, '', '/');
});

function portada() {
  const { container, unmount } = render(<>{createElement(HistoriaDico)}<main>Portada</main></>);
  const frame = container.querySelector('iframe');
  const bloqueada = () => document.documentElement.classList.contains('historia-en-curso');
  function avisar(estado, origin = location.origin, source = frame.contentWindow) {
    fireEvent(window, new MessageEvent('message', {
      source, origin, data: { tipo: 'dico:historia', estado },
    }));
  }
  return { container, frame, bloqueada, avisar, unmount };
}

it('solo la escena de esta portada puede liberar el scroll y bloquearlo al repetir', () => {
  const { container, frame, bloqueada, avisar, unmount } = portada();
  const fuera = () => container.querySelector('main').hasAttribute('inert');
  avisar('lista');
  avisar('fin', 'https://otro.example');
  avisar('fin', location.origin, window);
  expect([bloqueada(), fuera()]).toEqual([true, true]);
  avisar('fin');
  expect(container.querySelector('button')).toBeNull();
  expect(container.textContent).toContain('Seguí bajando');
  expect(container.querySelector('iframe')).toBe(frame);
  expect([bloqueada(), fuera()]).toEqual([false, false]);
  avisar('reinicio');
  expect(container.textContent).not.toContain('Seguí bajando');
  expect([bloqueada(), fuera()]).toEqual([true, true]);
  unmount();
  expect(bloqueada()).toBe(false);
});

it('mantiene el cierre montado al navegar entre secciones de la web', () => {
  const { container, frame, bloqueada, avisar } = portada();
  avisar('fin');
  window.history.replaceState(null, '', '/#rubros');
  fireEvent(window, new HashChangeEvent('hashchange'));
  expect(container.querySelector('iframe')).toBe(frame);
  expect(bloqueada()).toBe(false);
});

it.each(['saltar', 'error'])('deja la web disponible al %s', estado => {
  const { container, bloqueada, avisar } = portada();
  if (estado === 'saltar') fireEvent.click(container.querySelector('button'));
  else avisar(estado);
  expect(container.querySelector('iframe')).toBeNull();
  expect(bloqueada()).toBe(false);
});

it('respeta los enlaces directos a secciones', () => {
  window.history.replaceState(null, '', '/#planes');
  const { frame, bloqueada } = portada();
  expect(frame).toBeNull();
  expect(bloqueada()).toBe(false);
});
