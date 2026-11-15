-- Plano (spec 016, PRP-015) fase 8: los agentes que operan Plano desde fuera, por MCP o por CLI (RF-58 a RF-63, RF-65).
-- Sobre `20261113200000_lp_plano_servicios.sql`.
--
-- Decisión del laboratorio del 2026-11-14:
--   · La credencial de un agente la da SOLO el laboratorio, para un solo negocio. El secreto se muestra una vez a quien
--     la da y aquí solo se guarda su huella (SHA-256): la base no conoce ningún secreto.
--   · La revoca, al instante, el laboratorio o una persona de ese negocio con permiso de aprobar.
--   · El negocio ve la bitácora de lo que hizo cada agente: qué pidió, sobre qué, qué le respondió Plano y cuándo, también
--     lo rechazado.
--
-- Lo que la base garantiza, sin depender de la app:
--   · Dar una credencial lo hace una persona con sesión, miembro y del laboratorio; quién y cuándo los pone la base. A lo
--     más diez credenciales vivas por negocio, y nombres distintos entre las vivas.
--   · Revocar: el laboratorio o alguien del negocio con `aprueba`, siendo miembros. Una revocada no vuelve, y de una
--     credencial no cambia nada más: ni su negocio, ni su nombre, ni su huella, ni quién la dio.
--   · Nadie lee la huella: ninguna persona tiene privilegio sobre esa columna.
--   · La bitácora de los agentes no la escribe nadie a mano, ni se cambia ni se borra.
--   · La galería entra por un agente con su rol `lp_agente` (sin login propio, sin `bypassrls`, sin privilegio sobre
--     ninguna tabla) y solo por `lp_agente_api`: buscar la credencial por su huella y anotar una acción con esa huella.
--     Ese rol no ve contactos (RF-65): no tiene nada sobre `lp_contacto` ni sobre ninguna otra tabla.
--   · C7: ninguna superficie usa service_role.
--
-- Idempotente y no destructiva: se aplica a mano y sin historial, así que repetirla es inocuo.

-- --- Tablas -------------------------------------------------------------------------------------------------------
create table if not exists public.lp_credencial_agente (
  id uuid primary key default gen_random_uuid(),
  inquilino text not null references public.lp_inquilino (slug),
  nombre text not null check (char_length(nombre) between 1 and 60 and nombre = btrim(nombre)),
  huella_secreto text not null unique check (huella_secreto ~ '^[0-9a-f]{64}$'),
  creada_por uuid references auth.users (id),
  creada_en timestamptz not null default now(),
  revocada_por uuid references auth.users (id),
  revocada_en timestamptz,
  constraint lp_credencial_revocada check ((revocada_en is null) = (revocada_por is null))
);
create unique index if not exists lp_credencial_nombre_viva on public.lp_credencial_agente (inquilino, nombre) where revocada_en is null;

-- Lo que hizo cada agente. Con el negocio copiado de su credencial: así la ve quien es del negocio.
create table if not exists public.lp_bitacora_agente (
  id bigint generated always as identity primary key,
  credencial uuid not null references public.lp_credencial_agente (id),
  inquilino text not null check (inquilino ~ '^[a-z0-9-]{1,64}$'),
  accion text not null check (accion ~ '^[a-z-]{1,40}$'),
  objeto text check (objeto is null or char_length(objeto) <= 300),
  resultado text not null check (char_length(resultado) between 1 and 300),
  en timestamptz not null default now()
);
create index if not exists lp_bitacora_agente_inquilino on public.lp_bitacora_agente (inquilino, en);

