# Decisiones del mapa de tokens — método, muestra y clasificación

> Goal `optimiza-tokens`. Acompaña a `optimiza-tokens-reporte.md`. Las cifras salen de
> `node docs/goals/optimiza-tokens-mide.mjs` (agregados en `optimiza-tokens-medicion.json` y `.md`).

## 1. Método: el delta exacto, repartido por caracteres

Las pistas del spec (el `usage` de la primera respuesta y el agregado de `trayectorias/datos`) dan dos cifras: el
tamaño del suelo y el total gastado. **No dicen de qué está hecho el contexto ni cuánto se relee cada cosa.** Por
eso el método es otro:

1. **Cada llamada al modelo da el tamaño exacto de su contexto**: `input + cache_creation + cache_read` de su
   `usage`. Se deduplica por id de mensaje (el `usage` es idéntico en todos los bloques de un mismo mensaje: 11 533
   repeticiones comprobadas, 0 diferencias) y se descartan las 2 llamadas con uso cero (respuestas sintéticas).
2. **Lo que se añadió entre la llamada k-1 y la k es un delta exacto.** La salida de k-1 entra con su cifra
   exacta (`output_tokens`). El resto del delta se reparte entre las piezas del intervalo (cada `tool_result`, cada
   adjunto con `rendered`, cada mensaje) **por sus caracteres**, con el ratio calibrado de su familia. El ratio solo
   decide el reparto dentro de un intervalo; el total cuadra con la factura **por construcción** (conciliación:
   0,000 %).
3. **Residencia.** Una pieza que entra en la llamada k se escribe una vez en caché y se relee en cada llamada hasta
   la próxima compactación o el fin de la sesión. Su coste = tokens × (escritura de 1 h + Σ lecturas). El suelo
   vive toda la sesión (se reinyecta tras compactar). Eso responde a «qué se queda y se relee».
4. **Invalidaciones del caché**: una llamada que escribe más de lo que entró nuevo (umbral 1 024) reescribió
   prefijo. Causa por orden: compactación, hueco de más de 60 min (TTL de 1 h), cambio en el número de herramientas,
   otra.
5. **Escenarios**: se recalcula llamada a llamada la secuencia real (cuánto creció cada llamada, su salida)
   cambiando una sola cosa (umbral de compactación, TTL, delegar una racha), contra una base calculada con el mismo
   modelo de coste. Así el ahorro no se mezcla con ruido de TTL.

**Por qué es mejor que las pistas:** reproduce la factura exacta, separa *añadido* de *releído* y permite
contrafactuales. Valida el lector: con el método de las trayectorias da **US$634,46 = US$634,46** en las 22
sesiones comunes.

## 2. Calibración: un contador sin calibrar miente

- **Intervalos puros**: entre dos llamadas sin compactación, con ≥400 caracteres y ≥90 % de una sola familia;
  tokens = delta − salida previa. **2 966 intervalos**, ratio global **2,193** caracteres por token de Claude
  (p10–p90 1,82–2,43). Por familia: hook de goal 2,348 (2,32–2,38, el más estable: es el mismo texto repetido),
  reglas por ruta 2,191, skills 2,325, Bash 2,133, `Read` 3,068 (los números de línea abaratan), WebSearch 2,585.
- **Prefijo del arnés, exacto**: cuando otra sesión dejó en caché las herramientas y el system en la última hora,
  la primera llamada **lee** ese prefijo entero, y esa lectura es su tamaño. En 21 sesiones: 26 631–29 127 tokens,
  **3,05 caracteres por token** (2,92–3,14) para el JSON de las herramientas. Se usa para repartir el suelo.
- **Margen declarado**: dentro de un intervalo mixto el reparto puede errar lo que difieran los ratios de sus
  familias (~±15 % entre la mediana de Bash y la de prosa). En el total, cero.
- **Contraste con el gate**: `mide:contexto` usa o200k a 3,644. Para el mismo texto, Claude cuenta ×1,5–1,7.

## 3. Muestra

| qué | cifra | por qué |
|---|---|---|
| ventana | 2026-10-18 00:00 → 2026-11-15 12:00 UTC (28,5 días) | el arnés **borra** los transcripts que llevan 30 días sin tocarse: la carpeta pasó de 38 a 30 archivos **mientras se medía**. Todo archivo con llamadas en la ventana se tocó después del 18/10 y existe hasta el 17/11: dos corridas leen lo mismo |
| carpetas | 4 (el repo y 3 worktrees) | las sesiones de worktree son de la fábrica |
| sesiones leídas | 29 (más 4 sin llamadas) | — |
| sesiones atribuidas (contexto, suelo, dinámica) | 25 | las que **empiezan** en la ventana: necesitan su primera llamada |
| fuera de la atribución | 4 empezadas antes del 18/10 | sus llamadas de la ventana sí cuentan en el gasto |
| subagentes | 40 transcripts, 1 924 llamadas | gasto y modelo; su contexto no se descompone |
| trayectorias | 83 de fábrica (de la carpeta principal, incluidas las no versionadas), 3 de aplicación | el histórico de agosto a noviembre |
| fuera | esta sesión (empezó después del corte) y lo borrado antes del 16/10 | lo anterior solo existe como trayectoria |

