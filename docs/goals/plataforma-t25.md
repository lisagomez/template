# Plataforma de producción de Turno 25 — Spec

> **Spec**: `.claude/specs/019-plataforma-t25/` (la spec retroactiva de lo que construyó este goal).

> Compilado el 2026-11-21 con `/goal-compiler` a partir de la propuesta del laboratorio
> (`docs/goals/plataforma-t25-propuesta.md`, copia de `t25_producto.md` del 2026-11-19/20). La propuesta es la
> fuente del QUÉ; este spec la convierte en un objetivo con línea de meta. Donde la propuesta dice «abierto
> (laboratorio)», aquí sigue abierto: se construye para que la decisión sea barata, no se toma por el laboratorio.
> Los cuatro archivos del goal viven sin commitear en el árbol principal, en `/home/gsore/code/template/docs/goals/`:
> `plataforma-t25.md` (este spec), `plataforma-t25-grafo.json`, `plataforma-t25-plan.md` y `plataforma-t25-propuesta.md`.
> **Primer paso en el worktree:** cópialos a `docs/goals/` de tu rama, con su asiento en `inventario/activos.json`.
> Desde ahí se versionan y ahí actualizas los estados del grafo; el árbol principal no se toca.

## MISIÓN

Que exista, de punta a punta y funcionando en esta máquina, **la plataforma con la que Turno 25 lleva sus
productos a clientes B2B**: no un producto más, sino el camino por el que cualquier producto del monorepo sale
del laboratorio, llega a un tenant, se actualiza sin romperle sus cifras, se observa, se arregla y aprende de
cada arreglo. Al nivel de las mejores plataformas multitenant del mundo, recorrido completo con **Estudio de
dashboards + Oráculo empresarial** como productos de prueba y **tenants sintéticos** como clientes.

Lo que debe ser verdad cuando termines:

1. **Un contrato, todas las superficies.** De un solo esquema por herramienta salen el `tools/list` del MCP, el
   `--help` del CLI y las skills de la Agent Card de A2A. Si alguien cambia una superficie a mano, una prueba de
   contrato lo caza. Oráculo y Estudio migrados; Plano queda como tercer consumidor posible, no obligatorio.
2. **Tenants y roles comunes.** Un plano de control con tenants, celdas y el enrutador `tenant → celda → región`;
   RBAC común con catálogo de permisos al que cada producto mapea sus roles (la tabla de roles de la propuesta
   §2: admin de organización, admin de datos, analista, dirección, aprobador, auditor, agente no humano, soporte
   break-glass con caducidad). El tenant sale **del token**, nunca de un argumento de herramienta. Los tres modos
   de despliegue (pool, silo, en su red) existen con al menos un tenant cada uno.
3. **Releases que se pueden creer.** `release.json` con todo lo que pide §3 (versiones exactas, digests,
   migraciones, versión del paquete semántico, pineos de modelo, protocolos MCP/A2A, huella del validate, SBOM,
   procedencia), firmado, en un registro privado local, con canales `lab → canario → estable` y un LTS.
4. **Un agente de sync que protege al cliente.** En cada tenant: pull solo saliente, verificación de firma contra
   un ancla, **preflight en sombra** (migraciones sobre copia, `dbt build` + `dbt test`, validación de
   MetricFlow, diff semántico de qué métricas cambian y qué tableros tocan, consultas doradas del tenant, contrato
   de herramientas, regresión de conducta), informe legible, aprobación del admin del tenant, aplicación
   expand/contract, health + SLO, y **rollback automático** si el SLO se quema. Personalización del cliente =
   overlay sobre un paquete dbt base pineado; lo que el cliente propone sube como diff; al laboratorio solo
   vuelven conteos y huellas.
5. **F1, F2 y F3 recorridos.** F1: un cliente en su red (redes `internal: true`, una sola salida) con CLI + MCP
   stdio, actualizado solo por el sync. F2: celda pool con SSO OIDC (IdP local sintético) + RBAC, web por rol,
   **MCP remoto** según la spec MCP 2026-07-28 (sin sesión de protocolo; OAuth 2.1 como resource server, RFC 9728
   + RFC 8707, token con audiencia del servidor), cuotas por tenant y credencial, presupuesto de LLM fail-closed
   por tenant con aviso al 80 %; y un silo. F3: frente A2A multitenant con Agent Cards firmadas, donde toda tarea
   que aplica algo pasa por `sala-a2a`.
