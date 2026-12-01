// Pila de avisos (toast). Un solo componente para el POS, el login, la cuenta vencida y el panel admin;
// cada pantalla lo pone donde quiere con `clase`. Lee la lista de src/lib/avisos.js.
//  - Entra bajando 8 px con ease-out (220 ms) y sale en 140 ms; el aviso de abajo sube sin salto.
//  - Cada aviso tiene su propio tiempo: 4,5 s si es error, 2,8 s el resto.
//  - Con el mouse encima se pausa (salvo `traspasable`, para los que no deben tapar clics).
//  - Los errores se anuncian con role="alert"; el resto, con role="status".
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAvisos, quitarAviso } from './lib/avisos.js';

const SALIDA_MS = 220;

function Aviso({ a, traspasable }) {
  const [dentro, setDentro] = useState(false);
  const resto = useRef(0);
  const inicio = useRef(0);
  const espera = useRef(0);
  const salida = useRef(0);
  const cuadro = useRef(0);

  const cerrar = useCallback(() => {
    setDentro(false);
    salida.current = setTimeout(() => quitarAviso(a.id), SALIDA_MS);
  }, [a.id]);

  const arrancar = useCallback(() => {
    inicio.current = Date.now();
    espera.current = setTimeout(cerrar, resto.current);
  }, [cerrar]);

  // Al llegar y cada vez que se repite el mismo aviso (cambia `n`): el tiempo vuelve a empezar.
  useEffect(() => {
    clearTimeout(salida.current);
    clearTimeout(espera.current);
    cancelAnimationFrame(cuadro.current);
    resto.current = a.tipo === 'error' ? 4500 : 2800;
    cuadro.current = requestAnimationFrame(() => {
      cuadro.current = requestAnimationFrame(() => setDentro(true));
    });
    arrancar();
    return () => { clearTimeout(espera.current); cancelAnimationFrame(cuadro.current); };
  }, [a.n, a.tipo, arrancar]);
  useEffect(() => () => clearTimeout(salida.current), []);

  const pausar = () => {
    if (traspasable) return;
    clearTimeout(espera.current);
    resto.current = Math.max(600, resto.current - (Date.now() - inicio.current));
  };
  const seguir = () => {
    if (traspasable) return;
    clearTimeout(espera.current);
    arrancar();
  };

  const error = a.tipo === 'error';
  return (
    <div className="kz-aviso-fila" data-dentro={dentro ? '' : undefined}>
      <div>
        <div
          role={error ? 'alert' : 'status'}
          onMouseEnter={pausar}
          onMouseLeave={seguir}
          className={`kz-aviso flex items-center gap-2.5 px-3.5 py-3 rounded-[14px] bg-white text-xs font-semibold shadow-[0_0_0_1px_#dde4fa,0_8px_18px_-8px_rgba(45,40,75,0.35)] ${error ? 'text-rose-700' : 'text-emerald-700'} ${traspasable ? 'pointer-events-none' : 'pointer-events-auto'}`}
        >
          <i className={`fa-solid ${error ? 'fa-circle-exclamation' : 'fa-circle-check'} text-sm shrink-0`}></i>
          <span className="min-w-0">{a.texto}</span>
        </div>
      </div>
    </div>
  );
}

export default function Avisos({ clase = 'fixed top-6 inset-x-4 md:inset-x-auto md:right-6 md:w-72 z-50', traspasable = false }) {
  const avisos = useAvisos();
  if (avisos.length === 0) return null;
  return (
    <div className={`${clase} pointer-events-none flex flex-col`}>
      {avisos.map((a) => <Aviso key={a.id} a={a} traspasable={traspasable} />)}
    </div>
  );
}
