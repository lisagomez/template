-- NOVA por línea y año: economía unitaria para priorizar línea, oferta, vehículo y adquisición.
-- La nómina de adquisición del caso (todos sus libros) se carga al CAC en proporción a los clientes nuevos.
with m as (select *, year(mes) as anio from {{ ref('fct_linea_mensual') }}),
adq as (
    select caso_id, terminos, escenario, year(mes) as anio, sum(nomina_adquisicion) as nomina_adquisicion, sum(clientes_nuevos) as nuevos_caso
    from {{ ref('fct_finanzas_mensual') }} group by 1, 2, 3, 4
),
a as (
    select caso_id, terminos, escenario, corrida_id, anio, linea_id, linea_key, segmento_id,
           sum(ingresos) as ingresos, sum(mrr) as mrr_suma, sum(setup) as setup, sum(nuevos) as nuevos, sum(bajas) as bajas,
           avg(activos) as activos_promedio, sum(adquisicion) as adquisicion, sum(costo_directo) as costo_directo,
           sum(comisiones) as comisiones, sum(contribucion) as contribucion,
           sum(adquisicion + comision_origen + comision_cro + honorario_setup) as adquisicion_directa,
           arg_max(activos, mes) as activos_cierre, arg_max(mrr, mes) as mrr_cierre
    from m group by 1, 2, 3, 4, 5, 6, 7, 8
),
u as (
    select a.*, d.linea, d.segmento,
           (a.adquisicion_directa + q.nomina_adquisicion * a.nuevos / nullif(q.nuevos_caso, 0)) / nullif(a.nuevos, 0) as cac_cargado,
           a.mrr_suma / nullif(a.activos_promedio * 12, 0) as arpa_mensual,
           a.bajas / nullif(a.activos_promedio * 12, 0)    as churn_mensual,
           a.adquisicion / nullif(a.nuevos, 0)             as cac,
           1 - a.costo_directo / nullif(a.ingresos, 0)     as margen_bruto,
           a.contribucion / nullif(a.ingresos, 0)          as margen_contribucion
    from a
    join {{ ref('dim_linea') }} d on d.caso_id = a.caso_id and d.linea_id = a.linea_id
    join adq q on q.caso_id = a.caso_id and q.terminos = a.terminos and q.escenario = a.escenario and q.anio = a.anio
)
select *,
       arpa_mensual * margen_bruto / nullif(churn_mensual, 0)                  as ltv,
       (arpa_mensual * margen_bruto / nullif(churn_mensual, 0)) / nullif(cac, 0) as ltv_cac,
       cac / nullif(arpa_mensual * margen_bruto, 0)                            as payback_meses
from u
