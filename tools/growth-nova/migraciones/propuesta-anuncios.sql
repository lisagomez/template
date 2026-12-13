-- El análisis de anuncios de Growth NOVA, por workspace (PRP-024), y el cerebro de propuestas (PRP-025, fase 4).
-- PROPUESTA SIN APLICAR: en el laboratorio corre en PGlite, fuera del repo (GROWTH_NOVA_HOME/base).
--
-- Dos niveles: la agencia (el tenant) y el workspace (el cliente de esa agencia). Cada fila lleva los dos, y cada
-- política exige los dos: una agencia suele atender a competidores, así que filtrar solo por agencia sería una fuga.
-- Los dos valores los fija `enInquilino` del trío por transacción (`app.agencia`, `app.espacio`) a partir del token.
--
-- Dos roles sin bypass y sin DELETE (C7):
--   growth_nova_analisis, el agente A2A: lee lotes no borrados, decisiones y órdenes vivas, y agrega entregas. Nada más:
--   no escribe una decisión ni una orden (el agente no decide).
--   growth_nova_carga, el CLI del laboratorio: carga lotes, los vacía al borrar, alarga su plazo con una prórroga y
--   deja constancia de las dos cosas; anota las decisiones de la clínica y escribe y vacía las órdenes.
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
  tipo text not null,                       -- ver gn_lotes_tipo_check, abajo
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

-- Los tres tipos del análisis y los tres que solo lee el cerebro de propuestas (PRP-025): el export semanal por anuncio,
-- la clínica (contactos por día, registro y margen, con sus etapas) y el embudo por semana y campaña. Va aparte para que
-- una base de la versión anterior lo tome al volver a correr la migración.
alter table gn_lotes drop constraint if exists gn_lotes_tipo_check;
alter table gn_lotes add constraint gn_lotes_tipo_check
  check (tipo in ('componentes', 'prueba_ab', 'conciliacion', 'semanas', 'clinica', 'embudo'));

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

-- D-3 de la AISIA de datos reales (decidida el 2026-12-12): un lote vive como mucho 90 días desde su carga, prórrogas
-- incluidas. En horas, no en días, para que un cambio de horario no mueva el tope. NOT VALID: vale para toda fila que se
-- escriba desde ahora, sin revisar las de antes; y un lote se puede borrar siempre, aunque venga de antes del tope.
alter table gn_lotes drop constraint if exists gn_lotes_plazo_maximo;
alter table gn_lotes add constraint gn_lotes_plazo_maximo
  check (borrado_en is not null or vence_en <= cargado_en + interval '2160 hours') not valid;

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

-- ─── PRP-025, fase 4: el cerebro de propuestas ───────────────────────────────────────────────────────────────────────
--
-- Las propuestas no se guardan: se derivan de los lotes, las órdenes abiertas y el catálogo. La entrega de propuestas
-- queda en gn_entregas como las otras, con tres columnas más (nulas en las tres skills del análisis):
--   huella_catalogo, la del catálogo con que se propuso (otro catálogo da «no coincide» al verificar);
--   lotes, los lotes que leyó, con sus huellas ([{lote, tipo, huellaExport, huellaRegistro, huellaMargen}]); `lote` es
--   el del export semanal por anuncio, sin el cual no hay propuestas;
--   ordenes, los ids de las órdenes abiertas que leyó (lo que ya se sigue no se vuelve a proponer).
alter table gn_entregas add column if not exists huella_catalogo text;
alter table gn_entregas add column if not exists lotes jsonb;
alter table gn_entregas add column if not exists ordenes jsonb;
-- El lunes de la última semana del export semanal de una entrega de propuestas: «la última entrega» es la de la semana
-- más reciente, no la última anotada (PRP-025, fase 8, hallazgo H2 del revisor). Null en las del análisis.
alter table gn_entregas add column if not exists semana text;
alter table gn_entregas drop constraint if exists gn_entregas_propuestas;
alter table gn_entregas add constraint gn_entregas_propuestas check (
  (huella_catalogo is null and lotes is null and ordenes is null)
  or (huella_catalogo is not null and jsonb_typeof(lotes) = 'array' and jsonb_typeof(ordenes) = 'array')
);
create index if not exists gn_entregas_lotes on gn_entregas using gin (lotes jsonb_path_ops);

