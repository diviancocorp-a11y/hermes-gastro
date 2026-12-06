import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import _Escultura3D from '../catalog-pro/plantillas/ciudadanos/escultura3d/Escultura3D';
import { montarEscena } from '../catalog-pro/plantillas/ciudadanos/escultura3d/escena';

vi.mock('../catalog-pro/plantillas/ciudadanos/escultura3d/escena', () => ({ montarEscena: vi.fn() }));

let entrar;
beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback) { entrar = () => callback([{ isIntersecting: true }]); }
    observe() {}
    disconnect() {}
  });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.resetAllMocks(); });

describe('escultura en la página de la fundación', () => {
  it('conserva la esfera de bronce suspendida y la medalla original en el modelo exportado', () => {
    const bytes = readFileSync(resolve('src/catalog-pro/plantillas/ciudadanos/escultura3d/libertad-y-paz.glb'));
    const modelo = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8'));
    const nodos = Object.fromEntries(modelo.nodes.map(nodo => [nodo.name, nodo]));
    expect(nodos.Cuello).toBeUndefined();
    const medalla = modelo.meshes[nodos.Placa.mesh].primitives[0];
    const extremosMedalla = modelo.accessors[medalla.attributes.POSITION];
    expect(extremosMedalla.max[0] - extremosMedalla.min[0]).toBeCloseTo(.86);
    expect(nodos.Placa.scale || [1, 1, 1]).toEqual([1, 1, 1]);
    const esfera = modelo.meshes[nodos.Cabeza.mesh].primitives[0];
    const hombro = modelo.meshes[nodos.TrazoCadena.mesh].primitives[0];
    const bordeInferior = nodos.Cabeza.translation[1] + modelo.accessors[esfera.attributes.POSITION].min[1];
    expect(bordeInferior - modelo.accessors[hombro.attributes.POSITION].max[1]).toBeGreaterThan(.1);
    expect(modelo.materials[esfera.material].emissiveTexture).toBeUndefined();
    const silueta = modelo.meshes[nodos.TrazoOlivo.mesh].primitives[0];
    expect(esfera.material).toBe(silueta.material);
  });
  it('reserva el modelo para cuando es visible y conserva el foco de lectura', async () => {
    const liberar = vi.fn();
    montarEscena.mockImplementation((_canvas, alMostrar) => { alMostrar(); return { liberar }; });
    const vista = render(<><a href="#foto">La obra</a><_Escultura3D /></>);
    const enlace = screen.getByRole('link'); enlace.focus();
    expect(montarEscena).not.toHaveBeenCalled();
    act(entrar);
    await waitFor(() => expect(vista.container.querySelector('canvas')).toHaveAttribute('tabindex', '0'));
    expect(document.activeElement).toBe(enlace);
    expect(screen.queryByRole('button')).toBeNull();
    vista.unmount();
    expect(liberar).toHaveBeenCalledOnce();
  });

  it('sigue mostrando un render al perder WebGL y libera la sesión', async () => {
    const liberar = vi.fn();
    montarEscena.mockImplementation((_canvas, alMostrar) => { alMostrar(); return { liberar }; });
    const vista = render(<_Escultura3D />);
    act(entrar);
    await waitFor(() => expect(vista.container.firstChild).toHaveAttribute('data-estado','listo'));
    act(() => montarEscena.mock.calls[0][2]());
    expect(screen.getByRole('img', { name: /vista frontal/i })).toBeInTheDocument();
    expect(vista.container.querySelector('canvas')).toHaveAttribute('aria-hidden','true');
    expect(liberar).toHaveBeenCalledOnce();
  });
});
