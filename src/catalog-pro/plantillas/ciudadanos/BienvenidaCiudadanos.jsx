import { useEffect, useState } from 'react';
import logo from './assets/logo-encuentro-oficial-vertical.svg';
import './bienvenida.css';

const CLAVE = 'cdm-bienvenida-v2';
const SALUDOS = [
  ['es', 'Bienvenidos'],
  ['en', 'Welcome'],
  ['fr', 'Bienvenue'],
  ['pt', 'Bem-vindos'],
  ['it', 'Benvenuti'],
  ['de', 'Willkommen'],
  ['ro', 'Bine ați venit'],
  ['ar', 'أهلًا بكم'],
  ['ja', 'ようこそ'],
];
const FILAS = Array.from({ length: 7 }, (_, fila) =>
  Array.from({ length: 5 }, (_, palabra) => SALUDOS[(fila * 2 + palabra) % SALUDOS.length]));

function necesitaBienvenida() {
  if (typeof window === 'undefined' || window.location.hash || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  try { return window.sessionStorage.getItem(CLAVE) !== '1'; } catch { return true; }
}

export default function BienvenidaCiudadanos({ children }) {
  const [visible, setVisible] = useState(necesitaBienvenida);

  useEffect(() => {
    if (!visible) return undefined;
    try { window.sessionStorage.setItem(CLAVE, '1'); } catch { /* La apertura no depende del almacenamiento. */ }
    const terminar = () => setVisible(false);
    const movimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const cambiarMovimiento = (event) => { if (event.matches) terminar(); };
    const timer = window.setTimeout(terminar, 3000);
    window.addEventListener('hashchange', terminar);
    movimiento?.addEventListener?.('change', cambiarMovimiento);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('hashchange', terminar);
      movimiento?.removeEventListener?.('change', cambiarMovimiento);
    };
  }, [visible]);

  return <>
    <div className="cdm-bienvenida__contenido" inert={visible ? true : undefined}>{children}</div>
    {visible && <div className="cdm-bienvenida">
      <div className="cdm-bienvenida__idiomas" aria-hidden="true">
        {FILAS.map((saludos, fila) => <div className="cdm-bienvenida__fila" key={fila}>
          <div className="cdm-bienvenida__track">
            {[0, 1].map((copia) => <div className="cdm-bienvenida__grupo" key={copia}>
              {saludos.map(([idioma, texto]) => <span key={idioma} lang={idioma} dir={idioma === 'ar' ? 'rtl' : 'ltr'}>{texto}</span>)}
            </div>)}
          </div>
        </div>)}
      </div>
      <div className="cdm-bienvenida__centro" aria-hidden="true">
        <img src={logo} alt="" width="794" height="921" fetchPriority="high" />
        <span className="cdm-bienvenida__aro" />
      </div>
      <p className="cdm-bienvenida__estado" role="status" lang="es">Bienvenidos, ciudadanos del mundo</p>
    </div>}
  </>;
}
