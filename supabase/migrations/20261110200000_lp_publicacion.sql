-- PRP-014 fase 9: los dominios propios de cada negocio y la historia de lo publicado, tras la firma de la revisión 2
-- del C3 y de la AISIA de la publicación del 2026-11-10 (`docs/goals/landing-nicho-c3.md`,
-- `docs/goals/landing-nicho-aisia-publicacion.md`). Esta migración NO abre publicar en internet: eso pide un servidor
-- contratado, el dominio del negocio apuntado a él y una persona que lo declare (`LANDINGS_PUBLICACION_REAL=1`).
--
-- Lo que la base garantiza, sin depender de la app:
--   · Solo el publicador escribe: verifica dominios y registra o retira publicaciones con un rol dedicado,
--     `lp_publicador` (sin login propio, sin `bypassrls`, sin privilegio sobre ninguna tabla), por las funciones de
--     `lp_publicador_api`. Es el que vuelve a juzgar el paquete exacto antes de publicar (C3 T-18): un miembro, con su
--     sesión, solo lee. C7: ninguna superficie usa service_role.
--   · Un dominio nace sin verificar y es de un solo negocio (C3 T-19). `permitido` (lo que pregunta Caddy antes de
--     emitir un certificado, C3 T-17) solo dice que sí a uno registrado y verificado.
--   · Publicar exige, en la base: el dominio verificado y del negocio, la landing del negocio, una aprobación de esa
--     versión con esa misma huella y que la dirección canónica de la versión sea de ese dominio. Una ruta de un dominio
--     tiene una sola publicación activa: reemplazarla hay que pedirlo, y la anterior queda retirada en la historia
--     (C3 T-20). Nada se borra: retirar es una marca con su motivo, quién y cuándo.
--   · La hora la pone la base.
--
-- Lo que la base NO puede garantizar: que el Supervisor aprobó otra vez el paquete, que la página no dice POR
-- CONFIRMAR, que una página con formulario tiene aviso vigente ni que la persona confirmó sus promesas. Eso lo exige el
-- publicador antes de llamar aquí (C3 T-22, T-23, T-25).
--
-- Idempotente y no destructiva: se aplica a mano y sin historial, así que repetirla es inocuo.

-- --- El rol del publicador y su único punto de entrada -------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'lp_publicador') then
    create role lp_publicador nologin nobypassrls;
  end if;
end $$;
alter role lp_publicador nologin nobypassrls;

create schema if not exists lp_publicador_api;
revoke all on schema lp_publicador_api from public;
grant usage on schema lp_publicador_api to lp_publicador;

-- --- Tablas -------------------------------------------------------------------------------------------------------
create table if not exists public.lp_dominio (
  -- En minúsculas, sin puerto, sin punto final ni comodines (la misma forma que `HOSTNAME` en `src/publicacion/puerto.ts`).
  hostname text primary key check (char_length(hostname) <= 253
    and hostname ~ '^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,62}$'),
  inquilino text not null references public.lp_inquilino (slug) on delete cascade,
  verificado boolean not null default false,
  -- Lo que el negocio pone en su registro TXT para probar que controla el DNS. No es secreto.
  token text not null default md5(gen_random_uuid()::text || clock_timestamp()::text) check (token ~ '^[0-9a-f]{32}$'),
  creado timestamptz not null default now(),
  creado_por uuid references auth.users (id),
  verificado_en timestamptz,
  check (verificado = (verificado_en is not null))
);
create index if not exists lp_dominio_inquilino on public.lp_dominio (inquilino);

create table if not exists public.lp_publicacion (
  id uuid primary key default gen_random_uuid(),
  inquilino text not null references public.lp_inquilino (slug) on delete cascade,
  dominio text not null references public.lp_dominio (hostname),
  ruta text not null check (char_length(ruta) <= 200 and ruta ~ '^/([a-z0-9-]+/)*$'),
  landing uuid not null references public.lp_landing (id),
  version int not null check (version >= 1),
  huella text not null check (huella ~ '^[0-9a-f]{64}$'),
  -- Las promesas que la persona confirmó como ciertas al publicar (C3 T-25).
  promesas jsonb not null default '[]'::jsonb check (jsonb_typeof(promesas) = 'array' and octet_length(promesas::text) <= 65536),
  autor uuid not null references auth.users (id),
  cuando timestamptz not null default now(),
  retiro_motivo text check (retiro_motivo in ('despublicada', 'reemplazada')),
  retiro_autor uuid references auth.users (id),
  retiro_en timestamptz,
  check ((retiro_motivo is null) = (retiro_en is null))
);
-- Una sola publicación activa por ruta de un dominio.
create unique index if not exists lp_publicacion_activa on public.lp_publicacion (dominio, ruta) where retiro_en is null;
create index if not exists lp_publicacion_inquilino on public.lp_publicacion (inquilino, cuando);

