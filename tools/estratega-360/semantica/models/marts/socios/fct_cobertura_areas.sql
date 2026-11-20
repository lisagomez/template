-- Escalabilidad: horas que el negocio necesita por área contra las que socios y aliados comprometen.
with asignadas as (select caso_id, area_id, sum(horas_mes) as horas_asignadas from {{ ref('stg_asignaciones') }} group by 1, 2)
select {{ clave('r.caso_id', 'r.terminos', 'r.escenario', 'r.mes', 'r.area_id') }} as cobertura_id, r.*, r.mes as fecha_mes,
       coalesce(a.horas_asignadas, 0) as horas_asignadas,
       coalesce(a.horas_asignadas, 0) / nullif(r.horas_requeridas, 0) as cobertura,
       greatest(0, r.horas_requeridas - coalesce(a.horas_asignadas, 0)) as horas_brecha
from {{ ref('int_horas_requeridas') }} r
left join asignadas a on a.caso_id = r.caso_id and a.area_id = r.area_id
