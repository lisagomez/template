# Plan 028 — Estudio de dashboards: pedir una vista en una frase y que cada cifra salga de una métrica gobernada

> Cierra el **CÓMO** de [`spec.md`](./spec.md). Es un plan **retroactivo**: describe lo que ya está en `main`
> (`tools/estudio-dashboards` 0.1.0, el lienzo y el laboratorio), con las decisiones y su porqué, tal como las cuentan
> el reporte `docs/goals/estudio-dashboards-reporte.md`, el set v3 `docs/goals/estudio-dashboards-set-v3.md` y la
> entrada del CDC del 2026-10-22. El orden de construcción fue el del grafo `docs/grafos/estudio-dashboards.json` y su
> plan derivado `docs/goals/estudio-dashboards-plan.md` (9 fases).

## Módulos

`tools/estudio-dashboards/` → `@tu-scope/estudio-dashboards` 0.1.0. Única dependencia de ejecución: `zod` 4.6.1.
Node `>=22.18`.

| Subpath | Contenido | Cubre |
|---|---|---|
| `.` | Núcleo, sin React, Next, Supabase ni Node: `esquema.ts` (`estudio.dashboard/1`, 15 tipos de componente: hero, kpis, metas, medidor, progreso, actividad, barras, linea, tabla, mapa, cohortes, contabilidad, senales, nota y hallazgo; parches `estudio.parche/1`), `valida.ts`, `parche.ts`, `versiones.ts`, `catalogo.ts`, `puerto.ts` (`PuertoSemantico`), `consulta.ts` (consultor con límites y caché), `resolver.ts`, `analisis.ts`, `senales.ts`, `alertas.ts`, `proponer.ts`, `texto.ts`, `herramientas.ts`, `agente/` (plan, prompt, bucle, tipos) y `evaluacion.ts` | RF-1..RF-38, RF-44..RF-55, RF-59 |
| `./metricflow` | Adaptador de proceso: MetricFlow caliente en un Python del lock (`semantica/servidor_mf.py`), con `procesos: N` lectores | RF-4, RF-10, RF-35..RF-37 |
| `./openrouter` | Modelo pineado, razonamiento y proveedor explícitos; `conReserva` repite con razonamiento propio si la respuesta trunca | RF-3, RF-65 |
| `./almacenes/archivo` | Versiones, alertas y gasto en archivo (`~/.estudio-dashboards/<nombre>` en el CLI) | RF-11..RF-15 |
| `bin` `estudio-dashboards` | CLI (`src/cli/index.ts`): las nueve herramientas, tres de versiones y `agente` | RF-55..RF-58 |

Fuera del paquete:

| Pieza | Dónde | Cubre |
|---|---|---|
| Lienzo | `src/features/estudio-dashboards/` (barra, componente, gráficas, mapa, panel, señales) y `src/app/(main)/laboratorio-estudio-dashboards/` | RF-16, RF-17, RF-39..RF-43 |
| Ruta | `src/app/api/estudio-dashboards/route.ts` y `services/servidor/` (`runtime.ts`, `acciones.ts`, `gasto.ts`) | RF-60..RF-65 |
| Laboratorio | `tools/estudio-dashboards/laboratorio/`: el proyecto dbt `golfo_norte` (DuckDB), `corre.mjs` (hashes, `dbt build`, `mf validate-configs`, tabla de cifras), `directo.py` (conteo directo), `perfil.json`, `geografia.json`, `tableros/`, `segundo-catalogo.mjs`, `recorrido-cli.mjs` | criterios de datos y cifras |
| Evaluación | `tools/estudio-dashboards/evaluacion/`: `CONTRATO.md`, los sets v1, v2 y v3 con su huella, `ADJUDICACION*.md`, `valida-set.mjs` y `mide.mjs` | RF-66, RF-67 |
| Recorrido | `scripts/estudio-dashboards/recorrido.ts` (Playwright y axe, 7 flujos × 2 vistas) | criterios de capturas |

Los 7 CSV (27 MB) y el zip viven fuera de git, en `.datos/estudio-dashboards/` del checkout principal, fijados por
sha256 en `laboratorio/datos.json`.

## Decisiones de diseño (las que cuestan si se olvidan)

