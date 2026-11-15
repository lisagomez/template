# Mapa de tokens — ventana 2026-10-18 → 2026-11-15 12:00 UTC (28.5 días)
Muestra: 29 sesiones leídas (25 atribuidas, 4 empezadas antes del inicio, 4 sin llamadas, 2 en worktrees), 40 transcripts de subagente, 2 llamadas sin uso descartadas; 83 trayectorias de fábrica.

## Calibración

| familia | muestras | caracteres por token de Claude | p10–p90 |
|---|---|---|---|
| prefijo del arnés (exacto, lectura de caché) | 21 | 3.051 | 2.921–3.14 |
| global (intervalos puros) | 2,966 | 2.193 | 1.822–2.425 |
| bash | 2,198 | 2.133 | 1.875–2.341 |
| herramienta:Read | 106 | 3.068 | 2.109–7.012 |
| herramienta:Artifact | 8 | 1.86 | 1.874–2.946 |
| goal-hook | 328 | 2.348 | 2.321–2.382 |
| laboratorio | 25 | 2.144 | 2.037–2.598 |
| subagente | 141 | 1.829 | 1.089–2.788 |
| repo:reglas-por-ruta | 16 | 2.191 | 2.141–2.31 |
| herramienta:ToolSearch | 26 | 1.054 | 0.663–6.064 |
| mcp:claude_ai_Claude_Docs | 6 | 2.193 | 1.965–2.703 |
| arnes-avisos-de-edicion | 36 | 2.178 | 2.059–3.072 |
| skill-cuerpo | 9 | 2.325 | 2.224–2.715 |
| herramienta:WebSearch | 12 | 2.585 | 2.454–2.723 |

## Gasto por modelo y tipo de token

| hilo:modelo | llamadas | entrada | escr. 5 min | escr. 1 h | lectura caché | salida | de ella pensamiento | USD catálogo | USD real |
|---|---|---|---|---|---|---|---|---|---|
| principal:claude-opus-5-5 | 6,637 | 15 k | 0.00 M | 20.45 M | 2364.07 M | 7.94 M | 3.05 M | US$733.96 | US$795.32 |
| subagente:claude-opus-5-5 | 1,494 | 3 k | 6.84 M | 0.00 M | 374.51 M | 1.64 M | 0.87 M | US$141.92 | US$141.92 |
| subagente:claude-haiku-5-5 | 17 | 0 k | 0.31 M | 0.00 M | 0.31 M | 0.02 M | 0.01 M | sin precio (17 ll.) | desconocido |
| subagente:claude-sonnet-5-5 | 413 | 1 k | 2.64 M | 0.00 M | 143.22 M | 0.71 M | 0.40 M | sin precio (413 ll.) | desconocido |

## Gasto por tipo de token

| tipo de token | USD real | % del gasto con precio |
|---|---|---|
| entrada sin caché | US$0.07 | 0.0 % |
| escritura caché 5 min | US$34.22 | 3.7 % |
| escritura caché 1 h | US$163.63 | 17.5 % |
| lectura de caché | US$547.72 | 58.4 % |
| salida (incluye pensamiento) | US$191.60 | 20.4 % |

## Gasto por clase de tarea

| clase de tarea (trayectoria) | llamadas | lectura caché | salida | USD real | % |
|---|---|---|---|---|---|
| implementacion | 6,821 | 2189.49 M | 7.19 M | US$740.15 | 79.0 % |
| sin-trayectoria | 1,738 | 692.56 M | 3.11 M | US$196.41 | 21.0 % |
| conversacion | 2 | 0.06 M | 0.00 M | US$0.67 | 0.1 % |

## Gasto por acción de cada llamada

| acción de la llamada (hilo principal) | llamadas | contexto medio | salida media | USD real | % |
|---|---|---|---|---|---|
| explorar | 2,604 | 333 k | 900 | US$294.72 | 37.1 % |
| editar | 1,574 | 428 k | 2,380 | US$244.00 | 30.7 % |
| verificar-o-ejecutar | 748 | 384 k | 982 | US$90.17 | 11.3 % |
| responder-o-razonar | 895 | 292 k | 498 | US$73.96 | 9.3 % |
| vigilar | 313 | 415 k | 489 | US$34.36 | 4.3 % |
| bash-otro | 225 | 319 k | 751 | US$22.10 | 2.8 % |
| git-y-publicar | 178 | 324 k | 887 | US$21.78 | 2.7 % |
| otra-herramienta | 60 | 349 k | 1,458 | US$7.86 | 1.0 % |
| delegar | 29 | 429 k | 3,199 | US$5.02 | 0.6 % |
| mcp | 11 | 198 k | 945 | US$1.35 | 0.2 % |

