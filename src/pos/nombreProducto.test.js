import { describe, expect, it } from 'vitest';
import { nombreProducto } from './utilidades.js';

describe('nombreProducto', () => {
  it('pasa MAYÚSCULAS a capitalización uniforme y separa la unidad', () => {
    expect(nombreProducto('COCA COLA 500ML')).toBe('Coca Cola 500 ml');
    expect(nombreProducto('AGUA SAN LUIS SIN GAS 625ML')).toBe('Agua San Luis sin Gas 625 ml');
    expect(nombreProducto('ARROZ COSTEÑO EXTRA 5KG')).toBe('Arroz Costeño Extra 5 kg');
  });
  it('uniforma minúsculas y espacios de más', () => {
    expect(nombreProducto('  leche   gloria evaporada 400g ')).toBe('Leche Gloria Evaporada 400 g');
  });
  it('la primera palabra siempre lleva mayúscula', () => {
    expect(nombreProducto('de la casa')).toBe('De la Casa');
  });
  it('tolera vacío y nulos', () => {
    expect(nombreProducto('')).toBe('');
    expect(nombreProducto(null)).toBe('');
    expect(nombreProducto(undefined)).toBe('');
  });
});
