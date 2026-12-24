import DicoMark from '../DicoMark';
import './DicoTenantBanner.css';

export default function DicoTenantBanner() {
  return <a className="dico-tenant-banner" data-dico-tenant-banner href="https://dico.grupodivianco.com" target="_blank" rel="noopener noreferrer">
    <span className="dico-tenant-banner__marca"><DicoMark as="logo" size={56} fallback="D" theme="light" color="#000" /></span>
    <span className="dico-tenant-banner__texto"><span className="dico-tenant-banner__titulo">¿Tenés un negocio? Dico para tu local</span><span className="dico-tenant-banner__descripcion">Catálogo, pedidos, stock, recetas y reportes. Tocá para conocer más.</span></span>
    <svg className="dico-tenant-banner__flecha" aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 12h16m-6-6 6 6-6 6" /></svg>
  </a>;
}
