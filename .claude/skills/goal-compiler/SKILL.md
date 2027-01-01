---
name: goal-compiler
description: "Convierte una intencion vaga y ambiciosa en un prompt soberano para /goal: outcome claro, como libre, horizonte maximo, no un MVP; decide si la tarea es un loop o un grafo. Triggers: 'conviérteme esto en /goal', compila este prompt, hazme un prompt para goal, prompt soberano, eleva este prompt, 'quiero construir X pero no se como pedirlo', 'que el modelo decida', prompt ambicioso, ¿esto es loop o grafo?, compila un grafo, cuando usar grafos vs loops. NO: ejecutar/construir directamente (eso es /goal), guiones (youtube-os), imagenes (image-generation), skills (skill-creator)."
---

# Goal Compiler — De ambicion vaga a prompt soberano para `/goal`

> **La frase nucleo (no la olvides, es el alma de esta skill):**
> **"No reduzcas la ambicion para hacerla implementable. Aumenta la claridad para que el modelo pueda descubrir como implementarla."**

## ⛔ REGLA INNEGOCIABLE: el bloque `/goal` SIEMPRE < 4000 caracteres

El campo de condicion de `/goal` corta a **4000 caracteres** (`Goal condition is limited to 4000 characters`). La regla
la comprueba un script, no esta prosa:

    node .claude/skills/goal-compiler/scripts/mide-bloque.mjs docs/goals/<slug>-goal.txt

Sale en rojo por encima de 4000 y avisa por encima de 3000, el objetivo con margen. **Ningun bloque se entrega sin su
salida**, y la salida se le ensena al laboratorio. Si no cabe, el detalle se muda al `spec.md`: el bloque lleva puntero al
spec, outcome en una linea, DoF, restricciones y red de seguridad. Lo que se pega en `/goal` es el bloque, **nunca el
`spec.md`**.

## Por que existe esta skill

El cuello de botella de lo que se construye con IA dejo de ser el modelo. Ahora el cuello de botella somos nosotros cuando prompteamos. Cuando le decimos al modelo "usa three.js", "hazlo simple", "primero un MVP", "el componente va aqui", lo estamos **encadenando a nuestro propio techo de conocimiento** justo cuando el modelo probablemente sabe mas que nosotros sobre como resolverlo.

Anthropic lo dice explicito para los modelos nuevos (Fable 5): *describe el resultado, no los pasos*. Fable esta construido para trabajo ambicioso, largo y asincrono: planea por etapas, llama herramientas, lee resultados, y en effort alto **valida su propio output antes de devolverlo**. Skills y prompts viejos demasiado prescriptivos pueden **empeorar** el output porque le matan ese scoping natural.

Esta skill toma una idea ("un simulador de robots IA tipo SolidWorks", "el sistema solar interactivo", "anatomia humana 3D estilo Da Vinci con experimentacion simulada") y la **compila** en un prompt para `/goal` que protege la ambicion y le da al modelo libertad de ejecucion, sin perder lo unico que `/goal` necesita para funcionar: **una condicion de parada verificable**.

## La tension que TIENES que resolver (mecanica real de `/goal`)

`/goal` no es magia. Es un Stop hook de sesion: defines una condicion, el agente trabaja, y al final de cada turno **un evaluador separado** (modelo fresco, Haiku por default) decide si la condicion ya se cumplio. Si no, el agente sigue. Hasta el infinito si hace falta.

**El detalle que define todo el diseño del prompt:** el evaluador **solo juzga lo que el agente dejo visible en la conversacion. NO corre comandos, NO lee archivos, NO abre el navegador por su cuenta.** Cita oficial: *"write the condition as something Claude's own output can demonstrate."*

Entonces la ambicion y la condicion de parada tiran en direcciones opuestas, y el prompt compilado las separa en capas:

| Capa | Donde vive | Como se escribe |
|------|-----------|-----------------|
| **Ambicion** (el QUE, al horizonte) | Mision + libertad tecnica | Abierta, sin stack impuesto, "el mejor del mundo", sin MVP |
| **Verificacion** (la prueba de que existe) | Definicion de Hecho | Cerrada y demostrable EN EL TRANSCRIPT: build corriendo, Playwright con screenshots, reporte de decisiones |
| **Validacion continua** (la prueba DURANTE el loop) | Comando de validacion | UN comando shell exacto que el agente corre tras cada cambio grande y cuyo output surfea. Ver seccion siguiente |
| **Juicio** (la prueba de que esta BIEN, no solo de que existe) | RUBRICA del spec | 3-6 criterios que puntua un revisor con contexto limpio, no el agente que construyo. Ver «El juez no es el constructor» |

## COMANDO DE VALIDACION — parte obligatoria del contrato (fusion goal-loop, 8 jul 2026)

La DoF le da evidencia al **evaluador** al final. Pero el agente puede driftar 30 turnos antes de llegar ahi. El antidoto (adoptado del contrato de 5 partes del goal-loop de David Ondrej): **todo prompt compilado incluye UN comando de validacion** que el agente corre despues de cada cambio grande, no solo al final. Es el heartbeat del loop.

Como se compila SIN romper la soberania del stack:
- **Infra conocida** (restriccion real: "vive en arbrain/", "es un script en agent-server/"): da el comando EXACTO (`npm run build`, `npx tsx script.ts`, `pytest -q`). Un comando concreto NO es imponer stack: es imponer prueba.
- **Stack libre** (el modelo elige todo): no inventes el comando. El contrato ordena: *"En tu primer checkpoint DECLARA tu comando de validacion (build/test/lint en uno) y correlo tras cada cambio grande, surfeando el output."* El agente elige el comando; declararlo y correrlo es innegociable.

Regla: lo obligatorio es el **mecanismo** (un comando, corrido siempre, output visible), no el comando en si.

Si la condicion no es demostrable desde el transcript, `/goal` nunca cierra el loop (o cierra en falso). Por eso el prompt **obliga al agente a surfear evidencia**.

## El juez no es el constructor (RUBRICA + revisor)

El evaluador de `/goal` comprueba que la evidencia ESTA en la conversacion, no que el resultado este BIEN. Y «lista las
formas en que podria estar mal» lo contesta el mismo agente que construyo. Por eso todo spec lleva una **RUBRICA** y todo
bloque pide el veredicto de un revisor:

- **La RUBRICA la escribes tu al compilar**, no el ejecutor: de 3 a 6 criterios de calidad de ESTE outcome, cada uno
  puntuable por separado (cumple / no cumple / no concluyente). No es la lista de evidencias de la DoF: es lo que un
  experto del dominio miraria para decir si quedo bien. «No concluyente» no es un pase.
- **El revisor es un subagente nuevo, con contexto limpio**, que lee la RUBRICA y el artefacto real, no el resumen del
  ejecutor. Puntua criterio por criterio, y cada hallazgo trae el comando que lo prueba y su salida: lo que no se corrio
  no cuenta. **El goal cierra con todos los criterios en «cumple»**: uno en «no cumple» o «no concluyente» se arregla y
  se vuelve a revisar. Solo las notas fuera de la RUBRICA se pueden listar sin cerrar.
- **Su modelo sale de `.claude/routing-modelos.json`** (`revision-de-codigo`). Un revisor de otro proveedor mira distinto,
  pero eso es flujo de datos (C4): solo si el dato puede salir. Con datos de terceros, el mismo proveedor en contexto limpio.
  Sin ese archivo (la skill instalada en otro proyecto), el modelo de la sesion, en contexto limpio.

Medido el 2026-12-31: 4 de 5 bloques de goal ya pedian a mano un «revisor fresco» o una «revision ciega con otro
modelo», y en landing-nicho el Supervisor aprobo tres frases falsas que se cazaron leyendo, no con una prueba. La idea
viene de `arena` e `interrogate` de pstack (`cursor/plugins`, MIT).

## El proceso (fases 0 a 4)

### Fase 0 — La spec de la metodologia primero (constitucion, art. 2: «la spec manda»)

Un goal construye o cambia un sistema, y el QUE de ese sistema vive en `.claude/specs/`, no en el `spec.md` del
goal. Antes de la Fase 1, busca la spec del sistema (`ls .claude/specs/` y `grep -ril <sistema> .claude/specs/*/spec.md`):

