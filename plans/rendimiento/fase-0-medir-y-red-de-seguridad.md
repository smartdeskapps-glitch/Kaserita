# Fase 0 — Medir en un teléfono real y preparar la red de seguridad

- **Status**: PARCIAL — parte automática hecha el 2026-11-30 (Pasos B y D); **falta el Paso A en un teléfono real**.
  Resultados y decisión provisional (PARAR) en [mediciones.md](mediciones.md).
- **Commit base**: 1a96c78
- **Puerta**: ninguna; es siempre la primera fase.
- **Riesgo**: nulo (no cambia código del producto).
- **Resultado esperado**: una tabla de números y una decisión (parar / Fase 1 / Fase 2).

## Objetivo

Saber si alguna interacción frecuente tarda más de 50 ms en el teléfono que usan las tiendas, y dejar listas las
herramientas que permiten refactorizar `main.jsx` sin romper el POS.

## Paso A — Medir en un teléfono real

> **Sin cable**: usa el marcador de [medir-en-telefono.md](medir-en-telefono.md) (recomendado: más sencillo; el cable abajo
> queda como alternativa si el navegador del teléfono bloquea el marcador, algo posible en Safari del iPhone).

1. Conecta el teléfono al ordenador:
   - **Android (Chrome)**: depuración USB activada, en el ordenador abre `chrome://inspect` y elige la pestaña.
   - **iPhone (Safari)**: Ajustes → Safari → Avanzado → Inspector web; en el Mac, Safari → Desarrollo → tu iPhone.
2. En el teléfono abre `https://kaserita.smartdeskapps.com/pos` con una sesión real (con turno abierto si quieres
   medir el cobro).
3. En la consola del inspector pega este código (instala los observadores; no modifica la app):

```js
window.__ev = [];
new PerformanceObserver(l => { for (const e of l.getEntries()) window.__ev.push({
  n: e.name, handler: Math.round(e.processingEnd - e.processingStart),
  delay: Math.round(e.processingStart - e.startTime) }); })
  .observe({ type: 'event', durationThreshold: 16, buffered: true });
window.__lt = [];
new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push(Math.round(e.duration)); })
  .observe({ type: 'longtask', buffered: true });
window.__resumen = () => {
  const por = {}; for (const e of window.__ev) (por[e.n] = por[e.n] || []).push(e.handler);
  const med = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  return JSON.stringify({
    eventos: Object.fromEntries(Object.entries(por).map(([n, a]) => [n, { n: a.length, mediana: med(a), max: Math.max(...a) }])),
    tareasLargasMs: window.__lt,
  });
};
```

4. Con **dedos reales** (no desde la consola: solo cuentan los eventos reales) haz, en este orden, y lee
   `window.__resumen()` después de cada bloque:
   - **Bloque 1 — catálogo**: escribe 5 letras una a una en el buscador; borra; toca 5 productos distintos.
   - **Bloque 2 — carrito lleno**: añade **30 líneas** distintas al carrito y repite "tocar un producto" y
     "cambiar una cantidad". (El coste puede crecer con el tamaño del carrito.)
   - **Bloque 3 — menú y cobro**: abre el menú «Más», abre el cobro, teclea un monto con el teclado numérico.
   - **Bloque 4 — modales con formularios** (los más pesados): abre "Entrada de mercadería" con 20 ítems y teclea
     en un campo; abre "Mi link de pedidos" (Delivery) y teclea en un campo.
5. **Al terminar, vacía el carrito** (botón "Vaciar") para no dejar estado en el teléfono.

## Paso B — Proxy en el ordenador (si no hay teléfono a mano)

**Automatizado y probado** (requiere el Paso D.1, Playwright): `npm run build` y después

```bash
NODE_PATH=$HOME/.herramientas-kaserita/node_modules node scripts/medir-interaccion.cjs dist --cpu=6 --rep=24
```

Abre el POS en "Bodega Demo", frena la CPU 6× y mide el tiempo del manejador (JS + render de React) del buscador, de
tocar productos (también por kilo y con carrito de 21 líneas), del menú, del cobro y de escribir en tres modales.
Usa `--cpu=1` para la referencia sin freno. Es una aproximación, **no sustituye al teléfono** (ver los límites en
[mediciones.md](mediciones.md)). Alternativa manual: en Chrome normal (no en el panel integrado de la herramienta,
que pinta a ≈ 2 cuadros por segundo), DevTools → Performance → CPU: 6× slowdown, con el código del Paso A.

