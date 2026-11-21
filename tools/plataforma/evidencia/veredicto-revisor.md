# Veredicto del revisor fresco: plataforma t25

> Nota del constructor (única edición a este archivo): las menciones del código de error en mayúsculas se
> escribieron partidas («T»+«25») porque `verify:gobernanza` prohíbe esa forma en el árbol. Ninguna otra palabra se tocó.

- **Revisado**: rama `plataforma/t25`, HEAD `b9abe341`, base `origin/main` local `abaee691` (sin `git fetch`: nada sale de la máquina).
- **Fecha**: 2026-11-21, 07:40–08:15 (hora local).
- **Quién**: un agente que no construyó nada de esto. Volví a correr cada cosa desde cero. No leí los archivos de evidencia del constructor para dar nada por bueno.
- **Lo que no toqué**: ningún archivo del repo salvo este; ni commit, ni push, ni PR; nada de red externa. Corrí sin `OPENROUTER_API_KEY` (gasto 0 USD) y no imprimí ningún secreto.
- **Árbol de trabajo**: durante la revisión, el constructor editó `docs/goals/plataforma-t25-reporte.md` a las 07:49 (`M` en `git status`). Yo no lo toqué, y `tools/` sigue idéntico a HEAD.

## 1. Comandos corridos y resultado

| # | Comando | Resultado |
|---|---|---|
| 1 | `cd tools/plataforma && npm run prueba` (compila antes) | **34/34 en verde**, 0 fallos, 15.5 s, exit 0 |
| 2a | `node dist/laboratorio/servidor.js > /tmp/t25-revisor-servidor.log 2>&1` (en segundo plano, sin llave) | `"listo":true` en ~20 s. Runtimes `t-golfo@1.7.0 · t-centro@1.7.0 · t-norte@1.7.0 · t-occidente@1.1.0` |
| 2b | `node evidencia/sabotajes.ts` (con el laboratorio arriba) | **29/29 sabotajes en rojo**, exit 0 (filas 27-29 contra las superficies vivas) |
| 3 | `node dist/laboratorio/cli-f2.js` (una sola vez) | **16/16 cuadran**, exit 0. 401 con `resource_metadata`, audiencia ajena 401, `tools/list` por rol (dirección 10, analista 17, admin_datos 14, auditor 0, admin_org 10), fuga 0·0·0·0, argumento `tenant` ignorado, ATTACH rechazado, cuota: 429 en la petición 120 |
| 4 | `node dist/cli.js genera-contratos` (sin `--aplicar`) | `✓ igual tools/oraculo-empresarial/src/contrato.generado.json`, exit 0. El árbol no cambió |
| 5a | `ss -ltnp` | Los 9 puertos del laboratorio (7401, 7410, 7420, 7430, 7440 y los 4 runtimes en puertos efímeros) están en **127.0.0.1**. Nada en 0.0.0.0 |
| 5b | Sondas propias por el MCP remoto: token real del IdP (código + PKCE) como `analista@<t>` y `oraculo_sql … MATCH '"<clave>"'` | Matriz 4×5: cada tenant ve **solo su clave** (2 filas) y **0 filas** de las otras 4. `tenant`/`tenant_id` en argumentos, cabeceras `x-t25-tenant`/`x-tenant`, `?tenant=` y un `x-t25-interno` inventado: 0 filas ajenas. `pragma_database_list`: solo la base propia. `oraculo_preguntar` sin la clave en la pregunta: solo la propia. Si la clave va dentro de la pregunta, la respuesta la repite como eco de la pregunta, y eso no es fuga |
| 5c | Token de **agente** (`agente-soporte@t-golfo`, client_credentials, aud A2A) → `POST :7420/sala/decide` | **403** «solo una persona con solucion:aplicar decide». Con un cuerpo que dice `tipo: persona`: 403. Con un token de agente de audiencia MCP: 401. Una persona sin `solucion:aplicar` (analista): 403. El aprobador de otro tenant sobre un mensaje de t-golfo: 400 «no existe el mensaje» |
| 5d | Análisis de los 981 spans de `~/.t25-lab/obs/trazas.jsonl`, incluidos los de mis sondas (que mandaron SQL, preguntas y claves) | **0** claves internas, 0 RFC, 0 `¿`, 0 importes y 0 campos `prompt`/`pregunta`/`sql`/`texto`. Las únicas «SELECT» son `db.operation.name`. Los `status.message` son solo códigos (`«T»+«25-DAT-004»`…). Las claves de atributo son todas de la lista blanca |
| 5e | `git diff --name-only origin/main...HEAD` (137 archivos) y búsqueda de PEM/OpenSSH privada, JWK `d`, JWT, `sk-or-`/`sk-`/`ghp_`/`AKIA`/`sb_secret_`, `OPENROUTER_API_KEY=` y los **8 secretos reales del laboratorio** (secretos de credenciales, `d` de las llaves del IdP y de la tarjeta, cuerpo de las privadas SSH) | **0 apariciones**. La única `ssh-ed25519` (`pruebas/release.ts:94`) es una pública de relleno (`…FakeFake…`) |
| 5f | Copia de `~/.t25-lab/registro` y un bit cambiado en **cada** archivo del release 1.7.1. Verificación con `verificaRelease` + `fuenteDirectorio` + `leeAncla(~/.config/t25-plataforma/firmas-permitidas)` | Intacto: **verde** (firmado por `release@t25-lab`). Las 3 `.tgz`, las 2 migraciones `.sql`, la procedencia y el SBOM: **rojo** («no es el que fija el manifiesto firmado»). `release.json`: rojo (firma). Puntero de canal editado: rojo. Instalado más nuevo: rojo («nunca hacia atrás»). `.sig` con el bit en la armadura: verde (ver N3) |
| 6 | Lectura de `src/superficies/*.ts`, `src/sync/agente.ts`, `src/control/*.ts`, `src/runtime/*.ts`, `src/obs/colector.ts`, `migraciones/*.sql` y el SDK `@a2a-js/sdk@1.3.0`, con sondas vivas de cada sospecha | 2 bloqueantes y 5 menores (abajo) |
| — | Parada: `kill -TERM` al PID que escuchaba en :7410 (467575) | Servidor y sus 4 runtimes detenidos. Puertos 7401–7440 libres |

## 2. Hallazgos

### BLOQUEANTE 1: el frente A2A ejecuta cualquier herramienta sin comprobar su permiso (RBAC saltado, irreversible sin persona, presupuesto fail-closed saltado)

**Qué pasa.** En `src/superficies/a2a.ts:84-88`, toda skill que no sea `plataforma.aplicar_solucion` se reenvía al runtime (`POST <runtime>/mcp` con el secreto interno). En ningún paso se mira `a.permisos`, ni si la skill está en la Agent Card. El runtime no filtra: `src/runtime/servidor.ts:194` llama a `atiendeMcp(rt, p, info)` sin `visibles`, porque confía en la superficie. El MCP remoto sí filtra (`mcp-remoto.ts:112-114`); el A2A no. Con eso caen tres afirmaciones:
- «un permiso nuevo se declara una vez y lo entienden el MCP remoto, el A2A, la web y el sync» (`control/permisos.ts`);
- «Toda acción irreversible sobre un tenant pasa por aprobación humana» (RESTRICCIONES);
- el presupuesto fail-closed del agente (DoD 4), que solo vive en `mcp-remoto.ts:71-85`.

**Reproducido en vivo** (agente `agente-soporte@t-golfo`, alcance `datos:leer, cambio:proponer`):

