-- PROPUESTA — NO APLICADA. Esquema del vendedor en WhatsApp para Postgres/Supabase.
-- Vive fuera de `supabase/migrations/` a propósito: nada lo aplica. Se valida en un Postgres
-- EFÍMERO (PGlite, en proceso) con `pruebas/esquema.ts`; aplicarlo a una base real es decisión
-- humana aparte (migración = acción irreversible, gate humano).
--
-- Reglas:
--  * `inquilino_id` en TODAS las tablas (la fuente: «desde el primer día, para no migrar al escalar»).
--  * RLS en todas. El panel del dueño corre como `authenticated`: ve solo los inquilinos de los que
--    es miembro (`vw_miembro`), y no puede escribir filas de otro (WITH CHECK).
--  * C7: `service_role` (BYPASSRLS) SOLO en el trabajador del webhook de Meta y del procesador,
--    que llegan con firma verificada y no tienen usuario. Declarado aquí; ninguna superficie de
--    negocio lo usa.
--  * La idempotencia es del esquema, no solo del código: `wamid`, `origen_wamid`, id de pago y
--    `event_id` son únicos por inquilino.
--  * Idempotente: se puede correr dos veces.

create table if not exists vw_inquilino (
  id text primary key,
  nombre text not null,
  giro text not null check (giro in ('restaurante', 'tienda', 'servicios')),
  pais text not null default 'MX',
  moneda text not null default 'MXN',
  zona_horaria text not null default 'America/Mexico_City',
  waba_id text not null,
  phone_number_id text not null unique,
  dataset_id text not null,
  catalogo_id text not null,
  politicas jsonb not null default '{}'::jsonb,
  estado text not null default 'activo' check (estado in ('activo', 'pausado')),
  motivo_pausa text,
  creado_en timestamptz not null default now()
);

-- Quién ve qué inquilino (el dueño, su equipo). El token del canal NO vive aquí: va a un vault (P-02).
create table if not exists vw_miembro (
  inquilino_id text not null references vw_inquilino(id) on delete cascade,
  user_id uuid not null,
  rol text not null default 'dueno' check (rol in ('dueno', 'equipo')),
  primary key (inquilino_id, user_id)
);

create table if not exists vw_contacto (
  inquilino_id text not null references vw_inquilino(id) on delete cascade,
  wa_id text not null,
  nombre text,
  opt_in_en timestamptz,
  opt_in_fuente text,
  aviso_privacidad_en timestamptz,
  -- Lista de bloqueo del dueño: sus mensajes se guardan y no se responden.
  bloqueado_en timestamptz,
  bloqueado_motivo text,
  -- Ráfaga de contactos nuevos: la única respuesta de cortesía ya se mandó.
  contenido_en timestamptz,
  creado_en timestamptz not null default now(),
  primary key (inquilino_id, wa_id)
);

create table if not exists vw_conversacion (
  inquilino_id text not null references vw_inquilino(id) on delete cascade,
  id text not null,
  context_id text not null,
  wa_id text not null,
  estado text not null default 'agente' check (estado in ('agente', 'humano', 'pausada_eco')),
  pausada_hasta timestamptz,
  ventanas jsonb not null default '{}'::jsonb,
  origen_tipo text not null default 'directo' check (origen_tipo in ('anuncio', 'organico', 'directo')),
  ctwa_clid text,
  anuncio_id text,
  campana_id text,
  etiqueta text,
  fallos_comprension int not null default 0,
  turnos int not null default 0,
  tokens int not null default 0,
  abierta_en timestamptz not null default now(),
  primary key (inquilino_id, id),
  foreign key (inquilino_id, wa_id) references vw_contacto(inquilino_id, wa_id)
);

create table if not exists vw_mensaje (
  inquilino_id text not null references vw_inquilino(id) on delete cascade,
  wamid text not null,
  conversacion_id text not null,
  direccion text not null check (direccion in ('entrante', 'saliente', 'eco', 'historial')),
  autor text not null check (autor in ('cliente', 'agente', 'dueno', 'sistema')),
  tipo text not null,
  resumen text not null,
  estado text,
  precio_categoria text,
  precio_tipo text,
  precio_cobrable boolean,
  costo_micro_usd bigint,
  instante timestamptz not null,
  primary key (inquilino_id, wamid),
  foreign key (inquilino_id, conversacion_id) references vw_conversacion(inquilino_id, id)
);

create table if not exists vw_producto (
  inquilino_id text not null references vw_inquilino(id) on delete cascade,
  retailer_id text not null,
  nombre text not null,
  descripcion text not null default '',
  precio_centavos bigint not null check (precio_centavos > 0),
  existencias int not null check (existencias >= 0),
  categoria text not null default 'general',
  activo boolean not null default true,
  primary key (inquilino_id, retailer_id)
);