## Paso C — Qué se redibuja (solo si el Paso A sale amarillo o rojo)

1. `npm run dev` y abre `http://localhost:5173/pos` con la extensión **React Developer Tools**.
2. Ajustes del Profiler → "Record why each component rendered". Graba "tocar un producto" y "teclear en el
   buscador". Anota qué componentes se redibujan **sin que cambien sus props** y cuánto tarda cada uno.
3. El login desde `localhost` está cerrado (`localhost:5173` no está en las Redirect URLs de Supabase). Alternativas:
   usar la sesión de demostración que inyecta `scripts/humo-pos.cjs` (`addInitScript` con `localStorage`), o
   añadir `http://localhost:5173/pos` **temporalmente** en Supabase (Authentication → URL Configuration) y quitarla al
   terminar. La copia local usa datos de **producción**.

## Paso D — Red de seguridad (antes de cualquier refactor)

1. **Instalar Playwright** (hoy no está en el repo; los scripts lo necesitan). Dos opciones:
   - Opción A (cambia `package.json`): `npm i -D playwright && npx playwright install chromium`
     (descarga ≈ 150 MB de Chromium; en Vercel `npm ci` instalaría el paquete pero no el navegador).
   - Opción B (no toca el repo; **es la que se usó**): `npm i --prefix ~/.herramientas-kaserita playwright && ~/.herramientas-kaserita/node_modules/.bin/playwright install chromium`
     y ejecutar los scripts con `NODE_PATH=~/.herramientas-kaserita/node_modules`.
     (Ocupa ≈ 616 MB en `~/Library/Caches/ms-playwright`.)
2. Con el código **sin cambios**: `npm run build && cp -R dist /tmp/dist-antes && NODE_PATH=~/.herramientas-kaserita/node_modules node scripts/humo-pos.cjs`.
   Debe terminar sin ningún "FALLA". Si ya falla en el estado actual, **parar** y arreglar eso primero.
   (El 2026-11-30 fallaba por selectores desactualizados; ya está corregido: 17 pasos `ok`, 0 errores.)
3. Guardar `/tmp/dist-antes` para `node scripts/comparar-render.cjs /tmp/dist-antes dist` después de cada commit.
4. Lista de comprobación manual (lo que los scripts no cubren): abrir turno; añadir producto normal, por kg
   (balanza), pack y combo; aplicar descuento; cobrar en efectivo, mixto y con Yape/Plin; ticket e impresión;
   venta en espera; Fiados (cobrar deuda); anular una venta; cierre de caja; lector de código; venta sin conexión.

## Paso E — Registrar y decidir

Copia esta tabla a `plans/rendimiento/mediciones.md` (archivo nuevo) y rellénala:

```md
# Mediciones — <fecha> — <teléfono / modelo / navegador> — commit <hash>
| Interacción | n | Mediana (ms) | Máx (ms) | Tareas largas |
|---|---|---|---|---|
| Escribir en el buscador (28 productos) |  |  |  |  |
| Tocar un producto |  |  |  |  |
| Tocar un producto con carrito de 30 líneas |  |  |  |  |
| Cambiar cantidad con carrito de 30 líneas |  |  |  |  |
| Abrir menú «Más» |  |  |  |  |
| Teclear monto en el cobro |  |  |  |  |
| Teclear en "Entrada de mercadería" (20 ítems) |  |  |  |  |
| Teclear en "Mi link de pedidos" |  |  |  |  |
```

**Decisión** (según los umbrales del README): todo ≤ 50 ms ⇒ **PARAR** (marca el plan como "no necesario");
alguna interacción 50–100 ms ⇒ Fase 1; > 100 ms ⇒ Fase 1 y evaluar Fase 2 del racimo implicado.

## Boundaries

- Do NOT modificar `src/` en esta fase.
- Do NOT guardar capturas con datos de clientes reales en el repositorio.
- If Playwright no se puede instalar, sigue con los Pasos A–C (sin la red automática) y **no hagas** las Fases 1–2.

## Verification

- **Done when**: existe `plans/rendimiento/mediciones.md` con números del teléfono real (o del proxy 6×), `humo-pos.cjs`
  pasa sobre el código actual y hay una decisión escrita (parar / Fase 1 / Fase 2).
