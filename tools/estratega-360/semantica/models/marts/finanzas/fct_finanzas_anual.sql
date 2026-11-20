-- El año de cada libro: flujos sumados y saldos al cierre (último mes del año en el horizonte).
with m as (select *, year(mes) as anio from {{ ref('fct_finanzas_mensual') }}),
cierre as (
    select caso_id, terminos, escenario, libro_id, anio, mrr as mrr_cierre, clientes_activos as clientes_cierre, caja as caja_cierre,
           deuda as deuda_cierre, capital_contable as capital_contable_cierre, capital_trabajo as capital_trabajo_cierre,
           reserva_legal as reserva_legal_cierre, capital_social as capital_social_cierre, resultados_acumulados as resultados_acumulados_cierre,
           row_number() over (partition by caso_id, terminos, escenario, libro_id, anio order by mes desc) as k
    from m
)
select m.caso_id, m.terminos, m.escenario, m.corrida_id, m.libro_id, m.libro_key, m.anio,
       {{ clave('m.caso_id', 'm.terminos', 'm.escenario', 'm.libro_id', 'm.anio') }} as finanzas_anio_id,
       sum(m.produccion_bruta_servicios) as produccion_bruta, sum(m.ajustes_contractuales) as ajustes_contractuales,
       sum(m.ingreso_contratado) as ingreso_contratado, sum(m.ingresos) as ingresos, sum(m.castigos) as castigos,
       sum(m.costo_directo) as costo_directo, sum(m.adquisicion) as adquisicion, sum(m.comisiones) as comisiones,
       sum(m.gasto_fijo) as gasto_fijo, sum(m.bono_socios) as bono_socios, sum(m.ebitda) as ebitda, sum(m.depreciacion) as depreciacion,
       sum(m.intereses) as intereses, sum(m.isr) as isr, sum(m.ptu) as ptu, sum(m.utilidad_neta) as utilidad_neta, sum(m.capex) as capex,
       sum(m.dividendos_total) as dividendos, sum(m.aportaciones) as aportaciones,
       sum(m.cobros_operativos) as cobros_operativos, sum(m.pagos_operativos) as pagos_operativos, sum(m.fco) as fco, sum(m.fcl) as fcl,
       sum(m.ebitda) / nullif(sum(m.ingresos), 0)       as margen_ebitda,
       sum(m.utilidad_neta) / nullif(sum(m.ingresos), 0) as margen_neto,
       max(c.mrr_cierre) as mrr_cierre, max(c.clientes_cierre) as clientes_cierre, max(c.caja_cierre) as caja_cierre,
       max(c.deuda_cierre) as deuda_cierre, max(c.capital_contable_cierre) as capital_contable_cierre,
       max(c.capital_trabajo_cierre) as capital_trabajo_cierre, max(c.reserva_legal_cierre) as reserva_legal_cierre,
       max(c.capital_social_cierre) as capital_social_cierre, max(c.resultados_acumulados_cierre) as resultados_acumulados_cierre,
       bool_and(m.tipo_dato = 'real') as es_real
from m
left join cierre c on c.k = 1 and c.caso_id = m.caso_id and c.terminos = m.terminos and c.escenario = m.escenario
                   and c.libro_id = m.libro_id and c.anio = m.anio
group by 1, 2, 3, 4, 5, 6, 7
