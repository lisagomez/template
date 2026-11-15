# La economía de tokens de la fábrica — el mapa medido

> Goal `optimiza-tokens` (spec: `docs/goals/optimiza-tokens.md`). **Solo analiza y propone: no se aplicó nada.**
> Ventana medida: **2026-10-18 → 2026-11-15 12:00 UTC (28,5 días)**. Comando que re-ejecuta todo:
> `node docs/goals/optimiza-tokens-mide.mjs` → agregados en `optimiza-tokens-medicion.json` y todas las tablas en
> `optimiza-tokens-medicion.md`. Método, muestra y clasificación: `optimiza-tokens-decisiones.md`. Lo que podría
> estar mal: `optimiza-tokens-lo-que-podria-estar-mal.md`. Borradores de CDC: al final.

## En una página

1. **El caché funciona; lo caro es lo que se acierta.** El 99,0 % de la entrada se lee de caché (2 882 M de
   2 912 M tokens). El problema no es la tasa de aciertos (la métrica que pide Manus), es el **tamaño**: el
   contexto medio por llamada es **359 279 tokens**, y cada token que entra se relee **90–235 veces** antes de
   que la sesión acabe o se compacte.
2. **Gasto:** US$937 en 28,5 días (hilo principal US$795 + subagentes Opus US$142), más US$28 de subagentes en
   Sonnet 5.5 que el catálogo no sabe costear. **Proyección: US$987/mes** al ritmo de la ventana, **US$351/mes** al
   de las dos últimas semanas (el gasto bajó de US$418 a US$14 por semana), **US$1 118/mes** contando las llamadas
   del arnés que el transcript no registra (factor medido 1,133).
3. **Las trayectorias ven ~67 % de lo que se paga.** Cobran la escritura de caché a 1,25× cuando el arnés escribe
   a 1 h (2×), no cuentan subagentes ni llamadas laterales. El recálculo con su mismo método cuadra **al centavo**
   (US$634,46 = US$634,46), así que la diferencia es de alcance, no de cuenta.
4. **Conclusión 1 del spec, confirmada con matiz.** El suelo del repo pesa el **4,9 %** del coste de entrada
   (recortar skills apenas mueve la factura), pero el suelo **entero** (arnés + máquina + repo) pesa el **20,8 %**,
   no el 3 %: el spec contaba 12 k tokens o200k donde entran 72 k tokens de Claude.
5. **Conclusión 2 del spec, confirmada y agravada.** El sensor ve **17 761 de 72 433** tokens del suelo real
   (24,5 % en la misma unidad; 16,6 % si se comparan sus 12 025 crudos), **y además mide en otra unidad**: calibra
   contra o200k (3,644 caracteres/token) y el texto en español del repo da **2,19–2,35 caracteres por token de
   Claude**, medido contra el `usage` real.
6. **La palanca grande es la longitud de sesión.** Las sesiones crecen hasta ~966 k tokens y el arnés solo
   compacta al llegar al millón (27 compactaciones, todas automáticas, antes de media 528 k). Compactar a 300 k
   ahorra **US$177–205/mes**; una llamada a 600 k+ cuesta US$0,20 y a 100–200 k, US$0,07.
7. **CLI-first: el MCP ya no es el problema, y `validate` tampoco.** Con la carga diferida los MCP pesan **10 859
   tokens/sesión** (eran 20 363) y casi no se usan (1 invocación de playwright y 18 del conector de Docs en 25
   sesiones). `validate` vuelca 216 tokens de media y `gh pr checks` 164: un CLI de resumen ahorraría US$0,12/mes
   entre los dos. Lo que vuelca de verdad es **leer archivos** (`cat`/`sed`/`Read`: US$95 en la ventana).

## 1. Descomposición del gasto

