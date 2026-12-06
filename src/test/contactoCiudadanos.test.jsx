import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import _ContactoCiudadanos from '../catalog-pro/plantillas/ciudadanos/ContactoCiudadanos';
import _FooterCiudadanos from '../catalog-pro/plantillas/ciudadanos/FooterCiudadanos';
import { submitFoundationContact } from '../services/foundationContact';

vi.mock('../services/foundationContact', () => ({ submitFoundationContact: vi.fn() }));
beforeEach(() => { history.replaceState(null, '', '/'); vi.clearAllMocks(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const escribir = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const continuar = () => fireEvent.submit(screen.getByRole('button', { name: 'Continuar' }).closest('form'));
function propuesta() {
  escribir(/Tu propuesta o consulta|Cuéntanos cómo te gustaría aportar/, 'Quisiera conversar con el equipo.'); continuar();
}
function datos() {
  escribir('Nombre completo', 'Ana García'); escribir('Correo electrónico', 'ana@example.org');
  escribir('Número de teléfono con código de país', '+58 414 123 4567'); continuar();
}
function revisar() { propuesta(); datos(); fireEvent.click(screen.getByRole('checkbox')); }

describe('conversaciones de la fundación por etapas', () => {
  it('preserva propuesta y datos al volver y adapta los campos al motivo', () => {
    render(<_ContactoCiudadanos />);
    fireEvent.click(screen.getByRole('button', { name: /^Soy artista/ }));
    escribir('Disciplina artística (opcional)', 'Escultura'); propuesta();
    escribir('Nombre completo', 'Ana García');
    fireEvent.click(screen.getByRole('button', { name: '← Atrás' }));
    expect(screen.getByLabelText('Tu propuesta o consulta')).toHaveValue('Quisiera conversar con el equipo.');
    expect(screen.getByLabelText('Disciplina artística (opcional)')).toHaveValue('Escultura');
    fireEvent.click(screen.getByRole('button', { name: '← Cambiar motivo' }));
    expect(screen.getByRole('heading', { name: '¿Qué te trae por aquí?' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: /^Represento una embajada/ }));
    expect(screen.getByLabelText('País representado (opcional)')).toBeInTheDocument();
    continuar(); expect(screen.getByLabelText('Nombre completo')).toHaveValue('Ana García');
  });
  it('valida cada etapa y Enter no envía antes de revisar ni sin consentimiento', () => {
    render(<_ContactoCiudadanos />); fireEvent.click(screen.getByRole('button', { name: /^Soy artista/ }));
    continuar(); expect(screen.getByLabelText('Tu propuesta o consulta')).toHaveFocus();
    expect(screen.getByLabelText('Tu propuesta o consulta')).toHaveAttribute('aria-describedby', 'cdm-error-message');
    propuesta(); continuar(); expect(screen.getByLabelText('Nombre completo')).toHaveFocus();
    expect(submitFoundationContact).not.toHaveBeenCalled();
    datos(); expect(screen.getByRole('heading', { name: 'Revisar y enviar' })).toHaveFocus();
    expect(submitFoundationContact).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
    expect(screen.getByRole('checkbox')).toHaveFocus();
    expect(submitFoundationContact).not.toHaveBeenCalled();
  });
  it('mantiene el identificador al reintentar y confirma sólo después de la API', async () => {
    submitFoundationContact.mockRejectedValueOnce(new Error('No pudimos confirmar el envío.')).mockResolvedValueOnce({ id: 'recibido' });
    render(<_ContactoCiudadanos />); fireEvent.click(screen.getByRole('button', { name: /^Soy artista/ })); revisar();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
    expect(screen.queryByText(/Recibimos tu solicitud/)).not.toBeInTheDocument();
    await screen.findByRole('alert');
    expect(screen.getByText('Ana García')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar envío' }));
    await screen.findByRole('status');
    const primero = submitFoundationContact.mock.calls[0][0];
    expect(submitFoundationContact.mock.calls[1][0].request_id).toBe(primero.request_id);
    expect(primero).toMatchObject({ category: 'artista', consent: true, website: '' });
    expect(primero).not.toHaveProperty('project');
  });
  it('abre aportes por enlace, permite editar el resumen y conserva el proyecto sin cobro', async () => {
    history.replaceState(null, '', '/#aportes'); submitFoundationContact.mockResolvedValue({ id: 'recibido' });
    render(<_ContactoCiudadanos />);
    expect(screen.getByText(/Este formulario no realiza pagos/)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('La labor de la fundación')); revisar();
    fireEvent.click(screen.getByRole('button', { name: 'Editar propuesta' }));
    expect(screen.getByLabelText('La labor de la fundación')).toBeChecked();
    continuar(); continuar();
    fireEvent.click(screen.getByRole('button', { name: 'Editar datos' }));
    expect(screen.getByLabelText('Correo electrónico')).toHaveValue('ana@example.org'); continuar();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));
    await screen.findByRole('status');
    expect(submitFoundationContact.mock.calls[0][0]).toMatchObject({ category: 'aporte', project: 'fundacion' });
  });
  it('permite consultar privacidad y volver al formulario con los datos y el consentimiento', () => {
    const { container } = render(<><_ContactoCiudadanos /><_FooterCiudadanos /></>);
    const documento = container.querySelector('dialog');
    // jsdom no implementa showModal ni close del dialog nativo.
    documento.showModal = () => documento.setAttribute('open', '');
    documento.close = () => {
      documento.removeAttribute('open');
      fireEvent(documento, new Event('close'));
    };
    fireEvent.click(screen.getByRole('button', { name: /^Soy artista/ })); revisar();
    const privacidad = screen.getByRole('link', { name: 'Información de privacidad' });
    expect(privacidad).toHaveAttribute('href', '#cdm-privacidad');
    fireEvent.click(privacidad);
    expect(window.location.hash).toBe('#cdm-privacidad');
    const modal = screen.getByRole('dialog', { name: 'Privacidad y datos de contacto' });
    expect(modal).toBeVisible();
    fireEvent.click(within(modal).getByRole('button', { name: 'Cerrar documento' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Ana García')).toBeInTheDocument();
    expect(screen.getByRole('checkbox')).toBeChecked();
    expect(submitFoundationContact).not.toHaveBeenCalled();
  });
});
