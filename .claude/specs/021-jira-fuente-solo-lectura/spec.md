# Spec 021 — Jira del cliente como fuente de solo lectura: métricas de scrum por equipo, nunca por persona

> **Estado: aprobada por el laboratorio el 2026-11-30**, tal como se redactó ese día con `/spec-generator` tras una
> entrevista de seis preguntas, con lo que la redacción añadió sin preguntar (el mínimo de 3 que nadie baja, rankings
> fuera, solo Jira Software y Jira Cloud, el ticket reabierto, las 48 h). Las dudas abiertas siguen abiertas. Es **spec nueva, no enmienda de la 019**: la 019 registra lo que ya se construyó y
> sus enmiendas cambian un requisito aprobado; esta trae trabajo nuevo con su propio C4 (las personas de los equipos
> del cliente). Se apoya en la 019 (contrato único, tenants, aislamiento, solo loopback, solo sintéticos) sin cambiar
> ninguno de sus requisitos. El plan y las tareas vienen después de aprobarla. Lleva el 021 porque el 020 es de una
> spec que el laboratorio escribe en otra rama.
>
> Decisiones de la entrevista: (1) de los tickets, solo campos estructurados; (2) métricas de scrum, no de mesa de
> servicio; (3) nada por persona, y ningún grupo de menos de 3 personas a la vista; (4) al desconectar se borra todo;
> (5) los proyectos los elige el admin, uno a uno; (6) una actualización al día, y otra a mano cuando el admin la pida.

## Contexto y objetivo

Los clientes de Turno 25 llevan su scrum en Jira Cloud, y los socios del laboratorio también, junto con Confluence.
Los productos de la plataforma no lo ven: el Estudio de dashboards no puede pintar la velocidad de un equipo y el
Oráculo no sabe responder «¿cómo va el sprint?». Esta spec añade Jira como fuente de datos de solo lectura por tenant.
El admin conecta su sitio y elige qué proyectos entran. La plataforma calcula métricas de scrum por proyecto, tablero
o sprint, las usan el Estudio y el Oráculo, y cualquier agente del cliente las consulta por el contrato único.

El objetivo es que el cliente vea cómo trabaja su equipo sin que la plataforma pueda escribir en su Jira, sin copiar
lo que sus clientes escriben en los tickets y sin convertirse en una herramienta para medir a cada persona.

## Usuarios / actores

- **Admin de datos** del cliente (actor de la 019): conecta y desconecta Jira, elige los proyectos y pide una
  actualización.
- **Analista / editor**: usa las métricas en los tableros del Estudio.
- **Dirección / consulta**: pregunta al Oráculo por sus sprints y su backlog.
- **Agente no humano** del cliente: consulta las métricas por CLI, MCP o A2A con su credencial, sin poder escribir.
- **Las personas de los equipos del cliente**: aparecen en Jira como asignadas o autoras y no usan la plataforma. Son
  el tercero de esta spec (C4).
- **Atlassian**: aloja el Jira Cloud del cliente, concede el acceso y puede revocarlo.
- **El laboratorio**: construye, firma la AISIA de esta fuente y decide lo abierto.

## Historias de usuario

- H1: Como admin de datos quiero conectar el Jira de mi empresa con un acceso de solo lectura y elegir qué proyectos
  entran para que no entre nada que nadie haya decidido.
- H2: Como analista quiero la velocidad, lo comprometido frente a lo terminado, el arrastre entre sprints, el tiempo
  de ciclo y el backlog en mis tableros sin exportar nada de Jira a mano.
- H3: Como dirección quiero preguntar al Oráculo cómo va un sprint y saber de cuándo son los datos de su respuesta.
- H4: Como admin de datos quiero desconectar Jira y recibir constancia de que se borró todo lo copiado.
- H5: Como persona de un equipo del cliente, que no firmó nada, quiero que esta plataforma no sirva para medirme ni
  compararme a mí.
- H6: Como agente del cliente quiero consultar las mismas métricas por el contrato único sabiendo que no puedo tocar
  ningún ticket.

## Requisitos funcionales (criterios de aceptación en EARS)

**Contrato y conexión**

- RF-1: EL SISTEMA declarará las consultas de la fuente Jira en el contrato único de la plataforma, del que salen su
  CLI, su MCP y su Agent Card (spec 019, RF-1).
- RF-2: CUANDO el admin de datos conecta un sitio de Jira Cloud, EL SISTEMA pedirá a Atlassian solo permisos de
  lectura.
