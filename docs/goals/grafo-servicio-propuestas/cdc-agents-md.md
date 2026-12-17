# Propuesta de CDC: el servicio del grafo en el árbol de decisión de AGENTS.md

Propuesta sin firmar. Es la entrada tal como va en `~/propuesta-cdc.md`; al firmarla se anexa a `BITACORA-CDC.md` y se borra este archivo.

### 2026-12-16 — `AGENTS.md`: la rama «¿Esto esta permitido?» nombra también el servicio `grafo/` — radio: `AGENTS.md` (el árbol de decisión, que entra en cada sesión) y `GEMINI.md`, que se regenera de él, rama `grafo/servicio-python`; sin modelo, skill, ruteo ni `gates.json`

- **Cambio**: cinco líneas al final de la rama existente del motor de reglas. Para un agente u otro servicio que no sea
  un proyecto TS, el servicio de la casa `grafo/` (Python y Postgres propio; A2A y MCP por vertical; CLI
  `grafo-pp-cli`). Lo que obliga: responde lo mismo que el motor TS (paridad en `grafo/paridad`), subir su pin va
  firmado, la cita interna no sale por ninguna ruta, y `evalua` del CLI no escribe sin `--ejecuta`. `GEMINI.md` se
  regenera con `sincroniza:gemini`.
- **Por qué**: sin la rama, un agente que necesite el grafo desde fuera de Node no lo encuentra, y el motor TS no le
  sirve. Una regla que solo vive en un README no dispara (aprendizaje del 2026-08-23).
- **Evidencia** (medida el 2026-12-16):
  - `mide:contexto` dentro de presupuesto: `CLAUDE.md`, que importa `AGENTS.md`, pasa de 6424 a 6542 tokens (+118; del
    80 al 82 % de 8000), y `GEMINI.md` de 5877 a 5995 (del 65 al 67 % de 9000);
  - `verify:gobernanza` 181/181, con `GEMINI.md` igual a su fuente; `verifica:generados` en verde;
  - capa A, `npm run regresion`, 212/212.
- **Lo que cuesta o queda abierto**:
  - unos 118 tokens en cada sesión, para siempre, y la primera sesión tras el merge paga el prefijo entero una vez
    (C8);
  - **capa B**: el agente no la corre ni ha leído el corpus. Si se quiere un caso, se redacta aparte, en otra sesión;
    si no, «capa A basta» lo decide el laboratorio al firmar;
  - la rama nombra `--ejecuta`: es cierta solo con la entrada del CLI impreso de hoy. Van juntas.
- **Lo que esta entrada NO aprueba**: cambiar ninguna otra rama del árbol; un caso nuevo en el corpus.
- **Gate aplicado**:
  diff visible ☐ (las 5 líneas de `AGENTS.md`; `GEMINI.md` es su reflejo)
  regresión ☐ (capa A: 212/212; capa B: no la corre el agente, decide el laboratorio)
  aprobación humana ☐
- **Aprobado por**: pendiente
