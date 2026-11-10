-- PRP-014 fase 8: los contactos del formulario de las landings, tras la firma de C3 y AISIA del 2026-11-10
-- (`docs/goals/landing-nicho-c3.md`, `docs/goals/landing-nicho-aisia.md`). Esta migración NO abre la captura real: eso
-- pide además el aviso de privacidad vigente, una página publicada y una persona que lo declare (gate de la app).
--
-- Lo que la base garantiza, sin depender de la app:
--   · Internet escribe con un rol dedicado, `lp_formulario`: sin login propio, sin `bypassrls`, sin privilegio sobre
--     ninguna tabla. Solo ejecuta `lp_recepcion.recibe_envio`, que valida la landing y su aprobación, aplica el tope
--     de envíos por landing al día y no devuelve datos personales. C7: ninguna superficie usa service_role.
--   · Solo un miembro del negocio ve, exporta y borra sus contactos (RLS por membresía). Ninguna política para `anon`.
--   · Cada envío deja su consentimiento (versión del aviso, finalidad, landing, versión y hora), que nadie edita ni
--     borra: desaparece solo con su contacto, a petición o por retención.
--   · Borrar un contacto deja una lápida sin datos personales (`lp_borrado`: el id, el negocio, el motivo, quién y
--     cuándo) para volver a aplicar el borrado sobre una copia restaurada. Exportar y borrar quedan en la bitácora.
--   · La retención (12 meses desde el último envío) la aplica `lp_privado.purga_contactos`, que solo ejecuta el dueño
--     de la base: la agenda una persona (cron), no la app.
--   · Quién y cuándo los pone la base.
--
-- Idempotente y no destructiva: se aplica a mano y sin historial, así que repetirla es inocuo.

-- --- El rol de internet y su único punto de entrada -----------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'lp_formulario') then
    create role lp_formulario nologin nobypassrls;
  end if;
end $$;
alter role lp_formulario nologin nobypassrls;

create schema if not exists lp_recepcion;
revoke all on schema lp_recepcion from public;
grant usage on schema lp_recepcion to lp_formulario;

-- --- Tablas -------------------------------------------------------------------------------------------------------
create table if not exists public.lp_contacto (
  id uuid primary key default gen_random_uuid(),
  inquilino text not null references public.lp_inquilino (slug) on delete cascade,
  -- Junta los envíos repetidos de la misma persona: `correo:<en minúsculas>` o `telefono:<solo dígitos>`.
  clave text not null check (clave ~ '^(correo|telefono):\S{3,254}$'),
  nombre text check (nombre is null or char_length(nombre) between 1 and 120),
  correo text check (correo is null or char_length(correo) between 1 and 254),
  telefono text check (telefono is null or char_length(telefono) between 1 and 32),
  empresa text check (empresa is null or char_length(empresa) between 1 and 160),
  creado timestamptz not null default now(),
  ultimo_envio timestamptz not null default now(),
  unique (inquilino, clave)
);
create index if not exists lp_contacto_ultimo_envio on public.lp_contacto (ultimo_envio);

create table if not exists public.lp_envio (
  id uuid primary key default gen_random_uuid(),
  contacto uuid not null references public.lp_contacto (id) on delete cascade,
  inquilino text not null check (inquilino ~ '^[a-z0-9-]{1,64}$'),
  landing uuid not null references public.lp_landing (id),
  version int not null check (version >= 1),
  -- Solo los parámetros de campaña conocidos.
  utm jsonb not null default '{}'::jsonb check (jsonb_typeof(utm) = 'object' and octet_length(utm::text) <= 2048
    and (utm - array['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']::text[]) = '{}'::jsonb),
  creado timestamptz not null default now()
);
create index if not exists lp_envio_landing on public.lp_envio (landing, creado);
create index if not exists lp_envio_contacto on public.lp_envio (contacto, creado);

create table if not exists public.lp_consentimiento (
  id uuid primary key default gen_random_uuid(),
  envio uuid not null unique references public.lp_envio (id) on delete cascade,
  contacto uuid not null references public.lp_contacto (id) on delete cascade,
  inquilino text not null check (inquilino ~ '^[a-z0-9-]{1,64}$'),
  landing uuid not null,
  version int not null check (version >= 1),
  aviso text not null check (char_length(aviso) between 1 and 120),
  finalidad text not null check (char_length(finalidad) between 1 and 200),
  creado timestamptz not null default now()
);
create index if not exists lp_consentimiento_contacto on public.lp_consentimiento (contacto);

