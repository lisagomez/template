-- Expand del plano de control: el secreto de una credencial de agente (solo su sha256: el IdP compara, nunca guarda
-- el valor) y el presupuesto de LLM por tenant y clase de tarea, fail-closed.

alter table t25.credenciales add column if not exists secreto_sha256 text;

-- Presupuesto: sin fila no se llama al modelo; una llamada SIN dato de coste suma la ESTIMACIÓN (fail-closed) y se
-- cuenta aparte en `sin_dato`, porque sumarla como cero haría parecer completa una factura que no lo es.
create table if not exists t25.presupuestos (
  tenant_id text not null references t25.tenants (id),
  clase text not null,
  tope_usd numeric(12, 6) not null check (tope_usd >= 0),
  gastado_usd numeric(12, 6) not null default 0,
  llamadas integer not null default 0,
  sin_dato integer not null default 0,
  primary key (tenant_id, clase)
);
alter table t25.presupuestos enable row level security;
alter table t25.presupuestos force row level security;
drop policy if exists presupuestos_lee on t25.presupuestos;
create policy presupuestos_lee on t25.presupuestos for select using (tenant_id = t25_priv.tenant() and (t25_priv.tiene('org:administrar') or t25_priv.tiene('bitacora:leer')));
grant select on t25.presupuestos to t25_superficie;
