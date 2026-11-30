# 002 — Anillo de luz: que no gire para siempre con el hover pegado en táctil

- **Status**: DONE
- **Commit**: 1968f1f
- **Severity**: MEDIUM
- **Category**: Performance / Accessibility (hover táctil)
- **Estimated scope**: 1 archivo (`src/index.css`), ~15 líneas

## Problem

Dos botones tienen un anillo iridiscente que **gira sin parar** (`9s linear infinite`) cuando
están en `:hover` o `:focus-visible`. El propio comentario del código explica la intención:
"Gira solo con el mouse encima o con el foco: una animación infinita con desenfoque repinta el
encabezado en cada cuadro aunque nadie lo mire."

El problema: `:hover` **no está limitado a dispositivos con ratón**. En una tablet o celular,
un toque deja el estado `:hover` "pegado" hasta que se toca otra cosa, así que el anillo sigue
girando (y repintando con `filter: blur`) aunque nadie lo mire — justo lo que el comentario
quería evitar. El botón "Abrir Turno" (`.btn-noise`) se muestra desde 640 px (`hidden
sm:inline-flex`), o sea, en tablets táctiles.

Código actual, verbatim:

```css
/* src/index.css:35-38 — current */
/* Gira solo con el mouse encima o con el foco: una animación infinita con desenfoque
   repinta el encabezado en cada cuadro aunque nadie lo mire. */
.btn-noise:hover::before,
.btn-noise:focus-visible::before { animation: btn-glow-spin 9s linear infinite; }
```

```css
/* src/index.css:60-63 — current */
.btn-noise:hover .btn-noise-in { background: linear-gradient(#fff, #edeff7); }
.btn-noise:active .btn-noise-in { transform: scale(0.985); }
.btn-noise-flecha { transition: transform 0.2s ease; }
.btn-noise:hover .btn-noise-flecha { transform: translateX(3px); }
```

```css
/* src/index.css:416-420 — current */
.kz-pri:hover:not(:disabled),
.kz-pri:focus-visible {
  animation: kz-giro 9s linear infinite;
  background: linear-gradient(#fff, #edeff7) padding-box, var(--kz-anillo) border-box;
}
```

## Target

El giro y los cambios de hover solo con ratón; `:focus-visible` (teclado) se conserva fuera
del filtro porque el foco sí es un estado real. Los valores de la animación no cambian.

```css
/* target — src/index.css:35-38 */
/* Gira solo con el mouse encima o con el foco: una animación infinita con desenfoque
   repinta el encabezado en cada cuadro aunque nadie lo mire. El hover va limitado a
   dispositivos con mouse: en táctil se queda "pegado" tras un toque y giraría sin parar. */
.btn-noise:focus-visible::before { animation: btn-glow-spin 9s linear infinite; }
@media (hover: hover) and (pointer: fine) {
  .btn-noise:hover::before { animation: btn-glow-spin 9s linear infinite; }
}
```

```css
/* target — src/index.css:60-63 */
.btn-noise:active .btn-noise-in { transform: scale(0.985); }
.btn-noise-flecha { transition: transform 0.2s ease; }
@media (hover: hover) and (pointer: fine) {
  .btn-noise:hover .btn-noise-in { background: linear-gradient(#fff, #edeff7); }
  .btn-noise:hover .btn-noise-flecha { transform: translateX(3px); }
}
```

```css
/* target — src/index.css:416-420 */
.kz-pri:focus-visible {
  animation: kz-giro 9s linear infinite;
  background: linear-gradient(#fff, #edeff7) padding-box, var(--kz-anillo) border-box;
}
@media (hover: hover) and (pointer: fine) {
  .kz-pri:hover:not(:disabled) {
    animation: kz-giro 9s linear infinite;
    background: linear-gradient(#fff, #edeff7) padding-box, var(--kz-anillo) border-box;
  }
}
```

## Repo conventions to follow

- Hover limitado a ratón: `src/index.css:669`
  `@media (hover: hover) and (pointer: fine) { .mx-tab:not(.mx-tab-on):hover { … } }` y el bloque
  de `.gst-hv` (`src/index.css:744`).
- Los comentarios del CSS están en español.
- Reglas que ya cubren movimiento reducido y **no deben tocarse**: `src/index.css:84-88`
  (`.btn-noise::before, .btn-noise:hover::before { animation: none !important; }`) y
  `src/index.css:443-446` (`.kz-pri:hover:not(:disabled), .kz-pri:focus-visible { animation: none; }`).
  Siguen siendo válidas tras el cambio.

## Steps

1. En `src/index.css`, reemplaza las líneas 35-38 (comentario + `.btn-noise:hover::before,
   .btn-noise:focus-visible::before { … }`) por el primer bloque "target".
2. En `src/index.css`, elimina las líneas 60 y 63 (`.btn-noise:hover .btn-noise-in {…}` y
   `.btn-noise:hover .btn-noise-flecha {…}`); las líneas 61-62 (`.btn-noise:active …` y
   `.btn-noise-flecha {…}`) se quedan. Justo después de la regla `.btn-noise-flecha`, añade el
   bloque `@media (hover: hover) and (pointer: fine) { … }` del segundo bloque "target". El
   resultado debe quedar en el orden exacto del bloque "target".
   (Los números de línea se desplazan tras el paso 1; guíate por el texto, no por el número.)
3. En `src/index.css`, reemplaza el bloque de las líneas 416-420 (`.kz-pri:hover:not(:disabled),
   .kz-pri:focus-visible { … }`) por el tercer bloque "target". La regla existente
   `.kz-pri:focus-visible { outline: 3px solid …; outline-offset: 3px; }` que viene justo después
   se queda tal cual.
4. No toques nada más del archivo.

## Boundaries

- Do NOT touch `.btn-noise-verde` ni `.btn-noise-quieto` (usan `animation: none !important` a propósito).
- Do NOT cambiar la animación `btn-glow-spin` / `kz-giro`, sus 9 s, ni los `@property`.
- Do NOT change markup/structure — solo CSS en `src/index.css`.
- Do NOT add new dependencies.
- If a step doesn't match the code you find (drift since the commit stamp), STOP and report instead of improvising.

## Verification

- **Mechanical** (desde la raíz del repo; Node en `~/.local/node/bin`):
  - `npm run lint` → 0 errores (29 avisos preexistentes, sin aumentar).
  - `npm test` → todas las pruebas pasan.
  - `npm run build` → `✓ built in …`.
  - `grep -n "\.btn-noise:hover::before\|\.kz-pri:hover" src/index.css` → las apariciones fuera de
    `@media (prefers-reduced-motion: reduce)` están dentro de `@media (hover: hover) and (pointer: fine)`.
- **Feel check**:
  - Con ratón: pasar el cursor sobre "Abrir Turno" (sin turno abierto) → el anillo gira igual que
    antes; al quitar el cursor, se detiene.
  - Con teclado: llegar con Tab a "Abrir Turno" → el anillo gira (foco visible) y se ve el contorno de foco.
  - **En tablet o celular real, o DevTools con emulación táctil**: tocar el botón → **el anillo NO queda
    girando** después de tocar. (Panel Rendering → "Paint flashing" no debe mostrar repintado continuo
    del encabezado.)
  - Rendering → "Emulate CSS media feature prefers-reduced-motion: reduce": el anillo no gira ni con ratón.
- **Done when**: tocar el botón en táctil ya no deja una animación infinita activa, y con ratón y
  teclado el comportamiento es idéntico al anterior.
