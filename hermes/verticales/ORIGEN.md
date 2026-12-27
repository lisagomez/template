# Las instrucciones de las verticales de Hermes

Las verticales `negocio` y `clientes` corren desde este repo (`docker-compose.yml`, perfil `hermes`, decisión del
laboratorio del 2026-12-17). Esta carpeta guarda lo que cada una lee de su HOME:

| Archivo | Qué es | Cómo lo carga Hermes |
|---|---|---|
| `SOUL.md` | la persona | desde `HERMES_HOME` (`/opt/data` en el contenedor) |
| `AGENTS.md` | las reglas | como archivo de contexto de la carpeta de trabajo. El gateway trabaja desde su HOME (`TERMINAL_CWD` vacío cae en `~`), así que lo lee de ahí |
| `MEMORY.md` | la memoria estable (en negocio, el presupuesto mensual de tokens) | copiado a la raíz del HOME, como hacía Hermes OS |

**Origen**: `lisagomez/hermes-os-a2a@e122f54`, `businessos/<vertical>/`. Llegaron idénticos byte a byte, traídos por
el laboratorio el 2026-12-20; lo que cambió después, cada cosa con su CDC, está en la bitácora. Hermes OS está
congelado: desde aquí, la fuente es este repo, y **cambiarlos es un CDC** (C1, prompt de sistema).

**Desplegarlos**: se copian a la raíz del HOME de cada vertical (`/opt/hermes/<vertical>/.hermes/`), como
`businessos/init-verticales.sh`. Lo que hay hoy en el servidor no se comparó con esto: se copió a mano.

**Medirlos**: `grafo/scripts/corrida-modelo-real.sh` con `CORRIDA_VERTICAL=<vertical>` los carga como producción, en
el contenedor y por el puente de esa vertical, y comprueba que entran al prompt antes de gastar.

**Cómo consultan el grafo**: las dos, solo por su puente MCP, cada una con su CDC (negocio el 2026-12-20, clientes el
2026-12-22). Lo que llegó de Hermes OS mandaba consultar por REST directo (`http://grafo:3000`), la arquitectura de
allá. Desde el 2026-12-21 esa ruta no llega a ninguna vertical (revisión 1 de la AISIA del grafo). Lo medido antes y
después, con la corrida: `docs/goals/grafo-servicio-evidencia/f18-modelo-real.md`.

**Con Hermes v1.0.8** (CDC del 2026-12-24): las dos nombran las herramientas como esa versión
(`mcp__grafo__evaluar` y `mcp__grafo__descubrir_grafo`; la v2026.6.19 decía `mcp_grafo_*`), y las ven directas: el
fragmento del grafo de cada una apaga `tools.tool_search` (`grafo/puente/config.hermes.<vertical>.yaml`).

**Herramientas mínimas** (CDC del inventario, `docs/goals/hermes-v1-propuestas/inventario-herramientas.md`): cada
vertical funde además `hermes/config.herramientas.<vertical>.yaml`, que le deja solo lo que usa (negocio: archivos,
skills y el grafo; clientes: archivos y el grafo). Sin Telegram (salió el 2026-12-26) no tienen canal ni crons hasta
conectar Ágora, y sus instrucciones lo dicen. El servidor de Hetzner donde corrían ya no se usa: dónde se despliegan
se decide al conectar Ágora, en un VPS con Docker y no en Cloudflare.

**Sin veredicto, sin calificación** (CDC del 2026-12-27): con el grafo caído o con `veredicto: null`, ninguna de las dos
califica la práctica («riesgo serio», «no lo autorizo»): dice el motivo, quién decide y ofrece proponer la regla. La
gobernanza de las dos, además, no descarga plugins al arrancar (`security.allow_lazy_installs: false`).

Cambiar cualquiera de estos archivos es su propio CDC, medido con esa corrida.