| Camino | Lo que debería pasar | Lo que pasó |
|---|---|---|
| MCP `tools/call oraculo_sql` | negado | `-32602 herramienta desconocida` ✓ |
| A2A `SendMessage` con `{skill: 'oraculo.oraculo_sql', datos: {sql}}` (exige `datos:sql`) | negado | **`TASK_STATE_COMPLETED`**, artefacto con `sqlEjecutado` y filas |
| A2A `oraculo.oraculo_confirmar_freno` (exige `cambio:confirmar`, IRREVERSIBLE), con un id inexistente a propósito | negado | **llega a la herramienta**: «No existe la propuesta revisor-no-existe.» |
| A2A `plataforma.agente_tablero` (exige `tablero:editar`, gasta LLM) | negado | **llega al runtime**: «modelo no disponible». Solo lo paró que no hubiera llave; la guardia de presupuesto no se consultó |
| A2A `estudio.fijar_oficial` (exige `metrica:aprobar`) | negado | **llega a la herramienta** (error de esquema por los args vacíos) |
| Persona `auditor@t-golfo` (solo `bitacora:leer`: el MCP le anuncia **0** herramientas), A2A `oraculo.oraculo_sql` | negado | **`TASK_STATE_COMPLETED`** con filas |

**Cómo se vuelve irreversible sin persona** (no lo ejecuté: es irreversible). `oraculo_proponer_cambio` (permiso `cambio:proponer`, que el agente sí tiene) devuelve la cita exacta en su mensaje, y la cita es determinista: `CONFIRMAR <id>` (`tools/oraculo-empresarial/src/mcp.ts`, caso `oraculo_proponer_cambio`; `almacen/sqlite-local.ts:760`). Por el A2A, el mismo agente llama después a `oraculo.oraculo_confirmar_freno {idPropuesta, citaUsuario: 'CONFIRMAR <id>'}` y el cambio queda en firme. `oraculo.oraculo_sincronizar_cloudflare` (`datos:sacar`, C4) está igual de expuesta. No la llamé.

**Cómo reproducir.** Con el laboratorio arriba, toma `tokenDeAgente(id, secreto, 'http://127.0.0.1:7420/a2a')` de `dist/laboratorio/cliente.js` y haz `POST http://127.0.0.1:7420/a2a`, cabecera `a2a-version: 1.0`, con el cuerpo `{"jsonrpc":"2.0","id":1,"method":"SendMessage","params":{"message":{"messageId":"<uuid>","role":"ROLE_USER","parts":[{"data":{"skill":"oraculo.oraculo_sql","datos":{"sql":"select count(*) n from indice_busqueda where indice_busqueda match '\"GOLFO-7Q3\"'"}}}]}}}`. Responde `TASK_STATE_COMPLETED`.

**Arreglo sugerido.** El A2A debe resolver el permiso con el mismo `PERMISO_DE` que el MCP y exigir `a.permisos.has(permiso)`, además de que la skill esté en la Card. Mejor aún si llama a la misma función del MCP remoto (DRY: cuotas, presupuesto y bitácora incluidos). Como defensa en profundidad, el HTTP interno del runtime debería recibir y aplicar `visibles`. Falta también un sabotaje vivo por cada combinación «superficie × permiso»: la suite de 29 no prueba el A2A con permisos.

### BLOQUEANTE 2: aislamiento de tareas A2A entre tenants. Con `task_id` (snake_case), otro tenant toma la tarea, lee el plan y puede ejecutar el plan aprobado en su propio runtime

**Qué pasa.** El chequeo de dueño (`a2a.ts:121-124`) toma el id de `params.id` o de `params.message.taskId`. Pero el SDK pineado (`@a2a-js/sdk@1.3.0`, `Message.fromJSON`) acepta también `task_id`. Si el id llega como `params.message.task_id`, `idTarea` queda vacío, el chequeo no corre y el SDK carga la tarea ajena igual. Después, en `execute`:
1. `tareas.duenos.set(rc.taskId, c.tenant)` (línea 70) **sobrescribe** al dueño con el tenant del atacante;
2. `pendientes.get(rc.taskId)` encuentra el plan del otro tenant, y se llama `aplicaSolucion(…, previo, d, ctx)` con `d = o.destino(c.tenant)`, **el runtime del atacante**;
3. `aplicaSolucion` no comprueba `p.plan.tenant === c.tenant`.

**Reproducido en vivo** (agentes de soporte de t-golfo y t-centro, cada uno con su credencial real):

```
t-golfo crea su tarea aplicar_solucion        → INPUT_REQUIRED · plan ecf9825e03f1 (mensaje msg_95223fb7-074)
t-centro GetTask {id}                         → -32001 «no encontrado»   (lo que probó el constructor: ✓)
t-centro SendMessage message.taskId = T       → -32001 «no encontrado»   ✓
t-centro SendMessage message.task_id = T      → INPUT_REQUIRED «sin aprobación humana para el plan ecf9825e03f1» · la tarea ES la de t-golfo
t-centro GetTask {id: T} después              → LA VE · artefacto `plan` con tenant=t-golfo, incidente, mensaje de la sala, sha256, ranking
t-golfo (el dueño real) GetTask {id: T}       → -32001 «no encontrado»: perdió su propia tarea
```

**Lo que falta para el daño completo** (no lo ejecuté: exige una aprobación humana y es una acción sobre un tenant). Si `aprobador@t-golfo` aprueba `msg_95223fb7-074` en la sala, el siguiente `SendMessage` de t-centro con `task_id = T` aplica el plan aprobado **en el runtime de t-centro** y registra en el grafo una aplicación «verificada» de t-golfo, con la aprobación y la traza de t-golfo. La aprobación de una persona de un tenant acaba moviendo otro tenant. Las operaciones están acotadas a la lista cerrada (`reconstruye_indice`), pero el control (aprobación atada a tenant, plan y sha256) queda saltado en su eje de tenant. Esto también desmiente el reporte: «la fuga es 0 por SQL, MCP, **A2A**, web y D1» (`docs/goals/plataforma-t25-reporte.md:89`).

**Arreglo sugerido.**
- Decidir el dueño **después** de que el SDK interprete la petición, dentro de `execute`: si `duenos.has(rc.taskId)` y el dueño no es `c.tenant`, «no existe», y nunca sobrescribirlo.
- Para leer el id sin depender del formato, pasar los parámetros por `SendMessageRequest.fromJSON`/`GetTaskRequest.fromJSON` en vez de leer el JSON crudo.
- En `aplicaSolucion`, exigir `p.plan.tenant === c.tenant` y usar `destino(p.plan.tenant)`.
- Agregar el sabotaje «otro tenant con `task_id`» a la suite.

### MENOR 1: el colector OTLP (:7440) no autentica a nadie, y un cuerpo inválido tumba el laboratorio entero

`src/obs/colector.ts:18-31` no pide secreto. Cualquier proceso local puede añadir spans con atributos de la lista blanca (`t25.tenant`, `t25.error.huella`, `t25.error.codigo`). `ingiereIncidentes` (`laboratorio/servidor.ts:144-153`) convierte esos spans en **incidentes del grafo append-only de cualquier tenant**, y como el grafo es append-only no se pueden borrar. El ranking y los planes los usan (`plan.incidente`). Además, `JSON.parse` está fuera de `try`, y en `src/` no hay ningún manejador de `unhandledRejection`. Lo probé sobre una instancia **aislada** del colector (puerto efímero, archivo temporal, sin tocar el laboratorio): el span inyectado devuelve HTTP 200 y se guarda con `t25.tenant` y `t25.error.huella`; `POST /v1/traces` con el cuerpo `{no-json` mata el proceso (`SyntaxError … colector.js:18`, exit 1). En el laboratorio, ese proceso es el mismo que sirve IdP, MCP, A2A y web. `/sala/decide` (`a2a.ts:111`) tiene el mismo `JSON.parse` sin `try`; lo alcanza cualquier persona con `solucion:aplicar`. Es solo loopback, pero es exactamente un «HTTP interno sin secreto».

### MENOR 2: la congelación por error budget falla abierta si falta el estado de la celda

