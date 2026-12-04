-- Spec 021, RF-15 a RF-17: un renglón por sprint cerrado en la ventana. Un sprint oculto por el mínimo de 3 personas
-- llega con su motivo y sin medidas: nadie puede sumarlo.
{{ config(materialized='view', schema='jira') }}
with f as (select unnest(sprints) as s from {{ jira_fuente() }})
select
  s.sprint as sprint, s.proyecto as proyecto, s.tablero as tablero,
  s.nombre || ' · #' || s.sprint as sprint_nombre,
  cast(cast(s.cierre as timestamp) as date) as cierre,
  s.visible as visible, coalesce(s.motivo, 'visible') as motivo,
  s.comprometido.puntos as comprometido_puntos, s.comprometido.tickets as comprometido_tickets,
  s.terminado.puntos as terminado_puntos, s.terminado.tickets as terminado_tickets, s.terminado.sinEstimar as terminado_sin_estimar,
  s.arrastre.puntos as arrastre_puntos, s.arrastre.tickets as arrastre_tickets
from f
