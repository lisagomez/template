select caso_id, terminos, orden, palanca, participantes, porque from {{ ref('razones_propuesta') }}
