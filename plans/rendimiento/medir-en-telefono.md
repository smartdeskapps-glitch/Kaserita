# Medir el POS en un teléfono real, sin cable (Paso A de la Fase 0)

Esta guía usa un **marcador (bookmarklet)**: un pequeño programa que guardas en el navegador del teléfono y que
muestra una cajita de medición sobre el POS. No hace falta ordenador, cable ni inspector.

- **Archivo del marcador**: [`scripts/medir-telefono.bookmarklet.txt`](../../scripts/medir-telefono.bookmarklet.txt) (una sola línea, ≈ 6.100 caracteres).
- **Código legible**: [`scripts/medir-telefono.js`](../../scripts/medir-telefono.js). Se regenera con `node scripts/generar-marcador.cjs`.

## Qué hace y qué NO hace

- **Hace**: mide el tiempo que tarda cada toque o tecla en ser procesado por la app (JavaScript + render de React) y el
  "peor evento hasta pintar" (lo que tú sientes), por cada paso que elijas. Muestra una tabla y la puede copiar.
- **No hace**: no envía nada a ningún servidor, no guarda datos, no lee tu sesión ni modifica ventas, productos o caja.
  Solo lee tiempos del propio navegador. Vive únicamente en tu teléfono; no está en ninguna página de Kaserita.
- **Cuidado con una sola cosa**: al medir vas a usar el POS de verdad. Sigue las instrucciones de cada paso, **no
  pulses "Cobrar e imprimir boleta"** (eso registraría una venta real) y vacía el carrito al terminar.

## Antes de empezar

1. Usa tu sesión real en `https://kaserita.smartdeskapps.com/pos`, **con el turno abierto** (hace falta para el paso Cobro).
2. Carrito **vacío** al empezar.
3. Desactiva el **ahorro de batería** y cierra otras aplicaciones (los dos ralentizan el teléfono y falsean la medición).
4. Ten a mano el teléfono más modesto que usen las tiendas: ese es el que importa.

## 1. Llevar el marcador al teléfono

El archivo es texto. Lo más sencillo: en el Mac abre `scripts/medir-telefono.bookmarklet.txt`, selecciona todo
(Cmd+A), copia (Cmd+C) y envíatelo a ti mismo por **WhatsApp ("Mensaje a ti mismo"), Notas compartidas o correo**.
También sirve **AirDrop** del archivo. En el teléfono, abre ese mensaje y **copia el texto completo**.

> Debe empezar por `javascript:` y terminar en `})();`. Si al pegarlo se recorta, volver a copiarlo desde el principio.

## 2. Guardarlo como marcador

**Android (Chrome)** — recomendado:
1. Abre cualquier página (por ejemplo el POS) y guárdala: menú ⋮ → ☆ **Añadir a marcadores**.
2. Menú ⋮ → **Marcadores** → mantén pulsado el que acabas de crear → **Editar**.
3. Nombre: `Medir POS`. En **URL**: borra todo y **pega el texto copiado** (empieza por `javascript:`). Guardar.

**iPhone (Safari)** — puede no funcionar (ver abajo):
1. Abre cualquier página y toca Compartir → **Añadir marcador**.
2. Marcadores (icono del libro) → **Editar** → toca el marcador → cambia el nombre a `Medir POS` y **pega el texto en la dirección**.

## 3. Ejecutarlo en el POS

1. Abre `https://kaserita.smartdeskapps.com/pos` (con tu sesión y el turno abierto).
2. **Android (Chrome)**: toca la barra de direcciones, escribe `Medir POS` y elige la sugerencia que tiene icono de **estrella**
   (no la de búsqueda). **iPhone**: icono de marcadores → `Medir POS`.
3. Debe aparecer una **cajita oscura arriba** con el título "Medir POS - elige un paso".

