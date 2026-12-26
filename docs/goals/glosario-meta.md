# Glosario de fórmulas de Meta, fuente única del análisis de datos y la asesoría de ventas — Spec

> **Spec**: `.claude/specs/033-glosario-meta/` (retroactiva del 2026-12-25).

> Compilado el 2026-12-04 con `/goal-compiler` (sin lanzar). Forma: **grafo** (16 artefactos, 23 aristas,
> 11 lazos). La topología está en `docs/goals/glosario-meta-grafo.json` y el plan de orquestación de abajo lo
> compiló `grafo2plan.py`: no se improvisa.
>
> **Por qué grafo y no loop.** Las cuatro preguntas del diagnóstico salen que sí:
> 1. Hay contextos especializados: cinco áreas de documentación de Meta, el código del repo y un revisor.
> 2. Hay fan-out y fan-in reales: las fichas por área convergen en un glosario.
> 3. El flujo se lee como diagrama.
> 4. El criterio cambia por nodo: fidelidad a la cita, fusión sin pérdidas, revisión ajena, cifras que cuadran.
>
> El test de colapso lo confirma. En un solo agente se pierde la revisión ciega (el extractor se sellaría a sí mismo)
> y un solo contexto se ahoga leyendo cinco áreas de documentación.
>
> **Decidido por el laboratorio el 2026-12-04:** el glosario es **una fuente única** que importan las piezas que hoy
> leen datos de Meta. Estudio-dashboards lo expone como métricas de su capa. pymes-marketing y ventas-whatsapp dejan
> de calcular ROAS y costo por resultado por su cuenta.

## MISIÓN

Cuando termines existe **el glosario de referencia de las fórmulas para analizar datos de Meta**. Es el que un
analista senior de performance tendría pegado junto al monitor, pero cada fórmula es ejecutable, está citada y se
puede verificar. Es la única fuente de la que la herramienta de análisis de datos y asesoría de ventas saca cada
cifra de Meta.

La realidad que debe existir, contada por quien la usa:

1. **Quien dirige pregunta «¿qué es el CPM?» o «¿por qué mi ROAS de la semana no es el promedio de los días?»** y el
   Estudio contesta con lo siguiente:
   - la definición de Meta, citada con su URL y la fecha de consulta;
   - la fórmula y la unidad;
   - cómo se agrega y por qué.
2. **Quien diagnostica una campaña** ve cada número calculado con la regla de Meta, no con una aproximación:
   - frecuencia, costo por resultado, CTR de enlace, ROAS de compra, costo por conversación de WhatsApp;
   - el alcance no se suma entre días;
   - una razón es razón de sumas;
   - `null` no es cero;
   - los tipos de resultado y las ventanas de atribución no se mezclan.
3. **El asesor traduce las cifras de Meta a ventas**: ROAS de equilibrio según el margen, CAC desde el gasto, ticket
   promedio y periodo de recuperación. Cada fórmula dice de qué clase es:
   - de Meta y citada;
   - derivada de campos de Meta, con su derivación;
   - de negocio (no es de Meta), con su fuente.
4. **Lo que Meta retiró o renombró se ve**, con su fecha y su reemplazo. Por ejemplo, las métricas de orgánico que
   pasaron de impresiones a vistas. Nadie compara peras con manzanas entre periodos.
5. **El repo deja de tener tres versiones de la misma cuenta**. pymes-marketing y ventas-whatsapp importan del
   glosario. Si eso cambia un veredicto que el dueño veía, el cambio está listado con su porqué.

Horizonte de cobertura: todo lo que el enlace publica como métrica o como regla de cálculo. Esto incluye anuncios
(Insights), orgánico (Pages, Instagram, Threads), mensajería (WhatsApp, Messenger, Instagram Messaging) y medición
(Conversions API, Pixel, App Events, atribución, Lift, MMM). A eso se suman las fórmulas de negocio que hacen falta
para asesorar ventas con esos datos. Las fórmulas estadísticas (por ejemplo, la confianza de una prueba A/B o el lift
incremental) entran si Meta documenta cómo las calcula. Si no lo documenta, entran como derivadas o de negocio, con
su fuente.

