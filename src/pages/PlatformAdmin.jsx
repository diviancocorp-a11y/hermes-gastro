/**
 * PlatformAdmin — el panel de un tenant del EDIFICIO.
 *
 * Es el unico panel: el legacy (pages/Admin.jsx, sobre recipes, ingredients,
 * sales y settings single-tenant) se borro el 29/sep. Ningun build lo servia.
 *
 * El chrome (topbar, nav, tokens) se reusa por CSS, no por componente.
 */
import { useState, useEffect, useCallback, useMemo, useRef, Suspense } from 'react';
// lazyReload y no lazy: si el chunk ya no existe tras un deploy, recarga una
// vez en vez de romper el panel (HERMES-GASTRO-S, Monare 19/oct).
import { lazyReload } from '../lib/lazyReload';

import usePlatformTenant from '../hooks/usePlatformTenant';
import useMonedaDoble from '../hooks/useMonedaDoble';
import LoginScreen from '../components/admin/LoginScreen';
import { ConIntro } from '../components/admin/IntroDico';
import AdminBackdrop from '../components/admin/shared/AdminBackdrop';
import ConfirmSlideProvider from '../components/ConfirmSlideProvider';
import ProductsPanel from '../components/admin/platform/ProductsPanel';
import OrdersPanel from '../components/admin/platform/OrdersPanel';
import StockPanel from '../components/admin/platform/StockPanel';
import KdsPanel from '../components/admin/platform/KdsPanel';
import SectoresPanel from '../components/admin/platform/SectoresPanel';
import ComanderaPanel from '../components/admin/platform/ComanderaPanel';
// El MISMO formulario que usaba el Stock legacy: alta y edicion de insumo
// no se reescriben, se reusan.
const IngForm = lazyReload(() => import('../components/admin/Stock')
  .then(m => ({ default: m.IngForm })));
import ConteoDeDeposito from '../components/admin/platform/ConteoDeDeposito';
import DicoPresence from '../components/dico/DicoPresence';
import DicoPanel from '../components/admin/platform/DicoPanel';
import AdminPushBanner from '../components/admin/shared/AdminPushBanner';
import NavInferior from '../components/admin/platform/NavInferior';
import NavLateral from '../components/admin/platform/NavLateral';
import {
  BarraOperativa, ContextoDeTrabajo, controlesDeSesion, FraseDeTrabajo,
  PieDeSesion, MenuDeSesion,
} from '../components/admin/platform/ControlesDeSesion';
import useMediaQuery from '../lib/useMediaQuery';
import { intervencionDe, sigueVigente } from '../modules/dico/intervenciones';
import {
  fetchProducts, upsertProduct, setProductActive, archiveProduct,
  fetchOrders, setDeliveryCost, reviewTableOrder, OPEN_ORDER_STATUSES, PlatformOrderStatus,
  fetchOrderItemsByOrder,
} from '../services/platformAdmin';
import { fetchSales, createSale, completeOrder, anularPedido } from '../services/platformSales';
import { fetchCustomerStats, fetchClientesConEstado } from '../services/platformCrm';
import { fetchWaste, registerWaste } from '../services/platformWaste';
import { uploadTenantImage, uploadTenantAudio } from '../services/platformStorage';
import {
  fetchResources, moveResource, saveResource, archiveResource, siguienteNombre,
  fetchAppointments, fetchUtilization, fetchWaitlist,
} from '../services/platformScheduling';
import { fetchDefaultBranch } from '../services/platformInventoryLedger';
import {
  fetchTurnoAbierto, fetchTurnos, abrirTurno, cerrarTurno, esperadoEnCaja,
  fetchRendicionesCaja, fetchIncidenciasCaja, fetchBloqueosCaja,
  esperadoDeMiMiniCaja, presentarRendicion,
  revisarRendicion, resolverIncidencia,
} from '../services/platformCaja';
import {
  fetchPerfilFiscal, fetchDocumentosFiscales, encolarFactura, procesarFactura,
} from '../services/platformFiscal';
import {
  fetchPersonal, fetchFichajesAbiertos, ficharEntrada, ficharSalida,
  fetchCostoLaboral, fetchMiFicha,
} from '../services/platformPersonal';
import {
  fetchServiceRequests, updateServiceRequest, subscribeToServiceRequests,
  fetchTableVisits,
} from '../services/platformSalon';
import { fetchSettings, saveSettings, fetchTenantBrand } from '../services/platformSettings';
import { crearPedidoManual } from '../services/platformPedidoManual';
import { VerCatalogo } from '../components/admin/platform/TopbarNegocio';
import { AvisoDePrueba } from '../components/admin/platform/BloqueoDePlan';
import { planEfectivo, planTieneFuncion, diasDePrueba } from '../modules/planes';
import {
  fetchTicketsDeCocina, marcarPlato, cerrarTicket, etiquetaDePasador, avanzarPedido, cambioTocaCocina,
} from '../services/platformKds';
import {
  fetchSectores, guardarSector, guardarEstacion, desactivarSector,
  desactivarEstacion, crearSectoresTipicos, ticketDelSector,
} from '../services/platformProduccion';
import {
  fetchComandasPorImprimir, fetchComandasAbiertas, marcarComandaImpresa,
  cerrarSectorDelTicket,
} from '../services/platformComandera';
import { imprimirEtiqueta } from '../lib/impresionDePasador';
import { getTenantSlugSync } from '../lib/activeTenant';
import { aplicarCabezaDelPanel } from '../lib/instalarApp';
import {
  fetchIngredients, upsertIngredient as upsertIngrediente, archiveIngredient as archivarIngrediente,
} from '../services/platformInventory';
import {
  fetchProductIngredients, agruparPorProducto, saveProductIngredients,
} from '../services/platformRecipes';
import {
  fetchExpenses, createExpense, voidExpense as anularGasto, registerPurchase,
} from '../services/platformFinance';
import {
  fetchSuppliers, upsertSupplier, toggleSupplierActive, deleteSupplier,
} from '../services/platformSuppliers';
import {
  modulosDe, terminologia, tieneModulo, usaContabilidadUsar,
} from '../modules/registry';
import { puedeVer, pantallaInicial, puedeAbrirDestino, puedeEditar as puedeEditarProductos } from '../modules/roles';

// Settings es el componente del admin legacy, reusado tal cual: la unica
// diferencia es que se le inyecta con que guardar y que zonas apagar. Va lazy
// para que su peso (arrastra editores de QRs, paginas y pasarelas por imports
// estaticos) no entre en el chunk del panel, que se carga siempre.
const Settings = lazyReload(() => import('../components/admin/Settings'));
// Stock: mismo componente del admin legacy, con el saver inyectado.
const Stock = lazyReload(() => import('../components/admin/Stock'));
// Finanzas: contenedor de Gastos + Compra + Proveedores (Etapa 3). Lazy por
// lo mismo que Settings — arrastra Finance.jsx entero, que son 2000 lineas.
const FinanzasPanel = lazyReload(() => import('../components/admin/platform/FinanzasPanel'));
// Ventas: SalesView + MonthSummary del legacy (Etapa 4). Lazy: MonthSummary
// arrastra los analisis USAR y el exportador de informes.
const VentasPanel = lazyReload(() => import('../components/admin/platform/VentasPanel'));
// Equipo: pantalla del legacy tal cual. El service bifurca a tenant-users,
// que scopea todo al negocio de este host.
// Equipo: pantalla propia del edificio (6f). El `Users` legacy maneja un rol
// unico y global; aca una persona tiene varios roles y puede estar acotada a
// una sucursal.
const Users = lazyReload(() => import('../components/admin/platform/EquipoDelNegocio'));
// Salon: el plano del local (Etapa 6c). Lazy porque solo lo ve un negocio
// fisico y arrastra su propio editor de arrastre.
const MapaDeMesas = lazyReload(() => import('../components/admin/platform/MapaDeMesas'));
// La agenda de servicios (turnos por profesional) trae su propio estado: se baja
// solo cuando el negocio la usa.
const AgendaPanel = lazyReload(() => import('../components/admin/platform/AgendaPanel'));
// El alta de mesas viaja con el salon: quien no tiene local no lo baja nunca.
const EditorDeMesa = lazyReload(() => import('../components/admin/platform/EditorDeMesa'));
// La pantalla de cobro se abre desde Pedidos y desde el plano del salon. Va
// lazy como el resto de los paneles; OrdersPanel la importa de forma estatica,
// asi que las dos rutas terminan compartiendo el mismo chunk.
const PantallaDeCobro = lazyReload(() => import('../components/admin/platform/PantallaDeCobro'));
// Cobros online: se abre una vez en la vida del negocio, asi que no tiene por
// que estar en el chunk que se carga siempre.
const CobrosOnline = lazyReload(() => import('../components/admin/platform/CobrosOnline'));
// Caja: el turno con su arqueo. Lazy por lo mismo que el salon.
const CajaPanel = lazyReload(() => import('../components/admin/platform/CajaPanel'));
// La caja del mozo es otra pantalla, no la misma con ifs adentro: el que
// cobra las mesas declara lo suyo y no tiene nada que ver con el arqueo del
// local, las incidencias del turno ni la cola fiscal.
const MiMiniCaja = lazyReload(() => import('../components/admin/platform/MiMiniCaja'));
// Equipo: quien esta trabajando y cuanto cuesta el turno (6e).
const PersonalPanel = lazyReload(() => import('../components/admin/platform/PersonalPanel'));

import '../styles/admin-tokens.css';
import '../styles/admin-bg.css';
import '../styles/admin-topbar.css';
import '../styles/admin-bottomnav.css';
import '../styles/admin-cards.css';
import '../styles/admin-shared.css';
// Golden Screen de Phase 4. Va despues de admin-shared para poder ajustar
// .ag-btn-mini y .ag-cta DENTRO de la pantalla sin tocarlos en el resto.
import '../styles/admin-productos.css';
import '../styles/admin-caja.css';
import '../styles/admin-stock.css';
import '../styles/admin-kds.css';
import '../styles/admin-sectores.css';
import '../styles/admin-comandera.css';
import '../styles/admin-dico.css';
// Machine Soul (Phase 3B): reemplaza la capa visual del shell. Va ultimo
// a proposito, para pisar la de admin-topbar/bottomnav sin tocar su markup.
import '../styles/admin-shell.css';
import '../styles/admin-sidebar.css';

// El registry es data pura (sin JSX) para poder leerlo desde services y tests.
// Los iconos se mapean aca, por id de modulo.
const ICONOS = {
  dico: DicoIcon,
  products: BoxIcon,
  orders: BagIcon,
  stock: StockIcon,
  // La cocina reusa el icono de pedidos: es la misma comanda, del otro lado
  // del mostrador.
  kds: BagIcon,
  // Produccion comparte icono con Stock: las dos hablan de lo que se hace
  // con los insumos, una antes y otra durante.
  sectores: StockIcon,
  finanzas: MoneyIcon,
  ventas: ChartIcon,
  mesas: MesasIcon,
  caja: CajaIcon,
  personal: PersonalIcon,
  agenda: AgendaIcon,
};

