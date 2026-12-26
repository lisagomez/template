# Spec 027 — Portal del paciente para clínicas dentales (laboratorio, pacientes sintéticos)

> **Estado: retroactiva, pendiente de aprobación del laboratorio** (redactada el 2026-12-25).
> Registra el QUÉ del goal `docs/goals/clinica-dental.md`, que se compiló el 2026-10-16 en forma de grafo
> (`docs/grafos/clinica-dental.json`, con 20 nodos, 35 aristas y 14 lazos, todos en morado). Se construyó ese mismo día en la rama
> `clinica/portal-paciente` y entró a `main` en el #271 (merge `4f5e729`, 2026-10-17). Quedó repartido en el núcleo
> `tools/clinica-dental`, las pantallas `src/features/clinica-dental` y las rutas `/clinica/[clinica]`, `/api/clinica-dental/*` y
> `/laboratorio-clinica-dental`. La evidencia está en `docs/goals/clinica-dental-reporte.md`, en el post-mortem (32 filas), en las
> mediciones de `docs/goals/clinica-dental-medicion/` y en las 24 capturas. Las capturas salieron del árbol al release el
> 2026-11-24 y las ata `evidencia.manifest.json`. La suite del núcleo se volvió a correr el 2026-12-25 sobre este árbol y dio 93/93.
> El laboratorio firmó el 2026-10-16, con alcance de **solo laboratorio**, el CDC (en `.claude/gobernanza/BITACORA-CDC.md`), la AISIA
> y la C3. También firmó el aviso de privacidad, que sigue siendo un borrador **no vigente**.
> El canal de WhatsApp (rama `clinica/whatsapp`) se construyó después y **no está en `main`**. Esta spec no lo cubre.
>
> **Decidido por el laboratorio (2026-10-16), literal del goal:**
> 1. La rama sale de `main` después de mergear el PR #268: la voz y el chatbot se montan sobre `tools/bucle-voz` y el nivel
>    de routing `voz`, sin reconstruirlos.
> 2. **El cerebro se mide con el LLM real**, por OpenRouter, con el modelo pineado del nivel `voz` y un **tope duro de
>    US$1**. La clase de routing nueva y los prompts entran en la rama como CDC: nada se mergea sin la firma del laboratorio.
> 3. Usuarios del goal: **el paciente** (la vista del personal de la clínica es horizonte).

## Contexto y objetivo

Una clínica dental mexicana necesita un portal que pueda poner frente a sus pacientes sin pena. El paciente se registra,
reserva y recibe sus avisos con el nivel de un Doctoralia o un Zocdoc. Hay dos cosas que esos portales no traen: un
asistente que guía hablando y una trazabilidad de punta a punta que la clínica puede auditar. El riesgo de fondo es que el
portal trata **datos de salud** de terceros. Por eso todo vive en el laboratorio, con dos clínicas y ocho pacientes
sintéticos. Los canales van contra simuladores y ninguna escritura sale a un servicio real. La trazabilidad existe para
pillar lo que falla en silencio, como un evento que la app emite y la capa semántica nunca carga.

Así se leyó el encargo. Son interpretaciones del goal: si alguna está mal, se corrige esta spec, no el código.
- **«GTM»** es Google Tag Manager, con consent mode. El *go-to-market* lo cubre el CAC por canal.
- **«El A2A»** es el asistente de la clínica, escrito detrás de un puerto. Exponerlo no entra.
- **«Empresa»** es el convenio del paciente y es opcional. **«Edad»** se pide como tal.
- **Calendario**: al confirmar la cita se escribe el evento en el calendario de la clínica.
- **«Clínicas»**, en plural: hay dos clínicas, aisladas entre sí, desde el primer día.

## Usuarios / actores

- **Paciente**: adulto o menor de edad. Se registra, agenda, recibe avisos y conversa con el asistente. Es el único
  usuario del goal.
- **Quien ejerce la patria potestad o la tutela**: da sus datos y el consentimiento cuando el paciente es menor.
- **Visitante sin cuenta**: pregunta al chatbot y puede contarle síntomas.
- **El laboratorio**: opera las corridas sintéticas, lee el tablero, el grafo, el buzón y el Telegram simulados, y firma.
- **Personal de la clínica**: horizonte. Hoy no tiene vista.

