-- Resultados devengados, puente a caja y balance de cada libro, por mes y corrida.
--   ingresos            = IC del libro (incluye lo que cobra a otros libros: regalías, fees, licencias)
--   ingreso_contratado  = IC de servicios a terceros = ingresos − intercompañía = producción bruta − ajustes contractuales
-- El ajuste contractual (lista → tarifa) es contra-ingreso: nunca toca caja. Los castigos sí (no se cobran).
select {{ clave('f.caso_id', 'f.terminos', 'f.escenario', 'f.libro_id', 'f.mes') }} as finanzas_mes_id,
       f.*,
       f.mes                                                as fecha_mes,
       f.comisiones_aliados + f.comision_cro                as comisiones,
       f.ingresos - f.intercompania_ingresos                as ingreso_contratado,
       f.produccion_bruta - f.intercompania_ingresos        as produccion_bruta_servicios,
       f.ingresos - f.costo_directo                         as utilidad_bruta,
       f.mrr * 12                                           as arr,
       f.ebitda - f.intercompania_ingresos + f.intercompania_cargos as ebitda_sin_intercompania,
       f.dividendos + f.dividendos_minoritarios             as dividendos_total
from {{ ref('stg_motor_finanzas_mensual') }} f
