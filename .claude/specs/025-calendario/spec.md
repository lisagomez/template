# Spec 025 — Calendario: el motor de agenda «un espejo, una pluma», con disponibilidad y reserva

> **Estado: retroactiva, pendiente de aprobación del laboratorio** (redactada el 2026-12-25).
> Registra el QUÉ del goal `docs/goals/calendario.md`, compilado y corrido el 2026-10-15, que no tuvo spec
> propia. Lo construido: el módulo Calendar de `business-os-new` (commit `749d89e`, licencia MIT) portado como
> la herramienta `tools/calendario` 0.1.0, con su laboratorio `/laboratorio-calendario` sobre un simulador de
> Google. Entró a `main` por el #267 (`26d944d`, 15/10) con los commits `969554b` a `70fc1c5`.
> Evidencia: las 79 pruebas de `tools/calendario/pruebas/`, vueltas a correr en verde el 2026-12-25 contra el
> `dist` ya construido; el README de la herramienta; el recorrido de Playwright (5/5) y sus nueve capturas, que
> salieron del árbol en `7a93836` y siguen atadas en `evidencia.manifest.json`; y la nota de memoria
> `.claude/memory/project/calendario.md`. El plan retroactivo está en [`plan.md`](./plan.md).
>
> **Decisiones del laboratorio (15/10), literales del goal:**
> 1. **Es herramienta, para el template y para los productos que agendan.** La consumen el laboratorio del
>    template y los productos que reservan citas (el vendedor por WhatsApp, el asesor por voz). Por eso el núcleo
>    cubre también **disponibilidad y reserva**, no solo el CRUD de eventos. Reemplazar el módulo en business-os
>    queda para después.
> 2. **El HECHO se demuestra contra un simulador de Google Calendar.** El adaptador real (`gog`) queda listo y
>    declarado **«no medido»**. La prueba en vivo es una fase aparte que abre el laboratorio.

## Contexto y objetivo

Un producto que agenda necesita tres cosas que no son triviales a la vez: leer la agenda al instante aunque
Google no conteste, escribir sin dejar la agenda y su copia local en desacuerdo, y reservar sin que dos clientes
se queden con el mismo hueco. La fuente ya resolvía la primera mitad con el modelo «un espejo, una pluma» (se lee
siempre de una copia local; toda escritura pasa por un solo punto), pero atado a su aplicación y con piezas que
chocan con las reglas de este repo: cualquier usuario autenticado leía todos los eventos, la escritura usaba la
llave que salta la seguridad por filas, el vínculo apuntaba a una tabla de tareas que aquí no existe y la vista de
trabajos programados leía un demonio concreto.

El objetivo es **el motor de agenda de referencia para software agéntico**: una herramienta que cualquier producto
instala para leer, escribir y reservar tiempo sobre calendarios reales. Lo que se lee es rápido y siempre está
disponible; lo que se escribe deja proveedor y espejo de acuerdo, o falla con un error tipado que dice quién lo
destraba. Portar no es copiar: se conserva el modelo y los fallos medidos de la fuente, y se rediseña lo demás.

## Usuarios / actores

- **Producto que agenda (integrador)**: instala el paquete y decide proveedor, almacén y qué datos salen. Los
  previstos son el vendedor por WhatsApp y el asesor por voz; en el repo lo consumen hoy la clínica dental, la
  Recepción y el centro de mando (todos en laboratorio).
- **Agente de la fábrica**: crea, mueve o quita eventos por el CLI, con el plan primero.
- **Quien opera el negocio**: mira su semana y necesita saber si lo que ve está al día.
- **Quien supervisa automatizaciones**: ve sobre la misma rejilla cuándo corre cada trabajo programado.
- **Quien reserva**: el cliente final del producto. No usa la herramienta, pero su cita y su hora viven en ella.
- **Invitados de un evento**: terceros a los que el proveedor mandaría un correo. No firmaron nada.
- **El laboratorio**: decide las fases aparte (prueba en vivo, migración, conectar canales, publicar).