- **Existe**: el goal la extiende. Lo que anade o cambia del QUE (requisitos EARS, impacto sobre terceros, fuera de
  alcance) entra en esa spec como enmienda con `/spec-generator`, aprobada por el laboratorio, antes de entregar el bloque.
- **No existe**: `/spec-generator` primero, con su entrevista y la pregunta del dano (C4); el goal despues.
- **No hay QUE que fijar** (una optimizacion que no quita ni cambia ninguna funcion, un kit para firmar): se declara
  «no aplica» con su motivo. Ante la duda, aplica.

El `spec.md` del goal lo declara en su cabecera, en UNA linea antes de la primera seccion:
`> **Spec**: `.claude/specs/NNN-<nombre>/`` o `> **Spec**: no aplica — <motivo>`. `npm run verifica:specs` rechaza
una spec de goal sin esa linea o que nombre una spec que no existe. El `spec.md` del goal lleva la ambicion, la libertad
tecnica y la DoF; el QUE lo cita de la spec y no lo re-litiga. Medido el 2026-12-25: de 28 specs de goal ninguna
declaraba la suya, y el servicio del grafo se construyo sin que la spec 004 se enterara.

### Fase 1 — Detecta la intencion profunda (no preguntes todavia)
Lee la idea y extrae, en silencio, lo que ya puedas inferir:
- **Dominio real** (simulacion fisica, motor 3D, juego, herramienta educativa, mundo virtual...).
- **Usuario final** y que "realidad debe existir" para el cuando termine.
- **Restricciones REALES** (debe correr en web para grabarlo en stream, debe vivir dentro de tal infra, debe ser una sola pagina) vs **restricciones FALSAS** (el stack, la libreria, "que sea simple"). Las falsas se tiran a la basura: son justo lo que limita al modelo.

### Fase 1.5 — DIAGNÓSTICO DE FORMA: ¿loop o grafo? (21 jul 2026 — LEER `references/loop-vs-grafo.md`)

Antes de compilar, decide la FORMA con las 4 preguntas de la guía (¿contextos especializados
separados? ¿fan-out/fan-in real? ¿flujo legible como diagrama? ¿objetivo/criterio cambia por nodo?):
**0-1 síes = LOOP** (el default de /goal, la mayoría de las tareas) · **2+ = GRAFO**. Veto final =
el test de colapso: *si puedes colapsar los nodos en el loop de un agente y no pierdes nada, es
loop.* No te gradúas de loops a grafos: COMPONES loops en grafos (cada nodo ES un loop).

- **LOOP** → compila normal (Fases 2-4). La regulación va igual: comando de validación + DoF.
- **GRAFO** → el `spec.md` gana la sección **`## GRAFO DEL SISTEMA`** (nodos = ARTEFACTOS, aristas
  = transformaciones tipadas script/agente/manual con contratos, lazos = comparadores con
  sensor/referencia; topología ANTES que dinámica), y **el plan de orquestación se COMPILA, no se
  improvisa**: `python3 scripts/grafo2plan.py GRAFO.json -o plan.md` deriva fases por orden
  topológico, paralelismo (artefactos disjuntos), convergencias y gates por fase — el plan entra
  al spec. El grafo vive junto al goal, en `docs/goals/<slug>-grafo.json`. Caso de estudio, anti-patrones y
  EL CICLO DE CIERRE (el trabajo del graph engineer): la reference. ⛔ Sobre-grafear tareas
  simples = teatro de complejidad; ante la duda, loop.

### Fase 2 — Pregunta solo lo que BLOQUEA el outcome (2-4 max)
No hagas un cuestionario. Pregunta unicamente lo que cambia el resultado y que no puedas inferir. Buenos ejemplos de pregunta que si mueve la aguja: "¿esto lo vas a mostrar en pantalla (web) o corre local?", "¿quien lo usa, tu o un usuario final?", "¿hay alguna restriccion real de infra/plataforma o el modelo elige todo?". Si no hay nada que de verdad bloquee, **no preguntes, compila**.

