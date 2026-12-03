-- Spec 021, RF-30 y RF-33: el instante de la última actualización correcta, para que el Estudio diga junto a cada
-- métrica de qué fecha son sus datos y si tienen más de 48 h. Sin Jira, ningún renglón.
{{ config(materialized='view', schema='jira') }}
select 'jira' as fuente, cast(cast(calculado as timestamp) as date) as dia, epoch(cast(calculado as timestamp)) as actualizada_epoch
from {{ jira_fuente() }}
where calculado is not null
