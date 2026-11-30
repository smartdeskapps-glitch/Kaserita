# Plan de rendimiento de `main.jsx` — por partes

- **Commit base**: `1a96c78`
- **Estado**: Fase 0 PARCIAL (2026-11-30): la parte automática está hecha y dice **PARAR** (todas las medianas ≤ 35 ms con la
  CPU 6× más lenta; ver [mediciones.md](mediciones.md)). Falta confirmarlo en un teléfono real. Fases 1 y 2: no ejecutadas.
- **Idea central**: cada fase tiene una **puerta**. Solo se ejecuta si la medición la justifica. "No hacer
  nada" es un resultado válido de este plan.

## Resumen

1. **Medido en producción** (Mac, 28 productos, sin tareas largas): escribir en el buscador y añadir un
   producto al carrito cuestan **≈ 3 ms** de JavaScript + render de React.
2. **Lo caro ya está optimizado** (ver tabla de abajo): tarjetas memorizadas, búsqueda diferida, filtrado con
   `useMemo`, cuadrícula por tandas de 60 y manejadores estables.
3. **Lo que queda**: `PosApp` (`src/main.jsx:92` a `:1935`) concentra ≈ **261 `useState`** y fuera del
   catálogo casi nada está memorizado. Cada `setState` redibuja el componente raíz y sus 14 hijos de primer nivel.
4. **Conclusión honesta**: con los datos de hoy **no hay un problema de rendimiento medible**. Falta medir en un
   teléfono modesto y con carritos grandes antes de tocar nada.
5. La **Fase 2** (aislar modales) aporta sobre todo **mantenibilidad** de `main.jsx`; el efecto en velocidad
   solo se notaría al escribir dentro de modales pesados. No la vendas como optimización sin medirla.

## Lo que YA está hecho (no repetir)

| Optimización | Dónde | Efecto |
|---|---|---|
| Tarjeta de producto con `React.memo` | `src/pos/componentes.jsx:614` (`ProductoCard`) | Al añadir al carrito solo se redibuja la tarjeta afectada |
| Búsqueda diferida | `src/pos/useCombos.js:547` (`useDeferredValue(busqueda)`) | Escribir no espera al filtrado |
| Filtrado memorizado | `src/pos/useCombos.js:573` (`useMemo`) y `:616` (`cantidadEnCarritoPorProducto`) | No se recalcula si no cambian sus entradas |
| Cuadrícula por tandas de 60 | `src/pos/useCombos.js:586` (`TANDA_GRILLA`) | Catálogos de miles de ítems no se dibujan de golpe |
| Manejadores estables para las tarjetas | `handleClicProducto` (`useSeleccionProducto.js:313`, deps `[agregarAlCarrito]`), `agregarAlCarrito` (`:63`, deps `[notificar]`), `notificar` (`main.jsx:993`, `useCallback`), `verCombosDesdeTarjeta` (`useCombos.js:563`) | El `memo` de las tarjetas no se rompe por funciones nuevas |

## Qué se midió y cómo (y sus límites)

- **Método**: observador `PerformanceObserver({type:'event'})` + `longtask` sobre `https://kaserita.smartdeskapps.com/pos`
  con la sesión real, clic real (`isTrusted`) en una tarjeta y búsqueda de "agua san luis".
- **Resultado**: manejador del clic = **3 ms**; manejador de la búsqueda = **3 ms**; **0 tareas largas**
  (> 50 ms). En la carga: primer pintado ≈ 1,0 s, 149 KB de JS comprimido, 622 nodos en el DOM, 6 MB de memoria JS.
- **Límites** (importantes):
  - Se midió en un **Mac rápido**, con **28 productos** y carrito de 1 ítem. No es un teléfono modesto.
  - El panel del navegador de la herramienta pinta a **≈ 2 cuadros por segundo**, así que el tiempo hasta el
    pintado (que salió ≈ 620 ms) **no vale**. Solo es fiable el tiempo del manejador (JS + render).
  - Extrapolación (no medida): un teléfono modesto puede ser 4–6× más lento ⇒ ≈ 12–18 ms por interacción.
    Eso sigue lejos de ser perceptible, pero **hay que confirmarlo en el teléfono real** (Fase 0).

## Fases y puertas

| Fase | Qué hace | Puerta (cuándo ejecutarla) | Riesgo | Esfuerzo |
|---|---|---|---|---|
| [0](fase-0-medir-y-red-de-seguridad.md) | Medir en teléfono real + preparar red de seguridad | **Siempre primero** | Nulo | Bajo |
| [1](fase-1-memoizar-lo-que-queda.md) | Memorizar los hijos grandes que hoy se redibujan sin necesidad | Fase 0 muestra un manejador **> 50 ms** en una interacción frecuente | Bajo–medio | Medio |
| [2](fase-2-aislar-modales-por-racimos.md) | Sacar de `PosApp` el estado privado de cada modal, un "racimo" por commit | Fase 1 insuficiente **o** se quiere reducir `main.jsx` por mantenibilidad | Medio | Alto (por racimo) |

**Umbrales de decisión** (se miden en el teléfono objetivo, sobre el manejador de la interacción):

| Manejador (JS + render) | Veredicto | Acción |
|---|---|---|
| ≤ 50 ms | Verde | Parar: no tocar `main.jsx` |
| 50–100 ms | Amarillo | Fase 1 (barata) y volver a medir |
| > 100 ms | Rojo | Fase 1 y, si no basta, Fase 2 del racimo que más pese |

## Red de seguridad que ya existe en el repo

- `npm run lint` (en Vercel el build lo ejecuta: un error de lint bloquea el despliegue), `npm test` (183 pruebas, solo de
  lógica pura en `src/lib` y un hook), `npm run build`. El hook local `pre-push` corre las tres.
- `scripts/humo-pos.cjs`: abre el POS compilado en "Bodega Demo", hace una venta completa y abre cada pantalla del
  menú; falla ante cualquier error de JavaScript.
- `scripts/comparar-render.cjs <dist-antes> <dist-despues>`: compara el HTML dibujado por dos builds; tras un
  refactor puro todo debe salir **IGUAL**.
- `scripts/analizar-estado.cjs`: lista los `useState` de `main.jsx` y a qué archivos pertenece cada uno (agrupa los
  "racimos"). Sirve para elegir qué aislar en la Fase 2.
- `scripts/medir-telefono.js` + `scripts/medir-telefono.bookmarklet.txt`: marcador para medir en un teléfono real sin cable
  (guía en [medir-en-telefono.md](medir-en-telefono.md)); se regenera con `node scripts/generar-marcador.cjs`.
- `scripts/medir-interaccion.cjs`: mide el tiempo del manejador de las interacciones frecuentes, con la CPU frenada si se quiere
  (`--cpu=6`). Es la herramienta de la Fase 0 (ver [mediciones.md](mediciones.md)).
- Los scripts de humo, de comparación y de medición **requieren Playwright con Chromium**. Está instalado **fuera del repo**, en
  `~/.herramientas-kaserita` (se ejecutan con `NODE_PATH=$HOME/.herramientas-kaserita/node_modules`); ver Fase 0, Paso D.
  `humo-pos.cjs` se actualizó el 2026-11-30: estaba desfasado respecto a la interfaz y fallaba.

## Qué NO hacer

- **No reescribir `main.jsx` de una vez.** Cualquier cambio debe ser un commit pequeño y reversible (`git revert`).
- **No añadir dependencias de estado** (Redux, Zustand…) sin una medición que lo exija.
- **No tocar la lógica de cobro, caja ni stock** como parte de este plan: solo mover dónde vive el estado o
  memorizar componentes, sin cambiar qué hacen los manejadores.
- **No dar por buena una mejora sin números** antes y después (Fase 0 define cómo).
