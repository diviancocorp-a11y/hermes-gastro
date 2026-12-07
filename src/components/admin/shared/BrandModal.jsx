/**
 * BrandModal — overlay de personalización accesible desde el avatar del header.
 *
 * Secciones:
 *   · Identidad (nombre, logo: imagen o letra+color)
 *   · Foto de portada
 *   · Carátulas de categorías
 *
 * Autosave debounced — sin botón "Guardar".
 *
 * Props:
 *   open:        bool
 *   onClose:     () => void
 *   settings:    objeto settings actual
 *   setSettings: (s) => void  (refleja el save al state global)
 *   showToast:   (msg) => void
 *   onSave:      (settings) => Promise<settingsGuardados|null>  (guarda por tenant)
 *   onSubirImagen: (file, tipo) => Promise<url|{__error}>  tipo: logo|cover|og|favicon
 *   onCategories: opcional · abre overlay de gestión de categorías
 */
import { memo, useEffect, useRef, useState } from "react";
import { useConfirm } from "../../ConfirmSlideProvider";
import ToggleSwitch from "./forms/ToggleSwitch";
import DecimalInput from "../../ui/DecimalInput";
const COLORS = [
  { h: "#C45D3E", l: "Terracota" },
  { h: "#3A7D44", l: "Verde" },
  { h: "#1565C0", l: "Azul" },
  { h: "#7A2E4A", l: "Borgoña" },
  { h: "#8D6E00", l: "Dorado" },
  { h: "#2D1B0E", l: "Negro" },
];

// El uploader no comprime: WhatsApp descarta imagenes pesadas.
const OG_PESO_AVISO = 1024 * 1024;

