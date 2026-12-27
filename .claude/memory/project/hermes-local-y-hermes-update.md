# Hermes local y el skill global `/hermes-update` — en qué quedamos (2026-09-14)

**Al día al:** 2026-12-26

> **Parado el 2026-12-26.** El laboratorio decidió «quitamos hermes personal y dejamos solo negocio y clientes». Se paró
> y se desactivó `hermes-gateway.service` (`systemctl --user stop` + `disable`); los datos siguen en `~/.hermes`
> (7,8 GB) y no se borró nada. En su `.env` quedan credenciales vivas: el bot de Telegram, el de Discord y la sesión de
> WhatsApp. Parar no es revocar: se revocan en BotFather, en el portal de Discord y en Dispositivos vinculados de
> WhatsApp. Abierto: respaldar y borrar `~/.hermes`, las imágenes `hermes-agent:v2026.6.19` y `hermes-sandbox:desktop`,
> y la skill global `hermes-update`, que queda sin uso.

## Dos Hermes que no son el mismo

- **Local, en esta máquina**: instalación git en `~/.hermes/hermes-agent` (rama `main`, **clon
  superficial `--depth 1`**, venv dentro, wrapper `~/.local/bin/hermes`). Gateway como unidad
  systemd **de usuario** (`~/.config/systemd/user/hermes-gateway.service`, sin sudo; `sudo -n`
  no funciona aquí). Canales Telegram, Discord y WhatsApp. Se actualiza con su propio
  `hermes update` (`--check` y `--plan` son de solo lectura; `--backup` fuerza zip completo;
  `--yes` no bloquea; restore = `hermes import <zip>` desde v0.21.3).
- **Producción**: imagen `nousresearch/hermes-agent` pineada por digest en `.hermes-baseline.json`,
  vigilada por `npm run vigila:hermes`; mover el pin es CDC humano. Ver
  [[infraestructura-agentes]] y `docs/SDD-hermes-verificacion.md`.

Confundirlos lleva a "actualizar Hermes" tocando el pin de producción, o a creer que el vigilante
del repo cubre la instalación local. **No la cubre.**

## El skill global `/hermes-update`

Vive **fuera del repo**, en `~/.claude/skills/hermes-update/` (SKILL.md + `scripts/hermes_update.py`
solo stdlib + `references/actualizador-de-hermes.md` con los hechos medidos del actualizador). Se
decidió global porque Hermes es herramienta de la máquina, no del template que se clona a clientes;
por eso no pasa por el CDC del repo y esta memoria es lo único que lo registra aquí.

Se compiló con `/goal-compiler` (spec en `~/.claude/specs/GOAL-hermes-update.md`) y el `/goal`
convergió en una sesión. Tres pasos: `revisa` (solo lectura: estado, salud en semáforo, changelog
destilado por grupos, relación con la fábrica, VEREDICTO con gates) → **una** pregunta al humano →
`aplica --si` (respaldo completo + `hermes update --yes`, log en `~/.hermes/logs/hermes-update/`)
→ `verifica` (HEAD == objetivo del recibo, gateway con pid nuevo y canales conectados, doctor sin
regresiones, recibo humano con rollback en tres líneas). No reimplementa nada de `hermes update`:
orquesta y pone gates (config que no parsea, sin respaldo, sin sí explícito, disco, método no git).

## Lo que se encontró ese día (y se arregló con el sí del dueño)

- **`~/.hermes/config.yaml` llevaba días roto**: un bloque `bot_token/allowed_user_ids/…` metido bajo
  `platform_toolsets.telegram` (que es una lista). Hermes corría con la config **por defecto** e
  ignoraba todos los overrides; el aviso salía en **stderr** de `hermes --version`, donde nadie mira.
  Respaldo `config.yaml.bak-2026-09-14`; se quitaron las 8 líneas (las opciones estaban duplicadas
  en el `telegram:` de nivel superior).
- **El token de Telegram de `.env` estaba revocado** desde el 2026-09-13 07:04 (951 `InvalidToken`;
  el bot nunca conectó). El válido (bot `liziris_bot`) era el del bloque roto. Probados ambos con
  `getMe`, el válido pasó a `.env` (respaldo `.env.bak-2026-09-14`). Conectó a las 23:19:08.
- **El gateway corría código de junio**: arrancó el 13/09 07:04, antes de la actualización de las
  08:59, y nadie lo reinició. `revisa` compara arranque del gateway con el reflog y lo avisa.
