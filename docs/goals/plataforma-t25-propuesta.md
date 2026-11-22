# Turno 25 · Propuesta de producción: CLI + MCP + A2A, multitenant B2B

> Copia en el repo de `t25_producto.md` (laboratorio). Único cambio: el código de error se escribe `t25-…` en minúsculas,
> porque «T» + dos dígitos es la forma de un identificador de caso-trampa y la gobernanza la prohíbe en el árbol.
>
> Borrador del 2026-11-19, leído contra `lisagomez/template` en `e542533` (merge #327). Propuesta, no decisión:
> lo que toca gates (C1, C3, C4, C5) lo decide y firma el laboratorio. §8 (bases elásticas con Cloudflare) añadido el
> 2026-11-19; §9 (producción a largo plazo y escalable) añadido el 2026-11-20.

## 0. Respuesta corta

Sí: CLI **y** MCP, más A2A y la web, como **superficies delgadas sobre un mismo núcleo** (`tools/<producto>`, sin
React/Next/Supabase). El repo ya lo hace en tres herramientas:

- `tools/oraculo-empresarial` 1.5.0: CLI + servidor MCP por stdio, zip autocontenido (`empaqueta:oraculo`), `conectar`.
- `tools/plano-mcp` 0.1.0: las mismas doce herramientas como MCP y como CLI `plano`, credencial por negocio.
- `tools/estudio-dashboards` 0.1.0: CLI en seco por defecto sobre MetricFlow/dbt.

Lo que falta es lo de producción: tenants y roles comunes, release firmado con validación por cliente, telemetría
de punta a punta y el grafo de soluciones.

## 1. Superficies

| Superficie | Para quién | Notas |
|---|---|---|
| CLI | agentes del cliente, scripts, CI | Por defecto (CLI-first). En seco salvo `--aplicar` + `--confirmada-por`. Medido en el repo: los MCP cuestan ~20 363 tok/sesión siempre; el CLI solo al invocarlo |
| MCP stdio | el agente del cliente en su máquina (Claude, Codex, Gemini) | Los datos no salen. Registrar el MCP es CDC (C1) |
| MCP remoto | tenants SaaS | Spec 2026-07-28: sin sesión de protocolo, cualquier instancia atiende cualquier petición; OAuth 2.1 como resource server (RFC 9728 + RFC 8707), token con audiencia del servidor; DCR deprecado |
| A2A | otro agente que delega una tarea larga | v1.0 trae Agent Cards firmadas y multitenancy; el repo pinea `@a2a-js/sdk` 1.1.0. Exponer a un partner = gate humano con C3 + C4 |
| Web (capa) | personas | lienzo, mapa, freno y sala de aprobaciones |

Regla: un esquema zod genera `tools/list`, el `--help` y las skills de la Agent Card. Una prueba de contrato
falla si divergen.

## 2. Multitenancy y roles

**Tres modos de despliegue** por tenant:

- **Pool**: app compartida + Postgres con RLS por `org_id`. Pymes, datos sintéticos o poco sensibles.
- **Silo**: base, workers y modelo semántico dedicados. Empresas.
- **En su red**: patrón `docker-compose.despacho.yml` (redes `internal: true`, Caddy como única salida). Datos
  sensibles o residencia: Supabase no tiene región en México (D10 de Soporte SAP; confirmado en su lista de
  regiones el 2026-11-19: en Latinoamérica solo São Paulo).

**Roles.** Hoy cada producto define los suyos en un `check` (SGI: `admin_pyme`, `alta_direccion`,
`dueno_proceso`, `auditor_interno`, `consultor`; landings: `dueno`, `editor`). Propuesta: RBAC común en la base
(`TPL-feature-auth`) con catálogo de permisos; cada producto mapea sus roles a permisos.

| Rol | Puede |
|---|---|
| Admin de organización | SSO (OIDC/SAML), SCIM, usuarios, facturación |
| Admin de datos | conectar fuentes, aprobar métricas del modelo semántico (dbt), definir filtros de fila |
| Analista / editor | editar tableros, proponer métricas (diff del YAML) |
| Dirección / consulta | pedir vistas por frase, ver hallazgos |
| Aprobador | lo irreversible (freno, sala-a2a): publicar, alertas con canal, aplicar una solución |
| Auditor | solo lectura de bitácora y trazas |
| Agente (no humano) | credencial por tenant y alcance, revocable, con bitácora (patrón `PLANO_CREDENCIAL`) |
| Soporte Turno 25 | break-glass con caducidad y registro |

Cumplimiento: el tenant sale del token, nunca de un argumento de herramienta; claims → RLS; filtros de fila del
modelo semántico los inyecta el consultor, no el LLM; `tools/list` filtrado por rol; `service_role` nunca en
superficies de negocio (C7).

## 3. Versiones: repo original ↔ clientes

```
monorepo → validate + regresión → CDC firmado → empaqueta → release.json firmado → registro privado
→ canal (lab → canario → estable) → agente de sync del tenant (pull, solo saliente)
→ verifica firma contra ancla → preflight en sombra → informe → aprueba el admin del cliente
→ aplica (expand/contract) → health + SLO → rollback automático si quema → reporta estado
```

**`release.json`**: versión exacta de cada herramienta, digests de imágenes, migraciones, versión del paquete
semántico base, pineos de modelo (`routing-modelos.json`), versiones de protocolo MCP/A2A soportadas, huella del
`validate`, firma (Sigstore/cosign + SBOM + procedencia SLSA).

**Preflight por tenant**: migraciones sobre una copia; `dbt build` + `dbt test` sobre sus datos; validación de
MetricFlow; diff semántico (qué métricas cambian y qué tableros tocan); consultas doradas del tenant (misma cifra o
diferencia explicada); contrato de herramientas CLI/MCP/A2A (incompatible = mayor); regresión de conducta (capa A).

**Personalización del cliente**: paquete dbt base pineado + overlay del cliente. La base no se edita en el tenant;
lo que el cliente propone sube como diff. De vuelta al laboratorio solo viajan conteos y huellas (C4).

Piezas que ya existen: `npm run empaqueta` (prueba el tarball en un proyecto limpio), pin exacto (C1),
`vigila:versiones` (avisa, nunca mueve), `actualizar-capa` (verifica firma contra ancla y se detiene en el CDC),
`proyecta:gates`.

## 4. Escalar

- App, MCP remoto y frente A2A sin estado, horizontales detrás de un balanceador.
- Lo pesado a colas: workers de MetricFlow (~200 MB RSS por proceso, p95 33 ms medidos el 2026-10-20), OCR/GPU aparte.
- El cómputo en el warehouse del cliente (pushdown); caché por (tenant, métrica, dimensiones, filtros, versión del modelo).
- Celdas: N tenants por celda; una empresa = su celda. Compose por celda hasta que duela; luego k3s (YAGNI).
- Cuotas por tenant y por credencial; presupuesto de LLM fail-closed por tenant (aviso al 80 %, como sala-a2a).

## 5. Observabilidad y traza de errores

- OpenTelemetry de punta a punta: `traceparent` de la web al agente (`invoke_agent`), al modelo (`chat`), a la
  herramienta (`execute_tool`, también por MCP), a MetricFlow y al warehouse; por A2A, en la metadata de la tarea.
- Convenciones GenAI y MCP en estado Development: pinear la versión.
- Atributos: tenant (seudónimo), rol, credencial del agente, release, versión del modelo semántico y del tablero,
  huella del prompt, modelo pineado, tokens, coste (`null` si no hay dato, nunca 0).
- Contenido apagado por defecto (C4). En su red: collector local con redacción; sube solo agregados y huellas.
- Error visible: `t25-<área>-<n> · traza <id>`, con huella (fingerprint) y taxonomía: datos, semántica, agente,
  plataforma, permisos.
- SLO: p95 de regenerar un tablero, % de parches rechazados, frescura, coste por tenant. Trayectorias (spec 011)
  por muestreo para evaluar al agente en producción.

## 6. Grafo de soluciones aplicadas por A2A

Nodos: Incidente (huella) → Diagnóstico → Solución@versión → Aplicación (tenant, agente, aprobación humana) →
Verificación (lazo con evidencia) → Release o Regla. Mismo formato que `docs/grafos/*.json` (nodos, aristas, lazos).

Cada tarea A2A que aplica algo emite: `trace_id`, huella del error, `solucion@version`, sha256 del artefacto
aprobado (sala-a2a), id de la aprobación, resultado verificado. Solo se agrega (append-only) con cadena SHA-256,
como el Oráculo.

Uso: error nuevo → búsqueda por huella → soluciones ordenadas por tasa de éxito verificada en otros tenants (solo
conteos) → el agente propone → una persona aprueba → se aplica → se verifica → el grafo aprende. Si funcionó en 3+
tenants, pasa a candidata a regla en `tools/conocimiento` (firma del laboratorio) o a arreglo de la base, y viaja
en la siguiente release (§3). Almacén: Postgres (nodos/aristas + CTE recursivas) antes que una base de grafos.

## 7. Orden sugerido

1. **F1**: un producto (Estudio de dashboards + Oráculo), un cliente en su red, CLI + MCP stdio, `release.json`
   firmado y agente de sync con preflight. Con datos reales, su AISIA antes.
2. **F2**: pool multitenant con SSO/RBAC común, MCP remoto con OAuth, OTel, celdas.
3. **F3**: A2A abierto a partners (Agent Cards firmadas) y grafo de soluciones entre tenants.

## 8. Bases elásticas con Cloudflare (añadido el 2026-11-19)

### 8.1 Lo que ya hay en el repo

- **Laboratorio alojado de Soporte SAP** (`scripts/laboratorio-alojado/`): Worker + Container + Durable Object con
  SQLite, detrás de Cloudflare Access, observabilidad apagada para que el texto del experto no vaya a los logs. El
  `wrangler.jsonc` ya declara que Containers solo ofrece las jurisdicciones `eu` y `fedramp`, y fija `ENAM` como
  región aproximada.
- **Almacén elástico del Oráculo** (`tools/oraculo-empresarial/src/almacen/`): `ModoAlmacen = local | cloudflare |
  hibrido`; esquema SQLite con FTS5, columna `inquilino` y cadena SHA-256, pensado para pasar a D1 + R2. El conector
  actual va por la API REST de D1 con `CLOUDFLARE_API_TOKEN`. El README dice que el modo `cloudflare` no tiene
  decisión C4 ni AISIA: solo datos sintéticos.

### 8.2 Qué ofrece Cloudflare (noviembre de 2026)

| Pieza | Qué es | Límites y notas |
|---|---|---|
| D1 | SQLite serverless | 10 GB por base, 50 000 bases por cuenta, 1 TB por cuenta (Workers Paid); Time Travel de 30 días; réplicas de lectura opt-in con Sessions API; las escrituras van a un solo primario; soporta FTS5 y JSON; jurisdicción `eu`/`fedramp` (y `us` según el changelog) fijada al crear la base |
| Durable Objects (SQLite) | SQLite privado por objeto, un solo hilo por objeto | 10 GB por objeto desde el GA; almacenamiento facturado desde enero de 2026; jurisdicciones; las location hints no garantizan |
| Hyperdrive | Pooling y caché hacia Postgres/MySQL existentes | No guarda datos. Con Supabase: conexión directa, no la del pooler (doble pooling). El driver serverless de Neon va por WebSockets y se salta Hyperdrive |
| R2 + Data Catalog + R2 SQL | Objetos sin egress; catálogo Apache Iceberg con compactación; motor SQL distribuido | R2 SQL en beta abierta (JOINs desde mayo de 2026). El catálogo expone REST Iceberg para DuckDB, Spark o Snowflake |
| Containers | Contenedores Linux junto a Workers | GA el 13 de abril de 2026, cobro por CPU activa. Aquí corren MetricFlow/dbt (Python) y OCR |
| Agents SDK | MCP remoto y agentes sobre Workers | v0.20.0 soporta MCP 2026-07-28 sin sesión ni Durable Object |
| Observabilidad de Workers | Trazas y logs por OTLP | Exportación en beta, sin métricas todavía; `persist: false` para no guardarlas en Cloudflare |

### 8.3 Postgres elástico por fuera (vía Hyperdrive)

| Opción | Elasticidad | ¿Región México? | Nota |
|---|---|---|---|
| Supabase (golden path) | gestionado, no serverless puro | No (LatAm: solo São Paulo) | RLS y auth ya usados en el repo |
| Neon / Lakebase | cómputo y almacenamiento separados, branching, escala a cero | No | Branching = la copia del preflight (§3) |
| Aurora serverless (AWS) | escala a 0 ACU, hasta 256 ACU | Sí, `mx-central-1` (anuncio de agosto de 2026; una página de docs aún dice «no disponible»: verificar en consola) | Única opción elástica con datos en México |
| Nile | Postgres consciente de tenants: aislamiento, backups y colocación por tenant | Por confirmar | Joven: evaluar madurez antes de producción |

### 8.4 Qué va dónde

| Carga | Recomendación | Por qué |
|---|---|---|
| Plano de control (tenants, roles, releases, aprobaciones, grafo de soluciones) | Postgres (Supabase hoy; Neon si se quiere branching; Aurora serverless si se exige México) + Hyperdrive | RLS, transacciones, CTE recursivas; poco volumen |
| Estado por tenant (Oráculo, versiones de tableros, memoria de la capa) | D1, **una base por tenant**, jurisdicción al crearla | El Oráculo ya es SQLite + FTS5 con `inquilino`; aislamiento por base |
| Coordinación (tareas A2A, sala, presupuesto fail-closed, límites por credencial) | Durable Objects, uno por tenant o por tarea | Consistencia fuerte por objeto |
| Documentos y artefactos (CFDI, PDF, releases, SBOM) | R2 con jurisdicción | Sin egress |
| Analítica del pool (dbt + MetricFlow) | Iceberg en R2 + DuckDB / dbt-duckdb + MetricFlow en un Container | Es el mismo motor del laboratorio Golfo Norte (DuckDB); R2 SQL queda para exploración mientras siga en beta |
| Analítica en silo / en su red | Warehouse del cliente | El cómputo no se mueve |
| MCP remoto y A2A | Workers + Agents SDK | MCP 2026-07-28 sin sesión |
| Telemetría | Export OTLP de Workers con `persist: false` a colector propio | Redacción y C4 bajo control propio |

Por modo: **pool** casi todo en Cloudflare con el control en Postgres; **silo** Postgres elástico dedicado +
Hyperdrive + Container dedicado; **en su red** Cloudflare solo como puerta (Tunnel + Access, ya usados en el
laboratorio): los datos no se guardan en Cloudflare, pero el tráfico sí pasa por su red (decisión C4).

### 8.5 Bloqueadores antes de datos reales

1. **Residencia.** No hay jurisdicción México en D1, Durable Objects, R2 ni Containers; la jurisdicción fija dónde se
   guarda, no desde dónde se accede. Para datos que deban quedarse en México: Aurora serverless en `mx-central-1` o
   el modo en su red.
2. **Borrado.** Time Travel guarda 30 días: el «limpiar sin rastro» del Oráculo y la caducidad a 90 días dejan de
   ser inmediatos en D1. Va a la AISIA.
3. **Credencial.** La API REST de D1 es para administración (límite global de la API de Cloudflare), y un token con
   permiso D1 es de cuenta (confirmarlo): en multitenant equivale a `service_role` (C7). El CLI/MCP del cliente nunca
   lleva ese token; llama a un Worker con binding a su base, con OAuth por tenant.
4. **Golden path.** D1 y Durable Objects no son Supabase: adoptarlos es decisión del laboratorio (CDC). La regla
   «RLS siempre» necesita su equivalente: aislamiento por base, tenant desde el token y una prueba de fuga entre
   tenants en el `validate`.
5. **Escrituras.** D1 tiene un solo primario por base: bien para estado por tenant, mal para cargas de escritura
   intensas (eventos y telemetría van a R2/Iceberg o a Postgres).

### 8.6 Primer paso medible

Oráculo en D1 **por binding** (no por API REST), una base por tenant sintético: medir latencia de `preguntar`, FTS5
sin acentos, coste por tenant y una prueba de fuga entre dos tenants. Con eso se decide si el modo `cloudflare` pasa
a AISIA.

## 9. Producción a largo plazo y escalable (añadido el 2026-11-20)

> Principio: se escala por **disparador medido**, no por fecha ni a ojo. Los umbrales de esta sección son hipótesis
> que se miden en la etapa anterior; hasta medirlos se declaran «por medir», igual que el RPO/RTO antes de GATE 3.

### 9.1 Etapas y disparadores

| Etapa | Alcance | Infraestructura | Se pasa a la siguiente cuando… |
|---|---|---|---|
| E0 · Laboratorio | tenants sintéticos y un piloto | compose en VPS + laboratorio alojado en Cloudflare | hay un cliente con datos reales y su AISIA firmada |
| E1 · Primeros clientes | decenas de tenants | una celda pool + silos o modo en su red; Postgres gestionado; anillos de release a mano | una celda llega al 80 % de su presupuesto (9.2) o el trabajo manual de releases pasa de un umbral por medir |
| E2 · Crecimiento | cientos | varias celdas; borde en Cloudflare (D1 por tenant, Durable Objects, R2, Containers); preflight y anillos automáticos | el plano de control o una cuenta de Cloudflare se acerca a un límite duro (p. ej. 50 000 bases D1 por cuenta), o entra un segundo país con residencia propia |
| E3 · Escala | miles, varios países | plano de control replicado por región; celdas por región y por cuenta; residencia por país | — |

### 9.2 Arquitectura celular

- **Celda** = unidad de despliegue, de falla y de costo: app + bases + workers + colas + colector de telemetría. No
  comparte nada con otra celda salvo el plano de control.
- **Enrutador de celdas** en el plano de control: `tenant → celda → región`. El token del tenant lleva su celda; nunca
  se infiere de la URL ni de un argumento.
- **Presupuesto por celda** (todo por medir en E1): número de tenants, conexiones, tamaño de bases, CPU de
  Containers, costo mensual y p95. Al 80 % se abre una celda nueva; no se agranda la existente.
- **Mover un tenant de celda** es una operación de producto, no un favor manual: exportar su D1 e importarla,
  replicación lógica en Postgres, copia de R2, corte con ventana y verificación con las consultas doradas. Se ensaya
  cada trimestre.
- **Releases por celda**: el canario es una celda interna; luego las celdas por anillo. Una celda que agota su error
  budget congela su anillo (9.5).
- **Techos de Cloudflare como techo de celda**: Containers subió en febrero de 2026 a 1 500 vCPU y 6 TiB por cuenta,
  pero todavía no trae autoescalado propio (se reparte entre un número fijo de instancias con `getRandom`); el pool de
  MetricFlow se dimensiona por celda y se mide. D1 admite 50 000 bases por cuenta: al acercarse, una cuenta por grupo
  de celdas.
- **Código propio de un tenant** (conectores o transformaciones que genere el agente): si algún día se ejecuta, va en
  Workers for Platforms, con un namespace de despacho y aislamiento por tenant, nunca dentro del Worker de la celda.
  Ejecutarlo es CDC + C3.

### 9.3 Datos a largo plazo

- **Niveles**: caliente (Postgres del control, D1 por tenant) → tibio (Iceberg en R2, consultado por DuckDB y
  MetricFlow) → frío (archivo en R2 con jurisdicción y caducidad). Cada clase de dato declara su retención en la AISIA
  del producto; nada se guarda «por si acaso».
- **Esquema**: migraciones siempre expand/contract; en Iceberg, evolución de esquema sin reescribir; la versión del
  modelo semántico va en `release.json`.
- **Modelo semántico portable**: MetricFlow es Apache 2.0 desde octubre de 2025 y la Open Semantic Interchange entró a
  la incubadora de Apache como Apache Ossie en junio de 2026. Las métricas se mantienen en el YAML de MetricFlow y se
  exportan a Ossie cuando el formato madure: el cliente no queda atado a un BI ni a Turno 25.
- **Portabilidad y baja del tenant**: exportación completa en formatos abiertos (SQLite o volcado SQL, Parquet/Iceberg,
  JSON de tableros) y borrado de punta a punta con constancia, incluidos respaldos y ventanas como Time Travel
  (30 días). Atiende también los derechos ARCO.
- **Residencia por país**: la decide el enrutador de celdas; México → Aurora serverless en `mx-central-1` o modo en
  su red (§8.5).

### 9.4 Continuidad y recuperación

- Regla del repo: RPO/RTO **«desconocidos» hasta cerrar GATE 3** (restauración probada). Plan para cerrarlo:
  inventario por celda (`BUSINESS_LOGIC.md` §4), simulacro de restauración por celda cada trimestre y, una vez al año,
  una celda restaurada completa en otra región.
- **Plano de control con réplica en otra región.** Si el control cae, las celdas siguen con su último estado conocido
  en modo degradado: leen y operan, pero no hay releases ni altas.
- **Caída de Cloudflare**: el núcleo no depende de la plataforma, así que el CLI y el MCP stdio siguen en local. Para
  el pool, una celda de respaldo fuera de Cloudflare (compose en Hetzner) levantada desde el mismo `release.json`.

### 9.5 Operación: SLO, error budget y guardias

- **SLO por plan** (pool, silo, en su red): disponibilidad de MCP y A2A, p95 de regenerar un tablero, frescura de
  datos, tiempo de aplicar un arreglo en todos los tenants afectados.
- **Error budget**: si una celda lo agota, se congela su anillo de releases salvo arreglos. El agente no puede saltarse
  la congelación (gate humano).
- **Guardias y runbooks**: cada huella frecuente del grafo de soluciones (§6) tiene su runbook; el agente propone y la
  persona de guardia aprueba. Incidentes por la plantilla C6, con caso de regresión al cerrar.
- **Revisión trimestral**: costo por tenant, p95, % de tenants en la última estable, deriva de versiones, éxito de
  simulacros, % de soluciones promovidas a regla.

### 9.6 Costo y economía por tenant

- Todo costo se etiqueta por tenant y celda: infraestructura (Workers, D1, Durable Objects, R2, Containers, Postgres)
  y LLM (ya contabilizado en `src/lib/ai/contabilidad.ts`, con `null` cuando no hay dato).
- **Margen por plan** = precio − costo medido por tenant. Sin costo medido, el plan no se publica.
- Palancas, en orden: routing por nivel (C8) y caché de prefijo; caché de consultas semánticas; escala a cero (Aurora,
  Neon, Containers apagados); pasar a silo a los tenants grandes, con su propio costo.
- El corte al 100 % del presupuesto lo decide la app por plan, no el módulo: es una decisión con víctima (C4).

### 9.7 Ciclo de vida de versiones

- **Canales**: estable (cadencia por decidir) y LTS para empresas (ventana de soporte por decidir); en LTS solo entran
  arreglos de seguridad.
- **Ventana de soporte**: N-2 versiones mayores. Cada servidor anuncia su rango y el CLI avisa antes de que caduque.
- **Deprecación** anunciada con fecha en `tools/list`, en la Agent Card y en el CLI; ninguna herramienta se retira sin
  una versión intermedia que avise.
- **Matriz de compatibilidad** generada en CI: versión del producto × protocolo MCP × protocolo A2A × versión del
  modelo semántico.

### 9.8 Portabilidad y salida

| Pieza | Estándar | Salida |
|---|---|---|
| D1 | SQLite | archivo SQLite o Postgres |
| Durable Objects | SQLite por objeto | tablas en Postgres |
| R2 | API S3 | cualquier almacén compatible con S3 |
| Datos analíticos | Apache Iceberg / Parquet | Spark, Snowflake, DuckDB |
| Workers | JS estándar, núcleo sin APIs de la plataforma | Node en contenedor |
| Telemetría | OTLP | cualquier backend OpenTelemetry |
| Semántica | YAML de MetricFlow / Apache Ossie | otro motor semántico |
| Protocolos | MCP, A2A | cualquier cliente o agente compatible |

- Regla de arquitectura: igual que el núcleo no importa React, Next ni Supabase, **tampoco importa APIs de
  Cloudflare**; van en adaptadores (como `almacen/cloudflare-d1-r2.ts`).
- Simulacro de salida una vez al año: levantar una celda fuera de Cloudflare desde el mismo `release.json`.

### 9.9 Seguridad y cumplimiento

- **México**: la nueva LFPDPPP está vigente desde el 21 de marzo de 2025 y la autoridad pasó del INAI a la Secretaría
  Anticorrupción y Buen Gobierno. Revisar con abogado los avisos de privacidad, las transferencias a proveedores
  (Cloudflare, AWS, proveedores de LLM) y el tratamiento automatizado; entra en la AISIA de cada producto.
- **Certificaciones** que pedirán los clientes empresariales: SOC 2 Tipo II o ISO/IEC 27001; para la parte de IA,
  ISO/IEC 42001. Los controles C1–C7 y la bitácora de CDC ya son evidencia reutilizable.
- Modelo de amenazas (C3) en cada superficie nueva; pentest anual; rotación de llaves y secretos por tenant; SBOM y
  escaneo de vulnerabilidades en cada release.
- Bitácoras inmutables (cadena SHA-256) para aprobaciones, releases y aplicaciones del A2A.

### 9.10 Equipo y propiedad

| Quién | Es dueño de |
|---|---|
| Laboratorio | firmas (CDC, AISIA, riesgo) y decisiones |
| Plataforma | plano de control, celdas, releases, observabilidad, guardias |
| Producto | herramientas del núcleo, modelo semántico base, conectores |
| Agentes | operan con credencial y alcance; todo lo irreversible pasa por una persona |

## Abierto (laboratorio)

- Qué producto sale primero.
- Modo por defecto: SaaS o en la red del cliente (residencia).
- IdP y backend de observabilidad.
- Publicar MCP remoto y A2A: CDC (C1) + C3 + C4.
- Adoptar Cloudflare como borde elástico (D1, Durable Objects, R2, Containers): CDC sobre el golden path.
- Residencia en México: Aurora serverless en `mx-central-1` o solo modo en su red.
- AISIA del modo `cloudflare` del Oráculo (incluye Time Travel de 30 días).
- Umbrales del presupuesto de celda (se miden en E1).
- Cadencia del canal estable y ventana del LTS.
- Certificación objetivo: SOC 2 Tipo II o ISO/IEC 27001 (y si ISO/IEC 42001).
- Calendario y presupuesto de los simulacros (restauración, mover tenant, salida de Cloudflare).

## Fuentes

- MCP 2026-07-28: https://blog.modelcontextprotocol.io/posts/2026-07-28/
- Autorización MCP: https://workos.com/blog/what-is-mcp-authorization
- A2A v1.0: https://www.testmuai.com/blog/a2a-protocol-v1/
- OTel GenAI: https://www.greptime.com/blogs/2026-05-09-opentelemetry-genai-semantic-conventions
- D1, límites: https://developers.cloudflare.com/d1/platform/limits
- D1, ubicación de datos: https://developers.cloudflare.com/d1/configuration/data-location/
- D1, SQL y extensiones: https://developers.cloudflare.com/d1/reference/sql-statements
- D1, API REST para administración: https://developers.cloudflare.com/d1/tutorials/build-an-api-to-access-d1/
- Durable Objects, changelog: https://developers.cloudflare.com/durable-objects/changelog/
- Hyperdrive: https://developers.cloudflare.com/hyperdrive/concepts/how-hyperdrive-works/
- R2 Data Catalog: https://developers.cloudflare.com/changelog/post/2026-05-28-r2-data-catalog-dashboard/
- Containers GA: https://developers.cloudflare.com/changelog/post/2026-04-13-containers-sandbox-ga/
- Containers, límites de febrero de 2026: https://developers.cloudflare.com/changelog/post/2026-02-25-higher-container-resource-limits/index.md
- Containers, autoescalado (FAQ): https://developers.cloudflare.com/containers/faq/
- Workers for Platforms: https://developers.cloudflare.com/cloudflare-for-platforms/workers-for-platforms
- Agents SDK y MCP 2026-07-28: https://developers.cloudflare.com/changelog/post/2026-07-27-agents-sdk-v0.20.0-mcp-sdk-v2/
- OTel en Workers: https://developers.cloudflare.com/workers/observability/exporting-opentelemetry-data
- Regiones de Supabase: https://supabase.com/docs/guides/platform/regions
- Regiones de Neon: https://neon.com/docs/introduction/regions
- Aurora serverless en México: https://aws.amazon.com/about-aws/whats-new/2026/08/amazon-aurora-serverless-performance-improvement-additional-regions/
- Nile: https://docs.thenile.dev/docs/nile-in-3-minutes
- MetricFlow en Apache 2.0: https://www.getdbt.com/blog/open-source-metricflow-governed-metrics
- Apache Ossie (antes OSI): https://www.dremio.com/blog/apache-ossie-the-open-semantic-interchange-joins-the-apache-incubator
- Nueva LFPDPPP: https://www.garrigues.com/es_ES/noticia/mexico-nueva-ley-federal-proteccion-datos-personales-posesion-particulares-introduce
