-- Una fila por caso × términos × escenario × libro × mes: resultados devengados, puente a caja y balance.
select *, tipo as tipo_dato, {{ corrida_id() }} as corrida_id, {{ clave('caso_id', 'libro_id') }} as libro_key
from {{ ref('motor_finanzas_mensual') }}
