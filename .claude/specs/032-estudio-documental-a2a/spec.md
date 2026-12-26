# Spec 032 — Estudio documental por A2A: de un encargo a un documental de negocios listo para que una persona lo apruebe

> **Estado: retroactiva, pendiente de aprobación del laboratorio** (redactada el 2026-12-25).
> Registra el QUÉ que construyó el goal `docs/goals/documental-a2a.md` (compilado con `/goal-compiler` el 2026-11-18,
> forma de grafo; topología en `docs/goals/documental-a2a-grafo.json`) entre el 2026-11-18 y el 2026-11-21: la
> herramienta `tools/documental/` 0.1.0, la superficie A2A local de la app (`src/features/documental/`,
> `src/app/api/documental/`) y el trabajador y los CLI de `scripts/documental/`. Entró a `main` por el #325 y el #343
> (los dos el 2026-11-21). Evidencia: los apartados «Estado al…» del goal y su cierre
> (`docs/goals/documental-a2a-lo-que-podria-estar-mal.md`), el C3 y la AISIA firmados el 2026-11-20
> (`docs/goals/documental-a2a-propuestas/`), las entradas del 2026-11-20 y del 2026-11-21 de
> `.claude/gobernanza/BITACORA-CDC.md`, y las suites corridas en esta rama el 2026-12-25: `tools/documental` 68/68 y
> los tres casos «estudio documental» de `scripts/prueba-a2a.ts` en verde.
>
> **Lo que no existe todavía: ningún documental entregable.** La definición de hecho del goal no se cumplió: ningún
> encargo llegó a `completed` y ningún paquete real llegó a la aprobación humana. Lo medido de punta a punta sale de un
> borrador técnico no entregable (`scripts/documental/borrador-tecnico.ts`). Último estado registrado (2026-11-21): la
> corrida `77404c5f` quedó en `input-required` con 3 frases para una persona. El 2026-11-28 el análisis de producto lo
> registra igual (`docs/analisis/2026-11-28/INFORME.md`, D-52).
>
> **Decisiones del laboratorio que esta spec conserva**, literales del goal: **local primero** («voz Piper, visuales por
> código, imágenes por OpenRouter con tope; voz premium lista pero apagada») y **español, 8–12 min** por defecto
> (compilación del 2026-11-18); usar el oficio de `god-animation` («El laboratorio pidió usarla en este goal»); subir el
> límite de la llave a 22 USD (2026-11-20); las firmas del CDC, el C3 con su adenda y la AISIA (2026-11-20), y las del
> CDC de la corrección por frase y la firma de conocimiento de `tools/conocimiento` 0.4.0 (2026-11-21).
>
> **Vecina**: `.claude/specs/018-motores-de-video/` mide motores de video generativo para el generador de tomas del
> mismo producto de medios. Este estudio no genera tomas de video: anima por código. No se duplican.

## Contexto y objetivo

Un documental de negocios para YouTube pide investigar, escribir sin inventar, narrar, animar, mezclar, empaquetar y
revisar: días de trabajo de un editor. El laboratorio quiere que otro agente con credencial (Hermes, un agente de la
fábrica o un cliente del SDK) lo **encargue por A2A** —tema, idioma, duración, ángulo— y reciba, horas después y sin
que nadie toque nada en medio, un documental de 8 a 12 minutos en español **listo para que una persona lo apruebe y lo
suba**. La vara es la del género que representa «How WhatsApp Makes Money» de MagnatesMedia, medida con REA el
2026-11-18: prólogo de 36 s con tesis, capítulos por año, un acto de contrapunto y 148 palabras por minuto. Se toma la
calidad del género, nunca la marca, la voz ni el material de ese canal. Como la historia habla de empresas y personas
reales que no firmaron nada, la exigencia que manda es que **ninguna frase afirme lo que una fuente pública no dice**.

## Usuarios / actores

- **Agente que encarga**: tiene una credencial de agente, manda el encargo y consulta su tarea. No edita ni aprueba.
- **Persona del laboratorio**: tiene una credencial de persona. Reescribe las frases que el crítico no deja pasar, si
  se le piden, y aprueba o rechaza la huella exacta del paquete. Subir el video a YouTube lo hace ella, fuera del
  sistema.
