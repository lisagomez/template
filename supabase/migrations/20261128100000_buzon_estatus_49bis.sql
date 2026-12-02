-- Spec 015, piloto del buzón de CFDI — enmienda del 2026-11-28, fase 8b (TAR-26): el estatus ante el SAT y la lista
-- del artículo 49 Bis del CFF.
--
-- RF-32: la base no consulta nada al SAT. Guarda el estatus que el despacho consultó POR SUS MEDIOS e importó, casado
-- al CFDI por folio fiscal exacto (RF-33: el casado lo hace la app con `buzon_documentos.uuid`; aquí entra ya con el
-- id del documento). RF-40: ningún campo de veredicto; la base guarda lo que dijo el SAT y cuándo se le preguntó.
--
-- RF-39: el último estatus «cancelado» o «no encontrado» bloquea la confirmación hasta que una persona lo marque como
-- revisado. La marca guarda cuándo, nunca quién (RF-21). Por eso esta migración redefine
-- `buzon_regla_de_confirmacion()` (nació en la fase 4), y también `buzon_retira_lo_de_la_pyme()` y
-- `buzon_cierra_el_piloto()`, para que el retiro y el cierre borren y cuenten lo nuevo (RF-4, RF-27, RF-29).
--
-- La lista del art. 49 Bis la captura una persona a partir del DOF: oficio, fecha de publicación, fuente y RFC
-- (RF-44 a RF-46). Ni nombres ni periodos: no hacen falta para la bandera.
--
-- Idempotente.

-- --- El estatus importado ----------------------------------------------------------------------------------------

create table if not exists public.buzon_importaciones_estatus (
  id uuid primary key default gen_random_uuid(),
  fuente text not null check (char_length(trim(fuente)) between 1 and 300),
  -- true cuando el archivo no trae la fecha de la consulta y la declaró quien importa: en pantalla se ve así.
  fecha_declarada boolean not null,
  huella text not null unique check (huella ~ '^sha256:[0-9a-f]{64}$'),
  asignados integer not null check (asignados >= 0),
  sin_asignar integer not null check (sin_asignar >= 0),
  importada_en timestamptz not null default now()
);

create table if not exists public.buzon_estatus (
  id uuid primary key default gen_random_uuid(),
  documento_id uuid not null references public.buzon_documentos (id) on delete cascade,
  importacion_id uuid not null references public.buzon_importaciones_estatus (id) on delete cascade,
  estatus text not null check (estatus in ('vigente', 'cancelado', 'no_encontrado')),
  consultado_el date not null,
  revisado_en timestamptz,
  unique (documento_id, importacion_id)
);
create index if not exists buzon_estatus_por_documento on public.buzon_estatus (documento_id);

-- Una consulta no puede ser del futuro ni de antes de que el CFDI existiera (RF-35). La app ya no lo asigna; la base
-- lo vuelve a exigir por si alguien llama a la API a mano. La marca de revisado la pone la base, una sola vez.
create or replace function public.buzon_regla_del_estatus()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare emitido text;
begin
  if tg_op = 'INSERT' then
    if new.revisado_en is not null then
      raise exception 'un estatus entra sin revisar: se revisa después de importarlo (RF-39)';
    end if;
    if new.consultado_el > current_date then
      raise exception 'la fecha de la consulta es del futuro: no se asigna';
    end if;
    select left(c ->> 'valor', 10) into emitido
      from public.buzon_documentos d, jsonb_array_elements(d.campos) c
      where d.id = new.documento_id and c ->> 'clave' = 'fecha' limit 1;
    if emitido ~ '^\d{4}-\d{2}-\d{2}$' and new.consultado_el < emitido::date then
      raise exception 'la consulta es anterior a la emisión del CFDI: no se asigna (RF-35)';
    end if;
    return new;
  end if;
  if old.revisado_en is not null then
    raise exception 'este estatus ya se revisó';
  end if;
  if new.revisado_en is null then
    raise exception 'solo se puede marcar el estatus como revisado';
  end if;
  new.revisado_en := now();
  return new;
end;
$$;
drop trigger if exists buzon_regla_del_estatus on public.buzon_estatus;
create trigger buzon_regla_del_estatus before insert or update on public.buzon_estatus
  for each row execute function public.buzon_regla_del_estatus();

