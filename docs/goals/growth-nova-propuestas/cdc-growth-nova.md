# CDC de Growth NOVA (C1) — propuesta sin firmar

> Propuesta sin firmar, fuera de `BITACORA-CDC.md`. El agente no la firma. Al firmarla, el laboratorio pega la
> entrada en la bitácora con su diff, su regresión y su aprobación.

## Lo que cambia comportamiento y entra con este goal

1. **Las reglas del supervisor** (`tools/growth-nova/reglas/growth.json`): siete gates, cinco de ellos infirmables. Su huella viaja en cada veredicto. Pide: aprobación antes de que el supervisor sea un gate de producción. Regresión: la suite de la herramienta (lazo L11, 13 trampas, con contraprueba).
2. **El banco de preguntas de la entrevista** (`src/expediente/campos.ts`): plantillas sin modelo. Según la spec del goal, las preguntas de plantilla sin modelo **no son CDC**; se lista para que el laboratorio lo confirme.

## Lo que sería CDC si se cablea (hoy apagado)

3. **El redactor de preguntas con modelo** (`RedactorDePregunta`): absorbe la CDC-3 del Estratega (el prompt de la entrevista del plan de vida); no conviven dos. Solo vería el campo ausente y conteos seudonimizados (lazo L20).
4. **El narrador de la estrategia con modelo** (`Narrador`): su texto pasa por el mismo filtro de números ⊆ hechos y, si mete una cifra, se bloquea (lazo L9).
5. **Clases de routing nuevas**: ninguna hoy, porque nada llama a un modelo. Al cablear 3 o 4 harían falta dos clases en `.claude/routing-modelos.json` (`redaccion-entrevista`, `narracion-estrategia`), pineadas, con su alternativa de pesos abiertos y su contabilidad (`null` ≠ 0).

## Lo que NO es CDC

La suite de la herramienta entra al `validate` por el patrón de `prueba:tools` y no toca `.claude/gates.json`. Es el mismo criterio que la plataforma, sin entrada en la bitácora.