create table if not exists vw_pedido (
  inquilino_id text not null references vw_inquilino(id) on delete cascade,
  id text not null,
  conversacion_id text not null,
  origen_wamid text not null,
  items jsonb not null,
  subtotal_centavos bigint not null,
  envio_centavos bigint not null default 0,
  total_centavos bigint not null,
  moneda text not null default 'MXN',
  estado text not null check (estado in ('carrito', 'por_pagar', 'pagado', 'fallido', 'cancelado', 'en_revision')),
  liga_id text,
  entrega jsonb,
  facturacion jsonb,
  pagado_en timestamptz,
  creado_en timestamptz not null default now(),
  primary key (inquilino_id, id),
  unique (inquilino_id, origen_wamid)
);

create table if not exists vw_pago (
  inquilino_id text not null references vw_inquilino(id) on delete cascade,
  id text not null,
  pedido_id text not null,
  monto_centavos bigint not null,
  moneda text not null,
  estado text not null check (estado in ('pagado', 'fallido')),
  duplicados_ignorados int not null default 0,
  recibido_en timestamptz not null default now(),
  primary key (inquilino_id, id),
  foreign key (inquilino_id, pedido_id) references vw_pedido(inquilino_id, id)
);

create table if not exists vw_cita (
  inquilino_id text not null references vw_inquilino(id) on delete cascade,
  id text not null,
  conversacion_id text not null,
  servicio_id text not null,
  inicio timestamptz not null,
  fin timestamptz not null check (fin > inicio),
  estado text not null check (estado in ('confirmada', 'cancelada')),
  primary key (inquilino_id, id)
);

create table if not exists vw_caso (
  inquilino_id text not null references vw_inquilino(id) on delete cascade,
  id text not null,
  conversacion_id text not null,
  motivo text not null,
  detalle text not null default '',
  estado text not null check (estado in ('abierto', 'tomado', 'liberado')),
  abierto_en timestamptz not null default now(),
  primary key (inquilino_id, id)
);

create table if not exists vw_evento_conversion (
  inquilino_id text not null references vw_inquilino(id) on delete cascade,
  event_id text not null,
  nombre text not null check (nombre in ('Purchase', 'LeadSubmitted')),
  conversacion_id text not null,
  pedido_id text,
  valor_centavos bigint,
  moneda text,
  ctwa_clid text,
  estado text not null check (estado in ('pendiente', 'aceptado', 'rechazado', 'sin_clid')),
  intentos int not null default 0,
  ultima_respuesta text,
  enviado_en timestamptz,
  primary key (inquilino_id, event_id)
);

-- El costo va NULL cuando el proveedor no devolvió uso: nunca cero (contabilidad de la casa).
create table if not exists vw_uso_ia (
  inquilino_id text not null references vw_inquilino(id) on delete cascade,
  id text not null,
  conversacion_id text not null,
  modelo text not null,
  tokens_entrada int,
  tokens_salida int,
  costo_micro_usd bigint,
  simulado boolean not null,
  instante timestamptz not null default now(),
  primary key (inquilino_id, id)
);

-- RLS: todas las tablas. El panel lee y escribe solo sus inquilinos.
do $$
declare t text;
begin
  foreach t in array array['vw_inquilino', 'vw_miembro', 'vw_contacto', 'vw_conversacion', 'vw_mensaje', 'vw_producto', 'vw_pedido', 'vw_pago', 'vw_cita', 'vw_caso', 'vw_evento_conversion', 'vw_uso_ia'] loop
    execute format('alter table %I enable row level security', t);
    execute format('grant select, insert, update on %I to authenticated', t);
    execute format('revoke all on %I from anon', t);
  end loop;
  foreach t in array array['vw_contacto', 'vw_conversacion', 'vw_mensaje', 'vw_producto', 'vw_pedido', 'vw_pago', 'vw_cita', 'vw_caso', 'vw_evento_conversion', 'vw_uso_ia'] loop
    execute format('drop policy if exists %I on %I', t || '_del_inquilino', t);
    execute format(
      'create policy %I on %I for all to authenticated using (inquilino_id in (select m.inquilino_id from vw_miembro m where m.user_id = auth.uid())) with check (inquilino_id in (select m.inquilino_id from vw_miembro m where m.user_id = auth.uid()))',
      t || '_del_inquilino', t);
  end loop;
end $$;

drop policy if exists vw_miembro_propio on vw_miembro;
create policy vw_miembro_propio on vw_miembro for select to authenticated using (user_id = auth.uid());

drop policy if exists vw_inquilino_propio on vw_inquilino;
create policy vw_inquilino_propio on vw_inquilino for select to authenticated
  using (id in (select m.inquilino_id from vw_miembro m where m.user_id = auth.uid()));

