# Plan 033 — Glosario de fórmulas de Meta: la fuente única de las cifras de anuncios

> Cierra el **CÓMO** de [`spec.md`](./spec.md). Es un plan **retroactivo**: describe `tools/glosario-meta` tal como
> quedó al 2026-12-25 (paquete 0.1.0, sin versión nueva desde el goal), con las decisiones y su porqué según el reporte
> `docs/goals/glosario-meta-reporte.md` (§2, §3 y §12) y las tres entradas firmadas del 2026-12-13 en la bitácora de CDC.

## Módulos

`tools/glosario-meta` → `@tu-scope/glosario-meta` 0.1.0: un solo subpath (`.`), TypeScript puro, **cero dependencias**,
`sideEffects: false`, Node `>=22.18`.

| Ruta | Qué hace | Cubre |
|---|---|---|
| `src/tipos.ts` | La forma de una entrada (`Entrada`, `Cita`, `Vigencia`, `Formula`, `Variable`, `Dependencias`), las 5 clases y las 8 reglas de agregación | RF-1..RF-15 |
| `src/expresion.ts` | El árbol de la fórmula (variables, números, + − × ÷): `ejecuta` (dato ausente contagia `null`, ÷0 = `null`), `texto` para personas y `sql` con `nullif` en cada divisor | RF-17, RF-24 |
| `src/agrega.ts` | `agregaEntrada`: la regla de cada entrada sobre N filas (suma sin huecos como cero, razón de sumas, no aditivas a `null`, foto, pico, ventanas y tipos sin mezclar, la cifra de Meta con una fila salvo que sea insumo; una regla no se agrega) | RF-16, RF-19..RF-32 |
| `src/glosario.ts` | `GLOSARIO`, `entrada` (lanza `EntradaInexistente`), `agrega`, `calcula`, `valor`, `redondea` (solo presentación), `formulaTexto` | RF-18 |
| `src/insights.ts` | `aplanaInsights`: de la fila cruda de la Marketing API a las variables (cadenas, listas de acciones, ventana pedida; acción ausente = `null`) | RF-33..RF-35 |
| `src/dimensiones.ts` | `DIMENSIONES` (11 desgloses por componente, citados) y `revisaConsulta` | RF-36, RF-37 |
| `src/entradas/<área>.ts` | Las 449 entradas, una por línea: anuncios 114, orgánico 145, mensajería 83, medición 93, negocio 14 | — |
| `src/entradas/descartes.ts` | 76 descartes con su motivo (la otra mitad de la fusión) | RF-39 |
| `fichas/*.json` | Lo que leyeron los cinco extractores, en forma ligera (ids, clase, agregación, URL, descartes, huecos) | RF-39 |
| `fuentes/` | `indice.json` y `mapa.json` (el enlace, L1), `uso-actual.json` (24 fórmulas del repo con `archivo:línea` en `274e8efc`), `citas.json` (629 citas, 116 páginas, con huella `sha256:` por página), `revision-ciega.json`, `cambios.json` (8 cambios, L10), `l9-excepciones.json` (5) | RF-5, RF-38..RF-41, RF-44..RF-47 |
| `dorados/*.json` | 23 casos con la forma documentada de Insights y 7 trampas; los esperados, calculados aparte | spec, «Requisitos no funcionales» |
| `capa/` | Proyecto dbt + MetricFlow sobre datos sintéticos (`datos.json`, de `scripts/sintetico.mjs`): `models/base`, `models/semantic/sem_meta.yml` (generado), `estudio.config.json`, `tableros/meta.json` | RF-48..RF-52 |
| `GLOSARIO.md` | El glosario legible, generado | RF-53 |

### Scripts

| Script | Qué hace | ¿Red? |
|---|---|---|
| `genera.mjs` | Escribe `GLOSARIO.md` y `sem_meta.yml` desde `dist/`; `--comprueba` sale con 1 si difieren | no |
| `capa.mjs` | Construye la capa (`dbt build`, `mf validate-configs`) y la cuadra contra el conteo directo; comprueba golfo_norte y el set congelado | no |
| `contraprueba-capa.mjs` | Una capa con el CTR sin ×100 y el ROAS promediado tiene que caer | no |
| `detector.mjs` | L9: una cifra con nombre de métrica asignada con división o máximo, o una división entre campos de anuncios | no |
| `verifica-citas.mjs` | Vuelve a bajar cada página citada y busca cada cita literal; abre los acordeones del Centro de ayuda con Playwright | **sí, a mano** |
| `lee-indice.mjs` | Refresca la foto del índice de `/docs` y los `llms.txt` | **sí, a mano** |
| `capturas.mjs`, `cambios.mjs`, `sintetico.mjs` | Capturas del lienzo, la foto «después» de L10 y los datos sintéticos | no |

