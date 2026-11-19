-- El libro de efectivo: un movimiento por fila, en su fecha valor, con su mes de servicio de origen (si lo tiene).
select movimiento_id, caso_id, terminos, escenario, {{ corrida_id() }} as corrida_id, fecha_valor, mes_servicio,
       libro_id, {{ clave('caso_id', 'libro_id') }} as libro_key, entidad_id, {{ clave('caso_id', 'entidad_id') }} as entidad_key,
       direccion, actividad, actividad_nif, categoria, contraparte, contraparte_tipo,
       es_intercompania, es_anticipo_no_aplicado, restringido, monto_mxn, monto_firmado_mxn
from {{ ref('motor_movimientos') }}
