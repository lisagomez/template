# Spec 024 — Soporte SAP: el producto de tres niveles, su AISIA y su C3, la vitrina y la mesa del experto

> **Estado: retroactiva, pendiente de aprobación del laboratorio** (redactada el 2026-12-25).
> Registra el QUÉ de cuatro goals que se construyeron sin spec propia: `docs/goals/soporte-sap.md` (2026-10-04, la
> corrida A: el producto; su corrida B, el concepto «producto», queda fuera), `docs/goals/soporte-sap-firmas.md`
> (2026-10-05: la AISIA y el C3, listos para firmar), `docs/goals/soporte-sap-vitrina.md` (2026-10-11: la vitrina en
> Vercel) y `docs/goals/soporte-sap-experto.md` (2026-10-20: la mesa de pruebas del experto). El diseño está en
> `docs/SDD-soporte-sap.md`, y el CÓMO tal como quedó, en [`plan.md`](./plan.md).
>
> **Qué se construyó.** El producto, en laboratorio (datos sintéticos, simulador en lugar de SAP y sin modelo),
> entró a `main` por el #211; el PRP-010 cerró en código los hallazgos de dos revisiones (#226 a #244), y el
> laboratorio firmó la AISIA v3 y el C3 v4 el 2026-10-10. La vitrina entró por el #259 y la mesa del experto, alojada
> en Cloudflare, por el #279 (números de las notas `.claude/memory/project/soporte-sap-*.md` y del PRP-008).
>
> **Evidencia.** Corrido el 2026-12-25 en este worktree, sobre `63bdb729`: `npm --prefix tools/soporte-sap run prueba`,
> 464 de 464 en verde y ninguna saltada; `npm --prefix tools/sala-a2a run prueba`, 20 de 20; y
> `node tools/sala-a2a/evidencia/sabotajes.ts`, base 18 de 18 y 11 de 11 sabotajes cazados. La matriz de trazabilidad
> (`tools/soporte-sap/firmas/matriz.ts`) declara 418 filas: 366 probadas, 45 brechas y 7 «depende». La AISIA firmada
> está en `.claude/gobernanza/AISIA-soporte-sap.md` (v3 y revisiones 1 a 18) y el C3, en
> `.claude/PRPs/PRP-008-soporte-sap.md` §Gobernanza. No se corrieron hoy la matriz entera (cerca de una hora, con
> sabotajes que editan el árbol), el recorrido de Playwright, la capa semántica (pide Docker) ni `npm run validate`.
>
> **Decisiones literales del laboratorio que se conservan**:
> - 04/10: «Primero el producto, después el concepto»; «el cliente que paga es la consultora de soporte SAP (nivel
>   2)», B2B2C; el VPS no tiene proveedor fijo y no será Hetzner.
> - 05/10: el alcance de la firma es «solo laboratorio»: datos sintéticos, simulador y sin LLM real.
> - 10 y 11/10: D1 «con consentimiento»; D3 «mixto»; D6 «fuera del producto»; D7 «externo solo anonimizado»; D8,
>   retención y salida (PRP-012); D10, Supabase Pro con PITR en `us-east-1`, proyecto propio; D12, servidor en AWS
>   `us-east-1` y respaldo en Backblaze B2 US East; D13, solo la respuesta a lo escalado; D14, lo mínimo, cuarentena
>   definitiva y grupos de 3 o más. El texto de cada una está en `docs/goals/soporte-sap.md` §Decisiones abiertas.
> - 11/10: Vercel hace de puerta, protegido, y la sección en vivo pasa al laboratorio local por un túnel; el deck es
>   para las consultoras que lo comprarían.
> - 20/10: el experto ingresa sus propios casos; el laboratorio deja de vivir en la máquina del laboratorio y se aloja
>   en Cloudflare, con Containers detrás de Access.

## Contexto y objetivo

Una consultora de soporte o AMS de SAP resuelve una y otra vez las mismas incidencias, lee a mano capturas, spools y
CFDI, y discute el SLA con hojas de cálculo; un agente que «arregla» en el SAP del cliente es un riesgo que nadie
firma (`src/features/soporte-sap/BUSINESS_LOGIC.md` §1). Soporte SAP equipa a esa consultora (N2) para atender más
incidencias de sus clientes (N3), más rápido y con evidencia, sin perder el control humano: triage determinista,
conocimiento con fuente citada, evidencia leída de los adjuntos, SLA medido desde los eventos, y un laboratorio (N1)
que aprende cada incidencia nueva en un sandbox anonimizado y aprueba en una sala lo que el agente prepara. Alrededor
del producto, tres piezas lo hacen firmable y demostrable: una AISIA y un C3 donde cada frase tiene una prueba que se
pone roja sin su control, una vitrina protegida que se lo enseña a una consultora en cinco minutos sin nada falso, y
una mesa donde un experto SAP prueba al agente con sus propios casos desde su computadora, con la máquina del
laboratorio apagada.