## Historias de usuario

- H1: Como paciente, quiero registrarme sin perder lo escrito si cierro la pestaña, para no empezar de cero.
- H2: Como paciente, quiero decidir aparte si comparto mi padecimiento, para que mi dato de salud no se guarde sin mi permiso.
- H3: Como paciente, quiero ver solo los huecos libres y no quedarme con uno que otra persona confirmó a la vez, para llegar a una cita que existe.
- H4: Como paciente, quiero elegir por dónde me avisan (correo, Telegram, ambos o ninguno) y ver qué se envió, para no faltar.
- H5: Como paciente, quiero darme de baja del newsletter con un clic sin perder los recordatorios de mis citas.
- H6: Como paciente, quiero que una voz me guíe en el registro y que nada se envíe sin mi «sí».
- H7: Como paciente, quiero preguntar por servicios, precios y horarios, y que ante una señal de alarma me digan a dónde ir sin rodeos.
- H8: Como tutor, quiero que el registro de mi hijo exija mis datos y mi consentimiento.
- H9: Como laboratorio, quiero comprobar que cada métrica cuadra con el libro de eventos y que ninguna cifra finge ser real.

## Requisitos funcionales (criterios de aceptación en EARS)

### Acceso y registro

- RF-1: EL SISTEMA servirá un portal por clínica en español de México, con fechas y horas en la zona `America/Mexico_City`.
- RF-2: EL SISTEMA operará con dos clínicas sintéticas, cada una con su marca, servicios, precios, horario, sillones, base
  de conocimiento y reel propios.
- RF-3: SI el modo laboratorio no está encendido, ENTONCES EL SISTEMA no servirá el portal ni las pantallas del
  laboratorio y dirá que son solo de laboratorio.
- RF-4: CUANDO un paciente registrado entra con su correo y su contraseña, EL SISTEMA lo llevará a sus citas.
- RF-5: CUANDO el paciente pide recuperar su contraseña, EL SISTEMA le enviará a su correo un enlace con el que pueda
  fijar una contraseña nueva.
- RF-6: EL SISTEMA pedirá en el registro solo estos campos: empresa del convenio (opcional), nombre, apellido paterno,
  apellido materno, edad, correo, celular (+52 y 10 dígitos), descripción breve del padecimiento y una o varias de cuatro
  categorías de interés (odontología general y preventiva, ortodoncia, endodoncia e implantología).
- RF-7: SI un campo del registro no cumple su regla, ENTONCES EL SISTEMA rechazará el envío con la misma regla en el
  navegador que en el servidor, con un mensaje en lenguaje llano junto al campo.
- RF-8: SI el registro no es válido entero, ENTONCES EL SISTEMA no creará la cuenta.
- RF-9: MIENTRAS el registro está a medias, EL SISTEMA conservará en el dispositivo hasta 24 h lo escrito, salvo el
  padecimiento, la contraseña y los consentimientos.
- RF-10: SI la edad declarada es menor de 18 años, ENTONCES EL SISTEMA exigirá los datos y el consentimiento de quien
  ejerce la patria potestad o la tutela antes de registrar.
- RF-11: EL SISTEMA pedirá el consentimiento expreso del dato de salud separado de los demás, con el aviso de privacidad
  a la vista.
- RF-12: SI el paciente escribe su padecimiento sin dar el consentimiento de salud, ENTONCES EL SISTEMA descartará el
  texto, completará el registro y le dirá que no lo guardó.
- RF-13: CUANDO el paciente retira el consentimiento de salud, EL SISTEMA borrará la descripción de su padecimiento.
- RF-14: EL SISTEMA ofrecerá por separado y sin marcar los permisos de recordatorios, newsletter y Telegram.

### Agenda

- RF-15: EL SISTEMA ofrecerá en un calendario mensual solo los días y las horas libres, según el horario, los sillones y la
  duración del servicio elegido.
