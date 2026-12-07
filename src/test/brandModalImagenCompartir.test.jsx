// Personalizacion: el campo "Imagen al compartir" (settings.og_image_url).
//
// El campo se habia perdido al simplificar BrandModal: la logica seguia ahi
// (handleOgFile) pero ningun input la usaba, asi que api/og nunca recibia una
// imagen elegida por el dueno. Lo que tiene que ser cierto:
//   - el campo se ve y no acepta SVG (WhatsApp no lo muestra y api/og lo descarta);
//   - elegir un archivo llama onSubirImagen(file, 'og') y la URL llega a onSave;
//   - Quitar deja og_image_url en null;
//   - un archivo de mas de 1 MB sube igual, pero el toast avisa.

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import BrandModal from '../components/admin/shared/BrandModal';

const URL_OG = 'https://cdn.test/og-1.jpg';

function montar({ settings = {}, subir = vi.fn().mockResolvedValue(URL_OG) } = {}) {
  const onSave = vi.fn().mockResolvedValue({});
  const showToast = vi.fn();
  render(
    <BrandModal
      open
      asPage
      onClose={() => {}}
      settings={{ biz_name: 'Crazy Miga', ...settings }}
      setSettings={() => {}}
      showToast={showToast}
      onSave={onSave}
      onSubirImagen={subir}
    />
  );
  return { onSave, showToast, subir };
}

const archivo = (nombre, tipo, bytes = 1000) => {
  const f = new File(['x'], nombre, { type: tipo });
  Object.defineProperty(f, 'size', { value: bytes });
  return f;
};

describe('BrandModal · imagen al compartir', () => {
  it('muestra el campo, con su ayuda, y no acepta SVG', () => {
    montar();
    const input = screen.getByLabelText(/imagen al compartir/i);
    expect(input).toBeInTheDocument();
    const accept = input.getAttribute('accept');
    expect(accept).toBe('image/png,image/jpeg,image/webp');
    expect(accept).not.toMatch(/svg/i);
    expect(screen.getByText(/WhatsApp o redes/i)).toBeInTheDocument();
    expect(screen.getByText(/1200 × 630/)).toBeInTheDocument();
    expect(screen.getByText(/se usa la portada o el logo/i)).toBeInTheDocument();
  });

  it('al elegir un archivo lo sube como "og" y la URL queda en lo que se guarda', async () => {
    const { subir, onSave, showToast } = montar();
    const f = archivo('compartir.jpg', 'image/jpeg');
    fireEvent.change(screen.getByLabelText(/imagen al compartir/i), { target: { files: [f] } });
    await waitFor(() => expect(subir).toHaveBeenCalledWith(f, 'og'));
    await waitFor(() => expect(showToast).toHaveBeenCalledWith('Imagen para compartir cargada ✓'));
    await waitFor(() => expect(onSave).toHaveBeenCalled(), { timeout: 3000 });
    expect(onSave.mock.calls.at(-1)[0].og_image_url).toBe(URL_OG);
    expect(screen.getByAltText(/vista previa de la imagen/i)).toHaveAttribute('src', URL_OG);
  });

  it('si el archivo pesa mas de 1 MB sube igual y el toast avisa', async () => {
    const { subir, showToast } = montar();
    const f = archivo('grande.png', 'image/png', 3 * 1024 * 1024);
    fireEvent.change(screen.getByLabelText(/imagen al compartir/i), { target: { files: [f] } });
    await waitFor(() => expect(subir).toHaveBeenCalled());
    await waitFor(() => expect(showToast).toHaveBeenCalled());
    expect(showToast.mock.calls.at(-1)[0]).toMatch(/WhatsApp puede no mostrarla/);
  });

  it('mientras sube, el status anuncia "Subiendo imagen…"', async () => {
    let terminar;
    const subir = vi.fn(() => new Promise((res) => { terminar = res; }));
    montar({ subir });
    expect(screen.getByRole('status').textContent).toBe('');
    fireEvent.change(screen.getByLabelText(/imagen al compartir/i), { target: { files: [archivo('a.png', 'image/png')] } });
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Subiendo imagen…'));
    terminar(URL_OG);
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe(''));
  });

  it('Quitar deja og_image_url en null', async () => {
    const { onSave } = montar({ settings: { og_image_url: URL_OG } });
    fireEvent.click(screen.getByRole('button', { name: /quitar la imagen al compartir/i }));
    await waitFor(() => expect(onSave).toHaveBeenCalled(), { timeout: 3000 });
    expect(onSave.mock.calls.at(-1)[0].og_image_url).toBeNull();
    expect(screen.queryByAltText(/vista previa de la imagen/i)).toBeNull();
  });
});