Esto es `src/release/verifica.ts:19-22`: «Sin archivo: no congelada». Lo reproduje sobre una copia del registro. Celda `pool-9` congelada y firmada: `congelada: true`. Quitando solo la `.sig`: `true` («ante la duda, congelada»). Quitando **estado y firma**: **`congelada: false`** («sin estado publicado»). Quien controle la copia del registro (un espejo, o el proxy de «la única salida») descongela un anillo simplemente quitando dos archivos. Eso choca con «El agente no puede saltarse la congelación» y con el «ante la duda, congelada» de la firma mala. El sabotaje 25 solo prueba un estado falsificado, no uno ausente. Arreglo: que el puntero firmado del canal, o un snapshot firmado al estilo TUF, enumere el estado de cada celda, y que la ausencia de una celda que el snapshot declara cuente como congelada.

### MENOR 3: el oráculo de la suite de sabotajes tiene dos puntos ciegos

- `evidencia/sabotajes.ts:37`: si un sabotaje **lanza** una excepción (también por un fallo de preparación), la fila cuenta como «✓ rojo, el control lo paró». Hoy ninguna fila cayó ahí: no aparece ningún «lanzó:». Pero un sabotaje roto se lee igual que un control sano. Debería contar como fallo, o al menos como «indeterminado».
- La fila 22 («L13 simulacro: un archivo cambiado en el respaldo restaurado») es una tautología. Comprueba que `huellaArbol` cambia cuando cambia un archivo, pero no corre la verificación de la restauración que dice probar.

### MENOR 4: dependencia no declarada en un entry point empaquetado

`src/superficies/mcp-remoto.ts:13` y `a2a-solucion.ts:10` importan `../../../sala-a2a/dist/index.js`, una ruta fuera del paquete. `package.json` no declara `@tu-scope/sala-a2a` ni como dependencia ni como peer. Instalado desde el tarball, `./superficies` solo resuelve por coincidencia de rutas (`node_modules/@tu-scope/sala-a2a`), si la otra herramienta resulta estar instalada. Eso choca con el contrato de `docs/EMPAQUETAR-HERRAMIENTA.md`. La comprobación que hice fue mirar el contenido del tarball `plataforma-0.3.0.tgz` del release 1.7.1: no instalé el paquete.

### MENOR 5: el laboratorio vivo no ejecuta el runtime de HEAD

Los runtimes vivos corren desde `ranuras/1.7.0/…`, y lo que emiten es `«T»+«25-DAT-004»` en mayúsculas: los 13 spans de error, incluidos los de mis sondas de las 08:05. HEAD, en cambio, emite `t25-<área>-<n>` (`src/obs/errores.ts:23`, punto 11 del reporte y DoD 6). El canal `estable` apunta a 1.7.1, que el propio reporte (punto 10) declara construido con cambios sin commit. Las superficies (IdP, MCP, A2A, web) sí corren el `dist` de HEAD. Así que la evidencia «viva» mezcla procedencias: el formato del error visible de la DoD 6 no está demostrado en vivo con el código de HEAD. Está declarado a medias.

### NOTAS

- **N1, el IdP sintético no autentica personas** (declarado en `idp.ts`). Cualquier proceso local obtiene un token de `aprobador@<tenant>` sin ningún secreto; lo comprobé (token de largo 494). Así que, en el laboratorio, «solo una persona aprueba» se reduce a «solo quien elige a un aprobador en la lista». El candado del token (`tipo === 'persona'`, firmado por el IdP) es correcto. Qué IdP real va es decisión del laboratorio.
- **N2, cuotas.** En el MCP, la cubeta «por credencial» usa el `jti`, y para una persona el `jti` es aleatorio en cada token: pedir un token nuevo la reinicia, y solo queda el tope por tenant (600/min). El A2A no tiene cuotas.
- **N3, armadura SSH.** `verificaSshsig` acepta basura en la armadura: el último `-` del `END SSH SIGNATURE` cambiado a `,` verifica. No tiene impacto, porque el blob firmado no cambia, pero OpenSSH lo rechazaría. Además, el mensaje de error repite bytes crudos (`hash sha4�2 no admitido`).
- **N4, permisos de archivo.** `~/.t25-lab/obs/trazas.jsonl` está en modo 644; las credenciales y llaves, en 600/700. No lleva contenido de negocio.
- **N5, informe del sync.** `src/sync/agente.ts:119-120` reutiliza el informe guardado en disco sin recomputar su `sha256`. Queda fuera del modelo de amenazas (quien escribe en el directorio del tenant ya lo controla), pero conviene declararlo.
- **N6, aprobación del sync.** `verificaAprobacion` no exige `tipo === 'persona'`; descansa en que ningún rol no humano tenga `release:aprobar`, lo que hoy es cierto. Falta esa defensa en profundidad.
- **N7, alcance de `genera-contratos`.** Solo fija en el repo el contrato del Oráculo. El del Estudio y el de plataforma se generan al construir el release.
- **N8, efectos de mis sondas en el laboratorio.**
  - Entradas de bitácora en t-golfo, t-centro, t-norte y t-occidente.
  - 4 incidentes nuevos en el grafo, por los errores de mis llamadas (ATTACH de `cli-f2`, `confirmar_freno` con id inexistente, `agente_tablero` sin llave y `fijar_oficial` con args vacíos).
  - Un mensaje pendiente en la sala de t-golfo (`msg_95223fb7-074`). Su `pendiente` vivía en la memoria del servidor y desapareció al pararlo, así que aprobarlo ahora no aplica nada.
  - Nada irreversible ejecutado y ninguna decisión tomada en la sala.

## 3. Veredicto

Los gates del constructor se re-ejecutan en verde: suite 34/34, sabotajes 29/29, F2 16/16 y contratos iguales. Mis comprobaciones independientes confirman cinco cosas: el loopback, la fuga 0 por el MCP y la web, que un agente no aprueba, que las trazas no llevan contenido de negocio, que no hay secretos versionados y que la verificación de firmas rechaza cualquier byte alterado. Pero el frente A2A tiene dos caminos que se saltan controles que la definición de hecho y las restricciones dan por cerrados: el RBAC y la aprobación humana de lo irreversible (B1), y el aislamiento entre tenants de las tareas y de su aprobación (B2). Ninguno lo cubre la suite de sabotajes.

**Con 2 bloqueantes** (B1, B2), 5 menores y 8 notas.

## Re-verificación tras los arreglos (2026-11-21)

- **Revisado**: HEAD `73768876` («plataforma 0.4.0: arreglos del revisor fresco») más cambios sin commit.
  - Me dijeron que solo había uno, en `src/laboratorio/cli-f3.ts`; en el árbol hay además evidencias del constructor sin commit (`f2-mcp-remoto.md`, `f3-a2a-grafo.txt`, `sabotajes.md`, `pool-1.8.0.txt`) y su reporte. Ninguno cambia el código que reviso.
  - El commit de arreglos incluyó este veredicto tal cual lo escribí: 119 líneas, misma conclusión.
- **Laboratorio**: el del constructor (PID 525007, puertos 7401/7410/7420/7430/7440 en 127.0.0.1). No lo detuve, no lo reinicié y no toqué procesos ajenos.
- **Versiones**: t-golfo, t-centro y t-norte en 1.8.0; t-occidente en 1.1.0 (LTS).
- **Sondas**: horario 09:08–09:10; mismas reglas que antes (sin llave de OpenRouter y sin imprimir secretos).

### B1 (permiso por A2A): **corregido**

El ejecutor (`a2a.ts:95-102`) resuelve ahora la herramienta del contrato. Rechaza si la skill no existe por A2A, si falta el permiso o si una herramienta destructiva no la pide una persona. El único `fetch` al `/mcp` del runtime está detrás de ese chequeo. El otro camino al runtime, `aplicaSolucion`, exige una aprobación humana y que `plan.tenant` sea el tenant del token.

