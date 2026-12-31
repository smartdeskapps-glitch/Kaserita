-- ============================================================
-- Kaserita: conexión de Gastos con Dashboard y Cierre de Caja.
-- Ejecutar a mano en el SQL Editor de Supabase (aditivo e idempotente).
--
-- 1. Agrega `sale_de_caja` y `turno_id` a `gastos` para poder descontar del
--    arqueo de caja los gastos pagados con efectivo del turno.
-- 2. Crea `dashboard_gastos_resumen(p_bodega_id, p_desde, p_hasta)` para
--    resumir total, conteo, desglose por categoría y por día en Postgres
--    (sin límite de filas).
--
-- Seguridad: SECURITY INVOKER (aplican las políticas RLS por bodega).
-- ============================================================

alter table public.gastos
  add column if not exists sale_de_caja boolean not null default false,
  add column if not exists turno_id uuid;

create index if not exists gastos_bodega_turno_idx
  on public.gastos (bodega_id, turno_id)
  where turno_id is not null;

create or replace function public.dashboard_gastos_resumen(
  p_bodega_id uuid,
  p_desde date,
  p_hasta date
)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  with ok as (
    select
      g.fecha,
      g.categoria,
      g.monto::numeric as monto,
      coalesce(g.sale_de_caja, false) as sale_de_caja
    from public.gastos g
    where g.bodega_id = p_bodega_id
      and g.fecha >= p_desde
      and g.fecha <= p_hasta
  )
  select jsonb_build_object(
    'total', coalesce((select sum(monto) from ok), 0),
    'n', (select count(*) from ok),
    'en_caja', coalesce((select sum(monto) from ok where sale_de_caja), 0),
    'por_categoria', coalesce((
      select jsonb_agg(
        jsonb_build_object('categoria', categoria, 'total', total, 'n', n)
        order by total desc
      )
      from (
        select categoria, sum(monto) as total, count(*) as n
        from ok
        group by categoria
      ) c
    ), '[]'::jsonb),
    'por_dia', coalesce((
      select jsonb_agg(
        jsonb_build_object('fecha', fecha, 'total', total)
        order by fecha
      )
      from (
        select fecha, sum(monto) as total
        from ok
        group by fecha
      ) d
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.dashboard_gastos_resumen(uuid, date, date) from public, anon;
grant execute on function public.dashboard_gastos_resumen(uuid, date, date) to authenticated;

notify pgrst, 'reload schema';