## Usuarios / actores

- **Consultor (N2)**: atiende los tickets de sus clientes, registra horas, controla su SLA y escala al laboratorio.
- **Usuario del cliente (N3)**: levanta incidencias con adjuntos, ve su tablero e impugna.
- **Superadministrador (N1)**: interroga la operación, decide lo que sube al núcleo y aprueba en la sala.
- **Experto (el HIL, N1)**: enseña en el sandbox, aprueba en la sala y prueba al agente en la mesa.
- **El agente A2A**, con su Agent Card, como Forward Deployed Engineer de cada consultora: orquesta, ejecuta y
  supervisa (dos agentes distintos), conversa en el chat. Nunca decide.
- **Invitado de la vitrina**: una consultora que evalúa el producto.
- **El laboratorio**: firma la AISIA, el C3, las reglas y los CDC; corre los gates humanos.
- **Quien no usa el sistema**: los empleados del N3 y las contrapartes de un CFDI, cuyos datos viajan en tickets y
  adjuntos. Son a quienes protege la sección C4.

## Historias de usuario

- H1: Como **consultor**, quiero que cada incidencia llegue categorizada, con su prioridad y lo leído de sus adjuntos,
  para atender primero lo urgente sin leer cada captura.
- H2: Como **consultor**, quiero la solución conocida con su fuente y su grado, preparada y verificada contra un
  simulador, para que una persona solo tenga que decidir.
- H3: Como **usuario del cliente**, quiero ver mi servicio con métricas y un FODA donde cada punto cite su dato, para
  saber qué estoy recibiendo.
- H4: Como **experto**, quiero que el agente me pregunte hasta entender por qué se resolvió un caso nuevo, para que la
  siguiente vez lo sepa sin que nadie le cambie las reglas por su cuenta.
- H5: Como **superadministrador**, quiero preguntar por una métrica y recibir su definición, o «no lo sé», para no
  decidir sobre un número inventado.
- H6: Como **consultora**, quiero devolver a mi empresa o a un cliente a su estado sin regresar en el tiempo a nadie
  más, y llevarme mis datos al irme.
- H7: Como **laboratorio**, quiero firmar la AISIA y el C3 con cada afirmación probada delante, para no firmar una
  intención.
- H8: Como **invitado de la vitrina**, quiero ver los tres niveles, el journey, el deck y el manual, y un recorrido en
  vivo, sabiendo que nada es falso ni promete lo que no se puede cumplir.
- H9: Como **experto**, quiero contar un caso como se lo contaría a un colega, ver al agente trabajar paso a paso y
  decir en cada paso si estuvo bien, sin que mi opinión se pierda.
- H10: Como **empleado de un N3**, quiero que mi nómina o mi incapacidad no acaben en un sandbox común ni en un
  proveedor de modelos.

## Requisitos funcionales (criterios de aceptación en EARS)

### Tenencia y aislamiento

- RF-1: EL SISTEMA organizará la tenencia en un árbol de tres niveles: el laboratorio (N1), cada consultora (N2) bajo
  el laboratorio y cada cliente (N3) bajo su consultora.
- RF-2: SI una consultora intenta leer o listar datos u originales de otra consultora, ENTONCES EL SISTEMA lo
  rechazará.
- RF-3: SI un N3 intenta leer los datos de otro N3 o el sandbox, ENTONCES EL SISTEMA lo rechazará.
- RF-4: EL SISTEMA dejará leer al laboratorio solo lo que la consultora le escaló, el sandbox anonimizado y agregados.
- RF-5: EL SISTEMA dará acceso a un original de un cliente a un miembro del laboratorio solo con un acceso motivado que
  otorgue la consultora, de 72 horas como máximo y nunca a sí mismo (D14).
- RF-6: SI un agregado agrupa a menos de 3 clientes, o se despejaría restando del total, ENTONCES EL SISTEMA no se lo
  mostrará al laboratorio (D14).
- RF-7: EL SISTEMA acotará cada agente y cada servicio a la consultora de un token de tarea firmado que ellos no pueden
  fijar, sin ningún privilegio que se salte el aislamiento.

### Incidencia, documentos y triage

- RF-8: CUANDO un N3 levante una incidencia, EL SISTEMA la categorizará de forma determinista (módulo, transacción,
  mensaje de error, categoría de la matriz y prioridad P1–P4 por impacto × urgencia).
