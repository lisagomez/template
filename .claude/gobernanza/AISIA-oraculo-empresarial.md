# AISIA — Oráculo Empresarial con los datos reales del laboratorio (v2, con las acciones por etiqueta y su C3)

> Fecha: 2026-11-16 · Estado: **firmada** por lisagomez el 2026-11-16 · Revisión: al cargar datos de otra empresa en
> la base, al registrar el Oráculo como MCP o darle a un agente una herramienta de carga o `atender`, al activar el
> modo `cloudflare`, al ampliar los permisos de `gog`, al añadir una acción al catálogo, al cambiar el plazo de
> retención, al usar un reporte fuera del laboratorio o tras un incidente.
>
> Plantilla: `.claude/gobernanza/plantillas/aisia.md`. Firmada, vive en
> `.claude/gobernanza/AISIA-oraculo-empresarial.md` y sustituye a la v1 (firmada el 2026-11-16), que queda en git. Cada
> afirmación de §4 cita la prueba que la sostiene; las contrapruebas (sabotear la protección y ver caer la prueba) se
> corrieron el 2026-11-16 y su tabla está en el PRP-016.
>
> **v2** (PRP-016): se cumple el disparador de la v1 «al cargar datos de otra empresa». Una etiqueta de Gmail puede
> tener una **acción** de un catálogo cerrado, y la primera es `triage-sap`: el laboratorio etiqueta DUMP el correo de un
> cliente que trae un dump de su SAP, corre `atender` y obtiene en su máquina un reporte con la huella técnica del
> correo y lo que dice el triage de Soporte SAP. Ese correo es de **otra empresa**: por eso esta revisión. Va con la
> revisión 16 de la AISIA de Soporte SAP (`docs/goals/soporte-sap-AISIA-revision-16-correo.md`), que firma el filtro y
> el triage. Cambian el alcance, la §1, la §2, el C3, la §3, la §4 y la §5.

## Alcance

- **Sistema**: `tools/oraculo-empresarial` 1.3.0, en la máquina del laboratorio (WSL2), en modo `local`, con
  `ss-triage` de `tools/soporte-sap` del mismo repo.
- **Datos**:
  - los del propio laboratorio: carpetas locales, una carpeta de su Drive, los correos de su Gmail que **él etiquete**
    con una etiqueta de recepción, y un calendario de vencimientos;
  - **nuevo**: los correos que el laboratorio etiquete con una etiqueta con acción (DUMP). Son correos de sus clientes
    con un dump del SAP del cliente. **No entran en la base**: de cada uno queda solo un reporte local con su huella
    técnica.
  - La cuenta es la del CDC del 2026-11-16 (`gog` v0.48.0, solo lectura, sin `gmail.modify` ni ajustes).
- **Quién lo usa**: el laboratorio, por terminal; y el agente (Claude Code) cuando el laboratorio le pide consultarlo o
  correr `atender`. Del correo de un cliente, el agente solo ve el resumen de `atender`, con los nombres del cliente
  enmascarados; el reporte entero lo lee el laboratorio en su terminal (**C1 reducido**, ver §5).
- **Fuera de esta AISIA** (no se autoriza): cargar en la base datos de otra empresa; el modo `cloudflare`; el Oráculo
  como MCP registrado; `atender` como herramienta MCP, en una skill o con un cron; otra acción en el catálogo; mandar un
  reporte a un cliente o a cualquier servicio; el paquete para empresas con datos reales.

## 1. Partes afectadas

- **El laboratorio**: decide con las cifras, las alertas, las reglas y los reportes que el Oráculo le da.
- **Proveedores y clientes** que aparecen en las facturas: RFC, razón social, montos y fechas. Hay personas físicas
  entre ellos.
- **Quien escribe a los correos etiquetados**: su nombre, su dirección y lo que escribió. Con una acción, **nada de eso
  sale** del proceso que lee el correo.
- **Las empresas cuyos dumps llegan al buzón** (nuevo): su desarrollo propio (los nombres de sus objetos Z) queda en un
  reporte local.
- **Las personas dentro de un dump** (nuevo): el usuario de SAP, los valores de las variables, a veces importes o
  números de cliente o proveedor. **No salen** del proceso que lee el correo.
