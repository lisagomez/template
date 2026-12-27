# Propuestas para la firma — servidor de agentes en producción (PRP-028, fase 3)

Redactadas por el agente el 2026-12-27, fuera del registro. Cada una dice dónde se aplica al firmarse; después, se borra.

| Propuesta | Qué es | Dónde entra al firmarse |
|---|---|---|
| `cdc-puerta-y-respaldo.md` | El CDC de los dos gates nuevos, el compose (la puerta y un `.env` por vertical) y el validador | `.claude/gobernanza/BITACORA-CDC.md` |
| `AISIA-servidor-agentes.md` | La AISIA nueva del servidor, con el C3 de la puerta y del respaldo dentro (§2 bis) | `.claude/gobernanza/AISIA-servidor-agentes.md` |
| `aisia-grafo-revision-2.md` | La revisión 2 de la AISIA del grafo: la bitácora sale cifrada a R2 | tres cambios en `.claude/gobernanza/AISIA-grafo.md` |
| `inventario-respaldo.md` | Las filas del inventario de respaldo: la bitácora cambia de destino y entran los HOME y los `.env` | `BUSINESS_LOGIC.md` §4 (índice firmado) y `docs/FASE0-INFRAESTRUCTURA.md` §9.1 |

No hace falta entrada en `REGISTRO-RIESGO.md` (C5): nada opera antes del GATE 3 en producción, y producción sigue sin
existir hasta la fase 4.
