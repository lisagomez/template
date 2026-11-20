-- Reparte los clientes nuevos y el gasto de adquisición de cada línea entre canales (mezcla declarada; A de NOVA).
select l.caso_id, l.terminos, l.escenario, l.corrida_id, l.mes, l.tipo_dato, l.linea_id, l.linea_key, l.segmento_id,
       c.canal_id, {{ clave('c.caso_id', 'c.canal_id') }} as canal_key,
       l.nuevos * c.peso_nuevos   as clientes_nuevos,
       l.adquisicion * c.peso_nuevos as gasto_adquisicion
from {{ ref('stg_motor_lineas_mensual') }} l
join {{ ref('stg_linea_canal') }} c on c.caso_id = l.caso_id and c.linea_id = l.linea_id