- **Empleados**: su nómina (RFC, CURP, salario) si el laboratorio la pone en una carpeta propia. Por correo no entra.
- **Personas nombradas** en contratos, políticas o en el título y la descripción de un evento.
- **Invitados a eventos**: no entran (ni invitados, ni organizador, ni lugar).
- **El proveedor del modelo**: recibe lo que el agente lee; de un correo de un cliente, solo el resumen de `atender`,
  con los nombres del cliente enmascarados (C1 reducido).

## 2. Daños posibles SIN atacante

| Daño | Cómo ocurre operando bien |
|---|---|
| **Señalar mal a un proveedor** (69-B) | La lista que puso el laboratorio es vieja, o un proveedor salió de la lista y el archivo no se actualizó. El cruce es por RFC exacto: no confunde homónimos, pero repite lo que diga el archivo. |
| **Cifras equivocadas** | El RFC propio mal dado cuenta ingresos como egresos. Una factura repetida no se suma dos veces: se identifica por su UUID (comprobado el 2026-11-16 con el mismo CFDI en otros bytes). |
| **Un vencimiento que no era** | El cruce de facturas en PPD con la agenda es por texto: un evento que nombra la factura por casualidad la da por agendada, o uno escrito de otra forma no la encuentra. Si el complemento de pago no sale a tiempo, hay recargos para la empresa y molestias para la contraparte. |
| **Una regla propia mal leída** | Las reglas salen de las políticas por palabras: «PERMITIDO … NUNCA» se lee PROHIBIDO, y el tema se adivina (en la demo, una regla de almacén quedó como fiscal). |
| **Tomar un caso de prueba por una solución** (nuevo) | La matriz del triage es la sintética del laboratorio y reconoce dumps reales (medido: `SS-SD-RANGO`). Un caso en el reporte se puede leer como la solución del dump del cliente. |
| **Prioridad falsa** (nuevo) | De la huella sola, la prioridad sale siempre P4 (medido), aunque sea una nómina detenida: la urgencia y el impacto los declara el cliente con palabras que no salen del correo. |
| **Sistema equivocado** (nuevo) | Una firma o un hilo dicen «migración de ECC a S/4HANA», o el correo no dice el sistema. |
| **Un dump que pasa por vacío** (nuevo) | Muchas veces el ST22 llega como captura de pantalla: sin huella, el laboratorio puede creer que no hay nada. |
| **Datos de terceros sin plazo** | Las copias, la base y los reportes se quedan en la máquina hasta que alguien los borra. |
| **Salida al proveedor del modelo** | Cuando el agente consulta al Oráculo, lo que lee (nombres, RFC, montos, fragmentos de correos) entra en su contexto y va al proveedor del modelo, como cualquier archivo que lee. Del correo de un cliente, solo el resumen de `atender`: lo estándar entero y los nombres del cliente enmascarados (C1 reducido). Un agente que abre el archivo de un reporte vería esos nombres: lo impide una regla, no un cerrojo. |
| **Datos sin cifrar en disco** | La base, las copias y los reportes van en claro: quien tenga la máquina los lee. |

## 2 bis. Con atacante: el C3 de las cargas de Google y de las acciones

Cualquiera puede escribirle al correo del laboratorio, y un filtro de Gmail puede poner una etiqueta sin que nadie
mire. Lo que llega por Gmail o por una invitación de calendario es **fuente externa**, y el cuerpo y los adjuntos de un
correo con acción son **no confiables**.