-- Importar es TODO o NADA, con los permisos de quien llama (INVOKER: el RLS decide), como el listado 69-B.
create or replace function public.buzon_importa_estatus(fuente text, fecha_declarada boolean, huella text, sin_asignar integer, filas jsonb)
returns uuid
language plpgsql
set search_path = public, pg_temp
as $$
declare nueva uuid;
begin
  insert into public.buzon_importaciones_estatus (fuente, fecha_declarada, huella, asignados, sin_asignar)
  values (fuente, fecha_declarada, huella, jsonb_array_length(filas), sin_asignar)
  returning id into nueva;
  insert into public.buzon_estatus (documento_id, importacion_id, estatus, consultado_el)
  select (f ->> 'documento_id')::uuid, nueva, f ->> 'estatus', (f ->> 'consultado_el')::date from jsonb_array_elements(filas) f;
  return nueva;
end;
$$;

-- --- La lista del art. 49 Bis ------------------------------------------------------------------------------------

create table if not exists public.buzon_publicaciones_49bis (
  id uuid primary key default gen_random_uuid(),
  oficio text not null check (char_length(trim(oficio)) between 1 and 120),
  -- El art. 49 Bis rige desde el 2026-01-01 (reforma DOF 07-11-2025): no hay publicación anterior.
  publicada_el date not null check (publicada_el >= date '2026-01-01'),
  fuente text not null check (char_length(trim(fuente)) between 1 and 300),
  rfc text not null check (rfc ~ '^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$'),
  capturada_en timestamptz not null default now(),
  unique (oficio, rfc)
);
create index if not exists buzon_publicaciones_49bis_por_rfc on public.buzon_publicaciones_49bis (rfc);

create or replace function public.buzon_regla_del_49bis()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.publicada_el > current_date then
    raise exception 'la fecha de publicación en el DOF es del futuro';
  end if;
  return new;
end;
$$;
drop trigger if exists buzon_regla_del_49bis on public.buzon_publicaciones_49bis;
create trigger buzon_regla_del_49bis before insert on public.buzon_publicaciones_49bis
  for each row execute function public.buzon_regla_del_49bis();

-- --- Permisos: ver e importar los miembros; revisar, solo la marca ------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array['buzon_importaciones_estatus', 'buzon_estatus', 'buzon_publicaciones_49bis']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('drop policy if exists "miembro: ver" on public.%I', t);
    execute format('create policy "miembro: ver" on public.%I for select to authenticated using (public.buzon_soy_miembro())', t);
    execute format('drop policy if exists "miembro: importa" on public.%I', t);
    execute format('create policy "miembro: importa" on public.%I for insert to authenticated with check (public.buzon_soy_miembro())', t);
    execute format('grant select, insert on public.%I to authenticated', t);
  end loop;
end $$;
drop policy if exists "miembro: revisa" on public.buzon_estatus;
create policy "miembro: revisa" on public.buzon_estatus for update to authenticated
  using (public.buzon_soy_miembro()) with check (public.buzon_soy_miembro());
grant update (revisado_en) on public.buzon_estatus to authenticated;

-- --- El tiempo de estatus, aparte de la captura (RF-51, RF-52) ----------------------------------------------------
-- Puede ir vacío: el mes previo no se consultaba, y vacío no es cero.

alter table public.buzon_horas add column if not exists horas_estatus numeric(6, 2)
  check (horas_estatus is null or (horas_estatus >= 0 and horas_estatus <= 744));
grant update (horas_estatus) on public.buzon_horas to authenticated;

-- --- La confirmación: lo de la fase 4, más el bloqueo del RF-39 ---------------------------------------------------

