# Plataforma, el entregable de cada cliente — Spec

> **Spec**: `.claude/specs/019-plataforma-t25/` (sus RF-106 a RF-144 mandan sobre este goal).

> Compilado con `/goal-compiler` el 2026-12-15. **Sin lanzar.** Forma: **grafo de dos goals con un gate humano en
> medio**. El goal 1 construye y publica el prototipo, y se detiene. El goal 2 lo construye de verdad, solo con el
> visto bueno del laboratorio. Cada goal es un loop con un revisor fresco al final. Por dentro, el goal 2 es un grafo:
> tres carriles en paralelo que convergen en la evidencia. El diagnóstico está en FORMA y el grafo en
> `docs/goals/plataforma-entregable-grafo.json`. El plan compilado va al final.
>
> Decisiones del laboratorio del 2026-12-15:
> - **Verla antes de codificar = un prototipo publicado.** Es la experiencia completa en alta fidelidad, con datos
>   sintéticos y la conversación guionizada, en un enlace privado que se abre desde el teléfono. Ahí se detiene. Con
>   el visto bueno, el goal 2 la construye sobre la plataforma.
> - **Al workspace solo entra la agencia**, como ya firma la spec 019 (RF-113, RF-114). El cliente no tiene cuenta:
>   recibe el entregable. La spec no se toca.
> - **Inventariado como activo y como producto.** Asientos en `inventario/activos.json` y un manifiesto en
>   `productos/` en blueprint, con su fila en el índice del portafolio. El contrato C4 queda como «falta» hasta que el
>   laboratorio lo firme.

## MISIÓN

Hoy `tools/plataforma` (0.8.0) es infraestructura sin cara. Tiene contrato único, releases firmados, sync con
rollback, MCP remoto, A2A con sala de aprobación, workspaces B2B2C en el plano de control y en la D1 de cada tenant,
y el alta de un cliente por su contexto. Su web, en cambio, es una página mínima servida desde el servidor (tablero,
editar, datos, bitácora, organización), y el Oráculo no tiene pantalla propia. Nada de eso se puede entregar a un
cliente.

Quiero que la plataforma sea **la herramienta con la que una agencia le entrega a cada cliente su trabajo**. Una persona
de la agencia abre el workspace de un cliente y habla con **un solo agente** que:

- **entiende** lo que le piden y lo dice antes de actuar («lo que entendí», como ya hace el Estudio);
- **analiza** con las dos piezas que ya existen. El **Oráculo** da cifras deterministas con su cita, sacadas de los
  CFDI, la nómina, los contratos y las políticas del cliente. El **Estudio de dashboards** regenera un tablero desde
  una frase, toma toda cifra de la capa semántica con su procedencia, detecta señales y descompone variaciones;
- **propone** qué mirar, qué decidir y qué hacer después. Cada opción lleva su razón, la cifra que la sostiene, lo que
  arriesga y lo que falta saber.

Lo que sale es un **entregable para el cliente**: un análisis, un tablero y una propuesta con la marca de la agencia
(RF-112). Sale solo cuando una persona de la agencia lo aprueba.

**La comunicación es el producto.** Que sea clara, limpia y pulcra:
- una sola entrada, la conversación, y nunca un muro de números;
- cada respuesta dice qué entendió, qué encontró, qué tan seguro está, de dónde sale cada cifra (a un clic) y qué
  propone después;
- los estados son honestos: «no lo sé», «este dato tiene tres días», «esa métrica no está en el catálogo, ¿la
  propongo?», «llegaste al tope del presupuesto»;
- diseño tranquilo: tipografía, aire, jerarquía y movimiento con propósito. Funciona igual en el teléfono que en el
  escritorio, en claro y en oscuro;
- la voz Turno 25 (guía v1.0 §06: cercana, concreta, de tú, sin emoji) en el marco del laboratorio, y la marca de cada
  agencia dentro de sus workspaces.

La vara no es «mejor que la web mínima». Es estar a la altura de los mejores productos de análisis conversacional del
mundo y ser más honesto que ellos con la procedencia de cada cifra.

### Quién la usa