-- Las decisiones de la clínica: solo se agregan. Huellas y códigos, sin contenido: el escrito del cliente se queda donde
-- el laboratorio lo recibió, y aquí va su huella.
create table if not exists gn_decisiones (
  n bigint generated always as identity primary key,
  agencia text not null check (agencia ~ '^[a-z0-9-]+$'),
  espacio text not null check (espacio ~ '^[a-z0-9-]+$'),
  propuesta text not null check (propuesta ~ '^sha256:[0-9a-f]{64}$'),
  entrega text not null,                    -- la entrega de propuestas de donde salió
  tipo text not null,                       -- tipo del catálogo
  accion text not null check (accion in ('aprueba', 'rechaza', 'anula')),
  motivo text check (motivo ~ '^[a-z_]+$'), -- de una lista cerrada (la fija el CLI); obligatorio al rechazar o anular
  huella_escrito text not null check (huella_escrito ~ '^sha256:[0-9a-f]{64}$'),
  persona text not null,
  confirmada_por text not null,
  cuando timestamptz not null,
  constraint gn_decisiones_motivo check ((accion = 'aprueba') = (motivo is null))
);
-- Una sola aprobación o rechazo por propuesta, y una sola anulación.
create unique index if not exists gn_decisiones_una on gn_decisiones (agencia, espacio, propuesta) where accion in ('aprueba', 'rechaza');
create unique index if not exists gn_decisiones_anula on gn_decisiones (agencia, espacio, propuesta) where accion = 'anula';

-- La orden de una propuesta aprobada, en modo manual: vive y muere con el lote que la sostuvo.
create table if not exists gn_ordenes (
  agencia text not null check (agencia ~ '^[a-z0-9-]+$'),
  espacio text not null check (espacio ~ '^[a-z0-9-]+$'),
  orden text not null check (orden ~ '^O-[0-9a-f]{12}$'),
  propuesta text not null check (propuesta ~ '^sha256:[0-9a-f]{64}$'),
  lote text not null,                       -- el lote semanal que la sostuvo
  contenido text,                           -- la orden en JSON (objeto, de y para, regla); null tras borrar su lote
  huella_contenido text not null,
  emitida_en timestamptz not null,
  vence_en timestamptz not null,            -- la del lote que la sostuvo
  borrado_en timestamptz,
  primary key (agencia, espacio, orden),
  constraint gn_ordenes_borrada_vacia check (borrado_en is null or contenido is null)
);
create unique index if not exists gn_ordenes_propuesta on gn_ordenes (agencia, espacio, propuesta);
alter table gn_ordenes alter column contenido set storage external;

alter table gn_decisiones enable row level security;
alter table gn_decisiones force row level security;
alter table gn_ordenes enable row level security;
alter table gn_ordenes force row level security;

drop policy if exists gn_decisiones_analisis on gn_decisiones;
create policy gn_decisiones_analisis on gn_decisiones for select to growth_nova_analisis
  using (agencia = current_setting('app.agencia', true) and espacio = current_setting('app.espacio', true));
drop policy if exists gn_decisiones_carga on gn_decisiones;
create policy gn_decisiones_carga on gn_decisiones for all to growth_nova_carga
  using (agencia = current_setting('app.agencia', true) and espacio = current_setting('app.espacio', true))
  with check (agencia = current_setting('app.agencia', true) and espacio = current_setting('app.espacio', true));

drop policy if exists gn_ordenes_analisis on gn_ordenes;
create policy gn_ordenes_analisis on gn_ordenes for select to growth_nova_analisis
  using (agencia = current_setting('app.agencia', true) and espacio = current_setting('app.espacio', true) and borrado_en is null);
drop policy if exists gn_ordenes_carga on gn_ordenes;
create policy gn_ordenes_carga on gn_ordenes for all to growth_nova_carga
  using (agencia = current_setting('app.agencia', true) and espacio = current_setting('app.espacio', true))
  with check (agencia = current_setting('app.agencia', true) and espacio = current_setting('app.espacio', true));

