-- Plano (spec 016, PRP-015) fase 2: comentarios por sección. Sobre `20261112100000_lp_plano_acceso.sql`.
--
-- Lo que la base garantiza, sin depender de la app:
--   · Un comentario lo ven y lo dejan los miembros del negocio de la landing: el laboratorio y el cliente (RF-27). Lo de
--     otro negocio no se ve. Ninguna política para `anon`.
--   · Es de una persona o de un agente, nunca de los dos. Si lo deja una persona, el autor y la hora los pone la base.
--     El agente (fase 8) entra por su propia API, no por aquí.
--   · Su texto, su sección y su versión no se cambian. Lo único que se hace después es cerrarlo, y **solo lo cierra una
--     persona** (RF-28): sin `auth.uid()` se rechaza. Quién y cuándo los pone la base, y cerrado no se reabre.
--   · Se deja sobre una versión que existe de esa landing, con 1 a 2000 caracteres.
--   · C7: ninguna superficie usa service_role.
--
-- Idempotente y no destructiva: se aplica a mano y sin historial, así que repetirla es inocuo.

create table if not exists public.lp_comentario (
  id uuid primary key default gen_random_uuid(),
  landing uuid not null,
  numero int not null check (numero >= 1),
  bloque int check (bloque is null or bloque between 0 and 99),
  seccion text check (seccion is null or char_length(seccion) <= 80),
  texto text not null check (char_length(trim(texto)) between 1 and 2000),
  autor uuid references auth.users (id),
  agente uuid,
  creado_en timestamptz not null default now(),
  cerrado_por uuid references auth.users (id),
  cerrado_en timestamptz,
  foreign key (landing, numero) references public.lp_version (landing, numero) on delete cascade,
  constraint lp_comentario_un_autor check ((autor is null) <> (agente is null)),
  constraint lp_comentario_cierre check ((cerrado_por is null) = (cerrado_en is null))
);
create index if not exists lp_comentario_landing on public.lp_comentario (landing, creado_en);

-- --- Disparadores: lo que no se deja a la app ----------------------------------------------------------------------
-- Una persona con sesión firma su comentario; nadie firma por otro.
create or replace function lp_privado.lp_comentario_nuevo()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null then
    new.autor := (select auth.uid());
    new.agente := null;
  end if;
  new.creado_en := now();
  new.cerrado_por := null;
  new.cerrado_en := null;
  return new;
end $$;

-- Lo único que cambia es el cierre, una vez, y lo hace una persona.
create or replace function lp_privado.lp_comentario_cierre()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (new.landing, new.numero, new.bloque, new.seccion, new.texto, new.autor, new.agente, new.creado_en)
      is distinct from (old.landing, old.numero, old.bloque, old.seccion, old.texto, old.autor, old.agente, old.creado_en) then
    raise exception 'un comentario no se edita: se deja otro' using errcode = '42501';
  end if;
  if old.cerrado_en is not null then
    raise exception 'ese comentario ya está cerrado' using errcode = 'LP409';
  end if;
  if (select auth.uid()) is null then
    raise exception 'cerrar un comentario lo hace una persona' using errcode = '42501';
  end if;
  new.cerrado_por := (select auth.uid());
  new.cerrado_en := now();
  return new;
end $$;

revoke execute on function lp_privado.lp_comentario_nuevo() from public, anon, authenticated;
revoke execute on function lp_privado.lp_comentario_cierre() from public, anon, authenticated;

drop trigger if exists lp_comentario_nuevo on public.lp_comentario;
create trigger lp_comentario_nuevo before insert on public.lp_comentario for each row execute function lp_privado.lp_comentario_nuevo();
drop trigger if exists lp_comentario_cierre on public.lp_comentario;
create trigger lp_comentario_cierre before update on public.lp_comentario for each row execute function lp_privado.lp_comentario_cierre();

-- --- RLS y privilegios: explícitos, no los que Supabase da por defecto ---------------------------------------------
alter table public.lp_comentario enable row level security;
revoke all on public.lp_comentario from anon, authenticated, lp_formulario, lp_publicador, lp_revisor;
drop policy if exists "miembro: ver" on public.lp_comentario;
drop policy if exists "miembro: comenta" on public.lp_comentario;
drop policy if exists "miembro: cierra" on public.lp_comentario;
create policy "miembro: ver" on public.lp_comentario for select to authenticated using (lp_privado.lp_puede_landing(landing));
create policy "miembro: comenta" on public.lp_comentario for insert to authenticated with check (lp_privado.lp_puede_landing(landing));
create policy "miembro: cierra" on public.lp_comentario for update to authenticated
  using (lp_privado.lp_puede_landing(landing)) with check (lp_privado.lp_puede_landing(landing));
grant select on public.lp_comentario to authenticated;
grant insert (landing, numero, bloque, seccion, texto) on public.lp_comentario to authenticated;
grant update (cerrado_en) on public.lp_comentario to authenticated;

-- --- Lo que llama la app (SECURITY INVOKER: corre con el RLS de quien pregunta) -------------------------------------
create or replace function public.lp_fila_comentario(c public.lp_comentario)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', c.id, 'landing', c.landing, 'numero', c.numero, 'bloque', c.bloque, 'seccion', c.seccion, 'texto', c.texto,
    'autor', c.autor, 'agente', c.agente, 'cuando', c.creado_en,
    'cerrado', case when c.cerrado_en is null then null else jsonb_build_object('por', c.cerrado_por, 'cuando', c.cerrado_en) end);
$$;

create or replace function public.lp_comentarios(p_inquilino text, p_landing uuid)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(public.lp_fila_comentario(c) order by c.creado_en, c.id), '[]'::jsonb)
  from public.lp_comentario c join public.lp_landing l on l.id = c.landing
  where c.landing = p_landing and l.inquilino = p_inquilino;
$$;

create or replace function public.lp_comenta(p_inquilino text, p_landing uuid, p_numero int, p_bloque int, p_seccion text, p_texto text)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare v_id uuid;
begin
  if not exists (select 1 from public.lp_landing l where l.id = p_landing and l.inquilino = p_inquilino) then
    raise exception 'la landing no existe' using errcode = 'LP404';
  end if;
  insert into public.lp_comentario (landing, numero, bloque, seccion, texto) values (p_landing, p_numero, p_bloque, p_seccion, trim(p_texto))
    returning id into v_id;
  return (select public.lp_fila_comentario(c) from public.lp_comentario c where c.id = v_id);
end $$;

-- Cerrar uno cerrado devuelve el mismo: cerrar es un hecho, no un contador.
create or replace function public.lp_cierra_comentario(p_inquilino text, p_landing uuid, p_comentario uuid)
returns jsonb language plpgsql volatile set search_path = '' as $$
begin
  if not exists (select 1 from public.lp_comentario c join public.lp_landing l on l.id = c.landing
      where c.id = p_comentario and c.landing = p_landing and l.inquilino = p_inquilino) then
    raise exception 'ese comentario no existe' using errcode = 'LP404';
  end if;
  update public.lp_comentario c set cerrado_en = now() where c.id = p_comentario and c.cerrado_en is null;
  return (select public.lp_fila_comentario(c) from public.lp_comentario c where c.id = p_comentario);
end $$;

do $$
declare f text;
begin
  foreach f in array array['lp_fila_comentario(public.lp_comentario)', 'lp_comentarios(text, uuid)', 'lp_comenta(text, uuid, int, int, text, text)',
    'lp_cierra_comentario(text, uuid, uuid)']
  loop
    execute format('revoke execute on function public.%s from public, anon, lp_formulario, lp_publicador, lp_revisor', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
