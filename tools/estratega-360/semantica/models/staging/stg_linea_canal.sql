select caso_id, linea_id, canal_id, peso_nuevos from {{ ref('linea_canal') }}