-- --- Disparadores: lo que no se deja a la app ----------------------------------------------------------------------
create or replace function lp_privado.lp_credencial_cambio()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null or not lp_privado.lp_es_miembro(new.inquilino) then
    raise exception 'la credencial de un agente la da o la revoca una persona del negocio' using errcode = '42501';
  end if;
  if tg_op = 'INSERT' then
    if not lp_privado.lp_es_laboratorio() then
      raise exception 'la credencial de un agente la da el laboratorio' using errcode = '42501';
    end if;
    if (select count(*) from public.lp_credencial_agente c where c.inquilino = new.inquilino and c.revocada_en is null) >= 10 then
      raise exception 'el negocio ya tiene 10 credenciales vivas: revoca una antes' using errcode = '23514';
    end if;
    new.creada_por := v_uid;
    new.creada_en := now();
    new.revocada_por := null;
    new.revocada_en := null;
    return new;
  end if;
  if new.id <> old.id or new.inquilino <> old.inquilino or new.nombre <> old.nombre or new.huella_secreto <> old.huella_secreto
    or new.creada_por is distinct from old.creada_por or new.creada_en <> old.creada_en then
    raise exception 'de una credencial solo cambia que se revoque' using errcode = '42501';
  end if;
  if old.revocada_en is not null then
    raise exception 'una credencial revocada no vuelve' using errcode = '42501';
  end if;
  if new.revocada_en is null then
    return old;
  end if;
  if not (lp_privado.lp_es_laboratorio() or lp_privado.lp_tiene(new.inquilino, 'aprueba')) then
    raise exception 'la revoca el laboratorio o una persona del negocio con permiso de aprobar' using errcode = '42501';
  end if;
  new.revocada_por := v_uid;
  new.revocada_en := now();
  return new;
end $$;

drop trigger if exists lp_credencial_cambio on public.lp_credencial_agente;
create trigger lp_credencial_cambio before insert or update on public.lp_credencial_agente for each row execute function lp_privado.lp_credencial_cambio();

-- --- RLS y privilegios: explícitos, no los que Supabase da por defecto ---------------------------------------------
alter table public.lp_credencial_agente enable row level security;
alter table public.lp_bitacora_agente enable row level security;
revoke all on public.lp_credencial_agente from anon, authenticated, lp_formulario, lp_publicador, lp_revisor, lp_medios;
revoke all on public.lp_bitacora_agente from anon, authenticated, lp_formulario, lp_publicador, lp_revisor, lp_medios;

drop policy if exists "miembro: ver" on public.lp_credencial_agente;
drop policy if exists "miembro: da" on public.lp_credencial_agente;
drop policy if exists "miembro: revoca" on public.lp_credencial_agente;
create policy "miembro: ver" on public.lp_credencial_agente for select to authenticated using (lp_privado.lp_es_miembro(inquilino));
create policy "miembro: da" on public.lp_credencial_agente for insert to authenticated with check (lp_privado.lp_es_miembro(inquilino));
create policy "miembro: revoca" on public.lp_credencial_agente for update to authenticated
  using (lp_privado.lp_es_miembro(inquilino)) with check (lp_privado.lp_es_miembro(inquilino));

drop policy if exists "miembro: ver" on public.lp_bitacora_agente;
create policy "miembro: ver" on public.lp_bitacora_agente for select to authenticated using (lp_privado.lp_es_miembro(inquilino));

-- La huella no se lee: se da al crear y nada más.
grant select (id, inquilino, nombre, creada_por, creada_en, revocada_por, revocada_en) on public.lp_credencial_agente to authenticated;
grant insert (inquilino, nombre, huella_secreto) on public.lp_credencial_agente to authenticated;
grant update (revocada_en) on public.lp_credencial_agente to authenticated;
grant select on public.lp_bitacora_agente to authenticated;

-- --- El agente y su único punto de entrada -------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'lp_agente') then
    create role lp_agente nologin nobypassrls;
  end if;
end $$;
alter role lp_agente nologin nobypassrls;

create schema if not exists lp_agente_api;
revoke all on schema lp_agente_api from public;
grant usage on schema lp_agente_api to lp_agente;