Las personas de la agencia, cada una por su rol del RBAC común: analista, dirección, admin de datos, auditor y admin de
organización. Cada una entra solo a los workspaces que tiene asignados. El cliente de la agencia **no entra**: recibe el
entregable. El consumidor final del cliente no tiene nada (RF-122). Lo que ve cada workspace lo dice su índice
(RF-111), que se deriva del contexto del cliente (`tools/plataforma/src/alta/contexto.ts`, skill `alta-cliente`).

### Los recorridos que tienen que existir (en el prototipo y luego en lo construido)

1. **Entrar.** La persona ve solo sus workspaces asignados, cada uno con la marca de su agencia, su estado (activo, en
   alta, cerrado en espera de borrado) y su última entrega. Un workspace que no tiene asignado no aparece y, si lo pide
   por su cuenta, se comporta igual que uno que no existe (RF-116).
2. **El workspace.** La conversación es la entrada principal. Al lado está lo que el workspace tiene: las fuentes
   cargadas (documentos del Oráculo y capa del Estudio), los tableros y las entregas anteriores. Solo aparecen los
   módulos que su índice enciende.
3. **Preguntar, analizar, proponer.** La pregunta pasa por «lo que entendí», que se corrige con una frase o un clic.
   Después vienen el análisis con cifras citadas (Oráculo) y el tablero regenerado (Estudio). Luego el hallazgo, con
   la variación descompuesta en mezcla y tasa o en volumen y precio. Al final, la propuesta: dos o tres opciones con su
   razón, su cifra y lo que arriesgan. La procedencia de cada cifra se abre a un clic: la métrica con su definición y su
   dueño, o el documento con su cita.
4. **Armar el entregable.** La persona elige qué entra, edita el texto y ve la vista previa con la marca de la agencia,
   con glosario cuando hay cifras de anuncios (RF-129 a RF-132). Lo aprueba por huella y sale como archivo o enlace (en
   el prototipo y en el goal 2, en dry-run: no se envía a nadie).
5. **Administrar.** El admin de organización asigna y quita personas de un workspace, y eso queda en la bitácora
   (RF-115). También ve el presupuesto de LLM, con aviso al 80 % y pausa al 100 % mientras no elija otra cosa (RF-133,
   RF-134). Y cierra un workspace: deja de analizar, se pueden descargar los paquetes y el borrado llega con constancia
   (RF-124 a RF-127).
6. **Los estados.** Workspace recién dado de alta y vacío (qué conectar primero). El agente trabajando, con sus pasos
   a la vista. Un error con su código `t25-<área>-<n>` dicho en claro. «No lo sé». Una métrica que no existe, con la
   oferta de proponerla. Un dato desactualizado. El presupuesto agotado.

## LO QUE YA EXISTE (léelo antes; nada se reimplementa)

- `tools/plataforma/README.md` y `CAMBIOS.md` (0.8.0): contrato único, RBAC, MCP remoto, `src/superficies/web.ts` (la
  web mínima que hoy es BFF del MCP remoto), workspaces (migraciones 009 y 010, `borde/workspaces.mjs`) y alta por
  contexto.
- `.claude/specs/019-plataforma-t25/spec.md`: RF-106 a RF-144 mandan sobre workspaces, análisis, cobro, cierre, glosario
  y presupuesto. RF-117 a RF-119 (análisis por workspace) siguen sin construir.
- `tools/estudio-dashboards/README.md` y su lienzo `src/features/estudio-dashboards`, con «lo que entendí», procedencia
  a un clic, señales y versiones. El laboratorio Golfo Norte tiene datos ficticios con dbt y DuckDB.
- `tools/oraculo-empresarial/README.md` y su `demo-empresa`: respuestas deterministas con cita, freno de escrituras y
  SQL de solo lectura.
- `tools/glosario-meta`: la fuente única de las cifras de Meta (L9). Nadie las calcula en línea.
- La marca: `.claude/design-systems/turno-25/` (tokens, guía y el inventario de interfaz que lee `revisa:interfaz`). La
  voz la cuida `revisa:voz`, y el juicio, los skills `humanizer` y `emil-design-eng`.
