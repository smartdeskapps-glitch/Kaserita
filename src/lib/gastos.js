// Lógica pura y almacenamiento en memoria (Modo Demo) para Gastos.

let demoGastos = [];

export function obtenerGastosDemo(desde, hasta) {
  return demoGastos
    .filter((g) => (!desde || g.fecha >= desde) && (!hasta || g.fecha <= hasta))
    .sort((a, b) => (a.fecha !== b.fecha ? (b.fecha > a.fecha ? 1 : -1) : (b.creado_en > a.creado_en ? 1 : -1)));
}

export function agregarGastoDemo(gasto) {
  demoGastos = [gasto, ...demoGastos];
  return gasto;
}

export function actualizarGastoDemo(id, cambios) {
  let actualizado = null;
  demoGastos = demoGastos.map((g) => {
    if (g.id !== id) return g;
    actualizado = { ...g, ...cambios };
    return actualizado;
  });
  return actualizado;
}

export function eliminarGastoDemo(id) {
  demoGastos = demoGastos.filter((g) => g.id !== id);
}

export function gastosEfectivoTurnoDemo(turnoId) {
  return +demoGastos
    .filter((g) => g.sale_de_caja && (!turnoId || g.turno_id === turnoId))
    .reduce((s, g) => s + (Number(g.monto) || 0), 0)
    .toFixed(2);
}

export function resumirGastos(lista) {
  const filas = Array.isArray(lista) ? lista : [];
  let total = 0;
  let enCaja = 0;
  const porCat = new Map();
  const porDia = new Map();

  for (const g of filas) {
    const m = Number(g?.monto) || 0;
    total += m;
    if (g?.sale_de_caja) enCaja += m;
    const cat = g?.categoria || 'Otros';
    const prevCat = porCat.get(cat) || { categoria: cat, total: 0, n: 0 };
    prevCat.total = +(prevCat.total + m).toFixed(2);
    prevCat.n += 1;
    porCat.set(cat, prevCat);

    if (g?.fecha) {
      porDia.set(g.fecha, +((porDia.get(g.fecha) || 0) + m).toFixed(2));
    }
  }

  return {
    total: +total.toFixed(2),
    n: filas.length,
    en_caja: +enCaja.toFixed(2),
    por_categoria: [...porCat.values()].sort((a, b) => b.total - a.total),
    por_dia: [...porDia.entries()]
      .map(([fecha, t]) => ({ fecha, total: t }))
      .sort((a, b) => (a.fecha > b.fecha ? 1 : -1)),
  };
}