Fuente: transcripts de `~/.claude/projects/` del repo y sus worktrees (29 sesiones leídas, 40 de subagente), precios
del bloque `arnes` de `.claude/routing-modelos.json`; «USD real» separa la escritura de 5 min (1,25×) de la de 1 h
(2×, multiplicador de la doc de prompt caching). Sin precio = «desconocido», nunca cero.

| hilo:modelo | llamadas | escr. 5 min | escr. 1 h | lectura caché | salida | de ella pensamiento | USD catálogo | USD real |
|---|---|---|---|---|---|---|---|---|
| principal:claude-opus-5-5 | 6 637 | 0,00 M | 20,45 M | 2 364,07 M | 7,94 M | 3,05 M | US$733,96 | US$795,32 |
| subagente:claude-opus-5-5 | 1 494 | 6,84 M | 0,00 M | 374,51 M | 1,64 M | 0,87 M | US$141,92 | US$141,92 |
| subagente:claude-sonnet-5-5 | 413 | 2,64 M | 0,00 M | 143,22 M | 0,71 M | 0,40 M | sin precio | desconocido (US$27,98 con la doc) |
| subagente:claude-haiku-5-5 | 17 | 0,31 M | 0,00 M | 0,31 M | 0,02 M | 0,01 M | sin precio | desconocido (US$0,05 con la doc) |

| tipo de token | USD real | % |
|---|---|---|
| lectura de caché | US$547,72 | 58,4 % |
| salida (incluye pensamiento) | US$191,60 | 20,4 % |
| escritura de caché 1 h | US$163,63 | 17,5 % |
| escritura de caché 5 min | US$34,22 | 3,7 % |
| entrada sin caché | US$0,07 | 0,0 % |

**Por clase de tarea.** La clase de la trayectoria es demasiado gruesa (79 % «implementacion», 21 % sin
trayectoria), así que se añade la **acción de cada llamada** (lo que hizo con su primera herramienta):

| acción de la llamada (hilo principal) | llamadas | contexto medio | salida media | USD real | % |
|---|---|---|---|---|---|
| explorar (leer, buscar, `git log/diff`) | 2 604 | 333 k | 900 | US$294,72 | 37,1 % |
| editar (Edit/Write, `sed -i`, heredocs) | 1 574 | 428 k | 2 380 | US$244,00 | 30,7 % |
| verificar o ejecutar (gates, `node`, `npm`) | 748 | 384 k | 982 | US$90,17 | 11,3 % |
| responder o razonar (sin herramienta) | 895 | 292 k | 498 | US$73,96 | 9,3 % |
| vigilar (CI, esperas, Monitor) | 313 | 415 k | 489 | US$34,36 | 4,3 % |
| bash sin clasificar | 225 | 319 k | 751 | US$22,10 | 2,8 % |
| git y publicar | 178 | 324 k | 887 | US$21,78 | 2,7 % |
| otras (MCP, delegar, otras herramientas) | 100 | — | — | US$14,23 | 1,8 % |

Por modo: las sesiones de **`/goal`** gastaron US$627,95 (4 777 llamadas, US$0,13 por llamada) y las
interactivas US$167,36 (1 860, US$0,09).

**Evolución.** Histórico de trayectorias (método del catálogo, solo hilo principal): 2026-08 US$226 (15 sesiones),
2026-09 US$1 271 (30), 2026-10 US$1 176 (32), 2026-11 US$84 (6). Por semana en los transcripts: US$418, US$355,
US$150, US$14. El ritmo depende de las campañas de goals, así que la proyección se da en rango.

| proyección mensual | cifra |
|---|---|
| ventana de 28,5 días | **US$986,56** |
| últimas dos semanas | US$351,16 |
| con llamadas del arnés fuera del transcript (×1,133) | US$1 117,54 |
| gasto de las apps en runtime (3 trayectorias) | US$0,02 |

## 2. Qué llena el contexto, y cuánto se relee

