// La cancion pesa 4-5 MB: no se baja hasta que el cliente hace un gesto.
import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); localStorage.clear(); });

function audioFalso() {
  const creados = [];
  vi.stubGlobal('Audio', class {
    constructor(src) { this.src = src; this.preload = 'auto'; this.paused = true; this.play = vi.fn(() => Promise.reject(new Error('NotAllowedError'))); creados.push(this); }
    pause() { this.paused = true; }
    load() {}
  });
  return creados;
}

it('no precarga la cancion mientras el navegador bloquea el autoplay, y reintenta con el gesto', async () => {
  const creados = audioFalso();
  const { configureMusic, ensureMusic } = await import('../catalog-pro/catalogMusic');
  configureMusic({ url: 'https://x/musica.mp3' });
  ensureMusic();
  await Promise.resolve();
  expect(creados).toHaveLength(1);
  expect(creados[0].preload).toBe('none');
  window.dispatchEvent(new Event('scroll'));
  expect(creados[0].play).toHaveBeenCalledTimes(2);
});

it('con la musica silenciada por el cliente ni siquiera crea el audio', async () => {
  localStorage.setItem('cp_music', 'off');
  const creados = audioFalso();
  const { ensureMusic } = await import('../catalog-pro/catalogMusic');
  ensureMusic();
  expect(creados).toHaveLength(0);
});
