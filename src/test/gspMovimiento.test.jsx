// @vitest-environment jsdom
// Movimiento de la plantilla gsp: el hook arma solo si puede y desarma sin dejar rastro.
import { useRef } from "react";
import { render, cleanup, act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import useMovimientoGsp from "../catalog-pro/plantillas/gsp/useMovimientoGsp";
import { GraficoBarras as _GraficoBarras } from "../catalog-pro/plantillas/gsp/GspPartes";

let observadores;
let reducido;
let oyentesMql;

class FalsoObserver {
  constructor(cb) {
    this.cb = cb;
    this.observados = new Set();
    this.desconectado = false;
    observadores.push(this);
  }
  observe(el) { this.observados.add(el); }
  unobserve(el) { this.observados.delete(el); }
  disconnect() { this.desconectado = true; this.observados.clear(); }
  disparar(el) { this.cb([{ target: el, isIntersecting: true }]); }
}

export function Raiz(props) {
  const ref = useRef(null);
  useMovimientoGsp(ref, props);
  return (
    <div ref={ref} className="plantilla-gsp">
      <h2 className="gsp-fausto__marca" data-testid="arriba">Arriba</h2>
      <section className="gsp-equipo"><h2 className="gsp-h2" data-testid="titulo">Titulo</h2></section>
      <figure className="gsp-grafico" data-testid="grafico" />
    </div>
  );
}

function montar(props) {
  return render(<Raiz {...props} />);
}

beforeEach(() => {
  observadores = [];
  reducido = false;
  oyentesMql = [];
  window.IntersectionObserver = FalsoObserver;
  window.matchMedia = vi.fn(() => ({
    get matches() { return reducido; },
    addEventListener: (_t, fn) => oyentesMql.push(fn),
    removeEventListener: (_t, fn) => { oyentesMql = oyentesMql.filter((f) => f !== fn); },
  }));
  // jsdom mide todo en 0: lo dejamos "arriba" salvo que el test diga otra cosa.
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function medida() {
    const top = this.dataset?.top ? Number(this.dataset.top) : 0;
    return { top, bottom: top + 50, left: 0, right: 10, width: 10, height: 50 };
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  delete window.IntersectionObserver;
});

function debajo(contenedor) {
  contenedor.querySelector('[data-testid="titulo"]').dataset.top = String(window.innerHeight + 400);
  contenedor.querySelector('[data-testid="grafico"]').dataset.top = String(window.innerHeight + 900);
}

describe("useMovimientoGsp", () => {
  it("sin IntersectionObserver no deja atributos", () => {
    delete window.IntersectionObserver;
    const { container } = montar({});
    expect(container.querySelector("[data-movimiento]")).toBeNull();
    expect(container.querySelector("[data-entrada]")).toBeNull();
  });

  it("arma, marca lo que esta debajo del pliegue y pasa a visto al cruzar", () => {
    // los data-top se ponen antes de que corra el efecto: render, marcar y re-armar con clave nueva
    const { container, rerender } = montar({ clave: "a" });
    debajo(container);
    rerender(<Raiz clave="b" />);
    const raiz = container.querySelector(".plantilla-gsp");
    const titulo = container.querySelector('[data-testid="titulo"]');
    expect(raiz.getAttribute("data-movimiento")).toBe("on");
    expect(titulo.getAttribute("data-entrada")).toBe("pendiente");
    expect(titulo.getAttribute("data-entrada-tipo")).toBe("titulo");
    const obs = observadores[observadores.length - 1];
    // el titulo se observa por su contenedor (un objetivo con clip-path no cruza nunca)
    expect(obs.observados.has(titulo.parentElement)).toBe(true);
    act(() => obs.disparar(titulo.parentElement));
    expect(titulo.getAttribute("data-entrada")).toBe("visto");
    expect(obs.observados.has(titulo.parentElement)).toBe(false);
  });

  it("no marca lo que ya esta arriba del pliegue", () => {
    const { container } = montar({});
    expect(container.querySelector('[data-testid="arriba"]').hasAttribute("data-entrada")).toBe(false);
  });

  it("con reduced-motion no arma", () => {
    reducido = true;
    const { container } = montar({});
    expect(container.querySelector("[data-movimiento]")).toBeNull();
  });

  it("si se activa reduced-motion despues, desarma", () => {
    const { container, rerender } = montar({ clave: "a" });
    debajo(container);
    rerender(<Raiz clave="b" />);
    expect(container.querySelector("[data-entrada]")).not.toBeNull();
    reducido = true;
    act(() => oyentesMql.forEach((fn) => fn({ matches: true })));
    expect(container.querySelector("[data-entrada]")).toBeNull();
    expect(container.querySelector("[data-movimiento]")).toBeNull();
  });

  it("con quieto no arma, y al pasar a quieto limpia todo", () => {
    const quieto = montar({ quieto: true });
    expect(quieto.container.querySelector("[data-movimiento]")).toBeNull();
    quieto.unmount();

    const { container, rerender } = montar({ quieto: false, clave: "a" });
    debajo(container);
    rerender(<Raiz quieto={false} clave="b" />);
    expect(container.querySelectorAll("[data-entrada='pendiente']").length).toBeGreaterThan(0);
    rerender(<Raiz quieto clave="b" />);
    expect(container.querySelector("[data-entrada]")).toBeNull();
    expect(container.querySelector("[data-entrada-tipo]")).toBeNull();
    expect(container.querySelector("[data-movimiento]")).toBeNull();
  });

  it("con enIntro no arma, y arma cuando termina", () => {
    const { container, rerender } = montar({ enIntro: true });
    expect(container.querySelector("[data-movimiento]")).toBeNull();
    rerender(<Raiz enIntro={false} />);
    expect(container.querySelector(".plantilla-gsp").getAttribute("data-movimiento")).toBe("on");
  });

  it("al desmontar desconecta el observer", () => {
    const { container, unmount } = montar({ clave: "a" });
    const raiz = container.querySelector(".plantilla-gsp");
    const obs = observadores[observadores.length - 1];
    unmount();
    expect(obs.desconectado).toBe(true);
    expect(raiz.hasAttribute("data-movimiento")).toBe(false);
  });
});

describe("_GraficoBarras: trazo", () => {
  const datos = [0, 0, 40, 80, 120].map((valor, i) => ({ mes: i + 1, valor }));

  it("dibuja una polyline aria-hidden con un punto por dato", () => {
    const { container } = render(
      <_GraficoBarras id="g" titulo="Produccion" unidad="BPD" datos={datos} apagados={2} />,
    );
    const linea = container.querySelector("polyline.gsp-grafico__trazo");
    expect(linea).not.toBeNull();
    expect(linea.getAttribute("aria-hidden")).toBe("true");
    expect(linea.getAttribute("pathLength")).toBe("1");
    expect(linea.getAttribute("points").split(" ")).toHaveLength(datos.length);
  });

  it("el primer punto de un valor 0 es (23, 135) y el desc sigue nombrando el mes 3", () => {
    const { container } = render(
      <_GraficoBarras id="g" titulo="Produccion" unidad="BPD" datos={datos} apagados={2} />,
    );
    expect(container.querySelector("polyline").getAttribute("points").split(" ")[0]).toBe("23,135");
    expect(container.querySelector("desc").textContent).toContain("mes 3, 40");
  });
});