## Historias de usuario

- H1: Como producto que agenda quiero ofrecer huecos reales en la zona del cliente para que reserve sin ir y venir.
- H2: Como producto que agenda quiero apartar un hueco mientras el cliente confirma para que nadie más lo tome.
- H3: Como agente quiero ver el plan de una escritura antes de aplicarla para no tocar la agenda a ciegas.
- H4: Como quien opera el negocio quiero ver la agenda aunque la credencial de Google haya caducado, y saber
  quién lo arregla.
- H5: Como quien opera el negocio quiero mover «este y los siguientes» de una serie sin que el cambio de horario
  corra la junta de las 9:00.
- H6: Como quien supervisa automatizaciones quiero ver las próximas corridas de los trabajos programados en la
  rejilla, sin atarme a un programador concreto.
- H7: Como invitado quiero no recibir correos que nadie decidió mandarme.

## Requisitos funcionales (criterios de aceptación en EARS)

### Lectura y salud del espejo

- RF-1: EL SISTEMA responderá toda lectura de eventos desde el espejo, sin consultar al proveedor.
- RF-2: CUANDO se consulte una ventana de tiempo, EL SISTEMA devolverá sus instancias, con las series ya
  expandidas, junto con la salud del espejo.
- RF-3: EL SISTEMA anclará los eventos de todo el día a la zona horaria de quien mira, indicada en la consulta.
- RF-4: EL SISTEMA informará la salud de cada calendario como `fresco`, `rancio` o `error`, con la edad de su
  última sincronización y su causa.
- RF-5: SI la última sincronización correcta supera el umbral de frescura (6 horas por defecto, configurable),
  ENTONCES EL SISTEMA marcará el calendario como `rancio`.
- RF-6: SI un calendario nunca se ha sincronizado, ENTONCES EL SISTEMA lo marcará `rancio` con esa causa.
- RF-7: MIENTRAS la credencial del proveedor esté caducada, EL SISTEMA seguirá sirviendo lecturas desde el espejo
  y la salud dirá que la escritura está bloqueada y quién la destraba.
- RF-8: MIENTRAS haya escrituras sin asentar en el espejo, EL SISTEMA dirá en la salud cuántas quedan pendientes.

### Escritura por un solo punto

- RF-9: EL SISTEMA aceptará altas, cambios y bajas de eventos por un único punto que escribe en el proveedor y
  en el espejo en el mismo paso.
- RF-10: SI el evento resultante no es válido (fin anterior al inicio, zona horaria desconocida, fechas mal
  formadas), ENTONCES EL SISTEMA rechazará la escritura con error `validacion` antes de tocar el proveedor.
- RF-11: CUANDO una escritura repita una clave de idempotencia ya cerrada, EL SISTEMA devolverá el resultado
  anterior sin volver a escribir.
- RF-12: SI el proveedor ya tenía el evento que se intenta crear con la misma clave, ENTONCES EL SISTEMA leerá
  el existente en vez de duplicarlo.
- RF-13: SI no se puede anotar la intención de escribir en el espejo, ENTONCES EL SISTEMA fallará con error
  `espejo` sin tocar el proveedor.
- RF-14: SI el proveedor acepta la escritura y el espejo falla al asentarla, ENTONCES EL SISTEMA devolverá el
  resultado marcado `pendiente` sin repetir la escritura.
- RF-15: CUANDO se pida reparar, EL SISTEMA releerá del proveedor lo afectado por cada escritura pendiente y lo
  asentará en el espejo.
- RF-16: SI el evento cambió en el proveedor después de leerlo, ENTONCES EL SISTEMA fallará con error
  `conflicto` y dejará en el espejo la versión vigente.
- RF-17: CUANDO el proveedor rechace por límite de peticiones, EL SISTEMA reintentará hasta tres veces con la
  espera que pida el proveedor.
- RF-18: SI los reintentos por límite se agotan, ENTONCES EL SISTEMA fallará con error `limite` sin dejar
  ninguna escritura a medias.
