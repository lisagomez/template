select {{ clave('caso_id', 'terminos', 'escenario', 'linea_id', 'oferta_id', 'mes') }} as oferta_mes_id, i.*, i.mes as fecha_mes
from {{ ref('int_linea_oferta_mensual') }} i
