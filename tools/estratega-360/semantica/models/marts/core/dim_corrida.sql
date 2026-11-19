-- Las corridas que existen (caso × términos × escenario), leídas de lo que el motor escribió: nadie las enumera.
select distinct corrida_id, caso_id, terminos, escenario from {{ ref('stg_motor_finanzas_mensual') }}
