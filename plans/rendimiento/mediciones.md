# Mediciones — 2026-11-30 — Fase 0 (parte automática, en el ordenador)

- **Commit medido**: `5425fb6` (build de producción con `npm run build`)
- **Herramienta**: `node scripts/medir-interaccion.cjs <dist> --cpu=<1|6> --rep=24`
- **Entorno**: Chromium headless (Playwright 1.65.1, Chrome Headless Shell 159) en un Mac, POS compilado en
  "Bodega Demo" (24 productos de demostración, sin tocar Supabase), eventos reales por el protocolo del navegador.
  CPU normal (1×) y frenada (6×, `Emulation.setCPUThrottlingRate`) para imitar un teléfono modesto.
- **Qué mide**: el tiempo del **manejador** del evento = JavaScript + render síncrono de React (oyente en captura
  antes de React y oyente en burbuja después). **No** incluye estilo, layout ni pintado.
- **Estado**: PARCIAL. Falta el Paso A (teléfono real) de `fase-0-medir-y-red-de-seguridad.md`.

## Resultados (mediana en ms, entre paréntesis el máximo)

| Interacción (evento) | n | CPU 1× | CPU 6× |
|---|---|---|---|
| Escribir una tecla en el buscador (`input`) | 24 | 1,3 (2,8) | 8,2 (21,2) |
| Tocar un producto, carrito casi vacío | 21 | 2,1 (3,4) | 14,9 (26,6) |
| Tocar un producto **por kilo** (abre el modal de cantidad) | 6 | 2,9 (9,2) | 22,1 (**64,9**) |
| Tocar un producto, carrito de **21 líneas** | 22 | 1,9 (2,3) | 12,9 (16,2) |
| Abrir el menú «Más» (clic) | 12 | 2,3 (3,5) | 15,7 (17,7) |
| Menú «Más» (tecla Escape al cerrar) | 12 | 3,0 (4,0) | 21,3 (30,3) |
| Abrir el cobro / tocar «Exacto» (clic) | 2 | 4,8 (4,8) | 35,4 (35,4) |
| Escribir en «Entrada de mercadería» (`input`) | 10 | 2,3 (2,9) | 16,5 (**55,5**) |
| Escribir en «Registrar productos» (`input`) | 10 | 2,2 (2,8) | 17,3 (20,8) |
| Escribir en «Combos» (`input`) | 10 | 2,3 (2,7) | 13,4 (15,2) |

Tareas largas (> 50 ms) no se midieron en esta herramienta; el máximo observado fue **64,9 ms** (un solo clic).

## Decisión

**PARAR: no ejecutar las Fases 1 ni 2 por razones de rendimiento.**

- Con la CPU 6× más lenta, **todas las medianas quedan entre 8 y 35 ms**, por debajo del umbral verde (50 ms).
  La relación entre 6× y 1× (≈ 6–7×) confirma que el freno se aplicó.
- Tener 21 líneas en el carrito **no** empeora tocar un producto (12,9 ms frente a 14,9 con el carrito casi vacío).
  Escribir dentro de modales con formularios cuesta lo mismo que escribir en el buscador (13–17 ms):
  el estado de cada modal vive en `PosApp`, pero con estos datos eso no se nota.
- Hay **picos aislados de 51–65 ms** en acciones poco frecuentes (el clic que abre el modal de cantidad de un
  producto por kilo; una tecla suelta en «Entrada de mercadería»; una tecla al cerrar un modal). Con 6–10 muestras
  el P95 coincide con el máximo, así que son un solo valor atípico; probablemente recolección de basura. No justifican refactorizar.
- La interacción más pesada en mediana es **abrir el cobro** (35 ms a 6×), que solo ocurre una vez por venta.

## Límites de esta medición (por qué no es definitiva)

1. **No es un teléfono real.** El freno de CPU no imita memoria, GPU ni las diferencias de Safari en iPhone ni de Chrome en
   Android de gama baja. Es una aproximación.
2. **24 productos.** Una bodega con cientos de productos tiene más tarjetas y un filtrado más largo (aunque el catálogo ya
   usa `useMemo`, tandas de 60 y `React.memo` en las tarjetas).
3. Solo el manejador: no mide el pintado (que depende del navegador, no de cómo esté escrito `main.jsx`).
4. Pocas muestras en algunas filas (n = 2 en el cobro, 6 por kilo): las medianas son orientativas.

## Qué falta

- **Paso A**: repetir las mismas interacciones en un teléfono real (y con el catálogo real de una tienda grande). Guía sin
  cable con marcador: [medir-en-telefono.md](medir-en-telefono.md). Si todo sigue ≤ 50 ms, la decisión de parar queda confirmada.
- Registrar aquí esas mediciones cuando existan (plantilla: la tabla que copia el marcador).

## Hallazgos secundarios de esta fase

- `scripts/humo-pos.cjs` estaba **desactualizado** (último cambio del 5-nov) y fallaba en el código actual. Se corrigieron 4
  selectores: el botón de menú ahora es «Menú» (antes «Más opciones»), el formulario de cajero pone nombre y DNI primero,
  el texto del turno es «Turno Abierto» y los módulos ahora se abren como **pestañas** en la pantalla de venta (se detectan
  con la clase `pestana-entra`). Tras el arreglo: **17 pasos `ok`, 0 errores**, incluida una venta completa en efectivo.
- Playwright ocupa **≈ 616 MB** en disco (`~/Library/Caches/ms-playwright`), no los 150 MB que decía el plan.