-- La credencial por la huella de su secreto: de qué negocio es, su nombre y si se revocó. Sin quién la dio.
create or replace function lp_agente_api.conectado(p_huella text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('credencial', c.id, 'inquilino', c.inquilino, 'nombre', c.nombre, 'revocada', c.revocada_en is not null)
  from public.lp_credencial_agente c where p_huella ~ '^[0-9a-f]{64}$' and c.huella_secreto = p_huella;
$$;

-- Una acción del agente, con la huella de su secreto: también la rechazada y la de una credencial revocada.
create or replace function lp_agente_api.anota(p_huella text, p_accion text, p_objeto text, p_resultado text)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare c public.lp_credencial_agente;
begin
  select * into c from public.lp_credencial_agente x where p_huella ~ '^[0-9a-f]{64}$' and x.huella_secreto = p_huella;
  if not found then
    raise exception 'esa credencial no existe' using errcode = 'LP404';
  end if;
  insert into public.lp_bitacora_agente (credencial, inquilino, accion, objeto, resultado) values (c.id, c.inquilino, p_accion, p_objeto, p_resultado);
end $$;

revoke execute on function lp_agente_api.conectado(text) from public, anon, authenticated, service_role, lp_formulario, lp_publicador, lp_revisor, lp_medios;
revoke execute on function lp_agente_api.anota(text, text, text, text) from public, anon, authenticated, service_role, lp_formulario, lp_publicador, lp_revisor, lp_medios;
grant execute on function lp_agente_api.conectado(text) to lp_agente;
grant execute on function lp_agente_api.anota(text, text, text, text) to lp_agente;

-- --- Lo que llama la app (SECURITY INVOKER: corre con el RLS de quien pregunta) -------------------------------------
create or replace function public.lp_credenciales_agente(p_inquilino text)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'nombre', c.nombre, 'creadaPor', c.creada_por, 'creada', c.creada_en,
    'revocadaPor', c.revocada_por, 'revocada', c.revocada_en) order by c.creada_en desc, c.id), '[]'::jsonb)
  from public.lp_credencial_agente c where c.inquilino = p_inquilino;
$$;

create or replace function public.lp_emite_credencial(p_inquilino text, p_nombre text, p_huella text)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare v_id uuid;
begin
  insert into public.lp_credencial_agente (inquilino, nombre, huella_secreto) values (p_inquilino, btrim(p_nombre), p_huella) returning id into v_id;
  return (select jsonb_build_object('id', c.id, 'nombre', c.nombre, 'creadaPor', c.creada_por, 'creada', c.creada_en, 'revocadaPor', c.revocada_por, 'revocada', c.revocada_en)
    from public.lp_credencial_agente c where c.id = v_id);
end $$;

-- Revocar otra vez no cambia la primera: solo se toca la que sigue viva.
create or replace function public.lp_revoca_credencial(p_inquilino text, p_credencial uuid)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare v jsonb;
begin
  update public.lp_credencial_agente set revocada_en = now() where inquilino = p_inquilino and id = p_credencial and revocada_en is null;
  select jsonb_build_object('id', c.id, 'nombre', c.nombre, 'creadaPor', c.creada_por, 'creada', c.creada_en, 'revocadaPor', c.revocada_por, 'revocada', c.revocada_en)
    into v from public.lp_credencial_agente c where c.inquilino = p_inquilino and c.id = p_credencial;
  if v is null then
    raise exception 'esa credencial no existe' using errcode = 'LP404';
  end if;
  return v;
end $$;

create or replace function public.lp_bitacora_agentes(p_inquilino text)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('credencial', b.credencial, 'nombre', c.nombre, 'accion', b.accion, 'objeto', b.objeto,
    'resultado', b.resultado, 'cuando', b.en) order by b.en desc, b.id desc), '[]'::jsonb)
  from public.lp_bitacora_agente b join public.lp_credencial_agente c on c.id = b.credencial where b.inquilino = p_inquilino;
$$;

do $$
declare f text;
begin
  foreach f in array array['lp_credenciales_agente(text)', 'lp_emite_credencial(text, text, text)',
    'lp_revoca_credencial(text, uuid)', 'lp_bitacora_agentes(text)']
  loop
    execute format('revoke execute on function public.%s from public, anon, lp_formulario, lp_publicador, lp_revisor, lp_medios, lp_agente', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
