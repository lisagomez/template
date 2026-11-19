-- Clientes, ingreso y contribución por línea de ingreso y mes (la N de NOVA; en el prototipo, "nicho").
select {{ clave('caso_id', 'terminos', 'escenario', 'linea_id', 'mes') }} as linea_mes_id,
       l.*, l.mes as fecha_mes,
       l.comision_origen + l.comision_cro + l.revshare + l.honorario_setup as comisiones,
       l.ingresos - l.costo_directo - l.adquisicion - (l.comision_origen + l.comision_cro + l.revshare + l.honorario_setup) as contribucion
from {{ ref('stg_motor_lineas_mensual') }} l
