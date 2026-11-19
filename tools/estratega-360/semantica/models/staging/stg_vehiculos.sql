select caso_id, vehiculo_id, {{ clave('caso_id', 'vehiculo_id') }} as vehiculo_key, nombre as vehiculo, comision_canal
from {{ ref('vehiculos') }}
