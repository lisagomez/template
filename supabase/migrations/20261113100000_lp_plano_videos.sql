-- Plano (spec 016, PRP-015) fase 7: los videos de cada landing. Sobre `20261112400000_lp_plano_imagenes.sql`.
--
-- Lo que la base garantiza, sin depender de la app:
--   · Un video es de un negocio: lo ven sus miembros y nadie de otro negocio (RF-42). Ninguna política para `anon`.
--   · Lo guarda una persona del negocio (la que lo pidió, al recogerlo del trío): quién y cuándo los pone la base.
--   · Ni la ficha ni sus archivos se cambian. Lo único que se agrega, una vez, es la aprobación.
--   · Lo aprueba una persona con el permiso `aprueba` de ese negocio (RF-14): quién y cuándo los pone la base. Con la
--     aprobación queda aprobado su guion (RF-85).
--   · Los borradores los agrega quien guardó el video, antes de aprobarse; los finales (sin marca), solo un video
--     aprobado y solo quien tiene `aprueba`.
--   · Cada archivo es lo que dice por sus primeros bytes (MP4, PNG o WAV) y su peso es el de sus bytes.
--   · C7: ninguna superficie usa service_role.
--
-- Idempotente y no destructiva: se aplica a mano y sin historial, así que repetirla es inocuo.

create table if not exists public.lp_video (
  inquilino text not null references public.lp_inquilino (slug),
  id text not null check (id ~ '^video-[a-z0-9-]{1,40}-v[0-9]{1,6}-[0-9a-f]{8}$'),
  landing text not null check (length(landing) between 1 and 80),
  version int not null check (version >= 1),
  huella_version text not null check (huella_version ~ '^sha256:[0-9a-f]{64}$'),
  huella_paquete text not null check (huella_paquete ~ '^[0-9a-f]{64}$'),
  tratamiento jsonb not null check (jsonb_typeof(tratamiento) = 'object'),
  guion jsonb not null check (jsonb_typeof(guion) = 'array' and jsonb_array_length(guion) between 1 and 8),
  cola jsonb not null check (jsonb_typeof(cola) = 'object'),
  composicion jsonb not null check (jsonb_typeof(composicion) = 'object'),
  pedido_por uuid not null references auth.users (id),
  pedido_en timestamptz not null default now(),
  aprobado_por uuid references auth.users (id),
  aprobado_en timestamptz,
  primary key (inquilino, id),
  constraint lp_video_aprobacion_entera check ((aprobado_por is null) = (aprobado_en is null))
);

create table if not exists public.lp_video_archivo (
  inquilino text not null,
  video text not null,
  nombre text not null check (nombre in ('borrador-9x16.mp4', 'borrador-16x9.mp4', 'hoja-9x16.png', 'hoja-16x9.png', 'miniatura-borrador.png', 'voz.wav',
    'final-9x16.mp4', 'final-16x9.mp4', 'miniatura.png')),
  peso int not null check (peso between 8 and 20000000),
  bytes bytea not null,
  primary key (inquilino, video, nombre),
  foreign key (inquilino, video) references public.lp_video (inquilino, id) on delete cascade,
  constraint lp_video_archivo_peso check (octet_length(bytes) = peso),
  constraint lp_video_archivo_formato check (case
    when nombre like '%.mp4' then substring(bytes from 5 for 4) = '\x66747970'::bytea
    when nombre like '%.png' then substring(bytes from 1 for 8) = '\x89504e470d0a1a0a'::bytea
    when nombre like '%.wav' then substring(bytes from 1 for 4) = '\x52494646'::bytea and substring(bytes from 9 for 4) = '\x57415645'::bytea
    else false end)
);

-- --- Disparadores: lo que no se deja a la app ----------------------------------------------------------------------
-- Lo guarda una persona con sesión, a su nombre; nace sin aprobar.
create or replace function lp_privado.lp_video_nuevo()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    raise exception 'guardar un video lo hace una persona' using errcode = '42501';
  end if;
  new.pedido_por := (select auth.uid());
  new.pedido_en := now();
  new.aprobado_por := null;
  new.aprobado_en := null;
  return new;
end $$;

