select caso_id, terminos, participante_id, valor_ajustado, pct_pre_ronda, pct_post_ronda from {{ ref('motor_cap_table') }}
