# Propuesta de CDC: las instrucciones de las verticales de Hermes pasan a vivir en este repo

> **Estado (2026-12-20): sin firmar.** La redactó el agente; la firma la escribe el laboratorio. Al firmar, la entrada
> de abajo se anexa a `.claude/gobernanza/BITACORA-CDC.md` y este archivo se borra en el mismo commit.

---

### 2026-12-20 — Hermes: las instrucciones de las verticales negocio y clientes pasan a vivir en este repo, idénticas a `hermes-os-a2a@e122f54` — radio: el prompt de sistema de las dos verticales de Hermes (`hermes/verticales/<vertical>/{SOUL,AGENTS,MEMORY}.md`), rama `grafo/corrida-modelo-real`; sin cambio de conducta, porque los archivos son idénticos; sin modelo, skill, ruteo ni `gates.json`

- **Cambio** (commit `011b70e5`):
  1. seis archivos, byte a byte los de `businessos/negocio/` y `businessos/clientes/` en `e122f54`, el `master`
     congelado de Hermes OS: `SOUL.md`, `AGENTS.md` y `MEMORY.md` de cada vertical;
  2. `hermes/verticales/ORIGEN.md`: de dónde salen, cómo los carga Hermes, cómo se despliegan y lo que se sabe
     desfasado;
  3. `grafo/scripts/corrida-modelo-real.sh` acepta `CORRIDA_VERTICAL=<vertical>` y los toma de aquí.
- **Por qué**: decisión del laboratorio del 2026-12-20. Las verticales corren desde este repo desde el 2026-12-17,
  pero sus instrucciones solo vivían en Hermes OS, congelado, y en el servidor, copiadas a mano: fuera de toda
  revisión. Desde aquí, cambiarlas es un CDC. La corrida con modelo real las necesita versionadas para medir lo que
  corre en producción.
- **Evidencia** (2026-12-20):
  - `cmp`: los seis, idénticos a su origen. Huellas: negocio `SOUL.md` `sha256:7f8b2ba58514…`, `AGENTS.md`
    `sha256:4e0b6a157c59…`, `MEMORY.md` `sha256:35ac00e7425c…`; clientes `SOUL.md` `sha256:bb1978ad2c6f…`,
    `AGENTS.md` `sha256:273ee80520e9…`, `MEMORY.md` `sha256:7b3761e8b967…`;
  - ensayo de la corrida con `CORRIDA_VERTICAL=negocio`: el `AGENTS.md` de la vertical, su regla del grafo caído y el
    `SOUL.md` entran al prompt del sistema de Hermes. Contraprueba: con la carpeta de trabajo en `/opt/hermes`, el
    prompt carga el `AGENTS.md` del código de Hermes y no la regla;
  - sin llaves ni datos personales (la única dirección es `pagos@acme.com`, de ejemplo); `audita:fugas` sin eco del
    corpus; `audita:secretos` limpio; `verify:gobernanza` 181/181;
  - `npm run validate` completo sobre `cb8e34f5`: 44/44 gates activos en verde, 13 inactivos declarados.
- **Lo que queda abierto**:
  - las instrucciones mandan consultar el grafo por REST directo (`http://grafo:3000`), la arquitectura de Hermes OS.
    Desde el 2026-12-17 las verticales lo consultan por el puente MCP, y `/evaluaciones` exige token. Cambiarlo es su
    propio CDC, medido con la corrida;
  - lo desplegado hoy en el servidor no se comparó con esto.
- **Gate aplicado**:
  diff visible ☐ (6 archivos idénticos a su origen, `ORIGEN.md` y el script)
  regresión ☐ (capa A en el `validate`; la capa B la decide el laboratorio)
  aprobación humana ☐
- **Aprobado por**: pendiente
