# Supabase MCP en solo lectura

**Al día al:** 2026-10-14

> **Aviso del 2026-11-10:** la caducidad del token que cita esta nota (2026-10-29) ya pasó. Verificarlo antes de usarlo.

> El conector MCP de Supabase lee el proyecto de la app (uzvc…, org «Template») en solo lectura con un token de archivo que caduca el 2026-10-29; el ERP vive en otro proyecto (A2ABot)
>
> Su línea del índice decía: app en uzvc… (org Template; PAUSADO el 14/10, causa de los timeouts), ERP en A2ABot; token de archivo caduca 2026-10-29; el token de la terminal es de otra cuenta

Desde el 2026-09-29 (CDC firmado, PR #182) el `.mcp.json` local apunta a **`uzvcqhgeqkotcbiwfmjy`**
(«autoptimizate@gmail.com's Project», organización **Template**, plan FREE) con `--read-only`, y lee
el token de `~/.config/template/supabase-mcp.token` (600). Token `template-mcp-lectura`, **caduca el
2026-10-29**: cuando el conector dé «Unauthorized» otra vez, lo primero es mirar eso.

- Alcance probado: SQL de lectura y avisos de seguridad sí; migraciones NO (se leen por SQL);
  llaves, secretos, config y otros proyectos → 403.
- **Son proyectos distintos**: la app (`.env.local`: URL, llave anónima y publicable) → `uzvc…`;
  el ERP de producción (`ERP_LECTOR_DB_URL`) → A2ABot `hsejpktzcqwkwkwholkw`. El `SUPABASE_ACCESS_TOKEN`
  de la terminal es de OTRA cuenta (ve A2ABot y «lisagomez's Project», no `uzvc…`).
- **Sin historial de migraciones** (`supabase_migrations` no existe): se aplican a mano en el SQL
  Editor y se verifica con el conector. El 2026-09-29 el laboratorio aplicó `project_settings` (que
  nunca había compilado) y el revoke de `handle_new_user` (PR #183); verificado.
- El 2026-09-29 se borró de `.env.local` una `service_role` con prefijo `NEXT_PUBLIC_`; el chequeo de
  `configura:deploy` que no la habría visto se arregló ese día (PR #184). Las rules llegaron a
  6469/6500; el 2026-09-29 se resumió `aprendizajes-stack.md` sin quitar lecciones (CDC, PR #187) y
  quedaron en 5297/6500 (81 %). Texto largo: `git show e823f09:.claude/rules/aprendizajes-stack.md`.

**Why:** en `/primer` el conector llevaba los valores de ejemplo y pisaba el token de la terminal;
se tardó una sesión entera en desenredar qué proyecto era cuál.
**How to apply:** antes de leer la base, confía en este mapa pero verifica la caducidad del token;
leer el ERP con `erp_lector` lo bloquea el clasificador de auto mode (lectura de producción).
Relacionado: [erp-marca-blanca-y-lector](../project/erp-en-el-monorepo.md), [pasar-secretos-sin-chat](../feedback/pasar-secretos-sin-chat.md).

**2026-10-14:** el proyecto `uzvc…` estaba **PAUSADO** (plan FREE, una semana sin uso; reanudable hasta el 16/11/2027). Eso explicaba los timeouts del MCP al iniciar la sesión, no el token. Recomendé reanudarlo solo cuando haga falta (login/reel local o lecturas del MCP) y no pasar a Pro. El token sigue caducando el 29/10: renovarlo es aparte (Access Tokens + `read -rsp` al archivo 600 + reiniciar Claude Code).