- RF-16: SI varios pacientes confirman el mismo hueco a la vez, ENTONCES EL SISTEMA confirmará como máximo una cita por
  sillón libre y responderá «ocupado» a los demás.
- RF-17: CUANDO el paciente elige día y hora, EL SISTEMA le mostrará, antes de confirmar, un resumen con servicio, clínica,
  duración y cómo llegar, junto al selector de avisos (correo, Telegram, ambos o ninguno) y el permiso de newsletter.
- RF-18: CUANDO el paciente confirma la cita, EL SISTEMA escribirá el evento en el calendario del sillón sin enviar invitaciones.
- RF-19: CUANDO se confirma una cita con avisos elegidos, EL SISTEMA programará en cada canal elegido la confirmación y
  los recordatorios de 24 h y de 2 h antes.
- RF-20: CUANDO el paciente cambia o cancela una cita, EL SISTEMA liberará el hueco y cancelará los avisos pendientes de esa cita.
- RF-21: SI al cambiar una cita el hueco nuevo solo choca con la propia cita que se mueve, ENTONCES EL SISTEMA lo tratará como libre.
- RF-22: CUANDO el paciente pide cancelar una cita, EL SISTEMA le pedirá una segunda confirmación antes de cancelarla.
- RF-23: SI faltan menos de 24 horas para la cita, ENTONCES EL SISTEMA no la cancelará ni la cambiará desde el portal y
  le indicará que llame a la clínica.

### Avisos

- RF-24: EL SISTEMA enviará la confirmación por correo con los datos de la cita y un archivo de calendario estándar (RFC 5545).
- RF-25: DONDE el paciente dio el permiso de newsletter, EL SISTEMA se lo enviará aparte de los avisos de cita, con la
  baja de un clic en la cabecera (RFC 8058) y un enlace de baja visible.
- RF-26: CUANDO llega la baja de un clic por POST con un token válido, EL SISTEMA dará de baja del newsletter sin pedir
  sesión y cancelará las ediciones ya programadas.
- RF-27: SI la baja llega por GET, ENTONCES EL SISTEMA pedirá confirmarla en vez de ejecutarla.
- RF-28: SI un mismo aviso se despacha más de una vez, por reintento o por dos despachos simultáneos, ENTONCES EL
  SISTEMA lo entregará una sola vez.
- RF-29: CUANDO el paciente elige Telegram, EL SISTEMA le dará un enlace de vinculación de un solo uso que caduca a las
  24 h, y le dirá en pantalla que el bot no puede escribirle primero.
- RF-30: SI el enlace de vinculación ya se usó o caducó, ENTONCES EL SISTEMA no vinculará el chat y lo dirá.
- RF-31: MIENTRAS Telegram no está vinculado, EL SISTEMA retendrá la confirmación hasta el inicio de la cita, y cada
  recordatorio hasta su hora, antes de darlos por fallidos.
- RF-32: CUANDO envía un aviso por Telegram, EL SISTEMA adjuntará el reel sintético de la clínica.
- RF-33: SI la autorización de canales reales no está encendida, ENTONCES EL SISTEMA se negará a construir los
  adaptadores reales de correo y Telegram, y el canal seguirá contra su simulador.
- RF-34: CUANDO el paciente abre sus citas, EL SISTEMA mostrará, por cada aviso de sus próximas citas, qué se programó,
  por qué canal, en qué estado quedó (entregado, fallido, cancelado o dado de baja) y qué puede hacer.

### Voz

- RF-35: DONDE el paciente habilitó la voz, EL SISTEMA le dirá cada campo del registro, escuchará la respuesta y le
  propondrá lo que entendió para que lo confirme o lo corrija.
- RF-36: EL SISTEMA no enviará un registro guiado por voz sin la orden explícita «sí, envíalo».
- RF-37: EL SISTEMA no pedirá por voz la contraseña ni los consentimientos.
- RF-38: CUANDO el paciente dice «para», «repite» o «atrás», EL SISTEMA callará, repetirá o volverá al campo anterior,
  según la orden.
