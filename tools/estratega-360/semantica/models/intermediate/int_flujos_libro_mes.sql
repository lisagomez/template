-- El libro de efectivo agregado por libro y mes de caja (fecha valor): lo que cada puente compara contra el motor.
select caso_id, terminos, escenario, libro_id, fecha_valor as mes,
       sum(case when direccion = 'entrada' then monto_mxn else 0 end)                         as cash_inflow,
       sum(case when direccion = 'salida' then monto_mxn else 0 end)                          as cash_outflow,
       sum(case when not restringido then monto_firmado_mxn else 0 end)                       as neto_no_restringido,
       sum(case when restringido then monto_firmado_mxn else 0 end)                           as neto_restringido,
       sum(case when actividad = 'operacion' then monto_firmado_mxn else 0 end)               as neto_operativo,
       sum(case when es_intercompania and actividad = 'operacion' and direccion = 'entrada' then monto_mxn else 0 end) as ic_entradas_op,
       sum(case when es_intercompania and actividad = 'operacion' and direccion = 'salida' then monto_mxn else 0 end)  as ic_salidas_op
from {{ ref('stg_motor_movimientos') }}
group by 1, 2, 3, 4, 5
