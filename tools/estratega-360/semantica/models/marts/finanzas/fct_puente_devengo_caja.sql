-- El hilo entre los relojes, por libro y mes (método, cash-inflow-outflow §2-§3):
--   cobro: cobros operativos = IC de servicios − castigos − ΔCxC + ΔAnticipos
--   pago:  pagos operativos  = (costo de atención + opex) − ΔCxP + ΔInventario − ΔBono por pagar
--                              − ΔRetenciones por enterar + impuestos pagados
--   saldo: caja = caja inicial + Σ movimientos no restringidos (y la restringida con los suyos)
-- Los Δ son contra el mes anterior; el primer mes, contra el saldo inicial del libro (bono y retenciones parten de 0).
with f as (
    select f.*, l.caja_inicial, l.cxc_inicial, l.cxp_inicial, l.anticipos_inicial, l.inventario_inicial, l.fondo_inicial
    from {{ ref('fct_finanzas_mensual') }} f
    join {{ ref('stg_libros') }} l on l.caso_id = f.caso_id and l.libro_id = f.libro_id
),
d as (
    select *,
           cxc - coalesce(lag(cxc) over w, cxc_inicial)                         as delta_cxc,
           anticipos - coalesce(lag(anticipos) over w, anticipos_inicial)       as delta_anticipos,
           cxp - coalesce(lag(cxp) over w, cxp_inicial)                         as delta_cxp,
           inventario - coalesce(lag(inventario) over w, inventario_inicial)    as delta_inventario,
           bono_por_pagar - coalesce(lag(bono_por_pagar) over w, 0)             as delta_bono_por_pagar,
           retenciones_por_enterar - coalesce(lag(retenciones_por_enterar) over w, 0) as delta_retenciones
    from f
    window w as (partition by caso_id, terminos, escenario, libro_id order by mes)
),
j as (
    select d.*, coalesce(m.neto_no_restringido, 0) as neto_no_restringido, coalesce(m.neto_restringido, 0) as neto_restringido,
           coalesce(m.neto_operativo, 0) as flujo_operativo_movimientos,
           least(coalesce(m.ic_entradas_op, 0), coalesce(m.ic_salidas_op, 0)) as intercompania_mismo_libro
    from d
    left join {{ ref('int_flujos_libro_mes') }} m
           on m.caso_id = d.caso_id and m.terminos = d.terminos and m.escenario = d.escenario and m.libro_id = d.libro_id and m.mes = d.mes
)
select finanzas_mes_id, caso_id, terminos, escenario, corrida_id, libro_id, libro_key, mes, tipo_dato,
       ingreso_contratado, castigos, delta_cxc, delta_anticipos, cobros_operativos,
       ingreso_contratado - castigos - delta_cxc + delta_anticipos - cobros_operativos as residuo_cobro,
       costo_atencion + opex as costos_devengados, delta_cxp, delta_inventario, delta_bono_por_pagar, delta_retenciones,
       impuestos_pagados, pagos_operativos,
       costo_atencion + opex - delta_cxp + delta_inventario - delta_bono_por_pagar - delta_retenciones + impuestos_pagados
           - pagos_operativos as residuo_pago,
       intercompania_mismo_libro,
       caja, caja_inicial + sum(neto_no_restringido) over a as caja_conciliada,
       caja_restringida, fondo_inicial + sum(neto_restringido) over a as caja_restringida_conciliada,
       fco, flujo_operativo_movimientos
from j
window a as (partition by caso_id, terminos, escenario, libro_id order by mes rows between unbounded preceding and current row)
