-- Plano (spec 016, PRP-015) fase 9: la prueba del laboratorio (RF-68). Sobre `20261114100000_lp_plano_agentes.sql` y la
-- publicación de `20261110200000_lp_publicacion.sql`.
--
-- La regla firmada por el laboratorio el 2026-11-10 («se prueba primero en el laboratorio»), dicha en la base:
--   · Una persona del laboratorio, miembro del negocio, abre la versión aprobada en su vista de laboratorio y deja
--     constancia de que la probó, atada a esa versión y a la huella que se aprobó. Quién y cuándo los pone la base.
--   · Solo sobre una versión con una aprobación de esa huella. No se cambia ni se borra.
--   · Sin una prueba de la huella exacta, el publicador no registra la publicación: `lp_exige_publicable` la pide,
--     además de todo lo que ya pedía (dominio del negocio y verificado, landing del negocio, aprobación de esa huella,
--     dirección canónica de ese dominio).
--   · C7: ninguna superficie usa service_role.
--
-- Idempotente y no destructiva: se aplica a mano y sin historial, así que repetirla es inocuo.

-- --- Tabla ----------------------------------------------------------------------------------------------------------
create table if not exists public.lp_prueba_laboratorio (
  inquilino text not null references public.lp_inquilino (slug),
  landing uuid not null references public.lp_landing (id) on delete cascade,
  version int not null check (version >= 1),
  huella text not null check (huella ~ '^[0-9a-f]{64}$'),
  probada_por uuid references auth.users (id),
  probada_en timestamptz not null default now(),
  primary key (landing, version)
);

-- --- Disparador: lo que no se deja a la app ------------------------------------------------------------------------
create or replace function lp_privado.lp_prueba_nueva()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null or not lp_privado.lp_es_miembro(new.inquilino) then
    raise exception 'la prueba del laboratorio la deja una persona del negocio' using errcode = '42501';
  end if;
  if not lp_privado.lp_es_laboratorio() then
    raise exception 'la prueba del laboratorio la hace una persona del laboratorio' using errcode = '42501';
  end if;
  if not exists (select 1 from public.lp_landing l where l.id = new.landing and l.inquilino = new.inquilino) then
    raise exception 'la landing no existe en este negocio' using errcode = 'LP404';
  end if;
  if not exists (select 1 from public.lp_aprobacion a where a.landing = new.landing and a.version = new.version and a.huella = new.huella) then
    raise exception 'esa versión no tiene una aprobación con esa huella' using errcode = '23514';
  end if;
  new.probada_por := v_uid;
  new.probada_en := now();
  return new;
end $$;

drop trigger if exists lp_prueba_nueva on public.lp_prueba_laboratorio;
create trigger lp_prueba_nueva before insert on public.lp_prueba_laboratorio for each row execute function lp_privado.lp_prueba_nueva();

-- --- RLS y privilegios: explícitos, no los que Supabase da por defecto ---------------------------------------------
alter table public.lp_prueba_laboratorio enable row level security;
revoke all on public.lp_prueba_laboratorio from anon, authenticated, lp_formulario, lp_publicador, lp_revisor, lp_medios, lp_agente;

drop policy if exists "miembro: ver" on public.lp_prueba_laboratorio;
drop policy if exists "miembro: deja" on public.lp_prueba_laboratorio;
create policy "miembro: ver" on public.lp_prueba_laboratorio for select to authenticated using (lp_privado.lp_es_miembro(inquilino));
create policy "miembro: deja" on public.lp_prueba_laboratorio for insert to authenticated with check (lp_privado.lp_es_miembro(inquilino));

grant select on public.lp_prueba_laboratorio to authenticated;
grant insert (inquilino, landing, version, huella) on public.lp_prueba_laboratorio to authenticated;

-- --- La publicación la exige -----------------------------------------------------------------------------------------
-- La de la publicación (fase 9 del PRP-014), con la prueba del laboratorio al final.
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
  if not exists (select 1 from public.lp_prueba_laboratorio t where t.landing = p_landing and t.version = p_version and t.huella = p_huella) then
    raise exception 'esa versión no se probó en el laboratorio con esa huella' using errcode = 'LP403', detail = 'sin-prueba';
  end if;
end $$;
revoke execute on function lp_privado.lp_exige_publicable(text, text, uuid, int, text) from public, anon, authenticated, lp_formulario, lp_publicador;

-- --- Lo que llama la app (SECURITY INVOKER: corre con el RLS de quien pregunta) -------------------------------------
create or replace function public.lp_pruebas_laboratorio(p_inquilino text, p_landing uuid)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('landing', t.landing, 'version', t.version, 'huella', t.huella, 'por', t.probada_por, 'cuando', t.probada_en)
    order by t.version), '[]'::jsonb)
  from public.lp_prueba_laboratorio t where t.inquilino = p_inquilino and t.landing = p_landing;
$$;

-- Repetirla devuelve la primera; con otra huella para la misma versión, no.
create or replace function public.lp_registra_prueba(p_inquilino text, p_landing uuid, p_version int, p_huella text)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare v public.lp_prueba_laboratorio;
begin
  select * into v from public.lp_prueba_laboratorio t where t.inquilino = p_inquilino and t.landing = p_landing and t.version = p_version;
  if found and v.huella <> p_huella then
    raise exception 'esa versión ya se probó con otra huella' using errcode = '23514';
  end if;
  if not found then
    insert into public.lp_prueba_laboratorio (inquilino, landing, version, huella) values (p_inquilino, p_landing, p_version, p_huella);
    select * into v from public.lp_prueba_laboratorio t where t.landing = p_landing and t.version = p_version;
  end if;
  return jsonb_build_object('landing', v.landing, 'version', v.version, 'huella', v.huella, 'por', v.probada_por, 'cuando', v.probada_en);
end $$;

do $$
declare f text;
begin
  foreach f in array array['lp_pruebas_laboratorio(text, uuid)', 'lp_registra_prueba(text, uuid, int, text)']
  loop
    execute format('revoke execute on function public.%s from public, anon, lp_formulario, lp_publicador, lp_revisor, lp_medios, lp_agente', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