-- --- RLS: un miembro solo lee lo de su negocio; nadie de la API escribe ----------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['lp_dominio', 'lp_publicacion']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated, lp_formulario, lp_publicador', t);
    execute format('drop policy if exists "miembro: ver" on public.%I', t);
    execute format('create policy "miembro: ver" on public.%I for select to authenticated using (lp_privado.lp_es_miembro(inquilino))', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;

-- --- Las filas como las ve el puerto (camelCase) ---------------------------------------------------------------------
create or replace function lp_publicador_api.fila_dominio(d public.lp_dominio)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('hostname', d.hostname, 'inquilino', d.inquilino, 'verificado', d.verificado, 'token', d.token,
    'creado', d.creado, 'verificadoEn', d.verificado_en);
$$;

create or replace function lp_publicador_api.fila_publicacion(p public.lp_publicacion)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'inquilino', p.inquilino, 'dominio', p.dominio, 'ruta', p.ruta, 'landing', p.landing,
    'version', p.version, 'huella', p.huella, 'promesas', p.promesas, 'autor', p.autor, 'cuando', p.cuando,
    'retiro', case when p.retiro_en is null then null
      else jsonb_build_object('motivo', p.retiro_motivo, 'autor', p.retiro_autor, 'cuando', p.retiro_en) end);
$$;

