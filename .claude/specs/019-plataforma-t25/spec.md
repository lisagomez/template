# Spec 019 — Plataforma de producción de Turno 25: llevar un producto a clientes B2B y actualizarlo sin romperles sus cifras

> **Estado: en construcción (2026-12-25).** Lo que la spec registró al nacer (RF-1 a RF-56) está construido y en
> `main`: lo construyó el goal `docs/goals/plataforma-t25.md` (#350 y #352), del que esta spec es retroactiva. El borde
> en una cuenta real (RF-48 enmendado y RF-57 a RF-59) es la fase 14 del PRP-020 (#383); RF-49 no se validó en esa
> cuenta. De las enmiendas, el #443 (2026-12-14) trajo dos cosas:
> - el índice de aplicaciones: RF-60 y RF-62 a RF-66, con RF-67 solo como lectura de lo encendido y RF-68 con la
>   columna sin cablear;
> - los workspaces en el plano de control, con el alta por contexto: RF-106, RF-108 a RF-111 y RF-113 a RF-116, con
>   RF-107 a medias y RF-121 en lo que se guarda.
>
> El #445 (0.8.0) proyecta esos workspaces a la D1 de cada tenant. El análisis de anuncios (RF-97 a RF-105) y su versión
> por workspace (RF-117, RF-118 y RF-123 a RF-132) están construidos en Growth NOVA, fuera de `tools/plataforma` (TAR-29
> y TAR-39 a TAR-41). En la plataforma faltan los ajustes (RF-61 y RF-69 a RF-96), RF-112, RF-117 a RF-120, RF-122,
> RF-124 a RF-128 (cerrar hoy solo marca el estado) y RF-133 a RF-144. La suite de `tools/plataforma` da 221 de 221 en
> verde el 2026-12-25 (`npm run prueba`, 0.8.0). El goal `docs/goals/plataforma-entregable.md` terminó su goal 1, un
> prototipo que no toca el código del producto, el 2026-12-15 en la rama `plataforma/entregable` (`c92c38c7`). Esa rama
> no tiene push ni PR, el `validate` de su último commit no está confirmado (memoria `plataforma-t25.md`) y el goal 2
> no ha arrancado.
>
> **Aprobada por el laboratorio el 2026-11-23** (redactada el 2026-11-22; entonces ese era su estado), con el número
> 018. El 2026-11-24 el laboratorio la renumeró a **019**: el 018 se lo queda `018-motores-de-video`, que `main` cita desde el 19/11. El
> contenido no cambió. El CÓMO de lo que queda está en `.claude/PRPs/PRP-020-plataforma-t25.md`.
> Es una spec **retroactiva**: registra el QUÉ de lo que ya construyó el goal `docs/goals/plataforma-t25.md`
> (2026-11-21/22) y entró a `main` en el #350, con el arreglo de orden de construcción del #352. La fuente del QUÉ es
> la propuesta del laboratorio
> (`docs/goals/plataforma-t25-propuesta.md`, copia de `t25_producto.md` del 2026-11-19/20); la evidencia de cada
> requisito está en `docs/goals/plataforma-t25-reporte.md` y en la evidencia de la herramienta. Todo con tenants
> sintéticos derivados de Golfo Norte (ficticia): ningún dato describe a una persona o negocio real.
>
> **Enmienda del 2026-11-28, el borde en una cuenta de Cloudflare (RF-48 y RF-57 a RF-59): aprobada por el
> laboratorio el mismo día.** Sale de la fase 14 del PRP-020: la cuenta real se midió ese día
> (`tools/plataforma/evidencia/borde-cuenta-real.md`) y el laboratorio decidió el alcance: Cloudflare, solo con
> sintéticos (`.claude/gobernanza/AISIA-borde-cloudflare.md`, con el C3 del borde). RF-48 se **enmienda** en vez de
> añadir otro que lo contradiga; antes decía: *«DONDE el producto corre en el borde emulado, EL SISTEMA le dará una
> base por tenant accedida por binding»*. La duda de residencia queda resuelta: lo que no puede salir de México va en
> el modo en su red. Lo ya aprobado no cambia.
>
> **Enmienda del 2026-12-04, el índice de aplicaciones por tenant, sus ajustes y el análisis de anuncios (RF-60 a
> RF-105): aprobada por el laboratorio el mismo día**, tal como se propuso y con sus cinco dudas abiertas. Construirla
> en la plataforma es la fase 17 del PRP-020, que entonces seguía bloqueada por lo que esas dudas y sus firmas deciden.
> El índice se construyó como fase 17 el 2026-12-13 y entró a `main` por el #443; los ajustes siguen sin construir.
> Registra el QUÉ de un prototipo: la pestaña Ajustes del tablero bayesiano de anuncios
> (un artefacto privado del laboratorio, con datos sintéticos) y el análisis de anuncios de Growth NOVA (componentes
> en `main` por el #405; la prueba A/B y la conciliación de ventas, entonces en ramas sin merge, entraron a `main` el
> 2026-12-04 por el #406 y el #409). El índice sale de una
> pregunta del laboratorio el mismo día: cada cliente recibe aplicaciones con su propia configuración y alcance, y no
> debe mezclarse con lo que recibe otro. No cambia ningún requisito aprobado antes: lo que chocaría con RF-33 queda
> como duda abierta.

> **Enmienda del 2026-12-05, B2B2C con workspaces y glosario de la entrega (RF-106 a RF-132): aprobada por el
> laboratorio el mismo día**, con sus tres dudas abiertas. Al aprobarla pidió agregar el glosario de términos de Meta
> alineado con la medición (RF-129 a RF-132), que confirma al revisar el PR. Sale de una pregunta
> del laboratorio ese día, si la herramienta está lista para que una agencia mantenga B2B2C con workspaces, y de su
> entrevista de seis preguntas. La agencia es el tenant, y cada cliente suyo es un workspace dentro de él. Solo entra
> la agencia, los clientes nunca se cruzan, paga la agencia, el consumidor final no usa nada y el workspace de quien
> se va se borra con constancia. No cambia ningún requisito aprobado: lleva RF-4, RF-5, RF-8 y RF-60 a RF-67 al nivel
> del workspace. El PRP-024 (entonces pendiente) ya guarda el análisis de anuncios con los dos niveles. Sus siete fases
> entraron a `main` del #414 al #419, el 2026-12-05 y el 2026-12-06 (TAR-39 y TAR-40).

> **Las cinco dudas de la enmienda del 2026-12-04, decididas por el laboratorio el 2026-12-14 (RF-133 a RF-144).**
> RF-33 se **enmienda** en su sitio, como RF-48, en vez de añadir otro que lo contradiga; antes decía: *«SI el gasto
> de LLM de un tenant llega al 100 % de su presupuesto, ENTONCES EL SISTEMA no hará la llamada al modelo
> (fail-closed)»*. Ahora el admin elige entre pausar y solo avisar al 100 %, y el corte queda en el tope de su plan,
> que corta siempre. En el laboratorio el tope es el 100 %, así que lo construido sigue cumpliendo. El registro de
> infraestructura lo ven solo los admins y el auditor. El modo agente toma su lista de cambios del contrato de cada
> aplicación, y sin lista se comporta como mixto. Para el cobro cuenta el análisis entregado completo, y Turno 25
> factura al tenant. Un presupuesto que cambia a mitad de mes se mide contra el nuevo. Quedan dos dudas más chicas,
> para el primer cliente: el tope de cada plan y el proveedor de pagos.

## Contexto y objetivo

Turno 25 tiene productos que funcionan en el laboratorio (el Estudio de dashboards, el Oráculo empresarial), pero no
tiene el camino por el que un producto llega a un cliente B2B y se mantiene vivo ahí: cada cliente tendría su copia, sus
roles inventados, actualizaciones a mano que pueden cambiarle una cifra sin que nadie lo note, y ningún rastro de qué se
arregló dónde. La plataforma es ese camino, común a todos los productos: un contrato único por producto del que salen
todas sus superficies, tenants y roles comunes, releases firmados que el cliente puede verificar, un agente que prueba
cada actualización **en sombra contra las cifras del propio cliente** antes de que su admin la apruebe y la revierte sola
si quema su SLO, observabilidad que no filtra contenido, y un grafo que aprende de cada arreglo aplicado.

El objetivo es que **ninguna actualización llegue a un cliente sin su prueba y sin su aprobación**, que ningún tenant
vea nada de otro, y que todo lo que toca a terceros (publicar, exponer, datos reales, firmas) quede listo para decidir,
no decidido.

> **El entregable de cada cliente (2026-12-15).** El goal `docs/goals/plataforma-entregable.md` quiere que la
> plataforma sea la herramienta con la que una agencia le entrega a cada cliente su trabajo: en cada workspace, un
> agente que conversa, analiza con el Oráculo y el Estudio y propone, y un entregable con la marca de la agencia que
> sale solo cuando una persona lo aprueba. Lo hace dentro de RF-106 a RF-144, sin requisitos nuevos, porque el
> laboratorio decidió ese día que esta spec no se toca. Su goal 1 es un prototipo en una rama sin PR. Lo que el
> prototipo propone fuera de estos requisitos está en «Dudas abiertas».

## Usuarios / actores

- **Admin de organización** del cliente: SSO, usuarios, facturación; **aprueba cada release** sobre su informe.
- **Admin de datos**: conecta fuentes, aprueba métricas del modelo semántico, define filtros de fila.
- **Analista / editor**: edita tableros y propone métricas.
- **Dirección / consulta**: pide vistas y lee hallazgos.
- **Aprobador**: lo irreversible (publicar, aplicar una solución, mover o dar de baja un tenant).
- **Auditor**: solo lectura de bitácora y trazas.
- **Agente no humano** del cliente o de un partner: opera con una credencial por tenant, con alcance y revocable.
- **Soporte de Turno 25**: acceso de emergencia (break-glass) con caducidad y registro.
- **El laboratorio**: construye y firma releases, firma CDC, AISIA y reglas, y decide lo abierto.
- **El agente de sync** de cada tenant: verifica, prueba, espera la aprobación, aplica, vigila y revierte.
- (Enmienda del 2026-12-05) **Agencia que revende**: un tenant que atiende a sus clientes con su marca, cada uno en su
  workspace. Su admin de organización asigna a su personal.
- (Enmienda del 2026-12-05) **Persona de la agencia**: entra solo a los workspaces que tiene asignados.
- (Enmienda del 2026-12-05) **Cliente de la agencia**: no entra a la plataforma; recibe sus paquetes por la agencia.
- (Enmienda del 2026-12-05) **Consumidor final** del cliente: no usa el producto.

## Historias de usuario

- H1: Como laboratorio quiero describir una vez las herramientas de un producto para que el CLI, el MCP y la Agent Card
  no puedan divergir.
- H2: Como admin de organización quiero leer qué cambia en mis cifras antes de aprobar una actualización para no
  descubrirlo en una junta.
- H3: Como admin de organización quiero que una actualización que degrada el servicio se revierta sola para no depender
  de que alguien la vea a tiempo.
- H4: Como cliente con datos sensibles quiero que el producto corra en mi red y que nada salga de ella salvo un reporte
  sin cifras.
- H5: Como usuario de una pool quiero entrar con el SSO de mi empresa y ver solo lo que mi rol permite, y nunca nada de
  otro tenant.
- H6: Como agente partner quiero encargar por A2A la aplicación de un arreglo, sabiendo que una persona lo aprueba.
- H7: Como laboratorio quiero ver una petición de punta a punta en una traza sin que la traza lleve texto de negocio.
- H8: Como laboratorio quiero que un error ya resuelto en otros tenants me proponga su solución por su éxito verificado.
- H9: Como plataforma quiero mover, restaurar o dar de baja un tenant como operación probada, no como favor manual.
- H10 (enmienda del 2026-12-04): Como admin de organización quiero que lo que recibe y configura mi empresa no se mezcle
  con lo que recibe otro cliente.
- H11 (enmienda del 2026-12-04): Como agencia quiero elegir por aplicación cuánto hace el agente solo, sabiendo que lo que
  mueve dinero siempre espera a una persona.
- H12 (enmienda del 2026-12-04): Como cliente quiero registrar mi infraestructura sin entregarle mis llaves a la plataforma.
- H13 (enmienda del 2026-12-04): Como dirección quiero saber si la publicidad se paga con mis ventas registradas, y no
  solo con lo que Meta se atribuye.
- H14 (enmienda del 2026-12-04): Como usuario quiero dictar y conversar con mis datos sin que mi voz salga de mi máquina.
- H15 (enmienda del 2026-12-05): Como agencia quiero atender a cada cliente en su propio workspace, con mi marca, sin
  que lo de uno se mezcle con lo de otro.
- H16 (enmienda del 2026-12-05): Como cliente de una agencia quiero que mis cifras nunca sirvan para aconsejar a otro
  cliente de la misma agencia.
- H17 (enmienda del 2026-12-05): Como cliente de una agencia quiero que, si la dejo, mis datos se borren y nadie se
  quede con ellos.

## Requisitos funcionales (criterios de aceptación en EARS)

**Contrato único**

- RF-1: EL SISTEMA derivará de un solo esquema por producto la lista de herramientas del MCP, la ayuda del CLI y las
  skills de la Agent Card.
- RF-2: SI una superficie que corre difiere de la que deriva el esquema, ENTONCES EL SISTEMA dará rojo en la prueba de
  contrato y nombrará la herramienta y el campo.
- RF-3: SI un artefacto de contrato generado se edita a mano, ENTONCES EL SISTEMA dará rojo en la verificación de
  artefactos generados.

**Tenants, roles y aislamiento**

- RF-4: EL SISTEMA registrará cada tenant con su celda y su región, y resolverá `tenant → celda → región` solo desde el
  token.
- RF-5: SI una petición trae un tenant como argumento de herramienta o en el cuerpo, ENTONCES EL SISTEMA lo ignorará y
  usará el del token.
- RF-6: EL SISTEMA ofrecerá un catálogo común de permisos al que cada producto mapea sus roles.
- RF-7: EL SISTEMA soportará los tres modos de despliegue (pool, silo y en la red del cliente) con al menos un tenant en
  cada uno.
- RF-8: SI un tenant intenta leer datos de otro por SQL, por MCP, por A2A, por la web o por el almacén del borde,
  ENTONCES EL SISTEMA devolverá cero filas ajenas.
- RF-9: CUANDO se revoca una credencial de agente, EL SISTEMA rechazará su siguiente uso.
- RF-10: SI un acceso de emergencia ya caducó, ENTONCES EL SISTEMA lo rechazará y lo registrará.

**Releases**

- RF-11: EL SISTEMA describirá cada release con las versiones exactas de cada producto, sus migraciones, la versión del
  paquete semántico, el runtime declarado, el SLO, los modelos pineados, el SBOM y la procedencia.
- RF-12: EL SISTEMA firmará cada release y cada puntero de canal con una llave cuya ancla vive fuera del repositorio.
- RF-13: SI un release viene firmado por otra llave, fue alterado después de firmarse o es más viejo que el instalado,
  ENTONCES EL SISTEMA lo rechazará antes de probarlo.
- RF-14: SI se intenta construir un release desde un árbol con cambios sin commit o con un número ya publicado,
  ENTONCES EL SISTEMA se negará a construirlo.
- RF-15: EL SISTEMA publicará los releases por canales `lab → canario → estable` y un canal LTS.

**Agente de sync y preflight**

- RF-16: MIENTRAS un tenant tenga un release nuevo en su canal, EL SISTEMA lo traerá con conexiones solo salientes.
- RF-17: CUANDO llega un release verificado, EL SISTEMA correrá en sombra, sin tocar lo que el tenant tiene en uso, las
  migraciones sobre una copia, la construcción y las pruebas de la capa de datos, la validación del modelo semántico,
  el diff semántico con los tableros que toca, las consultas doradas del tenant, el contrato de herramientas y sondas de
  conducta.
- RF-18: EL SISTEMA escribirá un informe de preflight legible con el resultado de cada paso y su veredicto.
- RF-19: SI una consulta dorada cambia sin explicación, ENTONCES EL SISTEMA bloqueará el release y lo dirá en el
  informe.
- RF-20: SI una dorada es distinta pero el redondeo la pinta igual, ENTONCES EL SISTEMA la escribirá con la precisión
  que haga visible la diferencia.
- RF-21: EL SISTEMA no aplicará ningún release sin la aprobación del admin del tenant sobre la huella de ese informe.
- RF-22: SI la huella del informe aprobado difiere de la del release que se va a aplicar, ENTONCES EL SISTEMA no
  aplicará.
- RF-23: CUANDO un release aprobado se aplica, EL SISTEMA vigilará el SLO del tenant con tráfico (error, p95 y memoria).
- RF-24: SI el SLO se quema después de aplicar, ENTONCES EL SISTEMA volverá solo a la versión anterior y lo reportará.
- RF-25: EL SISTEMA reportará al laboratorio solo estados, huellas, conteos y nombres de pasos, nunca una cifra del
  tenant.

**En la red del cliente (F1)**

- RF-26: DONDE el tenant corre en su red, EL SISTEMA le dará el producto por CLI y por MCP local, actualizado solo por
  el sync.
- RF-27: SI un proceso del tenant en su red intenta salir por otro camino que la única salida declarada, ENTONCES EL
  SISTEMA lo bloqueará.

**Pool, silo y superficies remotas (F2)**

- RF-28: CUANDO un usuario de la pool entra por SSO, EL SISTEMA le mostrará en la web solo las vistas de su rol.
- RF-29: EL SISTEMA filtrará por rol la lista de herramientas del MCP remoto.
- RF-30: SI un token trae una audiencia distinta de la del servidor, ENTONCES EL SISTEMA responderá 401.
- RF-31: EL SISTEMA aplicará cuotas por tenant y por credencial.
- RF-32: CUANDO el gasto de LLM de un tenant llega al 80 % de su presupuesto, EL SISTEMA avisará.
- RF-33: SI el gasto de LLM de un tenant llega al tope de su plan, ENTONCES EL SISTEMA no hará la llamada al modelo
  (fail-closed), aunque su admin haya elegido solo avisar.
- RF-34: DONDE el tenant es un silo, EL SISTEMA lo actualizará por su propio anillo.

**A2A y aprobación humana (F3)**

- RF-35: EL SISTEMA publicará una Agent Card firmada que el cliente puede verificar.
- RF-36: CUANDO una tarea A2A pide aplicar algo, EL SISTEMA la pondrá en espera de una persona y no aplicará hasta su
  aprobación sobre el sha256 del artefacto.
- RF-37: SI una tarea A2A llega sin credencial, ENTONCES EL SISTEMA responderá 401.
- RF-38: SI un tenant nombra por cualquier vía una tarea A2A de otro tenant, ENTONCES EL SISTEMA responderá como si no
  existiera.
- RF-39: SI un agente pide por A2A una herramienta que su permiso no cubre o que es destructiva, ENTONCES EL SISTEMA la
  rechazará.

**Observabilidad**

- RF-40: EL SISTEMA propagará una sola traza desde la web, por el agente, el modelo, la herramienta (también por MCP y
  por A2A) y el motor semántico, hasta el almacén.
- RF-41: EL SISTEMA no pondrá texto de negocio en ningún span.
- RF-42: CUANDO ocurre un error visible, EL SISTEMA lo mostrará como `t25-<área>-<n> · traza <id>` con su huella y su
  área de la taxonomía (datos, semántica, agente, plataforma, permisos).
- RF-43: EL SISTEMA registrará el coste de cada llamada al modelo, con `null` cuando no hay dato y nunca con cero.

**Grafo de soluciones**

- RF-44: EL SISTEMA registrará cada incidente por su huella, con su diagnóstico, su solución con versión, su aplicación
  (tenant, agente, aprobación humana) y su verificación.
- RF-45: CUANDO aparece un error nuevo, EL SISTEMA propondrá las soluciones de esa huella ordenadas por su tasa de éxito
  verificada en otros tenants, usando solo conteos.
- RF-46: CUANDO una solución está verificada en 3 o más tenants, EL SISTEMA la marcará como candidata a regla, sin
  firmar.
- RF-47: SI un eslabón de la cadena del grafo o de una bitácora se altera, ENTONCES EL SISTEMA dará rojo al verificarla.

**Borde elástico (§8)**

- RF-48: DONDE el producto corre en el borde, emulado o en una cuenta de Cloudflare del laboratorio, EL SISTEMA le
  dará una base por tenant accedida por binding.
- RF-49: EL SISTEMA dará las mismas respuestas en el borde y fuera de él desde el mismo release.

**Operación de largo plazo (§9)**

- RF-50: CUANDO se mueve un tenant de celda, EL SISTEMA lo verificará con sus consultas doradas y no borrará nunca un
  destino que ya existe.
- RF-51: CUANDO se restaura una celda desde su respaldo, EL SISTEMA la verificará con sus huellas y sus consultas
  doradas.
- RF-52: SI una celda agota su error budget, ENTONCES EL SISTEMA congelará su anillo salvo arreglos, y ningún agente
  podrá descongelarlo.
- RF-53: SI el estado firmado de una celda es más viejo que el último visto o falta, ENTONCES EL SISTEMA la tratará como
  congelada.
- RF-54: CUANDO un tenant se da de baja, EL SISTEMA entregará su exportación completa en formatos abiertos y una
  constancia de borrado.
- RF-55: EL SISTEMA calculará el costo por tenant y por celda, con `null` donde no hay dato medido.
- RF-56: EL SISTEMA generará la matriz de compatibilidad producto × protocolo MCP × protocolo A2A × modelo semántico.

**Borde en una cuenta de Cloudflare (enmienda del 2026-11-28)**

- RF-57: SI el token de la cuenta alcanza más de una cuenta, o la cuenta tiene recursos sin el prefijo de la medición,
  ENTONCES EL SISTEMA no creará nada en ella.
- RF-58: CUANDO una medición en una cuenta real termina, o se cortó y se pide limpiarla, EL SISTEMA borrará lo que
  anotó con el prefijo de la medición, y nada que no lo lleve.
- RF-59: EL SISTEMA no dejará en pantalla ni en la evidencia el token, el id de la cuenta, el subdominio ni la carpeta
  personal del laboratorio.

**Índice de aplicaciones por tenant (enmienda del 2026-12-04)**

- RF-60: EL SISTEMA llevará por tenant un índice de las aplicaciones que recibe, con la versión de cada una en el
  release firmado, sus módulos encendidos y su alcance.
- RF-61: EL SISTEMA guardará cada ajuste con su tenant y su aplicación.
- RF-62: SI una petición pide el índice o los ajustes de otro tenant, ENTONCES EL SISTEMA devolverá cero registros
  ajenos.
- RF-63: CUANDO se cambia un ajuste de una aplicación, EL SISTEMA no cambiará los de ninguna otra aplicación ni los de
  ningún otro tenant.
- RF-64: EL SISTEMA entregará el mismo release firmado a todos los tenants de un canal, y las diferencias entre ellos
  vendrán solo de su índice y sus ajustes.
- RF-65: CUANDO se pide encender un módulo que actúa sin una persona o que saca datos de la máquina de quien los
  produce, EL SISTEMA no lo activará hasta la aprobación del admin del tenant.
- RF-66: EL SISTEMA nombrará en el informe de preflight las aplicaciones y los módulos del índice que toca el release.
- RF-67: EL SISTEMA calculará el cobro de un tenant solo con lo que su índice tiene encendido.
- RF-68: CUANDO el grafo registra una solución, EL SISTEMA anotará a qué aplicación del índice pertenece.

> **El alta por contexto (2026-12-14, #443).** Estos requisitos guardan, aíslan y cobran el índice, y ninguno dice cómo
> se decide. El #443 lo deriva del contexto del cliente: `derivaIndice` (`tools/plataforma/src/alta/contexto.ts`) saca
> el set de un workspace con una razón por módulo, la entrevista la hace el skill `alta-cliente`, y lo que exige
> aprobación (RF-65) sale como propuesta, nunca encendido. Es comportamiento construido sin requisito propio: ver
> «Dudas abiertas».

**Ajustes del tenant (enmienda del 2026-12-04)**

- RF-69: EL SISTEMA dejará cambiar las conexiones de datos solo al admin de datos del tenant.
- RF-70: EL SISTEMA dejará cambiar los demás ajustes solo al admin de organización del tenant.
- RF-71: SI alguien sin ese permiso intenta guardar un ajuste, ENTONCES EL SISTEMA no lo guardará y le dirá que no se
  guardó.
- RF-72: EL SISTEMA dejará elegir el modo de operación de cada aplicación entre manual, mixto y agente.
- RF-73: MIENTRAS el modo de una aplicación sea manual, EL SISTEMA no aplicará ningún cambio hecho por un agente.
- RF-74: MIENTRAS el modo de una aplicación sea mixto, EL SISTEMA pondrá cada cambio que proponga un agente en espera
  de una persona.
- RF-75: MIENTRAS el modo de una aplicación sea agente, EL SISTEMA aplicará sin espera solo los cambios que se pueden
  deshacer y no suben el gasto.
- RF-76: MIENTRAS el modo de una aplicación sea agente, EL SISTEMA avisará de cada cambio que aplique sin espera.
- RF-77: SI un cambio publica, sube el gasto o cobra, ENTONCES EL SISTEMA lo pondrá en espera de una persona en
  cualquier modo.
- RF-78: EL SISTEMA registrará cada fuente de datos del tenant con su cuenta, su estado y si su llave ya está cargada.
- RF-79: EL SISTEMA registrará cada credencial de la infraestructura del tenant con su servicio, sus permisos, dónde
  vive, el nombre de su variable y su vencimiento.
- RF-80: EL SISTEMA no guardará en los ajustes el valor de ninguna llave, token o contraseña.
- RF-81: SI lo que se va a guardar en un ajuste tiene forma de llave, token o contraseña, ENTONCES EL SISTEMA lo
  rechazará y dirá dónde se carga la llave.
- RF-82: CUANDO a una credencial registrada le quedan 30 días o menos para vencer, EL SISTEMA la marcará.
- RF-83: SI una credencial registrada ya venció, ENTONCES EL SISTEMA la marcará como vencida.
- RF-84: EL SISTEMA estimará el cargo del mes como la cuota del plan más los análisis que pasen de los incluidos, al
  precio por análisis adicional.
- RF-85: CUANDO el admin guarda un presupuesto mensual, EL SISTEMA mostrará el porcentaje usado y el primer día en que
  el gasto cruzó el aviso.
- RF-86: CUANDO el gasto del mes llega al presupuesto guardado, EL SISTEMA mostrará el día en que llegó.
- RF-87: EL SISTEMA mostrará cuántas llamadas del mes no trajeron dato de uso.
- RF-88: DONDE el dictado está encendido, EL SISTEMA aceptará voz en lugar de texto en los campos y en la
  conversación.
- RF-89: EL SISTEMA enviará al modelo de lenguaje solo texto, nunca audio.
- RF-90: MIENTRAS no conste la evaluación de impacto firmada, EL SISTEMA procesará el audio en la máquina de quien
  habla.
- RF-91: MIENTRAS no conste la evaluación de impacto firmada, EL SISTEMA no guardará el audio.
- RF-92: CUANDO una orden dicha o escrita en la conversación cambia algo, EL SISTEMA la tratará como una propuesta
  sujeta al modo de operación.
- RF-93: CUANDO alguien pregunta en la conversación, EL SISTEMA responderá solo con los datos de su tenant.
- RF-94: SI los datos del tenant no alcanzan para responder, ENTONCES EL SISTEMA dirá qué dato falta en lugar de
  inventarlo.
- RF-95: DONDE la conversación es por voz, EL SISTEMA enviará el turno cuando la persona deje de hablar.
- RF-96: DONDE la conversación es por voz, EL SISTEMA leerá la respuesta en voz alta.

**Análisis de anuncios de Growth NOVA (enmienda del 2026-12-04)**

- RF-97: CUANDO se analiza una prueba A/B de Meta, EL SISTEMA dará por celda el costo por resultado con su rango del
  90 %, la probabilidad de ser la mejor, la pérdida esperada y el cambio frente al control.
- RF-98: EL SISTEMA pondrá junto a la decisión del modelo la regla con la que Meta declara ganador, con su cita
  literal.
- RF-99: EL SISTEMA dirá desde qué día de la prueba se sostiene la decisión con cada regla.
- RF-100: SI una prueba duró menos de los días que Meta recomienda, ENTONCES EL SISTEMA lo avisará.
- RF-101: CUANDO se cuadran las ventas, EL SISTEMA dará por semana las compras que Meta se atribuye frente a los
  pedidos registrados.
- RF-102: SI la respuesta de Meta mezcla configuraciones de atribución, ENTONCES EL SISTEMA no las sumará.
- RF-103: SI Meta se atribuye más compras que las registradas, ENTONCES EL SISTEMA lo avisará.
- RF-104: EL SISTEMA aceptará del registro de ventas solo la fecha, el total y el número de pedidos.
- RF-105: EL SISTEMA declarará concluyente que la publicidad no se paga solo cuando ni el MER llega al ROAS de
  equilibrio.

**Workspaces de una agencia (enmienda del 2026-12-05)**

- RF-106: DONDE el tenant es una agencia que revende, EL SISTEMA le dará un workspace a cada cliente que atiende.
- RF-107: EL SISTEMA guardará cada dato, ajuste y entrega con su tenant y su workspace.
- RF-108: EL SISTEMA resolverá el workspace solo desde el token, igual que el tenant (RF-4).
- RF-109: SI una petición trae un workspace como argumento o en el cuerpo, ENTONCES EL SISTEMA lo ignorará y usará el
  del token.
- RF-110: SI desde un workspace se piden datos, ajustes o entregas de otro, aunque sea de la misma agencia, ENTONCES
  EL SISTEMA devolverá cero registros ajenos.
- RF-111: DONDE un tenant tiene workspaces, EL SISTEMA llevará por separado el índice de aplicaciones y los ajustes de
  cada workspace.
- RF-112: EL SISTEMA mostrará cada workspace y sus paquetes con la marca de su agencia.

**Quién entra a un workspace (enmienda del 2026-12-05)**

- RF-113: EL SISTEMA dejará entrar a un workspace solo a personas de su agencia.
- RF-114: EL SISTEMA dejará a cada persona de la agencia entrar solo a los workspaces que tiene asignados.
- RF-115: CUANDO se asigna o se quita a una persona de un workspace, EL SISTEMA lo anotará en la bitácora con quién lo
  hizo.
- RF-116: SI una persona pide un workspace que no tiene asignado, ENTONCES EL SISTEMA responderá igual que si no
  existiera y lo registrará.

**Sin cruces entre clientes (enmienda del 2026-12-05)**

- RF-117: EL SISTEMA calculará cada análisis de un workspace solo con los datos de ese workspace.
- RF-118: SI una consulta pide cifras de análisis de más de un workspace, ENTONCES EL SISTEMA la rechazará.
- RF-119: EL SISTEMA no ofrecerá comparativas, promedios ni rankings entre los workspaces de una agencia.

**Cobro a la agencia (enmienda del 2026-12-05)**

- RF-120: EL SISTEMA le cobrará a la agencia por cada workspace activo, con lo que el índice de ese workspace tiene
  encendido.
- RF-121: EL SISTEMA no guardará lo que la agencia le cobra a su cliente.

**El consumidor final (enmienda del 2026-12-05)**

- RF-122: EL SISTEMA no tendrá cuentas, formularios, páginas ni conversaciones para el consumidor final de un cliente.
- RF-123: SI un archivo que se carga a un workspace trae un campo que su lector no declara, ENTONCES EL SISTEMA
  rechazará el archivo completo.

**Cierre de un workspace (enmienda del 2026-12-05)**

- RF-124: CUANDO el admin de organización de la agencia cierra un workspace, EL SISTEMA dejará de correr análisis
  nuevos en él.
- RF-125: CUANDO se cumple el plazo de retención acordado con el cliente de un workspace cerrado, EL SISTEMA borrará
  sus datos.
- RF-126: CUANDO se borran los datos de un workspace, EL SISTEMA dejará una constancia con conteos y huellas, sin
  contenido.
- RF-127: MIENTRAS un workspace cerrado espera su borrado, EL SISTEMA dejará a la agencia descargar los paquetes
  agregados de ese cliente para entregárselos.
- RF-128: SI se piden los datos de un workspace ya borrado, ENTONCES EL SISTEMA responderá igual que si no existiera,
  salvo su constancia.

**Glosario de la entrega del análisis de anuncios (enmienda del 2026-12-05)**

- RF-129: CUANDO se entrega un análisis de anuncios, EL SISTEMA incluirá un glosario con la definición de cada término
  que usa, con su cita literal, su URL, su fecha de consulta y la versión de la API.
- RF-130: SI un término de la entrega no tiene una definición de Meta, ENTONCES EL SISTEMA lo marcará como propio del
  análisis, con su fórmula, y no lo atribuirá a Meta.
- RF-131: EL SISTEMA llamará «atribuidas» a las compras y al valor que Meta se atribuye.
- RF-132: SI una cifra no sale de un estudio con grupo de control, ENTONCES EL SISTEMA no la llamará incremental.

**Las cinco dudas de la enmienda del 2026-12-04 (decididas el 2026-12-14)**

- RF-133: CUANDO el gasto de LLM de un tenant llega al 100 % de su presupuesto, EL SISTEMA pausará o solo avisará,
  según lo que eligió su admin de organización.
- RF-134: MIENTRAS el admin de organización no haya elegido, EL SISTEMA pausará al llegar al 100 % del presupuesto.
- RF-135: EL SISTEMA mostrará el registro de infraestructura solo al admin de organización, al admin de datos y al
  auditor del tenant.
- RF-136: SI otro usuario del tenant pide el registro de infraestructura, ENTONCES EL SISTEMA no le devolverá ningún
  registro.
- RF-137: EL SISTEMA tomará del contrato de cada aplicación la lista cerrada de cambios que se pueden deshacer y no
  suben el gasto (RF-75).
- RF-138: MIENTRAS el contrato de una aplicación no declare esa lista, EL SISTEMA tratará su modo agente como mixto.
- RF-139: EL SISTEMA contará como análisis, para el cobro, solo el que se entrega completo al tenant.
- RF-140: SI un análisis falla o se reintenta, ENTONCES EL SISTEMA no contará para el cobro el intento fallido.
- RF-141: EL SISTEMA emitirá la factura de Turno 25 a nombre del tenant.
- RF-142: CUANDO el presupuesto mensual cambia a mitad de mes, EL SISTEMA medirá el porcentaje usado con el gasto
  acumulado del mes contra el presupuesto nuevo.
- RF-143: CUANDO el admin guarda un presupuesto, EL SISTEMA le dirá si con el gasto ya acumulado aplica el aviso, la
  pausa o el corte.
- RF-144: CUANDO el admin cambia el presupuesto, EL SISTEMA lo anotará en la bitácora con quién lo cambió y cuándo.

## Requisitos no funcionales

- **RNF-1 · Núcleo sin plataforma**: el núcleo no importa React, Next, Supabase ni APIs de Cloudflare; lo que los
  necesita vive en entradas aparte (constitución, principio 3).
- **RNF-2 · Solo loopback**: en el laboratorio todo servicio escucha en `127.0.0.1`; nada se publica ni se expone.
- **RNF-3 · Solo datos sintéticos**, fijados por sha256.
- **RNF-4 · Pineado**: toda dependencia, imagen, modelo y versión de protocolo con versión exacta; `latest` se rechaza.
- **RNF-5 · Medido o «por medir»**: RPO/RTO, coste y latencia se declaran solo con medición, y la del laboratorio vale
  solo para el laboratorio; sin medición, «por medir» o «desconocido».
- **RNF-6 · Cada control con su sabotaje**: cada control de esta spec tiene un sabotaje que, roto a propósito, sale en
  rojo.
- **RNF-7 · Revisión independiente**: un revisor que no construyó re-ejecuta las pruebas y los sabotajes de cero antes
  de dar por terminado.
- **RNF-8 · En el gate**: la suite de la plataforma corre dentro de `npm run validate`.
- **RNF-9 · Idioma**: mensajes, informes y documentación en español; código e identificadores en inglés.

## Casos límite

- Instalación desde cero de la última versión: una migración de tipo contract sin su expand previo se salta **y se
  anota**, para que el release siguiente no la reclame.
- Dos vigilancias del mismo tenant que se solapan: un solo runtime por tenant.
- Repetir un simulacro de mover tenant con el tenant ya movido (origen = destino), con enlaces simbólicos o con un
  destino ocupado por otro tenant: nada se borra.
- Un cuerpo JSON válido pero que no es objeto (`null`, un número) en cualquier superficie: 400, sin tumbar el proceso.
- Un release con el mismo número que uno ya instalado y otra huella: el preflight lo frena («huella distinta»).
- Un espejo que repite un estado de celda «en verde» viejo: se trata como replay y la celda sigue congelada.
- Una tarea A2A que falla antes de tener dueño: no existe para nadie.
- Una falla de carga que el preflight no puede ver (más procesos de los que caben): solo la caza el SLO tras aplicar.
- (Enmienda del 2026-12-04) Un identificador de cuenta legítimo con forma de llave, como 32 caracteres hexadecimales: se
  rechaza igual, y la cuenta se registra con un nombre. El falso positivo es el precio de no guardar nunca una llave.
- (Enmienda del 2026-12-04) El nombre de una variable que lleva «TOKEN» o «KEY», como `CLOUDFLARE_API_TOKEN`: se acepta,
  porque es un nombre; un valor en minúsculas con dígitos en ese campo se rechaza.
- (Enmienda del 2026-12-04) Una prueba A/B cuyo ganador cruza la regla y vuelve a bajar: el día que se reporta es desde
  el que se sostiene hasta el final, no el primero que la cruzó.
- (Enmienda del 2026-12-04) Un día del periodo sin fila de Meta: se avisa, porque puede ser falta de entrega o un hueco
  en la bajada; una acción que Meta omite no cuenta como cero salvo que se declare medida todo el periodo.
- (Enmienda del 2026-12-04) Un margen de contribución fuera de (0, 1], o ausente: no hay ROAS de equilibrio ni veredicto.
- (Enmienda del 2026-12-05) Una persona de una agencia pequeña asignada a dos competidores: ve las cifras de los dos,
  cada una en su workspace y sin cruce. Asignarla así lo decide la agencia, y queda en la bitácora (RF-115).
- (Enmienda del 2026-12-05) Un cliente que pasa de una agencia a otra, las dos en la plataforma: su workspace nuevo
  empieza vacío y nada pasa del anterior, que se borra en su plazo. Si quiere su historia, la trae él con sus paquetes.
- (Enmienda del 2026-12-05) Un workspace sin personas asignadas: nadie lo ve hasta que se asigne a alguien.

  > **Construido así el 2026-12-14** (#443): sin una fila en `t25.workspace_personas` no entra nadie, tampoco el admin
  > de la agencia, mientras el laboratorio no decida esa duda (`tools/plataforma/migraciones/009_workspaces.sql`).

## Impacto sobre terceros (control C4)

Respuesta a «¿a quién puede dañar esto funcionando bien, sin ningún atacante?», derivada de la propuesta y del
recorrido; **la confirma el laboratorio al aprobar**:

- **Los clientes y sus usuarios finales**, si una actualización correcta en el laboratorio les cambia una cifra con la
  que deciden. Lo mitigan RF-17 a RF-24: preflight en sombra contra sus doradas, aprobación de su admin sobre la huella
  y rollback por SLO. Las doradas cubren pocas cifras por tenant; el resto solo aparece en el diff semántico, y así se
  declara en cada informe.
- **Las personas cuyos datos estarían en un tenant real**: el reporte saliente, las trazas y el grafo podrían sacar su
  información del perímetro. Lo mitigan RF-25, RF-41 y RF-45 (solo conteos y huellas). Con datos reales, antes, la AISIA
  de cada producto. **Esto es daño sobre quien no firmó**: no se cubre con el registro de riesgo; con datos reales sin
  AISIA firmada, no se hace.
- **Los usuarios a los que el corte de presupuesto (RF-33) les niega el servicio**: el corte protege la factura del
  tenant y tiene víctima. En el laboratorio corta al 100 %; con clientes reales, el umbral y el corte los decide la app
  por plan (regla de contabilidad del repo). Desde el 2026-12-14 el corte es el tope del plan, y por debajo de él el
  admin elige entre pausar y solo avisar (RF-133, RF-134).
- **Los tenants de una celda congelada (RF-52)**, que se quedan sin mejoras: es el precio de no degradar a todos; los
  arreglos siguen entrando.
- **Residencia**: el borde elástico no ofrece jurisdicción México; por eso va emulado o en una cuenta del laboratorio,
  solo con sintéticos (AISIA del borde, 2026-11-28), y bloqueado para datos reales. Lo que no puede salir de México va
  en el modo en su red.

De la enmienda del 2026-12-04 (índice, ajustes y análisis de anuncios). La lista la confirmó el laboratorio en la
entrevista de ese día y al aprobar la enmienda:

- **El cliente cuya configuración o alcance se mezcla con el de otro**: lo mitigan el índice por tenant y los ajustes
  guardados con su tenant y su aplicación (RF-60 a RF-63), con el mismo aislamiento que los datos (RF-8).
- **El cliente que lee lo que Meta se atribuye como lo que la publicidad causó, y gasta de más**: lo mitigan RF-101 a
  RF-105. Ningún resultado presenta lo atribuido como causado, y el único veredicto concluyente es el del MER.
- **El cliente cuyas llaves de infraestructura quedarían expuestas** si los ajustes guardaran su valor. **Es daño
  sobre quien no firmó**: no se cubre con el registro de riesgo. Por eso los ajustes nunca guardan el valor (RF-80,
  RF-81), y capturarlo baja a fuera de alcance.
- **El cliente y sus compradores, si un agente aplica un cambio que mueve dinero**: lo mitigan RF-73 a RF-77. Lo que
  publica, sube el gasto o cobra espera a una persona en cualquier modo, y eso no es un ajuste.
- **Los usuarios a quienes pausar al llegar al presupuesto les niega el servicio**: es el mismo daño que RF-33, y la
  decisión la toma el admin del tenant, no el sistema (RF-133, RF-134), y el tope del plan corta siempre (RF-33).
- **Las personas que hablan, si su voz sale de su máquina o se guarda**: **daño sobre quien no firmó**. Por omisión
  el audio se procesa en su máquina y no se guarda (RF-89 a RF-91). Cambiarlo exige la evaluación de impacto firmada
  y el aviso a quien habla.
- **Los compradores del cliente, si el registro de ventas trae sus datos** (nombre, RFC): **daño sobre quien no
  firmó**. El registro solo acepta fecha, total y número de pedidos (RF-104).

De la enmienda del 2026-12-05 (workspaces B2B2C). La lista sale de la entrevista de ese día; la confirma el
laboratorio al aprobar:

- **El cliente de una agencia cuyas cifras informan la recomendación a su competidor**, porque la misma agencia
  atiende a los dos: **daño sobre quien no firmó**. Ninguna aceptación lo cubre, así que no hay comparativas ni
  promedios entre workspaces (RF-117 a RF-119), y cruzar clientes baja a fuera de alcance.
- **El cliente cuyas cifras ve una persona de la agencia que no lo atiende**: lo mitiga la asignación por persona
  (RF-114 a RF-116).
- **El cliente que deja a la agencia y cuyas cifras se quedarían con ella**: lo mitigan el cierre y el borrado con
  constancia (RF-124 a RF-128).
- **Los consumidores finales del cliente**: no usan el producto y sus datos no entran (RF-122, RF-123 y RF-104).

  > **2026-12-14** (#443): el alta de un cliente guarda en la base solo lo que decide su índice (roles, tres booleanos y
  > cuántas decisiones recurrentes tiene). Sus decisiones en sus palabras y su giro quedan en el documento firmado del
  > alta, porque son de un tercero que no firmó y guardarlos pide una AISIA antes
  > (`tools/plataforma/migraciones/010_workspace_contexto.sql`).
- **El cliente que consulta su entrega en el modelo que elige y lee atribución como causa**: lo mitiga que la entrega
  lleve las definiciones de Meta y nombre «atribuido» lo atribuido, sin llamar incremental a nada que no venga de un
  grupo de control (RF-129 a RF-132).
- **El cliente cuyo workspace se suspende porque la agencia no paga, o cuya agencia deja la plataforma**: el
  laboratorio decidió no cubrirlo con requisitos nuevos. La baja de un tenant ya es una operación probada (H9), y
  avisarle al cliente o entregarle sus paquetes lo resuelve el contrato entre la agencia y su cliente: la plataforma
  no tiene relación con él.

## Fuera de alcance

- Publicar el MCP remoto o el frente A2A fuera de `127.0.0.1`, o registrarlos en el `.mcp.json` de un agente: gate
  humano con C3 + C4 (CDC 6 de las propuestas).
- En una cuenta de Cloudflare: datos que no sean sintéticos, R2, el coste en dinero y un plan de pago; Containers,
  Hyperdrive y Postgres elástico (CDC 4). La cuenta real con sintéticos entra por la enmienda del 2026-11-28.
- Un IdP real: el SSO del laboratorio demuestra el flujo, no autentica personas.
- Datos reales de cualquier persona o negocio.
- La custodia, rotación y firma múltiple de la llave real de releases, y Sigstore keyless (CDC 5).
- Exigir un CDC firmado cuando un release cambia runtime o modelos: hasta el primer cliente real (CDC 7).
- RPO/RTO de producción: solo los del laboratorio, declarados para él.
- Certificaciones (SOC 2, ISO/IEC 27001, ISO/IEC 42001) y la revisión legal de la LFPDPPP.
- Firmar CDC, AISIA o reglas: los firma el laboratorio.
- (Enmienda del 2026-12-04) Guardar o capturar en los ajustes el valor de una llave, un token o una contraseña. La captura
  cifrada desde la página, para que solo el servidor pueda leerla, sería otra enmienda con su C3 y su C4.
- (Enmienda del 2026-12-04) Capturar datos de pago: los toma el proveedor de pagos.
- (Enmienda del 2026-12-04) Una copia del código por cliente: las diferencias entre clientes viven en el índice y los
  ajustes (RF-64).
- (Enmienda del 2026-12-04) Que un agente publique, suba el gasto o cobre sin una persona, en cualquier modo.
- (Enmienda del 2026-12-04) Medir incrementalidad, es decir, cuánto vendió de más la publicidad: pide un experimento con
  grupo de control y sería otra enmienda.
- (Enmienda del 2026-12-04) Que la plataforma llame a Meta con el token del cliente: el análisis lee lo que alguien ya
  bajó.
- (Enmienda del 2026-12-05) Que el cliente de una agencia entre a la plataforma, para ver o para configurar: pide un IdP
  real y sería otra enmienda, con su C3.
- (Enmienda del 2026-12-05) Comparativas, promedios o rankings entre clientes de una agencia, aunque acepten por
  escrito.
- (Enmienda del 2026-12-05) Cualquier superficie para el consumidor final, y sus datos.
- (Enmienda del 2026-12-05) Cobrarle al cliente de la agencia, o guardar el precio entre la agencia y su cliente.
- (Enmienda del 2026-12-05) Avisarle al cliente de la agencia cuando su workspace se suspende, o garantizarle sus
  paquetes cuando su agencia deja la plataforma: lo resuelve el contrato entre ellos.
- (Enmienda del 2026-12-05) Que una agencia conserve el workspace de un cliente que se fue.

## Criterios de finalización

- Cada RF con su prueba o su recorrido en verde en la evidencia de la herramienta, y su sabotaje en rojo (RNF-6).
- `npm run validate` completo en verde tras el commit, también en un clon limpio (el CI).
- El veredicto del revisor fresco «sin bloqueantes y sin menores abiertos».
- Lo que toca a terceros, como propuesta con su decisión del laboratorio anotada.

Para la enmienda del 2026-12-04, los mismos cuatro sobre RF-60 a RF-105, al construirla (fase 17 del PRP-020). El
prototipo del tablero y las pruebas de Growth NOVA son evidencia del QUÉ, no la implementación en la plataforma.

Para la enmienda del 2026-12-05, los mismos cuatro sobre RF-106 a RF-132, al construirla. El plan de los workspaces
está por hacerse; el PRP-024 adelanta los dos niveles en el almacén del análisis de anuncios y construye el glosario de
la entrega (RF-129 a RF-132).

> **Al día el 2026-12-25.** Antes decía que el plan de los workspaces estaba por hacerse. Los del plano de control se
> construyeron el 2026-12-14 (#443) sin el PRP que pedía TAR-43, y la 0.8.0 (#445) los llevó a la D1. De los cuatro
> criterios, esa fase tiene sus pruebas en verde (la suite da 221 de 221 el 2026-12-25) y ocho sabotajes nuevos en rojo,
> según el mensaje del commit `11cbd058`. Le falta el revisor fresco, como dice ese mismo commit, y no encontré constancia
> de su `validate` completo (TAR-46). El PRP-024 cerró sus siete fases (TAR-39 y TAR-40).

Estado al registrar (2026-11-22): los cuatro se cumplieron en el goal (`docs/goals/plataforma-t25-reporte.md`:
sabotajes 43/43 en rojo, validate 39/39, sexta comprobación del revisor sin bloqueantes ni menores) y en el CI del #352.

## Dudas abiertas

- [NECESITA ACLARACIÓN] ¿Qué producto sale primero a un cliente real, y en qué modo por defecto (SaaS o en su red)?
- [NECESITA ACLARACIÓN] ¿Qué IdP y qué backend de observabilidad se usan en producción?
- Residencia en México: **resuelta el 2026-11-28** por el laboratorio: solo el modo en su red. Postgres elástico en
  una región mexicana no se ejerció.
- [NECESITA ACLARACIÓN] Umbrales del presupuesto de celda: se miden en la primera etapa con clientes; hasta entonces,
  «por medir».
- [NECESITA ACLARACIÓN] Cadencia del canal estable y ventana de soporte del LTS.
- [NECESITA ACLARACIÓN] Calendario y presupuesto de los simulacros (restaurar, mover tenant, salir del borde).
- [NECESITA ACLARACIÓN] Riesgos declarados del recorrido que siguen abiertos: tareas A2A en memoria, tres caminos que
  devuelven el texto de una excepción, versiones de la Agent Card y del MCP remoto escritas a mano, y la escritura de
  la bitácora de `mueveTenant` fuera de una transacción (riesgos 4, 14, 15 y 19 del reporte).

  > **Ya no siguen abiertos** (antes decía que sí). El 14, el 15 y el 19 se resolvieron en la 0.4.4 (2026-11-24, #355).
  > El 4 lo aceptó el laboratorio con firma el 2026-11-25 en `.claude/gobernanza/REGISTRO-RIESGO.md`, hasta la fase 13
  > o la 15 del PRP-020. Fuente: la tabla «Cómo podría estar mal» de `docs/goals/plataforma-t25-reporte.md`.
- Las cinco dudas de la enmienda del 2026-12-04: **decididas el 2026-12-14** por el laboratorio (RF-33 enmendado y
  RF-133 a RF-144). De ellas quedan dos más chicas:
- [NECESITA ACLARACIÓN] (Decisión del 2026-12-14) ¿Qué tope tiene cada plan con clientes reales (RF-33)? Se mide en la
  primera etapa con clientes, como los umbrales del presupuesto de celda; en el laboratorio es el 100 %.
- [NECESITA ACLARACIÓN] (Decisión del 2026-12-14) ¿Qué proveedor de pagos cobra? Se elige con el primer cliente: tiene que
  cobrar en pesos y la factura sale como CFDI.
- [NECESITA ACLARACIÓN] (Enmienda del 2026-12-05) ¿El admin de organización de la agencia entra a todos sus
  workspaces, o solo a los que también tiene asignados?

  > **Construido por el lado restrictivo el 2026-12-14** (#443): el admin tampoco entra sin asignación, y abrirlo es una
  > línea en `t25_priv.asignado` con su sabotaje (`tools/plataforma/migraciones/009_workspaces.sql`). El prototipo del
  > entregable lo muestra administrando todos y entrando solo a los suyos, y deja la pregunta entre las decisiones del
  > laboratorio (reporte del goal 1, rama `plataforma/entregable`). Sigue sin decidir.
- [NECESITA ACLARACIÓN] (Enmienda del 2026-12-05) ¿Cuánto tiempo puede estar suspendido un workspace, por ejemplo
  porque la agencia no pagó, antes de cerrarse?
- [NECESITA ACLARACIÓN] (Enmienda del 2026-12-05) ¿Un workspace cerrado que espera su borrado cuenta como activo para
  el cobro?
- [NECESITA ACLARACIÓN: el plan y las tareas de la enmienda del 2026-12-05 entraron a `main` (#415) «esperando la
  aprobación del laboratorio», y no encontré dónde consta esa aprobación. Los workspaces del plano de control se
  construyeron el 2026-12-14 (#443) sin el PRP que pedía TAR-43. ¿Se aprobaron, y dónde queda escrito?]
- [NECESITA ACLARACIÓN: el alta por contexto (#443) decide qué aplicaciones y módulos recibe cada workspace, y ningún
  RF lo pide (nota bajo RF-68). ¿Se registra su QUÉ como enmienda?]
- [NECESITA ACLARACIÓN: el PRP-020 sigue diciendo que su fase 17 está bloqueada, y el #443 construyó el índice como
  «fase 17 del PRP-020». ¿Quién la desbloqueó, y para qué parte?]
- [NECESITA ACLARACIÓN: el prototipo del entregable abre cada workspace con una franja de la estrategia del cliente que
  no tiene RF en esta spec. El prototipo la marca como propuesta, para una enmienda (reporte del goal 1, rama
  `plataforma/entregable`, `c92c38c7`, sin PR). ¿Entra como enmienda antes del goal 2?]
