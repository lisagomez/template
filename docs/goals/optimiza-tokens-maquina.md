# Propuesta de configuración de ESTA máquina (no es un CDC del repo)

> Goal `optimiza-tokens`. **No se aplicó nada.** Esto no cambia el repo: cambia lo que esta máquina le carga a cada
> sesión de este proyecto. Lo decide el laboratorio; si lo quiere versionado, va por CDC en `.claude/settings.json`.

Medido en la sesión más reciente de la ventana (2026-11-13) y en los 25 transcripts de 2026-10-18 → 2026-11-15.
Un millón de tokens de suelo cuesta **US$54,34 por sesión** (escritura + sus relecturas), y aquí hay **26,3
sesiones al mes**.

| qué | tokens/sesión | uso en 25 sesiones | USD/mes | cómo, por proyecto | qué se pierde |
|---|---|---|---|---|---|
| MCP `rea` (229 herramientas; es de usuario, `~/.claude.json`) | 4 555 | 0 | 6,51 | `/mcp` → desactivar en este proyecto (lo guarda en `disabledMcpServers` del proyecto) | nada aquí; sigue en los demás proyectos |
| plugin `small-business` (gmail, calendar, drive, shopify y 27 servidores de solo autenticación) | 4 163 + 206 de skills | 0 | 6,25 | `/mcp` para sus servidores en este proyecto; o `/plugin` para apagarlo aquí | nada aquí; Gmail/Calendar siguen por `gog` (skill `google-workspace`) |
| `~/code/CLAUDE.md` (directorio padre) | 4 661 | entra siempre | 6,67 | `claudeMdExcludes: ["**/code/CLAUDE.md"]` en `.claude/settings.local.json` (por máquina, sin CDC según `trayectorias/README.md`) | nada: es una copia vieja de la fábrica |
| MCP `supabase` | 709 | 0 | 1,01 | — | **no se recomienda**: `execute_sql` de solo lectura no lo sustituye `supabase-pp-cli` |
| MCP `playwright` | 384 | 1 | 0,55 | `/mcp` | nada: la regla de QA ya prefiere `playwright cli` |
| MCP `next-devtools` | 59 | 0 | 0,08 | — | no compensa |

**Lo de `~/code/CLAUDE.md` no es solo dinero.** Es la versión anterior de las instrucciones de la fábrica: dice
«15 herramientas» y enseña `npx playwright navigate | screenshot --output`, la sintaxis inventada que
`.claude/rules/aprendizajes-gobernanza.md` (2026-08-25) documenta como inexistente. Entra en **cada** sesión,
antes que `AGENTS.md`, y **contradice** a la fuente única. Si otros proyectos de `~/code/` lo necesitan, la
exclusión por proyecto lo deja ahí para ellos.

**Total recomendable: ~US$20/mes** (las tres primeras filas), riesgo 1: reversible en un comando y sin capacidad
usada que se pierda. Se mide en la siguiente corrida de `node docs/goals/optimiza-tokens-mide.mjs`:
`suelo.porFuente["suelo-maquina:claude-md-padre"].actual` → 0 y `mcp.servidores` sin `rea` ni `plugin-small-business`.
