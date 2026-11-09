-- PRP-014 fase 2: el almacén del editor de landings. Cada negocio (inquilino) tiene sus landings, y cada landing su
-- historial de versiones: una por parche aceptado, sin reescribir ni borrar ninguna.
--
-- Lo que la base garantiza, sin depender de la app:
--   · Solo un miembro del negocio ve, crea y edita sus landings (RLS por membresía). Ninguna política para `anon`.
--   · El historial es lineal: la versión nueva es la última + 1. Guardar encima de otra pestaña se rechaza con el
--     código LP409 y el número en que va la landing (en `detail`), en vez de pisarla.
--   · Una versión no se cambia ni se borra. El autor y la hora los pone la base: nadie firma por otro.
--   · La especificación de una versión es del mismo negocio que la landing: no se guarda la página de otro.
--   · C7: ninguna superficie usa service_role. Las altas de negocios y miembros las hace el operador con SQL directo.
--
-- La aprobación (fase 5) y los bloques guardados (fase 4) entran con su fase, con `add column if not exists`.
-- Idempotente y no destructiva: se aplica a mano y sin historial, así que repetirla es inocuo.

create schema if not exists lp_privado;
revoke all on schema lp_privado from public;
grant usage on schema lp_privado to authenticated;

-- --- Tablas -------------------------------------------------------------------------------------------------------
create table if not exists public.lp_inquilino (
  slug text primary key check (slug ~ '^[a-z0-9-]{1,64}$'),
  nombre text not null check (char_length(trim(nombre)) between 1 and 200),
  creado_en timestamptz not null default now()
);

create table if not exists public.lp_membresia (
  inquilino text not null references public.lp_inquilino (slug) on delete cascade,
  usuario uuid not null references auth.users (id) on delete cascade,
  rol text not null check (rol in ('dueno', 'editor')),
  creado_en timestamptz not null default now(),
  primary key (inquilino, usuario)
);

create table if not exists public.lp_landing (
  id uuid primary key default gen_random_uuid(),
  inquilino text not null references public.lp_inquilino (slug) on delete cascade,
  -- La ruta NO es única: dos borradores de la misma página (otro diseño, otro intento) conviven. El choque de rutas
  -- importa al publicar en un dominio, y se revisa ahí (fase 9).
  ruta text not null check (ruta ~ '^/[a-z0-9/-]{0,200}$'),
  titulo text not null check (char_length(trim(titulo)) between 1 and 200),
  -- De dónde salió: `trio:<task_id>` si la generó el trío. Registrarla dos veces devuelve la misma landing.
  origen text check (origen is null or char_length(origen) between 1 and 200),
  version_actual int not null default 0,
  creada_por uuid references auth.users (id),
  creada_en timestamptz not null default now()
);
create unique index if not exists lp_landing_origen_unico on public.lp_landing (inquilino, origen) where origen is not null;
create index if not exists lp_landing_inquilino on public.lp_landing (inquilino, creada_en);

create table if not exists public.lp_version (
  landing uuid not null references public.lp_landing (id) on delete cascade,
  numero int not null check (numero >= 1),
  especificacion jsonb not null check (jsonb_typeof(especificacion) = 'object' and octet_length(especificacion::text) <= 524288),
  -- Qué la produjo: el parche, o deshacer/rehacer/volver con la versión de destino. Lo valida la app con Zod.
  movimiento jsonb not null check (jsonb_typeof(movimiento) = 'object' and octet_length(movimiento::text) <= 65536),
  anterior int,
  deshecha int,
  autor uuid references auth.users (id),
  creado_en timestamptz not null default now(),
  primary key (landing, numero)
);

-- --- Pertenencia (security definer en esquema privado: la API no lo expone) ---------------------------------------
create or replace function lp_privado.lp_es_miembro(p_inquilino text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.lp_membresia m where m.inquilino = p_inquilino and m.usuario = (select auth.uid()));
$$;

create or replace function lp_privado.lp_puede_landing(p_landing uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.lp_landing l join public.lp_membresia m on m.inquilino = l.inquilino
    where l.id = p_landing and m.usuario = (select auth.uid()));
$$;

-- --- Disparadores: lo que no se deja a la app ----------------------------------------------------------------------
create or replace function lp_privado.lp_landing_nueva()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.creada_por := (select auth.uid());
  new.creada_en := now();
  new.version_actual := 0;
  return new;
end $$;

-- La versión nueva es la última + 1, sobre la landing bloqueada: dos pestañas que guardan a la vez no se pisan.
create or replace function lp_privado.lp_version_nueva()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_inquilino text;
  v_actual int;
begin
  select l.inquilino, l.version_actual into v_inquilino, v_actual from public.lp_landing l where l.id = new.landing for update;
  if v_inquilino is null then
    raise exception 'la landing no existe' using errcode = 'LP404';
  end if;
  if new.numero <> v_actual + 1 then
    raise exception 'la página cambió mientras editabas: esperaba la versión %, ya va en la %', new.numero - 1, v_actual
      using errcode = 'LP409', detail = v_actual::text;
  end if;
  if new.especificacion ->> 'inquilino' is distinct from v_inquilino then
    raise exception 'la especificación es de otro negocio' using errcode = 'LP422';
  end if;
  new.autor := (select auth.uid());
  new.creado_en := now();
  update public.lp_landing set version_actual = new.numero where id = new.landing;
  return new;
