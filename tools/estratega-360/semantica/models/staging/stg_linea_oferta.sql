select caso_id, linea_id, oferta_id, peso_ingreso, vehiculo_id from {{ ref('linea_oferta') }}