## Evolución y modo

| mes (trayectorias, histórico) | sesiones | llamadas | lectura caché | escritura caché | salida | USD catálogo | sin coste |
|---|---|---|---|---|---|---|---|
| 2026-08 | 15 | 1,659 | 323.43 M | 4.21 M | 1.54 M | US$226.45 | 0 |
| 2026-09 | 30 | 7,347 | 2963.37 M | 34.21 M | 9.66 M | US$1271.16 | 4 |
| 2026-10 | 32 | 9,917 | 3903.62 M | 33.70 M | 11.35 M | US$1176.34 | 3 |
| 2026-11 | 6 | 838 | 246.63 M | 2.77 M | 1.04 M | US$84.01 | 0 |

| semana que empieza (transcripts) | llamadas | lectura caché | USD real |
|---|---|---|---|
| 2026-10-18 | 3,775 | 1230.05 M | US$417.97 |
| 2026-10-25 | 3,474 | 1211.59 M | US$355.38 |
| 2026-11-01 | 1,131 | 405.23 M | US$149.97 |
| 2026-11-08 | 181 | 35.23 M | US$13.91 |

| modo | llamadas | USD real | USD por llamada |
|---|---|---|---|
| interactivo | 1,860 | US$167.36 | US$0.09 |
| goal | 4,777 | US$627.95 | US$0.13 |

## Proyección y conciliación

| concepto | cifra | base |
|---|---|---|
| gasto en la ventana (transcripts, TTL real) | US$937.23 | 28.5 días |
| proyección mensual (× 30 / días) | US$986.56 | solo llamadas con precio |
| últimos 14 días → mes | US$351.16 | el ritmo baja: ver semanas |
| coste según el arnés vs. transcript+subagentes | US$882.71 vs US$779.25 | mismas sesiones |
| factor arnés / transcript (mismas sesiones) | 1.133 | 23 sesiones con cost-state |
| proyección con llamadas fuera del transcript | US$1117.54 | cota alta |
| trayectorias vs. recálculo (mismo método) | US$634.46 vs US$634.46 | 22 sesiones |
| hueco sin precio en el catálogo, con la doc oficial | subagente:claude-haiku-5-5 US$0.05 · subagente:claude-sonnet-5-5 US$27.98 | entra si se firma el CDC de precios |
| gasto de las apps en runtime | US$0.02 | 3 trayectorias |

## Qué llena el contexto

| grupo | tokens añadidos | relecturas medias | % de lo releído | USD (escritura + relectura) | % USD |
|---|---|---|---|---|---|
| salida del modelo (releida) | 7,873 k | 115 | 38.3 % | US$243.93 | 39.9 % |
| salidas de herramientas | 5,513 k | 130 | 30.2 % | US$187.09 | 30.6 % |
| suelo del arnes | 1,058 k | 235 | 10.5 % | US$58.25 | 9.5 % |
| suelo de la maquina | 738 k | 226 | 7.0 % | US$39.33 | 6.4 % |
| suelo del repo | 547 k | 232 | 5.3 % | US$29.76 | 4.9 % |
| otras inyecciones del arnes | 496 k | 141 | 3.0 % | US$17.99 | 2.9 % |
| repo condicional (reglas por ruta) | 247 k | 155 | 1.6 % | US$9.62 | 1.6 % |
| texto del laboratorio | 236 k | 132 | 1.3 % | US$8.11 | 1.3 % |
| hook de /goal | 203 k | 140 | 1.2 % | US$7.29 | 1.2 % |
| cuerpos de skill invocados | 173 k | 136 | 1.0 % | US$6.07 | 1.0 % |
| salidas de subagentes | 150 k | 90 | 0.6 % | US$3.87 | 0.6 % |