-- ── Modo agencia (spec 036, fase 8) ──────────────────────────────────────────────────────────────────────────────
-- Una agencia opera los bots de sus clientes; cada cliente es un inquilino y, en la plataforma t25, un workspace.
--  * La asignación de personas a clientes tiene UNA fuente: `t25.workspace_personas`
--    (`tools/plataforma/migraciones/009_workspaces.sql`). Aquí no se copia: el cliente apunta a su workspace y
--    `vw_asignado` la lee. Dos listas de quién ve a quién divergen, y la que diverge es la que fuga.
--    SUPUESTO: la persona de t25 se identifica con el mismo id que la sesión (`auth.uid()`); si no, cambia la función.
--  * Lo de la agencia (versiones, marcas, casos, cambios, informes y la cadena) lo ve quien tiene asignado al cliente.
--    El dueño, solo su informe del mes.
--  * Las huellas de 8 palabras (RF-126) y las constancias de borrado (RF-143) no las lee ninguna sesión: las usa el
--    servidor de la plataforma, que las escribe con su rol declarado (C7).
--  * Sacar a un cliente (RF-143) es `delete from vw_inquilino`: todo lo suyo cae en cascada. La constancia no tiene
--    llave foránea, para sobrevivirlo, y los casos comunes no son de ningún cliente.
--  * Lo que este esquema NO hace: esconder el teléfono de quien escribe a la persona de la agencia. Lo hace el código
--    (la vista que devuelve la revisión), no una columna; y los plazos de 30 días y 6 meses los cumple el barrido.

alter table vw_inquilino add column if not exists workspace_id text;
-- `DatosAgencia`: requisitos con su huella, horario, vocabulario, versión activa, temas frenados y baja.
alter table vw_inquilino add column if not exists agencia jsonb;
alter table vw_contacto add column if not exists preferencias text[] not null default '{}';
alter table vw_contacto add column if not exists ultimo jsonb;
alter table vw_contacto add column if not exists ultimo_mensaje_en timestamptz;

create or replace function vw_asignado(i text) returns boolean language sql stable security definer
  set search_path = public, pg_temp as $$
  select exists (
    select 1 from vw_inquilino q join t25.workspace_personas wp on wp.workspace_id = q.workspace_id
     where q.id = i and wp.usuario_id = auth.uid()::text
  )
$$;

-- Una persona de alguna agencia: tiene asignado al menos un workspace.
create or replace function vw_de_la_agencia() returns boolean language sql stable security definer
  set search_path = public, pg_temp as $$
  select exists (select 1 from t25.workspace_personas wp where wp.usuario_id = auth.uid()::text)
$$;

-- RF-117: la versión del bot, una foto inmutable con huella. Volver atrás mueve el puntero; nada se reescribe.
create table if not exists vw_version (
  inquilino_id text not null references vw_inquilino(id) on delete cascade,
  id text not null,
  n int not null check (n > 0),
  huella text not null check (huella ~ '^[0-9a-f]{64}$'),
  contenido jsonb not null,
  creada_en timestamptz not null,
  por text not null,
  anterior text,
  primary key (inquilino_id, id),
  unique (inquilino_id, n)
);

create or replace function vw_inmutable() returns trigger language plpgsql as $$
begin
  raise exception '% no se modifica: se escribe otra fila', tg_table_name using errcode = 'check_violation';
end $$;
drop trigger if exists vw_version_inmutable on vw_version;
create trigger vw_version_inmutable before update on vw_version for each row execute function vw_inmutable();

-- RF-115: una respuesta marcada como mala, con su motivo de la lista. Sin nota: el texto no sale de su plazo.
create table if not exists vw_marca (
  inquilino_id text not null references vw_inquilino(id) on delete cascade,
  id text not null,
  wamid text not null,
  conversacion_id text not null,
  motivo text not null check (motivo in ('dato_incorrecto', 'invento', 'debio_traspasar', 'no_entendio', 'tono', 'fuera_de_tema')),
  por text not null,
  en timestamptz not null,
  version text,
  primary key (inquilino_id, id)
);

-- RF-119 a RF-124: los casos del cliente, como datos (turnos y aserciones). Uno de una conversación ya va redactado.
create table if not exists vw_caso_cliente (
  inquilino_id text not null references vw_inquilino(id) on delete cascade,
  id text not null,
  titulo text not null,
  turnos jsonb not null,
  espera jsonb not null,
  por text not null,
  en timestamptz not null,
  de_conversacion text,
  primary key (inquilino_id, id)
);

