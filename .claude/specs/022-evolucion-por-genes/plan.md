# Plan 022 — Evolución por genes y cápsulas

> **Aprobado el 2026-12-26** por el laboratorio («si»). Cierra el cómo de [`spec.md`](./spec.md) (enmendada y aprobada
> el mismo día). Sale del análisis de cómo construir la 022 sobre el trío, que el laboratorio aceptó
> («de acuerdo con lo que propones»). Con esta aprobación, la cadena de eventos se copia y la deuda queda anotada
> («Riesgos»), y el laboratorio usa el mínimo de historia y el tope propuestos abajo.
>
> Se apoya en lo que ya existe y lo dice así: el **trío** (`tools/trio`, 143 de 143 el 2026-12-26), sin tocar su
> núcleo; el **Estudio** (`tools/estudio-dashboards` y `src/features/estudio-dashboards`) como primer dominio; el **grafo
> de soluciones** de la plataforma (`tools/plataforma/src/grafo/soluciones.ts`, migración 003) solo para contar entre
> clientes; el patrón de **cadena** de Soporte SAP (`tools/soporte-sap/src/cadena.ts`); y el **`copiaAprobada`** de
> autocobertura, que solo actúa con una aprobación vigente.

## La forma

```
 Estudio (golfo_norte): la persona corrige «lo que entendí» y elige el código de razón
            │  cápsula candidata: plan antes, plan después, código, autor seudónimo
            ▼                                                          Hermes (A2A, tarjeta firmada) ─┐
 ┌─ trío · departamento «evolucion» (un inquilino por cliente) ────────────────────────────────────────┤
 │ avanza (sin modelo): estrategia · recurrencia → persona · sin gene → no activable                  │
 │ Ejecutor: motor determinista → capsula.json                                                         │
 │ Supervisor (sin modelo, re-ejecuta): esquema · sin código · sin datos personales · precondiciones   │
 │   · radio (sobre el tope → laboratorio) · sin conflicto · benchmark del paquete · sombra del cliente │
 │ veredicto con el radio en su evidencia → el admin del cliente aprueba la huella                     │
 └──────────────────────────────────────────────┬──────────────────────────────────────────────────────┘
                                                ▼ solo con la aprobación vigente
 Activador ── libro de la capa del cliente: versión n+1, eventos encadenados, dos fechas
     │                     └─► el Estudio aplica las cápsulas activas al plan, después del modelo
     ▼ solo (cliente, clave, verificada)
 Grafo de soluciones de la plataforma: cuenta clientes por clave ── 3 o más ─► trío del laboratorio,
 departamento «evolucion-paquete»: evidencias anonimizadas → gene propuesto → firma del laboratorio
```

**Corrección al análisis del 2026-12-26.** Ahí se propuso llevar el registro de evolución al grafo de soluciones. No
cabe entero: el grafo es central y RF-13 deja las cápsulas y sus eventos en la capa del cliente. El libro detallado vive
en la capa; al grafo solo llegan la clave y el «verificada», que es lo que RF-18 permite compartir.

## Dónde vive el código

**Dentro del Estudio, no en una herramienta nueva.** Hoy hay un solo consumidor, y `docs/CREAR-UNA-HERRAMIENTA.md` dice
«todavía no». Lo genérico (`src/evolucion/nucleo/`) no importa nada del Estudio: cuando llegue el segundo dominio,
extraerlo es mover la carpeta, no reescribirla. Entra como punto de entrada aparte, `./evolucion`, con `@tu-scope/trio`
de peer opcional; el núcleo del Estudio no lo importa.

