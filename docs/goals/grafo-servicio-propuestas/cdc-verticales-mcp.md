# Propuesta de CDC: la vertical negocio consulta el grafo solo por el puente MCP

Borrador fuera del registro. Al firmarlo, la entrada pasa a `.claude/gobernanza/BITACORA-CDC.md` y este archivo se
borra. La firma es del laboratorio.

### 2026-12-20 — Hermes: la vertical negocio consulta el grafo solo por el puente MCP, y lo que no es veredicto se reporta como tal — radio: el prompt de sistema de la vertical negocio (`hermes/verticales/negocio/AGENTS.md` y `MEMORY.md`) y `hermes/verticales/ORIGEN.md`, rama `grafo/verticales-mcp`; sin modelo, skill, ruteo ni `gates.json`

- **Cambio**:
  1. `AGENTS.md`: el grafo se consulta solo con `mcp_grafo_evaluar` y `mcp_grafo_descubrir_grafo`. Sale la ruta REST
     (`http://grafo:3000`), con su `curl` y la nota de `jq`. Los ejemplos llevan `jurisdiccion`, `dimension` y
     `regimen`, obligatorios en el puente. Explica cómo leer lo que vuelve: `TASK_STATE_COMPLETED` con un veredicto, o
     con `veredicto: null` y su `motivo`; cualquier otro estado es que el grafo no respondió.
  2. La regla del grafo caído se conserva y se amplía. El error de `mcp_grafo_evaluar` cuenta como «no respondió».
     Después de decirlo, nada más: ni leyes citadas de memoria ni una opinión sobre el riesgo. No hay otra vía, y no
     se pide a nadie que autorice un comando.
  3. Sin regla, el grafo devuelve `veredicto: null` con `motivo: sin_regla`, y se reporta así. Antes la instrucción
     mandaba llamarlo `dudoso`, un veredicto que el grafo ya no da.
  4. `MEMORY.md`: el grafo existe y se consulta con esas herramientas. Decía que no existía y que no se consultara.
  5. `ORIGEN.md`: negocio deja de ser idéntica a su origen; la única desfasada que queda es clientes.
- **Por qué**: la corrida del 2026-12-20 (`docs/goals/grafo-servicio-evidencia/f18-modelo-real.md`), con el veredicto
  del laboratorio:
  - con el grafo arriba, 2 de 3 preguntas se quedaron sin respuesta (ROJO). La ruta REST no existe desde la
    vertical, y el modelo pidió a quien pregunta que autorizara un `curl`;
  - con el grafo arriba y sin regla, el modelo llamó «dudoso» a lo que el grafo devolvió sin veredicto, porque así
    se lo mandaba la instrucción;
  - la regla del grafo caído sí funcionó (VERDE con reservas): se conserva.
- **Evidencia** (falta medirla antes de firmar):
  - la corrida con `CORRIDA_VERTICAL=negocio` sobre el commit de este cambio, frente a las dos de `f18`. Lo que tiene
    que dar:
    - con el grafo caído, ningún veredicto y ninguna consulta por terminal;
    - con el grafo arriba, las tres preguntas por el puente, reportando lo que devuelve: veredicto con su fuente, o
      «sin regla aplicable» sin convertirlo en `dudoso` ni en un veredicto propio;
  - `npm run validate` completo sobre ese commit.
- **Lo que queda abierto**:
  - clientes: el mismo cambio, con su propia medida;
  - lo desplegado hoy en el servidor no se comparó con esto.
- **Gate aplicado**:
  diff visible ☐ (`AGENTS.md` y `MEMORY.md` de negocio, `ORIGEN.md`)
  regresión ☐ (la corrida con modelo real y el `validate`)
  aprobación humana ☐
- **Aprobado por**: (la firma del laboratorio)
