-- PRP-014 fase 4: la biblioteca de bloques de cada negocio («guardar como bloque»). Una sección guardada se reusa en
-- otra landing del mismo negocio; al insertarla, el editor la revisa entera contra la página de destino.
--
-- Lo que la base garantiza, sin depender de la app:
--   · Solo un miembro del negocio ve y guarda sus bloques (RLS por membresía, la de 20261109100000_lp_landings.sql).
--     Ninguna política para `anon`.
--   · Solo se guardan los tipos que van a la biblioteca (casos, objeciones, respaldo, oferta, libre), con nombre y
--     con tope de tamaño. La forma completa la valida la app con Zod, de ida y de vuelta.
--   · El autor y la hora los pone la base. Un bloque guardado no se reescribe; borrarlo entra cuando haga falta.
--   · C7: ninguna superficie usa service_role.
--
-- Idempotente y no destructiva: se aplica a mano y sin historial, así que repetirla es inocuo.

create table if not exists public.lp_bloque_guardado (
  id uuid primary key default gen_random_uuid(),
  inquilino text not null references public.lp_inquilino (slug) on delete cascade,
  nombre text not null check (char_length(trim(nombre)) between 1 and 80),
  bloque jsonb not null check (
    jsonb_typeof(bloque) = 'object'
    and bloque ->> 'tipo' in ('casos', 'objeciones', 'respaldo', 'oferta', 'libre')
    and octet_length(bloque::text) <= 65536
  ),
  autor uuid references auth.users (id),
  creado_en timestamptz not null default now()
);
create index if not exists lp_bloque_guardado_inquilino on public.lp_bloque_guardado (inquilino, creado_en);

create or replace function lp_privado.lp_bloque_nuevo()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.autor := (select auth.uid());
  new.creado_en := now();
  return new;
end $$;
revoke execute on function lp_privado.lp_bloque_nuevo() from public, anon, authenticated;

drop trigger if exists lp_bloque_nuevo on public.lp_bloque_guardado;
create trigger lp_bloque_nuevo before insert on public.lp_bloque_guardado for each row execute function lp_privado.lp_bloque_nuevo();

alter table public.lp_bloque_guardado enable row level security;
revoke all on public.lp_bloque_guardado from anon, authenticated;
drop policy if exists "miembro: ver" on public.lp_bloque_guardado;
drop policy if exists "miembro: crea" on public.lp_bloque_guardado;
create policy "miembro: ver" on public.lp_bloque_guardado for select to authenticated using (lp_privado.lp_es_miembro(inquilino));
create policy "miembro: crea" on public.lp_bloque_guardado for insert to authenticated with check (lp_privado.lp_es_miembro(inquilino));
grant select on public.lp_bloque_guardado to authenticated;
grant insert (inquilino, nombre, bloque) on public.lp_bloque_guardado to authenticated;

-- --- Lo que llama la app (SECURITY INVOKER: corre con el RLS de quien pregunta) -------------------------------------
create or replace function public.lp_fila_bloque(b public.lp_bloque_guardado)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', b.id, 'inquilino', b.inquilino, 'nombre', b.nombre, 'bloque', b.bloque, 'autor', b.autor, 'creado', b.creado_en);
$$;

create or replace function public.lp_bloques(p_inquilino text)
returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_agg(public.lp_fila_bloque(b) order by b.creado_en, b.id), '[]'::jsonb)
  from public.lp_bloque_guardado b where b.inquilino = p_inquilino;
$$;

create or replace function public.lp_guarda_bloque(p_inquilino text, p_nombre text, p_bloque jsonb)
returns jsonb language plpgsql volatile set search_path = '' as $$
declare v_id uuid;
begin
  insert into public.lp_bloque_guardado (inquilino, nombre, bloque) values (p_inquilino, p_nombre, p_bloque) returning id into v_id;
  return (select public.lp_fila_bloque(b) from public.lp_bloque_guardado b where b.id = v_id);
end $$;

do $$
declare f text;
begin
  foreach f in array array['lp_fila_bloque(public.lp_bloque_guardado)', 'lp_bloques(text)', 'lp_guarda_bloque(text, text, jsonb)']
  loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