-- Lo único que cambia es la aprobación: una vez, de una persona con `aprueba`, y a su nombre.
create or replace function lp_privado.lp_video_aprobacion()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (new.inquilino, new.id, new.landing, new.version, new.huella_version, new.huella_paquete, new.tratamiento, new.guion, new.cola, new.composicion, new.pedido_por, new.pedido_en)
     is distinct from (old.inquilino, old.id, old.landing, old.version, old.huella_version, old.huella_paquete, old.tratamiento, old.guion, old.cola, old.composicion, old.pedido_por, old.pedido_en) then
    raise exception 'un video no se cambia: otra idea es otro video' using errcode = '42501';
  end if;
  if old.aprobado_por is not null then
    raise exception 'ese video ya está aprobado' using errcode = '42501';
  end if;
  if (select auth.uid()) is null or not lp_privado.lp_tiene(new.inquilino, 'aprueba') then
    raise exception 'aprobar un video lo hace una persona con el permiso de aprobar' using errcode = '42501';
  end if;
  new.aprobado_por := (select auth.uid());
  new.aprobado_en := now();
  return new;
end $$;

create or replace function lp_privado.lp_video_archivo_inmutable()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  raise exception 'el archivo de un video no se cambia' using errcode = '42501';
end $$;

revoke execute on function lp_privado.lp_video_nuevo() from public, anon, authenticated;
revoke execute on function lp_privado.lp_video_aprobacion() from public, anon, authenticated;
revoke execute on function lp_privado.lp_video_archivo_inmutable() from public, anon, authenticated;

drop trigger if exists lp_video_nuevo on public.lp_video;
create trigger lp_video_nuevo before insert on public.lp_video for each row execute function lp_privado.lp_video_nuevo();
drop trigger if exists lp_video_aprobacion on public.lp_video;
create trigger lp_video_aprobacion before update on public.lp_video for each row execute function lp_privado.lp_video_aprobacion();
drop trigger if exists lp_video_archivo_inmutable on public.lp_video_archivo;
create trigger lp_video_archivo_inmutable before update on public.lp_video_archivo for each row execute function lp_privado.lp_video_archivo_inmutable();

-- --- RLS y privilegios: explícitos, no los que Supabase da por defecto ---------------------------------------------
alter table public.lp_video enable row level security;
alter table public.lp_video_archivo enable row level security;
revoke all on public.lp_video from anon, authenticated, lp_formulario, lp_publicador, lp_revisor;
revoke all on public.lp_video_archivo from anon, authenticated, lp_formulario, lp_publicador, lp_revisor;

drop policy if exists "miembro: ver" on public.lp_video;
drop policy if exists "miembro: guarda" on public.lp_video;
drop policy if exists "permiso: aprueba" on public.lp_video;
create policy "miembro: ver" on public.lp_video for select to authenticated using (lp_privado.lp_es_miembro(inquilino));
create policy "miembro: guarda" on public.lp_video for insert to authenticated with check (lp_privado.lp_es_miembro(inquilino));
create policy "permiso: aprueba" on public.lp_video for update to authenticated
  using (lp_privado.lp_tiene(inquilino, 'aprueba')) with check (lp_privado.lp_tiene(inquilino, 'aprueba'));

drop policy if exists "miembro: ver" on public.lp_video_archivo;
drop policy if exists "quien lo guardó: borradores" on public.lp_video_archivo;
drop policy if exists "permiso: finales de un video aprobado" on public.lp_video_archivo;
create policy "miembro: ver" on public.lp_video_archivo for select to authenticated using (lp_privado.lp_es_miembro(inquilino));
create policy "quien lo guardó: borradores" on public.lp_video_archivo for insert to authenticated with check (
  lp_privado.lp_es_miembro(inquilino) and nombre not like 'final-%' and nombre <> 'miniatura.png'
  and exists (select 1 from public.lp_video v where v.inquilino = lp_video_archivo.inquilino and v.id = lp_video_archivo.video
    and v.pedido_por = (select auth.uid()) and v.aprobado_por is null));
create policy "permiso: finales de un video aprobado" on public.lp_video_archivo for insert to authenticated with check (
  lp_privado.lp_tiene(inquilino, 'aprueba') and (nombre like 'final-%' or nombre = 'miniatura.png')
  and exists (select 1 from public.lp_video v where v.inquilino = lp_video_archivo.inquilino and v.id = lp_video_archivo.video and v.aprobado_por is not null));

grant select on public.lp_video to authenticated;
grant insert (inquilino, id, landing, version, huella_version, huella_paquete, tratamiento, guion, cola, composicion) on public.lp_video to authenticated;
grant update (aprobado_por, aprobado_en) on public.lp_video to authenticated;
grant select on public.lp_video_archivo to authenticated;
grant insert (inquilino, video, nombre, peso, bytes) on public.lp_video_archivo to authenticated;

