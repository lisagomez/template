-- Cada pago a cada parte: fijo, sueldo, comisión, rev share, honorario, fee, bono y dividendo.
-- ISR adicional de dividendos (LISR 140): el motor lo retiene a socios internos y franquiciatarios. Sin catálogo de
-- partes en las semillas se reconoce así: socio de la holding (está en la cap table) o dueño de un libro que no es
-- el principal (la distribución de una unidad a su franquiciatario). La paridad de cobertura con el motor lo prueba.
with socios as (select distinct caso_id, participante_id from {{ ref('stg_motor_cap_table') }})
select {{ clave('p.caso_id', 'p.terminos', 'p.escenario', 'p.libro_id', 'p.mes', 'p.participante_id', 'p.concepto') }} as pago_id,
       p.*, p.mes as fecha_mes,
       case when p.concepto = 'dividendo' and (s.participante_id is not null or not l.principal) then p.monto * pol.isr_dividendo
            else 0 end as isr_dividendo_retenido,
       case when p.concepto in ('fijo', 'fee', 'sueldo') then 'fija'
            when p.concepto in ('comision', 'revshare', 'honorario') then 'variable mensual'
            when p.concepto = 'bono' then 'anual'
            else 'largo plazo' end as horizonte
from {{ ref('stg_motor_pagos_mensual') }} p
join {{ ref('stg_libros') }} l on l.caso_id = p.caso_id and l.libro_id = p.libro_id
join {{ ref('int_politica') }} pol on pol.caso_id = p.caso_id
left join socios s on s.caso_id = p.caso_id and s.participante_id = p.participante_id
