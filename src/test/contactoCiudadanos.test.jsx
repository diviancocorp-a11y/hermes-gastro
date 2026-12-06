import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import _ContactoCiudadanos from '../catalog-pro/plantillas/ciudadanos/ContactoCiudadanos';
import _FooterCiudadanos from '../catalog-pro/plantillas/ciudadanos/FooterCiudadanos';
import { submitFoundationContact } from '../services/foundationContact';

vi.mock('../services/foundationContact', () => ({ submitFoundationContact: vi.fn() }));
beforeEach(() => { history.replaceState(null, '', '/'); vi.clearAllMocks(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const escribir = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
function completar() {
  escribir('Nombre completo', 'Ana García'); escribir('Correo electrónico', 'ana@example.org');
  escribir('Número de teléfono con código de país', '+58 414 123 4567');
  escribir(/Tu propuesta o consulta|Cuéntanos cómo te gustaría aportar/, 'Quisiera conversar con el equipo.');
  fireEvent.click(screen.getByRole('checkbox'));
}

describe('conversaciones de la fundación', () => {
  it('preserva los datos al volver y adapta los campos al motivo', () => {
    render(<_ContactoCiudadanos />);
    fireEvent.click(screen.getByRole('button', { name: /^Soy artista/ }));
    escribir('Nombre completo', 'Ana García');
    expect(screen.getByLabelText('Disciplina artística (opcional)')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '← Cambiar motivo' }));
    expect(screen.getByRole('heading', { name: '¿Qué te trae por aquí?' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: /^Represento una embajada/ }));
    expect(screen.getByLabelText('Nombre completo')).toHaveValue('Ana García');
    expect(screen.getByLabelText('País representado (opcional)')).toBeInTheDocument();
    expect(screen.queryByLabelText('Disciplina artística (opcional)')).not.toBeInTheDocument();
  });
  it('no envía datos inválidos y asocia el error al campo', () => {
    render(<_ContactoCiudadanos />); fireEvent.click(screen.getByRole('button', { name: /^Soy artista/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
    expect(submitFoundationContact).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Nombre completo')).toHaveFocus();
    expect(screen.getByLabelText('Nombre completo')).toHaveAttribute('aria-describedby', 'cdm-error-name');
    expect(screen.getByRole('alert')).toHaveTextContent('Revisa los campos');
  });
  it('conserva el identificador al reintentar y confirma sólo después de la API', async () => {
    submitFoundationContact.mockRejectedValueOnce(new Error('No pudimos confirmar el envío.')).mockResolvedValueOnce({ id: 'recibido' });
    render(<_ContactoCiudadanos />); fireEvent.click(screen.getByRole('button', { name: /^Soy artista/ })); completar();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
    expect(screen.queryByText(/Recibimos tu solicitud/)).not.toBeInTheDocument();
    await screen.findByRole('alert');
    expect(screen.getByLabelText('Nombre completo')).toHaveValue('Ana García');
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar envío' }));
    await screen.findByRole('status');
    const primero = submitFoundationContact.mock.calls[0][0];
    expect(submitFoundationContact.mock.calls[1][0].request_id).toBe(primero.request_id);
    expect(primero).toMatchObject({ category: 'artista', consent: true, website: '' });
    expect(primero).not.toHaveProperty('project');
    expect(screen.getByRole('heading', { name: 'Gracias por abrir esta conversación' })).toHaveFocus();
  });
  it('abre aportes por enlace directo y envía el proyecto elegido sin cobro', async () => {
    history.replaceState(null, '', '/#aportes');
    submitFoundationContact.mockResolvedValue({ id: 'recibido' });
    render(<_ContactoCiudadanos />);
    expect(screen.getByText(/Este formulario no realiza pagos/)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('La labor de la fundación')); completar();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
    await waitFor(() => expect(submitFoundationContact).toHaveBeenCalledOnce());
    expect(submitFoundationContact.mock.calls[0][0]).toMatchObject({ category: 'aporte', project: 'fundacion' });
  });
  it('abre privacidad y enfoca su resumen sin borrar el formulario', () => {
    render(<><_ContactoCiudadanos /><_FooterCiudadanos /></>);
    fireEvent.click(screen.getByRole('button', { name: /^Soy artista/ })); escribir('Nombre completo', 'Ana García');
    fireEvent.click(screen.getByRole('link', { name: 'Información de privacidad' }));
    const documento = document.getElementById('cdm-privacidad');
    expect(documento).toHaveAttribute('open'); expect(documento.querySelector('summary')).toHaveFocus();
    expect(screen.getByLabelText('Nombre completo')).toHaveValue('Ana García');
  });
});
