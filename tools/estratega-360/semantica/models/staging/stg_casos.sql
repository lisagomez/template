select caso_id, nombre, ficticio, inicio, corte, fin, moneda from {{ ref('casos') }}
