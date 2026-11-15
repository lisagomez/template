-- Plano (spec 016, PRP-015) fase 1: roles con efecto y la revisión del Supervisor guardada. Sobre las del PRP-014.
--
-- Decisiones del laboratorio del 2026-11-12:
--   · Aprobar, publicar y ver contactos son permisos por persona y por negocio (`lp_permiso`), no el rol de la
--     membresía. Ser miembro deja ver y editar; aprobar, publicar y ver los datos de los visitantes piden su permiso.
--   · Aprobar y publicar los da solo el laboratorio, y los puede dar a alguien del cliente.
--   · Ver contactos lo da el laboratorio o quien ya lo tiene en el cliente. El laboratorio lo puede tener para dar
--     soporte, pero solo si se lo da una persona del cliente: nunca se lo da a sí mismo.
--   · Cada alta y cada baja de un permiso queda en `lp_bitacora_permiso`: quién, a quién, cuál y cuándo.
--
-- Lo que la base garantiza, sin depender de la app:
--   · Sin `aprueba` no se aprueba; sin `ve_contactos` no se lee, no se exporta ni se borra un contacto; sin `publica`
--     no se registra un dominio, no se publica ni se despublica (el publicador manda quién lo pidió).
--   · Una aprobación exige una revisión aprobada del Supervisor con esa misma versión y esa misma huella. La revisión
--     la escribe solo el revisor, con su rol dedicado `lp_revisor` (sin login propio, sin `bypassrls`, sin privilegio
--     sobre ninguna tabla), por `lp_revisor_api`. Un miembro solo la lee. Antes de esta migración la base no podía
--     garantizarlo (cabecera de `20261109300000_lp_aprobaciones.sql`).
--   · Cada revisión se guarda y no se reescribe: sobrevive a cualquier reinicio (RF-6) y queda en el historial (RF-24).
--   · Una versión la hizo una persona o un agente, nunca los dos (`lp_version.agente`, RF-17; la llena la fase 8).
--   · C7: ninguna superficie usa service_role.
--
-- Cómo se suma a lo anterior: las reglas nuevas son políticas RESTRICTIVAS y disparadores con nombre propio. Se suman
-- a las permisivas de las migraciones del PRP-014 sin reescribirlas, así que volver a aplicar una de aquellas no reabre
-- lo que esta cierra.
--
-- Idempotente y no destructiva: se aplica a mano y sin historial, así que repetirla es inocuo.

-- --- Tablas -------------------------------------------------------------------------------------------------------
-- Quién es del laboratorio. Alta del operador con SQL, como los negocios.
create table if not exists public.lp_laboratorio (
  usuario uuid primary key references auth.users (id) on delete cascade,
  creado_en timestamptz not null default now()
);

-- Qué puede cada persona en cada negocio, además de ver y editar. Solo se da a un miembro de ese negocio.
create table if not exists public.lp_permiso (
  inquilino text not null,
  usuario uuid not null,
  permiso text not null check (permiso in ('aprueba', 'publica', 've_contactos')),
  otorgado_por uuid references auth.users (id),
  otorgado_en timestamptz not null default now(),
  primary key (inquilino, usuario, permiso),
  foreign key (inquilino, usuario) references public.lp_membresia (inquilino, usuario) on delete cascade
);

-- Constancia de cada alta y baja. Sin llave hacia el negocio ni la persona: sobrevive a que se borren.
create table if not exists public.lp_bitacora_permiso (
  id bigint generated always as identity primary key,
  inquilino text not null check (inquilino ~ '^[a-z0-9-]{1,64}$'),
  usuario uuid not null,
  permiso text not null check (permiso in ('aprueba', 'publica', 've_contactos')),
  accion text not null check (accion in ('otorga', 'retira')),
  por uuid,
  cuando timestamptz not null default now()
);
create index if not exists lp_bitacora_permiso_inquilino on public.lp_bitacora_permiso (inquilino, cuando);

-- El veredicto del Supervisor de cada versión, con la huella que juzgó. Se agrega, no se reescribe.
create table if not exists public.lp_revision (
  id bigint generated always as identity primary key,
  landing uuid not null,
  numero int not null check (numero >= 1),
  huella text check (huella is null or huella ~ '^[0-9a-f]{64}$'),
  aprobada boolean not null,
  veredicto jsonb not null check (jsonb_typeof(veredicto) = 'object' and octet_length(veredicto::text) <= 262144),
  revisado_en timestamptz not null default now(),
  foreign key (landing, numero) references public.lp_version (landing, numero) on delete cascade
);
create index if not exists lp_revision_version on public.lp_revision (landing, numero, id);

