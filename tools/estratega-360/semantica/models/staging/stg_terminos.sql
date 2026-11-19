-- Los términos de cada parte en una corrida (escenario base). No hay catálogo de partes en las semillas: esta tabla
-- (con terminos = 'inicial') hace de lista de partes del caso.
select caso_id, terminos, participante_id, rev_share, jv_factor, honorario_pct, honorario_base, fee_mensual, pct_ingresos,
       tope_mensual, phantom, sueldo, retrib_f0, regalia_que_paga_su_libro, mult_efectivo, mult_ip, mult_tiempo, mult_red
from {{ ref('terminos') }}
