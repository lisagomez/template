-- Spec 021, RF-18 y D-6: el tiempo de ciclo por etiqueta y mes, en medidas que se pueden sumar entre meses (suma de días y
-- tickets): la media sale de su razón, nunca de promediar medias.
{{ config(materialized='view', schema='jira') }}
with f as (select unnest(ciclo) as c from {{ jira_fuente() }})
select
  c.proyecto || '|' || coalesce(c.etiqueta, '') || '|' || c.mes as fila,
  c.proyecto as proyecto, c.etiqueta as etiqueta,
  cast(c.mes || '-01' as date) as mes,
  c.visible as visible, coalesce(c.motivo, 'visible') as motivo,
  c.tickets as tickets, c.sumaDias as suma_dias, c.sinInicio as sin_inicio
from f
where c.etiqueta is not null
