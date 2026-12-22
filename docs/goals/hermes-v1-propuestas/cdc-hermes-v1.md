# Propuesta de CDC — Hermes v1.0.8 con el autoaprendizaje apagado

> **Propuesta fuera del registro.** La redactó el agente el 2026-12-21. Al firmarla, el laboratorio pega la entrada en
> `.claude/gobernanza/BITACORA-CDC.md` y borra este archivo. Mientras no esté firmada, el pin nuevo no se despliega.
> El pin y la configuración entraron en `main` con el #457 (2026-12-22), antes de la firma y sin las correcciones de
> la revisión, que llegan por la rama `hermes/correcciones-457`. Estar en `main` no es desplegar.

### 2026-12-21 — Hermes: el pin sube de `v2026.6.19` a `v1.0.8` y el autoaprendizaje de las verticales queda apagado — radio: la imagen de agente de las dos verticales (`docker-compose.yml`, `docs/FASE0-INFRAESTRUCTURA.md`, `.hermes-baseline.json`), su configuración (`hermes/config.gobernanza.yaml`, nueva), el vigilante `scripts/verifica-hermes.mjs` (y su diseño, `docs/SDD-hermes-verificacion.md`) y el arnés de medición `grafo/scripts/corrida-modelo-real.sh`, ramas `hermes/v1-y-evolucion` (#457, en `main`) y `hermes/correcciones-457`; sin modelo, skill, ruteo ni `gates.json`

- **Cambio**:
  1. la imagen de las dos verticales pasa a
     `nousresearch/hermes-agent:v1.0.8@sha256:9e2becbb852d515be0261ae813bffbfc5bd0389446e90e7518f93b4d58be90a0`
     (índice multiplataforma: amd64 `sha256:af161123…`, arm64 `sha256:799b427a…`), en el compose y en el runbook,
     también en el wizard de §5, que baja la imagen fuera del compose;
  2. `hermes/config.gobernanza.yaml`: el bloque que se fusiona en el `config.yaml` de cada vertical. Apaga la revisión
     en segundo plano (`auxiliary.background_review.enabled: false`) y los dos recordatorios que empujan a crear skills
     y escribir memoria (`skills.creation_nudge_interval: 0`, `memory.nudge_interval: 0`), y protege los archivos de
     instrucciones, más `MEMORY.md` y `USER.md`;
  3. `.hermes-baseline.json`: tag, digest, fecha y el método de la capa B de este cambio;
  4. el vigilante cuenta como releases solo los tags `vX.Y.Z`; toma la fecha del pin de la consulta del tag (A2) y
     pagina el listado hacia atrás hasta pasarla. Solo dice «no pude verificar» si no llega a contarlas **y** no
     tiene otro rojo: un A0, A2 o A3 medido sale con su informe. A0 exige además que toda mención de la imagen en el
     runbook lleve el digest del compose;
  5. el runbook: el usuario y la contraseña del dashboard pasan a obligatorios (sin ellos no arranca), y el §8.1 nuevo
     mueve el pineo en un servidor que ya corre con respaldo en frío del HOME antes y su vuelta atrás;
  6. el arnés de medición del grafo importa `discover_mcp_tools` de donde vive en `v1.0.8` y mide con la misma
     configuración de gobernanza que producción.
- **Por qué**: pedido del laboratorio del 2026-12-21 («aplica», sobre la revisión de Hermes y EvoMap). En producción la
  vertical no debe reescribir sus propias instrucciones ni crear skills sin CDC: eso es justo lo que C1 gobierna. Lo que
  la vertical aprenda entra como cápsula candidata por la spec 022 (entró en `main` con el #457 como propuesta sin
  aprobar; no es parte de este CDC), con gates y aprobación.
- **Evidencia** (2026-12-21):
  - claves leídas en el código de `v1.0.8` (`git show v1.0.8:`), no en la documentación. `background_review.enabled`
    vale `true` por defecto y **falla abierto**: si la clave falta o el YAML no carga, la revisión corre;
  - el digest y la configuración de la imagen se leyeron del registro (blob de configuración por `registry-1.docker.io`).
    `HERMES_HOME=/opt/data`; el panel sigue siendo el servicio s6 con `HERMES_DASHBOARD=1`, y exige basic auth o
    `HERMES_DASHBOARD_OAUTH_CLIENT_ID`. `HERMES_DASHBOARD_INSECURE` ya no existe;
  - licencia MIT; desde `v1.0.0` (2026-12-08) el versionado pasó de calver a semver;
  - **bug del vigilante, encontrado aquí**: esta mañana, sobre el pin viejo, dijo «sin novedades» porque
    `v2026.6.19` había salido de los 100 tags más recientes. Tras subir el pin contaba 19 «releases nuevas», que eran
    tags `canary`, `stable` y `-desktop`;
  - **la primera corrección se quedaba corta** (revisión del #457): con ~15 canarios al día, la página de 100 tags
    cubre 6 días (medido: 799 tags; `v1.0.8` ya en la posición 21), así que el vigilante habría dicho «no pude
    verificar» casi cada semana, y tapaba rojos ya medidos: el control negativo salía con 2 en vez de 1 y un A3 con el
    pin fuera de la página perdía su informe. Con la corrección del punto 4, contra el registro real: `v1.0.8` →
    «sin novedades», salida 0; `--tag=v0000.0.0` → 1; `--tag=v2026.6.19` → 43 releases por delante. Contra un
    registro simulado que pagina: A3 con el pin en la página 3 → 1 con su informe; un listado que no llega a la fecha
    del pin → 2; el wizard sin digest → rojo A0;
  - la capa B automática (`--capa-b`) salió con 2 en la primera corrida (el sitio de la documentación no respondió).
    Repetida en la revisión: B1, B2 y B4 en verde; B3 en rojo para `HERMES_DASHBOARD_BASIC_AUTH_PASSWORD` y `_SECRET`,
    porque la documentación las escribe abreviadas. Las dos existen: las lee `plugins/dashboard_auth/basic` de `v1.0.8`;
  - `discover_mcp_tools` se mudó a `tools.mcp.manager` (la exporta `tools.mcp`); `tools.mcp_tool` ahora es alias de
    `tools.mcp.connection`, que no la tiene. El dashboard en `0.0.0.0` sin proveedor de auth falla cerrado
    (`DashboardAuthRefusal`). Los dos, leídos en el código de `v1.0.8`;
  - **no se arrancó ningún contenedor todavía** (queda abierto, abajo).
- **Lo que queda abierto**:
  - arranque real de las dos verticales con la configuración fusionada, y comprobar en sus logs que la revisión en
    segundo plano no corre;
  - **la herramienta de memoria sigue pudiendo escribir**: los patrones protegidos solo cubren las herramientas de
    archivos. Apagar los recordatorios baja la frecuencia, no la cierra. Cerrarla del todo es otra decisión (quitar la
    herramienta del toolset de la vertical);
  - el panel por vertical y su autenticación, y la migración a OIDC;
  - la capa B la decide y la corre el laboratorio.
- **Gate aplicado**:
  diff visible ☐
  regresión ☐ (capa A en el `validate`; la capa B la decide el laboratorio)
  aprobación humana ☐
- **Aprobado por**: (falta la firma del laboratorio)
