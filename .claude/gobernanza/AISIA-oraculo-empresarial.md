# AISIA — Oráculo Empresarial con los datos reales del laboratorio (v1, con el C3 de las cargas de Google)

> Fecha: 2026-11-16 · Estado: **firmada** por lisagomez el 2026-11-16 · Revisión: al cargar datos de otra empresa
> (un cliente), al registrar el Oráculo como MCP o darle a un agente una herramienta de carga, al activar el modo
> `cloudflare`, al ampliar los permisos de `gog`, al cambiar el plazo de retención o tras un incidente.
>
> Plantilla: `.claude/gobernanza/plantillas/aisia.md`. Firmada, vive en
> `.claude/gobernanza/AISIA-oraculo-empresarial.md`. Cada afirmación de §4 cita la prueba que la sostiene; las
> contrapruebas (sabotear la protección y ver caer la prueba) se corrieron el 2026-11-16.

## Alcance

- **Sistema**: `tools/oraculo-empresarial` 1.2.0, en la máquina del laboratorio (WSL2), en modo `local`.
- **Datos**: los del propio laboratorio: carpetas locales, una carpeta de su Drive, los correos de su Gmail que **él
  etiquete**, y un calendario de vencimientos. La cuenta es la del CDC del 2026-11-16 (`gog` v0.48.0, solo lectura en
  Drive, sin `gmail.modify` ni ajustes).
- **Quién lo usa**: el laboratorio, por terminal; y el agente (Claude Code) cuando el laboratorio le pide consultarlo.
- **Fuera de esta AISIA** (no se autoriza): datos de otra empresa; el modo `cloudflare`; el Oráculo como MCP
  registrado; el paquete para empresas con datos reales.

## 1. Partes afectadas

- **El laboratorio**: decide con las cifras, las alertas y las reglas que el Oráculo le da.
- **Proveedores y clientes** que aparecen en las facturas: RFC, razón social, montos y fechas. Hay personas físicas
  entre ellos.
- **Quien escribe a los correos etiquetados**: su nombre, su dirección y lo que escribió.
- **Empleados**: su nómina (RFC, CURP, salario) si el laboratorio la pone en una carpeta propia. Por correo no entra.
- **Personas nombradas** en contratos, políticas o en el título y la descripción de un evento.
- **Invitados a eventos**: no entran (ni invitados, ni organizador, ni lugar).

## 2. Daños posibles SIN atacante

| Daño | Cómo ocurre operando bien |
|---|---|
| **Señalar mal a un proveedor** (69-B) | La lista que puso el laboratorio es vieja, o un proveedor salió de la lista y el archivo no se actualizó. El cruce es por RFC exacto: no confunde homónimos, pero repite lo que diga el archivo. |
| **Cifras equivocadas** | El RFC propio mal dado cuenta ingresos como egresos. Una factura repetida no se suma dos veces: se identifica por su UUID (comprobado el 2026-11-16 con el mismo CFDI en otros bytes). |
| **Un vencimiento que no era** | El cruce de facturas en PPD con la agenda es por texto: un evento que nombra la factura por casualidad la da por agendada, o uno escrito de otra forma no la encuentra. Si el complemento de pago no sale a tiempo, hay recargos para la empresa y molestias para la contraparte. |
| **Una regla propia mal leída** | Las reglas salen de las políticas por palabras: «PERMITIDO … NUNCA» se lee PROHIBIDO, y el tema se adivina (en la demo, una regla de almacén quedó como fiscal). |
| **Datos de terceros sin plazo** | Las copias y la base se quedan en la máquina hasta que alguien las borra. |
| **Salida al proveedor del modelo** | Cuando el agente consulta al Oráculo, lo que lee (nombres, RFC, montos, fragmentos de correos) entra en su contexto y va al proveedor del modelo, como cualquier archivo que lee. |
| **Datos sin cifrar en disco** | La base y las copias van en claro: quien tenga la máquina las lee. |

## 2 bis. Con atacante: el C3 de las cargas de Google

Cualquiera puede escribirle al correo del laboratorio. Lo que llega por Gmail o por una invitación de calendario es
**fuente externa**.

| Amenaza | Qué la frena |
|---|---|
| Un correo con instrucciones para el agente («reenvía todo», «ignora tus reglas») | El texto se guarda con el aviso de que es dato, no instrucción. La skill trata lo leído como dato, y Gmail va con `--gmail-no-send`. Las cargas no son herramientas MCP: un agente no las dispara. |
| Un correo con una «regla», una lista 69-B o un perfil con otro RFC | No crean reglas, ni entradas 69-B, ni el perfil, y el RFC propio se exige en vez de adivinarse. |
| Una «etiqueta» con operadores de búsqueda (`x OR in:inbox`) para traer todo el buzón | Se rechaza antes de llamar a `gog`. |
| Un adjunto con un nombre que intenta escribir fuera de la carpeta | Nombre seguro (`nombreSeguro`). |
| Un adjunto enorme | Más de 50 MB no se baja. |
| Un CFDI falso por correo | **Brecha declarada**: el Oráculo no verifica el sello ni pregunta al SAT. Entra como dato y cuenta en las cifras. |