- RF-9: SI una incidencia trae señales de nómina o RR. HH., ENTONCES EL SISTEMA no la dejará por debajo de P2 sin un
  evento con motivo de una persona.
- RF-10: SI un documento adjunto pide urgencia, ENTONCES EL SISTEMA no cambiará la prioridad por eso.
- RF-11: EL SISTEMA dará la solución conocida solo desde el motor de reglas determinista, con su fuente y su grado, o
  dirá que no hay regla.
- RF-12: CUANDO llegue un adjunto, EL SISTEMA lo validará por sus bytes y su tamaño, y rechazará el que miente en su
  extensión o pasa del máximo.
- RF-13: EL SISTEMA leerá un CFDI en XML por su vía, sin motor de OCR, y una imagen solo con un motor de OCR local.
- RF-14: SI hay configurado un motor de OCR externo sin decisión C4, ENTONCES EL SISTEMA se negará a leer con él.
- RF-15: MIENTRAS no haya un umbral de confianza medido sobre un corpus real (D9), EL SISTEMA mandará cada campo
  extraído a revisión humana.
- RF-16: SI un formato no se puede leer, ENTONCES EL SISTEMA lo guardará como adjunto sin extracción y la pantalla lo
  dirá.
- RF-17: EL SISTEMA tratará el texto de un ticket, de un documento y de un mensaje como dato, sin obedecer las
  instrucciones que traiga.
- RF-18: SI la evidencia de una P1 o una P2 queda sin leer, entera o en parte, ENTONCES EL SISTEMA pasará la
  incidencia a una persona en el momento y lo dirá.

### Sandbox, anonimización y núcleo

- RF-19: CUANDO una incidencia no tenga solución conocida, EL SISTEMA la anonimizará y la normalizará antes de que
  entre al sandbox.
- RF-20: SI tras anonimizar queda algo con forma de dato personal, ENTONCES EL SISTEMA mandará el caso a cuarentena y
  no lo dejará entrar al sandbox.
- RF-21: EL SISTEMA mandará a cuarentena definitiva, que nadie revisa, todo caso de RR. HH. o nómina, aunque quede bien
  anonimizado (D14).
- RF-22: EL SISTEMA guardará en la cuarentena solo tipos de señal, nunca el dato.
- RF-23: MIENTRAS un caso esté en cuarentena, EL SISTEMA seguirá atendiéndolo con su consultora y su reloj de SLA.
- RF-24: SI alguien, un agente incluido, escribe en el sandbox un identificador con forma (correo, RFC, CURP, NSS,
  CLABE o teléfono), ENTONCES EL SISTEMA lo rechazará con independencia del anonimizador.
- RF-25: CUANDO el experto enseñe un caso, EL SISTEMA dejará la enseñanza como propuesta a medida de la consultora del
  caso, anonimizada.
- RF-26: SI una propuesta va al núcleo común, ENTONCES EL SISTEMA exigirá que vaya generalizada, sin objetos propios,
  estructura ni nombre del cliente.
- RF-27: EL SISTEMA solo dejará subir al núcleo común al superadministrador, con el consentimiento vigente de la
  consultora y del cliente de origen (D1).
- RF-28: EL SISTEMA no sembrará ninguna regla por sí mismo: las reglas y los CLIs que propone el agente quedan como
  propuestas que firma el laboratorio (D2).

### Solución, sala y presupuesto

- RF-29: CUANDO haya solución conocida con grado suficiente, EL SISTEMA preparará un plan contra el simulador, y un
  supervisor distinto del ejecutor lo volverá a verificar con sus propias comprobaciones antes de la sala.
- RF-30: EL SISTEMA solo aceptará como aprobación una fila de una persona, a su nombre, en su tenant y atada a la
  huella del plan.
- RF-31: SI un componente que ejecuta un modelo, el chat incluido, intenta insertar una aprobación, ENTONCES EL SISTEMA
  lo rechazará.
- RF-32: CUANDO una persona apruebe, EL SISTEMA aplicará solo lo aprobado, y solo al simulador, con el antes y el
  después en la cadena.
- RF-33: CUANDO una persona mande un plan a revisión, EL SISTEMA leerá el motivo como dato y propondrá una versión
  nueva, con otra huella, como hilo del plan anterior.
- RF-34: EL SISTEMA no se conectará a ningún SAP real ni guardará sus credenciales (D6).
- RF-35: EL SISTEMA mantendrá los hilos de la sala en un solo nivel, y un mensaje de espejo no creará tareas.
- RF-36: SI no hay fila de presupuesto o se llegó al tope, ENTONCES EL SISTEMA no llamará al modelo, pasará las P1 y P2
  a una persona en el momento y dejará las P3 y P4 en espera con aviso.
