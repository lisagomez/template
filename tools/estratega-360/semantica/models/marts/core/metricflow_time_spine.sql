-- Calendario diario de MetricFlow: cubre del primer mes de servicio al fin del horizonte de todos los casos, con margen.
with r as (
    select cast(date_trunc('year', min(inicio)) - interval 2 year as date) as desde,
           cast(date_trunc('year', max(fin)) + interval 2 year as date)   as hasta
    from {{ ref('stg_casos') }}
)
select cast(unnest(generate_series(desde, hasta, interval 1 day)) as date) as date_day from r