- RF-3: SI el acceso que concede Atlassian incluye algún permiso de escritura, ENTONCES EL SISTEMA no completará la
  conexión y dirá por qué.
- RF-4: EL SISTEMA guardará la credencial de Jira de cada tenant aislada de la de los demás tenants.
- RF-5: EL SISTEMA no devolverá ni mostrará la credencial de Jira por ninguna superficie, traza ni registro.
- RF-6: CUANDO se completa la conexión, EL SISTEMA no copiará ningún proyecto hasta que el admin de datos lo elija.
- RF-7: CUANDO aparece un proyecto nuevo en el Jira del cliente, EL SISTEMA no lo copiará hasta que el admin de datos
  lo añada.
- RF-8: CUANDO el admin de datos quita un proyecto, EL SISTEMA borrará todo lo copiado de ese proyecto.
- RF-9: EL SISTEMA ofrecerá para elegir solo proyectos de Jira Software.

**Qué se copia**

- RF-10: EL SISTEMA copiará de cada ticket solo su clave, proyecto, tipo, estado con su categoría, prioridad,
  estimación en story points, sprints, fechas de creación y resolución, transiciones de estado con su fecha, etiquetas
  y si tiene o no persona asignada.
- RF-11: EL SISTEMA no copiará el título, la descripción, los comentarios, los adjuntos ni los campos personalizados de
  texto de ningún ticket.
- RF-12: EL SISTEMA no guardará el nombre, el correo ni el identificador de cuenta de ninguna persona, sea la asignada
  o quien creó, comentó, vigila o movió de estado un ticket.
- RF-13: EL SISTEMA guardará de las personas solo cuántas distintas tuvieron tickets asignados en cada grupo y
  periodo.
- RF-14: SI un valor copiado de Jira contiene texto que parece una instrucción, ENTONCES EL SISTEMA lo tratará como
  dato y no cambiará su conducta por él.

**Métricas**

- RF-15: EL SISTEMA calculará por sprint la velocidad como la suma de story points de los tickets terminados dentro
  del sprint.
- RF-16: EL SISTEMA calculará por sprint lo comprometido al empezar frente a lo terminado al cerrar.
- RF-17: EL SISTEMA calculará por sprint el trabajo que pasa sin terminar al sprint siguiente.
- RF-18: EL SISTEMA calculará el tiempo de ciclo de cada ticket terminado, desde su primera entrada en la categoría
  «en curso» hasta su última entrada en «hecho».
- RF-19: EL SISTEMA calculará por proyecto el tamaño del backlog y la antigüedad de sus tickets.
- RF-20: EL SISTEMA agregará cada métrica solo por proyecto, tablero, sprint o etiqueta.
- RF-21: SI en un grupo tuvieron tickets asignados menos de 3 personas distintas en el periodo, ENTONCES EL SISTEMA no
  mostrará las métricas de ese grupo y dirá por qué.
- RF-22: EL SISTEMA no permitirá a ningún usuario ni agente del cliente bajar el mínimo de 3 personas por grupo.
- RF-23: SI se pide por cualquier superficie una métrica, un filtro, un orden o una respuesta sobre una persona
  concreta, ENTONCES EL SISTEMA lo rechazará y dirá que solo responde por proyecto, tablero, sprint o etiqueta.
- RF-24: SI a una métrica le falta la estimación de algunos tickets, ENTONCES EL SISTEMA dirá cuántos quedaron sin
  estimar y no los contará como cero.

**Oráculo y superficies**

- RF-25: CUANDO el Oráculo responde con datos de Jira, EL SISTEMA dirá la fecha y hora de la última actualización de
  esos datos.
- RF-26: EL SISTEMA no escribirá nada en Jira desde ninguna superficie.
- RF-27: SI un usuario o un agente pide crear, editar, mover, asignar, comentar o borrar un ticket, ENTONCES EL SISTEMA
  responderá que la fuente es de solo lectura.

**Frescura**

- RF-28: MIENTRAS la conexión esté activa, EL SISTEMA actualizará la copia una vez al día.
- RF-29: CUANDO el admin de datos pide una actualización, EL SISTEMA la hará sin esperar a la diaria.
- RF-30: EL SISTEMA mostrará junto a cada métrica la fecha y hora de su última actualización correcta.
- RF-31: SI una actualización falla, ENTONCES EL SISTEMA conservará los datos anteriores con su antigüedad real.
- RF-32: SI una actualización falla, ENTONCES EL SISTEMA avisará al admin de datos con el motivo y sin la credencial.
- RF-33: SI los datos tienen más de 48 h, ENTONCES EL SISTEMA marcará como desactualizadas las métricas que salen de
  ellos.
