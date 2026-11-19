select caso_id, area_id, nombre as area, horas_base, horas_por_100_clientes, horas_por_10_nuevos from {{ ref('areas') }}