- No es incidente (C6): sin fuga ni acción irreversible no autorizada — fallo operativo del agente
  personal, cerrado con auto-blindaje en el SKILL.md.

## Corrida real

v0.21.2 @ `422bc9bd` → **v0.21.3 @ `f9ea3a53`** (533 commits, 94 s): zip de 285 MB en 13,7 s,
`reset --hard` por "orphan divergence" (clon superficial; Hermes guarda el HEAD previo en
`refs/hermes-update-backups/`), deps, web UI, **config v30 → v45**, gateway drenado y reiniciado
(pid 357 → 222610), recibo `outcome=success`, flota `current`. La migración avisó de rarezas
previas de la config (toolset `moa` desconocido en telegram; `teams` y `google_chat` sin toolsets)
que siguen en la cancha del dueño.

## Lecciones que ya están en el skill

- **Upstream no se está quieto**: 15 commits nuevos durante los 94 s, 55 una hora después. "Al día"
  se mide contra el objetivo del recibo (`post_update.sha`), no contra la punta de `origin/main`;
  "N commits detrás" justo después de actualizar es información, no fallo.
- `hermes --version` llama **upstream** a la punta remota y **local** al HEAD.
- El changelog sale de la API de GitHub (`gh api`, `curl` de respaldo) porque el clon no tiene
  historial; igual que hace el propio `--check` de Hermes.
- En segundo plano, sin `line_buffering` la salida y el log quedan vacíos hasta el final.

## Hermes local vs imagen de producción

> Venía de la memoria automática (al día al 2026-10-24). Su línea del índice decía: /hermes-update (global) toca solo el git de ~/.hermes; el pin de .hermes-baseline.json es CDC; config y token arreglados el 14/09; actualizado el 16/09 a f554d1d4 y el 23/10 a v0.22.5 (8edc5ea2): rojo falso por `latest.json` del gestor de paquetes, computer_use activado por el update y quitado de Telegram el mismo día, WhatsApp de Hermes APAGADO el 23/10 (self-chat no oficial, sin conectar desde junio); Discord DESCONECTADO el 24/10 (`discord.enabled: false`, token aún en .env; computer_use quitado de Discord y Telegram el 23/10); skill corregido el 23/10

Hermes Agent existe en dos sitios que NO son el mismo:
- **Local** (esta máquina): instalado por git en `~/.hermes/hermes-agent` (rama `main`, clon superficial
  `--depth 1`, venv dentro, wrapper `~/.local/bin/hermes`), gateway como unidad systemd **de usuario**
  (`hermes-gateway.service`, sin sudo), canales Telegram/Discord/WhatsApp. Se actualiza con su propio
  `hermes update` (`--check`/`--plan` de solo lectura, `--backup` completo, `--yes`; restore = `hermes import <zip>`).
- **Producción**: imagen Docker `nousresearch/hermes-agent` pineada por digest en `.hermes-baseline.json`,
  vigilada por `npm run vigila:hermes`; mover el pin es CDC humano (`docs/SDD-hermes-verificacion.md`).

**Skill global `/hermes-update`** (2026-09-14): `~/.claude/skills/hermes-update/` (SKILL.md + `scripts/hermes_update.py`
con `revisa` → pregunta → `aplica --si` → `verifica`; referencia con los hechos del actualizador). Spec del goal en
`~/.claude/specs/GOAL-hermes-update.md`. Nada de esto vive en el repo del template. Logs propios en
`~/.hermes/logs/hermes-update/`; recibo de Hermes en `~/.hermes/logs/update_receipts/latest.json`.

