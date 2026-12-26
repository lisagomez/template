# Spec 037 — Growth NOVA de marca blanca, agent first: entrevista lo que falta, decide con evidencia y deja lo irreversible a una persona

> **Estado: retroactiva, pendiente de aprobación del laboratorio** (redactada el 2026-12-25).
> Registra el QUÉ del goal `docs/goals/growth-nova.md` (compilado el 2026-11-18, enmendado el 2026-11-22 y el
> 2026-11-24; topología en `docs/goals/growth-nova-grafo.json`), que se construyó el 2026-11-29 sin spec propia en la
> rama `growth/nova-marca-blanca` y entró a `main` con el #388. Lo construido es `tools/growth-nova` (paquete 0.1.0;
> contrato 0.4.0 al 2026-12-25). Evidencia: el reporte `docs/goals/growth-nova-reporte.md`, el mapa de piezas
> `docs/goals/growth-nova-mapa.md`, los JSON de `docs/goals/growth-nova-evidencia/`, los 26 lazos del grafo en verde
> y la suite de la herramienta, 242/242 en verde en este worktree el 2026-12-25. Firmados por el laboratorio el
> 2026-11-29: la AISIA con su C3 dentro (`.claude/gobernanza/AISIA-growth-nova.md`, solo laboratorio, loopback y
> dry-run) y el CDC de las siete reglas del supervisor (`.claude/gobernanza/BITACORA-CDC.md`, «capa A basta»).
>
> **Decisiones del laboratorio que trae el goal** (se conservan como decisiones, no se re-litigan):
> - 2026-11-18: producto de marca blanca más un primer caso de punta a punta. El primer caso es Turno 25 (real, sin
>   datos de terceros) más una pyme sintética con la verdad plantada y sellada, revendida por una agencia ficticia.
>   Ningún cliente real externo entra en el goal.
> - 2026-11-18: las cifras y los veredictos los da un motor determinista; un modelo de lenguaje, si se usa, solo
>   estructura y redacta.
> - 2026-11-22: el cliente entra por una entrevista de descubrimiento por A2A; lo que ingresa vive en un solo
>   expediente por inquilino; los casos de uso se rehacen con cada respuesta; Estratega 360, new-app y el analista de
>   producto entran como piezas, y la plataforma t25 es la tubería A2A.
> - 2026-11-24: la estrategia se elige en todos los escenarios: pre-mortem en la entrevista, las dos pérdidas sin
>   mezclar, el peor caso siempre a la vista, el agente no elige y ninguna opción que deje a un eslabón fuera de la
>   mesa bajo su piso se recomienda. El motor es del Estratega (spec 017, RF-44 a RF-69); la conversación, de aquí.
> - NOVA es Nicho, Oferta, Vehículo y Adquisición (la A la fijó el laboratorio el 2026-11-19, spec 017).
>
> **Lo que vive en la misma herramienta y no registra esta spec**: el análisis de anuncios de Meta (prueba A/B y
> ventas atribuidas frente a registradas) y su exposición por workspace, cuyo QUÉ está en la spec 019 (RF-97 a RF-105,
> RF-106 a RF-132), con los componentes del anuncio todavía sin requisito (ver «Dudas abiertas»); el cerebro de anuncios para clínicas dentales, cuyo QUÉ se acordó en el PRP-025 («basta
> este PRP», pregunta 7, decidida el 2026-12-06); la conexión de solo lectura con Meta, acordada en el PRP-026; y las
> fórmulas de Meta, que son de la spec 033. Su impacto sobre terceros sí entra aquí, citado de sus AISIA firmadas.

## Contexto y objetivo

