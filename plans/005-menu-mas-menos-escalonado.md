# 005 — Menú «Más» (escritorio): menos escalonado al abrirlo con el ratón

- **Status**: DONE
- **Commit**: 1968f1f
- **Severity**: MEDIUM
- **Category**: Purpose & frequency
- **Estimated scope**: 2 archivos (`src/pantallas/MenuEscritorio.jsx`, `src/index.css`), 2 líneas

## Problem

El menú «Más» de escritorio es una paleta de comandos con buscador (se abre también con Ctrl K) y es
la navegación principal del POS: se abre muchas veces al día. Con el teclado ya se abre sin
animación (`.mx-seco`), pero al abrirlo **con el ratón** cada fila entra con un retraso escalonado:
hasta 8 filas × 35 ms, más 240 ms de entrada y 2 px de desenfoque. La última fila termina hacia los
**520 ms** (8 × 35 + 240) después de abrir. Eso es demasiado para algo que se usa decenas de veces
al día: el escalonado es decoración y no debe retrasar lo que la persona viene a buscar.

```jsx
// src/pantallas/MenuEscritorio.jsx:179 — current
                    style={{ '--i': Math.min(i, 8) }}
```

```css
/* src/index.css:680-681 — current (la parte relevante es animation / animation-delay) */
.mx-fila { position: relative; width: 100%; text-align: left; border: 0; background: none; font: inherit; display: flex; align-items: center; gap: 14px; padding: 10px; border-radius: 14px; cursor: pointer; color: #2d284b;
  transition: transform 0.16s var(--mx-out), background 0.14s ease; animation: mx-entra 0.24s var(--mx-out) backwards; animation-delay: calc(var(--i, 0) * 35ms); }
```

```css
/* src/index.css:684 — current (no cambia) */
@keyframes mx-entra { from { opacity: 0; transform: translateY(6px); filter: blur(2px); } }
```

## Target

Mantener la sensación de entrada (translateY + desenfoque ligero, ambos dentro de lo permitido:
blur < 20 px) pero que **todo termine antes de 300 ms**: solo las 4 primeras filas se escalonan, con
30 ms entre cada una, y cada fila entra en 180 ms.

- Retraso máximo: `3 × 30 ms = 90 ms`.
- Fin de la última fila: `90 ms + 180 ms = 270 ms` (antes 520 ms). El panel y el velo siguen
  entrando en 200 ms (`.mx-abierto .mx-panel`), así que el menú queda completo a los 270 ms.

```jsx
// target — src/pantallas/MenuEscritorio.jsx:179
                    style={{ '--i': Math.min(i, 3) }}
```

```css
/* target — src/index.css:680-681 (solo cambian animation y animation-delay) */
.mx-fila { position: relative; width: 100%; text-align: left; border: 0; background: none; font: inherit; display: flex; align-items: center; gap: 14px; padding: 10px; border-radius: 14px; cursor: pointer; color: #2d284b;
  transition: transform 0.16s var(--mx-out), background 0.14s ease; animation: mx-entra 0.18s var(--mx-out) backwards; animation-delay: calc(var(--i, 0) * 30ms); }
```

### Decisión abierta (NO ejecutar; es del dueño del producto)

Si se prefiere que el menú aparezca **sin ningún escalonado** (más rápido aún, como Raycast), basta con
poner `Math.min(i, 0)` en vez de `Math.min(i, 3)`. Este plan aplica la versión intermedia.

## Repo conventions to follow

- El token de curva `--mx-out` (`cubic-bezier(0.23, 1, 0.32, 1)`) ya existe en `.mx-raiz`
  (`src/index.css:646`); no se crean curvas nuevas.
- La regla `.mx-seco` (`src/index.css:655`) y el comentario del bloque dicen que con Ctrl K no se
  anima. Ese comportamiento **no cambia**.
- Movimiento reducido ya está resuelto en `src/index.css:701-706`
  (`.mx-fila { animation: mx-fundido 0.2s ease backwards; animation-delay: 0s; }`): no tocar.
- Comentarios del CSS en español.

## Steps

1. `src/pantallas/MenuEscritorio.jsx` línea 179: cambia `Math.min(i, 8)` por `Math.min(i, 3)`.
2. `src/index.css` línea 681: dentro de la regla `.mx-fila`, cambia `animation: mx-entra 0.24s var(--mx-out) backwards;`
   por `animation: mx-entra 0.18s var(--mx-out) backwards;` y `animation-delay: calc(var(--i, 0) * 35ms);`
   por `animation-delay: calc(var(--i, 0) * 30ms);`. El resto de la regla queda igual.
3. No toques `@keyframes mx-entra`, `.mx-seco`, ni las reglas de movimiento reducido.

## Boundaries

- Do NOT touch `MenuMovil.jsx` ni ninguna lógica del menú (búsqueda, selección, atajos de teclado).
- Do NOT cambiar `--mx-out`, `--mx-mov`, ni el panel (`.mx-panel`), el velo (`.mx-velo`) o las pestañas.
- Do NOT change markup/structure — solo el valor de `--i` y dos valores de movimiento en `.mx-fila`.
- Do NOT add new dependencies.
- If a step doesn't match the code you find (drift since the commit stamp), STOP and report instead of improvising.

## Verification

- **Mechanical** (desde la raíz del repo; Node en `~/.local/node/bin`):
  - `grep -n "Math.min(i, " src/pantallas/MenuEscritorio.jsx` → `Math.min(i, 3)`.
  - `grep -n "mx-entra 0.18s" src/index.css` → 1 resultado.
  - `npm run lint` → 0 errores (29 avisos preexistentes).
  - `npm test` → todas las pruebas pasan.
  - `npm run build` → `✓ built in …`.
- **Feel check** (`npm run dev`, `http://localhost:5173/pos`, pantalla ≥ 768 px, sesión con turno):
  - Abrir el menú «Más» con el ratón: las primeras filas aparecen en cascada muy corta y **todo está
    quieto en menos de 0,3 s**; no se siente lento.
  - Abrirlo y cerrarlo varias veces seguidas: nunca da la impresión de esperar a que termine la animación.
  - Abrir con Ctrl K: sigue apareciendo **sin animación** (igual que antes).
  - DevTools → Animations a 10 %: la cascada debe verse más corta que antes (4 filas escalonadas, no 9).
  - Rendering → emular `prefers-reduced-motion: reduce`: las filas solo hacen fundido (sin desplazamiento).
- **Done when**: el menú queda completamente dibujado en ≈ 270 ms o menos con el ratón, y Ctrl K sigue sin animar.
