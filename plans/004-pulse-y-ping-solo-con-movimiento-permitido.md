# 004 — `animate-pulse` y `animate-ping` infinitos: solo si el sistema permite movimiento

- **Status**: DONE
- **Commit**: 1968f1f
- **Severity**: MEDIUM
- **Category**: Accessibility / Purpose & frequency
- **Estimated scope**: 2 archivos (`src/pantallas/Catalogo.jsx`, `src/pantallas/PanelCarrito.jsx`), 2 líneas

## Problem

Dos elementos usan utilidades de Tailwind que animan **sin parar** y que no respetan
`prefers-reduced-motion` (Tailwind no lo aplica solo a `animate-pulse` ni `animate-ping`; solo
existe el nombre de variante `motion-safe:` y hoy casi no se usa: 1 uso en todo `src/`):

1. **Punto verde de "Turno Abierto"** — late sin parar durante todo el turno, o sea todo el día
   de trabajo. El propio CSS del botón dice que este estado debe estar quieto
   (`src/index.css:64-65`: "Variante «Turno Abierto»: anillo verde menta, quieto (es un estado, no
   una llamada a la acción)").

   ```jsx
   // src/pantallas/Catalogo.jsx:43 — current
   <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span> Turno Abierto
   ```

2. **Campana de "pedidos esperando que los armes"** — un `ping` infinito mientras haya pedidos
   pendientes. Aquí el movimiento sí tiene propósito (llamar la atención), pero aun así debe poder
   apagarse con movimiento reducido.

   ```jsx
   // src/pantallas/PanelCarrito.jsx:645 — current
   <span className="absolute inset-0 rounded-full bg-amber-500 animate-ping opacity-60"></span>
   ```

## Target

Se mantiene el aspecto y el comportamiento por defecto; el movimiento solo ocurre cuando el sistema
no pide reducirlo. Tailwind 3.4 genera `motion-safe:` como `@media (prefers-reduced-motion: no-preference)`.

```jsx
// target — src/pantallas/Catalogo.jsx:43
<span className="w-1.5 h-1.5 rounded-full bg-green-500 motion-safe:animate-pulse"></span> Turno Abierto
```

```jsx
// target — src/pantallas/PanelCarrito.jsx:645
<span className="absolute inset-0 rounded-full bg-amber-500 motion-safe:animate-ping opacity-60"></span>
```

Con movimiento reducido: el punto verde queda fijo (verde, sin latir) y el círculo del ping queda
estático detrás de la campana (mismo color que el fondo, no se nota), de modo que el aviso sigue
siendo legible por su texto y su color, sin movimiento.

### Decisión abierta (NO ejecutar; es del dueño del producto)

Si el dueño prefiere que "Turno Abierto" quede **siempre quieto** (coherente con el comentario del
CSS), basta con quitar la clase `motion-safe:animate-pulse` del punto. Este plan NO hace ese cambio
visual: solo aplica el filtro de accesibilidad.

## Repo conventions to follow

- Tailwind v3.4 (`tailwind.config.js`), clases en el `className` de JSX.
- Único uso previo de `motion-safe`/`motion-reduce` en `src/`: compruébalo con
  `grep -rn "motion-safe\|motion-reduce" src --include='*.jsx'` y respeta ese estilo.
- Comentarios en español.

## Steps

1. `src/pantallas/Catalogo.jsx` línea 43: cambia `animate-pulse` por `motion-safe:animate-pulse`.
2. `src/pantallas/PanelCarrito.jsx` línea 645: cambia `animate-ping` por `motion-safe:animate-ping`.
3. No cambies nada más en esas líneas (clases de tamaño, color, `opacity-60`, `inset-0` se quedan igual).

## Boundaries

- Do NOT toques los `animate-spin` (spinners de carga): aportan comprensión (indican "cargando") y
  están fuera de alcance de este plan.
- Do NOT toques `animate-ping` ni `animate-pulse` en ningún otro archivo; si `grep -rn "animate-ping\|animate-pulse" src`
  muestra más usos que estos dos, repórtalos, no los cambies.
- Do NOT change markup/structure — solo el nombre de una clase en cada línea.
- Do NOT add new dependencies ni tocar `tailwind.config.js`.
- If a step doesn't match the code you find (drift since the commit stamp), STOP and report instead of improvising.

## Verification

- **Mechanical** (desde la raíz del repo; Node en `~/.local/node/bin`):
  - `grep -rn "animate-ping\|animate-pulse" src --include='*.jsx'` → los dos usos aparecen con prefijo `motion-safe:`.
  - `npm run lint` → 0 errores (29 avisos preexistentes).
  - `npm test` → todas las pruebas pasan.
  - `npm run build` y luego `grep -l "prefers-reduced-motion:no-preference" dist/assets/*.css` → al menos un
    archivo (confirma que Tailwind generó las variantes).
- **Feel check**:
  - Sin movimiento reducido: el punto verde de "Turno Abierto" late y la campana de pedidos pulsa, igual que antes.
  - DevTools → Rendering → emular `prefers-reduced-motion: reduce`: el punto verde queda fijo y la campana no pulsa.
- **Done when**: ambas animaciones solo corren con movimiento permitido, y por defecto se ven idénticas a antes.