- RF-19: SI el proveedor rechaza por credencial caducada, ENTONCES EL SISTEMA fallará con error `credencial`,
  que nombra quién lo destraba, y lo anotará en el estado del calendario.
- RF-20: EL SISTEMA no notificará a ningún invitado salvo que la escritura lo pida expresamente.
- RF-21: SI una escritura notificaría a uno o más invitados sin confirmación humana explícita, ENTONCES EL
  SISTEMA la rechazará con error `requiere-confirmacion` antes de tocar el proveedor.

### Series recurrentes

- RF-22: EL SISTEMA expandirá series RFC 5545 diarias, semanales, mensuales y anuales con intervalo, cuenta,
  fecha final, días con ordinal, día del mes (también negativo), mes, posición y fechas excluidas.
- RF-23: EL SISTEMA expandirá cada serie en la hora local de su zona, de modo que una ocurrencia de las 9:00 siga
  a las 9:00 después de un cambio de horario.
- RF-24: SI una recurrencia usa una regla no soportada (por hora, por número de semana, por día del año, fechas
  añadidas o frecuencia menor que el día), ENTONCES EL SISTEMA la rechazará con error `recurrencia`.
- RF-25: CUANDO se cambie o borre una ocurrencia con alcance `este`, EL SISTEMA afectará solo esa ocurrencia.
- RF-26: CUANDO se cambie una ocurrencia con alcance `este y los siguientes`, EL SISTEMA partirá la serie sin
  mover las ocurrencias anteriores ni perder sus excepciones.
- RF-27: CUANDO se parta una serie con número fijo de ocurrencias, EL SISTEMA conservará entre las dos el total
  original.
- RF-28: CUANDO se cambie la hora con alcance `todos`, EL SISTEMA aplicará el cambio a la serie entera en hora
  local, también a las ocurrencias de antes del cambio de horario.
- RF-29: SI la serie nueva no se puede crear después de cortar la vieja, ENTONCES EL SISTEMA deshará el corte.
- RF-30: CUANDO se borre una ocurrencia con alcance `este y los siguientes`, EL SISTEMA recortará la serie en
  esa ocurrencia.
- RF-31: CUANDO se borre una ocurrencia con alcance `todos`, EL SISTEMA eliminará la serie con sus excepciones.

### Sincronización

- RF-32: CUANDO haya un token de sincronización vigente, EL SISTEMA traerá solo los cambios, incluidos los
  borrados hechos fuera de la herramienta.
- RF-33: SI el proveedor invalida el token de sincronización, ENTONCES EL SISTEMA hará una sincronización
  completa que deja el espejo igual que el proveedor.
- RF-34: EL SISTEMA acotará la sincronización completa a una ventana configurable, por defecto de 7 días atrás a
  45 días adelante.
- RF-35: SI el listado del proveedor llega incompleto, ENTONCES EL SISTEMA no quitará del espejo ningún evento
  que no haya llegado.
- RF-36: SI una sincronización falla, ENTONCES EL SISTEMA guardará el error y quién lo destraba en el estado del
  calendario en vez de interrumpir a quien la pidió.
- RF-37: CUANDO termine una sincronización completa con el listado completo, EL SISTEMA cerrará las reparaciones
  pendientes de ese calendario.

### Disponibilidad y reserva

- RF-38: EL SISTEMA calculará los huecos según el horario en la zona del negocio, la duración, el intervalo
  entre inicios, los márgenes antes y después, el aviso mínimo, el horizonte, las fechas bloqueadas y el tope por día.
- RF-39: EL SISTEMA contará como ocupado todo evento no cancelado de los calendarios indicados, salvo los
  marcados como libres.
- RF-40: SI no hay ningún hueco en el periodo, ENTONCES EL SISTEMA devolverá `sin-hueco` con su motivo
  (`agenda-llena` o `sin-horario`) y la fecha hasta donde revisó, nunca un hueco inventado.