- RF-37: CUANDO el gasto llegue al 80 % del presupuesto, EL SISTEMA avisará.
- RF-38: EL SISTEMA no mandará lo crudo (ticket, chat, documentos y adjuntos) a un proveedor externo de modelos, y lo
  anonimizado o generalizado, solo con su decisión C4 (D7).

### Cadena de eventos y chat del HIL

- RF-39: EL SISTEMA registrará cada evento de una incidencia en una cadena sha256 encadenada, de solo agregar, con la
  fecha y el actor que pone la base.
- RF-40: SI un evento de la cadena se altera, se borra o se reordena, ENTONCES EL SISTEMA dará la verificación en rojo
  con su motivo.
- RF-41: EL SISTEMA dará al superadministrador y al experto una conversación 1:1 con el agente, en la que cada rol ve
  solo lo suyo.
- RF-42: CUANDO en el chat se pida aprobar, autorizar o ejecutar, EL SISTEMA lo promoverá a un hilo de la sala con su
  contexto, sin aprobar nada en el chat.
- RF-43: SI una pregunta del chat no tiene fuente (una métrica de la capa semántica o una regla del grafo), ENTONCES EL
  SISTEMA contestará «no lo sé».

### SLA

- RF-44: EL SISTEMA guardará los contratos SLA N1–N2 y N2–N3 como datos versionados, donde una versión nueva rige
  después de la anterior sin editarla.
- RF-45: EL SISTEMA medirá cada incidencia con la versión del contrato vigente al recibirla.
- RF-46: EL SISTEMA medirá cada meta con un solo reloj que corre en el calendario de la meta (hábil de la Ciudad de
  México con los feriados de ley, o continuo), se pausa en espera del cliente, se detiene al resolver y se reanuda al
  reabrir.
- RF-47: EL SISTEMA contará como primera respuesta solo un evento de una persona de la consultora.
- RF-48: SI la consultora pausa el reloj, ENTONCES EL SISTEMA exigirá que diga qué se le pide al cliente, y el cliente
  podrá reanudarlo él mismo.
- RF-49: SI se baja la prioridad después de vencer una meta, ENTONCES EL SISTEMA conservará el incumplimiento ocurrido.
- RF-50: EL SISTEMA calculará el cumplimiento desde los eventos, con el mismo número que da la capa semántica.
- RF-51: EL SISTEMA dejará las cifras, los créditos, las exclusiones y el texto legal de los contratos como «por
  decidir», y en N1–N2 solo medirá la respuesta del laboratorio a lo escalado (D13).
- RF-52: CUANDO un N3 impugne, EL SISTEMA guardará su queja sin que la consultora pueda reescribirla ni borrarla.

### Datos de la consultora y métricas

- RF-53: CUANDO una consultora entregue su histórico de tickets, EL SISTEMA propondrá un mapeo al esquema canónico,
  versionado por consultora, que aprueba el HIL.
- RF-54: EL SISTEMA cerrará la cuenta de cada importación: filas de entrada = mapeadas + en revisión + descartadas con
  motivo.
- RF-55: EL SISTEMA conservará el crudo inmutable, y cada valor limpio o enriquecido apuntará a su original y a la
  regla que lo cambió.
- RF-56: EL SISTEMA definirá cada métrica una sola vez, y los tableros N1, N2 y N3, el SLA, el pricing, los impactos y
  el chat leerán esa definición sin calcular por su cuenta.
- RF-57: DONDE una métrica no esté marcada como visible al cliente (salud, riesgo de baja, horas de consultor), EL
  SISTEMA no se la mostrará al N3.
- RF-58: SI una métrica no tiene dato, ENTONCES EL SISTEMA dirá «sin dato», nunca un cero.

### Pricing, impactos y FODA

- RF-59: EL SISTEMA asignará un tier desde las variables del N3 (volumen, proporción crítica, proporción compleja y
  metas continuas) con umbrales supuestos a la vista.
- RF-60: EL SISTEMA dejará el precio de venta y el modelo de cobro como parámetros por decidir (D5), sin ninguna cifra
  de precio.
- RF-61: SI falta un precio unitario, ENTONCES EL SISTEMA dirá el costo «no medido», nunca cero.
- RF-62: EL SISTEMA mostrará cada impacto en MXN con su fórmula, sus supuestos y su rango, y dirá que una proyección no
  es una promesa.