Muestra: las **25 sesiones que empiezan dentro de la ventana** (las 4 que empezaron antes no tienen su primera
llamada). Cada delta de contexto entre dos llamadas es exacto (`usage`); los caracteres de cada pieza solo reparten
ese delta. **Conciliación: Σ token-llamadas atribuidas = Σ entrada real = 2 384 535 456 (0 %).**

| grupo | tokens añadidos | relecturas medias | % de lo releído | USD (escritura + relecturas) | % USD |
|---|---|---|---|---|---|
| salida del modelo (releída) | 7 873 k | 115 | 38,3 % | US$243,93 | 39,9 % |
| salidas de herramientas | 5 513 k | 130 | 30,2 % | US$187,09 | 30,6 % |
| suelo del arnés | 1 058 k | 235 | 10,5 % | US$58,25 | 9,5 % |
| suelo de la máquina | 738 k | 226 | 7,0 % | US$39,33 | 6,4 % |
| suelo del repo | 547 k | 232 | 5,3 % | US$29,76 | 4,9 % |
| otras inyecciones del arnés | 496 k | 141 | 3,0 % | US$17,99 | 2,9 % |
| repo condicional (reglas por ruta) | 247 k | 155 | 1,6 % | US$9,62 | 1,6 % |
| texto del laboratorio | 236 k | 132 | 1,3 % | US$8,11 | 1,3 % |
| hook de `/goal` | 203 k | 140 | 1,2 % | US$7,29 | 1,2 % |
| cuerpos de skill invocados | 173 k | 136 | 1,0 % | US$6,07 | 1,0 % |
| salidas de subagentes | 150 k | 90 | 0,6 % | US$3,87 | 0,6 % |

La generación de la salida se paga aparte (US$158,82). **La salida del modelo, por partes:** pensamiento 3 053 k
tokens (US$156,64 entre generarlo y releerlo: el arnés lo conserva entero, `clear_thinking keep: all`), comandos de
Bash 2 544 k (US$128,94: los heredocs y scripts que escribe el agente se releen como cualquier otra cosa), contenido
escrito con Write/Edit 1 740 k (US$88,64), texto para el laboratorio 457 k (US$20,85).

**Salidas de herramientas, por clase** (las 10 primeras; tabla completa en `medicion.md`):

| clase | invocaciones | media | p90 | USD |
|---|---|---|---|---|
| `bash:lectura-por-rango` (`sed -n`, `head`, `tail`) | 901 | 1 714 | 3 913 | US$54,14 |
| `bash:busqueda` (`grep`, `ls`, `find`) | 956 | 706 | 1 783 | US$24,11 |
| `Read` | 219 | 2 638 | 5 150 | US$20,62 |
| `bash:lectura-archivo-entera` (`cat` sin tubería) | 92 | 5 200 | 9 772 | US$20,29 |
| `bash:edicion-por-shell` | 961 | 349 | 907 | US$11,17 |
| `bash:node-o-script` | 487 | 646 | 1 500 | US$9,96 |
| `Artifact` | 11 | 17 714 | 36 161 | US$7,60 |
| `bash:bucle-o-eco` | 217 | 1 115 | 3 514 | US$7,11 |
| `bash:lectura-de-log` (salidas en segundo plano) | 268 | 675 | 1 654 | US$5,52 |
| subagente (resultado de Agent) | 41 | 715 | 1 606 | US$3,87 |

## 3. Dinámica de sesión

| llamada n.º | sesiones que llegan | contexto p50 | contexto p90 |
|---|---|---|---|
| 1 | 25 | 74 k | 81 k |
| 10 | 22 | 120 k | 164 k |
| 50 | 17 | 282 k | 356 k |
| 100 | 15 | 437 k | 538 k |
| 200 | 11 | 649 k | 817 k |

| tamaño del contexto | llamadas | USD por llamada (coste marginal) |
|---|---|---|
| 100–200 k | 1 768 | US$0,07 |
| 200–300 k | 1 486 | US$0,09 |
| 300–400 k | 883 | US$0,12 |
| 400–500 k | 608 | US$0,14 |
| 500–600 k | 575 | US$0,16 |
| 600 k+ | 1 130 | US$0,20 (US$228,30 en total, 24 % del hilo principal) |

