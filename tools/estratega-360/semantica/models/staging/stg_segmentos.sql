select caso_id, segmento_id, nombre as segmento, libro_id, entidad_id, nullif(aliado_id, '') as aliado_id from {{ ref('segmentos') }}
