import { normalizarBusqueda as norm } from './busqueda.js';

export function unidadesParaStock(detalle) {
  return Number(detalle?.unidades_stock ?? detalle?.cantidad) || 0;
}

export function advertenciasStockAlAnular(detalles, productos) {
  const porProducto = new Map();
  for (const d of detalles || []) {
    if (!d?.producto_id) continue;
    porProducto.set(d.producto_id, (porProducto.get(d.producto_id) || 0) + unidadesParaStock(d));
  }
  const avisos = [];
  for (const [productoId, unidades] of porProducto.entries()) {
    const prod = (productos || []).find((p) => p.id === productoId);
    if (!prod || prod.stock_actual === null || prod.stock_actual === undefined || prod.stock_actual === '') continue;
    const stockActual = Number(prod.stock_actual) || 0;
    if (stockActual < unidades) {
      avisos.push({ productoId, descripcion: prod.descripcion, stockActual, unidadesRevertir: unidades });
    }
  }
  return avisos;
}

export function advertenciasStockAlEditar(detallesAnteriores, itemsNuevos, productos) {
  const antes = new Map();
  for (const d of detallesAnteriores || []) {
    if (!d?.producto_id) continue;
    antes.set(d.producto_id, (antes.get(d.producto_id) || 0) + unidadesParaStock(d));
  }
  const despues = new Map();
  for (const it of itemsNuevos || []) {
    if (!it?.productoId) continue;
    const u = Number(it.cantidadStock ?? it.cantidad) || 0;
    despues.set(it.productoId, (despues.get(it.productoId) || 0) + u);
  }
  const ids = new Set([...antes.keys(), ...despues.keys()]);
  const avisos = [];
  for (const productoId of ids) {
    const delta = (despues.get(productoId) || 0) - (antes.get(productoId) || 0);
    if (delta >= 0) continue;
    const prod = (productos || []).find((p) => p.id === productoId);
    if (!prod || prod.stock_actual === null || prod.stock_actual === undefined || prod.stock_actual === '') continue;
    const stockActual = Number(prod.stock_actual) || 0;
    if (stockActual + delta < 0) {
      avisos.push({ productoId, descripcion: prod.descripcion, stockActual, delta });
    }
  }
  return avisos;
}

export function armarLineasDesdeCompra(detalles, productos) {
  return (detalles || []).map((d) => {
    const prod = (productos || []).find((p) => p.id === d.producto_id);
    const cant = Number(d.cantidad) || 0;
    const cantStock = unidadesParaStock(d);
    const unidadesPorPack = Number(prod?.unidades_por_pack) || (cant > 0 && cantStock > cant ? Math.round((cantStock / cant) * 100) / 100 : 1);
    const esPack = Boolean(d.es_pack || (unidadesPorPack > 1 && cantStock > cant));
    const costoUnit = Number(d.costo_unitario) || 0;
    const costoIngresado = esPack && cant > 0
      ? +(Number(d.subtotal) / cant || costoUnit * unidadesPorPack).toFixed(2)
      : costoUnit;
    return {
      productoId: d.producto_id,
      descripcion: prod?.descripcion || d.descripcion || 'Producto eliminado',
      cantidad: cant,
      cantidadStock: cantStock,
      esPack,
      unidadesPorPack,
      costoUnitario: costoUnit,
      costoIngresado,
      subtotal: Number(d.subtotal) || +(cant * costoIngresado).toFixed(2)
    };
  });
}

export function filtrarHistorialEntradas(entradas, texto) {
  const q = norm((texto || '').trim());
  if (!q) return entradas || [];
  return (entradas || []).filter((c) => {
    if (norm(c.proveedor_nombre).includes(q) || norm(c.nro_factura).includes(q)) return true;
    return (c.compras_detalle || []).some((d) => norm(d.descripcion || d.productos?.descripcion).includes(q));
  });
}
