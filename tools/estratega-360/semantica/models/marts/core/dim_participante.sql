-- Las partes de cada caso. No hay catálogo de partes en las semillas (falta nombre, tipo, libro, aportaciones):
-- la lista sale de `terminos` y se completa con quien recibe pagos o valor terminal sin ser parte (el inversionista).
with ids as (
    select caso_id, participante_id from {{ ref('stg_terminos') }}
    union select caso_id, participante_id from {{ ref('stg_motor_pagos_mensual') }}
    union select caso_id, participante_id from {{ ref('stg_motor_valor_terminal') }}
),
socios as (select distinct caso_id, participante_id from {{ ref('stg_motor_cap_table') }}),
partes as (select distinct caso_id, participante_id from {{ ref('stg_terminos') }})
select i.caso_id, i.participante_id, {{ clave('i.caso_id', 'i.participante_id') }} as participante_key,
       s.participante_id is not null as es_socio_holding,
       p.participante_id is not null as es_parte,
       case when s.participante_id is not null then 'socio de la holding' when p.participante_id is not null then 'parte' else 'externo' end as clase,
       pv.objetivo_mensual_hoy, pv.objetivo_mensual_3a, pv.patrimonio_objetivo_10a, pv.horizonte_salida_anios,
       pv.tolerancia_riesgo, pv.prioridad, pv.dedicacion, pv.nota as nota_plan_vida
from ids i
left join socios s on s.caso_id = i.caso_id and s.participante_id = i.participante_id
left join partes p on p.caso_id = i.caso_id and p.participante_id = i.participante_id
left join {{ ref('stg_plan_vida') }} pv on pv.caso_id = i.caso_id and pv.participante_id = i.participante_id
