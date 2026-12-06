import { Suspense, useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Icon, formatInt, optimizeImage, originalImageUrl, disableImageTransforms, probeImageTransforms, waPhone } from "../lib/utils";
import { preloadImages } from "../lib/preloadImages";
import { fetchCatalog, submitOrder, validateCouponPublic } from "../lib/catalogService";
import { fetchMpStatusPublic, createMpPreference } from "../services/paymentIntegrations";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";
import { getGuestUser } from "../lib/guestUser.js";
import business, { waLink } from "@business";
import { paymentLabel, paymentIcon } from "../lib/payments";
import { buildCatalogDisplayGroups, matchesCatalogCategory, buildCatalogDealParents } from "../lib/catalogCategories";

// ── Extracted components ──
import WelcomeSplash from "../catalog-pro/WelcomeSplash";
import BirthdayGift from "../catalog-pro/BirthdayGift";
import { addActiveOrder } from "../lib/activeOrders";
import "../catalog-pro/tokens.css";
import HomeConPlantilla from "../catalog-pro/plantillas/HomeConPlantilla";
import useMarcaGlobal from "../catalog-pro/plantillas/useMarcaGlobal";
import usePantallasDePlantilla, { PantallasDePlantillaContext, useSlugDelTenant } from "../catalog-pro/plantillas/pantallasDePlantilla";
import { plantillaEfectiva } from "../lib/plantillaConfig";
import { requiereOpciones, sugerenciaRapida, ahoraEnZona } from "../lib/opcionesPedido";
import ComboAviso from "../catalog-pro/ComboAviso";
import { urlWhatsAppDePedido, guardarConfirmacion, leerConfirmacion, borrarConfirmacion } from "../lib/confirmacionPedido";
import AgeGate from "../catalog-pro/AgeGate";
import WhatsAppFloat from "../catalog-pro/WhatsAppFloat";
import { ensureMusic, stopMusic, configureMusic } from "../catalog-pro/catalogMusic";
import ProductDetailScreenPro from "../catalog-pro/ProductDetailScreen";
import FamilyScreenPro from "../catalog-pro/FamilyScreen";
import SearchScreenPro from "../catalog-pro/SearchScreen";
import CategoryScreenPro from "../catalog-pro/CategoryScreen";
import CartScreenPro from "../catalog-pro/CartScreen";
import CheckoutScreenPro from "../catalog-pro/CheckoutScreen";
import OrdersScreenPro from "../catalog-pro/OrdersScreen";
import { useToast } from "../hooks/useToast";
import useAndroidBack from "../hooks/useAndroidBack";
import ConfirmationAnimation from "../components/catalog/ConfirmationAnimation";
import OrderSentView from "../components/catalog/OrderSentView";
import { datosParaGuardarEnPerfil } from "../lib/perfilCheckout";

// ── Shared constants ──
import {
  avatarColors, CAT_GROUPS as FALLBACK_CAT_GROUPS,
  DAILY_DEALS, DEAL_PCT,
  fallbackSettings, fallbackProducts,
  haversine, calcDeliveryCost, CHECKOUT_STEPS, DEFAULT_FORM
} from "../constants/catalogConstants";
import { origenDelEnvio, estimarEnvio, catalogoActivo, esEnvioGratis, evaluarZona } from "../modules/origenDelEnvio";
import { computeAvailability } from "../lib/stockAvailability";
import { applyTenantHead } from "../lib/tenantHead";
import { leadHoras, fechaYMinutos, estadoDelLocal, horasDisponibles, entregaReal } from "../modules/pedidosProgramados";
import { getTenantSlugSync, resolveTenantSlug } from "../lib/activeTenant";
import { lazyReload } from "../lib/lazyReload";
import useFeature from "../hooks/useFeature";
import { MonedaCatalogoProvider, useMoneda } from "../catalog-pro/MonedaCatalogo";
import { redondearMoneda } from "../lib/moneda";
import { evaluarCupon, mensajeCupon } from "../lib/cupones";

const PlantillaCiudadanos = lazyReload(() => import("../catalog-pro/plantillas/ciudadanos/PlantillaCiudadanos"));
const PlantillaCdm = lazyReload(() => import("../catalog-pro/plantillas/cdm/PlantillaCdm"));

// El provider de moneda necesita `settings`, que se carga adentro: el contenido
// los avisa hacia arriba y el provider envuelve TODAS las vistas (carga, ficha,
// carrito, checkout, confirmacion) sin tocar cada return.
export default function Catalog() {
  const [settingsMoneda, setSettingsMoneda] = useState(null);
  // Estetica de la plantilla exclusiva en ficha, carrito, checkout y confirmacion:
  // vive aca (y no en CatalogContenido) para cubrir todos sus early returns.
  const slug = useSlugDelTenant();
  const decoraciones = usePantallasDePlantilla({ plantilla: settingsMoneda?.catalog_template, slug });
  // CDM tiene una portada propia; el resto de tenants conserva su catalogo.
  if ((slug || getTenantSlugSync()) === "cdm") {
    return (
      <Suspense fallback={<p className="cp-root" role="status">Cargando...</p>}>
        <PlantillaCdm />
      </Suspense>
    );
  }
  // La fundacion tiene una portada institucional independiente del catalogo.
  if ((slug || getTenantSlugSync()) === "ciudadanosdelmundo") {
    return (
      <Suspense fallback={<p className="cp-root" role="status">Cargando…</p>}>
        <PlantillaCiudadanos />
      </Suspense>
    );
  }
  return (
    <MonedaCatalogoProvider settings={settingsMoneda}>
      <PantallasDePlantillaContext.Provider value={decoraciones}>
        <CatalogContenido onSettings={setSettingsMoneda} />
      </PantallasDePlantillaContext.Provider>
    </MonedaCatalogoProvider>
  );
}