| Pieza | Dónde | Qué hace | Cubre |
|---|---|---|---|
| Esquemas | `tools/estudio-dashboards/src/evolucion/nucleo/esquemas.ts` | Zod del gene, la cápsula y el evento; operaciones de una lista cerrada; ningún campo admite código | RF-1, RF-14, RF-20 |
| Clave | `…/nucleo/clave.ts` | SHA-256 de `gene@versión \| código \| entidad del paquete` | RF-19 |
| Libro de la capa | `…/nucleo/libro.ts` | Puerto `LibroCapa` y su versión en archivos para el laboratorio: eventos de solo agregar, encadenados, con `vigente_desde` y `registrado`; versión n de la capa | RF-2, RF-3, RF-13, RF-15, RF-16 |
| Estrategia y topes | `…/nucleo/estrategia.ts` | `balanced` por defecto y `harden`; tope del paquete y tope del admin, que solo puede bajarlo | RF-9, RF-10, RF-20 a RF-22 |
| Aplicar | `…/estudio/aplica.ts` | Aplica las cápsulas activas a un `Plan`, en orden fijo; la del cliente gana sobre el gene y el conflicto queda anotado; el resultado se vuelve a validar con `validaEntendi` | RF-15, caso límite |
| Radio | `…/estudio/radio.ts` | Métricas que cambia, tableros del cliente que las usan (su historial de versiones), alertas (procesos) y vueltas de su historia donde la señal dispara (filas) | RF-4 |
| Sombra | `…/estudio/sombra.ts` | Benchmark del paquete (set de referencia v3, 100 preguntas) y sombra sobre la historia del cliente | RF-6, RF-7 |
| Departamento | `…/trio/departamento.ts`, `motor.ts`, `chequeos.ts`, `laboratorio.ts` | El departamento `evolucion` del trío, su motor determinista, los chequeos del Supervisor y el trío en un proceso | RF-4 a RF-7, RF-9, RF-11, RF-23 |
| Activador | `…/trio/activa.ts` | Activa y revierte solo con la aprobación vigente | RF-15 a RF-17 |
| Reglas | `tools/estudio-dashboards/reglas/evolucion.json` | El juego de reglas del Supervisor (tabla abajo) | RF-5 a RF-7 |
| Genes | `tools/estudio-dashboards/genes/` | `sustituye-metrica.v1.json`, el primero; un verificador de pruebas los carga todos | RF-1 |
| Gancho del núcleo | `tools/estudio-dashboards/src/agente/agente.ts` | `ajustaPlan?` opcional en `ContextoAgente`, aplicado después de leer el plan del modelo y antes de validarlo. Sin él, el Estudio hace lo mismo que hoy | RF-15 |
| Historia | `…/nucleo/libro.ts` (otra serie del mismo almacén) | Cada vuelta del cliente: instrucción, plan, versión del prompt, fecha y si la persona la aplicó sin corregir | RF-6 |
| App | `src/features/estudio-dashboards` | Acción `corregir` con el selector de código de razón; `aprobar_capsula` y `revertir_capsula` del admin; el radio a la vista | RF-2, RF-4, RF-14 |
| Conteo entre clientes | `tools/plataforma/migraciones/011_capsulas_verificadas.sql`, `src/grafo/soluciones.ts` | Nodo `capsula_verificada` (cliente, clave, ok) y una función de solo conteos; la baja de un cliente lo saca de la cuenta | RF-8, RF-18 |

## Formatos

Gene (archivo del paquete, firmado por el laboratorio):

```json
{
  "id": "sustituye-metrica", "version": 1, "paquete": "estudio-laboratorio", "categoria": "reparacion",
  "senales": { "razon": ["metrica_equivocada"] },
  "parametros": { "termino": "texto ≤ 3 palabras que aparece en la instrucción", "de": "métrica del paquete", "a": "métrica del paquete" },
  "precondiciones": ["metricas_existen", "misma_unidad"],
  "pasos": [{ "op": "sustituye_metrica", "de": "$de", "a": "$a", "cuando_termino": "$termino" }],
  "limites": { "metricas": 1, "tableros": 5, "procesos": 3, "vueltas": 30 },
  "validaciones": ["valida_entendi", "benchmark_paquete", "sombra_cliente"]
}
```

- `op`, las precondiciones y las validaciones son **nombres** de algo que existe en el código, como los chequeos del
  trío: un nombre desconocido tumba la carga. `$x` solo toma un parámetro; no hay expresiones.
- La **entidad del paquete** de este gene es el par `de→a`. El término no entra en la clave: es vocabulario del cliente.

Cápsula (en la capa del cliente):

```json
{
  "id": "cap-…", "cliente": "golfo_norte", "gene": "sustituye-metrica@1", "razon": "metrica_equivocada",
  "entidad": "ventas_brutas→ventas_netas",
  "parametros": { "termino": "ventas", "de": "ventas_brutas", "a": "ventas_netas" },
  "evidencia": { "vuelta": "<huella de la vuelta>", "antes": ["ventas_brutas"], "despues": ["ventas_netas"] },
  "autor": "<seudónimo>", "vigente_desde": "…", "registrado": "…", "activable": true
}
```

Los **códigos de razón del Estudio** (RF-14): `metrica_equivocada`, `dimension_equivocada`, `filtro_equivocado`,
`periodo_equivocado`, `comparacion_equivocada` y `tipo_equivocado`. En esta iteración solo el primero tiene gene; los
demás quedan como cápsulas no activables (RF-23).

## El departamento `evolucion`

- **`avanza`, sin modelo.** Valida la candidata y lee la estrategia del cliente: en `harden` rechaza todo lo que no sea
  reparación (RF-9). Consulta el libro: si el mismo código vuelve sobre la misma entidad después de activar una
  cápsula que lo atendía, devuelve `pregunta` a una persona y no crea tarea (RF-11). Si ningún gene la cubre, la anota
  como no activable y devuelve `rechazo` con ese motivo (RF-23). Si no, crea una tarea. Un tope de candidatas por
  cliente y día frena una avalancha.
- **El motor es determinista**: llena el gene con los parámetros y escribe `capsula.json`, y nada más. Otro intento daría
  los mismos bytes, así que `intentos_max` es 1: un rechazo escala de una vez. Un motor con modelo pide prompt, CDC y
  clase de ruteo (C8), y queda fuera de esta iteración.