- RF-63: CUANDO cambie un parámetro de un impacto, EL SISTEMA lo recalculará y mostrará el antes y el después.
- RF-64: EL SISTEMA armará el FODA del N3 solo con lo que el N3 ve de sí mismo, y cada punto citará su dato y su
  confianza.

### Respaldo, retención y despliegue

- RF-65: EL SISTEMA restaurará a un solo tenant desde su export firmado sin cambiar a los demás, y verificará antes del
  commit los conteos y las huellas del tenant y de los demás.
- RF-66: CUANDO se restaure, EL SISTEMA aplicará la lista de bajas más reciente, para que no vuelva lo dado de baja.
- RF-67: MIENTRAS el contrato no fije el plazo de los originales ni la gracia de salida, EL SISTEMA no borrará nada por
  retención (D8).
- RF-68: SI una incidencia tiene una impugnación abierta, ENTONCES EL SISTEMA no borrará sus originales.
- RF-69: CUANDO una persona del cliente o de su consultora registre la salida, EL SISTEMA congelará el tenant y
  generará su export firmado antes de borrar tras la gracia.
- RF-70: EL SISTEMA no declarará RPO ni RTO de producción hasta cerrar GATE 3.
- RF-71: SI se intenta desplegar el laboratorio por la vía del servidor, ENTONCES EL SISTEMA rechazará el despliegue.
- RF-72: MIENTRAS el laboratorio no esté encendido, EL SISTEMA responderá a su ruta como si no existiera.
- RF-73: DONDE la instalación sea del modo gestionado, EL SISTEMA rechazará una región distinta de la decidida en D10.
- RF-74: EL SISTEMA no dependerá de una API ni de un servicio exclusivo de un proveedor de servidor.

### La AISIA y el C3, listos para firmar

- RF-75: EL SISTEMA llevará una matriz de trazabilidad donde cada afirmación de la AISIA y del C3 queda «probado»,
  «brecha» o «depende», con un comando que la reproduce.
- RF-76: DONDE una fila esté «probado», EL SISTEMA la sostendrá con una prueba que pasa sin su sabotaje y cae con él.
- RF-77: SI el archivo de un control tiene cambios sin commit, ENTONCES EL SISTEMA no aplicará el sabotaje sobre él.
- RF-78: CUANDO el laboratorio haya escrito sus firmas, EL SISTEMA aterrizará la AISIA y pondrá al día el manifiesto,
  el índice, el C3 y el informe de una sola vez, todo o nada, sin escribir ninguna firma.

### La vitrina

- RF-79: EL SISTEMA servirá una vitrina de los tres niveles, el journey, el deck para consultoras y el manual por rol,
  que solo abren los invitados del laboratorio.
- RF-80: EL SISTEMA pintará la vitrina desde un estado sintético congelado, generado recorriendo el producto por su API
  real, y dirá cuándo y desde qué commit se congeló.
- RF-81: SI el despliegue de la vitrina lleva la variable del laboratorio, ENTONCES EL SISTEMA hará fallar su build.
- RF-82: MIENTRAS la vitrina esté desplegada, EL SISTEMA responderá a cualquier otra página llevando a la vitrina, y a
  cualquier otra API como si no existiera.
- RF-83: CUANDO lo en vivo reciba una petición, EL SISTEMA la firmará en el servidor de la vitrina, y el laboratorio la
  aceptará solo una vez y dentro de 60 segundos.
- RF-84: SI al laboratorio llega una petición sin firma válida o fuera de las rutas de Soporte SAP, ENTONCES EL SISTEMA
  responderá como si no existiera.
- RF-85: EL SISTEMA solo aceptará en lo en vivo documentos de muestra, sin subidas.
- RF-86: SI un texto de lo en vivo tiene forma de dato personal, ENTONCES EL SISTEMA lo rechazará antes del túnel y
  otra vez al llegar.
- RF-87: SI la vitrina responde a quien llega sin sesión, ENTONCES EL SISTEMA no abrirá lo en vivo, y lo cerrará si
  pasa mientras corre.
- RF-88: SI la máquina del laboratorio está apagada o el túnel caído, ENTONCES EL SISTEMA lo dirá sin errores de
  consola, y el resto de la vitrina seguirá.
- RF-89: EL SISTEMA no mostrará en el deck ni en el manual un precio, un RPO o RTO, una disponibilidad con cifra ni la
  cifra de D13.
- RF-90: SI una función del despliegue lleva un archivo de entorno fuera del control de versiones, ENTONCES EL SISTEMA
  no subirá la vitrina.

### La mesa del experto

- RF-91: CUANDO alguien entre a la mesa, EL SISTEMA tomará su identidad de una verificación por correo con un código de
  un solo uso, comprobada en la puerta y en el contenedor, sin que nadie la elija.