-- Anular: solo una orden aprobada y vigente en el momento de anular. Corre también para el dueño.
create or replace function gn_decision_valida() returns trigger language plpgsql as $$
begin
  if new.accion = 'anula' and not exists (
    select 1 from gn_ordenes o where o.agencia = new.agencia and o.espacio = new.espacio and o.propuesta = new.propuesta
      and o.borrado_en is null and o.vence_en > new.cuando) then
    raise exception 'la propuesta % no tiene una orden vigente que anular', new.propuesta;
  end if;
  return new;
end $$;
drop trigger if exists gn_decisiones_valida on gn_decisiones;
create trigger gn_decisiones_valida before insert on gn_decisiones for each row execute function gn_decision_valida();

-- Una orden solo nace de una aprobación de su propuesta, en el mismo workspace.
create or replace function gn_orden_aprobada() returns trigger language plpgsql as $$
begin
  if not exists (select 1 from gn_decisiones d where d.agencia = new.agencia and d.espacio = new.espacio
                 and d.propuesta = new.propuesta and d.accion = 'aprueba') then
    raise exception 'la orden % no tiene la aprobación de su propuesta', new.orden;
  end if;
  return new;
end $$;
drop trigger if exists gn_ordenes_aprobada on gn_ordenes;
create trigger gn_ordenes_aprobada before insert on gn_ordenes for each row execute function gn_orden_aprobada();

-- El contenido de una orden solo se vacía, y una orden borrada no vuelve.
create or replace function gn_orden_solo_se_vacia() returns trigger language plpgsql as $$
begin
  if old.borrado_en is not null and new.borrado_en is distinct from old.borrado_en then
    raise exception 'la orden % ya se borró: no vuelve', old.orden;
  end if;
  if new.contenido is not null and new.contenido is distinct from old.contenido then
    raise exception 'el contenido de la orden % solo se vacía', old.orden;
  end if;
  return new;
end $$;
drop trigger if exists gn_ordenes_solo_se_vacia on gn_ordenes;
create trigger gn_ordenes_solo_se_vacia before update on gn_ordenes for each row execute function gn_orden_solo_se_vacia();

-- Ningún rol tiene DELETE ni TRUNCATE. El agente solo lee; el laboratorio anota, escribe y vacía.
grant select on gn_decisiones, gn_ordenes to growth_nova_analisis;
grant select, insert on gn_decisiones to growth_nova_carga;
grant select, insert on gn_ordenes to growth_nova_carga;
grant update (contenido, borrado_en) on gn_ordenes to growth_nova_carga;

-- ─── PRP-025, fase 5: decidir y borrar ───────────────────────────────────────────────────────────────────────────────
--
-- Borrar un lote vacía también las órdenes que salieron de él (las de una propuesta aprobada en una entrega que lo leyó),
-- y la constancia cuenta cuántas. Las decisiones quedan: huellas y códigos.
alter table gn_constancias add column if not exists ordenes integer not null default 0;

-- ─── PRP-026, fase 2: la conexión de solo lectura con Meta ──────────────────────────────────────────────────────────
--
-- Una conexión dice «este token, esta cuenta, estos permisos» sin guardar el token: solo su huella. El token vive en un
-- archivo 600 de `GROWTH_NOVA_HOME/secretos/`, y borrarlo es el interruptor de apagado. La fila misma es la constancia
-- de la desconexión: cuándo, quién, por qué y si el archivo del token se borró. Una desconectada no vuelve: se crea otra.
-- El agente (growth_nova_analisis) no tiene NINGÚN permiso sobre esta tabla: el token nunca entra a su proceso, y
-- tampoco sabe qué cuenta está conectada.
create table if not exists gn_conexiones (
  agencia text not null check (agencia ~ '^[a-z0-9-]+$'),
  espacio text not null check (espacio ~ '^[a-z0-9-]+$'),
  conexion text not null check (conexion ~ '^C-[0-9a-f]{12}$'),
  cuenta text not null check (cuenta ~ '^act_[0-9]+$'),   -- identificador, no secreto; nunca en el repo ni en una traza
  permisos text[] not null check (cardinality(permisos) > 0),
  huella_token text not null check (huella_token ~ '^sha256:[0-9a-f]{64}$'),
  version_api text not null check (version_api ~ '^v[0-9]+\.[0-9]+$'),
  conectada_en timestamptz not null,
  conectada_por text not null,
  confirmada_por text not null,
  desconectada_en timestamptz,
  desconectada_por text,
  desconexion_confirmada_por text,
  motivo_desconexion text check (motivo_desconexion in ('peticion', 'token-invalido', 'revocada')),
  token_borrado boolean,
  constraint gn_conexiones_desconexion check (
    (desconectada_en is null) = (desconectada_por is null) and (desconectada_en is null) = (desconexion_confirmada_por is null)
    and (desconectada_en is null) = (motivo_desconexion is null) and (desconectada_en is null) = (token_borrado is null)),
  primary key (agencia, espacio, conexion)
);
-- Una sola conexión vigente por workspace.
create unique index if not exists gn_conexiones_una_vigente on gn_conexiones (agencia, espacio) where desconectada_en is null;

