// Avisos (toast) del POS: una sola lista compartida por todas las pantallas.
// `avisar(texto, tipo)` es lo que hay detrás de `notificar` de main.jsx; el componente
// src/Avisos.jsx pinta la lista, anima cada aviso y lo quita cuando le toca.
import { useSyncExternalStore } from 'react';

// Máximo de avisos a la vez: si llega uno más, se va el más antiguo.
export const MAX_AVISOS = 3;

let lista = [];
let siguiente = 0;
const oyentes = new Set();

const publicar = () => oyentes.forEach((f) => f());
const suscribir = (f) => { oyentes.add(f); return () => oyentes.delete(f); };
const leer = () => lista;

export const leerAvisos = leer;

export function useAvisos() {
  return useSyncExternalStore(suscribir, leer, leer);
}

// Si ya hay un aviso igual en pantalla (por ejemplo, escanear dos veces un código que no existe) no se apila
// otro: se le suma 1 a `n` y su tiempo vuelve a empezar.
export function avisar(texto, tipo = 'info') {
  const igual = lista.find((a) => a.texto === texto && a.tipo === tipo);
  if (igual) {
    lista = lista.map((a) => (a === igual ? { ...a, n: a.n + 1 } : a));
  } else {
    siguiente += 1;
    lista = [{ id: siguiente, texto, tipo, n: 0 }, ...lista].slice(0, MAX_AVISOS);
  }
  publicar();
}

export function quitarAviso(id) {
  if (!lista.some((a) => a.id === id)) return;
  lista = lista.filter((a) => a.id !== id);
  publicar();
}

// Solo para las pruebas.
export function vaciarAvisos() {
  lista = [];
  publicar();
}