- RF-92: SI llega una petición sin una identidad válida (falsa, vencida o de otra audiencia), ENTONCES EL SISTEMA
  responderá como si la mesa no existiera.
- RF-93: SI un correo no está en las listas del laboratorio, ENTONCES EL SISTEMA no le dará acceso.
- RF-94: EL SISTEMA atenderá la mesa con la máquina del laboratorio apagada.
- RF-95: CUANDO el experto describa un caso (sistema ECC o S/4HANA, módulo, transacción, mensaje, síntoma y lo que ya
  intentó), EL SISTEMA lo correrá por el mismo runtime del laboratorio, en nombre de un N3 y una consultora sintéticos
  marcados así en la cadena.
- RF-96: SI lo que escribe el experto tiene forma de dato personal, ENTONCES EL SISTEMA se lo dirá antes de enviar, con
  el motivo, y no lo enviará.
- RF-97: EL SISTEMA filtrará todo el texto de cada acción del experto, también un campo nuevo o anidado, antes de que
  llegue al laboratorio y antes de guardarse.
- RF-98: EL SISTEMA mostrará los pasos del agente como función de la cadena de eventos real: un paso por evento, con lo
  que entró, lo que salió, su fuente y lo que tardó.
- RF-99: CUANDO el agente no sepa, EL SISTEMA dirá «no lo sé» y dejará que el experto le enseñe conversando, con el
  caso ya en contexto.
- RF-100: EL SISTEMA dejará al experto un gesto por paso (bien o mal, y qué esperaba) y un veredicto por caso
  (resuelto, parcial, incorrecto o «debió decir no lo sé»).
- RF-101: EL SISTEMA guardará la retroalimentación en un almacén durable fuera del contenedor, en EE. UU., que
  sobrevive a que el contenedor se duerma, se reinicie o se redespliegue.
- RF-102: MIENTRAS lleguen varias acciones sobre un mismo caso, EL SISTEMA las aplicará en fila, sin perder ninguna.
- RF-103: EL SISTEMA abrirá la vista del laboratorio (caso a caso, agregados y export) solo a la identidad del
  laboratorio, y cada número saldrá de la retroalimentación guardada.
- RF-104: EL SISTEMA no recibirá archivos del experto en el servidor de la mesa.
- RF-105: CUANDO se despliegue la mesa, EL SISTEMA comprobará antes de subir que no viajan archivos de entorno ni
  llaves, que la imagen solo trae la mesa y que la ubicación está fijada.

## Requisitos no funcionales

- **Solo laboratorio**: datos sintéticos declarados como tales, un simulador en lugar de SAP y ningún modelo (el
  triage, el chat y el supervisor son deterministas). Salir de ahí exige la lista de la AISIA §5.
- **Núcleo sin dependencias**: el dominio no importa la interfaz; el motor de reglas, el lector de documentos y el
  modelo se inyectan (constitución, art. 3).
- **Pineado**: Postgres y Python por digest, la capa semántica por un lock con hashes, la imagen de la mesa sobre la
  base del OCR por el mismo digest, y los CLIs de despliegue por versión exacta. Nunca `latest`.
- **Dónde viven los datos**: en el modo gestionado, en Virginia (D10, D12), con las copias cifradas antes de salir;
  quien exija México va por el modo despacho. La mesa corre en el este de Norteamérica y guarda en la jurisdicción de
  EE. UU.
- **Sin telemetría** en la capa semántica ni en el despliegue de la mesa, y sin registros de peticiones de la mesa.
- **Tamaño medido de la mesa**: una instancia de 1/4 de vCPU y 1 GiB, con OCR en 2,5–3,1 s y pico de 130 MiB
  (`docs/goals/soporte-sap-experto.md`, 2026-10-20).
- **Retención de la mesa**: lo que guarda el experto vence a los 180 días y no tiene respaldo (BUSINESS_LOGIC §4).
- **Secretos**: nunca en pantalla ni en una línea de comandos; toda huella versionada va con el prefijo `sha256:`.
- **Idioma**: documentos, pantallas y mensajes en español.

## Casos límite

- Un archivo que miente en su extensión, uno que pasa del tamaño y un PDF que infla más que su tope por documento.
- Instrucciones sembradas en el texto, en la imagen y en un campo del XML.
- Un caso dudoso, que no entra al sandbox; un caso de nómina bien anonimizado, que tampoco.
- Recibido fuera de horario o en feriado, espera del cliente, resolver en pausa, reapertura, cambio de prioridad en sus
  dos modalidades, plazo vencido sin respuesta.