- **El Supervisor** recalcula todo desde el paquete en disco y la referencia que lee de su lado (el catálogo, el libro y
  la historia del cliente), nunca de lo que diga el Ejecutor:

| Regla | No se apaga | Qué comprueba | Si falla |
|---|---|---|---|
| `esquema` | sí | `capsula.json` valida; su gene existe y está firmado | rechazo |
| `solo_lo_suyo` | — | el workspace trae `capsula.json` y nada más | rechazo |
| `sin_codigo` | sí | ninguna cadena parece SQL ni código (`buscaSql` del Estudio); solo operaciones de la lista | rechazo |
| `sin_datos_personales` | sí | el término y la evidencia no tienen datos personales (detectores de `anonimiza`, que exporta Soporte SAP) | rechazo |
| `precondiciones` | — | las del gene, contra el catálogo del cliente | rechazo |
| `radio_impacto` | — | el radio, en la evidencia del veredicto (RF-4); sobre el tope del cliente | escala al laboratorio (RF-5) |
| `sin_conflicto` | — | ninguna cápsula activa corrige la misma entidad en sentido contrario | escala a una persona |
| `benchmark_paquete` | — | aplicada a las respuestas esperadas del set del paquete, no cambia ninguna | rechazo |
| `sombra_cliente` | — | en la historia del cliente, ninguna vuelta que la persona aplicó sin corregir cambia de resultado, y la vuelta corregida sale bien | rechazo; sin historia suficiente, escala con «espera historia» |

«Sin historia suficiente» escala en vez de rechazar porque la spec dice que la activación **espera**: una persona la
relanza cuando haya historia. El mínimo que se propone para el laboratorio: **20 vueltas** del cliente y al menos **una**
donde dispare la señal (duda abierta de la spec). El tope de radio que se propone para el paquete del laboratorio es
el del propio gene: 1 métrica, 5 tableros, 3 alertas y 30 vueltas (otra duda abierta).

## La activación

Va fuera del trío, porque en el trío aprobar no es activar. `activa` sigue el patrón de `copiaAprobada`:

1. Comprueba `vigencia(…) === 'vigente'`; si no, no hace nada y lo dice (RF-17).
2. Vuelve a leer `capsula.json` del volumen y la escribe en el libro de la capa como versión n+1, con el evento
   `activacion`, la huella y quien aprobó (RF-15).
3. Avisa al conteo entre clientes: `(cliente, clave, verificada)`, sin contenido (RF-18).

La acción `aprobar_capsula` del admin hace las dos cosas: el `aprueba` del trío con su huella y luego `activa`. Revertir
escribe la versión n+2 sin la cápsula y el evento `reversion` (RF-16). El Estudio lee las cápsulas activas de la versión
vigente en cada vuelta, por `ajustaPlan`.

## La regla de tres

- La función del grafo cuenta **clientes distintos** con su última `capsula_verificada` en `ok` para una clave, y no
  cuenta a los dados de baja ni las evidencias caducadas (casos límite). Igual que `ranking_soluciones`, devuelve
  conteos y no lista clientes.
- Con 3 o más, se abre una solicitud en el trío del **inquilino del laboratorio**, departamento `evolucion-paquete`. Su
  `avanza` pide a cada capa su evidencia **ya anonimizada en la capa** (puerto `EvidenciaAnonimizada`): el dato crudo
  no sale de ella. Si una capa no puede anonimizar, ese cliente no cuenta (C4 de la spec).
- El motor arma el gene propuesto. El Supervisor comprueba esquema, `sin_datos_personales` (que no se apaga), tres
  evidencias de clientes distintos y el benchmark del paquete. El laboratorio aprueba la huella, y el gene entra a
  `genes/` por PR solo con esa aprobación vigente.

## Hermes (RF-12)

Entra por el A2A del trío con la tarjeta firmada (RF-31 de la 031), como solicitud de `evolucion` con origen
`hermes:<vertical>`, y pasa las mismas reglas. Nada en este diseño escribe hacia Hermes: la prueba lo comprueba buscando
cualquier ruta hacia su HOME. Su autoaprendizaje está apagado, así que la prueba usa una vertical simulada.

## Dónde se comprueba

| RF | Cómo | Fase |
|---|---|---|
| RF-1, RF-14, RF-20 | Prueba de carga de todos los genes y siembras: código dentro, operación desconocida, código de razón libre, tercera estrategia | F1 |
| RF-2, RF-3, RF-13 | Corrección en golfo_norte → cápsula en su libro con dos fechas; cadena que se rompe al editar una fila; nada fuera de su directorio | F2 |
| RF-4, RF-5, RF-21, RF-22 | El radio en el veredicto; sobre el tope escala sin otro intento; el tope del admin que sube se rechaza | F2 |
| RF-6, RF-7, RF-17 | Cápsula buena pasa y se activa; cápsula que rompe el set se rechaza y la capa sigue igual; un byte cambiado tras aprobar no se activa | F2, F3 |
| RF-15, RF-16, H1 | Tras activar, la misma instrucción sale bien con el modelo simulado; revertir la devuelve a lo de antes | F3 |
| RF-9, RF-10, RF-11, RF-23 | `harden` no activa otra categoría; sin estrategia es `balanced`; el código repetido va a una persona; sin gene queda no activable | F4 |
| RF-8, RF-18, RF-19 | Tres clientes dummy → propuesta de gene con evidencias anonimizadas; la función solo da conteos; un cliente de baja no cuenta | F5 |
| RF-12 | Vertical simulada por A2A: mismas reglas, ninguna escritura hacia ella | F6 |