| Reproducción (laboratorio vivo) | Antes | Ahora |
|---|---|---|
| agente (`datos:leer`, `cambio:proponer`) → `oraculo.oraculo_sql` | COMPLETED con filas | **REJECTED** «tu rol no tiene datos:sql» |
| `auditor@t-golfo` → `oraculo.oraculo_sql` | COMPLETED con filas | **REJECTED** «tu rol no tiene datos:sql» |
| agente → `oraculo.oraculo_confirmar_freno` | llegaba a la herramienta | **REJECTED** «tu rol no tiene cambio:confirmar» |
| agente → `plataforma.agente_tablero` | llegaba al runtime | **REJECTED** «no existe por A2A» (ahora `superficies: ['mcp']`) |
| persona `analista` (SÍ tiene `tablero:editar`) → `plataforma.agente_tablero` | — | **REJECTED** «no existe por A2A»: no hay otra vía al LLM sin la guardia de presupuesto |
| agente → `oraculo.oraculo_sincronizar_cloudflare` | — | **REJECTED** «tu rol no tiene datos:sacar» |
| 10 variantes del nombre (`estudio.oraculo_sql`, `plataforma.oraculo_sql`, `oraculo..oraculo_sql`, `.oraculo_sql`, `oraculo_sql`, con espacio al final, con mayúscula, `oraculo.oraculo_sql.x`, `__proto__.…`, `constructor.…`) | — | 8 REJECTED. `__proto__` y `constructor` acaban en FAILED «Cannot read properties of undefined (reading 'find')» antes de llegar al runtime (ver N9) |
| dos partes `data` (la permitida primero, la prohibida después) | — | solo corre la primera (`oraculo_preguntar`) |
| control: agente → `oraculo_radiografia` (`datos:leer`) | — | COMPLETED, como debe |
| control: `aprobador@t-golfo` (persona, `cambio:confirmar`) → `oraculo_confirmar_freno` con id inexistente | — | llega a la herramienta («No existe la propuesta»): es una persona con el permiso, como en el MCP |

### B2 (dueño de la tarea A2A): **corregido**

El dueño se exige ahora en el `TaskStore` (`a2a.ts:44-61`), que el SDK usa siempre: `load` solo devuelve la tarea al tenant del token y `save` nunca cambia de dueño. Además, `aplicar_solucion` exige `plan.tenant === c.tenant`. La reproducción usa, como la original, una tarea **en INPUT_REQUIRED** (`aplicar_solucion` de t-golfo, plan `d3c66bb57afc`), no una terminal.

| t-centro intenta… | Resultado |
|---|---|
| `SendMessage` con `message.task_id` / `message.taskId` / ambos sin `contextId` / con `params.tenant: 't-golfo'` | **-32001 «Task not found»** (igual que una tarea inexistente) |
| `SendMessage` con `params.id`/`params.taskId`/`params.task_id` (sin `message.taskId`) | el SDK los ignora y crea una tarea **nueva y propia** de t-centro (su propio plan); no toca la de t-golfo |
| `SendMessage` con `referenceTaskIds`/`reference_task_ids = [T]` | completa su propia tarea; `load` no le da la referencia ajena |
| `GetTask {id}`, `GetTask {id, tenant: 't-golfo'}`, `CancelTask {id}` | **-32001 «Task not found»** |
| `GetTask`/`CancelTask` con `taskId`, `task_id` o `name` | -32602 «Task ID is required» (el SDK solo lee `id`) |
| `SubscribeToTask {id}` | HTTP 200, cuerpo sin tarea |
| `Get`/`Create`/`ListTaskPushNotificationConfig(s)` con `taskId`/`task_id` | -32003 «Push Notification is not supported» |
| `ListTasks` | -32601 «método no disponible» |

**El dueño legítimo** la sigue viendo después de todos los intentos. `GetTask` devuelve INPUT_REQUIRED con el artefacto `plan` (`tenant=t-golfo`). Puede continuarla con `taskId` y con `task_id`: responde «sin aprobación humana para el plan d3c66bb57afc: nada se aplica», así que su plan pendiente sigue intacto tras el `CancelTask` ajeno.

### Menores

- **M1 (colector y caídas): corregido en lo que reporté, con dos restos (MENOR).**
  - Comprobado en vivo: sin secreto, con cualquiera de 48 caracteres o con cabecera vacía → **401**; cuerpo inválido sin secreto → 401, y el colector sigue arriba (GET → 404).
  - En una instancia aislada con secreto: cuerpo inválido → **400** y el proceso sigue vivo.
  - Resto (a): con el secreto, un JSON **válido con forma inesperada** (`{"resourceSpans":[{"scopeSpans":[{"spans":[{}]}]}]}`) todavía tumba el proceso (`TypeError … colector.js:36`). Lo comprobé en una instancia aislada, no en el laboratorio. Lo alcanza un emisor con el secreto, como cualquier runtime.
  - Resto (b): `/sala/decide` (`a2a.ts:139`) sigue con `JSON.parse` sin `try` y sin manejador global de `unhandledRejection`. Una persona con `solucion:aplicar` que mande un cuerpo inválido tumba el proceso del laboratorio. No lo disparé, porque el laboratorio es del constructor.
- **M2 (congelación): corregido el borrado; queda abierto el replay (MENOR).** Lo probé con el `ciclo` real del sync sobre temporales, vetando la versión del canal para que un ciclo que pasa la congelación se detenga antes del preflight.
  - (A) Estado congelado visto y luego **borrado** (estado y firma) → `anillo_congelado`. Está arreglado.
  - (B) **Replay**: la plataforma publica «en verde» y el tenant lo ve; luego publica «congelada» y el tenant la ve congelada; un espejo vuelve a servir el estado firmado **viejo** «en verde», que aún no caduca porque vale 30 días. Resultado: **pasa la congelación**, y `celda-vista.json` queda sobrescrito con `"congelada": false`. Es el mismo atacante de mi hallazgo original: quien controla la copia del registro. `estadoCelda` no compara el campo `desde` con el último visto. Arreglo: guardar `desde` en `celda-vista.json` y tratar como congelado cualquier estado más viejo que el visto.
  - (C) Primer contacto sin estado → pasa. Es el límite TOFU (N10).
- **M3 (oráculo de los sabotajes): corregido en parte (MENOR).**
  - Una excepción cuenta ahora como «NO CONCLUYENTE» y como fallo (`sabotajes.ts:40-41`). En la corrida no apareció ninguna.
  - La fila 22 ya restaura de verdad un `.tgz` y compara huellas. Pero lo hace con `restauraYVerifica`, que **solo usa el sabotaje**: el simulacro real (`cli-operacion.ts:79-80`) restaura y compara con su propio código en línea. El sabotaje prueba una función gemela, no la del simulacro.
  - La fila 35 (`task_id`) usa una tarea **COMPLETED**, y el SDK rechaza por sí solo los mensajes a tareas terminales («is in a terminal state», `dist/server/index.js:2789`). Con el bug original también habría dado rojo; solo el texto del detalle («Task not found» frente a «terminal state») distingue. La fila debería usar una tarea en INPUT_REQUIRED, como mi reproducción.
- **M4 (dependencia no declarada): sigue abierto (MENOR).** `package.json` solo cambió la versión (0.3.0 → 0.4.0) y no declara `@tu-scope/sala-a2a`; `superficies` la sigue importando por `../../../sala-a2a`.
- **M5 (runtime vivo distinto de HEAD): resuelto para la pool.** t-golfo, t-centro y t-norte corren 1.8.0, y el error vivo de mis sondas sale `t25-dat-004` (09:08:01). t-occidente sigue en 1.1.0 por diseño (LTS).

### `node evidencia/sabotajes.ts` (una corrida, 09:09)

**36/36 sabotajes en rojo**, exit 0, ninguna fila «NO CONCLUYENTE». Las filas nuevas 31-36 son el A2A con permiso, el `task_id`, el colector sin secreto, la desaparición del estado de celda y la restauración. Las vivas las verifiqué aparte con mis propias reproducciones (arriba). El laboratorio siguió arriba (5 listeners del PID 525007).

### Notas nuevas

