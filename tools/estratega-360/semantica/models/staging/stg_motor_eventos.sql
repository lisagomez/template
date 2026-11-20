select caso_id, terminos, escenario, {{ corrida_id() }} as corrida_id, mes, tipo as tipo_evento, ref, valor, texto
from {{ ref('motor_eventos') }}