- **El laboratorio**: da y revoca las credenciales, fija el tope, firma los CDC y decide la línea editorial y la marca.
- **Empresas y personas reales de las que habla el documental**: no usan el sistema ni firmaron nada. A ellas protege
  la sección de impacto.
- **El público del canal**: toma por cierto lo que el video afirma.
- **Proveedor de modelos** (OpenRouter): recibe el texto del encargo, de las fuentes y del guion, y las indicaciones de
  imagen.

## Historias de usuario

- H1: Como agente que encarga, quiero mandar un tema y unos minutos por A2A y seguir el progreso estación por estación
  para saber cuándo hay un paquete que revisar.
- H2: Como persona del laboratorio, quiero que cada frase del guion cite hechos con fuente pública y fragmento literal,
  para no subir una afirmación falsa sobre un tercero.
- H3: Como persona del laboratorio, quiero que se me pidan solo las pocas frases que el crítico no deja pasar, con su
  motivo y sus hechos, para cerrar el guion sin reescribirlo entero.
- H4: Como persona del laboratorio, quiero aprobar la huella exacta del paquete, sabiendo que un byte cambiado anula la
  aprobación, para que nadie publique algo distinto de lo que vi.
- H5: Como laboratorio, quiero un tope de gasto por video que corte antes de pasarse, para que un encargo no vacíe el
  saldo.
- H6: Como laboratorio, quiero que ningún agente ni rol de servicio pueda aprobar, para que la última palabra sea de una
  persona.
- H7: Como público, quiero que la descripción diga qué se hizo con IA y de dónde sale cada dato.

## Requisitos funcionales (criterios de aceptación en EARS)

**Superficie y encargo**

- RF-1: EL SISTEMA ofrecerá el encargo de documentales por el protocolo A2A, con su Agent Card, como tarea larga y sin
  respuesta en flujo.
- RF-2: SI una petición no viene de la propia máquina, ENTONCES EL SISTEMA la rechazará con 403, también la de
  aprobación.
- RF-3: SI una petición llega sin credencial, con una inventada o con una revocada, ENTONCES EL SISTEMA la rechazará con
  401.
- RF-4: EL SISTEMA guardará cada credencial solo por la huella de su secreto, y el secreto no se imprimirá en pantalla.
- RF-5: CUANDO un agente con credencial envíe un encargo válido (tema de 8 a 300 caracteres sin marcado, idioma `es`, de
  8 a 12 minutos, ángulo opcional de hasta 300 caracteres y tope de hasta 5 USD), EL SISTEMA creará la tarea y responderá
  en `working` sin esperar a que el documental termine.
- RF-6: DONDE el encargo no diga idioma, minutos o tope, EL SISTEMA usará `es`, 10 minutos y 5 USD.
- RF-7: SI el encargo trae un campo desconocido, marcado en el tema o valores fuera de esos rangos, ENTONCES EL SISTEMA
  dejará la tarea en `rejected` con el motivo.
- RF-8: MIENTRAS una tarea esté abierta, EL SISTEMA mostrará a quien la consulte por su id el estado de cada estación:
  investigación, guion, crítica, voz, escaleta, visuales, montaje, render, QA, paquete, Supervisor y aprobación.
- RF-9: EL SISTEMA no listará tareas: cada quien consulta la suya por su id.
- RF-10: CUANDO quien encargó cancele la tarea, EL SISTEMA la marcará `canceled` y detendrá el trabajo en curso.
- RF-11: SI se pide una transición de estado fuera del ciclo submitted → working → input-required → completed (con
  failed, canceled y rejected como finales), ENTONCES EL SISTEMA la rechazará.
- RF-12: CUANDO se reanude un encargo, EL SISTEMA retomará del disco las estaciones ya hechas sin volver a pagarlas.

**Hechos**

- RF-13: CUANDO arranque un encargo, EL SISTEMA investigará solo artículos de Wikipedia fijados por su revisión y medios
  de una lista cerrada que esos artículos citan, sin ninguna dirección que ponga el encargo.