6. **Bases elásticas, emuladas (§8).** El Oráculo en D1 **por binding** (no por la API REST), una base por tenant
   sintético; Durable Objects para coordinación y presupuesto; R2 para artefactos; todo en emulación local. Con la
   medición de §8.6: latencia de `preguntar`, FTS5 sin acentos, prueba de fuga entre dos tenants. El coste real
   queda «por medir» (la emulación no lo mide) y el paso a una cuenta real queda como propuesta. Los adaptadores
   viven fuera del núcleo: el núcleo no importa APIs de Cloudflare, igual que no importa React, Next ni Supabase.
7. **Se ve todo, no se filtra nada.** Una traza OpenTelemetry de punta a punta (web → agente `invoke_agent` →
   modelo `chat` → herramienta `execute_tool`, también por MCP y por A2A en la metadata de la tarea → MetricFlow →
   almacén), con los atributos de §5 (tenant seudónimo, rol, credencial, release, versiones, huella del prompt,
   modelo pineado, tokens, coste `null` si no hay dato). Contenido apagado por defecto; en su red, colector local
   con redacción que sube solo agregados y huellas. Errores visibles como `t25-<área>-<n> · traza <id>` con huella
   y la taxonomía de §5. Convenciones GenAI y MCP de OTel pineadas a una versión.
8. **El grafo de soluciones aprende.** Incidente (huella) → Diagnóstico → Solución@versión → Aplicación (tenant,
   agente, aprobación humana) → Verificación → Release o Regla, en Postgres con CTE recursivas, append-only con
   cadena SHA-256 como el Oráculo. Un error nuevo se busca por huella, las soluciones se ordenan por tasa de éxito
   verificada en otros tenants (solo conteos), el agente propone, una persona aprueba, se aplica, se verifica y el
   grafo aprende. Con 3+ tenants verificados, la solución pasa a **candidata** a regla en `tools/conocimiento` o a
   arreglo de la base: candidata, sin firmar.
9. **Operación de largo plazo (§9).** Celdas con presupuesto (umbrales «por medir», nunca inventados), mover un
   tenant de celda como operación de producto verificada con consultas doradas, releases por anillo con el canario
   en una celda interna, error budget que congela el anillo (gate humano), matriz de compatibilidad generada,
   costo por tenant y celda (infraestructura + LLM vía `src/lib/ai/contabilidad.ts`) y margen por plan («sin costo
   medido, el plan no se publica»), exportación completa en formatos abiertos y baja de tenant con constancia de
   borrado. Simulacros ensayados: restaurar una celda, mover un tenant, levantar una celda fuera de Cloudflare
   desde el mismo `release.json`.

Lo que sí toca a terceros (publicar, exponer, datos reales, firmas) **se deja listo para decidir**, como
borrador: esa es la frontera de este goal, no una rebaja de la ambición.

## LO QUE YA EXISTE (hechos verificados el 2026-11-21 contra `origin/main` en `880a0ad`, #334)

- **El `main` local va 53 commits detrás de `origin/main`.** El trabajo sale de `origin/main` tras un `git fetch`.
- `tools/oraculo-empresarial` 1.5.0 (bin `oraculo`): CLI + MCP stdio, `empaqueta:oraculo`, `conectar`; almacén en
  `src/almacen/` con `sqlite-local.ts`, `cloudflare-d1-r2.ts` y `tipos.ts` (`ModoAlmacen = local | cloudflare |
  hibrido`), FTS5, columna `inquilino`, cadena SHA-256. Su README: el modo `cloudflare` no tiene C4 ni AISIA, solo
  datos sintéticos.
- `tools/estudio-dashboards` 0.1.0 (bin `estudio-dashboards`): CLI en seco; núcleo con solo `zod`; subpaths `.`,
  `./metricflow`, `./openrouter`, `./almacenes/archivo`. Capa MetricFlow por Python 3.12 con `uv` y lock con hashes
  (`semantica/requirements.lock`: dbt-core 1.12.5, dbt-duckdb 1.11.0, duckdb 1.5.5, dbt-postgres 1.11.0,
  metricflow 0.213.0); ~200 MB de RSS por proceso, p95 33 ms en frío (2026-10-20). Laboratorio `golfo_norte`
  (datos ficticios; CSV fuera de git fijados por sha256 en `laboratorio/datos.json`; `corre.mjs` verifica hashes,
  `dbt build`, `mf validate-configs` y la tabla de cifras).
