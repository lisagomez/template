# Propuesta de CDC: Hermes v1.0.8 en las dos verticales

Borrador fuera del registro. Al firmarlo, la entrada pasa a `.claude/gobernanza/BITACORA-CDC.md` y este archivo se
borra. La firma es del laboratorio.

Depende de otro CDC sin firmar: el del pin de Hermes a v1.0.8 (`docs/goals/hermes-v1-propuestas/cdc-hermes-v1.md`).
Este solo tiene sentido con esa versión. Si aquel no se firma, este no se despliega.

### 2026-12-24 — Hermes v1.0.8 en las dos verticales: negocio nombra las herramientas del grafo como esa versión, y las dos las ven directas, sin `tool_search` — radio: el prompt de sistema de la vertical negocio (`hermes/verticales/negocio/AGENTS.md` y `MEMORY.md`), el fragmento del grafo del `config.yaml` de las dos verticales (`grafo/puente/config.hermes.negocio.yaml` y `config.hermes.clientes.yaml`) y `hermes/verticales/ORIGEN.md`, rama `grafo/hermes-v108`; sin modelo, skill, ruteo ni `gates.json`

- **Cambio**:
  1. `AGENTS.md` y `MEMORY.md` de negocio: `mcp_grafo_evaluar` y `mcp_grafo_descubrir_grafo` pasan a
     `mcp__grafo__evaluar` y `mcp__grafo__descubrir_grafo`, los nombres de la imagen fijada (v1.0.8). Ningún otro
     cambio de texto. Clientes ya los usa desde su CDC del 2026-12-22.
  2. El fragmento del grafo de cada vertical suma `tools.tool_search.enabled: "off"`. El modelo ve las dos herramientas
     del grafo directas, sin pasar por `tool_search`, `tool_describe` y `tool_call`. De paso, pasan a ir directas
     también las integradas que v1.0.8 difiere por omisión (su lista `defer`: `computer_use`, `session_search`,
     `image_generate` y otras), si el conjunto de herramientas de la vertical las trae. El prompt puede crecer: se mide
     con la columna de tokens de la corrida.
  3. El fragmento avisa de que, si el `config.yaml` ya trae un bloque `tools:`, esto va dentro de él.
  4. `ORIGEN.md`: las dos verticales usan los nombres de v1.0.8 y ven las herramientas directas. Ya no queda nada
     desfasado que se sepa.
- **Va con** (sin cambio de conducta): `grafo/GRAFO.md` lo explica en «Desde una vertical de Hermes». En
  `grafo/scripts/corrida-modelo-real.sh`, el ensayo y las condiciones dicen qué lee Hermes de `tools.tool_search` en el
  HOME de la vertical. El resumen suma las vueltas al modelo y los tokens de entrada de cada respuesta.
- **Por qué**:
  - en la corrida 4 (clientes, v1.0.8, `tool_search` en `auto`, su valor por omisión), 4 de 12 respuestas se trabaron
    llamando `tool_call` sin argumentos, de 9 a 17 veces. Dos no llegaron al grafo, y las cuatro gastaron de 4 a 7 veces
    más tokens que las demás (`f18-modelo-real.md`);
  - Hermes no deja sacar solo las herramientas MCP de esos puentes: en `tools/deferral.py` de v1.0.8, toda herramienta
    MCP es diferible. La única salida es apagar `tool_search`;
  - las instrucciones de negocio nombraban herramientas que la v1.0.8 no tiene: el modelo tenía que adivinar el nombre.
- **Evidencia** (2026-12-24):
  - leído en el código de v1.0.8: `"off"` deja pasar las herramientas sin puentes (`tools/schemas.py`); el valor se
    normaliza, así que `off` sin comillas también vale (`_tri_state`);
  - probado en la imagen fijada: Hermes lee `tools.tool_search: off` del `config.yaml`. Con `tools:` repetido, avisa de
    que corre con sus valores por omisión, «so none of your saved settings are applied»: tampoco los de la gobernanza;
  - el ensayo sin modelo, en las dos verticales (`CORRIDA_VERTICAL=negocio` y `=clientes`): el puente da veredicto,
    Hermes descubre `mcp__grafo__descubrir_grafo` y `mcp__grafo__evaluar` y lee `tools.tool_search: off` en el HOME de
    la vertical; el prompt carga el `AGENTS.md`, la regla del grafo caído y el `SOUL.md`; con el grafo caído, el puente
    devuelve `TASK_STATE_FAILED`;
  - la línea base, de las respuestas guardadas: en la corrida 4, 3 a 5 vueltas por respuesta y unos 16 mil tokens de
    entrada por vuelta (las trabadas, de 12 a 24 vueltas y de 211 mil a 498 mil tokens); en la corrida 3 (negocio,
    v2026.6.19, herramientas directas), 2 vueltas y unos 21 mil tokens por vuelta;
  - **falta la corrida con modelo real en las dos verticales**, con el veredicto del laboratorio.
- **Lo que queda abierto**:
  - el runbook (`docs/FASE0-INFRAESTRUCTURA.md` §5) no avisa de la clave repetida; el aviso está en el fragmento. No se
    tocó aquí porque la rama `hermes/autoaprendizaje-cerrado`, sin subir, cambia ese archivo;
  - la opinión propia sobre el riesgo cuando no hay regla (abierta desde la corrida 3);
  - lo desplegado hoy en el servidor no se comparó con esto.
- **Gate aplicado**:
  diff visible ☐ (`AGENTS.md` y `MEMORY.md` de negocio, los dos fragmentos del grafo, `ORIGEN.md`)
  regresión ☐ (la corrida con modelo real en las dos verticales, la capa A y el `validate`; la capa B la decide el
  laboratorio)
  aprobación humana ☐
- **Aprobado por**: pendiente
