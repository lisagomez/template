select {{ clave('caso_id', 'terminos', 'escenario', 'linea_id', 'canal_id', 'mes') }} as adquisicion_mes_id, i.*, i.mes as fecha_mes
from {{ ref('int_adquisicion_canal_mensual') }} i
