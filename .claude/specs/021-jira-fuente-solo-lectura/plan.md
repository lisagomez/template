# Plan 021 — Jira del cliente como fuente de solo lectura

> Hace el papel del PRP para esta spec. Diagnóstico de forma: **LOOP**, un solo ejecutor, todo dentro de
> `tools/plataforma` y del paquete semántico que ya recorre sus releases. **Estado: aprobado por el laboratorio el
> 2026-11-30**, el mismo día que la spec. D-3 se corrigió después de ese sí, y el laboratorio confirmó la corrección
> ese mismo día.
>
> **Mapa de lo que existe, leído el 2026-11-30 en `main` (eb3271a4):**
> - el contrato único (`src/contrato/tipos.ts`): cada herramienta declara entrada zod, efecto (`lee`, `escribe`,
>   `destructiva`), permiso y superficies; de ahí salen el MCP, el CLI y la Agent Card;
> - el catálogo común de permisos (`src/control/permisos.ts`): `datos:ingestar` («conectar fuentes») es del
>   `admin_datos`, y el rol `agente` solo tiene `datos:leer`;
> - los datos de un tenant entran como archivos a `<tenant>/fuente/datos/`; dbt los construye en DuckDB y MetricFlow
>   sirve las métricas por nombre; el overlay del tenant solo agrega, y el paquete semántico base viaja en el release;
> - el plano de control guarda de los secretos propios solo su sha256 (`migraciones/002`): **no hay sitio para un
>   secreto ajeno que haya que poder usar**, como el acceso a Jira;
> - las llaves del laboratorio viven fuera del repo (`~/.config/t25-plataforma/`, `src/laboratorio/llaves.ts`);
> - **ninguna fuente externa se conecta hoy**: los tenants salen de los CSV sintéticos de Golfo Norte.

## Módulos y requisitos que cubren

| Módulo | Dónde | RF |
|---|---|---|
| Jira simulado: OAuth, búsqueda, tableros, sprints y configuración de tablero, con un juego sintético fijado por sha256 y sus casos malos | `src/laboratorio/jira-simulado.ts` + `laboratorio/jira/` | RF-41, RNF-2 |
| Cliente de Jira: solo lectura, hosts de loopback, espera ante 429, distingue revocación de fallo temporal | `src/fuentes/jira/cliente.ts` (con `fetch` nativo inyectado) | RF-2, RF-26, RF-31, RF-34, RF-38 |
| Núcleo de cálculo: de los tickets leídos a métricas por nivel, sin identidades, con el mínimo de 3 personas | `src/fuentes/jira/metricas.ts` (funciones puras, sin red ni base) | RF-10 a RF-21, RF-24 |
| Conexión y credencial: consentimiento, comprobación de permisos concedidos, credencial cifrada y aislada | `src/fuentes/jira/conexion.ts` + `migraciones/005_fuente_jira.sql` | RF-2 a RF-7, RF-9 |
| Actualización: diaria y a mano, sin solaparse, el borrado gana, conserva ante fallo, marca lo viejo | `src/fuentes/jira/actualiza.ts` | RF-8, RF-28 a RF-35 |
| Desconexión: borrado en el acto y constancia con conteos | `src/fuentes/jira/desconecta.ts` | RF-36 a RF-38 |
| Herramientas `jira_*` en el contrato de la plataforma | `src/contratos/plataforma.ts` | RF-1, RF-22, RF-23, RF-26, RF-27 |
| Métricas de scrum en el paquete semántico, sin dimensión de persona | el proyecto dbt de Golfo Norte del Estudio (versión nueva del paquete, por release) | RF-15 a RF-20, RF-30, RF-33 |
| El Oráculo lee los mismos agregados y dice su fecha | `tools/oraculo-empresarial`: fase por planear cuando se cierre la duda 3 (D-10) | RF-25 |
| Aislamiento y salida | RLS de la migración 005, carpeta de datos por tenant, trazas | RF-4, RF-5, RF-39, RF-40 |

