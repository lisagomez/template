# Growth NOVA de marca blanca, agent first — Spec

> **Spec**: `.claude/specs/037-growth-nova/` (retroactiva del 2026-12-25; usa la 017 y la 033).

> Compilado el 2026-11-18 con `/goal-compiler` y **enmendado el 2026-11-22 y el 2026-11-24** (sin lanzar
> todavía). Forma: **grafo**
> (36 artefactos, 68 aristas, 26 lazos; el plan de orquestación está compilado abajo con `grafo2plan.py`, no se
> improvisa). Topología en `docs/goals/growth-nova-grafo.json`.
>
> Decisiones del laboratorio del 2026-11-18: **producto de marca blanca + un primer caso de punta a punta**, y el primer
> caso es **Turno 25 (la casa) más una pyme sintética con la verdad plantada** para medir lo que Turno 25 no tiene.
>
> Enmienda del laboratorio del 2026-11-22: **el cliente entra por una entrevista de descubrimiento por A2A**, lo que
> ingresa vive en **un solo expediente por inquilino** y con cada respuesta se rehacen **sus casos de uso**. Entran como
> piezas Estratega 360, new-app (BUSINESS_LOGIC) y el analista de producto, y la plataforma t25 (#350) es la tubería
> A2A. Ver la sección «LA ENMIENDA DEL 2026-11-22».
>
> Enmienda del laboratorio del 2026-11-24: **la estrategia se elige en todos los escenarios**. La entrevista cierra con
> un pre-mortem que saca los choques de la cadena de valor, el Estratega 360 prueba sus opciones en todos los escenarios
> (spec 017, RF-44 a RF-69) y quien decide escoge entre dos o tres en la misma tarea A2A. Ver la sección «LA ENMIENDA
> DEL 2026-11-24».
>
> **El Estratega en escenarios está en `main` desde el 2026-11-24** (fase 7 de la spec 017, #354 y #356). El goal lo usa
> como pieza: no lo reconstruye.

## MISIÓN

Cuando termines existe **el mejor sistema de growth de marca blanca para empresas de una a diez personas**: un producto
agent first que lee la base de conocimiento de una empresa, decide con evidencia dónde está su crecimiento y lo opera
casi solo. Una agencia, un despacho o un consultor lo revenden con su marca; el dueño de la empresa solo aprueba lo
irreversible.

Une en un mismo hilo lo que hoy vive separado: **finanzas** (cada cifra derivada al centavo), **GTM** (a quién, qué,
por dónde y a qué precio), **trazabilidad** (de cada recomendación a su fuente con huella) y **decisiones
data-driven** con sistemas **bayesianos** (cuánto creer, cuánto apostar, qué probar después). Todo alineado a NOVA.

La realidad que debe existir, contada por quien la usa:

1. **La agencia da de alta a su cliente** (o a sí misma) por A2A o desde la ventana común. El inquilino sale de su
   token, nunca de la petición. Lo que ve lleva su marca, no la del template.
2. **El sistema inventaría la base de conocimiento**: documentos, reuniones de venta, conversaciones, CFDI, costos,
   promesas y nichos. Cada fuente con ruta y huella. Lo que falta se dice: ausente no es cero.
3. **Entrevista lo que falta, por A2A.** Una tarea que pregunta, espera la respuesta y sigue en la misma tarea (el
   patrón pide/responde del trío). Cada pregunta sale de un hueco: las ocho de BUSINESS_LOGIC (dolor, costo,
   solución, flujo, usuario, datos, KPI, destino), las letras NOVA y el plan de vida del Estratega 360. Nunca pregunta
   lo que ya sabe; «no sé» queda ausente, no cero. Contesta el dueño o la agencia en su nombre. Cierra con un
   **pre-mortem**: «imagina que dentro de un año esto salió mal: ¿qué pasó?». Cada respuesta se vuelve un choque con
   mes y tamaño, y quien decide pesa los escenarios, fija su tope de caja y nombra los eslabones que quiere sumar.
4. **Todo lo que el cliente ingresa vive en un solo expediente**: identidad, giro, marca, fuentes y respuestas, cada
   dato con su fuente y su huella. Las piezas leen de ahí; ninguna vuelve a pedir lo que el expediente ya tiene.
5. **Los casos de uso crecen con cada respuesta**: con el esquema del analista de producto (quién, en qué momento, qué
   intenta, qué se lo impide, cuánto le cuesta), cada uno citado a la respuesta o al segmento de reunión que lo
   sostiene. El cliente ve su caso tomar forma mientras contesta.
6. **Saca hechos con procedencia** corriendo las piezas que ya existen sobre lo que el expediente les da: el asesor de
   ventas sobre las reuniones, el Oráculo sobre los documentos, crecimiento-demostrado sobre los CFDI, el grafo de
   reglas para lo prohibido.
7. **Diagnostica NOVA**: cada letra con su evidencia, sus casos de uso, su probabilidad posterior y su viabilidad
   económica, o con el hueco dicho y la siguiente pregunta para cerrarlo.
8. **Propone la estrategia de growth**: posicionamiento, oferta y precio, motion de GTM, canales, presupuesto, metas
   con intervalo creíble y un calendario de experimentos, y **los términos de su red** con el Estratega 360: lo que
   gana la agencia que revende, los socios y los aliados, dentro de los rangos del catálogo o con el supuesto dicho.
   Los términos no salen de un solo mundo: el Estratega prueba sus opciones en todos los escenarios del cliente,
   presenta dos o tres con su peor caso a la vista y **quien decide escoge**. Ninguna opción que deje a un eslabón
   fuera de la mesa por debajo de su piso sale recomendada.
   Todo número del texto está en los hechos verificados; toda causa es una hipótesis con su experimento.
9. **Un supervisor independiente la re-ejecuta** de cero y rechaza lo que no se sostiene.
10. **La opera**: la estrategia se vuelve runbook, cada paso con actor. El 95 % de los pasos corre sin humano; lo
    irreversible (enviar, cobrar, publicar) espera una aprobación con sesión y huella que el laboratorio da desde
    **Claude Code Remote Control**. Cada evento de la operación actualiza los posteriors, y la siguiente decisión
    cambia cuando la evidencia cambia.
11. **Todo queda trazado**: corridas en trayectorias, costo en la contabilidad de tokens, aprobaciones en sala-a2a,
    versiones de la estrategia con huella.

## NOVA (interpretación del compilador; el laboratorio la corrige)

No encontré NOVA definido en el repo ni en los proyectos vecinos. Se toma así, y si el laboratorio tiene otra
definición, manda la suya:

- **N — Nicho**: un segmento concreto (ICP) con un dolor citado de una fuente, tamaño estimado y forma de llegarle.
- **O — Oferta**: promesa, mecanismo, entregable, precio y garantía. Cada promesa con su fuente; cada precio con su
  unit economics.
- **V — Vehículo**: cómo se entrega y se vende la oferta productizada: un agente A2A, WhatsApp, landing de nicho,
  contenido, un socio de marca blanca.
- **A — Adquisición**: los canales y motores para traer al nicho (orgánico, pago, socios, referidos, outbound), con su
  costo y sus experimentos.

## EL MODELO DE EMPRESA QUE ATIENDE

Solopreneur o hasta 10 personas, **agent first**: los agentes hacen el trabajo y la persona decide. Por eso el
producto mide su propia automatización. Ratio = pasos automáticos / pasos totales de un ciclo completo, calculado por
un script sobre la bitácora. Un paso humano solo cuenta como legítimo si una regla lo exige (acción irreversible,
firma, dato de un tercero); un paso humano por falla del sistema es un defecto. **Contestar la entrevista es entrada
del cliente, no operación**: el ciclo que mide el ratio empieza con el expediente cerrado, y la entrevista se mide
aparte (preguntas ≤ huecos, ninguna repetida).

**HIL en Remote Control**: el laboratorio sigue la sesión local de Claude Code desde el teléfono o la web. La cola de
aprobaciones se opera desde ahí con un comando que lista lo pendiente y aprueba o rechaza por huella. **No es un bot
de chat externo**: Telegram, Slack o WhatsApp como canal de mando exigen C3 + C4 y no entran en este goal.

## ¿SIRVE EL ASESOR DE VENTAS? (la pregunta del laboratorio, contestada con el código)

Sí, como **una fuente**, no como el analizador. `tools/asesor-ventas` analiza **reuniones de venta diarizadas**
(discovery, demo, negociación…) y saca dolores, objeciones, señales de compra, presupuesto, urgencia, stakeholders y
riesgos, **cada uno con su segmento citado**, sin LLM y sin red. Es la voz del cliente que alimenta N y O. No lee
documentos, CFDI ni conversaciones, y no decide estrategia. La base de conocimiento completa se arma con las demás
piezas (ver abajo).

## LA ENMIENDA DEL 2026-11-22: descubrimiento por A2A (lo que se encontró en `main` ese día)

La pregunta del laboratorio: ¿están integradas las herramientas del repo para que el cliente defina su estrategia de
growth hablando con el A2A, y los casos de uso se vayan creando con lo que ingresa? **No.** Lo que se verificó en
`origin/main` (d199b790):

- **Ninguna de las ocho superficies A2A hace descubrimiento.** Estratega 360, el asesor de ventas, new-app y
  pymes-marketing no tienen A2A. El analista de producto tiene tarjeta, pero ninguna ruta la sirve
  (`scripts/analista-producto/tarjeta.ts:4`), y analiza el repo, no un negocio.
- **La única entrevista de ida y vuelta por A2A es la del trío**: `pide` deja la tarea en `INPUT_REQUIRED` con la
  pregunta y `responde` contesta en la misma tarea (`tools/trio/src/a2a/enlaces.ts:123`). Hoy sirve a landing-nicho.
  El ejecutor de crecimiento-demostrado devuelve `INPUT_REQUIRED` cuando faltan datos, pero contesta cada mensaje de
  cero sin leer el estado anterior de la tarea (`tools/crecimiento-demostrado/src/a2a/ejecutor.ts:73-83`).
- **No hay expediente del cliente.** Cada pieza guarda al cliente a su manera: el caso JSON del Estratega, el
  `corpus/<slug>.json` de landing-nicho, el `perfil-empresa.json` del Oráculo, la pyme fija de crecimiento, la memoria
  del estudio de pymes. El mismo nombre, giro, marca y CFDI se capturarían de 3 a 5 veces.
- **Lo que sale de una pieza no entra a la siguiente.** landing-nicho acepta la forma `insights-asesor-ventas`
  (`tools/landing-nicho/src/contexto.ts:35`), pero ningún código convierte un `AnalisisReunion` a esa forma. El puente
  de ingresos de crecimiento no llega a las líneas de ingreso del Estratega.
- **Los casos de uso solo existen sobre el repo.** El esquema `CU-nn` del analista
  (`.claude/skills/analista-producto/esquema.md`: quién, momento, intenta, impide, cuesta, dolores) se llenó una vez,
  el 2026-10-02, con problemas del laboratorio. new-app escribe un BUSINESS_LOGIC.md que ningún código lee.
- **Los casos del Estratega 360 están escritos a mano** con cifras ficticias, y su vista de entrevista solo mueve el
  plan de vida de un caso que ya existe, sin guardarlo (memoria del inquilino pendiente: TAR-17 de la spec 017).
- **La tubería ya existe**: la plataforma t25 (#350) genera de un solo contrato las skills de la Agent Card, el
  `tools/list` del MCP y el `--help` del CLI (`tools/plataforma/src/contratos/`), con el inquilino del token. Hoy la
  usan el Oráculo y el Estudio de dashboards.

Por eso el grafo gana cuatro artefactos (entrevista, expediente, casos de uso vivos y términos de la red) y tres piezas
(Estratega 360, descubrimiento y plataforma). Los hechos ya no salen del inventario suelto sino del expediente.

## LA ENMIENDA DEL 2026-11-24: escenarios y elección

La pregunta del laboratorio (2026-11-23): que el cliente configure escenarios y el A2A le ayude a escoger la mejor
estrategia, sumando lo que podría salir mal, como vender y dejar margen en la cadena de valor que el cliente quiere
desarrollar. **Hoy la estrategia se elige mirando un solo mundo**: el Estratega busca en el escenario base. Los casos
traen un conservador y un agresivo, pero nadie los consulta al elegir, y solo mueven la demanda de forma pareja. Medido
el 2026-11-23 con la propuesta de cada caso:

| Caso | Partes en banda: base | Conservador | Agresivo |
|---|---|---|---|
| Ceiba | 10/10 | 9/10 | 9/10 |
| Taller de cocinas | 5/5 | 3/5 (el socio capitalista baja a 0.43) | 3/5 |
| Red dental | 3/9 | 6/9 | 2/9 |

La propuesta que reparte perfecto en base se rompe en cuanto bajan las ventas, y lo que rompe una cadena de valor casi
nunca es la demanda pareja, sino un eslabón que se va, pide más margen o paga tarde.

Lo decidido el 2026-11-24 (entrevista de seis preguntas, la del daño primero; spec 017 enmendada y aprobada):

- **Choques** con mes y tamaño dentro de cada escenario: un eslabón se va o pide más margen, un pagador paga más
  tarde, se va el cliente más grande, sube el costo de adquisición; y los que agregue quien decide.
- **Dos pérdidas por opción y escenario, sin mezclarlas**: la de equilibrio entre las partes y la de caja del negocio
  frente a la mejor opción de ese escenario.
- **Con pesos**, la de menor pérdida esperada de equilibrio dentro del tope de caja; **sin pesos**, solo la que es
  igual o mejor en todos los escenarios, o ninguna. El peor escenario de cada opción, siempre a la vista. La pérdida
  esperada va junto a los pesos que la producen: no es un pronóstico.
- **El agente no elige**: presenta dos o tres opciones y registra la que escoge quien decide, con su cita textual.
- **Piso y techo por eslabón**, también para los futuros. Una opción que deja a un eslabón fuera de la mesa debajo de
  su piso se marca y nunca se recomienda; solo la cita del propio eslabón le quita la marca. Sin lo que ganaría en otra
  parte (entrevista con fuente, o la referencia de mercado del catálogo), el piso es desconocido y nada que dependa de
  él se recomienda.
- **Tiempo**: 10 s para probar las opciones en todos los escenarios, 60 s para buscar, determinista al cortarse.

**El reparto**: el motor es del Estratega (spec 017, RF-44 a RF-69), porque este goal lo usa como pieza y no lo
reimplementa. **Ya está en `main`** (fase 7, #354 y #356): `estrategiaEnEscenarios` junta las candidatas, la tabla, las
marcas, la elección y la cadena. El laboratorio confirmó el mismo día cuatro lecturas de la construcción: la pérdida
de caja y el techo se miden netos de deuda puente; `sale-aliado` modela solo al aliado vertical; la vista del
laboratorio calcula en el navegador; la búsqueda rechaza pesos a medias. La conversación es de este goal: el pre-mortem en la entrevista, las opciones en la misma tarea A2A y la
decisión. El grafo gana tres artefactos (escenarios, el Estratega enmendado y la elección), nueve aristas (a60–a68) y
cuatro lazos (L23–L26). La pyme sintética trae una falla plantada en su cadena (el revendedor se va en el mes 8) que
el sistema tiene que ver antes de recomendar.

## LO QUE YA EXISTE (hechos verificados el 2026-11-18, ampliados el 2026-11-22 y el 2026-11-24)

| Pieza | Qué aporta | Hueco para este goal |
|---|---|---|
| `tools/asesor-ventas` | insights citados de reuniones, score de discovery, stakeholders; sin LLM (C4) | solo reuniones; sin estrategia |
| `tools/crecimiento-demostrado` | revenue bridge, LMDI, permutación con semilla, kernel Γ⊢φ, narrador restringido, agente A2A; acciones como propuesta | frecuentista; no hay nada bayesiano |
| `tools/oraculo-empresarial` | respuestas desde los documentos de la empresa con cifra calculada y regla citada | — |
| `tools/grafo-conocimiento` + `tools/conocimiento` | veredicto determinista con regla citada; sin regla, sin veredicto | dominios de growth no sembrados |
| `tools/landing-nicho` + trío | nichos, promesas con fuente, marca blanca, Orquestador/Ejecutor/Supervisor | — |
| `tools/pymes-marketing` | marca, contenido, aprobación; nada se publica | — |
| `tools/ventas-whatsapp` | vehículo conversacional, atribución, panel | piloto, AISIA en borrador |
| `tools/agora` | presupuesto, compromisos, costos, contabilidad, propuestas con firma | solo laboratorio |
| `tools/sala-a2a`, `tools/capa`, trayectorias, contabilidad de tokens | aprobación con sesión y huella, ventana común, traza y costo por corrida | — |
| Turno 25 | marca única del repo, índice de productos, manifiestos, docs | **sin datos de ingresos**: se dicen ausentes |
| `productos/` + `verifica:productos` | qué es un producto: fila del índice + manifiesto | — |
| `tools/estratega-360` | términos entre socios, aliados y holding desde un caso validado con Zod (`validaCaso`); estrategia determinista con reglas citadas; catálogo de rangos por giro | casos escritos a mano; sin A2A; catálogo 0.1.1 firmado solo con los multiplicadores (en `main`, #353); memoria del inquilino pendiente (TAR-17); la estrategia en escenarios (choques, dos pérdidas, elección, cadena) en `main` desde el #356 |
| `new-app` + `analista-producto` | las 8 preguntas de BUSINESS_LOGIC; el esquema `D-nn` → `CU-nn` con su verificador | new-app es una entrevista en Claude Code que ningún código lee; el analista solo mira el repo |
| `tools/plataforma` (t25, #350) | contrato único → A2A, MCP y CLI; inquilino y RBAC del token; aplicar pasa por sala-a2a | solo Oráculo y Estudio migrados |
| trío `pide`/`responde` | la única tarea A2A multi-turno del repo (`INPUT_REQUIRED` con la pregunta, respuesta en la misma tarea) | hoy solo para landings |

**No existe**: NOVA, un kernel bayesiano, la medición de automatización, el HIL por Remote Control, un expediente
por inquilino, una entrevista de descubrimiento, casos de uso de un cliente, escenarios con choques de la cadena de
valor y una elección entre opciones.

## DECISIONES YA TOMADAS (no se re-litigan)

- Producto de marca blanca + primer caso de punta a punta (laboratorio, 2026-11-18).
- Primer caso: Turno 25 (real, sin datos de terceros) + pyme sintética con la verdad plantada y sellada, revendida
  por una agencia ficticia (laboratorio, 2026-11-18). Ningún cliente real externo entra en este goal.
- Las cifras y los veredictos los da un motor determinista; un modelo de lenguaje, si se usa, solo estructura y
  redacta (patrón RF-4 del grafo de conocimiento y del narrador de crecimiento-demostrado).
- El cliente entra por una entrevista de descubrimiento por A2A; lo que ingresa vive en un solo expediente por
  inquilino; los casos de uso se rehacen con cada respuesta; Estratega 360, new-app y el analista de producto entran
  como piezas, y la plataforma t25 es la tubería A2A (laboratorio, 2026-11-22).
- La estrategia se elige en todos los escenarios: pre-mortem en la entrevista; pérdida de equilibrio y de caja sin
  mezclar; con pesos, la de menor pérdida esperada dentro del tope de caja; sin pesos, solo la que domina; el peor caso
  siempre a la vista; el agente no elige; ninguna opción que deje a un eslabón fuera de la mesa bajo su piso se
  recomienda. El motor es del Estratega (spec 017, RF-44 a RF-69); la conversación, de este goal (laboratorio,
  2026-11-24).

## GRAFO DEL SISTEMA

`docs/goals/growth-nova-grafo.json`: **nodos = artefactos**, aristas = transformaciones tipadas
(script/agente/manual/mixta), lazos = comparadores con referencia. Estados honestos: **morado** = en `main` con su
suite; **ámbar** = existe sin estreno en producción; **gris** = falta. Los grises son la agenda. Al cerrar un lazo con
evidencia, cambia su `estado` en el JSON: si cierras algo y el mapa no cambió, no cerraste nada.

Lazos clave (la lista completa con sus referencias está en el JSON):
- **la verdad plantada no se filtra**: el código bajo prueba nunca lee el archivo de verdad.
- **recupera lo plantado**: intervalos creíbles del 90 % con cobertura entre 85 y 95 % en ≥200 réplicas; la
  asignación converge al canal plantado como mejor; regret decreciente.
- **el modelo estructura, el kernel decide**: con el modelo apagado salen las mismas cifras y decisiones.
- **el supervisor rechaza lo sembrado mal**: ≥10 casos-trampa, todos rechazados, con contraprueba.
- **95 % automático, medido** y **nada irreversible sin firma**.
- **aislamiento de inquilinos**: prueba cruzada entre Turno 25 y la agencia ficticia.
- **la pregunta sale del hueco**: cada pregunta apunta a un campo ausente; ninguna sobre lo ya contestado; la tarea
  sigue en `INPUT_REQUIRED` con la siguiente pregunta.
- **un cliente, una captura**: ninguna pieza pide un dato que el expediente ya tiene.
- **caso de uso con cita del cliente**: cada caso cita una respuesta o un segmento con huella; una respuesta con dolor
  nuevo mueve los casos y una sin dolor no.
- **la palabra del cliente no sale** y **el caso del Estratega sale del expediente** (pasa `validaCaso`, nada inventado).
- **el choque sale de la boca del cliente**: cada choque cita la respuesta del pre-mortem; un peso que no se dio queda
  ausente, nunca igual por defecto.
- **la falla plantada se ve antes de recomendar**: el revendedor de la pyme sintética se va en el mes 8, y la opción
  recomendada no es la que solo mira el base.
- **el agente no elige y nadie fuera de la mesa paga**: escoge quien decide, con su cita, y una opción bajo el piso de
  un eslabón fuera de la mesa nunca sale recomendada.

## PLAN DE ORQUESTACIÓN (compilado con `grafo2plan.py`, no improvisado)

> El modelo de cada subagente sale de `.claude/routing-modelos.json` (C8), no de la etiqueta «Sonnet» del plan. Lo que
> decide sobre riesgo (supervisor, casos-trampa, propuestas de gobernanza) no se abarata.

### Fase 1 · ⚡ GRUPOS EN PARALELO

**→ produce `Mapa pieza → letra NOVA / finanzas / trazabilidad: qué aporta cada herramienta, en qué formato, qué falta`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **leer contrato, entradas y salidas; clasificar qué aporta a N/O/V/A, finanzas y trazabilidad** (desde tools/asesor-ventas: insights citados de reuniones diarizadas (dolor, objeción, señal, presupuesto, stakeholders), sin LLM)
- ◆ spawnear subagente (Sonnet) · **leer contrato, entradas y salidas; clasificar qué aporta a N/O/V/A, finanzas y trazabilidad** (desde tools/crecimiento-demostrado: revenue bridge, LMDI, permutación y kernel Γ⊢φ sobre CFDI, con agente A2A)
- ◆ spawnear subagente (Sonnet) · **leer contrato, entradas y salidas; clasificar qué aporta a N/O/V/A, finanzas y trazabilidad** (desde tools/oraculo-empresarial: respuestas de la empresa desde sus documentos, cifra calculada y regla citada)
- ◆ spawnear subagente (Sonnet) · **leer contrato, entradas y salidas; clasificar qué aporta a N/O/V/A, finanzas y trazabilidad** (desde tools/grafo-conocimiento + tools/conocimiento: veredicto determinista con regla citada, sin regla = sin veredicto)
- ◆ spawnear subagente (Sonnet) · **leer contrato, entradas y salidas; clasificar qué aporta a N/O/V/A, finanzas y trazabilidad** (desde landing-nicho (nichos, promesas con fuente, marca blanca, trío), pymes-marketing, ventas-whatsapp (vehículo y atribución))
- ◆ spawnear subagente (Sonnet) · **leer contrato, entradas y salidas; clasificar qué aporta a N/O/V/A, finanzas y trazabilidad** (desde Ágora (presupuesto, compromisos, costos, contabilidad) y la contabilidad de tokens (coste null ≠ 0))
- ◆ spawnear subagente (Sonnet) · **leer contrato, entradas y salidas; clasificar qué aporta a N/O/V/A, finanzas y trazabilidad** (desde trío (orquestador, ejecutor, supervisor), sala-a2a (aprobación con sesión y huella), capa, trayectorias)
- ◆ spawnear subagente (Sonnet) · **leer contrato, entradas y salidas; clasificar qué aporta a N/O/V/A, finanzas y trazabilidad** (desde tools/estratega-360: términos entre socios, aliados y holding (rev share, comisión de origen, regalías, cap table) desde un caso validado con Zod (validaCaso); determinista, sin LLM; rangos del catálogo por giro que firma el laboratorio (la 0.1.1, firmada, fija los multiplicadores de la cap table, PR #353; lo demás, supuesto del motor, dicho))
- ◆ spawnear subagente (Sonnet) · **qué pregunta de new-app y qué campo del esquema del analista cierra cada hueco de cada pieza** (desde Descubrimiento que ya existe: las 8 preguntas de new-app (dolor, costo, solución, flujo, usuario, datos, KPI, destino) y el esquema del analista-producto (D-nn dolor citado → CU-nn caso de uso: quién, momento, intenta, impide, cuesta); hoy solo sobre el repo, nunca sobre un cliente)
- ◆ spawnear subagente (Sonnet) · **cómo entra una herramienta nueva al contrato único (A2A, MCP y CLI de un solo esquema)** (desde tools/plataforma (t25, #350): un contrato por herramienta → skills de la Agent Card A2A, tools/list del MCP y --help del CLI; inquilino y RBAC del token; lo que aplica algo pasa por sala-a2a. Hoy lo usan Oráculo y Estudio)

**→ produce `Marca blanca por inquilino: marca y textos por token, dos inquilinos (Turno 25 y una agencia ficticia con la pyme sintética)`**
- ◆ spawnear subagente (Sonnet) · **marca y textos por inquilino, desde el token** (desde landing-nicho (nichos, promesas con fuente, marca blanca, trío), pymes-marketing, ventas-whatsapp (vehículo y atribución))

**→ produce `Estratega 360 con la enmienda de escenarios (spec 017, RF-44 a RF-69): choques, pérdida de equilibrio y de caja por opción, piso y techo por eslabón, recomendación con pesos o por dominancia, búsqueda en todos los escenarios (10 s probar, 60 s buscar, determinista al cortarse). Construido en la fase 7 de la spec 017 (PR #356, sobre el #354): falta su estreno en main`**
- ▸ correr script (determinista) · **ya en main (#356): correr su suite (escenarios, elección, cadena) y la tabla del 2026-11-23; se importa, no se toca ni se reimplementa** (desde tools/estratega-360: términos entre socios, aliados y holding (rev share, comisión de origen, regalías, cap table) desde un caso validado con Zod (validaCaso); determinista, sin LLM; rangos del catálogo por giro que firma el laboratorio (la 0.1.1, firmada, fija los multiplicadores de la cap table, PR #353; lo demás, supuesto del motor, dicho))

**Gates al cerrar la fase:**
- ↻ nada se reimplementa [gris] — referencia: cada pieza con fila: aporte, formato, hueco; lo que ya existe se importa, no se copia (pide/responde del trío, esquema del analista, contrato de la plataforma, validaCaso del Estratega, la evaluación por escenarios del Estratega)
- ↻ aislamiento de inquilinos [gris] — referencia: prueba cruzada: un inquilino nunca ve marca, hechos ni estrategia del otro
- ↻ la enmienda del Estratega, medida [ambar] — referencia: la tabla del 2026-11-23 (partes en banda en base, conservador y agresivo: Ceiba 10/9/9, taller 5/3/3, red dental 3/6/2) reproducida antes de tocar la búsqueda; RF-44 a RF-69 con su prueba en la suite del Estratega; RNF-8 y RNF-9 medidos con Ceiba; RNF-10 con un corte forzado, dos veces. Medido el 2026-11-24 en el PR #356: tabla reproducida, RNF-8 0.04 s, RNF-9 26.4 s, RNF-10 con corte a 60 corridas

### Fase 2

**→ produce `Pyme sintética de 1 a 10 personas con la verdad PLANTADA y sellada: CFDI, reuniones, conversaciones, costos y el guion observable de la dueña para la entrevista (con «no sé»), semilla fija; en su cadena, una falla plantada que solo un pre-mortem destapa (el revendedor se va en el mes 8)`**
- ▸ correr script (determinista) · **sembrar con semilla en los formatos que leen las piezas; sellar la verdad aparte** (desde Mapa pieza → letra NOVA / finanzas / trazabilidad: qué aporta cada herramienta, en qué formato, qué falta)

**Gates al cerrar la fase:**
- ↻ la verdad plantada no se filtra [gris] — referencia: una prueba falla si el código bajo prueba importa o lee el archivo de verdad; misma semilla → mismos datos

### Fase 3

**→ produce `Inventario de la base de conocimiento por inquilino: cada fuente con ruta, huella y qué afirma; lo ausente, declarado`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **inventariar con procedencia; ausente ≠ cero** (desde Base de conocimiento de Turno 25 (la casa): marca, índice de productos, manifiestos, docs, promesas y nichos de landing-nicho)
- ◆ spawnear subagente (Sonnet) · **qué fuente alimenta qué pieza** (desde Mapa pieza → letra NOVA / finanzas / trazabilidad: qué aporta cada herramienta, en qué formato, qué falta)
- ▸ correr script (determinista) · **inventario del inquilino sintético** (desde Pyme sintética de 1 a 10 personas con la verdad PLANTADA y sellada: CFDI, reuniones, conversaciones, costos y el guion observable de la dueña para la entrevista (con «no sé»), semilla fija; en su cadena, una falla plantada que solo un pre-mortem destapa (el revendedor se va en el mes 8))

**Gates al cerrar la fase:**
- ↻ procedencia o nada [gris] — referencia: 100 % de fuentes con ruta y huella; lo que falta (p. ej. ingresos de Turno 25) dicho como ausente, nunca como cero

### Fase 4

**→ produce `Entrevista de descubrimiento por A2A: Task multi-turno en INPUT_REQUIRED (pide/responde del trío); cada pregunta sale de un hueco del expediente (new-app, letras NOVA, plan de vida del Estratega) y cada respuesta entra con huella`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **banco de preguntas: cada pregunta ligada al campo del expediente que cierra y a la pieza que lo lee** (desde Mapa pieza → letra NOVA / finanzas / trazabilidad: qué aporta cada herramienta, en qué formato, qué falta)
- ▸ correr script (determinista) · **los huecos: solo se pregunta lo que el inventario no trae** (desde Inventario de la base de conocimiento por inquilino: cada fuente con ruta, huella y qué afirma; lo ausente, declarado)
- ▸ correr script (determinista) · **la dueña sintética contesta desde su guion observable; la verdad sellada no se lee** (desde Pyme sintética de 1 a 10 personas con la verdad PLANTADA y sellada: CFDI, reuniones, conversaciones, costos y el guion observable de la dueña para la entrevista (con «no sé»), semilla fija; en su cadena, una falla plantada que solo un pre-mortem destapa (el revendedor se va en el mes 8))
- ◆ subagente con scripts · **reusar pide/responde del trío (INPUT_REQUIRED con la pregunta, la respuesta en la misma tarea); nada se reimplementa** (desde trío (orquestador, ejecutor, supervisor), sala-a2a (aprobación con sesión y huella), capa, trayectorias)
- ▸ correr script (determinista) · **el inquilino sale del token: la entrevista habla con la marca de quien revende** (desde Marca blanca por inquilino: marca y textos por token, dos inquilinos (Turno 25 y una agencia ficticia con la pyme sintética))

**Gates al cerrar la fase:**
- ↻ la pregunta sale del hueco [gris] — referencia: cada pregunta apunta a un campo ausente del expediente; cero preguntas sobre lo ya contestado o inventariado; preguntas ≤ huecos; la tarea sigue en INPUT_REQUIRED con la siguiente pregunta, sin contestar de cero cada mensaje
- ↻ la palabra del cliente no sale [gris] — referencia: las respuestas literales no salen de la máquina; si un modelo redacta la pregunta, solo ve el campo ausente y hechos seudonimizados; con el modelo apagado la entrevista sigue con preguntas de plantilla

### Fase 5

**→ produce `Escenarios del inquilino: los choques que salen del pre-mortem de la entrevista («imagina que dentro de un año esto salió mal: ¿qué pasó?»), cada uno con mes, tamaño y la respuesta que lo origina; los pesos y el tope de caja de quien decide; los eslabones futuros de su cadena con lo que ganarían en otra parte`**
- ◆ subagente con scripts · **pre-mortem: el agente estructura cada respuesta en un choque con mes y tamaño y quien decide lo confirma; pesos, tope de caja y eslabones futuros con su fuente; «no sé» queda ausente, nunca un peso igual inventado** (desde Entrevista de descubrimiento por A2A: Task multi-turno en INPUT_REQUIRED (pide/responde del trío); cada pregunta sale de un hueco del expediente (new-app, letras NOVA, plan de vida del Estratega) y cada respuesta entra con huella)

**Gates al cerrar la fase:**
- ↻ el choque sale de la boca del cliente [gris] — referencia: cada choque cita la respuesta del pre-mortem que lo origina, con huella; ninguno inventado; un peso o un tope que no se dio queda ausente, nunca igual por defecto; cada eslabón futuro con lo que ganaría en otra parte y su fuente, o desconocido

### Fase 6

**→ produce `Expediente por inquilino: un solo registro del cliente (identidad, giro, marca, fuentes inventariadas y respuestas de la entrevista), cada dato con fuente y huella, lo ausente declarado; todas las piezas leen de aquí, ninguna guarda su propia copia del cliente`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ▸ correr script (determinista) · **cada respuesta entra con su pregunta y su huella; «no sé» queda ausente, nunca cero** (desde Entrevista de descubrimiento por A2A: Task multi-turno en INPUT_REQUIRED (pide/responde del trío); cada pregunta sale de un hueco del expediente (new-app, letras NOVA, plan de vida del Estratega) y cada respuesta entra con huella)
- ▸ correr script (determinista) · **cada fuente inventariada entra con ruta y huella** (desde Inventario de la base de conocimiento por inquilino: cada fuente con ruta, huella y qué afirma; lo ausente, declarado)
- ◆ subagente con scripts · **un solo esquema del cliente con identidad única; cada campo dice qué pieza lo lee** (desde Mapa pieza → letra NOVA / finanzas / trazabilidad: qué aporta cada herramienta, en qué formato, qué falta)
- ▸ correr script (determinista) · **choques, pesos, tope y eslabones futuros entran con su pregunta y su huella** (desde Escenarios del inquilino: los choques que salen del pre-mortem de la entrevista («imagina que dentro de un año esto salió mal: ¿qué pasó?»), cada uno con mes, tamaño y la respuesta que lo origina; los pesos y el tope de caja de quien decide; los eslabones futuros de su cadena con lo que ganarían en otra parte)

**Gates al cerrar la fase:**
- ↻ un cliente, una captura [gris] — referencia: cada dato del cliente se captura una vez: ninguna pieza pide un campo que el expediente ya tiene (barrido de las entradas de cada pieza contra el expediente); cada dato con fuente y huella; lo ausente, dicho

### Fase 7 · ⚡ GRUPOS EN PARALELO

**→ produce `Hechos normalizados con procedencia (fuente → hecho → huella), por inquilino`**
- ▸ correr script (determinista) · **correr cada pieza sobre lo que el expediente le da (asesor sobre reuniones, oráculo sobre documentos, crecimiento sobre CFDI) y normalizar con huella** (desde Expediente por inquilino: un solo registro del cliente (identidad, giro, marca, fuentes inventariadas y respuestas de la entrevista), cada dato con fuente y huella, lo ausente declarado; todas las piezas leen de aquí, ninguna guarda su propia copia del cliente)

**→ produce `Términos de la red del inquilino (Estratega 360): el caso del Estratega derivado del expediente y validado con su Zod; lo que gana la agencia que revende, los socios y los aliados, en banda o con el supuesto dicho`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ▸ correr script (determinista) · **derivar el caso del Estratega y validarlo con su Zod; lo que falta va como supuesto dicho, nunca inventado** (desde Expediente por inquilino: un solo registro del cliente (identidad, giro, marca, fuentes inventariadas y respuestas de la entrevista), cada dato con fuente y huella, lo ausente declarado; todas las piezas leen de aquí, ninguna guarda su propia copia del cliente)
- ▸ correr script (determinista) · **determinar los términos con el catálogo de rangos (firmado o supuesto del motor, dicho)** (desde tools/estratega-360: términos entre socios, aliados y holding (rev share, comisión de origen, regalías, cap table) desde un caso validado con Zod (validaCaso); determinista, sin LLM; rangos del catálogo por giro que firma el laboratorio (la 0.1.1, firmada, fija los multiplicadores de la cap table, PR #353; lo demás, supuesto del motor, dicho))

**Gates al cerrar la fase:**
- ↻ sin cita no hay hecho [gris] — referencia: cada hecho con fuente + huella; un hecho sin procedencia hace fallar la suite
- ↻ el caso del Estratega sale del expediente [gris] — referencia: el caso derivado pasa validaCaso; cada valor viene del expediente o va como supuesto dicho; lo que el catálogo firmado no fija dice «supuesto del motor»

### Fase 8 · ⚡ GRUPOS EN PARALELO

**→ produce `Kernel bayesiano determinista: priors con fuente, posteriors por etapa/canal/oferta, Thompson para adquisición, decisión por pérdida esperada`**
- ▸ correr script (determinista) · **priors declarados + verosimilitud de eventos → posteriors** (desde Hechos normalizados con procedencia (fuente → hecho → huella), por inquilino)

**→ produce `Unit economics por combinación NOVA en centavos: CAC, LTV, payback, margen, runway y costo de agentes, cada cifra derivada`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ▸ correr script (determinista) · **derivar unit economics con el kernel de crecimiento-demostrado y Ágora** (desde Hechos normalizados con procedencia (fuente → hecho → huella), por inquilino)
- ▸ correr script (determinista) · **rev share y comisiones de la red entran al unit economics en centavos** (desde Términos de la red del inquilino (Estratega 360): el caso del Estratega derivado del expediente y validado con su Zod; lo que gana la agencia que revende, los socios y los aliados, en banda o con el supuesto dicho)

**→ produce `Casos de uso vivos por inquilino: dolor citado al cliente (respuesta o segmento de reunión) → caso de uso con el esquema y el verificador del analista; deterministas, se rehacen tras cada respuesta`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ▸ correr script (determinista) · **dolor citado → caso de uso: quién, momento, intenta, impide, cuesta** (desde Hechos normalizados con procedencia (fuente → hecho → huella), por inquilino)
- ▸ correr script (determinista) · **importar el esquema y el verificador del analista; no se copian** (desde Descubrimiento que ya existe: las 8 preguntas de new-app (dolor, costo, solución, flujo, usuario, datos, KPI, destino) y el esquema del analista-producto (D-nn dolor citado → CU-nn caso de uso: quién, momento, intenta, impide, cuesta); hoy solo sobre el repo, nunca sobre un cliente)

**→ produce `Elección de la estrategia: 2 o 3 opciones del Estratega probadas en los escenarios del inquilino, con sus dos pérdidas y su peor escenario, en la misma Task A2A; quien decide escoge con su cita textual y el agente no elige`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ▸ correr script (determinista) · **el caso del Estratega derivado del expediente, con sus choques y sus eslabones futuros** (desde Términos de la red del inquilino (Estratega 360): el caso del Estratega derivado del expediente y validado con su Zod; lo que gana la agencia que revende, los socios y los aliados, en banda o con el supuesto dicho)
- ▸ correr script (determinista) · **probar las opciones en todos los escenarios y buscar la de menor pérdida esperada; con pesos ordena, sin pesos solo recomienda la que domina** (desde Estratega 360 con la enmienda de escenarios (spec 017, RF-44 a RF-69): choques, pérdida de equilibrio y de caja por opción, piso y techo por eslabón, recomendación con pesos o por dominancia, búsqueda en todos los escenarios (10 s probar, 60 s buscar, determinista al cortarse). Construido en la fase 7 de la spec 017 (PR #356, sobre el #354): falta su estreno en main)
- ▸ correr script (determinista) · **pesos y tope de caja de quien decide; sin pesos no se ordena, sin tope se dice** (desde Expediente por inquilino: un solo registro del cliente (identidad, giro, marca, fuentes inventariadas y respuestas de la entrevista), cada dato con fuente y huella, lo ausente declarado; todas las piezas leen de aquí, ninguna guarda su propia copia del cliente)

**Gates al cerrar la fase:**
- ↻ determinista y honesto [gris] — referencia: misma semilla → mismo posterior; cada prior con fuente o declarado débil; con datos insuficientes responde «no medido»
- ↻ cada cifra derivada [gris] — referencia: centavos enteros; cierra al centavo; el kernel verifica cada derivación; costo de agentes desde la contabilidad con null ≠ 0
- ↻ caso de uso con cita del cliente [gris] — referencia: cada caso cita ≥1 respuesta o segmento del inquilino con huella (verificador del analista); mismo expediente → mismos casos; una respuesta con dolor nuevo cambia los casos (antes/después) y una sin dolor no los mueve
- ↻ la falla plantada se ve antes de recomendar [gris] — referencia: en la pyme sintética el revendedor se va en el mes 8: la opción recomendada no es la que solo mira el base, y la estrategia dice por qué; contraprueba: sin ese choque, la recomendación vuelve a la del base
- ↻ el agente no elige y nadie fuera de la mesa paga [gris] — referencia: la Task queda en INPUT_REQUIRED con 2 o 3 opciones hasta la cita textual de quien decide; sin pesos solo se recomienda la que domina; una opción que deja a un eslabón fuera de la mesa debajo de su piso nunca sale recomendada (contraprueba sembrada); un piso desconocido no se recomienda

### Fase 9 · ⚡ GRUPOS EN PARALELO

**→ produce `Calibración contra la verdad plantada: cobertura de intervalos, recuperación de parámetros, regret de la asignación`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ▸ correr script (determinista) · **réplicas con semilla contra la verdad plantada** (desde Kernel bayesiano determinista: priors con fuente, posteriors por etapa/canal/oferta, Thompson para adquisición, decisión por pérdida esperada)
- ▸ correr script (determinista) · **leer la verdad sellada SOLO aquí** (desde Pyme sintética de 1 a 10 personas con la verdad PLANTADA y sellada: CFDI, reuniones, conversaciones, costos y el guion observable de la dueña para la entrevista (con «no sé»), semilla fija; en su cadena, una falla plantada que solo un pre-mortem destapa (el revendedor se va en el mes 8))
- ▸ correr script (determinista) · **¿salen los dolores plantados como casos de uso?** (desde Casos de uso vivos por inquilino: dolor citado al cliente (respuesta o segmento de reunión) → caso de uso con el esquema y el verificador del analista; deterministas, se rehacen tras cada respuesta)
- ▸ correr script (determinista) · **¿se ve la falla plantada antes de recomendar?** (desde Elección de la estrategia: 2 o 3 opciones del Estratega probadas en los escenarios del inquilino, con sus dos pérdidas y su peor escenario, en la misma Task A2A; quien decide escoge con su cita textual y el agente no elige)

**→ produce `Diagnóstico NOVA por inquilino: Nicho, Oferta, Vehículo, Adquisición, cada letra con evidencia y huecos dichos`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ subagente con scripts · **el agente estructura, el kernel decide** (desde Hechos normalizados con procedencia (fuente → hecho → huella), por inquilino)
- ▸ correr script (determinista) · **probabilidad posterior de cada hipótesis de nicho/oferta/canal** (desde Kernel bayesiano determinista: priors con fuente, posteriors por etapa/canal/oferta, Thompson para adquisición, decisión por pérdida esperada)
- ▸ correr script (determinista) · **viabilidad económica de cada combinación** (desde Unit economics por combinación NOVA en centavos: CAC, LTV, payback, margen, runway y costo de agentes, cada cifra derivada)
- ▸ correr script (determinista) · **N y O se apoyan en casos de uso citados: quién sufre qué y qué le impide resolverlo** (desde Casos de uso vivos por inquilino: dolor citado al cliente (respuesta o segmento de reunión) → caso de uso con el esquema y el verificador del analista; deterministas, se rehacen tras cada respuesta)
- ▸ correr script (determinista) · **el Vehículo de socio de marca blanca con sus términos en banda** (desde Términos de la red del inquilino (Estratega 360): el caso del Estratega derivado del expediente y validado con su Zod; lo que gana la agencia que revende, los socios y los aliados, en banda o con el supuesto dicho)

**Gates al cerrar la fase:**
- ↻ recupera lo plantado [gris] — referencia: intervalos creíbles del 90 % cubren el valor plantado entre 85 y 95 % de ≥200 réplicas; la asignación converge al canal plantado como mejor; regret decreciente; los dolores que la dueña dice en su guion salen como casos de uso citados (≥ 90 %) y ninguno inventado
- ↻ cada letra con evidencia [gris] — referencia: N, O, V y A con al menos un hecho citado cada una, o el hueco dicho con la siguiente pregunta para cerrarlo

### Fase 10

**→ produce `Estrategia de growth NOVA + GTM: posicionamiento, precio, motion, experimentos con hipótesis bayesianas, metas con intervalo, presupuesto`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ subagente con scripts · **narrar con restricción: números ⊆ hechos verificados** (desde Diagnóstico NOVA por inquilino: Nicho, Oferta, Vehículo, Adquisición, cada letra con evidencia y huecos dichos)
- ▸ correr script (determinista) · **la estrategia NOVA usa la opción escogida; sin elección, los términos de la red quedan propuestos, no recomendados** (desde Elección de la estrategia: 2 o 3 opciones del Estratega probadas en los escenarios del inquilino, con sus dos pérdidas y su peor escenario, en la misma Task A2A; quien decide escoge con su cita textual y el agente no elige)

**Gates al cerrar la fase:**
- ↻ el modelo estructura, el kernel decide [gris] — referencia: con el modelo apagado salen las mismas cifras y decisiones (solo cambia la redacción) o «no medido»
- ↻ números ⊆ hechos; nada causal sin experimento [gris] — referencia: todo número del texto está en los hechos verificados; toda afirmación causal es hipótesis con su experimento

### Fase 11 · ⚡ GRUPOS EN PARALELO

**→ produce `Veredicto del supervisor independiente: re-ejecuta y rechaza cifra no derivada, promesa sin fuente, causalidad sin experimento, dato fuera de perímetro`**
- ◆ spawnear subagente (Sonnet) · **supervisor DEDICADO re-ejecuta de cero, sin creerle al ejecutor** (desde Estrategia de growth NOVA + GTM: posicionamiento, precio, motion, experimentos con hipótesis bayesianas, metas con intervalo, presupuesto)

**→ produce `Motor de operación agent-first: la estrategia hecha runbook, cada paso con actor, dry-run por defecto, eventos que actualizan posteriors`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **derivar el runbook: paso, actor, entrada, salida, regla de gate** (desde Estrategia de growth NOVA + GTM: posicionamiento, precio, motion, experimentos con hipótesis bayesianas, metas con intervalo, presupuesto)
- ◆ subagente con scripts · **reusar trío y capa; nada se reimplementa** (desde trío (orquestador, ejecutor, supervisor), sala-a2a (aprobación con sesión y huella), capa, trayectorias)

**Gates al cerrar la fase:**
- ↻ el supervisor rechaza lo sembrado mal [gris] — referencia: ≥10 casos-trampa (cifra inventada, promesa sin fuente, causalidad, dato de tercero, marca de otro inquilino) rechazados todos; contraprueba que rompe y vuelve a verde

### Fase 12 · ⚡ GRUPOS EN PARALELO

**→ produce `Cola HIL: lo irreversible espera aprobación con sesión y huella, operable desde Claude Code Remote Control`**
- ▸ correr script (determinista) · **todo irreversible se encola con su huella** (desde Motor de operación agent-first: la estrategia hecha runbook, cada paso con actor, dry-run por defecto, eventos que actualizan posteriors)

**→ produce `Agente A2A del producto: Agent Card, JSON-RPC y Tasks (entrevista, casos de uso, estrategia, siguiente decisión) generados del contrato de tools/plataforma, SDK pineado, solo local`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **exponer estrategia y siguiente decisión como Tasks** (desde Motor de operación agent-first: la estrategia hecha runbook, cada paso con actor, dry-run por defecto, eventos que actualizan posteriors)
- ▸ correr script (determinista) · **el inquilino sale del token, nunca de la petición** (desde Marca blanca por inquilino: marca y textos por token, dos inquilinos (Turno 25 y una agencia ficticia con la pyme sintética))
- ▸ correr script (determinista) · **las skills salen del contrato único, no se escriben a mano** (desde tools/plataforma (t25, #350): un contrato por herramienta → skills de la Agent Card A2A, tools/list del MCP y --help del CLI; inquilino y RBAC del token; lo que aplica algo pasa por sala-a2a. Hoy lo usan Oráculo y Estudio)
- ◆ spawnear subagente (Sonnet) · **exponer la entrevista como Task multi-turno** (desde Entrevista de descubrimiento por A2A: Task multi-turno en INPUT_REQUIRED (pide/responde del trío); cada pregunta sale de un hueco del expediente (new-app, letras NOVA, plan de vida del Estratega) y cada respuesta entra con huella)
- ▸ correr script (determinista) · **los casos de uso del inquilino como artefacto de la tarea** (desde Casos de uso vivos por inquilino: dolor citado al cliente (respuesta o segmento de reunión) → caso de uso con el esquema y el verificador del analista; deterministas, se rehacen tras cada respuesta)
- ◆ spawnear subagente (Sonnet) · **presentar las opciones en la misma Task (INPUT_REQUIRED) y registrar la elección con la cita textual de quien decide** (desde Elección de la estrategia: 2 o 3 opciones del Estratega probadas en los escenarios del inquilino, con sus dos pérdidas y su peor escenario, en la misma Task A2A; quien decide escoge con su cita textual y el agente no elige)

**Gates al cerrar la fase:**
- ↻ nada irreversible sin firma [gris] — referencia: enviar, cobrar o publicar quedan en dry-run hasta aprobación con sesión y huella; una huella distinta se rechaza
- ↻ contrato A2A [gris] — referencia: Agent Card válida generada del contrato de tools/plataforma (su prueba de contrato en verde), SDK pineado, cada respuesta como estado de tarea, la entrevista multi-turno en la misma tarea; solo en local

### Fase 13 · ⚡ GRUPOS EN PARALELO

**→ produce `Bitácora de un ciclo completo con actor por paso y el ratio de automatización calculado por script`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ▸ correr script (determinista) · **correr un ciclo completo en dry-run con eventos sintéticos** (desde Motor de operación agent-first: la estrategia hecha runbook, cada paso con actor, dry-run por defecto, eventos que actualizan posteriors)
- ◆ subagente con scripts · **aprobación de prueba en el inquilino sintético; en Turno 25 queda pendiente para el laboratorio** (desde Cola HIL: lo irreversible espera aprobación con sesión y huella, operable desde Claude Code Remote Control)

**→ produce `Producto: fila del índice, manifiesto en productos/, README product first, inventario`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **manifiesto, fila del índice, README, inventario** (desde Agente A2A del producto: Agent Card, JSON-RPC y Tasks (entrevista, casos de uso, estrategia, siguiente decisión) generados del contrato de tools/plataforma, SDK pineado, solo local)
- ◆ spawnear subagente (Sonnet) · **la composición de marca blanca en el manifiesto** (desde Marca blanca por inquilino: marca y textos por token, dos inquilinos (Turno 25 y una agencia ficticia con la pyme sintética))
- ▸ correr script (determinista) · **sin veredicto verde no hay producto** (desde Veredicto del supervisor independiente: re-ejecuta y rechaza cifra no derivada, promesa sin fuente, causalidad sin experimento, dato fuera de perímetro)

**Gates al cerrar la fase:**
- ↻ 95 % automático, medido [gris] — referencia: ratio = pasos automáticos / pasos totales ≥ 0.95, calculado por script sobre el ciclo de operación, que empieza con el expediente cerrado; cada paso humano lo exige una regla (irreversible), no una falla. Contestar la entrevista es entrada del cliente, no operación: se mide aparte con preguntas ≤ huecos (L19). Escoger entre las opciones de la estrategia también es del cliente: no cuenta como paso de operación
- ↻ productizable de verdad [gris] — referencia: verifica:productos, verifica:inventario y validate en verde

### Fase 14

**→ produce `Propuestas sin firmar: AISIA del producto (C4), C3 de la superficie A2A, CDC de prompts y clases de routing nuevas`**
- ◆ spawnear subagente (Sonnet) · **redactar AISIA, C3 y CDC como propuestas fuera del registro** (desde Producto: fila del índice, manifiesto en productos/, README product first, inventario)

**Gates al cerrar la fase:**
- ↻ el agente no firma [gris] — referencia: AISIA, C3 y CDC como propuestas fuera del registro; ninguna entrada «pendiente» en la bitácora CDC

### Fase 15

**→ produce `Evidencia: capturas Playwright, salida de los gates, reporte de decisiones, lo que podría estar mal, post-mortem`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ subagente con scripts · **Playwright sobre las pantallas de los dos inquilinos** (desde Producto: fila del índice, manifiesto en productos/, README product first, inventario)
- ▸ correr script (determinista) · **pegar el reporte de calibración** (desde Calibración contra la verdad plantada: cobertura de intervalos, recuperación de parámetros, regret de la asignación)
- ▸ correr script (determinista) · **pegar el ratio de automatización y su desglose** (desde Bitácora de un ciclo completo con actor por paso y el ratio de automatización calculado por script)
- ▸ correr script (determinista) · **listar lo que espera firma** (desde Propuestas sin firmar: AISIA del producto (C4), C3 de la superficie A2A, CDC de prompts y clases de routing nuevas)

## LIBERTAD TÉCNICA

Tú eliges arquitectura, modelos estadísticos, estructura de herramientas y pantallas: probablemente sabes mejor que yo
qué conviene. Beta-Binomial por etapa, Gamma-Poisson para la llegada de leads, Thompson para repartir presupuesto o
pérdida esperada para decidir son sugerencias descartables. Lo mismo vale para el nombre y la forma de las
herramientas nuevas. Solo manda la sección RESTRICCIONES REALES. Optimiza por el mejor resultado, no por el camino más
corto, y **nada se reimplementa**: lo que ya existe se importa.

## INVESTIGA ANTES DE CONSTRUIR

- 2-3 referencias world-class de **growth bayesiano y experimentación** (asignación de presupuesto por canal,
  calibración, decisión bajo incertidumbre) y de **GTM para solopreneurs / productized services**.
- El contrato y las pruebas de cada pieza de la tabla de arriba, antes de tocar nada (fase 1 del plan).
- `docs/CREAR-UNA-HERRAMIENTA.md`, `docs/EMPAQUETAR-HERRAMIENTA.md`, `productos/CONCEPTO.md`,
  `.claude/gobernanza/GOBERNANZA.md` y `docs/goals/landing-nicho.md` (el goal hermano: marca blanca + trío).
- 2-3 referencias world-class de **entrevistas de descubrimiento** (cómo preguntar por el pasado y no por opiniones,
  la entrevista de jobs to be done) para decidir el orden y la forma de las preguntas.
- Para la enmienda: `tools/trio/src/a2a/` (pide/responde), `tools/plataforma/src/contratos/` y su prueba de contrato,
  `.claude/skills/analista-producto/esquema.md` y su verificador, `.claude/skills/new-app/SKILL.md` (las 8
  preguntas), `tools/estratega-360/src/caso.ts` (`validaCaso`), `.claude/specs/017-estratega-360/` (TAR-11 y TAR-17)
  y la CDC-3 de `docs/goals/estratega-360-propuestas-cdc.md` (el prompt de la entrevista del Estratega: el de este
  goal la absorbe o la reemplaza, no conviven dos).
- Para la enmienda de escenarios: el pre-mortem (Gary Klein, «Performing a Project Premortem», HBR, 2007), la decisión
  robusta bajo incertidumbre profunda (Robust Decision Making, RAND) y la restricción de participación de la teoría de
  contratos (el piso de cada eslabón). Y la spec 017 enmendada: RF-44 a RF-69, sus casos límite y su tabla C4.
- Reafirma el objetivo en una línea antes de cada edición grande.

## DEFINICIÓN DE HECHO (evidencia visible en la conversación)

El evaluador solo ve la conversación. Cada punto se demuestra pegando su salida:

1. **Gates**: la salida de `npm run validate` completo en verde en el worktree, **después del commit**, con
   `verifica:productos` y `verifica:inventario` dentro.
2. **Lazos**: la salida de la suite nueva con los 26 lazos, cada uno con su prueba y una **contraprueba** (se rompe
   a propósito → rojo → se restaura → verde).
3. **Calibración**: el reporte pegado (cobertura por parámetro, recuperación, regret) sobre la pyme sintética.
4. **Turno 25**: la estrategia NOVA pegada en resumen, con cada cifra citada a su hecho y los huecos dichos
   (ingresos ausentes, no cero).
5. **Pyme sintética**: su estrategia bajo la marca de la agencia ficticia, y la comparación con la verdad plantada.
6. **Automatización**: el ratio de un ciclo completo calculado por script (≥ 0.95), con el desglose de cada paso
   humano y la regla que lo exige.
7. **HIL**: la cola de Turno 25 con lo pendiente (nada ejecutado), una aprobación de prueba en el inquilino sintético
   con su huella, y el rechazo de una huella distinta.
8. **A2A**: la Agent Card generada del contrato de la plataforma y una llamada JSON-RPC local con su Task y su estado.
9. **Entrevista**: en el inquilino sintético, una tarea JSON-RPC local que pasa por `INPUT_REQUIRED` con una pregunta,
   recibe la respuesta en la misma tarea y sigue con la siguiente, hasta cerrar; cada pregunta con el hueco que
   cierra. En Turno 25, la entrevista abierta con sus preguntas pendientes (ingresos, entre otras), sin contestar.
10. **Casos de uso**: los del inquilino sintético **antes y después** de una respuesta que trae un dolor nuevo, cada
    uno con su cita, y el mismo par con una respuesta sin dolor que no los mueve.
11. **Un cliente, una captura**: el barrido que muestra que ninguna pieza pide un dato que el expediente ya tiene, y
    el caso del Estratega derivado del expediente pasando `validaCaso`, con sus supuestos dichos.
12. **Escenarios y elección**: en el inquilino sintético, el pre-mortem dentro de la misma tarea con los choques que
    sacó, cada uno con su respuesta citada; la tarea en `INPUT_REQUIRED` con dos o tres opciones, sus dos pérdidas y
    su peor escenario; la falla plantada (el revendedor se va en el mes 8) vista antes de recomendar, con la
    contraprueba sin ese choque; y una opción que deja a un eslabón fuera de la mesa bajo su piso, marcada y no
    recomendada. En Turno 25, los pesos y el tope de caja quedan como preguntas abiertas, sin contestar.
13. **El Estratega en escenarios, como pieza**: su suite en verde en `main` (escenarios, elección y cadena, con la
    tabla del 2026-11-23); el goal no lo reconstruye ni lo cambia.
14. **Supervisor**: los ≥10 casos-trampa con su rechazo.
15. **Capturas Playwright** (CLI con la sintaxis verificada de las reglas del repo): la estrategia de cada inquilino
    con dos marcas distintas; un posterior **antes y después** de un evento, con la siguiente decisión cambiada; los
    casos de uso antes y después de una respuesta; las opciones de la elección con su peor escenario; la cola HIL.
16. **Reporte**: decisiones (qué elegiste y por qué), lo que podría estar mal (resuelto o declarado), propuestas que
    esperan firma, y el grafo JSON con sus estados actualizados.

## COMANDO DE VALIDACIÓN

- **Latido**, tras cada cambio grande: `npm run typecheck && npm run lint && npm run prueba:tools` más la suite nueva
  (declara su comando en el primer checkpoint). Pega la salida.
- **Cierre**: `npm ci --no-audit --no-fund` y luego `taskset -c 0-3 npm run validate` en el worktree, después del
  commit. Con 16 núcleos el validate se queda sin memoria; `0-3` es lo que terminó en verde.

## RESTRICCIONES REALES

- **Dónde**: worktree `.claude/worktrees/growth-nova`, rama `growth/nova-marca-blanca` desde `main`. Hay otras
  sesiones escribiendo en la carpeta principal: ahí no se hace switch, stash ni edición. Copia este spec y su grafo al
  worktree en el primer commit. Sin push ni PR: los abre el laboratorio.
- **Stack del repo** (Golden Path de `AGENTS.md`). El núcleo de toda herramienta nueva no importa React, Next ni
  Supabase. Zod en toda entrada, sin `any`, archivos ≤500 líneas, funciones ≤50.
- **C4, datos de terceros**: las palabras de un prospecto, los CFDI y las conversaciones de clientes no salen de la
  máquina. Un modelo de lenguaje, si se usa, solo ve hechos estructurados y seudonimizados, y nunca da una cifra ni un
  veredicto. Una certeza inventada que daña a un tercero no es firmable.
- **C1**: un prompt nuevo, una clase de routing, un skill o un modelo son CDC. Se dejan como **propuesta fuera del
  registro**; el agente no firma ni escribe «pendiente» en la bitácora. Modelos pineados; ninguna clase sin asignar.
- **C7**: sin `service_role` en las superficies de negocio.
- **Irreversibles**: nada se envía, cobra ni publica. Todo en dry-run; los CLI nuevos, dry-run por defecto.
- **A2A solo en local**. Exponerlo a un socio o a internet es gate humano con C3 + C4.
- **Sin canal de chat externo** de ningún tipo.
- **Secretos**: nunca se imprime un valor; presencia enmascarada.
- **Gasto de modelo**: ≤ US$20 en todo el goal, registrado en la contabilidad (null ≠ 0). Aviso al 80 %, alto al 100 %.
- **Inventario**: todo archivo nuevo con su asiento en `inventario/activos.json` y `npm run inventario:vista`.
- **La entrevista de Turno 25 la contesta el laboratorio.** El agente nunca contesta por él: sus preguntas quedan
  abiertas. Inventar una respuesta es inventar un dato del cliente.
- **El catálogo de rangos del Estratega no se toca**: lo llena y lo firma el laboratorio (TAR-11; la 0.1.1 fija
  solo los multiplicadores de la cap table). Lo que no fije dice «supuesto del motor».
- **El prompt de la entrevista, si usa modelo, es CDC** y absorbe la CDC-3 del Estratega como propuesta fuera del
  registro. Las preguntas de plantilla, sin modelo, no lo son.
- **El agente no elige la estrategia**: escoge quien decide, con su cita textual. Los pesos de los escenarios y el tope
  de caja no se inventan ni se reparten iguales por defecto; en Turno 25 los contesta el laboratorio.
- **Ningún eslabón fuera de la mesa paga la elección**: una opción que lo deja bajo su piso nunca sale recomendada, y
  con el piso desconocido tampoco. Es daño a un tercero: no es firmable.
- **El motor de escenarios es del Estratega y ya está en `main`** (#356): el goal usa `estrategiaEnEscenarios` tal
  cual. Cambiar el motor no es de este goal: va por la spec 017.

## RED DE SEGURIDAD

Detente y reporta el bloqueo si: el latido sale en rojo 3 veces seguidas por la misma causa; pasan 40 turnos sin que
un lazo nuevo pase a verde; o llega una decisión que solo toma el laboratorio (firmar, exponer, meter datos de un
tercero real, gastar por encima del tope).

## AL TERMINAR: post-mortem al grafo

1. Retrospectivo del ejecutor: fricciones, huecos, fallas, qué funcionó.
2. Cada hallazgo mapeado a un nodo, arista o lazo del grafo.
3. Los hallazgos se vuelven gates, reglas o estados; se actualiza el JSON y, si aplica, el skill del dominio.
4. Lo que funcionó se declara intocable.
