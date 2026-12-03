-- Spec 021, RF-19: el backlog abierto por etiqueta, la foto del día de la actualización, con su antigüedad.
{{ config(materialized='view', schema='jira') }}
with f as (select unnest(backlog) as b from {{ jira_fuente() }})
select
  b.proyecto || '|' || coalesce(b.etiqueta, '') || '|' || b.mes as fila,
  b.proyecto as proyecto, b.etiqueta as etiqueta,
  cast(b.mes || '-01' as date) as mes,
  b.visible as visible, coalesce(b.motivo, 'visible') as motivo,
  b.tamano.tickets as tickets, b.tamano.puntos as puntos, b.tamano.sinEstimar as sin_estimar, b.sumaEdadDias as suma_edad_dias
from f
where b.etiqueta is not null
