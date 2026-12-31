import { describe, it, expect } from 'vitest';
import {
  actualizarGastoDemo,
  agregarGastoDemo,
  eliminarGastoDemo,
  gastosEfectivoTurnoDemo,
  obtenerGastosDemo,
  resumirGastos,
} from './gastos.js';
import { esperadoEnCaja } from './arqueo.js';

describe('resumirGastos', () => {
  it('resume total, conteo, gastos en caja, categorías y días', () => {
    const r = resumirGastos([
      { fecha: '2026-12-30', categoria: 'Alquiler', monto: 800, sale_de_caja: false },
      { fecha: '2026-12-31', categoria: 'Transporte', monto: 25.5, sale_de_caja: true },
      { fecha: '2026-12-31', categoria: 'Transporte', monto: 14.5, sale_de_caja: true },
    ]);
    expect(r.total).toBe(840);
    expect(r.n).toBe(3);
    expect(r.en_caja).toBe(40);
    expect(r.por_categoria).toEqual([
      { categoria: 'Alquiler', total: 800, n: 1 },
      { categoria: 'Transporte', total: 40, n: 2 },
    ]);
    expect(r.por_dia).toEqual([
      { fecha: '2026-12-30', total: 800 },
      { fecha: '2026-12-31', total: 40 },
    ]);
  });
});

describe('gastos en modo demo y arqueo', () => {
  it('agrega, actualiza, consulta por turno y elimina gastos demo', () => {
    agregarGastoDemo({ id: 'g1', fecha: '2026-12-31', categoria: 'Luz', monto: 50, sale_de_caja: true, turno_id: 't1', creado_en: '2026-12-31T10:00:00Z' });
    expect(obtenerGastosDemo('2026-12-01', '2026-12-31')).toHaveLength(1);
    expect(gastosEfectivoTurnoDemo('t1')).toBe(50);

    actualizarGastoDemo('g1', { monto: 75 });
    expect(gastosEfectivoTurnoDemo('t1')).toBe(75);
    expect(esperadoEnCaja(100, [{ medio_pago: 'EFECTIVO', total_venta: 200 }], 75)).toBe(225);

    eliminarGastoDemo('g1');
    expect(gastosEfectivoTurnoDemo('t1')).toBe(0);
  });
});
