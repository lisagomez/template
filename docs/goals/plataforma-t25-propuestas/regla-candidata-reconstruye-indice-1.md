# Regla candidata del grafo de soluciones: `reconstruye-indice@1` (borrador, sin firma)

El grafo la promovió a candidata al verificarse en **3 tenants** (t-golfo, t-centro, t-norte) en el recorrido F3
(`tools/plataforma/evidencia/f3-a2a-grafo.txt`). Candidata quiere decir: la propone el grafo, la firma el laboratorio.

- **Huella**: `0af7d3093afe4910` (área datos · `t25-dat-004` · «Error en oraculo_preguntar: no such table:
  indice_busqueda», con números y rutas quitados).
- **Solución**: recrear el FTS5 del Oráculo y reindexar desde documentos, entidades, reglas y los fragmentos de los
  archivos de origen. Verificación: `oraculo_preguntar` responde citando COM-0x y el índice tiene filas.
- **Evidencia**: 3 aplicaciones, cada una aprobada por una persona distinta del tenant (`aprobador@t-*`) sobre el
  sha256 exacto de su plan, con su `trace_id`; 3 verificaciones OK. Solo conteos cruzan entre tenants.

## Dos destinos posibles (decide el laboratorio)
1. **Arreglo de la base**: el Oráculo recrea su índice al arrancar si falta (hoy lo crea solo al abrir la base); viajaría
   en el siguiente release como cambio del producto, con su CDC.
2. **Regla en `tools/conocimiento`**: «si falta el índice de búsqueda, reconstruir antes de responder», sembrada con
   dominio, versión y `CAMBIOS` por `npm run registra`. NO se sembró aquí: sembrar es del laboratorio.

## Lo que la falla sembrada no dice
La pérdida del índice se sembró a propósito (borrando la tabla). En producción la causa podría ser otra (disco lleno,
una migración contract mal hecha): el runbook repara el síntoma; el diagnóstico de la causa sigue siendo humano.
