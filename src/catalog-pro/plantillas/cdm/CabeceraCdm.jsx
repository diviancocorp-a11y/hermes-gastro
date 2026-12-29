import { LOGO_CDM, LOGO_CDM_SOLO } from './identidad';

/** Barra negra de CDM. En telefono el logo va sin la burbuja TV. */
export default function CabeceraCdm({ inicio = '/', children }) {
  return (
    <header className="cdm-streaming__header">
      <a href={inicio} className="cdm-streaming__home" aria-label="CDM TV, inicio">
        <picture>
          <source media="(max-width: 760px)" srcSet={LOGO_CDM_SOLO} width="852" height="296" />
          <img src={LOGO_CDM} alt="CDM TV" width="938" height="349" />
        </picture>
      </a>
      {children}
    </header>
  );
}
