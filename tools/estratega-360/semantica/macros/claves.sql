{# Llave compuesta legible: clave('caso_id', 'terminos') -> (caso_id || '|' || terminos). Las fechas van como texto. #}
{% macro clave() -%}
    ({%- for c in varargs -%}cast({{ c }} as varchar){%- if not loop.last %} || '|' || {% endif -%}{%- endfor -%})
{%- endmacro %}

{# La corrida: un caso con unos términos en un escenario. Toda métrica se lee DENTRO de una corrida. #}
{% macro corrida_id(prefijo='') -%}
    {{ clave(prefijo ~ 'caso_id', prefijo ~ 'terminos', prefijo ~ 'escenario') }}
{%- endmacro %}
