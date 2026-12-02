-- Expand, spec 021 (fase 5): la actualización, los proyectos y la desconexión de la fuente Jira.
--
-- Lo que la fuente gana es estado de control, nunca un valor de Jira:
--   - cuándo se actualizó bien por última vez (RF-30, RF-33) y el último fallo, con su motivo y sin credencial (RF-32);
--   - el cerrojo de la actualización en curso: no se lanza una segunda (`en_curso`, un turno que la escritura final
--     tiene que encontrar todavía: si la fuente se borró mientras tanto, no escribe nada);
--   - el último intento, para el intervalo mínimo de la actualización a mano (D-11);
--   - los puntos de Atlassian gastados hoy (D-13) y la hora UTC fija de la diaria (D-13);
--   - hasta cuándo pidió Atlassian que no se le llame (RF-34), si pidió más de lo que se espera dentro de una
--     actualización;
--   - la zona del tenant, en la que se cuentan los meses (D-5).
-- La constancia de cada desconexión queda aparte, solo con conteos (RF-37).

alter table t25.fuentes_jira
  add column if not exists zona text not null default 'America/Mexico_City',
  add column if not exists hora smallint not null default 0 check (hora between 0 and 23),
  add column if not exists intento timestamptz,
  add column if not exists en_curso uuid,
  add column if not exists en_curso_desde timestamptz,
  add column if not exists actualizada timestamptz,
  add column if not exists error jsonb,
  add column if not exists dia date,
  add column if not exists puntos integer not null default 0,
  add column if not exists espera_hasta timestamptz;

-- El admin de datos elige los proyectos por superficie, y solo puede tocar esa columna (RF-6 a RF-8).
drop policy if exists fuentes_jira_elige on t25.fuentes_jira;
create policy fuentes_jira_elige on t25.fuentes_jira for update to t25_superficie
  using (tenant_id = t25_priv.tenant() and t25_priv.tiene('datos:ingestar'))
  with check (tenant_id = t25_priv.tenant() and t25_priv.tiene('datos:ingestar'));
grant update (proyectos) on t25.fuentes_jira to t25_superficie;

-- La constancia de cada desconexión, append-only: conteos de lo borrado, sin contenido.
create table if not exists t25.jira_constancias (
  n bigserial primary key,
  tenant_id text not null references t25.tenants (id),
  motivo text not null check (motivo in ('desconexion', 'revocacion')),
  conteos jsonb not null,
  en timestamptz not null default now()
);
alter table t25.jira_constancias enable row level security;
alter table t25.jira_constancias force row level security;
drop trigger if exists jira_constancias_solo_agrega on t25.jira_constancias;
create trigger jira_constancias_solo_agrega before update or delete on t25.jira_constancias for each row execute function t25_priv.solo_agrega();
drop policy if exists jira_constancias_lee on t25.jira_constancias;
create policy jira_constancias_lee on t25.jira_constancias for select to t25_superficie using (tenant_id = t25_priv.tenant() and t25_priv.tiene('datos:ingestar'));
drop policy if exists jira_constancias_trabajo on t25.jira_constancias;
create policy jira_constancias_trabajo on t25.jira_constancias for all to t25_fuentes using (tenant_id = t25_priv.tenant()) with check (tenant_id = t25_priv.tenant());
grant select on t25.jira_constancias to t25_superficie;
grant select, insert on t25.jira_constancias to t25_fuentes;
grant usage on sequence t25.jira_constancias_n_seq to t25_fuentes;

-- Qué tenants tocan en la diaria (RF-28): los que no se actualizaron bien desde su última hora fija y no lo intentaron en
-- la última hora. Devuelve solo ids, y solo la ejecuta el trabajo de plataforma: saber qué tenants tienen Jira conectado
-- ya sería una fuga entre tenants (RF-39).
create or replace function t25_priv.jira_tocan(ahora timestamptz) returns setof text language sql stable security definer set search_path = t25, pg_temp as $$
  with f as (
    select tenant_id, conectada, actualizada, intento,
           (date_trunc('day', ahora at time zone 'UTC') + make_interval(hours => hora)) as hoy
    from t25.fuentes_jira
  )
  select tenant_id from f
  where coalesce(actualizada, conectada) < (case when hoy <= ahora at time zone 'UTC' then hoy else hoy - interval '1 day' end) at time zone 'UTC'
    and (intento is null or intento < ahora - interval '1 hour')
  order by tenant_id
$$;
revoke execute on function t25_priv.jira_tocan(timestamptz) from public;
-- La 001 concede todas las funciones de t25_priv a las superficies y al sync, y se reaplica en cada arranque, ya con
-- esta dentro: se les quita aquí, que corre después (hallazgo del revisor fresco, B-1).
revoke execute on function t25_priv.jira_tocan(timestamptz) from t25_superficie, t25_sync;
grant execute on function t25_priv.jira_tocan(timestamptz) to t25_fuentes;
