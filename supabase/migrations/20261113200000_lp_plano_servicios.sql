-- Plano (spec 016, PRP-015) fase 7b: los servicios externos del video de cada negocio. Sobre
-- `20261113100000_lp_plano_videos.sql`.
--
-- Decisiones del laboratorio del 2026-11-13 (RF-86 a RF-89):
--   · Cada servicio externo (ElevenLabs, el generador de imágenes de OpenAI, HeyGen) está apagado para cada negocio
--     hasta que lo enciende una persona del cliente con el permiso de aprobar, servicio por servicio.
--   · Lo apaga ella, cualquiera del negocio con ese permiso, o el laboratorio.
--   · El tope de cada servicio lo fija el laboratorio, que paga las llaves; nunca pasa del de la configuración del
--     proceso de medios (eso lo aplica ese proceso: subirlo es una decisión de riesgo firmada, C5).
--
-- Lo que la base garantiza, sin depender de la app:
--   · Encender lo hace una persona con sesión, miembro, que NO es del laboratorio y tiene `aprueba` en ese negocio;
--     quién y cuándo los pone la base. Elegir otra voz u otro avatar es encender otra vez.
--   · Si la voz o el avatar son de una persona real, queda la declaración de quien lo encendió (`personas`), como con
--     las fotos (RF-70, RF-81).
--   · Apagar: alguien con `aprueba` o el laboratorio, siendo miembros. El tope: solo el laboratorio.
--   · Cada movimiento queda en `lp_bitacora_servicio`, que nadie escribe a mano, ni cambia ni borra.
--   · El proceso de medios lo lee con su rol `lp_medios` (sin login propio, sin `bypassrls`, sin privilegio sobre
--     ninguna tabla), por `lp_medios_api.servicios`: solo lectura, sin quién lo encendió.
--   · Cada video guarda qué servicio externo usó (`externos`) y, si los llevó, la imagen generada y el avatar como un
--     archivo más.
--   · C7: ninguna superficie usa service_role.
--
-- Idempotente y no destructiva: se aplica a mano y sin historial, así que repetirla es inocuo.

-- --- Tablas -------------------------------------------------------------------------------------------------------
create table if not exists public.lp_servicio_externo (
  inquilino text not null references public.lp_inquilino (slug),
  servicio text not null check (servicio in ('elevenlabs', 'openai-imagenes', 'heygen')),
  encendido boolean not null default false,
  opciones jsonb not null default '{}'::jsonb check (
    jsonb_typeof(opciones) = 'object' and (opciones - 'voz' - 'avatar') = '{}'::jsonb
    and (not opciones ? 'voz' or (opciones ->> 'voz') ~ '^[A-Za-z0-9]{8,40}$')
    and (not opciones ? 'avatar' or (opciones ->> 'avatar') ~ '^[A-Za-z0-9_-]{4,80}$')),
  personas text not null default 'ninguna' check (personas in ('ninguna', 'con-permiso')),
  encendido_por uuid references auth.users (id),
  encendido_en timestamptz,
  tope_usd_mes numeric(8, 2) check (tope_usd_mes is null or (tope_usd_mes > 0 and tope_usd_mes <= 1000)),
  primary key (inquilino, servicio),
  constraint lp_servicio_completo check (not encendido or (encendido_por is not null and encendido_en is not null
    and (servicio <> 'elevenlabs' or opciones ? 'voz') and (servicio <> 'heygen' or opciones ? 'avatar')
    and (servicio <> 'openai-imagenes' or opciones = '{}'::jsonb)))
);

-- Constancia de cada movimiento. Sin llave hacia el negocio ni la persona: sobrevive a que se borren.
create table if not exists public.lp_bitacora_servicio (
  id bigint generated always as identity primary key,
  inquilino text not null check (inquilino ~ '^[a-z0-9-]{1,64}$'),
  servicio text not null check (servicio in ('elevenlabs', 'openai-imagenes', 'heygen')),
  accion text not null check (accion in ('enciende', 'apaga', 'tope')),
  por uuid,
  tope_usd_mes numeric(8, 2),
  cuando timestamptz not null default now()
);
create index if not exists lp_bitacora_servicio_inquilino on public.lp_bitacora_servicio (inquilino, cuando);