| fuente | grupo | tokens añadidos | invocaciones | sesiones | relecturas medias | USD |
|---|---|---|---|---|---|---|
| salida-modelo | salida del modelo (releida) | 7,873 k | 0 | 23 | 115 | US$243.93 |
| bash:lectura-por-rango | salidas de herramientas | 1,544 k | 901 | 22 | 135 | US$54.14 |
| suelo-arnes:herramientas | suelo del arnes | 545 k | 0 | 22 | 198 | US$26.00 |
| bash:busqueda | salidas de herramientas | 675 k | 956 | 23 | 139 | US$24.11 |
| suelo-repo:instrucciones | suelo del repo | 383 k | 0 | 25 | 238 | US$21.29 |
| herramienta:Read | salidas de herramientas | 578 k | 219 | 17 | 138 | US$20.62 |
| bash:lectura-archivo-entera | salidas de herramientas | 478 k | 92 | 18 | 172 | US$20.29 |
| suelo-maquina:memoria-automatica | suelo de la maquina | 222 k | 0 | 23 | 230 | US$12.00 |
| bash:edicion-por-shell | salidas de herramientas | 335 k | 961 | 23 | 127 | US$11.17 |
| suelo-arnes:sin-forma | suelo del arnes | 54 k | 0 | 2 | 930 | US$10.53 |
| bash:node-o-script | salidas de herramientas | 314 k | 487 | 22 | 118 | US$9.96 |
| repo:reglas-por-ruta | repo condicional (reglas por ruta) | 247 k | 0 | 20 | 155 | US$9.62 |
| suelo-maquina:claude-md-padre | suelo de la maquina | 164 k | 0 | 25 | 240 | US$9.16 |
| suelo-repo:skills-repo | suelo del repo | 164 k | 0 | 24 | 218 | US$8.46 |
| suelo-arnes:skills-arnes | suelo del arnes | 157 k | 0 | 25 | 208 | US$7.79 |
| suelo-maquina:mcp-nombres-diferidos | suelo de la maquina | 147 k | 0 | 24 | 220 | US$7.66 |
| herramienta:Artifact | salidas de herramientas | 195 k | 11 | 6 | 155 | US$7.60 |
| laboratorio | texto del laboratorio | 212 k | 0 | 24 | 137 | US$7.52 |
| goal-hook | hook de /goal | 203 k | 0 | 9 | 140 | US$7.29 |
| bash:bucle-o-eco | salidas de herramientas | 242 k | 217 | 18 | 107 | US$7.11 |
| suelo-arnes:entorno | suelo del arnes | 160 k | 0 | 25 | 176 | US$6.92 |
| skill-cuerpo | cuerpos de skill invocados | 173 k | 0 | 14 | 136 | US$6.07 |
| bash:lectura-de-log | salidas de herramientas | 181 k | 268 | 22 | 112 | US$5.52 |
| suelo-maquina:skills-usuario | suelo de la maquina | 103 k | 0 | 25 | 212 | US$5.19 |
| arnes-recordatorios | otras inyecciones del arnes | 162 k | 0 | 23 | 108 | US$4.81 |
| archivos-adjuntos | otras inyecciones del arnes | 95 k | 0 | 12 | 204 | US$4.64 |
| subagente | salidas de subagentes | 150 k | 41 | 16 | 90 | US$3.87 |
| suelo-maquina:mcp-instrucciones | suelo de la maquina | 74 k | 0 | 24 | 220 | US$3.86 |

Conciliación: Σ token-llamadas atribuidas 2,384,535,456 vs Σ entrada real 2,384,535,456 (0 %). Salida generada: US$158.82 (se paga una vez; su relectura está en «salida del modelo»).

## La salida del modelo, por partes

| parte de la salida | tokens | % | USD al generarla | USD al releerla | USD total |
|---|---|---|---|---|---|
| pensamiento | 3,053 k | 38.5 % | US$61.07 | US$95.57 | US$156.64 |
| comando-bash | 2,544 k | 32.0 % | US$50.88 | US$78.06 | US$128.94 |
| contenido-escrito | 1,740 k | 21.9 % | US$34.79 | US$53.85 | US$88.64 |
| texto | 457 k | 5.8 % | US$9.13 | US$11.72 | US$20.85 |
| otra-llamada | 147 k | 1.9 % | US$2.94 | US$4.74 | US$7.69 |
| sin-bloque-visible | 0 k | 0.0 % | US$0.00 | US$0.00 | US$0.00 |