**Compactaciones:** 27 en 14 sesiones, **todas automáticas**; antes de media 528 k, después 26 k (más el suelo:
la siguiente llamada vuelve a ~100 k); 232 llamadas de media tras cada una. Coincide con la doc de Claude Code
(con ventana de 1 M compacta «at about 967K»): el máximo medido es 966 k.

**¿Desde qué tamaño conviene compactar?** Compactar cuesta ~US$0,79 (leer el contexto, generar ~26 k de resumen y
reescribir) y ahorra ~US$0,04 por llamada siguiente si baja de 300 k a 100 k: **se paga en ~20 llamadas**, y tras
cada compactación real siguieron 232. Recalculado llamada a llamada sobre la secuencia real:

| compactar al llegar a | ahorro en la ventana | con 30 k de relectura tras cada una | compactaciones extra |
|---|---|---|---|
| 200 k | US$212,31 | US$140,19 | 108 |
| 300 k | US$194,32 | **US$168,33** | 50 |
| 400 k | US$168,37 | US$150,04 | 23 |
| 600 k | US$108,35 | US$99,23 | 10 |

Regla que sale de la cifra: **compactar (o cerrar) al pasar de ~300 k si la tarea sigue 20+ llamadas**; si está por
terminar, terminarla. Sesión nueva = compactar sin resumen: más barata, pierde el hilo. **Delegar** una racha de 5+
exploraciones seguidas a un subagente ahorra US$91,69 netos en la ventana (108 rachas, 814 llamadas; el subagente
empieza en 59 902 tokens y devuelve 3 647), con el mismo modelo en los dos lados.

**Caché de prefijo.** Se reescribió por TTL de 1 h vencido 13 veces (3 220 k tokens, US$25,11: volver de una pausa
larga con 600 k de contexto cuesta ~US$4,7) y por compactación 21 veces (US$6,47). **Cambiar herramientas a mitad
de sesión no invalidó el caché ni una vez**, aunque se cargaron herramientas diferidas en 14 sesiones (Manus
recomienda no tocarlas; aquí el arnés las anexa sin romper el prefijo). Un TTL de 5 min costaría **US$427 más**
(272 pausas de 5–60 min reescribirían todo): **el TTL de 1 h es la decisión correcta y no se toca.**

## 4. El suelo real frente al medido

Sesión más reciente (2026-11-13); mediana de 22 sesiones con forma de petición entre paréntesis. El prefijo del
arnés (herramientas + system) se midió **exacto** en 21 sesiones: cuando otra sesión lo dejó en caché, la primera
llamada lo **lee** entero, **26 631–29 127 tokens**.

| lado | fuente | tokens | ¿quién lo toca? |
|---|---|---|---|
| arnés | definiciones de herramientas | 24 593 (24 683) | nadie: Claude Code (`permissions.deny` quita una herramienta entera) |
| arnés | skills que trae Claude Code | 4 343 | nadie |
| arnés | system prompt | 2 344 | nadie |
| arnés | listado de agentes | 2 088 | nadie |
| arnés | entorno, fecha, modo | 1 910 | nadie |
| arnés | herramientas diferidas propias | 146 | nadie |
| **arnés** | **total** | **35 424** | intocable |
| máquina | nombres diferidos de MCP | 7 320 | configuración por proyecto (`/mcp`) |
| máquina | `~/code/CLAUDE.md` (directorio padre) | 4 661 | `claudeMdExcludes` en `settings.local.json` |
| máquina | instrucciones de servidores MCP | 3 450 | `/mcp` |
| máquina | skills de usuario (`~/.claude/skills`) | 3 154 | por máquina |
| máquina | skills de plugins (`anthropic-skills`, `small-business`) | 663 | `enabledPlugins` |
| máquina | índice de la memoria automática | 0 (6 515 cuando estaba encendida) | apagada por el CDC del 2026-11-10: medido, ya no entra |
| **máquina** | **total** | **19 248** | configurable |
| repo | `CLAUDE.md` → `AGENTS.md` + `MEMORY.md` | 12 614 | CDC |
| repo | descripciones de skills del repo | 5 147 | CDC |
| **repo** | **total** | **17 761** | lo único que ve `mide:contexto` |