-- Sin llave hacia el negocio ni hacia el contacto: la lápida sobrevive a los dos.
create table if not exists public.lp_borrado (
  contacto uuid primary key,
  inquilino text not null check (inquilino ~ '^[a-z0-9-]{1,64}$'),
  motivo text not null check (motivo in ('peticion', 'retencion')),
  autor uuid references auth.users (id) on delete set null,
  cuando timestamptz not null default now()
);

create table if not exists public.lp_bitacora_contactos (
  id bigint generated always as identity primary key,
  inquilino text not null check (inquilino ~ '^[a-z0-9-]{1,64}$'),
  accion text not null check (accion in ('exporta', 'borra', 'purga')),
  cuantos int not null check (cuantos >= 0),
  autor uuid references auth.users (id) on delete set null,
  cuando timestamptz not null default now()
);
create index if not exists lp_bitacora_contactos_inquilino on public.lp_bitacora_contactos (inquilino, cuando);

-- --- Disparadores: lo que no se deja a la app ----------------------------------------------------------------------
create or replace function lp_privado.lp_bitacora_nueva()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.autor := (select auth.uid());
  new.cuando := now();
  return new;
end $$;

-- Con sesión, el motivo siempre es la petición (una persona borró): nadie con sesión se hace pasar por la retención.
-- Sin sesión, el motivo lo fija quien borra desde dentro (`purga_contactos`, `reaplica_borrados`), que además
-- agrupa su renglón de bitácora en vez de uno por contacto.
create or replace function lp_privado.lp_contacto_borrado()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_autor uuid := (select auth.uid());
  v_motivo text := 'peticion';
begin
  if v_autor is null then
    v_motivo := coalesce(nullif(current_setting('lp.motivo', true), ''), 'peticion');
  end if;
  insert into public.lp_borrado (contacto, inquilino, motivo, autor) values (old.id, old.inquilino, v_motivo, v_autor)
    on conflict (contacto) do nothing;
  if v_motivo = 'peticion' and coalesce(current_setting('lp.agrupa', true), '') <> '1' then
    insert into public.lp_bitacora_contactos (inquilino, accion, cuantos) values (old.inquilino, 'borra', 1);
  end if;
  return old;
end $$;

revoke execute on function lp_privado.lp_bitacora_nueva() from public, anon, authenticated, lp_formulario;
revoke execute on function lp_privado.lp_contacto_borrado() from public, anon, authenticated, lp_formulario;

drop trigger if exists lp_bitacora_nueva on public.lp_bitacora_contactos;
create trigger lp_bitacora_nueva before insert on public.lp_bitacora_contactos for each row execute function lp_privado.lp_bitacora_nueva();
drop trigger if exists lp_contacto_borrado on public.lp_contacto;
create trigger lp_contacto_borrado after delete on public.lp_contacto for each row execute function lp_privado.lp_contacto_borrado();

-- --- La recepción: valida, aplica el tope y guarda. No devuelve nada de la persona -------------------------------------
-- La clave tiene que salir de los datos: un envío no se cuela en el contacto de otra persona.
create or replace function lp_recepcion.recibe_envio(p_inquilino text, p_landing uuid, p_version int, p_datos jsonb,
  p_clave text, p_utm jsonb, p_aviso text, p_finalidad text)
returns text language plpgsql volatile security definer set search_path = '' as $$
declare
  v_correo text := p_datos ->> 'correo';
  v_telefono text := p_datos ->> 'telefono';
  v_contacto uuid;
  v_envio uuid;
