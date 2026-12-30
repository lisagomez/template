# CDC: una skill, un prompt, una plantilla, el modelo, `settings.json`, `.mcp.json` o `gates.json`

**El cambio de conducta es tuyo; la firma es del laboratorio, y firma al fusionar.** Manda el procedimiento:
`.claude/gobernanza/GOBERNANZA.md` §2 y `.claude/memory/feedback/firmar-un-cdc.md`.

1. Rama propia en un worktree.
2. El cambio, lo más chico posible. Una skill nueva lleva `SKILL.md` con `name` y `description`. Si solo se invoca a
   mano, lleva también `disable-model-invocation: true`, y su descripción no se paga en cada sesión. Lo que ya dice
   otra skill o una memoria se referencia, no se copia.
3. Contrato de capa A en `.claude/gobernanza/golden-sets/contratos.json`: los patrones que la skill no puede perder y
   las formas prohibidas que no deben volver. Cada uno lleva su siembra: al quitarlo, la regresión se pone en rojo; al
   devolverlo, vuelve a verde.
4. El inventario. El conteo de skills en `README.md`, `.claude/README.md`, `CLAUDE.md` y `AGENTS.md`; la fila en
   `README.md`, `.claude/README.md` y `.claude/skills/SKILLS_README.md`; y después `npm run sincroniza:gemini` y
   `npm run inventario:vista`.
5. Mide: `npm run regresion`, `npm run mide:contexto` y `node scripts/verifica-gobernanza.mjs`.
6. La entrada en `.claude/gobernanza/BITACORA-CDC.md`, con «Aprobado por: **lisagomez** (el laboratorio), al
   fusionar el PR» y «aprobación humana ☑ (al fusionar)».
7. La capa B (`--trampa`) no la corres tú. Si hace falta, la decide el laboratorio y corre en una sesión fría.
8. `abrir-un-pr`, con el diff entero en el cuerpo o enlazado.

**Respuesta**: qué cambia en la conducta, la evidencia y lo que decide el laboratorio.
