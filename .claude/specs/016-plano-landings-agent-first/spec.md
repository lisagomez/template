# Spec 016 — Plano: landings y su video, agent-first, con la persona para ajustar, revisar y aprobar

> **Origen**: el pedido del laboratorio del 2026-11-11. Antes se analizaron qubika.com y el editor abierto de Elementor
> (informe «Generador Plano») y se alineó esa propuesta con este repo. La entrevista se hizo con `/spec-generator` el
> mismo día: seis preguntas, cuyas respuestas resume «Usuarios / actores».
>
> La parte de video toma el oficio de la skill **god-animation**, revisada el mismo día: es la versión que el
> laboratorio analizó el 2026-09-26 (sus 10 huellas coinciden con `.claude/goals/pymes-marketing/fuentes-video.sha256`).
> No declara licencia, así que entran sus **ideas**, no su texto ni sus scripts, como ya se hizo en
> `tools/pymes-marketing`.
>
> **Se apoya** en el editor de landings del PRP-014 (mergeado en #300) y en el trío de `tools/trio`, que genera
> landings por nicho. No los redefine. Esta spec cierra el **QUÉ** de la siguiente versión:
> - quién entra y qué ve;
> - qué hace solo el agente y qué decide una persona;
> - qué video sale de una landing;
> - qué nunca toca un agente.
>
> El cómo va en el PRP-015, que hará de `plan.md`.
>
> **Estado: aprobada** por el laboratorio el 2026-11-11, con ocho dudas abiertas; dos se resolvieron el 2026-11-12. El plan es el PRP-015.
> **Construida en el laboratorio** el 2026-11-14 (las 10 fases del PRP-015); falta medir los 10 minutos con una persona.

## Contexto y objetivo

El editor del PRP-014 cumple siete de sus ocho criterios, pero solo funciona en el laboratorio:
- no hay sesiones;
- el estado de la revisión se pierde al reiniciar;
- los roles existen sin efecto;
- un cliente no puede entrar a ajustar su página;
- no hay video.

El trío ya genera landings por nicho que el Supervisor revisa, pero solo lo opera el laboratorio.

Plano junta las dos piezas en un flujo **agent-first**. A partir del brief de un cliente, un agente arma el borrador de
la landing y un video corto hecho con ella, y los pasa por el Supervisor. Después los deja listos para que una persona
del laboratorio o del cliente los ajuste, los revise y los apruebe. La persona deja de construir desde cero: decide.

Plano funciona si se cumplen tres cosas:
- de un brief sale un borrador revisado sin que nadie lo toque;
- una persona sin conocimientos técnicos lo ajusta y lo aprueba en menos de 10 minutos;
- ningún agente puede aprobar, publicar ni difundir.

## Usuarios / actores

- **Laboratorio**: el equipo interno. Da de alta clientes, revisa, prueba en el laboratorio y publica.
- **Cliente** (el primero, Turno 25): una o varias personas de la empresa cliente, con su propia cuenta. Ajustan y
  aprueban **lo suyo** y no ven nada de otros clientes (respuesta 1 de la entrevista).
- **Agente**: genera y corrige los borradores y los videos. Puede ser el del trío o uno conectado por MCP o CLI (un
  agente de HyperFrames, por ejemplo). Llega **hasta el borrador** y nada más (respuesta 6).
- **Supervisor**: el revisor automático del PRP-014. Juzga todo lo que hace un agente o una persona.
- **Visitantes de la landing**: no usan Plano, pero dejan sus datos en el formulario. El laboratorio los marcó como
  la parte que Plano puede dañar funcionando bien (respuesta 5).

Lo que entra en esta versión (respuesta 2):
- sesión, roles y revisión guardada;
- historial y comentarios;
- marca del cliente;
- IA por sección;
- imágenes propias;
- el video hecho con HyperFrames **solo en local** (respuesta 4), con el oficio de god-animation: un tratamiento
  antes de la pieza, una hoja de cuadros para revisarla y nada de lo prohibido; de hasta 30 segundos, con la voz de su
  guion, hecho en ocho estaciones y, con el permiso del cliente, con voz, avatar o láminas de servicios externos
  (decidido el 2026-11-13: RF-71 a RF-89);
- Plano operable por agentes con MCP y CLI (respuesta 3).

## Historias de usuario

- H1: Como cliente quiero entregar un brief y recibir un borrador de mi landing ya revisado por el Supervisor, para
  solo ajustar y aprobar.
- H2: Como cliente quiero ajustar los textos, las imágenes y el orden de las secciones de mi página sin ver las de
  otros clientes.
- H3: Como laboratorio quiero ver las versiones de una página, compararlas y volver a una anterior.
- H4: Como laboratorio o cliente quiero dejar un comentario en una sección para pedir un cambio.
- H5: Como cliente quiero que mi página use mis colores, tipografías y espaciados, sin poder salirme de ellos.
- H6: Como cliente quiero pedir que se reescriba una sola sección a partir de mi brief.
- H7: Como cliente quiero subir mis fotos y logos y que la página siga pesando lo permitido.
- H8: Como cliente quiero un video corto hecho con mi landing para publicarlo en redes.
- H9: Como laboratorio quiero que un agente opere Plano por MCP o CLI con las mismas reglas que la pantalla.

## Requisitos funcionales (criterios de aceptación en EARS)

### Cuentas, clientes y roles

- RF-1: EL SISTEMA exigirá una sesión iniciada para ver o cambiar cualquier página, versión, comentario, imagen o
  video.
- RF-2: EL SISTEMA mostrará a cada persona de un cliente solo las páginas, versiones, comentarios, imágenes y videos
  de ese cliente.
- RF-3: SI una persona pide una página, una imagen o un video de otro cliente, ENTONCES EL SISTEMA responderá como si
  no existiera.
- RF-4: EL SISTEMA reservará aprobar una versión o un video a las personas que tengan en ese cliente el rol que
  aprueba.
- RF-5: EL SISTEMA reservará publicar en el dominio del cliente a las personas con el rol que publica.
- RF-6: EL SISTEMA conservará el estado de revisión de cada versión después de un reinicio.

### El agente genera, la persona decide

- RF-7: CUANDO un cliente entregue un brief, EL SISTEMA generará un borrador de su landing sin intervención de una
  persona.
- RF-8: SI el cliente no tiene su marca definida, ENTONCES EL SISTEMA no generará el borrador y dirá qué falta.
- RF-9: CUANDO el agente termine un borrador, EL SISTEMA lo pasará por el Supervisor antes de mostrarlo como listo
  para revisar.
- RF-10: SI el Supervisor rechaza un borrador del agente, ENTONCES EL SISTEMA se lo devolverá al agente con los
  hallazgos para que lo corrija.
- RF-11: SI un borrador sigue rechazado después del número máximo de intentos de corrección, ENTONCES EL SISTEMA lo
  mostrará a una persona como no aprobado y con sus hallazgos.
- RF-12: SI el agente redacta una promesa que no está en la lista de promesas del cliente, ENTONCES EL SISTEMA la
  rechazará.
- RF-13: SI el agente redacta una cifra o un testimonio sin fuente en el brief, ENTONCES EL SISTEMA lo marcará POR
  CONFIRMAR.
- RF-14: EL SISTEMA no permitirá que un agente apruebe una versión ni un video.
- RF-15: EL SISTEMA no permitirá que un agente publique una página, ni en el laboratorio ni en el dominio del
  cliente.
- RF-16: EL SISTEMA no permitirá que un agente entregue un video para difundirlo fuera de Plano.
- RF-17: EL SISTEMA registrará en cada versión si la hizo un agente o una persona, y cuál.
- RF-18: SI el gasto de IA de un cliente llega a su tope, ENTONCES EL SISTEMA dejará de pedir generaciones para ese
  cliente y lo dirá.

### Edición y revisión por personas

- RF-19: CUANDO una persona ajuste un texto, una imagen o el orden de las secciones, EL SISTEMA mostrará el cambio en
  el lienzo con el mismo resultado que tendrá la página publicada.
- RF-20: CUANDO se guarde una versión nueva, EL SISTEMA la pasará por el Supervisor.
- RF-21: SI dos autores guardan cambios sobre la misma versión, ENTONCES EL SISTEMA guardará el primero y pedirá al
  segundo que revise esos cambios antes de guardar el suyo.
- RF-22: SI una versión cambia después de aprobada, ENTONCES EL SISTEMA pedirá aprobarla de nuevo.
- RF-23: MIENTRAS una versión tenga algo POR CONFIRMAR, EL SISTEMA no la publicará.

### Historial y comentarios

- RF-24: EL SISTEMA conservará todas las versiones de cada página con su fecha, su autor y el veredicto del
  Supervisor.
- RF-25: CUANDO una persona elija dos versiones de una página, EL SISTEMA mostrará qué secciones y qué textos
  cambiaron entre ellas.
- RF-26: CUANDO una persona vuelva a una versión anterior, EL SISTEMA creará una versión nueva igual a esa sin borrar
  las intermedias.
- RF-27: CUANDO una persona deje un comentario en una sección, EL SISTEMA se lo mostrará a las personas del
  laboratorio y del cliente de esa página.
- RF-28: EL SISTEMA reservará cerrar un comentario a las personas.

### Marca del cliente

- RF-29: EL SISTEMA aplicará a cada página los colores, las tipografías, los espaciados y los tamaños de pantalla de
  la marca de su cliente.
- RF-30: EL SISTEMA no ofrecerá a una persona ni a un agente colores, tamaños ni tipografías fuera de la marca del
  cliente.
- RF-31: DONDE una sección tenga variantes con nombre, EL SISTEMA dejará elegir solo entre esas variantes.
- RF-32: SI una combinación de colores de la marca no alcanza un contraste de 4,5:1 para texto normal (WCAG 2.2 AA),
  ENTONCES EL SISTEMA no la ofrecerá para texto.
- RF-33: SI un borrador o un video contiene algo de la lista de lo prohibido de la marca de su cliente (palabras,
  imágenes y clichés que no quiere ver), ENTONCES EL SISTEMA lo rechazará y dirá qué encontró.

### IA por sección

- RF-34: CUANDO una persona pida reescribir una sección, EL SISTEMA reescribirá solo esa sección.
- RF-35: CUANDO el agente reescriba una sección, EL SISTEMA guardará el resultado como borrador.
- RF-36: SI lo que devuelve el agente no tiene la forma de la sección, ENTONCES EL SISTEMA lo descartará sin cambiar
  la página y dirá por qué.

### Imágenes propias

- RF-37: CUANDO una persona de un cliente suba una imagen, EL SISTEMA la guardará solo para ese cliente.
- RF-38: CUANDO se suba una imagen, EL SISTEMA le quitará los metadatos de ubicación y de cámara.
- RF-39: SI un archivo subido no es una imagen de un formato admitido, ENTONCES EL SISTEMA lo rechazará sin
  guardarlo.
- RF-40: CUANDO se suba una imagen, EL SISTEMA propondrá un texto alternativo que una persona puede cambiar.
- RF-41: SI una imagen haría superar el presupuesto de peso de la página, ENTONCES EL SISTEMA no la pondrá en la
  página y dirá cuánto lo excede.

### Video hecho con la landing

- RF-42: CUANDO una persona o el agente pida el video de una versión, EL SISTEMA generará un video corto con la
  marca, los textos y las imágenes de esa versión.
- RF-43: EL SISTEMA generará cada video en proporción 9:16 y en proporción 16:9.
- RF-44: EL SISTEMA rendirá cada video en la máquina de la fábrica, sin red. (Reescrito el 2026-11-13: decía «sin
  enviar el contenido del cliente a ningún servicio externo»; lo que puede salir, y a dónde, lo dicen RF-79 y RF-80.)
- RF-45: EL SISTEMA no pondrá en un video datos de los visitantes de la landing.
- RF-46: MIENTRAS un video no esté aprobado por una persona, EL SISTEMA lo entregará con una marca visible de
  borrador.
- RF-47: SI la versión de la que sale un video tiene algo POR CONFIRMAR, ENTONCES EL SISTEMA no permitirá aprobar el
  video.
- RF-48: CUANDO cambie la versión de la que salió un video aprobado, EL SISTEMA marcará el video como desactualizado.
- RF-49: SI falla la generación de un video, ENTONCES EL SISTEMA lo dirá con el motivo y dejará la página sin
  cambios.
- RF-50: CUANDO el agente termine un video, EL SISTEMA lo pasará por el Supervisor antes de mostrarlo como listo para
  revisar.
- RF-51: CUANDO el agente genere un video, EL SISTEMA guardará con él su tratamiento: la idea en un párrafo, el motivo
  que hila la pieza y las ideas que el agente descartó, con su motivo.
- RF-52: EL SISTEMA entregará cada video con una hoja de cuadros repartidos a lo largo de toda su duración.
- RF-53: CUANDO se pida otra vez el video de una misma versión con el mismo tratamiento, EL SISTEMA generará el mismo
  video, cuadro por cuadro.
- RF-54: CUANDO una persona pida otra idea para el video de una versión, EL SISTEMA generará uno nuevo con otro
  tratamiento y conservará el anterior.
- RF-55: EL SISTEMA pondrá en un video el logo tal como lo subió el cliente, sin redibujarlo.
- RF-56: DONDE un video lleve sonido, EL SISTEMA hará caer cada golpe de sonido en el cuadro del cambio de imagen al
  que pertenece. Con la voz (RF-72), cada frase empieza en el cuadro de su escena.
- RF-57: SI un video tiene más de tres destellos en algún segundo (WCAG 2.2, criterio 2.3.1), ENTONCES EL SISTEMA no
  lo mostrará como listo para revisar y dirá en qué segundo.

### Agentes por MCP y por CLI

- RF-58: EL SISTEMA ofrecerá por MCP y por CLI las acciones de generar, ajustar, comentar, pedir revisión y pedir un
  video.
- RF-59: EL SISTEMA aplicará a un agente conectado por MCP o por CLI los mismos permisos, el mismo Supervisor y los
  mismos topes de gasto que a la pantalla.
- RF-60: SI un agente conectado por MCP o por CLI pide aprobar, publicar o entregar un video para difundirlo,
  ENTONCES EL SISTEMA lo rechazará y lo registrará.
- RF-61: EL SISTEMA identificará a cada agente conectado con una credencial propia de un solo cliente.
- RF-62: CUANDO se revoque la credencial de un agente, EL SISTEMA rechazará sus acciones desde ese momento.
- RF-63: EL SISTEMA registrará cada acción de un agente con su credencial, su fecha y su resultado.

### Los datos de quien deja el formulario

- RF-64: MIENTRAS el aviso de privacidad del cliente no esté vigente, EL SISTEMA no publicará una página suya con
  formulario.
- RF-65: EL SISTEMA no dará a ningún agente acceso a los datos que dejan los visitantes.
- RF-66: EL SISTEMA no usará los datos de los visitantes para generar textos, videos ni ningún otro contenido.
- RF-67: EL SISTEMA mostrará los datos de los visitantes solo a las personas con el rol que los ve en el cliente
  dueño de esa landing.

### Publicación

- RF-68: SI una versión no se probó antes en el laboratorio, ENTONCES EL SISTEMA no la publicará en el dominio del
  cliente.
- RF-69: CUANDO una persona publique una versión aprobada, EL SISTEMA publicará exactamente lo aprobado, con la misma
  huella.

### Permiso de quien sale en una foto (decidido por el laboratorio el 2026-11-12)

- RF-70: CUANDO una persona de un cliente suba una imagen, EL SISTEMA le pedirá declarar si en ella se reconoce a
  alguien y, si es así, que tiene su permiso para páginas y videos de ese cliente; sin esa declaración no la guardará,
  y guardará quién la hizo y cuándo.

### Duración y sonido del video (decidido por el laboratorio el 2026-11-13)

- RF-71: SI una composición de video dura más de 30 segundos, ENTONCES EL SISTEMA no la rendirá y dirá que el video
  dura a lo más 30 segundos.
- RF-72: EL SISTEMA pondrá en cada video la voz de su guion aprobado y ningún otro sonido. (Revisado el mismo día: por
  la mañana decía «sin pista de sonido».)

### De un encargo a un video, en ocho estaciones (decidido por el laboratorio el 2026-11-13)

El encargo (el brief y la versión aprobada) lo pone una persona; en medio trabaja la máquina: quien reparte, un agente
por video, hechos, guion, crítico, voz, láminas, quien sale en cámara, render por turno y la cola de entrega. Sin el sí
de una persona, nada sale.

- RF-73: CUANDO llegue el encargo de un video, EL SISTEMA le asignará un agente propio con su carpeta de trabajo, y el
  agente que reparte los encargos no escribirá ninguno.
- RF-74: EL SISTEMA escribirá los hechos de un video solo con lo que dicen la versión aprobada de la página y el brief.
- RF-75: SI una frase del guion no se apoya en un hecho, ENTONCES EL SISTEMA la rechazará y dirá cuál.
- RF-76: CUANDO el guion de un video esté escrito, EL SISTEMA lo hará revisar por un crítico que no vio cómo se
  escribió.
- RF-77: SI el crítico rechaza el guion, ENTONCES EL SISTEMA lo hará corregir y volver a grabar, hasta el número máximo
  de intentos de RF-11, y después lo pasará a una persona.
- RF-78: SI la transcripción de la voz grabada no coincide con el guion, ENTONCES EL SISTEMA no la usará y la volverá a
  grabar.
- RF-79: DONDE un cliente lo haya permitido, EL SISTEMA podrá grabar la voz con ElevenLabs, poner en cámara un avatar de
  HeyGen y generar láminas con el generador de imágenes de OpenAI.
- RF-80: EL SISTEMA enviará a un servicio externo solo el guion o la indicación de la estación que lo usa, y nunca datos
  de los visitantes ni de otro cliente.
- RF-81: SI en cámara aparece una persona real, grabada o hecha avatar, ENTONCES EL SISTEMA exigirá la declaración de su
  permiso para los videos de ese cliente, como con las fotos (RF-70).
- RF-82: EL SISTEMA guardará con su huella cada voz, avatar o lámina que devuelva un servicio externo, y la reusará al
  volver a rendir el mismo video.
- RF-83: EL SISTEMA aplicará a cada servicio externo un tope de gasto por cliente.
- RF-84: CUANDO una persona apruebe un video, EL SISTEMA dejará listos su título, su descripción y su miniatura para que
  una persona lo suba, y no lo subirá a ninguna red.
- RF-85: CUANDO una persona apruebe un video, EL SISTEMA guardará con la aprobación el guion aprobado.

### Quién enciende un servicio externo (decidido por el laboratorio el 2026-11-13)

Mandar contenido de un cliente fuera de la máquina lo decide el cliente; el gasto, el laboratorio, que paga las llaves.

- RF-86: EL SISTEMA tendrá apagado cada servicio externo de un negocio hasta que lo encienda una persona del cliente con
  permiso de aprobar, servicio por servicio.
- RF-87: CUANDO alguien encienda o apague un servicio externo de un negocio, EL SISTEMA lo anotará con quién, cuál y
  cuándo; apagarlo lo puede también el laboratorio.
- RF-88: SI el gasto del mes de un servicio externo de un negocio llega al 80 % de su tope, ENTONCES EL SISTEMA lo
  avisará a las personas del negocio.
- RF-89: SI un video necesitaría pasar el tope del mes de un servicio externo, ENTONCES EL SISTEMA no llamará a ese
  servicio, hará esa estación con lo local y lo dirá.

## Requisitos no funcionales

- **Las páginas publicadas** mantienen el presupuesto del PRP-014:
  - 60 KB de HTML, 30 KB de CSS y 200 KB por sitio;
  - LCP de 2,5 s como máximo y CLS de 0,1 como máximo;
  - sin JavaScript ni rastreadores.
- **Accesibilidad**: el editor y las páginas cumplen WCAG 2.2 AA. Cada acción del editor se hace con teclado, salvo
  confirmar lo irreversible, que pide un clic humano como en la capa. En los videos, cada texto se queda quieto al
  menos 1 s para poder leerlo.
- **Tiempo de una persona**: alguien sin conocimientos técnicos ajusta y aprueba un borrador de Turno 25 en menos de
  10 minutos. Es el criterio heredado del PRP-014, y lo mide el laboratorio.
- **Gasto**: cada generación queda en la contabilidad con sus topes por tarea, por cliente, total y por hora. Una
  llamada sin datos de uso queda con coste desconocido, nunca cero.
- **Perímetro (C4)**: ni el contenido del cliente ni los datos de los visitantes salen hacia un servicio de video. Lo
  único que sale de la máquina es el texto que va al proveedor del modelo, como en el PRP-014.
- **Idioma**: español en la interfaz y en los mensajes del sistema.

## Casos límite

- **Un brief vacío o con contradicciones**: el agente no inventa. Lo que falta queda POR CONFIRMAR (RF-13) y lo que
  no hay se dice (RF-8).
- **El agente y una persona guardan a la vez** sobre la misma versión: aplica RF-21; ninguno pisa al otro.
- **Volver a una versión que hoy el Supervisor rechaza**, porque las reglas cambiaron desde entonces: la versión
  nueva pasa por el Supervisor (RF-20, RF-26) y no queda aprobada por haberlo estado antes.
- **El tope de gasto se alcanza a mitad de una generación**: lo ya generado queda como borrador incompleto y se dice
  (RF-18).
- **El Supervisor no está disponible**: nada se muestra como listo para revisar, porque RF-9 exige su veredicto.
- **Una imagen enorme, de otro formato o que rompe el presupuesto**: RF-39 y RF-41.
- **El render del video falla o se interrumpe**: RF-49. La página no cambia.
- **Se revoca la credencial de un agente en plena tarea**: sus acciones siguientes se rechazan (RF-62). Lo ya hecho
  queda en el registro (RF-63).
- **Un cliente con el aviso de privacidad sin vigencia** quiere publicar una página con formulario: RF-64.
- **Pedir otra idea de video una y otra vez**: cada video cuenta contra el tope de gasto del cliente (RF-18) y los
  anteriores se conservan (RF-54).
- **Un logo que no se ve bien en 9:16 o en 16:9**: no se redibuja (RF-55); se dice y el cliente sube otra versión.
- **Un video aprobado cuya página cambia**: queda desactualizado (RF-48) y hay que aprobar uno nuevo.

## Impacto sobre terceros (control C4)

**Visitantes que dejan sus datos en el formulario** (la parte que marcó el laboratorio). No firmaron nada con
nosotros: ninguna firma autoriza dañarlos, así que el diseño los protege por construcción. Los daños posibles, sin
atacante y con todo funcionando, son tres:
- que sus datos se recojan sin un aviso de privacidad vigente;
- que los vea quien no debe;
- que un agente los use para generar contenido.

Lo que los mitiga:
- sin aviso vigente no se publica ningún formulario (RF-64), que es la regla firmada del 2026-11-10;
- ningún agente los ve ni los usa (RF-65 y RF-66);
- solo los ve quien tiene el rol en el cliente dueño (RF-67);
- nunca salen en un video (RF-45);
- el perímetro: nada sale hacia un servicio de video.

**Considerados y no marcados por el laboratorio**, con lo que ya los contiene:
- *Las personas que aparecen en fotos o videos del cliente*: el cliente aprueba cada imagen al usarla, los
  metadatos de ubicación se borran (RF-38) y quien sube la foto declara que tiene el permiso de quien se reconoce en
  ella (RF-70, decidido el 2026-11-12).
- *Los clientes del cliente que deciden por una cifra o una promesa*: las promesas fuera de la lista se rechazan
  (RF-12), lo que no tiene fuente queda POR CONFIRMAR (RF-13) y nada POR CONFIRMAR se publica (RF-23) ni se aprueba
  en video (RF-47).
- *Quien ve el video en redes*: una persona fotosensible puede tener una crisis con destellos rápidos. Ningún video
  con más de tres destellos en un segundo llega a revisión (RF-57).
- *El propio cliente*: nada sale sin la aprobación de una persona (RF-14 a RF-16), y un video en borrador lleva su
  marca (RF-46).

## Fuera de alcance

- **Video dentro de la landing**: rompe «sin JavaScript» y los 200 KB por sitio.
- **Rendir fuera de la máquina**: ni la nube de HeyGen ni la de HyperFrames rinden. Los servicios externos solo
  entregan voz, avatar o láminas a su estación, y el render sigue sin red (revisado el 2026-11-13: antes quedaban
  fuera los avatares y las voces sintéticas).
- **Subir el video a redes desde Plano**: lo sube una persona (RF-84).
- **Música** u otro audio que no sea la voz del guion (RF-72).
- **Que un agente apruebe, publique en el laboratorio o en un dominio, o difunda un video**: lo hace siempre una
  persona.
- **Publicación programada.**
- **De god-animation**:
  - la «pieza viva», un HTML animado que se toca: rompe «sin JavaScript» en la landing;
  - el modo mixto con imágenes generadas **sin el permiso del cliente** (con su permiso entra desde el 2026-11-13:
    RF-79);
  - la galería de videos ajenos, que se bajan para usarlos como referencia;
  - copiar su texto o sus scripts, que no tienen licencia.
- **Agencias o terceros que gestionen varios clientes**: solo entran el laboratorio y cada cliente.
- **Estilos sueltos** (colores, tamaños o tipografías fuera de la marca).
- **Capas, atajos de teclado y paleta de comandos (⌘K)** como funciones propias del editor. No se preguntaron en la
  entrevista: entran en otra versión si el laboratorio las pide.
- **Medir la conversión** y las pruebas A/B. Es la corrida 2 del goal `landing-nicho`, que va aparte.
- **Cambiar las tres reglas de publicación del 2026-11-10.**

## Criterios de finalización

- Cada RF tiene una prueba automática en verde. El aislamiento entre clientes (RF-2, RF-3, RF-37 y RF-61) se prueba
  con dos clientes sintéticos y la base con sus políticas reales.
- **Demo del flujo agent-first**, sin que nadie toque nada: del brief de Turno 25 sale un borrador revisado por el
  Supervisor y un video 9:16 y otro 16:9, los dos marcados como borrador y con su tratamiento y su hoja de cuadros.
- **Demo por MCP y CLI**: el mismo flujo, conducido por un agente conectado. Sus intentos de aprobar, publicar o
  difundir se rechazan y quedan registrados.
- **Los 10 minutos**: una persona sin conocimientos técnicos ajusta y aprueba ese borrador en menos de 10 minutos,
  medido por el laboratorio.
- **Gobernanza firmada antes de usar datos reales**:
  - el C3 de la subida de imágenes, de la entrada de agentes por MCP y CLI, y del render local;
  - la salida del perímetro (C4) de cada servicio externo (ElevenLabs, HeyGen, el generador de imágenes de OpenAI) y la
    AISIA de los medios sintéticos, antes de encender cada servicio;
  - la AISIA del flujo agent-first sobre el formulario;
  - el CDC del ruteo «necesito una landing», si se cambia.
- `npm run validate` en verde.

## Dudas abiertas

- [NECESITA ACLARACIÓN] ¿Cuántos intentos de corrección tiene el agente antes de pasarle un borrador rechazado a una
  persona (RF-11)? Se propone 3.
- [NECESITA ACLARACIÓN] ¿Cuánto puede tardar, como máximo, un borrador revisado desde que se entrega el brief?
- [NECESITA ACLARACIÓN] El peso máximo del video. Medido en la fase 6: unos 500 KB por 8 segundos en 1080×1920.
- **Resuelta el 2026-11-13**: el video dura a lo más 30 segundos (RF-71). Por la mañana se decidió «sin sonido»; por
  la tarde, que lleva la voz de su guion y ningún otro sonido (RF-72): sin música no hay biblioteca ni derechos que
  elegir.
- **Resuelta el 2026-11-13**: el video se hace en ocho estaciones, como el flujo de Levy (RF-73 a RF-85). En cámara y
  en las láminas, mixto: local o, con el permiso del cliente, HeyGen y el generador de imágenes de OpenAI; la voz, local
  (Piper) o ElevenLabs; el guion dice frases nuevas solo si cada una se apoya en un hecho; y Plano deja el video listo
  para que una persona lo suba, sin subirlo.
- **Resuelta el 2026-11-13**: un servicio externo lo enciende una persona del cliente con permiso de aprobar, servicio
  por servicio, con bitácora; está apagado hasta entonces y apagarlo lo puede también el laboratorio (RF-86, RF-87). El
  tope de cada servicio lo fija el laboratorio, que paga las llaves; subirlo por encima del de la configuración es una
  decisión de riesgo firmada (C5). Al 80 % se avisa y al tope se sigue con lo local (RF-88, RF-89).
- **Resuelta el 2026-11-13** (AISIA de los servicios externos, decisión 1 y su revisión 1): todo video dice al final de
  su descripción qué se generó con IA (la voz siempre, la local también; el presentador y la imagen si los lleva), y
  «Para subirlo» recuerda marcar la declaración de contenido generado con IA de la red; en pantalla, no.
- **Resuelta el 2026-11-14**: la credencial de un agente (RF-61) la da **solo el laboratorio**, para un solo cliente; el
  secreto se muestra una vez y se guarda su huella. La revoca, al instante (RF-62), el laboratorio o una persona de ese
  cliente con permiso de aprobar. El cliente ve la bitácora de lo que hizo cada agente (RF-63), también lo rechazado.
- [NECESITA ACLARACIÓN] La licencia de la voz local (Piper `es_MX-claude-high`) para videos de clientes que pagan: se
  confirma antes de usarla con un cliente real.
- **Resuelta el 2026-11-12**: el permiso de publicar (RF-5) lo puede tener alguien del cliente. Lo da solo el
  laboratorio.
- **Resuelta el 2026-11-12**: los datos de los visitantes (RF-67) los ven las personas del cliente con el permiso, y
  también el laboratorio para dar soporte, pero solo si se lo da alguien del cliente que ya lo tiene. Cada alta y baja
  queda en la bitácora: quién, a quién y cuándo.
- **Resuelta el 2026-11-12**: las imágenes con personas. Quien sube la foto declara si se reconoce a alguien y, si es
  así, que tiene su permiso para páginas y videos de ese cliente; sin esa declaración no se sube, y queda quién la hizo
  y cuándo (RF-70).
- **Resuelta el 2026-11-11**: la licencia de HyperFrames es Apache-2.0, verificada en el `LICENSE` de su repo
  (`heygen-com/hyperframes`) y en npm (`hyperframes` 0.9.34, con procedencia SLSA).
- [NECESITA ACLARACIÓN] El modo «libertad total» de god-animation (el agente decide historia, imagen y sonido en
  sesiones largas): ¿entra como opción que pide una persona del laboratorio para una pieza especial, con su propio
  tope de gasto y pasando igual por el Supervisor y la marca, o queda fuera de esta versión? Se propone que entre así
  y nunca como camino por defecto, como decidió la propuesta de video del 2026-09-26.
- [NECESITA ACLARACIÓN] ¿Se edita también desde el teléfono, o solo desde una computadora?
