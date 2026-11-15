-- Plano (spec 016, PRP-015) fase 5: las imágenes de cada negocio. Sobre `20261112300000_lp_plano_ficha.sql`.
--
-- Lo que la base garantiza, sin depender de la app:
--   · Una imagen es de un negocio: la ven y la suben sus miembros, y la de otro negocio no se ve (RF-37). Ninguna
--     política para `anon`.
--   · La sube una persona: sin `auth.uid()` se rechaza, y quién y cuándo los pone la base (RF-70).
--   · Lleva la declaración de quien la sube sobre las personas que se reconocen en ella: `ninguna` o `con-permiso`
--     (decisión del laboratorio del 2026-11-12). Sin ella no entra (RF-70).
--   · Ni la ficha ni sus variantes se cambian: otra foto es otra huella. Por aquí no se borra.
--   · Las variantes son WebP, su peso es el de sus bytes y no declaran EXIF ni XMP: la galería quita los metadatos
--     (RF-38) y la base no guarda una variante que diga traerlos.
--   · Las variantes las agrega quien subió la imagen.
--   · C7: ninguna superficie usa service_role.
--
-- Idempotente y no destructiva: se aplica a mano y sin historial, así que repetirla es inocuo.

create table if not exists public.lp_imagen (
  inquilino text not null references public.lp_inquilino (slug),
  huella text not null check (huella ~ '^sha256:[0-9a-f]{64}$'),
  formato text not null check (formato in ('jpeg', 'png', 'webp')),
  ancho int not null check (ancho between 16 and 4000),
  alto int not null check (alto between 16 and 8000),
  personas text not null check (personas in ('ninguna', 'con-permiso')),
  subida_por uuid not null references auth.users (id),
  subida_en timestamptz not null default now(),
  primary key (inquilino, huella)
);

create table if not exists public.lp_imagen_variante (
  inquilino text not null,
  huella text not null,
  ancho int not null check (ancho between 16 and 4000),
  alto int not null check (alto between 16 and 8000),
  peso int not null check (peso between 30 and 2000000),
  bytes bytea not null,
  primary key (inquilino, huella, ancho),
  foreign key (inquilino, huella) references public.lp_imagen (inquilino, huella) on delete cascade,
  constraint lp_imagen_variante_peso check (octet_length(bytes) = peso),
  -- RIFF....WEBP
  constraint lp_imagen_variante_webp check (substring(bytes from 1 for 4) = '\x52494646'::bytea and substring(bytes from 9 for 4) = '\x57454250'::bytea),
  -- Un WebP con metadatos lleva el trozo VP8X con la bandera de EXIF (0x08) o de XMP (0x04) en su byte 20.
  -- El byte se lee de un trozo con relleno: una variante corta no hace fallar la comprobación, la hace no pasar.
  constraint lp_imagen_variante_sin_metadatos check (substring(bytes from 13 for 4) <> '\x56503858'::bytea or (get_byte(substring(bytes from 21 for 1) || '\x00'::bytea, 0) & 12) = 0)
);

-- --- Disparadores: lo que no se deja a la app ----------------------------------------------------------------------
-- La sube una persona con sesión, y la firma ella: nadie sube por otro.
create or replace function lp_privado.lp_imagen_nueva()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    raise exception 'subir una imagen lo hace una persona' using errcode = '42501';
  end if;
  new.subida_por := (select auth.uid());
  new.subida_en := now();
  return new;
end $$;

-- Lo guardado no se cambia: ni la declaración, ni quién la hizo, ni los bytes.
create or replace function lp_privado.lp_imagen_inmutable()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  raise exception 'una imagen no se cambia: otra foto es otra imagen' using errcode = '42501';
end $$;

revoke execute on function lp_privado.lp_imagen_nueva() from public, anon, authenticated;
revoke execute on function lp_privado.lp_imagen_inmutable() from public, anon, authenticated;

drop trigger if exists lp_imagen_nueva on public.lp_imagen;
create trigger lp_imagen_nueva before insert on public.lp_imagen for each row execute function lp_privado.lp_imagen_nueva();
drop trigger if exists lp_imagen_inmutable on public.lp_imagen;
create trigger lp_imagen_inmutable before update on public.lp_imagen for each row execute function lp_privado.lp_imagen_inmutable();
drop trigger if exists lp_imagen_variante_inmutable on public.lp_imagen_variante;
create trigger lp_imagen_variante_inmutable before update on public.lp_imagen_variante for each row execute function lp_privado.lp_imagen_inmutable();

