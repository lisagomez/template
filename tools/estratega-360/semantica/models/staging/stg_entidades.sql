select caso_id, entidad_id, {{ clave('caso_id', 'entidad_id') }} as entidad_key, nombre, tipo, nullif(padre_id, '') as padre_id,
       pct_padre, figura, iva, rol, responsabilidad
from {{ ref('entidades') }}
