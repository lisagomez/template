-- 01-bitacora.sql: la bitácora del grafo. La aplica migra.py como el superusuario con `set role grafo_bitacora`,
-- así que su DUEÑO es grafo_bitacora, un rol sin login: nadie que se conecte (ni grafo_migrador, que siembra el
-- conocimiento) puede desactivar el disparador, quitar la RLS ni borrar la tabla. Solo el superusuario del contenedor.
--
-- De solo añadir y separada por vertical, y eso lo impone la base, no el código:
--   grafo_negocio y grafo_clientes añaden y leen SUS evaluaciones; ninguna ve las de la otra;
--   nadie actualiza, borra ni vacía (el disparador choca hasta con el superusuario).
-- Idempotente: se puede aplicar dos veces.

create schema if not exists bitacora;

-- --- bitácora ----------------------------------------------------------------------------------------------

create or replace function bitacora.vertical_actual() returns text
language sql stable
as $$
  select case current_user
    when 'grafo_negocio' then 'negocio'
    when 'grafo_clientes' then 'clientes'
  end
$$;

create table if not exists bitacora.evaluaciones (
  id uuid primary key default gen_random_uuid(),
  creada timestamptz not null default now(),
  vertical text not null default bitacora.vertical_actual() check (vertical in ('negocio', 'clientes')),
  -- La identidad del conocimiento con que se calculó (como la revisión del bundle en OPA): reproducir la exige.
  identidad text not null,
  -- La pregunta, ya pasada por el único punto de enmascarado (servicio/bitacora.py).
  pregunta jsonb not null,
  -- La fecha de la consulta: con ella se juzgó un hecho sin fecha, y con ella se reproduce.
  hoy date not null,
  -- La respuesta PUBLICADA: sin la fuente de los dominios de cita interna.
  respuesta jsonb not null
);

create index if not exists evaluaciones_creada on bitacora.evaluaciones (creada desc);

create or replace function bitacora.solo_anadir() returns trigger
language plpgsql
as $$
begin
  raise exception 'la bitácora es de solo añadir: % no se permite', tg_op
    using errcode = 'insufficient_privilege';
end
$$;

drop trigger if exists solo_anadir on bitacora.evaluaciones;
create trigger solo_anadir before update or delete on bitacora.evaluaciones
  for each row execute function bitacora.solo_anadir();
drop trigger if exists sin_truncate on bitacora.evaluaciones;
create trigger sin_truncate before truncate on bitacora.evaluaciones
  for each statement execute function bitacora.solo_anadir();

alter table bitacora.evaluaciones enable row level security;
alter table bitacora.evaluaciones force row level security;

drop policy if exists por_vertical on bitacora.evaluaciones;
create policy por_vertical on bitacora.evaluaciones
  using (vertical = bitacora.vertical_actual())
  with check (vertical = bitacora.vertical_actual());

-- --- permisos: lo justo y nada más -------------------------------------------------------------------------

revoke all on schema bitacora from public;
revoke all on all tables in schema bitacora from public;
grant usage on schema bitacora to grafo_negocio, grafo_clientes;
grant select, insert on bitacora.evaluaciones to grafo_negocio, grafo_clientes;
grant execute on function bitacora.vertical_actual() to grafo_negocio, grafo_clientes;
