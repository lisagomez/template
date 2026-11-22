-- El grafo de soluciones (propuesta §6): Incidente (huella) → Diagnóstico → Solución@versión → Aplicación (tenant,
-- agente, aprobación humana) → Verificación → Regla candidata. Mismo formato que docs/grafos (nodos, aristas).
-- Append-only con UNA cadena SHA-256 global: alterar o borrar cualquier fila rompe la verificación. Entre tenants solo
-- se comparten CONTEOS (la función de ranking); el detalle de una aplicación lo ve su tenant.

create table if not exists t25.grafo (
  n bigserial primary key,
  clase text not null check (clase in ('nodo', 'arista')),
  id text not null unique,
  tipo text not null,
  desde text,
  hasta text,
  huella text,
  tenant_id text,
  datos jsonb not null default '{}'::jsonb,
  en timestamptz not null default now(),
  previo text not null default '',
  cadena text not null default ''
);
create index if not exists idx_grafo_huella on t25.grafo (huella);
create index if not exists idx_grafo_desde on t25.grafo (desde);

create or replace function t25_priv.encadena_grafo() returns trigger language plpgsql security definer set search_path = t25, pg_temp as $$
begin
  select coalesce((select g.cadena from t25.grafo g order by g.n desc limit 1), 'genesis') into new.previo;
  new.cadena := encode(public.digest(new.previo || '|' || new.clase || '|' || new.id || '|' || new.tipo || '|' || coalesce(new.desde, '') || '|' || coalesce(new.hasta, '') || '|' || coalesce(new.huella, '') || '|' || coalesce(new.tenant_id, '') || '|' || new.datos::text, 'sha256'), 'hex');
  return new;
end $$;
drop trigger if exists grafo_encadena on t25.grafo;
create trigger grafo_encadena before insert on t25.grafo for each row execute function t25_priv.encadena_grafo();
drop trigger if exists grafo_solo_agrega on t25.grafo;
create trigger grafo_solo_agrega before update or delete on t25.grafo for each row execute function t25_priv.solo_agrega();

alter table t25.grafo enable row level security;
alter table t25.grafo force row level security;
drop policy if exists grafo_lee on t25.grafo;
create policy grafo_lee on t25.grafo for select using (tenant_id is null or tenant_id = t25_priv.tenant());
grant select on t25.grafo to t25_superficie;

-- Ranking entre tenants, SOLO conteos: por solución, cuántas aplicaciones, cuántas verificadas y en cuántos tenants.
create or replace function t25_priv.ranking_soluciones(h text) returns table (solucion text, aplicaciones bigint, verificadas bigint, tenants_verificados bigint)
language sql stable security definer set search_path = t25, pg_temp as $$
  with recursive camino as (
    select s.id solucion, s.id nodo from t25.grafo s where s.clase = 'nodo' and s.tipo = 'solucion' and s.huella = h
    union all
    select c.solucion, a.hasta from camino c join t25.grafo a on a.clase = 'arista' and a.desde = c.nodo
  )
  select c.solucion,
         count(*) filter (where n.tipo = 'aplicacion'),
         count(*) filter (where n.tipo = 'verificacion' and (n.datos ->> 'ok')::boolean),
         count(distinct n.tenant_id) filter (where n.tipo = 'verificacion' and (n.datos ->> 'ok')::boolean)
  from camino c join t25.grafo n on n.clase = 'nodo' and n.id = c.nodo
  group by c.solucion
  order by 3 desc, 1
$$;
grant execute on function t25_priv.ranking_soluciones(text) to t25_superficie;