- **N9**: `herramientaDe` hace `CONTRATOS[producto]?.herramientas.find(…)`: con `__proto__` o `constructor`, el objeto existe pero no tiene `herramientas`, y lanza. Falla cerrada (no llega al runtime), pero conviene usar `Object.hasOwn(CONTRATOS, producto)`.
- **N10**: la congelación por desaparición es TOFU. Un tenant que nunca vio el estado de su celda no se protege.
- **N11**: `servidorColector({ secreto: '' })` acepta peticiones sin secreto (comparar dos buffers vacíos da verdadero). Hoy el único llamador le pasa uno aleatorio de 48 hex, pero el runtime usa `T25_COLECTOR_SECRETO ?? ''` en el emisor, y el mismo patrón en el colector abriría la puerta. El colector debería exigir un mínimo de largo, como el HTTP interno del runtime (≥ 16).
- **N12, efectos de esta re-verificación en el laboratorio vivo:**
  - Dos planes **pendientes en la memoria del servidor del constructor**:
    - t-golfo, mensaje `msg_6e918edf-4c6`, tarea `50f1ab4b…`;
    - t-centro, mensaje `msg_7d0e62e4-8ba`, creado al ignorar el SDK `params.id`.
  - Si una persona los aprueba en la sala, se aplicaría `reconstruye_indice` en el runtime de cada tenant. El constructor puede rechazarlos o reiniciar el laboratorio, y con eso desaparecen.
  - Además: entradas de bitácora en t-golfo y t-centro, y un incidente nuevo en el grafo por el `confirmar_freno` del aprobador con id inexistente.
  - Nada irreversible ejecutado y ninguna decisión tomada en la sala.

### Veredicto de la re-verificación

B1 y B2 están corregidos. Mis reproducciones originales y todas las variantes que probé quedan rechazadas: ninguna llega al runtime sin el permiso y ninguna toca la tarea de otro tenant; el dueño legítimo conserva la suya. Quedan 4 menores (restos de M1, M2 y M3, y M4 abierto) y 4 notas nuevas. Ninguno salta un control de la definición de hecho de forma directa: el replay de M2 exige controlar la copia del registro, y las caídas de M1 exigen el secreto del colector o un token de persona aprobadora.

**Sin bloqueantes** (4 menores abiertos: M1 resto, M2 replay, M3 resto, M4).

## Segunda re-verificación: los menores (2026-11-21)

- **Revisado**: HEAD `72294a11`. El árbol no estaba limpio del todo: `docs/goals/plataforma-t25-reporte.md` tenía cambios sin commit del constructor, ajenos al código revisado.
- **Laboratorio**: el del constructor (PID 768754, 5 puertos en 127.0.0.1). No lo detuve ni lo reinicié.
- **Cambio en mi texto**: entre rondas, el constructor tocó dos líneas de este veredicto. Escapó el código de error en mayúsculas como `«T»+«25-DAT-004»`, porque la regla de identificadores de caso-trampa de la gobernanza lo rechaza. El sentido no cambia.
- **Cómo probé**: reproducciones propias de 10:46 a 10:53, sin llave de OpenRouter y sin imprimir secretos. Lo que podía tumbar el laboratorio lo probé en instancias aisladas.

| # | Reproducción | Resultado |
|---|---|---|
| M1 (a) | Colector **aislado** con un secreto mío de 32 caracteres; 10 cuerpos JSON válidos con forma inesperada: `{"resourceSpans":[{"scopeSpans":[{"spans":[{}]}]}]}`, `null`, `{"resourceSpans":"abc"}`, `scopeSpans` como string, `attributes: null`, `spans: [null]`, `attributes` como string, `[]`, `"resourceSpans"`, vacío | **400** las 7 malformadas; 200 las 3 inocuas (no escriben nada). **El proceso sigue vivo.** Cerrado |
| N11 | `servidorColector` con secreto `''`, de 15 caracteres y `undefined` | **No arranca** (`el colector necesita un secreto de 16+ caracteres`; con `undefined` lanza al leer `.length`). Cerrado |
| M1 (b) | **En vivo**: `POST :7420/sala/decide` con token real de `aprobador@t-golfo` (IdP, aud A2A) y cuerpos `{no-json` y `{"mensaje": ` | **400** «cuerpo inválido»; 5/5 puertos siguen escuchando y la Agent Card responde 200. No aprobé ni rechacé nada |
| M1 (b) | Frente A2A **aislado** (plano de control sembrado de las pruebas, PGlite en memoria, sala vacía), token de aprobador; cuerpos `null`, `"x"`, `[]`, `123`, `{}`, `true` | `"x"`, `[]`, `123`, `{}` y `true` → 400 «no existe el mensaje». **`null` → EL PROCESO MUERE** (`TypeError: Cannot read properties of null (reading 'mensaje')`, `a2a.ts:141`). `JSON.parse('null')` es válido y pasa el `try` nuevo; luego se lee `b.mensaje` sin comprobar que `b` sea un objeto, y en `src/` sigue sin haber manejador de `unhandledRejection`. **Sigue abierto** (MENOR). No lo disparé en vivo: tumbaría el laboratorio del constructor |
| M2 | Escenario B con el `ciclo` real del sync sobre temporales: verde visto → congelada vista → un espejo sirve el verde **viejo** | **Congelada**: «estado de celda del … más viejo que el ya visto: replay». `celda-vista.json` no se sobrescribe. Escenario A (borrado tras verse congelada): congelada. Cerrado |
| M2 (transición) | Caso D: `celda-vista.json` en el formato que escribía 0.4.0 (sin `desde`) con `congelada: true`, y un espejo que sirve un verde firmado viejo | **Pasa la congelación** en ese primer ciclo, porque sin `desde` no hay con qué comparar. En el laboratorio los 3 `celda-vista.json` reales están en ese formato, pero los 3 dicen `congelada: false`: hoy no hay ningún tenant expuesto. NOTA (N13) |
| M3 | `cli-operacion.ts:80` | El simulacro llama ahora a `restauraYVerifica`, la misma función que prueba la fila 22 del sabotaje. Cerrado |
| M3 | Fila del dueño de tarea (`sabotajes.ts`, fila 37) | Ya no usa `task_id` sobre una tarea terminal: pide la tarea de t-golfo con `GetTask` y `CancelTask` (que el SDK atiende en cualquier estado) y comprueba que el dueño la siga viendo. Si se rompiera el `load` atado al dueño, la fila daría verde; por eso caza la regresión del guardián actual. No reproduce el vector original exacto (`SendMessage` con `task_id` sobre una tarea en INPUT_REQUIRED, como mi reproducción), aunque ese camino pasa por el mismo `load` (N14). Cerrado |
| M4 | `tools/plataforma/package.json` | Declara `@tu-scope/sala-a2a` y `@tu-scope/estudio-dashboards` `0.1.0` como peers opcionales, que son sus versiones reales. Los imports siguen siendo relativos (`../../../sala-a2a/dist/…`); en una instalación plana caen justo en `node_modules/@tu-scope/<hermana>`. No instalé el tarball para comprobarlo (N15). Cerrado |
| N9 | **En vivo**, agente por A2A con skills `__proto__.oraculo_sql`, `constructor.oraculo_sql`, `toString.x`, `hasOwnProperty.x`, `__proto__.` | Las 5 → **REJECTED** «no existe por A2A» (antes: FAILED por excepción). Control: `oraculo.oraculo_sql` → REJECTED «tu rol no tiene datos:sql». Cerrado |
| — | `node evidencia/sabotajes.ts`, una corrida (10:53) | **38/38 en rojo**, exit 0, ninguna «NO CONCLUYENTE». Filas nuevas: 28 (replay de celda) y 29 (forma inesperada con secreto). El laboratorio siguió arriba (5/5). La suite no tiene ninguna fila con cuerpo `null` en `/sala/decide` |