-- RF-17: quién hizo la versión, una persona (`autor`, lo pone la base) o un agente (`agente`, fase 8). Nunca los dos.
alter table public.lp_version add column if not exists agente uuid;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'lp_version_un_solo_autor') then
    alter table public.lp_version add constraint lp_version_un_solo_autor check (autor is null or agente is null);
  end if;
end $$;

-- --- Ayudantes (security definer en esquema privado: la API no los expone) ----------------------------------------
create or replace function lp_privado.lp_es_laboratorio()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.lp_laboratorio x where x.usuario = (select auth.uid()));
$$;

create or replace function lp_privado.lp_es_del_laboratorio(p_usuario uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.lp_laboratorio x where x.usuario = p_usuario);
$$;

create or replace function lp_privado.lp_tiene(p_inquilino text, p_permiso text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.lp_permiso p where p.inquilino = p_inquilino and p.usuario = (select auth.uid()) and p.permiso = p_permiso);
$$;

create or replace function lp_privado.lp_tiene_landing(p_landing uuid, p_permiso text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.lp_landing l join public.lp_permiso p on p.inquilino = l.inquilino
    where l.id = p_landing and p.usuario = (select auth.uid()) and p.permiso = p_permiso);
$$;

-- Quién puede dar qué. Aprobar y publicar: el laboratorio, siendo miembro del negocio. Ver contactos: a alguien del
-- cliente, el laboratorio o quien ya lo tiene; al laboratorio, solo alguien del cliente que ya lo tiene.
create or replace function lp_privado.lp_puede_otorgar(p_inquilino text, p_usuario uuid, p_permiso text)
returns boolean language sql stable security definer set search_path = '' as $$
  select lp_privado.lp_es_miembro(p_inquilino) and case
    when p_permiso in ('aprueba', 'publica') then lp_privado.lp_es_laboratorio()
    when p_permiso = 've_contactos' and lp_privado.lp_es_del_laboratorio(p_usuario) then
      not lp_privado.lp_es_laboratorio() and lp_privado.lp_tiene(p_inquilino, 've_contactos')
    when p_permiso = 've_contactos' then lp_privado.lp_es_laboratorio() or lp_privado.lp_tiene(p_inquilino, 've_contactos')
    else false end;
$$;

-- Quién puede quitarlo. El laboratorio quita aprobar y publicar, y ver contactos a alguien del cliente o a sí mismo.
-- Alguien del cliente con ver contactos se lo quita a cualquiera del negocio, laboratorio incluido.
create or replace function lp_privado.lp_puede_retirar(p_inquilino text, p_usuario uuid, p_permiso text)
returns boolean language sql stable security definer set search_path = '' as $$
  select lp_privado.lp_es_miembro(p_inquilino) and (
    (lp_privado.lp_es_laboratorio() and (p_permiso <> 've_contactos' or not lp_privado.lp_es_del_laboratorio(p_usuario) or p_usuario = (select auth.uid())))
    or (p_permiso = 've_contactos' and not lp_privado.lp_es_laboratorio() and lp_privado.lp_tiene(p_inquilino, 've_contactos')));
$$;

-- --- Disparadores ---------------------------------------------------------------------------------------------------
create or replace function lp_privado.lp_permiso_nuevo()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.otorgado_por := (select auth.uid());
  new.otorgado_en := now();
  insert into public.lp_bitacora_permiso (inquilino, usuario, permiso, accion, por) values (new.inquilino, new.usuario, new.permiso, 'otorga', new.otorgado_por);
  return new;
end $$;

create or replace function lp_privado.lp_permiso_retirado()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.lp_bitacora_permiso (inquilino, usuario, permiso, accion, por) values (old.inquilino, old.usuario, old.permiso, 'retira', (select auth.uid()));
  return old;
end $$;