### Fuera de la herramienta

- **Consumidores del goal**: `tools/pymes-marketing/src/pulso/{anuncios,recomienda}.ts` y
  `tools/ventas-whatsapp/src/{atribucion/tablero,simulador/meta}.ts` importan `../../../glosario-meta/dist/index.js` (o
  la profundidad que toque) y declaran `@tu-scope/glosario-meta` 0.1.0 como `peerDependency`. Su prueba L10 es
  `pruebas/glosario.ts`, contra la foto de antes en `pruebas/fijas/glosario-antes.json`. El panel del dueño
  (`src/features/ventas-whatsapp/components/panel-dueno.tsx`) muestra «—» donde la cifra es `null`.
- **growth-nova**: importa el `dist` en 8 archivos de `src` desde el #405 y lo construye en su `build`, sin declararlo
  como peer. El CTR del tablero del cerebro sale de `valor('ctr', …)` desde el CDC del 2026-12-13.
- **El Estudio**: el núcleo de `tools/estudio-dashboards` no cambió. El interruptor vive en el runtime del app,
  `src/features/estudio-dashboards/services/servidor/runtime.ts` (`CAPA_META` si `ESTUDIO_CAPA=meta`). El CLI lee
  `capa/estudio.config.json`.
- **Gates**: `prueba:tools` corre `tools/*/pruebas/*.ts`, que incluye las suites del glosario y de los consumidores.
  `verifica:generados` registra el artefacto `glosario-meta` y corre `genera.mjs --comprueba` (CDC del 2026-12-13).
  `prepara:gate` construye `dist/` antes, porque los consumidores importan de ahí. No hay un gate llamado L9: es una
  prueba de la suite del glosario.
- **El árbol de decisión**: una rama de `AGENTS.md` («¿Qué es el CPM?») manda aquí (CDC del 2026-12-13, +179 tokens
  por sesión).

## Decisiones de diseño (las que cuestan si se olvidan)

| Decisión | Por qué |
|---|---|
| Paquete propio en `tools/`, sin dependencias | Había reúso real: tres consumidores y dos fórmulas ya duplicadas (`docs/CREAR-UNA-HERRAMIENTA.md`) |
| Una sola expresión por fórmula, tres salidas | Si hubiera una fórmula en el código y otra en el YAML, divergirían sin que nadie lo notara |
| `nullif` escrito en cada divisor de la capa | MetricFlow solo protege la división en las métricas `ratio`; las `derived` la insertan tal cual |
| Estimada, «in development» y de terceros como campos, no como regla de agregación | Así lo marca Meta, y la revisión ciega cazó «in development» tratado como «estimada» |
| `razon-sin-componentes` como regla propia | Salió de la revisión ciega: promedios marcados como razón de sumas con un solo campo, que el motor habría sumado |
| `maximo` con su propio nombre (`frecuencia_diaria_maxima`) | pymes-marketing llamaba «frecuencia» al pico diario, y esa cifra no es la frecuencia del periodo |
| Con una fila manda `campoMeta`, salvo que sea insumo de la fórmula | El costo por venta devolvía el gasto entero; lo cazó L10, no las pruebas del glosario |
| Acción ausente = `null`, no cero | Meta no documenta que valga cero; esta lectura no esconde huecos, aunque marca más resultados incompletos |
| Alcance y frecuencia solo en la granularidad en que Meta los da | Igual que Funnel y Supermetrics; Fivetran los suma en su paquete de dbt, el ejemplo de lo que no hay que hacer |
| La capa solo lleva lo que MetricFlow agrega sin mentir: 22 métricas | Quedan fuera, con su motivo en la cabeza del YAML, el alcance, la frecuencia, los únicos y el costo por resultado genérico |
| El interruptor del Estudio, en el runtime del app | Restricción del goal: el núcleo del Estudio no cambia y golfo_norte queda intacto |
| Fichas ligeras en el repo; la fuente es `src/entradas` | La fusión se hizo una vez con un script del scratchpad. Desde entonces se corrige en la entrada, y L3 da la trazabilidad |
| Revisor ciego de otro modelo (claude-sonnet-5-5; extractores claude-opus-5-5) que no ve las notas del extractor | Sin eso, el extractor se sella a sí mismo. Encontró lo que tres pasadas propias no vieron |
| La foto «antes» de L10, generada con el código viejo | Una foto escrita a mano no habría cazado el error del insumo |
| Detector de L9 grueso a propósito, con excepciones por archivo y código | Lo que caza se lee. Casar por línea rompería la excepción al mover código; casar por código obliga a releerla si cambia |
| `User-Agent` que empieza por `Mozilla/5.0` en los scripts de red | developers.facebook.com responde 400 a cualquier otro |