## Decisiones de diseño

| Decisión | Por qué |
|---|---|
| El núcleo del trío no se toca | «Un departamento es configuración»: la pregunta, el escalado con `escalar`, la huella y la referencia del Supervisor ya existen |
| Validar antes de aprobar | La persona aprueba algo medido; la activación comprueba la huella (nota de RF-6) |
| Activar fuera del trío | En el trío aprobar no es publicar; `copiaAprobada` ya resolvió este mismo hueco |
| Libro en la capa, conteo en el grafo | RF-13 y RF-18; corrige lo que el análisis decía |
| Motor sin modelo e `intentos_max` 1 | Determinismo (RNF) y sin CDC de prompt; reintentar lo determinista es gastar |
| Cápsulas después del modelo, nunca en el prompt | Meterlas al prompt sería cambiar un prompt (CDC) y perder el determinismo |
| Dentro del Estudio | La puerta de herramientas: un solo consumidor |
| Pruebas en `prueba:tools`, sin gate nuevo | `tools/*/pruebas/*.ts` ya corre en `validate`: el criterio «verificador dentro de `validate`» se cumple sin tocar `gates.json` |

## Modelo de amenazas (C3)

Todo corre en `127.0.0.1` con clientes sintéticos; exponer cualquier pieza es gate humano con su propio C3.

| Superficie | Amenaza | Mitigación |
|---|---|---|
| Acción `corregir` | Usar la cápsula para meter SQL o texto que llegue al modelo | Esquema estricto, operaciones cerradas, `sin_codigo` que no se apaga, término ≤ 3 palabras que debe aparecer en la instrucción, y la cápsula se aplica después del modelo |
| A2A desde Hermes | Un agente que propone en nombre de otro cliente o fuerza una activación | Tarjeta firmada; el inquilino sale de la credencial (RF-29 de la 031); mismas reglas; nadie que no sea persona aprueba |
| Conteo entre clientes | Saber qué corrigió otro cliente | Solo clave y conteo; la clave no lleva texto del cliente; la función no lista clientes |
| Cambio entre aprobar y activar | Activar otra cosa | Huella del trío y RF-17 |
| Quien aprueba | En el laboratorio es un nombre, no una identidad | No sale de loopback hasta cerrar la duda de la credencial (compartida con la 031) |
| Avalancha de correcciones | Llenar el libro o la cola del trío | Tope de candidatas por cliente y día en `avanza` |
| Ejecución en el Supervisor | Un runner `comando` | El juego de reglas usa solo `chequeo`: el Supervisor no lanza procesos |

Para un cliente real, el trío de evolución tiene que correr en la capa de ese cliente (su red o su región): el volumen
del Ejecutor guarda la cápsula mientras se juzga, y RF-13 no admite que viva en otro lado.

## Gobernanza

- **CDC, radio herramienta**: `reglas/evolucion.json` en F2 y `reglas/evolucion-paquete.json` en F5. Cambian lo que un
  Supervisor del trío aprueba, como el precedente de Growth NOVA del 2026-11-29. La propuesta va fuera de la bitácora y
  la firma la escribe el laboratorio.
- **Firma del laboratorio** sobre el primer gene, `sustituye-metrica@1`: es el primero del paquete y no subió por la regla
  de tres.
- **Sin cambios** en modelo, prompt, skill, ruteo ni `gates.json`.
- **La migración 011** de la plataforma se prueba en el PGlite del laboratorio; aplicarla en una base real va aparte.
- **Antes del primer cliente real**: AISIA de la historia del cliente, que guarda las instrucciones de quien dirige.

## Riesgos y lo que no está medido

- **La cadena se copia por tercera vez** (etiquetas, Soporte SAP y esta): es justo el umbral de la puerta de
  herramientas. Extraerla es otro PR; aquí se copia el patrón y se anota la deuda.
- **La historia de golfo_norte no existe todavía**: las mediciones guardan el plan solo de las respuestas incorrectas de
  desarrollo. F2 la crea con una corrida del set que guarda las 100 vueltas; con el modelo de voz costó US$0.044 la
  última vez (`medicion-voz-arreglos2-v3.json`) y con el capaz, US$0.614.
- **Los detectores de `anonimiza`** están afinados para tickets de SAP. Para términos de un tablero no están medidos:
  F2 suma un banco pequeño escrito antes de verlos.