**Si no aparece nada**: el navegador bloqueó el marcador. Es esperable en **Safari del iPhone**, porque el POS tiene una política
de seguridad estricta (CSP) que Safari aplica también a los marcadores; Chrome en Android normalmente no la aplica a
los marcadores. En ese caso hay que usar otro teléfono con Chrome o la ruta con cable
(`fase-0-medir-y-red-de-seguridad.md`, Paso A). **Esta limitación no se pudo probar sin un teléfono real.**

## 4. Los 6 pasos

La cajita tiene un botón por paso. Elige el paso, lee la instrucción, pulsa **"Listo: voy a medir"** (se minimiza a una
píldora abajo a la izquierda que va mostrando `n` y la mediana en vivo) y haz la acción **con tu dedo, a ritmo normal**.
Para cambiar de paso, toca la píldora.

| Paso | Qué hacer |
|---|---|
| 1 Buscador | Escribe `leche` en el buscador, letra por letra (5 letras). Bórralo y repite 2 veces |
| 2 Tocar productos | Toca 8 productos distintos. Si se abre una ventana de cantidad (productos por kilo), ciérrala con Cancelar |
| 3 Carrito grande | Llena el carrito (unas 25 líneas) y luego toca 8 productos más |
| 4 Menú Más | Abre y cierra el menú Más 5 veces |
| 5 Cobro | Toca Cobrar y luego Exacto; vuelve con "Volver al carrito". Repite 3 veces. **No toques "Cobrar e imprimir boleta"** |
| 6 Ventana con formulario | Menú Más → Entrada de Mercadería. Escribe 10 letras en Proveedor, bórralas y **cierra sin guardar** |

Consejos: no hagas el paso 3 antes de los pasos 1 y 2 (el carrito grande cambia la medición del 2); si te equivocas
o se te cruza algo, **"Reiniciar todo"** borra los datos.

**Al terminar**: vacía el carrito (botón "Vaciar") y cierra cualquier ventana abierta.

## 5. Recoger los resultados

1. Toca la píldora → **Copiar resultados**. Si no copia, toca **Ver texto**, mantén pulsado el texto y elige Copiar.
2. Pégalo en un mensaje y mándamelo. Incluye el modelo del teléfono y si tiene el ahorro de batería activado.

La tabla que se copia tiene este formato:

```
| Paso | n | Mediana del manejador (ms) | Max del manejador (ms) | Peor evento hasta pintar (ms) |
```

## 6. Cómo leer los números

- **Mediana del manejador** (la columna que decide, igual que en `README.md`): ≤ 50 ms **verde → no hace falta tocar `main.jsx`**;
  50–100 ms amarillo → Fase 1; > 100 ms rojo → Fase 1 y valorar la Fase 2.
- **Peor evento hasta pintar**: es lo que se siente, e incluye el dibujado de la pantalla (que no depende de cómo esté escrito `main.jsx`).
  Como referencia, hasta ≈ 200 ms se considera una respuesta buena. Si en un navegador no está disponible, aparece `-`.
- Un valor suelto muy alto entre muchos normales (el máximo) suele ser un tropiezo puntual; importan la **mediana** y si se repite.

## 7. Quitarlo

- Toca **Cerrar** en la cajita, o recarga la página (la cajita desaparece sola).
- Para borrar el marcador: Chrome → menú ⋮ → Marcadores → mantén pulsado `Medir POS` → Eliminar.

## Cómo mide (por si lo quieres revisar)

Un oyente en **fase de captura** (se ejecuta antes que React) y otro en **fase de burbuja** (después de que React ya
procesó y renderizó el evento) en `window`: la diferencia es el tiempo del manejador. El "peor evento hasta pintar" sale de la
API Event Timing (`PerformanceObserver` de tipo `event`, umbral de 16 ms), que no todos los navegadores traen.
Es la misma técnica que `scripts/medir-interaccion.cjs`, que ya midió el POS en el ordenador con la CPU frenada.
Se probó en un navegador de escritorio emulando un teléfono táctil con la CPU 4× más lenta: sin errores y con valores
coherentes con la medición automática. No se ha probado en un teléfono real.
