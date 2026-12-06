-- El análisis de anuncios de Growth NOVA, por workspace (PRP-024). PROPUESTA SIN APLICAR: en el laboratorio corre en
-- PGlite, fuera del repo (GROWTH_NOVA_HOME/base).
--
-- Dos niveles: la agencia (el tenant) y el workspace (el cliente de esa agencia). Cada fila lleva los dos, y cada
-- política exige los dos: una agencia suele atender a competidores, así que filtrar solo por agencia sería una fuga.
-- Los dos valores los fija `enInquilino` del trío por transacción (`app.agencia`, `app.espacio`) a partir del token.
--
-- Dos roles sin bypass y sin DELETE (C7):
--   growth_nova_analisis, el agente A2A: lee lotes no borrados y agrega entregas. Nada más.
--   growth_nova_carga, el CLI del laboratorio: carga lotes, los vacía al borrar, alarga su plazo con una prórroga y
--   deja constancia de las dos cosas.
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

create table if not exists gn_prorrogas (   -- solo se agrega: quién alargó el plazo de un lote y con qué petición
  n bigint generated always as identity primary key,
  agencia text not null,
  espacio text not null,
  lote text not null,
  vence_antes timestamptz not null,
  vence_despues timestamptz not null,
  huella_peticion text not null,            -- sha256 de la petición escrita del cliente, tal como llegó; nunca su texto
  persona text not null,
  confirmada_por text not null,
  en timestamptz not null,
  constraint gn_prorrogas_alarga check (vence_despues > vence_antes)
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
alter table gn_prorrogas enable row level security;
alter table gn_prorrogas force row level security;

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

drop policy if exists gn_prorrogas_carga on gn_prorrogas;
create policy gn_prorrogas_carga on gn_prorrogas for all to growth_nova_carga
  using (agencia = current_setting('app.agencia', true) and espacio = current_setting('app.espacio', true))
  with check (agencia = current_setting('app.agencia', true) and espacio = current_setting('app.espacio', true));

-- El plazo solo cambia con su prórroga: en la misma transacción tiene que estar la fila que dice de qué fecha a qué
-- fecha, y un lote borrado ya no se prorroga. Corre también para el dueño: nadie alarga un plazo sin constancia.
create or replace function gn_plazo_con_prorroga() returns trigger language plpgsql as $$
begin
  if old.borrado_en is not null then
    raise exception 'el lote % ya se borró: no se prorroga', old.lote;
  end if;
  if not exists (select 1 from gn_prorrogas p where p.agencia = old.agencia and p.espacio = old.espacio and p.lote = old.lote
                 and p.vence_antes = old.vence_en and p.vence_despues = new.vence_en) then
    raise exception 'el plazo del lote % solo cambia con su prórroga', old.lote;
  end if;
  -- La fecha es la que registra la prórroga, no el reloj de la base: así una prueba con su propio reloj no caduca.
  if not exists (select 1 from gn_prorrogas p where p.agencia = old.agencia and p.espacio = old.espacio and p.lote = old.lote
                 and p.vence_antes = old.vence_en and p.vence_despues = new.vence_en and p.en < old.vence_en) then
    raise exception 'el lote % venció antes de su prórroga: se borra, no se prorroga', old.lote;
  end if;
  return new;
end $$;
-- Un lote borrado no vuelve, y su contenido solo se vacía: ni `borrado_en` vuelve a null ni se reescriben las filas,
-- el registro, el margen o la llave. Corre también para el rol de carga, que es el que puede escribirlas.
create or replace function gn_lote_solo_se_vacia() returns trigger language plpgsql as $$
begin
  if old.borrado_en is not null and new.borrado_en is distinct from old.borrado_en then
    raise exception 'el lote % ya se borró: no vuelve', old.lote;
  end if;
  if (new.filas is not null and new.filas is distinct from old.filas)
     or (new.registro is not null and new.registro is distinct from old.registro)
     or (new.margen is not null and new.margen is distinct from old.margen)
     or (new.base_margen is not null and new.base_margen is distinct from old.base_margen)
     or (new.llave is not null and new.llave is distinct from old.llave) then
    raise exception 'el contenido del lote % solo se vacía', old.lote;
  end if;
  return new;
end $$;
drop trigger if exists gn_lotes_solo_se_vacia on gn_lotes;
create trigger gn_lotes_solo_se_vacia before update on gn_lotes for each row execute function gn_lote_solo_se_vacia();

drop trigger if exists gn_lotes_plazo on gn_lotes;
create trigger gn_lotes_plazo before update of vence_en on gn_lotes for each row
  when (new.vence_en is distinct from old.vence_en) execute function gn_plazo_con_prorroga();

-- Ningún rol tiene DELETE ni TRUNCATE. Una entrega no se edita; un lote solo se vacía.
grant select on gn_lotes to growth_nova_analisis;
grant insert on gn_entregas to growth_nova_analisis;
grant select, insert on gn_lotes to growth_nova_carga;
grant update (filas, registro, margen, base_margen, llave, borrado_en, vence_en) on gn_lotes to growth_nova_carga;
grant select on gn_entregas to growth_nova_carga;
grant select, insert on gn_constancias to growth_nova_carga;
grant select, insert on gn_prorrogas to growth_nova_carga;