- RF-41: EL SISTEMA no ofrecerá como hueco una hora local que no existe por el cambio de horario.
- RF-42: DONDE quien reserva esté en otra zona horaria, EL SISTEMA le expresará cada hueco en su zona.
- RF-43: CUANDO se pida una reserva tentativa sobre un hueco libre, EL SISTEMA lo apartará durante un plazo
  configurable (10 minutos por defecto).
- RF-44: EL SISTEMA aceptará como máximo una reserva vigente por bloque de tiempo de un recurso, también ante
  peticiones simultáneas.
- RF-45: SI el hueco pedido ya está apartado u ocupado, ENTONCES EL SISTEMA rechazará la reserva con motivo
  `ocupado`.
- RF-46: SI el inicio pedido no es un hueco del horario o no respeta el aviso mínimo o el horizonte, ENTONCES
  EL SISTEMA rechazará la reserva con motivo `fuera-de-regla`.
- RF-47: SI la referencia de la reserva está vacía o supera 200 caracteres, ENTONCES EL SISTEMA rechazará la
  reserva con motivo `fuera-de-regla`.
- RF-48: CUANDO se repita una petición de reserva con una clave cuya reserva sigue vigente, EL SISTEMA
  devolverá la misma reserva.
- RF-49: SI se confirma una tentativa cuyo plazo venció, ENTONCES EL SISTEMA la liberará y responderá `expirada`.
- RF-50: SI al confirmar hay en el espejo un evento que ocupa el hueco apartado, ENTONCES EL SISTEMA liberará la
  reserva y responderá `ocupado` sin escribir encima.
- RF-51: CUANDO se confirme una tentativa vigente, EL SISTEMA creará un único evento sin invitados ni
  notificaciones y vinculado a la reserva por una referencia opaca, no por los datos de quien reserva.
- RF-52: CUANDO se libere una reserva confirmada, EL SISTEMA borrará su evento y dejará libre el hueco.

### Vínculos y actividad programada

- RF-53: EL SISTEMA permitirá vincular un evento a cualquier entidad del consumidor por tipo e identificador, y
  guardará el vínculo en el propio evento del proveedor y en el espejo.
- RF-54: CUANDO lea un evento con el vínculo a tarea de la fuente, EL SISTEMA lo presentará como vínculo de
  tipo `tarea`.
- RF-55: DONDE se inyecte un origen de trabajos programados, EL SISTEMA proyectará sus próximas corridas sobre
  la ventana pedida, con nombre, grupo y duración.
- RF-56: EL SISTEMA dejará fuera de la proyección los trabajos pausados salvo que se pidan.
- RF-57: EL SISTEMA evaluará cada expresión cron en la zona de su trabajo, sin correr la hora que no existe y
  corriendo una sola vez la que se repite.
- RF-58: SI la expresión de un trabajo es inválida, ENTONCES EL SISTEMA lo informará con error tipado sin dejar
  de proyectar los demás.

### Interfaz

- RF-59: DONDE el consumidor use la interfaz, EL SISTEMA mostrará vistas de día, semana, mes y agenda, con
  navegación por vista.
- RF-60: DONDE el consumidor use la interfaz, EL SISTEMA permitirá arrastrar un evento para moverlo y estirarlo
  para cambiar su duración, y avisará del cambio al consumidor sin escribir por su cuenta.
- RF-61: CUANDO se edite una ocurrencia de una serie, EL SISTEMA pedirá el alcance (`este`, `este y los
  siguientes`, `todos`).
- RF-62: CUANDO en el editor se marque notificar a los invitados, EL SISTEMA exigirá una segunda confirmación
  explícita.
- RF-63: DONDE el consumidor use la interfaz, EL SISTEMA mostrará el indicador de salud del espejo, el selector
  de huecos y la capa de actividad programada.
- RF-64: MIENTRAS la lente «solo actividad» esté encendida, EL SISTEMA ocultará los eventos, también los de todo
  el día.

### CLI para agentes