alter table gn_conexiones enable row level security;
alter table gn_conexiones force row level security;
drop policy if exists gn_conexiones_carga on gn_conexiones;
create policy gn_conexiones_carga on gn_conexiones for all to growth_nova_carga
  using (agencia = current_setting('app.agencia', true) and espacio = current_setting('app.espacio', true))
  with check (agencia = current_setting('app.agencia', true) and espacio = current_setting('app.espacio', true));

create or replace function gn_conexion_solo_se_desconecta() returns trigger language plpgsql as $$
begin
  if old.desconectada_en is not null then
    raise exception 'la conexión % ya se desconectó: no vuelve; se crea otra', old.conexion;
  end if;
  return new;
end $$;
drop trigger if exists gn_conexiones_solo_se_desconecta on gn_conexiones;
create trigger gn_conexiones_solo_se_desconecta before update on gn_conexiones for each row execute function gn_conexion_solo_se_desconecta();

-- El laboratorio anota y desconecta; nadie borra. El agente, nada.
grant select, insert on gn_conexiones to growth_nova_carga;
grant update (desconectada_en, desconectada_por, desconexion_confirmada_por, motivo_desconexion, token_borrado) on gn_conexiones to growth_nova_carga;

-- PRP-026, fase 5 (revisor fresco, hallazgo 1): el host contra el que se conectó. `anuncios-trae` solo manda el token a
-- ese host: con `--meta` hacia otro puerto de 127.0.0.1, el token y su appsecret_proof llegaban a cualquier proceso que
-- escuchara ahí. Nulo en una conexión anotada antes de la columna: se hizo contra Meta (la de la sandbox, 2026-12-12).
-- Sin permiso de UPDATE: no cambia.
alter table gn_conexiones add column if not exists host text
  check (host is null or host = 'https://graph.facebook.com' or host ~ '^http://127\.0\.0\.1:[0-9]{1,5}$');

-- ─── PRP-026, fase 3: de dónde vino un lote ─────────────────────────────────────────────────────────────────────────
--
-- Un lote traído de Meta entra por el mismo camino que un export; lo único distinto es esto: la conexión, la huella de la
-- consulta canónica (con su periodo), la versión pedida y la que dijo Meta (null: no se puede saber) y el periodo.
-- No cambian nunca: no hay permiso de UPDATE sobre estas columnas. La entrega llega a ellas por su lote.
alter table gn_lotes add column if not exists origen text not null default 'export';
alter table gn_lotes add column if not exists conexion text;
alter table gn_lotes add column if not exists huella_consulta text;
alter table gn_lotes add column if not exists version_api text;
alter table gn_lotes add column if not exists version_servida text;
alter table gn_lotes add column if not exists periodo_desde date;
alter table gn_lotes add column if not exists periodo_hasta date;
alter table gn_lotes drop constraint if exists gn_lotes_origen;
alter table gn_lotes add constraint gn_lotes_origen check (
  (origen = 'export' and conexion is null and huella_consulta is null and version_api is null and version_servida is null
    and periodo_desde is null and periodo_hasta is null)
  or (origen = 'meta' and conexion ~ '^C-[0-9a-f]{12}$' and huella_consulta ~ '^sha256:[0-9a-f]{64}$'
    and version_api ~ '^v[0-9]+\.[0-9]+$' and version_servida is distinct from '' and periodo_desde is not null
    and periodo_hasta is not null and periodo_desde <= periodo_hasta));