function CatalogContenido({ onSettings }) {
  const navigate = useNavigate();
  const { tasa: tasaVista, principal: monedaPrincipal, texto: textoMoneda } = useMoneda();
  const { user, profile, addresses, isFavorite, toggleFavorite, getOrderHistory, phoneSession, session, sessionLogout, updateProfile, perfilListo } = useAuth();

  // --- Feature flags ---
  const ffGift = useFeature('GIFT_MODE');
  const ffPush = useFeature('PUSH_NOTIFICATIONS');
  const ffDeals = useFeature('DAILY_DEALS');
  const ffWhatsapp = useFeature('WHATSAPP');

  // --- Estado de datos ---
  // Hidratacion inicial desde cache local (fix jun 2026): sin esto, el primer
  // render usa fallbackSettings → se ve la letra "M" hasta que llega el logo
  // real de la DB. Con cache, desde la 2da visita la identidad pinta al instante.
  const [sett, setSett] = useState(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('cp_sett_cache') || 'null');
      return cached ? { ...fallbackSettings, ...cached } : fallbackSettings;
    } catch { return fallbackSettings; }
  });
  useEffect(() => { onSettings?.(sett); }, [sett, onSettings]);
  useMarcaGlobal(sett); // la marca de la plantilla tambien en ficha, carrito y checkout
  const [products, setProducts] = useState([]);
  const [suggestions, setSuggestions] = useState([]); // get_catalog.suggestions (0135)
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const { toast, ToastContainer } = useToast();
  const [error, setError] = useState(null);
  const [serverNow, setServerNow] = useState(null); // hora del servidor para validar horarios
  // serverNow se fija al cargar; el reloj tiene que seguir corriendo si el
  // cliente deja el catalogo abierto (la mini app de Telegram queda minimizada).
  const serverNowCargadoEn = useRef(0);
  const ahoraDelServidor = useCallback(
    () => (serverNow ? new Date(serverNow.getTime() + (Date.now() - serverNowCargadoEn.current)) : new Date()),
    [serverNow],
  );
  const catGroups = useMemo(
    () => buildCatalogDisplayGroups(sett.cat_groups, FALLBACK_CAT_GROUPS, products, {
      catalog_profile: sett.catalog_profile, vertical: sett.vertical,
    }),
    [sett.cat_groups, sett.catalog_profile, sett.vertical, products],
  );
  const subToParent = useMemo(
    () => buildCatalogDealParents(Array.isArray(sett.cat_groups) ? sett.cat_groups : FALLBACK_CAT_GROUPS),
    [sett.cat_groups],
  );

  // --- Estado de UI ---
  const [selCat, setSelCat] = useState("Todos");
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [cpDetail, setCpDetail] = useState(null); // producto en pantalla Detalle (catalog-pro)
  const [cpFamily, setCpFamily] = useState(null); // familia abierta (varios sabores en una pantalla)
  const [cpScreen, setCpScreen] = useState(null); // null | "search" | { type:"category", name, displayName }
  const [cpTip, setCpTip] = useState(0); // % propina elegido (presets). Ignorado si cpTipCustom != null
  const [cpTipCustom, setCpTipCustom] = useState(null); // monto fijo de propina en $ (null = usa %)
  const [showCk, setShowCk] = useState(false);
  // Si volvio de WhatsApp y la pagina se recargo, la confirmacion del pedido se
  // restaura en vez de dejar un carrito vacio sin contexto.
  const [restaurada] = useState(leerConfirmacion);
  const [sent, setSent] = useState(Boolean(restaurada));
  const [orderId, setOrderId] = useState(restaurada?.orderId || null);
  const [orderResp, setOrderResp] = useState(restaurada?.respuesta || null); // respuesta del servidor: total final, tasa, envio pendiente
  const [sending, setSending] = useState(false);
  // MP Checkout Pro: si hay integración activa, redirigimos al init_point.
  // Si no, fallback al flujo manual (alias + comprobante).
  const [mpConnected, setMpConnected] = useState(false);
  // Orden ya creada esperando pago MP: si la preference fallo, reintentamos
  // con el mismo orderId para no duplicar pedidos.
  const [mpPendingOrderId, setMpPendingOrderId] = useState(null);
  // Si el carrito cambia, la orden pendiente queda obsoleta (totales distintos)
  useEffect(() => { setMpPendingOrderId(null); }, [cart]);
  const [orderErr, setOrderErr] = useState("");
  const [form, setForm] = useState({ ...DEFAULT_FORM });
  const [sentItems, setSentItems] = useState(restaurada?.items || []); // lineas del pedido enviado (para el mensaje de WhatsApp)
  const [sentForm, setSentForm] = useState(restaurada?.form || null); // snapshot del form al confirmar (el form vivo se resetea)
  const [scheduleMode, setScheduleMode] = useState("now"); // "now" | "later"
  const [ckStep, setCkStep] = useState(0); // 0=Datos, 1=Entrega, 2=Pago, 3=Resumen
  const [faqOpen, setFaqOpen] = useState(null); // índice de FAQ abierta
  const [receiptFile, setReceiptFile] = useState(null); // comprobante subido
  const [receiptPreview, setReceiptPreview] = useState(null);
  const [receiptStatus, setReceiptStatus] = useState(""); // "" | "ok" | "error"
  // waitingReceipt / waitTimer removed in FASE 3 cleanup. The 60s verification
  // window was replaced by direct "Pedido enviado" — Mercado Pago will
  // eventually handle payment validation via pasarela instead of this poll.
  const [geoLoading, setGeoLoading] = useState(false);
  const [deliveryCost, setDeliveryCost] = useState(0);
  const [deliveryKm, setDeliveryKm] = useState(null);
  // Lugar (partido) de la direccion cuando cae fuera de la zona de entrega.
  const [zonaFuera, setZonaFuera] = useState(null);
  const [calcingDelivery, setCalcingDelivery] = useState(false);
  const [confirmAnim, setConfirmAnim] = useState(false); // animación de confirmación

  // Origen del envio: la ubicacion que cargo el duenio (get_catalog ->
  // store_lat/lng). No hay predeterminada: sin ella el catalogo no toma
  // pedidos (lo rechaza la base, 0083) y aca no se abre el checkout.
  const origenEnvio = useMemo(
    () => origenDelEnvio(sett),
    [sett?.store_lat, sett?.store_lng], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const tomaPedidos = catalogoActivo(sett);

  // Costo por km con los escalones del tenant (settings.delivery_pricing). El
  // checkout recibe esta y no la de constants: esa, llamada sin pricing,
  // cobraba los escalones default al elegir una direccion guardada.
  const costoDelEnvio = useCallback(
    (km) => calcDeliveryCost(km, sett?.delivery_pricing),
    [sett?.delivery_pricing],
  );

  // Zona de entrega: guarda en que lugar cae la direccion si queda afuera.
  // Solo 'fuera' bloquea; 'desconocida' (Nominatim sin partido) deja pasar y
  // decide el negocio.
  const aplicarZona = useCallback((detalle) => {
    const zona = evaluarZona(detalle, sett?.delivery_zone);
    setZonaFuera(zona.estado === 'fuera' ? (zona.lugar || 'esa zona') : null);
  }, [sett?.delivery_zone]);

  // Para direcciones que ya traen coordenadas (guardadas): ubica el texto y
  // evalua la zona SIN tocar el costo ni los km.
  const verificarZona = useCallback(async (address) => {
    if (!sett?.delivery_zone?.partidos?.length || !address) return;
    try {
      const r = await estimarEnvio(address, {
        origen: origenEnvio, country: sett?.country, pricing: sett?.delivery_pricing,
      });
      aplicarZona(r?.address);
    } catch { /* sin red: no se bloquea */ }
  }, [origenEnvio, sett?.country, sett?.delivery_pricing, sett?.delivery_zone, aplicarZona]);

  // Calcular envío cuando cambia la dirección
  const estimateDelivery = useCallback(async (address) => {
    if (!address || address.length < 5) { setDeliveryCost(0); setDeliveryKm(null); setZonaFuera(null); return; }
    setCalcingDelivery(true);
    try {
      const cotizado = await estimarEnvio(address, {
        origen: origenEnvio,
        country: sett?.country,
        pricing: sett?.delivery_pricing,
      });
      if (cotizado) {
        setDeliveryKm(cotizado.km);
        setDeliveryCost(cotizado.cost);
        // Solo 'fuera' bloquea: si Nominatim no dio un partido reconocible
        // (estado 'desconocida') se deja pasar y decide el negocio.
        const zona = evaluarZona(cotizado.address, sett?.delivery_zone);
        setZonaFuera(zona.estado === 'fuera' ? (zona.lugar || 'esa zona') : null);
      } else {
        setDeliveryCost(0); setDeliveryKm(null); setZonaFuera(null);
      }
    } catch { setDeliveryCost(0); setDeliveryKm(null); setZonaFuera(null); }
    setCalcingDelivery(false);
  }, [origenEnvio, sett?.country, sett?.delivery_pricing, sett?.delivery_zone]);

  // Fecha minima para agendamiento: hoy EN LA ZONA DEL NEGOCIO (toISOString daba
  // la fecha UTC: pasadas las 21:00 en Buenos Aires ya era "manana").
  const minDate = useMemo(
    () => fechaYMinutos(ahoraDelServidor(), sett?.timezone).iso,
    [ahoraDelServidor, sett?.timezone],
  );

  // --- Per-client catalog theming ---
  const catalogTheme = useMemo(() => {
    const b = business.branding || {};
    const style = {};
    if (b.catalogBg) style['--catalog-bg'] = b.catalogBg;
    if (b.catalogCardBg) style['--catalog-card-bg'] = b.catalogCardBg;
    if (b.catalogHeaderBg) style['--catalog-header-bg'] = b.catalogHeaderBg;
    if (b.catalogTextOnBg) style['--catalog-text-on-bg'] = b.catalogTextOnBg;
    if (b.catalogStickyBg) style['--catalog-sticky-bg'] = b.catalogStickyBg;
    if (b.catalogStickyText) style['--catalog-sticky-text'] = b.catalogStickyText;
    return style;
  }, []);

  const [combo, setCombo] = useState(null); // sugerencia ofrecida tras agregar rapido
  const [upsell, setUpsell] = useState(null); // {product, suggestions[]}
  const [ageGatePending, setAgeGatePending] = useState(null); // {product, size} - add diferido por +18
  // Quick reorder: ultimo pedido del user (max 4 items, solo si esta logueado)
  const [lastOrderItems, setLastOrderItems] = useState([]);
  useEffect(() => {
    if (!user) { setLastOrderItems([]); return; }
    getOrderHistory().then(orders => {
      const last = orders?.[0];
      if (!last) return;
      // Parse items: orders.customer guarda JSON con items o usar order_items table
      try {
        const raw = typeof last.customer === "string" ? JSON.parse(last.customer) : last.customer;
        const items = (raw?.items || []).slice(0, 4).map(it => ({ id: it.id, name: it.name, qty: it.qty || 1 }));
        setLastOrderItems(items);
      } catch { setLastOrderItems([]); }
    }).catch(() => setLastOrderItems([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);
  const [couponCode, setCouponCode] = useState("");
  const [coupon, setCoupon] = useState(null); // condiciones de validar_cupon (0144)
  const [couponErr, setCouponErr] = useState("");
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [showTrackerInput, setShowTrackerInput] = useState(false);
  const [trackerCode, setTrackerCode] = useState("");
  const [showMenu, setShowMenu] = useState(false);
  // scheduleTimeErr eliminado — ahora usamos dropdown con horas válidas

  const sf = (k, v) => setForm(p => ({ ...p, [k]: v }));

  // Auto-fill checkout form from profile or guest identity when opening checkout
  useEffect(() => {
    if (!showCk) return;
    if (user && profile) {
      // Logueado: prefill desde profile (datos más confiables)
      setForm(p => ({
        ...p,
        name: p.name || profile.name || "",
        phone: p.phone || profile.phone || "",
        email: p.email || user.email || "",
      }));
    } else {
      // Guest: prefill desde localStorage (último pedido)
      const g = getGuestUser();
      if (g) {
        setForm(p => ({
          ...p,
          name: p.name || g.name || "",
          phone: p.phone || g.phone || "",
          email: p.email || g.email || "",
        }));
      }
    }
  }, [showCk, user, profile]);

  // --- Estado del local y horarios de entrega ---
  // Los calcula src/modules/pedidosProgramados.js en la zona horaria del negocio
  // y entiende horarios que cruzan la medianoche (12:00 a 01:00). Un negocio
  // "por encargo" (settings.lead_time_hours > 0) no ofrece "Ahora": el cliente
  // programa la entrega con esa anticipacion, aunque el local este cerrado.
  const encargoHoras = leadHoras(sett);
  const storeStatus = useMemo(
    () => estadoDelLocal(sett, ahoraDelServidor(), sett?.timezone),
    [sett, ahoraDelServidor],
  );

  const getAvailableHours = useCallback(
    (dateStr) => horasDisponibles({
      settings: sett, fechaISO: dateStr, ahora: ahoraDelServidor(), timezone: sett?.timezone,
    }),
    [sett, ahoraDelServidor],
  );

  // Horas disponibles para la fecha seleccionada (reactivo)
  const availableHours = useMemo(() => getAvailableHours(form.delivery_date), [form.delivery_date, getAvailableHours]);

  // Info del día seleccionado
  const selectedDayInfo = useMemo(() => {
    if (!form.delivery_date || !sett?.store_hours) return null;
    const [y, m, d] = form.delivery_date.split("-").map(Number);
    const selectedDate = new Date(y, m - 1, d);
    const jsDow = selectedDate.getDay();
    const dayIdx = (jsDow + 6) % 7;
    const dayHrs = sett.store_hours[dayIdx];
    const dayNames = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
    if (!dayHrs || dayHrs.closed) return { closed: true, dayName: dayNames[dayIdx] };
    return { closed: false, dayName: dayNames[dayIdx], open: dayHrs.open, close: dayHrs.close };
  }, [form.delivery_date, sett]);

  // Si el local está cerrado, forzar modo "Programar" (también al abrir checkout)
  useEffect(() => {
    if ((!storeStatus.open || encargoHoras > 0) && scheduleMode === "now") setScheduleMode("later");
  }, [storeStatus.open, encargoHoras, showCk]);

  // FASE 3: the 60s countdown + receipt-verification poll were removed.
  // Mercado Pago pasarela will replace this flow.

  // Detectar si hay integración MP activa → redirigir al Checkout Pro en vez de
  // pedir comprobante manual. Si falla, mantenemos flujo manual.
  useEffect(() => {
    let cancelled = false;
    fetchMpStatusPublic()
      .then((status) => { if (!cancelled) setMpConnected(!!status?.active); })
      .catch(() => { if (!cancelled) setMpConnected(false); });
    return () => { cancelled = true; };
  }, []);

  // --- Cargar datos de Supabase al montar ---
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      const data = await fetchCatalog();

      if (data) {
        setSett(data.settings);
        // Identidad en el <head>: index.html se arma en build time, asi que
        // sin esto TODOS los tenants muestran el titulo, el theme-color y el
        // favicon del client con el que se compilo.
        applyTenantHead({ ...data.settings, __slug: await resolveTenantSlug() });
        // Cache de identidad para la proxima carga (anti-flash de logo/tema)
        try {
          const s = data.settings || {};
          localStorage.setItem('cp_sett_cache', JSON.stringify({
            biz_name: s.biz_name, slogan: s.slogan, logo_url: s.logo_url,
            logo_color: s.logo_color, logo_letter: s.logo_letter,
            catalog_theme: s.catalog_theme, catalog_template: s.catalog_template, catalog_template_config: s.catalog_template_config,
          }));
        } catch { /* empty */ }
        setProducts(data.products);
        setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
        if (data.serverNow) { serverNowCargadoEn.current = Date.now(); setServerNow(new Date(data.serverNow)); }
        // Probe if Supabase image transforms are available (Pro plan feature)
        probeImageTransforms(data.settings?.cover_url);
        // Preload hero + first 4 product images for fast LCP
        const criticalUrls = [
          data.settings?.cover_url,
          ...data.products.slice(0, 4).map(p => p.image_url),
        ];
        preloadImages(criticalUrls);
      } else {
        // Si Supabase falla, usamos datos de respaldo
        console.warn("No se pudo conectar a Supabase. Usando datos de respaldo.");
        setProducts(fallbackProducts);
        setError("offline");
      }
      setLoading(false);
    }
    loadData();
  }, []);

  // Agotados: solo el override manual (sold_out_override) de cada producto.
  // La regla por stock de ingredientes necesitaba recipe_ingredients y
  // combo_items, tablas del legacy que el edificio no tiene (eran dos 404 por
  // visita que dejaban el calculo vacio).
  const soldOutIds = useMemo(() => computeAvailability({ recipes: products }), [products]);

  // Restaurar carrito si vuelve del registro
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("hg_cart");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCart(parsed);
          setShowCk(true); // reabrir checkout
        }
        sessionStorage.removeItem("hg_cart");
      }
    } catch {}
  }, []);

  // Categorías madre con descuento del día (usa hora del servidor)
  const dealCats = useMemo(() => {
    if (!ffDeals) return new Set();
    const now = serverNow || new Date();
    const dow = now.getDay(); // 0=Dom, 1=Lun ... 4=Jue
    return new Set(DAILY_DEALS[dow] || []);
  }, [serverNow, ffDeals]);

  // Categorías madre con imagen: prioridad settings > primer producto con foto.
  // Mostramos todas las categorias visibles del backend (no filtramos por
  // matching de subcategorias). Si el admin la creo, aparece. Productos
  // pueden matchear con el nombre madre directamente o con una subcategoria.
  const categories = useMemo(() => {
    const catImgs = sett.cat_images || {};
    const hiddenCats = new Set(sett.hidden_cats || []);
    const catNames = sett.cat_names || {};
    const catData = catGroups
      .filter(g => !hiddenCats.has(g.name))
      .map(g => {
        const customImg = catImgs[g.name];
        const rep = !customImg ? products.find(p => matchesCatalogCategory(p, g) && p.image_url) : null;
        const displayName = catNames[g.name] || g.name;
        return { name: g.name, displayName, icon: g.icon, subs: g.subs, img: customImg || rep?.image_url || null, deal: dealCats.has(g.name) };
      });
    return [{ name: "Todos", icon: "🏠", subs: [], img: catImgs["Todos"] || null, deal: false, displayName: "Todos" }, ...catData];
  }, [products, dealCats, sett, catGroups]);

  // Helper: ¿el producto esta en oferta? Descuento propio (recipes.discount_pct,
  // switch "Tiene descuento" del editor) O deal del dia por categoria madre.
  const hasDeal = useCallback((p) => {
    if (Number(p?.discount_pct) > 0) return true;
    const parent = subToParent[p.category] || p.category;
    return parent ? dealCats.has(parent) : false;
  }, [dealCats, subToParent]);

  // Precio con descuento. El descuento propio PISA al deal del dia (no se
  // acumulan). Mismo Math.round que submit-order valida server-side.
  const getPrice = useCallback((p) => {
    const own = Number(p?.discount_pct) || 0;
    if (own > 0) return redondearMoneda(p.sale_price * (1 - own / 100), sett?.currency);
    const parent = subToParent[p.category] || p.category;
    if (parent && dealCats.has(parent)) return redondearMoneda(p.sale_price * (1 - DEAL_PCT / 100), sett?.currency);
    return p.sale_price;
  }, [dealCats, subToParent, sett?.currency]);

  // Filtrar productos por categoria madre seleccionada.
  // Trim para tolerar trailing spaces en recipe.category (data legacy).
  const filteredProds = useMemo(() => {
    let list = products;
    if (selCat !== "Todos") {
      const group = catGroups.find(g => g.name === selCat);
      if (group) {
        list = list.filter(product => matchesCatalogCategory(product, group));
      }
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(r =>
        r.name?.toLowerCase().includes(q) ||
        r.description?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [selCat, products, searchQuery, catGroups]);

  // avatarColors: definido fuera del componente como constante estática

  // Mapa rápido de cantidades en carrito: O(1) lookup en vez de O(n) find
  const cartQtyMap = useMemo(() => {
    const m = {};
    cart.forEach(i => { m[i.id] = i.qty; });
    return m;
  }, [cart]);

  // Totales del carrito (memoizado). Propina se decide en step 3 (Pago),
  // se calcula sobre subtotal sin descuentos.
  const { cc, discount, ct, tipAmount, ctWithDelivery, envioGratis, costoEnvio, envioPendiente, couponMinimo } = useMemo(() => {
    const cc = cart.reduce((s, i) => s + i.qty, 0);
    const ctBase = cart.reduce((s, i) => s + i.qty * i.price, 0);
    // Mismo calculo que submit-order (src/lib/cupones.js es su espejo). Si el
    // carrito baja del minimo, el cupon queda puesto pero no descuenta.
    const evCupon = coupon ? evaluarCupon(coupon, { subtotal: ctBase, moneda: sett?.currency }) : null;
    const discount = evCupon?.ok ? evCupon.descuento : 0;
    const couponMinimo = evCupon && !evCupon.ok && evCupon.motivo === "minimo" ? evCupon.minimo : null;
    const ct = ctBase - discount;
    // Envio gratis: el pedido que SUPERA el umbral del negocio (0 = sin umbral).
    const envioGratis = esEnvioGratis(ct, sett?.free_delivery_over);
    // Envio a confirmar: el local lo carga despues; el total del pedido es parcial.
    const envioPendiente = form.delivery === "envio" && !envioGratis && sett?.delivery_a_confirmar === true;
    const costoEnvio = form.delivery === "envio" && !envioGratis && !envioPendiente ? deliveryCost : 0;
    const baseTotal = ct + costoEnvio;
    // Propina: monto fijo (cpTipCustom) tiene prioridad sobre el % (cpTip).
    const tipRaw = cpTipCustom != null
      ? cpTipCustom
      : redondearMoneda(ctBase * (cpTip || 0) / 100, sett?.currency);
    // Tope de seguridad: la propina no puede superar el total del pedido.
    const tipAmount = Math.max(0, Math.min(tipRaw, baseTotal));
    const ctWithDelivery = baseTotal + tipAmount;
    return { cc, discount, ct, tipAmount, ctWithDelivery, envioGratis, costoEnvio, envioPendiente, couponMinimo };
  }, [cart, coupon, deliveryCost, form.delivery, cpTip, cpTipCustom, sett?.free_delivery_over, sett?.currency, sett?.delivery_a_confirmar]);

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    setValidatingCoupon(true); setCouponErr("");
    const result = await validateCouponPublic(couponCode, form.email, form.phone);
    setValidatingCoupon(false);
    if (result.ok) { setCoupon(result.cupon); setCouponErr(""); }
    else setCouponErr(mensajeCupon(result.motivo));
  };

  // Obtener cantidad de un producto específico en el carrito (O(1) con mapa)
  const getQty = useCallback((id) => {
    return cartQtyMap[id] || 0;
  }, [cartQtyMap]);

  // Agregar al carrito (memoizado) — usa precio con descuento del día.
  // `e` es opcional: el viewer catalog-pro NO pasa el event al callback.
  // `size` (opcional): { size_label, size_qty, size_price } — viene del
  // ProductDetailScreen cuando la receta tiene presentaciones.
  // `quiet` (4to arg): no muestra el toast individual; lo usa la pantalla de familia
  // para avisar UNA sola vez al agregar varios sabores.
  const addC = useCallback((p, e, size = null, quiet = false, extra = null) => {
    // Permitir signatura (p, size) — si e es un objeto sin stopPropagation, lo tratamos como size.
    if (e && typeof e === "object" && !("stopPropagation" in e) && !size) {
      size = e; e = null;
    }
    e?.stopPropagation?.();
    // Bloqueo por stock: si la receta esta agotada no entra al carrito.
    // Unico punto de entrada al cart → cubre todas las pantallas.
    if (p?.id && soldOutIds.has(p.id)) {
      toast("Producto agotado");
      return;
    }
    // +18 gate: una sola vez por sesion del browser. Si ya confirmo en esta
    // sesion (sessionStorage), no preguntamos mas. Persiste mientras la tab
    // este abierta; si cierra y reabre, vuelve a preguntar.
    if (p?.requires_age_gate) {
      let alreadyConfirmed = false;
      try { alreadyConfirmed = !!sessionStorage.getItem("hg_age_18_cart"); } catch { /* empty */ }
      if (!alreadyConfirmed) {
        setAgeGatePending({ product: p, size });
        return;
      }
    }
    // `extra` (ficha, 0135): opciones elegidas, nota y precio especial de una
    // sugerencia. El precio es solo la vista previa: submit-order lo recalcula.
    const extrasPrice = extra?.extrasPrice || 0;
    const finalPrice = (extra?.unitPrice ?? (size ? size.size_price : getPrice(p))) + extrasPrice;
    const configuracion = extra
      ? JSON.stringify([extra.selection || [], extra.note || "", extra.suggestionId || ""])
      : "";
    const hayConfig = extra && ((extra.selection || []).length || extra.note || extra.suggestionId);
    // Cart key: tamaño, opciones, nota y sugerencia distintos son lineas distintas.
    const partesClave = [size ? size.size_label : "", hayConfig ? configuracion : ""].filter(Boolean);
    const itemKey = partesClave.length ? `${p.id}__${partesClave.join("__")}` : p.id;
    const sufijoOpciones = (extra?.elegidas || []).map((o) => (o.qty > 1 ? `${o.label} x${o.qty}` : o.label)).join(", ");
    const displayName = [p.name, size?.size_label, sufijoOpciones].filter(Boolean).join(" · ");
    if (!quiet) toast(`✓ ${displayName} agregado`);
    setCart(prev => {
      const isNewProduct = !prev.find(i => i.id === itemKey);
      const newCart = isNewProduct
        ? [...prev, {
            id: itemKey, name: displayName, price: finalPrice, qty: 1, img: p.image_url,
            // metadata para el resumen de pedido y el stock
            product_id: p.id,
            size_label: size?.size_label || null,
            size_qty:   size?.size_qty || 1,
            ...(extra?.selection?.length ? { selection: extra.selection } : {}),
            ...(extra?.note ? { note: extra.note } : {}),
            ...(extra?.suggestionId ? { suggestionId: extra.suggestionId } : {}),
          }]
        : prev.map(i => i.id === itemKey ? { ...i, qty: i.qty + 1 } : i);
      if (isNewProduct && p.related_ids && p.related_ids.length > 0) {
        const suggestions = products.filter(x => p.related_ids.includes(x.id));
        if (suggestions.length > 0) setUpsell({ product: p, suggestions: suggestions.slice(0, 3) });
      }
      return newCart;
    });
  }, [products, getPrice, toast, soldOutIds]);

  // Atajo "+" de las tarjetas: un producto con opciones obligatorias no entra
  // sin elegirlas, abre la ficha. El resto se agrega como siempre.
  // Si el producto tiene una sugerencia vigente (papas con el shawarma), un
  // aviso chico ofrece sumarla de un toque; no bloquea ni se repite si ya esta.
  const agregarRapido = (p) => {
    if (requiereOpciones(p)) { setCpScreen(null); setCpDetail(p); window.scrollTo({ top: 0 }); return; }
    addC(p);
    if (p?.requires_age_gate || soldOutIds.has(p?.id)) return;
    const s = sugerenciaRapida(suggestions, p, products, ahoraEnZona(sett?.timezone), getPrice, soldOutIds);
    setCombo(s && !cart.some((i) => i.suggestionId === s.rule.id) ? s : null);
  };
  const sumarCombo = () => {
    if (!combo) return;
    for (let i = 0; i < combo.qty; i++) addC(combo.product, null, null, true, { unitPrice: combo.unitPrice, suggestionId: combo.rule.id });
    toast(`✓ ${combo.product.name} agregado`);
    setCombo(null);
  };
  const cerrarCombo = useCallback(() => setCombo(null), []);

  // Ficha de producto -> carrito: el producto con su configuracion (opciones,
  // nota) y, si la pidio, la sugerencia como linea propia a su precio especial.
  const agregarDesdeFicha = (p, qty, size, extra) => {
    for (let i = 0; i < qty; i++) addC(p, null, size, false, extra);
    if (extra?.suggestion) {
      const { rule, product: sugerido, unitPrice, qty: unidades } = extra.suggestion;
      for (let i = 0; i < unidades; i++) addC(sugerido, null, null, true, { unitPrice, suggestionId: rule.id });
    }
  };

  // Agregar desde upsell y cerrar popup (memoizado)
  const addFromUpsell = useCallback((p) => {
    const finalPrice = getPrice(p);
    setCart(prev => {
      const ex = prev.find(i => i.id === p.id);
      if (ex) return prev.map(i => i.id === p.id ? { ...i, qty: i.qty + 1 } : i);
      return [...prev, { id: p.id, name: p.name, price: finalPrice, qty: 1, img: p.image_url }];
    });
    setUpsell(null);
  }, [getPrice]);

  // Actualizar cantidad en el carrito
  const updQ = (id, nq) => {
    if (nq <= 0) setCart(p => p.filter(i => i.id !== id));
    else setCart(p => p.map(i => i.id === id ? { ...i, qty: nq } : i));
  };

  // Enviar pedido a Supabase
  const send = async () => {
    // Zona de entrega: la direccion ya se ubico y cae fuera de lo que se
    // entrega. El paso 1 ya no deja avanzar; esto cubre volver atras y cambiarla.
    if (form.delivery === "envio" && zonaFuera) {
      setOrderErr(`No entregamos en ${zonaFuera}. ${sett?.delivery_zone?.notice || ""}`.trim());
      return;
    }
    setSending(true); setOrderErr("");

    // Reintento MP: la orden ya existe de un intento anterior que no llego a
    // redirigir. Reusamos el orderId en vez de crear un pedido duplicado.
    if (mpPendingOrderId && form.payment === "mercadopago" && mpConnected) {
      try {
        const pref = await createMpPreference(mpPendingOrderId);
        const target = pref?.init_point || pref?.sandbox_init_point;
        if (target) { window.location.href = target; return; }
      } catch (e) {
        console.warn("Reintento MP fallo:", e);
      }
      setSending(false);
      setOrderErr("No pudimos iniciar el pago en MercadoPago. Probá de nuevo o elegí otro medio de pago.");
      return;
    }
    // Construir dirección completa con piso y notas de referencia
    let fullAddress = form.address || "";
    if (form.delivery === "envio") {
      if (form.address_piso) fullAddress += ` - Piso/Depto: ${form.address_piso}`;
      if (form.address_notas) fullAddress += ` - ${form.address_notas}`;
    }

    // Construir nota con hora programada si aplica
    let finalNote = form.note || "";
    // La madrugada del dia siguiente se guarda con su fecha real (ver entregaReal).
    const entrega = scheduleMode === "later" ? entregaReal(form.delivery_date, form.delivery_time) : null;
    if (entrega && form.delivery_time) {
      const timeTag = `[Hora programada: ${entrega.hhmm}]`;
      finalNote = finalNote ? `${timeTag} ${finalNote}` : timeTag;
    }
    // Agregar monto de cambio para efectivo
    if (form.payment === "efectivo" && form.change_amount) {
      const changeTag = form.change_amount === "justo" ? "[Pago justo]" : `[Paga con $${form.change_amount}]`;
      finalNote = finalNote ? `${changeTag} ${finalNote}` : changeTag;
    }

    // Telefono normalizado a E.164 AR (549...) en ORIGEN: guardamos el dato
    // limpio en la DB en vez de depender de normalizar al mostrar. El matching
    // por sufijo (phone_key en las RPCs) tolera datos viejos en crudo, asi que
    // esto no fragmenta nada. Si viene vacio/invalido, cae al valor crudo y que
    // la validacion (phoneNumber) lo rechace.
    const normalizedPhone = waPhone(form.phone, sett?.country) || form.phone;

    const orderData = {
      customer: form.name,
      phone: normalizedPhone,
      email: user ? user.email : form.email,
      delivery: form.delivery,
      payment: form.payment,
      payment_account_id: form.payment_account_id || null,
      address: fullAddress,
      note: finalNote,
      is_gift: form.is_gift,
      gift_note: form.is_gift ? form.gift_note : '',
      coupon_id: coupon?.id || null,
      discount: discount,
      delivery_cost: costoEnvio,
      tip_pct: cpTipCustom != null
        ? ((ct + discount) > 0 ? Math.round(tipAmount / (ct + discount) * 100) : 0)
        : (cpTip || 0),
      tip_amount: tipAmount,
      total: ctWithDelivery,
      delivery_date: entrega ? (entrega.fechaISO || null) : null,
      user_id: user?.id || null,
      // Informativo: la tasa que vio el cliente. El servidor congela la suya y avisa si cambio.
      ...(tasaVista?.rate ? { fx_visto: tasaVista.rate } : {}),
      items: cart.map(i => ({
        // product_id: la clave del carrito (i.id) puede llevar tamaño u opciones.
        recipeId: i.product_id || i.id,
        qty: i.qty,
        unitPrice: i.price,
        // 0135: el servidor valida y recalcula el precio; solo viajan si existen.
        ...(i.selection?.length ? { selection: i.selection } : {}),
        ...(i.note ? { note: i.note } : {}),
        ...(i.suggestionId ? { suggestionId: i.suggestionId } : {}),
      }))
    };

    const result = await submitOrder(orderData);
    setSending(false);

    if (result?.ok) {
      // OJO: la fecha de cumpleanos del form no se guarda. Hasta el 29/sep aca
      // habia un upsert a `customers`, tabla del legacy que el edificio no
      // tiene: fallaba en silencio. Si se quiere, va en submit-order.

      // ── MercadoPago Checkout Pro (pasarela) ──────────────────────────────
      // Si MP está conectada (payment_integrations) y el cliente eligió MP,
      // creamos preference y redirigimos al init_point. No cargamos comprobante.
      if (form.payment === "mercadopago" && mpConnected && result.orderId) {
        try {
          const pref = await createMpPreference(result.orderId);
          const target = pref?.init_point || pref?.sandbox_init_point;
          if (target) {
            // No reseteamos UI: el cliente vuelve via back_urls a /pago/*
            window.location.href = target;
            return;
          }
          console.warn("createMpPreference: sin init_point");
        } catch (e) {
          console.warn("createMpPreference falló:", e);
        }
        // El pago online es obligatorio: NO mostramos "pedido enviado" si no
        // pudimos redirigir a MP. Guardamos el orderId para reintentar.
        setMpPendingOrderId(result.orderId);
        setOrderErr("No pudimos iniciar el pago en MercadoPago. Probá de nuevo o elegí otro medio de pago.");
        return;
      }

      const isDigital = form.payment === "transferencia" || form.payment === "mercadopago";
      // Si pagó con transferencia/MP y subió comprobante, subirlo al storage + notificar
      if (receiptFile && result.orderId && isDigital) {
        try {
          const ext = receiptFile.name.split(".").pop() || "jpg";
          const path = `receipts/${result.orderId}.${ext}`;
          await supabase.storage.from("receipts").upload(path, receiptFile, { upsert: true });
          await supabase.from("orders").update({ receipt_url: path }).eq("id", result.orderId);
          // Notificar al grupo admin via webhook
          try {
            const webhookUrl = import.meta.env.VITE_CUSTOMER_WEBHOOK;
            if (webhookUrl) {
              await fetch(webhookUrl, {
                method: "POST",
                headers: { "Content-Type": "text/plain;charset=utf-8" },
                body: JSON.stringify({
                  type: "receipt",
                  store: business.name,
                  customer: form.name,
                  phone: form.phone,
                  payment: form.payment,
                  total: ctWithDelivery,
                  orderId: result.orderId
                })
              });
            }
          } catch {}
        } catch (e) {
          console.warn("Error subiendo comprobante (no bloquea):", e);
        }
      }
      // Cuenta registrada con perfil incompleto: lo que completo en el checkout
      // se guarda para la proxima. Best effort, nunca cambia el exito del pedido.
      if (user) {
        const paraPerfil = datosParaGuardarEnPerfil(profile, form);
        if (Object.keys(paraPerfil).length > 0) {
          Promise.resolve()
            .then(() => updateProfile(paraPerfil))
            .catch((e) => console.error("guardar perfil tras pedido:", e));
        }
      }
      setOrderId(result.orderId);
      setOrderResp(result);
      const itemsEnviados = cart.map((i) => ({ name: i.name, qty: i.qty, note: i.note || "" }));
      setSentItems(itemsEnviados);
      try { addActiveOrder(result.orderId); } catch { /* ignore */ }
      // Mostrar animación de confirmación
      setConfirmAnim(true);
      setCart([]);
      setSentForm({ ...form });
      setForm({ ...DEFAULT_FORM });
      setScheduleMode("now");
      setCoupon(null); setCouponCode("");
      setCkStep(0);
      setReceiptFile(null); setReceiptPreview(null); setReceiptStatus("");
      // Después de la animación del corazón (2.5s), entra directo a "Enviado".
      // El timer de 60s de verificación se eliminó — la validación de pago
      // se va a hacer vía pasarela de Mercado Pago en una etapa posterior.
      setTimeout(() => {
        setConfirmAnim(false);
        setSent(true);
      }, 2500);
      // Pedido por WhatsApp (flag del local): se abre solo, en la misma pestana
      // (un window.open despues de un await lo bloquea el navegador movil). El
      // snapshot hace que al volver se vea la confirmacion y no un carrito vacio.
      const urlWsp = urlWhatsAppDePedido({
        settings: sett, orderId: result.orderId, form, items: itemsEnviados, respuesta: result, principal: monedaPrincipal,
      });
      if (urlWsp) {
        guardarConfirmacion({ orderId: result.orderId, respuesta: result, items: itemsEnviados, form: { ...form } });
        window.location.href = urlWsp;
      }
    } else {
      // Mensaje util del server si existe (rate limit, producto no disponible,
      // cuenta de pago invalida...) — antes se descartaba y el cliente veia
      // siempre el generico (Sprint 4).
      console.error("Pedido no se guardó en Supabase:", result?.error);
      // El servidor rechazo el cupon (vencio, se agoto, no llega al minimo):
      // se saca del pedido y el motivo queda junto al campo del cupon.
      if (result?.cupon) { setCoupon(null); setCouponErr(result.error || mensajeCupon(result.cupon)); }
      setOrderErr(result?.error || "No pudimos procesar tu pedido. Revisá tu conexión e intentá de nuevo.");
    }
  };

  // Sonido al confirmar pedido (asset compartido, desacoplado de la alarma del admin)
  useEffect(() => {
    if (confirmAnim) {
      try { const a = new Audio("/order-confirmed.mp3"); a.play().catch(() => {}); } catch {}
    }
  }, [confirmAnim]);

  // Musica ambiente del catalogo (loop bajo). Se pausa al salir del catalogo.
  useEffect(() => {
    configureMusic({ url: sett?.music_url, enabled: sett?.catalog_music !== false, volume: sett?.music_volume });
    ensureMusic();
  }, [sett?.music_url, sett?.catalog_music, sett?.music_volume]);
  useEffect(() => () => stopMusic(), []);

  // --- VISTA: CARGANDO ---
  // Splash de bienvenida arriba del catalogo durante el primer load.
  // Sobre tokens del tema (no mas sombras grises).

  // --- VISTA: ANIMACIÓN DE CONFIRMACIÓN ---
  // ── Boton atras del telefono = un paso atras DENTRO de la app ──
  // Pila de capas navegables (la de mas abajo primero, la superior al final).
  // El back del sistema cierra la superior en vez de salir del catalogo.
  const backLayers = [];
  if (cpScreen) backLayers.push(() => setCpScreen(null));
  if (cpDetail) backLayers.push(() => setCpDetail(null));
  if (cpFamily) backLayers.push(() => setCpFamily(null));
  if (showCart) backLayers.push(() => setShowCart(false));
  if (showCk) {
    backLayers.push(() => { setShowCk(false); setCkStep(0); });
    for (let i = 0; i < ckStep; i++) backLayers.push(() => setCkStep(s => Math.max(0, s - 1)));
  }
  if (sent) backLayers.push(() => { setSent(false); setOrderId(null); setShowCk(false); borrarConfirmacion(); });
  if (upsell) backLayers.push(() => setUpsell(null));
  if (ageGatePending) backLayers.push(() => setAgeGatePending(null));
  if (showMenu) backLayers.push(() => setShowMenu(false));
  if (showTrackerInput) backLayers.push(() => setShowTrackerInput(false));
  useAndroidBack(backLayers.length, backLayers[backLayers.length - 1]);

  if (confirmAnim) return <ConfirmationAnimation />;

  // --- VISTA: PEDIDO ENVIADO ---
  if (sent) return <OrderSentView orderId={orderId} respuesta={orderResp} items={sentItems} form={sentForm || form} receiptFile={receiptFile} settings={sett} onReset={() => { borrarConfirmacion(); setSent(false); setOrderId(null); setOrderResp(null); setShowCk(false); }} />;

  // --- VISTA: CATALOGO SIN UBICACION ---
  // El negocio no cargo desde donde sale el envio: no se arma un pedido que la
  // base va a rechazar.
  if (showCk && !tomaPedidos) {
    return (
      <div className="cp-root" style={{
        minHeight: "100dvh", display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center", gap: 12,
        padding: 24, background: "var(--bg)", color: "var(--tx)", textAlign: "center",
      }}>
        <div style={{ fontFamily: "var(--font-heading)", fontSize: 20 }}>Todavía no tomamos pedidos</div>
        <p style={{ margin: 0, maxWidth: 320, fontSize: 14, lineHeight: 1.5, color: "var(--t2)" }}>
          {sett.biz_name || "Este local"} está terminando de configurar su local. Volvé a intentar más tarde.
        </p>
        <button
          onClick={() => { setShowCk(false); setCkStep(0); }}
          style={{
            marginTop: 8, padding: "12px 20px", borderRadius: 12, border: "none",
            background: "var(--ac)", color: "#fff", fontWeight: 700, fontSize: 14,
            cursor: "pointer", fontFamily: "inherit",
          }}
        >Volver al catálogo</button>
      </div>
    );
  }

  // --- VISTA: CHECKOUT STEPPER ---
  if (showCk) {
    return (
      <CheckoutScreenPro
        step={ckStep}
        onStepChange={setCkStep}
        onClose={() => { setShowCk(false); setCkStep(0); }}
        user={user}
        profile={profile}
        perfilListo={perfilListo}
        form={form}
        sf={sf}
        navigate={navigate}
        settings={sett}
        scheduleMode={scheduleMode}
        setScheduleMode={setScheduleMode}
        storeStatus={storeStatus}
        minDate={minDate}
        availableHours={availableHours}
        selectedDayInfo={selectedDayInfo}
        storeHours={sett?.store_hours}
        leadHoras={encargoHoras}
        getAvailableHours={getAvailableHours}
        addresses={addresses}
        geoLoading={geoLoading}
        setGeoLoading={setGeoLoading}
        estimateDelivery={estimateDelivery}
        calcingDelivery={calcingDelivery}
        deliveryCost={envioGratis || envioPendiente ? 0 : deliveryCost}
        envioAConfirmar={envioPendiente}
        envioGratis={envioGratis && form.delivery === "envio"}
        zonaFuera={zonaFuera}
        zonaAviso={sett?.delivery_zone?.notice || null}
        aplicarZona={aplicarZona}
        verificarZona={verificarZona}
        setDeliveryCost={setDeliveryCost}
        deliveryKm={deliveryKm}
        setDeliveryKm={setDeliveryKm}
        haversine={haversine}
        STORE_LAT={origenEnvio?.lat}
        STORE_LNG={origenEnvio?.lng}
        calcDeliveryCost={costoDelEnvio}
        mpConnected={mpConnected}
        paymentIcon={paymentIcon}
        paymentLabel={paymentLabel}
        receiptFile={receiptFile}
        setReceiptFile={setReceiptFile}
        receiptPreview={receiptPreview}
        setReceiptPreview={setReceiptPreview}
        receiptStatus={receiptStatus}
        cart={cart}
        ct={ct}
        ctWithDelivery={ctWithDelivery}
        discount={discount}
        coupon={coupon}
        couponCode={couponCode}
        setCouponCode={setCouponCode}
        setCoupon={setCoupon}
        applyCoupon={applyCoupon}
        validatingCoupon={validatingCoupon}
        couponErr={couponErr}
        setCouponErr={setCouponErr}
        couponMinimo={couponMinimo}
        ffGift={ffGift}
        tip={cpTip}
        setTip={setCpTip}
        tipCustom={cpTipCustom}
        setTipCustom={setCpTipCustom}
        tipCap={ct + costoEnvio}
        tipAmount={tipAmount}
        orderErr={orderErr}
        sending={sending}
        onSubmit={send}
      />
    );
  }

  // --- VISTA: CARRITO ---
  if (showCart) return (
    <CartScreenPro
      items={cart}
      subtotal={cart.reduce((s, i) => s + i.qty * i.price, 0)}
      onBack={() => setShowCart(false)}
      onUpdateQty={(id, qty) => updQ(id, qty)}
      onSeguirAgregando={() => setShowCart(false)}
      onContinue={() => { setShowCart(false); setShowCk(true); }}
      topProducts={products.slice(0, 8)}
      onAddProduct={(p) => addC(p)}
      minOrder={Number(sett?.min_order_amount) || 0}
      form={form}
      sf={(k, v) => setForm(prev => ({ ...prev, [k]: v }))}
      ffGift={ffGift}
    />
  );

  const isOpen = !tomaPedidos ? false : sett.store_open === false ? false : storeStatus.open;

  // --- VISTA PRINCIPAL: CATÁLOGO PRO (Fase 1) ---
  // Horario de HOY para el header ("Abierto · 18:00 a 23:00")
  const todayHours = (() => {
    const hrs = sett?.store_hours;
    if (!hrs) return null;
    const now = serverNow || new Date();
    const today = hrs[(now.getDay() + 6) % 7];
    if (!today || today.closed || !today.open || !today.close) return null;
    return `${today.open} a ${today.close}`;
  })();

  // Cuando esta CERRADO: a que hora abrimos (proxima apertura) para que el
  // cliente sepa cuando volver. Busca el proximo dia con horario (hoy si aun
  // no abrio, sino manana o el dia que corresponda).
  const nextOpenHint = (() => {
    const hrs = sett?.store_hours;
    if (!hrs) return null;
    const now = serverNow || new Date();
    const dayNames = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
    const idxToday = (now.getDay() + 6) % 7;
    const curMin = now.getHours() * 60 + now.getMinutes();
    const toMin = (t) => { const [h, m] = String(t).split(":").map(Number); return h * 60 + (m || 0); };
    for (let d = 0; d < 8; d++) {
      const idx = (idxToday + d) % 7;
      const day = hrs[idx];
      if (!day || day.closed || !day.open) continue;
      if (d === 0 && curMin >= toMin(day.open)) continue; // hoy ya paso la apertura
      const when = d === 0 ? "hoy" : d === 1 ? "mañana" : `el ${dayNames[idx]}`;
      return `abrimos ${when} ${day.open}`;
    }
    return null;
  })();

  const storeForHome = {
    name: sett.biz_name || fallbackSettings.biz_name,
    isOpen,
    hours: todayHours,
    openHint: !tomaPedidos ? "todavía no toma pedidos" : encargoHoras > 0 ? "pedidos por encargo" : nextOpenHint,
    logoLetter: sett.logo_letter || fallbackSettings.logo_letter,
    logoColor: sett.logo_color || fallbackSettings.logo_color,
    logoUrl: sett.logo_url || null,
  };

  return (
    <>
      <HomeConPlantilla settings={sett}
        store={storeForHome}
        userName={session?.firstName || (form.name ? form.name.split(" ")[0] : null)}
        session={session}
        onLogout={sessionLogout}
        products={products}
        categories={categories}
        cart={cart}
        cartCount={cc}
        cartTotal={ct}
        hasDeal={hasDeal}
        dealPrice={getPrice}
        soldOutIds={soldOutIds}
        onAddToCart={agregarRapido}
        onDecCart={(productId) => {
          const item = cart.find(i => i.id === productId);
          if (item) updQ(item.id, item.qty - 1);
        }}
        onRemoveCart={(productId) => updQ(productId, 0)}
        onOpenCart={() => setShowCart(true)}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        lastOrderItems={lastOrderItems}
        onReorder={(items) => {
          items.forEach(it => {
            const prod = products.find(p => p.id === it.id);
            if (prod) for (let i = 0; i < (it.qty || 1); i++) addC(prod);
          });
          setShowCart(true);
        }}
        onSelectProduct={(p) => { setCpDetail(p); window.scrollTo({ top: 0 }); }}
        onSelectFamily={(f) => { setCpFamily(f); window.scrollTo({ top: 0 }); }}
        onOpenAccount={(tab) => navigate(tab ? `/mi-cuenta?tab=${tab}` : "/mi-cuenta")}
      />
      <ComboAviso sugerencia={combo} formato={textoMoneda} onSumar={sumarCombo} onCerrar={cerrarCombo} />
      {cpScreen === "orders" && (
        <OrdersScreenPro
          loadOrders={getOrderHistory}
          onBack={() => setCpScreen(null)}
          onTrack={(id) => navigate(`/order/${id}`)}
        />
      )}
      {cpScreen === "search" && (
        <SearchScreenPro
          products={products}
          categories={categories}
          hasDeal={hasDeal}
          dealPrice={getPrice}
          soldOutIds={soldOutIds}
          onBack={() => setCpScreen(null)}
          onSelectProduct={(p) => { setCpScreen(null); setCpDetail(p); }}
          onSelectCategory={(name) => { const cat = categories.find(c => c.name === name); setCpScreen({ type: "category", name, displayName: cat?.displayName || name, subs: cat?.subs || [] }); }}
          onAddToCart={agregarRapido}
        />
      )}
      {cpScreen && cpScreen.type === "category" && (
        <CategoryScreenPro
          categoryName={cpScreen.name}
          displayName={cpScreen.displayName}
          products={products.filter(p => matchesCatalogCategory(p, cpScreen))}
          hasDeal={hasDeal}
          dealPrice={getPrice}
          soldOutIds={soldOutIds}
          onBack={() => setCpScreen(null)}
          onOpenSearch={() => setCpScreen("search")}
          onSelectProduct={(p) => setCpDetail(p)}
          onAddToCart={agregarRapido}
        />
      )}
      {cpDetail && (
        <ProductDetailScreenPro
          product={cpDetail}
          sinOpiniones={plantillaEfectiva(sett) !== "default"}
          soldOutIds={soldOutIds}
          hasDeal={hasDeal}
          dealPrice={getPrice}
          related={(cpDetail.related_ids || [])
            .map(id => products.find(x => x.id === id))
            .filter(Boolean)
            .concat(products.filter(x => x.category === cpDetail.category && x.id !== cpDetail.id))
            .slice(0, 4)}
          onBack={() => setCpDetail(null)}
          onSelectRelated={(p) => { setCpDetail(p); window.scrollTo({ top: 0 }); }}
          suggestions={suggestions}
          allProducts={products}
          timezone={sett.timezone}
          onAddToCart={(p, qty = 1, size = null, extra = null) => {
            // +18: si pendiente confirmacion, abrir solo el modal y diferir el resto.
            // El onConfirm del AgeGate cierra detail y abre cart despues.
            let alreadyConfirmed = false;
            try { alreadyConfirmed = !!sessionStorage.getItem("hg_age_18_cart"); } catch { /* empty */ }
            if (p?.requires_age_gate && !alreadyConfirmed) {
              setAgeGatePending({ product: p, size, qty, extra, fromDetail: true });
              return;
            }
            agregarDesdeFicha(p, qty, size, extra);
            setCpDetail(null);
            setShowCart(true);
          }}
        />
      )}
      {cpFamily && (
        <FamilyScreenPro
          family={cpFamily}
          soldOutIds={soldOutIds}
          hasDeal={hasDeal}
          dealPrice={getPrice}
          onBack={() => setCpFamily(null)}
          onAddToCart={(p, qty = 1) => {
            // Una llamada por sabor; cada uno entra como linea propia, igual que en el detalle.
            for (let i = 0; i < qty; i++) addC(p, null, null, true);
          }}
          onConfirm={(units) => {
            toast(units === 1 ? "✓ 1 producto agregado" : `✓ ${units} productos agregados`);
            setCpFamily(null);
            setShowCart(true);
          }}
        />
      )}
      {ageGatePending && (
        <AgeGate
          title={ageGatePending.product?.name || "este producto"}
          onConfirm={() => {
            try { sessionStorage.setItem("hg_age_18_cart", "1"); } catch { /* empty */ }
            const { product, size, qty = 1, extra = null, fromDetail } = ageGatePending;
            setAgeGatePending(null);
            if (fromDetail) agregarDesdeFicha(product, qty, size, extra);
            else for (let i = 0; i < qty; i++) addC(product, null, size);
            if (fromDetail) {
              setCpDetail(null);
              setShowCart(true);
            }
          }}
        />
      )}
      <WhatsAppFloat whatsapp={sett?.whatsapp} bizName={sett?.biz_name} etiqueta={plantillaEfectiva(sett) !== "default" ? "¿Dudas?" : undefined} />
      {/* logoLetter solo cuando settings ya cargo: evita el flash de la "M"
          antes del logo real en la primera visita (sin cache local) */}
      {/* La plantilla trae su propia intro: no se apilan dos. */}
      {plantillaEfectiva(sett) === "default" && <WelcomeSplash bizName={sett?.biz_name || business.name} logoUrl={sett?.logo_url} logoColor={sett?.logo_color} logoLetter={loading && !sett?.logo_url ? null : sett?.logo_letter} duration={2200} />}
      {/* Regalo de cumpleanos: el server valida birth_date (customers) contra
          hoy; % configurable desde CRM. Solo si hay identidad (login o guest) */}
      <BirthdayGift
        email={user?.email || null}
        phone={phoneSession?.phone || null}
        bizName={sett?.biz_name || business.name}
      />
      <ToastContainer />
    </>
  );
}