- RF-65: CUANDO se invoque una orden de escritura sin la opción de aplicar, EL SISTEMA imprimirá el plan sin
  tocar el proveedor ni el espejo.
- RF-66: EL SISTEMA construirá cada plan por el mismo camino y con la misma validación que la escritura,
  leyendo solo el espejo.
- RF-67: SI el evento que se quiere cambiar o borrar no está en el espejo, ENTONCES EL SISTEMA no dará plan y
  responderá `no-encontrado`.
- RF-68: EL SISTEMA marcará como irreversible todo plan que notificaría a los invitados que el evento ya tiene.
- RF-69: SI se pide aplicar algo que notifica a invitados sin la confirmación explícita, ENTONCES EL SISTEMA
  saldrá con código 2 sin escribir.
- RF-70: SI una opción, una fecha o la ventana pedida no pasa su validación, ENTONCES EL SISTEMA saldrá con
  código 2 antes de planear o escribir.

### Proveedores, almacenes y paquete

- RF-71: EL SISTEMA declarará en cada proveedor si está medido contra el servicio real.
- RF-72: EL SISTEMA incluirá un simulador de Google Calendar con versiones por evento, alta duplicada,
  token invalidado, paginación, series con excepciones, límite de peticiones, cortes de red, credencial caducada
  y un registro de las notificaciones que se habrían mandado.
- RF-73: DONDE el proveedor sea Google por su CLI oficial, EL SISTEMA pedirá por defecto no notificar a nadie.
- RF-74: SI el CLI del proveedor no está instalado, ENTONCES EL SISTEMA fallará diciendo qué instalar y quién.
- RF-75: SI falta la contraseña del llavero del CLI del proveedor, ENTONCES EL SISTEMA fallará con error
  `credencial` antes de ejecutar nada y sin mostrar ningún valor.
- RF-76: DONDE el espejo viva en la base de datos del proyecto, EL SISTEMA solo dejará a cada dueño ver y
  modificar sus propias filas.
- RF-77: DONDE el espejo viva en la base de datos del proyecto, EL SISTEMA negará todo acceso a un usuario anónimo.
- RF-78: DONDE el espejo viva en la base de datos del proyecto, EL SISTEMA impedirá la doble reserva en la
  propia base.
- RF-79: EL SISTEMA no aplicará ninguna migración de base de datos por sí mismo.
- RF-80: EL SISTEMA validará todo lo que lea de un almacén externo antes de usarlo.
- RF-81: EL SISTEMA se instalará como paquete con un núcleo sin dependencias de interfaz, de framework web ni de
  base de datos, y con cada adaptador en una entrada aparte.
- RF-82: EL SISTEMA llevará en el paquete el aviso de licencia MIT de la fuente.

## Requisitos no funcionales

- **Pruebas sin red, sin Google, sin LLM y sin Supabase vivo**: 79 en verde (2026-12-25, unos 25 s), incluida
  la base en un Postgres embebido con roles reales.
- **Núcleo de una sola dependencia de ejecución** (la de validación); lo comprueba una prueba que lee sus imports.
- **Plataformas**: Node 22.18 o posterior; el núcleo y la interfaz corren también en el navegador.
- **Tamaño**: ningún archivo de código de la herramienta pasa de 500 líneas (el mayor, 472, medido el 2026-12-25).
- **Secretos**: de la contraseña del llavero solo se comprueba que existe; no se lee, ni se imprime, ni se registra.
- **Versión exacta** en el consumidor, nunca un rango ni `latest`.
- **Sin efectos fuera del laboratorio**: no se llamó a Google, no se aplicó la migración y no se publicó el paquete.
- **Idioma**: mensajes, errores y documentación en español.

## Casos límite

- Cambio de horario: la hora que no existe en primavera se adelanta u omite, la repetida de otoño toma la primera,
  y Ciudad de México no tiene horario de verano desde 2022.
