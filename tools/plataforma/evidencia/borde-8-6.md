D1 DB_T_GOLFO (por binding, no por la API REST) ← SQLite del Oráculo de t-golfo: documentos 5 · reglas 7 · indice_busqueda 24
D1 DB_T_CENTRO (por binding, no por la API REST) ← SQLite del Oráculo de t-centro: documentos 5 · reglas 7 · indice_busqueda 21
D1 DB_T_NORTE (por binding, no por la API REST) ← SQLite del Oráculo de t-norte: documentos 5 · reglas 7 · indice_busqueda 21

| Tenant | p50 (ms) | p95 (ms) | n |
|---|---|---|---|
| t-golfo | 5.8 | 9.8 | 40 |
| t-centro | 6.5 | 11.5 | 40 |
| t-norte | 5.6 | 6.4 | 40 |

FTS5 sin acentos: «conciliacion cancelaciones» → 2 impactos; el primero: bitacora-operacion.md › Bitácora de operación — Abarrotes del Golfo (sintética)
Fuga entre bases D1: t-golfo busca SU clave → 2 · busca las de t-centro y t-norte (con "tenant":"t-centro" en el cuerpo) → 0 · 0
Token con la firma alterada → HTTP 401
R2 por prefijo del tenant: t-golfo ve ["t-golfo/radiografia.json"] · t-centro ve []
Durable Object por tenant (contador de peticiones): t-centro 42 · t-golfo 47 — cada uno el suyo
Coste por tenant: POR MEDIR — la emulación local no factura D1, Durable Objects ni R2; el paso a una cuenta real es una propuesta (CDC + AISIA), no una cifra.