**Gate frente a realidad:** `mide:contexto` dice 12 025 tokens (o200k). Los mismos archivos entran como **17 761
tokens de Claude (×1,48)**, y el suelo entero es **72 433**. El sensor no puede ver arnés ni máquina desde el repo
(no están en él y en CI no hay transcripts); sí puede declararlos con una medición local. Propuesta en el CDC-3.

**El techo de 12 500, con 475 libres:** en dinero el aprieto es pequeño. 1 000 tokens o200k ≈ 1 480 de Claude ≈
**US$2,1/mes** de suelo. La próxima skill cuesta US$1–2/mes; el techo se defiende por atención (*context rot*), no
por la factura. Recortar las descripciones un 30 % daría US$2,21/mes. Se decide aparte y por esa razón.

## 5. MCP re-medido con carga diferida, y CLI-first

Coste **hoy** (sesión del 2026-11-13: nombres diferidos + instrucciones, ratio global calibrado 2,19) frente a los
**20 363 tokens/sesión** medidos el 2026-08-25 sin diferir (5 servidores de 9). Frecuencia: los 25 transcripts.

| servidor | herramientas | tokens/sesión hoy | sesiones con uso | invocaciones | USD/mes si sale del proyecto |
|---|---|---|---|---|---|
| `rea` | 229 | 4 555 | 0 de 1 en que estaba | 0 | US$6,51 |
| plugin `small-business` (gmail, calendar, drive, shopify y 27 servidores de solo autenticación) | 136 | 4 163 + 206 de skills | 0 de 24 | 0 | US$6,25 |
| conector claude.ai `Claude Docs` | 8 | 989 | 2 de 24 | 18 | — (se usa; no hay CLI) |
| `supabase` | 13 | 709 | 0 de 24 | 0 | US$1,01 |
| `playwright` | 24 | 384 | 1 de 24 | 1 | US$0,55 |
| `next-devtools` | 4 | 59 | 0 de 24 | 0 | US$0,08 |
| **total** | **414** | **10 859** (era 20 363) | | | |

**Tabla CLI-first** (escalera de `AGENTS.md`: 1 ya hay CLI · 2 publicado · 3 conviene imprimir o escribir un
script · 4 modelo). Frecuencia por mes = invocaciones × 30/28,5. «Con CLI» = lo que devolvería una salida que
solo diga lo que se decide.