- RF-34: SI Atlassian limita la tasa de llamadas, ENTONCES EL SISTEMA esperará el tiempo que indique antes de
  reintentar.
- RF-35: CUANDO un ticket se borra en Jira o pasa a un proyecto no elegido, EL SISTEMA lo quitará de la copia en la
  siguiente actualización.

**Desconectar**

- RF-36: CUANDO el admin de datos desconecta Jira, EL SISTEMA borrará en ese acto los tickets copiados, las métricas
  calculadas y la credencial del tenant.
- RF-37: CUANDO termina el borrado por desconexión, EL SISTEMA entregará al admin de datos una constancia con los
  conteos de lo borrado y sin contenido.
- RF-38: SI Atlassian responde que el acceso fue revocado, ENTONCES EL SISTEMA tratará el tenant como desconectado.

**Aislamiento y salida del perímetro**

- RF-39: SI un tenant pide por cualquier superficie datos de Jira de otro tenant, ENTONCES EL SISTEMA devolverá cero
  filas ajenas.
- RF-40: EL SISTEMA no pondrá en trazas, registros ni en el reporte al laboratorio ningún valor copiado de Jira, solo
  conteos y estados.

**Laboratorio**

- RF-41: EL SISTEMA incluirá un Jira simulado con proyectos, sprints y tickets sintéticos fijados por sha256, que
  responde a las consultas que usa esta spec.

## Requisitos no funcionales

- **RNF-1 · Lo de la 019 vale aquí**: solo loopback, pineado, medido o «por medir», cada control con su sabotaje,
  revisión independiente, en el gate e idioma (RNF-2 y RNF-4 a RNF-9 de la spec 019).
- **RNF-2 · Solo el Jira simulado**: ningún Jira real, tampoco el de los socios (RNF-3 de la 019), hasta que el
  laboratorio firme la AISIA de esta fuente y se cumpla lo que la 019 exige para salir de loopback (C3 e IdP real).
- **RNF-3 · Llamadas a Jira medidas**: las llamadas por tenant y por día se miden contra el simulado y se declaran;
  sin medición, «por medir».
- **RNF-4 · Nulos, no ceros**: una métrica sin dato sale sin dato, nunca como cero.

## Casos límite

- **Un equipo de 1 o 2 personas**, como puede ser el de los socios: ni sus sprints ni su tablero se ven por separado.
  Si el proyecto entero tiene menos de 3, no se ve nada suyo y la pantalla lo dice. El mínimo no se rebaja para que
  aparezca.
- Un ticket reabierto (vuelve de «hecho» a «en curso»): su tiempo de ciclo llega hasta su última entrada en «hecho».
- Un ticket arrastrado varias veces: cuenta como arrastre en cada sprint que lo deja sin terminar.
- Estados con nombres propios del cliente: cuentan por su categoría de Jira (por hacer, en curso, hecho), no por su
  nombre.
- Un proyecto kanban, sin sprints: tiempo de ciclo y backlog sí. Velocidad, comprometido y arrastre no aplican, y se
  dice así, no como cero.
- El campo de story points cambia según el tipo de proyecto: si no se encuentra, la velocidad sale «sin estimación».
- Un sprint abierto o futuro no entra en la velocidad hasta que cierra.
- Una etiqueta con nombre de persona (por ejemplo «revisar-ana»): agrupar por ella sigue sujeto al mínimo de 3
  personas (RF-21).
- Una etiqueta o un nombre de proyecto con texto que parece una instrucción: es dato (RF-14).
- Atlassian caído o con un error temporal: no se borra nada (RF-31). Solo la revocación desconecta (RF-38).
- El admin que conectó pierde su cuenta en Jira: Atlassian revoca el acceso y el tenant queda desconectado (RF-38).
- Una actualización a mano mientras otra está en curso: no se lanza una segunda.
- Desconectar durante una actualización: el borrado gana, y la actualización en curso no escribe nada después.
- Quitar un proyecto y volver a añadirlo: se copia otra vez desde Jira, como la primera vez.

## Impacto sobre terceros (control C4)

Respuesta a «¿a quién puede dañar esto funcionando bien, sin ningún atacante?», de la entrevista del 2026-11-30;
**la confirma el laboratorio al aprobar**:

- **Las personas de los equipos del cliente.** Con la persona asignada, cada métrica de scrum se podría sacar por
  persona: velocidad, tiempo de ciclo o arrastre de cada una. Eso sirve para evaluar, comparar o despedir a gente que
  no firmó nada: firma el cliente, no sus empleados. **Es daño sobre quien no firmó**, así que no se cubre con el
  registro de riesgo; se rediseñó: RF-12 y RF-13 (ninguna identidad, solo cuántas personas), RF-20 a RF-23 (solo por
  grupo, nunca por persona, mínimo de 3 que nadie baja). Queda un resto: el admin del cliente ve en su propio Jira
  quién lleva cada ticket, y con una clave de la plataforma puede buscarlo allí. La plataforma no suma por persona;
  Jira sigue siendo de quien lo paga.
- **Los clientes del cliente**, que escriben en los tickets por correo o por el portal: su texto no se copia (RF-11).
  Queda que una etiqueta o el nombre de un proyecto lleve un dato suyo; se copian como dato y no salen en trazas ni en
  el reporte (RF-40).
- **El cliente mismo**, si decide con una métrica mal calculada: un campo de estimación que no se encuentra y sale
  como cero, o datos viejos que parecen de hoy. Lo mitigan RF-24, RF-30, RF-33 y RNF-4.
- **Los equipos, presionados por su velocidad**: es la presión de cualquier tablero de scrum. Esta spec no la agrava:
  los rankings entre equipos y las alertas de rendimiento quedan fuera de alcance.
- **Salida del perímetro**: lo copiado sale del Jira del cliente hacia la plataforma, y lo que el Oráculo responde
  pasa por el proveedor del modelo. Solo campos estructurados, ninguna identidad, y en loopback con el simulado hasta
  la AISIA (RNF-2).

## Fuera de alcance

- **Métricas, filtros, órdenes o respuestas por persona.** No es firmable: el daño recae en quien no firmó (límite de
  C5).
- Métricas de mesa de servicio (SLA, primera respuesta, resolución por prioridad) y proyectos de Jira Service
  Management.
- El título, la descripción, los comentarios, los adjuntos y los campos de texto de los tickets, y buscar en ese
  texto.
- Rankings entre equipos y alertas de rendimiento.
- Escribir en Jira por cualquier superficie.
- Confluence: es otra fuente y otra spec.
- Actualizar en minutos: exige que la plataforma reciba llamadas desde internet, y eso espera a C3, AISIA e IdP real.
- Jira Data Center o Server, en las máquinas del cliente: solo Jira Cloud.
- Conservar métricas o histórico después de desconectar.
- Un Jira real, tampoco el de los socios, antes de la AISIA de esta fuente (RNF-2).
- Publicar fuera de `127.0.0.1` (spec 019).
- La skill `jira` del agente del laboratorio: es otro producto, solo para el laboratorio y con su propio CDC. La
  plataforma no la usa.

## Criterios de finalización

- Cada RF con su prueba en verde contra el Jira simulado y su sabotaje en rojo (RNF-6 de la 019). Entre los
  sabotajes, como mínimo: pedir una métrica por persona, bajar el mínimo de grupo, un acceso con permiso de escritura,
  una etiqueta con instrucciones, un tenant que lee el Jira de otro, y desconectar y buscar lo que quede.
- `npm run validate` completo en verde tras el commit, también en el CI.
- El veredicto del revisor fresco, sin bloqueantes.
- La AISIA de esta fuente redactada como propuesta, para que el laboratorio decida antes de conectar un Jira real.

## Dudas abiertas

- [NECESITA ACLARACIÓN] ¿Un sitio de Jira por tenant o varios? La spec asume uno.
- [NECESITA ACLARACIÓN] ¿48 h para marcar «desactualizado» (RF-33)? Es propuesta de la redacción, no salió de la
  entrevista.
- [NECESITA ACLARACIÓN] ¿Qué usa primero los datos: el Estudio, el Oráculo o los dos?
- [NECESITA ACLARACIÓN] En la baja de un tenant (RF-54 de la 019), ¿la exportación lleva sus métricas de Jira? La
  copia de tickets no hace falta: el original sigue en su Jira.
- [NECESITA ACLARACIÓN] El Jira de los socios es real: ¿será el primer caso real, después de la AISIA? ¿Cuántas
  personas tiene el equipo? Con menos de 3, el mínimo de grupo no deja ver nada.