const CLAVE_DICO_HISTORIAL = 'dico:intervenciones:v1';

function leerDicoHistorial() {
  try { return JSON.parse(localStorage.getItem(CLAVE_DICO_HISTORIAL) || '[]'); } catch { return []; }
}

function guardarDicoHistorial(historial) {
  try { localStorage.setItem(CLAVE_DICO_HISTORIAL, JSON.stringify(historial.slice(-30))); } catch { /* sin storage */ }
}

function Centered({ children }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      minHeight: '100vh', padding: 24, textAlign: 'center', color: 'var(--ag-ink-3)',
    }}>
      <div style={{ maxWidth: 380 }}>{children}</div>
    </div>
  );
}

function ConteoBreve({ value, listo }) {
  const objetivo = Math.max(0, Number(value) || 0);
  const [actual, setActual] = useState(0);
  const animacionHecha = useRef(false);

  useEffect(() => {
    if (!listo) return undefined;
    let frame;
    const reducirMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const inicio = performance.now();

    const avanzar = (ahora) => {
      const progreso = reducirMovimiento || animacionHecha.current
        ? 1
        : Math.min(1, (ahora - inicio) / 300);
      setActual(Math.round(objetivo * progreso));
      if (progreso < 1) frame = requestAnimationFrame(avanzar);
      else animacionHecha.current = true;
    };

    frame = requestAnimationFrame(avanzar);
    return () => cancelAnimationFrame(frame);
  }, [listo, objetivo]);

  return <strong aria-label={String(objetivo)}>{actual}</strong>;
}