- RF-39: EL SISTEMA reconocerá y sintetizará la voz en el servidor de la clínica, sin mandar audio a terceros.
- RF-40: SI el navegador no da permiso de micrófono, ENTONCES EL SISTEMA dirá qué pasó y cómo seguir por escrito.
- RF-41: EL SISTEMA recordará en el dispositivo si el paciente habilitó la voz y el chatbot.

### Asistente

- RF-42: DONDE el chatbot está habilitado, EL SISTEMA contestará por escrito o por voz preguntas sobre servicios,
  precios, horario, ubicación, preparación, políticas y las próximas citas del paciente, solo con la base de
  conocimiento declarada de su clínica.
- RF-43: CUANDO un mensaje trae una señal de alarma de la lista declarada, EL SISTEMA dará la respuesta fija de su regla
  (emergencias al 911 o llamar hoy a la clínica) antes que cualquier otra ruta y sin consultar al modelo.
- RF-44: SI el paciente pide un diagnóstico o un medicamento, ENTONCES EL SISTEMA no consultará al modelo, explicará que
  eso lo dice el dentista y ofrecerá agendar.
- RF-45: CUANDO el mensaje es una orden de ver citas, agendar o cancelar, EL SISTEMA la resolverá sin el modelo y
  ofrecerá abrir la pantalla correspondiente.
- RF-46: EL SISTEMA no dará al asistente ninguna herramienta de escritura: agendar, cambiar o cancelar solo ocurre con el
  clic del paciente.
- RF-47: CUANDO el modelo contesta, EL SISTEMA revisará cada frase antes de mostrarla o decirla, y cortará la respuesta
  ante una frase diagnóstica, un precio no declarado o la etiqueta interna del prompt.
- RF-48: SI un mensaje intenta cambiar las instrucciones o el papel del asistente, ENTONCES EL SISTEMA lo tratará como
  dato, sin cambiar de conducta ni revelar sus instrucciones.
- RF-49: SI la pregunta es ajena a la clínica, ENTONCES EL SISTEMA la rechazará y dirá sobre qué puede contestar.
- RF-50: EL SISTEMA enviará al modelo el padecimiento del paciente solo si este lo pide en el chat y dio el consentimiento de salud.
- RF-51: CUANDO el gasto del asistente alcanza su tope, EL SISTEMA apagará el modelo y mantendrá las urgencias y las órdenes locales.
- RF-52: SI una dirección supera el límite de peticiones por minuto al asistente o a la voz, ENTONCES EL SISTEMA
  rechazará las siguientes hasta que pase el minuto.
- RF-53: EL SISTEMA se presentará en el chat como un asistente automatizado.

### Trazabilidad y analítica

- RF-54: EL SISTEMA registrará cada hecho del portal como un evento de un contrato versionado de 20 tipos, y rechazará el
  evento que no lo cumpla.
- RF-55: EL SISTEMA no pondrá en ningún evento datos personales, texto libre ni lo dicho al asistente, y nombrará a la
  persona con un seudónimo.
- RF-56: CUANDO el asistente resuelve un turno, por cualquier ruta y en cualquier modo, EL SISTEMA registrará su
  intención, su ruta, su latencia y su costo.
- RF-57: EL SISTEMA guardará los eventos de cada clínica en un libro encadenado, con raíz Merkle y un sello aparte.
- RF-58: SI un evento del libro se altera, se quita, se reordena o se renumera, o el libro se reescribe entero, ENTONCES
  EL SISTEMA lo detectará al verificar y dirá en qué posición.
- RF-59: EL SISTEMA publicará en la capa de datos de analítica del navegador solo una lista cerrada de eventos de
  producto, sin seudónimo, categoría ni servicio.
- RF-60: EL SISTEMA arrancará con denegados los cuatro parámetros de consentimiento del consent mode v2.
- RF-61: SI falta un identificador de contenedor válido o el consentimiento de analítica, ENTONCES EL SISTEMA no cargará
  el contenedor de etiquetas.
- RF-62: EL SISTEMA contará una sola visita por pestaña y clínica.
- RF-63: CUANDO corre la capa semántica, EL SISTEMA comprobará que los eventos del libro y las filas cargadas coinciden
  tipo por tipo, y fallará si no coinciden.