- Día 31 en meses de 30 días: se salta, no se inventa. Una fecha excluida sigue contando para el total de la serie.
- Fecha final de una serie: es inclusiva.
- Cambios hechos fuera (en el teléfono): llegan por la sincronización incremental, borrados incluidos.
- Listado cortado por el proveedor: no se poda el espejo; la fuente borraba así eventos que existían.
- 25 reservas simultáneas al mismo hueco en memoria y 12 en la base: exactamente una aceptada.
- Algo se agenda en un hueco apartado por fuera de las reservas: confirmar responde `ocupado`.
- Una clave de reserva usada en una reserva ya liberada o vencida: no se reabre; hay que usar una clave nueva.
- Cron con día del mes y día de la semana restringidos a la vez: basta con que coincida uno, como en cron.
- Proveedor sin id propio ni lectura por id: no se reintenta un alta tras un corte de red y la reparación espera a
  una sincronización completa.

## Impacto sobre terceros (control C4)

La herramienta **no tiene AISIA propia**: `grep -ril calend .claude/gobernanza/` no devuelve ninguna. El goal
delega la evaluación al producto que la conecta («cada uno con su C3 y su AISIA. Quien reserva es un tercero»).
El único consumidor con AISIA firmada es la clínica dental (`docs/goals/clinica-dental-aisia.md`, 2026-10-16),
solo en laboratorio y con pacientes sintéticos.

| Parte afectada | Daño con el sistema funcionando bien | Qué lo mitiga |
|---|---|---|
| Quien reserva | Su nombre o teléfono acaban en un evento de Google que no controla | El evento lleva una referencia opaca y ningún invitado (RF-51); qué más sale lo decide el producto con su AISIA |
| Quien reserva | Le dan una hora que ya no está libre, o la misma hora a dos personas | Una reserva por bloque, también en simultáneo (RF-44, RF-78); confirmar vuelve a mirar el espejo (RF-50) |
| Quien reserva | Llega a la hora equivocada por la zona horaria o el cambio de horario | Huecos en su zona (RF-42); nunca una hora que no existe (RF-41); series en hora local (RF-23) |
| Quien reserva | Se le promete un hueco que no hay | `sin-hueco` tipado, nunca uno inventado (RF-40) |
| Invitados | Reciben una invitación, un cambio o una cancelación que nadie decidió | Por defecto no se notifica (RF-20, RF-73); notificar exige confirmación humana (RF-21, RF-62, RF-69) |
| Otros usuarios de la misma base | Ven o tocan la agenda de otro, como pasaba en la fuente | Filas por dueño, probado con el caso malo, y nada para anónimos (RF-76, RF-77) |
| Quien opera el negocio | Decide con una agenda vieja o con eventos que el espejo perdió | Salud a la vista (RF-4 a RF-8) y sin poda con listado incompleto (RF-35) |

**Límite**: el dato de quien reserva no es del dueño del negocio. Conectar un canal real (WhatsApp, voz) que
escriba datos de esa persona en Google no se autoriza con una firma del registro de riesgo: va con el C3 y la
AISIA de ese producto, o no se hace. Por eso queda fuera de alcance.

## Fuera de alcance

- La prueba en vivo con Google: instalar `gog`, autenticar una cuenta de **prueba** y crear, mover y borrar un
  evento real sin invitados. Hasta entonces el adaptador es «no medido».
- Aplicar la migración en el proyecto Supabase.
- Conectar WhatsApp y voz, cada uno con su C3 y su AISIA.
- Reemplazar el módulo en business-os por el paquete pineado.
- Publicar el paquete (gate humano).
- La sincronización periódica: la agenda quien consume la herramienta.
- Decidir qué datos de una persona salen hacia Google: lo decide el producto consumidor.
- Registrar el CLI como herramienta del agente o tocar `.claude/`, `AGENTS.md` o productos existentes: cada uno
  sería su propio CDC.

## Criterios de finalización

Los de la definición de hecho del goal, con su estado comprobado:

1. Suite verde con su conteo: **79/79** (corrida de nuevo el 2026-12-25), con los nueve casos que el goal pedía
   como mínimo (tres alcances, cambio de horario en una serie, token invalidado, conflicto de versión, espejo
   que falla tras aceptar el proveedor, credencial caducada, doble reserva concurrente, `sin-hueco`, tentativa
   que expira).
