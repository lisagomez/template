-- Expand, enmienda B2B2C de la spec 019 (RF-106 a RF-116): los WORKSPACES de una agencia.
--
-- Qué resuelve: cuando el tenant es una agencia que revende, cada cliente suyo es un workspace. Lo que recibe uno no
-- se mezcla con lo de otro NI AUNQUE SEAN DE LA MISMA AGENCIA (RF-110) — que es el sabotaje nuevo: el aislamiento
-- entre tenants ya estaba probado, pero dos workspaces comparten tenant, así que `tenant_id` solo ya no basta.
--
-- Decisiones de esta migración, y por qué:
--
-- 1. **El centinela `''` en vez de NULL.** `workspace_id` es `not null default ''`, donde `''` quiere decir «el tenant
--    mismo, sin workspace»: así siguen funcionando los tenants directos (t-golfo y compañía), que NO son agencias
--    (RF-106 dice «DONDE el tenant es una agencia»). Con NULL la clave primaria no podría incluir la columna y dos
--    filas de la misma aplicación se colarían; con `''` la clave es completa y `t25_priv.workspace()` devuelve `''`
--    cuando el token no trae workspace, de modo que la MISMA política sirve para los dos casos sin lógica de nulos.
--
-- 2. **Un disparador en vez de una clave foránea** para `workspace_id`. Una FK no puede aceptar el centinela, y
--    tampoco sabe comprobar lo que de verdad importa: que el workspace pertenezca a ESE tenant. El disparador hace las
--    dos cosas, así que no se pierde integridad referencial — se gana.
--
-- 3. **La asignación se comprueba en la BASE, no en el token** (RF-114). El token dice en qué workspace estás; que te
--    hayan asignado a él lo dice `t25.workspace_personas`. Si bastara el token, cualquiera con un token de la agencia
--    entraría a cualquier cliente suyo escribiendo otro id.
--
-- DUDA ABIERTA que esta migración NO cierra: **si el admin de la agencia entra a todos sus workspaces** (una de las
-- tres que el laboratorio dejó abiertas el 2026-12-05). Aquí se eligió el lado RESTRICTIVO: el admin tampoco entra sin
-- asignación. Abrirlo después es una línea en `t25_priv.asignado`; descubrir una fuga después, no. Cuando el
-- laboratorio decida, el cambio va con su sabotaje.
--
-- Lo que esta migración NO hace: el cierre y el borrado con constancia (RF-124 a RF-128) quedan en las columnas
-- `estado` y `retencion_dias`, declaradas y SIN cablear — no hay nada que apague análisis ni que borre. El cobro por
-- workspace (RF-120), la marca de la agencia (RF-112) y el rechazo de consultas entre workspaces (RF-118) son fases
-- aparte.

-- RF-106: un workspace por cada cliente que atiende la agencia.
create table if not exists t25.workspaces (
  id text primary key,
  tenant_id text not null references t25.tenants (id),
  nombre text not null,
  estado text not null default 'activo' check (estado in ('activo', 'cerrado')),
  cerrado_en timestamptz,
  -- RF-125: el plazo acordado con el cliente. Declarado; nada lo usa todavía.
  retencion_dias integer not null,
  constraint cierre_completo check ((estado = 'cerrado') = (cerrado_en is not null))
);
create index if not exists workspaces_del_tenant on t25.workspaces (tenant_id);

-- RF-114: a qué workspaces entra cada persona de la agencia. Sin fila aquí, no entra.
create table if not exists t25.workspace_personas (
  workspace_id text not null references t25.workspaces (id) on delete cascade,
  usuario_id text not null references t25.usuarios (id),
  asignado_por text not null,
  asignado_en timestamptz not null default now(),
  primary key (workspace_id, usuario_id)
);

-- RF-113: solo personas de la agencia dueña del workspace. Lo niega la base: una superficie con un bug no lo salta.
create or replace function t25_priv.persona_de_la_agencia() returns trigger language plpgsql security definer
  set search_path = t25, t25_priv, pg_temp as $$
declare t_ws text; t_u text;
begin
  select tenant_id into t_ws from t25.workspaces where id = new.workspace_id;
  select tenant_id into t_u  from t25.usuarios   where id = new.usuario_id;
  if t_ws is distinct from t_u then
    raise exception 'RF-113: % es de % y el workspace % es de %: a un workspace solo entran personas de su agencia',
      new.usuario_id, coalesce(t_u, '(sin tenant)'), new.workspace_id, coalesce(t_ws, '(sin tenant)')
      using errcode = 'check_violation';
  end if;
  return new;
end $$;

drop trigger if exists persona_de_la_agencia on t25.workspace_personas;
create trigger persona_de_la_agencia before insert or update on t25.workspace_personas
  for each row execute function t25_priv.persona_de_la_agencia();

-- El workspace sale del TOKEN (RF-108) y nunca de un argumento (RF-109). `''` = el tenant mismo, sin workspace.
create or replace function t25_priv.workspace() returns text language sql stable as
  $$ select coalesce(nullif(t25_priv.claims() ->> 'workspace', ''), '') $$;

-- RF-114 y RF-113: ¿al sujeto del token le asignaron ESTE workspace, y es de SU agencia?
create or replace function t25_priv.asignado(w text) returns boolean language sql stable security definer
  set search_path = t25, t25_priv, pg_temp as $$
  select exists (
    select 1 from t25.workspace_personas wp join t25.workspaces ws on ws.id = wp.workspace_id
     where wp.workspace_id = w
       and wp.usuario_id = t25_priv.claims() ->> 'sub'
       and ws.tenant_id = t25_priv.tenant()
  )