## 4. Clasificación: por estructura, nunca por contenido

- **Fuente de cada pieza**: por el tipo de registro (`attachment.type`, `tool_result` y la herramienta que lo pidió)
  y, en los mensajes de texto, **solo por su etiqueta de apertura** (`<task-notification>`, `<bash-stdout>`,
  `<command-name>`…) o el prefijo fijo del arnés («Stop hook feedback», «Base directory for this skill»). El texto
  sin etiqueta y sin `isMeta` es del laboratorio.
- **Lado del suelo**: arnés (system, herramientas, entorno, agentes, skills que trae Claude Code), máquina (MCP,
  plugins, skills de `~/.claude/skills`, instrucciones de fuera del repo, memoria automática), repo (instrucciones
  dentro del `cwd`, skills de `.claude/skills/`). Un skill es del repo si existe en `.claude/skills/<nombre>`; de
  usuario si existe en `~/.claude/skills/`; de plugin si lleva `:`; si no, del arnés.
- **Comandos de Bash**: por su primer verbo, tras quitar `cd …&&`, asignaciones `VAR=…;` y `taskset`. 22 clases.
  Solo sale la clase: nunca el comando. «Sin clasificar» quedó en 244 invocaciones (US$3,13).
- **Acción de cada llamada**: la clase de su primera herramienta (explorar, editar, verificar, vigilar, git, delegar,
  MCP) o «responder o razonar» si no llamó a ninguna. Es la clase útil para el routing; la de la trayectoria
  (79 % «implementacion») no discrimina.

## 5. Lo que dicen las referencias, frente a lo medido aquí

Búsquedas hechas con términos genéricos; ningún dato del proyecto salió.

| referencia | lo que dice | lo medido aquí | quién gana |
|---|---|---|---|
| Anthropic, *Prompt caching* (platform.claude.com) | escritura 5 min 1,25×, **1 h 2×**, lectura 0,1× (**0,05× en Opus 5.5 y Sonnet 5.5**); invalidación tools → system → messages | el hilo principal escribe **100 % a 1 h**; el catálogo cobra 1,25× → las trayectorias subestiman un 8,4 %. La lectura del catálogo (0,2 frente a 4) ya es 0,05× | coinciden; el catálogo se queda corto en la escritura (CDC-2) |
| Anthropic, *Context editing* | `clear_tool_uses` invalida el prefijo al limpiar; `clear_thinking` con `keep: all` lo conserva | el arnés manda `clear_thinking keep: all` en el 100 % de las peticiones registradas y no limpia salidas: el pensamiento (3 053 k tokens) se relee entero | coinciden: conservar es lo que mantiene el caché |
| Claude Code, *costs* / *context window* / *model-config* | ~US$13 por desarrollador y día activo; compacta cerca del límite (~967 k con ventana de 1 M); `CLAUDE_CODE_AUTO_COMPACT_WINDOW` | **US$33/día** en la ventana (goals largos a `xhigh`); máximo de compactación 966 k, las 27 automáticas | coinciden en el mecanismo; aquí se gasta 2,5× la media publicada |
| Claude Code, *mcp* (tool search) | con carga diferida solo entran nombres e instrucciones | 10 859 tokens/sesión con 6 servidores, frente a 20 363 sin diferir | coinciden; `rea` solo, con 229 herramientas, pesa 4 555 |
| Claude Code, *sub-agents* + Anthropic, *Effective context engineering* | el subagente devuelve un resumen («a menudo 1 000–2 000 tokens») | resultado de `Agent`: 715 de media; con la notificación de fondo, 3 647 | coinciden en el orden de magnitud |
| Manus, *Context engineering* | la tasa de aciertos del caché KV es «la métrica más importante»; no cambiar herramientas a mitad de iteración | aciertos del **99,0 %**: aquí no falla el caché, pesa lo que se acierta. Cargar herramientas diferidas a mitad de sesión **no invalidó el caché ninguna vez** (el arnés las anexa) | **gana la medición local**: la métrica de Manus está saturada y su advertencia no aplica a este arnés |
| Anthropic vs. Manus sobre compactar | Anthropic: resumir y limpiar resultados; Manus: compresión restaurable, nunca irreversible | compactar a 300 k ahorra US$177–205/mes; la relectura que obliga se modela como sensibilidad | se propone compactar (CDC-1) con la cautela de Manus como riesgo declarado |

## 6. Por qué el ranking es USD/mes ÷ riesgo, y cómo se puntúa el riesgo

El laboratorio pidió ordenar por ahorro ÷ riesgo. El riesgo va de 1 a 5 según **qué se rompe si se aplica mal**:
1 configuración reversible sin efecto en la conducta; 2 hábito con pérdida menor; 3 cambia lo que el modelo
recuerda; 4 calidad no medida; 5 abarata un control (C8) → **no recomendable** por regla, aunque el cociente salga
alto (el esfuerzo de razonamiento es por sesión y bajaría también gobernanza, casos-trampa, incidentes y PRPs).
