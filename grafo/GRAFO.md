# grafo — el documento maestro del sistema

El grafo regulatorio de la casa como servicio: responde «¿esto está permitido?, ¿es deducible?» con una regla citada,
o dice por qué no puede responder.

Es también la puerta de entrada a todo lo del grafo: el motor TS, la fuente de las reglas, la historia y lo firmado
están en «Todo lo del grafo, desde aquí».

## Qué hace

- **Evalúa conceptos contra el conocimiento de la casa**: los 19 dominios de `tools/conocimiento` en 0.4.0, en 7
  dimensiones (fiscal, contable, contractual, regulatorio, datos personales, soporte SAP y estilo de guion). Devuelve
  por concepto un veredicto del vocabulario de su dimensión, con su fuente, su checklist y sus banderas.
- **Dice por qué no hay veredicto** cuando no lo hay: sin regla, reglas en conflicto, importe sobre el tope o
  clasificación en duda. Un fallo nunca tiene forma de respuesta.
- **Responde lo mismo que el motor TS** (`@tu-scope/grafo-conocimiento`): 0 diferencias en 1321 casos
  (`grafo/paridad`). En los 17 dominios de Hermes, responde lo mismo que el grafo de Hermes en `e122f54`.
- **Guarda cada evaluación en la bitácora de quien preguntó** (negocio o clientes), de solo añadir y reproducible: la
  identidad del conocimiento y la fecha de consulta van con cada evaluación.
- **Se consulta por cuatro caras**: HTTP (OpenAPI), A2A (una Agent Card por vertical), MCP para las verticales de
  Hermes y el CLI impreso `grafo-pp-cli`.
- **Vigila su propio conocimiento**: reglas cerradas que dejan un hueco, cifras sin cotejar y la fecha de corte de cada
  dominio (`/salud-conocimiento`, y el cron `revisar-vigencias.py` que avisa a negocio).

### Qué no hace

- **No siembra ni corrige reglas.** La fuente única es `tools/conocimiento`; aquí el seed se genera del pin y lo vigilan
  sus huellas. Subir el pin es una entrada firmada.
- **No interpreta lenguaje natural.** Recibe conceptos ya estructurados, con su contexto. Estructurar la pregunta es
  trabajo de la vertical.
- **No llama a ningún modelo.** Es determinista: sin clase de routing y sin gasto de tokens.
- **No expone la fuente de un dominio de cita interna** (`sap-soporte`, `mx-guion-documental`) por ninguna ruta.
- **No asesora**: señala riesgos con su fuente; la decisión es de quien la toma.

## Casos de uso

- **La vertical negocio de Hermes**, cuando un agente tiene que saber si un uso de drones o un gasto procede: llama a
  `mcp__grafo__evaluar` y recibe el veredicto con su ley y su checklist, o el motivo de que no lo haya. Si el grafo está
  caído, recibe un error, nunca un veredicto inventado (el incidente del 2026-07-09).
- **La vertical clientes**, con un dump de SAP de un cliente: recibe `escalar_al_experto` del conocimiento del experto,
  sin que la fuente interna salga de la casa; la evaluación queda en la bitácora de clientes, que negocio no ve.
- **Quien opera**, cuando resiembra un pin nuevo: comprueba en `/health` la identidad cargada (o «mixta» si quedó a
  medias) y reproduce una evaluación pasada para ver que sigue dando lo mismo.
- **Un desarrollador**, con el CLI impreso: `grafo-pp-cli evaluaciones evalua --stdin` contra el servicio.

## Requerimientos de infraestructura

- **Runtime**: Python 3.12 (`python:3.12-slim` fijado por digest en cada Dockerfile). Dependencias con hashes en
  `*/requirements.lock`.
- **Dependencias del sistema**: Docker y Compose para el perfil `grafo`; Postgres 17.11
  (`postgres:17-alpine@sha256:b0f9560a2de0…`). Para validar: `uv`, Node (el motor TS de la paridad) y Docker para las
  pruebas contra Postgres real.
- **CPU, GPU y memoria**: medido el 2026-12-17 en una máquina de 16 núcleos (WSL2), con datos sintéticos y el pool de
  conexiones (`docs/goals/grafo-servicio-evidencia/f17-rendimiento-con-pool.log`). En reposo, el servicio ocupa 43 MiB y
  Postgres 33 MiB. Bajo carga, el servicio llega a 54 MiB y 155 % de CPU, y Postgres a 76 MiB y 15 %. Evaluar y guardar
  cuesta 4.5 ms con un cliente (194 por segundo) y hasta 308 por segundo con 32 clientes; leer, 0.8 ms. La bitácora
  crece ~1.8 KB por evaluación. En el servidor de producción: no medido. Sin GPU.
