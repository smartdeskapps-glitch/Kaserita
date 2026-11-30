# Pendientes del proyecto — estado y planes

- **Commit base**: `f37c1db` (los cambios de esta tanda están sin commit en el momento de escribir esto).
- **Fecha**: 2026-11-30.

## Lo que se ejecutó en esta tanda (verificado)

| Qué | Resultado | Cómo se verificó |
|---|---|---|
| Dependencias dentro de sus rangos (`supabase-js` 2.116→2.120, `vite` 8.3→8.4, `vitest` 5.0→5.1, `@vitejs/plugin-react` 6.1→6.3, `postcss`, `autoprefixer`) | Solo cambia `package-lock.json`; 0 vulnerabilidades | lint, 183 pruebas, build, humo-pos y **12/12 pantallas IGUAL** (comparar-render) |
| Lint | **0 avisos y 0 errores** (antes 29): 13 comentarios `eslint-disable` innecesarios y 16 restos de código muerto | humo-pos y **12/12 pantallas IGUAL** |
| Tercer `animate-pulse` (insignia de pedidos, `Catalogo.jsx:233`) | Ahora `motion-safe:animate-pulse` | lint/build; solo cambia un nombre de clase |
| `transition-all` → propiedades concretas (hallazgo 6) | Botones Cobrar (`transition-colors`), tarjeta de combo (`transition`), tarjeta de login (`transition-[opacity,transform]`) | computed style en el navegador; diferencias de render = solo esos nombres de clase |
| Curvas en tokens (hallazgo 7) | `--ease-out`, `--ease-in-out`, `--ease-drawer` en `:root`; 19 curvas escritas a mano ahora las usan | computed style: las variables resuelven a la curva correcta |

Además se corrigió `scripts/comparar-render.cjs`: tenía el mismo selector desactualizado que `humo-pos.cjs` («Más opciones»).

## Lo que necesita tu confirmación

| Pendiente | Qué | Por qué espera |
|---|---|---|
| Borrar 4 cuentas de prueba de Supabase Auth | `temp_1234_…@kaserita.app`, `temp_5555_…@kaserita.app`, `temp_9999_…@kaserita.app` (3-sep) y `df-audit-1791798491@example.com` (12-oct) | Borrado **permanente**. Comprobado: 0 pagos, 0 roles, 0 archivos; solo 1 sesión activa que se cierra con la cuenta |

## Planes (requieren decisión o prueba en un dispositivo real)

| # | Plan | Tipo | Esfuerzo | Riesgo |
|---|---|---|---|---|
| 1 | [Candado para cambiar PIN](plan-1-candado-pin.md) | **Decisión de seguridad** | Medio | Medio |
| 2 | [Rebotes y duraciones largas](plan-2-rebotes-animacion.md) | Decisión de diseño + prueba en teléfono | Bajo | Bajo |
| 3 | [Fotos más chicas](plan-3-fotos-mas-chicas.md) | Decisión de calidad; toca otro repositorio | Medio | Medio |
| 4 | [Iconos de Font Awesome propios](plan-4-iconos-propios.md) | Mejora de carga | Medio | Bajo–medio |
| 5 | [Avisos del asesor de Supabase](plan-5-asesor-supabase.md) | Revisión; casi todo "aceptar" | Bajo | Bajo |

## Decisión pendiente menor

- **Punto verde de «Turno Abierto»** (`Catalogo.jsx:43`): hoy late con `motion-safe:animate-pulse`. El CSS del propio botón dice que ese
  estado debe estar quieto. Si prefieres que quede **fijo**, quitar la clase `motion-safe:animate-pulse` de esa línea (una línea).
