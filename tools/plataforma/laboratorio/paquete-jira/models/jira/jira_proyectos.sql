-- Spec 021: los proyectos elegidos. Solo dan su nombre a las demás vistas; ninguna medida vive aquí.
{{ config(materialized='view', schema='jira') }}
with f as (select unnest(proyectos) as p from {{ jira_fuente() }})
select p.proyecto as proyecto, p.nombre || ' (' || p.proyecto || ')' as proyecto_nombre, p.visible as visible
from f