## LO QUE HAY HOY (hechos verificados el 2026-12-04)

- **El enlace**:
  - `https://developers.facebook.com/docs` se lee con un fetcher simple (HTTP 200, HTML). Lista Marketing API, Graph
    API, Conversions API, Instagram Platform, Instagram Messaging, WhatsApp Business Platform, Messenger Platform,
    Pages API, Threads API, Meta Pixel, App Events, Webhooks, App Ads, Catalog, Audience Network y otras.
  - Muchas páginas ya viven bajo `/documentation/...`, y hay variantes `.md`. Por ejemplo,
    `/docs/marketing-api/insights` sirve markdown legible.
  - Hay un índice de solo enlaces en `/documentation/ads-commerce/llms.txt` (unos 107 mil caracteres).
  - **La referencia de campos de Insights es un cascarón JS**:
    `/documentation/ads-commerce/marketing-api/reference/adgroup/insights` devuelve 69 caracteres sin un solo campo.
    Hace falta navegador (Playwright).
  - `/docs/marketing-api/reference/adgroup/insights/` da **404**: no la uses.
  - Las ventanas de atribución no tienen página propia en el índice; lo más cercano es `tracking-specs`.
- **Lo que ya calcula el repo, cada pieza por su cuenta**:
  - `tools/pymes-marketing/src/pulso/anuncios.ts` lee la exportación del Administrador de anuncios:
    - costo por resultado `gasto / resultados` en `:124-125`;
    - frecuencia agregada con `Math.max` entre filas en `:122`. Que eso sea o no la regla de Meta lo decide el
      glosario, no este spec;
    - el umbral de frecuencia 3 en `:98`.
  - `tools/ventas-whatsapp/src/atribucion/tablero.ts`:
    - ROAS por fila `ingresos / gasto`, redondeado a 2 decimales, en `:98`;
    - costo por venta en `:99`;
    - ROAS total como razón de sumas en `:113`.
  - `tools/ventas-whatsapp/src/meta/tarifas.ts` ya trae **el patrón a reutilizar**: una tarjeta de datos con fuente,
    fecha y bandera de verificación, verificada el 2026-09-30 contra las páginas de precios de WhatsApp. Lo que no
    está en la página de Meta va marcado como no verificado.
- **La capa del Estudio**:
  - `tools/estudio-dashboards` saca toda cifra de una capa semántica MetricFlow, por nombre de métrica, con
    definición, dueño y SQL compilado. Ejemplo de formato:
    `tools/estudio-dashboards/laboratorio/golfo_norte/models/semantic/sem_metricas.yml`.
  - `describir_metrica` y la instrucción «explicar» devuelven la definición de la capa, y el CLI no necesita LLM sin
    el subcomando `agente`.
  - `segundo-catalogo.mjs` ya demostró que el núcleo consulta otra capa (la de soporte-sap) sin cambiar una línea.
  - **golfo_norte y el set de referencia congelado (`evaluacion/set-referencia.sha256`) no se tocan.**
- **El laboratorio**: hay páginas en `/laboratorio-estudio-dashboards`, `/laboratorio-pymes` y
  `/laboratorio-ventas-whatsapp`.
- **Gates**:
  - `npm run prueba:tools` corre `tools/*/pruebas/*.ts`, y `verifica:gates` tumba una prueba que ningún gate alcance.
  - `verifica:generados` exige que todo artefacto con banner ALTO esté registrado en la clave `generados` de
    `.claude/gates.json`, y **ese registro es un CDC del padrón**.
- **Puerta de herramienta**: `docs/CREAR-UNA-HERRAMIENTA.md`. Aquí hay reúso real: tres consumidores en el repo y dos
  fórmulas ya duplicadas. Publicar en npm es gate humano.

## LIBERTAD TÉCNICA

Tú decides lo siguiente:

- la forma del glosario (datos más funciones tipadas, esquema, nombres);
- dónde vive (tiene que poder importarse desde `tools/`);
- cómo se genera la capa MetricFlow y cómo se conecta al Estudio;
- cómo se reparte el trabajo entre subagentes.

Toda tecnología o forma que aparezca aquí es una sugerencia descartable, salvo RESTRICCIONES REALES. El patrón de la
tarjeta de `tarifas.ts` y el formato de `sem_metricas.yml` son precedentes de la casa, no obligaciones. Optimiza por
el mejor glosario posible, no por el camino más corto.

## INVESTIGA ANTES DE CONSTRUIR

1. Recorre el enlace entero: el índice de `/docs`, `llms.txt` y las variantes `.md`. Donde la página sea un cascarón
   JS, ábrela con Playwright. Las definiciones de Insights viven en la referencia de campos y en la página de
   breakdowns.
2. Fuente secundaria oficial: el Centro de ayuda para empresas de Meta. Úsala solo donde la referencia no defina, y
   márcala como tal.
3. Antes de diseñar, estudia 2 o 3 referencias de primer nivel de capas de métricas y glosarios de performance:
   - cómo modelan razones y métricas no aditivas MetricFlow y dbt;
   - cómo documentan las métricas las herramientas serias de análisis de anuncios;
   - cómo trata Meta las métricas estimadas y las que tienen umbral de privacidad.
4. Reafirma el objetivo en una línea antes de cada edición grande.

## QUÉ LLEVA CADA ENTRADA (el mínimo; súbelo si encuentras algo mejor)

| Campo | Para qué |
|---|---|
| campo de Meta, API y nivel | `ctr`, `purchase_roas`… de qué endpoint y en qué nivel existe |
| nombre en español | como lo diría quien dirige |
| definición citada | texto de Meta, URL y fecha de consulta |
| fórmula | ejecutable, con unidad |
| clase | `meta` · `centro-de-ayuda` · `derivada` (con la derivación) · `negocio` (con su fuente) · `no-verificada` |
| agregación | aditiva · razón de sumas · no aditiva deduplicada (solo la da Meta en ese nivel) · estimada o modelada |
| dependencias | ventana de atribución, tipo de acción, desglose, umbral de privacidad |
| vigencia | versión de la Graph API, deprecada o en retiro, reemplazo y fecha |
| trampas | el error típico al usarla (promediar CTR, sumar alcance…) |

## GRAFO DEL SISTEMA

Topología completa en `docs/goals/glosario-meta-grafo.json`: nodos = artefactos, aristas = transformaciones tipadas,
lazos = comparadores con referencia. Hoy existen 3 nodos: el enlace, el Centro de ayuda y las piezas. Los otros 13 son
la agenda. Un lazo pasa a verde **solo** con su prueba y su contraprueba en rojo. Al cerrar uno, actualiza su
`estado` en el JSON. Si cierras algo y el mapa no cambió, no cerraste nada.

| Lazo | Sobre | Referencia |
|---|---|---|
| L1 el enlace entero | mapa-fuentes | toda sección de `/docs` que publica métricas: cubierta o descartada con motivo |
| L2 cita o no entra | glosario | URL de Meta, fecha y cita; si no, `derivada` o `no-verificada`; nunca atribuir a Meta lo que no dice |
| L3 fusión sin pérdidas | glosario | entradas + descartes con motivo = fichas + fórmulas del uso actual |
| L4 vigencia | glosario | versión y fecha por entrada; lo deprecado con su reemplazo |
| L5 sin red real | glosario | pruebas sin red; nada llama a `graph.facebook.com` ni usa token |
| L6 anti auto-sello | revisión ciega | cada discrepancia resuelta con cita o la entrada baja a `no-verificada` |
| L7 agregar bien | casos dorados | alcance no se suma; razón de sumas; null ≠ 0; no mezclar tipos ni ventanas; ÷0 = null |
| L8 la capa cuadra | capa-meta | `mf validate-configs` verde; MetricFlow = conteo directo; golfo_norte y el set congelado intactos |
| L9 una sola fuente | consumidores | nadie calcula en línea ROAS, CTR, CPC, CPM, costo por resultado ni frecuencia |
| L10 sin cambio silencioso | consumidores | suites en verde; todo veredicto o cifra que cambie, listado con su porqué |
| L11 generado = fuente | glosario legible | regenerar no cambia nada; el Estudio explica con la definición del glosario |

