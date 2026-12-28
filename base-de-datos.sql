-- PEDIDOS DEL MORRAL Y DEL MASAJEADOR N7. Las dos landings usan la función crear_pedido, por eso este archivo
-- es IGUAL en los dos repositorios: si cambias uno, cambia el otro. La ashwagandha tiene su propia función.
-- Se pega completo en Supabase > SQL Editor > Run. Se puede correr otra vez sin dañar nada.
-- Seguridad: desde la página solo se puede CREAR un pedido, por la función crear_pedido.
-- Nadie con la llave pública puede ver, cambiar ni borrar pedidos. Tú los ves en Table Editor > pedidos.

create table if not exists public.pedidos (
  id text primary key,
  creado timestamptz not null default now(),
  estado text not null default 'Por confirmar',
  producto text not null,
  cantidad int not null,
  colores text not null default '',
  total int not null,
  nombre text not null,
  celular text not null,
  departamento text not null default '',
  ciudad text not null,
  direccion text not null,
  detalle text not null default '',
  nota text not null default ''
);
-- Si la tabla venia de una landing anterior, le faltan columnas. Se las ponemos sin borrar un solo pedido.
alter table public.pedidos add column if not exists producto text not null default '';
alter table public.pedidos add column if not exists colores text not null default '';
alter table public.pedidos add column if not exists estado text not null default 'Por confirmar';
do $viejo$
begin
  -- Antes la columna se llamaba "notas"; ahora es "nota"
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'pedidos' and column_name = 'notas')
     and not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'pedidos' and column_name = 'nota') then
    alter table public.pedidos rename column notas to nota;
  end if;
end $viejo$;
alter table public.pedidos add column if not exists nota text;
update public.pedidos set nota = '' where nota is null;
alter table public.pedidos alter column nota set default '';
alter table public.pedidos alter column nota set not null;
alter table public.pedidos alter column detalle set default '';
alter table public.pedidos alter column departamento set default '';

create index if not exists pedidos_creado on public.pedidos (creado desc);
create index if not exists pedidos_celular on public.pedidos (celular, creado);

-- Tus precios reales. Si cambias un precio en config.js, cámbialo también aquí (Table Editor > precios).
create table if not exists public.precios (
  producto text not null,
  cantidad int not null,
  precio int not null check (precio > 0),
  primary key (producto, cantidad)
);
insert into public.precios (producto, cantidad, precio) values
  ('Morral 3 en 1', 1, 109900), ('Morral 3 en 1', 2, 179900),
  ('Masajeador N7', 1, 99900), ('Masajeador N7', 2, 179900), ('Masajeador N7', 3, 249900)
on conflict do nothing;
delete from public.precios where producto = 'Kit 3 en 1'; -- nombre viejo del morral

-- Candado: ninguna tabla queda abierta a la página
alter table public.pedidos enable row level security;
alter table public.precios enable row level security;
revoke all on public.pedidos, public.precios from public, anon, authenticated;

create or replace function public.crear_pedido(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_id text := coalesce(p->>'id', '');
  v_producto text := coalesce(p->>'producto', '');
  v_nombre text := btrim(regexp_replace(coalesce(p->>'nombre', ''), '\s+', ' ', 'g'));
  v_celular text := coalesce(p->>'celular', '');
  v_ciudad text := btrim(coalesce(p->>'ciudad', ''));
  v_direccion text := btrim(regexp_replace(coalesce(p->>'direccion', ''), '\s+', ' ', 'g'));
  v_cantidad int;
  v_visto int;
  v_precio int;
  v_nota text := '';
begin
  if v_id !~ '^(MORRAL|N7)-[A-Z0-9]{8,24}$' or v_celular !~ '^3[0-9]{9}$'
     or length(v_nombre) not between 3 and 120 or length(v_ciudad) not between 2 and 80
     or length(v_direccion) not between 4 and 240
     or coalesce(p->>'cantidad', '') !~ '^[0-9]{1,2}$' or coalesce(p->>'total', '') !~ '^[0-9]{1,8}$' then
    return jsonb_build_object('ok', false, 'motivo', 'datos');
  end if;
  v_cantidad := (p->>'cantidad')::int;
  v_visto := (p->>'total')::int;

  -- Si el cliente toca dos veces o se le cae el internet, el pedido queda una sola vez
  if exists (select 1 from public.pedidos where id = v_id) then
    return jsonb_build_object('ok', true);
  end if;

  -- El precio lo pone la base, no la página
  select precio into v_precio from public.precios where producto = v_producto and cantidad = v_cantidad;
  if v_precio is null then
    return jsonb_build_object('ok', false, 'motivo', 'producto');
  end if;
  if v_precio <> v_visto then
    v_nota := 'REVISAR: el cliente vio $' || v_visto || ' en la página';
  end if;

  -- Freno a pedidos falsos: máximo 5 por celular al día
  if (select count(*) from public.pedidos where celular = v_celular and creado > now() - interval '1 day') >= 5 then
    return jsonb_build_object('ok', false, 'motivo', 'limite');
  end if;

  insert into public.pedidos (id, producto, cantidad, colores, total, nombre, celular, departamento, ciudad, direccion, detalle, nota)
  values (v_id, v_producto, v_cantidad, left(coalesce(p->>'colores', ''), 80), v_precio,
          ltrim(v_nombre, '=+-@ '), v_celular, left(btrim(coalesce(p->>'departamento', '')), 80), ltrim(v_ciudad, '=+-@ '),
          ltrim(v_direccion, '=+-@ '), ltrim(left(btrim(coalesce(p->>'detalle', '')), 240), '=+-@ '), v_nota)
  on conflict (id) do nothing;
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.crear_pedido(jsonb) from public, authenticated;
grant usage on schema public to anon;
grant execute on function public.crear_pedido(jsonb) to anon;
notify pgrst, 'reload schema';