- `docs/goals/plataforma-perfiles.md` (método por caso de uso y entrevista de diagnóstico): léelo para no duplicar. Si
  algo choca, manda lo firmado en la spec 019.
- `productos/CONCEPTO.md` y `productos/PLANTILLA.md`: cómo se declara un producto y qué exige `verifica:productos`.

## LIBERTAD TÉCNICA

Tú eliges arquitectura, stack, librerías, cómo se construye el prototipo y cómo se publica dentro de lo decidido
(enlace privado). También eliges cómo vive la superficie nueva respecto a `web.ts` y al lienzo del Estudio: si se
extiende, se reemplaza o va en un entry point aparte, y cómo orquesta el agente las herramientas del contrato. Las
tecnologías que nombra este spec son sugerencias descartables, salvo las RESTRICCIONES. Optimiza por el mejor resultado
posible, no por el camino más corto.

## INVESTIGA ANTES DE CONSTRUIR

Estudia 2-3 referencias de primer nivel en análisis conversacional y en entregables para clientes. Candidatas, todas
descartables: ThoughtSpot Spotter, Hex (Magic y Threads), Julius y la forma en que Stripe y Linear escriben su copy.
Decide qué adoptas de cada una y por qué, y déjalo en el reporte. Reafirma el objetivo en una línea antes de cada
edición grande.

## FORMA (diagnóstico loop o grafo)

- ¿Contextos especializados? **Sí**: diseño y copy, cifras de los motores, plano de control, agente y revisor.
- ¿Fan-out y fan-in real? **Sí**: en el goal 2, el aislamiento, el agente y la web corren en paralelo y convergen en la
  evidencia. En el goal 1, las referencias y las cifras corren en paralelo.
- ¿Se lee como diagrama? **Sí**: hay un gate humano fijo entre prototipo y construcción.
- ¿Cambia el criterio por nodo? **Sí**: fidelidad visual, procedencia de cifras, aislamiento y un revisor que no puede
  ser quien construyó.
- Test de colapso: si se colapsan los nodos se pierden el gate humano entre ver y codificar, y el anti autosello.
  **Grafo.** Cada goal es un nodo que corre su propio loop.

## GRAFO DEL SISTEMA

Fuente: `docs/goals/plataforma-entregable-grafo.json`, con el schema del conectoma. Topología primero:

- **Nodos (artefactos):** spec · laboratorios sintéticos · referencias · guion de la experiencia · cifras del
  prototipo · prototipo · inventario 1 · veredicto 1 · **aprobación del laboratorio** · contrato de la experiencia ·
  aislamiento por workspace · agente · web · propuestas de CDC · entregable · evidencia · veredicto 2 · inventario 2 ·
  reporte.
- **Aristas:** agente, script, mixta y manual. La única manual es la aprobación, y la escribe el laboratorio.
- **Lazos:** ninguna cifra a mano · comunicación clara · marca y accesibilidad · la spec 019 en pantalla ·
  inventariado de verdad · revisor fresco (×2) · sin visto bueno no se codifica · fiel al prototipo · nada cruza
  workspaces · el modelo no pone cifras · nada sale sin una persona · gasto medido · gate completo.

Los estados se ganan con evidencia: morado solo lo validado, ámbar lo que existe sin estreno y gris lo que falta. Al
cerrar cada goal, actualiza el `estado` en el JSON.

---

## GOAL 1 · El prototipo publicado (lo que se ve antes de codificar)

Fases 1 a 4 del plan. Acaba en el checkpoint de la fase 5 y **no toca el código del producto**.

### Qué tiene que existir
- **El prototipo**: los seis recorridos de la MISIÓN, navegables y en alta fidelidad. Sus datos sintéticos son **dos
  agencias con su propia marca**, cada una con 2-3 workspaces de giros distintos, para que se vean la marca blanca y el
  aislamiento. La conversación va guionizada, sin llamadas al modelo en tiempo de ejecución, y sus pasos y tiempos son
  realistas (no promete una velocidad que el sistema no tiene).
