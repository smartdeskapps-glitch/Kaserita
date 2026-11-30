# Planes de animación — Kaserita

Generados por la skill `improve-animations` sobre el commit `1968f1f` (auditoría de solo lectura).
Cada plan es autónomo: puede ejecutarlo cualquier agente o modelo sin contexto previo. Si el código
ya no coincide con lo que dice un plan, hay que **parar y reportar**, no improvisar.

| # | Título | Severidad | Archivos | Estado |
|---|---|---|---|---|
| [001](001-tarjeta-producto-presion-y-hover.md) | Tarjeta de producto: pulsación rápida y hover solo con ratón | ALTA | `src/index.css` | DONE |
| [002](002-anillo-de-luz-hover-solo-con-raton.md) | Anillo de luz: que no gire para siempre con el hover pegado en táctil | MEDIA | `src/index.css` | DONE |
| [003](003-confeti-respetar-movimiento-reducido.md) | Confeti de JavaScript: respetar el movimiento reducido | MEDIA | `src/pos/useClientes.js` | DONE |
| [004](004-pulse-y-ping-solo-con-movimiento-permitido.md) | `animate-pulse` y `animate-ping` solo si el sistema permite movimiento | MEDIA | `src/pantallas/Catalogo.jsx`, `src/pantallas/PanelCarrito.jsx` | DONE |
| [005](005-menu-mas-menos-escalonado.md) | Menú «Más» (escritorio): menos escalonado al abrirlo con el ratón | MEDIA | `src/pantallas/MenuEscritorio.jsx`, `src/index.css` | DONE |

## Orden de ejecución recomendado

1. **003** — una línea, sin riesgo visual.
2. **004** — dos nombres de clase; por defecto se ve idéntico.
3. **001** — el de mayor impacto (lo que más se toca en un POS).
4. **002** — arregla el hover pegado en táctil de los anillos de luz.
5. **005** — recorta el escalonado del menú «Más».

## Dependencias

- **Ninguna lógica entre planes**, pero **001, 002 y 005 editan `src/index.css`** (zonas distintas:
  líneas ~144-170, ~35-63 / ~416-420 y ~680-681). Ejecútalos **en secuencia, no en paralelo**, o en la
  misma rama, para evitar conflictos de edición. Guíate por el texto citado, no solo por el número
  de línea, porque los números se desplazan tras cada plan.
- 003 y 004 tocan archivos distintos del CSS y pueden ir en cualquier momento.

## Cómo verificar cada plan

- **Mecánico** (Node vive en `~/.local/node/bin`): `npm run lint` (0 errores; hay 29 avisos
  preexistentes), `npm test` (todas pasan) y `npm run build`. El hook `pre-push` del repo corre lo mismo.
- **A mano**: cada plan trae su "feel check". Lo importante es probar en un teléfono o tablet **real**
  (o DevTools con emulación táctil) para los planes 001 y 002, y emular `prefers-reduced-motion`
  para 002, 003, 004 y 005.

## Fuera de alcance de estos planes (hallazgos de la auditoría aún sin plan)

- **#6** `transition-all` en el botón Cobrar (`PanelCarrito.jsx:770`, `:1075`), `CombosCatalogo.jsx:95` y `PantallaLogin.jsx:63`.
- **#7** Unificar curvas en tokens (`:root`): hay 8 curvas distintas y `cubic-bezier(0.23, 1, 0.32, 1)` escrita 15 veces.
- **#8** Rebotes en UI frecuente (barra «Ver carrito», pop de cantidad, interruptor `.kz-sw`); requiere probarlo a mano.

## Notas de la ejecución (commit base `1968f1f`)

- Los 5 planes se aplicaron sin desviaciones de código; `npm run lint` (0 errores), `npm test` (183) y `npm run build` pasan.
- **Hallazgo extra del plan 004:** su control de seguridad encontró un tercer `animate-pulse` que la auditoría
  no había listado: la insignia rosa con el contador de pedidos pendientes en `src/pantallas/Catalogo.jsx:233`
  (`… border-2 border-white animate-pulse`). El plan decía "repórtalo, no lo cambies", así que **queda sin
  `motion-safe:`**. Es el mismo arreglo (un prefijo) si se decide incluirlo.
- Pendiente de probar a mano en un teléfono o tablet real: que la tarjeta de producto y los anillos de luz
  ya no se queden "pegados" tras un toque (planes 001 y 002).