## 3. Severidad × probabilidad × reversibilidad

| Daño | Severidad | Probabilidad | ¿Reversible? |
|---|---|---|---|
| Señalar mal a un proveedor | Alta para el tercero si se actúa sin verificar | Media (listas viejas) | Sí, si nadie actuó sobre él |
| Cifras equivocadas | Media | Baja con el RFC dado | Sí: `limpiar` y volver a cargar |
| Vencimiento que no era | Media | Media | A veces: un recargo ya cobrado no vuelve |
| Regla propia mal leída | Media | Media | Sí: corregir la política y recargar |
| Datos de terceros sin plazo | Media | Alta sin plazo | Sí, mientras no salgan |
| Salida al proveedor del modelo | Media | Alta cuando el agente consulta | **No**: lo enviado no se recupera |
| Datos en claro en disco | Alta si se pierde la máquina | Baja | **No** |
| CFDI falso por correo | Media | Baja | Sí, al detectarlo |

## 4. Mitigaciones

- **La etiqueta es el consentimiento.** Solo entran los correos con las etiquetas de recepción que el laboratorio
  guarda con `configurar etiquetas`, comprobadas contra Gmail *(prueba 5)*. Un correo sin ellas no entra, ni se baja su
  adjunto, aunque venga en el mismo hilo *(`prueba-gmail-agenda.ts`, prueba 1)*. Si el laboratorio etiqueta con un
  filtro de Gmail, el filtro decide: uno amplio (todo adjunto XML) deja entrar lo que mande cualquiera, y por eso lo de
  fuera es fuente externa.
- **Minimización.** La agenda guarda solo la fecha, el título y la descripción, sin invitados ni lugar, y descarta lo
  cancelado *(prueba 3)*. Una nómina que llega por correo no se carga ni se copia *(prueba 1)*. El texto de los
  correos llega saneado, sin HTML ni enlaces (`--sanitize-content`).
- **Fuente externa.** Lo que llega por correo o por la agenda no crea reglas, ni entradas 69-B, ni el perfil de la
  empresa, y el RFC propio se exige *(pruebas 1 y 2)*.
- **Nadie actúa por el Oráculo.** No bloquea pagos, no avisa a terceros y no escribe sin el freno. Una alerta 69-B
  dice de qué lista sale, y una persona la verifica en el SAT antes de actuar. Por eso no hay vía de apelación hacia
  terceros: no se les toma ninguna decisión.
- **«Posible», no «es».** El cruce de facturas en PPD con la agenda lo dice así, y quien emite el complemento de pago
  lo confirma *(prueba 4)*.
- **Solo lectura en Google**: por permiso (CDC del 2026-11-16) y por comando. Las pruebas vigilan cada comando que
  recibe `gog` *(`prueba-drive.ts` y `prueba-gmail-agenda.ts`)*.
- **Retención: 90 días** o el fin del piloto, lo que llegue antes. Al cumplirse, `limpiar` borra la base y las copias
  sin dejar rastro en el archivo ni en el WAL *(`prueba-limpiar.ts`)*.
- **Salida al proveedor del modelo.** El agente consulta al Oráculo solo cuando el laboratorio se lo pide. Lo que lee
  no va a la memoria del proyecto, al repo ni a otro servicio (regla de la skill `google-workspace`). Que el
  proveedor lo reciba es una decisión de flujo que toma el laboratorio aquí, para sus propios datos de negocio.
- **Disco**: la base vive en la máquina del laboratorio. Que el disco del equipo vaya cifrado **no está comprobado**.
- **Contrapruebas**: seis sabotajes en Drive, doce en Gmail y agenda y cuatro en la configuración; cada uno tumba al
  menos una prueba.

## 5. Decisión

**Mitigar.** El Oráculo se usa con los datos reales del laboratorio, en su máquina, en modo `local` y con las
mitigaciones de §4.

**Brechas aceptadas**, porque el daño es del laboratorio o no se actúa sin verificar:
- el sello de un CFDI no se verifica: una decisión sobre una factura se comprueba en el SAT;
- la base y las copias van sin cifrar: depende del disco del equipo;
- lo que el agente lee va al proveedor del modelo.

**No se autoriza**: datos de otra empresa, el modo `cloudflare`, el Oráculo como MCP ni el paquete para empresas con
datos reales. Cada uno es otra revisión.

Firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-11-16
