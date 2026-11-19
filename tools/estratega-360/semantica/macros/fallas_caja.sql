{# (a) Saldo, tolerancia CERO en centavos: caja = caja inicial + Σ movimientos no restringidos acumulados; y la
   restringida, con el fondo inicial y sus movimientos. #}
{% macro falla_saldo_caja() -%}
select {{ fila_falla('saldo_caja', 'caja', 'caja_conciliada', "'caja del motor contra caja inicial + Σ movimientos no restringidos'") }}
from {{ ref('fct_puente_devengo_caja') }} where round(caja, 2) <> round(caja_conciliada, 2)
union all
select {{ fila_falla('saldo_caja', 'caja_restringida', 'caja_restringida_conciliada', "'caja restringida contra fondo inicial + Σ movimientos restringidos'") }}
from {{ ref('fct_puente_devengo_caja') }} where round(caja_restringida, 2) <> round(caja_restringida_conciliada, 2)
{%- endmacro %}

{# (b) Puente de cobro: |IC de servicios − castigos − ΔCxC + ΔAnticipos − cobros operativos| ≤ 0.5 % del IC (+1 centavo). #}
{% macro falla_puente_cobro() -%}
select {{ fila_falla('puente_cobro', 'residuo_cobro', '0.005 * abs(ingreso_contratado) + 0.01', "'IC − castigos − ΔCxC + ΔAnticipos − cobros operativos'") }}
from {{ ref('fct_puente_devengo_caja') }}
where abs(residuo_cobro) > 0.005 * abs(ingreso_contratado) + 0.01
{%- endmacro %}

{# (c) Puente de pago: |(costo de atención + opex) − ΔCxP + ΔInventario − ΔBono − ΔRetenciones + impuestos pagados
   − pagos operativos| ≤ 1 % + 1 peso. El detalle trae la intercompañía que entra y sale del MISMO libro. #}
{% macro falla_puente_pago() -%}
select {{ fila_falla('puente_pago', 'residuo_pago', '0.01 * abs(costos_devengados) + 1',
        "'costos − ΔCxP + ΔInv − ΔBono − ΔRet + impuestos − pagos; intercompañía dentro del libro: ' || round(intercompania_mismo_libro, 2)") }}
from {{ ref('fct_puente_devengo_caja') }}
where abs(residuo_pago) > 0.01 * abs(costos_devengados) + 1
{%- endmacro %}

{# (d) Intercompañía consolidada: lo que un libro paga a otro lo cobra el otro el mismo mes (por caso y corrida). #}
{% macro falla_intercompania_consolidada() -%}
select {{ fila_falla('intercompania_consolidada', 'entradas - salidas', '0.01', "'Σ entradas − Σ salidas intercompañía del caso'", libro='null', mes='fecha_valor') }}
from (
    select caso_id, terminos, escenario, fecha_valor,
           sum(case when direccion = 'entrada' then monto_mxn else 0 end) as entradas,
           sum(case when direccion = 'salida' then monto_mxn else 0 end)  as salidas
    from {{ ref('fct_movimientos_efectivo') }} where es_intercompania group by 1, 2, 3, 4
) x
where abs(entradas - salidas) > 0.01
{%- endmacro %}

{# (e) El efectivo restringido (fondo de marketing) nunca es negativo. #}
{% macro falla_caja_restringida() -%}
select {{ fila_falla('caja_restringida', 'caja_restringida', '0', "'caja restringida negativa'") }}
from {{ ref('fct_finanzas_mensual') }} where caja_restringida < -0.005
{%- endmacro %}

{# El flujo operativo del motor (fco) es el neto de sus movimientos operativos: el reloj de caja y el estado cuadran. #}
{% macro falla_fco_movimientos() -%}
select {{ fila_falla('fco_movimientos', 'fco', 'flujo_operativo_movimientos', "'fco del motor contra Σ movimientos operativos'") }}
from {{ ref('fct_puente_devengo_caja') }} where abs(fco - flujo_operativo_movimientos) > 0.01
{%- endmacro %}

{# (j) Lo cobrado de una cohorte (mes de servicio) no pasa del 102 % de su IC, por libro: en caja, y en caja más los
   anticipos aplicados ese mes (lo que lee tasa_cobranza_neta; si el libro de efectivo empezara a traer los aplicados
   con su mes, aquí se vería el doble conteo). Una cohorte sin IC en el horizonte (la cartera de antes del inicio) no
   tiene contra qué compararse. #}
{% macro falla_cobrado_cohorte() -%}
with c as (
    select caso_id, terminos, escenario, libro_id, mes_servicio, sum(monto_mxn) as cobrado
    from {{ ref('fct_movimientos_efectivo') }} where es_cobro_de_servicio group by 1, 2, 3, 4, 5
),
x as (
    select f.caso_id, f.terminos, f.escenario, f.libro_id, f.mes, f.ingreso_contratado, f.anticipos_aplicados, coalesce(c.cobrado, 0) as cobrado
    from {{ ref('fct_finanzas_mensual') }} f
    left join c on c.caso_id = f.caso_id and c.terminos = f.terminos and c.escenario = f.escenario and c.libro_id = f.libro_id and c.mes_servicio = f.mes
)
select {{ fila_falla('cobrado_cohorte', 'cobrado', '1.02 * ingreso_contratado + 0.01', "'cobrado en caja por cohorte contra 1.02 × IC del mes de servicio'") }}
from x where cobrado > 1.02 * ingreso_contratado + 0.01
union all
select {{ fila_falla('cobrado_cohorte', 'cobrado + anticipos_aplicados', '1.02 * ingreso_contratado + 0.01', "'cobrado en caja + anticipos aplicados contra 1.02 × IC'") }}
from x where cobrado + anticipos_aplicados > 1.02 * ingreso_contratado + 0.01
{%- endmacro %}
