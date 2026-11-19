{#
  Cada prueba singular del método se escribe como una macro `falla_<nombre>()` que devuelve SUS filas fallidas con la
  misma forma (prueba, caso_id, terminos, escenario, libro_id, mes, valor, limite, detalle). Así la prueba es una línea
  (`sin_hallazgos(falla_x())`) y los hallazgos ya reportados del motor se cruzan contra TODAS (`todas_las_fallas()`).
#}
{% macro fila_falla(prueba, valor, limite, detalle, caso='caso_id', terminos='terminos', escenario='escenario', libro='libro_id', mes='mes') -%}
    '{{ prueba }}' as prueba, cast({{ caso }} as varchar) as caso_id, cast({{ terminos }} as varchar) as terminos,
    cast({{ escenario }} as varchar) as escenario, cast({{ libro }} as varchar) as libro_id, cast({{ mes }} as date) as mes,
    cast({{ valor }} as double) as valor, cast({{ limite }} as double) as limite, cast({{ detalle }} as varchar) as detalle
{%- endmacro %}

{# Un hallazgo cubre una falla si es de la misma prueba y caso, y (si los fija) de los mismos términos, del mismo libro
   y dentro de sus meses. Una falla que compara corridas entre sí (sin términos) la cubre el hallazgo de esos términos. #}
{% macro cubre_hallazgo(h, f) -%}
    {{ h }}.prueba = {{ f }}.prueba and {{ h }}.caso_id = {{ f }}.caso_id
    and ({{ h }}.terminos is null or {{ f }}.terminos is null or {{ h }}.terminos = {{ f }}.terminos)
    and ({{ h }}.libro_id is null or {{ h }}.libro_id = {{ f }}.libro_id)
    and ({{ h }}.desde is null or {{ f }}.mes >= {{ h }}.desde)
    and ({{ h }}.hasta is null or {{ f }}.mes <= {{ h }}.hasta)
{%- endmacro %}

{% macro sin_hallazgos(sql_fallas) -%}
select f.* from ({{ sql_fallas }}) f
where not exists (select 1 from {{ ref('hallazgos_motor') }} h where {{ cubre_hallazgo('h', 'f') }})
{%- endmacro %}

{# Cada macro va entre paréntesis: varias empiezan con WITH o llevan su propio UNION. #}
{% macro todas_las_fallas() -%}
{%- set fallas = [falla_saldo_caja(), falla_puente_cobro(), falla_puente_pago(), falla_intercompania_consolidada(),
                  falla_caja_restringida(), falla_balance(), falla_reales_entre_corridas(), falla_lgsm(),
                  falla_paridad_cap_table(), falla_paridad_equilibrio(), falla_cobrado_cohorte(), falla_regalia(),
                  falla_banda_propuestas(), falla_fco_movimientos(), falla_contribucion_cuadra()] -%}
{%- for sql in fallas %}
select * from ({{ sql }}) f{{ loop.index }}{% if not loop.last %} union all{% endif %}
{%- endfor %}
{%- endmacro %}