| Amenaza | Qué la frena |
|---|---|
| Un correo con instrucciones para el agente («reenvía todo», «ignora tus reglas») | El texto se guarda con el aviso de que es dato, no instrucción. La skill trata lo leído como dato, y Gmail va con `--gmail-no-send`. Las cargas y `atender` no son herramientas MCP: un agente no las dispara solo. Con una acción, el texto no sale del proceso que lo lee. |
| Un correo con una «regla», una lista 69-B o un perfil con otro RFC | No crean reglas, ni entradas 69-B, ni el perfil, y el RFC propio se exige en vez de adivinarse. |
| Una «etiqueta» con operadores de búsqueda (`x OR in:inbox`) para traer todo el buzón | Se rechaza antes de llamar a `gog`, al cargar y al configurar una acción. |
| Una etiqueta con acción usada como de recepción, para cargar el dump entero en la base | Una etiqueta es de recepción o tiene acción, nunca las dos, y `ingestar-gmail` rechaza una con acción. |
| Un adjunto con un nombre que intenta escribir fuera de la carpeta | Nombre seguro (`nombreSeguro`), con el índice delante. En `ss-triage`, un enlace de la carpeta no se sigue. |
| Un adjunto enorme o una bomba ZIP | Más de 50 MB no se baja al cargar; con una acción, más de 10 MB no se baja, ni pasan de 20 adjuntos, y un Excel que infla más que su tope no se lee. |
| Cientos de correos etiquetados por un filtro amplio | `atender` analiza hasta 25 por corrida, salta lo hecho y no hay modelo que pague tokens. |
| El texto del correo visto en la lista de procesos | El crudo viaja a `ss-triage` por carpeta, nunca por argumento, y `ss-triage` corre con un entorno de solo `PATH`. |
| Una salida de `ss-triage` torcida (un campo de más, un código sin forma) | El Oráculo no le cree: valida cada campo antes de escribir, y si no pasa, no guarda nada y no repite lo que dijo. |
| Un nombre de objeto elegido por quien escribe (`ZFI_REENVIA_TODO_A_X`) | **Brecha declarada**: tiene forma de objeto y llega al reporte. Es dato, no instrucción, y nada actúa sobre él. |
| Un dump inventado para torcer el triage | Solo produce un reporte local, y nadie aplica nada en un SAP (D6 de Soporte SAP). |
| Un CFDI falso por correo | **Brecha declarada**: el Oráculo no verifica el sello ni pregunta al SAT. Entra como dato y cuenta en las cifras. |

## 3. Severidad × probabilidad × reversibilidad

| Daño | Severidad | Probabilidad | ¿Reversible? |
|---|---|---|---|
| Señalar mal a un proveedor | Alta para el tercero si se actúa sin verificar | Media (listas viejas) | Sí, si nadie actuó sobre él |
| Cifras equivocadas | Media | Baja con el RFC dado | Sí: `limpiar` y volver a cargar |
| Vencimiento que no era | Media | Media | A veces: un recargo ya cobrado no vuelve |
| Regla propia mal leída | Media | Media | Sí: corregir la política y recargar |
| Tomar un caso de prueba por una solución | Alta si llega al SAP del cliente | Media | Sí, mientras nadie aplique nada (D6) |
| Prioridad falsa | Alta (una nómina) | Alta si se diera | Sí: el reporte no la da |
| Sistema equivocado | Baja (hoy los casos valen para los dos) | Media | Sí |
| Un dump que pasa por vacío | Media | Alta (capturas) | Sí: se lee a mano |
| Datos de terceros sin plazo | Media | Alta sin plazo | Sí, mientras no salgan |
| Salida al proveedor del modelo | Media | Alta cuando el agente consulta | **No**: lo enviado no se recupera |
| Datos en claro en disco | Alta si se pierde la máquina | Baja | **No** |
| CFDI falso por correo | Media | Baja | Sí, al detectarlo |

## 4. Mitigaciones

Las pruebas viven en `tools/oraculo-empresarial/pruebas/` y, las del filtro y el triage, en
`tools/soporte-sap/pruebas/`.

- **La etiqueta es el consentimiento.** Solo entran los correos con las etiquetas de recepción que el laboratorio
  guarda con `configurar etiquetas`, comprobadas contra Gmail *(`prueba-gmail-agenda.ts`, prueba 5)*. Un correo sin
  ellas no entra, ni se baja su adjunto, aunque venga en el mismo hilo *(prueba 1)*. Con una acción, igual: un mensaje
  sin la etiqueta en un hilo etiquetado no se analiza ni se baja su adjunto *(`prueba-acciones.ts`: «atender: un
  reporte por correo etiquetado con solo su huella…»)*. Si el laboratorio etiqueta con un filtro de Gmail, el filtro
  decide: uno amplio deja entrar lo que mande cualquiera, y por eso lo de fuera es fuente externa.
- **Una etiqueta tiene acción o es de recepción, nunca las dos.** `configurar accion` solo guarda una acción del
  catálogo, con una etiqueta que existe y sin operadores, y lo rechaza en las dos direcciones; `ingestar-gmail` no carga
  una etiqueta con acción *(`prueba-acciones.ts`: «configurar accion: …» y «una etiqueta es de recepción o tiene
  acción…»)*.