Corrida real 2026-09-14: v0.21.2 @ 422bc9bd → v0.21.3 @ f9ea3a53 (533 commits, 94 s), config migrada v30→v45.
Corrida real 2026-09-16: f9ea3a53 → f554d1d4 (1 208 commits, ~2 min, gateway pid 362→37230, Telegram conectó). `hermes update`
salió con rc=1 DESPUÉS de aplicar (fleet check sin filas + ImportError atexit del proceso viejo) y por eso NO escribió recibo:
`verifica` daba rojo falso contra el recibo del 14/09. Arreglado en el skill: el objetivo sale del log de aplicación
(`[main @ sha]`) y un recibo anterior al inicio se declara viejo. WhatsApp (bridge muere, exit 1) sin conectar: ajeno al update. (Lo de «Discord sin conectar» era un error de lectura: sus conexiones son INFO y solo están en `logs/gateway.log`, no en el journal; corregido el 23/10.)
Corrida real 2026-10-23: v0.21.3 @ f554d1d4 → v0.22.5+195 @ 8edc5ea2 (21 896 commits, ~6 min, gateway pid
2879999→3503190, Telegram conectó, Python 3.11→3.14 en runtime aislado; config v45→v52). Respaldo
`~/.hermes/backups/pre-update-2026-10-23-060119.zip`. `verifica` dio **rojo falso**: en v0.22 el gestor de paquetes
sobrescribe `latest.json` con sus recibos (`kind: sync|plugin-check`, `outcome: ok`); el de la actualización es
`update_<fecha>_….json` (`outcome: success`). Sin arreglar en el script al cierre de la sesión. La actualización
instaló `cua-driver` por defecto: **`computer_use` pasó a disponible y está en `platform_toolsets.telegram`**
(Telegram limitado a 1 id en `telegram.allowed_user_ids`). Con el sí del laboratorio se QUITARON `computer_use` y `moa` de `platform_toolsets.telegram` ese mismo día (respaldo `config.yaml.bak-2026-10-23-telegram`; `hermes tools list --platform telegram` lo muestra disabled; gateway pid 3513604, Telegram conectó). En `cli` sigue activo. WhatsApp no conecta
desde antes: su bridge choca en el 3000 con el `next-server` de `~/code/a2aboths/businessos/frontends/meeting-copilot`
(arranca con el boot, mismo segundo que el gateway); `revisa` lo contaba como «0 fallos de conexión». Era modo `self-chat` sobre el número PERSONAL con Baileys 7.0.0-rc13 (no oficial), sesión sin conectar desde el 27/06 y 20 010 EADDRINUSE. Con el sí del laboratorio se APAGÓ el 23/10 (`WHATSAPP_ENABLED=false` en `~/.hermes/.env`, respaldo `.env.bak-2026-10-23-whatsapp`; gateway pid 3527347, el bridge ya no arranca). **Discord SÍ conecta** (bot `a2aboths#0869`), sin lista de usuarios ni de canales y sin nadie pareado (default deny: hoy nadie puede ordenarle nada), pero `hermes-discord` incluye `computer_use`, `terminal` y `discord_admin`: latente para el primero que se paree. Con el sí del laboratorio se QUITÓ `computer_use` de Discord el 23/10 con `hermes tools disable --platform discord computer_use` (respaldo `config.yaml.bak-2026-10-23-discord`): expande `hermes-discord` a lista explícita (18) y registra el «no» en `known_builtin_toolsets`/`known_plugin_toolsets` para que un update no lo reactive. Gateway pid 3631062. **El 24/10 se DESCONECTÓ Discord** por decisión del laboratorio: `enabled: false` en el bloque `discord:` de nivel superior de `config.yaml` (Hermes lo trata como desactivación explícita y el token de `.env` ya no lo enciende; respaldo `config.yaml.bak-2026-10-24-discord-off`); gateway pid 932540→940320, 0 líneas de Discord tras el reinicio, `hermes status --full` lo da `✗ not configured`, Telegram conectó. El token sigue en `.env` y el bot existe en el portal de Discord: desconectar no es revocar. El skill /hermes-update se corrigió ese día (recibo `update_*.json`, `--check` del canal stable, estado por canal con journal + gateway.log, sección «Superficie de los canales» con 🟡 rc 4; 12 pruebas; respaldo `~/.claude/backups/hermes-update-skill-2026-10-23.tar.gz`). WhatsApp — reactivarlo: otro puerto + QR nuevo + C3/C4 (tercer canal externo; los contactos pasan por el bridge). El WhatsApp con clientes NO es este.
Ese día (14/09) se encontró y arregló: `~/.hermes/config.yaml` roto (bloque `bot_token/...` metido bajo
`platform_toolsets.telegram`; respaldo en `config.yaml.bak-2026-09-14`) y el token de Telegram de `.env`
revocado desde el 13/09 (el válido, bot `liziris_bot`, estaba en el bloque roto; ahora en `.env`, respaldo
`.env.bak-2026-09-14`). Telegram conectó tras el reinicio.

**Why:** confundir los dos Hermes lleva a "actualizar Hermes" tocando el pin de producción (CDC) o a creer que el
vigilante del repo cubre la instalación local (no la cubre). Y `hermes --version` avisa de la config rota solo en
stderr: nadie lo vio durante días.
**How to apply:** `/hermes-update` → instalación local, nunca `.hermes-baseline.json`. Upstream se mueve cada
pocos minutos: "N commits detrás" justo después de actualizar es normal. Ver [entorno-local-wsl-docker](../reference/entorno-git-y-red.md).
