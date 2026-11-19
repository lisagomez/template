-- El plan de vida de cada parte contra lo que el modelo le paga (neto del ISR adicional de dividendos), en los años
-- que lee el motor: hoy (corte + 1), a 3 años (corte + 3) y al fin del horizonte; más 2029 con su nombre, que es el
-- que pide el tablero de socios. `fecha_valuacion` (constante por caso) deja a MetricFlow agregarlo en el tiempo.
with anual as (select * from {{ ref('fct_retribucion_anual') }}),
partes as (select distinct caso_id, participante_id from {{ ref('stg_terminos') }}),
corridas as (select * from {{ ref('dim_corrida') }}),
base as (
    select k.corrida_id, k.caso_id, k.terminos, k.escenario, p.participante_id, c.inicio_vp, c.anio_hoy, c.anio_3a, c.anio_fin
    from corridas k
    join partes p on p.caso_id = k.caso_id
    join {{ ref('dim_caso') }} c on c.caso_id = k.caso_id
),
x as (
    select b.*,
           coalesce(sum(case when a.anio = b.anio_hoy then a.promedio_mensual end), 0) as ingreso_mensual_hoy,
           coalesce(sum(case when a.anio = b.anio_3a then a.promedio_mensual end), 0)  as ingreso_mensual_3a,
           coalesce(sum(case when a.anio = b.anio_fin then a.promedio_mensual end), 0) as ingreso_mensual_fin,
           coalesce(sum(case when a.anio = 2029 then a.promedio_mensual end), 0)      as ingreso_mensual_2029,
           coalesce(sum(a.dividendo - a.isr_dividendo_retenido), 0)                    as dividendos_netos
    from base b
    left join anual a on a.caso_id = b.caso_id and a.terminos = b.terminos and a.escenario = b.escenario
                     and a.participante_id = b.participante_id
    group by all
)
select {{ clave('x.caso_id', 'x.terminos', 'x.escenario', 'x.participante_id') }} as fila_id,
       x.corrida_id, x.caso_id, x.terminos, x.escenario, x.participante_id, {{ clave('x.caso_id', 'x.participante_id') }} as participante_key,
       x.inicio_vp as fecha_valuacion, x.anio_hoy, x.anio_3a, x.anio_fin,
       pv.objetivo_mensual_hoy, pv.objetivo_mensual_3a, pv.patrimonio_objetivo_10a,
       x.ingreso_mensual_hoy, x.ingreso_mensual_3a, x.ingreso_mensual_fin, x.ingreso_mensual_2029,
       x.ingreso_mensual_hoy / nullif(pv.objetivo_mensual_hoy, 0) as cobertura_hoy,
       x.ingreso_mensual_3a / nullif(pv.objetivo_mensual_3a, 0)   as cobertura_3a,
       coalesce(t.valor_terminal, 0) + x.dividendos_netos         as patrimonio_fin,
       (coalesce(t.valor_terminal, 0) + x.dividendos_netos) / nullif(pv.patrimonio_objetivo_10a, 0) as cobertura_patrimonio
from x
left join {{ ref('stg_plan_vida') }} pv on pv.caso_id = x.caso_id and pv.participante_id = x.participante_id
left join {{ ref('stg_motor_valor_terminal') }} t
       on t.caso_id = x.caso_id and t.terminos = x.terminos and t.escenario = x.escenario and t.participante_id = x.participante_id