**Notas nuevas**
- **N13**: para cerrar la transición, cuando `celda-vista.json` no trae `desde`, comparar con `visto`. Un estado firmado cuyo `desde` sea anterior al momento en que se vio el último es un replay.
- **N14**: conviene una fila que repita el ataque original (`SendMessage` con `task_id` sobre una tarea en INPUT_REQUIRED de otro tenant).
- **N15**: con bare specifiers (`@tu-scope/sala-a2a`) en lugar de rutas relativas, la resolución no dependería de la disposición de `node_modules`.
- **Efectos en el laboratorio**: 2 peticiones a `/sala/decide` rechazadas con 400 (no tocan la sala), 6 tareas A2A rechazadas y las filas vivas de la suite. Nada irreversible y ninguna decisión en la sala.

**Arreglo pendiente de M1 (b)**: en `/sala/decide`, después del `JSON.parse`, comprobar que `b` sea un objeto no nulo (`if (!b || typeof b !== 'object') return 400`), o envolver el manejador entero en un `try`. Y añadir la fila de sabotaje con cuerpo `null`.

### Veredicto de la segunda re-verificación

M2, M3, M4, N9 y N11 están cerrados, y M1 (a) también. Queda **un menor abierto**: M1 (b). Un cuerpo JSON `null` en `/sala/decide` tumba el proceso entero del laboratorio (IdP, MCP, A2A y web). Lo alcanza cualquier token de persona con `solucion:aplicar`, y en el laboratorio cualquiera lo consigue (N1). No salta ningún control de seguridad: es disponibilidad.

**Sin bloqueantes, con 1 menor abierto** (M1 resto (b): cuerpo `null` en `/sala/decide`) y 3 notas nuevas (N13–N15).

## Tercera comprobación: M1 (b), N13 y N14 (2026-11-21)

- **Revisado**: HEAD `72294a11` más cambios sin commit en `src/superficies/http.ts`, `a2a.ts`, `mcp-remoto.ts`, `src/sync/agente.ts` y `evidencia/sabotajes.ts`, con `dist` compilado.
- **Laboratorio**: el del constructor (PID 768754 de antes, ahora 789972). No lo detuve ni lo reinicié.
- **Cómo probé**: reproducciones propias de 10:55 a 10:58, sin llave y sin imprimir secretos.

| # | Reproducción | Resultado |
|---|---|---|
| M1 (b), aislado primero | Arnés propio con IdP, MCP, A2A y web sobre el plano de control de las pruebas; 28 entradas raras: JSON no objeto (`null`, `123`, `[]`, `"x"`, `true`), `params: null`, `message: null`, `parts: [null, {data: null}]`, cuerpo de 70 KB, JWT con cabecera `null`, con claims `null` y con firma de largo raro, `/token` y `/authorize` raros, cookie mal codificada | **El proceso aislado sobrevive a las 28.** Dos detalles: JWT con cabecera `null` → 500 (lo ataja `aguanta`; antes `verificaJwt` lanzaba y habría tumbado el proceso), y `parts: [null]` en el A2A devuelve -32603 con el texto interno del error (N16) |
| M1 (b), en vivo | `/sala/decide` con token real de `aprobador@t-golfo` y cuerpos `null`, `123`, `[]`, `"x"`, `true` | **400** «el cuerpo tiene que ser un objeto» (los 5) |
| M1 (b), en vivo | A2A `/a2a` (`null`, `123`, `[]`) y MCP `/mcp` (`null`, `123`, `[]`, `"x"`) con tokens válidos | **400** -32600 «la petición JSON-RPC tiene que ser un objeto» |
| M1 (b), en vivo | JWT con cabecera `null` al MCP y al A2A; `/token` del IdP con 70 KB | 500 «fallo interno» en los tres, sin caída |
| M1 (b), en vivo | Después de todo lo anterior | **5/5 puertos escuchando**, Agent Card 200, metadatos del MCP 200. **Cerrado** |
| N13 | `ciclo` real del sync sobre temporales: `celda-vista.json` del formato de 0.4.0 (sin `desde`) con `congelada: true`, y el registro sirve un verde firmado viejo | **CONGELADA** «lo visto decía congelada y no trae fecha para descartar un replay». **Cerrado** |
| N13, vivacidad | Misma vista. La plataforma descongela de verdad (verde **nuevo** firmado) → luego publica congelada → luego verde nuevo → luego un espejo sirve el verde viejo | Verde nuevo: **sigue congelada**. Congelada: la vista se actualiza con `desde`. Verde nuevo: **pasa**. Verde viejo: congelada (replay). Falla cerrada y se recupera en cuanto se ve un estado congelado nuevo, pero un desbloqueo legítimo no entra mientras la vista sea del formato viejo y diga congelada (N17). En el laboratorio, los 3 `celda-vista.json` del formato viejo dicen `congelada: false`: no aplica hoy |
| N14 | **El ataque original exacto, en vivo**: t-golfo crea `aplicar_solucion` → INPUT_REQUIRED; t-centro manda `SendMessage` con `message.task_id = T` y el mismo `contextId` | **-32001 «Task not found»**. Lo mismo sin `contextId`, con `taskId` y con `GetTask {id}`. El dueño la sigue viendo (INPUT_REQUIRED, `plan.tenant=t-golfo`) y la continúa con `task_id`: «sin aprobación humana… nada se aplica». La fila 40 de la suite reproduce ahora este mismo ataque sobre una tarea en espera. **Cerrado** |
| — | `node evidencia/sabotajes.ts`, una corrida (10:58) | **41/41 en rojo**, exit 0, ninguna «NO CONCLUYENTE». Filas nuevas: 38 (`null` a `/sala/decide`), 39 (`null` al MCP) y 40 (ataque original). Puertos 5/5 después |

**Notas nuevas**
- **N16**: dos casos que hoy no tumban nada. Un JWT con cabecera `null` da 500 en vez de 401: `verificaJwt` debería tratar como `mal_formado` una cabecera o unos claims que no sean objeto. Y `parts: [null]` en el A2A devuelve el texto de la excepción interna en el error -32603.
- **N17**: con una vista del formato viejo que diga congelada, el único camino de salida es que la plataforma vuelva a publicar un estado congelado, o borrar la vista a mano. Conviene declararlo en el runbook de operación.
- **N18**: la fila 40 cuenta como rojo cualquier `error` de t-centro, también un fallo de preparación como un token nulo (401). Sería más fina si exigiera «not found».
- **Efectos en el laboratorio**: dos planes pendientes nuevos en la sala de t-golfo (mi reproducción, `msg_44baa8c…`, y la fila 40 de la suite). Viven en la memoria del servidor del constructor y mueren al reiniciarlo. No aprobé ni rechacé nada.

### Veredicto de la tercera comprobación

M1 (b), N13 y N14 están cerrados, comprobados en vivo y con el `ciclo` real del sync. No encontré otra entrada que tumbe el proceso: 28 entradas raras en aislado y 15 en vivo.

**Sin bloqueantes y sin menores abiertos.** Quedan 3 notas nuevas (N16–N18), ninguna de seguridad ni de disponibilidad.

## Cuarta comprobación: N16, N18 y el informe (2026-11-21)

- **Revisado**: HEAD `2c8554f9`, árbol limpio. Commits nuevos `045efaea`, `b8145070` y `2c8554f9`. Mis secciones anteriores entraron intactas: 65 líneas añadidas, ninguna borrada.
- **Laboratorio**: el del constructor (PID 928196). No lo detuve, no lo reinicié y no aprobé ni rechacé nada en la sala.
- **Cómo probé**: reproducciones propias de 11:40 a 11:45, sin llave y sin imprimir secretos.

