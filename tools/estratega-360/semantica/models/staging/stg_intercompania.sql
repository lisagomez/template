select caso_id, intercompania_id, concepto, de_id, a_id, base, pct, monto, restringido, devengo_meses, mes, desde
from {{ ref('intercompania') }}
