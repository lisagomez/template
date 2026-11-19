select caso_id, canal_id, {{ clave('caso_id', 'canal_id') }} as canal_key, nombre as canal from {{ ref('canales_adquisicion') }}
