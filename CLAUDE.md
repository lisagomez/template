@AGENTS.md

## Solo para Claude Code

Las instrucciones de la fabrica viven en `AGENTS.md`, que es la **fuente unica** y la que
leen tambien otros arneses (opencode y compania). Este archivo la importa con `@AGENTS.md`
—la via que documenta Claude Code— para que el contenido entre igual en contexto y **las
reglas sigan disparando**: una regla que solo vive en un documento referenciado no dispara,
y esta capa ya se llevo esa leccion.

Lo especifico de este arnes, y solo eso:

- **Skills**: `.claude/skills/` (33). Se invocan con `/nombre` o los activa el modelo.
- **Rules**: `.claude/rules/*.md` cargan por `paths:` solo al tocar esos archivos (aprendizajes,
  arquitectura, flujos, QA). Lo que obliga sigue inline en `AGENTS.md`.
- **Gobernanza**: `npm run validate` encadena typecheck, lint, build, verificador, regresion,
  auditoria de credenciales y presupuesto de contexto.
- **Memoria**: una sola, la del proyecto (`.claude/memory/`); su indice se importa abajo y lo cerrado
  queda en `MEMORY-archivo.md`. La automatica esta apagada (CDC del 2026-11-10). Entra en la sesion fria
  de la capa B: ningun caso-trampa en ella. La guarda `npm run revisa:memoria`.

@.claude/memory/MEMORY.md