-- --- RLS y privilegios: explícitos, no los que Supabase da por defecto ---------------------------------------------
alter table public.lp_imagen enable row level security;
alter table public.lp_imagen_variante enable row level security;
revoke all on public.lp_imagen from anon, authenticated, lp_formulario, lp_publicador, lp_revisor;
revoke all on public.lp_imagen_variante from anon, authenticated, lp_formulario, lp_publicador, lp_revisor;

drop policy if exists "miembro: ver" on public.lp_imagen;
drop policy if exists "miembro: sube" on public.lp_imagen;
create policy "miembro: ver" on public.lp_imagen for select to authenticated using (lp_privado.lp_es_miembro(inquilino));
create policy "miembro: sube" on public.lp_imagen for insert to authenticated with check (lp_privado.lp_es_miembro(inquilino));

drop policy if exists "miembro: ver" on public.lp_imagen_variante;
drop policy if exists "quien la subió: agrega" on public.lp_imagen_variante;
create policy "miembro: ver" on public.lp_imagen_variante for select to authenticated using (lp_privado.lp_es_miembro(inquilino));
create policy "quien la subió: agrega" on public.lp_imagen_variante for insert to authenticated with check (
  lp_privado.lp_es_miembro(inquilino)
  and exists (select 1 from public.lp_imagen i where i.inquilino = lp_imagen_variante.inquilino and i.huella = lp_imagen_variante.huella
    and i.subida_por = (select auth.uid())));

grant select on public.lp_imagen to authenticated;
grant insert (inquilino, huella, formato, ancho, alto, personas) on public.lp_imagen to authenticated;
grant select on public.lp_imagen_variante to authenticated;
grant insert (inquilino, huella, ancho, alto, peso, bytes) on public.lp_imagen_variante to authenticated;

-- --- Lo que llama la app (SECURITY INVOKER: corre con el RLS de quien pregunta) -------------------------------------
create or replace function public.lp_fila_imagen(i public.lp_imagen)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('huella', i.huella, 'formato', i.formato, 'ancho', i.ancho, 'alto', i.alto, 'personas', i.personas,
    'subidaPor', i.subida_por, 'cuando', i.subida_en,
    'variantes', coalesce((select jsonb_agg(jsonb_build_object('ancho', v.ancho, 'alto', v.alto, 'peso', v.peso) order by v.ancho)
      from public.lp_imagen_variante v where v.inquilino = i.inquilino and v.huella = i.huella), '[]'::jsonb));
$$;

create or replace function public.lp_imagenes(p_inquilino text)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(public.lp_fila_imagen(i) order by i.subida_en desc, i.huella), '[]'::jsonb)
  from public.lp_imagen i where i.inquilino = p_inquilino;
$$;

-- La ficha y sus variantes juntas. La misma huella en el mismo negocio devuelve la que existe y no toca nada.
create or replace function public.lp_sube_imagen(p_inquilino text, p_huella text, p_formato text, p_ancho int, p_alto int, p_personas text, p_variantes jsonb)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare v jsonb;
begin
  if exists (select 1 from public.lp_imagen i where i.inquilino = p_inquilino and i.huella = p_huella) then
    return (select public.lp_fila_imagen(i) from public.lp_imagen i where i.inquilino = p_inquilino and i.huella = p_huella);
  end if;
  if jsonb_typeof(p_variantes) is distinct from 'array' or jsonb_array_length(p_variantes) not between 1 and 8 then
    raise exception 'una imagen lleva de 1 a 8 variantes' using errcode = '23514';
  end if;
  insert into public.lp_imagen (inquilino, huella, formato, ancho, alto, personas) values (p_inquilino, p_huella, p_formato, p_ancho, p_alto, p_personas);
  for v in select * from jsonb_array_elements(p_variantes) loop
    insert into public.lp_imagen_variante (inquilino, huella, ancho, alto, peso, bytes)
      values (p_inquilino, p_huella, (v->>'ancho')::int, (v->>'alto')::int, (v->>'peso')::int, decode(v->>'bytes', 'base64'));
  end loop;
  return (select public.lp_fila_imagen(i) from public.lp_imagen i where i.inquilino = p_inquilino and i.huella = p_huella);
end $$;

create or replace function public.lp_bytes_imagen(p_inquilino text, p_huella text, p_ancho int)
returns text language sql stable set search_path = '' as $$
  select encode(v.bytes, 'base64') from public.lp_imagen_variante v
  where v.inquilino = p_inquilino and v.huella = p_huella and v.ancho = p_ancho;
$$;

do $$
declare f text;
begin
  foreach f in array array['lp_fila_imagen(public.lp_imagen)', 'lp_imagenes(text)', 'lp_sube_imagen(text, text, text, int, int, text, jsonb)',
    'lp_bytes_imagen(text, text, int)']
  loop
    execute format('revoke execute on function public.%s from public, anon, lp_formulario, lp_publicador, lp_revisor', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