- RF-14: EL SISTEMA aceptará un hecho solo si su fragmento citado, de 12 caracteres o más, aparece tal cual en el texto
  guardado de su fuente.
- RF-15: EL SISTEMA cotejará las cifras por su valor entre idiomas y formas de escribirlas («DKK 1.4 billion» es «1400
  millones»).
- RF-16: SI un hecho toca la reputación de una persona o una empresa, ENTONCES EL SISTEMA le exigirá dos fuentes de
  dominios raíz distintos, y dos ediciones de Wikipedia contarán como una.
- RF-17: SI el porcentaje de un hecho no cuadra con sus propias cifras, ENTONCES EL SISTEMA descartará el hecho antes de
  que llegue al guion, también en un expediente reusado.
- RF-18: EL SISTEMA leerá entero cada artículo largo de Wikipedia, no solo su principio.
- RF-19: EL SISTEMA entregará al modelo el texto de las fuentes entre marcas de dato, con la orden de ignorar toda
  instrucción que contenga.
- RF-20: CUANDO llegue un encargo igual a otro (tema, ángulo, idioma y minutos) cuyo expediente tenga menos de 7 días,
  EL SISTEMA reusará ese expediente.

**Guion**

- RF-21: EL SISTEMA escribirá el guion por frases, cada una con los hechos que la respaldan, con prólogo con tesis, de 4
  a 7 actos por hito, un acto de contrapunto y un cierre.
- RF-22: SI una frase no cita un hecho existente, dice una cifra que sus hechos no traen o escribe en palabras la escala
  de una cifra («un millón»), ENTONCES EL SISTEMA no la dejará pasar.
- RF-23: SI el título, la tesis, el resumen o la miniatura dicen una cifra que ningún hecho del guion respalda,
  ENTONCES EL SISTEMA no los dejará pasar.
- RF-24: SI una frase cita un hecho sensible sin atribuirlo («según…»), ENTONCES EL SISTEMA no la dejará pasar.
- RF-25: EL SISTEMA comprobará con la cuenta, y con su dirección, cada lapso de tiempo que diga el guion («quince años
  después»).
- RF-26: EL SISTEMA bloqueará, antes de pagarle al crítico, los superlativos, dramatizaciones, generalizaciones y causas
  atribuidas que ningún hecho de la frase dice, con las reglas de estilo del conocimiento en su versión fijada.
- RF-27: EL SISTEMA someterá el guion a un crítico fresco, otro modelo que solo ve hechos y frases, durante como mucho 6
  rondas que las reparaciones de código no consumen.
- RF-28: CUANDO el crítico rechace, EL SISTEMA le dará al guionista sus hallazgos, lo que ya se le señaló en rondas
  anteriores y los hechos del expediente que, dichos por separado, se contradicen.
- RF-29: CUANDO todos los hallazgos de un capítulo caigan en frases concretas, EL SISTEMA corregirá solo esas frases,
  con como mucho una vecina por cada una, y dejará el resto palabra por palabra.
- RF-30: SI al agotar las rondas quedan como mucho 3 frases bloqueadas y ninguna en la cabecera, ENTONCES EL SISTEMA las
  quitará, junto con las que se apoyan en ellas, y el crítico revisará el guion una vez más.
- RF-31: DONDE esté encendida la persona al final, EL SISTEMA dejará la tarea en `input-required` con las frases
  pendientes, su motivo y sus hechos cuando una pasada del crítico deje 3 bloqueantes o menos con el código limpio.
- RF-32: SI quien responde a las frases pendientes no tiene credencial de persona, ENTONCES EL SISTEMA no guardará su
  mensaje y devolverá la tarea sin cambios.
- RF-33: SI la persona edita algo que no estaba pendiente, o su texto lleva marcado o pasa de 400 caracteres, ENTONCES
  EL SISTEMA rechazará las ediciones.
- RF-34: CUANDO la persona responda, EL SISTEMA guardará sus ediciones con quién y cuándo.
- RF-35: CUANDO la persona responda, EL SISTEMA pasará lo editado por las mismas revisiones de código y estilo, y el
  crítico juzgará solo lo editado.
