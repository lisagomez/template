-- El plano de control de la plataforma: celdas, tenants, RBAC común, credenciales de agente y break-glass, bitácora
-- encadenada y el estado de release que reporta cada agente de sync.
--
-- Aislamiento: RLS habilitada y FORZADA en toda tabla con tenant. Las superficies (MCP remoto, web, A2A) entran con
-- `set local role t25_superficie` y los claims del token en `request.jwt.claims`; el agente de sync con `t25_sync`.
-- Ninguna superficie usa al dueño de la base (el equivalente de `service_role`, C7): solo la migración y el laboratorio.
-- El tenant SALE DEL TOKEN (`t25_priv.tenant()`); nunca de un argumento.

create extension if not exists pgcrypto;
create schema if not exists t25;
create schema if not exists t25_priv;

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 't25_superficie') then create role t25_superficie nologin nobypassrls; end if;
  if not exists (select 1 from pg_roles where rolname = 't25_sync') then create role t25_sync nologin nobypassrls; end if;
end $$;

create or replace function t25_priv.claims() returns jsonb language sql stable as
  $$ select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb) $$;
create or replace function t25_priv.tenant() returns text language sql stable as
  $$ select nullif(t25_priv.claims() ->> 'tenant', '') $$;

create table if not exists t25.permisos_rol (rol text not null, permiso text not null, primary key (rol, permiso));

-- ¿Alguno de los roles del token da este permiso? El catálogo vive en la base: es la autoridad, no el cliente.
create or replace function t25_priv.tiene(p text) returns boolean language sql stable security definer set search_path = t25, pg_temp as
  $$ select exists (select 1 from t25.permisos_rol pr
                    where pr.permiso = p
                      and pr.rol in (select jsonb_array_elements_text(coalesce(t25_priv.claims() -> 'roles', '[]'::jsonb)))) $$;

create table if not exists t25.celdas (
  id text primary key,
  region text not null,
  modo text not null check (modo in ('pool', 'silo', 'en_su_red')),
  anillo text not null check (anillo in ('canario', 'anillo-1', 'anillo-2', 'lts')),
  congelada boolean not null default false,
  motivo_congelada text
);

create table if not exists t25.tenants (
  id text primary key,
  nombre text not null,
  modo text not null check (modo in ('pool', 'silo', 'en_su_red')),
  celda_id text not null references t25.celdas (id),
  rfc text not null,
  alta timestamptz not null default now(),
  baja timestamptz
);

create table if not exists t25.usuarios (
  id text primary key,
  tenant_id text not null references t25.tenants (id),
  nombre text not null,
  roles text[] not null
);

create table if not exists t25.credenciales (
  id text primary key,
  tenant_id text not null references t25.tenants (id),
  tipo text not null check (tipo in ('agente', 'breakglass')),
  sujeto text not null,
  alcance text[] not null,
  motivo text,
  emitida timestamptz not null default now(),
  caduca timestamptz not null,
  revocada timestamptz
);

-- Bitácora append-only con cadena SHA-256 por tenant: alterar o borrar una fila rompe la verificación.
create table if not exists t25.bitacora (
  n bigserial primary key,
  tenant_id text not null,
  actor text not null,
  accion text not null,
  detalle jsonb not null default '{}'::jsonb,
  en timestamptz not null default now(),
  previo text not null default '',
  huella text not null default ''
);