create or replace function public.buzon_regla_de_confirmacion()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare rfc_de_la_pyme text;
begin
  if tg_op = 'INSERT' then
    if new.estado = 'confirmado' or new.confirmado_en is not null then
      raise exception 'un documento entra sin confirmar: se confirma después de revisarlo (RF-16)';
    end if;
    return new;
  end if;
  if old.estado = 'confirmado' then
    raise exception 'un CFDI confirmado ya no cambia';
  end if;
  if new.estado is distinct from old.estado then
    if old.estado <> 'en_revision' or new.estado not in ('confirmado', 'emparejada') then
      raise exception 'cambio de estado no permitido: % → %', old.estado, new.estado;
    end if;
  end if;
  if new.estado = 'confirmado' then
    if exists (select 1 from jsonb_array_elements(new.campos) c where coalesce((c ->> 'revisionHumana')::boolean, false)) then
      raise exception 'quedan campos por revisar: no se confirma (RF-17)';
    end if;
    if exists (select 1 from jsonb_array_elements(new.discrepancias) d where not coalesce((d ->> 'revisada')::boolean, false)) then
      raise exception 'quedan discrepancias entre el XML y la impresa sin revisar: no se confirma (RF-14, RF-17)';
    end if;
    select rfc into rfc_de_la_pyme from public.buzon_pymes where id = new.pyme_id;
    if exists (select 1 from jsonb_array_elements(new.campos) c
               where c ->> 'clave' = 'rfc_receptor' and upper(trim(c ->> 'valor')) <> rfc_de_la_pyme) then
      raise exception 'el receptor no es la pyme de este buzón: no se confirma aquí (RF-12)';
    end if;
    -- RF-39: manda el estatus de la consulta más reciente (RF-41); a igual fecha, el último importado.
    if exists (
      select 1 from (
        select e.estatus, e.revisado_en
        from public.buzon_estatus e join public.buzon_importaciones_estatus i on i.id = e.importacion_id
        where e.documento_id = new.id
        order by e.consultado_el desc, i.importada_en desc
        limit 1
      ) ultimo
      where ultimo.estatus in ('cancelado', 'no_encontrado') and ultimo.revisado_en is null
    ) then
      raise exception 'el último estatus importado dice «cancelado» o «no encontrado» y nadie lo ha revisado: no se confirma (RF-39, RF-17)';
    end if;
    new.confirmado_en := now();
  else
    new.confirmado_en := old.confirmado_en;
  end if;
  return new;
end;
$$;

-- --- Retiro y cierre: borran y cuentan también lo nuevo (RF-4, RF-27, RF-29) -------------------------------------

alter table public.buzon_constancias add column if not exists estatus_borrados integer not null default 0;
alter table public.buzon_constancias add column if not exists publicaciones_49bis_borradas integer not null default 0;

-- Revocar: los estatus caen en cascada con los documentos de la pyme; se cuentan antes.
create or replace function public.buzon_retira_lo_de_la_pyme()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare borrados integer; horas_borradas integer; estatus_borrados integer;
begin
  select count(*) into estatus_borrados from public.buzon_estatus e
    join public.buzon_documentos d on d.id = e.documento_id where d.pyme_id = new.pyme_id;
  delete from public.buzon_documentos where pyme_id = new.pyme_id;
  get diagnostics borrados = row_count;
  delete from public.buzon_horas where pyme_id = new.pyme_id;
  get diagnostics horas_borradas = row_count;
  insert into public.buzon_constancias (motivo, pyme_seudonimo, documentos_borrados, registros_de_horas_borrados, estatus_borrados)
  select 'retiro_de_consentimiento', p.seudonimo, borrados, horas_borradas, estatus_borrados from public.buzon_pymes p where p.id = new.pyme_id;
  return new;
end;
$$;
revoke execute on function public.buzon_retira_lo_de_la_pyme() from public, anon, authenticated;

-- Cerrar: además de lo de la fase 7, las importaciones de estatus y la lista del art. 49 Bis. `where true` a
-- propósito, por `pg_safeupdate` (ver la migración del cierre).
create or replace function public.buzon_cierra_el_piloto()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare documentos integer; horas integer; pymes integer; listados integer; estatus integer; publicaciones integer;
begin
  select count(*) into documentos from public.buzon_documentos;
  select count(*) into horas from public.buzon_horas;
  select count(*) into estatus from public.buzon_estatus;
  delete from public.buzon_pymes where true;
  get diagnostics pymes = row_count;
  delete from public.buzon_listas_69b where true;
  get diagnostics listados = row_count;
  delete from public.buzon_importaciones_estatus where true;
  delete from public.buzon_publicaciones_49bis where true;
  get diagnostics publicaciones = row_count;
  insert into public.buzon_constancias (motivo, pyme_seudonimo, documentos_borrados, registros_de_horas_borrados, pymes_borradas,
    listados_borrados, estatus_borrados, publicaciones_49bis_borradas)
  values ('cierre_del_piloto', null, documentos, horas, pymes, listados, estatus, publicaciones);
  return new;
end;
$$;
revoke execute on function public.buzon_cierra_el_piloto() from public, anon, authenticated;
