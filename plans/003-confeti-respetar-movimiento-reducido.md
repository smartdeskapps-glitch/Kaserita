# 003 — Confeti de JavaScript: respetar el movimiento reducido

- **Status**: DONE
- **Commit**: 1968f1f
- **Severity**: MEDIUM
- **Category**: Accessibility
- **Estimated scope**: 1 archivo (`src/pos/useClientes.js`), 1 línea

## Problem

El confeti de CSS del ticket de venta ya respeta `prefers-reduced-motion` (`src/index.css:386`:
`@media (prefers-reduced-motion: reduce) { .bol-ticket, .bol-ok-c, .bol-ok i { animation: none; } }`).
Pero el confeti que se lanza con la librería `canvas-confetti` desde JavaScript **no lo respeta**:
una persona que pidió "reducir movimiento" en su sistema igual ve 120 partículas volando.

Es el único lugar donde se llama a `confetti(...)` en todo `src/`.

```js
// src/pos/useClientes.js:488-490 — current
    // Lanzar Confeti -- puramente decorativo, así que no se espera a que
    // cargue (no debe demorar el resto del flujo) y si falla se ignora.
    asegurarConfetti().then(() => confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 } })).catch(() => {});
```

`canvas-confetti` (versión 1.9.4, instalada) soporta la opción `disableForReducedMotion: true`
(está definida en `node_modules/canvas-confetti/src/confetti.js`, líneas 247 y 611): si el sistema
pide movimiento reducido, no dibuja nada.

## Target

```js
// target — src/pos/useClientes.js:488-490
    // Lanzar Confeti -- puramente decorativo, así que no se espera a que
    // cargue (no debe demorar el resto del flujo) y si falla se ignora.
    // disableForReducedMotion: con "reducir movimiento" activado en el sistema, no se lanza.
    asegurarConfetti().then(() => confetti({ particleCount: 120, spread: 70, origin: { y: 0.6 }, disableForReducedMotion: true })).catch(() => {});
```

Valores de partículas, `spread` y `origin` no cambian.

## Repo conventions to follow

- Comentarios en español, ya hay uno sobre esta línea; se añade una línea más debajo.
- El confeti de CSS que sí respeta el movimiento reducido: `src/index.css:386` (referencia de la intención).

## Steps

1. En `src/pos/useClientes.js` (línea 490), añade `, disableForReducedMotion: true` dentro del
   objeto que se pasa a `confetti(...)`, y añade la línea de comentario indicada en "target"
   justo encima de la llamada.
2. No toques nada más. En particular no cambies `asegurarConfetti` ni la forma de cargar la librería.

## Boundaries

- Do NOT touch ningún otro archivo; no hay otras llamadas a `confetti(` en `src/`
  (compruébalo con `grep -rn "confetti(" src`; si aparece alguna más, STOP y repórtala).
- Do NOT change markup/structure ni la lógica de cuándo se lanza el confeti.
- Do NOT add new dependencies.
- If a step doesn't match the code you find (drift since the commit stamp), STOP and report instead of improvising.

## Verification

- **Mechanical** (desde la raíz del repo; Node en `~/.local/node/bin`):
  - `grep -rn "disableForReducedMotion" src` → exactamente 1 resultado, en `src/pos/useClientes.js`.
  - `npm run lint` → 0 errores (29 avisos preexistentes).
  - `npm test` → todas las pruebas pasan.
  - `npm run build` → `✓ built in …`.
- **Feel check**:
  - Sin movimiento reducido: la acción que dispara el confeti (la que está justo encima de esa línea en
    `useClientes.js`, al registrar el pago de una deuda en Fiados) sigue lanzando confeti como antes.
  - DevTools → Rendering → "Emulate CSS media feature prefers-reduced-motion: reduce": repetir la
    misma acción → **no aparece confeti**, y el resto del flujo (aviso de éxito, lista actualizada) sigue igual.
- **Done when**: con movimiento reducido emulado no se dibuja confeti, y sin él se ve idéntico a antes.
