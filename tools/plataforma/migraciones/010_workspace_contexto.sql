-- Expand: el CONTEXTO ESTRUCTURADO de cada cliente (RF-107 y RF-111), lo que justifica su índice.
--
-- Qué resuelve: el set de herramientas de un workspace se deriva de su contexto, pero el contexto vivía en un markdown
-- fuera del sistema. Dos consecuencias que se pagaban: cuando el catálogo estrena un módulo no había forma de
-- preguntar «¿a qué clientes les tocaría?» sin reabrir los documentos uno a uno, y el nombre y la retención del cliente
-- ya estaban en `t25.workspaces` mientras el resto estaba en el markdown — dos casas para el mismo cliente, que es como
-- se desincronizan en silencio.
--
-- POR QUÉ SOLO LO ESTRUCTURADO. Se auditó qué lee de verdad `derivaIndice`: los roles y los tres booleanos deciden; de
-- `decisionesRecurrentes` solo se usa `length > 0` — el TEXTO no entra en ninguna condición, solo en la explicación
-- legible. Así que la parte que decide y la parte sensible son separables, y aquí entra únicamente la primera:
--
--   · Lo que decide        → esta tabla: dos listas de roles, tres booleanos y CUÁNTAS decisiones recurrentes hay.
--   · Lo que explica       → el documento firmado del alta: las decisiones en palabras del cliente, y su giro.
--
-- Lo de fuera no es un olvido. `GOBERNANZA.md` §5 es tajante: cuando el daño recae sobre terceros que nunca firmaron,
-- ninguna firma lo autoriza. El cliente de la agencia es ese tercero, y sus decisiones «en sus palabras» son por donde
-- entrarían nombres, cifras y cosas comercialmente sensibles. Meterlas aquí pide una AISIA (C4) firmada ANTES, y
-- arrastra RF-123, RF-125 y RF-126 a esta tabla. Mientras no esté firmada, el texto no vive en la plataforma.
--
-- RF-121: esta tabla NO lleva, ni llevará, un campo de dinero. Lo que la agencia le cobra a su cliente no se guarda.
-- Que no aparezca uno lo comprueba `pruebas/contexto-guardado.ts`, no este comentario.

create table if not exists t25.workspace_contexto (
  workspace_id text primary key references t25.workspaces (id) on delete cascade,
  tenant_id text not null references t25.tenants (id),
  -- Quién pregunta y quién lee tableros: de aquí sale el alcance de cada aplicación.
  pregunta text[] not null default '{}',
  leen_tableros text[] not null default '{}',
  -- CUÁNTAS, no cuáles: las reglas solo miran si hay al menos una. El texto vive en el documento firmado.
  decisiones_recurrentes integer not null default 0,
  quiere_diagnostico boolean not null default false,
  datos_salen_del_perimetro boolean not null default false,
  pide_agente_sin_persona boolean not null default false,
  -- De qué entrevista salió: el documento es la fuente del texto que aquí no está.
  documento text,
  entrevistado_en timestamptz not null default now(),
  constraint decisiones_no_negativas check (decisiones_recurrentes >= 0),
  constraint roles_validos check (
    pregunta <@ array['direccion', 'analista', 'operacion']::text[]
    and leen_tableros <@ array['direccion', 'analista', 'operacion']::text[]
  )
);

-- El workspace tiene que ser de ESE tenant: el mismo disparador que guarda el índice, que compara `tenant_id` contra
-- el dueño del workspace. Sirve igual aquí porque la forma de las dos tablas es la misma (RF-110).
drop trigger if exists workspace_del_tenant on t25.workspace_contexto;
create trigger workspace_del_tenant before insert or update on t25.workspace_contexto
  for each row execute function t25_priv.workspace_del_tenant();

alter table t25.workspace_contexto enable row level security;
alter table t25.workspace_contexto force row level security;

-- El mismo aislamiento que el índice: el workspace sale del token y la asignación la dice la base (RF-110, RF-114).
drop policy if exists workspace_contexto_propio on t25.workspace_contexto;
create policy workspace_contexto_propio on t25.workspace_contexto for select using (
  tenant_id = t25_priv.tenant()
  and workspace_id = t25_priv.workspace()
  and t25_priv.asignado(workspace_id)
);

grant select on t25.workspace_contexto to t25_superficie, t25_sync;