-- --- Dominios ------------------------------------------------------------------------------------------------------
-- Darlo de alta: sin verificar. Si ya es de otro negocio, LP409; si es del mismo, se devuelve el que hay.
create or replace function lp_publicador_api.registra_dominio(p_inquilino text, p_hostname text, p_autor uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare v_dueno text;
begin
  if not exists (select 1 from public.lp_inquilino i where i.slug = p_inquilino) then
    raise exception 'el negocio no existe' using errcode = 'LP404';
  end if;
  insert into public.lp_dominio (hostname, inquilino, creado_por) values (p_hostname, p_inquilino, p_autor)
    on conflict (hostname) do nothing;
  select d.inquilino into v_dueno from public.lp_dominio d where d.hostname = p_hostname;
  if v_dueno is distinct from p_inquilino then
    raise exception 'ese dominio ya está registrado por otro negocio' using errcode = 'LP409';
  end if;
  return (select lp_publicador_api.fila_dominio(d) from public.lp_dominio d where d.hostname = p_hostname);
end $$;

-- El publicador lo llama después de comprobar el registro TXT (o, en el laboratorio, en un dominio de prueba).
create or replace function lp_publicador_api.verifica_dominio(p_hostname text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
begin
  update public.lp_dominio d set verificado = true, verificado_en = coalesce(d.verificado_en, now()) where d.hostname = p_hostname;
  if not found then
    raise exception 'el dominio no está registrado' using errcode = 'LP404';
  end if;
  return (select lp_publicador_api.fila_dominio(d) from public.lp_dominio d where d.hostname = p_hostname);
end $$;

create or replace function lp_publicador_api.dominio(p_hostname text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select lp_publicador_api.fila_dominio(d) from public.lp_dominio d where d.hostname = p_hostname;
$$;

create or replace function lp_publicador_api.dominios(p_inquilino text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(lp_publicador_api.fila_dominio(d) order by d.creado, d.hostname), '[]'::jsonb)
  from public.lp_dominio d where d.inquilino = p_inquilino;
$$;

-- Lo que pregunta Caddy antes de emitir un certificado (C3 T-17): registrado y verificado. No devuelve nada más.
create or replace function lp_publicador_api.permitido(p_hostname text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.lp_dominio d where d.hostname = p_hostname and d.verificado);
$$;

-- --- Publicaciones -------------------------------------------------------------------------------------------------
-- Lo que la base puede comprobar antes de registrar una publicación. Errores: LP403 (dominio sin verificar o sin
-- aprobación con esa huella), LP404 (la landing o el dominio no son del negocio), LP422 (la dirección canónica de la
-- versión no es de ese dominio).
create or replace function lp_privado.lp_exige_publicable(p_inquilino text, p_dominio text, p_landing uuid, p_version int, p_huella text)
returns void language plpgsql stable security definer set search_path = '' as $$
declare v_canonica text;
begin
  if not exists (select 1 from public.lp_dominio d where d.hostname = p_dominio and d.inquilino = p_inquilino) then
    raise exception 'el dominio no es de este negocio' using errcode = 'LP404';
  end if;
  if not exists (select 1 from public.lp_dominio d where d.hostname = p_dominio and d.verificado) then
    raise exception 'el dominio no está verificado' using errcode = 'LP403', detail = 'sin-verificar';
  end if;
  if not exists (select 1 from public.lp_landing l where l.id = p_landing and l.inquilino = p_inquilino) then
    raise exception 'la landing no existe en este negocio' using errcode = 'LP404';
  end if;
  if not exists (select 1 from public.lp_aprobacion a where a.landing = p_landing and a.version = p_version and a.huella = p_huella) then
    raise exception 'esa versión no tiene una aprobación con esa huella' using errcode = 'LP403', detail = 'sin-aprobacion';
  end if;
  select v.especificacion -> 'url' ->> 'canonica' into v_canonica from public.lp_version v where v.landing = p_landing and v.numero = p_version;
  if lower(substring(coalesce(v_canonica, '') from '^https?://([^/:?#]+)')) is distinct from p_dominio then
    raise exception 'la dirección canónica de esa versión no es de ese dominio' using errcode = 'LP422';
  end if;
end $$;
revoke execute on function lp_privado.lp_exige_publicable(text, text, uuid, int, text) from public, anon, authenticated, lp_formulario, lp_publicador;

create or replace function lp_publicador_api.registra_publicacion(
  p_inquilino text, p_dominio text, p_ruta text, p_landing uuid, p_version int, p_huella text, p_promesas jsonb, p_autor uuid, p_reemplaza boolean)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare v_activa uuid; v_id uuid;
begin
  perform lp_privado.lp_exige_publicable(p_inquilino, p_dominio, p_landing, p_version, p_huella);
  -- El dominio bloqueado: dos publicaciones a la vez en él no se pisan.
  perform 1 from public.lp_dominio d where d.hostname = p_dominio for update;
  select p.id into v_activa from public.lp_publicacion p where p.dominio = p_dominio and p.ruta = p_ruta and p.retiro_en is null;
  if v_activa is not null and not coalesce(p_reemplaza, false) then
    raise exception 'esa ruta del dominio ya tiene una página publicada' using errcode = 'LP410';
  end if;
  if v_activa is not null then
    update public.lp_publicacion p set retiro_motivo = 'reemplazada', retiro_autor = null, retiro_en = now() where p.id = v_activa;
  end if;
  insert into public.lp_publicacion (inquilino, dominio, ruta, landing, version, huella, promesas, autor)
    values (p_inquilino, p_dominio, p_ruta, p_landing, p_version, p_huella, coalesce(p_promesas, '[]'::jsonb), p_autor)
    returning id into v_id;
  return (select lp_publicador_api.fila_publicacion(p) from public.lp_publicacion p where p.id = v_id);
end $$;

-- Despublicar: una marca con su motivo, quién y cuándo. Desconocida o ya retirada → null.
create or replace function lp_publicador_api.retira_publicacion(p_inquilino text, p_id uuid, p_autor uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
begin
  update public.lp_publicacion p set retiro_motivo = 'despublicada', retiro_autor = p_autor, retiro_en = now()
    where p.id = p_id and p.inquilino = p_inquilino and p.retiro_en is null;
  if not found then
    return null;
  end if;
  return (select lp_publicador_api.fila_publicacion(p) from public.lp_publicacion p where p.id = p_id);
end $$;

create or replace function lp_publicador_api.publicaciones(p_inquilino text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(lp_publicador_api.fila_publicacion(p) order by p.cuando desc, p.id), '[]'::jsonb)
  from public.lp_publicacion p where p.inquilino = p_inquilino;
$$;

create or replace function lp_publicador_api.activas(p_hostname text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(lp_publicador_api.fila_publicacion(p) order by p.ruta), '[]'::jsonb)
  from public.lp_publicacion p where p.dominio = p_hostname and p.retiro_en is null;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'fila_dominio(public.lp_dominio)', 'fila_publicacion(public.lp_publicacion)',
    'registra_dominio(text, text, uuid)', 'verifica_dominio(text)', 'dominio(text)', 'dominios(text)', 'permitido(text)',
    'registra_publicacion(text, text, text, uuid, int, text, jsonb, uuid, boolean)', 'retira_publicacion(text, uuid, uuid)',
    'publicaciones(text)', 'activas(text)']
  loop
    execute format('revoke execute on function lp_publicador_api.%s from public, anon, authenticated, service_role, lp_formulario', f);
    execute format('grant execute on function lp_publicador_api.%s to lp_publicador', f);
  end loop;
end $$;