- **Del correo de un dump solo sale su huella** (`atender`). `ss-triage --correo` lee el cuerpo y los adjuntos con el
  filtro de la revisión 15 de Soporte SAP (una lista de lo que sí entra, con forma de código SAP) y vuelve a comprobar
  cada código con su forma y con el anonimizador. El Oráculo valida su salida campo por campo antes de escribir. Ni el
  asunto, ni el remitente, ni el cuerpo, ni el nombre o las celdas de un adjunto salen por pantalla, al reporte ni a la
  base: la prueba siembra un nombre, un correo, un RFC, una CURP, un usuario de SAP, una razón social, una sociedad, un
  número de documento y valores de un dump, y no aparece ninguno *(`prueba-acciones.ts`: «atender: un reporte por
  correo…» y «atender no se fía de ss-triage…»; `tools/soporte-sap/pruebas/correo.ts`: «del correo solo sale la
  huella…» y «la segunda comprobación…»)*.
- **El correo con acción no entra en la base**: `preguntar` y `buscar` no lo ven *(«atender: un reporte por
  correo…»)*.
- **El crudo no se ve fuera del proceso.** Viaja a `ss-triage` por una carpeta temporal propia (700), nunca por
  argumento; `ss-triage` no hereda el entorno; la carpeta se borra aunque algo falle, y un error no repite lo que dijo
  `ss-triage` *(«atender: el crudo viaja por carpeta…» y «atender: si ss-triage falla o dice de más…»)*.
- **Ni prioridad, ni caso de prueba por solución, ni sistema adivinado.** El reporte dice «no evaluada» y marca el piso
  de nómina si la huella es de HCM; lleva siempre tres avisos (matriz sintética con fuentes `.invalid`, `ss-triage` no
  medido, D6), no lleva los pasos ni los parámetros de la solución, y corre en el sistema que nombra el correo, en los
  dos si nombra los dos o ninguno, con su motivo *(`correo.ts`: «el triage lee la huella como documento…» y «el
  sistema: …»)*.
- **Lo que no se lee se dice.** Una imagen, un HTML, un `.xls`, un PDF escaneado, un archivo vacío o de más de 10 MB van
  al reporte con su tipo y su motivo, y una huella vacía es «nada técnico legible», nunca «sin solución» *(`correo.ts`:
  «lo que no se lee se dice…»; `prueba-acciones.ts`: «atender: un reporte por correo…», con el video que no se baja)*.
- **Minimización.** La agenda guarda solo la fecha, el título y la descripción, sin invitados ni lugar, y descarta lo
  cancelado *(`prueba-gmail-agenda.ts`, prueba 3)*. Una nómina que llega por correo de recepción no se carga ni se copia
  *(prueba 1)*. El texto de los correos llega saneado, sin HTML ni enlaces (`--sanitize-content`).
- **Fuente externa.** Lo que llega por correo de recepción o por la agenda no crea reglas, ni entradas 69-B, ni el
  perfil de la empresa, y el RFC propio se exige *(pruebas 1 y 2)*.
- **Nadie actúa por el Oráculo.** No bloquea pagos, no avisa a terceros, no escribe sin el freno y no aplica nada en un
  SAP. Una alerta 69-B dice de qué lista sale, y una persona la verifica en el SAT antes de actuar. Un reporte de
  `atender` es análisis interno del laboratorio: si llega a un cliente, eso ya es producción y pide el grado de
  `ss-triage` y un CDC. Por eso no hay vía de apelación hacia terceros: no se les toma ninguna decisión.
- **«Posible», no «es».** El cruce de facturas en PPD con la agenda lo dice así, y quien emite el complemento de pago
  lo confirma *(`prueba-gmail-agenda.ts`, prueba 4)*.
- **Solo lectura en Google**: por permiso (CDC del 2026-11-16) y por comando. Las pruebas vigilan cada comando que
  recibe `gog`, siempre con `--gmail-no-send` *(`prueba-drive.ts`, `prueba-gmail-agenda.ts` y «atender: un reporte por
  correo…»)*.
- **A pedido y con tope.** `atender` corre cuando el laboratorio lo pide, analiza hasta 25 correos por corrida y salta
  los que ya tienen reporte *(«atender: la segunda corrida no vuelve a analizar…» y «atender: el crudo viaja por
  carpeta… y hay un tope por corrida»)*.
- **Retención: 90 días** o el fin del piloto, lo que llegue antes. Al cumplirse, `limpiar` borra la base y las copias
  sin dejar rastro en el archivo ni en el WAL *(`prueba-limpiar.ts`)*. Los reportes de `atender` van en modo 600, duran
  90 días (`atender` borra los vencidos al empezar), un correo de más de 90 días no se analiza y `limpiar` los borra
  todos *(«atender: la segunda corrida…»)*. Un correo en plazo cuyo reporte venció se vuelve a analizar mientras siga
  etiquetado: quitarle la etiqueta es lo que lo cierra. Los reportes **no se respaldan**.