## Decisiones, y lo que se descartó

- **D-1 · Ninguna copia por ticket que dure.** Cada actualización lee de Jira los tickets de los proyectos elegidos,
  calcula en memoria y guarda **solo los agregados ya filtrados por el mínimo de 3**. Los tickets leídos se
  descartan al terminar. Así, RF-8 y RF-35 salen solos (lo que no está en Jira o en un proyecto elegido no entra en
  el siguiente cálculo), y al desconectar no queda ninguna fila por ticket que borrar. Descartado: una copia por
  ticket con sincronización incremental. Ahorraría llamadas, pero dejaría en la base del tenant filas por ticket
  sobre las que un `datos:sql` o una dimensión de MetricFlow podrían armar un grupo de una persona.
- **D-2 · Ventana de historia: sprints cerrados en los últimos 12 meses y los tickets abiertos.** Más historia es
  más llamadas por actualización (RNF-3). Cambiar la ventana es una constante. *Cambiado por el laboratorio el
  2026-12-02, tras TAR-20:* **6 meses**. Con 12, un área mediana gastaba 64.757 puntos por actualización y no cabía.
  La búsqueda por sprint queda solo para los sprints a caballo de la ventana.
- **D-3 · El mínimo de 3 se aplica en el conector, por nivel y también contra la resta.** Cada nivel (proyecto,
  tablero, sprint, etiqueta) se calcula y se filtra por separado, con su propio recuento de personas. Además se
  cumple siempre esta regla: **si a cualquier total visible se le restan sus partes visibles del mismo periodo, lo
  que queda tiene 0 personas o 3 o más.** En la práctica:
  - ningún total incluye un grupo suprimido. La velocidad de un tablero se calcula solo con sus sprints visibles y
    lo dice («3 de 4 sprints»), así que restar el total menos lo visible no despeja nada;
  - una etiqueta solo se ve si lo que queda fuera de ella en su proyecto y periodo también tiene 0 personas o 3 o
    más. Si no, restar el proyecto menos la etiqueta daría el grupo pequeño.

  La capa semántica **no suma** filas finas para dar un nivel grueso. El 3 es una constante del código, no
  configuración: ninguna superficie puede tocarla (RF-22). *Corregida después del sí del laboratorio del 2026-11-30:*
  la versión anterior dejaba la resta como riesgo residual que el laboratorio podía aceptar. No puede: el daño recae
  sobre los empleados del cliente, que no firmaron (límite de C5).
- **D-4 · Quién cuenta como persona del grupo**: quien tiene asignado hoy algún ticket del grupo en el periodo.
  «Sin asignar» no cuenta. La identidad se usa solo dentro del cálculo para contar, y nunca sale de él (RF-12,
  RF-13).
- **D-5 · Periodos**: el sprint para las métricas de sprint (velocidad, comprometido, arrastre); el mes natural para
  el tiempo de ciclo y el backlog por proyecto y por etiqueta.
- **D-6 · El tiempo de ciclo, en medidas que se pueden sumar**: suma de días y número de tickets (para la media) y
  un histograma de cubetas fijas (para la mediana y el percentil 85 aproximados). No se guarda la mediana de cada
  grupo, porque la mediana de varias medianas no es la mediana del conjunto.
- **D-7 · La credencial**: el refresh token del tenant, cifrado con AES-256-GCM. La llave vive fuera de la base y
  del repo, en `~/.config/t25-plataforma/llaves/` (igual que las de releases), y la tabla del secreto no se concede
  a `t25_superficie`. Solo el trabajo de actualización, declarado como job de plataforma (C7), la descifra.
  Descartado: guardar el token en claro bajo RLS, porque quien tiene la base tiene el Jira de todos los clientes.
- **D-8 · Solo hosts de loopback, en el código.** El cliente de Jira rechaza cualquier host que no sea `127.0.0.1`.
  Abrirlo a Atlassian es un cambio de código que espera a la AISIA de esta fuente, al C3 de salir de loopback y a
  un IdP real (RNF-2). Una prueba lo comprueba con un host real como sabotaje.