## Suelo real

| lado | fuente | mediana | sesión más reciente |
|---|---|---|---|
| arnés | suelo-arnes:herramientas | 24,683 | 24,593 |
| repo | suelo-repo:instrucciones | 10,889 | 12,614 |
| máquina | suelo-maquina:mcp-nombres-diferidos | 4,243 | 7,320 |
| repo | suelo-repo:skills-repo | 5,272 | 5,147 |
| máquina | suelo-maquina:claude-md-padre | 4,694 | 4,661 |
| arnés | suelo-arnes:skills-arnes | 4,286 | 4,343 |
| máquina | suelo-maquina:mcp-instrucciones | 2,171 | 3,450 |
| máquina | suelo-maquina:skills-usuario | 2,989 | 3,154 |
| arnés | suelo-arnes:system | 2,886 | 2,344 |
| arnés | suelo-arnes:agentes | 2,106 | 2,088 |
| arnés | suelo-arnes:entorno | 1,982 | 1,910 |
| máquina | suelo-maquina:skills-plugin-anthropic-skills | 462 | 457 |
| máquina | suelo-maquina:skills-plugin-small-business | 415 | 206 |
| arnés | suelo-arnes:herramientas-diferidas | 134 | 146 |
| primer mensaje | laboratorio | 0 | 22 |
| primer mensaje | arnes-recordatorios | 0 | 0 |
| primer mensaje | comandos-slash | 41 | 0 |
| primer mensaje | goal-hook | 0 | 0 |
| primer mensaje | skill-cuerpo | 0 | 0 |
| máquina | suelo-maquina:memoria-automatica | 6,515 | 0 |

| lado | tokens (sesión más reciente) |
|---|---|
| arnés | 35,424 |
| máquina | 19,248 |
| repo | 17,761 |
| primer mensaje | 22 |

Primera llamada (entrada total, incluye el primer mensaje): mín 724 · mediana 74,219 · máx 82,459. Prefijo herramientas+system leído EXACTO de caché en 21 sesiones: 26,631–29,127 tokens.

## Dinámica de sesión

| llamada n.º | sesiones que llegan | contexto p50 | contexto p90 |
|---|---|---|---|
| 1 | 25 | 74 k | 81 k |
| 10 | 22 | 120 k | 164 k |
| 50 | 17 | 282 k | 356 k |
| 100 | 15 | 437 k | 538 k |
| 200 | 11 | 649 k | 817 k |
| 400 | 5 | 304 k | 305 k |
| 800 | 2 | 430 k | 276 k |

| llamadas por sesión | sesiones | contexto medio | USD por llamada | USD por sesión |
|---|---|---|---|---|
| 0-100 | 10 | 151 k | US$0.10 | US$2.89 |
| 100-300 | 7 | 317 k | US$0.12 | US$23.03 |
| 300-600 | 5 | 347 k | US$0.11 | US$47.48 |
| 600-mas | 3 | 410 k | US$0.13 | US$122.60 |

| tamaño del contexto | llamadas | USD por llamada (coste marginal) | salida media | USD total |
|---|---|---|---|---|
| 0-100k | 187 | US$0.13 | 631 | US$23.65 |
| 100-200k | 1,768 | US$0.07 | 779 | US$122.83 |
| 200-300k | 1,486 | US$0.09 | 1,131 | US$134.42 |
| 300-400k | 883 | US$0.12 | 1,431 | US$104.80 |
| 400-500k | 608 | US$0.14 | 1,736 | US$86.86 |
| 500-600k | 575 | US$0.16 | 1,527 | US$94.45 |
| 600k+ | 1,130 | US$0.20 | 1,387 | US$228.30 |

Compactaciones: 27 en 14 sesiones (27 automáticas, 0 manuales); antes 528 k → después 26 k; 232 llamadas de media tras cada una. Máximo de contexto por sesión: p50 353 k, máx 966 k.

## Caché de prefijo

| causa de reescritura del prefijo | veces | tokens reescritos | sobrecoste USD |
|---|---|---|---|
| ttl-1h-vencido | 13 | 3,220 k | US$25.11 |
| compactacion | 21 | 829 k | US$6.47 |
| otra | 2 | 4 k | US$0.03 |

## MCP hoy