**El revisor ciego usa un modelo distinto al de los extractores** y no ve sus notas: solo el glosario y las URLs.

## PLAN DE ORQUESTACIÓN (compilado con `grafo2plan.py`, no se improvisa)

5 fases, 3 con paralelismo. Dentro de una fase, los grupos que escriben artefactos distintos corren en paralelo. Los
gates de cada fase se corren antes de pasar a la siguiente.

- **Fase 1 · en paralelo.**
  - mapa-fuentes (agente: índice, `llms.txt`, `.md`; cómo se lee cada página);
  - uso-actual (script: cada fórmula del repo con `archivo:línea`).
  - Gate: **L1**.
- **Fase 2 · en paralelo, un subagente por área.**
  - fichas-anuncios (con Playwright para la referencia de campos), fichas-orgánico, fichas-mensajería (parte de la
    tarjeta de `tarifas.ts`) y fichas-medición;
  - el Centro de ayuda completa anuncios y orgánico, marcado como tal.
  - ⚠ CONVERGENCIA en anuncios y orgánico: dos fuentes al mismo artefacto, con merge explícito.
- **Fase 3 · el glosario.**
  - Fusiona las cuatro fichas y el uso actual. Esta es la CONVERGENCIA principal: un merge que tira una ficha en
    silencio es EL fallo de este grafo.
  - Gates: **L2, L3, L4, L5**.
- **Fase 4 · en paralelo.**
  - revisión-ciega (otro modelo);
  - casos-dorados (esperados calculados sin el código del glosario);
  - capa-meta (script: MetricFlow desde los datos, sobre datos sintéticos);
  - consumidores (pymes-marketing y ventas-whatsapp importan);
  - glosario-legible (script, más el Estudio explicando).
  - Gates: **L6 a L11**.
- **Fase 5 · el reporte.** Converge lo anterior:
  - discrepancias y su resolución;
  - trampas y resultado;
  - MetricFlow contra el conteo directo;
  - cambios de veredicto;
  - capturas.

## DEFINICIÓN DE HECHO (evidencia visible en la conversación)

El evaluador solo ve la conversación: pega cada salida.

1. `taskset -c 0-3 npm run validate` en verde en el worktree, **después del commit** (antes, `npm ci` real en el
   worktree).
2. La tabla del glosario con las entradas por área y por clase (`meta`, `centro-de-ayuda`, `derivada`, `negocio`,
   `no-verificada`), más la tabla de cobertura de L1 sección por sección.
3. Los 11 lazos en verde, cada uno con la salida de su contraprueba en rojo.
4. La revisión ciega: cuántas discrepancias encontró, cada una con su resolución, y el modelo que usó.
5. Los casos dorados con cada trampa plantada y su resultado.
6. El CLI del Estudio sobre la capa de Meta, sin agente:
   - `describir_metrica` de CPM y de ROAS de compra, con fórmula, clase y URL de Meta;
   - `consultar_metricas` cuyas cifras igualan el conteo directo.
7. Capturas de Playwright del Estudio en el laboratorio:
   - una métrica de Meta con su definición y su fuente;
   - un desglose por campaña sobre la capa sintética.
8. Consumidores:
   - la búsqueda que demuestra que no quedan fórmulas en línea;
   - sus suites en verde;
   - la lista de cifras o veredictos que cambiaron, con su porqué.
9. El reporte en `docs/goals/glosario-meta-reporte.md`:
   - decisiones (forma, ubicación, por qué);
   - las formas en que esto podría estar mal o incompleto, resueltas o declaradas;
   - las propuestas de CDC sin firmar;
   - el grafo con sus estados actualizados.