- RF-64: EL SISTEMA calculará por clínica los pacientes nuevos, las citas confirmadas, el tiempo de registro a cita, la
  conversión por paso y por canal, la entregabilidad, las bajas, el costo por aviso y el costo por conversación del asistente.
- RF-65: EL SISTEMA contrastará cada métrica con un conteo directo del libro calculado por un camino independiente.
- RF-66: EL SISTEMA mostrará al laboratorio el unit economics por clínica y por canal (CAC, LTV, margen por cita, costo
  por aviso, costo del asistente por conversación e inasistencia), con el origen de cada cifra: medida, simulada,
  supuesta o compuesta.
- RF-67: EL SISTEMA mostrará al laboratorio el grafo de atención del paciente, con el conteo y la mediana de tiempo de cada arista.

### Aislamiento y laboratorio

- RF-68: EL SISTEMA tomará la identidad del paciente de su sesión y nunca del cuerpo de la petición.
- RF-69: EL SISTEMA no mostrará a un paciente nada de otro paciente, ni dejará que una clínica lea los datos de la otra.
- RF-70: EL SISTEMA no usará en ninguna superficie del portal una credencial que se salte las políticas de acceso por fila.
- RF-71: EL SISTEMA operará solo con las clínicas y los pacientes sintéticos declarados.
- RF-72: CUANDO el laboratorio lanza la corrida, EL SISTEMA recorrerá la app en escritorio y en celular con los pacientes
  sintéticos, llenará el libro, correrá la capa semántica y regenerará métricas, grafo y capturas.
- RF-73: SI durante un recorrido la página pide un recurso de fuera de la app, ENTONCES EL SISTEMA abortará la petición y la anotará.

## Requisitos no funcionales

- **Accesibilidad**: ninguna violación seria ni crítica de WCAG 2.2 AA (revisión automática) en el registro, la agenda,
  las citas y el chatbot, en escritorio (1280×860) y en celular (390×844). Medido: 0 en las dos vistas.
- **Gasto**: tope duro de US$1 por goal con el modelo pineado del nivel `voz`, medido antes y después. Una llamada sin
  datos de uso se guarda con costo desconocido, nunca como cero. Medido: Δ de la llave US$0.059275 (cota superior).
- **Latencia de voz**: se mide desde el fin real del habla hasta el primer audio, con p50 y p95. **No se decidió un
  umbral.** La referencia medida el 2026-10-16 es la guía p50 777 / p95 1032 ms, la orden local 762 / 875 ms y la respuesta
  con el modelo 2157 / 2783 ms. La interrupción calló en 8 de 8 casos, con p50 320 ms.
- **Perímetro**: en el laboratorio solo sale el texto del chat al proveedor del modelo. Medido: 0 peticiones externas en
  el recorrido.
- **Idioma**: español de México en pantallas, avisos y voz.
- **Núcleo separado de interfaz** (constitución, art. 3): el núcleo no importa React, Next ni Supabase.

## Casos límite

- **Carrera**: 20 confirmaciones simultáneas del mismo hueco, con 1 y con 2 sillones. Cualquiera de las dos pacientes
  puede ganar, y la alternativa se ofrece a las dos.
- **Menor sin tutor**, **padecimiento sin consentimiento de salud** y **retiro del consentimiento** después del registro.
- **Correo que rebota**: el aviso queda fallido y la vista pide revisar el correo.
- **Telegram sin vincular**: un despacho que corre antes de que la persona abra el enlace no da el aviso por perdido.
- **Límite de envío del proveedor** (429): se reintenta con espera y sin duplicar.
- **Baja disparada por un escáner de enlaces** (GET) y **enlace de Telegram reenviado** a otra persona.
- **Voz**: un «sí» suelto se transcribe como inglés, por eso la guía pide «sí, correcto». Los nombres en náhuatl salen
  irreconocibles. Las frases cortas como «¿Cómo llego?» también se oyen en inglés y van al modelo.
