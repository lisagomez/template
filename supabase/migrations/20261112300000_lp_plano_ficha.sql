-- Plano (spec 016, PRP-015) fase 3: la ficha de la marca de cada negocio. Sobre `20261112200000_lp_plano_comentarios.sql`.
--
-- Lo que guarda: lo que la marca del negocio no usa, además de lo que trae el corpus (`voz.nuncaUsa`): palabras y frases
-- que el chequeo `lo_prohibido` del Supervisor busca en cada página (RF-33). La del corpus no se quita desde aquí.
--
-- Lo que la base garantiza, sin depender de la app:
--   · La ve y la edita un miembro del negocio (el laboratorio y el cliente). Lo de otro negocio no se ve. Ninguna
--     política para `anon`.
--   · Hasta 100 entradas, cada una un texto de 1 a 80 caracteres.
--   · Quién la cambió por última vez y cuándo los pone la base.
--   · C7: ninguna superficie usa service_role.
--
-- Idempotente y no destructiva: se aplica a mano y sin historial, así que repetirla es inocuo.

create table if not exists public.lp_ficha (
  inquilino text primary key references public.lp_inquilino (slug) on delete cascade,
  nunca_usa jsonb not null default '[]'::jsonb
    check (jsonb_typeof(nunca_usa) = 'array' and jsonb_array_length(nunca_usa) <= 100 and octet_length(nunca_usa::text) <= 16384),
  actualizada_por uuid references auth.users (id),
  actualizada_en timestamptz not null default now()
);

-- Cada entrada es un texto corto y no vacío; quién y cuándo, de la sesión.
create or replace function lp_privado.lp_ficha_cambia()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from jsonb_array_elements(new.nunca_usa) e
      where jsonb_typeof(e) <> 'string' or char_length(trim(e #>> '{}')) not between 1 and 80) then
    raise exception 'cada entrada es una palabra o frase de 1 a 80 caracteres' using errcode = '23514';
  end if;
  new.actualizada_por := (select auth.uid());
  new.actualizada_en := now();
  return new;
end $$;
revoke execute on function lp_privado.lp_ficha_cambia() from public, anon, authenticated;

drop trigger if exists lp_ficha_cambia on public.lp_ficha;
create trigger lp_ficha_cambia before insert or update on public.lp_ficha for each row execute function lp_privado.lp_ficha_cambia();

-- --- RLS y privilegios: explícitos, no los que Supabase da por defecto ---------------------------------------------
alter table public.lp_ficha enable row level security;
revoke all on public.lp_ficha from anon, authenticated, lp_formulario, lp_publicador, lp_revisor;
drop policy if exists "miembro: ver" on public.lp_ficha;
drop policy if exists "miembro: crea" on public.lp_ficha;
drop policy if exists "miembro: cambia" on public.lp_ficha;
create policy "miembro: ver" on public.lp_ficha for select to authenticated using (lp_privado.lp_es_miembro(inquilino));
create policy "miembro: crea" on public.lp_ficha for insert to authenticated with check (lp_privado.lp_es_miembro(inquilino));
create policy "miembro: cambia" on public.lp_ficha for update to authenticated
  using (lp_privado.lp_es_miembro(inquilino)) with check (lp_privado.lp_es_miembro(inquilino));
grant select on public.lp_ficha to authenticated;
grant insert (inquilino, nunca_usa) on public.lp_ficha to authenticated;
grant update (nunca_usa) on public.lp_ficha to authenticated;

-- --- Lo que llama la app (SECURITY INVOKER: corre con el RLS de quien pregunta) -------------------------------------
create or replace function public.lp_lee_ficha(p_inquilino text)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('nuncaUsa', f.nunca_usa, 'autor', f.actualizada_por, 'cuando', f.actualizada_en)
  from public.lp_ficha f where f.inquilino = p_inquilino;
$$;

create or replace function public.lp_guarda_ficha(p_inquilino text, p_nunca_usa jsonb)
returns jsonb language plpgsql volatile set search_path = '' as $$
begin
  insert into public.lp_ficha (inquilino, nunca_usa) values (p_inquilino, p_nunca_usa)
    on conflict (inquilino) do update set nunca_usa = excluded.nunca_usa;
  return public.lp_lee_ficha(p_inquilino);
end $$;

do $$
declare f text;
begin
  foreach f in array array['lp_lee_ficha(text)', 'lp_guarda_ficha(text, jsonb)']
  loop
    execute format('revoke execute on function public.%s from public, anon, lp_formulario, lp_publicador, lp_revisor', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
