# Propuesta de CDC: el servicio del grafo en el decision tree de AGENTS.md

### 2026-12-16 — AGENTS.md: la rama «¿Esto está permitido?» nombra también el servicio `grafo/` — radio: instrucciones

- **Cambio propuesto** (diff, sin aplicar), en la rama existente del decision tree:
  ```diff
   │       → Herramienta YA CONSTRUIDA: `tools/grafo-conocimiento/` (motor) + `tools/conocimiento/`
   │         (la FUENTE UNICA de las reglas) · Que hace: sus README. …
  +│       → Para un AGENTE u otro servicio (no un proyecto TS): el servicio de la casa `grafo/` (Python,
  +│         Postgres propio, A2A y MCP por vertical) · Que hace: `grafo/GRAFO.md`. Sirve el pin de
  +│         `grafo/servicio/seed/paquete/PIN.json` con la misma respuesta que el motor TS (paridad en
  +│         `grafo/paridad`). Subir el pin es una entrada firmada; la cita interna no sale por ninguna ruta
  ```
  y `GEMINI.md` regenerado con `npm run sincroniza:gemini`.
- **Motivo**: un control que no está en el camino de quien decide no dispara (aprendizaje del 2026-08-23). Sin esta rama,
  un agente que necesite el grafo desde fuera de Node no lo encuentra.
- **Gate aplicado**: diff visible ☑ (arriba) · regresión ☐ (`npm run regresion`) · aprobación humana ☐ · pineo n/a.
- **Aprobado por**:
