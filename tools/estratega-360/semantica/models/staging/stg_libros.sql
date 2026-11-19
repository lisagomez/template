select caso_id, libro_id, {{ clave('caso_id', 'libro_id') }} as libro_key, nombre, entidad_id, principal, reserva_legal as lleva_reserva_legal,
       caja_inicial, cxc_inicial, cxp_inicial, deuda_inicial, anticipos_inicial, inventario_inicial, activo_fijo_inicial,
       intangible_inicial, ingreso_diferido_inicial, fondo_inicial, capital_social_inicial, salida_base, salida_multiplo, desde
from {{ ref('libros') }}
