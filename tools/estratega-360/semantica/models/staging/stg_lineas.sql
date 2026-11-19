select caso_id, linea_id, {{ clave('caso_id', 'linea_id') }} as linea_key, segmento_id, nombre as linea, lanzamiento,
       activos0, leads0, crec, conv, mercado, churn, cac, share_aliado
from {{ ref('lineas') }}
