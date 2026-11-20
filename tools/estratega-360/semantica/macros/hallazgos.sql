{# Los hallazgos del motor que siguen vivos: filas fallidas que un hallazgo reportado cubre. #}
{% macro hallazgos_cubiertos() -%}
select h.prueba, h.caso_id, h.terminos, h.libro_id, h.desde, h.hasta, h.motivo, count(*) as filas, min(f.mes) as primer_mes, max(f.mes) as ultimo_mes,
       max(abs(f.valor)) as mayor_valor
from {{ ref('hallazgos_motor') }} h
join ({{ todas_las_fallas() }}) f on {{ cubre_hallazgo('h', 'f') }}
group by 1, 2, 3, 4, 5, 6, 7
{%- endmacro %}
