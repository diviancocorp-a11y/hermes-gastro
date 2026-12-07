import { describe, expect, it } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { OG_ALTO, OG_ANCHO, OG_TENANTS } from '../lib/ogTenants.js';

// Lo que genera scripts/generar-og-tenants.mjs: existe, mide lo declarado y no es
// tan pesado como para que WhatsApp lo descarte.
const PUBLIC = path.resolve(__dirname, '../../public/brand');

function medidas(buf) {
  if (buf.readUInt32BE(0) === 0x89504e47) return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  let i = 2;
  while (i < buf.length) {
    const marcador = buf[i + 1];
    if (marcador >= 0xc0 && marcador <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marcador)) return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
    i += 2 + buf.readUInt16BE(i + 2);
  }
  throw new Error('sin SOF');
}

describe('tarjetas de vista previa', () => {
  for (const [slug, { archivo, version, alt }] of Object.entries(OG_TENANTS)) {
    it(`${slug}: ${archivo} mide ${OG_ANCHO}x${OG_ALTO} y pesa 300 KB o menos`, () => {
      const ruta = path.join(PUBLIC, 'og', archivo);
      expect(statSync(ruta).size).toBeLessThanOrEqual(300 * 1024);
      expect(medidas(readFileSync(ruta))).toEqual([OG_ANCHO, OG_ALTO]);
      expect(Number.isInteger(version) && version >= 1).toBe(true);
      expect(alt.length).toBeGreaterThan(10);
      expect(archivo).not.toMatch(/\.svg$/);
    });
  }

  it('el icono de GSP existe: SVG y PNG de 512x512', () => {
    expect(readFileSync(path.join(PUBLIC, 'gsp', 'icono.svg'), 'utf8')).toContain('<svg');
    expect(medidas(readFileSync(path.join(PUBLIC, 'gsp', 'icono-512.png')))).toEqual([512, 512]);
  });
});