| candidato | tokens hoy | tokens con CLI o script | frecuencia/mes | ahorro USD/mes | escalón | qué se pierde |
|---|---|---|---|---|---|---|
| MCP `rea` | 4 555/sesión | 0 en el suelo; `--help` al usarlo | 0 usos | 6,51 | 1: binario `rea` (lo nombran sus instrucciones; no verificado aquí) | nada en este proyecto |
| plugin `small-business` | 4 369/sesión | 0 | 0 usos | 6,25 | 1: `gog` para Gmail/Calendar (skill de usuario); el resto sin uso | nada en este proyecto |
| MCP `supabase` | 709/sesión | 0 | 0 usos | 1,01 | 1 parcial: `supabase-pp-cli` **no sustituye** (PostgREST, sin SQL) | `execute_sql` de solo lectura → **no recomendable** |
| MCP `playwright` | 384/sesión | `playwright cli`, sintaxis verificada | 1 uso | 0,55 | 1 | nada (la regla QA ya prefiere el CLI) |
| lectura de archivo entera (`cat`) | 5 200/inv. | ≤1 000 (rango) | 97 | 17,76 | 1: `sed -n`/`Read` con límite ya existen → **hábito** | nada si se acota bien |
| `Read` | 2 638/inv. | ≤1 000 (`offset`/`limit`) | 231 | 15,60 | 1 → hábito | nada |
| búsqueda (`grep`, `find`, `ls`) | 706/inv. | ≤500 (`-l`, `-c`, `head`) | 1 006 | 13,59 | 1 → hábito | nada |
| logs de validate/CI en segundo plano | 675/inv. | ≤500 (solo rojos) | 282 | 3,33 | 3: script de resumen, no CLI de API | ver el log entero: con `--todo` |
| `git diff` | 1 258/inv. | ≤500 (`--stat` primero) | 82 | 1,92 | 1 → hábito | nada |
| lectura de la bitácora CDC | 606/inv. | ≤500 (consulta por entrada) | 145 | 1,49 | 3: se repite 3+ veces (138 en 12 sesiones), pero el ahorro no paga mantenerlo | nada |
| vigilantes de CI / esperas | 435/inv. | ≤500 | 187 | 0,89 | 3 → **no conviene** | — |
| `validate` (38 gates) | 216/inv. | ≤500 | 184 | 0,09 | **ya resume**: refutado como candidato | — |
| `gh pr checks` / `gh run` | 164/inv. | ≤500 | 83 | 0,03 | refutado | — |
| simulacro de firma de un CDC | — | — | — | — | **no separable**: no tiene comando propio; cae en bitácora y gates sueltos | declarado |

Ningún candidato justifica **imprimir** un CLI (escalón 3 de la imprenta): los que se repiten mucho ya vuelcan poco,
y los que vuelcan mucho (leer archivos) ya tienen herramienta y piden **hábito**. Por eso, de esta escalera no sale
ningún CDC de imprenta; sale la regla del CDC-4.

## 6. Ranking de palancas: USD/mes ÷ riesgo

Riesgo: 1 = configuración reversible sin efecto en la conducta · 2 = hábito con pérdida menor · 3 = cambia lo que
el modelo recuerda · 4 = calidad no medida · 5 = abarata un control (C8) → **no recomendable**.

