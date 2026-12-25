import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { comprobar404 } from '../../scripts/deploy-web.mjs';

// vercel.json solo manda a la app las rutas que existen; el resto recibe
// public/404.html con HTTP 404. Una ruta nueva en App.jsx sin su regla daria
// 404 al recargar o al abrir el link: este test lo corta antes.
const leer = (ruta) => readFileSync(resolve(ruta), 'utf8');
const app = leer('src/App.jsx');
const { rewrites } = JSON.parse(leer('vercel.json'));
const reglas = rewrites.filter((r) => r.destination === '/app.html').map((r) => new RegExp(`^${r.source}$`));
const abreLaApp = (ruta) => reglas.some((re) => re.test(ruta));

const legales = JSON.parse(app.match(/RUTAS_LEGALES = (\[[^\]]+\])/)[1].replaceAll("'", '"'));
const rutas = [...[...app.matchAll(/path="([^"]+)"/g)].map((m) => m[1]).filter((r) => r !== '*'), ...legales];

describe('rutas validas y 404', () => {
  it('cada ruta de App.jsx abre la app', () => {
    expect(rutas.length).toBeGreaterThan(18);
    for (const ruta of rutas) expect(abreLaApp(ruta.replace(/:\w+/g, 'abc-123')), ruta).toBe(true);
    expect(abreLaApp('/admin/')).toBe(true);
  });

  it('lo que no existe no abre la app', () => {
    for (const ruta of ['/no-existe-123', '/admin/no-existe', '/adminx', '/order', '/order/1/2', '/pago/otro', '/wp-login.php', '/assets/x.js']) {
      expect(abreLaApp(ruta), ruta).toBe(false);
    }
    expect(leer('public/404.html')).toContain('Parece que te perdiste');
  });

  it('el deploy falla si una ruta inventada no da 404', async () => {
    const pedir = (status, html) => async () => ({ status, text: async () => html });
    await expect(comprobar404({ pedir: pedir(404, 'Parece que te perdiste') })).resolves.toBeUndefined();
    await expect(comprobar404({ pedir: pedir(200, 'el shell de la app') })).rejects.toThrow(/responde 200/);
  });
});
