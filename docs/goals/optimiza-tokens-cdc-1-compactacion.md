# Borrador de CDC-1 — autocompactar a 300 k en vez de al millón

> **Borrador fuera de la bitácora** (goal `optimiza-tokens`). No está aplicado. Si el laboratorio lo firma, se pega
> como entrada en `.claude/gobernanza/BITACORA-CDC.md` con su firma y este archivo se borra. Nada de lo que hay aquí
> dice «pendiente» dentro de la bitácora.

### AAAA-MM-DD — el arnés compacta al acercarse a 300 k tokens de contexto, no al millón

- **Qué cambia**: `.claude/settings.json` gana un bloque `env` con `CLAUDE_CODE_AUTO_COMPACT_WINDOW=300000`
  (variable documentada de Claude Code, rango 100 k–1 M; tiene prioridad sobre `/autocompact`). Diff exacto:

  ```diff
  -  "_comentario": "Configuracion del arnes versionada. … la automatica (~/.claude/projects/) se consolido ahi y deja de leerse y escribirse.",
  +  "_comentario": "Configuracion del arnes versionada. … la automatica (~/.claude/projects/) se consolido ahi y deja de leerse y escribirse. env.CLAUDE_CODE_AUTO_COMPACT_WINDOW=300000 (CDC del AAAA-MM-DD): el arnes compacta al acercarse a 300 k tokens en vez de al millon; medido en docs/goals/optimiza-tokens-reporte.md, seccion 3.",
     "autoMemoryEnabled": false,
  +  "env": {
  +    "CLAUDE_CODE_AUTO_COMPACT_WINDOW": "300000"
  +  },
     "hooks": {
  ```
  (el `…` es el texto actual del comentario, que no cambia; solo se le añade la última frase).
- **Motivo, medido** (ventana 2026-10-18 → 2026-11-15, 25 sesiones, `node docs/goals/optimiza-tokens-mide.mjs`):
  las sesiones llegan a 966 k y el arnés compacta a ~970 k (27 de 27 automáticas). Una llamada a 600 k+ cuesta
  US$0,20 y a 100–200 k, US$0,07; las llamadas a 600 k+ fueron el 24 % del gasto del hilo principal. Recalculado
  llamada a llamada sobre la secuencia real, compactar a 300 k ahorra **US$194,32 en la ventana (US$204,55/mes)**,
  o **US$168,33 (US$177,19/mes)** si cada compactación obliga a releer 30 k tokens. Compactar se paga en ~20
  llamadas; tras cada compactación real siguieron 232.
- **Por qué 300 k y no 200 k**: 200 k ahorra más sin relectura (US$212), pero con la sensibilidad de 30 k baja a
  US$140 y multiplica las compactaciones (108 extra frente a 50). 300 k es el óptimo robusto de los dos supuestos.
- **Riesgo** (3 de 5: cambia lo que el modelo recuerda):
  - lo que se resume se pierde en detalle. Según la doc, la compactación conserva el system prompt, el `CLAUDE.md`
    raíz (así que `AGENTS.md` y sus reglas inline **siguen**), hasta 5 archivos recientes y los skills invocados
    (5 000 tokens cada uno, 25 000 en total). **No conserva las reglas con `paths:`**, que vuelven al tocar su archivo;
  - en `/goal`, el evaluador «solo ve la conversación». Si la evidencia se pegó antes de una compactación, puede
    quedar resumida. Mitigación: la evidencia final se pega al final, que ya es la práctica de los goals;
  - el umbral efectivo puede no ser exactamente 300 k (el arnés reserva margen); se mide en la primera sesión.
- **Qué control podría dejar de disparar**: ninguno de los inline. Las reglas condicionales de `.claude/rules/`
  dependen de volver a tocar su archivo después de compactar, igual que hoy después de la compactación del millón.
- **Salida del perímetro (C4)**: ninguna.
- **Gate aplicado**: las casillas vacías son del laboratorio.
  - diff revisado ☐;
  - regresión capa A ☐ — `npm run regresion` (no toca skills: se espera el mismo verde);
  - `npm run validate` ☐ — en worktree con `npm ci` real, tras el commit;
  - `verify:gobernanza` ☐;
  - capa B: no la corre el agente. Los casos-trampa corren en sesiones frías y cortas que no llegan a 300 k: el
    cambio no los toca. Decide el laboratorio: «capa A basta» o corrida en sesión limpia ☐;
  - aprobación humana ☐;
  - pineo ☐ — sin modelo ni dependencias nuevas.
- **Regresión y medida después**: tras dos semanas, `node docs/goals/optimiza-tokens-mide.mjs --desde <fecha del
  CDC>`: `dinamica.compactaciones.preMedio` ≈ 300 k, el cubo `600k+` de `dinamica.porTamano` ≈ 0 llamadas, y USD por
  llamada del hilo principal ≥ 15 % más bajo. Si no, se revierte.
- **Alternativa sin CDC**: la misma variable en `~/.claude/settings.json` (configuración de la máquina) la aplica a
  todos los proyectos; aquí se propone en el repo para que quede versionada y medida.
- **Aprobado por**: — (lo escribe el laboratorio al pegar la entrada)
