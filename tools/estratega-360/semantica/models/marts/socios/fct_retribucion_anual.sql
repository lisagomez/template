select caso_id, terminos, escenario, corrida_id, year(mes) as anio, participante_id, participante_key,
       sum(case when concepto = 'fijo' then monto else 0 end)      as fijo,
       sum(case when concepto = 'sueldo' then monto else 0 end)    as sueldo,
       sum(case when concepto = 'fee' then monto else 0 end)       as fee,
       sum(case when concepto = 'comision' then monto else 0 end)  as comision,
       sum(case when concepto = 'revshare' then monto else 0 end)  as revshare,
       sum(case when concepto = 'honorario' then monto else 0 end) as honorario,
       sum(case when concepto = 'bono' then monto else 0 end)      as bono,
       sum(case when concepto = 'dividendo' then monto else 0 end) as dividendo,
       sum(isr_dividendo_retenido)                                 as isr_dividendo_retenido,
       sum(monto) - sum(isr_dividendo_retenido)                    as total_neto_dividendo,
       (sum(monto) - sum(isr_dividendo_retenido)) / 12.0           as promedio_mensual
from {{ ref('fct_retribucion_mensual') }}
group by 1, 2, 3, 4, 5, 6, 7
