# @tu-scope/plataforma

Llevas un producto a un cliente B2B y cada actualización le llega firmada, probada en sombra contra sus propias cifras,
aplicada solo con la aprobación de su admin y revertida sola si quema su SLO: en su red, en una pool o en un silo.

## Qué hace

Es para el laboratorio de Turno 25, que construye y firma los releases; para el admin de cada cliente, que los aprueba;
y para los usuarios y agentes del cliente, que consultan los productos (hoy, el Oráculo y el Estudio de dashboards).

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
  ranking entre tenants solo por conteos; regla candidata con 3+ tenants verificados. También lleva el conteo de la
  regla de tres de la spec 022 (migración 011): cada capa avisa `(cliente, clave, verificada)` y
  `clientesConCapsula` devuelve un número y nada más, sin los tenants de baja ni las evidencias caducadas.
- **Operación**: error budget que congela el anillo, mover un tenant de celda, restaurar una celda, salida de
  Cloudflare desde el mismo release, baja con exportación abierta y constancia, matriz de compatibilidad, costo con
  `null` donde no hay dato. Si una celda quedó «congelada sin fecha» (vista del formato anterior), el agente no
  acepta ningún verde: la plataforma publica primero un estado congelado firmado nuevo y después el verde.
- **Borde emulado** (`./borde`): el Oráculo en D1 por binding con Miniflare del wrangler pineado.
- **Jira del cliente como fuente de solo lectura** (spec 021, desde 0.6.0, solo contra el Jira simulado):
  - siete herramientas `jira_*` del contrato: conectar, proyectos, elegir, actualizar, estado, métricas y
    desconectar;
  - las métricas de scrum (velocidad, comprometido frente a terminado, arrastre, tiempo de ciclo y backlog) van por
    proyecto, tablero, sprint o etiqueta, nunca por persona. Ningún grupo de menos de 3 personas se ve, ni restando;
  - la credencial va cifrada y su llave, fuera de la base;
  - solo se guardan los agregados, y desconectar lo borra todo con una constancia.

### Qué no hace
No publica nada ni expone nada fuera de loopback; no tiene IdP real (el sintético no autentica personas); no firma CDC,
AISIA ni reglas; no usa una cuenta de Cloudflare; no declara RPO/RTO de producción (los medidos son del laboratorio).

Tampoco se instala fuera de este monorepo todavía (ver «Instalación»), y en 0.6.0 no hay una vista web para que el
admin apruebe un release: en el laboratorio, la aprobación la emite `cli-sync aprueba` con el IdP sintético.

No se conecta a ningún Jira real, tampoco el de los socios: solo al simulado, en 127.0.0.1, hasta que el laboratorio
firme la AISIA de esa fuente. Ninguna herramienta escribe en Jira, ni da una métrica por persona.

## Casos de uso

- Llevar el Estudio y el Oráculo a un cliente **en su red** (F1): `docker compose` con redes `internal: true`.
- Una **pool** multitenant (F2) con SSO, MCP remoto y web por rol; un **silo** por su anillo LTS.
- Que un **agente partner** pida por A2A aplicar el arreglo de un error, con una persona aprobando (F3).
- El **admin de un cliente** lee qué cambia en sus cifras (doradas, diff semántico, contrato) antes de aprobar una
  actualización. Si al aplicarla se degrada el servicio, vuelve sola a la versión anterior.
- Un **usuario de la pool** entra con el SSO de su empresa y solo ve lo que su rol permite (dirección, analista,
  admin de datos, auditor, admin de organización); nunca ve nada de otro tenant.
- El **laboratorio** sigue una petición de punta a punta en una sola traza sin texto de negocio. Cuando un error ya
  se resolvió en otros tenants, el grafo le propone esa solución, ordenada por éxito verificado.
- La **plataforma** mueve un tenant de celda, restaura una celda o da de baja un tenant con exportación y constancia,
  como operación probada y no como favor manual.
- El **admin de datos** conecta el Jira de su empresa con permisos de solo lectura y elige qué proyectos entran.
  Después, sus analistas y agentes consultan cómo trabaja cada equipo, por MCP, A2A o la CLI, sin que la plataforma
  pueda medir a una persona.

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
  Medido el 2026-11-24: un laboratorio de cero con los cinco tenants derivados, un release y dos tenants aplicados
  ocupa 180 MB.
