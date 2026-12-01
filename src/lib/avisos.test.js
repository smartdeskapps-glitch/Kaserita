import { describe, it, expect, beforeEach } from 'vitest';
import { avisar, quitarAviso, leerAvisos, vaciarAvisos, MAX_AVISOS } from './avisos.js';

describe('avisos', () => {
  beforeEach(() => vaciarAvisos());

  it('el más nuevo queda arriba y el tipo por defecto es info', () => {
    avisar('Primero');
    avisar('Segundo', 'error');
    const l = leerAvisos();
    expect(l.map((a) => a.texto)).toEqual(['Segundo', 'Primero']);
    expect(l[1].tipo).toBe('info');
    expect(l[0].tipo).toBe('error');
  });

  it('no pasa del máximo: se va el más antiguo', () => {
    ['a', 'b', 'c', 'd'].forEach((t) => avisar(t));
    const l = leerAvisos();
    expect(l).toHaveLength(MAX_AVISOS);
    expect(l.map((a) => a.texto)).toEqual(['d', 'c', 'b']);
  });

  it('un aviso repetido no se apila: conserva su id y sube n', () => {
    avisar('Código no encontrado', 'error');
    const id = leerAvisos()[0].id;
    avisar('Código no encontrado', 'error');
    const l = leerAvisos();
    expect(l).toHaveLength(1);
    expect(l[0].id).toBe(id);
    expect(l[0].n).toBe(1);
  });

  it('el mismo texto con otro tipo sí es otro aviso', () => {
    avisar('Listo', 'info');
    avisar('Listo', 'error');
    expect(leerAvisos()).toHaveLength(2);
  });

  it('quitarAviso lo saca y es inofensivo con un id que no existe', () => {
    avisar('Uno');
    const { id } = leerAvisos()[0];
    const antes = leerAvisos();
    quitarAviso(999);
    expect(leerAvisos()).toBe(antes);
    quitarAviso(id);
    expect(leerAvisos()).toHaveLength(0);
  });
});
