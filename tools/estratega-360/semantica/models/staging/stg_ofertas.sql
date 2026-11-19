select caso_id, oferta_id, {{ clave('caso_id', 'oferta_id') }} as oferta_key, nombre as oferta, tipo as tipo_oferta, modulos, reuso
from {{ ref('ofertas') }}
