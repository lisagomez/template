-- 01-schema.sql: el esquema del grafo en un Postgres propio. Lo aplica el rol grafo_migrador, dueño de todo.
--
-- Dos esquemas que no se mezclan (en Hermes vivían en la misma base y resembrar era recrear el volumen):
--   conocimiento  lo que se siembra del pin; se resiembra con 02-seed.sql en una transacción, sin borrar nada.
--   bitacora      las evaluaciones: de solo añadir y separadas por vertical, y eso lo impone la base, no el código.
--
-- Los roles (con sus contraseñas) los crea migra.py antes de esto; aquí solo se les da permiso:
--   grafo_servicio   lee el conocimiento; no ve la bitácora.
--   grafo_negocio    añade y lee SUS evaluaciones; no ve las de clientes.
--   grafo_clientes   añade y lee SUS evaluaciones; no ve las de negocio.
-- Ninguno es dueño de una tabla ni tiene BYPASSRLS (control C7).
-- Idempotente: se puede aplicar dos veces.

create schema if not exists conocimiento;
create schema if not exists bitacora;

-- --- conocimiento ------------------------------------------------------------------------------------------
-- `orden` es la posición en el recorte: el motor arma fuentes, checklist y banderas en ese orden, y la paridad
-- con el motor TS exige el mismo.

create table if not exists conocimiento.paquete (
  unico boolean primary key default true check (unico),
  version text not null,
  procedencia text not null,
  source_version text not null
);

create table if not exists conocimiento.jurisdicciones (
  codigo text primary key,
  nombre text not null,
  orden integer not null
);

create table if not exists conocimiento.dimensiones (
  codigo text primary key,
  nombre text not null,
  vocabulario text[] not null check (cardinality(vocabulario) > 0),
  frases jsonb,
  orden integer not null
);

create table if not exists conocimiento.categorias (
  clave text primary key,
  nombre text not null,
  descripcion text,
  keywords text[] not null check (cardinality(keywords) > 0),
  exclusiones text[] not null default '{}',
  orden integer not null
);

create table if not exists conocimiento.dominios (
  clave text primary key,
  nombre text not null,
  jurisdiccion text not null references conocimiento.jurisdicciones (codigo),
  dimension text not null references conocimiento.dimensiones (codigo),
  cita text not null check (cita in ('publica', 'interna')),
  corte date not null,
  procedencia text not null,
  categorias text[] not null check (cardinality(categorias) > 0),
  orden integer not null
);

create table if not exists conocimiento.reglas (
  clave text primary key,
  jurisdiccion text not null references conocimiento.jurisdicciones (codigo),
  dimension text not null references conocimiento.dimensiones (codigo),
  titulo text not null,
  texto_resumen text not null,
  fuente_cita text not null check (fuente_cita <> ''),
  fuente_url text not null check (fuente_url ~ '^https?://'),
  source_version text not null,
  vigente_desde date not null,
  vigente_hasta date check (vigente_hasta is null or vigente_hasta >= vigente_desde),
  reemplaza text,
  orden integer not null
);

create table if not exists conocimiento.impactos (
  regla text not null references conocimiento.reglas (clave) on delete cascade,
  posicion integer not null,
  categoria text references conocimiento.categorias (clave),
  regimen text not null,
  veredicto_base text,
  tope_monto double precision check (tope_monto is null or tope_monto >= 0),
  tope_pct double precision check (tope_pct is null or tope_pct between 0 and 100),
  requisitos jsonb not null default '[]',
  banderas jsonb not null default '[]',
  parametros jsonb not null default '{}',
  primary key (regla, posicion)
);

create index if not exists impactos_categoria on conocimiento.impactos (categoria, regimen);
create index if not exists reglas_ambito on conocimiento.reglas (jurisdiccion, dimension, vigente_desde, vigente_hasta);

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

revoke all on schema conocimiento, bitacora from public;
revoke all on all tables in schema conocimiento from public;
revoke all on all tables in schema bitacora from public;

grant usage on schema conocimiento to grafo_servicio;
grant select on all tables in schema conocimiento to grafo_servicio;

grant usage on schema bitacora to grafo_negocio, grafo_clientes;
grant select, insert on bitacora.evaluaciones to grafo_negocio, grafo_clientes;
grant execute on function bitacora.vertical_actual() to grafo_negocio, grafo_clientes;