- **Las cifras**: salen de correr los motores reales (el Estudio sobre Golfo Norte y el Oráculo sobre `demo-empresa`,
  más los tenants y workspaces sintéticos de la plataforma) con un comando que las regenera. Cada número lleva su
  procedencia. Ninguno se escribe a mano.
- **La publicación**: un enlace privado (un Artifact privado de claude.ai es lo sugerido) que el laboratorio abre desde
  el teléfono. La fuente vive en el repo.
- **El inventariado**: los asientos en `inventario/activos.json` y el manifiesto `productos/<slug>.json` en blueprint,
  siguiendo la plantilla vigente: compone la plataforma, el Oráculo y el Estudio; niveles laboratorio, agencia y
  cliente; cobro por workspace (RF-120) sin precio y sin plan comercial; contrato C4 en `falta`. También su fila en el
  índice de `BUSINESS_LOGIC.md` y la vista `inventario:vista` regenerada.
- **La tabla pantalla → RF**: qué RF de la spec 019 respeta cada pantalla.
- **El veredicto del revisor fresco** (un subagente que no construyó nada), con Playwright, contra la misión, el guion y
  la spec 019.
- **Para el laboratorio**: `docs/goals/plataforma-entregable-aprobacion.md` con una plantilla vacía (aprobado, sí o no;
  correcciones por pantalla; decisiones abiertas). La llena él, no el agente.

### DEFINICIÓN DE HECHO (evidencia visible en la conversación)
- el enlace privado pegado, y el comando para abrir el prototipo en local
- capturas Playwright (escritorio y 375 px, claro y oscuro) de: los workspaces de una persona; la conversación con «lo
  que entendí»; el análisis con una procedencia abierta; la propuesta; la vista previa del entregable con la marca A y
  la misma con la marca B; el admin asignando y viendo el presupuesto; vacío, «no lo sé» y sin asignar = no existe
- el comando de cifras corrido, más la prueba de que ninguna cifra va a mano, con su contraprueba sembrada en rojo
- la tabla pantalla → RF
- `verifica:inventario`, `verifica:productos` y `verify:gobernanza` en verde, con el diff del manifiesto y de la fila
- el veredicto del revisor, con sus hallazgos cerrados o listados
- `taskset -c 0-3 npm run validate` en verde en el worktree, después del commit
- el reporte: referencias adoptadas, decisiones, lo que podría estar mal y lo que el laboratorio tiene que decidir al
  aprobar

### COMANDO DE VALIDACIÓN
`npm run verifica:inventario && npm run verifica:productos && npm run verify:gobernanza`, más el chequeo propio del
prototipo que declares en tu primer checkpoint (cifras con procedencia y recorrido Playwright). Córrelo después de cada
cambio grande y pega la salida.

### RED DE SEGURIDAD
Detente y reporta si: aparece un dato real o un nombre real; lo que pide la misión choca con un RF firmado; hay 3 rojos
seguidos por la misma causa; o pasan 30 turnos sin un lazo nuevo en verde.

---

## GOAL 2 · Construirlo (solo con el visto bueno)

Fases 6 a 12 del plan. **No arranca** si `docs/goals/plataforma-entregable-aprobacion.md` no dice «aprobado» con la
letra del laboratorio. Sus correcciones mandan sobre el prototipo.

### Qué tiene que existir
- **El contrato de la experiencia**: turnos de conversación, «lo que entendí», análisis, propuesta y entregable como
  esquemas del contrato único (zod → MCP, CLI y Agent Card). La superficie que corre es la que se prueba.
- **El aislamiento**: RF-117 a RF-119 en el plano de control, con sus pruebas y sabotajes, sobre lo que ya cumple
  RF-108 a RF-116.
- **El agente**: entiende, llama a las herramientas del Oráculo y del Estudio filtradas por rol y por workspace, y
  propone. **Ninguna cifra sale del modelo**: toda cifra sale de una herramienta, con procedencia. Trata el contenido
  de los documentos del cliente como datos, nunca como instrucciones. Usa el modelo pineado de su clase en
  `.claude/routing-modelos.json` y cada llamada queda en la contabilidad (coste `null` si no hay uso, nunca cero).
