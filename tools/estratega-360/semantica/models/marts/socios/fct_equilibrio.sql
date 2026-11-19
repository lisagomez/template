-- Índice de equilibrio: lo que cada parte recibe contra lo que aporta, en valor presente al mes siguiente al corte.
-- Quien arriesga capital se compara contra el grupo que arriesga; quien no, contra 1.0.
--   vp_recibe se RECALCULA aquí: pagos desde el inicio del valor presente + valor terminal, a la tasa mensual del WACC.
--   vp_aporta y el grupo de riesgo NO se pueden recalcular: las semillas no traen el catálogo de partes (tarifa,
--   horas, efectivo, IP, red, arriesga_capital). Se toman del motor (vp_aporta) y se infieren de él (el grupo: la
--   parte cuya referencia en el motor no es 1.0). La paridad prueba que el resto, recalculado, da lo mismo.
with c as (
    select d.caso_id, d.inicio_vp, d.fin, power(1 + p.wacc, 1.0 / 12) - 1 as r
    from {{ ref('dim_caso') }} d join {{ ref('int_politica') }} p using (caso_id)
),
pagos as (
    select p.caso_id, p.terminos, p.escenario, p.participante_id,
           sum(p.monto / power(1 + c.r, date_diff('month', c.inicio_vp, p.mes))) as vp_pagos
    from {{ ref('stg_motor_pagos_mensual') }} p join c using (caso_id)
    where p.mes >= c.inicio_vp
    group by 1, 2, 3, 4
),
terminal as (
    select t.caso_id, t.terminos, t.escenario, t.participante_id,
           t.valor_terminal / power(1 + c.r, greatest(0, date_diff('month', c.inicio_vp, c.fin))) as vp_terminal
    from {{ ref('stg_motor_valor_terminal') }} t join c using (caso_id)
),
partes as (
    select caso_id, terminos, participante_id, vp_aporta, banda as banda_motor,
           coalesce(abs((vp_recibe / nullif(vp_aporta, 0)) / nullif(equilibrio, 0) - 1) > 1e-3, false) as arriesga_capital
    from {{ ref('stg_motor_equilibrio') }}
),
calc as (
    select k.corrida_id, k.caso_id, k.terminos, k.escenario, p.participante_id, p.arriesga_capital, p.vp_aporta,
           coalesce(g.vp_pagos, 0) + coalesce(t.vp_terminal, 0) as vp_recibe
    from {{ ref('dim_corrida') }} k
    join partes p on p.caso_id = k.caso_id and p.terminos = k.terminos
    left join pagos g on g.caso_id = k.caso_id and g.terminos = k.terminos and g.escenario = k.escenario and g.participante_id = p.participante_id
    left join terminal t on t.caso_id = k.caso_id and t.terminos = k.terminos and t.escenario = k.escenario and t.participante_id = p.participante_id
),
grupo as (
    select corrida_id, sum(vp_recibe) / nullif(sum(vp_aporta), 0) as ratio_grupo from calc where arriesga_capital group by 1
),
e as (
    select c.*, c.vp_recibe / nullif(c.vp_aporta, 0) as ratio,
           case when c.arriesga_capital then g.ratio_grupo else 1.0 end as referencia
    from calc c left join grupo g using (corrida_id)
)
select {{ clave('e.caso_id', 'e.terminos', 'e.escenario', 'e.participante_id') }} as fila_id,
       e.*, {{ clave('e.caso_id', 'e.participante_id') }} as participante_key, d.inicio_vp as fecha_valuacion,
       e.ratio / nullif(e.referencia, 0) as equilibrio,
       case when e.ratio / nullif(e.referencia, 0) < {{ var('banda_min') }} then 'debajo'
            when e.ratio / nullif(e.referencia, 0) > {{ var('banda_max') }} then 'arriba'
            else 'equilibrado' end as banda
from e join {{ ref('dim_caso') }} d using (caso_id)