Una empresa de una a diez personas no tiene quién le diga, con evidencia, dónde está su crecimiento, y una agencia que
quiere revendérselo con su marca tendría que capturar al mismo cliente tres a cinco veces: el repo ya tenía piezas que
leen reuniones, CFDI, documentos y reglas, pero cada una guardaba al cliente a su manera y lo que salía de una no
entraba a la siguiente (medido en `main` el 2026-11-22, sección «La enmienda del 2026-11-22» del goal). Tampoco había
entrevista de descubrimiento, expediente del cliente, casos de uso de un cliente, nada bayesiano ni una elección entre
opciones que mirara más de un escenario.

El objetivo es un producto de marca blanca, agent first, que entreviste por A2A solo lo que falta, junte todo en un
expediente con fuente y huella, rehaga los casos de uso con cada respuesta, diagnostique NOVA, proponga una
estrategia cuyo texto no lleve una cifra que no esté en los hechos, deje escoger a quien decide entre opciones probadas
en sus escenarios y opere casi solo: lo irreversible espera a una persona.

## Usuarios / actores

- **La agencia, el despacho o el consultor que revende** con su marca: da de alta a su cliente y conduce la entrevista.
- **El dueño de la empresa cliente** (o la agencia en su nombre): contesta la entrevista, pesa los escenarios, escoge
  entre las opciones con su cita y aprueba lo irreversible.
- **El laboratorio**: opera la cola de aprobaciones desde Claude Code Remote Control y es quien contesta la entrevista
  de Turno 25.
- **Los inquilinos del primer caso**: Turno 25 (la casa) y la Agencia Lumbre con su cliente Tostadora Bruma, ambas
  ficticias.
- **Los clientes del cliente** (cafeterías, suscriptores): no usan el sistema y no firman nada, pero sus palabras en
  reuniones y su RFC en los CFDI entran al expediente.
- **Los eslabones fuera de la mesa** (revendedor, agencia, especialista futuro): no negocian, y sus términos aparecen
  en las opciones.
- **El supervisor independiente**: re-ejecuta la estrategia de cero y la rechaza si no se sostiene.

## Historias de usuario

- H1: Como agencia, quiero abrir la entrevista de mi cliente con mi marca y ver sus casos de uso crecer mientras
  contesta, para venderle algo que reconoce como suyo.
- H2: Como dueño, quiero que solo me pregunten lo que no está en mis documentos, y que un «no sé» no se convierta en
  cero, para no contestar dos veces ni recibir cuentas falsas.
- H3: Como dueño, quiero contar qué podría salir mal dentro de un año y escoger entre dos o tres opciones con su peor
  escenario a la vista, para no apostar a un solo mundo.
- H4: Como dueño, quiero que cada número de mi estrategia salga de un hecho citado y cada causa venga con su
  experimento, para saber qué es medida y qué es apuesta.
- H5: Como laboratorio, quiero listar lo irreversible pendiente y aprobarlo o rechazarlo por su huella desde el
  teléfono, para que nada se publique, envíe o cobre sin mí.
- H6: Como laboratorio, quiero medir que el sistema recupera una verdad plantada antes de confiarle un cliente.
- H7: Como eslabón fuera de la mesa, quiero que ninguna opción recomendada me deje debajo de lo que ganaría en otra
  parte.
- H8: Como cliente del cliente, quiero que lo que dije en una reunión no salga del expediente.

## Requisitos funcionales (criterios de aceptación en EARS)

**Inquilinos y marca blanca**

- RF-1: EL SISTEMA tomará el inquilino solo del token de quien llama, nunca de un campo de la petición.
- RF-2: SI el token nombra un inquilino que no está registrado, ENTONCES EL SISTEMA responderá con un error y no usará
  la marca de ningún otro.
- RF-3: EL SISTEMA presentará la entrevista, los casos de uso y la estrategia con la marca y los textos del inquilino.
- RF-4: SI un inquilino pide la tarea, el expediente, los hechos o la estrategia de otro, ENTONCES EL SISTEMA responderá
  igual que si no existieran.

**Inventario y expediente**

- RF-5: CUANDO un inquilino entrega su paquete de fuentes, EL SISTEMA inventariará cada fuente con su ruta, su huella y
  lo que afirma.
- RF-6: EL SISTEMA guardará lo que ingresa el cliente (identidad, giro, marca, fuentes y respuestas) en un solo
  expediente por inquilino, cada dato con su fuente y su huella.
- RF-7: SI un campo no está en ninguna fuente ni en ninguna respuesta, ENTONCES EL SISTEMA lo declarará ausente y nunca
  lo tratará como cero.
- RF-8: EL SISTEMA no pedirá un dato que el expediente ya tiene, ni en la entrevista ni desde las piezas que lo leen.

**Entrevista de descubrimiento**

- RF-9: CUANDO se abre la entrevista, EL SISTEMA preguntará solo por campos ausentes del expediente, uno por pregunta.
- RF-10: EL SISTEMA no hará más preguntas que huecos tenía el expediente al abrir la entrevista.
- RF-11: CUANDO llega una respuesta, EL SISTEMA la guardará en el expediente con su pregunta y su huella.
- RF-12: MIENTRAS queden campos ausentes, EL SISTEMA dejará la misma tarea esperando respuesta con la siguiente
  pregunta, sin contestar de cero cada mensaje.
- RF-13: CUANDO la respuesta es «no sé», EL SISTEMA dejará el campo ausente.
- RF-14: SI una respuesta no se puede guardar, ENTONCES EL SISTEMA repreguntará el mismo campo diciendo el motivo.
- RF-15: SI después de tres repreguntas seguidas la respuesta sigue sin poderse guardar, ENTONCES EL SISTEMA cerrará la
  tarea y dirá qué campo quedó sin cerrar.
- RF-16: EL SISTEMA cerrará la entrevista con el pre-mortem: «imagina que dentro de un año esto salió mal: ¿qué pasó?».
- RF-17: EL SISTEMA no contestará la entrevista en nombre del cliente.
- RF-18: EL SISTEMA no sacará de la máquina las respuestas literales del cliente.
- RF-19: MIENTRAS no haya un modelo de lenguaje cableado con su CDC, EL SISTEMA formulará cada pregunta con su
  plantilla.
- RF-20: DONDE un modelo de lenguaje redacte las preguntas, EL SISTEMA solo le dará el campo ausente y hechos
  seudonimizados.

**Casos de uso vivos**

- RF-21: CUANDO una respuesta trae un dolor nuevo, EL SISTEMA rehará los casos de uso del inquilino con quién, en qué
  momento, qué intenta, qué se lo impide y cuánto le cuesta.
- RF-22: SI una respuesta no trae dolor, ENTONCES EL SISTEMA dejará los casos de uso sin cambio.
- RF-23: EL SISTEMA citará en cada caso de uso al menos una respuesta o un segmento de reunión del inquilino, con su
  huella.
- RF-24: EL SISTEMA nombrará en cada caso de uso el segmento que sufre el dolor, nunca a una persona.
- RF-25: CUANDO se calculan otra vez los casos de uso del mismo expediente, EL SISTEMA dará los mismos casos.

**Hechos, kernel bayesiano y finanzas**

- RF-26: EL SISTEMA guardará cada hecho con la fuente de la que sale y su huella.
- RF-27: SI un hecho llega sin fuente o con una huella que no corresponde a su fuente, ENTONCES EL SISTEMA lo rechazará.
- RF-28: EL SISTEMA declarará cada prior con su fuente o lo marcará como débil.
- RF-29: CUANDO se repite una corrida con la misma semilla, EL SISTEMA dará los mismos posteriors y las mismas
  decisiones.
- RF-30: SI los datos no alcanzan para estimar una cifra, ENTONCES EL SISTEMA responderá «no medido».
- RF-31: CUANDO un evento de la operación cambia la evidencia, EL SISTEMA actualizará los posteriors y recalculará la
  siguiente decisión de adquisición.
- RF-32: EL SISTEMA dará con cada decisión de adquisición la pérdida esperada de tomarla.
- RF-33: EL SISTEMA derivará en centavos enteros la contribución, el CAC, el LTV, el payback, el runway y el costo de
  agentes de cada segmento.
- RF-34: SI una derivación financiera no cierra al centavo al re-ejecutarla, ENTONCES EL SISTEMA la rechazará.
- RF-35: SI una llamada a un modelo no trae datos de uso, ENTONCES EL SISTEMA guardará su costo como no medido y nunca
  como cero.

**Diagnóstico NOVA y estrategia**

- RF-36: EL SISTEMA diagnosticará cada letra NOVA con sus hechos citados, sus casos de uso, su probabilidad posterior y
  su viabilidad económica.
- RF-37: SI una letra no tiene ningún hecho citado, ENTONCES EL SISTEMA dirá el hueco y la siguiente pregunta que lo
  cierra.
- RF-38: EL SISTEMA sacará cada cifra y cada veredicto de un cálculo determinista, nunca de un modelo de lenguaje.
- RF-39: EL SISTEMA pondrá en el texto de la estrategia solo números que estén en los hechos verificados.
- RF-40: EL SISTEMA escribirá cada afirmación causal como una hipótesis con su experimento.
- RF-41: SI el texto redactado trae una cifra o una causa que no pasa la verificación, ENTONCES EL SISTEMA lo descartará
  y entregará el texto de plantilla.
- RF-42: EL SISTEMA dará la meta del siguiente periodo con su intervalo creíble del 90 %.
- RF-43: EL SISTEMA dirá en la estrategia cuántos huecos quedan.

**Términos de la red, escenarios y elección**

- RF-44: EL SISTEMA derivará del expediente el caso del Estratega 360 y lo pasará por la validación del propio Estratega
  antes de usarlo.
- RF-45: EL SISTEMA listará como supuesto, con su origen, cada valor del caso que no venga del expediente.
- RF-46: CUANDO el pre-mortem trae una respuesta, EL SISTEMA la estructurará en un choque con su eslabón, su mes y su
  tamaño, que cite esa respuesta con su huella.
- RF-47: SI una respuesta del pre-mortem no alcanza para un choque, ENTONCES EL SISTEMA dirá qué le falta para que quien
  decide lo complete en la misma tarea.
- RF-48: SI quien decide no dio pesos o tope de caja, ENTONCES EL SISTEMA los dejará ausentes y nunca los repartirá
  iguales por defecto.
- RF-49: EL SISTEMA registrará cada eslabón futuro con lo que ganaría en otra parte y su fuente, o como desconocido.
- RF-50: CUANDO el expediente tiene sus escenarios, EL SISTEMA presentará en la misma tarea dos o tres opciones del
  Estratega con sus dos pérdidas y su peor escenario.
- RF-51: EL SISTEMA presentará las marcas y la recomendación de cada opción tal como las da el Estratega (spec 017,
  RF-44 a RF-69), sin cambiarlas.
- RF-52: MIENTRAS quien decide no haya escogido con su cita textual, EL SISTEMA dejará la tarea esperando su elección.
- RF-53: CUANDO quien decide escoge, EL SISTEMA registrará la opción con su cita textual y su huella.
- RF-54: SI nadie escogió una opción, ENTONCES EL SISTEMA dejará los términos de la red como propuestos, no
  recomendados.

**Supervisor independiente**

- RF-55: CUANDO una estrategia está lista, EL SISTEMA la hará juzgar por un supervisor que la recalcula desde el
  expediente sin leer las cifras del paquete.
- RF-56: SI la estrategia trae una cifra no derivada, una causa sin experimento, una promesa sin fuente, un dato fuera
  del perímetro, la marca de otro inquilino, una elección que nadie hizo o un hueco escondido, ENTONCES EL SISTEMA la
  rechazará.
- RF-57: SI el supervisor no aprueba la estrategia, ENTONCES EL SISTEMA no la entregará.

**Operación y aprobación humana**

- RF-58: EL SISTEMA convertirá la estrategia en un runbook con un actor por paso.
- RF-59: EL SISTEMA correrá cada paso de la operación en dry-run.
- RF-60: CUANDO un paso es irreversible (publicar, enviar o cobrar), EL SISTEMA lo pondrá en la cola de aprobación con
  su huella.
- RF-61: EL SISTEMA aceptará aprobar o rechazar un paso solo de una persona por la línea de comandos, nunca por A2A ni
  por MCP.
- RF-62: SI la aprobación trae una huella distinta de la del paso pendiente, ENTONCES EL SISTEMA la rechazará.
- RF-63: MIENTRAS el comando de aprobar no lleve la confirmación de quien aprueba, EL SISTEMA solo dirá en seco qué
  registraría.
- RF-64: EL SISTEMA calculará el ratio de automatización como pasos automáticos entre pasos totales de un ciclo que
  empieza con el expediente cerrado.
- RF-65: EL SISTEMA contará un paso humano como legítimo solo si lo exige una regla (irreversible, firma o dato de un
  tercero), y como defecto si no.
- RF-66: EL SISTEMA dejará fuera del ratio la entrevista y la elección, que son entrada del cliente.

**Contrato, A2A y trazas**

- RF-67: EL SISTEMA generará su Agent Card y la ayuda de su línea de comandos desde un solo contrato.
- RF-68: EL SISTEMA anunciará en su ayuda solo los comandos que implementa.
- RF-69: EL SISTEMA ofrecerá por A2A la entrevista, los casos de uso, la estrategia y la siguiente decisión del
  inquilino del token, cada respuesta como estado de su tarea.
- RF-70: EL SISTEMA atenderá A2A solo desde la misma máquina.
- RF-71: EL SISTEMA guardará cada versión de la estrategia con su huella.
- RF-72: CUANDO termina un ciclo de operación, EL SISTEMA dejará su traza de forma, sin contenido del cliente, junto con
  el costo de modelo de la corrida.

## Requisitos no funcionales

- **Determinismo**: misma semilla, mismos datos sintéticos, posteriors, casos de uso y huellas (lazos L2, L5 y L21).
- **Calibración** (lazo L6): el goal pide intervalos creíbles del 90 % que cubran el valor plantado entre 85 y 95 % en
  200 réplicas o más. Se construyó con 1,000 (con 200, la banda binomial del 95 % es de 86 a 94 % y entre diez
  parámetros alguno caería fuera por azar; reporte, decisión 5). Medido (`calibracion.json`): los diez parámetros
  entre 88.2 % y 91.6 %; la asignación converge al canal plantado en 194 de 200 réplicas de 26 semanas, con el regret
  medio del primer cuarto en 1.23 y el del último en 0.26; los 4 dolores plantados salen como casos de uso.
- **Automatización** (lazo L13): ratio de 0.95 o más. Medido (`operacion.json`): 100 de 103 pasos automáticos en la
  pyme (0.971) y 76 de 79 en Turno 25 (0.962); los tres pasos humanos los exige una regla (publicar, enviar, cobrar) y
  no hay defectos.
- **Supervisor** (lazo L11): 10 casos-trampa o más, todos rechazados. Medido: 13 de 13 (`supervisor.json`).
- **Tiempo** (README, medido el 2026-11-29): la calibración de 1,000 réplicas, 450 ms; la asignación de 200 réplicas
  por 26 semanas, 3.2 s; la estrategia en escenarios del caso derivado, 0.9 s. Los topes de la búsqueda (10 s y 60 s)
  son de la spec 017.
- **Gasto de modelo**: tope de US$20 en el goal, con aviso al 80 %. Gastado: US$0.00, sin ninguna llamada (reporte).
- **Perímetro**: nada sale de la máquina; el A2A escucha solo en loopback; ningún canal de chat externo.
- **Núcleo** sin React, Next ni Supabase (constitución, principio 3); toda entrada validada con esquema.
- **Idioma**: textos, preguntas y estrategia en español.

## Casos límite

- **Turno 25 sin ingresos**: quedan ausentes, no en cero. Los CFDI de «Grupo Industrial Turno 25» del Oráculo son su
  demo ficticia y no se cuentan (reporte, «Turno 25»).
- **Una respuesta dicha con otras palabras**: el estructurador del pre-mortem y el detector de dolores son léxicos
  (es-MX); lo que no reconocen se dice y no se inventa (reporte, riesgos 1 y 2).
- **Una falla plantada que no mueve la caja**: con 24 restaurantes en la distribuidora, la salida del revendedor no
  cambiaba la elección; con 90 sí, y sin el choque la recomendación vuelve a «hoy» (reporte, decisión 9).
- **Pesos a medias**: la búsqueda del Estratega los rechaza (goal, enmienda del 2026-11-24).
- **Una huella ajena en la cola**: «ninguna acción pendiente tiene esa huella» (`hil.json`).
- **Un inquilino sin registrar**: error, sin marca por omisión (lazo L14).
- **Un caso del Estratega con un cliente real**: el Estratega solo acepta casos ficticios (reporte, riesgo 3).
- **Reiniciar el proceso**: las tareas A2A viven en memoria y se pierden (reporte, riesgo 4).
- **El mundo cambia dentro del mes**: la meta y el reparto suponen que no (reporte, riesgo 7).
- **La verdad plantada**: solo la lee la calibración; el código bajo prueba que la importe pone el lazo L2 en rojo.

## Impacto sobre terceros (control C4)

Esta tabla cita las AISIA firmadas; no las reescribe. La del goal es `.claude/gobernanza/AISIA-growth-nova.md`
(2026-11-29). La del análisis de anuncios con datos reales es `.claude/gobernanza/AISIA-growth-nova-anuncios.md`
(2026-12-12), con su anexo A (la conexión con Meta) y su anexo B (el cerebro con una clínica dental), firmados el
2026-12-13.

| Parte afectada | Daño con el sistema funcionando bien | Qué lo mitiga |
|---|---|---|
| El dueño de la empresa cliente | Una cifra inventada decide un gasto; el agente escoge por él; un hueco se lee como cero | AISIA del goal §2 y §4: números ⊆ hechos y supervisor (RF-39, RF-55, RF-56); escoge quien decide con su cita (RF-52, RF-53); ausente no es cero (RF-7) |
| La agencia que revende | Ve la marca, los hechos o la estrategia de otro inquilino | AISIA del goal §2 bis (lazo L14): RF-1, RF-2 y RF-4 |
| Los clientes del cliente | Su palabra en una reunión o su RFC sale en la estrategia o en los casos de uso | AISIA del goal §4: RF-18 y RF-24, la regla `dato_fuera_de_perimetro` y el RFC seudonimizado. La cita literal ante la agencia queda por decidir (§5) |
| Los eslabones fuera de la mesa | La opción escogida los deja debajo de lo que ganarían en otra parte | AISIA del goal §4: el Estratega marca la opción y no la recomienda, y un piso desconocido no recomienda nada (RF-51; spec 017) |
| Algo irreversible | Un paso de publicar, enviar o cobrar se dispara sin aprobación | AISIA del goal §4: dry-run y cola por huella exacta (RF-59 a RF-63) |
| El anunciante (cliente de la agencia) | Lee atribución como causa y gasta de más; sus cifras llegan a quien no debe | AISIA de anuncios §2 y §4, D-1 a D-7; spec 019, RF-101 a RF-105, RF-131 y RF-132 |
| Los compradores del anunciante | Sus datos entran con el registro de ventas | AISIA de anuncios §6: no entran; el registro trae solo fecha, total y pedidos (spec 019, RF-104) |
| Las personas del Business del anunciante | El token dura más que el acuerdo; lo traído se lee como el export | Anexo A, §A.2, DM-1 a DM-6 y §A.6: hoy solo conectan workspaces ficticios |
| Los pacientes de una clínica dental | Un conteo chico deja ver a una persona; sus datos acaban en Meta | Anexo B, DD-1 (solo la etapa «contacto») y DD-2: no entra un paciente uno por uno |
| Otra clínica de la misma agencia | Ve las propuestas o las órdenes de su competidora | Anexo B, §B.2 bis: aislamiento en dos niveles, probado entre dos workspaces de la misma agencia |

**Límite (C5)**: tres de estos daños recaen sobre quien no firmó y **ninguna firma los autoriza**: el eslabón fuera de
la mesa bajo su piso, los compradores del anunciante y los pacientes de la clínica. Las AISIA no les abren la vía del
registro de riesgo: se rediseñó (la opción no se recomienda, sus datos no entran), y por eso lo que los dañaría está
abajo, en «Fuera de alcance».

## Fuera de alcance

- Un cliente real en la entrevista, el expediente, el Estratega o la estrategia (la AISIA de anuncios abre solo el
  análisis de anuncios): pide la revisión de la AISIA del goal, el contrato del producto con `/new-app`, un cambio de la
  spec 017 (el Estratega solo acepta casos ficticios) y decidir dónde vive el expediente (AISIA del goal, §5).
- Exponer el A2A a un socio o a internet: gate humano con C3 y C4, un IdP real, tareas persistidas y el alta en el
  registro de la plataforma (AISIA §2 bis).
- Canales de chat externos (Telegram, Slack, WhatsApp): `ventas-whatsapp` queda como vehículo propuesto, sin conectar.
- Enviar, cobrar o publicar: aprobar no es ejecutar.
- Cablear un modelo de lenguaje para redactar preguntas o narrar la estrategia: cada uno es su CDC con su clase de
  routing pineada, y el de la entrevista absorbe la CDC-3 del Estratega (`docs/goals/growth-nova-propuestas/INDICE.md`).
- Contestar la entrevista de Turno 25, o inventarle pesos y tope de caja: lo hace el laboratorio.
- Escoger por el cliente, o recomendar una opción que deje a un eslabón fuera de la mesa debajo de su piso.
- Cambiar el motor de escenarios o el catálogo de rangos del Estratega: va por la spec 017.
- Un modelo de mezcla de medios (MMM): con 2 a 4 canales y decenas de eventos no se puede ajustar (reporte, decisión 4).
- El QUÉ del análisis de anuncios (spec 019), del cerebro de anuncios (PRP-025), de la conexión con Meta (PRP-026) y
  las fórmulas de Meta (spec 033): están en la herramienta, no en esta spec.
- En ninguna parte del producto, los datos de los compradores del anunciante ni los de un paciente uno por uno (AISIA
  de anuncios, §6 y anexo B, DD-1 y DD-2).

## Criterios de finalización

- Los 26 lazos del grafo con su prueba en verde y su contraprueba en rojo (`pruebas/estructura.ts`, `lazos-a.ts`,
  `lazos-b.ts`), con el grafo en verde. Cumplido: 26 de 26 el 2026-11-29, y otra vez el 2026-12-25 dentro de 242/242.
- `npm run validate` completo en verde después del commit, con `verifica:productos` y `verifica:inventario`. Cumplido
  el 2026-11-29 sobre `132f9350`: 43 pasaron, 12 inactivos declarados, 0 rojos (CDC de esa fecha).
- La evidencia de los dieciséis puntos de la definición de hecho del goal, regenerable con
  `node tools/growth-nova/evidencia/genera.ts <dir>`. Cumplido en `docs/goals/growth-nova-evidencia/`, salvo las
  capturas (ver «Dudas abiertas»).
- En Turno 25, la entrevista abierta y sin contestar, y su cola con lo pendiente y nada ejecutado (`entrevista.json`,
  `hil.json`). Cumplido: espera en su primera pregunta con 22 campos pendientes, y su cola tiene tres pasos.
- AISIA, C3 y CDC firmados por el laboratorio, ninguno por el agente (lazo L17). Cumplido el 2026-11-29.
- Para pasar a «aprobada»: la aprobación del laboratorio de esta spec.

## Dudas abiertas

- [NECESITA ACLARACIÓN: la cabecera del goal dice «sin lanzar todavía» y no tiene línea «Spec», aunque se construyó el
  2026-11-29 y está en `main` por el #388. ¿Se corrige en el mismo PR que apruebe esta spec?]
- [NECESITA ACLARACIÓN: el 2026-11-22 el laboratorio decidió que la plataforma t25 es la tubería A2A. Lo construido toma
  de la plataforma el tipo del contrato y sus generadores, pero sirve las tareas con el servicio del trío, porque el
  A2A de la plataforma solo enruta llamadas de una vuelta; el alta en su registro quedó propuesta (reporte, decisión
  2). ¿Se enmienda la decisión o el alta sigue pendiente como requisito?]
- [NECESITA ACLARACIÓN: el goal pide que la agencia dé de alta a su cliente por A2A o desde la ventana común. Lo
  construido registra al inquilino en un archivo (los ficticios en el repo, los reales fuera) y no tiene skill de alta.
  ¿El alta por A2A sigue siendo requisito o sale del alcance?]
- [NECESITA ACLARACIÓN: el goal pide en la estrategia «oferta y precio» y «un calendario de experimentos». La construida
  trae posicionamiento, motion, reparto, presupuesto, meta con intervalo, experimentos con su duración, términos y
  huecos, pero no propone precio (reporte: «precios por opciones, pendiente de medir valor»). ¿Falta, o se acepta así?]
- [NECESITA ACLARACIÓN: el reporte pone las capturas Playwright (punto 15 de la definición de hecho) en
  `docs/goals/growth-nova-capturas/`, que no existe en el repo ni en su historia de git. ¿Dónde están?]
- [NECESITA ACLARACIÓN: la entrevista de Turno 25 abre con «¿A qué se dedica Turno 25?» (`identidad.giro`) aunque el
  inventario de la casa trae su marca, su índice de productos, sus manifiestos y sus promesas. ¿El giro no está escrito
  en esas fuentes, o el inventario no lo lee?]
- [NECESITA ACLARACIÓN: la política COD-02 de la pyme («prohibido prometer tostado de menos de 7 días si la ruta no sale
  esa semana») choca con su propia promesa, y la estrategia no cruza promesas con reglas (post-mortem del grafo). ¿Lo
  hace el supervisor, la letra O, o queda fuera?]
- [NECESITA ACLARACIÓN: la AISIA deja por decidir si la agencia ve la cita literal de los clientes de su cliente en los
  casos de uso (recomendación: seudonimizada para la agencia, literal solo para el dueño). ¿Cuál vale?]
- [NECESITA ACLARACIÓN: el análisis de componentes del anuncio (#405) no tiene requisito en la spec 019, aunque su
  cabecera lo nombra y el PRP-024 da el QUÉ del análisis por cerrado ahí (RF-97 a RF-105 empiezan en la prueba A/B).
  ¿Se registra en la 019, aquí o en la 033?]
- [NECESITA ACLARACIÓN: ahora que Growth NOVA tiene spec, ¿el QUÉ del cerebro (PRP-025) y de la conexión con Meta
  (PRP-026) se pasa aquí, o sigue en los PRP hasta que llegue a la plataforma como enmienda de la 019?]
