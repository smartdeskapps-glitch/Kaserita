import { describe, it, expect } from 'vitest';
import {
  advertenciasStockAlAnular,
  advertenciasStockAlEditar,
  armarLineasDesdeCompra,
  filtrarHistorialEntradas,
  unidadesParaStock,
} from './entradas.js';

describe('unidadesParaStock', () => {
  it('usa unidades_stock cuando existe y cae a cantidad en registros antiguos', () => {
    expect(unidadesParaStock({ cantidad: 2, unidades_stock: 12 })).toBe(12);
    expect(unidadesParaStock({ cantidad: 5, unidades_stock: null })).toBe(5);
    expect(unidadesParaStock({ cantidad: 3 })).toBe(3);
  });
});

describe('advertenciasStockAlAnular', () => {
  it('avisa cuando el stock actual es menor a lo que ingresó en la compra', () => {
    const detalles = [
      { producto_id: 'p1', cantidad: 2, unidades_stock: 12 },
      { producto_id: 'p2', cantidad: 5, unidades_stock: 5 },
    ];
    const productos = [
      { id: 'p1', descripcion: 'Gaseosa', stock_actual: 4 },
      { id: 'p2', descripcion: 'Arroz', stock_actual: 10 },
    ];
    expect(advertenciasStockAlAnular(detalles, productos)).toEqual([
      { productoId: 'p1', descripcion: 'Gaseosa', stockActual: 4, unidadesRevertir: 12 },
    ]);
  });

  it('no avisa si el producto no tiene control de stock (null)', () => {
    const detalles = [{ producto_id: 'p1', cantidad: 5, unidades_stock: 5 }];
    const productos = [{ id: 'p1', descripcion: 'Servicio', stock_actual: null }];
    expect(advertenciasStockAlAnular(detalles, productos)).toEqual([]);
  });
});

describe('advertenciasStockAlEditar', () => {
  it('detecta solo los productos cuyo delta negativo dejaría stock < 0', () => {
    const anteriores = [
      { producto_id: 'p1', cantidad: 10, unidades_stock: 10 },
      { producto_id: 'p2', cantidad: 5, unidades_stock: 5 },
    ];
    const nuevos = [
      { productoId: 'p1', cantidad: 2, cantidadStock: 2 }, // delta -8
      { productoId: 'p2', cantidad: 8, cantidadStock: 8 }, // delta +3
    ];
    const productos = [
      { id: 'p1', descripcion: 'Leche', stock_actual: 3 },
      { id: 'p2', descripcion: 'Azúcar', stock_actual: 2 },
    ];
    expect(advertenciasStockAlEditar(anteriores, nuevos, productos)).toEqual([
      { productoId: 'p1', descripcion: 'Leche', stockActual: 3, delta: -8 },
    ]);
  });
});

describe('armarLineasDesdeCompra', () => {
  it('reconstruye líneas en unidades y en packs con su costo ingresado', () => {
    const detalles = [
      { producto_id: 'p1', cantidad: 2, unidades_stock: 12, es_pack: true, costo_unitario: 2.5, subtotal: 30 },
      { producto_id: 'p2', cantidad: 5, unidades_stock: 5, es_pack: false, costo_unitario: 4, subtotal: 20 },
    ];
    const productos = [
      { id: 'p1', descripcion: 'Cerveza x6', unidades_por_pack: 6 },
      { id: 'p2', descripcion: 'Fideos', unidades_por_pack: 1 },
    ];
    expect(armarLineasDesdeCompra(detalles, productos)).toEqual([
      {
        productoId: 'p1',
        descripcion: 'Cerveza x6',
        cantidad: 2,
        cantidadStock: 12,
        esPack: true,
        unidadesPorPack: 6,
        costoUnitario: 2.5,
        costoIngresado: 15,
        subtotal: 30,
      },
      {
        productoId: 'p2',
        descripcion: 'Fideos',
        cantidad: 5,
        cantidadStock: 5,
        esPack: false,
        unidadesPorPack: 1,
        costoUnitario: 4,
        costoIngresado: 4,
        subtotal: 20,
      },
    ]);
  });
});

describe('filtrarHistorialEntradas', () => {
  it('filtra por proveedor, comprobante o producto sin importar tildes ni mayúsculas', () => {
    const entradas = [
      { id: '1', proveedor_nombre: 'Distribuidora López', nro_factura: 'F001-12', compras_detalle: [{ descripcion: 'Gaseosa Inca' }] },
      { id: '2', proveedor_nombre: 'Alicorp', nro_factura: 'B002-99', compras_detalle: [{ descripcion: 'Aceite Primor' }] },
    ];
    expect(filtrarHistorialEntradas(entradas, 'lopez')).toHaveLength(1);
    expect(filtrarHistorialEntradas(entradas, 'b002')).toHaveLength(1);
    expect(filtrarHistorialEntradas(entradas, 'aceite')).toHaveLength(1);
  });
});