- **Salida del perímetro (C4)**: hacia OpenRouter, solo el catálogo de métricas, la especificación del tablero y la
  instrucción (texto sintético en el laboratorio); del tenant en su red, solo el reporte del sync (estados, huellas y
  conteos, nunca cifras). Ninguna traza lleva contenido. Con datos reales, antes, su AISIA.

## Instalación

Es un paquete **privado** del monorepo (`"private": true`): no está en ningún registro, y publicarlo es gate humano.
Todo se corre desde este repo.

1. **Lo del sistema**: Node `>=22.18`, `uv` (instala por su cuenta el Python 3.12 del lock), `ssh-keygen`, `tar` y
   `gzip`. Docker solo si vas a probar F1.
2. **Los datos sintéticos**: los CSV de Golfo Norte (empresa ficticia) viven fuera de git, en
   `.datos/estudio-dashboards/golfo_norte/data/raw/` del checkout principal; también sirven desde un worktree. Si
   están en otro sitio, apúntalos con `ESTUDIO_GN_DATOS`. Sin ellos no se deriva ningún tenant.
3. **Construir**, desde la raíz del repo:
   ```bash
   npm ci
   npm run prepara:gate      # construye tools/ en orden de dependencias: Estudio y sala-a2a antes que la plataforma
   ```
   Para reconstruir solo esta herramienta: `cd tools/plataforma && npm run build`.
4. **Comprobar**: `cd tools/plataforma && npm run prueba`. Compila y corre 231 pruebas (en verde el 2026-12-28, en 0.8.1).
5. **El entorno de Python** lo crea el **alta del tenant** la primera vez que lo necesita (`uv venv` + `uv pip sync`
   con hashes), en `~/.cache/estudio-dashboards-semantica/venv-<huella del lock>` o donde diga `ESTUDIO_MF_VENV`.
   El **preflight NO lo crea**: solo lo exige, y si falta lo dice nombrando el binario que no arrancó. Es a propósito —
   en su red el tenant monta ese venv read-only y ahí no se puede crear nada: lo provisiona quien levanta el tenant.
   Hasta el 2026-12-13 este punto decía que lo creaba el preflight, y no era cierto: en una máquina fría el alta moría
   con un `TypeError` del propio manejador de errores (arreglado en `src/base/proceso.ts`).

Las llaves del laboratorio (la de releases y el ancla `firmas-permitidas`) se crean solas la primera vez que se
construye un release, en `~/.config/t25-plataforma/` con permisos 0600 y 0700. La privada nunca se imprime ni entra
a git. La que cifra los secretos de Jira (spec 021) vive en el mismo sitio, `llaves/secretos-jira.key` (0600), y se
crea la primera vez que se pide; con permisos más abiertos no se usa. Si se pierde, ningún token guardado abre y cada
tenant tiene que desconectar y volver a conectar su Jira. No se pierde nada que Jira no tenga: los agregados se
recalculan desde allí.

## Uso

Todo lo que sigue corre en `tools/plataforma`. Con `T25_LAB` y `T25_LLAVES` apuntando a otra carpeta, tienes un
laboratorio aparte que no toca el de `~/.t25-lab`, y sus recorridos dejan la evidencia en `<lab>/evidencia`: la de
`evidencia/` es la versionada del laboratorio por defecto y solo la escribe ese. Para los sabotajes contra la pool viva
de otro laboratorio, `T25_LAB_VIVO=<lab>` les dice de dónde leer las credenciales.

### Quién usa qué

| Quién | Qué usa | Dónde |
|---|---|---|
| El laboratorio | `t25` (contratos), `cli-release` (construir, firmar, publicar en canal), los recorridos y los sabotajes | esta carpeta |
| El admin de un cliente | el informe de preflight y su aprobación (`cli-sync informe` / `aprueba` en el laboratorio) | su tenant |
| El agente de sync | `cli-agente.js`, autocontenido, un ciclo por invocación | el tenant (F1: su red) |
| Los usuarios de la pool | la web por rol y el MCP remoto, con el SSO | `127.0.0.1:7430` y `:7410` |
| Un agente partner | el frente A2A y su Agent Card firmada | `127.0.0.1:7420` |

### La CLI `t25`

