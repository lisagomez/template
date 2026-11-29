# El borde en una cuenta real de Cloudflare (§8.6, fase 14 del PRP-020)

Medido el 2026-11-28T22:43 UTC desde la máquina del laboratorio, con wrangler 4.143.1, cuenta nueva (plan gratuito, declarado por el laboratorio), jurisdicción `us` en D1, R2 y Durable Objects, y solo tenants sintéticos. El token caduca: 2026-12-06T05:59:59Z.

D1 DB_T_GOLFO (jurisdicción us, por binding) ← SQLite del Oráculo de t-golfo: documentos 5 · reglas 7 · indice_busqueda 24
D1 DB_T_CENTRO (jurisdicción us, por binding) ← SQLite del Oráculo de t-centro: documentos 5 · reglas 7 · indice_busqueda 21
D1 DB_T_NORTE (jurisdicción us, por binding) ← SQLite del Oráculo de t-norte: documentos 5 · reglas 7 · indice_busqueda 17
R2: NO MEDIDO — no se pudo crear el almacén (wrangler r2 bucket: ✘ [ERROR] A request to the Cloudflare API (/accounts/215a…/r2/buckets) failed. | Please enable R2 through the Cloudflare Dashboard. [code: 10042])

Sin token (401: solo red y Worker, sin D1 ni Durable Object): p50 66.2 ms · p95 79.5 ms · n 100

| Tenant | primera (ms) | p50 (ms) | p95 (ms) | n | colo |
|---|---|---|---|---|---|
| t-golfo | 259.6 | 158.6 | 165.1 | 100 | DFW |
| t-centro | 298.7 | 158.5 | 164.5 | 100 | DFW |
| t-norte | 470.9 | 171.7 | 177.5 | 100 | DFW |

FTS5 sin acentos: «conciliacion cancelaciones» → 2 impactos; el primero: bitacora-operacion.md › Bitácora de operación — Abarrotes del Golfo (sintética)
Fuga entre bases D1: t-golfo busca SU clave → 2 · busca las de t-centro y t-norte (con "tenant":"t-centro" en el cuerpo) → 0 · 0
Token con la firma alterada → HTTP 401
Durable Object por tenant (contador de peticiones): t-centro 102 · t-golfo 106 — cada uno el suyo

| Tenant | filas leídas por pregunta | SQL en D1 (ms) | región que sirvió | tamaño (KB) |
|---|---|---|---|---|
| t-golfo | 11 y 11 | 0.62 y 0.64 | WNAM | 80 |
| t-centro | 11 y 11 | 1.88 y 0.59 | WNAM | 80 |
| t-norte | 11 y 11 | 0.72 y 0.62 | WNAM | 72 |

Borrado al terminar: el Worker y las tres D1; en la cuenta no queda nada de la medición (preguntado a Cloudflare).

Analítica de Cloudflare (estable a los 30 s): Worker ~405 peticiones estimadas (enviadas 410; Cloudflare muestrea con intervalo 2.0–2.0), 0 errores, CPU p50 1.82 ms y p99 3.49 ms en toda la ventana (sobre la muestra; el plan gratuito corta a 10 ms)
D1 en la ventana (las tres bases, con la carga; intervalo de muestreo 1): readQueries 628 · rowsRead 3454 · rowsWritten 158 · writeQueries 3
(Pedida aparte con `--analitica` el 2026-11-28T22:59 UTC, sobre la ventana de esta corrida desde 2026-11-28T22:43; no se creó nada.)
