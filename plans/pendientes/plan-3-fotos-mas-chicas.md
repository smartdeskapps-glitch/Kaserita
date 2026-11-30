# Plan 3 — Fotos de producto más chicas

- **Status**: PROPUESTA — decisión de calidad; **toca otro repositorio** (`Kaserita_Delivery`, la tienda pública).
- **Severidad**: baja (peso, no un fallo). **Riesgo**: medio (calidad visible y fotos ya subidas).

## Problema

En el POS, las tarjetas muestran la foto a **≈ 76 × 54 px**, pero las fotos se descargan a **480 × 480** (perfil `normal`). En la medición de producción:
27 fotos = **547 KB**, 20 KB de media (una de 116 KB). Con el cache largo ya aplicado el costo baja después de la primera carga, pero la
**primera visita** y los datos móviles se benefician de fotos más chicas.

Perfiles actuales en `src/PanelAdminCompartido.jsx:50-53`:

```js
const PERFILES_FOTO = {
  normal: { maxKB: 20, dimension: 480, calidad: 0.8, calidadMinima: 0.35, calidadTrasAchicar: 0.6, factorAchicar: 0.8, dimensionMinima: 120 },
  alta:   { maxKB: 150, dimension: 900, calidad: 0.85, calidadMinima: 0.65, calidadTrasAchicar: 0.75, factorAchicar: 0.9, dimensionMinima: 640 },
};
```

El perfil `alta` es un interruptor por bodega (`bodegas.fotos_alta_calidad`, "HD") y no se toca.

## Qué decidir

1. **¿Quién más muestra estas fotos?** La tienda de delivery (repo `Kaserita_Delivery`) usa las mismas URL del bucket `Productos`. Si ahí se muestran
   grandes (detalle de producto), bajar el tamaño las dejaría borrosas. **Antes de cambiar nada hay que mirar ese repositorio** y medir a qué tamaño se pintan.
2. **Tamaño objetivo**: propuesta `dimension: 320`, `maxKB: 12` para `normal` (cubre pantallas retina de 2× con tarjetas de hasta 160 px).

## Pasos (si se decide)

1. En el repo `Kaserita_Delivery`, buscar dónde se muestran fotos de producto y a qué ancho máximo (CSS `width`, `sizes`). Si alguna pasa de ≈ 320 px, **parar**
   o dejar `normal` como está y bajar solo la tarjeta del POS pidiendo una versión más chica (ver "Alternativa").
2. En `src/PanelAdminCompartido.jsx`, cambiar en `normal`: `maxKB: 20 → 12` y `dimension: 480 → 320` (y `dimensionMinima` se queda en 120).
3. `npm run lint`, `npm test`, `npm run build`.
4. **Probar con una foto real** subida desde el POS (productos de ejemplo): comparar peso y aspecto con una foto antigua de 480 px.
5. Las fotos existentes **no cambian** (conservan 480 px). Solo las nuevas o las reemplazadas serán más chicas.

### Alternativa (sin tocar lo que ve la tienda)

Mantener 480 px en el bucket y que el POS pida una versión redimensionada. **No está disponible**: las transformaciones de imagen de Supabase son de plan de pago
y el proyecto está en plan Free.

### Re-comprimir las fotos existentes (opcional, aparte)

Requiere un script con la clave de servicio de Supabase que baje cada foto, la redimensione y la vuelva a subir con el mismo nombre. Es destructivo (sobrescribe) y
no se recomienda sin una copia previa del bucket.

## Boundaries

- No tocar el perfil `alta`.
- No cambiar nada de la lógica de compresión, solo las constantes del perfil `normal`.
- No re-subir fotos existentes sin copia de seguridad.

## Verificación

- Una foto nueva pesa ≈ 8–12 KB (antes ≈ 20 KB) y se ve nítida en la tarjeta del POS en una pantalla retina.
- La tienda de delivery muestra bien las fotos **nuevas** (si las muestra grandes, revertir).
- **Deshacer**: volver `dimension: 480` y `maxKB: 20`.
- **Beneficio esperado (estimación, no medida)**: de ≈ 550 KB a ≈ 250–300 KB para esas 27 fotos en la primera visita.
