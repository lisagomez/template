select distinct f.caso_id, f.mes, year(f.mes) as anio, quarter(f.mes) as trimestre, f.mes <= c.corte as es_real
from {{ ref('stg_motor_finanzas_mensual') }} f join {{ ref('stg_casos') }} c using (caso_id)
