# Plan 2 — Rebotes y duraciones largas en animaciones frecuentes

- **Status**: PROPUESTA — necesita probarse en un teléfono (la sensación no se juzga leyendo código).
- **Severidad**: baja. **Riesgo**: bajo (solo CSS). Son los últimos de la auditoría de animaciones (hallazgo 8).

## Problema

Tres animaciones usan rebote o tardan más de lo recomendado para algo que se ve muchas veces. Valores actuales (`src/index.css`):

```css
/* barra flotante «Ver carrito» (celular): entra con rebote y 340 ms */
.kz-barra-carrito { animation: kz-barra-sube 0.34s cubic-bezier(0.2, 0.9, 0.3, 1.15); }
/* la cantidad hace un "pop" al cambiar: ease-out débil, 300 ms, escala 1.22 */
.kz-barra-pop { transform-origin: left center; animation: kz-barra-pop 0.3s ease-out; }
@keyframes kz-barra-pop { 0% { transform: scale(1.22); color: #fff; } }
/* interruptor: la perilla rebota (1.56) y tarda 320 ms */
.kz-sw > i::after { transition: transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1), width 0.15s; }
```

La barra del carrito y su "pop" ocurren cada vez que se añade un producto en el celular (decenas o cientos de veces al día). Recomendado para feedback
frecuente: ≤ 300 ms (botones 100–160 ms), curva `ease-out` fuerte y rebote sutil o ninguno.

## Target (propuesto; los valores son una decisión de diseño)

```css
.kz-barra-carrito { animation: kz-barra-sube 0.26s var(--ease-out); }
.kz-barra-pop { transform-origin: left center; animation: kz-barra-pop 0.2s var(--ease-out); }
@keyframes kz-barra-pop { 0% { transform: scale(1.12); color: #fff; } }
.kz-sw > i::after { transition: transform 0.22s var(--ease-out), width 0.15s; }
```

`var(--ease-out)` ya existe en `:root` (`cubic-bezier(0.23, 1, 0.32, 1)`).

### Decisión de personalidad

Kaserita ya tiene momentos "juguetones" (confeti, el ticket que sube, el interruptor con rebote). Si prefieres **conservar el rebote del
interruptor** (es raro: solo se usa en el panel de administración), deja esa línea como está y cambia solo las dos de la barra del carrito.

## Steps

1. En `src/index.css`, sustituir las tres reglas de arriba por las del Target (o solo las de la barra, según la decisión).
2. No tocar `@keyframes kz-barra-sube` (el desplazamiento `translateY(26px)` y `scale(0.96)` se quedan).
3. Respeto al movimiento reducido ya existe en `src/index.css` (`@media (prefers-reduced-motion: reduce)` para `.kz-barra-carrito` y `.kz-barra-pop`): no tocar.

## Boundaries

- Solo CSS en `src/index.css`; sin marcado, sin JS, sin dependencias.
- Si un paso no coincide con el código (deriva desde el commit base), parar y reportar.

## Verificación

- **Mecánico**: `npm run lint` (0), `npm test`, `npm run build`, `node scripts/humo-pos.cjs`.
- **Sensación (en un teléfono real)**: añadir 5 productos seguidos: la barra sube rápido sin "rebotar" pasado su sitio; la cantidad hace un pop
  corto y discreto; en el interruptor, la perilla se desliza sin rebote. DevTools → Animations a 10 %: la curva arranca rápido y se asienta.
- **Hecho cuando**: las tres animaciones terminan en ≤ 260 ms y no sobrepasan su posición final (sin rebote).
