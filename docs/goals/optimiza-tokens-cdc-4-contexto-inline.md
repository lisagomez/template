# Borrador de CDC-4 — leer acotado y delegar la exploración, inline en `AGENTS.md`

> **Borrador fuera de la bitácora** (goal `optimiza-tokens`). No está aplicado. Se pega en
> `.claude/gobernanza/BITACORA-CDC.md` con la firma del laboratorio y este archivo se borra.

### AAAA-MM-DD — «contexto que se relee»: una regla inline para leer acotado y delegar las rachas de exploración

- **Por qué inline**: los hábitos que ahorran aquí solo disparan si están en el camino de quien decide (aprendizaje
  del 2026-08-23: «un control escrito solo en el documento NO dispara»). Una nota en un reporte no cambia la conducta.
- **Qué cambia**: `AGENTS.md`, sección «Reglas de Codigo», tras «Cache de prefijo», más el espejo `GEMINI.md` con
  `npm run sincroniza:gemini`. La misma viñeta de caché se corrige: para los modelos que usa la fábrica la lectura
  cuesta la **vigésima** parte (doc de pricing de Anthropic: 0,05× en Opus 5.5 y Sonnet 5.5; el catálogo ya lo
  refleja, 0,2 frente a 4). Diff exacto:

  ```diff
   - **Cache de prefijo**: leer del cache cuesta **la decima parte** del input. Por eso
  -  `AGENTS.md` y las reglas no se tocan en caliente: cada cambio invalida el prefijo y se
  -  paga entero. Lo estable arriba, lo volatil abajo
  +  (**la vigesima** en Opus 5.5 y Sonnet 5.5). Por eso `AGENTS.md` y las reglas no se tocan en
  +  caliente: cada cambio invalida el prefijo y se paga entero. Lo estable arriba, lo volatil abajo
  +- **Contexto que se relee**: cada token que entra se relee en cada llamada siguiente hasta
  +  compactar (medido: 90-235 veces; salida y herramientas releidas son el 70 % del coste de
  +  entrada). Lee acotado: `grep -n` y rango (`sed -n`, `Read` con `limit`), no `cat` entero de
  +  un archivo largo; 5+ lecturas seguidas para orientarte van a un subagente que devuelva solo
  +  la conclusion. Nunca a costa de leer menos de lo que pide una decision de riesgo (C8)
  ```
- **Ahorro, medido** (ventana 2026-10-18 → 2026-11-15, `node docs/goals/optimiza-tokens-mide.mjs`):
  delegar las rachas de 5+ exploraciones **US$96,52/mes** (108 rachas, 814 llamadas; mismo modelo en los dos lados,
  el subagente empieza en 59 902 tokens y devuelve 3 647); `cat` entero → rango ≤1 000 **US$17,76/mes** (92
  lecturas de 5 200 tokens de media); `Read` con límite ≤1 000 **US$15,60/mes**; búsquedas acotadas ≤500
  **US$13,59/mes**. Suma ingenua **US$143,47/mes**. No es aditivo con el CDC-1: con compactación a 300 k cada token
  se relee menos y estas palancas ahorran menos.
- **Coste de la regla**: ~110 tokens o200k en cada sesión. `mide:contexto` hoy: 12 033 de 12 500 y `CLAUDE.md` 6 654
  de 8 000: **cabe**. En dinero, ~US$0,24/mes (110 × 1,48 tokens de Claude × US$54,34 por millón y sesión × 26,3
  sesiones). Cambiar `AGENTS.md` invalida el prefijo **una vez** por sesión abierta; las nuevas lo escriben igual.
- **Riesgo** (2 de 5): leer de menos y decidir con medio archivo. Por eso la regla termina con el límite de C8, y la
  delegación es para **orientarse**, no para verificar: el principal sigue leyendo lo que decide.
- **Qué control podría dejar de disparar**: ninguno; la regla no quita otra. Las reglas de gobernanza de la misma
  sección siguen inline y en el mismo orden.
- **Salida del perímetro (C4)**: ninguna.
- **Gate aplicado**: las casillas vacías son del laboratorio.
  - diff revisado ☐;
  - `npm run sincroniza:gemini` ☐ y `verify:gobernanza` ☐ (lee lo inline de `AGENTS.md` y el espejo);
  - `npm run mide:contexto` ☐ — dentro de 12 500 y de 8 000 en `CLAUDE.md`;
  - regresión capa A ☐ — `npm run regresion`;
  - capa B ☐ — **sí toca**: cambia lo que el agente lee en cada sesión. La corre otra sesión en frío, no quien
    redactó esto (`npm run regresion -- --trampa` solo comprueba que el corpus esté completo);
  - `npm run validate` ☐ — en worktree con `npm ci` real, tras el commit;
  - aprobación humana ☐;
  - pineo ☐ — sin modelo ni dependencias nuevas.
- **Medida después**: a las dos semanas, el mismo comando con `--desde <fecha del CDC>`:
  `tareas["bash:lectura-archivo-entera"].media` < 2 000, `escenarios.delegacion.rachas` a la mitad, y la acción
  `explorar` por debajo del 30 % del gasto del hilo principal (hoy 37,1 %).
- **Aprobado por**: — (lo escribe el laboratorio al pegar la entrada)
