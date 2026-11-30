# Plan 5 — Avisos del asesor de Supabase

- **Status**: REVISADO — casi todos son "aceptar y documentar". Solo uno tiene acción opcional.
- **Fuente**: informes `get_advisors` (seguridad y rendimiento) del 2026-11-30.

## Resumen y recomendación

| Aviso | Cantidad | Veredicto | Motivo |
|---|---|---|---|
| Vista `bodegas_delivery` con `SECURITY DEFINER` (nivel ERROR) | 1 | **Aceptar y documentar** | Es pública a propósito: lista las tiendas con delivery activo, con el teléfono del dueño, para pedir por WhatsApp |
| Funciones `SECURITY DEFINER` ejecutables sin sesión (`anon`) | 11 | **Aceptar** 7 y **opcional** 2 (ver abajo) | 5 son del flujo público de delivery (`obtener_*_delivery`, `bodega_admite_pedido_delivery`, `stock_reservado_delivery`): intencionales. `es_superadmin` (36 políticas, 21 aplican a `anon`/`public`) y `mi_bodega_id` (84 políticas, 64 aplican a `anon`/`public`) se usan en políticas que evalúa `anon`: **revocarles el permiso las rompería**. `mi_bodega_permite_fotos` y `mi_cliente_delivery_id` solo aparecen en políticas de `authenticated` |
| Funciones `SECURITY DEFINER` ejecutables con sesión | 42 | **Revisar por función si se quiere** | En su mayoría son la API del POS (RPC) acotada por bodega. **No se revisaron una por una** en esta tanda |
| Tablas con RLS activa y sin políticas | 5 | **Aceptar** | `avisos_tienda`, `correlativos_bodega`, `intentos_pin_cajero`, `limites_anonimos`, `reseteos_pin`: el frontend **no** las lee directamente (0 usos de `.from(...)`) y las menciona el SQL del repo (funciones `SECURITY DEFINER`); "sin políticas" = acceso directo denegado, que es lo correcto |
| 24 índices sin uso | 24 | **Dejar** | Casi todos son índices de claves foráneas (`idx_*_id`): necesarios para borrados en cascada y para cuando crezcan las tablas. Hoy hay 498 ventas y 3 bodegas, así que "sin uso" no significa "sobran" |
| Extensión `btree_gist` en el esquema `public` | 1 | **Opcional** | Ver abajo |
| Protección de contraseñas filtradas desactivada | 1 | **No aplica** | Ya no hay contraseñas (proveedor de correo apagado) y la función es de plan Pro |

## Acción opcional: mover `btree_gist` a otro esquema

Solo mejora la limpieza del informe; no cambia el comportamiento. Riesgo bajo pero no nulo: algún objeto que dependa de los operadores de esa extensión
(por ejemplo, una restricción de exclusión en agenda/citas).

1. **Comprobar dependencias**:
   ```sql
   select d.objid::regclass, d.deptype from pg_depend d join pg_extension e on e.oid = d.refobjid where e.extname = 'btree_gist' and d.classid = 'pg_class'::regclass;
   select conname, conrelid::regclass, pg_get_constraintdef(oid) from pg_constraint where contype = 'x';
   ```
2. Si hay restricciones de exclusión, **probar fuera de producción** primero (rama de Supabase).
3. Aplicar: `alter extension btree_gist set schema extensions;` y comprobar que las restricciones siguen funcionando (insertar y rechazar un solape en una transacción con `rollback`).
4. **Deshacer**: `alter extension btree_gist set schema public;`.

## Acción opcional: quitar `anon` de dos funciones auxiliares

`mi_bodega_permite_fotos()` y `mi_cliente_delivery_id()` solo se usan en políticas que aplican a `authenticated` (3 y 5 políticas; ninguna evalúa `anon`),
así que `anon` no necesita ejecutarlas. Quitárselo limpia 2 de los 11 avisos.

1. **Comprobar primero** que la tienda de delivery (repo `Kaserita_Delivery`) no las llama como usuario sin sesión (`rpc('mi_cliente_delivery_id')` sin iniciar sesión).
2. Aplicar:
   ```sql
   revoke execute on function public.mi_bodega_permite_fotos() from anon;
   revoke execute on function public.mi_cliente_delivery_id() from anon;
   ```
3. Probar: el POS carga con sesión real, y la tienda de delivery funciona **con y sin** sesión (catálogo público y "mis pedidos").
4. **Deshacer**: `grant execute on function public.mi_bodega_permite_fotos() to anon;` (y la otra igual).

## Documentar lo aceptado

Para que el próximo aviso no se confunda con un olvido, añadir un comentario en la base a la vista pública:

```sql
comment on view public.bodegas_delivery is 'Vista publica a proposito (SECURITY DEFINER): tiendas con delivery activo para el catalogo y el pedido por WhatsApp. Expone nombre, direccion, horario y telefono del dueño. Revisado 2026-11-30.';
```

## Boundaries

- No revocar `EXECUTE` a `anon` sobre las 4 funciones auxiliares de RLS sin antes reescribir las políticas que las usan.
- No borrar índices de claves foráneas.