2. `npm run empaqueta calendario` en verde, también con React 19: consta en la nota de memoria; no se volvió a
   correr al redactar esta spec.
3. Recorrido de Playwright en `/laboratorio-calendario`: 5/5 pasos y nueve capturas en `evidencia.manifest.json`.
4. Ninguna superficie de la herramienta ni del laboratorio usa la llave que salta RLS: el `grep` del 2026-12-25
   solo la encuentra en dos comentarios que la descartan. La migración trae sus políticas por dueño.
5. `npm run validate` 32/32 tras el último commit (`70fc1c5`): consta en la nota de memoria.
6. Esta spec aprobada por el laboratorio.

## Dudas abiertas

- [NECESITA ACLARACIÓN: el goal exigía un reporte de decisiones, un «cómo podría estar mal» y un post-mortem. No
  hay ningún archivo en `docs/goals/` ni en el repo; solo quedan el README («Cómo está hecho») y la nota de
  memoria. ¿Se dan por registrados así, o hay que recuperarlos de la conversación del goal?]
- [NECESITA ACLARACIÓN: el goal pone el selector de calendarios y los filtros de actividad en la entrada de
  interfaz del paquete, pero viven en el laboratorio: el paquete no exporta ninguno. ¿Se acepta así o es deuda?]
- [NECESITA ACLARACIÓN: el goal pide simular errores 403 y 429 con reintento. El simulador no tiene un 403
  propio (un calendario de solo lectura da `solo-lectura`, sin prueba), y el adaptador de `gog` deja un 403 de
  permisos en `proveedor` genérico. ¿Basta con lo construido?]
- [NECESITA ACLARACIÓN: el goal pedía RLS «por dueño o por tenant» y se construyó solo por dueño. ¿Un negocio
  con varias personas sobre la misma agenda necesita la política por tenant antes de aplicar la migración?]
- [NECESITA ACLARACIÓN: el goal manda pinear la versión exacta donde se consuma, y los consumidores del repo
  (laboratorio, Recepción, centro de mando, clínica dental) importan el `dist` por ruta relativa, sin versión. ¿La regla rige
  dentro del monorepo?]
- [NECESITA ACLARACIÓN: con la credencial caducada, la escritura no se corta antes de llamar al proveedor: la
  salud dice `bloqueada` y cada intento vuelve a llamar y falla tipado. ¿Es lo que el goal quería decir con
  «bloquea la escritura»?]
- [NECESITA ACLARACIÓN: «a la altura de Google Calendar, Cal.com y Notion Calendar» no es medible y nadie lo
  midió. ¿Con qué criterio se acepta la interfaz?]
- [NECESITA ACLARACIÓN: arrastrar y estirar (RF-60) están en el código, pero ni las pruebas ni el recorrido los
  ejercitan: el recorrido mueve la serie con el editor. ¿Se exige una prueba antes de aprobar?]
- [NECESITA ACLARACIÓN: el goal prometía `npm run prueba:tools -- calendario`; la nota de memoria dice que ese
  comando no filtra por herramienta y la suite se corrió con su propio script. ¿Se corrige el goal-compiler,
  como proponía la nota?]
- [NECESITA ACLARACIÓN: no hay modelo de amenazas (C3) de la herramienta. ¿Hace falta uno propio antes de la
  prueba en vivo con `gog`, o basta con el de cada producto que la conecte?]
- [NECESITA ACLARACIÓN: el límite de 50 líneas por función que exigía el goal no se ha medido. ¿Se mide antes
  de aprobar?]
- [NECESITA ACLARACIÓN: los identificadores del paquete van en español (`Pluma`, `Lector`, `Reservas`), como en
  otras herramientas del repo, y el principio 8 de `docs/constitution.md` los pide en inglés. ¿Se acepta la
  excepción o se registra como deuda?]
