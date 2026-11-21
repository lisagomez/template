# @tu-scope/plataforma

Llevas un producto a un cliente B2B y cada actualización le llega firmada, probada en sombra contra sus propias cifras,
aplicada solo con la aprobación de su admin y revertida sola si quema su SLO: en su red, en una pool o en un silo.

## Qué hace

- **Contrato único**: un esquema zod por producto genera el `tools/list` del MCP (stdio y remoto), el `--help` del CLI
  y las skills de la Agent Card de A2A. La prueba de contrato lee la superficie que CORRE, no el archivo.
- **Plano de control** (Postgres, PGlite en el laboratorio): celdas, tenants, RBAC común con catálogo de permisos,
  credenciales de agente revocables con alcance, break-glass con caducidad, enrutador `tenant → celda → región`,
  bitácora append-only encadenada, presupuestos de LLM. RLS forzada; el tenant sale del token.
- **Releases firmados**: `release.json` con versiones, digests, migraciones expand/contract, paquete semántico,
  runtime, SLO, modelos pineados, SBOM (CycloneDX) y procedencia (in-toto/SLSA, declarada L1). Firma SSH
  (`ssh-keygen`), verificación SSHSIG en Node contra un ancla fijada por sha256; punteros de canal firmados con
  caducidad; estado de celda firmado (congelamiento por error budget).
- **Agente de sync**: verifica, corre el preflight en sombra (migraciones en copia, `dbt build`+`test`, MetricFlow,
  diff semántico transitivo, consultas doradas contra un conteo directo, contrato por salto de versión, regresión de
  conducta), espera la aprobación del admin sobre la huella del informe, aplica con puntero atómico, vigila el SLO con
  tráfico (error, p95, memoria del árbol de procesos) y revierte solo. Reporta solo conteos y nombres de pasos.
- **Superficies**: MCP por stdio (en la red del cliente), MCP remoto stateless como resource server OAuth 2.1 (RFC 9728
  y 8707, filtro por rol, cuotas, presupuesto fail-closed), frente A2A con Agent Card firmada y sala de aprobación
  humana, web por rol con SSO (BFF), IdP sintético (código + PKCE, `client_credentials`).
- **Trazas OTLP** sin contenido (lista blanca en la fuente y en el colector), errores `t25-<área>-<n> · traza <id>` con
  huella, convenciones GenAI y MCP pineadas.
- **Grafo de soluciones**: incidente (huella) → solución@versión → aplicación aprobada por una persona → verificación;
  ranking entre tenants solo por conteos; regla candidata con 3+ tenants verificados.
- **Operación**: error budget que congela el anillo, mover un tenant de celda, restaurar una celda, salida de
  Cloudflare desde el mismo release, baja con exportación abierta y constancia, matriz de compatibilidad, costo con
  `null` donde no hay dato. Si una celda quedó «congelada sin fecha» (vista del formato anterior), el agente no
  acepta ningún verde: la plataforma publica primero un estado congelado firmado nuevo y después el verde.
- **Borde emulado** (`./borde`): el Oráculo en D1 por binding con Miniflare del wrangler pineado.

### Qué no hace
No publica nada ni expone nada fuera de loopback; no tiene IdP real (el sintético no autentica personas); no firma CDC,
AISIA ni reglas; no usa una cuenta de Cloudflare; no declara RPO/RTO de producción (los medidos son del laboratorio).

## Casos de uso

- Llevar el Estudio y el Oráculo a un cliente **en su red** (F1): `docker compose` con redes `internal: true`.
- Una **pool** multitenant (F2) con SSO, MCP remoto y web por rol; un **silo** por su anillo LTS.
- Que un **agente partner** pida por A2A aplicar el arreglo de un error, con una persona aprobando (F3).

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18` (`engines.node`; medido con 26.13.1).
- **Dependencias del sistema**: `ssh-keygen`, `tar` y `gzip` (firmar y empaquetar releases); Python 3.12 por `uv` con el
  lock del Estudio (dbt-core 1.12.5, dbt-duckdb 1.11.0, MetricFlow 0.213.0) para el preflight y el runtime; Docker
  solo para F1 (imagen `node:26-bookworm-slim` pineada por digest); el borde opcional, `npm ci` en `borde/`
  (wrangler 4.143.1). El núcleo solo necesita `zod` 4.6.7. Los subpaths `./contratos` y `./superficies` leen el `dist`
  de `tools/estudio-dashboards` y `tools/sala-a2a` por ruta relativa: solo cargan DENTRO del monorepo, con esas dos
  herramientas construidas (fuera de él, empaquetarlos exige declararlas como peer: pendiente).
- **CPU, GPU y memoria**: sin GPU. Un runtime de tenant (proceso + 2 MetricFlow) ocupa ~500 MB de RSS (medido el
  2026-11-21 con `/proc`); con 12 MetricFlow, 2246 MB (el defecto sembrado del release 1.3.0). El preflight construye
  la capa de un tenant en ~6 s y la valida en ~3,5 s. CPU: no medido.
- **Servicios externos**: OpenRouter, solo la herramienta `agente_tablero`, con el modelo pineado del release y
  presupuesto por tenant. Ninguno más.
- **Variables de entorno**: `T25_LAB` (raíz del laboratorio, por defecto `~/.t25-lab`), `T25_LLAVES` (llaves y ancla,
  por defecto `~/.config/t25-plataforma`), `T25_COLECTOR` (colector OTLP del runtime), `T25_SECRETO_INTERNO` (HTTP
  interno del runtime; lo genera el orquestador), `OPENROUTER_API_KEY` (solo `agente_tablero`), `ESTUDIO_MF_VENV` y
  `ESTUDIO_GN_DATOS` (heredadas del Estudio), `T25_PERMITE_SUCIO` (solo pruebas: construir con árbol sucio).
- **Almacenamiento**: por tenant, 50–150 MB (ranuras con productos, capa dbt y DuckDB) en `<lab>/tenants/<id>`; el
  registro de releases (~2,5 MB por release) en `<lab>/registro`; el plano de control (PGlite) en `<lab>/control/pg`;
  llaves y ancla fuera del repo. Se borra quitando `<lab>` y `~/.config/t25-plataforma`.
- **Salida del perímetro (C4)**: hacia OpenRouter, solo el catálogo de métricas, la especificación del tablero y la
  instrucción (texto sintético en el laboratorio); del tenant en su red, solo el reporte del sync (estados, huellas y
  conteos, nunca cifras). Ninguna traza lleva contenido. Con datos reales, antes, su AISIA.

## Estado

Blueprint con laboratorio completo (0.4.2). Recorridos y evidencia en `evidencia/` y en `docs/goals/plataforma-t25.md`.
Propuestas sin firmar en `docs/goals/plataforma-t25-propuestas/`.

## Cómo está hecho

Núcleo (`.`) sin React, Next, Supabase ni Cloudflare (prueba L9); adaptadores en `./pglite`, `./superficies`,
`./borde` y `./contratos`. Pruebas: `npm run prueba` (contrato, control, release, sync, núcleo). Sabotajes:
`node evidencia/sabotajes.ts`. Laboratorio: `dist/laboratorio/*.js` (tenants, releases, sync, servidor, F2, F3, borde,
operación).
