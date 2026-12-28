# Plataforma t25: en qué quedamos

**Al día al:** 2026-12-27

> 27/12: **0.8.1**, rama `plataforma/renovacion-en-vuelo`: `renuevaAcceso` comparte la renovación en vuelo por base
> y tenant (dos a la vez rotaban el token de Jira dos veces y una se leía como «desconectado»), y una actualización
> descartada suelta su cerrojo. Detalle en `CAMBIOS.md`.

> 15/12, después: **construido el goal 1 del entregable** en la sesión «produccion». Está en el worktree
> `.claude/worktrees/plataforma-entregable`, rama `plataforma/entregable`: 10 commits, **sin push ni PR**. El prototipo
> va en la versión 6, en su enlace privado (https://claude.ai/artifact/S7hb6NJhvZvQdf9UwCwjAE). A mitad del goal el
> laboratorio pidió dos cosas:
> - **El Oráculo, el Estudio, Growth NOVA y Estratega 360 como un solo producto, alrededor de la estrategia del
>   cliente.** Cada workspace abre con su plan, y la red dental lee el plan, la medición, los anuncios y el manual en
>   una sola respuesta.
> - **El grafo y el ML en el Oráculo.** El Oráculo es determinista y la D-41 prohíbe el ML propio, así que el
>   laboratorio eligió mostrar el ML real: el aprendizaje bayesiano de Growth NOVA. Un ML propio pide spec o PRP y
>   revocar la D-41.
>
> El revisor fresco hizo dos pasadas y quedó cerrado. **El `validate` completo sobre el último commit (`c92c38c7`) no
> está confirmado**: su log vivía en `/tmp` y se perdió (los anteriores, 43/43). Las 18 decisiones del laboratorio
> están en «Lo que decide el laboratorio», en `docs/goals/plataforma-entregable-reporte.md` de esa rama. El goal 2
> solo arranca con «aprobado» en `-aprobacion.md`. La carpeta principal guarda copias sin versionar de
> `docs/goals/plataforma-entregable*`: hay que borrarlas antes de traer `main` cuando esta rama se fusione.

> 15/12: **compilado el /goal del entregable** (se lanzó el mismo día: ver arriba). El laboratorio quiere que la plataforma sea la herramienta
> con la que una agencia le entrega a cada cliente su trabajo: workspaces con la interfaz del Oráculo y del Estudio y un
> agente que conversa, analiza y propone, con una comunicación clara, limpia y pulcra. Decidió tres cosas:
> - **Verla antes de codificar = un prototipo publicado** (alta fidelidad, sintéticos, conversación guionizada, enlace
>   privado). El goal 1 se detiene ahí. El goal 2 lo construye y solo arranca con «aprobado» de su letra en
>   `docs/goals/plataforma-entregable-aprobacion.md` (la plantilla la deja el goal 1 en el worktree).
> - **Solo entra la agencia** (RF-113): el cliente recibe el entregable, no una cuenta. La spec 019 no se toca.
> - **Inventariado como activo y como producto**: manifiesto en `productos/` en blueprint con su fila en el índice;
>   el C4, en «falta».
>
> Spec `docs/goals/plataforma-entregable.md` (grafo de dos goals con gate humano en medio, plan compilado dentro),
> grafo `-grafo.json` y los dos bloques medidos en `-goals.md` (2132 y 2133 caracteres). Van en la rama
> `memoria/plataforma-entregable`, sin push. Worktree del goal: `.claude/worktrees/plataforma-entregable`, rama
> `plataforma/entregable`.
> Antes, el 15/12 entró la **0.8.0** (#445): la metadata de los workspaces en la D1 de cada tenant (`CAMBIOS.md`).

> 14/12: construida la **fase de workspaces** de la enmienda B2B2C (RF-106 a RF-116) y el **alta de un cliente por su
> contexto**. 205 pruebas y 42 sabotajes en rojo (eran 179 y 34).
>
> - **El alta ya no se escribe a ojo.** `tools/plataforma/src/alta/contexto.ts`: el contexto del cliente es un dato
>   tipado y `derivaIndice` una función PURA que saca su set con una razón por módulo. Las reglas son datos, no ifs.
>   La entrevista la hace el skill `alta-cliente`, que no elige el set: lo deriva. RF-65 lo decide el CATÁLOGO, no la
>   regla, así que marcar un módulo lo apaga solo. La firma recibe UN contexto, nunca una lista: RF-118 y RF-119 no son
>   una regla que se respeta, son algo que no se puede escribir.
> - **Workspaces** (migración 009): `t25.workspaces`, `t25.workspace_personas`, `workspace_id` en el índice.
>   `workspace_id` es `not null default ''` —el centinela es «el tenant mismo»— porque con NULL la clave primaria no
>   podría incluir la columna; así la MISMA política sirve para agencias y tenants directos. La asignación la comprueba
>   la base, no el token. Un disparador sustituye a la FK porque además valida que el workspace sea de ESE tenant.
> - **El contexto en la base** (migración 010, `t25.workspace_contexto`): entra lo que DECIDE —roles, tres booleanos y
>   CUÁNTAS decisiones recurrentes— y no el texto. Se auditó: de `decisionesRecurrentes` las reglas solo usan
>   `length > 0`, el contenido nunca entra en una condición. El texto y el giro viven en el documento firmado, porque
>   son de un tercero que no firmó (`GOBERNANZA.md` §5) y meterlos pide AISIA. Lo que lo hace cumplir es una prueba que
>   fija la LISTA EXACTA de columnas, no el comentario de la migración. Eso habilita `reDeriva`: «estrenamos un módulo,
>   ¿a qué clientes les toca?».
> - **El paso del alta**: `cli-alta-cliente.js`, con ensayo y `--aplica`. Escribe el workspace y su contexto, con
>   constancia. NO toca el índice ni asigna a nadie, y eso es el diseño: encender lleva firma, y sin fila en
>   `workspace_personas` no entra NADIE, tampoco el admin.
>
> **Decidido por el lado restrictivo, y es de las tres dudas abiertas del 05/12:** el admin de la agencia **no** entra a
> sus workspaces sin asignación. Abrirlo es una línea en `t25_priv.asignado`; descubrir una fuga, no. Cuando el
> laboratorio decida, el cambio va con su sabotaje.
>
> **Entrada del decision tree SIN aplicar**, como manda la convención: borrador en
> `docs/goals/plataforma-t25-propuestas/decision-tree-alta-cliente.md`. Hasta que se firme, el skill solo es alcanzable
> escribiendo `/alta-cliente`.
>
> **Lo que la idempotencia destapó:** aplicar la 009 dos veces borraba la FK de `indice_modulos` a `indice` y no la
> reponía —la reposición vivía dentro del bloque de la clave primaria, que en la segunda pasada ya se saltaba—, dejando
> la tabla sin integridad referencial EN SILENCIO. Un `if not exists` no lo habría cazado: la tabla sí existía.
> Arreglado y con prueba que aplica la migración dos veces.
>
> **Sin revisor fresco.** Los 8 sabotajes nuevos prueban los caminos que imaginó quien los escribió. Falta RF-117 a
> RF-119 (análisis por workspace), RF-120 (cobro), RF-124 a RF-128 (cierre y borrado con constancia, ahora con una
> tabla más que cubrir) y la AISIA del texto libre.

> 06/12: **0.7.0** (`./obs`, #417) y **0.7.1**. En la 0.7.1, `vacia()` espera los envíos que el reloj del trazador ya
> tenía en vuelo; antes, quien cerraba el colector justo después perdía esos spans sin error. Lo cazó el p95 del
> PRP-024 de Growth NOVA. 147 pruebas.

> 05/12: el laboratorio aprobó la **enmienda B2B2C de la spec 019** (RF-106 a RF-132). La agencia es el tenant y cada
> cliente suyo, un workspace. Solo entra la agencia, y cada persona solo a lo que tiene asignado. Los clientes nunca se
> cruzan, ni aunque acepten. Paga la agencia por workspace, el consumidor final no usa nada y el workspace de quien se
> va se borra con constancia. Al aprobarla pidió el glosario de la entrega alineado con la medición (RF-129 a RF-132),
> que construye el PRP-024 de Growth NOVA junto con los dos niveles en su almacén. Quedan tres dudas: si el admin de la
> agencia entra a todo, cuánto dura una suspensión y si un workspace cerrado se cobra. El plan de los workspaces en la
> plataforma está por hacerse.

> 04/12: el laboratorio aprobó la **enmienda de la spec 019** (RF-60 a RF-105): el índice de aplicaciones por tenant
> (lo que recibe cada cliente no se mezcla con otro; mismo release, diferencias solo en índice y ajustes), los ajustes
> del tenant y el análisis de anuncios de Growth NOVA. Construirla es la **fase 17 del PRP-020**, bloqueada por cinco
> dudas de la spec (la más delicada, «solo avisar» frente a RF-33), los PR de Growth NOVA, el CDC del prompt de la
> conversación y la AISIA de la voz. Rama `specs/019-enmienda-indice-ajustes`. El prototipo es la pestaña Ajustes del
> tablero bayesiano (artefacto) y la página «Pregúntale al tablero de Meta».

> 03/12: la fase 15 del PRP-020 («primer cliente real») es ahora la **spec 020**, en `main` por el #398. Ahí viven
> la llave real de releases y la guarda de runtime y modelos que aquí se aplazaron:
> [laboratorio-primer-cliente](laboratorio-primer-cliente.md).

> 28/11: **0.5.2** en `main` (#387). El laboratorio montó un laboratorio aparte en `~/code/t25`
> (datos y llaves ahí, el código es el del repo; lo maneja `~/code/t25/t25`). Destapó tres fallos de la misma clase, «el
> recorrido supone `~/.t25-lab`»: notas de release con versiones viejas en el informe del admin, el `ATTACH` del F2 a ruta
> fija y la evidencia versionada pisada por el F3. Están arreglados con prueba y contraprueba (`CAMBIOS.md`).

> 24/11: **0.4.4** en `main` (#355, con el #358: README de instalación y uso, SDD y PRP-020). Cierra N19, N20 y N22,
> los riesgos 14, 15 y 19 del reporte. El laboratorio aprobó el PRP-020 para las fases 8 a 11; las 12 a 15 siguen
> bloqueadas por firma. El avance de cada fase está en el propio PRP.

**Qué es.** `tools/plataforma`: llevar el Estudio y el Oráculo a clientes B2B (en su red, pool o silo) con contrato
único, releases firmados, sync con preflight en sombra y rollback por SLO, MCP remoto OAuth 2.1, A2A con sala de
aprobación humana, OTel sin contenido y grafo de soluciones. Goal `docs/goals/plataforma-t25.md`, en `main` desde el
**2026-11-22** (#350). Es un blueprint con el laboratorio completo: **todo en `127.0.0.1`, con tenants sintéticos;
no se publicó ni se expuso nada**. El IdP es sintético: demuestra el flujo, no autentica a nadie.

**Dónde mirar.** El estado de cada riesgo está en la tabla «Cómo podría estar mal» de
`docs/goals/plataforma-t25-reporte.md`, que es la fuente (aquí no se copia). Los borradores sin firmar están en
`docs/goals/plataforma-t25-propuestas/` (su `INDICE.md`). El veredicto lo escribió el propio revisor en
`tools/plataforma/evidencia/veredicto-revisor.md`: seis pasadas, cerró «sin bloqueantes y sin menores abiertos».
El laboratorio vive en `~/.t25-lab` y la llave en `~/.config/t25-plataforma/`, las dos fuera del repo.

## Lo que decidió el laboratorio (2026-11-22)

- **Firmados con «capa A basta»** (en `BITACORA-CDC.md`): el Oráculo 1.6.0 lee su contrato generado, y ese contrato
  entra al registro `generados` del padrón en vez de crear un gate nuevo.
- **La plataforma en el `validate`**: cerrado sin entrada, porque no es CDC (`prueba:tools` la corre por patrón).
- **Cloudflare como borde**: **decidido el 28/11 solo con sintéticos**: AISIA del borde firmada con su C3 dentro
  (`.claude/gobernanza/AISIA-borde-cloudflare.md`), spec 019 enmendada (RF-48, RF-57 a RF-59) y, sin entrada en la
  bitácora, porque en ese alcance no toca nada de C1. Lo que no puede salir de México va en el modo en su red. Para un
  cliente, otra revisión de la AISIA (TAR-27). Sin validar: RF-49 en la cuenta real, R2, coste y plan de pago.
  Las medidas se hicieron el **28/11** (fase 14 del PRP-020, avance en el propio PRP): cuenta nueva «t25-plataforma»
  en plan gratuito, R2 sin activar (pide tarjeta), token de 7 días, ya revocado y sin
  copia en la máquina. `cli-borde-real` crea, mide y borra todo; la cuenta quedó vacía. La «Default account» es la de la
  mesa del experto: el guion se niega a crear en una cuenta con recursos ajenos.
- **Publicar el MCP remoto y el A2A**: sin firmar hasta tener el C3, la AISIA de los agentes y un IdP real. Hasta
  entonces, todo en loopback.
- **La llave real de releases** y **la guarda de runtime y modelos en el release**: se aplazan al primer cliente real.
- **Spec 019** (retroactiva, de esta plataforma): el laboratorio aprobó la spec, el plan y las tareas el 2026-11-23
  con el número 018. El 24/11 decidió que el 018 se lo queda `018-motores-de-video`, que `main` cita desde el 19/11, y
  que esta pasa a 019. Las dos están en `main` (#375 y #370).

## Abierto

- **Lo decide el laboratorio:** firmar o no los borradores (C3 de cada superficie salvo el borde, AISIA de
  los agentes, la entrada del decision tree de `AGENTS.md` y la regla candidata `reconstruye-indice-1`). Sin esas
  firmas, nada sale de loopback.
- **Riesgo 4 (tareas A2A en memoria)**: medido el 24/11; la aprobación de una tarea perdida queda huérfana. El revisor
  fresco cazó que dos peticiones a la vez aplicaban dos veces: arreglado en 0.5.1. El laboratorio eligió aceptarlo hasta la fase 13 o la 15 del PRP-020, y persistir es condición de las
  dos. Firmado el 25/11 en `REGISTRO-RIESGO.md`.
- **N21 y el subpath `./superficies`**: cerrados en 0.4.5 (24/11, fase 9 del PRP-020). `pruebas/paquete.ts` importa
  cada subpath por el nombre del paquete: así un `exports` que apunta a un archivo inexistente ya no pasa en silencio.
- **Release 2.0.0** (25/11): Oráculo 2.0.0 y plataforma 0.5.0, aplicado en t-golfo, t-centro y t-norte. El 1.9.0
  quedó publicado y rechazado: declaraba como parche un cambio de contrato mayor (el CDC del 22/11 lo llamó «menor»).
  Desde 0.5.0 el constructor se niega a publicar eso. t-sureste sigue en 1.7.1 (celda congelada hasta el 21/12) y
  t-occidente en 1.1.0 (LTS). Los releases publicados no se rehacen.

## Lecciones que generalizan

- **Un sabotaje solo prueba el camino que alguien imaginó.** Los 29 sabotajes pasaban y el revisor entró por dos
  puertas que nadie había sembrado (A2A sin permiso, `task_id` entre tenants). El revisor fresco va DESPUÉS de la
  suite, no en su lugar.
- **Un rojo «explicado» no se descarta** hasta verlo en verde con la causa quitada: un fallo de carga escondió uno de
  versión (hallazgo 22).
- **`audita:secretos` lee TODAS las ramas locales**, también las de otras sesiones. El 24/11 dio rojo por un hex de 64
  en una rama ajena sin publicar (`optimiza/contexto`). Para probar que el rojo no es tuyo, corre la auditoría en
  `git clone --no-local --single-branch --branch <rama>`: si sale limpio, el rojo es de otra rama, no se toca y se avisa.