export default function PlatformAdmin() {
  const productsPanelRef = useRef(null);
  const { session, tenant, role, roles, status, doLogin, doLogout, intro, terminarIntro } = usePlatformTenant();
  // Lo que el plan incluye HOY (con la prueba de Dante vigente, Dante). null
  // = sin plan asignado = tiene todo, que es el caso de los clientes con
  // acuerdo propio: para ellos nada de esto cambia la pantalla.
  const plan = planEfectivo(tenant);
  // Doble moneda del negocio (Cochi: USD + VES). Sin moneda secundaria no hace nada.
  const moneda = useMonedaDoble(tenant);
  const diasPrueba = diasDePrueba(tenant);

  const [tab, setTab] = useState('products');
  const [toast, setToast] = useState('');
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('ag-theme') || 'light'; } catch { return 'light'; }
  });

  // Salon (6c). `branch` es la sucursal por defecto: mientras el negocio tenga
  // una sola, nunca se muestra selector — ver docs/plataforma/PLAN-LOCAL-Y-ROLES.md.
  // Arranca en undefined (todavia no se pregunto) y no en null (no hay): el
  // resultado del dia distingue "cargando" de "este negocio no tiene sucursal".
  const [branch, setBranch] = useState(undefined);
  const [recursos, setRecursos] = useState([]);
  const [turno, setTurno] = useState(null);
  const [cajaCargada, setCajaCargada] = useState(false);
  const [sistemaOperativo, setSistemaOperativo] = useState(false);
  const [minutosOperando, setMinutosOperando] = useState(null);
  const [turnosPrevios, setTurnosPrevios] = useState([]);
  const [esperado, setEsperado] = useState(0);
  const [rendicionesCaja, setRendicionesCaja] = useState([]);
  const [incidenciasCaja, setIncidenciasCaja] = useState([]);
  const [bloqueosCaja, setBloqueosCaja] = useState(null);
  const [perfilFiscal, setPerfilFiscal] = useState(null);
  const [documentosFiscales, setDocumentosFiscales] = useState([]);
  const [equipo, setEquipo] = useState([]);
  const [fichajes, setFichajes] = useState([]);
  const [costoLaboral, setCostoLaboral] = useState(null);
  const [reservasHoy, setReservasHoy] = useState([]);
  const [solicitudesSalon, setSolicitudesSalon] = useState([]);
  // Las visitas abiertas: sin ellas el plano no sabe que mesa tiene gente.
  const [visitasSalon, setVisitasSalon] = useState([]);
  // El pedido que se esta cobrando desde el plano del salon. Vive aca y no
  // adentro del mapa: la pantalla de cobro es un overlay de la pagina, igual
  // que el editor de mesa, y el mapa solo avisa que mesa se quiere cobrar.
  const [pedidoDeMesaACobrar, setPedidoDeMesaACobrar] = useState(null);
  // Lo que YO cobre en efectivo este turno. Es otra cuenta que el esperado
  // del local: ahi entra la plata de todos.
  const [miEsperado, setMiEsperado] = useState(null);
  const [utilizacion, setUtilizacion] = useState(null);
  // La mesa que se esta creando o editando. Null = el editor esta cerrado.
  const [mesaEnEdicion, setMesaEnEdicion] = useState(null);
  // Lo que Dico necesita para las oportunidades (6g) y no usa ninguna otra
  // pantalla del panel.
  const [clientes, setClientes] = useState([]);
  const [esperaPerdida, setEsperaPerdida] = useState([]);

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [sett, setSett] = useState(null);
  const [ings, setIngs] = useState([]);
  // El conteo de deposito es una VISTA de la pestania Stock, no una ruta:
  // se entra y se sale sin perder el filtro ni el insumo elegido.
  const [contandoDeposito, setContandoDeposito] = useState(false);
  const [ticketsDeCocina, setTicketsDeCocina] = useState([]);
  const [sectores, setSectores] = useState([]);
  // Que sector se esta mirando. Null = el primero. Cada sector es una
  // pantalla distinta: la barra no ve la milanesa.
  const [sectorKds, setSectorKds] = useState(null);
  // La cola de la comandera y el papel que ya salio. Solo se cargan cuando el
  // sector que se esta mirando trabaja con papel: en un local sin comandera
  // serian dos consultas por refresco que nadie usa.
  const [comandasPorImprimir, setComandasPorImprimir] = useState([]);
  const [comandasAbiertas, setComandasAbiertas] = useState([]);
  // La tablet de mesada y la TV colgada son la misma pantalla con otro layout.
  const [modoKds, setModoKds] = useState('tv');
  const [insumoEnEdicion, setInsumoEnEdicion] = useState(null);
  const [proveedoresDeStock, setProveedoresDeStock] = useState([]);
  const [gastos, setGastos] = useState([]);
  const [ventas, setVentas] = useState([]);
  const [merma, setMerma] = useState([]);
  const [itemsPorPedido, setItemsPorPedido] = useState(null); // Map order_id -> items
  const [recetas, setRecetas] = useState(null); // Map product_id -> lineas
  const [ov, setOv] = useState(null); // overlays de Stock (editIng / waste)
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(true);

  const msg = useCallback((m) => { setToast(m); setTimeout(() => setToast(''), 2400); }, []);

  // ── Titulo de la pestania ──
  // applyTenantHead solo se llama desde Catalog.jsx, asi que en /admin el
  // <title> quedaba con el del build: TODOS los tenants decian "Cochi — ¡Que
  // bien se cochina aqui!". Se resuelve antes del login a proposito (RPC
  // publico): la pestania tiene que decir de quien es desde el primer render,
  // sobre todo con varios negocios abiertos a la vez.
  useEffect(() => {
    let vivo = true;
    const previo = document.title;
    const linkIcono = document.head.querySelector('link[rel="icon"]');
    const iconoPrevio = linkIcono?.getAttribute('href');
    const slug = getTenantSlugSync();
    let deshacerCabeza = () => {};
    fetchTenantBrand(slug).then((brand) => {
      if (!vivo) return;
      // La app instalable del panel (start_url /admin), no la del catalogo.
      deshacerCabeza = aplicarCabezaDelPanel(slug, brand);
      if (brand?.name) document.title = `${brand.name} · Panel`;
      // Sin esto la pestania del panel llevaba el icono del build en todos los negocios.
      const icono = brand?.favicon_url || brand?.logo_url;
      if (icono && linkIcono) linkIcono.setAttribute('href', icono);
    });
    return () => {
      vivo = false;
      deshacerCabeza();
      document.title = previo;
      if (linkIcono && iconoPrevio) linkIcono.setAttribute('href', iconoPrevio);
    };
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try { localStorage.setItem('ag-theme', next); } catch { /* noop */ }
  };

  // ── Carga inicial (solo con el gate ya en verde) ──
  const ready = status === 'ok';

  // Las lecturas se acotan al tenant de ESTE host. No alcanza con RLS: un
  // dueno de varios negocios es miembro de todos, y sin el filtro el panel de
  // cada uno mostraba los productos de los otros.
  const tenantId = tenant?.id || null;

  const loadProducts = useCallback(async () => {
    if (!tenantId) return;
    setLoadingProducts(true);
    setProducts(await fetchProducts(tenantId));
    setLoadingProducts(false);
  }, [tenantId]);

  const loadOrders = useCallback(async () => {
    if (!tenantId) return;
    setLoadingOrders(true);
    setOrders(await fetchOrders(tenantId));
    setLoadingOrders(false);
  }, [tenantId]);

  const loadSettings = useCallback(async () => {
    if (!tenantId) return;
    setSett(await fetchSettings(tenantId));
  }, [tenantId]);

  // Los proveedores solo se usan para poner el nombre en la ficha del
  // insumo (columna supplier_id, migracion 0071). Es una lista corta y no
  // cambia durante el servicio: se trae una vez con el resto.
  const loadProveedoresDeStock = useCallback(async () => {
    if (!tenantId) return;
    setProveedoresDeStock(await fetchSuppliers(tenantId) || []);
  }, [tenantId]);

  // ── La cocina (KDS, migraciones 0072-0073) ──
  // Se refresca sola cada 12 segundos. El cronometro NO depende de esto: corre
  // local dentro del panel. Volver a consultar cada segundo para mover un
  // numero serian 300 consultas por minuto toda la noche.
  const loadSectores = useCallback(async () => {
    if (!tenantId) return;
    setSectores(await fetchSectores(tenantId));
  }, [tenantId]);

  const loadCocina = useCallback(async () => {
    if (!tenantId) return;
    setTicketsDeCocina(await fetchTicketsDeCocina(tenantId, {
      branchId: branch?.id || null, timezone: branch?.timezone || tenant?.timezone,
    }));
  }, [tenantId, branch?.id, branch?.timezone, tenant?.timezone]);

  const marcarPlatoDeCocina = useCallback(async (ticket, item, listo) => {
    const r = await marcarPlato(tenantId, item.id, listo);
    if (r?.__error) return r;
    await loadCocina();
    return r;
  }, [tenantId, loadCocina]);

  // La cola de la comandera. Solo se consulta si el sector que se esta mirando
  // trabaja con papel: en un local con todo en pantalla serian dos consultas
  // por refresco para no mostrar nada.
  const loadComandera = useCallback(async (sector) => {
    if (!tenantId || sector?.mode !== 'papel') {
      setComandasPorImprimir([]);
      setComandasAbiertas([]);
      return;
    }
    const opciones = { branchId: branch?.id || null, timezone: branch?.timezone || tenant?.timezone };
    const [cola, abiertas] = await Promise.all([
      fetchComandasPorImprimir(tenantId, sector.id, opciones),
      fetchComandasAbiertas(tenantId, sector.id, opciones),
    ]);
    setComandasPorImprimir(cola);
    setComandasAbiertas(abiertas);
  }, [tenantId, branch?.id, branch?.timezone, tenant?.timezone]);

  /**
   * El papel sale primero y recien despues se anota.
   *
   * Al reves —anotar y despues imprimir— una impresora sin papel deja la
   * comanda marcada como impresa y el pedido no se cocina nunca. Asi, lo peor
   * que puede pasar es que salga dos veces, y eso se ve.
   */
  const imprimirComanda = useCallback(async (sector, ticket, texto, { reimpresion = false } = {}) => {
    if (!sector?.id) return { ok: false, motivo: 'sin-sector' };
    const impresion = await imprimirEtiqueta(texto, { ticketId: `${ticket.id}:${sector.id}` });
    if (!impresion.ok) return impresion;
    const r = await marcarComandaImpresa(tenantId, ticket.id, sector.id, { reimprimir: reimpresion });
    if (r?.__error) msg(r.message);
    await loadComandera(sector);
    return impresion;
  }, [tenantId, loadComandera, msg]);

  /**
   * El mozo marca entregado desde el plano del salon.
   *
   * `sector.id` puede ser `sin-sector`, que es el cajon de los platos sin
   * estacion asignada: ahi se cierra el pedido entero, porque no hay sector
   * al que atribuirle nada y dejarlo abierto para siempre es peor.
   */
  const cerrarSectorDesdeSalon = useCallback(async (ticket, sector) => {
    const id = sector?.id && sector.id !== 'sin-sector' ? sector.id : null;
    const r = await cerrarSectorDelTicket(tenantId, ticket.id, id);
    if (r?.__error) { msg(r.message); return r; }
    await loadCocina();
    return r;
  }, [tenantId, loadCocina, msg]);

  const cerrarComandaDeSector = useCallback(async (sector, ticket) => {
    const r = await cerrarSectorDelTicket(tenantId, ticket.id, sector?.id || null);
    if (r?.__error) { msg(r.message); return r; }
    await Promise.all([loadCocina(), loadComandera(sector)]);
    return r;
  }, [tenantId, loadCocina, loadComandera, msg]);

  /**
   * Cerrar lo de UN sector, no el pedido entero.
   *
   * El cocinero que toca "Ticket listo" en su pantalla no esta diciendo que la
   * barra ya sirvio los tragos. La etiqueta del pasador sale recien cuando el
   * pedido queda completo —la RPC devuelve `ready_at`— porque es la etiqueta
   * de la bandeja que sale, no la de media bandeja.
   */
  const cerrarTicketDeCocina = useCallback(async (ticket, sectorId = null) => {
    const r = await cerrarTicket(tenantId, ticket.id, sectorId);
    if (r?.__error) return r;
    // La etiqueta sale DESPUES de cerrar y no antes: si la impresora no
    // responde, el ticket igual quedo cerrado. Una cocina detenida porque
    // falta papel es peor que una bandeja sin etiqueta.
    if (r?.ready_at) {
      const impresion = await imprimirEtiqueta(
        etiquetaDePasador(ticket, { timezone: branch?.timezone || tenant?.timezone }),
        { ticketId: ticket.id });
      if (!impresion.ok) msg('El ticket se cerró, pero la etiqueta no se imprimió');
    }
    await loadCocina();
    return r;
  }, [tenantId, loadCocina, branch?.timezone, tenant?.timezone, msg]);

  const guardarSectorDeProduccion = useCallback(async (s) => {
    const r = await guardarSector(tenantId, s);
    if (!r?.__error) await loadSectores();
    return r;
  }, [tenantId, loadSectores]);

  const guardarEstacionDeProduccion = useCallback(async (e) => {
    const r = await guardarEstacion(tenantId, e);
    if (!r?.__error) await loadSectores();
    return r;
  }, [tenantId, loadSectores]);

  const loadIngs = useCallback(async () => {
    if (!tenantId) return;
    setIngs(await fetchIngredients(tenantId));
  }, [tenantId]);

  const loadGastos = useCallback(async () => {
    if (!tenantId) return;
    setGastos(await fetchExpenses(tenantId));
  }, [tenantId]);

  const loadVentas = useCallback(async () => {
    if (!tenantId) return;
    setVentas(await fetchSales(tenantId));
  }, [tenantId]);

  const loadMerma = useCallback(async () => {
    if (!tenantId) return;
    setMerma(await fetchWaste(tenantId));
  }, [tenantId]);

  // El detalle de todos los pedidos, de una: la pestaña Ventas muestra los
  // items de cada pedido completado y pedirlos de a uno seria una consulta
  // por fila en pantalla.
  const loadItemsPedidos = useCallback(async () => {
    if (!tenantId) return;
    setItemsPorPedido(await fetchOrderItemsByOrder(tenantId));
  }, [tenantId]);

  // Todas las lineas de receta de una: la lista muestra el margen de cada
  // producto, y pedirlas por producto seria una consulta por fila en pantalla.
  const loadRecetas = useCallback(async () => {
    if (!tenantId) return;
    setRecetas(agruparPorProducto(await fetchProductIngredients(tenantId)));
  }, [tenantId]);

  /* ── Salon (6c) ──
     Se carga junto: sin la sucursal no hay a que pedirle recursos, y sin la
     fecha operativa de esa sucursal la utilizacion del dia daria mal (el dia
     no es el dia UTC — ver migracion 0041). */
  const loadSalon = useCallback(async () => {
    if (!tenantId) return;
    const b = await fetchDefaultBranch(tenantId);
    setBranch(b);
    if (!b) return;
    const hoy = new Date();
    const desde = new Date(hoy); desde.setHours(0, 0, 0, 0);
    const hasta = new Date(hoy); hasta.setHours(23, 59, 59, 999);
    const [rs, aps, ut, solicitudes, vs] = await Promise.all([
      fetchResources(tenantId, b.id),
      fetchAppointments(tenantId, {
        branchId: b.id, desde: desde.toISOString(), hasta: hasta.toISOString(),
      }),
      fetchUtilization(b.id, hoy.toISOString().slice(0, 10)),
      fetchServiceRequests(tenantId, b.id),
      fetchTableVisits(tenantId, b.id),
    ]);
    setRecursos(rs);
    setReservasHoy(aps);
    setUtilizacion(ut);
    setSolicitudesSalon(solicitudes);
    setVisitasSalon(vs);
  }, [tenantId]);

  useEffect(() => {
    if (!tenantId) return undefined;
    return subscribeToServiceRequests(tenantId, () => loadSalon());
  }, [tenantId, loadSalon]);

  /* ── Caja (6d) ──
     El esperado se recalcula al abrir la pantalla y a pedido: es lo que el
     cajero compara contra la plata que tiene en la mano. */
  /* ── Quien cobra y quien certifica ──
     El mozo cobra sus mesas y presenta su pre-cierre; el encargado certifica
     cada uno y recien despues cierra el turno. Por eso la pestania de Caja
     sirve DOS pantallas distintas segun quien mire, no una con secciones
     escondidas. */
  const supervisaCaja = useMemo(
    () => roles.some(r => ['owner', 'manager', 'cashier'].includes(r)),
    [roles]);

  // Mi ficha del equipo. Los cobros se atribuyen a `staff`, no al usuario de
  // Auth: sin ficha no hay a quien imputarle la plata.
  //
  // Se pide aparte y no se busca en `equipo`: esa lista es del encargado y un
  // mozo no la carga, asi que buscarla ahi dejaba la mini caja diciendo "sin
  // ficha" con la ficha creada.
  const [yoEnElEquipo, setYoEnElEquipo] = useState(null);
  useEffect(() => {
    if (!tenantId) { setYoEnElEquipo(null); return; }
    fetchMiFicha(tenantId).then(setYoEnElEquipo);
  }, [tenantId]);

  const miRendicion = useMemo(
    () => rendicionesCaja.find(r => r.staff_id === yoEnElEquipo?.id) || null,
    [rendicionesCaja, yoEnElEquipo]);

  const loadCaja = useCallback(async () => {
    if (!tenantId) return;
    setCajaCargada(false);
    try {
      const b = await fetchDefaultBranch(tenantId);
      const [abierto, previos, perfil, documentos] = await Promise.all([
        fetchTurnoAbierto(tenantId, b?.id),
        fetchTurnos(tenantId, b?.id, { limit: 10 }),
        fetchPerfilFiscal(tenantId),
        fetchDocumentosFiscales(tenantId, { limit: 20 }),
      ]);
      setTurno(abierto);
      setTurnosPrevios((previos || []).filter(t => t.status === 'closed'));
      setEsperado(abierto ? await esperadoEnCaja(abierto.id) : 0);
      const [rendiciones, incidencias, bloqueos] = await Promise.all([
        fetchRendicionesCaja(tenantId, b?.id, abierto?.id),
        fetchIncidenciasCaja(tenantId, b?.id),
        fetchBloqueosCaja(abierto?.id),
      ]);
      setRendicionesCaja(rendiciones);
      setIncidenciasCaja(incidencias);
      setBloqueosCaja(bloqueos);
      setPerfilFiscal(perfil);
      setDocumentosFiscales(documentos);
    } finally {
      setCajaCargada(true);
    }
  }, [tenantId]);

  /* ── Lo que mira Dico para las oportunidades (6g) ──
     Va aparte y despues del resto: son datos que NINGUNA pantalla necesita
     para operar, asi que no pueden demorar la carga del panel. Si fallan, el
     negocio sigue funcionando sin un par de avisos. */
  const loadOportunidades = useCallback(async () => {
    if (!tenantId) return;
    const b = await fetchDefaultBranch(tenantId);
    const [cs, ws] = await Promise.all([
      fetchCustomerStats(tenantId),
      b ? fetchWaitlist(tenantId, b.id, { estados: ['left'] }) : Promise.resolve([]),
    ]);
    setClientes(cs || []);
    setEsperaPerdida(ws || []);
  }, [tenantId]);

  /* ── Equipo (6e) ── */
  const loadEquipo = useCallback(async () => {
    if (!tenantId) return;
    const b = await fetchDefaultBranch(tenantId);
    const [gente, abiertos] = await Promise.all([
      fetchPersonal(tenantId, b?.id),
      fetchFichajesAbiertos(tenantId, b?.id),
    ]);
    setEquipo(gente);
    setFichajes(abiertos);
    // El dia operativo sale de la sucursal, no de la fecha del navegador: un
    // turno que cruza medianoche pertenece a la jornada anterior (0041).
    setCostoLaboral(b ? await fetchCostoLaboral(b.id, new Date().toISOString().slice(0, 10)) : null);
  }, [tenantId]);

  const onFichar = useCallback(async (staffId, estaAdentro) => {
    const b = await fetchDefaultBranch(tenantId);
    const r = estaAdentro
      ? await ficharSalida(tenantId, staffId)
      : await ficharEntrada(tenantId, staffId, { branchId: b?.id });
    if (r.__error) { msg(r.message); return; }
    msg(estaAdentro ? 'Salida registrada' : 'Entrada registrada');
    loadEquipo();
  }, [tenantId, loadEquipo, msg]);

  const onAbrirCaja = useCallback(async (monto, notas) => {
    const b = await fetchDefaultBranch(tenantId);
    const r = await abrirTurno(tenantId, b?.id, monto, notas);
    if (r.__error) { msg(r.message); return; }
    msg('Caja abierta');
    // Con await, el boton sigue ocupado hasta que llega el turno nuevo.
    await loadCaja();
  }, [tenantId, loadCaja, msg]);

  const onCerrarCaja = useCallback(async (contado, notas) => {
    if (!turno) return;
    const r = await cerrarTurno(turno.id, contado, notas);
    if (r.__error) { msg(r.message); return; }
    const d = Number(r.turno?.difference) || 0;
    // El resultado del arqueo se dice, no se esconde detras de un "listo".
    msg(d === 0 ? 'Caja cerrada, cerró justo'
      : `Caja cerrada · ${d < 0 ? 'faltan' : 'sobran'} ${Math.abs(d)}`);
    await loadCaja();
  }, [turno, loadCaja, msg]);

  const onRevisarRendicion = useCallback(async (id, decision, notes) => {
    const r = await revisarRendicion(id, decision, notes);
    if (r.__error) { msg(r.message); return; }
    msg(decision === 'approve' ? 'Rendición cerrada' : 'Rendición actualizada');
    loadCaja();
  }, [loadCaja, msg]);

  const onResolverIncidencia = useCallback(async (id, resolution) => {
    const r = await resolverIncidencia(id, resolution);
    if (r.__error) { msg(r.message); return; }
    msg('Incidencia resuelta');
    loadCaja();
  }, [loadCaja, msg]);

  /* ── Alta y edicion de mesas (6c) ──
     El borrador hereda forma y capacidad de la ultima cargada y propone el
     nombre siguiente. Cargar un salon son veinte mesas casi iguales: sin esto
     son veinte formularios completos. */
  const nuevaMesa = useCallback((semilla = {}) => {
    const ultima = recursos[recursos.length - 1];
    setMesaEnEdicion({
      kind: 'table',
      name: siguienteNombre(recursos),
      capacity: ultima?.capacity || 4,
      shape: ultima?.shape || 'round',
      ...semilla,
    });
  }, [recursos]);

  const guardarMesa = useCallback(async (datos) => {
    const b = branch || await fetchDefaultBranch(tenantId);
    const r = await saveResource(tenantId, b?.id, datos);
    if (r.__error) return r;
    msg(datos.id ? 'Mesa guardada' : `${datos.name} agregada`);
    loadSalon();
    return r;
  }, [tenantId, branch, loadSalon, msg]);

  const archivarMesa = useCallback(async (id) => {
    const ok = await archiveResource(tenantId, id);
    msg(ok ? 'Mesa dada de baja' : 'No se pudo dar de baja');
    if (ok) loadSalon();
    return ok;
  }, [tenantId, loadSalon, msg]);

  const moverRecurso = useCallback(async (id, pos) => {
    const ok = await moveResource(tenantId, id, pos);
    // Optimista: el arrastre ya movio el elemento en pantalla. Si el guardado
    // falla se recarga, que es lo unico honesto — dejarlo donde el dedo lo
    // solto mostraria un salon que no existe en la base.
    if (!ok) { msg('No se pudo guardar la posición'); loadSalon(); }
    return ok;
  }, [tenantId, loadSalon, msg]);

  /**
   * Cobrar desde el plano.
   *
   * Una mesa puede tener VARIOS pedidos abiertos (cada ronda es uno) y el cobro
   * es por pedido: se abre el mas viejo, que es el que lleva mas tiempo sin
   * cobrarse. Cerrada esa pantalla, la mesa muestra lo que queda. Cobrar los
   * tres de una en un solo pago necesita un modelo de cuenta por visita que
   * todavia no existe.
   */
  const cobrarMesa = useCallback((mesa) => {
    const abiertos = [...(mesa?.ordenes || [])]
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    if (!abiertos.length) { msg('Esa mesa no tiene nada para cobrar'); return; }
    setPedidoDeMesaACobrar(abiertos[0]);
  }, [msg]);

  const actualizarSolicitudSalon = useCallback(async (id, status) => {
    const r = await updateServiceRequest(id, status);
    if (r?.__error) { msg(r.message || 'No se pudo actualizar el llamado'); return r; }
    setSolicitudesSalon(list => list.map(item => (item.id === id ? { ...item, ...r } : item))
      .filter(item => !['resolved', 'cancelled'].includes(item.status)));
    msg(status === 'accepted' ? 'Llamado tomado' : 'Llamado resuelto');
    return r;
  }, [msg]);

  useEffect(() => {
    if (!ready || !tenantId) return;
    loadProducts();
    loadOrders();
    loadSettings();
    loadIngs();
    loadProveedoresDeStock();
    loadCocina();
    loadSectores();
    loadRecetas();
    loadGastos();
    loadVentas();
    loadItemsPedidos();
    loadMerma();
    loadSalon();
    loadCaja();
    loadEquipo();
    loadOportunidades();
  }, [ready, tenantId, loadProducts, loadOrders, loadSettings, loadIngs, loadProveedoresDeStock, loadCocina, loadSectores, loadRecetas, loadGastos, loadVentas, loadItemsPedidos, loadMerma, loadSalon, loadCaja, loadEquipo, loadOportunidades]);

  // La cuenta de transacciones del turno no puede quedar congelada con la
  // carga inicial. Se refresca mientras el panel esta abierto, incluido un
  // pedido que entro desde catalogo o comandera en otro dispositivo.
  useEffect(() => {
    if (!ready || !tenantId) return undefined;
    const timer = setInterval(async () => {
      const [pedidosActualizados, itemsActualizados] = await Promise.all([
        fetchOrders(tenantId), fetchOrderItemsByOrder(tenantId),
      ]);
      setOrders(pedidosActualizados);
      setItemsPorPedido(itemsActualizados);
    }, 30000);
    return () => clearInterval(timer);
  }, [ready, tenantId]);

  // Contrato que espera Stock.jsx: recibe el insumo entero, devuelve el
  // guardado o un {__error}.
  const guardarIngrediente = useCallback(
    (ing) => upsertIngrediente(tenantId, ing),
    [tenantId]
  );

  /* ── Etapa 3: gastos, compras y proveedores ──
     Los componentes de Finance.jsx y Suppliers.jsx esperan funciones sin
     tenant: se lo atamos aca. Van con useCallback porque ExpForm y Purchase
     los usan como dependencia de un useEffect — una funcion nueva en cada
     render dispararia la carga de proveedores en loop. */
  const crearGasto = useCallback((e) => createExpense(tenantId, e), [tenantId]);

  const registrarCompra = useCallback((payload) => registerPurchase(tenantId, payload), [tenantId]);

  const traerProveedores = useCallback((opts) => fetchSuppliers(tenantId, opts), [tenantId]);
  const guardarProveedor = useCallback((s) => upsertSupplier(tenantId, s), [tenantId]);

  // Lo que Purchase llama despues de registrar (su prop `loadAll`). Una compra
  // toca stock Y gastos: releer solo los gastos dejaria la pantalla de Stock
  // mostrando el stock de antes, y el margen de las recetas calculado con el
  // costo viejo del insumo.
  const recargarTrasCompra = useCallback(async () => {
    await Promise.all([loadIngs(), loadGastos()]);
  }, [loadIngs, loadGastos]);

  // El contrato que espera Settings: recibe el objeto entero y devuelve el
  // guardado, o null si fallo. saveSettings filtra por lista blanca, asi que
  // mandarle todo el objeto es inofensivo.
  const guardarSettings = useCallback(async (valores) => {
    const r = await saveSettings(tenantId, valores);
    if (r?.__error) { msg(r.message || 'No se pudo guardar'); return null; }
    setSett(r);
    return r;
  }, [tenantId, msg]);

  // Para el editor de la plantilla: devuelve el rechazo tal cual ({__error,message}) en vez de un toast.
  const guardarPlantilla = useCallback(async (valores) => {
    const r = await saveSettings(tenantId, valores);
    if (!r?.__error) setSett(r);
    return r;
  }, [tenantId]);

  // ── Acciones de productos ──
  const handleSaveProduct = useCallback(async (form, lineas) => {
    const saved = await upsertProduct(tenant.id, form);
    if (saved?.__error) return saved;

    // La receta va DESPUES: un producto nuevo recien acá tiene id.
    if (lineas) {
      const r = await saveProductIngredients(tenant.id, saved.id, lineas);
      if (r?.__error) {
        // El producto SI se guardó. Decirlo, en vez de un "no se pudo
        // guardar" que haría pensar que se perdió todo.
        await loadProducts();
        return { __error: 'receta', message: `Se guardó el producto, pero la receta no: ${r.message}` };
      }
      await loadRecetas();
    }
    await loadProducts();
    return saved;
  }, [tenant, loadProducts, loadRecetas]);

  /* ── Dico Physical: quien decide que sale al plano ────────────────────
   *
   * El productor vive ACA y no adentro de `DicoPresence` a proposito: la
   * presencia se remonta al cruzar los 769px y perderia la carga. Este
   * componente no se remonta.
   *
   * La decision es de `modules/dico/intervenciones.js`, que es puro. Aca solo
   * se detectan los eventos y se guarda lo que devuelve. */
  const [intervencion, setIntervencion] = useState(null);
  const [anclaDico, setAnclaDico] = useState(null);
  const [dicoHistorial, setDicoHistorial] = useState(leerDicoHistorial);
  // Una vez por sesion: entrar cinco veces al catalogo no lo trae cinco veces.
  const intervencionesVistas = useRef([]);

  useEffect(() => { guardarDicoHistorial(dicoHistorial); }, [dicoHistorial]);

  const registrarDicoIntervencion = useCallback((propuesta) => {
    setDicoHistorial(prev => {
      if (prev.some(item => item.id === propuesta.id && item.estado === 'pendiente')) return prev;
      return [...prev, {
        id: propuesta.id,
        mensaje: propuesta.mensaje,
        pose: propuesta.pose,
        cta: propuesta.cta,
        gravedad: propuesta.id === 'nada-visible' ? 'alta' : 'media',
        estado: 'pendiente',
        fecha: new Date().toISOString(),
      }];
    });
  }, []);

  const marcarDicoResuelta = useCallback((id) => {
    setDicoHistorial(prev => prev.map(item => (
      item.id === id ? { ...item, estado: 'resuelto' } : item
    )));
  }, []);

  const proponerIntervencion = useCallback((evento) => {
    const propuesta = intervencionDe(evento, {
      vistas: intervencionesVistas.current,
      terminologia: terminologia(tenant?.vertical),
    });
    if (!propuesta) return;
    intervencionesVistas.current = [...intervencionesVistas.current, propuesta.id];
    registrarDicoIntervencion(propuesta);
    setIntervencion(propuesta);
  }, [registrarDicoIntervencion, tenant?.vertical]);

  const handleToggleActive = useCallback(async (p) => {
    // Optimista: el toggle tiene que sentirse instantaneo. Si falla, se revierte.
    const visiblesAntes = products.filter(x => x.active !== false).length;
    setProducts(list => list.map(x => (x.id === p.id ? { ...x, active: !p.active } : x)));
    const ok = await setProductActive(p.id, !p.active);
    if (!ok) {
      setProducts(list => list.map(x => (x.id === p.id ? { ...x, active: p.active } : x)));
      msg('No se pudo cambiar la visibilidad');
      return false;
    }
    // La transicion la reporta el HANDLER, no un efecto sobre el estado: es la
    // unica forma de distinguir "el usuario apago el ultimo" de "esta cuenta ya
    // estaba en cero". Un efecto no sabe quien causo el cambio.
    proponerIntervencion({
      tipo: 'cambio-visibilidad',
      visiblesAntes,
      visiblesAhora: visiblesAntes + (p.active === false ? 1 : -1),
    });
    return true;
  }, [msg, products, proponerIntervencion]);

  const handleArchiveProduct = useCallback(async (id) => {
    const res = await archiveProduct(id);
    if (res === true) await loadProducts();
    return res;
  }, [loadProducts]);

  const handleImpulsarProducto = useCallback(({ accion, destino }) => {
    proponerIntervencion({
      tipo: 'impulsar-producto',
      productoId: accion.producto.id,
      producto: accion.producto.name,
      audiencia: destino.etiqueta,
    });
    msg(`Dico avisó a ${destino.etiqueta}`);
    return true;
  }, [msg, proponerIntervencion]);

  const handleEstadoOperativo = useCallback((operativo, minutosTranscurridos) => {
    setSistemaOperativo(operativo);
    setMinutosOperando(operativo ? minutosTranscurridos ?? 0 : null);
  }, []);

  // ── Acciones de pedidos ──
  // Completar NO es un cambio de estado mas: asienta las ventas del pedido, y
  // eso va junto con el estado en una transaccion (RPC complete_order). Los
  // demas estados siguen siendo un update pelado.
  const handleSetOrderStatus = useCallback(async (id, next) => {
    if (next === PlatformOrderStatus.COMPLETED) {
      const res = await completeOrder(id);
      if (res?.__error) return res;
      setOrders(list => list.map(o => (o.id === id ? { ...o, status: next } : o)));
      if (res.sales?.length) setVentas(prev => [...res.sales, ...prev]);
      // complete_order descuenta del stock lo que uso la receta (0104): sin
      // recargar, la alerta de stock bajo seguiria mirando el numero viejo.
      loadIngs();
      // La factura automatica es de Dante: sin la funcion no se encola, aunque
      // haya quedado un perfil fiscal cargado de antes.
      if (perfilFiscal?.enabled && perfilFiscal.auto_issue && planTieneFuncion(plan, 'facturacion_arca')) {
        const queued = await encolarFactura(tenantId, id);
        if (queued.__error) {
          msg('Cuenta cerrada. No se pudo crear la solicitud fiscal.');
        } else {
          msg('Cuenta cerrada. Factura en proceso con ARCA.');
          procesarFactura(queued.documento.id).then(() => loadCaja());
        }
      }
      return true;
    }
    // Preparar baja el pedido a cocina y Listo cierra su ticket (sin esto el
    // KDS no lo veia nunca); cancelar uno que ya bajo lo saca: se recarga lo
    // que esas acciones tocaron.
    const pedido = orders.find(o => o.id === id);
    const res = await avanzarPedido(tenantId, pedido || { id }, next);
    if (res === true) {
      setOrders(list => list.map(o => (o.id === id ? { ...o, status: next } : o)));
      if (cambioTocaCocina(pedido, next)) {
        loadOrders();
        loadCocina();
      }
    }
    return res;
  }, [loadCaja, loadIngs, loadOrders, loadCocina, msg, orders, perfilFiscal, plan, tenantId]);

  // Anular un pedido ya completado: la RPC lo saca de Ventas y de Caja y
  // devuelve el stock (0149). Aca se refleja lo mismo en pantalla sin esperar
  // a la proxima carga. El error vuelve al dialogo, que lo muestra y queda abierto.
  const handleAnularPedido = useCallback(async (order, motivo) => {
    const res = await anularPedido(order.id, motivo);
    if (res?.__error) return res;
    // La marca de seguimiento viene en la respuesta (0150): foto del momento,
    // sin recargar. Un RPC viejo sin `anulado_por` deja la tarjeta sin "por".
    const por = res?.anulado_por;
    setOrders(list => list.map(o => (o.id === order.id
      ? {
        ...o, status: PlatformOrderStatus.CANCELLED, cancel_reason: motivo,
        cancelled_at: por?.cuando ?? new Date().toISOString(),
        cancelled_by_name: por?.nombre ?? null,
        cancelled_by_email: por?.correo ?? null,
        cancelled_by_role: por?.rol ?? null,
      } : o)));
    setVentas(prev => prev.filter(v => v.order_id !== order.id));
    // Refrescos best-effort: la anulacion ya esta hecha, un fallo de red aca
    // no tiene que quedar como rechazo sin atrapar.
    Promise.resolve(loadIngs()).catch(() => {});
    Promise.resolve(loadCaja()).catch(() => {});
    // Cobrado antes de cocinar y todavia en el KDS: la anulacion lo saca.
    if (cambioTocaCocina(order, PlatformOrderStatus.CANCELLED)) {
      Promise.resolve(loadCocina()).catch(() => {});
    }
    msg('Pedido anulado');
    return res;
  }, [loadCaja, loadCocina, loadIngs, msg]);

  useEffect(() => {
    if (!turno?.id || !yoEnElEquipo?.id) { setMiEsperado(null); return; }
    esperadoDeMiMiniCaja(turno.id, yoEnElEquipo.id).then(setMiEsperado);
  }, [turno?.id, yoEnElEquipo?.id, rendicionesCaja]);

  const onPresentarRendicion = useCallback(async (declarado, notas) => {
    if (!turno?.id || !yoEnElEquipo?.id) return null;
    const r = await presentarRendicion(tenantId, turno.id, yoEnElEquipo.id, declarado, notas);
    if (r?.__error) { msg(r.message || 'No se pudo presentar el pre-cierre'); return r; }
    msg('Pre-cierre presentado');
    loadCaja();
    return r;
  }, [tenantId, turno, yoEnElEquipo, msg, loadCaja]);

  const handleReviewOrder = useCallback(async (id, decision, note = null) => {
    const res = await reviewTableOrder(id, decision, note);
    if (res?.__error) return res;
    setOrders(list => list.map(o => (o.id === id ? { ...o, ...res } : o)));
    return true;
  }, []);

  // Envio a confirmar (Cochi f5): el local carga el costo y el pedido pasa a total final.
  const handleSetDeliveryCost = useCallback(async (id, cost) => {
    const res = await setDeliveryCost(id, cost);
    if (res?.__error) return res;
    setOrders(list => list.map(o => (o.id === id ? { ...o, ...res } : o)));
    return true;
  }, []);

  // ── Etapa 4: venta manual ──
  const crearVenta = useCallback((s) => createSale(tenantId, s), [tenantId]);

  // ── Etapa 6: imagenes propias ──
  // El path lo arma el service con el tenant: la pantalla solo pasa el
  // archivo y para que es. Sin esto habia que pegar una URL a mano.
  const subirImagenProducto = useCallback(
    (file) => uploadTenantImage(tenantId, file, { prefix: 'producto' }),
    [tenantId]
  );
  // Logo, portada, OG y favicon de Personalizacion: mismo bucket por tenant.
  // Musica del catalogo: mismo bucket por tenant.
  const subirAudioDeMarca = useCallback(
    (file) => uploadTenantAudio(tenantId, file),
    [tenantId]
  );
  const subirImagenDeMarca = useCallback(
    (file, tipo) => uploadTenantImage(tenantId, file, { prefix: tipo }),
    [tenantId]
  );
  const subirComprobante = useCallback(
    (file) => uploadTenantImage(tenantId, file, { prefix: 'ticket' }),
    [tenantId]
  );

  // ── Etapa 6: merma ──
  // La RPC descuenta el stock del lado de la base; despues se relee para que
  // la pantalla no quede mostrando el stock de antes (mismo criterio que
  // recargarTrasCompra).
  const registrarMerma = useCallback(async (ingredientId, qty, reason, note) => {
    const ok = await registerWaste(tenantId, ingredientId, qty, reason, note);
    if (ok) await Promise.all([loadIngs(), loadMerma()]);
    return ok;
  }, [tenantId, loadIngs, loadMerma]);

  // ── Etapa 5a: clientes ──
  // useCallback obligatorio: CRM lo tiene como dependencia de un useEffect y
  // una funcion nueva por render dispararia la carga en loop (mismo caso que
  // los fetchers de proveedores en la Etapa 3).
  const traerClientes = useCallback(() => fetchCustomerStats(tenantId), [tenantId]);
  // Para el bloqueo del CRM: distingue "sin clientes" de "la base no respondio".
  const traerClientesConEstado = useCallback(() => fetchClientesConEstado(tenantId), [tenantId]);

  /* ── Gates ── */
  // Memo y no un calculo suelto: el efecto de abajo depende de esta lista, y
  // un array nuevo en cada render lo haria correr para siempre.
  const tabs = useMemo(() => [...modulosDe(tenant?.vertical)
    .filter(m => ICONOS[m.id])
    // 6f: y de esas, las que este rol puede ver. Un mozo no navega al P&L.
    // Esto es NAVEGACION, no seguridad: lo que de verdad protege los datos son
    // las policies de 0050. Si las dos se contradicen, manda la policy.
    .filter(m => puedeVer(roles, m.id))
    .map(m => ({
      id: m.id,
      // El modulo de catalogo se llama distinto en cada rubro.
      label: m.id === 'products' ? terminologia(tenant?.vertical).plural : m.label,
      Icon: ICONOS[m.id],
    })), { id: 'dico', label: 'Habla con Dico', Icon: ICONOS.dico }], [tenant?.vertical, roles]);

  const resumenProductos = useMemo(() => {
    const visibles = products.filter(producto => producto.active !== false).length;
    const conStock = products.filter(producto => producto.stock !== null && producto.stock !== undefined);
    const categorias = new Set(products.map(producto => (
      String(producto.category || 'Sin categoria').trim().toLocaleLowerCase('es-AR')
    ))).size;

    return {
      visibles,
      ocultos: products.length - visibles,
      categorias,
      sinStock: conStock.length > 0
        ? conStock.filter(producto => Number(producto.stock) <= 0).length
        : null,
    };
  }, [products]);

  // Se cierra sola cuando la accion que esperaba resolvio el estado. No hay
  // timers: las dos son "espera accion".
  useEffect(() => {
    if (!intervencion) return;
    const vigente = sigueVigente(intervencion, {
      productos: products.length,
      visibles: products.filter(x => x.active !== false).length,
      operativo: sistemaOperativo,
      cajaAbierta: !!turno,
    });
    if (!vigente) {
      marcarDicoResuelta(intervencion.id);
      setIntervencion(null);
    }
  }, [intervencion, products, sistemaOperativo, turno, marcarDicoResuelta]);

  // Esta excepcion nace del reloj: al abrir el local, Caja tiene que estar
  // lista antes de iniciar el turno. `cajaCargada` evita el falso aviso de los
  // primeros milisegundos, cuando la consulta todavia no respondio.
  useEffect(() => {
    if (!cajaCargada || !sistemaOperativo || turno) return;
    proponerIntervencion({ tipo: 'local-abierto-sin-caja' });
  }, [cajaCargada, sistemaOperativo, turno, proponerIntervencion]);

  // Donde cae cada uno al entrar (6f). El duenio abre en su negocio, el cajero
  // en su caja, el mozo en sus mesas. Y si el tab en el que esta deja de estar
  // disponible —cambio de rol, negocio sin esa pantalla— se corrige solo en
  // vez de dejar el panel en blanco.
  //
  // `tabs` son SOLO los modulos del rubro. Configuracion, Cobros y Usuarios
  // se abren desde el engranaje y nunca estuvieron ahi: mientras el guard
  // miro unicamente esa lista, entrar a cualquiera de los tres rebotaba a
  // `products` en el mismo tick y la configuracion del negocio era
  // inalcanzable (P0-1). El permiso lo decide `puedeAbrirDestino`, que sigue
  // a las policies de 0050 — no alcanza con que el destino exista.
  // Mientras se mira la cocina, los tickets se refrescan solos. Fuera de esa
  // pestania no: el KDS es la unica pantalla que se deja abierta seis horas.
  // Tambien mientras se mira el salon: ahi el mozo ve que le falta a cada mesa
  // y cierra lo de los sectores de papel. Con el refresco solo en `kds`, esa
  // lista mostraba lo que habia al abrir el panel.
  useEffect(() => {
    if ((tab !== 'kds' && tab !== 'mesas') || !tenantId) return undefined;
    const id = setInterval(() => { loadCocina(); }, 12000);
    return () => clearInterval(id);
  }, [tab, tenantId, loadCocina]);

  // El sector que se esta mirando y SUS tickets, recortados a sus platos.
  // El recorte se hace aca y no en el panel: el KDS repinta cada segundo por
  // el cronometro y no puede rehacer el filtro sesenta veces por minuto.
  const sectorActivo = sectores.find(s => s.id === sectorKds) || sectores[0] || null;

  const ticketsDelSector = useMemo(() => {
    if (!sectorActivo) return ticketsDeCocina;
    return ticketsDeCocina
      .map(t => ticketDelSector(t, sectorActivo.id))
      .filter(Boolean);
  }, [ticketsDeCocina, sectorActivo]);

  const productosSinEstacion = useMemo(
    () => products.filter(p => !p.station_id).length, [products]);

  // La comandera se refresca aparte del KDS: pregunta otra cosa —que falta
  // imprimir— y solo tiene sentido en un sector de papel. Doce segundos es el
  // mismo ritmo del KDS, y es lo que tarda el papel en salir sin que nadie
  // sienta que el pedido se colgo.
  useEffect(() => {
    if (tab !== 'kds' || sectorActivo?.mode !== 'papel') return undefined;
    loadComandera(sectorActivo);
    const id = setInterval(() => { loadComandera(sectorActivo); }, 12000);
    return () => clearInterval(id);
  }, [tab, sectorActivo, loadComandera]);

  useEffect(() => {
    if (!tabs.length) return;
    if (tabs.some(t => t.id === tab) || puedeAbrirDestino(roles, tab)) return;
    setTab(pantallaInicial(roles, tabs) || tabs[0].id);
  }, [tabs, tab, roles]);

  // Desktop mueve a Dico al tope de la sidebar. Es la MISMA frontera que
  // decide que navegacion se ve (`admin-sidebar.css`), y va por JS porque
  // mover un componente de un lugar del arbol a otro no se puede hacer con
  // CSS: montarlo en los dos lugares daria dos maquinas de presencia.
  //
  // VA ARRIBA DE LOS EARLY RETURNS. Abajo quedaba despues de cuatro salidas
  // tempranas: el hook se saltaba en `checking`/`anon` y se ejecutaba recien
  // al entrar al panel, o sea que el orden de hooks cambiaba entre renders.
  const esDesktop = useMediaQuery('(min-width: 769px)');
  // El hueco de la barra donde vive Dico 2D en mobile (PASS 1). Es un estado y
  // no un ref crudo porque el portal necesita que el nodo YA exista: un ref no
  // dispara re-render cuando se llena.
  const [huecoDico, setHuecoDico] = useState(null);
  const [, setResumenDicoActivo] = useState(false);

  // El intro de Dico tapa al panel mientras se monta debajo (asi, al terminar,
  // ya esta listo). No termina antes de que se sepa que mostrar: con la sesion
  // todavia resolviendose (`checking`) espera con el aro latiendo.
  const introProps = { intro, status, onTerminar: terminarIntro };

  if (status === 'checking') return <ConIntro {...introProps}><Centered>Cargando...</Centered></ConIntro>;
  if (status === 'anon') return <LoginScreen onLogin={doLogin} />;

  if (status === 'no-tenant') {
    return (
      <ConIntro {...introProps}>
      <Centered>
        <p style={{ color: 'var(--ag-ink)', marginBottom: 8 }}>Esta dirección no es de ningún negocio.</p>
        <p style={{ fontSize: 13 }}>
          Entrá al panel desde el dominio de tu negocio, por ejemplo <code>tunegocio.divianco.app/admin</code>.
        </p>
      </Centered>
      </ConIntro>
    );
  }

  if (status === 'denied') {
    return (
      <ConIntro {...introProps}>
      <Centered>
        <p style={{ color: 'var(--ag-ink)', marginBottom: 8 }}>Tu cuenta no tiene acceso a este negocio.</p>
        <p style={{ fontSize: 13, marginBottom: 18 }}>
          Entraste como <strong>{session?.user?.email}</strong>. Pedile al dueño que te agregue, o cerrá
          sesión y entrá con la cuenta correcta.
        </p>
        <button type="button" className="ag-btn-ghost" onClick={doLogout}>Cerrar sesión</button>
      </Centered>
      </ConIntro>
    );
  }

  // Cuenta en la topbar. Solo configuracion queda en el riel desktop.
  const controles = controlesDeSesion({
    tema: theme,
    onTema: toggleTheme,
    onConfig: puedeAbrirDestino(roles, 'config')
      ? () => setTab(tab === 'config' ? 'products' : 'config')
      : null,
    onSalir: doLogout,
    salirTitulo: `${session?.user?.email || ''}${role ? ` · ${role === 'owner' ? 'Dueño' : 'Staff'}` : ''}`,
  });

  const openCount = orders.filter(o => OPEN_ORDER_STATUSES.includes(o.status)).length;
  const themeClass = theme === 'dark' ? 'ag-theme-dark' : 'ag-theme-light';
  const timezone = branch?.timezone || tenant?.timezone;
  const nombreLocal = (sett?.biz_name?.trim() || tenant?.name || 'Dico').toLocaleUpperCase('es-AR');
  const terminoCatalogo = terminologia(tenant?.vertical);

  // Que secciones ve este negocio segun su rubro. modulosDe() ya descarta las
  // que todavia no estan implementadas, asi que declarar "agenda" para
  // barberia no ensucia la nav hasta que exista.

  // Los objetivos se publican como nodos reales. Physical sale al centro y
  // viaja a ese nodo desde su capa fija, tambien en mobile.

  // Una sola instancia, montada en un lugar o en el otro. El elemento se arma
  // aca —no en cada rama— para que sea literalmente el mismo nodo de React.
  const presenciaDico = (
    <DicoPresence
      listo={!loadingProducts && recetas !== null}
      vertical={tenant?.vertical}
      productos={products}
      insumos={ings}
      recetas={recetas}
      gastos={gastos}
      settings={sett}
      turno={turno}
      timezone={timezone}
      // PASS 2 — las oportunidades entran por el canal de Dico, no por una
      // tarjeta aparte. Son los MISMOS datos que consumia DicoOportunidades.
      ventas={ventas}
      clientes={clientes}
      utilizacion={utilizacion}
      esperaPerdida={esperaPerdida}
      conOportunidades={puedeVer(roles, 'ventas')}
      omitir={products.length === 0 ? ['catalogo-vacio'] : []}
      onIr={setTab}
      anclaje={esDesktop ? 'lateral' : 'arriba'}
      contenedorAvisos={esDesktop ? null : huecoDico}
      intervencion={intervencion}
      objetivo={anclaDico}
      silenciarNative={tab === 'dico'}
      onAbrirSala={() => setTab('dico')}
      onIntervencionCta={(i) => {
        // El CTA de la intervencion hace lo mismo que haria el usuario a mano.
        if (i.cta?.accion === 'crear-producto') setTab('products');
        if (i.cta?.accion === 'abrir-caja') setTab('caja');
      }}
      onIntervencionCerrada={() => setIntervencion(null)}
    />
  );

  return (
    <ConIntro {...introProps}>
    <ConfirmSlideProvider>
      {/* `ag-root--con-sidebar` marca a los roots que SI montan la sidebar. El
          admin legacy y el POS comparten `.ag-root` y no la montan: sin esta
          clase, las reglas de la sidebar les corrian el contenido y les
          escondian la nav inferior. */}
      <div className={`ag-root ag-root--con-sidebar ${themeClass}`} style={{ position: 'relative', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <AdminBackdrop />

        {toast && <div className="toast" style={{ zIndex: 1000 }}>{toast}</div>}

        <header className="ag-topbar ms-trace">
          <div className="ag-topbar-identidad">
            {!esDesktop && <div className="ag-topbar-dico" ref={setHuecoDico} />}
            <strong className="ag-topbar-local" title={nombreLocal}>{nombreLocal}</strong>
          </div>
          <div className="ag-topbar-right">
            <MenuDeSesion
              session={session}
              logoUrl={sett?.logo_url}
              nombreNegocio={sett?.biz_name?.trim() || tenant?.name}
              controles={controles.filter(c => !esDesktop || c.id !== 'config')}
            />
          </div>
        </header>

        <ContextoDeTrabajo session={session} timezone={timezone} />
        <AvisoDePrueba dias={diasPrueba} />
        {!esDesktop && huecoDico && presenciaDico}

        <div className="ag-workspace-stage">
          {/* `ag-main` es la superficie madre del trabajo. Phase 4 sigue usando
              este limite para medir la Golden Screen sin llevarse puesto el
              topbar, la navegacion ni Dico. */}
          <main className="ag-main" style={{
            position: 'relative', zIndex: 2, flex: 1,
            display: 'flex', flexDirection: 'column', minHeight: 0,
            paddingBottom: 'var(--ag-bottom-nav-h, 76px)',
          }}>
          {/* Estado y hora describen la operacion del local dentro de esta
              superficie. Dico forma parte de la identidad en la topbar. */}
          <div className="ag-workspace-head">
            <BarraOperativa
              settings={sett}
              onSaveSettings={guardarSettings}
              timezone={timezone}
              turno={turno}
              onOperativoChange={handleEstadoOperativo}
            />
          </div>
          {/* Encabezado de seccion (Phase 3B). Unico lugar del shell donde
              habla Butler, y con escala contenida: una pantalla de trabajo no
              es una landing. El nombre sale de `tabs`, la misma fuente que la
              navegacion — no hay una segunda lista de rotulos. */}
          {tab !== 'dico' && (tab === 'products' ? (
            <section className="ag-section-head ag-productos-head" aria-labelledby="ag-productos-titulo">
              <div className="ag-productos-head-superior">
                <div>
                  <span className="ag-productos-kicker">CATÁLOGO</span>
                  <h1 id="ag-productos-titulo" className="ag-section-title">{terminoCatalogo.plural}</h1>
                </div>
                {/* Ver catalogo vive aca y no en la topbar: es la pantalla desde
                    la que mas se mira el catalogo. Lo ve todo rol. */}
                <div className="ag-productos-head-acciones">
                  <VerCatalogo />
                  {puedeEditarProductos(roles, 'products') && <button
                    type="button"
                    className="ag-productos-head-agregar"
                    aria-label={`Agregar ${terminoCatalogo.singular}`}
                    onClick={() => productsPanelRef.current?.nuevoProducto()}
                  >
                    <span aria-hidden="true">+</span>
                    <span className="ag-productos-head-agregar-texto">Agregar {terminoCatalogo.singular}</span>
                  </button>}
                </div>
              </div>
              <div className="ag-productos-head-resumen">
                <div className="ag-productos-head-metricas" aria-label="Resumen del catálogo">
                  <div className="ag-productos-head-metrica">
                    <ConteoBreve value={resumenProductos.visibles} listo={!loadingProducts} />
                    <span className="ag-productos-head-etiqueta-completa">EN EL CATÁLOGO</span>
                    <span className="ag-productos-head-etiqueta-corta">catálogo</span>
                  </div>
                  <div className="ag-productos-head-metrica">
                    <ConteoBreve value={resumenProductos.ocultos} listo={!loadingProducts} />
                    <span>ocultos</span>
                  </div>
                  <div className="ag-productos-head-metrica">
                    <ConteoBreve value={resumenProductos.categorias} listo={!loadingProducts} />
                    <span className="ag-productos-head-etiqueta-completa">CATEGORÍAS</span>
                    <span className="ag-productos-head-etiqueta-corta">cat.</span>
                  </div>
                </div>
                {resumenProductos.sinStock > 0 && (
                  <button
                    type="button"
                    className="ag-productos-head-alerta"
                    onClick={() => setTab('stock')}
                    aria-label={`${resumenProductos.sinStock} ${terminoCatalogo.plural.toLocaleLowerCase('es-AR')} sin stock. Resolver ahora`}
                  >
                    <ConteoBreve value={resumenProductos.sinStock} listo={!loadingProducts} />
                    <span>SIN STOCK</span>
                    <small>
                      <span className="ag-productos-head-etiqueta-completa">Resolver ahora</span>
                      <span className="ag-productos-head-etiqueta-corta">Resolver →</span>
                    </small>
                  </button>
                )}
              </div>
            </section>
          ) : (
            <div className="ag-section-head">
              <h1 className="ag-section-title">
                {(tabs.find(t => t.id === tab) || {}).label || tenant?.name || 'Panel'}
              </h1>
              {openCount > 0 && tab !== 'orders' && (
                <span className="ag-section-meta">{openCount} en curso</span>
              )}
            </div>
          ))}
          {tab === 'dico' && (
            <DicoPanel
              productos={products}
              ventas={ventas}
              pedidos={orders}
              clientes={clientes}
              utilizacion={utilizacion}
              esperaPerdida={esperaPerdida}
              gastos={gastos}
              settings={sett}
              turno={turno}
              listo={!loadingProducts && recetas !== null}
              vertical={tenant?.vertical}
              historial={dicoHistorial}
              intervencionActiva={intervencion}
              personal={equipo}
              roles={roles}
              currentUserId={session?.user?.id}
              currentUserName={session?.user?.user_metadata?.full_name || session?.user?.email || 'Vos'}
              onIr={setTab}
              onResolverIntervencion={(i) => {
                if (i?.cta?.accion === 'crear-producto') setTab('products');
                if (i?.cta?.accion === 'abrir-caja') setTab('caja');
              }}
            />
          )}

          {/* Dico vive en la pestania de entrada, que es donde cae el que
              abre el panel. `listo` evita el peor error posible: decirle
              "todavia no cargaste ningun producto" a alguien que tiene
              cuarenta, porque la consulta no volvio. */}
          {/* Avisos de pedido nuevo. Va en la pestania de entrada por lo
              mismo que en el legacy: el boton escondido en un apartado no lo
              tocaba nadie y los 3 tenants tenian CERO suscripciones admin.
              Se suscribe ESTE dispositivo (la tablet del local). */}
          {tab === 'products' && <AdminPushBanner onShowToast={msg} />}
          {tab === 'products' && (
            <ProductsPanel
              ref={productsPanelRef}
              tenantId={tenantId}
              roles={roles}
              products={products}
              orders={orders}
              itemsPorPedido={itemsPorPedido}
              vertical={tenant?.vertical}
              loading={loadingProducts}
              ingredientes={ings}
              recetas={recetas}
              settings={sett}
              moneda={moneda}
              operativo={sistemaOperativo}
              minutosOperando={minutosOperando}
              turno={turno}
              turnosPrevios={turnosPrevios}
              timezone={timezone}
              onIr={setTab}
              onSave={handleSaveProduct}
              onToggleActive={handleToggleActive}
              onImpulsar={handleImpulsarProducto}
              onDicoResumenChange={setResumenDicoActivo}
              onArchive={handleArchiveProduct}
              onSubirImagen={subirImagenProducto}
              showToast={msg}
              intervencionActiva={intervencion?.id === 'catalogo-vacio'}
              anclaDico={setAnclaDico}
            />
          )}

          {tab === 'orders' && (
            <OrdersPanel
              orders={orders}
              loading={loadingOrders}
              onSetStatus={handleSetOrderStatus}
              onReview={handleReviewOrder}
              onSetDeliveryCost={handleSetDeliveryCost}
              moneda={moneda}
              showToast={msg}
              tenantId={tenantId}
              roles={roles}
              hayTurnoAbierto={!!turno}
              // Cada cobro mueve el esperado del cajon: si la caja no se
              // refresca, el cajero arquea contra un numero viejo.
              onCobrado={loadCaja}
              productos={products}
              settings={sett}
              tenantSlug={tenant?.slug}
              onCrearPedidoManual={crearPedidoManual}
              onPedidoCreado={loadOrders}
              onAnular={handleAnularPedido}
              timezone={timezone}
            />
          )}
          {tab === 'stock' && (
            contandoDeposito ? (
              <ConteoDeDeposito
                tenantId={tenantId}
                insumos={ings}
                onGuardado={loadIngs}
                onCerrar={() => setContandoDeposito(false)}
                showToast={msg}
              />
            ) : (
              <StockPanel
                tenantId={tenantId}
                insumos={ings}
                proveedores={proveedoresDeStock}
                onRecargar={loadIngs}
                onGuardarInsumo={guardarIngrediente}
                onRegistrarMerma={(ing, qty, motivo) => registrarMerma(ing.id, qty, motivo)}
                onNuevoInsumo={() => setInsumoEnEdicion({ data: null })}
                onEditarInsumo={(ing) => setInsumoEnEdicion({ data: ing })}
                onContarDeposito={() => setContandoDeposito(true)}
                showToast={msg}
              />
            )
          )}
          {tab === 'stock' && insumoEnEdicion && (
            <Suspense fallback={null}>
              <IngForm
                data={insumoEnEdicion.data}
                settings={sett || {}}
                onClose={() => setInsumoEnEdicion(null)}
                onSave={async (it) => {
                  const guardado = await guardarIngrediente(it);
                  if (guardado && !guardado.__error) {
                    setInsumoEnEdicion(null);
                    await loadIngs();
                  }
                  return guardado;
                }}
                onDel={async (id) => {
                  const ok = await archivarIngrediente(id);
                  if (ok) { setInsumoEnEdicion(null); await loadIngs(); }
                  return ok;
                }}
              />
            </Suspense>
          )}
          {tab === 'kds' && (
            <>
              {/* Con un solo sector el selector no sale: elegir entre una
                  opcion es ruido en una pantalla que se mira de lejos. */}
              {sectores.length > 1 && (
                <nav className="ag-kds-sectores" aria-label="Sectores de producción">
                  {sectores.map(s => (
                    <button
                      key={s.id} type="button" className="ag-kds-sector"
                      aria-pressed={s.id === sectorActivo?.id}
                      onClick={() => setSectorKds(s.id)}
                    >
                      {s.name}
                      {s.mode === 'papel' && <em>comandera</em>}
                    </button>
                  ))}
                </nav>
              )}
              {/* Un sector de papel no tiene KDS: tiene una impresora. Mostrarle
                  la grilla de tickets a alguien que despacha en papel seria
                  ofrecerle marcar platos que nadie va a mirar. */}
              {sectorActivo?.mode === 'papel' ? (
                <ComanderaPanel
                  sector={sectorActivo}
                  porImprimir={comandasPorImprimir}
                  abiertas={comandasAbiertas}
                  timezone={branch?.timezone || tenant?.timezone}
                  onImprimir={(t, texto, opciones) => imprimirComanda(sectorActivo, t, texto, opciones)}
                  onCerrar={(t) => cerrarComandaDeSector(sectorActivo, t)}
                  showToast={msg}
                />
              ) : (
                <KdsPanel
                  tickets={ticketsDelSector}
                  estaciones={sectorActivo?.estaciones || []}
                  modo={modoKds}
                  umbralMin={sectorActivo?.umbral_min || 18}
                  timezone={branch?.timezone || tenant?.timezone}
                  nombreDePantalla={sectorActivo
                    ? `${sectorActivo.name}${branch?.name ? ` · ${branch.name}` : ''}`
                    : branch?.name || null}
                  onMarcarPlato={marcarPlatoDeCocina}
                  onCerrarTicket={(t) => cerrarTicketDeCocina(t, sectorActivo?.id || null)}
                  showToast={msg}
                />
              )}
            </>
          )}
          {tab === 'sectores' && (
            <SectoresPanel
              sectores={sectores}
              productosSinEstacion={productosSinEstacion}
              onGuardarSector={guardarSectorDeProduccion}
              onQuitarSector={async (s) => { await desactivarSector(s.id); await loadSectores(); }}
              onGuardarEstacion={guardarEstacionDeProduccion}
              onQuitarEstacion={async (e) => { await desactivarEstacion(e.id); await loadSectores(); }}
              onCrearTipicos={async () => {
                const r = await crearSectoresTipicos(tenantId);
                if (r?.__error) { msg(r.message); return; }
                await loadSectores();
              }}
              showToast={msg}
            />
          )}
          {tab === 'mesas' && (
            <Suspense fallback={<div style={{ padding: 24, color: 'var(--ag-ink-3)' }}>Cargando...</div>}>
              <MapaDeMesas
                recursos={recursos}
                reservas={reservasHoy}
                visitas={visitasSalon}
                /* Los mismos pedidos que ve la pestania de Pedidos: el plano
                   no vuelve a consultar para mostrar la cuenta de una mesa. */
                ordenes={orders}
                personal={equipo}
                solicitudes={solicitudesSalon}
                onActualizarSolicitud={actualizarSolicitudSalon}
                onMover={moverRecurso}
                terminologia={{ plural: 'Mesas', singular: 'mesa' }}
                onSeleccionar={setMesaEnEdicion}
                onNuevo={nuevaMesa}
                onCobrarMesa={cobrarMesa}
                /* El mozo cierra lo que la cocina le canta. Un sector de papel
                   no tiene donde marcar del otro lado: si no se cierra desde
                   aca, no se cierra nunca. */
                sectores={sectores}
                cocina={ticketsDeCocina}
                onCerrarSector={cerrarSectorDesdeSalon}
              />
              {mesaEnEdicion && (
                <EditorDeMesa
                  recurso={mesaEnEdicion}
                  zonas={[...new Set(recursos.map(r => r.zone).filter(Boolean))]}
                  terminologia={{ plural: 'Mesas', singular: 'mesa' }}
                  onGuardar={guardarMesa}
                  onArchivar={archivarMesa}
                  onCerrar={() => setMesaEnEdicion(null)}
                />
              )}
              {pedidoDeMesaACobrar && (
                <PantallaDeCobro
                  tenantId={tenantId}
                  pedido={pedidoDeMesaACobrar}
                  hayTurnoAbierto={!!turno}
                  onCerrar={() => setPedidoDeMesaACobrar(null)}
                  onCobrado={() => { loadCaja(); loadOrders(); loadSalon(); }}
                  onCompletar={(o) => handleSetOrderStatus(o.id, PlatformOrderStatus.COMPLETED)}
                />
              )}
            </Suspense>
          )}
          {tab === 'agenda' && (
            <Suspense fallback={<div style={{ padding: 24, color: 'var(--ag-ink-3)' }}>Cargando...</div>}>
              <AgendaPanel
                tenantId={tenantId}
                negocio={tenant?.name}
                branch={branch}
                roles={roles}
                currentUserId={session?.user?.id}
                terminologia={terminologia(tenant?.vertical)}
                onToast={msg}
              />
            </Suspense>
          )}
          {tab === 'personal' && (
            <Suspense fallback={<div style={{ padding: 24, color: 'var(--ag-ink-3)' }}>Cargando...</div>}>
              <PersonalPanel
                personal={equipo}
                fichajesAbiertos={fichajes}
                costoLaboral={costoLaboral}
                onFichar={onFichar}
                roles={roles}
                currentUserId={session?.user?.id}
                onIr={setTab}
              />
            </Suspense>
          )}
          {tab === 'caja' && !supervisaCaja && (
            <Suspense fallback={<div style={{ padding: 24, color: 'var(--ag-ink-3)' }}>Cargando...</div>}>
              <MiMiniCaja
                turno={turno}
                yo={yoEnElEquipo}
                esperado={miEsperado}
                rendicion={miRendicion}
                onPresentar={onPresentarRendicion}
                onRefrescar={loadCaja}
                cargando={!cajaCargada}
              />
            </Suspense>
          )}
          {tab === 'caja' && supervisaCaja && (
            <Suspense fallback={<div style={{ padding: 24, color: 'var(--ag-ink-3)' }}>Cargando...</div>}>
              <CajaPanel
                turno={turno}
                esperado={esperado}
                turnosPrevios={turnosPrevios}
                rendiciones={rendicionesCaja}
                incidencias={incidenciasCaja}
                bloqueos={bloqueosCaja}
                perfilFiscal={perfilFiscal}
                documentosFiscales={documentosFiscales}
                plan={plan}
                onAbrir={onAbrirCaja}
                onCerrar={onCerrarCaja}
                onRevisarRendicion={onRevisarRendicion}
                onResolverIncidencia={onResolverIncidencia}
                onRefrescarEsperado={loadCaja}
                timezone={timezone}
              />
            </Suspense>
          )}
          {tab === 'finanzas' && (
            <Suspense fallback={<div style={{ padding: 24, color: 'var(--ag-ink-3)' }}>Cargando...</div>}>
              <FinanzasPanel
                expenses={gastos}
                setExpenses={setGastos}
                ingredients={ings}
                setIngredients={setIngs}
                settings={sett}
                user={session?.user}
                showToast={msg}
                recargar={recargarTrasCompra}
                // Comprar insumos solo tiene sentido donde hay insumos que
                // stockear. Una barberia ve Gastos y Proveedores, no Compra.
                permiteCompras={tieneModulo(tenant?.vertical, 'stock')}
                permiteUsar={usaContabilidadUsar(tenant?.vertical)}
                onCrearGasto={crearGasto}
                onAnularGasto={anularGasto}
                onRegistrarCompra={registrarCompra}
                onCrearInsumo={guardarIngrediente}
                onFetchProveedores={traerProveedores}
                onSaveProveedor={guardarProveedor}
                onToggleProveedor={toggleSupplierActive}
                onDeleteProveedor={deleteSupplier}
                onSubirComprobante={subirComprobante}
              />
            </Suspense>
          )}
          {tab === 'ventas' && (
            <Suspense fallback={<div style={{ padding: 24, color: 'var(--ag-ink-3)' }}>Cargando...</div>}>
              <VentasPanel
                sales={ventas}
                setSales={setVentas}
                orders={orders}
                itemsPorPedido={itemsPorPedido}
                products={products}
                recetas={recetas}
                ingredients={ings}
                expenses={gastos}
                waste={merma}
                settings={sett}
                showToast={msg}
                // Los analisis USAR del resumen (P&L de restaurante, matriz de
                // menu, food cost) son gastronomicos, como en FinanzasPanel.
                permiteUsar={usaContabilidadUsar(tenant?.vertical)}
                onCrearVenta={crearVenta}
                onFetchClientes={traerClientes}
                onFetchClientesConEstado={traerClientesConEstado}
                onGuardarSettings={guardarSettings}
                sucursal={branch}
                plan={plan}
              />
            </Suspense>
          )}
          {tab === 'cobros' && (
            <Suspense fallback={<div style={{ padding: 24, color: 'var(--ag-ink-3)' }}>Cargando...</div>}>
              <CobrosOnline showToast={msg} onBack={() => setTab('config')} plan={plan} />
            </Suspense>
          )}
          {tab === 'usuarios' && (
            <Suspense fallback={<div style={{ padding: 24, color: 'var(--ag-ink-3)' }}>Cargando...</div>}>
              <Users
                vertical={tenant?.vertical}
                modo={tenant?.operation_mode}
                terminos={terminologia(tenant?.vertical)}
                sucursales={branch ? [branch] : []}
                showToast={msg}
                onBack={() => setTab('config')}
                currentUserId={session?.user?.id}
              />
            </Suspense>
          )}
          {tab === 'config' && (
            sett
              ? (
                <Suspense fallback={<div style={{ padding: 24, color: 'var(--ag-ink-3)' }}>Cargando...</div>}>
                  <Settings
                    settings={sett}
                    setSettings={setSett}
                    showToast={msg}
                    onSave={guardarSettings}
                    moneda={moneda}
                    tenantId={tenantId}
                    onSubirImagen={subirImagenDeMarca}
                    puedeEditarPlantilla={roles.includes('owner')}
                    onSavePlantilla={guardarPlantilla}
                    tenantSlug={tenant?.slug}
                    productos={products}
                    onSubirAudio={subirAudioDeMarca}
                    onAbrirUsuarios={puedeAbrirDestino(roles, 'usuarios') ? () => setTab('usuarios') : null}
                    onAbrirPasarelas={puedeAbrirDestino(roles, 'cobros') ? () => setTab('cobros') : null}
                    onBack={() => setTab('products')}
                  />
                </Suspense>
              )
              : <div style={{ padding: 24, color: 'var(--ag-ink-3)' }}>Cargando configuración...</div>
          )}
          </main>
        </div>

        <FraseDeTrabajo pantalla={tab} timezone={timezone} />

        {/* DOS CHASIS, UNA FUENTE. Las dos navegaciones reciben el MISMO
            `tabs` —rubro, modulos y permisos ya cruzados— y cual se ve lo
            decide el CSS por ancho, no un `if` en JS: asi no hay un momento
            en que el usuario se quede sin ninguna mientras React decide.
            La nav inferior NO se elimina; se oculta donde la sidebar la
            sustituye. */}
        <NavLateral
          tabs={tabs}
          tab={tab}
          onTab={setTab}
          openCount={openCount}
          presencia={esDesktop ? presenciaDico : null}
          pie={esDesktop ? <PieDeSesion controles={controles.filter(c => c.id === 'config')} /> : null}
        />
        <NavInferior tabs={tabs} tab={tab} onTab={setTab} openCount={openCount} />
      </div>
    </ConfirmSlideProvider>
    </ConIntro>
  );
}

/* ─── Iconos ─── */
function DicoIcon() {
  return (
    <svg className="ag-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.5 10.2c.8-1.1 1.8-1.6 3.5-1.6 1.7 0 2.7.5 3.5 1.6" />
      <path d="M8.5 14.1c1 .9 2.1 1.3 3.5 1.3s2.5-.4 3.5-1.3" />
      <circle cx="9.2" cy="11.4" r=".7" fill="currentColor" stroke="none" />
      <circle cx="14.8" cy="11.4" r=".7" fill="currentColor" stroke="none" />
    </svg>
  );
}
function BoxIcon() {
  return (
    <svg className="ag-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  );
}
function AgendaIcon() {
  return (
    <svg className="ag-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}
function PersonalIcon() {
  return (
    <svg className="ag-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    </svg>
  );
}
function CajaIcon() {
  return (
    <svg className="ag-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="8" width="18" height="12" rx="2" />
      <path d="M7 8V6a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2" />
      <line x1="7" y1="13" x2="17" y2="13" />
    </svg>
  );
}
function MesasIcon() {
  return (
    <svg className="ag-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="7" cy="7" r="3" />
      <circle cx="17" cy="7" r="3" />
      <rect x="4" y="14" width="16" height="6" rx="1.5" />
    </svg>
  );
}
function StockIcon() {
  return (
    <svg className="ag-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 7h18v13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
      <path d="M3 7l2-4h14l2 4" />
      <path d="M9 11h6" />
    </svg>
  );
}
function MoneyIcon() {
  return (
    <svg className="ag-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="M6 12h.01M18 12h.01" />
    </svg>
  );
}
function ChartIcon() {
  return (
    <svg className="ag-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 3v18h18" />
      <path d="M7 15l4-5 3 3 5-7" />
    </svg>
  );
}
function BagIcon() {
  return (
    <svg className="ag-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 10h16" />
      <path d="M5 10v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-9" />
      <path d="M9 10V7a3 3 0 0 1 6 0v3" />
    </svg>
  );
}