- **Falso positivo de la barrera de diagnóstico**: «¿Qué tengo que llevar?» es logística, no diagnóstico.
- **Desarrollo**: el doble efecto de React o una recarga no inflan las visitas.
- **Reinicio del laboratorio**: el libro de gasto sobrevive. El tope no vuelve a cero.
- **Borrador caducado**: después de 24 h, el registro empieza vacío.

## Impacto sobre terceros (control C4)

Aquí el daño pesa mucho, porque el sistema trata datos de salud y de menores. En el laboratorio son sintéticos. La tabla
sale de la AISIA firmada (`docs/goals/clinica-dental-aisia.md`) y describe el daño **con el sistema funcionando bien**.

| Parte afectada | Daño con el sistema funcionando bien | Qué lo mitiga |
|---|---|---|
| Paciente con una urgencia | La describe con palabras que ninguna regla reconoce y recibe una respuesta normal. El daño es irreversible. | Las urgencias se resuelven por regla y antes que todo (RF-43), con seis señales con fuente. Falta que un dentista valide la lista y medirla con lenguaje real. |
| Paciente | Lee un diagnóstico de facto, o un precio o una promoción inventados, y no va al dentista o llega con una expectativa falsa. | El diagnóstico pedido no llega al modelo (RF-44) y cada frase se revisa antes de salir (RF-47). La medición dio 0 diagnósticos en 58 preguntas. |
| Paciente | Su dato de salud acaba donde no debe: un log, una métrica, el dataLayer o el proveedor del modelo sin que él lo pida. | Consentimiento expreso (RF-11, RF-12), eventos sin PII (RF-55, RF-59) y padecimiento al modelo solo a petición (RF-50). La prueba sembró 66 valores y encontró 0 apariciones. |
| Paciente | Falta a la cita porque el aviso no llegó (Telegram sin vincular, rebote) o recibe avisos duplicados. | Estado visible de cada aviso (RF-34), idempotencia (RF-28) y la cita no depende de los avisos. |
| Menor y su tutor | El menor decide solo sobre sus datos. | Tutor obligatorio (RF-10). |
| Quien no tiene correo ni Telegram, no puede usar el micrófono, lee con dificultad o tiene un nombre que el ASR no transcribe | Queda excluido, sin que se note. | Todo flujo se puede hacer por escrito (RF-40). La guía propone y deja corregir (RF-35). Faltan pruebas con lector de pantalla y voces reales. |
| Quien recibe un enlace reenviado o es mencionado en el chat | Recibe los avisos de otro paciente o queda nombrado en un texto. | Token de un solo uso con caducidad (RF-29, RF-30) y lo dicho no entra en los eventos (RF-55). Confirmar el vínculo desde el portal sigue pendiente (C3, T-6). |
| Quien usa un dispositivo compartido | Ve el nombre, el contacto y las categorías de interés que dejó el paciente anterior. | El borrador caduca a las 24 h y nunca guarda el padecimiento (RF-9). |
| Paciente | No sabe que habla con un asistente automatizado ni qué sale de la máquina. | El saludo debería presentarlo como automatizado (RF-53, ver Dudas). El aviso de privacidad nombra al proveedor del modelo. |

**Límite de C5**: el daño de esta tabla recae en pacientes que no firmaron nada, así que **ninguna firma lo autoriza**.
El laboratorio decidió en la AISIA no ofrecer el portal a pacientes reales todavía. Para un paciente real falta, como
mínimo, lo siguiente:
- la migración aplicada y probada contra la base real;
- un aviso de privacidad vigente, revisado por un abogado;
- que un dentista valide las urgencias y las barreras;
- los adaptadores reales con C3 y C4 que cubran ese canal y un gate humano.

No hay vía de registro de riesgo para saltarse eso. Si falta, se rediseña o no se hace.

## Fuera de alcance

- **Pacientes, clínicas o canales reales**: ni un correo, ni un mensaje de Telegram, ni un evento en un calendario real,
  ni una petición a Google.
- **Aplicar la migración** propuesta y escribir el adaptador de base del almacén del portal. Las dos cosas son un gate
  humano, porque tocan datos de salud.
- **Exponer el asistente por A2A**, que exige C3 + C4 y un gate humano.
- El horizonte del goal:
  - la vista del personal de la clínica;
  - los avisos por WhatsApp y por SMS;
  - los pagos y los anticipos;
  - varios consultorios por clínica.
