// Pictogramas de la lámina 05 de la Biblia de Dico, sobre grilla de 24.
const TRAZOS = {
  pedidos: 'M6 7.5V3h12v18l-3-2-3 2-3-2-3 2V10M10 8h4.5M10 12h4.5',
  salon: 'M2.5 8h19M5.8 8L4.5 20.5M18.2 8l1.3 12.5M5.2 14h13.6',
  cocina: 'M5 10v10.5h14V10M2.5 10h19M12 10V6.5M9 6.5h6',
  recetas: 'M5.5 8V3.5h13v17h-13v-10M9.5 3.5v17M12.5 8h3',
  stock: 'M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5zM3.5 7.5L12 12l8.5-4.5M12 12v9',
  caja: 'M3.5 10.5h17v10h-17zM7 10.5v-7h10v7M10 15.5h4M10 7h4',
  equipo: 'M8 7.5a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4.5 20.5c0-4 3.4-6.3 7.5-6.3s7.5 2.3 7.5 6.3',
  ventas: 'M3 20.5h18M6.5 17v-5M12 17V4M17.5 17V8.5',
  agenda: 'M3.5 9V5h17v15.5h-17v-9M8 2.5V7M16 2.5V7M8 11h8M8 15.5h3.5',
  productos: 'M3.5 3.5H12l8.5 8.5-8.5 8.5L3.5 12zM7.5 7.5h2.5',
  compras: 'M4.5 7.5h15l1 13h-17zM8.5 11V6.5a3.5 3.5 0 0 1 7 0V11',
  gastos: 'M3.6 10.6A8.5 8.5 0 1 1 3.6 13.4M8 12h8',
  mirar: 'M12 4l9.5 16.5h-19zM12 10.5v5M12 17v1.8',
};

function iconoDe(nombre) {
  if (/agenda|reserva/.test(nombre)) return 'agenda';
  if (/pedidos/.test(nombre)) return 'pedidos';
  if (/mesa/.test(nombre)) return 'salon';
  if (/cocina/.test(nombre)) return 'cocina';
  if (/mínimo/.test(nombre)) return 'mirar';
  if (/stock|insumo|consumo/.test(nombre)) return 'stock';
  if (/receta|plato/.test(nombre)) return 'recetas';
  if (/caja|cobro/.test(nombre)) return 'caja';
  if (/personal|fichaje/.test(nombre)) return 'equipo';
  if (/compras/.test(nombre)) return 'compras';
  if (/gastos|costo/.test(nombre)) return 'gastos';
  if (/catálogo|talles|colores|producto/.test(nombre)) return 'productos';
  return 'ventas';
}

export default function IconoHerramienta({ nombre }) {
  return (
    <svg className="rn-icono-herramienta" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={TRAZOS[iconoDe(nombre.toLowerCase())]} />
    </svg>
  );
}
