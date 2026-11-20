{# (i) Paridad de la cap table: el reparto recalculado en SQL (valor ÷ total × (1 − bolsa), y × la dilución que se
   lee del valor terminal) es el del motor; y socios + bolsa + inversionista suman 100 % antes y después. #}
{% macro falla_paridad_cap_table() -%}
{%- set tol = var('tolerancia_paridad') -%}
with c as (select * from {{ ref('fct_cap_table') }})
select {{ fila_falla('paridad_cap_table', 'pct_pre_ronda', 'pct_pre_ronda_motor', "'pct pre ronda de ' || participante_id", escenario="'base'", libro='null', mes='null') }}
from c where clase = 'socio_interno' and abs(pct_pre_ronda - pct_pre_ronda_motor) > {{ tol }}
union all
select {{ fila_falla('paridad_cap_table', 'pct_post_ronda', 'pct_post_ronda_motor', "'pct post ronda de ' || participante_id", escenario="'base'", libro='null', mes='null') }}
from c where clase = 'socio_interno' and abs(pct_post_ronda - pct_post_ronda_motor) > {{ tol }}
union all
select {{ fila_falla('paridad_cap_table', 'post', 'pre', "'la cap table no suma 100 % (valor = post, límite = pre)'", escenario="'base'", libro='null', mes='null') }}
from (select caso_id, terminos, sum(pct_post_ronda) as post, sum(pct_pre_ronda) as pre from c group by 1, 2) s
where abs(post - 1) > 1e-6 or abs(pre - 1) > 1e-6
{%- endmacro %}

{# (i) Paridad del equilibrio (escenario base, el que escribe el motor): el VP recibido recalculado (relativo), el
   índice y su banda, y la cobertura del plan de vida hoy y a 3 años (que prueba de paso el ISR de dividendos). #}
{% macro falla_paridad_equilibrio() -%}
{%- set tol = var('tolerancia_paridad') -%}
with e as (
    select e.*, m.vp_recibe as vp_recibe_motor, m.equilibrio as equilibrio_motor, m.banda as banda_motor,
           m.cobertura_hoy as cobertura_hoy_motor, m.cobertura_3a as cobertura_3a_motor, p.cobertura_hoy, p.cobertura_3a
    from {{ ref('fct_equilibrio') }} e
    join {{ ref('stg_motor_equilibrio') }} m on m.caso_id = e.caso_id and m.terminos = e.terminos and m.participante_id = e.participante_id
    left join {{ ref('fct_plan_vida') }} p on p.fila_id = e.fila_id
    where e.escenario = 'base'
)
select {{ fila_falla('paridad_equilibrio', 'vp_recibe', 'vp_recibe_motor', "'vp recibe de ' || participante_id", libro='null', mes='null') }}
from e where abs(vp_recibe - vp_recibe_motor) > {{ tol }} * greatest(1, abs(vp_recibe_motor))
union all
select {{ fila_falla('paridad_equilibrio', 'equilibrio', 'equilibrio_motor', "'equilibrio de ' || participante_id || ': ' || banda || ' / motor ' || banda_motor", libro='null', mes='null') }}
from e where abs(equilibrio - equilibrio_motor) > {{ tol }} or banda <> banda_motor
union all
select {{ fila_falla('paridad_equilibrio', 'cobertura_hoy', 'cobertura_hoy_motor', "'cobertura hoy de ' || participante_id", libro='null', mes='null') }}
from e where (cobertura_hoy is null) <> (cobertura_hoy_motor is null) or abs(cobertura_hoy - cobertura_hoy_motor) > {{ tol }}
union all
select {{ fila_falla('paridad_equilibrio', 'cobertura_3a', 'cobertura_3a_motor', "'cobertura a 3 años de ' || participante_id", libro='null', mes='null') }}
from e where (cobertura_3a is null) <> (cobertura_3a_motor is null) or abs(cobertura_3a - cobertura_3a_motor) > {{ tol }}
{%- endmacro %}

{# (l) La propuesta del estratega deja en banda al menos a tantas partes como los términos iniciales; y la
   referencia del laboratorio (hoy solo en ceiba) deja a TODAS en banda. Sin esas corridas, no hay filas. #}
{% macro falla_banda_propuestas() -%}
with b as (
    select caso_id, terminos, count(*) filter (where banda = 'equilibrado') as en_banda, count(*) as partes
    from {{ ref('fct_equilibrio') }} where escenario = 'base' group by 1, 2
)
select {{ fila_falla('banda_propuestas', 'b.en_banda', 'i.en_banda', "'partes en banda: estratega contra inicial'", caso='b.caso_id', terminos='b.terminos', escenario="'base'", libro='null', mes='null') }}
from b join b i on i.caso_id = b.caso_id and i.terminos = 'inicial'
where b.terminos = 'estratega' and b.en_banda < i.en_banda
union all
select {{ fila_falla('banda_propuestas', 'en_banda', 'partes', "'la referencia del laboratorio no deja a todas las partes en banda'", escenario="'base'", libro='null', mes='null') }}
from b where terminos = 'referencia' and en_banda < partes
{%- endmacro %}