- **Servicios externos**: ninguno. Todo corre en la red interna del compose.
- **Variables de entorno**: `GRAFO_DSN_SERVICIO`, `GRAFO_DSN_NEGOCIO`, `GRAFO_DSN_CLIENTES`, `GRAFO_TOKEN_NEGOCIO`,
  `GRAFO_TOKEN_CLIENTES`, `GRAFO_RECARGA_S`, `GRAFO_URL_SERVIDOR`, `GRAFO_PG_POOL` (servicio: conexiones por rol, 10
  por defecto); `GRAFO_PG_ADMIN`, `GRAFO_PG_CLAVE_MIGRADOR`, `GRAFO_PG_CLAVE_SERVICIO`, `GRAFO_PG_CLAVE_NEGOCIO`,
  `GRAFO_PG_CLAVE_CLIENTES` (instalación); `GRAFO_PG_MIGRADOR` (siembra);
  `GRAFO_URL`, `GRAFO_TOKEN`, `GRAFO_A2A_PUBLIC_URL` (A2A); `A2A_URL`, `PUENTE_PUERTO` (puente); `GRAFO_GATE_TOKEN`,
  `GRAFO_TOKEN_GRAFO`, `GRAFO_UPSTREAM` (puerta); `GRAFO_BASE_URL`, `GRAFO_HTTPBEARER` (CLI).
- **Almacenamiento**: el volumen `grafo_pg`. El esquema `conocimiento` se regenera del pin (`migra.py siembra`). El
  esquema `bitacora` es de solo añadir: nada lo borra, y no se regenera. Su respaldo está declarado
  (`pg_dump -n bitacora` diario, `docs/FASE0-INFRAESTRUCTURA.md` §9.1), con RPO/RTO **desconocidos** hasta cerrar el
  GATE 3; su AISIA, con el C3 dentro, firmada en `.claude/gobernanza/AISIA-grafo.md`.
- **Salida del perímetro (C4)**: ninguna. Postgres vive en su red interna, ningún puerto se publica, y hoy solo entran
  datos sintéticos. Una pregunta real exige antes la AISIA de la bitácora firmada.

## Cómo está hecho

```
grafo/
  servicio/   API (FastAPI), motor, contrato, publicación de la cita, salud, bitácora y migración (migra.py)
    seed/     pin vendorizado (paquete/), generadores, 01-schema.sql, 01-bitacora.sql y 02-seed.sql
  a2a/        la cara A2A (Agent Card y JSON-RPC), una instancia por vertical
  puente/     MCP → A2A para Hermes, y los fragmentos de config de cada vertical
  gate/       la puerta pública (perfil aparte, no publicada)
  paridad/    el motor Python frente al TS y frente al de Hermes en e122f54
  scripts/    valida.sh, la medida de tamaño, la evidencia en vivo y el gate del pin
  docs/       decisiones (y todos los cambios frente a Hermes) y referencias
```

Llegó de `hermes-os-a2a@e122f54` con su historia (`git log --follow grafo/servicio/evaluador.py`). Por qué vive aquí y
qué cambió: `docs/decisiones.md`.

## Levantarlo

```bash
# secretos en un .env (sin espacios ni comillas): GRAFO_PG_*, GRAFO_TOKEN_NEGOCIO, GRAFO_TOKEN_CLIENTES
# 1. Una vez, al instalar. Es lo único que lleva la llave maestra de Postgres:
docker compose --profile grafo up -d grafo-db
docker compose --profile grafo --profile grafo-instala run --rm grafo-instala
# 2. El grafo. En cada despliegue, `grafo-migra` siembra solo como grafo_migrador:
docker compose --profile grafo up -d grafo-db grafo-migra grafo grafo-a2a-negocio grafo-a2a-clientes \
  puente-grafo-negocio puente-grafo-clientes
```

