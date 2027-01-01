// src/pages/Bienvenido.jsx
// Donde cae el usuario al confirmar su email (emailRedirectTo del signUp).
//
// ACA se crea el tenant, no en el formulario: con la confirmacion de email
// activada, auth.signUp() no devuelve sesion, y signup_tenant() exige una
// (toma la identidad de auth.uid(), nunca del caller). Recien al volver del
// mail hay con que.
//
// Es idempotente: signup_tenant (0019) devuelve el tenant existente con
// already_existed=true en vez de fallar, asi que recargar o volver a tocar el
// link del mail lleva al local igual, sin ramas por texto de error.

import { useEffect, useState, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { cargarAnalitica, marcarEvento } from '../lib/analiticaPlataforma';
import { crearTenantPendiente, urlDelNegocio } from '../services/signup';
import { AGENDA_URL } from '../lib/contactoPlataforma';
import { vincularDiagnosticoPendiente } from '../lib/diagnostico';
import '../styles/bienvenido.css';

// Antes eran 2,2 s: alcanzaba para leer "te llevamos" y nada mas. Ahora hay
// una cuenta regresiva visible de 6 s para leer y tocar el link de la
// puesta en marcha. Tocar o enfocar ese link, o "Quedarme acá", cancela la
// redireccion; "Entrar ahora" sigue para quien no quiere esperar.
const ESPERA_REDIRECCION_S = 6;

export default function Bienvenido() {
  const [estado, setEstado] = useState('cargando'); // cargando | ok | sin-sesion | error
  const [slug, setSlug] = useState(null);
  const [error, setError] = useState(null);
  const [restan, setRestan] = useState(ESPERA_REDIRECCION_S);
  const [quedarse, setQuedarse] = useState(false);
  const yaCorrio = useRef(false);

  useEffect(() => {
    document.title = 'Activando tu negocio — Dico';
    cargarAnalitica();
    // StrictMode monta dos veces en dev: sin esto se dispara el alta dos
    // veces y la segunda choca contra "ya tiene un negocio".
    if (yaCorrio.current) return;
    yaCorrio.current = true;

    (async () => {
      // El SDK procesa el token del link y deja la sesion antes de esto.
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setEstado('sin-sesion'); return; }

      // signup_tenant es idempotente (0019): si el dueño recarga o vuelve a
      // tocar el link del mail, devuelve el tenant que ya tiene en vez de
      // fallar. Por eso aca no hay rama por texto de error ni consulta extra.
      const r = await crearTenantPendiente();

      if (r.ok) {
        marcarEvento('alta-confirmada');
        // Ata el diagnostico de la landing al negocio nuevo. Sin esperar: es
        // silencioso, nunca tira, y si el `d` no llego lee el localStorage.
        void vincularDiagnosticoPendiente(new URLSearchParams(window.location.search).get('d'));
        setSlug(r.slug);
        setEstado('ok');
        return;
      }

      setError(r.error);
      setEstado('error');
    })();
  }, []);

  useEffect(() => {
    if (estado !== 'ok' || !slug || quedarse) return undefined;
    const t = setInterval(() => setRestan((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [estado, slug, quedarse]);

  useEffect(() => {
    if (estado === 'ok' && slug && !quedarse && restan === 0) {
      window.location.href = urlDelNegocio(slug);
    }
  }, [estado, slug, quedarse, restan]);

  const cancelar = () => setQuedarse(true);

  if (estado === 'cargando') {
    return <main className="bv-root dico-dark"><p>Activando tu negocio…</p></main>;
  }

  if (estado === 'sin-sesion') {
    return (
      <main className="bv-root dico-dark">
        <div>
          <h1>Necesitamos que inicies sesión</h1>
          <p>
            El link de confirmación puede haber vencido. Entrá con tu email y
            contraseña y terminamos de crear tu local.
          </p>
          <a
            href="/entrar"
            className="bv-entrar"
          >
            Entrar
          </a>
        </div>
      </main>
    );
  }

  if (estado === 'error') {
    return (
      <main className="bv-root dico-dark">
        <div>
          <h1>No pudimos activarlo</h1>
          <p className="bv-error">{error}</p>
          <p>
            Tu cuenta está creada: no hace falta que te registres de nuevo.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="bv-root dico-dark">
      <div>
        <h1>¡Tu local ya existe!</h1>
        <p>
          Está en <strong>{slug}.divianco.app</strong>
          <br />
          {quedarse ? 'Te quedás acá: entrá cuando quieras.' : `En ${restan} s te llevamos para allá.`}
        </p>
        {!quedarse && (
          <button type="button" className="bv-quedarme" onClick={cancelar}>
            Quedarme acá
          </button>
        )}
        <a
          href={urlDelNegocio(slug)}
          className="bv-entrar"
        >
          Entrar ahora
        </a>
        <p>
          <a
            className="bv-agenda"
            href={AGENDA_URL}
            target="_blank"
            rel="noreferrer"
            onPointerDown={cancelar}
            onFocus={cancelar}
            onClick={() => { cancelar(); marcarEvento('agenda'); }}
          >
            Agendá tu puesta en marcha
          </a>
        </p>
      </div>
    </main>
  );
}
