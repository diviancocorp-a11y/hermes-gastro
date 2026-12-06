import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import _PlantillaCiudadanos from '../catalog-pro/plantillas/ciudadanos/PlantillaCiudadanos';

vi.mock('../lib/tenantHead', () => ({ applyTenantHead: vi.fn() }));

beforeEach(() => {
  window.matchMedia = vi.fn(() => ({ matches: false }));
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('landing Ciudadanos del Mundo', () => {
  it('presenta la fundacion con un unico h1 y distingue proyectos de ideas', () => {
    const { container } = render(<_PlantillaCiudadanos />);
    expect(container.firstChild).toHaveClass('cp-root', 'plantilla-ciudadanos');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Un mundo que se encuentra');
    expect(screen.getByText(/Proyecto en desarrollo/)).toBeInTheDocument();
    expect(screen.getByText(/Propuestas en desarrollo/)).toBeInTheDocument();
    expect(screen.getByText(/no tienen fechas de apertura/)).toBeInTheDocument();
    expect(screen.queryByText(/22944|032764|Cultural Ciudadanos/)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /donar/i })).not.toBeInTheDocument();
  });

  it('abre la carta completa despues de la obra y devuelve el foco al cerrarla', () => {
    render(<_PlantillaCiudadanos />);
    const abrir = screen.getByRole('button', { name: 'Leer la intención artística' });
    const carta = document.querySelector('dialog[aria-labelledby="cdm-carta-titulo"]');
    // jsdom no implementa los metodos del dialog nativo.
    carta.showModal = vi.fn(() => carta.setAttribute('open', ''));
    carta.close = vi.fn(() => {
      carta.removeAttribute('open');
      fireEvent(carta, new Event('close'));
    });
    abrir.focus();
    fireEvent.click(abrir);
    expect(carta.showModal).toHaveBeenCalledOnce();
    expect(screen.getByRole('dialog', { name: 'Libertad y Paz' })).toBeVisible();
    expect(carta.querySelectorAll('.cdm-carta__texto p')).toHaveLength(6);
    expect(within(carta).getByText(/Hay momentos en la vida de una creadora/)).toBeInTheDocument();
    expect(within(carta).queryByText(/Maduro/)).not.toBeInTheDocument();
    fireEvent(carta, new Event('cancel', { cancelable: true }));
    expect(carta.close).toHaveBeenCalledOnce();
    expect(carta).not.toHaveAttribute('open');
    expect(abrir).toHaveFocus();
    expect(screen.queryByRole('button', { name: /Vista frontal|Vista nocturna|Vista posterior/ })).not.toBeInTheDocument();
    const nota = document.querySelector('.cdm-proyecto__nota');
    const foto = document.querySelector('.cdm-proceso');
    expect(document.querySelector('.cdm-proyecto__estudio').compareDocumentPosition(nota)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(nota.compareDocumentPosition(foto)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(foto.compareDocumentPosition(document.querySelector('.cdm-simbolos'))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('ofrece un apartado de aportes sin procesar pagos', () => {
    render(<_PlantillaCiudadanos />);
    fireEvent.click(screen.getByRole('button', { name: /^Quiero aportar Acompañar/ }));
    expect(screen.getByText(/Este formulario no realiza pagos/)).toBeInTheDocument();
    expect(screen.getByLabelText('La obra Libertad y Paz')).toBeChecked();
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeInTheDocument();
    history.replaceState(null, '', '/');
  });

  it('cierra el menu con Escape y devuelve el foco al control', () => {
    render(<_PlantillaCiudadanos />);
    const boton = screen.getByRole('button', { name: 'Menú' });
    fireEvent.click(boton);
    expect(boton).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(boton).toHaveAttribute('aria-expanded', 'false');
    expect(boton).toHaveFocus();
  });

  it('actualiza el progreso de lectura sin estado React y limpia el frame pendiente', () => {
    const frames = new Map();
    let siguienteFrame = 0;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      siguienteFrame += 1;
      frames.set(siguienteFrame, callback);
      return siguienteFrame;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => { frames.delete(id); });
    const ejecutarFrames = () => {
      const pendientes = [...frames.values()];
      frames.clear();
      pendientes.forEach((callback) => callback(0));
    };
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(2000);
    vi.stubGlobal('innerHeight', 1000);
    vi.stubGlobal('scrollY', 0);
    const { container, unmount } = render(<_PlantillaCiudadanos />);
    const pagina = container.firstChild;
    ejecutarFrames();
    expect(pagina.style.getPropertyValue('--cdm-reading-progress')).toBe('0');
    vi.stubGlobal('scrollY', 500);
    fireEvent.scroll(window);
    ejecutarFrames();
    expect(pagina.style.getPropertyValue('--cdm-reading-progress')).toBe('0.5');
    vi.stubGlobal('scrollY', 1000);
    fireEvent.scroll(window);
    ejecutarFrames();
    expect(pagina.style.getPropertyValue('--cdm-reading-progress')).toBe('1');
    expect(container.querySelector('.cdm-lectura')).toHaveAttribute('aria-hidden', 'true');
    fireEvent.resize(window);
    expect(frames.size).toBeGreaterThan(0);
    unmount();
    expect(frames.size).toBe(0);
    vi.unstubAllGlobals();
  });

  it('expone contactos y creditos sin inventar redes o sedes', () => {
    render(<_PlantillaCiudadanos />);
    const contacto = within(document.querySelector('.cdm-footer__burbujas'));
    expect(contacto.getByRole('link', { name: 'Escribir por correo electrónico' })).toHaveAttribute('href', 'mailto:f.ciudadmundo@gmail.com');
    expect(contacto.getByRole('link', { name: /Conversar por WhatsApp/ })).toHaveAttribute('href', 'https://wa.me/584143001727');
    expect(screen.getByText(/RIF J-31038798-2/)).toBeInTheDocument();
    const creditos = document.querySelector('.cdm-footer__modal');
    creditos.showModal = () => creditos.setAttribute('open', '');
    fireEvent.click(screen.getByRole('link', { name: 'Créditos de imágenes' }));
    const dialogo = screen.getByRole('dialog', { name: 'Créditos de imágenes' });
    expect(dialogo).toHaveTextContent(/Paisajes de contexto; no representan actividades/);
    history.replaceState(null, '', '/');
  });
});
