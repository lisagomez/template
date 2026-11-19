select caso_id, participante_id, area_id, horas_mes, raci from {{ ref('asignaciones') }}