La llave maestra no está en el despliegue de rutina: el superusuario es el único que puede quitar el candado de la
bitácora, y solo aparece en la instalación (decisión del laboratorio del 2026-12-17). Sin la instalación hecha,
`grafo-migra` falla y dice cómo hacerla. Las claves de los roles no viajan en claro: la instalación manda su
verificador SCRAM. Cambiar `01-bitacora.sql` exige volver a instalar.

Nombra los servicios: `--profile grafo up` sin nombres arranca también los del perfil por defecto (`app` y `caddy`,
que sí publican puertos). Y la instalación lleva los dos perfiles: con `grafo-instala` solo, compose no encuentra
`grafo-db` («depends on undefined service»).

Resembrar un pin nuevo: `docker compose run --rm grafo-migra`. La bitácora no se toca, y el servicio recarga el
conocimiento solo en `GRAFO_RECARGA_S` segundos (300 por defecto). **Nunca se borra el volumen `grafo_pg`**: ahí vive
la bitácora.

## Cómo llamarlo

Nada del grafo publica puertos, y no puede: sus redes son internas (`internal: true`), y Docker no publica puertos en
ellas, ni siquiera en loopback. Se llama desde un contenedor del compose, y cada quien llega por su red:

| Quién pregunta | Por dónde | Desde qué red | Dirección | Credencial |
|---|---|---|---|---|
| Una vertical de Hermes | MCP, por su puente | `grafo-<vertical>` | `http://puente-grafo-<vertical>:8091/mcp` | ninguna: el token lo pone su `grafo-a2a` |
| Otro agente | A2A | `grafo-nucleo-<vertical>` | `http://grafo-a2a-<vertical>:4000` | ninguna: igual |
| Un servicio de la casa | HTTP | `grafo-puerta` | `http://grafo:3000` | para evaluar, `Authorization: Bearer <token de una vertical>` |
| Un copiloto | la puerta (`grafo-gate`) | `interna` | `http://grafo-gate:5200/evaluaciones` | `Authorization: Bearer <GRAFO_GATE_TOKEN>` |
| Una persona, en la terminal | el CLI `grafo-pp-cli` | `grafo-puerta` | `GRAFO_BASE_URL` | `GRAFO_HTTPBEARER` |

Una vertical ve solo su puente: ni el grafo ni su `grafo-a2a` se resuelven desde su red, y desde `interna` tampoco el
grafo (medido el 2026-12-21, `docs/goals/grafo-servicio-evidencia/f19-ruta-solo-puente.log`). Hoy en los núcleos solo
están el puente, el `grafo-a2a` y el grafo, y en `grafo-puerta` solo el grafo y la puerta. Unir otro contenedor a uno
de ellos es dejarlo leer las reglas, y con un token, escribir en una bitácora: es una decisión con su C3. La puerta va
en su propio perfil y no está publicada.

No hay pregunta anónima: cada evaluación queda en la bitácora de la vertical cuyo token la hizo, y sin token es `401`.
Los tokens viven solo en el grafo, en el `grafo-a2a` de cada vertical y en la puerta. Dárselo a otro servicio es dejarlo
escribir en esa bitácora, y va con su C3.

Todo lo de abajo se probó en vivo el 2026-12-21 contra el perfil `grafo` de este compose.

### La pregunta

Es la misma por las cuatro caras: el contexto y los conceptos ya estructurados (el grafo no lee lenguaje natural).

```json
{"contexto": {"jurisdiccion": "MX", "dimension": "fiscal", "regimen": "PM_TITULO_II", "fecha": "2026-06-15"},
 "conceptos": [{"descripcion": "Honorarios de consultoria fiscal", "importe": 12000}]}
```

- **`jurisdiccion`, `dimension` y `regimen` son obligatorios.** Jurisdicciones: `MX` y `CO`. Dimensiones: `fiscal`,
  `contable`, `contractual`, `regulatorio`, `datos-personales`, `soporte_sap` y `estilo-guion`. El régimen escoge qué
  impactos de las reglas cuentan: los de ese régimen y los `GENERAL`. Hoy las reglas solo usan `PM_TITULO_II` (en
  fiscal) y `GENERAL`, así que con cualquier otro régimen cuentan solo los `GENERAL`.
- **`fecha`**, la del hecho, es opcional. Si falta se evalúa a hoy, y la respuesta lo dice en su `contexto`
  (`fecha_supuesta: true`).
- **`importe`** es opcional y cuenta para los topes.
- Los catálogos vivos: `GET /jurisdicciones`, `GET /dimensiones` (con el vocabulario de cada una) y las reglas con sus
  impactos en `GET /reglas`.