-- Aprobar exige el veredicto aprobado de esa versión con esa huella. Corre después de `lp_aprobacion_nueva`.
create or replace function lp_privado.lp_aprobacion_revisada()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.lp_revision r where r.landing = new.landing and r.numero = new.version and r.huella = new.huella and r.aprobada) then
    raise exception 'esa huella no tiene una revisión aprobada del Supervisor' using errcode = 'LP403', detail = 'sin-revision';
  end if;
  return new;
end $$;

-- Publicar, despublicar y registrar un dominio piden el permiso de quien lo pidió (el publicador lo manda como autor).
create or replace function lp_privado.lp_exige_publica()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_autor uuid;
begin
  if tg_table_name = 'lp_dominio' then
    v_autor := new.creado_por;
  elsif tg_op = 'INSERT' then
    v_autor := new.autor;
  elsif new.retiro_en is not null and old.retiro_en is null and new.retiro_motivo = 'despublicada' then
    v_autor := new.retiro_autor;
  else
    return new;
  end if;
  if not exists (select 1 from public.lp_permiso p where p.inquilino = new.inquilino and p.usuario = v_autor and p.permiso = 'publica') then
    raise exception 'esa persona no tiene el permiso de publicar en este negocio' using errcode = 'LP403', detail = 'sin-permiso';
  end if;
  return new;
end $$;

do $$
declare f text;
begin
  foreach f in array array['lp_permiso_nuevo()', 'lp_permiso_retirado()', 'lp_aprobacion_revisada()', 'lp_exige_publica()']
  loop
    execute format('revoke execute on function lp_privado.%s from public, anon, authenticated', f);
  end loop;
end $$;

drop trigger if exists lp_permiso_nuevo on public.lp_permiso;
create trigger lp_permiso_nuevo before insert on public.lp_permiso for each row execute function lp_privado.lp_permiso_nuevo();
drop trigger if exists lp_permiso_retirado on public.lp_permiso;
create trigger lp_permiso_retirado after delete on public.lp_permiso for each row execute function lp_privado.lp_permiso_retirado();
drop trigger if exists lp_aprobacion_revisada on public.lp_aprobacion;
create trigger lp_aprobacion_revisada before insert on public.lp_aprobacion for each row execute function lp_privado.lp_aprobacion_revisada();
drop trigger if exists lp_dominio_exige_publica on public.lp_dominio;
create trigger lp_dominio_exige_publica before insert on public.lp_dominio for each row execute function lp_privado.lp_exige_publica();
drop trigger if exists lp_publicacion_exige_publica on public.lp_publicacion;
create trigger lp_publicacion_exige_publica before insert or update on public.lp_publicacion for each row execute function lp_privado.lp_exige_publica();

-- --- RLS y privilegios de las tablas nuevas -------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['lp_laboratorio', 'lp_permiso', 'lp_bitacora_permiso', 'lp_revision']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated, lp_formulario, lp_publicador', t);
  end loop;
end $$;

drop policy if exists "propio: ver" on public.lp_laboratorio;
create policy "propio: ver" on public.lp_laboratorio for select to authenticated using (usuario = (select auth.uid()));
grant select on public.lp_laboratorio to authenticated;

drop policy if exists "miembro: ver" on public.lp_permiso;
drop policy if exists "permiso: otorga" on public.lp_permiso;
drop policy if exists "permiso: retira" on public.lp_permiso;
create policy "miembro: ver" on public.lp_permiso for select to authenticated using (lp_privado.lp_es_miembro(inquilino));
create policy "permiso: otorga" on public.lp_permiso for insert to authenticated with check (lp_privado.lp_puede_otorgar(inquilino, usuario, permiso));
create policy "permiso: retira" on public.lp_permiso for delete to authenticated using (lp_privado.lp_puede_retirar(inquilino, usuario, permiso));
grant select, delete on public.lp_permiso to authenticated;
grant insert (inquilino, usuario, permiso) on public.lp_permiso to authenticated;

drop policy if exists "miembro: ver" on public.lp_bitacora_permiso;
create policy "miembro: ver" on public.lp_bitacora_permiso for select to authenticated using (lp_privado.lp_es_miembro(inquilino));
grant select on public.lp_bitacora_permiso to authenticated;

drop policy if exists "miembro: ver" on public.lp_revision;
create policy "miembro: ver" on public.lp_revision for select to authenticated using (lp_privado.lp_puede_landing(landing));
grant select on public.lp_revision to authenticated;

