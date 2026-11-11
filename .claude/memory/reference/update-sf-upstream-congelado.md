# /update-sf: upstream congelado y skill reescrito a diff + gate

**Al día al:** 2026-09-17

> /update-sf en este repo; el upstream saas-factory-setup esta congelado desde 2026-03-23, el .claude/ local es un superconjunto mas nuevo, y el skill se reescribio a diff + gate (CDC mergeado, PR #115)
>
> Su línea del índice decía: saas-factory-setup no cambia desde 2026-03-23; el .claude/ local es superconjunto; CDC firmado y mergeado (PR #115, 2026-09-17)

El alias `saas-factory` (~/.bashrc) apunta a `~/code/saas-factory-setup`, cuyo ultimo commit es del 2026-03-23 (99f51b3). Comprobado el 2026-09-17: `git pull` dice "Already up to date". El `.claude/` de este template tiene 21 items que el upstream no tiene (gobernanza, imprenta, rules, specs, routing-modelos.json, presupuesto-contexto.json, settings.json y 7 skills: add-a2a, cli-audit, crear-herramienta, goal-compiler, google-workspace, knowledge-search, spec-generator) y los 13 archivos compartidos que difieren son todos mas nuevos en local (ago-sep 2026).

**Why:** la version original del skill hacia `rm -rf .claude/` y copiaba el upstream encima: habria borrado la capa de gobernanza y retrocedido 13 archivos meses. `settings.local.json` y `worktrees/` estan gitignored y no se recuperan.

**How to apply:** el 2026-09-17 se reescribio el skill a diff + tres cubos + gate humano + copia archivo por archivo + regresion + bitacora, con contrato en `golden-sets/contratos.json` (dos prohibidos cazan la forma vieja). CDC firmado con el diff delante y mergeado en main por el PR #115 (merge e8f5b84, 2026-09-17). Si vuelven a invocar /update-sf, seguir el skill nuevo tal cual: con upstream congelado terminara en «no hay nada que actualizar». Ver [diff-antes-de-aprobar-un-cdc](../feedback/firmar-un-cdc.md) y [template-es-para-herramientas-reusables](../project/herramientas-empaquetadas.md).
