const MIEMBROS = [
  { nombre: 'Milagros Camacho Camacho', cargo: 'Presidenta · Escultora', iniciales: 'MC' },
  { nombre: 'Tulio Rodríguez', cargo: 'Vicepresidente', iniciales: 'TR' },
  { nombre: 'Ricardo Rodríguez', cargo: 'Asesor tecnológico', iniciales: 'RR' },
];

export default function MiembrosCiudadanos() {
  return <section className="cdm-miembros cdm-section" aria-labelledby="cdm-miembros-titulo">
    <div className="cdm-wrap">
      <h2 id="cdm-miembros-titulo">Quienes hacen posible el <em>encuentro</em></h2>
      <div className="cdm-miembros__perfiles">{MIEMBROS.map((miembro) => <article key={miembro.nombre}>
        <div className="cdm-miembros__avatar" role="img" aria-label={`Fotografía pendiente de ${miembro.nombre}`}><span aria-hidden="true">{miembro.iniciales}</span></div>
        <h3>{miembro.nombre}</h3><p className="cdm-miembros__rol">{miembro.cargo}</p><p className="cdm-nota">Fotografía por incorporar.</p>
      </article>)}</div>
    </div>
  </section>;
}