- RF-36: SI el guion no queda aprobado por el crítico, la poda final o, como mucho, 2 vueltas con la persona, ENTONCES EL
  SISTEMA terminará la tarea en `failed` sin producir el documental.

**Voz, imagen y sonido**

- RF-37: EL SISTEMA narrará cada frase con una voz sintética local y la verificará con un transcriptor local, sin que el
  audio salga de la máquina.
- RF-38: SI lo transcrito dice una cifra distinta o más errores de palabra que los tolerados (uno por nombre propio, más
  uno), ENTONCES EL SISTEMA regrabará la frase hasta 3 veces y, si no la dice, detendrá el encargo.
- RF-39: EL SISTEMA no llamará a la voz premium ni al avatar externos.
- RF-40: EL SISTEMA dirigirá lo visual de cada frase con un catálogo cerrado de planos en el que todo dato en pantalla
  sale de un hecho citado.
- RF-41: SI un plano pone una cifra sin respaldo, una cita no literal o un tipo desconocido, ENTONCES EL SISTEMA lo
  cambiará por la ficha de su hecho.
- RF-42: SI una indicación de imagen nombra una entidad del expediente o pide un logo o un rostro, ENTONCES EL SISTEMA no
  la generará.
- RF-43: CUANDO genere una imagen, EL SISTEMA la someterá a una revisión visual (sin rostro reconocible, logo ni texto
  legible) y, si no pasa en dos intentos, cambiará su plano por la ficha de su hecho.
- RF-44: EL SISTEMA generará como mucho 14 imágenes por documental.
- RF-45: EL SISTEMA no usará clips, fotos ni música de terceros, y cada imagen que use llevará su licencia, su origen y
  su huella.
- RF-46: EL SISTEMA sintetizará la música y los efectos en local, con cada golpe en el cuadro exacto de su corte y la
  música por debajo de la voz.
- RF-47: EL SISTEMA leerá la identidad del canal (paleta, tipografías con archivo, sello y firma sonora) de su
  configuración, sin tocar el código para cambiarla.
- RF-48: EL SISTEMA renderizará sin red: la página de render solo recibe el motor, las tipografías de la marca y las
  imágenes registradas, y aborta cualquier otra petición.

**Máster, paquete y Supervisor**

- RF-49: EL SISTEMA entregará un máster de 1920×1080 a 30 fps, H.264 y AAC a 48 kHz, con una pista de video y una de
  audio, de 8 a 12 minutos.
- RF-50: EL SISTEMA dejará la sonoridad del máster en −14 ± 1 LUFS integrados con pico verdadero de −1 dBTP o menos.
- RF-51: EL SISTEMA medirá sobre el máster los destellos (como mucho 3 por segundo) y la sincronía imagen-sonido (pico
  de ataque de 2× la media o más junto al corte).
- RF-52: EL SISTEMA medirá la rúbrica del género sobre el máster: prólogo de 40 s o menos, de 5 a 7 capítulos por hito,
  un contrapunto, de 140 a 160 palabras por minuto, cambio visual cada 2 a 6 s de media, ningún plano de más de 8 s y 6
  tipos de plano o más.
- RF-53: CUANDO el máster esté medido, EL SISTEMA armará el paquete: título, descripción, capítulos con los tiempos
  reales, subtítulos SRT, miniatura de 1280×720, un short 9:16 y el máster.
- RF-54: SI el título pasa de 100 caracteres, la descripción pasa de 5000, falta en ella una fuente citada o la
  declaración de IA, o los capítulos no empiezan en 00:00 con 3 o más, ENTONCES EL SISTEMA marcará el paquete con un
  hallazgo que bloquea.
- RF-55: EL SISTEMA calculará la huella del paquete desde un manifiesto con la huella de cada archivo.
- RF-56: EL SISTEMA someterá el paquete a 14 reglas en código y a un Supervisor, un modelo distinto del que escribe el
  guion, y un solo bloqueante lo rechazará.
- RF-57: SI el Supervisor rechaza, ENTONCES EL SISTEMA volverá una vez a la estación culpable (guion, escaleta o render)
  con sus hallazgos y, si vuelve a rechazar, terminará la tarea en `failed` con el veredicto.