- **D-9 · Las herramientas van en el contrato de la plataforma**, no en un contrato propio: Jira no es un producto,
  es una fuente que usan el Estudio y el Oráculo. Son siete:
  - `jira_conectar` (escribe, `datos:ingestar`): empieza el consentimiento;
  - `jira_proyectos` (lee, `datos:ingestar`): lista los proyectos de Jira Software disponibles;
  - `jira_elegir_proyectos` (escribe, `datos:ingestar`);
  - `jira_actualizar` (escribe, `datos:ingestar`);
  - `jira_estado` (lee, `datos:leer`): conexión, última actualización correcta, antigüedad y último error;
  - `jira_metricas` (lee, `datos:leer`): las agrupaciones son una lista cerrada (proyecto, tablero, sprint, etiqueta)
    y pedir otra devuelve el mensaje de RF-23;
  - `jira_desconectar` (destructiva, `datos:ingestar`): exige persona, como toda `destructiva`.

  Ninguna escribe en Jira. Un nombre `jira_*` que no existe responde que la fuente es de solo lectura (RF-27).
- **D-10 · El Estudio primero, el Oráculo después** (duda abierta 3). El Estudio ya tiene la capa semántica donde
  viven las definiciones de las métricas, y el Oráculo leería después los mismos agregados. La fase del Oráculo se
  planea cuando el laboratorio cierre la duda.
- **D-11 · Actualización a mano con un intervalo mínimo de 10 minutos**, además de no lanzar una segunda mientras
  corre la primera. Protege la cuota de llamadas a Atlassian del tenant (O4). RF-29 se sigue cumpliendo, porque
  nadie espera a la diaria.
- **D-12 · Sin SDK de Atlassian**: `fetch` nativo y `node:crypto`. Ninguna dependencia nueva que pinear (O5).
- **D-13 · La cuota de Atlassian se reparte.** Con la cuota de partida, compartida entre todos los clientes, un
  tenant grande puede dejar sin servicio a los demás. Por eso:
  - cada tenant se actualiza a una hora fija propia, repartida en las 24 h;
  - cada tenant tiene un presupuesto diario de puntos, calculado con la fórmula de Atlassian;
  - un 429 de cuota global para todas las actualizaciones hasta su `Retry-After`.

  El simulado cobra puntos con esa fórmula, y TAR-20 mide cuántos tenants de qué tamaño caben. Si la medición dice
  que recalcular todo cada día (D-1) no cabe, la alternativa es congelar los periodos cerrados y recalcularlos una
  vez por semana. Eso **choca con RF-35** (un ticket borrado dejaría de pesar en hasta 7 días, no en la siguiente
  actualización), así que exigiría enmendar la spec. Antes del primer cliente real: pedir a Atlassian la cuota por
  cliente.
  *Decidido por el laboratorio el 2026-12-02, tras TAR-20:* la ventana baja a 6 meses (D-2), sin congelar nada, así que
  RF-35 no cambia. El presupuesto por tenant y día queda en 36.000 puntos para que quepa el área mediana. Al elegir
  proyectos se estima su coste con el conteo aproximado de Jira (`search/approximate-count`, con `read:jira-work`), y
  lo que no cabe no se deja elegir. Con eso caben unos 672 equipos pequeños o 48 áreas medianas al día. Una empresa
  grande (30.000 tickets al año) no cabe ni en una hora de la cuota de partida: espera a la cuota por cliente de
  Atlassian.
- **D-14 · Un 403 `invalid_grant` al refrescar cuenta como revocación** (RF-38): desconecta, borra y avisa al admin
  de que vuelva a conectar. Si la causa real fue un cambio de contraseña, no se pierde nada: con D-1 todo se recalcula
  desde Jira al reconectar. La causa que sí es nuestra, no guardar el token rotado, se evita guardándolo en la misma
  transacción en que se recibe, antes de usarlo. 5xx, 429 y fallos de red son temporales (RF-31).