- **Salida al proveedor del modelo.** El agente consulta al Oráculo o corre `atender` solo cuando el laboratorio se lo
  pide. Lo que lee no va a la memoria del proyecto, al repo ni a otro servicio (regla de la skill `google-workspace`).
  De `atender` lee solo el resumen, que enmascara los nombres del cliente (`ZSD01` → `Z…`, `YMM 042` → `Y… 042`,
  `/ACME/CARGA` → `/…/…`) y deja entero lo estándar; el reporte entero solo lo enseña `reporte <id>` con la salida en
  una terminal, no redirigida como la corre un agente *(`prueba-acciones.ts`: «C1 reducido: el resumen de atender
  enmascara…», con ocho sabotajes que la tumban)*. **Brecha**: un agente que abre el archivo del reporte, o que finge
  una terminal, ve los nombres; lo frena la regla de no abrir reportes (§5), no el código.
- **Disco**: la base y los reportes viven en la máquina del laboratorio. Que el disco del equipo vaya cifrado **no está
  comprobado**.
- **Contrapruebas**: seis sabotajes en Drive, doce en Gmail y agenda y cuatro en la configuración (v1); con la v2,
  veintiún sabotajes en las acciones y `atender`, ocho en C1 reducido y catorce en el filtro y el triage de Soporte
  SAP. Cada uno tumba al menos una prueba (tabla en el PRP-016).

## 5. Decisión

**Mitigar.** El Oráculo se usa con los datos reales del laboratorio, en su máquina, en modo `local` y con las
mitigaciones de §4. Con la v2, `atender` puede correr sobre los correos de sus clientes que el laboratorio etiquete con
una etiqueta con acción, y de ellos solo queda la huella técnica en un reporte local de 90 días.

**C1 reducido: el agente ve el resumen, no el reporte.** El PRP-016 aprobó C1 (el agente lee el resumen y los
reportes). Al redactar esta revisión salió que choca con la AISIA de Soporte SAP: D7 deja ir a un modelo externo lo
anonimizado o generalizado solo con el anonimizador medido (D9) y un contrato sin conservación ni entrenamiento, que hoy
no se cumplen, y el secreto del N3 y el dato de sus empleados están entre los riesgos que **ninguna firma autoriza**,
porque el daño cae sobre el cliente, que no firma. La huella no lleva datos personales por construcción, pero sí los
nombres de los desarrollos del cliente, y uno puede llevar el de una persona (`ZFI_JUAN_PEREZ` pasa los filtros). Por
eso C1 no se firma: se rediseña. Del correo de un cliente, el agente solo ve el resumen de `atender`, con los nombres
del cliente enmascarados y lo estándar entero (el error de ABAP, el módulo, la transacción estándar, el sistema, el caso
sintético). El reporte entero lo lee el laboratorio con `reporte <id>` en una terminal propia, y el agente **no abre
los archivos de `reportes/`** ni corre `reporte`. Esa regla la dice el propio resumen en cada corrida (`aviso`), el
README y la línea del Oráculo en el índice de la memoria del proyecto, que carga en cada sesión; volverla cerrojo (una
regla de permisos del arnés) es un CDC aparte.

**Brechas aceptadas**, porque el daño es del laboratorio o no se actúa sin verificar:
- el sello de un CFDI no se verifica: una decisión sobre una factura se comprueba en el SAT;
- la base, las copias y los reportes van sin cifrar: depende del disco del equipo;
- lo que el agente lee va al proveedor del modelo (de un correo de un cliente, solo el resumen enmascarado);
- un agente que abre un reporte, o finge una terminal, ve los nombres del cliente: lo frena una regla, no el código;
- un nombre Z del cliente, o uno elegido por quien escribe, llega al reporte: es dato y nada actúa sobre él;
- un error de ABAP real que no está en la lista cerrada de Soporte SAP no sale en la huella.

**No se autoriza**: cargar en la base datos de otra empresa, el modo `cloudflare`, el Oráculo o `atender` como MCP o en
una skill, un cron, otra acción en el catálogo, mandar un reporte a un cliente o a otro servicio, ni el paquete para
empresas con datos reales. Cada uno es otra revisión.

Firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-11-16
