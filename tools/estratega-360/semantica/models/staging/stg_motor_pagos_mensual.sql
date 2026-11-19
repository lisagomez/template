select caso_id, terminos, escenario, {{ corrida_id() }} as corrida_id, mes, libro_id, {{ clave('caso_id', 'libro_id') }} as libro_key,
       participante_id, {{ clave('caso_id', 'participante_id') }} as participante_key, concepto, monto
from {{ ref('motor_pagos_mensual') }}
