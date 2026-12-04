// src/catalog-pro/plantillas/gsp/GspContacto.jsx
// Contacto: formulario que arma un texto y abre WhatsApp en pestana nueva.
// No guarda nada ni llama a ninguna base.
import { useEffect, useRef, useState } from "react";
import { CONTACTO, SERVICIOS } from "./contenido";
import { OPCION_FAUSTO, OPCION_OTRO, armarTexto, urlWhatsapp } from "./gspContactoUtil";

export default function GspContacto({ numero, servicioInicial = "", titulo = "Contacto", nivel = 2, servicio, alCambiarServicio }) {
  const [v, setV] = useState({ nombre: "", empresa: "", telefono: "", servicio: servicioInicial, mensaje: "" });
  const servicioElegido = servicio ?? v.servicio;
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState("");
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const cambia = (k) => (e) => {
    setV((a) => ({ ...a, [k]: e.target.value }));
    if (errores[k]) setErrores((a) => ({ ...a, [k]: undefined }));
  };

  const enviar = (e) => {
    const form = e.currentTarget;
    e.preventDefault();
    if (enviando) return;
    const err = {};
    if (!v.nombre.trim()) err.nombre = "Escriba su nombre.";
    if (!v.mensaje.trim()) err.mensaje = "Cuéntenos en qué podemos ayudarle.";
    setErrores(err);
    setAviso("");
    const primero = ["nombre", "mensaje"].find((k) => err[k]);
    if (primero) { form.elements.namedItem(primero)?.focus(); return; }
    setEnviando(true);
    const url = urlWhatsapp(numero, armarTexto({ ...v, servicio: servicioElegido || OPCION_OTRO }));
    window.open(url, "_blank", "noopener,noreferrer");
    setAviso(url);
    timer.current = setTimeout(() => setEnviando(false), 3000);
  };

  const H = `h${nivel}`;
  const mostrar = CONTACTO.horario;
  return (
    <section className="cp-root gsp-contacto" id="contacto" aria-labelledby="contacto-h">
      <div className="gsp-wrap gsp-contacto__grid">
        <div className="gsp-contacto__form">
          <H id="contacto-h" className="gsp-h2" tabIndex={-1}>{titulo}</H>
          <form onSubmit={enviar} noValidate>
            <div className="gsp-campo">
              <label htmlFor="gsp-nombre">Nombre (obligatorio)</label>
              <input
                id="gsp-nombre" name="nombre" type="text" autoComplete="name"
                value={v.nombre} onChange={cambia("nombre")}
                aria-required="true" aria-invalid={errores.nombre ? "true" : "false"}
                aria-describedby={errores.nombre ? "gsp-nombre-e" : undefined}
              />
              {errores.nombre && <p className="gsp-error" id="gsp-nombre-e">{errores.nombre}</p>}
            </div>
            <div className="gsp-campo">
              <label htmlFor="gsp-empresa">Empresa</label>
              <input id="gsp-empresa" name="empresa" type="text" autoComplete="organization" value={v.empresa} onChange={cambia("empresa")} />
            </div>
            <div className="gsp-campo">
              <label htmlFor="gsp-telefono">Teléfono</label>
              <input id="gsp-telefono" name="telefono" type="tel" autoComplete="tel" inputMode="tel" value={v.telefono} onChange={cambia("telefono")} />
            </div>
            <div className="gsp-campo">
              <label htmlFor="gsp-servicio">Servicio de interés</label>
              <select id="gsp-servicio" name="servicio" value={servicioElegido} onChange={alCambiarServicio ? (e) => alCambiarServicio(e.target.value) : cambia("servicio")}>
                <option value="">Seleccione un servicio</option>
                {SERVICIOS.map((s) => <option key={s.slug} value={s.titulo}>{s.titulo}</option>)}
                <option value={OPCION_FAUSTO}>{OPCION_FAUSTO}</option>
                <option value={OPCION_OTRO}>{OPCION_OTRO}</option>
              </select>
            </div>
            <div className="gsp-campo">
              <label htmlFor="gsp-mensaje">Mensaje (obligatorio)</label>
              <textarea
                id="gsp-mensaje" name="mensaje" rows={5}
                value={v.mensaje} onChange={cambia("mensaje")}
                aria-required="true" aria-invalid={errores.mensaje ? "true" : "false"}
                aria-describedby={errores.mensaje ? "gsp-mensaje-e" : undefined}
              />
              {errores.mensaje && <p className="gsp-error" id="gsp-mensaje-e">{errores.mensaje}</p>}
            </div>
            <button type="submit" className="gsp-btn gsp-btn--verde" aria-disabled={enviando}>
              Enviar por WhatsApp
            </button>
            <p className="gsp-aviso" role="status">
              {aviso ? (
                <>Se abrió WhatsApp con su mensaje. Si no se abrió, <a href={aviso} target="_blank" rel="noopener noreferrer">ábralo aquí con el mensaje ya armado</a>.</>
              ) : null}
            </p>
          </form>
        </div>
        <div className="gsp-contacto__datos">
          <p className="gsp-datos__lead">También puede escribirnos o llamarnos directamente.</p>
          <a className="gsp-btn gsp-btn--tinta" href={`https://wa.me/${numero}`} target="_blank" rel="noopener noreferrer">
            Escríbanos por WhatsApp
          </a>
          <dl className="gsp-datos">
            <div><dt>WhatsApp</dt><dd>{numero === CONTACTO.whatsapp ? CONTACTO.whatsappVisible : `+${numero}`}</dd></div>
            <div><dt>Teléfono</dt><dd><a href={`tel:${CONTACTO.telefono.replace(/[^\d+]/g, "")}`}>{CONTACTO.telefono}</a></dd></div>
            <div><dt>Correo</dt><dd><a href={`mailto:${CONTACTO.email}`}>{CONTACTO.email}</a></dd></div>
            <div><dt>Dirección</dt><dd>{CONTACTO.direccion}</dd></div>
            {mostrar ? <div><dt>Horario</dt><dd>{mostrar}</dd></div> : null}
          </dl>
        </div>
      </div>
    </section>
  );
}
