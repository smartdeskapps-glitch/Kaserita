-- ============================================================
-- Kaserita: gestión de entradas de mercadería (anulación y edición atómica).
-- Ejecutar a mano en el SQL Editor de Supabase (aditivo e idempotente).
--
-- Agrega soporte para:
--   1. Columnas de anulación y actualización en `compras`.
--   2. Columnas `unidades_stock`, `es_pack` y `costo_anterior` en `compras_detalle`
--      para poder revertir packs y restaurar costos con precisión.
--   3. `anular_entrada_mercaderia(p_compra_id, p_motivo)`: soft-delete + reversión
--      atómica de stock y costo en una sola transacción.
--   4. `editar_entrada_mercaderia(p_compra_id, p_compra, p_items)`: calcula el delta
--      neto por producto y actualiza cabecera, detalle, stock y costo en una sola
--      transacción.
--
-- Seguridad: SECURITY INVOKER. Aplican las políticas RLS por bodega.
-- ============================================================

alter table public.compras
  add column if not exists anulada boolean not null default false,
  add column if not exists motivo_anulacion text,
  add column if not exists anulada_en timestamptz,
  add column if not exists actualizada_en timestamptz;

alter table public.compras_detalle
  add column if not exists unidades_stock numeric,
  add column if not exists es_pack boolean not null default false,
  add column if not exists costo_anterior numeric;

update public.compras_detalle
   set unidades_stock = cantidad
 where unidades_stock is null;

create index if not exists idx_compras_bodega_fecha
  on public.compras (bodega_id, fecha_registro desc);

