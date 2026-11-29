# Growth NOVA: en qué quedamos

**Al día al:** 2026-11-29

> Goal construido el 2026-11-29 en `growth/nova-marca-blanca` (worktree `.claude/worktrees/growth-nova`); sin push ni PR: los abre el laboratorio.

`tools/growth-nova` cierra el goal `docs/goals/growth-nova.md`: la entrevista A2A es un `Departamento` del trío, el
expediente es el catálogo de `src/expediente/campos.ts`, el Estratega 360 entra como pieza (no se toca) y la cola
HIL es la sala de `tools/sala-a2a`. La evidencia vive en `docs/goals/growth-nova-evidencia/` y se regenera con
`node tools/growth-nova/evidencia/genera.ts <dir>`; el reporte es `docs/goals/growth-nova-reporte.md`.

**Lo que no se deduce del código:**
- El motor del Estratega lee `tarifa` como un mes de tiempo completo (×horas/180): la derivación del caso normaliza
  lo que el eslabón ganaría por sus horas. Sin eso, el equilibrio de un aliado sale disparado (6.8).
- La `VistaSolicitud` del trío no expone `datos`: lo que ve un cliente A2A va en `vistaPrevia`.
- El narrador de crecimiento lee el «25» de «Turno 25» como cifra: los nombres propios se quitan antes de leer.
- La pyme sintética lleva 90 restaurantes por la distribuidora: con 24, la falla plantada no movía la elección.
- El núcleo no puede importar `crecimiento-demostrado/dist/sinteticos` (trae su verdad plantada): lo caza el lazo L2.

**Firmado el 2026-11-29:** la AISIA con su C3 dentro (`.claude/gobernanza/AISIA-growth-nova.md`, solo laboratorio) y
el CDC de las reglas del supervisor (bitácora, «capa A basta»). **Abierto (decide el laboratorio):** contestar la entrevista de Turno 25 (22 campos, entre ellos ingresos, pesos y tope de caja); la política COD-02 de la
pyme choca con su promesa y la estrategia todavía no cruza promesas con reglas.

**Why:** retomar sin rehacer el rastreo de cinco piezas ni volver a tropezar con la tarifa o la vista del trío.
**How to apply:** al retomar, correr `npm --prefix tools/growth-nova run prueba` (32 pruebas, 26 lazos) antes de tocar.
