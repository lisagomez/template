select caso_id, pagador_id, nombre as pagador, tipo as tipo_pagador, castigo_pct, dso_dias, curva from {{ ref('pagadores') }}
