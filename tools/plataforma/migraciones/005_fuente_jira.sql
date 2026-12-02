-- Expand, spec 021 (fase 4): el Jira del cliente como fuente de solo lectura. La fuente de cada tenant, su credencial
-- cifrada y los consentimientos en curso.
--
-- La credencial es el refresh token de Atlassian del tenant: lee todo lo que ve la cuenta que conectó. Se guarda
-- CIFRADA (AES-256-GCM) y la llave vive fuera de la base y del repo (D-7). Su tabla está en `t25_priv` y NO se concede a
-- `t25_superficie` ni a `t25_sync`: solo a `t25_fuentes`, el rol del trabajo de plataforma que conecta y actualiza
-- (C7, declarado aquí). Tampoco es el dueño de la base: entra con el tenant en los claims, y la RLS le deja tocar solo
-- la fila de ese tenant (RF-4).

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 't25_fuentes') then create role t25_fuentes nologin nobypassrls; end if;
end $$;

-- Un sitio por tenant (duda 1 de la spec). Que exista la fila es que la fuente está conectada. Ningún proyecto entra
-- hasta que el admin de datos lo elige (RF-6).
create table if not exists t25.fuentes_jira (
  tenant_id text primary key references t25.tenants (id),
  cloud_id text not null,
  permisos text[] not null,
  proyectos text[] not null default '{}',
  conectada timestamptz not null default now(),
  conectada_por text not null
);

-- El sobre del refresh token: `v1.<huella de la llave>.<iv>.<etiqueta>.<cifrado>`, atado al tenant por los datos
-- asociados del GCM (el sobre de un tenant no abre en la fila de otro). Desconectar borra la fuente y, con ella, esto.
create table if not exists t25_priv.jira_secretos (
  tenant_id text primary key references t25.fuentes_jira (tenant_id) on delete cascade,
  sobre text not null,
  guardado timestamptz not null default now()
);

-- Los consentimientos en curso: solo el sha256 del `state`, de un solo uso, atado al tenant y a la persona que lo
-- empezó, con caducidad. La RLS no deja verlo ni gastarlo a nadie más: una vuelta con un `state` ajeno no encuentra nada.
create table if not exists t25.jira_consentimientos (
  state_sha256 text primary key,
  tenant_id text not null references t25.tenants (id),
  sujeto text not null,
  caduca timestamptz not null
);

alter table t25.fuentes_jira enable row level security;         alter table t25.fuentes_jira force row level security;
alter table t25_priv.jira_secretos enable row level security;   alter table t25_priv.jira_secretos force row level security;
alter table t25.jira_consentimientos enable row level security; alter table t25.jira_consentimientos force row level security;

drop policy if exists fuentes_jira_lee on t25.fuentes_jira;
create policy fuentes_jira_lee on t25.fuentes_jira for select to t25_superficie using (tenant_id = t25_priv.tenant() and t25_priv.tiene('datos:leer'));
drop policy if exists fuentes_jira_trabajo on t25.fuentes_jira;
create policy fuentes_jira_trabajo on t25.fuentes_jira for all to t25_fuentes using (tenant_id = t25_priv.tenant()) with check (tenant_id = t25_priv.tenant());
drop policy if exists jira_secretos_trabajo on t25_priv.jira_secretos;
create policy jira_secretos_trabajo on t25_priv.jira_secretos for all to t25_fuentes using (tenant_id = t25_priv.tenant()) with check (tenant_id = t25_priv.tenant());
drop policy if exists jira_consentimientos_propios on t25.jira_consentimientos;
create policy jira_consentimientos_propios on t25.jira_consentimientos for all to t25_superficie
  using (tenant_id = t25_priv.tenant() and sujeto = t25_priv.claims() ->> 'sub' and t25_priv.tiene('datos:ingestar'))
  with check (tenant_id = t25_priv.tenant() and sujeto = t25_priv.claims() ->> 'sub' and t25_priv.tiene('datos:ingestar'));

grant usage on schema t25, t25_priv to t25_fuentes;
grant execute on all functions in schema t25_priv to t25_fuentes;
grant select on t25.fuentes_jira to t25_superficie;
grant select, insert, delete on t25.jira_consentimientos to t25_superficie;
grant select, insert, update, delete on t25.fuentes_jira, t25_priv.jira_secretos to t25_fuentes;
grant insert on t25.bitacora to t25_fuentes;
grant usage on sequence t25.bitacora_n_seq to t25_fuentes;
