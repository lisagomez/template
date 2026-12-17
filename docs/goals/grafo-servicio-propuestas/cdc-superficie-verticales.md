# Propuesta de CDC: el grafo en las verticales de Hermes

Propuesta sin firmar. Es la entrada tal como va en `~/propuesta-cdc.md`; al firmarla se anexa a `BITACORA-CDC.md` y se borra este archivo.

### 2026-12-17 — Hermes: las dos verticales corren desde este repo y consultan el grafo por su puente MCP (`mcp_grafo_descubrir_grafo` y `mcp_grafo_evaluar`) — radio: superficie de herramientas de las dos verticales de Hermes (el `config.yaml` de cada HOME, fuera del repo) y sus servicios en `docker-compose.yml` (`hermes-negocio`, nuevo, y la red de `hermes`, la de clientes), rama `grafo/servicio-python`; sin modelo, prompt, skill, ruteo ni `gates.json`; la imagen, la del ancla

- **Cambio**:
  1. `grafo/puente/config.hermes.negocio.yaml` y `config.hermes.clientes.yaml`: el fragmento que cada vertical funde
     en el `config.yaml` de su HOME, en el servidor y fuera del repo. Cada uno apunta a su propio puente.
  2. `docker-compose.yml`: las dos verticales corren desde este repo (decisión del laboratorio del 2026-12-17).
     `hermes-negocio` es nuevo, con su HOME y solo en `grafo-negocio` y `web`; `hermes`, la vertical clientes, se une
     a `grafo-clientes`. La misma imagen, fijada por el digest del ancla. Sin puertos.
  3. `docs/FASE0-INFRAESTRUCTURA.md` §7: los dos pasos para las verticales de producción, con su condición: solo si el
     grafo corre en el mismo host Docker.
- **Por qué**: decisión 1 del laboratorio, «usa las verticales de Hermes». Hermes no habla A2A, consume MCP, y el
  puente traduce. Cada puente habla con el `grafo-a2a` de su vertical, que lleva su token: lo que pregunta queda en
  su bitácora y la otra vertical no lo ve.
- **Evidencia** (2026-12-16, `docs/goals/grafo-servicio-evidencia/`):
  - `f9-hermes.log` y `f9b-tras-revision.log`: las dos verticales, cada una desde su red. Hermes descubre las dos
    herramientas; negocio recibe `permitido` (`MX-LAC-30-REGISTRO-RPAS`) y clientes, su veredicto; con el grafo
    caído, `TASK_STATE_FAILED` y nada con forma de veredicto;
  - `f9c-vertical-del-compose.log`: el `hermes` del compose (clientes) descubre las dos herramientas, recibe `deducible`
    (`MX-LISR-27-V`) y, con el grafo caído, `TASK_STATE_FAILED`; no resuelve el puente de negocio ni la base;
  - `f9d-las-dos-verticales.log`, con las dos desde el compose: negocio recibe `permitido` (`MX-LAC-30-REGISTRO-RPAS`)
    y su bitácora pasa de 0 a 1 mientras la de clientes sigue en 0; clientes recibe `deducible` en la suya. Desde
    negocio solo se resuelve su puente: ni el puente ni el A2A de clientes, ni la base, ni la red interna general.
    Con el grafo caído, `TASK_STATE_FAILED`. Puertos publicados: 0.
- **Lo que queda abierto**:
  - desde la red de una vertical se alcanzan las lecturas sin token del grafo (salud, dominios), medido; evaluar sin
    token da 401. El laboratorio decidió el 2026-12-17 dejarlas abiertas en la red (el C3, dentro de
    `AISIA-grafo.md`);
  - la conversación con un modelo real: no medida, sin llave. Antes de producción, una corrida con modelo real y el
    grafo caído: el incidente del 2026-07-09 fue un modelo que leyó un error como respuesta;
  - Hermes en Cloudflare, o en otro host: previsto, no hecho. Sin red que compartir habría que exponer el puente, y
    eso exige C3, AISIA y gate humano (decisión del laboratorio del 2026-12-16).
- **Gate aplicado**:
  diff visible ☐
  regresión ☐ (capa A en el `validate`; para la superficie, `f9c`)
  aprobación humana ☐
  pineo ☑ (la imagen de Hermes por el digest de `.hermes-baseline.json`, sin mover el ancla)
- **Aprobado por**: pendiente
