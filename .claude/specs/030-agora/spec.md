# Spec 030 — Ágora: canal interno único entre equipo y agentes, con control financiero y de costos

> **Estado: retroactiva, pendiente de aprobación del laboratorio** (redactada el 2026-12-25).
> Registra el QUÉ del goal `docs/goals/agora-a2a.md` (compilado el 2026-10-27 y ampliado el 2026-10-28 con la capa
> común), que se construyó con `/goal` el 2026-10-28 sin spec propia y entró a `main` en el #287 (`65072f1`,
> 2026-10-29), con dos arreglos de fechas en sus pruebas (#293 y #297). Se construyó el núcleo `tools/agora`
> (`@tu-scope/agora` 0.1.0, privado: 14 migraciones, 135 pruebas y 91 sabotajes), siete módulos de pantalla en
> `src/features/agora*` montados en `tools/capa` y la Puerta A2A cerrada (`src/app/api/agora/a2a/[org]`).
> Evidencia: el reporte de decisiones (`docs/goals/agora-a2a-decisiones.md`), los 43 puntos de
> `docs/goals/agora-a2a-lo-que-podria-estar-mal.md`, la carpeta `docs/goals/agora-a2a-evidencia/` (en PostgreSQL 17.11,
> 133/133 pruebas y 91 sabotajes cazados el 2026-10-29; la verificación independiente, en cuatro pasadas), el C3 y la
> AISIA firmados el 2026-10-29 (`docs/goals/agora-a2a-propuestas/`), la entrada del CDC del 2026-10-29 en
> `.claude/gobernanza/BITACORA-CDC.md` y siete entradas de Ágora en `.claude/gobernanza/REGISTRO-RIESGO.md`.
> Re-medido al redactar (2026-12-25, motor embebido, sin Docker): 135/135 pruebas y 91/91 sabotajes cazados.
> Todo con datos ficticios (Distribuidora Golfo Norte y sus socios); la Puerta no se ha abierto a nadie.

## Contexto y objetivo

Una empresa mexicana planea y ejecuta con su equipo, sus agentes internos y los agentes de sus socios. Si cada uno
habla por un canal distinto, nadie sabe qué se pidió, quién lo aprobó ni cuánto costó, y un agente acaba decidiendo
por una persona. Ágora junta todo en un solo lugar: un buzón por categoría y un tablero donde **los agentes proponen y
las personas deciden**, con topes por agente y la posibilidad de suspenderlos o revocarlos. Y **cada peso tiene
dueño**: lo que gasta un agente al pensar, lo que compromete un plan y lo que de verdad se ejerce caen en un centro de
costo con presupuesto, aprobación de Finanzas y una póliza propuesta que el departamento contable revisa y asienta en
su sistema. Ágora se usa como Arbrain: vive en la ventana de la capa común y sus módulos se intercambian sin tocarla.

### Decisiones del laboratorio que esta spec conserva

- 2026-10-27, **canal interno único**: «Toda la comunicación del negocio, entre el equipo y los agentes internos o
  externos, se genera y se guarda en el buzón de Ágora. WhatsApp no es canal interno; Slack, Telegram o correo solo
  replican en lectura.»
- 2026-10-27, **topes por agente**: mensajes por hora (ventana de 60 min), propuestas por día (día calendario,
  America/Mexico_City) y gasto de modelo en MXN por mes; aviso al 80 % (el de gasto también a Finanzas); al 100 %, la
  Puerta responde 429 con Retry-After, la propuesta se rechaza o el agente sigue solo con reglas. El gasto se cobra al
  agente que originó la llamada (si la pidió una persona, al agente que la ejecutó) y el tope de la organización sigue
  por encima. Bajar un tope: Propietaria o Administrador; subirlo: Propietaria, y el de gasto también Finanzas. Cada
  cambio crea una versión nueva del idCard.
- 2026-10-27, **suspender y revocar**: suspender (Propietaria, Administrador, Aprobador del dominio o el vigía) es
  reversible y congela sus propuestas; revocar (Propietaria o Administrador, con motivo) surte efecto en la siguiente
  llamada, retira sus propuestas, cancela sus tareas, deja sus ítems sin responsable y borra sus recordatorios.
- 2026-10-27: «Se agrega el control financiero y de costos, con el departamento financiero y el contable.»
- 2026-10-27: «**Contabilidad: Ágora propone y el departamento contable asienta.**» No se construye la contabilidad
  del ERP: se consume su contrato.
- 2026-10-28: se agrega la funcionalidad de Arbrain; Ágora es un producto compuesto sobre la capa común (decisión del
  2026-10-25 para toda herramienta, app y producto).
- 2026-10-29: el Despacho Fiscal Sierra no recibe **nada** (opción a); un socio por la Puerta ve, como máximo, los montos
  de sus propios ítems y cotizaciones; las mitigaciones del registro de riesgo se construyen antes de firmarlo.
- Del goal, corregibles por el laboratorio y seguidas por lo construido: la conversación la llena el buzón; una
  intención no da autoridad; voz solo local; el resumen sin montos; marca propia; las firmas de C3 y C4 abren a
  terceros, no al laboratorio.

## Usuarios / actores

- **La Propietaria** y el **Administrador**: dan de alta agentes, fijan topes, suspenden y revocan.
- **Aprobadores** de cada dominio, **Editores**, **Colaboradores** y **Lectores** del equipo.
- **El departamento financiero**: su Aprobador aprueba montos sobre el umbral, presupuestos y subidas de tope de gasto,
  y cierra los periodos.
- **El departamento contable**: acepta o devuelve la póliza propuesta y la asienta en su propio sistema.
- **Agentes internos**: coordinador, supervisor de reglas y supervisor financiero (sin modelo), analista, especialistas
  y el vigía.
- **Socios externos** y sus agentes, que entran por la Puerta A2A; en lo construido, un socio **simulado**.
- **Un observador externo** (el Despacho Fiscal Sierra, en revisión) y **terceros mencionados** en un hilo que no usan
  el sistema.

## Historias de usuario

- H1: Como Propietaria quiero ver en «Espera tu clic» solo lo que me toca decidir para no aprobar a ciegas.
- H2: Como Propietaria quiero dar de alta un agente externo con topes y poder revocarlo para que deje de actuar en su
  siguiente llamada.
- H3: Como miembro del equipo quiero que todo lo que proponga un agente llegue al hilo de mi categoría para decidir
  sobre exactamente lo que se aplicará.
- H4: Como Aprobadora de Finanzas quiero que ningún monto sobre el umbral se apruebe sin mí para que el dinero nunca
  dependa de un agente.
- H5: Como Finanzas quiero ver presupuesto, comprometido, ejercido y disponible por centro de costo, con el gasto de los
  agentes en MXN, para saber cuánto queda de verdad.
- H6: Como Contabilidad quiero recibir al cierre una póliza que ya cuadra, con su código agrupador y sus UUID, para
  revisarla y asentarla yo.
- H7: Como socio quiero proponer en mi categoría y saber cuándo me corta un tope para no perder el trabajo a media
  tarea.
- H8: Como persona del equipo quiero pedir «abre el Gantt de Expansión» sin que un modelo de IA decida por mí.

## Requisitos funcionales (criterios de aceptación en EARS)

### Organización, alcance y aislamiento

- RF-1: EL SISTEMA organizará cada organización en la jerarquía organización › workspace › dominio › categoría › ítem.
- RF-2: EL SISTEMA no dejará que una persona lea ni escriba ningún dato de una organización distinta de la suya.
- RF-3: MIENTRAS el alcance de una persona cubra solo parte de la jerarquía, EL SISTEMA le ocultará lo que quede fuera.
- RF-4: EL SISTEMA hará cumplir cada control de acceso, de aprobación y de dinero en la capa de datos, y ninguno
  dependerá solo de la interfaz.
- RF-5: SI una sesión de agente se presenta con la identidad de una persona, ENTONCES EL SISTEMA la tratará como agente
  y no le dará acceso a ninguna fila más.
- RF-6: EL SISTEMA registrará cada acción sobre propuestas, aprobaciones, pólizas y agentes en una bitácora encadenada
  que solo crece y que señala el eslabón alterado.

### Buzón: el canal interno único

- RF-7: EL SISTEMA guardará toda la comunicación entre el equipo y los agentes internos o externos en el buzón de la
  categoría, en hilos de un solo nivel.
- RF-8: EL SISTEMA guardará el cuerpo de cada mensaje literal, como dato, sin ejecutar ninguna orden que contenga.
- RF-9: EL SISTEMA marcará a cada autor como persona, agente interno o agente externo.
- RF-10: SI un agente intenta publicar como persona, ENTONCES EL SISTEMA rechazará el mensaje.
- RF-11: CUANDO una persona le dice algo a un agente desde la ventana, EL SISTEMA lo registrará como mensaje del hilo de
  la categoría abierta y nunca como chat aparte.
- RF-12: DONDE haya un espejo de solo lectura, EL SISTEMA no creará desde él mensajes, tareas ni aprobaciones.

### Propuestas, matriz de aprobación y segregación

- RF-13: EL SISTEMA convertirá todo cambio que un agente pida sobre el tablero, el libro o los agentes en una propuesta,
  nunca en una edición directa.
- RF-14: EL SISTEMA guardará con cada propuesta su texto canónico y su huella sha256, y no dejará editar su contenido.
- RF-15: CUANDO una persona aprueba, EL SISTEMA registrará una fila humana de aprobación sobre la huella exacta de la
  propuesta.
- RF-16: SI quien aprueba no tiene el rol que pide la matriz de aprobación de la organización, ENTONCES EL SISTEMA
  rechazará la aprobación.
- RF-17: SI un agente o un rol de servicio intenta registrar una aprobación, ENTONCES EL SISTEMA la rechazará.
- RF-18: EL SISTEMA exigirá una persona distinta por cada firma que pida la matriz.
- RF-19: CUANDO se aplica una propuesta, EL SISTEMA aplicará exactamente lo que dice la huella aprobada.
- RF-20: SI una propuesta no tiene sus firmas completas o fue rechazada, ENTONCES EL SISTEMA no la aplicará.
- RF-21: EL SISTEMA tendrá la segregación de funciones activada por defecto en cada organización.
- RF-22: MIENTRAS la segregación esté activa, EL SISTEMA impedirá que quien solicitó un cambio lo apruebe.
- RF-23: CUANDO una propuesta cita el mensaje que la pidió, EL SISTEMA tomará como solicitante a la persona que lo
  escribió, siempre que sea de la organización y del hilo de la misma categoría.
- RF-24: CUANDO la Propietaria desactiva la segregación, EL SISTEMA exigirá el freno y registrará la decisión de la
  organización.
- RF-25: MIENTRAS la segregación esté desactivada, EL SISTEMA mostrará a Finanzas un aviso fijo que nadie atiende a mano.

### Autonomía

- RF-26: EL SISTEMA solo aplicará sin aprobación (nivel A2) propuestas de agentes internos sobre nombre, progreso,
  etiquetas o prioridad.
- RF-27: CUANDO se aplica un cambio en A2, EL SISTEMA lo dejará en el historial y permitirá que una persona con rol lo
  deshaga durante 24 horas.
- RF-28: SI un agente externo propone, ENTONCES EL SISTEMA dejará la propuesta en A1, a la espera de una persona.
- RF-29: EL SISTEMA no aplicará de forma autónoma, en ningún nivel, un monto, una fecha, un responsable, una acción
  irreversible ni un contacto con terceros.

### Tablero

- RF-30: EL SISTEMA mostrará los ítems de una categoría en tabla, kanban y Gantt, con un editor por tipo de campo.
- RF-31: EL SISTEMA mostrará la propuesta pendiente de un agente sobre el tablero sin aplicarla.
- RF-32: SI se marca «Listo» un ítem con dependencias abiertas, ENTONCES EL SISTEMA lo rechazará.
- RF-33: SI una dependencia nueva cerraría un ciclo, ENTONCES EL SISTEMA la rechazará.
- RF-34: CUANDO se mueve la fecha de un ítem, EL SISTEMA propondrá mover sus sucesores una sola vez por movimiento.
- RF-35: EL SISTEMA registrará en un historial que solo crece quién cambió cada campo de un ítem.
- RF-36: SI un Editor asigna un ítem a un socio externo, ENTONCES EL SISTEMA lo convertirá en propuesta para un
  aprobador.
- RF-37: CUANDO un agente propone, EL SISTEMA validará la propuesta con un supervisor de reglas sin modelo que dice qué
  regla falló.

### Agentes: alta, topes, suspender y revocar

- RF-38: CUANDO se da de alta un agente externo, EL SISTEMA exigirá la firma de la Propietaria y la de un Aprobador del
  dominio de su alcance antes de pasarlo a prueba.
- RF-39: EL SISTEMA llevará el ciclo de cada idCard por solicitud, revisión, prueba, aprobado, suspendido o revocado.
- RF-40: EL SISTEMA fijará en el idCard de cada agente externo la huella de su tarjeta y la de su llave.
- RF-41: EL SISTEMA aplicará a cada agente los tres topes que decidió el laboratorio el 2026-10-27.
- RF-42: CUANDO un agente llega al 80 % de un tope, EL SISTEMA avisará una vez por ventana en el hilo y a la
  Propietaria, y en el de gasto también a Finanzas.
- RF-43: CUANDO un agente agota un tope de mensajes o de propuestas, EL SISTEMA rechazará el mensaje o la propuesta
  nueva con su motivo.
- RF-44: CUANDO un agente agota su tope de gasto o la organización el suyo, EL SISTEMA no llamará al modelo y el agente
  seguirá solo con reglas.
- RF-45: SI la suma de los topes de gasto de los agentes pasaría el de la organización, ENTONCES EL SISTEMA rechazará el
  cambio.
- RF-46: CUANDO la Propietaria o el Administrador bajan un tope, EL SISTEMA lo aplicará y creará una versión nueva del
  idCard.
- RF-47: CUANDO alguien pide subir un tope, EL SISTEMA lo convertirá en propuesta que firma la Propietaria y, si es de
  gasto, también Finanzas.
- RF-48: CUANDO la Propietaria, el Administrador o el Aprobador de su dominio suspenden a un agente, EL SISTEMA
  congelará sus propuestas pendientes.
- RF-49: EL SISTEMA solo dejará reactivar a un agente suspendido a la Propietaria.
- RF-50: CUANDO la Propietaria o el Administrador revocan a un agente con motivo y por el freno, EL SISTEMA retirará en
  una sola operación sus propuestas, cancelará sus tareas, dejará sus ítems sin responsable y cancelará sus
  recordatorios.
- RF-51: MIENTRAS un agente esté suspendido o revocado, EL SISTEMA no le dejará leer ni escribir nada aunque su token
  siga vigente.

### La Puerta A2A (cerrada)

- RF-52: EL SISTEMA solo atenderá la Puerta en modo laboratorio y desde la misma máquina, y en cualquier otro caso
  responderá como ante lo inexistente.
- RF-53: CUANDO llama un agente externo, EL SISTEMA comprobará en cada llamada, sin caché y antes de tocar ningún dato,
  su token firmado, su llave fijada, la vigencia, el identificador de un solo uso, el idCard vivo, la huella de su
  tarjeta, su alcance y sus topes.
- RF-54: SI la llamada repite un identificador ya usado, ENTONCES EL SISTEMA la rechazará.
- RF-55: SI la tarjeta del socio cambió de huella o el token viene firmado con otra llave, ENTONCES EL SISTEMA rechazará
  la llamada.
- RF-56: SI un socio pide algo fuera de su alcance, ENTONCES EL SISTEMA responderá exactamente igual que ante lo
  inexistente.
- RF-57: SI un socio agota un tope, ENTONCES EL SISTEMA le responderá 429 con Retry-After.
- RF-58: CUANDO un socio revocado vuelve a llamar, EL SISTEMA rechazará esa siguiente llamada (meta: cero llamadas
  admitidas tras revocar).
- RF-59: CUANDO un socio válido llama, EL SISTEMA dejará su mensaje en el hilo de su categoría como dato y lo que pide
  cambiar como propuesta A1.
- RF-60: EL SISTEMA solo devolverá a un socio, por la Puerta, sus propias tareas y ninguna cifra del libro.

### Libro de costos

- RF-61: EL SISTEMA imputará todo costo a exactamente una categoría del árbol de centros de costo y lo sumará hacia
  arriba por la jerarquía.
- RF-62: EL SISTEMA llevará por centro de costo y mes el presupuesto, el comprometido, el ejercido y el disponible
  (presupuesto menos comprometido vigente menos el ejercido que no venía de un compromiso).
- RF-63: EL SISTEMA versionará el presupuesto por centro y mes, con quién, cuándo y por qué, y solo lo cambiará por
  propuesta aprobada.
- RF-64: EL SISTEMA solo creará un compromiso a partir de una propuesta con monto aprobada y aplicada.
- RF-65: SI un costo no tiene evidencia (UUID de CFDI, comprobante con huella o registro de uso de un modelo), ENTONCES
  EL SISTEMA lo dejará pendiente y no ejercido.
- RF-66: SI llega un costo con un UUID o una evidencia ya registrados en la organización, ENTONCES EL SISTEMA lo
  rechazará como duplicado.
- RF-67: CUANDO se registra un CFDI, EL SISTEMA leerá su XML y no su PDF, sin dar el sello por verificado.
- RF-68: SI un monto supera el umbral de la organización, ENTONCES EL SISTEMA solo aceptará la aprobación del
  Aprobador de Finanzas.
- RF-69: CUANDO un agente llama a un modelo, EL SISTEMA imputará el gasto al agente que originó la llamada y a la
  categoría de la tarea que la motivó.
- RF-70: EL SISTEMA llevará el gasto de modelo de USD a MXN con el tipo de cambio publicado más reciente de los cinco
  días anteriores, con su fuente, su fecha y su URL.
- RF-71: SI no hay tipo de cambio en esa ventana o la llamada no trae datos de uso, ENTONCES EL SISTEMA guardará el
  costo en MXN como nulo y nunca como cero.
- RF-72: EL SISTEMA dirá en cada vista del libro cuántas filas van sin costo.
- RF-73: SI se registra un tipo de cambio sin fuente, sin URL segura o publicado antes de su fecha, ENTONCES EL SISTEMA
  lo rechazará.
- RF-74: CUANDO el comprometido y el ejercido de una categoría pasan su presupuesto del mes por más del umbral de
  desviación, EL SISTEMA alertará en el hilo de la categoría y en «Espera tu clic» de Finanzas.
- RF-75: CUANDO un agente propone un monto que no cabe en el presupuesto del mes, EL SISTEMA lo frenará con el
  supervisor financiero sin modelo antes de que llegue al hilo.
- RF-76: SI se edita un presupuesto, un compromiso o un costo de un periodo cerrado, ENTONCES EL SISTEMA lo rechazará y
  solo admitirá una reclasificación en el periodo abierto.
- RF-77: EL SISTEMA leerá los topes de gasto del mismo registro de uso que alimenta el libro.

### Cierre del periodo y póliza propuesta

- RF-78: SI quien cierra un periodo no es de Finanzas, el mes no ha vencido o le quedan costos pendientes, ENTONCES EL
  SISTEMA no lo cerrará.
- RF-79: CUANDO Finanzas cierra un periodo por el freno, EL SISTEMA dejará el paquete para Contabilidad: la póliza
  propuesta con su tipo, sus movimientos y los UUID ligados, la balanza de costos y el comparativo contra presupuesto.
- RF-80: EL SISTEMA impedirá que exista una póliza propuesta cuyos cargos y abonos no cuadren.
- RF-81: EL SISTEMA exigirá que toda cuenta de la póliza lleve su código agrupador del SAT.
- RF-82: EL SISTEMA tomará el catálogo de cuentas y las plantillas de asiento de la configuración de la organización,
  no del código.
- RF-83: EL SISTEMA declarará en la póliza las llamadas de modelo sin costo en vez de sumarlas como cero.
- RF-84: EL SISTEMA solo dejará aceptar o devolver una póliza a una persona con rol de Contabilidad, sobre su huella
  exacta.
- RF-85: SI Contabilidad devuelve una póliza sin motivo, ENTONCES EL SISTEMA rechazará la devolución.
- RF-86: MIENTRAS la segregación esté activa, EL SISTEMA impedirá que quien aprobó el gasto o cerró el periodo acepte
  su póliza.
- RF-87: MIENTRAS la segregación esté desactivada, EL SISTEMA marcará cada póliza aceptada, y la marca no se podrá
  borrar.
- RF-88: EL SISTEMA exportará la póliza en el contrato de exportación del ERP, con su huella.
- RF-89: EL SISTEMA no asentará ninguna póliza, no cerrará la contabilidad de nadie ni presentará nada ante el SAT.
- RF-90: SI un agente intenta proponer una póliza, escribir sus movimientos o cerrar un periodo, ENTONCES EL SISTEMA lo
  rechazará.

### Coordinador y vigía

- RF-91: CUANDO llega un mensaje para el coordinador, EL SISTEMA hará que conteste en el mismo hilo con una propuesta A1
  y se detenga hasta la decisión humana.
- RF-92: CUANDO se reanuda el coordinador, EL SISTEMA releerá la aprobación guardada y no aplicará nada por un dato de
  reanudación que diga «aprobado».
- RF-93: CUANDO el coordinador atiende dos veces el mismo mensaje, EL SISTEMA no duplicará la propuesta.
- RF-94: EL SISTEMA calendarizará cada fecha de ítem de modo que un reintento no duplique el evento.
- RF-95: CUANDO cambia la fecha de un ítem, EL SISTEMA creará un evento nuevo y cancelará los recordatorios de la fecha
  anterior.
- RF-96: CUANDO un ítem se atrasa, EL SISTEMA avisará en el hilo y propondrá reprogramarlo una vez por versión de la
  fecha.
- RF-97: CUANDO la tarjeta de un socio cambia de huella, EL SISTEMA lo suspenderá por medio del vigía y avisará a la
  Propietaria con el motivo.
- RF-98: EL SISTEMA solo dejará que el vigía suspenda por su cuenta, y solo por deriva de tarjeta, firma inválida o
  inyección.
- RF-99: CUANDO un mes vence abierto y con movimientos, EL SISTEMA avisará a Finanzas del cierre pendiente una sola vez.

### Métricas

- RF-100: EL SISTEMA calculará cada métrica desde un catálogo declarado (definición, decisión que apoya, dimensiones),
  sin cifras escritas a mano ni redactadas por un modelo.
- RF-101: EL SISTEMA hará que cada cifra financiera del tablero de métricas cuadre al centavo con el libro.
- RF-102: SI se pide una métrica que no existe o una dimensión inválida, ENTONCES EL SISTEMA lo dirá en vez de
  sustituirla por una parecida.
- RF-103: EL SISTEMA calculará las métricas con la sesión de quien mira, sin sumar filas de otra organización.
- RF-104: EL SISTEMA no ofrecerá métricas de decisión desagregadas por persona.

### La ventana de la capa común

- RF-105: EL SISTEMA presentará toda pantalla de Ágora dentro de la ventana de la capa: la jerarquía en el explorador,
  las vistas en el lienzo, «Espera tu clic» en el panel y el buzón en la conversación.
- RF-106: EL SISTEMA mostrará en «Espera tu clic» de cada persona solo lo que la matriz le pide decidir, el freno
  pendiente y sus alertas de presupuesto y de tope.
- RF-107: CUANDO una persona pide algo con una frase, EL SISTEMA resolverá la intención sin un modelo de IA.
- RF-108: SI una intención queda ambigua entre dos candidatas, ENTONCES EL SISTEMA preguntará entre las dos o dirá que
  no sabe, sin adivinar.
- RF-109: CUANDO se pide por intención un cambio de monto, fecha o responsable, EL SISTEMA lo dejará como propuesta en
  el hilo sin aplicarlo.
- RF-110: SI alguien dice o escribe «apruébalo», ENTONCES EL SISTEMA no aprobará nada.
- RF-111: EL SISTEMA exigirá el freno para cerrar un periodo, revocar un agente, avisar a un tercero o desactivar la
  segregación.
- RF-112: SI la cita del freno no la dijo esta persona en la conversación, ya se usó o tiene más de 15 minutos, ENTONCES
  EL SISTEMA rechazará la acción.
- RF-113: SI la confirmación del freno llega por Enter, por voz, por texto o por un clic sintético, ENTONCES EL SISTEMA
  no la aceptará.
- RF-114: EL SISTEMA guardará del testigo del freno solo la huella de la cita y la hora, nunca el texto.
- RF-115: EL SISTEMA guardará en la memoria solo las preferencias que el módulo declara (vista, workspace y categoría
  abiertos).
- RF-116: SI un módulo escribe en la memoria una clave no declarada o un valor que parece monto, ENTONCES EL SISTEMA lo
  rechazará.
- RF-117: EL SISTEMA limitará el resumen hacia fuera a conteos y enlaces, sin montos ni texto libre.
- RF-118: MIENTRAS la composición declare datos sensibles, EL SISTEMA solo usará motores de voz locales.
- RF-119: SI la composición de Ágora incluye un adaptador de voz en la nube o un módulo sin enchufe, ENTONCES EL SISTEMA
  no la compondrá.
- RF-120: CUANDO se intercambia en la composición el módulo del plan o el de la voz, EL SISTEMA seguirá componiendo sin
  ningún cambio en la capa común.
- RF-121: EL SISTEMA mostrará la marca propia de Ágora, sin la de Arbrain ni la de Levy.
- RF-122: CUANDO una organización arranca por primera vez, EL SISTEMA la guiará con una sola decisión por paso: marca,
  primer workspace y dominios, aprobador y umbral de Finanzas, segregación y primer agente interno con sus topes.

### Laboratorio

- RF-123: SI la siembra de datos ficticios corre fuera del modo laboratorio o ante una organización no marcada como
  ficticia, ENTONCES EL SISTEMA se negará a sembrar.

## Requisitos no funcionales

- **Solo laboratorio, con datos ficticios.** Ningún dato real, personal ni financiero.
- **Nada sale de la máquina**: ningún módulo de Ágora declara salida del perímetro, la voz es local y el modelo es
  determinista. Una llamada a un modelo real exige el OK del laboratorio y su CDC de routing (C8).
- **Ningún control vive solo en la interfaz**: cada uno tiene su prueba y un sabotaje que, sembrado, la tumba; la misma
  suite corre en el motor embebido (dentro del `validate`) y en el motor real.
- **Tiempo**: días y meses en America/Mexico_City; montos en MXN con dos decimales.
- **Intenciones medidas, no supuestas**: corpus 1 (63 frases) 58,7 % a ciegas; corpus 2 (62 frases) 74,2 % a ciegas,
  con 1 escritura y 0 irreversibles no pedidas. La referencia de la capa es 71,6 % en su corpus D.
- **Consola limpia**: los recorridos del navegador pasan por las 8 rutas de Ágora con 0 errores de consola.
- **Rendimiento y memoria**: no medidos.
- **Idioma**: interfaz y mensajes en español; identificadores en inglés o español según el código existente.

## Casos límite

- Sin tipo de cambio en los cinco días anteriores, o sin datos de uso: el costo en MXN es nulo y se cuenta aparte.
- Varias llamadas a la vez al borde de un tope: pasan exactamente las que caben y la siguiente recibe 429.
- Un firmante con dos roles, y dos ranuras de la matriz con los mismos roles: el reparto no deja colgada una propuesta
  que sí se puede firmar.
- A quien firmó le quitan el rol antes de aplicar: la firma deja de contar (falla cerrado) y la propuesta sigue diciendo
  «aprobada» aunque no se aplica.
- Otro autor ocupa por adelantado la clave de idempotencia del coordinador: la clave es de su autor y no se adopta una
  propuesta ajena.
- El socio rota su tarjeta de buena fe: el vigía lo suspende igual y la Propietaria lo reactiva.
- El nombre propio de un socio en un ejemplo de intención decidía la acción («paga la factura de fletes…» caía en
  revocar); ningún ejemplo de una intención que escribe lleva nombre propio.
- «reserva un vuelo a monterrey» cae en una intención del calendario compartido que Ágora no atiende: termina en «no
  está conectado aquí».
- Cambio de mes: las pruebas corren con un reloj fijo; el laboratorio de la app muestra en 0 el gasto del mes desde
  noviembre de 2026 porque su siembra vive en octubre.

## Impacto sobre terceros (control C4)

Hay AISIA: `docs/goals/agora-a2a-propuestas/C4-AISIA.md`, firmada por el laboratorio el 2026-10-29. Lo que mueve dinero
es destructivo y su daño a terceros no se firma: por eso ningún agente paga, mueve dinero, asienta, cierra ni aprueba.

| Parte afectada | Daño con el sistema funcionando bien | Qué lo mitiga |
| --- | --- | --- |
| Equipo de la organización | Quién aprobó qué y en cuántas horas se lee como evaluación de su desempeño | Las métricas de decisión van por dominio, workspace y agente, no por persona (RF-104); usarlas para evaluar a alguien sin decírselo es infirmable |
| Departamento financiero | Aprueba sobre un ejercido que miente por omisión si el gasto de modelo no llega, o con un tipo de cambio viejo | Nulo no es cero y las filas sin costo se cuentan (RF-71, RF-72); tipo de cambio con fuente y ventana de cinco días (RF-70); cuadre al centavo (RF-101) |
| Departamento contable | Acepta sin leer una póliza que no redactó, con una cuenta mal mapeada | Partida doble estructural (RF-80); catálogo que revisa su contador (RF-82); solo Contabilidad acepta, sobre la huella (RF-84); Ágora no asienta (RF-89) |
| Socios externos y la gente detrás de sus agentes | Un tope los corta a media tarea; el vigía los suspende por una rotación legítima; una revocación deja su trabajo huérfano | Aviso al 80 % y 429 con Retry-After (RF-42, RF-57); suspender se deshace (RF-49); el ítem huérfano avisa a su aprobador (RF-50); cortar a un socio sin aviso ni vía para pedir cupo es infirmable |
| Un socio frente a otro | Ve lo de otro por un alcance mal configurado: no se deshace | Lo ajeno responde como inexistente (RF-56); el alcance se revisa en la doble firma del alta (RF-38); es infirmable |
| Terceros mencionados en un hilo y emisores de CFDI | Su dato llega al socio que lee el hilo | El supervisor frena datos personales en las propuestas (RF-37); el socio no recibe cifras del libro (RF-60); es infirmable |
| Despacho Fiscal Sierra (observador) | Recibir un dato financiero de una organización que no lo decidió | Decidido el 2026-10-29: no recibe nada; observador sin propuestas |
| Una organización real futura | Sus datos dejan de ser del laboratorio | Solo laboratorio y ficticios (RF-123); abrir la Puerta exige C3, C4 y doble firma |

Riesgos infirmables (AISIA §6), que no van al registro de riesgo: que un socio vea datos de otro o de personas que no
firmaron; que salga a un tercero un dato financiero de una organización real sin su decisión; que un agente pague,
mueva dinero, asiente, cierre, apruebe o presente algo ante el SAT; un aviso a un tercero sin el freno; usar las
métricas por aprobador como evaluación individual sin decirlo; cortar a un socio sin aviso ni vía para pedir cupo; y
desactivar el aislamiento o usar la llave de servicio en la Puerta o en el buzón.

## Fuera de alcance

- Abrir la Puerta a un socio real: exige el C3 §6, la AISIA de ese socio y la doble firma humana.
- Conectar espejos (Slack, Telegram, correo) o el canal de WhatsApp, y mandar avisos reales a terceros.
- Encender un modelo real o asignarle clase de routing al coordinador: CDC aparte.
- Pagar, mover dinero, asentar, cerrar la contabilidad o presentar ante el SAT: infirmable, no se ofrece.
- Construir la contabilidad o la tesorería del ERP: se consume el contrato de ERP-5B.
- Verificar el sello de un CFDI.
- Leer el tipo de cambio vivo de Banxico (en el laboratorio sale de un fixture con fuente y fecha).
- Crear una organización nueva desde el alta: es un trabajo de plataforma (C7) que no se construyó (ver la duda 2).
- Subir la versión de Arbrain que pinea la capa.
- Medir con personas la fatiga de aprobación, y una vía accesible por teclado para el freno (es de la capa).

## Criterios de finalización

- Cada RF con su prueba en verde y cada control con un sabotaje que la tumba, en el motor embebido y en PostgreSQL real:
  cumplido el 2026-10-29 (133/133 y 91 sabotajes en PostgreSQL 17.11) y re-medido el 2026-12-25 en el motor embebido
  (135/135 y 91/91).
- `npm run validate` en verde tras el último commit: 34/34 gates activos sobre `7a89016`, repetido tras el commit de
  las firmas.
- Recorridos del navegador: 12/12 capturas con su comprobación en la base, 8/8 rutas dentro de la capa y el intercambio
  del plan sin diff en la capa común.
- Verificación independiente de un agente que no construyó: cuatro pasadas, la última sin ningún control roto.
- C3, AISIA, CDC y riesgos firmados por el laboratorio: cumplido el 2026-10-29.
- Pendiente: la aprobación de esta spec por el laboratorio.

## Dudas abiertas

- [NECESITA ACLARACIÓN: ¿`npm run agora:pg` sigue en verde hoy? La última corrida pegada contra PostgreSQL real es del
  2026-10-29, el gate está inactivo y el README de la herramienta dice que esas corridas siguen atadas a la fecha.]
- [NECESITA ACLARACIÓN: el goal dice que la Propietaria «da de alta» la organización en el primer arranque; lo
  construido guía los cinco pasos pero no crea la organización. ¿RF-122 queda así o es trabajo pendiente?]
- [NECESITA ACLARACIÓN: el goal pide un analista financiero que propone escenarios con las cifras ya calculadas; en el
  código solo existe como agente sembrado (su idCard, su gasto y una propuesta de la siembra), sin lógica propia. ¿Se
  construye o se baja a «Fuera de alcance»?]
- [NECESITA ACLARACIÓN: la AISIA §4 nombra como mitigación un aviso visible en el compositor de que el socio lee el
  hilo; no lo encontré en las pantallas del buzón. ¿Existe en otro sitio o falta?]
- [NECESITA ACLARACIÓN: la AISIA §5 promete que al 100 % el mensaje diga qué tope, desde cuándo, qué sigue funcionando y
  cuándo se reanuda; el aviso construido dice qué tope, el uso y «sigue solo con reglas hasta que se abra la ventana».
  ¿Basta?]
- [NECESITA ACLARACIÓN: un agente que no cita el mensaje de origen, o cita el de otra persona del mismo hilo, esconde al
  solicitante (punto 28). ¿Se exige el mensaje de origen a todo agente salvo el vigía, como se propuso?]
- [NECESITA ACLARACIÓN: las firmas se juzgan con los roles actuales de quien firmó (punto 40) y la propuesta sigue
  «aprobada» aunque ya no se puede aplicar (punto 41). ¿Se prefiere juzgar con los roles del momento de firmar, y
  devolverla a pendiente?]
- [NECESITA ACLARACIÓN: el laboratorio de la app muestra en 0 el gasto del mes desde noviembre. ¿Se cambia la siembra a
  fechas relativas?]
- [NECESITA ACLARACIÓN: el goal cuenta «el costo por llamada de la Puerta» entre los costos de operar Ágora; en el
  código la Puerta no registra un costo propio por llamada, solo carga al socio el gasto de modelo que dispara y lo
  compara con sus topes. ¿Se registra un costo por llamada?]
- [NECESITA ACLARACIÓN: el goal dice que un lazo pasa de ámbar a morado «solo tras uso real»; el grafo del goal
  (`docs/goals/agora-a2a-grafo.json`, último cambio el 2026-10-28) marca morados los 13 lazos con uso solo de
  laboratorio, según su propia leyenda («morado = validado»), y deja en ámbar el nodo de gobernanza que se firmó el
  2026-10-29. ¿Qué lectura vale, y se pone al día el grafo?]