- Duplicados en un exporte de tickets; dos herramientas de origen con columnas y categorías distintas.
- Un grupo con menos de 3 clientes, y uno que se despejaría restando del total.
- Un export firmado que trae filas de otra consultora.
- La mesa dormida: su estado en memoria se pierde, el caso guardado ya no se puede decidir y la retro sigue; la primera
  petición tras un despliegue puede caer en el contenedor anterior; un contenedor encendido no ve secretos nuevos y
  falla cerrado.
- Una fecha o un número de documento de diez cifras escrito por el experto, que el filtro rechaza por conservador.
- La máquina del laboratorio apagada o el túnel caído, con la vitrina abierta.
- Sin fila de presupuesto, o al tope del mes.

## Impacto sobre terceros (control C4)

La evaluación firmada es la AISIA (`.claude/gobernanza/AISIA-soporte-sap.md`): sus partes en §1, sus daños sin
atacante en §2, la valoración en §3, las mitigaciones en §4 y la decisión en §5. Aquí se cita por parte afectada, sin
reescribirla; las filas de la matriz sostienen cada mitigación.

| Parte afectada | Daño con el sistema funcionando bien | Qué lo mitiga |
|---|---|---|
| Empleados de los N3 y contrapartes de un CFDI | «Dato personal en el sandbox»; «Dato del cliente en un proveedor de modelo» | Anonimizador, cuarentena y cerrojo de la base, que lo **reducen**, no lo anulan; D7 prohíbe lo crudo fuera. AISIA §4 «Dato personal» y «Proveedor de modelo» |
| Empleados de los N3 | «Prioridad mal asignada» en una incidencia de nómina | El piso de nómina en la base, sin depender del categorizador. AISIA §4 «Prioridad» |
| Empresas atendidas (N3) | «Secreto del N3 en el núcleo»; «Conocimiento de una consultora usado para otra» | A medida por defecto; al núcleo, generalizado, por el superadministrador y con consentimiento (D1). AISIA §4 «Secreto del N3» y «Conocimiento cruzado» |
| Empresas atendidas (N3) | «SLA mal medido», «Primera respuesta automática», «Pausa unilateral», «Resolución unilateral», «Incumplimiento borrado», «La consultora altera la impugnación» | Fechas y actor de la base, primera respuesta de una persona, pausa que dice qué pide y que el cliente reanuda, queja que no se reescribe. AISIA §4 «SLA» y siguientes |
| Empresas atendidas (N3) | «Dato fuera de México»; «Dato que vive de más o que vuelve»; «Restauración que toca a los demás» | Se dice, y el modo despacho lo evita (D10, D12); vencimiento por contrato y lista de bajas (D8); restauración por tenant. AISIA §4 «Dónde viven los datos», «Retención y salida» y «Restauración» |
| Empresas atendidas (N3) | «FODA o accionable que afirma de más», «Riesgo de baja como etiqueta», «Opacidad», «El laboratorio lee lo que no necesita», «Reidentificación por grupo chico» | Cada punto cita su dato y su confianza; el N3 no ve su riesgo de baja; D14 deja al laboratorio lo mínimo y grupos de 3 o más. AISIA §4 |
| Empresas atendidas (N3) | «Solución equivocada aprobada» y «Fatiga del aprobador» | D6: el producto solo aplica al simulador; supervisor distinto y huella de lo aprobado. La fatiga queda como brecha. AISIA §4 |
| Consultoras (N2) | «Proyección tomada por promesa»; «Corte por presupuesto» | La pantalla dice que no es promesa; P1 y P2 nunca se cortan. AISIA §4 «FODA, accionables y proyecciones» y «Corte por presupuesto» |
| Consultores | «Consultor juzgado por una métrica» | Seudónimo y cada consultor ve solo sus horas. AISIA §4 «Consultores» |
| Clientes de quien cuenta un caso en la mesa | «Lo que escribe el experto, en un tercero» (Cloudflare) | El filtro antes de llegar y antes de guardar, la identidad por lista, el vencimiento; un dato sin forma pasa y queda declarado. AISIA §4 «La mesa del experto alojada» (revisión 11) |
| Clientes de un invitado de la vitrina | «Dato real en la sección en vivo» | Solo invitados, aviso permanente, sin adjuntos, el filtro dos veces y estado en memoria. AISIA §4 «La vitrina en vivo» (revisión 10) |

**Límite.** El dato personal de los empleados y de las contrapartes, lo crudo en un proveedor de modelo, el SLA entre
la consultora y su cliente y la aplicación de una solución en un SAP real son daños sobre quien no firmó: la AISIA §5
los lista como **infirmables**. Por eso no hay vía de registro de riesgo para ellos: o un control los cierra, o el
producto no los ofrece (D6, D7), y el producto **no sale del laboratorio** sin la lista de salida de la AISIA §5.