## Lo que se lee de Jira

Comprobado el 2026-11-30 contra la referencia de Atlassian y sus dos OpenAPI (plataforma y Jira Software). Lo marcado
**[D]** se deduce de la referencia y no está escrito en ella; el simulado lo reproduce igual, y la primera conexión
real lo mide.

- **Tickets**: `GET/POST /rest/api/3/search/jql`, con JQL acotada por proyecto y ventana (D-2), `fields` explícito
  (sin él solo llega `id`) y paginación por `nextPageToken`. El `/rest/api/3/search` antiguo está en retirada: no
  se usa. Para el sprint se usa la misma búsqueda (`sprint = <id>`), no `/sprint/{id}/issue`, que trunca.
- **Transiciones y alcance del sprint**: `POST /rest/api/3/changelog/bulkfetch`, hasta 1000 tickets por llamada,
  filtrado a los campos de estado, sprint y estimación. `expand=changelog` de la búsqueda solo trae lo reciente.
  **Cada entrada trae a su autor y no hay forma de pedirla sin él**: se descarta en memoria y nunca se guarda
  (RF-12), y TAR-7 lo comprueba.
- **Tableros, sprints y estimación**: `GET /rest/agile/1.0/board?projectKeyOrId=…`, `GET /board/{id}/sprint` (con
  `state`, `startDate`, `endDate` y `completeDate`) y `GET /board/{id}/configuration` → `estimation.field.fieldId`.
  Esa configuración exige `read:board-scope.admin:jira-software` y, según la doc, quizá ser admin del proyecto. Si
  falla, el campo se busca en `/rest/api/3/field`; si tampoco aparece, «sin estimación» (RF-24). **No existe un
  endpoint público de velocidad ni de informe de sprint**: todo se calcula aquí. *Cambiado al construir el
  2026-12-02 (fase 5):* si la configuración no se puede leer, «sin estimación», sin buscar en `/rest/api/3/field`.
  Elegir el campo por su nombre o su tipo podría dar con otro y sacar velocidades falsas; sin dato es lo que pide
  RNF-4.
- **Proyectos**: `GET /rest/api/3/project/search?typeKey=software`. La doc no deja claro si ese parámetro filtra u
  ordena, así que también se filtra aquí por `projectTypeKey` (RF-9).
- **Categoría de estado**: `fields.status.statusCategory.key`. Las claves `new`, `indeterminate` y `done` solo
  aparecen en la referencia de Jira expressions; el ejemplo REST trae otras. Una clave desconocida no cuenta como
  ninguna categoría y se reporta. *Añadido el 2026-12-02, comprobado en el OpenAPI de Atlassian:* el changelog solo
  trae el id de cada estado, y la categoría de los estados pasados sale de `GET /rest/api/3/status`, que pide
  `read:jira-work` (ya está en la lista). Da solo los estados de flujos activos: uno retirado de todos llega sin
  categoría. `GET /rest/api/3/statuses/search` no se usa: exige `manage:jira-configuration`.
- **Permisos pedidos (RF-2)**: `read:jira-work` (búsqueda, changelog, proyectos y campos) y, como Jira Software no
  admite los clásicos, los granulares `read:board-scope:jira-software`, `read:board-scope.admin:jira-software`,
  `read:sprint:jira-software`, `read:project:jira`, `read:issue-details:jira` y `read:jql:jira`, más
  `offline_access` para el refresh token. **[D] Si una app puede mezclar clásicos y granulares se comprueba en la
  consola de Atlassian antes de la AISIA.** RF-3 compara el `scope` que devuelve el token con esta lista exacta:
  cualquier permiso fuera de ella, y por tanto cualquier escritura, impide conectar.
- **Refresh token**: rota en cada uso e invalida el anterior (con 10 minutos de gracia), y caduca a los 90 días sin
  uso. **La revocación por el usuario no está documentada.** Lo documentado es un 403 `invalid_grant` al refrescar,
  y también sale por cambio de contraseña o por no haber guardado el token nuevo. D-14 lo resuelve.
