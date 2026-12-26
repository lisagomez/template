# Plan 037 — Growth NOVA de marca blanca, agent first

> Cierra el **CÓMO** de [`spec.md`](./spec.md). Es un plan **retroactivo**: describe `tools/growth-nova` tal como
> quedó al cerrar el goal (2026-11-29, #388), con las decisiones y su porqué tal como las cuentan el reporte
> (`docs/goals/growth-nova-reporte.md`, «Decisiones») y el mapa de piezas (`docs/goals/growth-nova-mapa.md`). Lo que
> se construyó después en la misma herramienta (análisis de anuncios, cerebro y conexión con Meta) tiene su CÓMO en los
> PRP-024, PRP-025 y PRP-026; aquí solo se dice dónde vive.

## Módulos

`tools/growth-nova` → `@tu-scope/growth-nova` 0.1.0, privado. Node 22.18 o posterior; `zod` 4.6.1; peers opcionales
`@a2a-js/sdk` 1.3.0 y `@electric-sql/pglite` 0.5.8, pineados.

| Subpath | Contenido | Cubre |
|---|---|---|
| `.` | Núcleo, sin React, Next ni Supabase: `expediente/` (el catálogo de campos, que es a la vez el esquema del expediente y el banco de preguntas), `inventario/`, `entrevista/` (un `Departamento` del trío), `casos-uso/`, `hechos/`, `bayes/`, `finanzas/`, `diagnostico/`, `estrategia/`, `terminos/` (el caso del Estratega), `escenarios/` (el pre-mortem), `eleccion/`, `supervisor/`, `operacion/` (ciclo, bitácora y cola HIL), `marca/`, `contrato.ts` y `cli.ts` | RF-1 a RF-72 |
| `./sinteticos` | La pyme sintética: fuentes, reuniones, el guion observable de la dueña y la verdad sellada (`verdad.ts`), con semilla fija | criterios de finalización |
| `./laboratorio` | `corrida()` de los dos inquilinos de punta a punta, la calibración, el mundo sintético, el agente A2A local, el recorrido y los casos-trampa | RNF de calibración, automatización y supervisor |
| `./a2a` | `manejadorGrowth` sobre `creaServicioA2A` del trío: las skills `entrevista`, `casos_de_uso`, `estrategia` y `siguiente_decision` | RF-67 a RF-70 |
| `./pglite` | El almacén del análisis de anuncios (PRP-024): fuera de esta spec | — |

En el núcleo viven además `anuncios/`, `creativos/`, `cerebro/` y `meta/`, de los PRP-024 a PRP-026. El contrato
(0.4.0 al 2026-12-25) suma sus skills y comandos a los de este plan; lo de este plan entró como contrato 0.1.0.

## Piezas que se importan, no se copian (lazo L1)

| Pieza | Qué se usa | Para |
|---|---|---|
| trío | el orquestador, su almacén, su servicio y su cliente A2A, el token y el motor del supervisor | la entrevista y la elección como tareas de varios turnos (RF-9 a RF-16, RF-50 a RF-53) y el supervisor (RF-55) |
| `tools/sala-a2a` | publicar, registrar la aprobación de un principal humano y `aprobado` por la huella exacta | la cola HIL (RF-60 a RF-63) |
| `tools/plataforma` | el tipo `Contrato` y sus generadores (skills, `tools/list`, ayuda y huella) | RF-67 y RF-68 |
| `tools/estratega-360` | `validaCaso`, `estrategiaEnEscenarios` y `registraEleccion`, desde su `dist` y sin tocarlo | RF-44 a RF-53 |
| `tools/crecimiento-demostrado` | Γ desde los CFDI, el plan del kernel, `verificaNarracion` y el generador con semilla | hechos (RF-26), finanzas (RF-33) y números ⊆ hechos (RF-39) |
| `tools/asesor-ventas` | el análisis de reuniones diarizadas, con su segmento citado | dolores y hechos de N y O |
| `tools/extractor-documental` (xml) | el lector de CFDI, inyectado | Γ de crecimiento |
| `tools/landing-nicho` | `esquemaMarca` y `cargaInquilinos`: la marca de cada inquilino y Turno 25 desde su corpus | RF-2 y RF-3 |
| analista de producto | su verificador, con un `repo` inyectado que sirve las fuentes del expediente | RF-21 a RF-24 |
| `tools/grafo-conocimiento` | `evaluaSeguro` sobre `mx-datos-personales-prospeccion`; lo no sembrado dice «sin regla» | los canales de outbound |
| contabilidad de tokens y trayectorias | el costo con `null` ≠ 0 y la traza de forma de cada corrida | RF-35 y RF-72 |
| `tools/oraculo-empresarial` | entra por un puerto inyectado: sin `dist`, importarlo arrastraría `.ts` y `node:sqlite` al núcleo | reglas de la casa con su cita |

## Decisiones de diseño (las que cuestan si se olvidan)

| Decisión | Por qué |
|---|---|
| La entrevista es un `Departamento` del trío, servida por su servicio A2A | `pide`/`responde` ya dejan la tarea esperando entrada y reciben la respuesta en la misma tarea; un servidor propio habría sido reimplementarlo |
| La Agent Card sale del contrato de la plataforma, pero la sirve el trío | el A2A de la plataforma solo enruta llamadas de una vuelta y no sostiene una tarea de varios turnos; registrar growth-nova en su registro lo anunciaría sin poder atenderlo. El alta quedó propuesta (duda abierta en la spec) |
| Un solo catálogo de campos es el esquema del expediente y el banco de preguntas | una pregunta solo existe para un campo, y así no puede preguntar lo que ya hay (RF-8 a RF-10). Orden de The Mom Test y de la entrevista de cambio: hechos del pasado primero, pre-mortem al final |
| La parte pública de la tarea viaja en `vistaPrevia`, con tope de tres repreguntas | la vista de solicitud del trío no expone `datos`, y un cliente A2A contestaba en bucle sin saber qué hueco le preguntaban (post-mortem del grafo) |
| El kernel es conjugado y cerrado (Beta-Binomial, Gamma-Poisson; cuantiles por bisección sobre las incompletas regularizadas), con Thompson por lotes y pérdida esperada con ε = 2 % del mejor | con 2 a 4 canales y decenas de eventos un MMM no se ajusta; las fórmulas cerradas son deterministas con semilla (Stucchio, Evan Miller, Russo et al.) |
| Calibración con 1,000 réplicas y con la contracción del posterior frente al prior | con 200, alguno de diez parámetros caería fuera por azar; y un código que muestrea del prior también «cubre» |
| El verificador del analista se usa tal cual, con un `repo` inyectado | sus códigos de portafolio (`E-ONEPAGER`, `E-VETO`, `E-PUNTUACION`, `E-BORRADOR`, `E-INFORME`) no aplican a un cliente y se filtran, dicho |
| Lo que el caso del Estratega no saca del expediente va en una lista de supuestos con su origen | política fiscal, figura, salida, horizonte y mercado no los da el cliente; la plantilla de la política es el caso `taller-cocinas` del Estratega, citado con su huella |
| La tarifa de un eslabón se normaliza como alternativa × 180 ÷ horas | el motor del Estratega lee la tarifa como un mes de tiempo completo; sin eso, el equilibrio de un aliado salía en 6.8 |
| El supervisor es el motor del trío con siete reglas de growth, y su referencia se recalcula desde el expediente | juzgar con los números del paquete sería creerle al ejecutor (RF-55) |
| El «quién» de un caso es el segmento | el nombre de la persona de la reunión viajaba a la estrategia (post-mortem del grafo) |
| Los nombres propios se quitan antes de buscar números en el texto | el narrador de crecimiento leía el «25» de «Turno 25» como cifra |
| El núcleo no importa `crecimiento-demostrado/dist/sinteticos` | trae su verdad plantada; lo caza el lazo L2 |
| La pyme sintética lleva 90 restaurantes en la distribuidora | con 24, la salida del revendedor no movía la elección y la falla plantada no se veía |
| La cadencia del contenido es la de una agencia de marketing (cinco días por semana) | con ella, el ciclo de la pyme tiene 103 pasos y 3 humanos por regla |

## Modelo de amenazas (C3)

Vive dentro de la AISIA firmada del goal, §2 bis (`.claude/gobernanza/AISIA-growth-nova.md`, 2026-11-29): activos (el
expediente de cada inquilino, la cola HIL y la llave efímera de los tokens del proceso), y por amenaza su control y la
prueba que lo demuestra (lazos L12, L14, L15 y L20, el tope de repreguntas). **Falta**, y es condición para salir de
loopback: un IdP real en lugar del secreto del proceso, tareas persistidas (hoy en memoria) y el alta en el registro
de la plataforma. El C3 del análisis de anuncios, de la conexión con Meta y del cerebro está en
`.claude/gobernanza/AISIA-growth-nova-anuncios.md`, §2 bis, §A.2 bis y §B.2 bis; su único «no» abierto es la regla
`deny` de la carpeta de los workspaces (DD-5), antes de la primera clínica.

## Pruebas

`npm --prefix tools/growth-nova run prueba` construye las herramientas de las que depende y corre `node --test
pruebas/*.ts`; también corre en `npm run prueba:tools`. Lo de esta spec está en `pruebas/estructura.ts` (L01 y L02),
`lazos-a.ts` (L03 a L13), `lazos-b.ts` (L14 a L26) y `bayes.ts` (el kernel contra valores cerrados). Cada lazo
exige su verde y una contraprueba en rojo. Al cerrar el goal eran 32 pruebas; el 2026-12-25 la suite entera da 242 de
242 en este worktree (`node --test pruebas/*.ts` con el `dist` construido ese día, 195 s con `taskset -c 0-3`).

## Evidencia

`node tools/growth-nova/evidencia/genera.ts <dir>` regenera `calibracion.json`, `contrato.json`, `eleccion.json`,
`entrevista.json`, `estrategias.json`, `hil.json`, `operacion.json`, `productos.json` y `supervisor.json` de
`docs/goals/growth-nova-evidencia/`.

## Producto

`productos/growth-nova.json` (estado `blueprint`; contrato pendiente de `/new-app`, con la AISIA del goal como su C3) y
el asiento `TPL-growth-nova` de `inventario/activos.json`, que vigilan `verifica:productos` y `verifica:inventario`.