- `tools/plano-mcp` 0.1.0 (bin `plano`): doce herramientas como MCP y CLI, credencial por negocio
  (`PLANO_CREDENCIAL`, el patrón para credenciales de agente).
- `tools/sala-a2a` 0.1.0 (aprobaciones con sha256 del artefacto, presupuesto con aviso al 80 %), `tools/capa`
  0.1.0 y `scripts/capa/firma.mjs` (firma SSH con ancla **fuera del repo**, sin `--force`, sin regreso a versiones
  viejas).
- `@a2a-js/sdk` **1.3.0** en la raíz (el #334 lo subió; la propuesta dice 1.1.0, está desactualizada). `zod` ^4.
- `docker-compose.despacho.yml` (redes internas, Caddy como única salida) y `scripts/laboratorio-alojado/`
  (Worker + Container + Durable Object, `wrangler` **4.143.1** pineado en su `package.json`).
- **OpenTelemetry: nada** en el código (solo transitivo en `package-lock.json`).
- **Herramientas de la máquina:** `cosign` no está instalado; `ssh-keygen -Y` sí (firmas SSH). `wrangler`, `dbt`,
  `mf` y `duckdb` no están en el PATH global (viven en sus entornos). Node 26.13.1. Docker compose en `~/.docker`,
  sin sudo. Sin GPU de cómputo. **El puerto 3000 lo ocupa otro proyecto**: usa otro (3007 ha servido).
- **No hay token de Cloudflare en el entorno**, y no hace falta: §8 va emulado.
- `npm run prueba:tools` descubre solo toda herramienta de `tools/` con script `prueba`: las suites nuevas entran
  al `validate` sin tocar `.claude/gates.json`.
- `verifica:inventario` exige asiento en `inventario/activos.json` para **todo archivo nuevo**.

## DECISIONES YA TOMADAS (no se re-litigan)

- **Alcance:** la plataforma completa, F1 + F2 + F3 + §8 + §9 (laboratorio, 2026-11-20).
- **Productos que la recorren:** Estudio + Oráculo (laboratorio, 2026-11-21).
- **Cloudflare:** solo emulación local; nada de cuenta real ni token (laboratorio, 2026-11-21).
- **Dónde:** en esta máquina, con tenants sintéticos. Nada se expone ni se publica.
- **Forma:** grafo (las cuatro preguntas del diagnóstico dan sí; el test de colapso falla: el preflight, la
  observabilidad, el grafo de soluciones y el revisor fresco tienen objetivos y criterios distintos).

## GRAFO DEL SISTEMA

Fuente: `docs/goals/plataforma-t25-grafo.json` (21 nodos = artefactos, 36 aristas tipadas, 14 lazos). Estados
honestos: **morado** = validado; **ámbar** = existe sin estreno; **gris** = falta. Hoy solo las entradas son moradas.

| Nodo | Qué es | Estado |
|---|---|---|
| `propuesta`, `oraculo`, `estudio`, `piezas` | lo que ya está en `origin/main` (arriba) | morado |
| `tenants` | ≥ 4 tenants sintéticos (2 pool, 1 silo, 1 en su red) con datos distintos derivados de Golfo Norte | gris |
| `contrato` | esquema único → `tools/list`, `--help`, Agent Card (Oráculo y Estudio) | gris |
| `control` | plano de control: tenants, celdas, enrutador, RBAC, credenciales, break-glass | gris |
| `semantica-tenant` | paquete dbt base pineado + overlay + consultas doradas por tenant | gris |
| `release` | `release.json` firmado, SBOM, procedencia, registro local, canales y LTS | gris |
| `borde` | §8 emulado: D1 por binding por tenant, Durable Objects, R2 | gris |
| `a2a` | frente A2A multitenant con Agent Cards firmadas y `sala-a2a` | gris |
| `sync` | agente de sync con preflight en sombra y rollback | gris |
| `en-su-red` | F1: cliente en su red con CLI + MCP stdio | gris |
| `pool` | F2: celda pool + silo, SSO/RBAC, web por rol, MCP remoto OAuth 2.1 | gris |
| `otel` | traza de punta a punta, colector con redacción, errores t25, SLO | gris |
| `grafo-soluciones` | incidentes → soluciones → reglas candidatas, append-only | gris |
| `operacion` | §9: celdas, mover tenant, anillos, error budget, costo, simulacros | gris |
| `sabotajes` | cada control roto a propósito sale en rojo | gris |
| `gobernanza` | borradores sin firmar: CDC, C3, AISIA, decision tree | gris |
| `veredicto` | revisor fresco que no construyó re-ejecuta todo | gris |
| `cierre` | reporte, evidencia, grafo al día | gris |

**Lazos (comparadores con referencia):** L1 prueba de contrato · L2 datos sintéticos fijados por sha256 · L3 firma
contra ancla (llave ajena, release alterado o versión vieja = rechazo) · L4 consultas doradas (misma cifra que el
conteo directo o diferencia explicada) · L5 el preflight bloquea · L6 rollback por SLO · L7 nada sale de su red ·
L8 fuga entre tenants = 0 por SQL, MCP remoto y web; audiencia ajena = 401 · L9 núcleo sin plataforma · L10 traza
sin contenido de negocio · L11 nada se aplica sin persona ni con sha256 distinto · L12 cadena íntegra; regla
candidata solo con 3+ tenants · L13 simulacros verificados; costo sin dato = `null` · L14 `validate` tras el commit.

Al cerrar un nodo, cambia su `estado` en el JSON. Morado solo con evidencia pegada; si el mapa no cambió, no
cerraste nada.

## PLAN DE ORQUESTACIÓN (compilado con `grafo2plan.py`, no improvisado)

Completo en `docs/goals/plataforma-t25-plan.md`. Resumen:

| Fase | Produce (en paralelo si son varios) | Gates al cerrar |
|---|---|---|
| 1 | `tenants` · `contrato` · `control` | L1, L2 |
| 2 | `semantica-tenant` · `release` · `borde` · `a2a` | L3, L4, L9, L11 |
| 3 | `sync` | L5, L6 |
| 4 | `en-su-red` · `pool` | L7, L8 |
| 5 | `otel` | L10 |
| 6 | `grafo-soluciones` · `operacion` | L12, L13 |
| 7 | `sabotajes` · `gobernanza` | — |
| 8 | `veredicto` | L14 |
| 9 | `cierre` (las firmas quedan para el laboratorio) | — |

Reglas del plan:
- **Primero clava el loop, luego cablea el grafo.** Antes de abrir la fase 4 de F2, el recorrido F1 completo
  (release N → N+1 por el sync, con preflight, aprobación, aplicación y un rollback) debe estar en verde: un grafo
  sobre un sync débil falla en más lugares a la vez.
- Dos agentes coexisten solo si escriben nodos disjuntos y se hablan por aristas. Cada convergencia (varias
  aristas al mismo nodo) va a un solo worker o a un merge explícito que diga qué trajo de cada fuente.
- El modelo de cada arista de tipo agente lo decide `.claude/routing-modelos.json` (C8), no la etiqueta «Sonnet»
  que imprime el script. Lo que decide sobre riesgo (preflight, sabotajes, gobernanza, revisor) no se abarata.
- El revisor de la fase 8 es un agente fresco: no hereda el contexto de quien construyó, recibe el código y la
  lista de gates, y re-ejecuta de cero (las salidas del LLM no se confían por diseño).

## LIBERTAD TÉCNICA

Tú eliges arquitectura, nombres de herramientas, stack, IdP local, colector y backend de trazas, generador de SBOM,
formato de registro, librerías y estrategia: probablemente sabes mejor que yo qué conviene. Las tecnologías que
aparecen en este spec y en la propuesta (Postgres, Miniflare, CTE recursivas, compose por celda) son sugerencias
descartables, salvo lo que dice RESTRICCIONES REALES. Optimiza por el mejor resultado posible, no por el camino
más corto. Si una pieza de la propuesta está mal pensada, dilo y propón otra con su razón.

Lo que conviene mirar antes de escribir nada (DRY, reusar si sirve): `scripts/empaqueta-herramienta.mjs`,
`scripts/capa/firma.mjs`, `scripts/vigila-versiones.mjs`, `tools/sala-a2a`, `tools/plano-mcp` (credencial por
negocio), `docker-compose.despacho.yml`, `scripts/laboratorio-alojado/`, `src/lib/ai/contabilidad.ts`,
`docs/EMPAQUETAR-HERRAMIENTA.md`, `docs/CREAR-UNA-HERRAMIENTA.md` y la spec 011 (trayectorias).

## INVESTIGA ANTES DE CONSTRUIR

Investiga 2-3 referencias world-class y decide el enfoque a partir de ellas, por ejemplo: arquitectura celular
(AWS, Slack), anillos de release y verificación de procedencia (SLSA, Sigstore, The Update Framework para el
sync), CI semántico de dbt (state comparison / Slim CI) para el preflight, y la autorización de MCP 2026-07-28.
Verifica contra la fuente las versiones de protocolo que pinees. Reafirma el objetivo en una línea antes de cada
edición grande.

## DEFINICIÓN DE HECHO (evidencia visible en la conversación)

El evaluador solo ve la conversación: cada punto se demuestra **pegando su salida**.

1. **Contrato**: extractos de `tools/list`, `--help` y Agent Card de Oráculo y Estudio salidos del mismo esquema,
   la prueba de contrato en verde y su sabotaje (una superficie cambiada a mano) en rojo.
2. **Release**: extracto de `release.json` y la verificación de su firma contra el ancla en verde; en rojo, una
   firma de llave ajena, un release alterado después de firmar y un release más viejo que el instalado.
3. **F1 de punta a punta**: el tenant en su red pasa de N a N+1 solo por el sync, con el informe de preflight
   pegado (migraciones, `dbt test`, MetricFlow, diff semántico, consultas doradas, contrato), la aprobación del
   admin y el health. Un release que cambia una consulta dorada sin explicación **no se aplica**; otro que quema el
   SLO tras aplicar **vuelve solo a N**. Y un intento de salida de su red, bloqueado.
4. **F2**: login por SSO con tres roles distintos y screenshots de Playwright de la web mostrando vistas distintas
   por rol; MCP remoto: `tools/list` filtrado por rol, token con audiencia ajena = 401, tenant pasado por argumento
   ignorado; prueba de fuga entre tenants = 0 filas ajenas (SQL, MCP y web); presupuesto fail-closed con aviso al
   80 % y corte; el silo actualizado por su anillo.
5. **§8 emulado**: tabla medida (latencia de `preguntar` p50/p95, FTS5 sin acentos, fuga entre dos bases D1 = 0,
   coste «por medir») y la comprobación de que el núcleo no importa APIs de Cloudflare.
6. **Observabilidad**: el árbol de spans de una petición con un solo `trace_id` de la web al almacén, la búsqueda
   que muestra que ningún span lleva texto de negocio, y un error visible `t25-<área>-<n> · traza <id>`.
7. **F3**: un agente partner sintético encarga por A2A aplicar una solución; Agent Card firmada verificada; la
   tarea pasa por `input-required`, se aprueba en `sala-a2a`, se aplica, se verifica. Sin credencial: 401; con un
   sha256 distinto del aprobado: no aplica.
8. **Grafo de soluciones**: un error sembrado en 3+ tenants → búsqueda por huella → soluciones ordenadas por éxito
   verificado → aplicada y verificada → candidata a regla (borrador sin firmar); y la cadena SHA-256 alterada en
   un eslabón, en rojo.
9. **§9**: los tres simulacros pegados (restaurar una celda, mover un tenant de celda, levantar una celda fuera
   de Cloudflare desde el mismo `release.json`), cada uno verificado con consultas doradas; RPO/RTO medidos **del
   laboratorio** y declarados solo para él; la baja de un tenant con exportación en formato abierto y constancia de
   borrado; la matriz de compatibilidad generada; un error budget agotado que congela su anillo; el costo por
   tenant con los `null` declarados.
10. **Sabotajes**: tabla con cada control roto a propósito (todos los anteriores más break-glass caducado y
    credencial de agente revocada), cada uno en rojo, y la suite en verde.
11. **Validación**: el último `npm run validate` completo en verde en el worktree, después del commit.
12. **Revisor fresco**: el veredicto de un agente que no construyó, tras re-ejecutar gates y sabotajes de cero.
13. **Cierre**: reporte de decisiones (qué elegiste, qué reusaste y qué no, por qué, y dónde la propuesta estaba
    mal), el grafo con estados al día, los borradores de gobernanza, y la lista de formas en que esto podría estar
    mal o incompleto, cada una resuelta o declarada.

**O BIEN, BLOQUEADO**: si falta algo que solo da una persona (una firma, una llave, una decisión de las abiertas,
una dependencia que no se puede instalar sin sudo), te detienes y pegas el bloqueo, quién lo destraba y el estado
del grafo. Eso también cierra el goal.

## COMANDO DE VALIDACIÓN

- Tras cada cambio grande: `npm run typecheck && npm run lint` y la suite propia de la herramienta que tocaste
  (`npm run prueba:tools -- <nombre>`); declara en el primer checkpoint el comando exacto de cada herramienta
  nueva. Pega el output.
- Antes de cerrar, en el worktree: `npm ci --no-audit --no-fund` y `taskset -c 0-3 npm run validate` completo,
  **después del commit** (la gobernanza lee archivos versionados; con más núcleos el sistema lo ha matado por
  memoria). Pega el resumen.

## RESTRICCIONES REALES

**Dónde vive**
- En este repo, en una **rama nueva en un worktree** que sale de `origin/main` tras `git fetch`. El árbol principal
  tiene cambios de otra sesión: no los toques, ni `switch` ni `stash` ahí.
- Lo reutilizable en `tools/` con el contrato de `docs/EMPAQUETAR-HERRAMIENTA.md` (núcleo sin React, Next,
  Supabase **ni Cloudflare**; lo que los necesite, en entry points aparte con peerDependency opcional). Lo que sea
  app, en la app. Cada herramienta nueva con script `prueba` y README product first; todo archivo nuevo con su
  asiento en `inventario/activos.json`.
- Haz commits en la rama. **El push y el PR los hace el laboratorio**: déjalos propuestos con su texto.

**Lo que no se toca**
- `AGENTS.md`, `.claude/rules/`, los skills, `.claude/gates.json`, `.claude/routing-modelos.json`, `settings.json`
  y `.mcp.json`. Si hace falta un gate, una entrada en el decision tree o un MCP registrado, va como borrador de CDC.
- Las bitácoras y registros de `.claude/gobernanza/` no se editan: las entradas se redactan como **propuestas fuera
  del registro**, junto a este goal, y las firma el laboratorio.

**Qué sale de la máquina (C4)**
- Nada se expone: todo servicio escucha en `127.0.0.1`. Ningún MCP remoto ni frente A2A sale a internet ni a un
  partner real (eso es gate humano con C3 + C4). Nada se publica en npm ni en un registro público.
- Sin cuenta ni token de Cloudflare: §8 solo emulado (Miniflare o `wrangler dev` local, `wrangler` pineado al de
  `scripts/laboratorio-alojado/`).
- Solo datos sintéticos, derivados de Golfo Norte o generados, fijados por sha256; ningún dato de una persona real.
- Firmas: llaves generadas para el laboratorio **fuera del repo** (la privada nunca entra a git) y ancla fuera del
  repo, con el patrón de `scripts/capa/firma.mjs`. Sigstore keyless queda fuera: publica en un log de
  transparencia público. Qué llave firma los releases de verdad lo decide el laboratorio (CDC).
- LLM: solo donde la arquitectura lo pida (agente del Estudio, agente que propone soluciones), por OpenRouter con
  modelo pineado según `routing-modelos.json`, todo gasto por la contabilidad (`null` si no hay dato, nunca 0) y
  **tope de 10 USD para todo el goal**, fail-closed, con aviso al 80 %. Al modelo solo sale texto sintético.
- Secretos: nunca impresos; se confirma presencia enmascarada.

**Dependencias**
- Toda dependencia nueva, con versión exacta (nada de `latest`, rangos ni imágenes sin digest). Sin sudo: lo que no
  se instale en espacio de usuario es un bloqueo, no un rodeo.

**Lo irreversible**
- Toda acción irreversible sobre un tenant (aplicar, borrar, mover) pasa por aprobación humana; en el laboratorio
  la da una credencial de rol aprobador sintética, y queda en la bitácora con quién y cuándo. El agente no puede
  saltarse la congelación por error budget.

## RED DE SEGURIDAD

- Si tras **3 turnos seguidos** ningún nodo del grafo cambia de estado y ningún gate pasa de rojo a verde, te
  detienes y reportas el bloqueo con el estado del grafo.
- Si un nodo necesita una decisión de las abiertas de la propuesta (IdP real, backend de observabilidad, modo por
  defecto, residencia), eliges un default de laboratorio reversible, lo declaras como tal en el reporte y sigues.
- Si el sistema mata el `validate` por memoria, no lo relances en bucle: baja la afinidad o repórtalo.

## AL TERMINAR: post-mortem al grafo

1. Retrospectivo: fricciones, huecos, fallos y qué funcionó.
2. Cada hallazgo, mapeado a un nodo, arista o lazo del grafo (¿qué arista era frágil? ¿qué lazo faltaba?).
3. Los hallazgos se vuelven gates, reglas o estados (como borradores donde toque CDC); se actualiza el grafo.
4. Lo que funcionó se declara intocable.