| # | Reproducción | Resultado |
|---|---|---|
| — | `cd tools/plataforma && npm run prueba` | **35/35 en verde**, exit 0; el árbol siguió limpio |
| N16 (a) | **En vivo**: 7 JWT raros (cabecera `null`, número, lista o cadena; claims `null`, número o lista) al MCP remoto, al A2A, a `/sala/decide` y a la web (como bearer y como cookie) | MCP, A2A y sala: **401 `mal_formado`** en los 7. Web: 200 con la pantalla de entrada (no usa bearer, y una cookie desconocida no abre sesión). Ningún 500 y ningún texto interno. **Cerrado** |
| N16 (b) | **En vivo**: `SendMessage` con 18 partes raras: `[null]`, `[null, {data:null}]`, 5000 `null`, `[123]`, `["x"]`, `[[]]`, `data` número, cadena o lista, `text` número, `raw`, `url:{}`, `skill:{}`, `parts` que no es lista, mensaje sin `parts`, `metadata` raro, y herramientas permitidas con `datos` raros | Las que el SDK no puede interpretar → **-32603 «fallo interno»**, sin texto de la excepción. El resto → REJECTED «no existe por A2A», o COMPLETED si la herramienta es permitida. Ninguna respuesta lleva `TypeError`, `Cannot read` ni trazas. **Cerrado para el error JSON-RPC del A2A** |
| N16 (b), otros caminos | Busqué en código y en vivo otras salidas del texto de una excepción | Quedan tres: (1) el **SDK** pone `Agent execution error: <mensaje>` en el **estado de la tarea** cuando el ejecutor lanza (`@a2a-js/sdk/dist/server/index.js:2931/3021/3054`). El frente solo limpia el error -32603, no el estado. Ya lo vi una vez con `__proto__.`, hoy cerrado; no encontré otra excepción del ejecutor que pueda disparar sin tumbar un runtime. (2) La **web** (`web.ts:142`): `fallo: URI malformed` con una cookie mal codificada (en vivo). (3) El **IdP** (`idp.ts:99`): `detalle: cuerpo demasiado grande` (en vivo). En lo que pude disparar no hay secretos ni cifras (N19) |
| N18 | `evidencia/sabotajes.ts`, fila 40 | Exige ahora `/not found/i.test(ajeno.error?.message)`, además de la tarea en INPUT_REQUIRED y de que el dueño la siga viendo. Un 401 de preparación ya no cuenta como rojo. **Cerrado** |
| Informe | `informeMd` y `cifrasDorada` (de `dist`) sobre `~/.t25-lab/tenants/t-sureste/sync/informes/1.2.0.json` (6 doradas, rechazado), comparado con el formateo anterior | **Participación e-commerce**: antes `10.4541 \| 10.4541 \| ✗ DISTINTA`; ahora **`10.454084 \| 10.454098 \| ✗ DISTINTA`**. Las otras 4 distintas y la igual (`pedidos`, entero) no cambian. Una igual con decimales conserva 4: el caso sintético `(10.4541, 10.4541, igual)` da `10.4541 \| 10.4541`. **Cerrado**. Detalle cosmético: al ampliar la precisión de una cifra ≥ 1000 se pierde el separador de miles (`1234567.891` frente a `1,234,567.89`) (N21) |
| Versión | `package.json`, `VERSION_PLATAFORMA` y `CONTRATOS.plataforma.version` en `dist` | Las tres en **0.4.1**. **Cerrado**. Pero la **Agent Card viva** dice `version: 0.3.0` (`a2a.ts:32`, escrito a mano) y el `serverInfo` del MCP remoto dice `0.2.0` (`mcp-remoto.ts:110`): ninguno sigue al paquete (N20) |
| — | `node evidencia/sabotajes.ts`, una corrida (11:45) | **43/43 en rojo**, exit 0, ninguna «NO CONCLUYENTE». Filas nuevas: 41 (JWT con cabecera `null` → 401) y 42 (parte `null` → «fallo interno»). Puertos 5/5 después |

**Notas nuevas**
- **N19**: para cerrar del todo la salida de texto interno, hay que limpiar también el estado de la tarea cuando el SDK lo marca `Agent execution error:`, el `fallo: …` de la web y el `detalle` del IdP. Basta con un texto fijo, y el detalle a la bitácora o a la traza.
- **N20**: la versión de la Agent Card y la del `serverInfo` del MCP deberían salir de `VERSION_PLATAFORMA` (o del `package.json`), como ya hace el contrato.
- **N21**: conviene conservar el formato de miles al ampliar la precisión en `cifrasDorada`.
- **Efectos en el laboratorio**:
  - dos tareas A2A completadas (`oraculo_radiografia` y `oraculo_preguntar` de t-golfo);
  - un plan pendiente nuevo en la sala de t-golfo, creado por la fila 40 de la suite: vive en la memoria del servidor y muere al reiniciarlo;
  - entradas de bitácora.
  - Nada irreversible ejecutado y ninguna decisión en la sala.

### Veredicto de la cuarta comprobación

N16 (a), N18, el informe de preflight y la versión del contrato están cerrados. N16 (b) está cerrado en el camino que señalé, el error JSON-RPC del A2A. Quedan tres salidas menores de texto interno sin secretos (N19) y dos versiones escritas a mano (N20).

**Sin bloqueantes y sin menores abiertos.** Quedan 3 notas nuevas (N19–N21).

## Quinta comprobación: mover un tenant (2026-11-21)

- **Revisado**: HEAD `b7693a0a` (plataforma 0.4.2), leído con `git show b7693a0a -- tools/plataforma/src`.
- **Cómo probé**: reproducciones propias de 12:15 a 12:20, **solo sobre temporales**: un plano PGlite sembrado por las pruebas y árboles de tenant falsos en el scratchpad. No toqué `~/.t25-lab`, salvo para leer dónde vive t-norte: en `celdas/pool-2/tenants/t-norte`, intacto.
- **La guarda nueva**: `resolve()` de las dos rutas; rechaza si son iguales o si una está dentro de la otra, y si `desde === hacia`. Después del `update`, si no se movió exactamente una fila, deshace la copia.

| # | Reproducción (`mueveTenant` de `dist`) | Resultado |
|---|---|---|
| 1 | Misma ruta; misma con barra final; misma con `./x/../`; destino dentro del origen; origen dentro del destino | **Rechaza** «origen y destino se pisan»; el origen sigue **intacto**; el plano no cambia; la bitácora no se toca. Cerrado |
| 1 | Destino = **enlace simbólico** al origen | Mueve: `rmSync` quita solo el enlace, copia a una carpeta real, la huella cuadra y el plano cambia. El origen queda intacto. No se pierde nada |
| 1 | Origen = **enlace simbólico** al destino real | **No lo detecta**: `rmSync(destino)` **borra los datos reales** del tenant y luego `cpSync` falla con ENOENT. **Origen BORRADO**; el plano no cambia |
| 1 | Destino por un **directorio padre enlazado** (`alias → celdas/pool-1`, destino `alias/t`, que ES el origen) | **No lo detecta**: **el tenant queda BORRADO** (ENOENT al copiar). Es el bug original (origen = destino) disfrazado de dos rutas distintas: `resolve()` es léxico y no sigue enlaces |
| 2 | `desde` = una celda que no es la del tenant | **Rechaza** «no está en la celda pool-9»; **deshace la copia** (el destino no queda); el plano no cambia; el origen sigue intacto. Cerrado |
| 2 | `hacia` = una celda que no existe en el plano | Rechaza por la llave foránea, pero **la copia se queda** en el destino (el `update` lanza antes del chequeo que la deshace). Plano sin cambio, origen intacto. Solo deja basura |
| 2 | Destino **ya ocupado por otro tenant** | **Mueve encima**: `rmSync` borra al otro tenant y lo sustituye por la copia. **Los datos del otro tenant se pierden** |
| 2 | Destino ocupado por otro tenant **y** celda de origen equivocada | Rechaza el traslado, pero **el otro tenant queda BORRADO**: el `rmSync` inicial y la «deshecha» de la copia lo quitan los dos |
| 3 | Traslado bueno a una ruta libre | **Misma huella** (antes = después); el plano pasa de `pool-1` a `pool-2`; **bitácora +1** (`operacion:mover_celda`). Cerrado |
| 4 | Versiones | `package.json` **0.4.2** = `VERSION_PLATAFORMA` (`src` y `dist`) **0.4.2**. Cerrado |
| 5 | `cd tools/plataforma && npm run prueba` (con el `validate` del constructor corriendo en paralelo) | **36/36 en verde**, exit 0, incluida la prueba nueva «mover un tenant…»; el árbol siguió limpio |