- **No medido**: cuánto tarda la sombra sobre 100 vueltas ni cuánto suma el radio por vuelta.

## Lo que cambió al construir la fase 2 (2026-12-27)

Lo de arriba queda como se aprobó. Esto es lo que la construcción corrigió o precisó, y por qué.

- **La historia tiene 30 vueltas, no 100.** Solo entra la partición de desarrollo. La retenida (70) se mide a ciegas, y
  guardar sus planes la quemaba para medir el prompt. La corrida costó US$0.0130 (30/30 bien). El benchmark del paquete
  sí cubre las 100, porque lee las respuestas esperadas y no llama al modelo.
- **Lo que hace `sustituye_metrica`:**
  - No dispara si la persona nombró la métrica de origen, por su nombre o por su etiqueta. Sin esto, la cápsula de
    «ventas» rompía n071 («¿qué diferencia hay entre ventas brutas y ventas netas?»).
  - Cambia la métrica en lo entendido, en cada componente de las operaciones y en el título.
  - `corrige` rechaza antes, con un mensaje claro, la corrección que no cambiaría su propia vuelta.
- **El mínimo de historia**: 20 vueltas aplicadas sin corregir, más la vuelta corregida presente en la historia.
- **El trío va por ruta relativa** (`../../../../trio/dist`), como autocobertura. No va como peer opcional, porque en el
  monorepo nadie lo resuelve por nombre:
  - el departamento, el motor y los chequeos importan solo TIPOS;
  - lo único que lo carga en tiempo de ejecución es `src/evolucion/trio/laboratorio.ts`, que el índice no exporta;
  - el `build` del Estudio construye primero el trío.
- **El detector de datos personales se inyecta** (`detectorDePersonales` sobre `anonimiza`):
  - el Estudio no depende de Soporte SAP en tiempo de ejecución: lo cablean la app y las pruebas;
  - no se escanea el texto que es exactamente el nombre de una métrica del catálogo, porque nadie lo escribió;
  - sin detector, el gate no se ejecuta y el veredicto es rechazo.
- **Piezas que el plan no nombraba:**
  - `estudio/corrige.ts`: de la corrección a la cápsula, con el término sugerido de la instrucción.
  - `asienta`: lleva al libro el rechazo o la escalada del Supervisor, para que el libro no dependa de la memoria del
    trío.
  - `activas`: las cápsulas cuya última activación o reversión es una activación.
- **El libro**:
  - guarda en `<raiz>/<región>/<cliente>/evolucion/` dos series, eventos e historia;
  - borrar la última fila solo se nota contra un ancla de fuera; el ancla en producción queda para después.
- **El departamento** es el único que escribe la propuesta en el libro. Más allá de lo de arriba, una cápsula ya propuesta
  o pasada del tope diario (20 por cliente) se rechaza sin anotarse.
- **El lienzo**:
  - las vueltas pendientes viven en memoria, y un reinicio las olvida;
  - la capa vive fuera del repo, junto al almacén de versiones, y la primera vez se siembra con la historia del
    laboratorio;
  - el trío corre en el mismo proceso con su almacén en memoria.
- **Lo medido de la sombra**: sobre las 30 vueltas y las 100 preguntas, las dos suites nuevas corren en menos de medio
  segundo cada una (la del trío, 11 pruebas, en 0,37 s; la de la sombra, 8, en 0,23 s). Sobre una historia real queda
  sin medir.


## Lo que cambió al construir la fase 3 (2026-12-27)

Lo de arriba queda como se aprobó. Esto es lo que la construcción corrigió o precisó, y por qué.

- **El activador (`trio/activa.ts`) sigue a `copiaAprobada` y además vuelve a mirar.** Con la aprobación vigente, relee
  `capsula.json` del workspace, la revisa con su gene firmado y la compara con la propuesta del libro. Después
  comprueba que no esté activa ni revertida, que la estrategia del cliente admita su categoría y que no contradiga otra
  cápsula activa. Entre que el Supervisor juzga y la persona aprueba pueden pasar cosas: el cliente pasa a `harden`, o
  se activa otra cápsula.
- **Quien aprobó se lee de la traza del trío**, no de quien llama, y tiene que ser un seudónimo. La persona aprueba la
  cápsula que vio: si la tarea es de otra, no se aprueba. El libro asienta la aprobación como el evento `aprobacion`.
- **Una cápsula revertida no vuelve con la misma aprobación.** Su sombra se midió contra una historia que ya cambió:
  se propone otra vez.
- **La versión de la capa** es el número de activaciones y reversiones de su libro (`versionCapa`). Cualquier versión
  anterior se reconstruye con los eventos hasta ella; no hay otra copia.
- **Contradecirse tiene dos formas**: en sentido contrario (a→b y b→a) o desde la misma métrica hacia otra distinta
  (a→b y a→c). El chequeo `sin_conflicto`, firmado en la fase 2, solo mira la primera, y no se tocó. El activador y la
  capa miran las dos, así que una cápsula del segundo caso pasa al Supervisor y no se activa. Que el Supervisor vea
  también la segunda sería un CDC aparte.