end $$;

revoke execute on function lp_privado.lp_landing_nueva() from public, anon, authenticated;
revoke execute on function lp_privado.lp_version_nueva() from public, anon, authenticated;

drop trigger if exists lp_landing_nueva on public.lp_landing;
create trigger lp_landing_nueva before insert on public.lp_landing for each row execute function lp_privado.lp_landing_nueva();
drop trigger if exists lp_version_nueva on public.lp_version;
create trigger lp_version_nueva before insert on public.lp_version for each row execute function lp_privado.lp_version_nueva();

-- --- RLS y privilegios: explícitos, no los que Supabase da por defecto ---------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['lp_inquilino', 'lp_membresia', 'lp_landing', 'lp_version']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('drop policy if exists "miembro: ver" on public.%I', t);
    execute format('drop policy if exists "miembro: crea" on public.%I', t);
  end loop;
end $$;

create policy "miembro: ver" on public.lp_inquilino for select to authenticated using (lp_privado.lp_es_miembro(slug));
grant select on public.lp_inquilino to authenticated;

create policy "miembro: ver" on public.lp_membresia for select to authenticated using (usuario = (select auth.uid()));
grant select on public.lp_membresia to authenticated;

create policy "miembro: ver" on public.lp_landing for select to authenticated using (lp_privado.lp_es_miembro(inquilino));
create policy "miembro: crea" on public.lp_landing for insert to authenticated with check (lp_privado.lp_es_miembro(inquilino));
grant select on public.lp_landing to authenticated;
grant insert (inquilino, ruta, titulo, origen) on public.lp_landing to authenticated;

create policy "miembro: ver" on public.lp_version for select to authenticated using (lp_privado.lp_puede_landing(landing));
create policy "miembro: crea" on public.lp_version for insert to authenticated with check (lp_privado.lp_puede_landing(landing));
grant select on public.lp_version to authenticated;
grant insert (landing, numero, especificacion, movimiento, anterior, deshecha) on public.lp_version to authenticated;

-- --- Lo que llama la app (SECURITY INVOKER: corre con el RLS de quien pregunta) -------------------------------------
create or replace function public.lp_fila(l public.lp_landing)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', l.id, 'inquilino', l.inquilino, 'ruta', l.ruta, 'titulo', l.titulo, 'origen', l.origen,
    'version', l.version_actual, 'creadaPor', l.creada_por, 'creada', l.creada_en);
$$;

create or replace function public.lp_lista(p_inquilino text)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(public.lp_fila(l) order by l.creada_en, l.id), '[]'::jsonb)
  from public.lp_landing l where l.inquilino = p_inquilino;
$$;

create or replace function public.lp_lee(p_inquilino text, p_landing uuid)
returns jsonb language sql stable set search_path = '' as $$
  select public.lp_fila(l) from public.lp_landing l where l.id = p_landing and l.inquilino = p_inquilino;
$$;

create or replace function public.lp_versiones(p_inquilino text, p_landing uuid)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('numero', v.numero, 'especificacion', v.especificacion, 'movimiento', v.movimiento,
    'autor', v.autor, 'cuando', v.creado_en, 'anterior', v.anterior, 'deshecha', v.deshecha) order by v.numero), '[]'::jsonb)
  from public.lp_version v join public.lp_landing l on l.id = v.landing
  where v.landing = p_landing and l.inquilino = p_inquilino;
$$;

-- Crea la landing con su versión 1 en una sola transacción. Con `origen` repetido devuelve la que ya existe.
create or replace function public.lp_crea(p_inquilino text, p_ruta text, p_titulo text, p_origen text, p_especificacion jsonb)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare v_id uuid;
begin
  if p_origen is not null then
    select l.id into v_id from public.lp_landing l where l.inquilino = p_inquilino and l.origen = p_origen;
    if v_id is not null then
      return public.lp_lee(p_inquilino, v_id);
    end if;
  end if;
  insert into public.lp_landing (inquilino, ruta, titulo, origen) values (p_inquilino, p_ruta, p_titulo, p_origen) returning id into v_id;
  insert into public.lp_version (landing, numero, especificacion, movimiento) values (v_id, 1, p_especificacion, '{"op":"inicio"}'::jsonb);
  return public.lp_lee(p_inquilino, v_id);
end $$;

create or replace function public.lp_agrega(p_inquilino text, p_landing uuid, p_numero int, p_especificacion jsonb, p_movimiento jsonb,
  p_anterior int, p_deshecha int)
returns jsonb language plpgsql volatile set search_path = '' as $$
begin
  if not exists (select 1 from public.lp_landing l where l.id = p_landing and l.inquilino = p_inquilino) then
    raise exception 'la landing no existe' using errcode = 'LP404';
  end if;
  insert into public.lp_version (landing, numero, especificacion, movimiento, anterior, deshecha)
    values (p_landing, p_numero, p_especificacion, p_movimiento, p_anterior, p_deshecha);
  return public.lp_lee(p_inquilino, p_landing);
end $$;

do $$
declare f text;
begin
  foreach f in array array['lp_fila(public.lp_landing)', 'lp_lista(text)', 'lp_lee(text, uuid)', 'lp_versiones(text, uuid)',
    'lp_crea(text, text, text, text, jsonb)', 'lp_agrega(text, uuid, int, jsonb, jsonb, int, int)']
  loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