create or replace function public.anular_entrada_mercaderia(
  p_compra_id uuid,
  p_motivo text default null
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_bodega uuid := public.mi_bodega_id();
  v_compra record;
  r record;
  v_hay_posterior boolean;
  v_costo_previo numeric;
begin
  if v_bodega is null then
    raise exception 'No autorizado.';
  end if;

  select id, bodega_id, fecha_registro, coalesce(anulada, false) as anulada
    into v_compra
    from public.compras
   where id = p_compra_id
     and bodega_id = v_bodega
     for update;

  if not found then
    raise exception 'La entrada no existe o no tienes permiso para anularla.';
  end if;

  if v_compra.anulada then
    return jsonb_build_object('compra_id', v_compra.id, 'ya_anulada', true);
  end if;

  update public.compras
     set anulada = true,
         motivo_anulacion = coalesce(nullif(trim(p_motivo), ''), 'Sin motivo especificado'),
         anulada_en = now()
   where id = v_compra.id
     and bodega_id = v_bodega;

  for r in
    select cd.producto_id,
           sum(coalesce(cd.unidades_stock, cd.cantidad)) as unidades,
           (array_agg(cd.costo_anterior order by cd.id asc))[1] as costo_anterior
      from public.compras_detalle cd
     where cd.compra_id = v_compra.id
       and cd.bodega_id = v_bodega
       and cd.producto_id is not null
     group by cd.producto_id
     order by cd.producto_id
  loop
    select exists (
      select 1
        from public.compras c2
        join public.compras_detalle cd2 on cd2.compra_id = c2.id
       where c2.bodega_id = v_bodega
         and coalesce(c2.anulada, false) = false
         and c2.id <> v_compra.id
         and c2.fecha_registro > v_compra.fecha_registro
         and cd2.producto_id = r.producto_id
    ) into v_hay_posterior;

    v_costo_previo := null;
    if not v_hay_posterior then
      select cd3.costo_unitario
        into v_costo_previo
        from public.compras c3
        join public.compras_detalle cd3 on cd3.compra_id = c3.id
       where c3.bodega_id = v_bodega
         and coalesce(c3.anulada, false) = false
         and c3.id <> v_compra.id
         and c3.fecha_registro <= v_compra.fecha_registro
         and cd3.producto_id = r.producto_id
       order by c3.fecha_registro desc, cd3.id desc
       limit 1;

      if v_costo_previo is null then
        v_costo_previo := r.costo_anterior;
      end if;
    end if;

    update public.productos
       set stock_actual = greatest(0, coalesce(stock_actual, 0) - r.unidades),
           precio_costo = case
             when not v_hay_posterior and v_costo_previo is not null then v_costo_previo
             else precio_costo
           end
     where id = r.producto_id
       and bodega_id = v_bodega;
  end loop;

  return jsonb_build_object('compra_id', v_compra.id, 'ya_anulada', false);
end;
$$;

create or replace function public.editar_entrada_mercaderia(
  p_compra_id uuid,
  p_compra jsonb,
  p_items jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_bodega uuid := public.mi_bodega_id();
  v_compra record;
  v_lineas integer;
  r record;
  v_hay_posterior boolean;
  v_costo_restaurar numeric;
begin
  if v_bodega is null then
    raise exception 'No autorizado.';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'La entrada no tiene productos.';
  end if;
  if jsonb_array_length(p_items) > 500 then
    raise exception 'La entrada tiene demasiadas líneas (máximo 500).';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_items) it
    where (it->>'producto_id') is null
       or coalesce((it->>'cantidad')::numeric, 0) <= 0
       or coalesce((it->>'unidades_stock')::numeric, 0) <= 0
       or coalesce((it->>'costo_unitario')::numeric, -1) < 0
  ) then
    raise exception 'Revisa las cantidades y costos de la entrada.';
  end if;

  select id, bodega_id, fecha_registro, nro_factura, coalesce(anulada, false) as anulada
    into v_compra
    from public.compras
   where id = p_compra_id
     and bodega_id = v_bodega
     for update;

  if not found then
    raise exception 'La entrada no existe o no tienes permiso para editarla.';
  end if;
  if v_compra.anulada then
    raise exception 'No se puede editar una entrada anulada.';
  end if;

  create temporary table if not exists tmp_edicion_entrada_prev (
    producto_id uuid primary key,
    costo_anterior numeric
  ) on commit drop;
  truncate table tmp_edicion_entrada_prev;

  insert into tmp_edicion_entrada_prev (producto_id, costo_anterior)
  select cd.producto_id,
         coalesce(
           (array_agg(cd.costo_anterior order by cd.id asc))[1],
           p.precio_costo
         )
    from public.compras_detalle cd
    left join public.productos p
      on p.id = cd.producto_id
     and p.bodega_id = v_bodega
   where cd.compra_id = v_compra.id
     and cd.bodega_id = v_bodega
     and cd.producto_id is not null
   group by cd.producto_id, p.precio_costo;

  for r in
    with viejos as (
      select cd.producto_id,
             sum(coalesce(cd.unidades_stock, cd.cantidad)) as unidades,
             (array_agg(cd.costo_anterior order by cd.id asc))[1] as costo_anterior
        from public.compras_detalle cd
       where cd.compra_id = v_compra.id
         and cd.bodega_id = v_bodega
         and cd.producto_id is not null
       group by cd.producto_id
    ),
    nuevos as (
      select x.producto_id,
             sum(x.unidades) as unidades,
             (array_agg(x.costo order by x.orden desc))[1] as costo
        from (
          select (e.it->>'producto_id')::uuid as producto_id,
                 (e.it->>'unidades_stock')::numeric as unidades,
                 (e.it->>'costo_unitario')::numeric as costo,
                 e.orden
            from jsonb_array_elements(p_items) with ordinality as e(it, orden)
        ) x
       group by x.producto_id
    )
    select coalesce(n.producto_id, v.producto_id) as producto_id,
           coalesce(n.unidades, 0) - coalesce(v.unidades, 0) as delta,
           (n.producto_id is not null) as sigue_en_entrada,
           n.costo as costo_nuevo,
           v.costo_anterior
      from viejos v
      full outer join nuevos n on n.producto_id = v.producto_id
     order by coalesce(n.producto_id, v.producto_id)
  loop
    select exists (
      select 1
        from public.compras c2
        join public.compras_detalle cd2 on cd2.compra_id = c2.id
       where c2.bodega_id = v_bodega
         and coalesce(c2.anulada, false) = false
         and c2.id <> v_compra.id
         and c2.fecha_registro > v_compra.fecha_registro
         and cd2.producto_id = r.producto_id
    ) into v_hay_posterior;

    v_costo_restaurar := null;
    if not r.sigue_en_entrada and not v_hay_posterior then
      select cd3.costo_unitario
        into v_costo_restaurar
        from public.compras c3
        join public.compras_detalle cd3 on cd3.compra_id = c3.id
       where c3.bodega_id = v_bodega
         and coalesce(c3.anulada, false) = false
         and c3.id <> v_compra.id
         and c3.fecha_registro <= v_compra.fecha_registro
         and cd3.producto_id = r.producto_id
       order by c3.fecha_registro desc, cd3.id desc
       limit 1;

      if v_costo_restaurar is null then
        v_costo_restaurar := r.costo_anterior;
      end if;
    end if;

    update public.productos
       set stock_actual = greatest(0, coalesce(stock_actual, 0) + r.delta),
           precio_costo = case
             when not v_hay_posterior and r.sigue_en_entrada then r.costo_nuevo
             when not v_hay_posterior and not r.sigue_en_entrada and v_costo_restaurar is not null then v_costo_restaurar
             else precio_costo
           end
     where id = r.producto_id
       and bodega_id = v_bodega;

    if not found and r.sigue_en_entrada then
      raise exception 'Uno de los productos de la entrada ya no existe en tu negocio.';
    end if;
  end loop;

  delete from public.compras_detalle
   where compra_id = v_compra.id
     and bodega_id = v_bodega;

  insert into public.compras_detalle (
    compra_id, bodega_id, producto_id, cantidad, costo_unitario, subtotal,
    unidades_stock, es_pack, costo_anterior
  )
  select v_compra.id, v_bodega,
         (it->>'producto_id')::uuid,
         (it->>'cantidad')::numeric,
         (it->>'costo_unitario')::numeric,
         coalesce((it->>'subtotal')::numeric, (it->>'cantidad')::numeric * (it->>'costo_unitario')::numeric),
         (it->>'unidades_stock')::numeric,
         coalesce((it->>'es_pack')::boolean, false),
         coalesce(prev.costo_anterior, p.precio_costo)
    from jsonb_array_elements(p_items) it
    left join tmp_edicion_entrada_prev prev
      on prev.producto_id = (it->>'producto_id')::uuid
    left join public.productos p
      on p.id = (it->>'producto_id')::uuid
     and p.bodega_id = v_bodega;
  get diagnostics v_lineas = row_count;

  update public.compras
     set cajero_id = coalesce(nullif(p_compra->>'cajero_id', '')::uuid, cajero_id),
         proveedor_nombre = nullif(trim(coalesce(p_compra->>'proveedor_nombre', '')), ''),
         nro_factura = coalesce(nullif(trim(coalesce(p_compra->>'nro_factura', '')), ''), v_compra.nro_factura),
         total = coalesce((p_compra->>'total')::numeric, 0),
         actualizada_en = now()
   where id = v_compra.id
     and bodega_id = v_bodega;

  return jsonb_build_object('compra_id', v_compra.id, 'lineas', v_lineas);
end;
$$;

revoke all on function public.anular_entrada_mercaderia(uuid, text) from public, anon;
grant execute on function public.anular_entrada_mercaderia(uuid, text) to authenticated;

revoke all on function public.editar_entrada_mercaderia(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.editar_entrada_mercaderia(uuid, jsonb, jsonb) to authenticated;

NOTIFY pgrst, 'reload schema';
