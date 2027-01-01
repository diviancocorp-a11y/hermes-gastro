// Estilos compartidos de la puerta de entrada (LoginScreen del admin y /entrar).
// Viven aca y no en LoginShell porque un modulo que exporta un componente Y
// constantes rompe el fast refresh de Vite.

// El canvas y los halos con sufijos de opacidad necesitan literales de la lámina 10.
export const GOLD = "#E0AC3C";
export const VOLT = "#3D6BFF";
export const ZINC = "#16191D";

export const estiloInput = {
  padding: "12px 16px", borderRadius: "var(--dico-radio-3)", minHeight: "var(--dico-toque)",
  border: "1px solid var(--dico-suave)",
  background: "var(--dico-fondo)",
  color: "var(--dico-texto)", font: "var(--dico-letra-texto-celular)",
  transition: "border-color var(--dico-mov-boton), background var(--dico-mov-boton)",
};
export const alEnfocar = (e) => { e.target.style.borderColor = "var(--dico-enlace)"; };
export const alSalir = (e) => { e.target.style.borderColor = "var(--dico-suave)"; };

export const estiloCaja = (stage) => ({
  marginTop: 24, display: "flex", flexDirection: "column", gap: 12,
  padding: "var(--dico-espacio-4)",
  background: "var(--dico-placa)",
  border: "1px solid var(--dico-linea)",
  borderRadius: "var(--dico-radio-4)",
  opacity: stage === "intro" ? 0 : 1,
  transform: stage === "intro" ? "translateY(12px)" : "translateY(0)",
  transition: "opacity var(--dico-mov-panel) var(--dico-mov-salida), transform var(--dico-mov-panel) var(--dico-mov-entrada)",
  pointerEvents: stage === "intro" ? "none" : "auto",
});

export const estiloBotonOro = (loading) => ({
  marginTop: 4, padding: "12px", borderRadius: "var(--dico-radio-3)", border: 0,
  background: loading ? `${GOLD}99` : "var(--dico-accion)", color: "var(--dico-sobre-accion)",
  font: "var(--dico-letra-boton-celular)",
  cursor: loading ? "wait" : "pointer",
  transition: "background var(--dico-mov-boton), transform var(--dico-mov-boton)",
  minHeight: "var(--dico-toque)",
});

export const estiloEnlace = () => ({
  marginTop: 2, padding: "8px", background: "none", border: 0,
  color: "var(--dico-enlace)", font: "var(--dico-letra-nota-celular)",
  cursor: "pointer", textDecoration: "underline", textUnderlineOffset: 3,
  minHeight: "var(--dico-toque)",
});

const mensaje = (estado) => ({
  padding: "var(--dico-espacio-3)", borderRadius: "var(--dico-radio-3)",
  color: "var(--dico-texto)", font: "var(--dico-letra-nota-celular)",
  background: `color-mix(in srgb, var(--dico-estado-${estado}) 12%, var(--dico-placa))`,
  border: `1px solid var(--dico-estado-${estado})`, textAlign: "left",
});
export const estiloAlerta = mensaje("frenado");
export const estiloAviso = mensaje("marcha");