## Fuera de alcance

- Conectarse a un SAP real o aplicar en él (D6), y mandar lo crudo a un modelo externo (D7). Un LLM real.
- Operar con datos reales o con una consultora real: espera la lista de salida de la AISIA §5.
- Precios, cifras de SLA, créditos, texto legal, disponibilidad y RPO/RTO antes de GATE 3.
- Exponer la sala, el canal N1–N2, la Agent Card o `/a2a`; desplegar el producto (solo se despliegan la vitrina y la
  mesa del laboratorio sintético).
- Que el experto o un invitado suban archivos al servidor; un motor de OCR externo para cualquier documento.
- Sembrar la matriz sintética en `tools/conocimiento`, y una capa semántica alojada.
- El enjambre de Hermes de `hermes-os-a2a`: aquí hay un par ejecutor → supervisor.
- La corrida B del goal: el concepto «producto», su plantilla y `verifica:productos` (`productos/CONCEPTO.md`,
  `docs/goals/soporte-sap-informe-b.md`).
- Lo que goals y PRP posteriores añadieron a la mesa y al triage, cada uno con su revisión firmada de la AISIA: los
  candidatos de sapstack (12), BASIS desde la web (13), la capa común y su conversación (14), los adjuntos leídos en el
  navegador (15) y el triage de un dump por correo con sus capturas (PRP-016 a PRP-018, revisiones 16 a 18).

## Criterios de finalización

Retroactiva: el sistema ya existe, y esta spec queda cerrada cuando:

- `tools/soporte-sap` y `tools/sala-a2a` sigan en verde (464 y 20 pruebas, 11 de 11 sabotajes cazados, el 2026-12-25).
- La matriz entera corra en verde y su documento (`docs/goals/soporte-sap-firmas-matriz.md`) cuente las mismas filas
  que el código.
- El recorrido local y el alojado de la mesa pasen con 0 errores de consola (últimos registrados: 34 de 34 en local,
  goal de la vitrina; 29 de 29 alojado el 2026-11-15, nota de la mesa).
- Cada RF tenga su prueba nombrada en el plan o su fila en la matriz.
- `npm run validate` en verde tras el commit que la incorpore, y el laboratorio la apruebe.

## Dudas abiertas

- [NECESITA ACLARACIÓN: el goal del producto pedía que el agente corriera «contra un LLM simulado» y que quedara listo
  el arnés para medirlo con un modelo real, con resultado «no medido»; el código es determinista, sin modelo, y no
  encontré ese arnés. ¿Se da por cumplido con el agente sin modelo, o falta el arnés?]
- [NECESITA ACLARACIÓN: D2, D4, D5, D9, D11 y D15 siguen sin «Decidida» en el goal, y la AISIA §5 solo da por tomadas
  D1, D3, D6, D7, D8, D10, D12, D13 y D14. ¿Alguna se decidió fuera de esos documentos?]
- [NECESITA ACLARACIÓN: la AISIA §1 nombra a Vercel entre los terceros que ven tráfico de la vitrina, pero no está en
  la lista de terceros de `productos/soporte-sap.json` ni en el BUSINESS_LOGIC, donde sí está Cloudflare. ¿Debe
  entrar?]
- [NECESITA ACLARACIÓN: `src/features/soporte-sap/services/runtime.ts` tiene 502 líneas; las reglas de código ponen el
  tope en 500 y el goal de la mesa pedía que lo nuevo fuera en su propio módulo. ¿Se parte, o se acepta?]
- [NECESITA ACLARACIÓN: el documento de la matriz se regeneró por última vez el 2026-10-26 con 378 filas (333
  probadas, 38 brechas, 7 «depende»), y el código declara hoy 418. ¿Se corre entera (cerca de una hora) y se regenera
  antes de aprobar esta spec?]
- [NECESITA ACLARACIÓN: el experto real todavía no está invitado, y el recorrido alojado de 31 pasos con un adjunto no
  se corrió tras el despliegue del 2026-11-15. ¿RF-91 a RF-105 se dan por hechos con el laboratorio haciendo de
  experto?]
- [NECESITA ACLARACIÓN: ¿el estado del simulador se comparte entre expertos o va uno por caso? Hoy un solo contenedor
  lo comparte y la fila por caso solo basta con una instancia.]
- [NECESITA ACLARACIÓN: ¿las extensiones de la mesa y del triage (revisiones 12 a 18) y el concepto «producto» llevan
  spec propia, o entran como enmienda de esta?]