-- Un miembro ve quién más es del negocio (para dar y quitar permisos), y el laboratorio da de alta a un miembro.
drop policy if exists "miembro: ve a los del negocio" on public.lp_membresia;
drop policy if exists "laboratorio: agrega" on public.lp_membresia;
create policy "miembro: ve a los del negocio" on public.lp_membresia for select to authenticated using (lp_privado.lp_es_miembro(inquilino));
create policy "laboratorio: agrega" on public.lp_membresia for insert to authenticated with check (lp_privado.lp_es_laboratorio() and lp_privado.lp_es_miembro(inquilino));
grant insert (inquilino, usuario, rol) on public.lp_membresia to authenticated;

-- --- Lo que cierran los permisos sobre las tablas del PRP-014 (restrictivas: se suman a las de antes) ---------------
drop policy if exists "permiso: aprueba" on public.lp_aprobacion;
create policy "permiso: aprueba" on public.lp_aprobacion as restrictive for insert to authenticated with check (lp_privado.lp_tiene_landing(landing, 'aprueba'));

do $$
declare t text;
begin
  foreach t in array array['lp_contacto', 'lp_envio', 'lp_consentimiento']
  loop
    execute format('drop policy if exists "permiso: ve contactos" on public.%I', t);
    execute format('create policy "permiso: ve contactos" on public.%I as restrictive for select to authenticated using (lp_privado.lp_tiene(inquilino, %L))', t, 've_contactos');
  end loop;
end $$;
drop policy if exists "permiso: borra contactos" on public.lp_contacto;
create policy "permiso: borra contactos" on public.lp_contacto as restrictive for delete to authenticated using (lp_privado.lp_tiene(inquilino, 've_contactos'));
-- Exportar anota la bitácora en la misma transacción: sin el permiso, la anotación falla y la exportación con ella.
drop policy if exists "permiso: exporta contactos" on public.lp_bitacora_contactos;
create policy "permiso: exporta contactos" on public.lp_bitacora_contactos as restrictive for insert to authenticated with check (lp_privado.lp_tiene(inquilino, 've_contactos'));

-- --- El revisor y su único punto de entrada ------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'lp_revisor') then
    create role lp_revisor nologin nobypassrls;
  end if;
end $$;
alter role lp_revisor nologin nobypassrls;

create schema if not exists lp_revisor_api;
revoke all on schema lp_revisor_api from public;
grant usage on schema lp_revisor_api to lp_revisor;

create or replace function public.lp_fila_revision(r public.lp_revision)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('landing', r.landing, 'numero', r.numero, 'huella', r.huella, 'aprobada', r.aprobada,
    'veredicto', r.veredicto, 'cuando', r.revisado_en);
$$;

-- El revisor guarda lo que juzgó el Supervisor, de una versión que existe en ese negocio.
create or replace function lp_revisor_api.guarda_revision(p_inquilino text, p_landing uuid, p_numero int, p_huella text, p_aprobada boolean, p_veredicto jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare v_id bigint;
begin
  if not exists (select 1 from public.lp_version v join public.lp_landing l on l.id = v.landing
      where v.landing = p_landing and v.numero = p_numero and l.inquilino = p_inquilino) then
    raise exception 'esa versión no existe en este negocio' using errcode = 'LP404';
  end if;
  insert into public.lp_revision (landing, numero, huella, aprobada, veredicto) values (p_landing, p_numero, p_huella, p_aprobada, p_veredicto)
    returning id into v_id;
  return (select public.lp_fila_revision(r) from public.lp_revision r where r.id = v_id);
end $$;

revoke execute on function lp_revisor_api.guarda_revision(text, uuid, int, text, boolean, jsonb) from public, anon, authenticated, service_role, lp_formulario, lp_publicador;
grant execute on function lp_revisor_api.guarda_revision(text, uuid, int, text, boolean, jsonb) to lp_revisor;

-- --- Lo que llama la app (SECURITY INVOKER: corre con el RLS de quien pregunta) -------------------------------------
-- Lo que la persona de la sesión puede en ese negocio. `miembro: false` es «ese negocio no existe para ti».
create or replace function public.lp_mi_acceso(p_inquilino text)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'usuario', (select auth.uid()),
    'miembro', exists (select 1 from public.lp_membresia m where m.inquilino = p_inquilino and m.usuario = (select auth.uid())),
    'laboratorio', exists (select 1 from public.lp_laboratorio x where x.usuario = (select auth.uid())),
    'permisos', coalesce((select jsonb_agg(p.permiso order by p.permiso) from public.lp_permiso p
      where p.inquilino = p_inquilino and p.usuario = (select auth.uid())), '[]'::jsonb));
