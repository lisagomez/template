select {{ clave('caso_id', 'terminos', 'escenario', 'mes', 'tipo_evento', 'ref') }} as evento_id, * from {{ ref('stg_motor_eventos') }}