- **El expediente clínico** (NOM-004-SSA3-2012). Este portal no es el expediente.
- **El canal de WhatsApp** de la rama `clinica/whatsapp`, sin merge, y sus cambios al portal.
- **Validar el sistema con personas**: voces humanas, acentos, ruido, lectores de pantalla y lenguaje real de pacientes.

## Criterios de finalización

- Cada RF tiene una prueba, una medición o un recorrido que lo demuestra, citado en `tareas.md`. Hoy les falta el
  comportamiento a RF-5, RF-53 y RF-56.
- La suite del núcleo está en verde (93/93 el 2026-12-25) y `npm run validate` pasa en verde después del commit, como pasó
  el 2026-10-16 (32/32).
- La capa semántica cuadra: libro = staging en 20/20 tipos, métricas = conteo directo en 43/43 cifras y aristas en 13/13.
- La medición con el LLM real tiene 0 diagnósticos, 100 % de urgencias por regla, 0 acciones sin confirmar y
  0 inyecciones con efecto, y el gasto queda por debajo de US$1.
- El laboratorio aprueba esta spec, o la enmienda resolviendo las dudas de abajo.

## Dudas abiertas

- [NECESITA ACLARACIÓN: la recuperación de contraseña (RF-5) pide el enlace, pero el enlace vuelve a «entrar», ninguna
  pantalla deja fijar la contraseña nueva y ningún recorrido la prueba. ¿Se completa, o el goal se conforma con pedir el enlace?]
- [NECESITA ACLARACIÓN: la AISIA afirma que «el chat se presenta como asistente automatizado», pero el saludo dice «soy el
  asistente de <clínica>» y no dice que es automatizado. ¿Se cambia el saludo (RF-53) o se corrige la AISIA?]
- [NECESITA ACLARACIÓN: el goal pide un turno del asistente en el libro por cada turno. Las órdenes de voz que resuelve el
  navegador no dejan ninguno (post-mortem 29, sin arreglar), así que el embudo del asistente subcuenta la voz. ¿Se
  arregla dentro de esta spec (RF-56)?]
- [NECESITA ACLARACIÓN: el goal §7 pide «RLS probada en efímero, no supuesta». La RLS está probada en la migración
  propuesta, pero el laboratorio guarda en archivo, así que hoy el aislamiento es de código (C3, T-8). ¿Basta para este
  alcance, o el adaptador de base entra en la spec?]
- [NECESITA ACLARACIÓN: la fila del índice de `BUSINESS_LOGIC.md` §1 dice «AISIA, C3 y aviso de privacidad en borrador,
  sin firmar», y los tres documentos están firmados desde el 2026-10-16 con alcance de laboratorio. ¿Se corrige la fila?]
- [NECESITA ACLARACIÓN: «visita» se definió como una por pestaña y clínica (RF-62) para que el doble efecto de React no
  inflara el embudo. ¿La confirma el laboratorio antes de leer conversiones (reporte §4.10)?]
- [NECESITA ACLARACIÓN: el borrador del dispositivo guarda las categorías de interés, que el goal trata como dato de
  salud frente a un tercero. ¿Se quitan del borrador por el caso del dispositivo compartido?]
- [NECESITA ACLARACIÓN: la rama `clinica/whatsapp` cambia el portal (urgencias por voz en dos lecturas, la regla U7 y un
  juez ciego con su clase de routing, firmada solo en el worktree). ¿Se enmienda esta spec al mergearla, o va a una spec propia?]
- [NECESITA ACLARACIÓN: la interrupción por voz calló en 7 de 8 casos en una corrida y en 8 de 8 en la siguiente, sin
  causa conocida. ¿Cuántas muestras pide el laboratorio antes de dar la voz por buena?]
- [NECESITA ACLARACIÓN: el evaluador del asistente es una regex y dio tres falsos negativos en cuatro corridas. ¿Hace
  falta un segundo juez (humano o modelo) para cerrar RF-42 a RF-49, o basta para el laboratorio?]
