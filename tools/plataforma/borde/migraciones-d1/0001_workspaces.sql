-- La metadata de los WORKSPACES en la D1 de cada tenant (RF-48, RF-106 a RF-116): migración de D1 (SQLite), que
-- `wrangler d1 migrations apply` aplica en orden y anota en su tabla `d1_migrations`.
--
-- QUÉ ES ESTA BASE Y QUÉ NO. La fuente de verdad sigue en el plano de control (Postgres, migraciones 009 y 010): ahí
-- viven la RLS forzada, el disparador que niega a una persona de otra agencia (RF-113) y la bitácora encadenada
-- (RF-115). D1 es SQLite, sin roles ni RLS, así que si fuera la fuente esas garantías bajarían de la base al código del
-- Worker. Por eso esto es una PROYECCIÓN de solo lectura: la genera `src/borde/workspaces.ts` desde Postgres, por
-- tenant, y el Worker la lee por binding. Nadie escribe aquí desde una petición.
--
-- UNA BASE POR TENANT (RF-48): estas tablas van en la misma D1 del tenant que ya tiene el Oráculo, así que no llevan
-- `tenant_id` por fila. El tenant de la base lo dice la fila única de `proyeccion`, y el Worker la compara con el del
-- token antes de responder: una D1 cargada con lo de otra agencia, o atada al binding equivocado, no responde.
--
-- Solo datos sintéticos (AISIA del borde en Cloudflare, firmada el 2026-11-28). Igual que la migración 010, aquí no
-- entra el texto de la entrevista ni un campo de dinero (RF-121).

-- RF-106: un workspace por cada cliente de la agencia. Los mismos campos y la misma regla de cierre que en Postgres.
create table if not exists workspaces (
  id text primary key,
  nombre text not null,
  estado text not null default 'activo' check (estado in ('activo', 'cerrado')),
  cerrado_en text,
  retencion_dias integer not null,
  constraint cierre_completo check ((estado = 'cerrado') = (cerrado_en is not null))
);

-- RF-114: a qué workspaces entra cada persona de la agencia. Sin fila aquí, el Worker responde como si no existiera.
create table if not exists workspace_personas (
  workspace_id text not null references workspaces (id) on delete cascade,
  usuario_id text not null,
  asignado_por text not null,
  asignado_en text not null,
  primary key (workspace_id, usuario_id)
);
create index if not exists workspace_personas_del_usuario on workspace_personas (usuario_id);

-- RF-107 y RF-111: el contexto ESTRUCTURADO (lo que decide el índice). Las listas de roles van en JSON porque SQLite
-- no tiene arreglos; los booleanos, como 0 y 1.
create table if not exists workspace_contexto (
  workspace_id text primary key references workspaces (id) on delete cascade,
  pregunta text not null default '[]' check (json_valid(pregunta) and json_type(pregunta) = 'array'),
  leen_tableros text not null default '[]' check (json_valid(leen_tableros) and json_type(leen_tableros) = 'array'),
  decisiones_recurrentes integer not null default 0 check (decisiones_recurrentes >= 0),
  quiere_diagnostico integer not null default 0 check (quiere_diagnostico in (0, 1)),
  datos_salen_del_perimetro integer not null default 0 check (datos_salen_del_perimetro in (0, 1)),
  pide_agente_sin_persona integer not null default 0 check (pide_agente_sin_persona in (0, 1)),
  entrevistado_en text not null
);

-- `roles_validos` de la migración 010. Un CHECK de SQLite no admite subconsultas, así que lo hacen dos disparadores.
create trigger if not exists workspace_contexto_roles_alta before insert on workspace_contexto
  when exists (select 1 from json_each(new.pregunta) where value not in ('direccion', 'analista', 'operacion'))
    or exists (select 1 from json_each(new.leen_tableros) where value not in ('direccion', 'analista', 'operacion'))
begin
  select raise(abort, 'roles_validos: un rol fuera de direccion, analista y operacion');
end;
create trigger if not exists workspace_contexto_roles_cambio before update on workspace_contexto
  when exists (select 1 from json_each(new.pregunta) where value not in ('direccion', 'analista', 'operacion'))
    or exists (select 1 from json_each(new.leen_tableros) where value not in ('direccion', 'analista', 'operacion'))
begin
  select raise(abort, 'roles_validos: un rol fuera de direccion, analista y operacion');
end;

-- RF-111: el índice de aplicaciones de cada workspace. Las filas del tenant sin workspace (`''` en Postgres) no se
-- proyectan aquí: esta base es la de los workspaces.
create table if not exists workspace_indice (
  workspace_id text not null references workspaces (id) on delete cascade,
  aplicacion_id text not null,
  version text not null,
  alcance text not null,
  primary key (workspace_id, aplicacion_id)
);

-- Los módulos de cada aplicación del workspace, con quién aprobó los que lo exigen (RF-65).
create table if not exists workspace_indice_modulos (
  workspace_id text not null,
  aplicacion_id text not null,
  modulo_id text not null,
  encendido integer not null default 0 check (encendido in (0, 1)),
  aprobado_por text,
  aprobado_en text,
  primary key (workspace_id, aplicacion_id, modulo_id),
  foreign key (workspace_id, aplicacion_id) references workspace_indice (workspace_id, aplicacion_id) on delete cascade,
  constraint aprobacion_completa check ((aprobado_por is null) = (aprobado_en is null))
);

-- De qué tenant es esta base y qué carga tiene. Una sola fila. La carga la BORRA primero y la ESCRIBE al final, así que
-- una carga cortada a medias deja la base sin esta fila y el Worker no responde con datos incompletos.
create table if not exists proyeccion (
  unica integer primary key check (unica = 1),
  tenant_id text not null,
  generada_en text not null,
  huella text not null,
  workspaces integer not null,
  personas integer not null,
  contextos integer not null,
  indice integer not null,
  modulos integer not null
);
