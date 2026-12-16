# Propuesta de CDC: el grafo en las verticales de Hermes

### 2026-12-16 — Hermes: `mcp_grafo_descubrir_grafo` y `mcp_grafo_evaluar` en negocio y clientes — radio: verticales

- **Cambio propuesto**: fundir en el `config.yaml` de cada vertical su fragmento
  (`grafo/puente/config.hermes.negocio.yaml`, `config.hermes.clientes.yaml`), que apunta al `puente-grafo` de esa
  vertical. Cada puente habla con su `grafo-a2a`, y cada `grafo-a2a` lleva el token de su vertical: la evaluación queda en
  la bitácora de esa vertical, y la base no deja que la otra la lea.
- **Motivo**: «usa las verticales de Hermes» (decisión 1). Hermes no habla A2A; consume MCP.
- **Medido** (`f9-hermes.log`, imagen fijada `v2026.6.19@sha256:9f367c7756ef…`): Hermes descubre las dos herramientas por
  su propio código (`discover_mcp_tools`); negocio recibe `permitido` con su fuente y clientes `deducible` con la suya, cada
  una en su bitácora; con el grafo caído, Hermes recibe `{error: TASK_STATE_FAILED}` y nada con forma de veredicto.
- **No medido**: la conversación con un modelo real (no hubo llave). Qué hace el modelo de la vertical con un error queda
  sin medir: el incidente del 2026-07-09 fue justo eso. Antes de producción, una corrida con modelo real y el grafo caído.
- **Gate aplicado**: diff visible ☐ · regresión ☐ · aprobación humana ☐ · pineo ☑ (imagen de Hermes por el digest de
  `.hermes-baseline.json`, sin cambiar el ancla).
- **Aprobado por**:
