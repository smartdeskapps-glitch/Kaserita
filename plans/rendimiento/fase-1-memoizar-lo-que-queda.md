# Fase 1 — Memorizar los hijos grandes que se redibujan sin necesidad

- **Status**: TODO (no ejecutar sin pasar la puerta)
- **Commit base**: 1a96c78
- **Severity**: depende de la Fase 0
- **Puerta**: la Fase 0 muestra un manejador **> 50 ms** en una interacción frecuente **y** el Profiler (Paso C de la
  Fase 0) señala componentes que se redibujan sin que cambien sus props. Si no se cumplen ambas, **no hacer esta fase**.
- **Riesgo**: bajo–medio (no cambia lógica, pero un `memo` mal puesto puede dejar la pantalla "congelada" si falta una
  prop en la comparación).
- **Alcance estimado**: 1 archivo nuevo + 1–3 componentes, en commits separados.

## Problema

`PosApp` (`src/main.jsx:92-1935`) devuelve 14 hijos de primer nivel, cada uno recibiendo muchas props mediante
`{...{ a, b, c }}`. Solo `ProductoCard` está memorizada. Cualquier `setState` redibuja `PosApp` y vuelve a ejecutar
los 14. Los que contienen mucho JSX son:

| Hijo | Línea en `main.jsx` | Tamaño aprox. | Observación |
|---|---|---|---|
| `Catalogo` | 1706 | (contenedor de las tarjetas ya memorizadas) | Solo cambia si cambian sus props |
| `CarritoMovil` | 1720 | pequeño | Barra "Ver carrito" del celular |
| `PanelCarrito` | 1724 | **1.101 líneas** (`src/pantallas/PanelCarrito.jsx`) | El mayor candidato |
| `MenuMas` | 1745 | mediano | Se redibuja aunque el menú esté cerrado |
| `AvisosSuperiores` | 1699 | pequeño | Barras de aviso |
| `Ventanas*` (8 componentes) | 1761-1899 | grandes, pero casi todo es `modal && …` | Cuando todo está cerrado solo evalúan condiciones: coste mínimo |

**Límite del `memo`** (honestidad sobre el beneficio): `React.memo` compara las props una a una. Si **una sola** cambia de
identidad, el componente se redibuja. `PanelCarrito` recibe decenas de props (carrito, montos, teclado, etc.), así que el
`memo` solo ayuda cuando cambia algo que ese componente **no usa** (un aviso, el estado de un modal, la búsqueda). Teclear el
monto del cobro seguirá redibujándolo, y es correcto.

## Objetivo

Reducir los redibujados innecesarios de `PanelCarrito` y `MenuMas` (y de otros que el Profiler marque) sin cambiar lo que
dibujan.

## Patrón a usar para estabilizar manejadores

Los manejadores que vienen de los hooks (`use*`) y no están en `useCallback` cambian de identidad en cada render y
anulan el `memo`. En vez de envolver cada uno en `useCallback` con sus dependencias (propenso a errores), este patrón
mantiene la identidad estable y llama siempre a la versión más reciente:

```js
// src/lib/useEstable.js  (archivo nuevo)
import { useCallback, useLayoutEffect, useRef } from 'react';

// Devuelve una función de identidad estable que siempre ejecuta la última versión de `fn`.
// (Se actualiza en useLayoutEffect, no durante el render, para no exponer una función "a medias" en renders concurrentes.)
export default function useEstable(fn) {
  const ref = useRef(fn);
  useLayoutEffect(() => { ref.current = fn; });
  return useCallback((...args) => ref.current(...args), []);
}
```

Uso (en `main.jsx`, justo antes de montar el hijo; solo para los manejadores que el Profiler/`quien-cambia` señale):

```js
const cobrarEstable = useEstable(handleCobrar);
// …
<PanelCarrito {...{ /* … */, handleCobrar: cobrarEstable }} />
```

## Pasos (un componente por commit)

1. **Detectar qué prop cambia de identidad** con el Profiler de React Developer Tools (Ajustes del Profiler →
   "Record why each component rendered"). Graba 3 acciones típicas (tocar un producto, teclear en el buscador, abrir el
   menú «Más») y, para el componente candidato, anota lo que dice en "Why did this render?": aparece como
   `Props changed: (carrito, handleCobrar, …)`. Esa lista de claves es exactamente lo que hay que estabilizar o aceptar.
2. **Estabilizar** solo los manejadores que cambian de identidad sin necesidad, con `useEstable` (o `useCallback` donde ya
   haya dependencias claras, como hizo `useSeleccionProducto.js`).
3. **Memorizar el componente**: en su archivo cambia `export default function PanelCarrito(props) {…}` por
   `export default React.memo(function PanelCarrito(props) {…})` (mismo patrón que `ProductoCard`,
   `src/pos/componentes.jsx:614`).
4. **Verificar con el Profiler** que, al hacer una acción que no le concierne (por ejemplo, abrir un aviso), el componente
   ya no aparece en la lista de redibujados.
5. **Repetir la medición** de la Fase 0 (mismas interacciones) y anotar la diferencia en `mediciones.md`.

## Boundaries

- Do NOT cambiar la lógica de ningún manejador ni el JSX de los componentes; solo envolver y estabilizar.
- Do NOT memorizar `Ventanas*` (no hay ganancia: su coste con los modales cerrados es mínimo).
- Do NOT usar `useMemo`/`memo` en componentes pequeños "por si acaso": cada uno añade comparaciones y complejidad.
- Do NOT añadir dependencias.
- If un `memo` deja alguna pantalla sin actualizarse (síntoma típico: una prop que se mutaba y no cambia de identidad), **revertir
  ese commit** (`git revert`) en vez de parchear.

## Verificación

- **Mecánico** (después de cada commit): `npm run lint` (0 errores), `npm test` (todas pasan), `npm run build`,
  `node scripts/humo-pos.cjs` (sin "FALLA") y `node scripts/comparar-render.cjs /tmp/dist-antes dist` (**todo IGUAL**).
- **A mano**: la lista de comprobación de la Fase 0 (Paso D.4), especialmente cobro (efectivo, mixto, QR), descuento,
  teclado numérico y carrito con muchas líneas.
- **Hecho cuando**: el Profiler ya no muestra redibujados innecesarios del componente tratado **y** la medición de la
  Fase 0 baja del umbral (≤ 50 ms) o mejora de forma medible. Si no mejora, revertir: no se conserva complejidad sin beneficio.