| servidor | herramientas diferidas | tokens/sesión hoy (nombres + instrucciones) | sesiones presente | sesiones con uso | invocaciones | definición media al cargar (chars) |
|---|---|---|---|---|---|---|
| rea | 229 | 4,555 | 1/25 | 0 | 0 | — |
| plugin-small-business | 136 | 4,163 | 24/25 | 0 | 0 | — |
| claude.ai claude-docs | 8 | 989 | 24/25 | 2 | 18 | 561 |
| supabase | 13 | 709 | 24/25 | 0 | 0 | — |
| playwright | 24 | 384 | 24/25 | 1 | 1 | — |
| next-devtools | 4 | 59 | 24/25 | 0 | 0 | — |

## Salidas que se repiten

| salida (clase) | invocaciones | sesiones | tokens | media | p50 | p90 | USD | ahorro si ≤200 | si ≤500 | si ≤1000 |
|---|---|---|---|---|---|---|---|---|---|---|
| bash:lectura-por-rango | 901 | 22 | 1,544 k | 1,714 | 1,189 | 3,913 | US$54.14 | US$48.54 | US$41.04 | US$30.76 |
| bash:busqueda | 956 | 23 | 675 k | 706 | 409 | 1,783 | US$24.11 | US$18.61 | US$12.91 | US$7.41 |
| herramienta:Read | 219 | 17 | 578 k | 2,638 | 1,744 | 5,150 | US$20.62 | US$19.40 | US$17.62 | US$14.82 |
| bash:lectura-archivo-entera | 92 | 18 | 478 k | 5,200 | 5,098 | 9,772 | US$20.29 | US$19.58 | US$18.54 | US$16.87 |
| bash:edicion-por-shell | 961 | 23 | 335 k | 349 | 155 | 907 | US$11.17 | US$7.30 | US$4.37 | US$2.19 |
| bash:node-o-script | 487 | 22 | 314 k | 646 | 261 | 1,500 | US$9.96 | US$7.78 | US$5.75 | US$3.89 |
| herramienta:Artifact | 11 | 6 | 195 k | 17,714 | 22,618 | 36,161 | US$7.60 | US$7.53 | US$7.44 | US$7.28 |
| bash:bucle-o-eco | 217 | 18 | 242 k | 1,115 | 325 | 3,514 | US$7.11 | US$6.11 | US$5.11 | US$3.94 |
| bash:lectura-de-log | 268 | 22 | 181 k | 675 | 271 | 1,654 | US$5.52 | US$4.23 | US$3.16 | US$2.06 |
| subagente | 41 | 16 | 29 k | 715 | 384 | 1,606 | US$3.87 | US$0.90 | US$0.61 | US$0.51 |
| bash:otro | 244 | 20 | 129 k | 527 | 174 | 998 | US$3.13 | US$2.15 | US$1.46 | US$0.89 |
| bash:git-diff | 78 | 15 | 98 k | 1,258 | 666 | 3,246 | US$2.72 | US$2.30 | US$1.82 | US$1.26 |
| bash:git-log-status | 159 | 19 | 82 k | 515 | 218 | 1,274 | US$2.59 | US$1.95 | US$1.39 | US$0.88 |
| bash:lectura-bitacora | 138 | 12 | 84 k | 606 | 243 | 1,671 | US$2.44 | US$1.84 | US$1.42 | US$1.05 |
| herramienta:ToolSearch | 39 | 14 | 76 k | 1,943 | 1,593 | 3,016 | US$2.42 | US$2.17 | US$1.82 | US$1.43 |
| bash:espera-o-vigilante | 178 | 14 | 77 k | 435 | 200 | 1,087 | US$2.09 | US$1.41 | US$0.85 | US$0.42 |
| bash:npm-otro | 126 | 14 | 55 k | 435 | 175 | 906 | US$1.64 | US$1.07 | US$0.71 | US$0.42 |
| mcp:claude_ai_Claude_Docs | 18 | 2 | 71 k | 3,971 | 3,117 | 8,490 | US$1.43 | US$1.36 | US$1.27 | US$1.16 |
| herramienta:Write | 529 | 22 | 46 k | 87 | 89 | 105 | US$1.40 | US$0.00 | US$0.00 | US$0.00 |
| herramienta:WebSearch | 38 | 5 | 47 k | 1,239 | 1,195 | 1,528 | US$1.30 | US$1.09 | US$0.78 | US$0.26 |
| bash:git-escritura | 135 | 16 | 37 k | 277 | 114 | 521 | US$1.02 | US$0.58 | US$0.40 | US$0.23 |
| bash:gh-otro | 51 | 12 | 36 k | 702 | 151 | 1,412 | US$0.83 | US$0.66 | US$0.53 | US$0.38 |
| bash:validate | 175 | 17 | 38 k | 216 | 158 | 302 | US$0.81 | US$0.22 | US$0.09 | US$0.03 |
| bash:procesos | 52 | 13 | 20 k | 376 | 189 | 758 | US$0.66 | US$0.41 | US$0.23 | US$0.11 |
| herramienta:Edit | 217 | 17 | 17 k | 80 | 79 | 99 | US$0.51 | US$0.01 | US$0.00 | US$0.00 |
| herramienta:AskUserQuestion | 38 | 14 | 10 k | 274 | 242 | 466 | US$0.32 | US$0.11 | US$0.02 | US$0.00 |