-- --- Lo que llama la app (SECURITY INVOKER: corre con el RLS de quien pregunta) -------------------------------------
create or replace function public.lp_fila_video(v public.lp_video)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', v.id, 'landing', v.landing, 'version', v.version, 'huellaVersion', v.huella_version, 'huellaPaquete', v.huella_paquete,
    'tratamiento', v.tratamiento, 'guion', v.guion, 'cola', v.cola, 'composicion', v.composicion, 'pedidoPor', v.pedido_por, 'cuando', v.pedido_en,
    'aprobado', case when v.aprobado_por is null then null else jsonb_build_object('por', v.aprobado_por, 'cuando', v.aprobado_en) end,
    'archivos', coalesce((select jsonb_agg(jsonb_build_object('nombre', a.nombre, 'peso', a.peso) order by a.nombre)
      from public.lp_video_archivo a where a.inquilino = v.inquilino and a.video = v.id), '[]'::jsonb));
$$;

create or replace function public.lp_videos(p_inquilino text)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(public.lp_fila_video(v) order by v.pedido_en desc, v.id), '[]'::jsonb)
  from public.lp_video v where v.inquilino = p_inquilino;
$$;

-- La ficha y sus borradores juntos. El mismo id en el mismo negocio devuelve el que existe y no toca nada.
create or replace function public.lp_guarda_video(p_inquilino text, p_id text, p_landing text, p_version int, p_huella_version text, p_huella_paquete text,
  p_tratamiento jsonb, p_guion jsonb, p_cola jsonb, p_composicion jsonb, p_archivos jsonb)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare a jsonb;
begin
  if exists (select 1 from public.lp_video v where v.inquilino = p_inquilino and v.id = p_id) then
    return (select public.lp_fila_video(v) from public.lp_video v where v.inquilino = p_inquilino and v.id = p_id);
  end if;
  if jsonb_typeof(p_archivos) is distinct from 'array' or jsonb_array_length(p_archivos) not between 1 and 6 then
    raise exception 'un video lleva de 1 a 6 borradores' using errcode = '23514';
  end if;
  insert into public.lp_video (inquilino, id, landing, version, huella_version, huella_paquete, tratamiento, guion, cola, composicion)
    values (p_inquilino, p_id, p_landing, p_version, p_huella_version, p_huella_paquete, p_tratamiento, p_guion, p_cola, p_composicion);
  for a in select * from jsonb_array_elements(p_archivos) loop
    insert into public.lp_video_archivo (inquilino, video, nombre, peso, bytes)
      values (p_inquilino, p_id, a->>'nombre', octet_length(decode(a->>'bytes', 'base64')), decode(a->>'bytes', 'base64'));
  end loop;
  return (select public.lp_fila_video(v) from public.lp_video v where v.inquilino = p_inquilino and v.id = p_id);
end $$;

-- La aprobación y sus finales juntos: primero la aprobación (la base comprueba el permiso), luego los finales.
create or replace function public.lp_aprueba_video(p_inquilino text, p_id text, p_finales jsonb)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare a jsonb;
begin
  if jsonb_typeof(p_finales) is distinct from 'array' or jsonb_array_length(p_finales) not between 1 and 3 then
    raise exception 'la aprobación lleva de 1 a 3 finales' using errcode = '23514';
  end if;
  update public.lp_video set aprobado_por = (select auth.uid()), aprobado_en = now() where inquilino = p_inquilino and id = p_id;
  if not found then
    raise exception 'ese video no existe' using errcode = 'P0002';
  end if;
  for a in select * from jsonb_array_elements(p_finales) loop
    insert into public.lp_video_archivo (inquilino, video, nombre, peso, bytes)
      values (p_inquilino, p_id, a->>'nombre', octet_length(decode(a->>'bytes', 'base64')), decode(a->>'bytes', 'base64'));
  end loop;
  return (select public.lp_fila_video(v) from public.lp_video v where v.inquilino = p_inquilino and v.id = p_id);
end $$;

create or replace function public.lp_bytes_video(p_inquilino text, p_id text, p_nombre text)
returns text language sql stable set search_path = '' as $$
  select encode(a.bytes, 'base64') from public.lp_video_archivo a
  where a.inquilino = p_inquilino and a.video = p_id and a.nombre = p_nombre;
$$;

do $$
declare f text;
begin
  foreach f in array array['lp_fila_video(public.lp_video)', 'lp_videos(text)',
    'lp_guarda_video(text, text, text, int, text, text, jsonb, jsonb, jsonb, jsonb, jsonb)', 'lp_aprueba_video(text, text, jsonb)', 'lp_bytes_video(text, text, text)']
  loop
    execute format('revoke execute on function public.%s from public, anon, lp_formulario, lp_publicador, lp_revisor', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
