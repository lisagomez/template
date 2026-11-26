## Matriz de compatibilidad (generada de los release.json del registro)

| Release | Tipo | Oráculo | Estudio | Plataforma | MCP | A2A | Semántica | MetricFlow | Mínimo instalado |
|---|---|---|---|---|---|---|---|---|---|
| 1.0.0 | normal | 1.6.0 | 0.1.0 | 0.1.0 | 2025-06-18, 2026-07-28 | 1.0 | golfo-norte-base@1.0.0 | ×2 | — |
| 1.1.0 | normal | 1.6.0 | 0.1.0 | 0.1.0 | 2025-06-18, 2026-07-28 | 1.0 | golfo-norte-base@1.1.0 | ×2 | 1.0.0 |
| 1.2.0 | normal | 1.6.0 | 0.1.0 | 0.1.0 | 2025-06-18, 2026-07-28 | 1.0 | golfo-norte-base@1.2.0 | ×2 | 1.0.0 |
| 1.3.0 | normal | 1.6.0 | 0.1.0 | 0.1.0 | 2025-06-18, 2026-07-28 | 1.0 | golfo-norte-base@1.1.0 | ×12 | 1.0.0 |
| 1.4.0 | normal | 1.7.0 | 0.1.0 | 0.1.0 | 2025-06-18, 2026-07-28 | 1.0 | golfo-norte-base@1.1.0 | ×2 | 1.0.0 |
| 1.5.0 | normal | 1.6.0 | 0.1.0 | 0.1.0 | 2025-06-18, 2026-07-28 | 1.0 | golfo-norte-base@1.1.1 | ×2 | 1.0.0 |
| 1.6.0 | normal | 1.6.0 | 0.1.0 | 0.2.0 | 2025-06-18, 2026-07-28 | 1.0 | golfo-norte-base@1.1.1 | ×2 | 1.0.0 |
| 1.7.0 | normal | 1.6.0 | 0.1.0 | 0.3.0 | 2025-06-18, 2026-07-28 | 1.0 | golfo-norte-base@1.1.1 | ×2 | 1.0.0 |
| 1.7.1 | arreglo | 1.6.0 | 0.1.0 | 0.3.0 | 2025-06-18, 2026-07-28 | 1.0 | golfo-norte-base@1.1.1 | ×2 | 1.0.0 |

## Presupuesto por celda (umbrales: POR MEDIR en E1; lo de abajo es lo medido hoy)

| Celda | Tenants | Memoria medida (MB, runtime + MetricFlow) | Disco (MB) | Umbral para abrir celda nueva (80 %) |
|---|---|---|---|---|
| pool-1 | t-centro, t-golfo | 1021 | 299 | por medir (E1) |
| pool-2 | t-norte | 508 | 56 | por medir (E1) |
| silo-occidente | t-occidente | 499 | 51 | por medir (E1) |

## Costo por tenant

| Tenant | LLM medido (USD) | Llamadas sin dato | Infraestructura (USD) | Margen | ¿Plan publicable? |
|---|---|---|---|---|---|
| t-centro | 0.004975 | 0 | sin dato (null) | null | no: sin costo medido, el plan no se publica |
| t-golfo | 0.002953 | 0 | sin dato (null) | null | no: sin costo medido, el plan no se publica |
| t-norte | 0.000000 | 0 | sin dato (null) | null | no: sin costo medido, el plan no se publica |
| t-occidente | 0.000000 | 0 | sin dato (null) | null | no: sin costo medido, el plan no se publica |
| t-sureste | 0.000000 | 0 | sin dato (null) | null | no: sin costo medido, el plan no se publica |

## Error budget por celda (ventana 30 días; máximo del laboratorio: 1 revertido, POR MEDIR en E1)

- pool-1: 0 revertido(s) → dentro
- pool-2: 0 revertido(s) → dentro
- silo-occidente: 0 revertido(s) → dentro
- red-sureste: 1 revertido(s) → AGOTADO: se congela su anillo (estado firmado en el registro)

## Simulacro · mover t-norte de pool-2 a pool-1

- huella del árbol antes 02804f47dbe49b77 = después 02804f47dbe49b77 (4510 archivos) · doradas antes 6/6 → después 6/6 · ventana de corte 5846 ms (copia + verificación) · disco viejo borrado tras verificar

## Simulacro · restaurar la celda pool-1 (t-golfo, t-centro, t-norte)

- respaldo 82 MB en 6273 ms · disco de la celda borrado · restaurado en 7448 ms (incluye verificar doradas)
- huellas iguales tras restaurar: t-golfo ✓ · t-centro ✓ · t-norte ✓ · doradas: t-golfo 6/6 · t-centro 6/6 · t-norte 6/6
- RPO del laboratorio: lo escrito entre 2026-11-21T12:50:18.835Z y la falla (aquí, 0 escrituras); RTO del laboratorio: 7448 ms. Valen SOLO para este laboratorio: los de producción siguen «desconocidos» hasta GATE 3.
token nuevo del IdP: celda pool-1 → HTTP 200 · ventas_netas 2026 = 13931687.2142
token emitido ANTES del traslado (celda pool-2) → HTTP 403 · acceso negado: celda_distinta
