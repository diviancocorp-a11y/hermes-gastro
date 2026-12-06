import { useEffect, useState } from 'react';
import logo from './assets/logo-encuentro.png';
import './bienvenida.css';

const CLAVE = 'cdm-bienvenida-v1';
const SALUDOS = [
  ['es', 'Bienvenidos, ciudadanos del mundo'],
  ['en', 'Welcome, citizens of the world'],
  ['fr', 'Bienvenue, citoyens du monde'],
  ['pt', 'Bem-vindos, cidadãos do mundo'],
  ['it', 'Benvenuti, cittadini del mondo'],
  ['de', 'Willkommen, Weltbürger'],
  ['ro', 'Bine ați venit, cetățeni ai lumii'],
  ['ar', 'أهلًا بكم، يا مواطني العالم'],
  ['ja', '世界市民の皆さん、ようこそ'],
];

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
    const timer = window.setTimeout(terminar, 1600);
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
        {SALUDOS.map(([idioma, texto]) => <span key={idioma} lang={idioma} dir={idioma === 'ar' ? 'rtl' : 'ltr'}>{texto}</span>)}
      </div>
      <div className="cdm-bienvenida__centro" aria-hidden="true">
        <img src={logo} alt="" width="1120" height="1404" fetchPriority="high" />
        <span className="cdm-bienvenida__aro" />
      </div>
      <p className="cdm-bienvenida__estado" role="status" lang="es">Bienvenidos, ciudadanos del mundo</p>
    </div>}
  </>;
}
