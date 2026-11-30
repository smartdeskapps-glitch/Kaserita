# Plan 4 — Iconos de Font Awesome propios (solo los que se usan)

- **Status**: PROPUESTA.
- **Severidad**: baja (carga inicial y una dependencia externa). **Riesgo**: bajo–medio (un icono que falte se ve como un cuadrado vacío).

## Problema

Las páginas cargan la hoja completa de Font Awesome 6.5.1 desde `cdnjs.cloudflare.com` (`all.min.css`) y, de allí, las fuentes de iconos. El proyecto usa **82 iconos
distintos** (275 usos de `fa-solid`, 5 de `fa-regular` y 2 de `fa-brands`) de varios miles disponibles.

Tamaños medidos hoy en el CDN:

| Archivo | Tamaño |
|---|---|
| `all.min.css` | 102 KB sin comprimir (≈ 22 KB comprimido) |
| `fa-solid-900.woff2` | 156 KB |
| `fa-regular-400.woff2` | 25 KB |
| `fa-brands-400.woff2` | 117 KB (solo se descarga si aparece un icono de marca) |

Un subconjunto de 82 iconos debería quedar en el orden de **15–25 KB de fuente y ≈ 3 KB de CSS** (**estimación, no medida**). Además se quita una dependencia
de un tercero (DNS+TLS extra) y `cdnjs` desaparece de la política de seguridad (CSP).

Las fuentes se cachean tras la primera visita, así que la ganancia real es sobre todo en la **primera carga**.

## Objetivo

Servir los iconos desde el propio dominio con una fuente y una hoja reducidas, sin cambiar ni un icono.

## Pasos

1. **Listar los iconos usados** (la lista exacta, reproducible):
   ```bash
   grep -rhoE "fa-(solid|regular|brands) fa-[a-z0-9-]+" src *.html | sort -u
   ```
   Revisar también iconos usados solo en HTML estático (`index.html`, `registro.html`, `reclamos.html`, `privacidad.html`, `terminos*.html`, `manual/`).
2. **Obtener los códigos** de cada icono (clase → carácter Unicode) desde `all.min.css` (cada regla `.fa-nombre::before{content:"\fxxx"}`).
3. **Generar la fuente reducida** con `pyftsubset` (herramienta `fonttools`; `pip install fonttools brotli`) sobre `fa-solid-900.woff2`, `fa-regular-400.woff2`
   y `fa-brands-400.woff2`, conservando solo esos caracteres: `pyftsubset fa-solid-900.woff2 --unicodes=U+f0xx,... --flavor=woff2 --output-file=fa-solid-subset.woff2`.
4. **Generar una hoja `fa-subset.css`** con: el `@font-face` de cada fuente, las clases base (`.fa-solid`, `.fa-regular`, `.fa-brands`, `.fa`) y **solo** las 82 reglas `::before`.
5. Copiar fuentes y hoja a `public/` (por ejemplo `public/fa/`), conservar el aviso de licencia (iconos CC BY 4.0, fuentes SIL OFL 1.1, código MIT).
6. **Sustituir** el `<link>` de `cdnjs` por la hoja propia en `pos.html`, `admin.html`, `index.html`, `registro.html` y las demás que lo usen
   (mantener el patrón de carga diferida `media="print"` + `/estilos-diferidos.js` que ya usan).
7. **CSP** (`vercel.json`): retirar `https://cdnjs.cloudflare.com` de `style-src` y `font-src` **solo cuando ninguna página lo siga usando**.
8. **Comprobar que no falta ningún icono**: para cada clase de la lista, verificar que existe su regla en `fa-subset.css`.

## Boundaries

- No actualizar la versión de Font Awesome (se queda 6.5.1).
- No tocar `public/manual/` si carga su propia copia; revisarlo aparte.
- No cambiar clases de iconos en el código: el marcado queda igual.

## Verificación

- `npm run lint`, `npm test`, `npm run build`, `node scripts/humo-pos.cjs` en verde.
- `node scripts/comparar-render.cjs <antes> <después>`: el HTML dibujado es **IGUAL** (los iconos son clases; el marcado no cambia).
- **A mano**: recorrer POS, `/admin`, registro y páginas legales y comprobar que **ningún icono sale como cuadrado vacío ni desaparece**.
- Medir los pesos reales con la herramienta de red (antes ≈ 125 KB de CSS+fuente sólida; objetivo ≤ 30 KB).
- **Deshacer**: volver a poner el `<link>` de `cdnjs` y la entrada de CSP.
