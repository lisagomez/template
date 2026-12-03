-- Spec 021, D-3: el total de cada tablero, que la plataforma calcula SOLO con sus sprints visibles y dice de cuántos.
-- La capa no lo vuelve a sumar desde los sprints.
{{ config(materialized='view', schema='jira') }}
with f as (select unnest(tableros) as t, calculado from {{ jira_fuente() }})
select
  t.tablero as tablero, t.proyecto as proyecto,
  t.nombre || ' · #' || t.tablero as tablero_nombre,
  cast(cast(calculado as timestamp) as date) as datos,
  t.visible as visible, coalesce(t.motivo, 'visible') as motivo,
  t.sprints.visibles as sprints_visibles, t.sprints.total as sprints_total,
  t.comprometido.puntos as comprometido_puntos, t.terminado.puntos as terminado_puntos, t.arrastre.puntos as arrastre_puntos,
  t.terminado.tickets as terminado_tickets
from f