## Modelo de amenazas (C3)

**No hay un modelo de amenazas propio del glosario**, y no se redactó en el goal. Se declara así, con lo que queda:

| Superficie | Por qué es chica | Control |
|---|---|---|
| Red y tokens | La librería no abre red ni lee variables de entorno | L5: nada en `src/`, `pruebas/` ni la capa nombra la Graph API, un token o un cliente de red; todas las entradas se calculan con la red envenenada |
| Citas que cambian o se falsean en la fuente | Una página de Meta puede cambiar después de citarla | `citas.json` guarda la huella `sha256:` de cada página; `verifica-citas.mjs` se corre a mano (Dudas abiertas de la spec) |
| Datos de clientes | La capa es sintética y el glosario no guarda filas | Ninguno hace falta hoy. Con datos reales manda el C3 de quien los trae: §2 bis de `.claude/gobernanza/AISIA-growth-nova-anuncios.md` |
| Peso en el navegador | ~900 KB de fuente | `sideEffects: false`; hoy ningún componente de cliente lo importa (reporte, §10) |

## Pruebas

`npm --prefix tools/glosario-meta run prueba` construye `dist/` y corre `node --test pruebas/*.ts`: 41 pruebas
declaradas en 12 archivos. `node --test` informa 42 porque cuenta `_comun.ts`, que no declara ninguna, como una más:
de ahí las 42 del README y de la bitácora. Hay una o más por lazo (L1 a L9 y L11), 11 de fórmulas y 4 de dimensiones.
L10 vive en las suites de los consumidores. L8 se omite sin el entorno de MetricFlow pineado del Estudio, y omitida no
cuenta como verde.

Corrida el 2026-12-25 para esta spec, sin L8 (que construye la capa y escribe en `capa/`), contra el `dist` ya
construido: **40 de 40 en verde**. Las líneas de evidencia de ese día:

```
L1: 210 secciones del índice · 39 cubiertas · 171 descartadas con motivo
L2: 449 entradas · 116 páginas · 629 citas literales verificadas
L3: 539 orígenes (440 fichas, 75 descartes de extractor, 24 del uso actual) → 449 entradas + 76 descartes
L4: 449 entradas con versión y fecha; 66 no vigentes (18 con reemplazo, 48 sin reemplazo declarado)
L6: revisor claude-sonnet-5-5 · 52 discrepancias · 47 corregidas · 1 bajadas a no-verificada · 4 rechazadas con cita · 0 abiertas
L7: 23 casos, 7 trampas cazadas
L9: 68 carpetas del repo, 5 hallazgos, todos con su excepción (5)
```

L8 en verde, con su contraprueba cayendo con 7 discrepancias, tiene evidencia del 2026-12-04 (reporte, §5) y del
2026-12-13 (bitácora). Las suites de los consumidores no se corrieron para esta spec: la última cifra es la del reporte
(pymes-marketing 52/52, ventas-whatsapp 98/98, 2026-12-04).

## Lo que el goal pidió y cambió al construir

- La referencia de campos de Insights se leyó por su variante `.md`, sin Playwright. Playwright solo hizo falta en el
  Centro de ayuda.
- L9 empezó en dos consumidores y hoy cubre 68 carpetas (CDC del 2026-12-13).
- Los generados llevan el banner del padrón y están en `generados` de `.claude/gates.json` (CDC del 2026-12-13).
- Después del goal entraron 11 dimensiones (#405), 9 reglas de medición (#413) y la regla de conversiones de salud
  (#420), con su cita verificada y sin pasar por la revisión ciega.
