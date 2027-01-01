import { Component } from "react";
import { captureException } from "../lib/observability.js";
import i18n from "../lib/i18n.js";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    captureException(error, {
      tags: { source: 'ErrorBoundary' },
      extra: { componentStack: info.componentStack },
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: "flex", flexDirection: "column", alignItems: "center",
          justifyContent: "center", minHeight: "100vh", padding: 24, textAlign: "center",
          font: "var(--dico-letra-texto-celular)", background: "var(--dico-fondo)", color: "var(--dico-texto)"
        }}>
          <h2 style={{ font: "var(--dico-letra-titulo-celular)", margin: "0 0 var(--dico-espacio-2)" }}>{i18n.t('errorBoundary.title')}</h2>
          <p style={{ color: "var(--dico-suave)", textAlign: "center", maxWidth: 320, marginBottom: "var(--dico-espacio-6)" }}>
            {i18n.t('errorBoundary.description')}
          </p>
          <button
            onClick={() => window.location.reload()}
            style={{
              background: "var(--dico-accion)", color: "var(--dico-sobre-accion)", border: "none", borderRadius: "var(--dico-radio-3)",
              padding: "var(--dico-espacio-3) var(--dico-espacio-8)", font: "var(--dico-letra-boton-celular)", cursor: "pointer",
              minHeight: "var(--dico-toque)",
            }}
          >
            {i18n.t('errorBoundary.reload')}
          </button>
          <a href="/" style={{
            marginTop: "var(--dico-espacio-2)", paddingBlock: "var(--dico-espacio-3)", color: "var(--dico-enlace)",
            textDecoration: "underline",
          }}>
            Ir al inicio
          </a>
        </div>
      );
    }
    return this.props.children;
  }
}
