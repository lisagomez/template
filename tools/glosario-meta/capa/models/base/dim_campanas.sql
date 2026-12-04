-- Las campañas sintéticas: nombre, objetivo y el TIPO de resultado que mide cada una.
select campaign_id, campaign_name, objective, result_type
from {{ ref('campanas') }}
