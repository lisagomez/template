# Plan 019 — Plataforma de producción de Turno 25

> **Estado: aprobada por el laboratorio el 2026-11-23** (redactada el 2026-11-22), junto con la spec. Describe lo que construyó el
> goal `docs/goals/plataforma-t25.md` (2026-11-21/22, en `main` por el #350) y que esta spec registra; no planea trabajo
> nuevo. Todo vive en `tools/plataforma` (entonces 0.4.3; 0.8.0 el 2026-12-25).
>
> **Enmienda del 2026-11-28** (RF-48 y RF-57 a RF-59): la fila «Enmienda» describe lo que ya construyó la fase 14 del
> PRP-020 (#383); aprobada con la de la spec el mismo día.
>
> **Enmienda del 2026-12-04** (RF-60 a RF-105, #408): aprobada por el laboratorio con la de la spec. Sus tres filas dicen
> qué ya existe y qué no: el análisis de anuncios está construido en Growth NOVA, fuera de `tools/plataforma`; el índice
> y los ajustes están por construir en la fase 17 del PRP-020, bloqueada. Su C3 está en «Seguridad (C3)». Eso era
> entonces: el índice entró a `main` el 2026-12-14 (#443); los ajustes siguen sin construir (nota bajo la tabla).
>
> **Enmienda del 2026-12-05** (RF-106 a RF-132, #411): workspaces B2B2C y glosario de la entrega, aprobada por el
> laboratorio con la de la spec. Esta parte del plan y de las tareas se redactó el mismo día, ya aprobada la enmienda,
> y **espera la aprobación del laboratorio**. Sus cuatro filas dicen qué existe y qué no: el análisis de anuncios ya
> guarda agencia y workspace (PRP-024, aprobado el mismo día, fases 1 y 2 en el #414); los workspaces del plano de
> control, el índice, los ajustes y el cobro por workspace están por construir, y los del plano de control no tienen
> PRP todavía. Al 2026-12-25 no encontré dónde consta esa aprobación (duda abierta de `spec.md`), y los workspaces del
> plano de control ya están construidos, sin PRP (#443 y #445).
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
| Enmienda del 2026-12-04 · índice de aplicaciones por tenant: versión, módulos y alcance de lo que recibe cada cliente | **Por construir** (fase 17 del PRP-020): en el plano de control, junto a tenants y celdas, con RLS forzada | RF-60 a RF-68 |
| Enmienda del 2026-12-04 · ajustes del tenant: modo de operación, conexiones, infraestructura sin llaves, cobro, consumo, dictado y conversación | **Por construir** (fase 17). Prototipo: la pestaña Ajustes del tablero bayesiano y la página «Pregúntale al tablero de Meta» (artefactos del laboratorio). La voz, con `tools/dictado` y `tools/bucle-voz`; el presupuesto, sobre lo de RF-31 a RF-33 y RF-43 | RF-69 a RF-96 |
| Enmienda del 2026-12-04 · análisis de anuncios: prueba A/B de Meta y conciliación de ventas con ROAS de equilibrio | **Construido en Growth NOVA**, fuera de esta herramienta: `tools/growth-nova/src/creativos/estudio-ab.ts` (#406) y `conciliacion.ts` (#409), con `pruebas/prueba-ab.ts` y `pruebas/conciliacion.ts`. Falta que Growth NOVA entre como aplicación del índice (RF-60) | RF-97 a RF-105 |
| Enmienda del 2026-12-05 · análisis de anuncios por workspace: almacén con agencia y workspace, RLS forzada en los dos niveles, skills A2A de solo lectura, glosario de la entrega | **PRP-024, en Growth NOVA**. Fases 1 y 2 hechas (#414): `tools/growth-nova/migraciones/propuesta-anuncios.sql`, `src/pglite/almacen.ts`, `src/a2a/anuncios.ts` y `src/anuncios/glosario.ts`, con `pruebas/anuncios-almacen.ts` y `pruebas/anuncios-a2a.ts`. Fases 3 a 7 por hacer: el registro de entregas, el CLI de carga y de borrado con constancia, las trazas y el p95 | RF-107, RF-109, RF-110, RF-117, RF-118, RF-123 a RF-132 |
| Enmienda del 2026-12-05 · workspaces en el plano de control: el workspace desde el token, quién entra a cuál, la bitácora de asignaciones y la marca de la agencia | **Por construir, sin PRP**. Va junto a tenants y RBAC (`src/control/`, `migraciones/001_control.sql`), con el sabotaje de RF-8 extendido a dos workspaces de la misma agencia | RF-106, RF-108, RF-109, RF-112 a RF-116 |
| Enmienda del 2026-12-05 · índice, ajustes y cobro por workspace | **Por construir** con la fase 17 del PRP-020, bloqueada: el índice y los ajustes nacen por workspace, no por tenant | RF-111, RF-120, RF-121 |
| Enmienda del 2026-12-05 · sin superficie para el consumidor final y sin cruces entre workspaces | No es un módulo sino una ausencia. Se prueba buscando que no exista: ninguna ruta ni skill para el consumidor final, ninguna consulta que reciba más de un workspace | RF-119, RF-122 |

> **Al día el 2026-12-25: lo que cambió en las filas de las enmiendas.** Las filas de arriba se dejan como se
> escribieron.
> - **Índice de aplicaciones por tenant**: construido (#443, 2026-12-14) en `src/control/indice.ts`,
>   `migraciones/007_indice_aplicaciones.sql` y `pruebas/indice.ts`, con RF-66 en el informe de preflight. RF-67 solo
>   lee lo encendido y RF-68 tiene la columna sin cablear. RF-61 va con los ajustes.
> - **Ajustes del tenant**: siguen por construir. Ningún archivo de `tools/plataforma` nombra RF-61, RF-70, RF-72,
>   RF-73, RF-77, RF-80 ni RF-81.
> - **Análisis de anuncios**: la prueba A/B y la conciliación están en `main` (#406 y #409). Growth NOVA sigue fuera
>   del índice: el catálogo del laboratorio solo tiene el Oráculo y el Estudio (`src/laboratorio/indice-lab.ts`).
> - **Análisis de anuncios por workspace**: las fases 3 a 7 del PRP-024 entraron con el #416, el #417, el #418 y el
>   #419 (TAR-40).
> - **Workspaces en el plano de control**: construidos sin PRP (#443): `src/control/workspaces.ts`,
>   `migraciones/009_workspaces.sql`, el alta por contexto (`src/alta/contexto.ts`, `migraciones/010_workspace_contexto.sql`,
>   `src/laboratorio/cli-alta-cliente.ts`) y `pruebas/workspaces.ts`, con RF-110 probado entre dos workspaces de la misma
>   agencia. La 0.8.0 (#445) los proyecta a la D1 de cada tenant (`borde/migraciones-d1/0001_workspaces.sql`,
>   `borde/workspaces.mjs`). Falta la marca de la agencia (RF-112).
> - **Índice, ajustes y cobro por workspace**: el índice ya es por workspace (RF-111, `pruebas/workspaces.ts`). El cobro
>   (RF-120) y los ajustes, no.
> - **Las ausencias** (RF-119, RF-122): sin su prueba todavía (TAR-45).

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

**Enmienda del 2026-12-04 (fase 17, por construir).** Activos nuevos: el índice y los ajustes de cada tenant, el
registro de su infraestructura (metadatos, nunca valores), su presupuesto y, si se enciende, su audio. Atacantes:

- **O7 · Inyección por los datos que lee la conversación**: el nombre de una campaña o de un anuncio con
  instrucciones. Mitiga que la conversación no tenga herramientas que cambien nada y responda solo texto (RF-92). No
  medido.
- **O8 · Reconocimiento con el registro de infraestructura**: dice qué servicios y variables usa el cliente. Quién lo
  ve es una duda abierta de la spec.
- **O9 · Un admin comprometido pasa una aplicación a modo agente**: mitigan la aprobación (RF-65) y que lo que mueve
  dinero espere a una persona en cualquier modo (RF-77). Queda en la bitácora.
- **O10 · Una llave pegada en un campo de los ajustes**: mitigan RF-80 y RF-81, con un sabotaje que intenta
  guardarla.

El prompt de la conversación y su clase de routing son CDC (C1 y C8); procesar voz fuera de la máquina de quien habla,
o guardar audio, exige la AISIA firmada. Ninguno de los dos está firmado.

**Enmienda del 2026-12-05 (workspaces).** Activos nuevos: los datos, ajustes y entregas de cada workspace, la lista de
quién entra a cuál y la constancia de cada borrado. Atacantes:

- **O11 · Una persona de la agencia sin asignar a ese workspace**, el daño que eligió el laboratorio en la entrevista.
  Mitigan RF-114 y RF-116 (responde igual que si el workspace no existiera) y la bitácora de RF-115. En el análisis de
  anuncios, el workspace sale del token (PRP-024); en el plano de control, por construir.
- **O12 · El workspace en el cuerpo de la petición**: RF-109. En el análisis de anuncios la entrada es solo `{ lote }`,
  estricta, y un lote ajeno responde «no existe». Probado en `pruebas/anuncios-a2a.ts`.
- **O13 · Una política que filtra solo por agencia**: pasaría todas las pruebas entre agencias distintas. El caso
  peligroso son dos workspaces de la misma agencia, que suelen ser competidores. Las pruebas del PRP-024 lo plantan
  así; el sabotaje del plano de control tendrá que hacer lo mismo.
- **O14 · Una constancia de borrado que guarda contenido**: RF-126. Por probar en la fase 4 del PRP-024, buscando el
  canario en el disco después de borrar.
- **O15 · Comparativas entre clientes como canal**: un promedio o un ranking entre workspaces filtra a uno lo de otro.
  Mitiga RF-119, porque ninguna consulta recibe más de un workspace.

El análisis de anuncios con datos reales tiene su propia AISIA (#412), sin firmar: faltan D-3 (retención), D-4 (el
margen por escrito con su base) y D-5 (el acuerdo escrito).

> **Al día el 2026-12-25**, sin cambiar la lista de atacantes:
> - **O8**: quién ve el registro de infraestructura ya no es una duda. Lo decidió el laboratorio el 2026-12-14 (RF-135 y
>   RF-136), y sigue sin construir.
> - **O11**: en el plano de control ya está construido (#443). RF-114, RF-115 y RF-116 tienen su prueba en
>   `tools/plataforma/pruebas/workspaces.ts`.
> - **O13**: esas pruebas plantan el caso peligroso, dos workspaces de la misma agencia (RF-110, en la misma
>   `pruebas/workspaces.ts`).
> - **O14**: la fase 4 del PRP-024 entró con el #416 (TAR-40), con el borrado verificado en los archivos de la base
>   (`tools/growth-nova/README.md`).
> - **La AISIA**: antes decía «sin firmar». Con D-3 a D-5 decididas ese día, la firmó el laboratorio el 2026-12-12
>   (`.claude/gobernanza/AISIA-growth-nova-anuncios.md`, en `main` por el #439).

## Gobernanza

Firmados por el laboratorio el 2026-11-22: el Oráculo 1.6.0 lee su contrato generado y ese contrato entra al registro
`generados` (`BITACORA-CDC.md`). Con decisión anotada y sin firmar: CDC 4 a 7 (`plataforma-t25-propuestas/cdc-propuestas.md`). Enmienda del
2026-12-04: aprobada por el laboratorio (#408); el CDC del prompt de la conversación y la AISIA de la voz, sin firma
(fase 17 del PRP-020).
Enmienda del 2026-12-05: aprobada por el laboratorio (#411), junto con el PRP-024 (#412). La AISIA del análisis de
anuncios con datos reales, sin firmar.

> **Al día el 2026-12-25.** Del CDC 4 al 7, el 4 está decidido solo con sintéticos desde el 2026-11-28 (AISIA del borde,
> TAR-20). El 5, el 6 y el 7 siguen sin firmar. La AISIA del análisis de anuncios con datos reales ya está firmada
> (2026-12-12, arriba). El CDC del prompt de la conversación y la AISIA de la voz siguen sin firma: no hay entrada en
> `BITACORA-CDC.md` ni una AISIA de la plataforma para la voz en `.claude/gobernanza/`.