create or replace function t25_priv.encadena() returns trigger language plpgsql security definer set search_path = t25, pg_temp as $$
begin
  select coalesce((select b.huella from t25.bitacora b where b.tenant_id = new.tenant_id order by b.n desc limit 1), 'genesis') into new.previo;
  new.huella := encode(public.digest(new.previo || '|' || new.tenant_id || '|' || new.actor || '|' || new.accion || '|' || new.detalle::text || '|' || to_char(new.en at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US'), 'sha256'), 'hex');
  return new;
end $$;
create or replace function t25_priv.solo_agrega() returns trigger language plpgsql as $$
begin raise exception 'append-only: % sobre %.% no se permite', tg_op, tg_table_schema, tg_table_name; end $$;
drop trigger if exists bitacora_encadena on t25.bitacora;
create trigger bitacora_encadena before insert on t25.bitacora for each row execute function t25_priv.encadena();
drop trigger if exists bitacora_solo_agrega on t25.bitacora;
create trigger bitacora_solo_agrega before update or delete on t25.bitacora for each row execute function t25_priv.solo_agrega();

create table if not exists t25.estado_release (
  n bigserial primary key,
  tenant_id text not null references t25.tenants (id),
  version text not null,
  canal text not null,
  estado text not null check (estado in ('instalado', 'preflight_rechazado', 'aplicado', 'revertido', 'esperando_aprobacion', 'firma_rechazada')),
  informe jsonb not null,
  en timestamptz not null default now()
);

-- La pool: las versiones de tableros del Estudio de TODOS los tenants de una celda en una tabla, separadas por RLS.
create table if not exists t25.tableros (
  tenant_id text not null default t25_priv.tenant(),
  tablero text not null,
  historial jsonb not null,
  version integer not null default 1,
  primary key (tenant_id, tablero)
);

alter table t25.tenants enable row level security;        alter table t25.tenants force row level security;
alter table t25.usuarios enable row level security;       alter table t25.usuarios force row level security;
alter table t25.credenciales enable row level security;   alter table t25.credenciales force row level security;
alter table t25.bitacora enable row level security;       alter table t25.bitacora force row level security;
alter table t25.estado_release enable row level security; alter table t25.estado_release force row level security;
alter table t25.tableros enable row level security;       alter table t25.tableros force row level security;
alter table t25.celdas enable row level security;         alter table t25.celdas force row level security;

drop policy if exists tenants_propio on t25.tenants;
create policy tenants_propio on t25.tenants for select using (id = t25_priv.tenant());
drop policy if exists celdas_propia on t25.celdas;
create policy celdas_propia on t25.celdas for select using (id in (select celda_id from t25.tenants where id = t25_priv.tenant()));
drop policy if exists usuarios_admin on t25.usuarios;
create policy usuarios_admin on t25.usuarios for select using (tenant_id = t25_priv.tenant() and (t25_priv.tiene('org:administrar') or id = t25_priv.claims() ->> 'sub'));
drop policy if exists credenciales_admin on t25.credenciales;
create policy credenciales_admin on t25.credenciales for select using (tenant_id = t25_priv.tenant() and t25_priv.tiene('org:administrar'));
drop policy if exists bitacora_lee on t25.bitacora;
create policy bitacora_lee on t25.bitacora for select using (tenant_id = t25_priv.tenant() and t25_priv.tiene('bitacora:leer'));
drop policy if exists bitacora_agrega on t25.bitacora;
create policy bitacora_agrega on t25.bitacora for insert with check (tenant_id = t25_priv.tenant());
drop policy if exists release_lee on t25.estado_release;
create policy release_lee on t25.estado_release for select using (tenant_id = t25_priv.tenant());
drop policy if exists release_reporta on t25.estado_release;
create policy release_reporta on t25.estado_release for insert to t25_sync with check (tenant_id = t25_priv.tenant());
drop policy if exists tableros_lee on t25.tableros;
create policy tableros_lee on t25.tableros for select using (tenant_id = t25_priv.tenant() and t25_priv.tiene('datos:leer'));
drop policy if exists tableros_crea on t25.tableros;
create policy tableros_crea on t25.tableros for insert with check (tenant_id = t25_priv.tenant() and t25_priv.tiene('tablero:editar'));
drop policy if exists tableros_cambia on t25.tableros;
create policy tableros_cambia on t25.tableros for update using (tenant_id = t25_priv.tenant() and t25_priv.tiene('tablero:editar')) with check (tenant_id = t25_priv.tenant());

grant usage on schema t25, t25_priv to t25_superficie, t25_sync;
grant execute on all functions in schema t25_priv to t25_superficie, t25_sync;
grant select on t25.tenants, t25.celdas, t25.usuarios, t25.credenciales, t25.bitacora, t25.estado_release, t25.tableros to t25_superficie, t25_sync;
grant insert on t25.bitacora to t25_superficie, t25_sync;
grant usage on sequence t25.bitacora_n_seq to t25_superficie, t25_sync;
grant insert, update on t25.tableros to t25_superficie;
grant insert on t25.estado_release to t25_sync;
grant usage on sequence t25.estado_release_n_seq to t25_sync;
