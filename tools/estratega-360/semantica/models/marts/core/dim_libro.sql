select l.*, e.nombre as entidad_nombre, e.figura from {{ ref('stg_libros') }} l
left join {{ ref('stg_entidades') }} e on e.caso_id = l.caso_id and e.entidad_id = l.entidad_id