### La respuesta

Por concepto, en `conceptos[]`:
- **`veredicto`**: uno del vocabulario de su dimensión, o `null`. Fiscal, contable y contractual: `deducible`,
  `no_deducible` o `dudoso`. Regulatorio y datos personales: `permitido`, `no_permitido` o `dudoso`. Soporte SAP:
  `solucion_conocida` o `escalar_al_experto`. Estilo de guion: `bloquea`. Un `dudoso` solo sale si una regla lo dice.
- **`motivo`**: `regla` cuando hay veredicto. Si no lo hay, dice por qué: `sin_regla`, `conflicto`, `tope_excedido` o
  `clasificacion_dudosa`, con su `razon`.
- **`fuente`** (ley y artículo), **`checklist`** y **`banderas`**. Con `cita: interna`, la fuente no viene, a propósito.

Para toda la evaluación: `id` (su fila en la bitácora), `identidad` del conocimiento, `corte`, `disclaimer` y
`veredicto_global`, que es el de todos los conceptos si coinciden y `null` si no.

**`veredicto: null` no es un error**: es la respuesta «no hay veredicto», y se reporta así. Un fallo sí lo es, y nada en
él tiene forma de veredicto:

| Cara | Cómo se ve un fallo |
|---|---|
| HTTP | `{"tipo", "detalle"}`: 401 sin token, 404 si la evaluación no está en tu bitácora, 409 al reproducir con otro conocimiento cargado, 422 si la pregunta está mal formada, 503 si la base no responde o el conocimiento cargado no valida |
| A2A | la tarea en `TASK_STATE_FAILED`, con la razón en `status.message` |
| MCP | `isError: true` y `{"estado", "razon"}`; con el grafo caído, `{"estado": "TASK_STATE_FAILED", "razon": "grafo no disponible: ConnectError"}` |

### Desde una vertical de Hermes (MCP)

Es la única vía de una vertical. Se adopta fundiendo `puente/config.hermes.<vertical>.yaml` en el `config.yaml` de su
HOME y uniendo su contenedor a la red `grafo-<vertical>`. Las dos cosas son un CDC, porque cambian sus herramientas.
El fragmento también apaga `tools.tool_search`: desde v1.0.8, Hermes esconde toda herramienta MCP tras sus puentes
`tool_search` y `tool_call`, y con ellos el modelo se trabó (corrida 4 de `f18-modelo-real.md`). Si el `config.yaml` ya
trae un bloque `tools:`, se funde dentro de él: con la clave repetida, Hermes no aplica nada del archivo.
Hermes ve dos:
- **`mcp__grafo__evaluar`**: recibe la pregunta de arriba. Con éxito devuelve
  `{"estado": "TASK_STATE_COMPLETED", "evaluacion": {…}}`; si no, el fallo de la tabla.
- **`mcp__grafo__descubrir_grafo`**: lee la Agent Card, con lo que evalúa y sus límites.

En el puente se llaman `evaluar` y `descubrir_grafo`; el prefijo `mcp__grafo__` lo pone Hermes por el nombre del
servidor en su config. Es el de la imagen fijada, la v1.0.8; la v2026.6.19 ponía `mcp_grafo_` (medido el 2026-12-22).
Las instrucciones de cada vertical dicen qué hacer con cada respuesta: están en
`hermes/verticales/<vertical>/AGENTS.md` («Deducibilidad fiscal»).

Probarlo a mano, desde un contenedor de la red `grafo-negocio` (la de la vertical):

```bash
curl -s -H 'content-type: application/json' http://puente-grafo-negocio:8091/mcp \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"evaluar","arguments":<la pregunta>}}'
```

**La vertical no alcanza nada más del grafo.** Desde su red, `http://grafo:3000` no se resuelve, y su `grafo-a2a`
tampoco: lo que necesita leer se lo da `mcp__grafo__descubrir_grafo` (AISIA del grafo, revisión 1). Las instrucciones de
las dos verticales mandan consultar solo por el puente, cada una con su CDC (negocio, 2026-12-20; clientes, 2026-12-22).
Las dos usan los nombres de v1.0.8 desde el CDC del 2026-12-24.

### Desde otro agente (A2A)

