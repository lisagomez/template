select caso_id, participante_id, objetivo_mensual_hoy, objetivo_mensual_3a, patrimonio_objetivo_10a,
       horizonte_salida_anios, tolerancia_riesgo, prioridad, dedicacion, nota
from {{ ref('plan_vida') }}
