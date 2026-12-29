// La ventana de la portada sigue la hora de Margarita.
const ZONA = 'America/Caracas';

/** «8:30 p. m.» en la zona pedida, o en la de quien mira si no se pasa ninguna. */
export function horaLegible(fecha, zona) {
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, ...(zona ? { timeZone: zona } : {}) })
    .format(fecha)
    .replace(/\s?AM/, '\u00a0a.\u00a0m.')
    .replace(/\s?PM/, '\u00a0p.\u00a0m.');
}

export function momentoCdm(fecha = new Date()) {
  const hora = Number(new Intl.DateTimeFormat('en-US', { timeZone: ZONA, hour: 'numeric', hourCycle: 'h23' }).format(fecha));
  const enMargarita = horaLegible(fecha, ZONA);
  const local = horaLegible(fecha);
  return {
    hora,
    luz: hora >= 6 && hora < 17 ? 'dia' : hora >= 17 && hora < 19 ? 'tarde' : 'noche',
    enMargarita,
    local: local === enMargarita ? null : local,
  };
}