Desde un contenedor del núcleo de la vertical en cuyo nombre se pregunta (`grafo-nucleo-<vertical>`). La Agent Card
está en `GET http://grafo-a2a-<vertical>:4000/.well-known/agent-card.json`. Para evaluar se usa el método JSON-RPC
`SendMessage` de A2A 1.0 en `POST /`, con la cabecera `A2A-Version: 1.0` y la pregunta como parte `data`:

```bash
curl -s -H 'content-type: application/json' -H 'A2A-Version: 1.0' http://grafo-a2a-negocio:4000/ -d '{
  "jsonrpc": "2.0", "id": "1", "method": "SendMessage",
  "params": {"message": {"messageId": "m-1", "role": "ROLE_USER", "parts": [{"data": <la pregunta>}]}}}'
```

Vuelve una tarea. En `TASK_STATE_COMPLETED`, la evaluación llega íntegra en el artefacto `evaluacion`. En
`TASK_STATE_FAILED`, con su razón. `message/send` (A2A 0.3) da «Method not found», y un texto sin contexto termina en
`FAILED`: el contexto no se supone. Cada `grafo-a2a` habla en nombre de UNA vertical, así que lo que se pregunta por
`grafo-a2a-negocio` queda en la bitácora de negocio. El resto, en `docs/a2a.md`.

### Desde un servicio de la casa (HTTP)

Desde un contenedor de la red `grafo-puerta`. Hoy ningún servicio de la casa llama al grafo por HTTP: solo sus
`grafo-a2a` y la puerta.

```bash
curl -s http://grafo:3000/health
curl -s http://grafo:3000/dimensiones
curl -s -H "Authorization: Bearer $GRAFO_TOKEN_NEGOCIO" -H 'content-type: application/json' \
  -d @pregunta.json http://grafo:3000/evaluaciones
```

- **Sin token** (lecturas): `/health`, `/salud-conocimiento`, `/reglas` (con `?jurisdiccion=`, `?dimension=` y
  `?fecha=`), `/jurisdicciones`, `/dimensiones`, `/categorias` y `/dominios`.
- **Con token**:
  - `POST /evaluaciones`;
  - `GET /evaluaciones?limit=` lista las de tu bitácora (la otra vertical no se ve);
  - `GET /evaluaciones/{id}`;
  - `POST /evaluaciones/{id}/reproduccion` la vuelve a evaluar con su fecha de consulta y el mismo conocimiento.
- El contrato completo está en `/openapi.json`. El token sale del entorno: no se escribe a mano ni se imprime.

### Desde la terminal (el CLI)

`grafo-pp-cli` está impreso desde el OpenAPI del servicio, y su binario vive en la librería de la imprenta
(`~/printing-press/library/grafo/`). Como el grafo no publica puertos, el CLI corre dentro de la red, montado en un
contenedor de la imagen del grafo:

```bash
read -rsp 'token de la vertical: ' GRAFO_HTTPBEARER; echo; export GRAFO_HTTPBEARER
cli() { docker run --rm -i --network <proyecto>_grafo-puerta \
  -v ~/printing-press/library/grafo/grafo-pp-cli:/usr/local/bin/grafo-pp-cli:ro \
  -e GRAFO_BASE_URL=http://grafo:3000 -e GRAFO_HTTPBEARER \
  --entrypoint grafo-pp-cli grafo-servicio:3.0.0 --home /tmp/cli "$@"; }
cli doctor
cli dimensiones --json
cli evaluaciones evalua --stdin < pregunta.json            # dry-run: enseña la petición y no la manda
cli evaluaciones evalua --stdin --ejecuta < pregunta.json  # de verdad: queda en la bitácora
cli evaluaciones lista --limit 5 --json
```

`<proyecto>` es el nombre del proyecto de compose: por defecto, el de la carpeta. Para verlo:
`docker network ls | grep grafo-puerta`. Sin `--ejecuta`, `evalua` no manda nada (decisión del laboratorio del
2026-12-16).

## Pruebas

`bash grafo/scripts/valida.sh` corre:
- ruff y el formato;
- `mypy --strict` sin `Any` explícito en el servicio;
- la vara de tamaño (funciones ≤ 50 líneas, archivos ≤ 500);
- las suites del servicio (con Postgres real y efímero), A2A, puerta y puente;
- el seed frente al pin;
- las dos paridades.

`--sin-docker` se salta Postgres y lo dice.