- **El gancho `ajustaPlan`** recibe el plan del modelo ya leído con su esquema y devuelve el plan con una nota por
  ajuste. Si el plan ajustado no valida y el del modelo sí, queda el del modelo y la vuelta lo dice. **No se le devuelven
  al modelo errores que no son suyos**, así que no hay otra llamada. `Vuelta` gana `ajustes`.
- **`sustituye_metrica` cambia la etiqueta también en el resumen** del plan, y en todas sus apariciones del título. Así
  el texto que lee la persona dice lo mismo que el plan. El benchmark y la sombra comparan métricas, no textos, así que
  ningún veredicto del Supervisor cambia: las 11 pruebas del trío de la fase 2 siguen iguales.
- **Solo cambia la conducta lo firmado.** Una cápsula activa cuyo gene ya no está firmado en el paquete no se aplica, y
  la nota de la vuelta lo dice.
- **El gene del paquete** se representa como el gene con sus parámetros fijos (`GenePaquete`). Hoy no hay ninguno:
  dónde se declaran lo decide la regla de tres (fase 5). La capa los aplica primero y deja las cápsulas del cliente al
  final. Un gene que contradice una cápsula vigente no se le aplica a ese cliente. El conflicto se asienta en su libro
  al leer la capa, una vez por cápsula y gene.
- **La historia guarda el plan como lo vio la persona**, ya con la capa, y en el contexto de la vuelta van la versión de
  la capa y los ajustes. Riesgo anotado: después de revertir, las vueltas que se guardaron con la cápsula activa ya
  traen su efecto, y la sombra de una cápsula futura las lee así.
- **En el lienzo**:
  - la instrucción de golfo_norte pasa por la capa vigente y enseña lo que la capa ajustó;
  - si el Supervisor deja pasar la corrección, aparece «Aprobar y activar» con la huella;
  - la capa se ve con su versión, y cada cápsula activa con su «Revertir».
- **Quien aprueba y revierte en el lienzo es el seudónimo fijo `admin-laboratorio`.** El lienzo no autentica, y la
  credencial de quien aprueba sigue como duda abierta. El trío vive en memoria: tras un reinicio, una cápsula que pasó y
  no se aprobó hay que corregirla otra vez.
- **La huella del trío va sin prefijo**: son 64 hex a secas, no `sha256:…` como las de la evolución. La app exigía el
  prefijo y el navegador lo cazó. Ahora los formatos de la tarea y de la huella del trío viven en
  `RE_TAREA_TRIO` y `RE_HUELLA_TRIO`, la app los importa y una prueba los compara con lo que devuelve el trío.
- **El modelo de voz ya entiende «ventas» como ventas netas** (en el lienzo, el 2026-12-27). El ejemplo de las pruebas
  (brutas → netas) sigue valiendo con el modelo doble; en el navegador el ciclo se mostró con «lo vendido», que en
  golfo_norte quiere decir ventas brutas.
- **Lo medido:**
  - las 10 pruebas de la fase corren en 0,2 s, todo en proceso y sin modelo;
  - contrapruebas sobre el `dist`: 19 cerrojos quitados, uno por uno, y cada uno pone la suite en rojo. El de «no
    activable» no tiene contraprueba: es defensivo, porque el departamento rechaza esas cápsulas antes de crear una
    tarea;
  - en el lienzo, el ciclo entero costó 5 llamadas y US$0.00389.

## Después de la fase 3: `sin_conflicto` ve las dos formas (2026-12-27, CDC)

El laboratorio pidió que el Supervisor también vea la segunda forma de contradecirse («que el supervisor tambien las
vea»), así que lo de arriba sobre `sin_conflicto` queda superado:
- **`sin_conflicto` usa `contradiccion` de `estudio/capa.ts`**, la misma función del activador y de la capa. Escala a una
  persona en las dos formas: en sentido contrario (a→b y b→a) y desde la misma métrica hacia otra (a→b y a→c). La
  evidencia dice cuál de las dos.
- **`reglas/evolucion.json` pasa a la versión 2.** Solo cambian la versión y la descripción de `sin_conflicto`. Así la
  huella de las reglas cambia, y cada veredicto dice con qué reglas se juzgó. Va por CDC: el laboratorio lo firmó el
  2026-12-27, con capa A, y el borrador queda en `docs/goals/evolucion-sin-conflicto-cdc.md`.
- **Lo medido:**
  - con una cápsula activa, las dos formas escalan a una persona, y en sentido contrario `sin_conflicto` es lo único
    que falla;
  - el sentido contrario no tenía prueba hasta ahora;
  - contrapruebas: volver a la regla de la versión 1, quitar el chequeo o quitar la segunda forma ponen la suite en
    rojo.

## Lo que cambió al construir la fase 4 (2026-12-27)

Lo de arriba queda como se aprobó. Esto es lo que la construcción corrigió o precisó, y por qué.