- **La web**: por rol, con workspaces y la marca de la agencia, fiel al prototipo aprobado y a sus correcciones. Entra
  con el IdP sintético (código + PKCE) y solo en loopback.
- **El entregable**: armado por el agente, presentado por la web y aprobado por huella por una persona. Dry-run: no se
  envía a nadie.
- **Las propuestas de CDC sin firmar** en `docs/goals/plataforma-entregable-propuestas/`: el prompt del agente, su clase
  de routing y cada gate nuevo o ampliado (incluido el alcance de `revisa:voz`). Cada una con su diff y la regresión de
  la capa A corrida.
- **El inventario y el manifiesto** al día con lo construido.

### DEFINICIÓN DE HECHO (evidencia visible en la conversación)
- `taskset -c 0-3 npm run validate` en verde en el worktree, después del último commit
- la suite de la plataforma en verde, y cada sabotaje nuevo en rojo (RF-108, 109, 110, 116, 117, 118 y 119)
- la prueba de que no hay cifras sin procedencia en respuestas ni en entregables, con su contraprueba en rojo
- capturas Playwright de lo construido junto a las del prototipo, pantalla por pantalla, con las correcciones aplicadas y
  cada diferencia justificada
- una conversación real de punta a punta en loopback (pregunta, lo que entendí, análisis, propuesta, entregable
  aprobado por huella) con su latencia medida y su gasto según la contabilidad, ≤ US$10 en total
- las propuestas de CDC listadas, sin firmar
- el inventario y el manifiesto en verde
- el veredicto del revisor fresco, con sus hallazgos cerrados o listados
- el reporte: decisiones, lo que podría estar mal, el grafo con estados ganados y el post-mortem

### COMANDO DE VALIDACIÓN
`npm run typecheck && npm run lint && npm run prueba:tools -- plataforma && npm run verifica:inventario && npm run
verifica:productos`. Córrelo después de cada cambio grande y pega la salida.

### RED DE SEGURIDAD
Detente y reporta si: falta la aprobación; algo tiene que salir de loopback; aparece un dato real; lo aprobado choca con
un RF (eso es una enmienda que decide el laboratorio); hay 3 rojos seguidos por la misma causa; el gasto de modelo
llega a US$10; o pasan 40 turnos sin un lazo nuevo en verde.

---

## RESTRICCIONES REALES (las dos)

- **Worktree** `.claude/worktrees/plataforma-entregable`, rama `plataforma/entregable`. Si el PR del goal 1 ya entró a
  `main`, el goal 2 va en una rama nueva desde `main`. La carpeta principal no se toca, porque otras sesiones escriben
  ahí. Haz `npm ci` en el worktree. Sin push y sin PR: los hace el laboratorio.
- **Solo datos sintéticos.** Ningún dato ni nombre de un cliente real, en disco, en capturas ni en chat (C4). Lo único
  que sale de la máquina es el prototipo del goal 1, como enlace privado. El goal 2 vive en loopback: ni la web, ni el
  MCP remoto, ni el A2A, ni el borde en una cuenta real.
- **La spec 019 manda.** Solo entra la agencia, el workspace sale del token, nada cruza workspaces, el consumidor final
  no tiene nada y cada workspace lleva la marca de su agencia. Si algo de la misión choca con un RF, se detiene y se
  reporta: enmendarla la decide el laboratorio.
- **El agente no firma nada**: ni CDC, ni AISIA, ni C3, ni el registro de riesgo. Los borradores van fuera de los
  registros, nunca como «pendiente» dentro. Prompt, routing, gates y skills son CDC (C1), y el modelo va pineado.
- **Ninguna cifra la pone el modelo**, y las de Meta solo salen de `tools/glosario-meta` (L9).
- **Nada irreversible**: el entregable no se envía, y lo que mueva algo queda en dry-run con una persona aprobando.
- El núcleo de `tools/plataforma` no importa React, Next ni Supabase: lo que los necesite va en un entry point aparte.
- No se corre la capa B. Nunca se imprime el valor de un secreto.

## LO QUE PODRÍA ESTAR MAL (resuélvelo o déjalo dicho en el reporte)

