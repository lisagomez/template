# Hermes ↔ extractor por MCP, solo terminal

**Al día al:** 2026-10-24

> Hermes local conectado al extractor documental del template por MCP→A2A (spec 010 RF-22/23), solo en la terminal; cómo se levanta, qué quedó probado y qué falta decidir (23/10)
>
> Su línea del índice decía: 23/10: MCP→A2A→OCR local probado de punta a punta con CFDI sintético; telegram/discord con no_mcp; servicios eran de una sesión; DESACTIVADO el 24/10 (`enabled: false`) hasta que haya uso real

**2026-10-23 · conectado y probado de punta a punta, solo en `cli` de Hermes.**

Cadena (todo en 127.0.0.1): Hermes `mcp_servers.extractor` → `tools/extractor-documental/servicio/mcp-para-hermes.mjs`
(:8091, `PUENTE_CARPETA=~/documentos-hermes`) → puente A2A del template (`npx next dev --turbopack -p 3007 -H 127.0.0.1`,
`A2A_URL_BASE`, `EXTRACTOR_SERVICIO_URL=http://127.0.0.1:8080`) → `servicio/servidor.mjs` (:8080, Tesseract local con las
tres variables de [entorno-local-wsl-docker](../reference/entorno-git-y-red.md), Mistral apagado: la decisión C4 solo hace falta para Mistral).
La clave A2A vive en `~/.config/extractor-hermes/a2a.clave` (600): la tienen el template y el conector, **Hermes no**.
El :8090 lo ocupa otro proceso.

Por qué el conector MCP y no el cliente A2A nativo de Hermes: el cliente de Hermes solo manda `Authorization: Bearer`
(el puente exige `X-API-Key`) y solo partes de TEXTO (sin PDF ni imagen; un XML sí pasaría). El conector resuelve ambas.

Alcance: un servidor MCP en Hermes cae en TODOS los canales salvo los que lleven `no_mcp`: se añadió `- no_mcp` a
`platform_toolsets.telegram` y `.discord` ANTES de registrar el servidor (respaldo `config.yaml.bak-2026-10-23-mcp`).
`hermes tools list --platform X` engaña (lista el servidor en todos); la verdad es `_get_platform_tools` (script
`resuelve_canales.py` con el Python de `~/.hermes/tools/python-3.14.9…`): cli sí, telegram/discord no.

Probado: tarjeta, 401 sin clave, `/a2a/health`, `hermes mcp test extractor` (2 herramientas), y `hermes -z … --toolsets
extractor` con el CFDI SINTÉTICO `cfdi-40-pagos-20.xml`: respuesta idéntica a la del extractor (P, 1160.00, 38 campos,
0 a revisión). `hermes chat -q -t mcp-extractor` NO carga MCP (no reconoce ese nombre); `-z` aprueba todo solo
(YOLO): siempre con `--toolsets extractor`.

Ese mismo día, con la sesión inactiva, Claude Code los mató los tres por memoria baja del sistema (15 GB, con `next dev` y otros procesos): no fue fallo de ellos.

**2026-10-24 · DESACTIVADO por decisión del laboratorio** (la prueba pasó, aún no hay uso diario): `enabled: false` en
`mcp_servers.extractor` con comentario (respaldo `config.yaml.bak-2026-10-24-mcp-off`); `hermes mcp list` → `✗ disabled`;
gateway pid 3650803→932540, Telegram y Discord conectaron, 0 intentos al :8091. Clave, carpeta y `no_mcp` siguen en su sitio.

**Why:** los tres procesos eran tareas de fondo de UNA sesión de Claude Code: mueren con ella y Hermes queda con un
MCP configurado que no responde. Permanente desde `~/code/template` no sirve: ahí trabajan otras sesiones y entran
merges (la copia compilada caduca y `next build` compite); iría en worktree propio fijado a un commit.
**How to apply:** reactivar solo cuando haya uso real: `enabled: true` + levantar los 3 servicios (o hacerlo
permanente con unidades systemd de usuario, `next start` y worktree fijado); darlo a Telegram es C3+C4 (los CFDI llevan RFC de
terceros y lo extraído va al modelo de Hermes en OpenRouter); (3) bearer en el puente para el cliente A2A nativo
sería cambio del template con PR. Ver [hermes-local-vs-imagen-produccion](../project/hermes-local-y-hermes-update.md).