$$;

-- ── El índice, ahora por workspace (RF-111) ───────────────────────────────────────────────────────────────────────
-- Expand: la columna entra con el centinela, así que lo que ya existía queda como «del tenant, sin workspace».
alter table t25.indice          add column if not exists workspace_id text not null default '';
alter table t25.indice_modulos  add column if not exists workspace_id text not null default '';

-- La FK de `indice_modulos` apunta a la clave vieja de `indice`: hay que soltarla ANTES de cambiarla, y su nombre lo
-- puso Postgres, así que se busca en vez de adivinarlo.
do $$
declare c text;
begin
  select conname into c from pg_constraint
   where conrelid = 't25.indice_modulos'::regclass and contype = 'f'
     and confrelid = 't25.indice'::regclass;
  if c is not null then execute format('alter table t25.indice_modulos drop constraint %I', c); end if;
end $$;

do $$ begin
  if exists (select 1 from pg_constraint where conrelid = 't25.indice'::regclass and contype = 'p'
               and (select count(*) from unnest(conkey)) = 2) then
    alter table t25.indice drop constraint indice_pkey;
    alter table t25.indice add primary key (tenant_id, workspace_id, aplicacion_id);
  end if;
end $$;

do $$ begin
  if exists (select 1 from pg_constraint where conrelid = 't25.indice_modulos'::regclass and contype = 'p'
               and (select count(*) from unnest(conkey)) = 3) then
    alter table t25.indice_modulos drop constraint indice_modulos_pkey;
    alter table t25.indice_modulos add primary key (tenant_id, workspace_id, aplicacion_id, modulo_id);
  end if;
end $$;

-- La FK se recrea en SU PROPIO bloque, no dentro del de la clave primaria. Si viviera ahí, una segunda pasada la
-- borraría arriba y no la repondría —la primaria ya tendría sus cuatro columnas y el bloque se saltaría—, dejando la
-- tabla sin integridad referencial en silencio. Lo cazó aplicar la migración tres veces seguidas.
do $$ begin
  if not exists (select 1 from pg_constraint
                  where conrelid = 't25.indice_modulos'::regclass and contype = 'f'
                    and confrelid = 't25.indice'::regclass) then
    alter table t25.indice_modulos add constraint indice_modulos_del_indice
      foreign key (tenant_id, workspace_id, aplicacion_id)
      references t25.indice (tenant_id, workspace_id, aplicacion_id) on delete cascade;
  end if;
end $$;

-- El workspace nombrado en el índice tiene que existir y ser de ESE tenant. Es lo que una FK no sabía comprobar.
create or replace function t25_priv.workspace_del_tenant() returns trigger language plpgsql security definer
  set search_path = t25, t25_priv, pg_temp as $$
declare t_ws text;
begin
  if new.workspace_id = '' then return new; end if;
  select tenant_id into t_ws from t25.workspaces where id = new.workspace_id;
  if t_ws is null then
    raise exception 'el workspace % no existe', new.workspace_id using errcode = 'foreign_key_violation';
  end if;
  if t_ws <> new.tenant_id then
    raise exception 'RF-110: el workspace % es de la agencia % y se intentó colgar de %',
      new.workspace_id, t_ws, new.tenant_id using errcode = 'check_violation';
  end if;
  return new;
end $$;

drop trigger if exists workspace_del_tenant on t25.indice;
create trigger workspace_del_tenant before insert or update on t25.indice
  for each row execute function t25_priv.workspace_del_tenant();
drop trigger if exists workspace_del_tenant on t25.indice_modulos;
create trigger workspace_del_tenant before insert or update on t25.indice_modulos
  for each row execute function t25_priv.workspace_del_tenant();

-- ── RLS ───────────────────────────────────────────────────────────────────────────────────────────────────────────
alter table t25.workspaces        enable row level security; alter table t25.workspaces        force row level security;
alter table t25.workspace_personas enable row level security; alter table t25.workspace_personas force row level security;

-- RF-116: un workspace que no te asignaron responde IGUAL que uno que no existe — cero filas, no un «prohibido» que
-- confirmaría que existe.
drop policy if exists workspaces_asignados on t25.workspaces;
create policy workspaces_asignados on t25.workspaces for select
  using (tenant_id = t25_priv.tenant() and t25_priv.asignado(id));
drop policy if exists workspace_personas_propias on t25.workspace_personas;
create policy workspace_personas_propias on t25.workspace_personas for select
  using (usuario_id = t25_priv.claims() ->> 'sub' and t25_priv.asignado(workspace_id));

-- RF-110 y RF-111: el índice del workspace del TOKEN. `''` encaja con las filas del tenant directo sin lógica aparte.
drop policy if exists indice_propio on t25.indice;
create policy indice_propio on t25.indice for select using (
  tenant_id = t25_priv.tenant()
  and workspace_id = t25_priv.workspace()
  and (workspace_id = '' or t25_priv.asignado(workspace_id))
);
drop policy if exists indice_modulos_propio on t25.indice_modulos;
create policy indice_modulos_propio on t25.indice_modulos for select using (
  tenant_id = t25_priv.tenant()
  and workspace_id = t25_priv.workspace()
  and (workspace_id = '' or t25_priv.asignado(workspace_id))
);

grant select on t25.workspaces, t25.workspace_personas to t25_superficie, t25_sync;