- El prototipo promete algo que ningún motor da. El lazo «ninguna cifra a mano» existe para cazar eso, y el goal 2 lo
  pagaría caro.
- Maquillar la web mínima en vez de diseñar la experiencia.
- La conversación guionizada esconde la latencia real. Muestra los pasos y deja la latencia medida para el goal 2.
- La marca blanca contra la marca Turno 25: dónde aparece cada una (RF-112). Si no es obvio, es una decisión del
  laboratorio al aprobar.
- La tentación de «compáralo con tus otros clientes» está prohibida (RF-119), aunque venda.
- El dueño en el inventario: si `TPL-plataforma` pasa a ser propio del producto nuevo y qué pasa con el Oráculo y el
  Estudio como componentes o como base. Que `verifica:productos` lo decida, no el ojo.
- Un documento del cliente con instrucciones dentro (inyección por el Oráculo) en el goal 2.
- El `validate` muerto por falta de memoria con muchas sesiones abiertas: `taskset -c 0-3`. Si aun así cae, se reporta;
  no se da por pasado.

## POST-MORTEM AL GRAFO

Al cerrar cada goal: saca el retrospectivo (fricciones, huecos, fallas y lo que funcionó) y mapea cada hallazgo a un
nodo, arista o lazo del grafo. Los hallazgos se vuelven gates, reglas o estados. Lo que funcionó se declara intocable.
Actualiza `docs/goals/plataforma-entregable-grafo.json`.


## PLAN DE ORQUESTACIÓN (compilado)

> «Sonnet» es el valor por omisión del compilador: el modelo de cada subagente lo fija `.claude/routing-modelos.json` (C8), y el revisor fresco no se abarata. Las fases 1 a 4 son el goal 1; la 5 es el checkpoint del laboratorio; de la 6 a la 12, el goal 2.


> Derivado DETERMINISTA del grafo `plataforma-entregable` por grafo2plan.py — no es juicio, es topología.
> Regla: dentro de una fase, grupos hacia artefactos DISTINTOS corren EN PARALELO;
> los gates de la fase se corren ANTES de avanzar a la siguiente.

### Fase 1 · ⚡ GRUPOS EN PARALELO

**→ produce `2-3 referencias de primer nivel estudiadas y qué se adopta de cada una`**
- ◆ spawnear subagente (Sonnet) · **investigar referencias de primer nivel y decidir qué se adopta** (desde Spec del goal (docs/goals/plataforma-entregable.md))

**→ produce `Cifras del prototipo: salen de correr los motores reales sobre los laboratorios, cada una con su procedencia y un comando que las regenera`**
- ▸ correr script (determinista) · **correr el Oráculo y el Estudio sobre los laboratorios y guardar cada cifra con su procedencia** (desde Laboratorios sintéticos que ya existen: Golfo Norte del Estudio, demo-empresa del Oráculo, tenants y workspaces sintéticos de la plataforma)

**Gates al cerrar la fase:**
- ↻ ninguna cifra a mano [gris] — referencia: cada número del prototipo tiene métrica de la capa semántica o cita del Oráculo, y el comando que las regenera da el mismo archivo; una cifra sembrada a mano lo pone en rojo

### Fase 2

**→ produce `Guion de la experiencia: personas, recorridos, estados y copy, con el RF de la spec 019 que respeta cada pantalla`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **derivar personas, recorridos y estados de la misión y de la spec 019** (desde Spec del goal (docs/goals/plataforma-entregable.md))
- ◆ spawnear subagente (Sonnet) · **aplicar lo adoptado de las referencias al guion** (desde 2-3 referencias de primer nivel estudiadas y qué se adopta de cada una)

### Fase 3

**→ produce `Prototipo navegable de alta fidelidad: fuente en el repo y enlace privado publicado`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **construir el prototipo desde el guion** (desde Guion de la experiencia: personas, recorridos, estados y copy, con el RF de la spec 019 que respeta cada pantalla)
- ▸ correr script (determinista) · **inyectar las cifras generadas: ninguna se escribe a mano** (desde Cifras del prototipo: salen de correr los motores reales sobre los laboratorios, cada una con su procedencia y un comando que las regenera)

**Gates al cerrar la fase:**
- ↻ comunicación clara [gris] — referencia: voz Turno 25 (guía §06) y humanizer: cada pantalla dice qué pasa y qué sigue, sin jerga técnica en la vista de la agencia; revisa:voz sin hallazgos sobre el copy del prototipo
- ↻ marca y accesibilidad [gris] — referencia: colores desde tokens.json, contraste AA en claro y oscuro, marca de cada agencia en sus workspaces (RF-112), usable a 375 px
- ↻ la spec 019 en pantalla [gris] — referencia: solo entra la agencia (RF-113, RF-114); un workspace sin asignar se ve igual que uno inexistente (RF-116); ninguna vista compara, promedia ni ordena workspaces (RF-119); el consumidor final no tiene nada (RF-122)

### Fase 4 · ⚡ GRUPOS EN PARALELO

**→ produce `Inventariado: asientos en inventario/activos.json, manifiesto productos/<slug>.json en blueprint y su fila en el índice del portafolio`**
- ◆ subagente con scripts · **asentar activos, manifiesto y fila del índice; verificadores en verde** (desde Prototipo navegable de alta fidelidad: fuente en el repo y enlace privado publicado)

**→ produce `Veredicto del revisor fresco del prototipo (no es quien lo construyó)`**
- ◆ spawnear subagente (Sonnet) · **revisión adversarial fresca contra la misión, el guion y la spec 019** (desde Prototipo navegable de alta fidelidad: fuente en el repo y enlace privado publicado)

**Gates al cerrar la fase:**
- ↻ inventariado de verdad [gris] — referencia: npm run verifica:inventario, npm run verifica:productos y npm run verify:gobernanza en verde; inventario:vista regenerada
- ↻ revisor fresco [gris] — referencia: el revisor no construyó el prototipo; sus hallazgos se cierran o quedan listados para el laboratorio

### Fase 5

**→ produce `Visto bueno del laboratorio con sus correcciones (docs/goals/plataforma-entregable-aprobacion.md)`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ⏸ checkpoint del laboratorio · **el laboratorio abre el enlace, lee el veredicto y aprueba o corrige** (desde Veredicto del revisor fresco del prototipo (no es quien lo construyó))
- ⏸ checkpoint del laboratorio · **el laboratorio revisa el manifiesto y su fila** (desde Inventariado: asientos en inventario/activos.json, manifiesto productos/<slug>.json en blueprint y su fila en el índice del portafolio)

**Gates al cerrar la fase:**
- ↻ sin visto bueno no se codifica [gris] — referencia: el goal 2 no arranca sin el archivo de aprobación escrito por el laboratorio

### Fase 6

**→ produce `Contrato de la experiencia: herramientas, turnos de conversación, propuesta y entregable como esquemas del contrato único`**
- ◆ spawnear subagente (Sonnet) · **volver contrato zod lo aprobado, extendiendo el contrato único** (desde Visto bueno del laboratorio con sus correcciones (docs/goals/plataforma-entregable-aprobacion.md))

### Fase 7 · ⚡ GRUPOS EN PARALELO

**→ produce `Análisis por workspace (RF-117 a RF-119) en el plano de control, con pruebas y sabotajes`**
- ◆ subagente con scripts · **análisis por workspace en el plano de control, con sus sabotajes** (desde Contrato de la experiencia: herramientas, turnos de conversación, propuesta y entregable como esquemas del contrato único)

**→ produce `Agente conversacional: entiende, analiza con las herramientas del Oráculo y del Estudio, propone; ninguna cifra sale del modelo`**
- ◆ spawnear subagente (Sonnet) · **agente que conversa, llama herramientas del contrato y propone** (desde Contrato de la experiencia: herramientas, turnos de conversación, propuesta y entregable como esquemas del contrato único)

**→ produce `Superficie web por rol con workspaces y marca de la agencia, fiel al prototipo aprobado`**
- ◆ spawnear subagente (Sonnet) · **superficie web por rol, fiel al prototipo y a las correcciones** (desde Contrato de la experiencia: herramientas, turnos de conversación, propuesta y entregable como esquemas del contrato único)