## COMANDO DE VALIDACIÓN

En el worktree, tras cada cambio grande:

```
npm --prefix tools/<glosario> run prueba && npm --prefix tools/pymes-marketing run prueba && npm --prefix tools/ventas-whatsapp run prueba && npm --prefix tools/estudio-dashboards run prueba
```

`<glosario>` es donde decidas ubicarlo; declara el comando exacto en tu primer checkpoint. Al cerrar cada fase:
`taskset -c 0-3 npm run typecheck && npm run lint && taskset -c 0-3 npm run prueba:tools`, más el chequeo de
MetricFlow de la capa de Meta (`mf validate-configs`). Pega la salida.

## RESTRICCIONES REALES

- **Dónde se trabaja.** En el worktree `.claude/worktrees/glosario-meta`, rama `glosario/meta-formulas` desde `main`.
  Otras sesiones escriben en la carpeta principal: ahí ni switch ni stash. En el primer commit, copia este spec y su
  grafo a la rama; el grafo se actualiza ahí. Sin push, sin PR y sin `npm publish`.
- **Sin cuenta ni token de Meta.** No hay llamadas a `graph.facebook.com`. Todo sale de la documentación pública y
  de datos sintéticos.
- **De dónde sale una fórmula.** Una fórmula solo se atribuye a Meta si una página de Meta la dice. Un blog o un
  proveedor jamás es fuente de una definición de Meta: a lo sumo, contexto marcado `no-verificada`, como hace
  `tarifas.ts`. No se inventa una fórmula para llenar un hueco: se declara.
- **Lo que es CDC (C1).** No se tocan `.claude/gates.json` (incluido su registro `generados`), `settings.json`,
  skills, `routing-modelos.json` ni `AGENTS.md`. Si algo lo pide, se redacta la propuesta de CDC **fuera del
  registro** (junto a este spec), nunca «pendiente» dentro de la bitácora. Ojo: un archivo generado con banner ALTO y
  sin registrar tumba `verifica:generados`. Resuélvelo sin tocar el padrón o déjalo como propuesta.
- **El Estudio.** El núcleo de estudio-dashboards no cambia para leer la capa de Meta. golfo_norte, su catálogo y el
  set congelado de 100 preguntas quedan intactos.
- **Los consumidores.** pymes-marketing y ventas-whatsapp no cambian de conducta en silencio. Lo que cambie se
  lista; nada se envía, cobra ni publica.
- **Las pruebas.** Toda prueba vigila por el camino de los consumidores y tiene su contraprueba (una prueba que
  importa lo que vigila se pone verde sola).
- **Gasto.** Sin APIs de pago fuera de la sesión.

## TRAMPAS CONOCIDAS (para no pagarlas dos veces)

- La URL de la referencia de campos que da `/docs/...` es 404. La buena está bajo `/documentation/...` y es JS.
- El alcance y la frecuencia no se recalculan sumando filas diarias: Meta los deduplica en el nivel que se pida.
- `validate` en worktree:
  - con `node_modules` enlazado, Turbopack falla: hace falta `npm ci` real;
  - con más núcleos, se queda sin memoria: `taskset -c 0-3`.
- Para vigilar el validate: `pgrep -f '^node scripts/corre-gates.mjs validate'`, anclado (sin anclar se encuentra a sí
  mismo).

## RED DE SEGURIDAD

Detente y reporta en cualquiera de estos casos:

- 3 rojos seguidos por la misma causa;
- 30 turnos sin un lazo nuevo en verde;
- la referencia de campos no se puede leer ni con Playwright. En ese caso, primero lo que se pueda desde el Centro de
  ayuda, marcado, y se declara el hueco;
- una decisión que es del laboratorio.

## POST-MORTEM (al terminar, converja o no)

Cada fricción, hueco o falla se mapea a un nodo, arista o lazo del grafo y se vuelve gate, regla o estado. Lo que
funcionó se declara intocable. Sin este paso el grafo se pudre.