-- El video guarda qué servicio externo usó y su imagen generada.
alter table public.lp_video add column if not exists externos jsonb not null default '[]'::jsonb;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'lp_video_externos_lista') then
    alter table public.lp_video add constraint lp_video_externos_lista check (jsonb_typeof(externos) = 'array' and jsonb_array_length(externos) <= 3);
  end if;
end $$;
alter table public.lp_video_archivo drop constraint if exists lp_video_archivo_nombre_check;
alter table public.lp_video_archivo add constraint lp_video_archivo_nombre_check check (nombre in ('borrador-9x16.mp4', 'borrador-16x9.mp4',
  'hoja-9x16.png', 'hoja-16x9.png', 'miniatura-borrador.png', 'voz.wav', 'imagen-generada.png', 'avatar.mp4', 'final-9x16.mp4', 'final-16x9.mp4', 'miniatura.png'));

-- --- Disparadores: lo que no se deja a la app ----------------------------------------------------------------------
create or replace function lp_privado.lp_servicio_cambio()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_antes boolean := case when tg_op = 'UPDATE' then old.encendido else false end;
  v_enciende boolean;
  v_apaga boolean;
  v_tope boolean;
begin
  if v_uid is null or not lp_privado.lp_es_miembro(new.inquilino) then
    raise exception 'los servicios externos los cambia una persona del negocio' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and (new.inquilino <> old.inquilino or new.servicio <> old.servicio) then
    raise exception 'un servicio no cambia de negocio ni de nombre' using errcode = '42501';
  end if;
  v_enciende := new.encendido and (not v_antes or new.opciones is distinct from old.opciones or new.personas is distinct from old.personas);
  v_apaga := v_antes and not new.encendido;
  v_tope := case when tg_op = 'INSERT' then new.tope_usd_mes is not null else new.tope_usd_mes is distinct from old.tope_usd_mes end;
  if v_enciende then
    if lp_privado.lp_es_laboratorio() or not lp_privado.lp_tiene(new.inquilino, 'aprueba') then
      raise exception 'lo enciende una persona del negocio con permiso de aprobar' using errcode = '42501';
    end if;
    new.encendido_por := v_uid;
    new.encendido_en := now();
    insert into public.lp_bitacora_servicio (inquilino, servicio, accion, por) values (new.inquilino, new.servicio, 'enciende', v_uid);
  elsif tg_op = 'UPDATE' then
    -- Sin encender, lo elegido y quién lo encendió no cambian.
    new.opciones := old.opciones;
    new.personas := old.personas;
    new.encendido_por := old.encendido_por;
    new.encendido_en := old.encendido_en;
  else
    new.opciones := '{}'::jsonb;
    new.personas := 'ninguna';
    new.encendido_por := null;
    new.encendido_en := null;
  end if;
  if v_apaga then
    if not (lp_privado.lp_es_laboratorio() or lp_privado.lp_tiene(new.inquilino, 'aprueba')) then
      raise exception 'lo apaga una persona del negocio con permiso de aprobar, o el laboratorio' using errcode = '42501';
    end if;
    insert into public.lp_bitacora_servicio (inquilino, servicio, accion, por) values (new.inquilino, new.servicio, 'apaga', v_uid);
  end if;
  if v_tope then
    if not lp_privado.lp_es_laboratorio() then
      raise exception 'el tope lo fija el laboratorio' using errcode = '42501';
    end if;
    insert into public.lp_bitacora_servicio (inquilino, servicio, accion, por, tope_usd_mes) values (new.inquilino, new.servicio, 'tope', v_uid, new.tope_usd_mes);
  end if;
  return new;
end $$;

drop trigger if exists lp_servicio_cambio on public.lp_servicio_externo;
create trigger lp_servicio_cambio before insert or update on public.lp_servicio_externo for each row execute function lp_privado.lp_servicio_cambio();