begin
  if jsonb_typeof(p_datos) is distinct from 'object' then
    raise exception 'el envío no trae datos' using errcode = '23514';
  end if;
  -- Bloquea la landing: dos envíos a la vez no se saltan el tope.
  perform 1 from public.lp_landing l where l.id = p_landing and l.inquilino = p_inquilino for update;
  if not found then
    raise exception 'la landing no existe' using errcode = 'LP404';
  end if;
  if not exists (select 1 from public.lp_aprobacion a where a.landing = p_landing and a.version = p_version) then
    raise exception 'esa versión de la landing no está aprobada' using errcode = 'LP403';
  end if;
  if (select count(*) from public.lp_envio e where e.landing = p_landing
      and e.creado >= date_trunc('day', now() at time zone 'utc') at time zone 'utc') >= 200 then
    return 'tope';
  end if;
  if p_clave is distinct from ('correo:' || lower(trim(v_correo)))
     and p_clave is distinct from ('telefono:' || regexp_replace(v_telefono, '\D', '', 'g')) then
    raise exception 'la clave no sale de los datos del envío' using errcode = '23514';
  end if;
  insert into public.lp_contacto as c (inquilino, clave, nombre, correo, telefono, empresa)
    values (p_inquilino, p_clave, p_datos ->> 'nombre', v_correo, v_telefono, p_datos ->> 'empresa')
    on conflict (inquilino, clave) do update set
      nombre = coalesce(excluded.nombre, c.nombre), correo = coalesce(excluded.correo, c.correo),
      telefono = coalesce(excluded.telefono, c.telefono), empresa = coalesce(excluded.empresa, c.empresa), ultimo_envio = now()
    returning c.id into v_contacto;
  insert into public.lp_envio (contacto, inquilino, landing, version, utm)
    values (v_contacto, p_inquilino, p_landing, p_version, coalesce(p_utm, '{}'::jsonb)) returning id into v_envio;
  insert into public.lp_consentimiento (envio, contacto, inquilino, landing, version, aviso, finalidad)
    values (v_envio, v_contacto, p_inquilino, p_landing, p_version, p_aviso, p_finalidad);
  return 'guardado';
end $$;

revoke execute on function lp_recepcion.recibe_envio(text, uuid, int, jsonb, text, jsonb, text, text) from public, anon, authenticated, service_role;
grant execute on function lp_recepcion.recibe_envio(text, uuid, int, jsonb, text, jsonb, text, text) to lp_formulario;

-- --- Retención y restauración: solo el dueño de la base (una persona agenda la purga; nadie la llama desde la API) -----
create or replace function lp_privado.purga_contactos(p_ahora timestamptz default now())
returns int language plpgsql volatile security definer set search_path = '' as $$
declare v_total int;
begin
  perform set_config('lp.motivo', 'retencion', true);
  perform set_config('lp.agrupa', '1', true);
  with borrados as (
    delete from public.lp_contacto c where c.ultimo_envio < p_ahora - interval '12 months' returning c.inquilino
  ), renglones as (
    insert into public.lp_bitacora_contactos (inquilino, accion, cuantos)
      select b.inquilino, 'purga', count(*)::int from borrados b group by b.inquilino returning cuantos
  )
  select coalesce(sum(r.cuantos), 0)::int into v_total from renglones r;
  perform set_config('lp.motivo', '', true);
  perform set_config('lp.agrupa', '', true);
  return v_total;
end $$;

-- Tras restaurar una copia: la lista sale de las lápidas de una fuente MÁS NUEVA (la copia más reciente, o la base que
-- falló si todavía se lee). Lo restaurado no se abre antes de correr esto. El motivo de la lápida nueva queda como
-- petición (la original vive en la fuente) y la bitácora lleva un renglón por negocio, sin autor.
create or replace function lp_privado.reaplica_borrados(p_contactos uuid[])
returns int language plpgsql volatile security definer set search_path = '' as $$
declare v_total int;
begin
  perform set_config('lp.motivo', 'peticion', true);
  perform set_config('lp.agrupa', '1', true);
  with borrados as (
    delete from public.lp_contacto c where c.id = any (coalesce(p_contactos, '{}'::uuid[])) returning c.inquilino
  ), renglones as (
    insert into public.lp_bitacora_contactos (inquilino, accion, cuantos)
      select b.inquilino, 'borra', count(*)::int from borrados b group by b.inquilino returning cuantos
  )
  select coalesce(sum(r.cuantos), 0)::int into v_total from renglones r;
  perform set_config('lp.motivo', '', true);
  perform set_config('lp.agrupa', '', true);
  return v_total;
