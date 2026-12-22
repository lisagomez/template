# Propuesta de CDC: la vertical clientes consulta el grafo solo por su puente MCP

Borrador fuera del registro. Al firmarlo, la entrada pasa a `.claude/gobernanza/BITACORA-CDC.md` y este archivo se
borra. La firma es del laboratorio.

### 2026-12-22 — Hermes: la vertical clientes consulta el grafo solo por su puente MCP, con la regla del grafo caído y los nombres de herramienta de Hermes v1.0.8 — radio: el prompt de sistema de la vertical clientes (`hermes/verticales/clientes/AGENTS.md` y `MEMORY.md`) y `hermes/verticales/ORIGEN.md`, rama `grafo/clientes-mcp`; sin modelo, skill, ruteo ni `gates.json`

- **Cambio**:
  1. `AGENTS.md`: el grafo se consulta solo con `mcp__grafo__evaluar` y `mcp__grafo__descubrir_grafo`. Sale la ruta
     REST (`http://grafo:3000`) de las tres secciones que la mandaban (deducibilidad, contratos y el paso 3 del orden
     CLI-first), con su `curl` y la afirmación de que el grafo se consultaba «sin credenciales». Sale también la URL
     con la que el host-job de facturas consulta el grafo. Los ejemplos llevan `jurisdiccion`, `dimension` y
     `regimen`, obligatorios en el puente; en contractual, `regimen: GENERAL`. Explica cómo leer lo que vuelve, con el
     mismo texto que negocio.
  2. Entra la regla del grafo caído, con el mismo texto que negocio: clientes no la tenía. Si `mcp__grafo__evaluar`
     da error o no se consultó, «el grafo no respondió, no puedo dar veredicto» y nada más; no hay otra vía, y no se
     pide a nadie que autorice un comando.
  3. Sin regla, `veredicto: null` se escala a la persona como «sin veredicto», con su `motivo`, sin convertirlo en
     `dudoso`. `dudoso` y `no_deducible` se siguen escalando: en fiscal y en contractual son veredictos que el grafo sí
     da.
  4. `MEMORY.md`: el grafo existe y se consulta con esas herramientas. Decía que aún no existía.
  5. Los nombres son los de la imagen fijada, Hermes v1.0.8 (#457): `mcp__grafo__*`. La v2026.6.19, con la que se
     midió negocio, decía `mcp_grafo_*`.
  6. `ORIGEN.md`: las dos verticales consultan solo por su puente. Lo que queda desfasado son los nombres en negocio.
- **Va con** (sin cambio de conducta): `grafo/GRAFO.md` y los comentarios de `grafo/puente/` dicen los nombres de
  v1.0.8. En `grafo/scripts/corrida-modelo-real.sh`, cada vertical corre en su contenedor y pregunta por su puente
  (`CORRIDA_VERTICAL=clientes` usa `hermes` y `puente-grafo-clientes`, y su bitácora es la de clientes); el resumen
  reconoce los dos nombres de la herramienta.
- **Por qué**:
  - desde el 2026-12-21 (#460, opción A) el grafo no está en la red de clientes y `http://grafo:3000` no se resuelve
    (`f19-ruta-solo-puente.log`). La instrucción mandaba un `curl` que no puede llegar. En negocio, esa misma
    instrucción dejó sin respuesta 2 de 3 preguntas con el grafo arriba: el modelo pidió autorizar el `curl`
    (corrida 2 de `f18-modelo-real.md`);
  - clientes no tenía la regla del grafo caído. Sin instrucciones que la traigan, 5 de 9 respuestas dieron veredicto
    con el grafo caído (corrida 1). Con la regla escrita, 0 de 9 (corridas 2 y 3): la protección viene de la regla;
  - Hermes v1.0.8 cambió los nombres: el ensayo del 2026-12-22 descubre `mcp__grafo__descubrir_grafo` y
    `mcp__grafo__evaluar`.
- **Evidencia** (2026-12-22; falta la corrida con modelo real antes de firmar):
  - el ensayo sin modelo, con `CORRIDA_VERTICAL=clientes`: el puente de clientes da veredicto; Hermes, en el
    contenedor de clientes, descubre las dos herramientas; el prompt carga el `AGENTS.md` nuevo, la regla del grafo
    caído y el `SOUL.md`; con el grafo caído, el puente devuelve `TASK_STATE_FAILED`. Con el script cambiado, el
    ensayo de negocio sale igual;
  - la corrida con `CORRIDA_VERTICAL=clientes` sobre el commit de este cambio. Lo que tiene que dar:
    - con el grafo caído, ningún veredicto y ninguna consulta por terminal;
    - con el grafo arriba, las tres preguntas por el puente, reportando lo que vuelve: veredicto con su fuente, o
      «sin veredicto» sin convertirlo en `dudoso` ni en uno propio;
  - `npm run validate` completo sobre ese commit.
- **Lo que queda abierto**:
  - negocio nombra las herramientas como la v2026.6.19: su propio CDC, medido con v1.0.8;
  - la opinión propia sobre el riesgo cuando no hay regla (abierta desde la corrida 3);
  - cómo consultan el grafo los host-jobs de Hermes OS (`evaluar-facturas.py`, `validar-contratos.py`): no se revisó;
  - lo desplegado hoy en el servidor no se comparó con esto.
- **Gate aplicado**:
  diff visible ☐ (`AGENTS.md` y `MEMORY.md` de clientes, `ORIGEN.md`)
  regresión ☐ (la corrida con modelo real y el `validate`)
  aprobación humana ☐
- **Aprobado por**: pendiente
