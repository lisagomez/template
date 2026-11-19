select caso_id, terminos, participante_id, vp_recibe, vp_aporta, equilibrio, banda, cobertura_hoy, cobertura_3a
from {{ ref('motor_equilibrio') }}