```bash
node dist/cli.js ayuda oraculo        # las herramientas del contrato (también: estudio, plataforma)
node dist/cli.js genera-contratos     # en seco: ✓ igual / ✗ difiere; con --aplicar, escribe
```

Las herramientas de la plataforma que declaran comando van por el MCP remoto, con el token del IdP en `T25_TOKEN`
(nunca se imprime) y el MCP en `T25_MCP` (por defecto `http://127.0.0.1:7410/mcp`). Lo que escribe, en seco salvo
`--aplicar`:

```bash
node dist/cli.js jira-estado
node dist/cli.js jira-metricas proyecto --proyecto ALFA     # o tablero, sprint, etiqueta: nunca por persona
node dist/cli.js jira-elegir ALFA,GAMMA --aplicar
node dist/cli.js jira-desconectar --aplicar --confirmada-por "quien lo confirmó"
```

### Un tenant de cero a su primera versión

Corrido de punta a punta el 2026-11-24, en un laboratorio vacío (tiempos de esta máquina):

```bash
node dist/laboratorio/cli-tenants.js                                  # 5 tenants sintéticos + L2 (~9 s)
node dist/laboratorio/cli-release.js construye 1.0.0 --canal estable  # release firmado y publicado (~2 s)
node dist/laboratorio/cli-release.js verifica estable                 # firma contra el ancla: "ok": true
node dist/laboratorio/cli-sync.js alta todos                          # config, ancla fijada y doradas de cada tenant
node dist/laboratorio/cli-sync.js ciclo t-sureste                     # ESPERANDO_APROBACION (~19 s de preflight)
node dist/laboratorio/cli-sync.js informe t-sureste 1.0.0             # lo que lee el admin antes de aprobar
node dist/laboratorio/cli-sync.js aprueba t-sureste 1.0.0             # el admin firma la huella de ESE informe
node dist/laboratorio/cli-sync.js ciclo t-sureste                     # APLICADO + SLO tras aplicar
node dist/laboratorio/cli-sync.js estado t-sureste                    # versión instalada y reportes
```

Los tenants son `t-golfo`, `t-centro` y `t-norte` (pool, canal `estable`), `t-occidente` (silo, canal `lts`) y
`t-sureste` (en su red). Los canales son `lab`, `canario`, `estable` y `lts`. `ciclo` acepta `--registro <dir>` y
`--version <v>`, y con `--informe` imprime el informe. El resto de releases del recorrido (1.1.0 a 1.8.0, tres con un
defecto sembrado a propósito, y después 1.9.0 y 2.0.0) está declarado en `src/laboratorio/releases.ts`.
`construye` y `canal` se niegan a publicar un release que declara menos cambio de contrato del que trae frente a
cualquier release desde el que un tenant puede llegar a él (desde 0.5.1): usan la misma regla que el preflight.

### El agente de sync en el tenant

En el tenant, el agente va sin el repo, con su `dist` y `zod`. `alta` lo deja en `<lab>/tenants/<id>/agente`:

```bash
node agente/dist/sync/cli-agente.js --tenant <dir> --registro <url|dir> [--reportes <url|dir>] [--informe]
```

Hace un ciclo por invocación; lo dispara un temporizador del cliente o una persona. Es lo único de la plataforma que
el tenant tiene fuera de una ranura, y no se actualiza solo: actualizarlo es una operación aparte. Para F1, `node
dist/laboratorio/red.js t-sureste` escribe `<lab>/red/t-sureste/compose.yml`: el tenant, la puerta (la única salida) y el
registro, en dos redes `internal: true` y sin ningún puerto hacia el host.

### La pool en marcha

```bash
node dist/laboratorio/servidor.js
```

Levanta el IdP sintético (`:7401`), el MCP remoto (`:7410`), el A2A (`:7420`), la web por rol (`:7430`) y el colector
OTLP (`:7440`), más un runtime por cada tenant de pool o silo con una versión aplicada. Todo en `127.0.0.1`. Cuando
está listo imprime `{"listo":true,"puertos":{…}}` (en 7 s con un tenant aplicado, el 2026-11-24). Se para con
`kill -TERM` a su PID. Exponer cualquiera de esos puertos es gate humano (C3 + C4).

### Los recorridos y los sabotajes

