select *, tipo as tipo_dato, {{ corrida_id() }} as corrida_id, {{ clave('caso_id', 'libro_id') }} as libro_key,
       {{ clave('caso_id', 'linea_id') }} as linea_key
from {{ ref('motor_lineas_mensual') }}