**Aprobación y publicación**

- RF-58: CUANDO el Supervisor apruebe, EL SISTEMA dejará la tarea en `input-required` con la huella del paquete y sus
  artefactos, a la espera de una persona.
- RF-59: SI una credencial de agente o de servicio intenta aprobar, ENTONCES EL SISTEMA lo rechazará con 403 sin escribir
  nada.
- RF-60: SI la huella que se aprueba no es la del paquete que hay en disco, ENTONCES EL SISTEMA rechazará la aprobación.
- RF-61: CUANDO una persona decida sobre la huella exacta, EL SISTEMA anotará persona, fecha, huella y decisión en un
  registro solo-agregar y pasará la tarea a `completed` o a `rejected`.
- RF-62: EL SISTEMA no publicará el documental en YouTube ni en ningún otro sitio.

**Gasto y datos**

- RF-63: SI lo gastado más lo que una llamada podría costar pasa del tope del encargo, ENTONCES EL SISTEMA no hará la
  llamada y terminará la tarea en `failed` como «BLOQUEADO por tope de gasto».
- RF-64: EL SISTEMA registrará el coste de cada llamada, con `null` y nunca cero cuando el proveedor no informe el uso,
  y para decidir contará cada coste desconocido como su estimación.
- RF-65: SI una respuesta del modelo llega vacía o cortada, ENTONCES EL SISTEMA no la guardará en la caché.
- RF-66: EL SISTEMA solo enviará fuera de la máquina el tema, el texto de las fuentes públicas, el guion y las
  indicaciones de imagen, sin datos personales, llaves ni direcciones internas.
- RF-67: EL SISTEMA guardará tareas, credenciales, aprobaciones, cachés y producciones fuera del repositorio.

## Requisitos no funcionales

- **Local primero** (decisión del laboratorio): la voz, el transcriptor, la animación, la mezcla y el render corren en
  la máquina; solo sale texto (RF-66).
- **Recursos medidos** (README de la herramienta, 2026-11-18, 16 núcleos, 15 GB, sin GPU): render de 15 259 cuadros
  (8,48 min) en ≈ 8,5 min con 4 tramos, ≈ 30 cuadros/s; voz ≈ 0,05 s por segundo de audio; el transcriptor pide ≈ 1,3 GB.
- **Coste por documental: desconocido.** Ningún encargo terminó. Gastado el 2026-11-20 en corridas de prueba: 4,84 USD
  sin documental. Proyectado sin medir (`scripts/documental/emula-guion.ts`, 20 000 corridas): el guion aprueba el 93–96 %
  con 1,07–1,19 USD de media, más ~0,6 USD del resto, estimado.
- **Versiones fijadas** en lo que añadió el estudio: modelos por clase en el catálogo de routing, el de imagen en la
  configuración de la herramienta, el SDK de A2A, el navegador de render, la voz por huella y el conocimiento de estilo;
  nada en `latest`.
- **Gates**: la suite de la herramienta corre en `prueba:tools` y los casos de la superficie en `prueba:a2a`, los dos
  dentro de `npm run validate`.
- **Secretos**: la llave del proveedor nunca se imprime; el trabajador dice presente o ausente.
- **Idioma**: documentos, mensajes y narración en español; identificadores en el idioma del código.

## Casos límite

- **Hechos ciertos que se contradicen dichos por separado** («el primer CEO ajeno a la familia» frente a «la segunda
  persona ajena»): se detectan y el guionista los recibe; el crítico no los ve.
- **Una crisis a mitad del artículo**: el recorte a 14 000 caracteres dejaba fuera «Decline (1992–2004)»; se lee entero.
- **Nombres extranjeros en la voz**: la voz es_MX no pronuncia bien un nombre danés y el transcriptor lo oye mal; se
  tolera un error por nombre propio, nunca una cifra distinta.
- **Una frase podada que deja otra colgada** («Esa externalización…»): se va también la que se apoya en ella, hasta 2 en
  su capítulo.
- **Una respuesta del modelo cortada por su tope**: el crítico llegó a 8000 tokens de salida; su tope pasó a 12 000 sin
  recortarle el razonamiento.
