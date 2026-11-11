-- PRP-014 fase 5: la aprobación desde el editor. Una persona aprueba la huella exacta del paquete de una versión,
-- después de que el Supervisor la aprobara. Editar crea otra versión: la aprobación de la anterior deja de estar vigente.
--
-- Lo que la base garantiza, sin depender de la app:
--   · Solo un miembro del negocio ve y aprueba (RLS por membresía). Ninguna política para `anon`.
--   · Solo se aprueba la versión actual de la landing: aprobar una vieja se rechaza con LP409 y el número en `detail`.
--   · Una aprobación por versión, y no se reescribe ni se borra: es constancia de quién aprobó qué.
--   · Quién y cuándo los pone la base. La huella es un SHA-256 en hexadecimal.
--   · C7: ninguna superficie usa service_role.
--
-- Lo que la base NO puede garantizar: que el Supervisor aprobó esa huella (el Supervisor no corre aquí). Eso lo exige
-- quien aprueba (la galería, que juzgó esa versión) y lo vuelve a exigir la publicación, que juzga el paquete exacto antes
-- de subirlo (fase 9).
--
-- Idempotente y no destructiva: se aplica a mano y sin historial, así que repetirla es inocuo.

create table if not exists public.lp_aprobacion (
  landing uuid not null references public.lp_landing (id) on delete cascade,
  version int not null check (version >= 1),
  huella text not null check (huella ~ '^[0-9a-f]{64}$'),
  reglas_huella text check (reglas_huella is null or char_length(reglas_huella) <= 200),
  gates int not null check (gates between 1 and 200),
  aprobada_por uuid references auth.users (id),
  aprobada_en timestamptz not null default now(),
  primary key (landing, version)
);

-- Solo la versión actual, sobre la landing bloqueada: una edición que entra a la vez gana o pierde entera.
create or replace function lp_privado.lp_aprobacion_nueva()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_actual int;
begin
  select l.version_actual into v_actual from public.lp_landing l where l.id = new.landing for update;
  if v_actual is null then
    raise exception 'la landing no existe' using errcode = 'LP404';
  end if;
  if new.version <> v_actual then
    raise exception 'solo se aprueba la versión actual: pediste la %, ya va en la %', new.version, v_actual using errcode = 'LP409', detail = v_actual::text;
  end if;
  new.aprobada_por := (select auth.uid());
  new.aprobada_en := now();
  return new;
end $$;
revoke execute on function lp_privado.lp_aprobacion_nueva() from public, anon, authenticated;

drop trigger if exists lp_aprobacion_nueva on public.lp_aprobacion;
create trigger lp_aprobacion_nueva before insert on public.lp_aprobacion for each row execute function lp_privado.lp_aprobacion_nueva();

alter table public.lp_aprobacion enable row level security;
revoke all on public.lp_aprobacion from anon, authenticated;
drop policy if exists "miembro: ver" on public.lp_aprobacion;
drop policy if exists "miembro: crea" on public.lp_aprobacion;
create policy "miembro: ver" on public.lp_aprobacion for select to authenticated using (lp_privado.lp_puede_landing(landing));
create policy "miembro: crea" on public.lp_aprobacion for insert to authenticated with check (lp_privado.lp_puede_landing(landing));
grant select on public.lp_aprobacion to authenticated;
grant insert (landing, version, huella, reglas_huella, gates) on public.lp_aprobacion to authenticated;

-- --- Lo que llama la app (SECURITY INVOKER: corre con el RLS de quien pregunta) -------------------------------------
create or replace function public.lp_fila_aprobacion(a public.lp_aprobacion)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('landing', a.landing, 'version', a.version, 'huella', a.huella, 'reglasHuella', a.reglas_huella,
    'gates', a.gates, 'autor', a.aprobada_por, 'cuando', a.aprobada_en);
$$;

create or replace function public.lp_aprobaciones(p_inquilino text, p_landing uuid)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(public.lp_fila_aprobacion(a) order by a.version), '[]'::jsonb)
  from public.lp_aprobacion a join public.lp_landing l on l.id = a.landing
  where a.landing = p_landing and l.inquilino = p_inquilino;
$$;

-- Aprobar dos veces la misma versión devuelve la que ya estaba: aprobar es un hecho, no un contador.
create or replace function public.lp_aprueba(p_inquilino text, p_landing uuid, p_version int, p_huella text, p_reglas_huella text, p_gates int)
returns jsonb language plpgsql volatile set search_path = '' as $$
begin
  if not exists (select 1 from public.lp_landing l where l.id = p_landing and l.inquilino = p_inquilino) then
    raise exception 'la landing no existe' using errcode = 'LP404';
  end if;
  if not exists (select 1 from public.lp_aprobacion a where a.landing = p_landing and a.version = p_version) then
    insert into public.lp_aprobacion (landing, version, huella, reglas_huella, gates) values (p_landing, p_version, p_huella, p_reglas_huella, p_gates);
  end if;
  return (select public.lp_fila_aprobacion(a) from public.lp_aprobacion a where a.landing = p_landing and a.version = p_version);
end $$;

do $$
declare f text;
begin
  foreach f in array array['lp_fila_aprobacion(public.lp_aprobacion)', 'lp_aprobaciones(text, uuid)', 'lp_aprueba(text, uuid, int, text, text, int)']
  loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