**Como preguntar las pocas que sobrevivan (mecanica de grilling / Matt Pocock, 22 jul 2026):**
- **HECHOS vs DECISIONES.** Un HECHO se descubre explorando el entorno (archivos, codigo, BD, herramientas): buscalo TU, no lo preguntes. Solo las DECISIONES —lo que vive en la cabeza del laboratorio y el modelo no puede inferir— se le ponen a el.
- **Credenciales y saldo son HECHOS** (post-mortem del goal del SGI, 2026-10-01: el goal se paró dos veces, primero sin llave y luego sin saldo). Toda llave de la que dependa la DEFINICION DE HECHO se comprueba ANTES de entregar el bloque, sin imprimirla (presente/ausente, largo). Si el goal gasta en un proveedor, tambien el saldo de la cuenta y el tope propio de la llave (OpenRouter: `GET /api/v1/key`, `limit_remaining`, y `GET /api/v1/credits`), contra la estimacion de gasto del spec. Si falta la llave o el saldo no cubre, se dice antes de lanzar: se consigue, o lo que depende de ella sale del HECHO a una fase aparte.
- **Una a la vez.** Si necesitas 2-4, hazlas de una en una esperando respuesta; varias juntas desconciertan y bajan la calidad de cada respuesta.
- **Con respuesta recomendada.** Para CADA pregunta propon tu default marcado, para que el laboratorio confirme o corrija en vez de responder en frio. Rellenas el hueco, no solo lo señalas.

Regla de oro: ante la duda entre preguntar un detalle tecnico o dejarlo abierto, **dejalo abierto**. El detalle tecnico es justo lo que el modelo resuelve mejor que tu.

### Fase 3 — Expande el horizonte
Reescribe el outcome a su version world-class. No "un visor de anatomia", sino "un atlas anatomico 3D interactivo nivel referencia mundial, con sistemas seleccionables, cortes, capas, y experimentacion simulada". Sube el techo a proposito. Es mas barato pedir el horizonte y aterrizar, que pedir poco y quedarse corto.

### Fase 4 — Compila (bloque `/goal` corto + `spec.md`)
Genera DOS archivos. El **`spec.md`**, en `docs/goals/<slug>.md`, lleva toda la ambicion, el detalle y la RUBRICA (sin
limite), con la linea `**Spec**:` de la Fase 0 en su cabecera. El **bloque `/goal`**, en `docs/goals/<slug>-goal.txt`,
referencia el spec por ruta absoluta y solo carga lo que el evaluador necesita ver. Antes de entregarlo, `mide-bloque.mjs`
sobre el `-goal.txt` (la regla de arriba) y pega su salida. Devuelve el bloque en un bloque de codigo para copiarlo limpio.
No ejecutes el build (a menos que el laboratorio lo pida): esta skill **produce el prompt y el spec**, no construye la app.

## Plantilla A — el `spec.md` (en disco, SIN limite)

Aqui va toda la ambicion. Va en `docs/goals/<slug>.md`: ahi lo busca `verifica:specs`, y fuera de esa carpeta ningun gate
lo lee.

````markdown
# [Nombre] — Spec

> **Spec**: `.claude/specs/NNN-<nombre>/` [la spec de la metodologia que gobierna el QUE (Fase 0); o «no aplica — <motivo>»]

## MISION
[El outcome al horizonte maximo, como la REALIDAD que debe existir cuando termines.
Ambicioso, world-class, no un MVP. El que, no el como. Detalla features sin miedo.]

## LIBERTAD TECNICA
Tu eliges arquitectura, stack, librerias, motores y estrategia: probablemente sabes
mejor que yo que conviene. Cualquier tecnologia que aparezca aqui es sugerencia
descartable, NO requisito, salvo la seccion RESTRICCIONES. Optimiza por el mejor
resultado posible, no por el camino mas corto.

## INVESTIGA ANTES DE CONSTRUIR
Investiga 2-3 referencias world-class de [dominio] y decide el enfoque tecnico a partir
de eso. [Datos reales si aplica.] Reafirma el objetivo en una linea antes de cada
edicion grande para no driftar.