-- --- RLS y privilegios: explícitos, no los que Supabase da por defecto ---------------------------------------------
alter table public.lp_servicio_externo enable row level security;
alter table public.lp_bitacora_servicio enable row level security;
revoke all on public.lp_servicio_externo from anon, authenticated, lp_formulario, lp_publicador, lp_revisor;
revoke all on public.lp_bitacora_servicio from anon, authenticated, lp_formulario, lp_publicador, lp_revisor;

drop policy if exists "miembro: ver" on public.lp_servicio_externo;
drop policy if exists "miembro: cambia" on public.lp_servicio_externo;
drop policy if exists "miembro: crea" on public.lp_servicio_externo;
create policy "miembro: ver" on public.lp_servicio_externo for select to authenticated using (lp_privado.lp_es_miembro(inquilino));
create policy "miembro: crea" on public.lp_servicio_externo for insert to authenticated with check (lp_privado.lp_es_miembro(inquilino));
create policy "miembro: cambia" on public.lp_servicio_externo for update to authenticated
  using (lp_privado.lp_es_miembro(inquilino)) with check (lp_privado.lp_es_miembro(inquilino));

drop policy if exists "miembro: ver" on public.lp_bitacora_servicio;
create policy "miembro: ver" on public.lp_bitacora_servicio for select to authenticated using (lp_privado.lp_es_miembro(inquilino));

grant select on public.lp_servicio_externo to authenticated;
grant insert (inquilino, servicio, encendido, opciones, personas, tope_usd_mes) on public.lp_servicio_externo to authenticated;
grant update (encendido, opciones, personas, tope_usd_mes) on public.lp_servicio_externo to authenticated;
grant select on public.lp_bitacora_servicio to authenticated;
grant insert (externos) on public.lp_video to authenticated;

-- --- El proceso de medios y su único punto de entrada --------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'lp_medios') then
    create role lp_medios nologin nobypassrls;
  end if;
end $$;
alter role lp_medios nologin nobypassrls;

create schema if not exists lp_medios_api;
revoke all on schema lp_medios_api from public;
grant usage on schema lp_medios_api to lp_medios;

-- Qué está encendido en un negocio, con lo elegido y su tope. Sin quién lo encendió: no le hace falta.
create or replace function lp_medios_api.servicios(p_inquilino text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('servicio', s.servicio, 'encendido', s.encendido, 'opciones', s.opciones,
    'topeUsdMes', s.tope_usd_mes) order by s.servicio), '[]'::jsonb)
  from public.lp_servicio_externo s where s.inquilino = p_inquilino;
$$;
revoke execute on function lp_medios_api.servicios(text) from public, anon, authenticated, service_role, lp_formulario, lp_publicador, lp_revisor;
grant execute on function lp_medios_api.servicios(text) to lp_medios;

-- --- Lo que llama la app (SECURITY INVOKER: corre con el RLS de quien pregunta) -------------------------------------
create or replace function public.lp_servicios_externos(p_inquilino text)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('servicio', s.servicio, 'encendido', s.encendido, 'opciones', s.opciones, 'personas', s.personas,
    'encendidoPor', s.encendido_por, 'cuando', s.encendido_en, 'topeUsdMes', s.tope_usd_mes) order by s.servicio), '[]'::jsonb)
  from public.lp_servicio_externo s where s.inquilino = p_inquilino;
$$;

create or replace function public.lp_bitacora_servicios(p_inquilino text)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('servicio', b.servicio, 'accion', b.accion, 'por', b.por, 'cuando', b.cuando,
    'topeUsdMes', b.tope_usd_mes) order by b.cuando desc, b.id desc), '[]'::jsonb)
  from public.lp_bitacora_servicio b where b.inquilino = p_inquilino;
$$;

-- Sin `on conflict`: su BEFORE INSERT correría también cuando ya existe, y anotaría dos veces.
create or replace function public.lp_enciende_servicio(p_inquilino text, p_servicio text, p_opciones jsonb, p_personas text)
returns void language plpgsql volatile set search_path = '' as $$
begin
  update public.lp_servicio_externo set encendido = true, opciones = p_opciones, personas = p_personas
    where inquilino = p_inquilino and servicio = p_servicio;
  if not found then
    insert into public.lp_servicio_externo (inquilino, servicio, encendido, opciones, personas) values (p_inquilino, p_servicio, true, p_opciones, p_personas);
  end if;