- **Límites de tasa**: 429 con `Retry-After` y `RateLimit-Reason`. Coste: 1 punto por llamada, más 1 por objeto y 2
  por cada usuario o grupo que devuelve. **La cuota de partida de una app es de 65 000 puntos por hora, compartidos
  entre todos sus clientes**; la cuota por cliente solo la da Atlassian tras revisar la app. La página anuncia que se
  aplica desde el 2026-03-02, pero no deja claro si ya se está aplicando. D-13 lo resuelve.

## Modelo de amenazas (C3)

**Activos.**
- **El refresh token de cada tenant.** Aunque solo tenga permisos de lectura, lee **todo lo que ve la cuenta que
  conectó**, también los proyectos no elegidos, los títulos, los comentarios y las identidades. Es el activo más
  caro del plan.
- La llave que cifra esos tokens.
- Los agregados de cada tenant.

**Fronteras.**
- El navegador del admin ↔ Atlassian, en el consentimiento.
- Atlassian → la plataforma, en la vuelta del consentimiento (en loopback, simulado).
- La plataforma → Jira: saliente y de solo lectura.
- Las superficies (MCP, CLI, A2A, web) ↔ los agregados del tenant del token.
- El Estudio → el proveedor del modelo, cuando su agente interpreta una frase sobre un tablero que muestra
  métricas de Jira.

| Atacante | Cómo muerde aquí | Control |
|---|---|---|
| O1 · Usuario malicioso | Un analista o un agente pide métricas por persona, o arma un grupo de una persona con una etiqueta («revisar-ana») | No hay identidades guardadas (RF-12). Las agrupaciones son una lista cerrada (D-9). El mínimo de 3 se aplica por nivel y en cualquier etiqueta (D-3). Sabotajes: métrica por persona, etiqueta de una persona |
| O1 · Usuario malicioso (por resta) | Resta el total de un tablero menos sus sprints visibles, o el de un proyecto menos una etiqueta, para despejar un grupo de 1 o 2 personas | La regla de la resta de D-3: ningún total incluye un grupo suprimido, y una etiqueta solo se ve si lo que queda fuera de ella tiene 0 personas o 3 o más. No es un riesgo que se pueda aceptar: el daño recae sobre quien no firmó. Sabotaje en TAR-6 |
| O1 · Inyección por contenido | Un nombre de sprint, de etiqueta o de proyecto con texto que intenta mover al agente del Estudio o al Oráculo | Los valores de Jira viajan como dato en los resultados de las herramientas, nunca como instrucción (RF-14). Sabotaje: una etiqueta y un nombre de sprint con instrucciones en el juego sintético |
| O2 · Contraparte deshonesta | Una vuelta de consentimiento falsificada que conecta el Jira de otro al tenant | OAuth con `state` de un solo uso atado a la sesión del admin (la guía de Atlassian lo exige; PKCE no lo documenta, así que no se promete). Sabotaje: una vuelta con un `state` ajeno |
| O3 · Fatiga | El admin acepta un consentimiento con permisos de escritura sin leerlo | La plataforma pide solo lectura (RF-2) y comprueba lo concedido: si hay escritura, no conecta (RF-3) |
| O4 · Abuso de cuota | Actualizaciones a mano repetidas, o un tenant enorme, agotan la cuota de Atlassian, que es **compartida entre todos los clientes**: el daño cae sobre los demás tenants | Ninguna en paralelo, intervalo mínimo (D-11), hora fija por tenant y presupuesto diario de puntos (D-13), y respeto de `Retry-After` (RF-34) |
| O5 · Cadena de suministro | Un SDK de Atlassian comprometido | Ningún SDK (D-12) |
| Fuga entre tenants | El token o los agregados de un tenant llegan a otro | RLS en la migración 005, una carpeta de datos por tenant, el tenant sale del token (spec 019). Sabotaje de RF-39 |
| Fuga por trazas | El token o un valor de Jira acaban en un span, un log o el reporte al laboratorio | Prueba que busca el token y los valores sintéticos en todo lo que la actualización exporta (RF-5, RF-40) |
| Robo de la base y de la llave | Quien tiene las dos lee el Jira de todos los clientes conectados | El token no puede escribir, la llave no vive en la base, y desconectar borra el token. Recomendación al cliente: conectar con una cuenta de Atlassian que solo vea los proyectos elegidos, porque el permiso de lectura de Atlassian no se limita por proyecto |
| Exposición | La vuelta del consentimiento o el MCP quedan abiertos a internet | Solo loopback (RNF-2 de la 019 y D-8) |

