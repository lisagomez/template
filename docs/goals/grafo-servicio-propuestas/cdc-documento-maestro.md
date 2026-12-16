# Propuesta de CDC: clasificar `grafo/` en el contrato de README (opcional)

### 2026-12-16 — skill `readme`: `grafo/README.md` en el alcance — radio: skill

- **Situación**: el contrato de la skill `readme` (`.claude/skills/readme/contrato.json`) audita `tools/*/README.md` y
  `src/features/*/README.md`, y exige que cualquier otro README esté excluido con motivo. `grafo/`, como `erp/`, es un
  sistema de la casa fuera de ese alcance. Con un `grafo/README.md` sin clasificar, `revisa:readmes` pone rojo el
  `validate`. Renombrarlo para que no lo vea sería hacerle trampa al gate.
- **Lo que hizo el goal**: seguir el precedente del ERP (`erp/ERP-MAESTRO.md`). El documento maestro es
  `grafo/GRAFO.md`, escrito con la estructura product first de la skill (qué hace y qué no, casos de uso, los siete
  rubros de infraestructura, lo demás). El README de `grafo-a2a` que llegó de Hermes pasó, con su historia, a
  `grafo/docs/a2a.md`.
- **Cambio propuesto, si el laboratorio prefiere `grafo/README.md`**: añadir `"grafo/README.md"` al `alcance` del
  contrato (y renombrar `GRAFO.md`). Cambiar el contrato es cambiar la skill: CDC.
- **Gate aplicado**: diff visible ☐ · regresión ☐ (`npm run regresion`) · aprobación humana ☐ · pineo n/a.
- **Aprobado por**:
