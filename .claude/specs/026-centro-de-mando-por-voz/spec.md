# Spec 026 — Centro de mando por voz local: órdenes sin LLM, cerebro en flujo e interrupción, de solo lectura

> **Estado: retroactiva, pendiente de aprobación del laboratorio** (redactada el 2026-12-25).
> Registra el QUÉ del goal `docs/goals/centro-de-mando-voz.md` (compilado el 2026-10-15, construido el 2026-10-16).
> Se construyó la herramienta `tools/bucle-voz/` (`@tu-scope/bucle-voz` 0.1.0, el núcleo del bucle) y la app
> `/centro-de-mando` (`src/features/centro-de-mando/` y sus rutas `/api/centro-de-mando/*`), sobre `tools/voz` y
> `tools/dictado`. Entró a `main` por el #268 (`c4aa5d01`); los puntos 3, 5 y 6 de su propuesta de CDC, por el #269
> (`8de562f3`), y el detector Silero en el navegador (punto 4), por el #270 (`9275e88d`).
> **Evidencia**: el reporte (`docs/goals/centro-de-mando-voz-reporte.md`), el post-mortem, la medición
> (`docs/goals/centro-de-mando-voz-medicion/`, `resumen.md` y `detector.md`), las propuestas (`propuesta-cdc.md`,
> `propuesta-business-os.md`), las 12 capturas del HUD (fuera del árbol, listadas en `evidencia.manifest.json`), las
> cinco entradas firmadas de `.claude/gobernanza/BITACORA-CDC.md` del 2026-10-16 y 2026-10-17, y la suite de
> `tools/bucle-voz`, que corrió el 2026-12-25 con 95 pruebas en verde.
> **Decidido por el laboratorio (15/10), literal del goal**: (1) se construye en el template, y business-os recibe una
> propuesta escrita sin que se toque su repo; (2) el cerebro es inyectable, usa OpenRouter con un modelo rápido y
> barato, versión fijada y **tope duro de US$1**, y delante va un enrutador intercambiable con versión local de base:
> las órdenes cortas no pasan por el LLM; (3) Jev (TypeSafe) queda fuera, como candidato a enrutador «no medido».
> **No duplica**: la detección de voz es de [`012-voz`](../012-voz/spec.md) y la transcripción y la voz locales, de
> [`013-dictado`](../013-dictado/spec.md). Esta spec pone el bucle conversacional encima.

## Contexto y objetivo

El command-center de business-os ya conversaba por voz, pero mandaba el audio a tres proveedores (transcripción, voz
y palabra de activación) y tenía defectos de fondo: sin identificador de turno, una interrupción por voz que nunca
funcionó, una telemetría que se quedaba corta en ~1,5 s y un ESC capaz de abortar todas las sesiones del daemon. El
template ya tenía los motores locales (`voz` detecta, `dictado` transcribe y habla), pero no tenía palabra de
activación, LLM en el bucle, voz alimentada por el flujo de tokens ni telemetría de punta a punta. El objetivo era un
centro de mando por voz **local, nivel referencia**: las órdenes cortas se oyen en menos de un segundo desde que la
persona calla, las preguntas abiertas empiezan a sonar con la primera frase del cerebro, hablarle encima lo calla sin
que su propia voz lo interrumpa, el **audio no sale de la máquina** y solo sale texto, y solo cuando el enrutador
decide que hace falta. Además deja un núcleo reutilizable para otros consumidores y una propuesta de migración para
business-os.

## Usuarios / actores

- **El laboratorio**: la persona que habla al centro de mando. Hoy es el único usuario, en el laboratorio y con
  agenda sintética.
- **Personas en la sala**: no usan el sistema, pero el micrófono las oye en manos libres. Son a quienes protege la
  regla del perímetro.
- **Integrador**: quien monta el núcleo en otra pantalla o producto (hoy el HUD; luego business-os y los productos
  que hablan).
- **El cerebro remoto**: el proveedor de lenguaje decidido por el laboratorio. Recibe texto y nunca audio.
- **Agente de la fábrica**: construye, mide y prepara los CDC. No firma.

## Historias de usuario

- H1: Como **laboratorio**, quiero despertar al centro de mando con su nombre, un toque, una tecla o en manos libres,
  para usarlo con las manos ocupadas.
- H2: Como **laboratorio**, quiero que «para», «repite», «más despacio» o «¿qué tengo hoy?» se resuelvan en menos de
  un segundo y sin modelo de lenguaje, para que no dependan de la red ni cuesten.
- H3: Como **laboratorio**, quiero que una pregunta abierta empiece a sonar en cuanto haya una frase, sin esperar la
  respuesta entera.
- H4: Como **laboratorio**, quiero callarlo hablándole encima y que el turno interrumpido muera entero.
- H5: Como **laboratorio**, quiero ver el orbe, la onda, los subtítulos y cuánto tardó cada etapa, para saber dónde se
  va cada milisegundo.
- H6: Como **persona en la sala**, quiero que mi voz no salga de esa máquina.
- H7: Como **integrador**, quiero el turno, la interrupción, el separador, el enrutador y la telemetría empaquetados,
  sin reescribirlos.

## Requisitos funcionales (criterios de aceptación en EARS)

### Activación y turnos

- RF-1: EL SISTEMA ofrecerá cuatro modos de escucha: palabra de activación, toque, tecla mantenida y manos libres.
- RF-2: MIENTRAS esté en modo palabra y en reposo, EL SISTEMA solo abrirá un turno si lo dicho empieza por la frase
  de activación, reconocida con acentos, ñ, mayúsculas y puntuación.
- RF-3: SI la frase de activación va a media frase o no alcanza el umbral, ENTONCES EL SISTEMA no se activará.
- RF-4: CUANDO la frase de activación y una orden lleguen en la misma frase, EL SISTEMA atenderá la orden sin pedir
  que se repita.
- RF-5: MIENTRAS esté en modo palabra tras una respuesta, EL SISTEMA aceptará turnos sin la frase de activación solo
  durante una ventana de seguimiento.
- RF-6: EL SISTEMA descartará toda transcripción, respuesta o voz que llegue de un turno que ya no es el vigente.
- RF-7: CUANDO se active la escucha estando ya activa, EL SISTEMA no abrirá una segunda escucha.
- RF-8: CUANDO la persona desactive la escucha con una transcripción en vuelo, EL SISTEMA la abortará sin dejar nada
  sonando.
- RF-9: CUANDO la persona suelte la tecla de hablar o la página pierda el foco, EL SISTEMA cerrará ese turno.
- RF-10: SI el foco está en un campo de texto, ENTONCES EL SISTEMA no tomará las teclas de hablar ni de desactivar.

### Cierre del turno

- RF-11: CUANDO la persona haga una pausa breve, EL SISTEMA transcribirá y preparará la respuesta de forma tentativa,
  retenida hasta que se confirme el turno.
- RF-12: SI la voz sigue tras esa pausa, ENTONCES EL SISTEMA abortará lo preparado sin que suene.
- RF-13: CUANDO lo transcrito sea una orden segura completa, EL SISTEMA confirmará el turno sin esperar el silencio
  entero de cierre.
- RF-14: SI lo transcrito acaba en una frase abierta («…y»), ENTONCES EL SISTEMA esperará al cierre por silencio para
  transcribir la frase entera.
- RF-15: SI una orden ya atendida por cierre anticipado se cierra después por silencio, ENTONCES EL SISTEMA no la
  atenderá dos veces.

### Enrutador

- RF-16: CUANDO un turno sea una orden de control del bucle (callar, repetir, velocidad, dormir, cancelar) o de
  lectura (hora, fecha, agenda de hoy o de mañana, gasto, rapidez, ayuda), EL SISTEMA la resolverá sin el cerebro.
- RF-17: CUANDO un turno sea una pregunta abierta, EL SISTEMA lo mandará al cerebro aunque contenga una palabra de
  orden.
- RF-18: SI un turno se parece a una orden solo a medias, ENTONCES EL SISTEMA lo tratará como dudoso y lo mandará al
  cerebro en vez de ejecutar la orden.
- RF-19: CUANDO un turno pida una escritura (agendar, enviar, borrar, pagar), EL SISTEMA la dejará en un borrador
  anunciado en voz, sin pasarla al cerebro ni al lector.
- RF-20: SI tras un borrador la persona dice «confirmo», ENTONCES EL SISTEMA responderá que solo lee, sin escribir.
- RF-21: CUANDO haya dos transcripciones alternativas del mismo audio, EL SISTEMA se quedará con la orden más segura.
- RF-22: SI una interrupción corta no se entiende, ENTONCES EL SISTEMA la tratará como la orden «para».
- RF-23: SI lo transcrito está vacío, ENTONCES EL SISTEMA lo descartará sin orden ni llamada al cerebro.

### Cerebro y voz en flujo

- RF-24: CUANDO el cerebro devuelva texto en flujo, EL SISTEMA hará sonar la primera frase sin esperar la respuesta
  entera.
- RF-25: EL SISTEMA no partirá una frase en decimales, miles, dinero, horas, abreviaturas, iniciales, direcciones web
  ni correos.
- RF-26: EL SISTEMA emitirá el primer trozo en la primera pausa a partir de 20 caracteres o, sin pausa, en el primer
  espacio pasados 70.
- RF-27: EL SISTEMA no leerá en voz marcas de lista ni de formato.
- RF-28: EL SISTEMA hará sonar en el orden de la respuesta las frases cuya voz se pidió en paralelo.
- RF-29: SI la voz de una frase falla dos veces, ENTONCES EL SISTEMA avisará del fallo sin detener las siguientes.
- RF-30: SI el cerebro falla, ENTONCES EL SISTEMA comunicará el fallo en voz y en pantalla.
- RF-31: SI falla la transcripción de un turno confirmado, ENTONCES EL SISTEMA lo dirá.
- RF-32: CUANDO la persona pida «repite», EL SISTEMA repetirá la última respuesta sin volver a sintetizarla.
- RF-33: CUANDO la persona pida más despacio o más rápido, EL SISTEMA cambiará la velocidad sin alterar el tono, al
  confirmarse el turno.
- RF-34: EL SISTEMA mandará al cerebro solo el historial de los turnos que fueron al cerebro.
- RF-35: CUANDO se interrumpa un turno del cerebro, EL SISTEMA guardará en el historial solo lo que alcanzó a sonar,
  marcado como interrumpido.
- RF-36: EL SISTEMA no dará al cerebro herramientas, datos del negocio ni capacidad de ejecutar acciones.

### Interrupción

- RF-37: MIENTRAS la máquina hable, EL SISTEMA seguirá oyendo el micrófono.
- RF-38: CUANDO la persona hable encima, EL SISTEMA atenuará la voz al primer marco con voz y la cortará tras 120 ms
  de voz casi continua.
- RF-39: CUANDO se confirme una interrupción, EL SISTEMA abortará la transcripción, el cerebro y la voz en vuelo del
  turno interrumpido.
- RF-40: SI lo que entra por el micrófono es el eco de su propia voz, ENTONCES EL SISTEMA no lo tomará por voz de la
  persona.
- RF-41: SI una tos o un golpe atenúa la voz y la voz no sigue, ENTONCES EL SISTEMA restaurará el volumen sin cortar.
- RF-42: CUANDO se confirme un turno nuevo mientras suena el anterior, EL SISTEMA callará lo que quedaba del anterior.

### Telemetría y pantalla

- RF-43: EL SISTEMA medirá cada turno desde el fin real del habla, con el cierre por silencio dentro, hasta la primera
  muestra que suena.
- RF-44: SI una marca de cierre es anterior al fin real del habla, ENTONCES EL SISTEMA la rechazará como error de
  medición.
- RF-45: EL SISTEMA resumirá la latencia por ruta (orden local o cerebro) en p50 y p95, solo con turnos completos que
  sonaron.
- RF-46: EL SISTEMA enseñará el orbe, la onda, subtítulos sincronizados con el audio, la conversación y la telemetría
  por etapa de cada turno.

### Perímetro, gasto y acceso

- RF-47: EL SISTEMA transcribirá y sintetizará en la propia máquina, sin enviar audio a ningún servicio.
- RF-48: EL SISTEMA solo enviará al cerebro remoto texto de los turnos que el enrutador le mande.
- RF-49: EL SISTEMA no guardará en disco audio ni texto dictado, solo una línea de tokens y coste por llamada al
  cerebro.
- RF-50: SI el gasto del cerebro alcanza el tope del laboratorio, ENTONCES EL SISTEMA rechazará nuevas llamadas al
  cerebro sin dejar de resolver las órdenes locales.
- RF-51: SI el proveedor no informa el uso de una llamada, ENTONCES EL SISTEMA la anotará con coste nulo, nunca cero.
- RF-52: SI el modelo del cerebro se pide por un alias que cambia solo, ENTONCES EL SISTEMA lo rechazará al crearlo.
- RF-53: SI una petición a sus servicios llega sin el token de emparejamiento válido, ENTONCES EL SISTEMA la rechazará.
- RF-54: EL SISTEMA leerá la agenda de un espejo local por un lector de solo lectura, sin red.
- RF-55: SI el detector de voz por modelo no carga, ENTONCES EL SISTEMA pasará al detector por energía con un aviso en
  pantalla que dice el motivo.
- RF-56: SI el motor local de voz no responde, ENTONCES EL SISTEMA dirá en pantalla que la voz local está caída.

## Requisitos no funcionales

Medido el 2026-10-16 (WSL2, Ryzen 7 5700G sin GPU, Chromium headless con micrófono falso y voces Piper sintéticas;
`docs/goals/centro-de-mando-voz-medicion/resumen.md`), salvo donde se dice otra fecha.

- **Latencia de una orden local** (meta del goal: menos de un segundo desde que la persona calla): p50 644 ms y p95
  802 ms (n = 32, rango 583–1085 ms). Con Silero, el detector por defecto desde el 2026-10-17, en limpio: p50 708 ms y
  p95 1011 ms (`detector.md`).
- **Latencia de la conversación con el cerebro**: p50 1895 ms y p95 2644 ms (n = 12).
- **Interrupción**: 16 de 16 «Para.» cortaron, con reacción p50 208 ms; 0 frases del turno viejo sonaron después; 0 de
  6 auto-interrupciones con eco a −20 dB y sin cancelación de eco.
- **Enrutador** (`local-reglas-0.3`), acierto en texto: 89,1 % en el corpus A, 75,4 % en el B y 75,5 % en el C, nunca
  visto al ajustar. En los tres: 0 órdenes equivocadas, 0 conversaciones tomadas por orden y 0 escrituras perdidas. Por
  audio: 81,4 %, con 2 órdenes equivocadas y 5 escrituras perdidas al oírlas.
- **Activación** «oye mando» por audio, con umbral 0,8: 26 de 30 detectadas y 3 de 45 falsas. Los falsos disparos por
  hora en una sala real están **sin medir**.
- **Gasto**: el goal entero costó US$0.0266 de un tope de US$1.
- **Modelo del cerebro con versión fijada**, nunca un alias; la clase de routing y el prompt son CDC (C1, C8).
- **Pruebas sin red, sin audio y sin modelos**: 77 al construir, 95 el 2026-12-25 (`npm run prueba` en `tools/bucle-voz`).
- **Núcleo sin dependencias**, que corre igual en navegador y en Node. Las versiones van exactas donde se consuma.
- **Idioma**: español de México en voz y pantalla. El aviso MIT de business-os va en lo portado.

## Casos límite

- Una respiración a media frase dispara la especulación, que se aborta si la voz sigue. En local es barato; con el
  cerebro preventivo cuesta centavos.
- Órdenes de una palabra que el motor oye en inglés («Para» → «But»): hay doble transcripción con anclaje de idioma, y
  una interrupción corta ininteligible vale como «para».
- Un «¡Para!» de 230–240 ms con la puerta de eco encima: con 150 ms de confirmación no cortaba 3 de 4 veces; con 120,
  corta.
- Eco desalineado con la posición del audio, o colado en marcos sueltos: no acumula una interrupción.
- Micrófono en el suelo de ruido mientras la máquina habla: no infla la pérdida de eco aprendida.
- Más de 30 s de audio en el oído: la alimentación es lineal; antes se ahogaba (post-mortem, hallazgo 1).
- «Oye, Armando» frente a «oye mando»: las 3 falsas de 45 son esa frase.
- Ruido de sala: con una cafetería a 10 dB, Silero resuelve 15 de 16 órdenes (la energía, 1 de 16), pero el «para»
  dicho encima corta solo 4 de 8. Con un murmullo a 10 dB de la voz o más cerca, ningún detector sirve: Silero no
  cierra el turno y la energía pierde la frase.
- Tope de gasto alcanzado a media sesión: el servidor rechaza la llamada al cerebro y las órdenes locales siguen.

## Impacto sobre terceros (control C4)

No hay AISIA de este sistema: en `.claude/gobernanza/` hay siete y ninguna lo cubre. La salida de texto a OpenRouter
la decidió el laboratorio el 2026-10-15 **solo para el laboratorio**, y llevarla a terceros pide su propia AISIA
(`src/features/centro-de-mando/README.md`). Los CDC firmados del 2026-10-16 y 2026-10-17 declaran que no cambia la
salida del perímetro.

| Parte afectada | Daño con el sistema funcionando bien | Qué lo mitiga |
|---|---|---|
| Personas en la sala | En manos libres se transcribe lo que dicen, y si el enrutador lo toma por pregunta, su texto sale al proveedor del cerebro sin que lo sepan | El audio nunca sale (RF-47); solo sale texto de los turnos que van al cerebro (RF-48); en disco no queda nada de lo dicho (RF-49); los modos palabra y toque; solo en el laboratorio |
| El laboratorio | El cerebro puede decir con voz segura algo falso; y una escritura mal oída (5 de 220 por audio) se toma por otra cosa sin que oiga el aviso de borrador | El cerebro no tiene herramientas ni datos (RF-36) y su prompt firmado le prohíbe inventar cifras, nombres o citas; ninguna escritura se ejecuta (RF-19, RF-20) |
| Personas que aparecen en la agenda | Leer la agenda en voz alta expone sus citas a quien esté en la sala | En el laboratorio la agenda es sintética; las lecturas locales no van al cerebro (RF-34) |
| Destinatarios de mensajes o citas | Ninguno: no hay pluma, nada escribe ni notifica | Borrador sin ejecución (RF-19, RF-20); la ruta de lecturas es una lista cerrada |
| Usuarios de business-os | Ninguno por este sistema: su repo no se tocó | La propuesta prioriza sus defectos de seguridad (bucket público, RLS abierta, `service_role`, ESC) |

**Límite**: si este sistema llegara a usuarios finales, el texto de personas que no firmaron saldría a un proveedor.
Esa clase de daño no se cubre con una firma del dueño: se rediseña con su AISIA o no se hace. Por eso el despliegue a
terceros está fuera de alcance.

## Fuera de alcance

Las fases que el goal dejó «fuera del hecho», cada una para que la abra el laboratorio:

1. Jev u otro enrutador remoto: pide llave, medirlo en español con el mismo corpus, decisión C4, versión fijada y CDC.
2. La prueba en vivo con la voz del laboratorio, en una sala real y calibrando con su voz. Todo lo medido es sintético.
3. Migrar business-os aplicando la propuesta, en su repo y con su sesión.
4. El despliegue en un VPS con el servicio remoto de `dictado` y el C3 de esa superficie.
5. Publicar versiones de los paquetes, que es gate humano.
6. La interrupción en el dictado de escritorio WSL2, que es half-duplex porque WSLg no cancela el eco.

Y además, por decisión del goal o del diseño:

- Escribir, agendar, enviar o notificar: darle pluma es CDC más gate humano.
- La agenda real del laboratorio: hoy se lee un espejo con datos sintéticos.
- Cualquier proveedor de voz o de activación fuera de la máquina, ni como respaldo.
- Separar a quien habla de las voces de fondo, que es diarización (`012-voz`), y el corte por sentido con modelo.
- Dictar texto donde está el cursor: eso es el skill `dictado` (`013-dictado`).

## Criterios de finalización

La definición de hecho del goal, con su estado:

1. Suites en verde con su conteo: al cerrar el goal, `bucle-voz` 77, `voz` 98 y `dictado` 150 (memoria del proyecto);
   `bucle-voz` 95 el 2026-12-25.
2. Medición reproducible con cifras: `resumen.md`, más `detector.md` para el detector con ruido.
3. Capturas del HUD: las 12 de `docs/goals/centro-de-mando-voz-capturas/`, listadas en `evidencia.manifest.json`.
4. `propuesta-business-os.md`, con los defectos y su `archivo:línea`.
5. `propuesta-cdc.md`, con los seis puntos firmados por el laboratorio el 2026-10-16 y el 2026-10-17.
6. `npm run validate` con 32/32 gates activos tras el commit del goal (bitácora). De `npm run empaqueta bucle-voz` no
   hay salida citada (ver Dudas abiertas).
7. y 8. El reporte de decisiones y su tabla «qué podría estar mal».

Para esta spec: la aprueba el laboratorio, y cada tarea abierta de `tareas.md` se cierra o se baja a una fase.

## Dudas abiertas

- [NECESITA ACLARACIÓN: ¿la meta «menos de un segundo» de una orden local se mide en p50, en p95 o en cada orden? Con
  la energía, el p95 es 802 ms y el máximo 1085 ms; con Silero, que es el detector por defecto desde el 2026-10-17, el p95
  en limpio es 1011 ms.]
- [NECESITA ACLARACIÓN: el goal capa-arbrain (CDC firmado el 2026-10-26) añadió al núcleo y al HUD el acuse inmediato,
  la voz del dispositivo solo local y el cerebro simulado para medir. ¿Los registra esta spec como enmienda, o la spec
  de ese goal? La `029-capa-arbrain`, que se está redactando al mismo tiempo, ya nombra el acuse.]
- [NECESITA ACLARACIÓN: ¿es un producto propio o solo la referencia del HUD de business-os? La fila de `BUSINESS_LOGIC.md`
  §1 sigue «pendiente» con esa misma pregunta.]
- [NECESITA ACLARACIÓN: la definición de hecho pide `npm run empaqueta bucle-voz` en verde, y no hay salida en el
  reporte, el post-mortem ni la bitácora. ¿Se corrió?]
- [NECESITA ACLARACIÓN: `@tu-scope/bucle-voz` sigue en 0.1.0 aunque el 2026-10-25 ganó exports nuevos (acuse y voz del
  dispositivo), y su README solo lista la 0.1.0. ¿Se sube la versión antes de que alguien la consuma exacta?]
- [NECESITA ACLARACIÓN: `src/bucle.ts` tiene 535 líneas, cuando eran 496 en la 0.1.0, y el goal y `AGENTS.md` fijan 500
  como máximo. ¿Se parte la fábrica `creaBucle`, como ya anotaba el reporte?]
- [NECESITA ACLARACIÓN: ¿se cambia la frase de activación por una menos confusable que «Armando»? El post-mortem lo deja
  como decisión del laboratorio.]
- [NECESITA ACLARACIÓN: el tope de US$1 se lee de una variable de entorno con 1 por defecto. ¿Subirlo es una decisión
  del laboratorio con su entrada, o basta con cambiar la variable?]
- [NECESITA ACLARACIÓN: el goal nombra al laboratorio de voz como consumidor del núcleo, pero `laboratorio-voz` no lo
  importa. Lo usan el HUD, el portal de la clínica y el módulo de voz de la capa. ¿Se migra o se descarta?]
- [NECESITA ACLARACIÓN: el código dice cosas que ya no son ciertas. La ruta del cerebro sigue comentando «CDC pendiente
  de firma», aunque se firmó el 2026-10-16, y el README de la app lista cuatro rutas cuando son cinco (falta `voz`).
  ¿Se corrigen fuera de un CDC, si no tocan el prompt?]
- [NECESITA ACLARACIÓN: no hay un modelo de amenazas propio de la superficie del HUD. Sus rutas solo exigen el Bearer
  del dictado. ¿Basta con el C3 del servicio de dictado (`docs/SDD-dictado.md` §7.1) mientras no se despliegue?]