- **Una edición vieja reusada en otra vuelta**: solo vale si los pendientes coinciden exactamente y en su vuelta.
- **Tarea que espera a una persona que nunca contesta**: queda en `input-required` sin consumir nada y sin caducidad
  (C3, R3).
- **Muchos encargos a la vez**: cada uno lanza su trabajador y ninguno espera a otro (C3, R2).
- **El servidor de desarrollo marca como reenviada toda petición**: cuenta como local si todas las direcciones
  reenviadas son de loopback, y una de fuera da 403 (RF-2).

## Impacto sobre terceros (control C4)

Hay AISIA firmada el 2026-11-20, con su adenda del mismo día: `docs/goals/documental-a2a-propuestas/C4-AISIA.md`.

| Parte afectada | Daño con el sistema funcionando bien | Qué lo mitiga |
| --- | --- | --- |
| Empresas y personas reales de las que habla un documental | Una afirmación falsa o exagerada sobre ellas, o hechos ciertos ordenados para culparlas sin su contrapunto. Un video subido se copia: el daño es reversible solo en parte | Hechos literales y cifras por valor (RF-14, RF-15); dos fuentes y atribución para lo sensible (RF-16, RF-24); reglas de estilo (RF-26); crítico, contrapunto obligatorio y Supervisor que revisa la justicia (RF-21, RF-27, RF-56); aprobación de una persona (RF-61). **Límite de C5**: un daño a un tercero conocido de antemano no se firma; ese video no se aprueba (AISIA §6) |
| Personas reales cuyo rostro o voz podría generarse | Suplantación | Indicaciones sin entidades ni rostros (RF-42), revisión visual (RF-43), voz sintética no clonada (RF-37, RF-39) |
| El público del canal | Tomar por real lo sintético o por cierto lo que la fuente no dice | Declaración de IA y fuentes en la descripción (RF-54); el título que el video cumple lo revisan el crítico y el Supervisor |
| Titulares de derechos de las fuentes y los medios | Uso de material sin licencia | Ningún material de terceros (RF-45); las fuentes se citan con su licencia en la descripción |
| El laboratorio: su saldo y su canal | Gasto en proveedores sin documental (medido: 4,84 USD en un día); un canal automatizado que la plataforma tome por contenido masivo | Tope de 5 USD por video, fail-closed, con lo desconocido como lo peor (RF-63, RF-64); nada se publica solo y la cadencia es suya (RF-62) |
| La persona que edita frases | Lo que escribe es lo que el documental afirma | Cita hechos por id y pasa por las mismas revisiones (RF-35); queda su nombre y la hora (RF-34) |

## Fuera de alcance

- Publicar en YouTube, programar publicaciones o leer métricas del canal: lo hace una persona, fuera del sistema.
- Encender la voz premium o el avatar: entran con la llave y un C4 firmado.
- Exponer la superficie fuera de `localhost`: es un C3 nuevo, con R1 y R2 cerrados, el C4 del socio y gate humano.
- Generar tomas con modelos de video: es el objeto de `018-motores-de-video`.
- Usar clips, fotos, logos o música de terceros, aunque se aleguen como uso legítimo.
- Elegir la línea editorial del canal y confirmar la marca: son del laboratorio.
- Vender el estudio a terceros: sin contrato, ICP ni precio (D-52 y HP-17 del análisis del 2026-11-28).
- Cambiar la regla con la que el crítico aprueba o que revise solo lo que cambió: el CDC del 2026-11-21 no lo aprueba.

## Criterios de finalización

Registra la definición de hecho del goal. Hoy **no se cumple**: falta el documental.

- Un encargo por A2A con credencial que pase de `submitted` a `completed`, con el progreso por estación y su paso por
  `input-required`; sin credencial, 401.
