-- El reloj de caja, movimiento por movimiento (método, cash-inflow-outflow §7-§8). Público y con contrato.
--   fecha_valor   el mes en que el dinero entra o sale del banco: el que manda para liquidez;
--   mes_servicio  el mes del servicio que originó el cobro: el que mide la calidad de cobranza (por cohorte).
-- Signo: inflow y outflow son magnitudes positivas; `monto_firmado_mxn` lleva + entrada / − salida.
-- `actividad` es la vista gerencial y `actividad_nif` la del estado NIF B-2 (p. ej. la renta va a financiamiento).
with m as (
    select m.*, c.inicio,
           -- entrada operativa de un tercero con origen, sin anticipos no aplicados
           m.direccion = 'entrada' and m.actividad = 'operacion' and not m.es_intercompania and not m.es_anticipo_no_aplicado
               and m.mes_servicio is not null as cobro_con_origen
    from {{ ref('stg_motor_movimientos') }} m
    join {{ ref('stg_casos') }} c on c.caso_id = m.caso_id
)
select movimiento_id, caso_id, terminos, escenario, corrida_id, libro_id, libro_key, entidad_id, entidad_key,
       fecha_valor, mes_servicio, direccion, actividad, actividad_nif, categoria, contraparte, contraparte_tipo,
       es_intercompania, es_anticipo_no_aplicado, restringido, monto_mxn, monto_firmado_mxn,
       -- cobro de un servicio del horizonte: el que cuenta en el cobrado por cohorte
       cobro_con_origen and mes_servicio >= inicio as es_cobro_de_servicio,
       -- cobro de la cartera de antes del inicio del caso (su IC no está en el horizonte: no tiene contra qué medirse)
       cobro_con_origen and mes_servicio < inicio  as es_cobro_cartera_inicial
from m
