# Borrador de CDC-3 — que el sensor vea el suelo real, o que diga por qué no puede

> **Borrador fuera de la bitácora** (goal `optimiza-tokens`). No está aplicado. Se pega en
> `.claude/gobernanza/BITACORA-CDC.md` con la firma del laboratorio y este archivo se borra.

### AAAA-MM-DD — `mide:tokens` entra al padrón como medición, y el presupuesto declara su equivalencia en tokens de Claude

- **El problema, medido** (2026-11-15): `mide:contexto` dice 12 033 tokens. Mide los archivos del repo con un ratio
  calibrado contra o200k (3,644 caracteres/token). La primera llamada real carga **72 433 tokens de Claude**:
  arnés 35 424, máquina 19 248 y repo 17 761. Los mismos archivos del repo entran como **17 761 tokens de Claude
  (×1,48)**: el texto en español da **2,19–2,35 caracteres por token de Claude**, medido contra el `usage` en 2 966
  intervalos. El gate no está mal (controla crecimiento), pero **mide en otra unidad y ve el 24,5 % del suelo**, y
  nada lo dice.
- **Por qué no puede verlo todo el gate**: el suelo del arnés y de la máquina no está en el repo. Solo se ve en los
  transcripts de `~/.claude/projects/`, que en CI y en un clon fresco no existen y que el arnés borra a los 30 días.
  Un gate de `validate` que lee la máquina daría verdes distintos en cada máquina: **por eso va como medición, no
  como gate**, igual que `mide:mcp`.
- **Qué cambia**:
  1. `git mv docs/goals/optimiza-tokens-{lee,atribuye,escenarios,tablas,mide}.mjs scripts/tokens/{lee,atribuye,escenarios,tablas,mide}.mjs`
     (los imports relativos cambian de nombre; el resto del código es el de este goal, sin texto de transcripts, y
     escribe sus agregados en `docs/goals/optimiza-tokens-medicion.*` o donde diga `--salida`).
  2. `package.json`, junto a `mide:mcp`:
     ```diff
          "mide:mcp": "node scripts/mide-mcp.mjs",
     +    "mide:tokens": "node scripts/tokens/mide.mjs",
     ```
  3. `.claude/gates.json`, entrada nueva tras `mide:mcp` (inactiva, con su motivo y lo que falta):
     ```diff
     +    {
     +      "nombre": "mide:tokens",
     +      "runner": "comando",
     +      "comando": "npm run mide:tokens -- --sin-escribir",
     +      "guarda": "el suelo REAL de cada sesion (arnes, maquina y repo, en tokens de Claude medidos contra el `usage`) y donde se paga cada token: lo que `mide:contexto` no ve",
     +      "evidencia": "tablas por fuente, gasto por modelo, tipo de token y accion, escenarios contrafactuales; solo agregados, nunca texto",
     +      "perfiles": [],
     +      "activo": false,
     +      "motivo": "Lee los transcripts de ESTA maquina (~/.claude/projects): en CI y en un clon fresco no existen y el arnes los borra a los 30 dias. Es una medicion local, no un criterio binario: en validate seria un gate que cambia de color segun la maquina.",
     +      "falta": "Un umbral declarado sobre el suelo real (arnes + maquina + repo, en tokens de Claude) y una fuente que exista fuera de esta maquina. Mientras no existan, se corre a mano al evaluar un MCP, un plugin o un cambio de AGENTS.md."
     +    },
     ```
  4. `.claude/presupuesto-contexto.json`, dentro de `calibracion`, un campo nuevo; **los topes no cambian**:
     ```diff
          "error_medido_2026_08_23": "…",
     +    "equivalencia_claude_2026_11_15": "Este ratio es de o200k, NO de Claude. Medido contra el usage real (2966 intervalos, ventana 2026-10-18 a 2026-11-15): el texto en espanol del repo da 2.19-2.35 caracteres por token de Claude, y el suelo del repo entra como 17761 tokens de Claude frente a 12033 de este contador (x1.48). El presupuesto sigue en o200k porque controla CRECIMIENTO; la cifra en tokens de Claude y el suelo entero (arnes + maquina) los da `npm run mide:tokens`."
     ```
  5. `README.md` y `.claude/README.md`, donde se listan las mediciones fuera de `validate`: una línea para `mide:tokens`.
  6. `npm run inventario:vista` (el archivo nuevo de `scripts/` necesita su asiento).
- **Ahorro**: cero directo. Lo que gana es que el laboratorio vea en una línea lo que cuesta cada MCP, plugin o
  `AGENTS.md` en la unidad de la factura, antes de decidirlo.
- **Riesgo** (1 de 5): un medidor local que alguien lea como gate. **Qué control podría dejar de disparar**: ninguno;
  `verifica:gates` exige `motivo` y `falta` al inactivo, y un inactivo nunca cuenta como pasado.
- **Salida del perímetro (C4)**: ninguna. Lee los transcripts en local y versiona solo agregados; lo comprueban el
  grep anti-fuga del goal y `audita:secretos`.
- **Gate aplicado**: las casillas vacías son del laboratorio.
  - diff revisado ☐;
  - `npm run verifica:gates` ☐ — la entrada nueva con `motivo` y `falta`;
  - `npm run mide:tokens` dos veces con la misma ventana, mismas cifras ☐;
  - regresión capa A ☐ — `npm run regresion`;
  - `npm run validate` ☐ — en worktree con `npm ci` real, tras el commit;
  - capa B: no aplica (no cambia conducta). Decide el laboratorio ☐;
  - aprobación humana ☐;
  - pineo ☐ — sin dependencias nuevas (solo `node:`).
- **Aprobado por**: — (lo escribe el laboratorio al pegar la entrada)
