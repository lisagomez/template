-- Horas que el negocio necesita por área cada mes, en función de los clientes activos y nuevos del caso (todos sus libros).
with f as (
    select caso_id, terminos, escenario, corrida_id, mes, max(tipo_dato) as tipo_dato,
           sum(clientes_activos) as clientes_activos, sum(clientes_nuevos) as clientes_nuevos
    from {{ ref('stg_motor_finanzas_mensual') }}
    group by 1, 2, 3, 4, 5
)
select f.caso_id, f.terminos, f.escenario, f.corrida_id, f.mes, f.tipo_dato, a.area_id, a.area,
       a.horas_base + a.horas_por_100_clientes * f.clientes_activos / 100.0 + a.horas_por_10_nuevos * f.clientes_nuevos / 10.0 as horas_requeridas
from f join {{ ref('stg_areas') }} a on a.caso_id = f.caso_id
