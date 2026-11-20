{# (f) Balance: |activo − pasivo − capital contable| ≤ 1 centavo en cada libro y mes (el método pide ≤ 1 peso; el motor
   ya cierra al centavo y lleva su `redondeo` aparte, así que se aprieta). #}
{% macro falla_balance() -%}
select {{ fila_falla('balance', 'activo_total - pasivo_total - capital_contable', '0.01', "'activo − pasivo − capital contable'") }}
from {{ ref('fct_finanzas_mensual') }} where round(abs(activo_total - pasivo_total - capital_contable), 2) > 0.01
{%- endmacro %}

{# (g) Los meses reales no cambian con los términos ni con el escenario: solo cambia la proyección. Se compara cada
   mes real de cada libro entre TODAS las corridas del caso (sin elegir una de referencia), incluido su tipo. #}
{% macro falla_reales_entre_corridas() -%}
{%- set cols = ['ingresos', 'castigos', 'ebitda', 'utilidad_neta', 'cobros_operativos', 'pagos_operativos', 'fco', 'caja', 'cxc', 'cxp', 'anticipos', 'inventario', 'deuda', 'capital_contable'] -%}
select {{ fila_falla('reales_entre_corridas', 'dif', '0.01', "'columnas que difieren: ' || columnas", terminos='null', escenario='null') }}
from (
    select caso_id, libro_id, mes,
           greatest({% for c in cols %}max({{ c }}) - min({{ c }}){% if not loop.last %}, {% endif %}{% endfor %}) as dif,
           count(distinct tipo_dato) as tipos,
           concat_ws(' ', case when count(distinct tipo_dato) > 1 then 'tipo_dato' end
               {%- for c in cols %}, case when max({{ c }}) - min({{ c }}) > 0.01 then '{{ c }}' end{% endfor %}) as columnas
    from {{ ref('fct_finanzas_mensual') }} f
    where exists (select 1 from {{ ref('fct_finanzas_mensual') }} r
                  where r.tipo_dato = 'real' and r.caso_id = f.caso_id and r.libro_id = f.libro_id and r.mes = f.mes)
    group by 1, 2, 3
) x
where dif > 0.01 or tipos > 1
{%- endmacro %}

{# (h) LGSM 19 y 20.
   lgsm_19_ejercicios_anteriores: no se reparte en un año que abre con pérdidas acumuladas sin absorber (el resultado
     acumulado al cierre del ejercicio anterior, el que aprueba la asamblea, es negativo);
   lgsm_19_resultados: no se decreta dividendo sin resultado acumulado positivo antes del decreto;
   lgsm_20_reserva: la reserva legal no pasa de la quinta parte del capital social (+1 peso). #}
{% macro falla_lgsm() -%}
with f as (select * from {{ ref('fct_finanzas_mensual') }}),
cierre as (select caso_id, terminos, escenario, libro_id, year(mes) as anio, resultados_acumulados as ra_cierre from f where month(mes) = 12)
select {{ fila_falla('lgsm_19_ejercicios_anteriores', 'c.ra_cierre', '0',
        "'dividendo de ' || round(f.dividendos, 2) || ' con resultado acumulado al cierre del año anterior de ' || round(c.ra_cierre, 2)",
        caso='f.caso_id', terminos='f.terminos', escenario='f.escenario', libro='f.libro_id', mes='f.mes') }}
from f join cierre c on c.caso_id = f.caso_id and c.terminos = f.terminos and c.escenario = f.escenario
                    and c.libro_id = f.libro_id and c.anio = year(f.mes) - 1
where f.dividendos > 0 and c.ra_cierre < 0
union all
select {{ fila_falla('lgsm_19_resultados', 'resultados_acumulados + dividendos', '0', "'dividendo sin resultado acumulado positivo antes del decreto'") }}
from f where dividendos > 0 and resultados_acumulados + dividendos <= 0
union all
select {{ fila_falla('lgsm_20_reserva', 'reserva_legal', '0.20 * capital_social + 1', "'reserva legal sobre la quinta parte del capital social'") }}
from f where reserva_legal > 0.20 * capital_social + 1
{%- endmacro %}

{# (k) Lo que paga un libro por un concepto intercompañía con base `cobros_aplicados` (regalía, fondo) es su
   porcentaje × los cobros aplicados del MISMO mes de ese libro (desde su `desde`), al centavo.
   El porcentaje de la regalía puede moverlo la corrida: en meses reales rige el de la definición (los términos solo
   corren hacia adelante del corte); en meses de plan, el `regalia_que_paga_su_libro` de las partes de ese libro en
   esa corrida (el libro de una parte se lee de sus pagos). Los demás conceptos no viajan por corrida: la definición. #}
{% macro falla_regalia() -%}
with def as (select * from {{ ref('stg_intercompania') }} where base = 'cobros_aplicados'),
libro_parte as (select distinct caso_id, terminos, participante_id, libro_id from {{ ref('stg_motor_pagos_mensual') }}),
pct_corrida as (
    select t.caso_id, t.terminos, lp.libro_id, max(t.regalia_que_paga_su_libro) as pct
    from {{ ref('stg_terminos') }} t
    join libro_parte lp on lp.caso_id = t.caso_id and lp.terminos = t.terminos and lp.participante_id = t.participante_id
    group by 1, 2, 3
),
pagado as (
    select caso_id, terminos, escenario, libro_id, fecha_valor as mes, categoria, sum(monto_mxn) as pagado
    from {{ ref('fct_movimientos_efectivo') }} where es_intercompania and direccion = 'salida' group by 1, 2, 3, 4, 5, 6
),
x as (
    select f.caso_id, f.terminos, f.escenario, f.libro_id, f.mes, d.concepto, coalesce(p.pagado, 0) as pagado,
           case when d.desde is not null and f.mes < d.desde then 0
                else f.cobros_aplicados * case when d.concepto = 'regalia' and f.tipo_dato <> 'real' then coalesce(pc.pct, d.pct) else d.pct end
           end as esperado
    from {{ ref('fct_finanzas_mensual') }} f
    join def d on d.caso_id = f.caso_id and d.de_id = f.libro_id
    left join pct_corrida pc on pc.caso_id = f.caso_id and pc.terminos = f.terminos and pc.libro_id = f.libro_id
    left join pagado p on p.caso_id = f.caso_id and p.terminos = f.terminos and p.escenario = f.escenario
                      and p.libro_id = f.libro_id and p.mes = f.mes and p.categoria = d.concepto
)
select {{ fila_falla('regalia', 'pagado', 'esperado', "concepto || ' pagado contra pct × cobros aplicados del libro'") }}
from x where abs(pagado - esperado) > 0.01
{%- endmacro %}

{# Lo de cada línea suma lo del libro (puerto de la prueba del prototipo): ingreso de servicios y costo directo. #}
{% macro falla_contribucion_cuadra() -%}
with l as (
    select caso_id, terminos, escenario, libro_id, mes, sum(ingresos) as ingresos, sum(costo_directo) as costo_directo
    from {{ ref('fct_linea_mensual') }} group by 1, 2, 3, 4, 5
)
select {{ fila_falla('contribucion_cuadra', 'f.ingreso_contratado - coalesce(l.ingresos, 0)', '1',
        "'Σ líneas contra el libro; costo directo: ' || round(f.costo_directo - coalesce(l.costo_directo, 0), 2)",
        caso='f.caso_id', terminos='f.terminos', escenario='f.escenario', libro='f.libro_id', mes='f.mes') }}
from {{ ref('fct_finanzas_mensual') }} f
left join l on l.caso_id = f.caso_id and l.terminos = f.terminos and l.escenario = f.escenario and l.libro_id = f.libro_id and l.mes = f.mes
where abs(f.ingreso_contratado - coalesce(l.ingresos, 0)) > 1 or abs(f.costo_directo - coalesce(l.costo_directo, 0)) > 1
{%- endmacro %}
