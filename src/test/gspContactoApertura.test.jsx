import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import _GspContacto from "../catalog-pro/plantillas/gsp/GspContacto";

const animateOriginal = Object.getOwnPropertyDescriptor(Element.prototype, "animate");
let top;
let cuadros;
let animaciones;
let reducido;
const avanzar = () => act(() => { const pendientes = cuadros.splice(0); pendientes.forEach((callback) => callback()); });
const desplazar = (posicion) => { top = posicion; fireEvent.scroll(window); avanzar(); };
const pintar = (props = {}) => render(<_GspContacto numero="584121234567" revelar {...props} />);

beforeEach(() => {
  top = 700;
  cuadros = [];
  animaciones = [];
  reducido = false;
  window.history.replaceState({}, "", "/");
  vi.stubGlobal("innerHeight", 1000);
  vi.stubGlobal("requestAnimationFrame", (callback) => { cuadros.push(callback); return cuadros.length; });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: reducido, addEventListener() {}, removeEventListener() {} }));
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function () {
    return { top: this.id === "contacto" ? top : 0, height: this.classList.contains("gsp-contacto__apertura") ? 700 : 0 };
  });
  Object.defineProperty(Element.prototype, "animate", { configurable: true, value: undefined });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  if (animateOriginal) Object.defineProperty(Element.prototype, "animate", animateOriginal);
  else delete Element.prototype.animate;
});

const habilitarAnimacion = () => {
  Object.defineProperty(Element.prototype, "animate", { configurable: true, value: vi.fn((fotogramas) => {
    const animacion = { fotogramas, currentTime: 0, pause: vi.fn(), cancel: vi.fn() };
    animaciones.push(animacion);
    return animacion;
  }) });
};

describe("apertura del contacto al desplazarse", () => {
  it("no reserva altura antes del centro y revierte la separación al subir", () => {
    habilitarAnimacion();
    pintar();
    const altura = animaciones[0];
    expect(altura.fotogramas).toEqual([{ height: "0px" }, { height: "700px" }]);
    expect(altura.currentTime).toBe(0);
    desplazar(345);
    expect(altura.currentTime).toBe(500);
    desplazar(170);
    expect(altura.currentTime).toBe(1000);
    desplazar(345);
    expect(altura.currentTime).toBe(500);
    desplazar(700);
    expect(altura.currentTime).toBe(0);
  });

  it("abre por ancla y vuelve a cerrar al alejarse hacia arriba", () => {
    habilitarAnimacion();
    window.history.replaceState({}, "", "/#contacto");
    top = 88;
    pintar();
    expect(animaciones[0].currentTime).toBe(1000);
    desplazar(345);
    expect(animaciones[0].currentTime).toBe(500);
  });

  it("mantiene el formulario visible durante la interacción de teclado", () => {
    habilitarAnimacion();
    pintar();
    fireEvent.focus(screen.getByRole("button", { name: "Cotizar un servicio" }));
    expect(animaciones[0].currentTime).toBe(1000);
    desplazar(345);
    expect(animaciones[0].currentTime).toBe(1000);
  });

  it("deja el contenido natural con movimiento reducido o sin las APIs de animación", () => {
    reducido = true;
    habilitarAnimacion();
    const vista = pintar();
    expect(animaciones).toHaveLength(0);
    expect(document.getElementById("contacto").hasAttribute("data-apertura")).toBe(false);
    vista.unmount();
    reducido = false;
    vi.stubGlobal("ResizeObserver", undefined);
    pintar();
    expect(animaciones).toHaveLength(0);
  });
});
