-- La política de cada caso a lo ancho, solo las claves que usa esta capa.
select caso_id,
       max(case when clave = 'wacc' then valor end)         as wacc,
       max(case when clave = 'pool' then valor end)         as pool,
       max(case when clave = 'isrDividendo' then valor end) as isr_dividendo,
       max(case when clave = 'reservaPct' then valor end)   as reserva_pct,
       max(case when clave = 'reservaTopePct' then valor end) as reserva_tope_pct
from {{ ref('stg_politica') }}
group by 1