## Cobertura de los criterios de finalización

| Criterio | Cómo se cumple |
|---|---|
| Cada RF con prueba en verde contra el Jira simulado, y su sabotaje en rojo | Pruebas nuevas dentro de la suite de la plataforma, que ya corre en `validate` (RNF-8 de la 019): ningún gate nuevo, así que no hay CDC del padrón |
| Los sabotajes mínimos de la spec | Métrica por persona, bajar el mínimo, acceso con escritura, etiqueta con instrucciones, tenant que lee a otro, y desconectar y buscar lo que queda. Más los del C3: `state` ajeno, host real, token en trazas |
| `validate` completo tras el commit y en el CI | Fase final |
| Revisor fresco sin bloqueantes | Fase final, con quien no construyó |
| AISIA redactada como propuesta | Fase final, con `.claude/gobernanza/plantillas/aisia.md`; ningún Jira real antes de su firma |

## Gates y riesgos

- **Sin CDC de gates**: las pruebas entran en la suite existente de la plataforma. Si el paquete semántico cambia
  de versión, viaja en un release con su preflight, como cualquier otro.
- **Riesgo · el simulado no es Jira.** El juego sintético reproduce las formas documentadas, no las de un Jira
  real. La primera conexión real (después de la AISIA) es la que lo mide. Hasta entonces, «por medir». Lo que más
  puede fallar, por estar marcado **[D]** o mal documentado: las claves de categoría de estado, mezclar permisos
  clásicos y granulares, la revocación y si la cuota ya se aplica.
- **Riesgo · la cuota compartida** (D-13): sin la cuota por cliente de Atlassian, el número de tenants tiene un techo
  que TAR-20 mide.
- **Límite del mínimo de 3**: quien ya sabe qué hicieron dos de las tres personas de un grupo puede despejar a la
  tercera. Es el límite del umbral que fijó la spec, y además el admin del cliente ve en su propio Jira quién lleva
  cada ticket (C4 de la spec). La plataforma no suma por persona ni deja restar hasta un grupo de menos de 3.
- **Riesgo · el campo de story points** cambia de id entre proyectos y clientes. Se lee de la configuración de cada
  tablero; si no se encuentra, la velocidad sale «sin estimación» (RF-24), nunca cero.
- **Riesgo · equipos pequeños**: con menos de 3 personas no se ve nada (caso límite de la spec). Si el primer
  cliente es un equipo así, el producto no le sirve. Es la decisión del C4, no un fallo.

## Las dudas abiertas de la spec, en el plan

| Duda | Qué hace el plan mientras sigue abierta |
|---|---|
| 1 · ¿Un sitio por tenant? | Uno: la tabla de la fuente lleva el tenant como clave. Varios sitios es una migración expand |
| 2 · ¿48 h para «desactualizado»? | Una constante del código; cambiarla no toca nada más |
| 3 · ¿Estudio u Oráculo primero? | El Estudio (D-10). El Oráculo se planea al cerrarla |
| 4 · ¿La exportación de la baja lleva las métricas? | Lleva los agregados, que son del tenant; los tickets no existen en la plataforma (D-1) |
| 5 · ¿El Jira de los socios? | Nada real antes de la AISIA (RNF-2). Si el equipo tiene menos de 3 personas, no vería nada |