end $$;

create or replace function public.lp_apaga_servicio(p_inquilino text, p_servicio text)
returns void language plpgsql volatile set search_path = '' as $$
begin
  update public.lp_servicio_externo set encendido = false where inquilino = p_inquilino and servicio = p_servicio and encendido;
end $$;

create or replace function public.lp_tope_servicio(p_inquilino text, p_servicio text, p_tope numeric)
returns void language plpgsql volatile set search_path = '' as $$
begin
  update public.lp_servicio_externo set tope_usd_mes = p_tope where inquilino = p_inquilino and servicio = p_servicio;
  if not found then
    insert into public.lp_servicio_externo (inquilino, servicio, tope_usd_mes) values (p_inquilino, p_servicio, p_tope);
  end if;
end $$;

-- El video con lo que usó de los servicios externos (la de la fase 7, con `externos` al final y con su valor por defecto:
-- quien la llame como antes sigue llegando a ella).
create or replace function public.lp_fila_video(v public.lp_video)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', v.id, 'landing', v.landing, 'version', v.version, 'huellaVersion', v.huella_version, 'huellaPaquete', v.huella_paquete,
    'tratamiento', v.tratamiento, 'guion', v.guion, 'cola', v.cola, 'composicion', v.composicion, 'externos', v.externos, 'pedidoPor', v.pedido_por, 'cuando', v.pedido_en,
    'aprobado', case when v.aprobado_por is null then null else jsonb_build_object('por', v.aprobado_por, 'cuando', v.aprobado_en) end,
    'archivos', coalesce((select jsonb_agg(jsonb_build_object('nombre', a.nombre, 'peso', a.peso) order by a.nombre)
      from public.lp_video_archivo a where a.inquilino = v.inquilino and a.video = v.id), '[]'::jsonb));
$$;

drop function if exists public.lp_guarda_video(text, text, text, int, text, text, jsonb, jsonb, jsonb, jsonb, jsonb);
create or replace function public.lp_guarda_video(p_inquilino text, p_id text, p_landing text, p_version int, p_huella_version text, p_huella_paquete text,
  p_tratamiento jsonb, p_guion jsonb, p_cola jsonb, p_composicion jsonb, p_archivos jsonb, p_externos jsonb default '[]'::jsonb)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare a jsonb;
begin
  if exists (select 1 from public.lp_video v where v.inquilino = p_inquilino and v.id = p_id) then
    return (select public.lp_fila_video(v) from public.lp_video v where v.inquilino = p_inquilino and v.id = p_id);
  end if;
  if jsonb_typeof(p_archivos) is distinct from 'array' or jsonb_array_length(p_archivos) not between 1 and 8 then
    raise exception 'un video lleva de 1 a 8 borradores' using errcode = '23514';
  end if;
  insert into public.lp_video (inquilino, id, landing, version, huella_version, huella_paquete, tratamiento, guion, cola, composicion, externos)
    values (p_inquilino, p_id, p_landing, p_version, p_huella_version, p_huella_paquete, p_tratamiento, p_guion, p_cola, p_composicion, coalesce(p_externos, '[]'::jsonb));
  for a in select * from jsonb_array_elements(p_archivos) loop
    insert into public.lp_video_archivo (inquilino, video, nombre, peso, bytes)
      values (p_inquilino, p_id, a->>'nombre', octet_length(decode(a->>'bytes', 'base64')), decode(a->>'bytes', 'base64'));
  end loop;
  return (select public.lp_fila_video(v) from public.lp_video v where v.inquilino = p_inquilino and v.id = p_id);
end $$;

do $$
declare f text;
begin
  foreach f in array array['lp_servicios_externos(text)', 'lp_bitacora_servicios(text)', 'lp_enciende_servicio(text, text, jsonb, text)',
    'lp_apaga_servicio(text, text)', 'lp_tope_servicio(text, text, numeric)', 'lp_fila_video(public.lp_video)',
    'lp_guarda_video(text, text, text, int, text, text, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb)']
  loop
    execute format('revoke execute on function public.%s from public, anon, lp_formulario, lp_publicador, lp_revisor, lp_medios', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
