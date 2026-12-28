-- La regla de tres de la spec 022 (RF-8, RF-18): cuántos clientes tienen verificada una cápsula equivalente.
--
-- Cada capa avisa (cliente, clave, verificada) como un nodo `capsula_verificada` del grafo de soluciones: de solo
-- agregar y en la misma cadena. No lleva contenido. La clave es el sha256 de gene|razón|entidad del paquete y no trae
-- texto del cliente; el nodo solo dice ok o no, y hasta cuándo vale. Una reversión o una evidencia que caducó se avisa
-- con otro nodo: no se edita el anterior.
--
-- La función devuelve UN número y nada más. Cuenta la última marca de cada tenant para esa clave, si está en ok, no
-- caducó y el tenant no está de baja. Ver el grafo sigue con su RLS: cada tenant ve solo sus nodos.

create or replace function t25_priv.clientes_con_capsula(clave text) returns bigint
language sql stable security definer set search_path = t25, pg_temp as $$
  with ultima as (
    select distinct on (g.tenant_id) g.tenant_id, g.datos
    from t25.grafo g
    where g.clase = 'nodo' and g.tipo = 'capsula_verificada' and g.huella = clave and g.tenant_id is not null
    order by g.tenant_id, g.n desc
  )
  select count(*)
  from ultima u join t25.tenants t on t.id = u.tenant_id
  where coalesce((u.datos ->> 'ok')::boolean, false)
    and (t.baja is null or t.baja > now())
    and (u.datos ->> 'caduca' is null or (u.datos ->> 'caduca')::timestamptz > now())
$$;
grant execute on function t25_priv.clientes_con_capsula(text) to t25_superficie;
