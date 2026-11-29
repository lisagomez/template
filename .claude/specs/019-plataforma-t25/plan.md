# Plan 019 — Plataforma de producción de Turno 25

> **Estado: aprobada por el laboratorio el 2026-11-23** (redactada el 2026-11-22), junto con la spec. Describe lo que construyó el
> goal `docs/goals/plataforma-t25.md` (2026-11-21/22, en `main` por el #350) y que esta spec registra; no planea trabajo
> nuevo. Todo vive en `tools/plataforma` (0.4.3).
>
> **Enmienda del 2026-11-28** (RF-48 y RF-57 a RF-59): la fila «Enmienda» describe lo que ya construyó la fase 14 del
> PRP-020 (#383); aprobada con la de la spec el mismo día.
>
> Diagnóstico de forma: **GRAFO** (`docs/goals/plataforma-t25-grafo.json`: 21 nodos, 36 aristas, 14 lazos). El plan por
> fases salió de `grafo2plan.py` y está completo en `docs/goals/plataforma-t25-plan.md`.

## Módulos y requisitos que cubren

| Módulo | Dónde (`tools/plataforma/…`) | RF |
|---|---|---|
| Contrato único: esquema zod → `tools/list`, `--help`, skills de la Agent Card; generador del contrato del Oráculo | `src/contrato/`, `src/contratos/` | RF-1 a RF-3 |
| Plano de control: tenants, celdas, enrutador, RBAC, credenciales, break-glass, RLS forzada | `src/control/`, `migraciones/001_control.sql` | RF-4 a RF-10 |
| Release: `release.json`, firma SSH y verificación SSHSIG contra ancla, registro, canales, LTS, SBOM, procedencia | `src/release/`, `src/laboratorio/construye-release.ts` | RF-11 a RF-15 |
| Agente de sync: pull, preflight en sombra, informe, aprobación, aplicación por puntero, SLO, rollback, reporte saliente | `src/sync/`, `src/semantica/`, `laboratorio/directo-doradas.py` | RF-16 a RF-25 |
| Runtime por ranura y MCP stdio | `src/runtime/` | RF-26 |
| En su red: compose con redes internas y una sola salida | `laboratorio/red/`, `src/laboratorio/red.ts` | RF-27 |
| Superficies: IdP sintético, MCP remoto OAuth 2.1 (RFC 9728/8707), web por rol (BFF), cuotas, presupuesto | `src/superficies/`, `migraciones/002_presupuesto_y_secretos.sql` | RF-28 a RF-34 |
| Frente A2A con Agent Card firmada y `tools/sala-a2a` | `src/superficies/a2a*.ts` | RF-35 a RF-39 |
| Trazas OTLP sin contenido, errores `t25-…`, contabilidad | `src/obs/` | RF-40 a RF-43 |
| Grafo de soluciones, runbooks, cadena SHA-256 | `src/grafo/`, `migraciones/003_grafo_soluciones.sql` | RF-44 a RF-47 |
| Borde emulado: D1 por binding, Durable Objects, R2 | `borde/`, `src/borde/` | RF-48, RF-49 |
| Enmienda · borde en una cuenta de Cloudflare: guarda de cuenta, borrado por prefijo, enmascarado, medición | `src/laboratorio/cloudflare-cuenta.ts`, `src/laboratorio/cli-borde-real.ts`, `pruebas/borde-real.ts` | RF-48, RF-57 a RF-59 |
| Operación §9: celdas, mover tenant, restaurar, error budget, baja, costo, matriz | `src/operacion/`, `migraciones/004_estado_anillo.sql` | RF-50 a RF-56 |

## Requisitos no funcionales y qué los prueba

| RNF | Prueba |
|---|---|
| RNF-1 núcleo sin plataforma | `pruebas/nucleo.ts` (lazo L9) |
| RNF-2 solo loopback | recorridos de `evidencia/` y la puerta de F1 (L7) |
| RNF-3 datos sintéticos | hashes del laboratorio Golfo Norte (L2) |
| RNF-4 pineado | `release.json` y `package.json` exactos; gate C8 del repo para los modelos |
| RNF-5 medido o «por medir» | `evidencia/operacion-9.md` (RPO/RTO del laboratorio), costo con `null` |
| RNF-6 sabotajes | `evidencia/sabotajes.ts` → `sabotajes.md` (43/43 en rojo) |
| RNF-7 revisor | `evidencia/veredicto-revisor.md` (seis comprobaciones) |
| RNF-8 en el gate | `prueba:tools` corre `pruebas/*.ts`; artefacto `contrato-oraculo` en `generados` |

## Evidencia por recorrido

`evidencia/f1-recorrido.txt`, `f1-mcp-stdio.txt` (F1) · `f2-mcp-remoto.md`, `f2-web-por-rol.txt`, `f2-presupuesto.md`,
`f2-silo-lts.txt`, `capturas/` (F2) · `f3-a2a-grafo.txt` (F3) · `otel-trazas.txt` · `borde-8-6.md` (§8) ·
`operacion-9.md`, `operacion-9-salida-y-baja.md`, `f9-anillo-congelado.txt` (§9) · `validate-final.txt`.

## Seguridad (C3)

La superficie de entrada (MCP remoto, A2A, web, IdP) se modeló en las propuestas del goal
(`docs/goals/plataforma-t25-propuestas/`); publicarla exige C3 + C4 firmados (CDC 6) y sigue en `127.0.0.1`.

## Gobernanza

Firmados por el laboratorio el 2026-11-22: el Oráculo 1.6.0 lee su contrato generado y ese contrato entra al registro
`generados` (`BITACORA-CDC.md`). Con decisión anotada y sin firmar: CDC 4 a 7 (`plataforma-t25-propuestas/cdc-propuestas.md`).