end $$;

revoke execute on function lp_privado.purga_contactos(timestamptz) from public, anon, authenticated, service_role, lp_formulario;
revoke execute on function lp_privado.reaplica_borrados(uuid[]) from public, anon, authenticated, service_role, lp_formulario;

-- --- RLS y privilegios: explícitos, no los que Supabase da por defecto ---------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['lp_contacto', 'lp_envio', 'lp_consentimiento', 'lp_borrado', 'lp_bitacora_contactos']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated, lp_formulario', t);
    execute format('drop policy if exists "miembro: ver" on public.%I', t);
    execute format('create policy "miembro: ver" on public.%I for select to authenticated using (lp_privado.lp_es_miembro(inquilino))', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;

drop policy if exists "miembro: borra" on public.lp_contacto;
create policy "miembro: borra" on public.lp_contacto for delete to authenticated using (lp_privado.lp_es_miembro(inquilino));
grant delete on public.lp_contacto to authenticated;

-- Un miembro solo anota exportaciones: borrar y purgar las anota la base.
drop policy if exists "miembro: anota exportacion" on public.lp_bitacora_contactos;
create policy "miembro: anota exportacion" on public.lp_bitacora_contactos for insert to authenticated
  with check (lp_privado.lp_es_miembro(inquilino) and accion = 'exporta');
grant insert (inquilino, accion, cuantos) on public.lp_bitacora_contactos to authenticated;

-- --- Lo que llama el panel (SECURITY INVOKER: corre con el RLS de quien pregunta) -----------------------------------
create or replace function public.lp_fila_contacto(c public.lp_contacto)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', c.id, 'inquilino', c.inquilino, 'nombre', c.nombre, 'correo', c.correo, 'telefono', c.telefono,
    'empresa', c.empresa, 'creado', c.creado, 'ultimoEnvio', c.ultimo_envio,
    'envios', (select coalesce(jsonb_agg(jsonb_build_object('landing', e.landing, 'version', e.version, 'utm', e.utm, 'aviso', k.aviso,
      'finalidad', k.finalidad, 'cuando', e.creado) order by e.creado, e.id), '[]'::jsonb)
      from public.lp_envio e join public.lp_consentimiento k on k.envio = e.id where e.contacto = c.id));
$$;

create or replace function public.lp_contactos(p_inquilino text)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(public.lp_fila_contacto(c) order by c.ultimo_envio desc, c.id), '[]'::jsonb)
  from public.lp_contacto c where c.inquilino = p_inquilino;
$$;

create or replace function public.lp_exporta_contactos(p_inquilino text)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare v_lista jsonb;
begin
  if not lp_privado.lp_es_miembro(p_inquilino) then
    raise exception 'solo exporta un miembro del negocio' using errcode = '42501';
  end if;
  v_lista := public.lp_contactos(p_inquilino);
  insert into public.lp_bitacora_contactos (inquilino, accion, cuantos) values (p_inquilino, 'exporta', jsonb_array_length(v_lista));
  return v_lista;
end $$;

create or replace function public.lp_borra_contacto(p_inquilino text, p_contacto uuid)
returns boolean language plpgsql volatile set search_path = '' as $$
declare v_n int;
begin
  delete from public.lp_contacto c where c.id = p_contacto and c.inquilino = p_inquilino;
  get diagnostics v_n = row_count;
  return v_n > 0;
end $$;

create or replace function public.lp_bitacora_de_contactos(p_inquilino text)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('accion', b.accion, 'cuantos', b.cuantos, 'autor', b.autor, 'cuando', b.cuando)
    order by b.cuando desc, b.id desc), '[]'::jsonb)
  from public.lp_bitacora_contactos b where b.inquilino = p_inquilino;
$$;

do $$
declare f text;
begin
  foreach f in array array['lp_fila_contacto(public.lp_contacto)', 'lp_contactos(text)', 'lp_exporta_contactos(text)',
    'lp_borra_contacto(text, uuid)', 'lp_bitacora_de_contactos(text)']
  loop
    execute format('revoke execute on function public.%s from public, anon, lp_formulario', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