**Hallazgo (MENOR, abierto) M6: `mueveTenant` sigue pudiendo borrar datos de un tenant.**
- La guarda compara rutas **léxicamente** (`resolve`), y el `rmSync(dirNuevo)` previo a la copia sigue siendo **incondicional**. Con un enlace simbólico en el origen o en un directorio padre, «origen = destino» no se detecta y el tenant se borra antes de copiarlo. Con un destino que ya existe, se borra lo que hubiera ahí, también si el traslado termina rechazado.
- **Por qué es menor y no bloqueante**:
  - `mueveTenant` no se exporta en ningún entry point del paquete;
  - su único llamador (`cli-operacion.ts:57-60`) arma las dos rutas desde la misma raíz (`dirDe` y `DIR_LAB`) con el id fijo del tenant, así que repetir el simulacro (el caso que destapó el constructor) queda cerrado;
  - el laboratorio no tiene enlaces simbólicos bajo `~/.t25-lab` (lo comprobé con `find -type l`).
- **Por qué importa igual**: es una operación irreversible sobre datos de un tenant, y la guarda promete «se rechaza antes de tocar nada». Bastaría con montar la raíz del laboratorio por un enlace (`T25_LAB` una vez con la ruta real y otra con el enlace) para repetir el borrado.
- **Arreglo sugerido**:
  - comparar con `realpathSync` (del origen, y del padre existente más cercano del destino);
  - **negarse si el destino ya existe** en lugar de `rmSync`;
  - deshacer la copia también cuando falle el `update` (envolver la copia y el `update` en un `try` que solo borre lo que el propio traslado creó);
  - añadir a la prueba el caso del padre enlazado y el del destino ocupado.

### Veredicto de la quinta comprobación

Lo que el constructor reparó funciona: la misma ruta (con o sin barra, con `..`), una ruta dentro de la otra en los dos sentidos, la celda de origen equivocada (deshace la copia y deja el plano igual) y el traslado bueno (misma huella, celda nueva en el plano, bitácora). La versión coincide (0.4.2) y la suite pasa 36/36. Pero la guarda no cubre los alias por enlace simbólico ni un destino ya ocupado, y en esos casos se borran datos de un tenant.

**Sin bloqueantes, con 1 menor abierto (M6: `mueveTenant` borra con rutas que se pisan por enlace simbólico o con un destino ya ocupado).**

## Sexta comprobación: M6 (2026-11-21)

- **Revisado**: HEAD `009a25ac` (`git show 009a25ac -- tools/plataforma/src tools/plataforma/pruebas`), árbol limpio.
- **El código nuevo**: rechaza si el destino ya existe (también un enlace roto, por `lstat`); compara rutas **reales** (`realpathSync` del origen y del ancestro existente del destino); y dentro de un `try` copia, verifica la huella, hace el `update` y escribe la bitácora. Si algo falla, borra **solo** la copia que acaba de crear.
- **Cómo probé**: reproducciones propias de 12:28 a 12:33, solo sobre temporales (plano PGlite sembrado por las pruebas y árboles falsos en el scratchpad). No toqué `~/.t25-lab`.

| # | Reproducción | Resultado |
|---|---|---|
| 1 | Misma ruta; con barra final; destino dentro del origen; origen dentro del destino | Rechaza («el destino ya existe» o «se pisan»); origen intacto; plano y bitácora sin cambio |
| 1 | Destino = enlace simbólico al origen | Rechaza «el destino ya existe»; nada borrado |
| 1 | **Origen = enlace al destino real** (antes: tenant BORRADO) | **Rechaza** «el destino ya existe — no se borra nada»; los datos reales siguen **intactos**. Cerrado |
| 1 | **Destino por un padre enlazado = el origen** (antes: tenant BORRADO) | **Rechaza** «el destino ya existe»; **intacto**. Cerrado |
| 1 | Destino por un padre enlazado que cae **dentro** del origen | Rechaza «se pisan» con las rutas reales; intacto |
| 1 | Padre **colgante** que apunta dentro del origen (`colgante → t/futuro`, destino `colgante/x`) | Rechaza: `cpSync` no puede crear el directorio por el enlace colgante (ENOENT). Origen intacto; no queda nada |
| 1 | Destino = **enlace roto** | Rechaza «el destino ya existe» (lo ve `lstat`); el enlace no se toca |
| 2 | **Destino ya ocupado por otro tenant** (antes: el otro tenant se perdía) | **Rechaza** «el destino ya existe»; los dos árboles **intactos**. Cerrado |
| 2 | Destino ocupado **y** celda de origen equivocada (antes: el otro tenant BORRADO aunque se rechazara) | **Rechaza** antes de tocar nada; los dos **intactos**. Cerrado |
| 2 | `desde` = una celda que no es la del tenant | Rechaza «no está en la celda»; la copia se deshace; el plano no cambia |
| 2 | **`hacia` = una celda que no existe** (antes: quedaba la copia) | Rechaza por la llave foránea y **no queda basura** (el destino no existe después). Cerrado |
| 2 | Origen que no existe | Rechaza (`realpathSync`, ENOENT) antes de crear nada. Mi arnés lo marca «BORRADO» porque nunca existió |
| 3 | **Fallo real a media copia**: una FIFO entre 140 archivos. `huellaArbol` la salta (solo lee archivos regulares) y `cpSync` revienta al llegar a ella (`ERR_INTERNAL_ASSERTION`, un fallo del propio Node) | Rechaza; la copia parcial **se borra** (no queda destino); el origen sigue **intacto**; el plano no cambia |
| 3 | Fallo inyectado en la **bitácora después del `update`**: envolví `base.consulta` para que rechace solo el `insert into t25.bitacora` | Rechaza y la copia nueva se borra; el origen sigue **intacto**. Pero el **plano queda movido** (`pool-1 → pool-2`) **sin la copia en el destino y sin entrada en la bitácora**: el `update` y la bitácora no van en una transacción, y el `catch` no revierte el `update`. No se pierden datos, pero el plano dice una celda cuyo disco no existe y el cambio no deja rastro en la bitácora |
| 4 | Traslado bueno a una ruta libre | Misma huella; el plano pasa de `pool-1` a `pool-2`; bitácora +1 |
| 5 | `cd tools/plataforma && npm run prueba` (con el `validate` del constructor en paralelo) | **36/36 en verde**, exit 0, incluida «mover un tenant: el destino NUNCA se borra…»; el árbol siguió limpio |

**M6: cerrado.** Repetí todos los casos que borraban datos en la quinta pasada (origen enlazado, padre enlazado, destino ocupado, destino ocupado con celda equivocada) y la celda inexistente que dejaba basura: ahora se rechazan sin borrar ni dejar nada. Tampoco encontré otra forma de que borre o pierda datos: probé un fallo real a media copia, un enlace roto, un padre colgante y un origen inexistente.

**Nota nueva (N22), consistencia del plano ante un fallo después del `update`.** Si la escritura de la bitácora falla después de `update t25.tenants`, el tenant queda en la celda nueva en el plano, sin la copia en el disco destino y sin registro de quién lo movió. Solo se alcanza con un fallo de la base entre dos sentencias (lo inyecté a mano), y el origen no se pierde. Arreglo: el `update` y la bitácora en una transacción, o revertir el `update` en el `catch`. Queda también el TOCTOU de siempre: entre el chequeo «el destino no existe» y la copia, otro proceso podría crear el destino; en el laboratorio solo mueve el CLI.

### Veredicto de la sexta comprobación

**M6 cerrado. Sin bloqueantes y sin menores abiertos.** Queda una nota nueva (N22: plano movido sin bitácora si falla la base entre el `update` y la escritura de la bitácora).
