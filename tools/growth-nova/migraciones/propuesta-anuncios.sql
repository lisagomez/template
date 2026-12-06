-- El análisis de anuncios de Growth NOVA, por workspace (PRP-024). PROPUESTA SIN APLICAR: en el laboratorio corre en
-- PGlite, fuera del repo (GROWTH_NOVA_HOME/base).
--
-- Dos niveles: la agencia (el tenant) y el workspace (el cliente de esa agencia). Cada fila lleva los dos, y cada
-- política exige los dos: una agencia suele atender a competidores, así que filtrar solo por agencia sería una fuga.
-- Los dos valores los fija `enInquilino` del trío por transacción (`app.agencia`, `app.espacio`) a partir del token.
--
-- Dos roles sin bypass y sin DELETE (C7):
--   growth_nova_analisis, el agente A2A: lee lotes no borrados y agrega entregas. Nada más.
--   growth_nova_carga, el CLI del laboratorio: carga lotes, los vacía al borrar y deja constancia.
-- Borrar es vaciar con constancia, nunca DELETE: el registro de entregas y las constancias solo crecen. Tras vaciar,
-- el CLI corre como dueño VACUUM FULL y cambia de segmento el WAL, y busca el lote en cada archivo de la base.
--
-- Idempotente: se puede correr dos veces.

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'growth_nova_analisis') then
    create role growth_nova_analisis nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'growth_nova_carga') then
    create role growth_nova_carga nologin;
  end if;
end $$;

create table if not exists gn_lotes (
  agencia text not null check (agencia ~ '^[a-z0-9-]+$'),
  espacio text not null check (espacio ~ '^[a-z0-9-]+$'),
  lote text not null,                       -- id opaco: no se deriva del margen ni del nombre del cliente
  tipo text not null check (tipo in ('componentes', 'prueba_ab', 'conciliacion')),
  lectura jsonb not null,                   -- parámetros de lectura (acción, dimensión, control...), no datos
  filas text,                               -- lo que devuelve el lector, en JSON; null tras borrar
  registro text,                            -- {desde, hasta, ventas[{fecha, total, pedidos}]} en JSON; null tras borrar
  margen text,                              -- D-4, como texto exacto; null tras borrar
  base_margen text,
  llave bytea,                              -- 32 bytes al azar para el HMAC del margen; se destruye al borrar
  huella_export text not null,
  huella_registro text,
  huella_margen text,
  cargado_en timestamptz not null,
  cargado_por text not null,
  vence_en timestamptz not null,            -- D-3: sin valor por omisión
  borrado_en timestamptz,
  primary key (agencia, espacio, lote),
  constraint gn_lotes_borrado_vacio check (
    borrado_en is null or (filas is null and registro is null and margen is null and base_margen is null and llave is null)
  )
);

create table if not exists gn_entregas (    -- solo se agrega
  n bigint generated always as identity primary key,
  agencia text not null,
  espacio text not null,
  entrega text not null,
  skill text not null,
  lote text not null,
  huella_export text not null,
  huella_registro text,
  huella_margen text,
  version text not null,
  huella_codigo text not null,
  huella_glosario text not null,
  node text not null,
  semilla integer not null,
  muestras integer not null,
  huella_resultado text not null,
  cuando timestamptz not null
);
create index if not exists gn_entregas_lote on gn_entregas (agencia, espacio, lote, n);

create table if not exists gn_constancias ( -- conteos y huellas, sin contenido
  n bigint generated always as identity primary key,
  agencia text not null,
  espacio text not null,
  lote text not null,
  motivo text not null check (motivo in ('plazo', 'peticion')),
  huella_export text not null,
  huella_registro text,
  filas integer not null,
  testigos integer not null,                -- cuántos fragmentos del lote se buscaron en los archivos de la base
  hallados integer not null,                -- cuántos seguían ahí tras borrar: 0, o el borrado no se verificó
  persona text not null,
  en timestamptz not null
);

-- El contenido va como texto y sin comprimir, para que el borrado se pueda verificar buscándolo en los archivos de la
-- base: comprimido (TOAST) no aparece aunque esté, y en jsonb los números se guardan en binario. Medido el 2026-12-05.
alter table gn_lotes alter column filas set storage external;
alter table gn_lotes alter column registro set storage external;

alter table gn_lotes enable row level security;
alter table gn_lotes force row level security;
alter table gn_entregas enable row level security;
alter table gn_entregas force row level security;
alter table gn_constancias enable row level security;
alter table gn_constancias force row level security;

-- El agente lee solo los lotes vivos de su workspace.
drop policy if exists gn_lotes_analisis on gn_lotes;
create policy gn_lotes_analisis on gn_lotes for select to growth_nova_analisis
  using (agencia = current_setting('app.agencia', true) and espacio = current_setting('app.espacio', true) and borrado_en is null);

drop policy if exists gn_lotes_carga on gn_lotes;
create policy gn_lotes_carga on gn_lotes for all to growth_nova_carga
  using (agencia = current_setting('app.agencia', true) and espacio = current_setting('app.espacio', true))
  with check (agencia = current_setting('app.agencia', true) and espacio = current_setting('app.espacio', true));

drop policy if exists gn_entregas_analisis on gn_entregas;
create policy gn_entregas_analisis on gn_entregas for insert to growth_nova_analisis
  with check (agencia = current_setting('app.agencia', true) and espacio = current_setting('app.espacio', true));

drop policy if exists gn_entregas_carga on gn_entregas;
create policy gn_entregas_carga on gn_entregas for select to growth_nova_carga
  using (agencia = current_setting('app.agencia', true) and espacio = current_setting('app.espacio', true));

drop policy if exists gn_constancias_carga on gn_constancias;
create policy gn_constancias_carga on gn_constancias for all to growth_nova_carga
  using (agencia = current_setting('app.agencia', true) and espacio = current_setting('app.espacio', true))
  with check (agencia = current_setting('app.agencia', true) and espacio = current_setting('app.espacio', true));

-- Ningún rol tiene DELETE ni TRUNCATE. Una entrega no se edita; un lote solo se vacía.
grant select on gn_lotes to growth_nova_analisis;
grant insert on gn_entregas to growth_nova_analisis;
grant select, insert on gn_lotes to growth_nova_carga;
grant update (filas, registro, margen, base_margen, llave, borrado_en) on gn_lotes to growth_nova_carga;
grant select on gn_entregas to growth_nova_carga;
grant select, insert on gn_constancias to growth_nova_carga;