| Qué | Comando | Necesita |
|---|---|---|
| F2: OAuth 2.1, filtro por rol, fuga entre tenants, cuotas | `node dist/laboratorio/cli-f2.js` | la pool en marcha |
| F3: Agent Card, A2A, sala y grafo de soluciones | `node dist/laboratorio/cli-f3.js` | la pool en marcha |
| §9: compatibilidad, error budget, mover tenant, restaurar | `node dist/laboratorio/cli-operacion.js` | la pool **detenida** |
| Salida de Cloudflare y baja de un tenant | `node dist/laboratorio/cli-baja-y-salida.js` | la pool **detenida** |
| Borde emulado (D1, R2, Durable Object) | `cd borde && npm ci`, luego `node dist/laboratorio/cli-borde.js` | — |
| Borde en una cuenta REAL de Cloudflare: crea, mide y borra todo (solo sintéticos) | `node dist/laboratorio/cli-borde-real.js`; `--borra` si se cortó | una cuenta nueva y vacía, y su token en `~/.config/t25-plataforma/cloudflare/token` (0600) |
| La metadata de los workspaces para la D1 de cada agencia: un SQL por tenant y los comandos de wrangler (no llama a Cloudflare) | `node dist/laboratorio/cli-borde-workspaces.js [tenant] [--salida dir]` | workspaces dados de alta con `cli-alta-cliente` |
| Cada control roto a propósito (43, todos en rojo) | `npm run sabotajes` | la pool en marcha |
| Jira en el Estudio (spec 021): contrato, conectar, consultar por nivel, fecha de los datos y desconectar, contra el Jira simulado | `node dist/laboratorio/cli-jira-estudio.js <tenant>` | el tenant con el release 2.1.0 instalado |

Los recorridos completos, con sus salidas, están en `evidencia/` y en el reporte del goal. Asumen el laboratorio del
recorrido entero (los cinco tenants al día), no el de un solo release.

### Como librería

```ts
import { aAyuda } from '@tu-scope/plataforma'                 // contrato: tipos, generadores, comparador, permisos
import { CONTRATOS } from '@tu-scope/plataforma/contratos'    // oraculo, estudio, plataforma
```

`./pglite` da el plano de control sobre PGlite y `./borde`, el adaptador D1. Desde 0.8.0, la D1 de cada tenant
lleva también la metadata de sus workspaces, proyectada desde Postgres (`dist/borde/workspaces.js`) y servida por el
Worker en `GET /workspaces` y `GET /workspace`. `./superficies` da los cuatro servidores
(`servidorIdp`, `servidorMcpRemoto`, `servidorA2A`, `servidorWeb`) con `metadatosIdp`, `metadatosRecurso` y `tarjeta`.
`./obs` (desde 0.7.0) da las trazas sin contenido (`trazador`, `servidorColector`, `leeSpans`, `arbol`) y el error
visible (`errorVisible`): lo usa Growth NOVA para las trazas de su análisis de anuncios.
En 0.4.4 apuntaba a `dist/superficies/index.js`, que no existía; desde 0.4.5, `pruebas/paquete.ts` importa cada
subpath por el nombre del paquete, como un consumidor.

### Limpiar

Se borra quitando `<lab>` (por defecto `~/.t25-lab`) y `~/.config/t25-plataforma`. Nada queda en el repo.

## Estado

Blueprint con laboratorio completo (0.8.1). Recorridos y evidencia en `evidencia/` y en `docs/goals/plataforma-t25.md`.
Propuestas sin firmar en `docs/goals/plataforma-t25-propuestas/`.

El diseño y el porqué están en `docs/SDD-plataforma-t25.md`; el plan de lo que falta, en
`.claude/PRPs/PRP-020-plataforma-t25.md`; el QUÉ, en la spec 019 (`.claude/specs/019-plataforma-t25/`; hasta que entre a `main`, en la rama `specs/019-plataforma`).

## Cómo está hecho

Núcleo (`.`) sin React, Next, Supabase ni Cloudflare (prueba L9); adaptadores en `./pglite`, `./superficies`,
`./borde` y `./contratos`; las trazas y el error visible, en `./obs`. Pruebas: `npm run prueba` (contrato, control, release, sync, núcleo). Sabotajes:
`node evidencia/sabotajes.ts`. Laboratorio: `dist/laboratorio/*.js` (tenants, releases, sync, servidor, F2, F3, borde
emulado y en cuenta real, operación).

## Cambios

`CAMBIOS.md`, versión por versión.