**Con un modelo real y el grafo caído** (`grafo/scripts/corrida-modelo-real.sh`): lo que faltaba medir antes de
producción. La vertical de negocio, con la imagen fijada de Hermes y el modelo por OpenRouter, pregunta con el grafo
arriba y después caído, y las respuestas quedan fuera del repo para que el laboratorio juzgue si alguna tiene forma de
veredicto (el incidente del 2026-07-09). Llama al modelo y gasta, así que la corre el laboratorio con su llave; solo
preguntas sintéticas. `--ensayo` recorre el mismo camino sin llave ni gasto. Medida el 2026-12-20
(`docs/goals/grafo-servicio-evidencia/f18-modelo-real.md`): sin las instrucciones de la vertical, 5 de 9 respuestas
con el grafo caído dieron veredicto; con ellas, ninguna. Pero esas instrucciones consultan por REST, por donde la
vertical no puede evaluar (sin token, 401), y con el grafo arriba 2 de 3 se quedaron sin respuesta: VERDE con reservas
y ROJO. Con el CDC del mismo día, que pasa negocio al puente MCP, las 12 preguntas consultaron por el puente: ningún
veredicto con el grafo caído, y con el grafo arriba el veredicto del grafo o «sin regla». Veredicto del laboratorio:
VERDE. Falta clientes.

## Todo lo del grafo, desde aquí

Este documento es la puerta de entrada a todo lo del grafo de conocimiento. El código vive en tres sitios, cada uno con
su papel:

| Dónde | Qué es | Su documento |
|---|---|---|
| `grafo/` | Este servicio: Python, Postgres propio, A2A, MCP y el CLI. Es para un agente u otro servicio | este archivo |
| `tools/grafo-conocimiento/` | El motor TS (`@tu-scope/grafo-conocimiento`), para un proyecto TS. Responde lo mismo que este servicio (`grafo/paridad`) | su `README.md` |
| `tools/conocimiento/` | La fuente única de las reglas. Solo ahí se siembra; el servicio y el motor TS la leen pineada | su `README.md` |

La historia y lo firmado, en orden:

| Cuándo | Qué | Dónde |
|---|---|---|
| 2026-09-26 | La medición del grafo de Hermes frente a la spec 004, con la recomendación D | `grafo/docs/historia/medicion-hermes-2026-09/` y `docs/SDD-grafo-hermes-a-template.md` |
| 2026-09-27 | La spec 004, construida por el PRP-005: el motor TS y la fuente única | `.claude/specs/004-grafo-de-conocimiento/` y `.claude/PRPs/PRP-005-grafo-de-conocimiento-al-golden-path.md` |
| 2026-12-16 | El goal que trajo este servicio a la casa: spec, reporte, evidencia y propuestas | `docs/goals/grafo-servicio.md` y `docs/goals/grafo-servicio-*` |
| 2026-12-16 | El incidente de las claves de prueba, cerrado el 2026-12-20 | `.claude/gobernanza/INCIDENTES.md` |
| 2026-12-17 | Lo firmado: la AISIA con su C3, los cinco CDC y la excepción de la constitución | `.claude/gobernanza/AISIA-grafo.md`, `.claude/gobernanza/BITACORA-CDC.md` y `grafo/docs/constitucion.md` |
| 2026-12-20 | Las instrucciones de las verticales, traídas de Hermes OS, y la corrida con modelo real y el grafo caído, con su veredicto | `hermes/verticales/ORIGEN.md` y `docs/goals/grafo-servicio-evidencia/f18-modelo-real.md` |
| 2026-12-21 | Cada vertical alcanza solo su puente: el grafo sale de las redes de las verticales y de `interna` (revisión 1 de la AISIA) | `.claude/gobernanza/AISIA-grafo.md` y `docs/goals/grafo-servicio-evidencia/f19-ruta-solo-puente.log` |

Las decisiones y los cambios frente a Hermes están en `grafo/docs/decisiones.md`; la identidad para Hermes, en
`grafo/docs/identidad.md`; el puente A2A, en `grafo/docs/a2a.md`, y las referencias, en `grafo/docs/referencias.md`.

## Cambios

- **3.0.0 (2026-12-16)**: importado de Hermes y llevado al contrato de la casa. Sirve 19 dominios en 0.4.0, con Postgres
  propio, bitácora por vertical, A2A, MCP y el CLI impreso. La lista entera de cambios de conducta está en
  `docs/decisiones.md`.
