-- Participación en la holding: socios por valor aportado ajustado al riesgo, bolsa de opciones e inversionista.
--   pct_pre_ronda  = valor del socio ÷ valor de todos × (1 − bolsa)
--   pct_post_ronda = pct_pre_ronda × dilución de la ronda
-- El valor ajustado viene del motor (sus insumos —efectivo, IP, tiempo, red— no viajan en las semillas). La dilución
-- se LEE del valor terminal, no se copia: el inversionista se lleva EH·(1−d) y los socios EH·(1−bolsa)·d, así que
-- d = 1 / (1 + (1 − bolsa) · VT_inversionista ÷ VT_socios). Sin ronda (sin valor terminal del inversionista), d = 1.
-- 'INV' es el nombre con el que el motor escribe al inversionista en el valor terminal.
with pol as (select caso_id, pool from {{ ref('int_politica') }}),
m as (select * from {{ ref('stg_motor_cap_table') }}),
vt as (
    select v.caso_id, v.terminos,
           sum(case when v.participante_id = 'INV' then v.valor_terminal else 0 end) as vt_inversionista,
           sum(case when s.participante_id is not null then v.valor_terminal else 0 end) as vt_socios
    from {{ ref('stg_motor_valor_terminal') }} v
    left join m s on s.caso_id = v.caso_id and s.terminos = v.terminos and s.participante_id = v.participante_id
    where v.escenario = 'base'
    group by 1, 2
),
dil as (
    select m.caso_id, m.terminos, max(pol.pool) as pool,
           coalesce(max(case when vt.vt_inversionista > 0 and vt.vt_socios > 0
                             then 1 / (1 + (1 - pol.pool) * vt.vt_inversionista / vt.vt_socios) end), 1.0) as dilucion
    from m join pol using (caso_id)
    left join vt on vt.caso_id = m.caso_id and vt.terminos = m.terminos
    group by 1, 2
),
socios as (
    select m.caso_id, m.terminos, m.participante_id, 'socio_interno' as clase, m.valor_ajustado,
           m.valor_ajustado / sum(m.valor_ajustado) over (partition by m.caso_id, m.terminos) * (1 - d.pool) as pct_pre_ronda,
           m.pct_pre_ronda as pct_pre_ronda_motor, m.pct_post_ronda as pct_post_ronda_motor, d.dilucion
    from m join dil d on d.caso_id = m.caso_id and d.terminos = m.terminos
),
filas as (
    select caso_id, terminos, participante_id, clase, valor_ajustado, pct_pre_ronda, pct_pre_ronda * dilucion as pct_post_ronda,
           pct_pre_ronda_motor, pct_post_ronda_motor, dilucion
    from socios
    union all
    select caso_id, terminos, 'POOL', 'pool', null, pool, pool * dilucion, null, null, dilucion from dil
    union all
    select caso_id, terminos, 'INV', 'inversionista', null, 0.0, 1 - dilucion, null, null, dilucion from dil where dilucion < 1
)
select {{ clave('f.caso_id', 'f.terminos', 'f.participante_id') }} as fila_id,
       {{ clave('f.caso_id', 'f.terminos', "'base'") }} as corrida_id,
       {{ clave('f.caso_id', 'f.participante_id') }} as participante_key,
       f.*, f.pct_post_ronda >= 0.25 as umbral_beneficiario_controlador_25, d.inicio_vp as fecha_valuacion
from filas f join {{ ref('dim_caso') }} d using (caso_id)
