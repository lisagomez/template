# Propuesta de CDC — Hermes v1.0.8 con el autoaprendizaje apagado

> **Propuesta fuera del registro.** La redactó el agente el 2026-12-21. Al firmarla, el laboratorio pega la entrada en
> `.claude/gobernanza/BITACORA-CDC.md` y borra este archivo. Mientras no esté firmada, el pin nuevo no se despliega.

### 2026-12-21 — Hermes: el pin sube de `v2026.6.19` a `v1.0.8` y el autoaprendizaje de las verticales queda apagado — radio: la imagen de agente de las dos verticales (`docker-compose.yml`, `docs/FASE0-INFRAESTRUCTURA.md`, `.hermes-baseline.json`), su configuración (`hermes/config.gobernanza.yaml`, nueva) y el vigilante `scripts/verifica-hermes.mjs`, rama `hermes/v1-y-evolucion`; sin modelo, skill, ruteo ni `gates.json`

- **Cambio**:
  1. la imagen de las dos verticales pasa a
     `nousresearch/hermes-agent:v1.0.8@sha256:9e2becbb852d515be0261ae813bffbfc5bd0389446e90e7518f93b4d58be90a0`
     (índice multiplataforma: amd64 `sha256:af161123…`, arm64 `sha256:799b427a…`), en el compose y en el runbook;
  2. `hermes/config.gobernanza.yaml`: el bloque que se fusiona en el `config.yaml` de cada vertical. Apaga la revisión
     en segundo plano (`auxiliary.background_review.enabled: false`) y los dos recordatorios que empujan a crear skills
     y escribir memoria (`skills.creation_nudge_interval: 0`, `memory.nudge_interval: 0`), y protege los archivos de
     instrucciones, más `MEMORY.md` y `USER.md`;
  3. `.hermes-baseline.json`: tag, digest, fecha y el método de la capa B de este cambio;
  4. el vigilante cuenta como releases solo los tags `vX.Y.Z` y dice «no pude verificar» si el tag pineado ya no está
     entre los 100 más recientes.
- **Por qué**: pedido del laboratorio del 2026-12-21 («aplica», sobre la revisión de Hermes y EvoMap). En producción la
  vertical no debe reescribir sus propias instrucciones ni crear skills sin CDC: eso es justo lo que C1 gobierna. Lo que
  la vertical aprenda entra como cápsula candidata por la spec 022, con gates y aprobación.
- **Evidencia** (2026-12-21):
  - claves leídas en el código de `v1.0.8` (`git show v1.0.8:`), no en la documentación. `background_review.enabled`
    vale `true` por defecto y **falla abierto**: si la clave falta o el YAML no carga, la revisión corre;
  - el digest y la configuración de la imagen se leyeron del registro (blob de configuración por `registry-1.docker.io`).
    `HERMES_HOME=/opt/data`; el panel sigue siendo el servicio s6 con `HERMES_DASHBOARD=1`, y exige basic auth o
    `HERMES_DASHBOARD_OAUTH_CLIENT_ID`. `HERMES_DASHBOARD_INSECURE` ya no existe;
  - licencia MIT; desde `v1.0.0` (2026-12-08) el versionado pasó de calver a semver;
  - **bug del vigilante, encontrado aquí**: esta mañana, sobre el pin viejo, dijo «sin novedades» porque
    `v2026.6.19` había salido de los 100 tags más recientes. Tras subir el pin contaba 19 «releases nuevas», que eran
    tags `canary`, `stable` y `-desktop`. Corregido. Sobre `v1.0.8`: «✓ sin novedades», salida 0. Con
    `--tag=v2026.6.19`: «✗ NO PUDE VERIFICAR», como debe;
  - la capa B automática del vigilante (`--capa-b`) salió con 2: el sitio de la documentación no respondió. La
    verificación se hizo a mano con el registro y el código, como queda escrito en el baseline;
  - **no se arrancó ningún contenedor**: esta máquina no tiene Docker.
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