- **La recurrencia ya no anota a la candidata.** En la fase 2, `avanza` anotaba la propuesta y después la escalada, así
  que la cápsula nueva quedaba en el libro aunque nunca llegara al trío. TAR-17 pide que no se cree otra. Ahora la
  recurrencia se mira antes de anotar nada:
  - la escalada va sobre la cápsula activa que no bastó;
  - la candidata queda citada en `datos.candidata`, sin entrar como cápsula;
  - la misma corrección no escala dos veces;
  - las recurrencias cuentan para el tope del día, como las propuestas.
- **Una estrategia que no es `balanced` ni `harden` se rechaza sin anotar (RF-20).** `estrategiaDe` lanzaba dentro de
  `avanza`, y el orquestador del trío no lo atrapa: la corrección se caía con un error. Ahora es un rechazo con su
  motivo.
- **De dónde sale la estrategia**: la declara el cliente en su capa, en `<capa>/estrategia.json` (`estrategiaDeclarada`).
  Sin archivo es `balanced` (RF-10), y un archivo ilegible devuelve su texto, que `estrategiaDe` rechaza: no se adivina.
  En el lienzo la leen el trío al proponer y el activador al activar. La capa enseña la estrategia cuando no es
  `balanced`. Cambiarla no tiene acción en el lienzo: el plan no la pide, y hoy el único gene es de reparación, así que
  `harden` no cambia nada con él.
- **La pregunta de la recurrencia llega al lienzo**: la corrección dice «Va a una persona, y no sale otra cápsula» con
  la pregunta. Responderla en el trío queda para después: hoy la persona actúa con «Revertir» sobre la cápsula que no
  bastó.
- **Lo medido:**
  - las 6 pruebas de la fase corren en proceso y sin modelo;
  - contrapruebas sobre el `dist`: 9 cerrojos quitados, uno por uno, y cada uno pone la suite en rojo;
  - en el lienzo, sin llave del modelo, la capa enseña `harden`, «inválida» y nada en `balanced` sin cápsulas;
  - la recurrencia y la corrección sin gene en el lienzo no se recorrieron: piden llamadas al modelo, y la fase no
    tuvo gasto autorizado.


## Lo que cambió al construir la fase 5 (2026-12-27)

Lo de arriba queda como se aprobó. Esto es lo que la construcción corrigió o precisó, y por qué.

- **El conteo va en el grafo de soluciones que ya existe**, sin tabla nueva. Cada capa avisa con un nodo
  `capsula_verificada` (cliente, clave, ok y caducidad), de solo agregar y en la misma cadena. La función
  `t25_priv.clientes_con_capsula` cuenta la última marca de cada tenant, sin los de baja ni las evidencias caducadas, y
  devuelve un número. Revertir avisa con `ok: false`, y vale la última marca.
- **Quién avisa: el activador.** `activa` y `revierte` llaman a un `avisa` inyectado con el cliente, la clave y si vale.
  Si el aviso falla, la activación ya quedó en el libro y el resultado lo dice.
- **La evidencia NO lleva la instrucción de la persona.** El plan decía «evidencias anonimizadas», y la primera versión
  llevaba la instrucción de la vuelta corregida pasada por `anonimiza`. Al medirlo, `anonimiza` (afinado para tickets
  de SAP) deja pasar datos sensibles: «ventas del paciente con diagnóstico de diabetes» sale como `entra`.
  - La instrucción es texto libre de un tercero, y el laboratorio no la necesita para juzgar una sustitución de
    métrica.
  - La evidencia queda en:
    - un seudónimo por clave, hecho con una sal secreta que solo tiene la capa, así que distingue clientes sin decir
      quiénes son, y quien tenga la lista de clientes no lo puede recalcular;
    - la clave, el gene, la razón y la entidad;
    - los parámetros, con los términos pasados por el anonimizador de la capa;
    - las métricas de antes y después;
    - desde cuándo está activa.
  - Sin anonimizador, sin sal (o con una de menos de 16 caracteres), o con un término en cuarentena, la capa no da nada
    y ese cliente no cuenta.
- **Qué es el «gene propuesto»**: una declaración del paquete, el gene con sus parámetros fijos (el `GenePaquete` de la
  fase 3), con una aplicación por juego de parámetros distinto. El término es vocabulario de cada cliente y la clave no
  lo lleva (RF-19). Si dos clientes dicen «ventas» y otro «lo vendido», salen dos aplicaciones.
- **El departamento** cuenta primero en el conteo central y después les pide la evidencia a las capas que el laboratorio
  conoce: el conteo solo da un número, así que no dice cuáles. Una evidencia por seudónimo; una capa caída, o una
  evidencia de otra clave, no cuentan.
- **El Supervisor** tiene seis reglas (`reglas/evolucion-paquete.json`): `esquema`, `solo_lo_suyo`, `sin_codigo`,
  `sin_datos_personales`, `tres_clientes` y `benchmark_paquete`. Son infirmables las tres de siempre. `esquema` vuelve a
  pedirles la evidencia a las capas y exige que la propuesta sea la que arman ahora, y `tres_clientes` vuelve a leer el
  conteo central.
