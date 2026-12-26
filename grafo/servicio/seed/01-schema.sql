-- 01-schema.sql: el conocimiento del grafo en un Postgres propio. Lo aplica grafo_migrador, su dueño.
--
-- La bitácora vive aparte (01-bitacora.sql), con otro dueño: en Hermes compartían base y resembrar era recrear el
-- volumen. Aquí el conocimiento se resiembra con 02-seed.sql en una transacción, sin borrar reglas.
--
-- Los roles (con sus contraseñas) los crea migra.py antes de esto. Ninguno de los que usa el servicio es dueño de una
-- tabla ni tiene BYPASSRLS (control C7):
--   grafo_servicio   lee el conocimiento; no ve la bitácora.
-- Idempotente: se puede aplicar dos veces.

create schema if not exists conocimiento;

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

-- --- permisos: lo justo y nada más -------------------------------------------------------------------------

revoke all on schema conocimiento from public;
revoke all on all tables in schema conocimiento from public;

grant usage on schema conocimiento to grafo_servicio;
grant select on all tables in schema conocimiento to grafo_servicio;
