-- Líneas de ingreso (la N de NOVA; en el prototipo, "nicho") con su segmento (antes "vertical") y su aliado.
select l.*, s.segmento, s.libro_id, s.aliado_id from {{ ref('stg_lineas') }} l
left join {{ ref('stg_segmentos') }} s on s.caso_id = l.caso_id and s.segmento_id = l.segmento_id
