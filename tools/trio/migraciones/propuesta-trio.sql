-- Estado del trío. PROPUESTA SIN APLICAR: en el laboratorio corre en PGlite.
--
-- Cierra el hueco C7 de las auditorías: `tareas` era «solo service_role». Aquí nadie usa una llave
-- con BYPASSRLS. El Orquestador escribe con el rol `trio_orquestador`, sin bypass, y la política
-- amarra cada fila a `app.inquilino`, que se fija por transacción. La recuperación de huérfanas va
-- inquilino por inquilino: no hay lectura que cruce.
--
-- Idempotente: se puede correr dos veces.

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'trio_orquestador') then
    create role trio_orquestador nologin;
  end if;
end $$;

create table if not exists trio_tareas (
  inquilino text not null,
  task_id text not null,
  solicitud_id text,
  departamento text not null,
  estado text not null check (estado in ('recibida','en_ejecucion','en_revision','aprobada','rechazada','escalada','concretada','cancelada')),
  intentos integer not null default 0,
  tarea jsonb not null,
  resultado jsonb,
  veredicto jsonb,
  huella text,
  motivo text,
  primary key (inquilino, task_id)
);

create table if not exists trio_eventos (
  n bigint generated always as identity primary key,
  inquilino text not null,
  task_id text not null,
  tipo text not null,
  detalle jsonb not null default '{}',
  cuando timestamptz not null
);
create index if not exists trio_eventos_tarea on trio_eventos (inquilino, task_id, n);

-- Una aprobación no se edita ni se borra: el rol solo inserta.
create table if not exists trio_aprobaciones (
  inquilino text not null,
  task_id text not null,
  huella text not null,
  persona text not null,
  cuando timestamptz not null,
  primary key (inquilino, task_id, huella)
);

create table if not exists trio_solicitudes (
  inquilino text not null,
  id text not null,
  departamento text not null,
  fase text not null,
  pregunta text,
  vista_previa jsonb,
  datos jsonb not null default '{}',
  tareas jsonb not null default '[]',
  rechazo text,
  primary key (inquilino, id)
);

alter table trio_tareas enable row level security;
alter table trio_tareas force row level security;
alter table trio_eventos enable row level security;
alter table trio_eventos force row level security;
alter table trio_aprobaciones enable row level security;
alter table trio_aprobaciones force row level security;
alter table trio_solicitudes enable row level security;
alter table trio_solicitudes force row level security;

drop policy if exists trio_tareas_inquilino on trio_tareas;
create policy trio_tareas_inquilino on trio_tareas to trio_orquestador
  using (inquilino = current_setting('app.inquilino', true))
  with check (inquilino = current_setting('app.inquilino', true));

drop policy if exists trio_eventos_inquilino on trio_eventos;
create policy trio_eventos_inquilino on trio_eventos to trio_orquestador
  using (inquilino = current_setting('app.inquilino', true))
  with check (inquilino = current_setting('app.inquilino', true));

drop policy if exists trio_aprobaciones_inquilino on trio_aprobaciones;
create policy trio_aprobaciones_inquilino on trio_aprobaciones to trio_orquestador
  using (inquilino = current_setting('app.inquilino', true))
  with check (inquilino = current_setting('app.inquilino', true));

drop policy if exists trio_solicitudes_inquilino on trio_solicitudes;
create policy trio_solicitudes_inquilino on trio_solicitudes to trio_orquestador
  using (inquilino = current_setting('app.inquilino', true))
  with check (inquilino = current_setting('app.inquilino', true));

grant select, insert, update on trio_tareas to trio_orquestador;
grant select, insert on trio_eventos to trio_orquestador;
grant select, insert on trio_aprobaciones to trio_orquestador;
grant select, insert, update on trio_solicitudes to trio_orquestador;