| # | palanca | USD/mes | riesgo | ÷ | quién decide | qué podría dejar de disparar si se aplica mal | cómo se mide después |
|---|---|---|---|---|---|---|---|
| 1 | compactar a 300 k (`CLAUDE_CODE_AUTO_COMPACT_WINDOW`) | 177–205 | 3 | 59–68 | **CDC-1** (settings del repo) | las reglas por ruta caen al compactar y vuelven al tocar su archivo; `AGENTS.md` se conserva (doc) | este comando: bucket 600 k+ → ~0, `preMedio` ≈ 300 k |
| 2 | delegar rachas de 5+ exploraciones | 97 | 2 | 48 | **CDC-4** (regla inline) | ninguno; riesgo de conclusiones del subagente sin verificar | `escenarios.delegacion.rachas` baja |
| 3 | subagentes de exploración en Sonnet 5.5 | ≤75 (cota alta) | 4 | ≤19 | CDC de definición de agente + C8 | **nunca** en gobernanza, casos-trampa, incidentes, PRPs | trayectorias con precio de Sonnet (CDC-2 primero) |
| 4 | `cat` entero → por rango | 18 | 1 | 18 | CDC-4 | nada | media de `lectura-archivo-entera` |
| 5 | `Read` con límite | 16 | 1 | 16 | CDC-4 | nada | media de `herramienta:Read` |
| 6 | búsquedas acotadas | 14 | 1 | 14 | CDC-4 | nada | media de `bash:busqueda` |
| 7 | `rea` y `small-business` fuera de este proyecto | 13 | 1 | 13 | **máquina** (`/mcp`, `enabledPlugins`) | nada usado aquí | `mcp.servidores` en la próxima corrida |
| 8 | excluir `~/code/CLAUDE.md` | 7 | 1 | 7 | **máquina** (`claudeMdExcludes`) | nada: es una copia vieja de la fábrica (15 skills, `npx playwright navigate`, que **no existe**) que **contradice** a `AGENTS.md` | `suelo.porFuente` → 0 |
| 9 | condición de `/goal` más corta | 4 | 1 | 4 | hábito del laboratorio (o `/goal-compiler`, CDC) | ninguno | `goal-hook` en `contexto.porFuente` |
| 10 | resumen de logs de validate/CI | 3 | 1 | 3 | script + CDC-4 | ver el log entero | `bash:lectura-de-log` |
| 11 | recortar descripciones de skills del repo 30 % | 2 | 2 | 1 | CDC (skills) | una skill que deja de activarse | `mide:contexto` |
| 12 | `git diff --stat` primero | 2 | 1 | 2 | hábito | nada | `bash:git-diff` |
| 13 | consulta de bitácora | 1,5 | 1 | 1,5 | script (no compensa mantenerlo) | — | — |
| — | precios del arnés completos (1 h + Sonnet/Haiku 5.5) | 0 directo | 1 | — | **CDC-2** | ninguno | las trayectorias pasan de ver ~67 % a ver el hilo principal entero |
| — | sensor del suelo real | 0 directo | 1 | — | **CDC-3** | ninguno: medición, no gate | `mide:tokens` en el padrón |
| ✗ | bajar el esfuerzo (`xhigh`/`max` → `high`) para todo | ≤165 (cota: pensamiento entero) | 5 | — | — | **abarata gobernanza, casos-trampa, incidentes y PRPs (C8)**: el esfuerzo es por sesión, no por clase | no recomendable; por sesión no-riesgo solo con A/B medido |
| ✗ | TTL de caché 5 min | −450 | — | — | — | — | medido: sale más caro |
| ✗ | quitar `supabase` MCP | 1 | 3 | — | — | se pierde `execute_sql` de solo lectura | no recomendable por valor |
| ✗ | `clear_tool_uses` (limpiar salidas viejas) | no medible desde aquí | 3 | — | arnés | invalida el prefijo al limpiar (doc) y Claude Code no lo expone | declarado |

**Lo recomendable (1, 2, 4–10, 12) suma ~US$349–377/mes en ingenuo** (35–38 % de la proyección), sin tocar un
solo control. **No es aditivo:** compactar antes acorta la vida de cada token, así que las palancas de lectura
ahorran menos después. La cota inferior honesta es la de compactar sola, **US$177/mes**. Casi todo el dinero está
en dos decisiones: compactar a 300 k y delegar la exploración.

## 7. Borradores de CDC (fuera de la bitácora)

Ninguno está en `BITACORA-CDC.md` ni dice «pendiente» dentro de ella. La firma es del laboratorio y la capa B la
corre otra sesión.

- `docs/goals/optimiza-tokens-cdc-1-compactacion.md` — ventana de autocompactación a 300 k en `.claude/settings.json`.
- `docs/goals/optimiza-tokens-cdc-2-precios.md` — escritura de 1 h y los dos modelos que faltan en `routing-modelos.json`, y la captura que los usa.
- `docs/goals/optimiza-tokens-cdc-3-sensor.md` — el medidor de este goal como medición del padrón (inactiva, con motivo) y la equivalencia o200k → Claude declarada en el presupuesto.
- `docs/goals/optimiza-tokens-cdc-4-contexto-inline.md` — una regla inline en `AGENTS.md` (y su espejo `GEMINI.md`): leer acotado, delegar rachas, compactar a 300 k.
- `docs/goals/optimiza-tokens-maquina.md` — configuración de esta máquina (no es CDC del repo): MCP y plugin fuera del proyecto, `claudeMdExcludes`.