- El expediente con 0 frases sin hecho y 0 cifras distintas de su fuente; las rondas del crítico con sus hallazgos.
- El máster en regla por `ffprobe` y sonoridad (RF-49, RF-50), la sincronía de 2× o más y la rúbrica del género en tabla.
- El paquete completo, con su miniatura y el `ffprobe` del short, y el veredicto del Supervisor con 0 bloqueantes.
- Los sabotajes en rojo y las suites en verde: `tools/documental` (68/68 el 2026-12-25) y `prueba:a2a`.
- El gasto del video, con sus `null` declarados, de 5 USD o menos, y `npm run validate` en verde tras el commit.

## Dudas abiertas

- [NECESITA ACLARACIÓN: ¿se reanudó o se cerró la corrida `77404c5f`, que el 2026-11-21 esperaba a una persona con 3
  frases? ¿Hay hoy algún documental aprobado? El almacén vive fuera del repo y esta spec no lo leyó.]
- [NECESITA ACLARACIÓN: el goal pide «aviso al 80 %» del tope por video. El código lo calcula, pero no encontré
  ninguna salida que lo muestre en la tarea ni en la bitácora. ¿Dónde tiene que verse?]
- [NECESITA ACLARACIÓN: el goal pide el render «con tiempo máximo y de uno en uno». No hay tiempo máximo en el render
  (solo `sincronia.py` lleva 15 min) ni límite de encargos simultáneos (C3, R2). ¿Se exige antes de dar otra
  credencial, o se acepta como está?]
- [NECESITA ACLARACIÓN: el goal y el CDC dicen que el crítico y el Supervisor «no se abaratan». Van en el nivel
  `razonamiento`, pero sus clases no están en la lista `no_se_abaratan` del catálogo de routing, así que ningún gate
  impide bajarlas. ¿Entran a esa lista?]
- [NECESITA ACLARACIÓN: el guion de cero acepta desde 1104 palabras y la rúbrica pide de 140 a 160 palabras por
  minuto. El borrador dio 136 y falló la regla de rúbrica del Supervisor. ¿Se ajusta el piso del guion, el ritmo de la
  voz o la rúbrica?]
- [NECESITA ACLARACIÓN: la persona al final quedó firmada el 2026-11-20, pero sigue apagada por defecto y solo se
  enciende con una variable de entorno, mientras que el estilo va encendido por defecto. ¿Debe encenderse por defecto?]
- [NECESITA ACLARACIÓN: «solo localhost» se comprueba con las cabeceras `Host` y `X-Forwarded-For`, no con la
  dirección real de la conexión, y el C3 no lo trata como residual. ¿Basta, o se exige escuchar solo en loopback?]
- [NECESITA ACLARACIÓN: la decisión del 2026-11-29 de fijar el conocimiento 0.5.0 en el estudio vive en la rama
  `conocimiento/version-2027`, sin merge. Aquí el pin y el paquete siguen en 0.4.0. ¿Se trae?]
- [NECESITA ACLARACIÓN: la tolerancia de la voz (un error por nombre propio, más uno) la cambió el agente del goal.
  La referencia del grafo decía «≤ 1 palabra de cada 10». ¿La acepta el laboratorio?]
- [NECESITA ACLARACIÓN: el goal pide dejar el estudio «listo para cambiar de voz sin tocar el resto», «por
  configuración». La voz entra inyectada en el núcleo, pero el trabajador carga la de plano-video en código: cambiarla es
  tocar el trabajador, no una configuración. ¿Basta así?]
- [NECESITA ACLARACIÓN: la marca «Expediente» (`tools/documental/marca/biblia.md`) sigue «por confirmar». ¿Se confirma,
  se cambia o queda abierta hasta el primer documental?]
- [NECESITA ACLARACIÓN: el goal y su grafo no coinciden con el código en cinco puntos. El lazo l04 dice «≤ 3 rondas» y
  el código da 6. El nodo `guion` sigue diciendo que no pasó al crítico en 8 encargos, cuando la corrida `77404c5f` llegó
  a la persona. El goal nombra `.claude/estante/god-animation/`, que desde el 2026-11-29 vive en
  `.claude/skills/god-animation/`. El README de la superficie dice `@a2a-js/sdk` 1.1.0 y la raíz fija la 1.3.0. Y el goal
  estimaba unas 40 imágenes por video, frente a un tope de 14. ¿Se corrigen esos documentos o manda esta spec?]
