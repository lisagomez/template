select caso_id, terminos, escenario, participante_id, valor_terminal from {{ ref('motor_valor_terminal') }}