$$;

create or replace function public.lp_mis_negocios()
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(m.inquilino order by m.inquilino), '[]'::jsonb) from public.lp_membresia m where m.usuario = (select auth.uid());
$$;

-- Los miembros del negocio con sus permisos.
create or replace function public.lp_miembros(p_inquilino text)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('usuario', m.usuario, 'rol', m.rol,
    'laboratorio', lp_privado.lp_es_del_laboratorio(m.usuario),
    'permisos', coalesce((select jsonb_agg(p.permiso order by p.permiso) from public.lp_permiso p where p.inquilino = m.inquilino and p.usuario = m.usuario), '[]'::jsonb))
    order by m.creado_en, m.usuario), '[]'::jsonb)
  from public.lp_membresia m where m.inquilino = p_inquilino;
$$;

create or replace function public.lp_agrega_miembro(p_inquilino text, p_usuario uuid, p_rol text)
returns jsonb language plpgsql volatile set search_path = '' as $$
begin
  insert into public.lp_membresia (inquilino, usuario, rol) values (p_inquilino, p_usuario, p_rol) on conflict (inquilino, usuario) do nothing;
  return public.lp_miembros(p_inquilino);
end $$;

-- Dar un permiso que ya tiene es inocuo. Sin derecho a darlo, 42501.
create or replace function public.lp_otorga_permiso(p_inquilino text, p_usuario uuid, p_permiso text)
returns jsonb language plpgsql volatile set search_path = '' as $$
begin
  if not exists (select 1 from public.lp_permiso p where p.inquilino = p_inquilino and p.usuario = p_usuario and p.permiso = p_permiso) then
    insert into public.lp_permiso (inquilino, usuario, permiso) values (p_inquilino, p_usuario, p_permiso);
  end if;
  return public.lp_miembros(p_inquilino);
end $$;

-- Quitarlo sin derecho a hacerlo es 42501, no un «no pasó nada» callado.
create or replace function public.lp_retira_permiso(p_inquilino text, p_usuario uuid, p_permiso text)
returns jsonb language plpgsql volatile set search_path = '' as $$
begin
  if exists (select 1 from public.lp_permiso p where p.inquilino = p_inquilino and p.usuario = p_usuario and p.permiso = p_permiso)
      and not lp_privado.lp_puede_retirar(p_inquilino, p_usuario, p_permiso) then
    raise exception 'no puedes quitar ese permiso' using errcode = '42501';
  end if;
  delete from public.lp_permiso p where p.inquilino = p_inquilino and p.usuario = p_usuario and p.permiso = p_permiso;
  return public.lp_miembros(p_inquilino);
end $$;

create or replace function public.lp_bitacora_de_permisos(p_inquilino text)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('usuario', b.usuario, 'permiso', b.permiso, 'accion', b.accion, 'por', b.por, 'cuando', b.cuando)
    order by b.cuando desc, b.id desc), '[]'::jsonb)
  from public.lp_bitacora_permiso b where b.inquilino = p_inquilino;
$$;

create or replace function public.lp_revisiones(p_inquilino text, p_landing uuid)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(public.lp_fila_revision(r) order by r.numero, r.id), '[]'::jsonb)
  from public.lp_revision r join public.lp_landing l on l.id = r.landing
  where r.landing = p_landing and l.inquilino = p_inquilino;
$$;

do $$
declare f text;
begin
  foreach f in array array['lp_fila_revision(public.lp_revision)', 'lp_mi_acceso(text)', 'lp_mis_negocios()', 'lp_miembros(text)',
    'lp_agrega_miembro(text, uuid, text)', 'lp_otorga_permiso(text, uuid, text)', 'lp_retira_permiso(text, uuid, text)',
    'lp_bitacora_de_permisos(text)', 'lp_revisiones(text, uuid)']
  loop
    execute format('revoke execute on function public.%s from public, anon, lp_formulario, lp_publicador', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
grant execute on function public.lp_fila_revision(public.lp_revision) to lp_revisor;
