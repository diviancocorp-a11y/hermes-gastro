import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import _TrayectoriaCiudadanos from '../catalog-pro/plantillas/ciudadanos/TrayectoriaCiudadanos';

const ARCHIVO_FACEBOOK = 'https://www.facebook.com/profile.php?id=100063579787226';
const FUENTE_CHINA = 'https://www.facebook.com/permalink.php?story_fbid=pfbid0YagW8sizseAAmw1Gq9L5LedxxtjNUy917HnHGQ5KtetTpcrJqyrYSwPjZYdpvyQAl&id=100063579787226';

afterEach(cleanup);

function abrirHistoria(lugar) {
  const { container } = render(<_TrayectoriaCiudadanos />);
  const dialogo = container.querySelector('dialog');
  // jsdom no implementa los métodos del diálogo nativo.
  dialogo.showModal = () => dialogo.setAttribute('open', '');
  dialogo.close = () => {
    dialogo.removeAttribute('open');
    fireEvent(dialogo, new Event('close'));
  };
  const abrir = screen.getByRole('button', { name: `Leer la historia de ${lugar}` });
  fireEvent.click(abrir);
  const historia = screen.getByRole('dialog', { name: lugar });
  return { abrir, historia };
}

describe('cartas de trayectoria de Ciudadanos del Mundo', () => {
  it('identifica la adaptación del relato de Rosa, enlaza el original y devuelve el foco al cerrar', () => {
    const lugar = 'China, cinco ciudades compartidas';
    const { abrir, historia } = abrirHistoria(lugar);
    const carta = within(historia);
    expect(carta.getByRole('heading', { name: lugar })).toBeVisible();
    expect(carta.getByText('Adaptación editorial del relato de Rosa')).toBeVisible();
    expect(historia).toHaveTextContent('Fecha del relato: 17 de mayo de 2008 · Publicado el 21 de octubre de 2019');
    expect(carta.getByRole('link', { name: 'Consultar la fuente en Facebook' })).toHaveAttribute('href', FUENTE_CHINA);

    const cerrar = carta.getByRole('button', { name: 'Cerrar historia' });
    cerrar.focus();
    fireEvent.click(cerrar);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(abrir).toHaveFocus();
  });

  it.each([
    ['Tailandia', 'Fecha del viaje: Agosto de 2009 · Álbum publicado el 16 de junio de 2011'],
    ['Estambul', 'Fecha del viaje: Septiembre de 2010 · Álbum publicado el 30 de mayo de 2011'],
    ['Egipto', 'Fecha de publicación: 17 de octubre de 2019'],
  ])('identifica la carta de %s como borrador editorial y distingue la fecha disponible', (lugar, fecha) => {
    const { historia } = abrirHistoria(lugar);
    const carta = within(historia);
    expect(carta.getByText('Borrador editorial · pendiente de revisión')).toBeVisible();
    expect(carta.queryByText(/Rosa|testimonio firmado/i)).not.toBeInTheDocument();
    expect(historia).toHaveTextContent(fecha);
    expect(carta.getByRole('link', { name: 'Consultar la fuente en Facebook' })).toHaveAttribute('href', ARCHIVO_FACEBOOK);
  });

  it('ofrece el recorte completo de Rumania en una carta de archivo sin fecha confirmada', () => {
    const { historia } = abrirHistoria('Un encuentro con Rumania');
    const carta = within(historia);
    expect(historia).toHaveTextContent('Archivo sin datar: Fecha no confirmada');
    const recorte = carta.getByRole('img', { name: /Recorte completo del archivo/ });
    const enlace = carta.getByRole('link', { name: 'Abrir el recorte completo' });
    expect(enlace).toHaveAttribute('href', recorte.getAttribute('src'));
    expect(enlace).toHaveAttribute('target', '_blank');
    expect(enlace).toHaveAttribute('rel', expect.stringMatching(/\bnoopener\b/));
  });
});