- **Aprobar no es aplicar.** `guardaAprobada` sigue a `copiaAprobada`: con la aprobación vigente, escribe la declaración
  en `genes/paquete/` sin firma, para que entre por PR, con la huella del Supervisor como `sha256:`. Lleva cuántos
  clientes la verificaron, pero no sus evidencias, que se quedan en el workspace del trío para la revisión del
  laboratorio: al repo no entra nada de un cliente. Lo que falta:
  - `cargaGenes` no lee esa carpeta;
  - el lienzo todavía no aplica declaraciones del paquete;
  - la firma de cada declaración, y quién la escribe, quedan para cuando haya una.
- **La prueba de punta a punta vive en la plataforma** (`tools/plataforma/pruebas/evolucion-regla-de-tres.ts`). Usa el
  conteo real en PGlite, no un doble. La primera versión vivía en el Estudio e importaba el `dist` de la plataforma, pero
  la plataforma ya depende del `dist` del Estudio (sus contratos y el alta del laboratorio). `prepara-gate` rechazó el
  ciclo en el `validate`.
- **Lo medido:**
  - las 6 pruebas de la regla de tres y las 2 del conteo, en verde, las dos suites en la plataforma;
  - contrapruebas: 24 cerrojos del `dist` del Estudio y 3 de la migración, cada uno en rojo;
  - sin gasto de modelo.

## Lo que cambió al construir la fase 6 (2026-12-27)

Lo de arriba queda como se aprobó. Esto es lo que la construcción corrigió o precisó, y por qué.

- **La puerta es un servicio A2A propio de la evolución** (`trio/hermes.ts`), no el Orquestador del trío expuesto tal
  cual. Usa el servicio A2A del trío (SDK oficial pineado, Agent Card firmada) con un manejador delgado:
  - solo abre `pide`, y solo al departamento `evolucion`;
  - no deja responder la pregunta de una recurrencia, que RF-11 manda a una persona, ni aprobar ni decidir;
  - solo enseña las solicitudes que se abrieron por ella. Lo que propuso una persona en el mismo cliente no existe para
    la vertical.
- **«Origen `hermes:<vertical>`» es el autor `hermes-<vertical>`.** El autor de una cápsula es un seudónimo, y su patrón
  no admite `:`. La vertical no sale de la petición. Sale de la credencial firmada, cuyo servicio es
  `evolucion-hermes-<vertical>`: un token de otra vertical no abre la puerta. La puerta rechaza la cápsula que no lleve
  su autor, así que una vertical no propone en nombre de una persona, y el libro dice quién la propuso.
- **Mismas reglas, comprobado contra la app.** Cada cápsula de prueba sale igual por la puerta que por el camino de la
  app de la persona:
  - el mismo rechazo de entrada;
  - el mismo estado de la tarea y los mismos gates;
  - el mismo libro.

  Los casos son la buena, la que cita una vuelta que no está en la historia, la que va al revés, la que trae un nombre o
  código y la que no tiene gene. Para eso la puerta hace lo que hace la app: espera al Supervisor (milisegundos, sin
  modelo) y asienta en el libro lo que decidió.
- **Un tope por vertical, nuevo:** 2 candidatas por cliente y día, dentro de las 20 del cliente. Sin él, una vertical que
  propone sin parar agotaba el tope del cliente y dejaba sin corregir a sus personas. Cuentan sus propuestas y sus
  recurrencias escaladas.
- **«Ninguna escritura hacia la vertical» se busca de tres maneras.**
  - **Su casa:** la prueba corre con `HOME` y `HERMES_HOME` en un temporal con forma de `~/.hermes`, y al final esa
    casa está igual, archivo por archivo.
  - **La red:** este proceso no hace ninguna conexión de salida.
  - **El código:** ningún archivo de `dist/evolucion` nombra la casa de Hermes, y la puerta no importa `fs`, red ni
    procesos.

  Las contrapruebas incluyen una puerta que escribe en la casa de Hermes y una que avisa por la red, las dos escondidas
  del chequeo de texto, y cada una sale en rojo.
- **Lo que no se hizo:**
  - una vertical real: el autoaprendizaje de Hermes sigue apagado, y la prueba usa una simulada;
  - exponer la puerta fuera de `127.0.0.1`, que es gate humano con su C3 y su C4;
  - emitir credenciales de vertical fuera del laboratorio: la emisión es la misma duda abierta de quién emite la
    credencial de la persona.
- **Lo medido:**
  - las 5 pruebas de `pruebas/evolucion-hermes.ts`, en verde, y la suite del Estudio en 105 (104 en verde y 1 que se
    salta sin los CSV de `.datos/`);
  - contrapruebas: 10 cerrojos de la puerta quitados del `dist`, uno por uno, cada uno en rojo;
  - sin gasto de modelo y sin reglas nuevas del Supervisor, así que no lleva CDC.
