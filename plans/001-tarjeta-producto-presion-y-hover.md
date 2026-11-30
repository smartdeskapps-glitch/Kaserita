# 001 — Tarjeta de producto: pulsación rápida y hover solo con ratón

- **Status**: DONE
- **Commit**: 1968f1f
- **Severity**: HIGH
- **Category**: Easing & duration / Accessibility (hover táctil)
- **Estimated scope**: 1 archivo (`src/index.css`), ~15 líneas

## Problem

La tarjeta de producto del catálogo (`.kc-pos`) es lo que más se toca en un POS: cada
venta empieza con un toque en una tarjeta, cientos de veces al día. Hoy:

1. La respuesta al toque (`:active`) usa `transition: transform 0.25s ease`. `ease` es una
   curva débil y 250 ms es demasiado lento para feedback de pulsación (objetivo: 100–160 ms
   con curva fuerte). La tarjeta se siente "pegajosa" al presionarla.
2. `:hover` (sube 2 px y la foto crece 5 % en 0,5 s) **no está limitado a dispositivos con
   ratón**. En tablet y celular el hover queda "pegado" después de tocar: la tarjeta se queda
   levantada y la foto agrandada hasta tocar otra cosa. Además el zoom de 0,5 s es
   decoración sobre algo que se usa constantemente.
3. Con ratón, al presionar mientras la tarjeta está levantada, `:active` reemplaza el
   `transform` completo (`scale(0.98)` sin el `translateY(-2px)`), así que la tarjeta
   "cae" 2 px en el momento de presionar.

Código actual, verbatim:

```css
/* src/index.css:144-146 — current */
.kc-pos { cursor: pointer; text-align: left; transition: transform 0.25s ease, box-shadow 0.25s ease; }
.kc-pos:hover { transform: translateY(-2px); }
.kc-pos:active { transform: scale(0.98); }
```

```css
/* src/index.css:161-170 — current */
.kc-foto {
  width: 78%;
  height: 78%;
  display: flex;
  align-items: center;
  justify-content: center;
  mix-blend-mode: multiply;
  transition: transform 0.5s ease;
}
.kc-pos:hover .kc-foto { transform: scale(1.05); }
```

La tarjeta se renderiza en `src/pos/componentes.jsx:630-635` como
`<div role="button" tabIndex={0} … className={`kc kc-pos group …`}>` (no hay que tocarla).

## Target

Estado final exacto. La curva `cubic-bezier(0.23, 1, 0.32, 1)` es la que este repo ya usa
15 veces (no se crea ningún token nuevo en este plan):

```css
/* target — src/index.css:144-146 */
.kc-pos { cursor: pointer; text-align: left; transition: transform 160ms cubic-bezier(0.23, 1, 0.32, 1), box-shadow 0.25s ease; }
.kc-pos:active { transform: scale(0.98); }
@media (hover: hover) and (pointer: fine) {
  .kc-pos:hover { transform: translateY(-2px); }
  /* Con el ratón encima y presionando, se conserva la elevación mientras se encoge. */
  .kc-pos:hover:active { transform: translateY(-2px) scale(0.98); }
}
```

```css
/* target — src/index.css:161-170 */
.kc-foto {
  width: 78%;
  height: 78%;
  display: flex;
  align-items: center;
  justify-content: center;
  mix-blend-mode: multiply;
  transition: transform 200ms cubic-bezier(0.23, 1, 0.32, 1);
}
@media (hover: hover) and (pointer: fine) {
  .kc-pos:hover .kc-foto { transform: scale(1.05); }
}
```

Reglas que NO cambian: `.kc-pos:hover .kc-edit, .kc-edit:focus { opacity: 1; }` (línea 262) y
`@media (hover: none) { .kc-edit { opacity: 1; } }` (línea 264) — el botón de editar ya está
resuelto para táctil y no debe tocarse.

## Repo conventions to follow

- Las curvas se escriben como `cubic-bezier(0.23, 1, 0.32, 1)` en `src/index.css` (15 usos).
  Ejemplo correcto de feedback de pulsación a imitar: `src/index.css` regla `.gst-press`
  (`transition: transform 160ms cubic-bezier(0.23, 1, 0.32, 1), …` y `:active:not(:disabled) { transform: scale(0.97); }`).
- Ejemplo correcto de hover limitado a ratón: `src/index.css:669`
  `@media (hover: hover) and (pointer: fine) { .mx-tab:not(.mx-tab-on):hover { … } }`.
- Los comentarios del CSS están en español.

## Steps

1. En `src/index.css`, reemplaza las tres líneas 144-146 (`.kc-pos`, `.kc-pos:hover`,
   `.kc-pos:active`) por el bloque "target" de arriba.
2. En `src/index.css`, dentro de `.kc-foto`, cambia `transition: transform 0.5s ease;` por
   `transition: transform 200ms cubic-bezier(0.23, 1, 0.32, 1);`.
3. En `src/index.css`, reemplaza la línea `.kc-pos:hover .kc-foto { transform: scale(1.05); }`
   por el bloque `@media (hover: hover) and (pointer: fine) { … }` de arriba.
4. No toques nada más del archivo.

## Boundaries

- Do NOT touch `.kc-edit`, `.kc-circ-combo`, `.kc-banda` ni ninguna otra regla `.kc-*`.
- Do NOT change markup/structure — solo propiedades de movimiento en `src/index.css`.
- Do NOT add new dependencies ni crear tokens CSS nuevos (eso es otro plan, fuera de alcance).
- Do NOT cambiar `scale(0.98)` de `:active` (ya está dentro del rango 0.95–0.98).
- If a step doesn't match the code you find (drift since the commit stamp), STOP and report instead of improvising.

## Verification

- **Mechanical** (desde la raíz del repo; Node está en `~/.local/node/bin`):
  - `npm run lint` → 0 errores (hay 29 avisos que ya existían; no deben aumentar).
  - `npm test` → todas las pruebas pasan (183 al escribir este plan).
  - `npm run build` → termina con `✓ built in …`.
- **Feel check** (`npm run dev`, abrir `http://localhost:5173/pos` con una sesión que tenga productos):
  - Con ratón: pasar el cursor sobre una tarjeta → sube 2 px y la foto crece suavemente (≈200 ms).
  - Con ratón: mantener presionado el clic → la tarjeta se encoge **sin bajar 2 px de golpe**.
  - Spam: tocar rápido varias tarjetas seguidas → la respuesta al toque se siente inmediata
    (≈160 ms), sin retraso perceptible.
  - **En un teléfono o tablet real** (o DevTools → modo dispositivo con "touch"): tocar una tarjeta
    → se encoge al presionar y vuelve a su sitio al soltar; **no queda levantada ni con la foto
    agrandada** después del toque.
  - DevTools → panel Animations a 10 %: la curva debe arrancar rápido y asentarse suave.
- **Done when**: `grep -nE "0\.25s ease|0\.5s ease" src/index.css` ya no devuelve las líneas de
  `.kc-pos` ni `.kc-foto`, y `.kc-pos:hover` / `.kc-pos:hover .kc-foto` solo aparecen dentro de
  `@media (hover: hover) and (pointer: fine)`.
