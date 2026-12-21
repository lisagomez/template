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
  `mcp_grafo_evaluar` y recibe el veredicto con su ley y su checklist, o el motivo de que no lo haya. Si el grafo está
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
docker compose --profile grafo-instala run --rm grafo-instala
# 2. El grafo. En cada despliegue, `grafo-migra` siembra solo como grafo_migrador:
docker compose --profile grafo up -d grafo-db grafo-migra grafo grafo-a2a-negocio grafo-a2a-clientes \
  puente-grafo-negocio puente-grafo-clientes
```

La llave maestra no está en el despliegue de rutina: el superusuario es el único que puede quitar el candado de la
bitácora, y solo aparece en la instalación (decisión del laboratorio del 2026-12-17). Sin la instalación hecha,
`grafo-migra` falla y dice cómo hacerla. Las claves de los roles no viajan en claro: la instalación manda su
verificador SCRAM. Cambiar `01-bitacora.sql` exige volver a instalar.

Nombra los servicios: `--profile grafo up` sin nombres arranca también los del perfil por defecto (`app` y `caddy`,
que sí publican puertos).

Resembrar un pin nuevo: `docker compose run --rm grafo-migra`. La bitácora no se toca, y el servicio recarga el
conocimiento solo en `GRAFO_RECARGA_S` segundos (300 por defecto). **Nunca se borra el volumen `grafo_pg`**: ahí vive
la bitácora.

## Uso

- HTTP: `POST /evaluaciones` con `Authorization: Bearer <token de la vertical>`:
  `{"contexto": {"jurisdiccion": "MX", "dimension": "fiscal", "regimen": "PM_TITULO_II", "fecha": "2026-06-15"},
  "conceptos": [{"descripcion": "Honorarios de consultoria fiscal"}]}`. El contrato completo está en `/openapi.json`.
- A2A: Agent Card en `/.well-known/agent-card.json` de `grafo-a2a-<vertical>`.
- Hermes: fundir `puente/config.hermes.<vertical>.yaml` en su `config.yaml`. Es un CDC.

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
(`docs/goals/grafo-servicio-evidencia/f18-modelo-real.md`): sin las instrucciones de la vertical, 5 de 9 respuestas con
el grafo caído dieron veredicto; con ellas, ninguna. Pero esas instrucciones consultan por REST, una ruta que desde la
vertical no existe, y con el grafo arriba 2 de 3 se quedaron sin respuesta: VERDE con reservas y ROJO. Con el CDC del
mismo día, que pasa negocio al puente MCP, las 12 preguntas consultaron por el puente: ningún veredicto con el grafo
caído, y con el grafo arriba el veredicto del grafo o «sin regla». Veredicto del laboratorio: VERDE. Falta clientes.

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

Las decisiones y los cambios frente a Hermes están en `grafo/docs/decisiones.md`; la identidad para Hermes, en
`grafo/docs/identidad.md`; el puente A2A, en `grafo/docs/a2a.md`, y las referencias, en `grafo/docs/referencias.md`.

## Cambios

- **3.0.0 (2026-12-16)**: importado de Hermes y llevado al contrato de la casa. Sirve 19 dominios en 0.4.0, con Postgres
  propio, bitácora por vertical, A2A, MCP y el CLI impreso. La lista entera de cambios de conducta está en
  `docs/decisiones.md`.