## Escenarios (contrafactuales sobre la secuencia real)

| compactar al llegar a | USD base | USD con umbral | ahorro en la ventana | compactaciones extra |
|---|---|---|---|---|
| 150k | US$765.11 | US$599.50 | US$165.61 | 219 |
| 200k | US$765.11 | US$552.80 | US$212.31 | 108 |
| 300k | US$765.11 | US$570.79 | US$194.32 | 50 |
| 400k | US$765.11 | US$596.74 | US$168.37 | 23 |
| 600k | US$765.11 | US$656.76 | US$108.35 | 10 |
| 150k+relee30k | US$765.11 | US$865.25 | US$-100.14 | 426 |
| 200k+relee30k | US$765.11 | US$624.92 | US$140.19 | 140 |
| 300k+relee30k | US$765.11 | US$596.78 | US$168.33 | 54 |
| 400k+relee30k | US$765.11 | US$615.07 | US$150.04 | 26 |
| 600k+relee30k | US$765.11 | US$665.88 | US$99.23 | 10 |

| escenario | hoy (o lo que ahorra el principal) | alternativa (o lo que cuesta el subagente) | ahorro neto | nota |
|---|---|---|---|---|
| caché a 5 min en vez de 1 h | US$636.44 | US$1063.78 | US$-427.34 | 272 pausas de 5-60 min reescribirían todo |
| rachas de ≥5 exploraciones a un subagente | US$160.70 | US$69.01 | US$91.69 | 108 rachas, 814 llamadas; subagente empieza en 59,902 y devuelve 3,647 |

Subagentes medidos: 40 transcripts, 1,924 llamadas, contexto medio 274 k, primera llamada mediana 59,902, US$141.92 con precio y 430 llamadas sin precio en el catálogo.

## Palancas en USD/mes (derivadas)

| palanca | USD/mes |
|---|---|
| compactar-a-200k | US$223.48 |
| compactar-a-300k | US$204.55 |
| compactar-a-300k-relee30k | US$177.19 |
| pensamiento-cota-superior | US$164.88 |
| delegar-rachas-de-exploracion | US$96.52 |
| subagentes-en-sonnet-cota-alta | US$74.69 |
| cat-entero-a-rango-1000 | US$17.76 |
| read-a-1000 | US$15.60 |
| busqueda-a-500 | US$13.59 |
| claude-md-padre-excluido | US$6.67 |
| mcp-rea-fuera-del-proyecto | US$6.51 |
| plugin-small-business-fuera-del-proyecto | US$6.25 |
| goal-hook-a-la-mitad | US$3.84 |
| logs-resumidos-a-500 | US$3.33 |
| skills-repo-recorte-30pct | US$2.21 |
| git-diff-stat-a-500 | US$1.92 |
| bitacora-por-consulta-a-500 | US$1.49 |
| mcp-supabase-fuera-del-proyecto | US$1.01 |
| vigilantes-a-500 | US$0.89 |
| validate-a-500 | US$0.09 |
| gh-checks-a-500 | US$0.03 |
| ttl-5min-en-vez-de-1h | US$-449.83 |

Base: 26.3 sesiones/mes; un millón de tokens de suelo cuesta US$54.34 por sesión (escritura + sus relecturas).