| Decisión | Por qué |
|---|---|
| El LLM solo estructura: devuelve el tipo y «lo que entendí»; solo modificar trae operaciones, y los otros cinco tipos los arma el núcleo | Así no escribe cifras ni SQL, y el 90 % mide comprensión, no la sintaxis de un JSON largo (patrón de `grafo-conocimiento`) |
| Parches con alcance y tres cerrojos: operaciones por tipo, lo tocado ⊆ lo declarado y lo no tocado idéntico byte a byte | Contra el merge silencioso: un parche que regenera el tablero entero y tira un componente |
| Comparar con el año anterior = dos consultas; la métrica con desfase, rechazada sobre un periodo largo | La tabla de cifras lo enseñó: −17.02 % contra +22.72 % |
| Analizar una métrica con desfase descompone su métrica base (`fbd3864`) | Da la cifra del conteo directo (+22.7 %) y ahorra la segunda llamada al modelo. Antes se rechazaba (`07140f2`) |
| DuckDB y no Postgres | El SQL del zip es DuckDB; portar cada `strftime`, `date_diff` e `interval` era riesgo puro |
| MetricFlow caliente en un proceso Python, no `mf query` ni un compilador propio | El CLI paga ~3 s de arranque por consulta y el proceso, 0.1 s; un compilador propio reimplementaría la capa |
| Tres lectores en solo lectura y el tablero pide en paralelo (`6c6aac4`) | Datos al filtrar: p50 354 → 141 ms con la misma huella de cifras, avisos y SQL; el cuarto rinde poco y cada proceso ocupa 178–212 MB. El CLI se queda en 1 |
| Target de dbt de solo lectura | DuckDB admite un solo escritor: dos MetricFlow se colgaban sin error |
| El adaptador ordena por las columnas de agrupación | Sin `ORDER BY` no hay orden, y la paridad CLI = núcleo fallaba |
| Umbrales de señales estadísticos y declarados: z robusto 3, brecha 10 pp o 15 %, mediana y p75 | El perfil solo asigna métricas a palancas y dimensiones de recorrido; ninguna regla nombra tiendas |
| La geografía no es cifra: coordenadas de `tiendas.csv` y la rejilla del prototipo | La capa no tiene la cobertura, y por eso esa capa del mapa va apagada |
| Nivel `voz` con su «para» ampliado (decisión del laboratorio) | Es el más barato y el que mejor midió; un nivel nuevo duplicaba precio, medición y alternativa abierta |
| Temperatura 0, hasta 1,200 tokens, reserva de 512 de razonamiento propio solo si trunca, proveedor por latencia | Haiku 5.5 razona dentro del tope: 1,182 de 1,200 tokens razonando y el plan truncado |
| CLI y no MCP (decisión del laboratorio) | Un MCP se paga en cada sesión; un CLI, solo al invocarlo |
| Versiones en archivo, por puerto | Supabase estaba pausado y el núcleo no lo conoce |
| El prompt se iteró solo contra la partición de desarrollo (30 de 100) | Aplicar un arreglo motivado por la retenida y medirlo sobre ella vacía el 90 % |

## Configuración del modelo y routing

Clase `agente-estudio-dashboards` → nivel `voz` en `.claude/routing-modelos.json` (modelo
`anthropic/claude-haiku-5.5-20261007`). Prompt `tools/estudio-dashboards/src/agente/prompt.ts`, versión
`estudio-agente/4`. Todo firmado en el CDC del 2026-10-22. La contabilidad registra cada llamada; sin datos de uso, el
coste es `null`.

## Medición

`evaluacion/mide.mjs --nivel <n>`: libro acumulado en `docs/goals/estudio-dashboards-medicion/llamadas.jsonl` y tope
del libro (US$2, o `--tope` en una fase nueva). Puntúa por tipo según la tabla de `CONTRATO.md`.

| Set | Huella (recortada) | Congelado en | Cómo se hizo |
|---|---|---|---|
| v1, el oficial | `sha256:647b0b27…` | `734f32f`, antes del primer prompt (`bc9b066`) | revisor dedicado |
| v2 | `sha256:bafee42d…` | `cdf43d6`, antes de medir sobre él | adjudicador independiente y ciego: 94 conformes, 6 corregidas |
| v3 | `sha256:ed0ad158…` | `2788f91`, antes de medir | escrito a ciegas y adjudicado por otro revisor: 0 correcciones y 16 tensiones del contrato |

## Modelo de amenazas (C3)

**No hay modelo de amenazas del Estudio.** Tampoco el C3 de la plataforma (`docs/SDD-plataforma-t25.md` §6) lo nombra,
aunque la plataforma consume el paquete como peer. Lo más cercano es la fila `POST /api/estudio-dashboards` de
`docs/REVISION-rutas-publicas.md`: propuesta sin firmar, con riesgo **bajo** hoy y **medio** si se enciende fuera del
laboratorio, y ahí mismo dice que antes de exponerla hace falta sesión y un C3. Los controles que existen en el código
(no son un C3):

| Superficie | Control que hay |
|---|---|
| Ruta del lienzo | 503 sin `ESTUDIO_LABORATORIO=1`; la imagen de `docker-compose.yml` no lo pasa ni trae el entorno de Python |
| Gasto de OpenRouter | 503 sin la llave en el servidor; tope del lienzo US$0.25; 20 instrucciones y 240 lecturas por minuto por IP, en memoria |
| Origen | 403 si `Origin` es de otro host. Un cliente fuera del navegador lo omite o lo falsifica: la fila de rutas lo dice |
| Entrada | Zod en cada acción; el proceso de MetricFlow no acepta SQL, solo consultas validadas contra el catálogo |
| CLI | en seco por defecto; alerta sin `--confirmada-por` → 3; `proponer_metrica` no abre PR |

## Pruebas

`npm --prefix tools/estudio-dashboards run prueba` (compila y corre `pruebas/*.ts` contra `dist/`): `agente`, `cli`,
`grano-y-frescura`, `integracion-metricflow`, `texto-alertas-herramientas`, `validacion-y-parches` y
`versiones-y-consultas`. Hoy son 53: 51 en verde y 2 saltadas sin la capa real (`target/` de dbt y los CSV en
`.datos/`), en la corrida del 2026-12-25 en este worktree. El recorrido del lienzo es aparte
(`scripts/estudio-dashboards/recorrido.ts`) y su última salida está en `docs/goals/estudio-dashboards-capturas/recorrido.json`;
los PNG están en el release que ata `evidencia.manifest.json`.

## Empaquetado e inventario

`npm run empaqueta estudio-dashboards` quedó en verde (nodo `nucleo` del grafo). Las filas `TPL-estudio-dashboards` y
`TPL-feature-estudio-dashboards` de `inventario/activos.json` siguen en `blueprint`, sin firmar. La plataforma lo
declara como peer exacto 0.1.0 (`docs/SDD-plataforma-t25.md`).