function BrandModal({ open, onClose, settings, setSettings, showToast, onSave, onSubirImagen, onSubirAudio, asPage = false }) {
  const [s, setS] = useState({ ...settings });
  const confirmSlide = useConfirm();
  const [section, setSection] = useState('identity'); // 'identity' | 'catalog'
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Sincroniza si se abre y settings cambió desde afuera
  useEffect(() => {
    if (open) setS({ ...settings });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // ─── Autosave debounced ───
  const skipFirst = useRef(true);
  const saveTimer = useRef(null);
  const saveSeq = useRef(0);
  useEffect(() => {
    if (skipFirst.current) { skipFirst.current = false; return; }
    if (!open) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      const mySeq = ++saveSeq.current;
      const saved = await onSave(s);
      if (mySeq !== saveSeq.current) return;
      if (saved) setSettings(saved);
      else showToast("Error al guardar");
    }, 600);
    return () => { if (saveTimer.current) clearTimeout(saveTimer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s]);

  // Sincroniza catalog_theme cuando settings cambia desde afuera (post-save).
  // Sin esto, después del save inicial el chip quedaba "pegado".
  useEffect(() => {
    if (!open) return;
    if (saveTimer.current) return; // hay save pendiente, no pisar
    if (settings?.catalog_theme && settings.catalog_theme !== s.catalog_theme) {
      setS(p => ({ ...p, catalog_theme: settings.catalog_theme }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings?.catalog_theme]);

  const set = (k, v) => setS(p => ({ ...p, [k]: v }));

  // Partidos de la zona de entrega: se escribe como texto libre separado por
  // comas y se parte al salir del campo; si se partiera en cada tecla no se
  // podria tipear la coma.
  const [partidosTxt, setPartidosTxt] = useState(() => (settings?.delivery_zone?.partidos || []).join(', '));
  const zona = s.delivery_zone || { partidos: [], notice: '' };
  const setZona = (patch) => set("delivery_zone", { partidos: [], notice: '', ...zona, ...patch });

  // Upload handlers
  const handleCoverFile = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploadingCover(true);
    const result = await onSubirImagen(file, "cover");
    setUploadingCover(false);
    if (result?.__error) { showToast(result.__error); return; }
    if (result) { set("cover_url", result); showToast("Imagen cargada ✓"); } else { showToast("Error al subir"); }
  };
  const handleLogoFile = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploadingLogo(true);
    const result = await onSubirImagen(file, "logo");
    setUploadingLogo(false);
    if (result?.__error) { showToast(result.__error); return; }
    if (result) { set("logo_url", result); showToast("Logo cargado ✓"); } else { showToast("Error al subir"); }
  };

  // Musica del catalogo: archivo propio del negocio (mp3, hasta 5 MB).
  const [uploadingMusic, setUploadingMusic] = useState(false);
  const handleMusicFile = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    e.target.value = "";
    setUploadingMusic(true);
    const result = await onSubirAudio(file);
    setUploadingMusic(false);
    if (result?.__error) { showToast(result.__error); return; }
    if (result) { set("music_url", result); showToast("Música cargada ✓"); } else { showToast("Error al subir"); }
  };

  // OG image y favicon: mismo uploader, distinto prefijo para reconocerlos en Storage.
  const [uploadingOg, setUploadingOg] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);
  const handleOgFile = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    e.target.value = "";
    if (uploadingOg) return;
    setUploadingOg(true);
    const result = await onSubirImagen(file, "og");
    setUploadingOg(false);
    if (result?.__error) { showToast(result.__error); return; }
    if (result) {
      set("og_image_url", result);
      const pesada = file.size > OG_PESO_AVISO;
      showToast(pesada
        ? `Imagen cargada ✓ Pesa ${(file.size / 1024 / 1024).toFixed(1)} MB: WhatsApp puede no mostrarla, mejor menos de 1 MB.`
        : "Imagen para compartir cargada ✓");
    } else { showToast("Error al subir"); }
  };
  const handleFaviconFile = async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploadingFavicon(true);
    const result = await onSubirImagen(file, "favicon");
    setUploadingFavicon(false);
    if (result?.__error) { showToast(result.__error); return; }
    if (result) { set("favicon_url", result); showToast("Favicon cargado ✓"); } else { showToast("Error al subir"); }
  };

  // QRs: mudado a Operacion (dropdown de perfil → Operacion → QRs dinamicos).
  // Paginas informativas: ahora seccion propia (menu hamburguesa → Paginas).
  const TABS = [
    { id: 'identity', label: 'Identidad' },
    { id: 'catalog',  label: 'Catálogo' },
  ];

  // Metodos de pago del catalogo: ELIMINADO de aca. Las cuentas de pago
  // (Finanzas → Cuentas) son la unica verdad; el checkout deriva de ellas
  // (efectivo implicito + MP + cuentas con scope checkout/ambos).
  // settings.catalog_payment_methods y settings.payment_methods quedaron
  // deprecados (sin UI).

  return (
    <>
      {!asPage && (
        <div
          className={`ag-modal-backdrop ${open ? 'open' : ''}`}
          onClick={onClose}
          aria-hidden={!open}
        />
      )}
      <div
        className={asPage ? 'ag-brand-page' : `ag-modal-sheet ${open ? 'open' : ''}`}
        role={asPage ? undefined : 'dialog'}
        aria-label="Personalización"
        aria-hidden={asPage ? undefined : !open}
      >
        <header className="ag-modal-header">
          <div style={asPage ? { display: 'flex', alignItems: 'center', gap: 10 } : undefined}>
            {asPage && (
              <button type="button" onClick={onClose} aria-label="Volver" style={{
                width: 34, height: 34, borderRadius: 10, border: '1px solid var(--ag-line)',
                background: 'var(--ag-bg-card)', color: 'var(--ag-ink)', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
            )}
            <div>
              <h3>Personalización</h3>
              <p>Marca e imágenes · autosave</p>
            </div>
          </div>
          {!asPage && (
            <button type="button" className="ag-modal-close" onClick={onClose} aria-label="Cerrar">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="18" y1="6"  x2="6"  y2="18"/>
                <line x1="6"  y1="6"  x2="18" y2="18"/>
              </svg>
            </button>
          )}
        </header>

        <div className="ag-modal-tabs">
          {TABS.map(t => (
            <button
              key={t.id}
              type="button"
              className={`ag-modal-tab ${section === t.id ? 'active' : ''}`}
              onClick={() => setSection(t.id)}
            >{t.label}</button>
          ))}
        </div>

        <div className="ag-modal-body">
          <>


          {/* ── IDENTIDAD ── */}
          {section === 'identity' && (
            <div>
              <label className="ag-field-lbl">Nombre del negocio</label>
              <input
                className="ag-field-input"
                value={s.biz_name || ""}
                onChange={e => set("biz_name", e.target.value)}
                placeholder="La Nona Pato"
              />

              <label className="ag-field-lbl" style={{ marginTop: 16 }}>Logo</label>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div style={{
                  width: 64, height: 64, borderRadius: 18, overflow: "hidden",
                  background: s.logo_url ? "transparent" : (s.logo_color || "#C45D3E"),
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: "#fff", fontSize: 26, fontWeight: 700,
                  fontFamily: "'DM Serif Display', serif",
                  flexShrink: 0, boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                }}>
                  {s.logo_url
                    ? <img src={s.logo_url} alt="logo" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover" }} onError={e => { e.target.style.display = 'none' }} />
                    : (s.logo_letter || "N")}
                </div>
                <div style={{ flex: 1, display: 'flex', gap: 8 }}>
                  <label className="ag-btn-primary" style={{ flex: 1 }}>
                    {uploadingLogo ? "Subiendo..." : "Subir logo"}
                    <input type="file" accept="image/*" style={{ display: "none" }} onChange={handleLogoFile} disabled={uploadingLogo} />
                  </label>
                  {s.logo_url && (
                    <button type="button" className="ag-btn-ghost" onClick={() => set("logo_url", "")}>Quitar</button>
                  )}
                </div>
              </div>

              {!s.logo_url && (
                <>
                  <label className="ag-field-lbl" style={{ marginTop: 16 }}>Inicial (si no hay imagen)</label>
                  <input
                    className="ag-field-input"
                    value={s.logo_letter || ""}
                    onChange={e => set("logo_letter", e.target.value.slice(0, 2).toUpperCase())}
                    maxLength={2}
                    style={{ width: 90, textAlign: "center", fontSize: 22, fontWeight: 700 }}
                  />

                  <label className="ag-field-lbl" style={{ marginTop: 16 }}>Color del logo</label>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 8 }}>
                    {COLORS.map(c => (
                      <button
                        type="button"
                        key={c.h}
                        onClick={() => set("logo_color", c.h)}
                        style={{
                          aspectRatio: "1", borderRadius: 12,
                          background: c.h, color: "#fff",
                          fontSize: 16, fontWeight: 700,
                          fontFamily: "'DM Serif Display', serif",
                          border: s.logo_color === c.h ? "3px solid var(--ag-ink)" : "0",
                          cursor: "pointer",
                          display: "flex", alignItems: "center", justifyContent: "center",
                        }}
                        title={c.l}
                      >{s.logo_letter || "N"}</button>
                    ))}
                  </div>
                </>
              )}

              {/* ── Imagen al compartir (settings.og_image_url; la lee api/og) ── */}
              <div className="ag-og-campo">
                <span role="status" className="ag-sr-only">{uploadingOg ? "Subiendo imagen…" : ""}</span>
                <label className="ag-field-lbl" htmlFor="ag-og-input">Imagen al compartir</label>
                <p className="ag-og-ayuda" id="ag-og-ayuda">
                  Es la que aparece cuando compartís el link de tu tienda por WhatsApp o redes.
                  Mejor horizontal, de 1200 × 630 px y de menos de 1 MB, en JPG, PNG o WebP.
                  Si no cargás una, se usa la portada o el logo.
                </p>
                <div className="ag-og-fila">
                  <div className="ag-og-vista">
                    {s.og_image_url
                      ? <img key={s.og_image_url} src={s.og_image_url} alt="Vista previa de la imagen que se ve al compartir el link de tu tienda" loading="lazy" onError={e => { e.target.style.display = 'none' }} />
                      : <span>Sin imagen</span>}
                  </div>
                  <div className="ag-og-acciones">
                    <label className="ag-btn-primary ag-og-boton">
                      {uploadingOg ? "Subiendo…" : (s.og_image_url ? "Cambiar imagen" : "Subir imagen")}
                      <input
                        id="ag-og-input"
                        className="ag-sr-only"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleOgFile}
                        aria-disabled={uploadingOg}
                        aria-describedby="ag-og-ayuda"
                      />
                    </label>
                    {s.og_image_url && (
                      <button
                        type="button"
                        className="ag-btn-ghost ag-og-boton"
                        onClick={() => set("og_image_url", null)}
                        aria-label="Quitar la imagen al compartir"
                      >Quitar</button>
                    )}
                  </div>
                </div>
              </div>

              {/* ── Slogan / Descripción ── */}
              <label className="ag-field-lbl" style={{ marginTop: 18 }}>Slogan</label>
              <input
                className="ag-field-input"
                value={s.slogan || ""}
                onChange={e => set("slogan", e.target.value.slice(0, 80))}
                placeholder="Una frase corta · ej: Comida casera con alma"
                maxLength={80}
              />

              {/* ── Local físico ── */}
              <div style={{ marginTop: 18, fontSize: 12, fontWeight: 700, color: 'var(--ag-ink-2)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                Local físico
              </div>
              <ToggleSwitch
                checked={s.has_physical_store !== false}
                onChange={(v) => set("has_physical_store", v)}
                label="Tengo local físico para retiro en persona"
                hint="Si lo desactivás, los pedidos serán solo por envío y no aparece la opción de retiro en el checkout."
              />
              {s.has_physical_store !== false && (
                <>
                  <label className="ag-field-lbl" style={{ marginTop: 12 }}>Dirección del local</label>
                  <input
                    className="ag-field-input"
                    value={s.store_address || ""}
                    onChange={e => set("store_address", e.target.value.slice(0, 200))}
                    placeholder="Ej: Av. Corrientes 1234, CABA"
                    maxLength={200}
                  />
                  <div style={{ fontSize: 10.5, color: 'var(--ag-ink-3)', marginTop: 3 }}>
                    Aparece debajo del nombre del local en el catálogo y en la confirmación de pedidos.
                  </div>
                </>
              )}

              {/* ── Contacto / Redes ── */}
              <div style={{ marginTop: 18, fontSize: 12, fontWeight: 700, color: 'var(--ag-ink-2)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>
                Redes y contacto
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="ag-field-lbl">WhatsApp</label>
                  <input
                    className="ag-field-input"
                    value={s.whatsapp || ""}
                    onChange={e => set("whatsapp", e.target.value.replace(/\D/g, '').slice(0, 15))}
                    placeholder="549112345678"
                    inputMode="numeric"
                  />
                  <div style={{ fontSize: 10.5, color: 'var(--ag-ink-3)', marginTop: 3 }}>
                    Sin + ni espacios · burbuja flotante en el catálogo.
                  </div>
                </div>
                <div>
                  <label className="ag-field-lbl">Instagram</label>
                  <input
                    className="ag-field-input"
                    value={s.instagram || ""}
                    onChange={e => set("instagram", e.target.value.replace(/[@\s]/g, '').slice(0, 30))}
                    placeholder="tu_usuario"
                  />
                </div>
                <div>
                  <label className="ag-field-lbl">Facebook</label>
                  <input
                    className="ag-field-input"
                    value={s.facebook || ""}
                    onChange={e => set("facebook", e.target.value.replace(/\s/g, '').slice(0, 60))}
                    placeholder="tu_pagina"
                  />
                </div>
                <div>
                  <label className="ag-field-lbl">TikTok</label>
                  <input
                    className="ag-field-input"
                    value={s.tiktok || ""}
                    onChange={e => set("tiktok", e.target.value.replace(/[@\s]/g, '').slice(0, 30))}
                    placeholder="tu_usuario"
                  />
                </div>
                <div>
                  <label className="ag-field-lbl">YouTube</label>
                  <input
                    className="ag-field-input"
                    value={s.youtube || ""}
                    onChange={e => set("youtube", e.target.value.replace(/\s/g, '').slice(0, 60))}
                    placeholder="@tu_canal o ID"
                  />
                </div>
                <div>
                  <label className="ag-field-lbl">X / Twitter</label>
                  <input
                    className="ag-field-input"
                    value={s.twitter || ""}
                    onChange={e => set("twitter", e.target.value.replace(/[@\s]/g, '').slice(0, 30))}
                    placeholder="tu_usuario"
                  />
                </div>
                <div style={{ gridColumn: 'span 2' }}>
                  <label className="ag-field-lbl">Telegram</label>
                  <input
                    className="ag-field-input"
                    value={s.telegram || ""}
                    onChange={e => set("telegram", e.target.value.replace(/[@\s]/g, '').slice(0, 32))}
                    placeholder="tu_usuario"
                  />
                  <div style={{ fontSize: 10.5, color: 'var(--ag-ink-3)', marginTop: 3 }}>
                    Usuario de Telegram, sin @ (t.me/tu_usuario)
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── CATÁLOGO ── */}
          {section === 'catalog' && (
            <div>
              {/* Tema del catálogo (reemplaza el color de fondo del banner) */}
              <div className="ag-catalog-group">
                <div className="ag-catalog-group-title">Tema del catálogo</div>
                <div style={{ fontSize: 12, color: 'var(--ag-ink-3)', marginBottom: 10 }}>
                  Define el look general del catálogo público para tus clientes.
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                  {[
                    { id: 'ambar',  label: 'Ambar',  bg: '#FFFFFF', tx: '#262626', t2: '#6E6755', ac: '#F59E0B', line: 'rgba(0,0,0,0.08)' },
                    { id: 'noche',  label: 'Noche',  bg: '#161412', tx: '#F4EAD0', t2: '#B5A98E', ac: '#E8B947', line: '#2E2A24' },
                    { id: 'carbon', label: 'Carbon', bg: '#FAF5EE', tx: '#1A1612', t2: '#6B5D4F', ac: '#2D1B0E', line: '#E8DFD0' },
                  ].map(t => {
                    const active = (s.catalog_theme || 'ambar') === t.id;
                    const handleChange = async () => {
                      if (active) return;
                      // Cambio importante → requiere confirmación deslizable.
                      const ok = await confirmSlide({
                        title: `Cambiar tema a "${t.label}"`,
                        body: 'Esto cambia los colores del catálogo público que ven tus clientes.',
                        label: `Deslizá para aplicar "${t.label}"`,
                      });
                      if (!ok) return;
                      // Save explícito (no esperamos debounce).
                      setS(p => ({ ...p, catalog_theme: t.id }));
                      const saved = await onSave({ ...s, catalog_theme: t.id });
                      if (saved) {
                        setSettings(saved);
                        try { showToast(`Tema aplicado: ${t.label} ✓`); } catch { /* opcional */ }
                      } else {
                        try { showToast('Error al guardar tema'); } catch { /* opcional */ }
                      }
                    };
                    return (
                      <button
                        type="button"
                        key={t.id}
                        onClick={handleChange}
                        title={active ? 'Tema actual' : `Aplicar tema ${t.label}`}
                        style={{
                          padding: 0,
                          background: 'transparent',
                          border: active ? `2px solid ${t.ac}` : '1px solid var(--ag-ink-4, rgba(0,0,0,0.12))',
                          borderRadius: 12,
                          cursor: active ? 'default' : 'pointer',
                          fontFamily: 'inherit',
                          overflow: 'hidden',
                          transition: 'all 150ms ease',
                          opacity: active ? 1 : 0.95,
                        }}
                      >
                        {/* Mini preview real del tema */}
                        <div style={{ background: t.bg, color: t.tx, padding: '10px 8px 8px', textAlign: 'left' }}>
                          <div style={{ fontFamily: 'Georgia, serif', fontSize: 13, lineHeight: 1, marginBottom: 4 }}>
                            Dico
                          </div>
                          <div style={{ fontSize: 9, color: t.t2, marginBottom: 6 }}>
                            Cocina italiana
                          </div>
                          <div style={{ background: t.ac, color: t.bg, fontSize: 9, fontWeight: 700, padding: '3px 6px', borderRadius: 4, display: 'inline-block', marginBottom: 4 }}>
                            $ 3.500
                          </div>
                          <div style={{ borderTop: `1px solid ${t.line}`, marginTop: 4, paddingTop: 4, fontSize: 9, color: t.t2 }}>
                            {t.label} {active ? '·  actual' : ''}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Banner de bienvenida */}
              <div className="ag-catalog-group">
                <div className="ag-catalog-group-title">Banner de bienvenida</div>
                <label className="ag-field-lbl">Mensaje (aparece arriba del catálogo)</label>
                <input
                  className="ag-field-input"
                  value={s.banner_text || ""}
                  onChange={e => set("banner_text", e.target.value.slice(0, 120))}
                  placeholder="Ej: ¡Promo del jueves: 2x1 en empanadas!"
                  maxLength={120}
                />
              </div>

              {/* Operación */}
              <div className="ag-catalog-group">
                <div className="ag-catalog-group-title">Operación visible al cliente</div>
                <div className="ag-settings-group" style={{ marginBottom: 0 }}>

                  <div className="ag-cat-row">
                    <div className="ag-cat-row-main">
                      <div className="ag-cat-row-label">Mínimo de pedido</div>
                      <div className="ag-cat-row-hint">0 = sin mínimo. Aplica al carrito.</div>
                    </div>
                    <div className="ag-cat-row-input">
                      <span className="ag-cat-row-prefix">$</span>
                      <DecimalInput
                        step="100"
                        value={s.min_order_amount ?? 0}
                        onChange={(n) => set("min_order_amount", n)}
                        placeholder="0"
                      />
                    </div>
                  </div>

                  {/* Pedidos por encargo (settings.lead_time_hours) */}
                  <div className="ag-cat-row">
                    <div className="ag-cat-row-main">
                      <div className="ag-cat-row-label">Pedidos por encargo (horas de anticipación)</div>
                      <div className="ag-cat-row-hint">
                        0 = lo hacés al momento. Si tu producto tarda (ej. 4), el cliente no ve "Ahora": elige día y hora de entrega con esa anticipación y puede pedir aunque el local esté cerrado. La entrega cae dentro de los horarios del local (Configuración → Horarios).
                      </div>
                    </div>
                    <div className="ag-cat-row-input">
                      <DecimalInput
                        step="1"
                        value={s.lead_time_hours ?? 0}
                        onChange={(n) => set("lead_time_hours", Math.min(72, Math.max(0, n || 0)))}
                        placeholder="0"
                      />
                      <span className="ag-cat-row-prefix">h</span>
                    </div>
                  </div>

                  {/* Costo de envio por distancia (settings.delivery_pricing, Sprint 2) */}
                  <div style={{ paddingTop: 10 }}>
                    <div className="ag-cat-row-label" style={{ marginBottom: 2 }}>Costo de envío por distancia</div>
                    <div className="ag-cat-row-hint" style={{ marginBottom: 8 }}>El último escalón (sin km) aplica a distancias mayores.</div>
                    {(Array.isArray(s.delivery_pricing) && s.delivery_pricing.length > 0
                      ? s.delivery_pricing
                      : [{ max_km: 2, cost: 500 }, { max_km: 5, cost: 1000 }, { max_km: 10, cost: 1800 }, { max_km: 15, cost: 2500 }, { max_km: 25, cost: 3500 }, { max_km: null, cost: 5000 }]
                    ).map((step, i, arr) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                        {step.max_km != null ? (
                          <>
                            <span style={{ fontSize: 12, color: 'var(--ag-ink-3)', minWidth: 42 }}>hasta</span>
                            <div style={{ width: 64 }}>
                              <DecimalInput
                                step="1"
                                value={step.max_km}
                                onChange={(n) => {
                                  const next = arr.map((x, j) => j === i ? { ...x, max_km: Math.max(1, n || 1) } : x);
                                  set("delivery_pricing", next);
                                }}
                                placeholder="km"
                              />
                            </div>
                            <span style={{ fontSize: 12, color: 'var(--ag-ink-3)' }}>km →</span>
                          </>
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--ag-ink-3)', minWidth: 132 }}>más lejos →</span>
                        )}
                        <span className="ag-cat-row-prefix">$</span>
                        <div style={{ width: 84 }}>
                          <DecimalInput
                            step="50"
                            value={step.cost}
                            onChange={(n) => {
                              const next = arr.map((x, j) => j === i ? { ...x, cost: Math.max(0, n || 0) } : x);
                              set("delivery_pricing", next);
                            }}
                            placeholder="0"
                          />
                        </div>
                        {step.max_km != null && arr.length > 2 && (
                          <button type="button" aria-label="Quitar escalón"
                            onClick={() => set("delivery_pricing", arr.filter((_, j) => j !== i))}
                            style={{ background: 'none', border: 'none', color: 'var(--ag-ink-3)', cursor: 'pointer', fontSize: 16, padding: 2 }}>×</button>
                        )}
                      </div>
                    ))}
                    <button type="button"
                      onClick={() => {
                        const cur = Array.isArray(s.delivery_pricing) && s.delivery_pricing.length > 0
                          ? s.delivery_pricing
                          : [{ max_km: 2, cost: 500 }, { max_km: 5, cost: 1000 }, { max_km: 10, cost: 1800 }, { max_km: 15, cost: 2500 }, { max_km: 25, cost: 3500 }, { max_km: null, cost: 5000 }];
                        const numeric = cur.filter(x => x.max_km != null);
                        const rest = cur.filter(x => x.max_km == null);
                        const lastKm = numeric.length > 0 ? Math.max(...numeric.map(x => x.max_km)) : 0;
                        const lastCost = numeric.length > 0 ? numeric[numeric.length - 1].cost : 500;
                        set("delivery_pricing", [...numeric, { max_km: lastKm + 5, cost: lastCost + 500 }, ...rest]);
                      }}
                      style={{ fontSize: 12, padding: '6px 10px', borderRadius: 8, border: '1px dashed var(--ag-line, rgba(127,127,127,0.35))', background: 'none', color: 'var(--ag-ink-2)', cursor: 'pointer' }}>
                      + Agregar escalón
                    </button>
                  </div>

                  {/* Envio gratis (settings.free_delivery_over) */}
                  <div className="ag-cat-row" style={{ marginTop: 10 }}>
                    <div className="ag-cat-row-main">
                      <div className="ag-cat-row-label">Envío gratis desde</div>
                      <div className="ag-cat-row-hint">Si el subtotal de productos supera este monto, el envío no se cobra. 0 = no ofrecés envío gratis.</div>
                    </div>
                    <div className="ag-cat-row-input">
                      <span className="ag-cat-row-prefix">$</span>
                      <DecimalInput
                        step="1000"
                        value={s.free_delivery_over ?? 0}
                        onChange={(n) => set("free_delivery_over", Math.max(0, n || 0))}
                        placeholder="0"
                      />
                    </div>
                  </div>

                  {/* Envio a confirmar (settings.delivery_a_confirmar) y pedido por WhatsApp (settings.pedido_por_whatsapp) */}
                  <div style={{ paddingTop: 10 }}>
                    <ToggleSwitch
                      checked={s.delivery_a_confirmar === true}
                      onChange={(v) => set("delivery_a_confirmar", v)}
                      label="Confirmo el costo del envío después"
                      hint="El pedido entra sin costo de envío y el total queda parcial. Lo cargás desde Pedidos y el cliente ve el total final."
                    />
                    <div style={{ height: 10 }} />
                    <ToggleSwitch
                      checked={s.pedido_por_whatsapp === true}
                      onChange={(v) => set("pedido_por_whatsapp", v)}
                      label="Ofrecer enviar el pedido por WhatsApp"
                      hint="Al confirmar, el cliente ve un botón que abre WhatsApp con el detalle del pedido. Usa el número de WhatsApp del negocio."
                    />
                  </div>

                  {/* Zona de entrega (settings.delivery_zone) */}
                  <div style={{ paddingTop: 10 }}>
                    <div className="ag-cat-row-label" style={{ marginBottom: 2 }}>Zona de entrega</div>
                    <div className="ag-cat-row-hint" style={{ marginBottom: 8 }}>
                      Partidos donde entregás, separados por coma. Si la dirección del cliente cae en otro partido, no puede pedir envío. Vacío = entregás en todos lados.
                    </div>
                    <input
                      className="ag-field-input"
                      value={partidosTxt}
                      onChange={e => setPartidosTxt(e.target.value)}
                      onBlur={() => {
                        const lista = [...new Set(partidosTxt.split(',').map(x => x.trim()).filter(Boolean))].slice(0, 60);
                        setPartidosTxt(lista.join(', '));
                        setZona({ partidos: lista });
                      }}
                      placeholder="Vicente López, San Isidro, Tigre"
                    />
                    <label className="ag-field-lbl" style={{ marginTop: 8 }}>Aviso para el cliente</label>
                    <input
                      className="ag-field-input"
                      value={zona.notice || ''}
                      onChange={e => setZona({ notice: e.target.value.slice(0, 300) })}
                      placeholder="Ej: Entregamos solo en Zona Norte. No entregamos dentro de villas."
                    />
                  </div>

                </div>
              </div>

              {/* Metodos de pago: ELIMINADO de Personalizacion. Las cuentas
                  de Finanzas (Gastos → 🏦 Cuentas) son la unica verdad y el
                  checkout deriva de ellas. */}

              {/* Musica del catalogo (settings.music_url / catalog_music) */}
              {onSubirAudio && (
                <div className="ag-catalog-group">
                  <div className="ag-catalog-group-title">Música</div>
                  <div style={{ fontSize: 11, color: 'var(--ag-ink-3)', marginBottom: 10 }}>
                    Suena en bajito mientras tus clientes miran el catálogo. Subí la canción que represente a tu negocio: usá una que tengas derecho a usar.
                  </div>
                  <ToggleSwitch
                    checked={s.catalog_music !== false}
                    onChange={(v) => set("catalog_music", v)}
                    label="Música en el catálogo"
                    hint="Si la desactivás, el catálogo no reproduce nada y no aparece el botón de silenciar."
                  />
                  {s.catalog_music !== false && (
                    <div style={{ marginTop: 12 }}>
                      <label className="ag-field-lbl">Tu canción</label>
                      {s.music_url ? (
                        <audio controls preload="none" src={s.music_url} style={{ width: '100%', marginBottom: 8 }} />
                      ) : (
                        <div style={{ fontSize: 12, color: 'var(--ag-ink-3)', marginBottom: 8 }}>
                          Ahora suena la música de Dico. Subí una canción para reemplazarla.
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        <label className="ag-btn-ghost" style={{ cursor: 'pointer', flex: 1, textAlign: 'center' }}>
                          {uploadingMusic ? 'Subiendo…' : '🎵 Subir canción'}
                          <input type="file" accept="audio/*,.mp3,.m4a,.ogg,.wav" style={{ display: 'none' }} onChange={handleMusicFile} disabled={uploadingMusic} />
                        </label>
                        {s.music_url && (
                          <button type="button" className="ag-btn-ghost" onClick={() => set('music_url', '')} style={{ flex: 0 }}>Quitar</button>
                        )}
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--ag-ink-3)', marginTop: 6 }}>
                        MP3, M4A, OGG o WAV · hasta 5 MB. Se repite en bucle.
                      </div>
                      <div style={{ marginTop: 14 }}>
                        <label className="ag-field-lbl">Volumen en el catálogo · {s.music_volume ?? 50}%</label>
                        <input
                          type="range" min="0" max="100" step="5"
                          value={s.music_volume ?? 50}
                          onChange={e => set("music_volume", Number(e.target.value))}
                          aria-label="Volumen de la música en el catálogo"
                          style={{ width: '100%' }}
                        />
                        <div style={{ fontSize: 10.5, color: 'var(--ag-ink-3)', marginTop: 2 }}>
                          Es siempre bajito de fondo. Si tu canción suena fuerte, bajalo. El reproductor de arriba no cambia: es solo para escucharla.
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Favicon */}
              <div className="ag-catalog-group">
                <div className="ag-catalog-group-title">Favicon</div>
                <div style={{ fontSize: 11, color: 'var(--ag-ink-3)', marginBottom: 8 }}>
                  Icono del navegador. Si no subis uno, se usa el logo de la empresa.
                </div>
                <label className="ag-field-lbl">Favicon</label>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <div style={{
                    width: 50, height: 50, borderRadius: 10,
                    background: 'var(--ag-bg-soft)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    overflow: 'hidden', flexShrink: 0,
                    border: '1px solid var(--ag-line)',
                  }}>
                    {s.favicon_url
                      ? <img src={s.favicon_url} alt="favicon" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'contain' }} onError={e => { e.target.style.display = 'none' }} />
                      : <span style={{ fontSize: 10, color: 'var(--ag-ink-3)' }}>Sin</span>}
                  </div>
                  <div style={{ flex: 1, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <label className="ag-btn-primary" style={{ flex: 1, minWidth: 0 }}>
                      {uploadingFavicon ? 'Subiendo…' : '📷 Subir'}
                      <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFaviconFile} disabled={uploadingFavicon} />
                    </label>
                    <label className="ag-btn-ghost" style={{ flex: 1, minWidth: 0 }}>
                      📸 Cámara
                      <input type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={handleFaviconFile} disabled={uploadingFavicon} />
                    </label>
                    {s.favicon_url && (
                      <button type="button" className="ag-btn-ghost" onClick={() => set('favicon_url', '')} style={{ flex: 0 }}>Quitar</button>
                    )}
                  </div>
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--ag-ink-3)', marginTop: 6 }}>
                  Icono del navegador · ideal 32×32 px, en PNG
                </div>
              </div>
            </div>
          )}

          {/* Categorias: se mudo a Recetas (boton 🏷️ Categorías en el header) */}
          </>
        </div>
      </div>
    </>
  );
}

export default memo(BrandModal);