## DEFINICION DE HECHO (evidencia visible en la conversacion)
[La version expandida y detallada de la DoF: cada flujo interactivo del dominio.]

## RUBRICA (la usa el revisor; no es la lista de evidencias)
[De 3 a 6 criterios de calidad de ESTE outcome, cada uno puntuable por separado: cumple /
no cumple / no concluyente. Lo que un experto del dominio miraria para decir si quedo bien.]

## COMANDO DE VALIDACION
[Infra conocida: el comando exacto, ej. `npm run build && npm test`. Stack libre:
"Declara tu comando de validacion en el primer checkpoint (build/test/lint en uno)."
Siempre: correlo tras cada cambio grande y surfea el output en la conversacion.]

## RESTRICCIONES REALES
[Solo lo no negociable. Si no hay, "ninguna, libertad total".]
````

## Plantilla B — el bloque `/goal` (lo que se pega; objetivo 3000, limite 4000)

ALWAYS conserva esta forma; ata la parada a evidencia que el evaluador pueda VER:

````
/goal Construye lo descrito en el spec completo: [PATH ABSOLUTO al spec.md]. Leelo
ENTERO antes de empezar y reafirma el objetivo en una linea antes de cada edicion grande.
Outcome: [una linea del que, al horizonte].
Libertad tecnica total: tu eliges stack, arquitectura y librerias; las tecnologias del
spec son sugerencias descartables salvo su seccion RESTRICCIONES. Investiga 2-3
referencias world-class antes de codear.
VALIDA: [comando exacto si la infra es conocida | "declara tu comando de validacion en el
primer checkpoint"] — correlo tras cada cambio grande y surfea su output.
HECHO cuando (el evaluador solo ve esta conversacion, no corre comandos: surfea evidencia):
- la app corre, sin errores de consola
- el ultimo output del comando de validacion pegado, en verde
- con Playwright abres la pagina y pegas screenshots de: [flujo 1]; [flujo 2]; [flujo 3
  con antes/despues que demuestre movimiento/interaccion]
- reporte de decisiones (que stack elegiste y por que)
- veredicto de un revisor con contexto limpio (modelo de routing-modelos.json): la
  RUBRICA del spec criterio por criterio, cada hallazgo con su comando y su salida, y
  todos los criterios en «cumple» (las notas fuera de la RUBRICA, listadas)
O BIEN, BLOQUEADO: si falta algo que solo da una persona (llave, saldo, firma, copia
licenciada) o salta la RED DE SEGURIDAD, detente y pega la causa, su evidencia, quien
lo destraba y el estado del grafo: eso tambien cierra el goal.
RESTRICCIONES: [app web que corre con un comando; sin APIs de pago; lo que no se toca].
RED DE SEGURIDAD: 3 rojos seguidos por la misma causa, [N] turnos sin un criterio o lazo
nuevo en verde, o una decision que solo toma el laboratorio: cierra como BLOQUEADO. Al
segundo arreglo que cae por la misma causa, escribe la premisa que comparten y pruebala
antes del tercero.
````

> **Por que el BLOQUEADO va dentro de HECHO** (post-mortem del goal del SGI, 2026-10-01): sin llave, la
> condicion no podia cumplirse y el evaluador relanzo cientos de turnos vacios. La RED DE SEGURIDAD le pide al
> agente que pare, pero quien decide si el goal termino es el evaluador, y solo acepta lo que la condicion dice: por
> eso sus paradas tambien son BLOQUEADO (2026-12-31; ninguno de los cinco bloques reales les daba salida).

> **Por que la red para por causa y no por turnos** (2026-12-31): un tope de turnos para igual al que avanza despacio que
> al que da vueltas, y los bloques reales ya paraban por «3 rojos seguidos por la misma causa». La ultima frase es
> «Atacar la premisa» (`turno25-mode`): en el centro de mando un umbral paso por 200, 150 y 120 ms, y el de 150 venia de
> una medicion con el microfono cerrado. Lo que fallaba era la premisa, no el arreglo.

> ⛔ **NO metas "Corre con /effort max y Auto mode" (ni similares) DENTRO del bloque `/goal` (Daniel, 4 jul).**
> El effort y el Auto mode los fija el laboratorio DESDE FUERA al lanzar; ponerlo en el prompt es redundante y gasta
> caracteres del limite. El bloque solo lleva outcome + DoF + restricciones + red de seguridad.

### Dos notas operativas que van junto al artefacto (fuera del bloque)
- **Effort es un dial por tarea (lo fija el usuario al lanzar, NO va en el prompt).** Para builds ambiciosos: `xhigh`, y `max` cuando quieras que Fable se autovalide a fondo. No lo dejes en bajo para algo grande.
- **`/goal` da profundidad secuencial.** Si lo que quieres es amplitud masiva (decenas de variantes/exploraciones en paralelo), eso es territorio de `/workflows` o subagentes, no de `/goal`. Ver `references/goal-mechanics.md`.

## Ejemplos de compilacion (mini)

**Entrada:** "quiero un simulador estilo SolidWorks pero para robots de IA avanzados, quiza con three.js?"
**Lo que hace la skill:** detecta dominio = simulacion 3D de robotica; marca "three.js" como restriccion FALSA (sugerencia descartable); pregunta solo si corre en web para mostrarlo; expande a "entorno de diseño y simulacion 3D de robots con cinematica, fisica e IA de comportamiento, nivel herramienta profesional"; compila con DoF = Playwright navegando el viewport, manipulando un robot, corriendo una simulacion, screenshots pegados.

**Entrada:** "una app para estudiar anatomia humana en 3D, estilo Da Vinci pero con experimentacion simulada"
**Lo que hace la skill:** dominio = atlas anatomico 3D interactivo; sin stack impuesto; expande a sistemas seleccionables + capas + cortes + experimentos simulados; DoF = navegacion real por sistemas con screenshots + un experimento simulado funcionando + reporte de decisiones.

## Anti-patrones (NO hagas esto)
- **Devolver un prompt mas largo y prescriptivo.** Eso es el juego viejo; mata el scoping de Fable. Mas claridad en el outcome, no mas instrucciones en el como.
- **Imponer el stack que menciono el usuario.** Es casi siempre una restriccion falsa.
- **DoF no demostrable** ("que quede bonito", "que funcione bien"). Si el evaluador no lo puede ver en el transcript, no sirve. Atalo a evidencia (Playwright, screenshots, reporte).
- **Cuestionario de 10 preguntas.** Solo lo que bloquea el outcome. El resto se deja abierto a proposito.
- **Bajar la ambicion a un MVP.** El default es la version world-class.
- **Cerrar con autocritica.** El agente que construyo no juzga su obra: la DoF pide el veredicto del revisor sobre la RUBRICA.

## Fase 5 — Post-mortem al grafo (el lazo de plasticidad, formalizado 21 jul)

Cuando un `/goal` compilado termina (converge o se detiene por la red de seguridad), el ciclo NO
cierra hasta el post-mortem: (1) pedir/extraer el retrospectivo del ejecutor (fricciones, gaps,
fallas, qué funcionó); (2) mapear CADA hallazgo a un elemento del grafo del sistema (¿qué arista
era frágil? ¿qué lazo faltaba?); (3) los hallazgos se vuelven gates/reglas/estados — se actualiza
el grafo (`docs/goals/<slug>-grafo.json`) Y la skill del dominio; (4) lo que funcionó se declara intocable; (5) la spec de `.claude/specs/` que
nombra la cabecera se pone al día en el mismo PR: su línea de Estado (qué se construyó, cuándo y con qué evidencia) y
una nota fechada donde el goal cambió el QUÉ. Lo que decía y ya no vale se marca «Antes decía»: una spec que se
contradice sobre su propio estado es lo que esto evita (la 004 lo hizo tres meses). Precedente: el
retrospectivo del run 1 de video parió 7 scripts y el cierre completo del grafo en un día. La
dinámica esculpe la topología — sin este paso, el grafo se pudre y las mismas fallas se repiten.

## Profundidad tecnica
Para la mecanica fina de `/goal` (evaluador, exit codes de hooks), niveles de effort, combos con Auto mode, y la lista verificada de comandos nuevos de Claude Code: leer `references/goal-mechanics.md`.
