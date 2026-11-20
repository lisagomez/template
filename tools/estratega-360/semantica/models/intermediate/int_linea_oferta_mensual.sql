-- Reparte el ingreso de cada línea entre sus ofertas (peso declarado) y le pega su vehículo (O y V de NOVA).
select l.caso_id, l.terminos, l.escenario, l.corrida_id, l.mes, l.tipo_dato, l.libro_key, l.linea_id, l.linea_key, l.segmento_id,
       o.oferta_id, {{ clave('o.caso_id', 'o.oferta_id') }} as oferta_key, o.vehiculo_id, {{ clave('o.caso_id', 'o.vehiculo_id') }} as vehiculo_key,
       l.ingresos * o.peso_ingreso as ingresos,
       l.mrr * o.peso_ingreso      as mrr,
       l.setup * o.peso_ingreso    as setup,
       l.activos * o.peso_ingreso  as clientes_equivalentes
from {{ ref('stg_motor_lineas_mensual') }} l
join {{ ref('stg_linea_oferta') }} o on o.caso_id = l.caso_id and o.linea_id = l.linea_id
