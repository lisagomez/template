select caso_id, linea_id, monetizacion_id, nombre as monetizacion, modalidad, recurrencia, precio, ajuste_pct, descuento_pct,
       pagador_id, costo_var_pct, anticipo_pct, devengo_tipo, devengo_meses
from {{ ref('monetizaciones') }}
