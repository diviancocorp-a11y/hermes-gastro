// El recorrido conserva sus controles y su reloj. La portada solo necesita
// saber cuándo puede devolver el desplazamiento al documento principal.
(() => {
  const aviso = estado => parent.postMessage({ tipo: 'dico:historia', estado }, location.origin);
  const raiz = document.documentElement;
  const vista = document.getElementById('vista');
  const repetir = document.getElementById('otra');
  const salto = document.getElementById('resto');
  const lienzo = document.getElementById('mundo');
  let lista = false;
  let fin = false;
  const fallo = () => aviso('error');

  const cambios = new MutationObserver(() => {
    if (!lista && raiz.classList.contains('cargada')) {
      lista = true;
      aviso('lista');
    }
    if (!lista && document.getElementById('rumbo').hidden) fallo();
    if (vista.classList.contains('fase-inicio') && repetir.classList.contains('on')) {
      repetir.classList.remove('on');
    }
    const termino = repetir.classList.contains('on');
    if (termino !== fin) {
      fin = termino;
      aviso(fin ? 'fin' : 'reinicio');
    }
  });
  cambios.observe(raiz, { attributes:true, attributeFilter:['class'] });
  cambios.observe(vista, { attributes:true, attributeFilter:['class'] });
  cambios.observe(repetir, { attributes:true, attributeFilter:['class'] });
  cambios.observe(document.getElementById('rumbo'), { attributes:true, attributeFilter:['hidden'] });
  salto.addEventListener('focus', () => aviso('saltar'));
  lienzo.addEventListener('webglcontextlost', fallo);
  window.addEventListener('error', e => {
    if (!lista && (e.target instanceof HTMLScriptElement || e.error)) fallo();
  }, true);
  // Al aparecer «Ver de nuevo» el reloj aún tiene unos cuadros de margen.
  // Dejar que el gesto pase al documento exterior desde ese instante.
  for (const tipo of ['wheel','touchmove','keydown']) {
    window.addEventListener(tipo, e => {
      if (!fin || (tipo === 'keydown' && !['ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].includes(e.key))) return;
      e.stopImmediatePropagation();
    }, {capture:true, passive:true});
  }
})();