-- RF-125: los casos comunes son de la agencia, no de un cliente: no llevan `inquilino_id` y no caen con ninguno.
create table if not exists vw_caso_comun (
  id text primary key,
  titulo text not null,
  turnos jsonb not null,
  espera jsonb not null,
  por text not null,
  en timestamptz not null
);

-- RF-144 a RF-156: los cambios por encender, con el tipo que calculó el código y quién aprobó cada uno.
create table if not exists vw_cambio (
  inquilino_id text not null references vw_inquilino(id) on delete cascade,
  id text not null,
  version text,
  desde text,
  tema text,
  tipos text[] not null check (tipos <@ array['ajuste', 'dato_negocio', 'comportamiento']),
  escrito_por text not null,
  creado_en timestamptz not null,
  aprobaciones jsonb not null default '{}'::jsonb,
  estado text not null check (estado in ('pendiente', 'encendido', 'descartado')),
  encendido_en timestamptz,
  primary key (inquilino_id, id)
);

-- RF-126: las huellas HMAC de los 8-gramas de un mensaje. Viven lo que vive su texto.
create table if not exists vw_huella (
  inquilino_id text not null references vw_inquilino(id) on delete cascade,
  id text not null,
  wa_id text not null,
  instante timestamptz not null,
  hs text[] not null,
  primary key (inquilino_id, id)
);

-- RF-140 y RF-147: el informe de cada mes de facturación, uno por mes.
create table if not exists vw_informe (
  inquilino_id text not null references vw_inquilino(id) on delete cascade,
  mes text not null check (mes ~ '^\d{4}-\d{2}$'),
  datos jsonb not null,
  generado_en timestamptz not null,
  primary key (inquilino_id, mes)
);

-- RF-114: la cadena de hashes del cliente, con los accesos de la agencia. Solo se agrega.
create table if not exists vw_eslabon (
  inquilino_id text not null references vw_inquilino(id) on delete cascade,
  seq int not null check (seq > 0),
  instante timestamptz not null,
  tipo text not null check (tipo in ('MENSAJE_ENTRANTE', 'MENSAJE_SALIENTE', 'TAREA_A2A', 'ACCION_DUENO', 'CANAL', 'ACCESO_AGENCIA')),
  ref text not null,
  huella text not null,
  actor text not null,
  datos jsonb not null default '{}'::jsonb,
  anterior text not null,
  hash text not null,
  primary key (inquilino_id, seq),
  unique (inquilino_id, hash)
);

-- RF-143: lo único que queda de un cliente que salió. Sin llave foránea: sobrevive a su borrado. Firmada (Ed25519).
create table if not exists vw_constancia_borrado (
  inquilino_id text not null,
  en timestamptz not null,
  constancia jsonb not null,
  firma text not null,
  primary key (inquilino_id, en)
);

do $$
declare t text;
begin
  foreach t in array array['vw_version', 'vw_marca', 'vw_caso_cliente', 'vw_caso_comun', 'vw_cambio', 'vw_huella', 'vw_informe', 'vw_eslabon', 'vw_constancia_borrado'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from anon, authenticated', t);
  end loop;
  -- Lo de la agencia: quien tiene asignado al cliente. La cadena y las versiones no se reescriben: sin update ni delete.
  foreach t in array array['vw_version', 'vw_marca', 'vw_caso_cliente', 'vw_cambio', 'vw_informe', 'vw_eslabon'] loop
    execute format('drop policy if exists %I on %I', t || '_asignado', t);
    execute format('create policy %I on %I for all to authenticated using (vw_asignado(inquilino_id)) with check (vw_asignado(inquilino_id))', t || '_asignado', t);
    execute format('grant select, insert on %I to authenticated', t);
  end loop;
  foreach t in array array['vw_marca', 'vw_caso_cliente', 'vw_cambio'] loop
    execute format('grant update on %I to authenticated', t);
  end loop;
  -- La persona de la agencia lee las conversaciones de los clientes que tiene asignados (RF-112), además del dueño.
  foreach t in array array['vw_conversacion', 'vw_mensaje', 'vw_caso'] loop
    execute format('drop policy if exists %I on %I', t || '_asignado', t);
    execute format('create policy %I on %I for select to authenticated using (vw_asignado(inquilino_id))', t || '_asignado', t);
  end loop;
end $$;

drop policy if exists vw_informe_del_dueno on vw_informe;
create policy vw_informe_del_dueno on vw_informe for select to authenticated
  using (inquilino_id in (select m.inquilino_id from vw_miembro m where m.user_id = auth.uid()));

drop policy if exists vw_caso_comun_de_la_agencia on vw_caso_comun;
create policy vw_caso_comun_de_la_agencia on vw_caso_comun for all to authenticated using (vw_de_la_agencia()) with check (vw_de_la_agencia());
grant select, insert on vw_caso_comun to authenticated;
