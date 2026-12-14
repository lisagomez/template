-- Expand, enmienda de la spec 019 (fase 17 del PRP-020): el ÍNDICE DE APLICACIONES POR TENANT (RF-60 a RF-65, RF-68).
--
-- Qué resuelve: un release firmado es el MISMO para todos los tenants de un canal (RF-64); lo que cambia de un cliente
-- a otro es qué aplicaciones recibe, qué módulos tiene encendidos y con qué alcance. Eso vive AQUÍ, en el plano de
-- control, junto a tenants y celdas, con RLS habilitada y FORZADA como ellos: el índice de un tenant no se mezcla con
-- el de otro (RF-62, el mismo sabotaje que RF-8), y el tenant SALE DEL TOKEN, nunca de un argumento.
--
-- RF-65 se hace cumplir en la BASE, no en el código que llama: un módulo que actúa sin una persona o que saca datos de
-- la máquina de quien los produce NO se enciende sin la aprobación del admin del tenant. Un disparador lo niega aunque
-- quien escriba sea el laboratorio: una superficie con un bug, o un agente con la credencial, no lo puede saltar. El
-- defecto de todo módulo es APAGADO: lo que no se declaró encendido, no está encendido.
--
-- Lo que esta migración NO hace: no cobra (RF-67), no toca el informe de preflight (RF-66) ni el grafo (RF-68 queda
-- preparado con la columna, sin cablear), y no trae los ajustes del tenant (RF-69 a RF-96). Son fases aparte.

-- El catálogo: qué aplicaciones existen. No lleva tenant — es común, como `permisos_rol`.
create table if not exists t25.aplicaciones (
  id text primary key,
  nombre text not null
);

-- Los módulos de cada aplicación, con su NATURALEZA declarada. Las dos banderas son las de RF-65.
create table if not exists t25.modulos (
  aplicacion_id text not null references t25.aplicaciones (id),
  id text not null,
  nombre text not null,
  sin_persona boolean not null default false,
  saca_datos boolean not null default false,
  primary key (aplicacion_id, id)
);

-- RF-60: lo que recibe cada tenant, con la versión que trae el release firmado y su alcance.
create table if not exists t25.indice (
  tenant_id text not null references t25.tenants (id),
  aplicacion_id text not null references t25.aplicaciones (id),
  version text not null,
  alcance text not null,
  primary key (tenant_id, aplicacion_id)
);

-- Los módulos encendidos de cada aplicación del tenant, con quién aprobó los que lo exigen (RF-65).
create table if not exists t25.indice_modulos (
  tenant_id text not null,
  aplicacion_id text not null,
  modulo_id text not null,
  encendido boolean not null default false,
  aprobado_por text,
  aprobado_en timestamptz,
  primary key (tenant_id, aplicacion_id, modulo_id),
  foreign key (tenant_id, aplicacion_id) references t25.indice (tenant_id, aplicacion_id) on delete cascade,
  foreign key (aplicacion_id, modulo_id) references t25.modulos (aplicacion_id, id),
  -- La aprobación es una cosa sola: o están sus dos campos o no está.
  constraint aprobacion_completa check ((aprobado_por is null) = (aprobado_en is null))
);

-- RF-65 en la base: encender un módulo que actúa sin persona o que saca datos exige aprobación del admin del tenant.
create or replace function t25_priv.exige_aprobacion() returns trigger language plpgsql security definer
  set search_path = t25, t25_priv, pg_temp as $$
declare m record;
begin
  if not new.encendido then return new; end if;
  select sin_persona, saca_datos into m from t25.modulos where aplicacion_id = new.aplicacion_id and id = new.modulo_id;
  if (m.sin_persona or m.saca_datos) and new.aprobado_por is null then
    raise exception 'RF-65: el módulo %/% actúa sin persona o saca datos: no se enciende sin la aprobación del admin del tenant',
      new.aplicacion_id, new.modulo_id using errcode = 'check_violation';
  end if;
  return new;
end $$;

drop trigger if exists exige_aprobacion on t25.indice_modulos;
create trigger exige_aprobacion before insert or update on t25.indice_modulos
  for each row execute function t25_priv.exige_aprobacion();

alter table t25.aplicaciones    enable row level security; alter table t25.aplicaciones    force row level security;
alter table t25.modulos         enable row level security; alter table t25.modulos         force row level security;
alter table t25.indice          enable row level security; alter table t25.indice          force row level security;
alter table t25.indice_modulos  enable row level security; alter table t25.indice_modulos  force row level security;

-- El catálogo se lee entero: no dice nada de ningún cliente, y la web necesita nombrar lo que podría encenderse.
drop policy if exists aplicaciones_lee on t25.aplicaciones;
create policy aplicaciones_lee on t25.aplicaciones for select using (true);
drop policy if exists modulos_lee on t25.modulos;
create policy modulos_lee on t25.modulos for select using (true);

-- RF-62: el índice y sus módulos, solo los del tenant del token. Sin política de insert/update para las superficies:
-- quién puede CAMBIAR el índice es la fase de los ajustes (RF-69 a RF-71); hoy solo el laboratorio, que no entra por aquí.
drop policy if exists indice_propio on t25.indice;
create policy indice_propio on t25.indice for select using (tenant_id = t25_priv.tenant());
drop policy if exists indice_modulos_propio on t25.indice_modulos;
create policy indice_modulos_propio on t25.indice_modulos for select using (tenant_id = t25_priv.tenant());

grant select on t25.aplicaciones, t25.modulos, t25.indice, t25.indice_modulos to t25_superficie, t25_sync;