**Gates al cerrar la fase:**
- ↻ fiel al prototipo [gris] — referencia: capturas de lo construido junto a las del prototipo, pantalla por pantalla; toda diferencia justificada o corregida
- ↻ nada cruza workspaces [gris] — referencia: sabotajes en rojo para RF-108, RF-109, RF-110, RF-116, RF-117, RF-118 y RF-119
- ↻ el modelo no pone cifras [gris] — referencia: una prueba busca números sin procedencia en las respuestas y en el entregable; su contraprueba siembra uno y cae

### Fase 8 · ⚡ GRUPOS EN PARALELO

**→ produce `Propuestas de CDC sin firmar: prompt y clase de routing del agente, gates nuevos o ampliados`**
- ◆ spawnear subagente (Sonnet) · **redactar las propuestas de CDC con su diff y su regresión** (desde Agente conversacional: entiende, analiza con las herramientas del Oráculo y del Estudio, propone; ninguna cifra sale del modelo)

**→ produce `Entregable para el cliente: análisis, tablero y propuesta con la marca de la agencia y glosario; sale solo con aprobación por huella`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ subagente con scripts · **el agente arma el entregable desde lo aprobado** (desde Agente conversacional: entiende, analiza con las herramientas del Oráculo y del Estudio, propone; ninguna cifra sale del modelo)
- ◆ subagente con scripts · **la web lo presenta con la marca de la agencia y pide la aprobación por huella** (desde Superficie web por rol con workspaces y marca de la agencia, fiel al prototipo aprobado)

**Gates al cerrar la fase:**
- ↻ nada sale sin una persona [gris] — referencia: el entregable sale solo con aprobación por huella de una persona de la agencia; dry-run por defecto

### Fase 9

**→ produce `Evidencia: suites y sabotajes, recorrido Playwright frente al prototipo, contabilidad de tokens y validate en el worktree`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ▸ correr script (determinista) · **recorrido Playwright frente a las capturas del prototipo** (desde Superficie web por rol con workspaces y marca de la agencia, fiel al prototipo aprobado)
- ▸ correr script (determinista) · **suites y sabotajes de aislamiento** (desde Análisis por workspace (RF-117 a RF-119) en el plano de control, con pruebas y sabotajes)
- ▸ correr script (determinista) · **prueba de procedencia de cada cifra del entregable y de las respuestas** (desde Entregable para el cliente: análisis, tablero y propuesta con la marca de la agencia y glosario; sale solo con aprobación por huella)
- ▸ correr script (determinista) · **regresión de la capa A sobre lo propuesto** (desde Propuestas de CDC sin firmar: prompt y clase de routing del agente, gates nuevos o ampliados)

**Gates al cerrar la fase:**
- ↻ gasto medido [gris] — referencia: src/lib/ai/contabilidad.ts registra cada llamada; sin datos de uso el coste es null, nunca cero; total ≤ US$10
- ↻ gate completo [gris] — referencia: taskset -c 0-3 npm run validate en verde en el worktree, después del último commit

### Fase 10

**→ produce `Veredicto del revisor fresco de lo construido`**
- ◆ spawnear subagente (Sonnet) · **revisión adversarial fresca de lo construido** (desde Evidencia: suites y sabotajes, recorrido Playwright frente al prototipo, contabilidad de tokens y validate en el worktree)

**Gates al cerrar la fase:**
- ↻ revisor fresco final [gris] — referencia: el revisor no construyó nada; entra por puertas que nadie sembró; hallazgos cerrados o listados

### Fase 11

**→ produce `Inventario y manifiesto al día con lo construido`**
- ◆ subagente con scripts · **actualizar asientos, estados y manifiesto** (desde Veredicto del revisor fresco de lo construido)

### Fase 12

**→ produce `Reporte: decisiones, lo que podría estar mal, grafo con estados ganados y post-mortem`**
- ◆ spawnear subagente (Sonnet) · **reporte final y post-mortem al grafo** (desde Inventario y manifiesto al día con lo construido)
