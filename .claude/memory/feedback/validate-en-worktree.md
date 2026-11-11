# Validate en worktree

**Al día al:** 2026-11-06

> En un worktree, `node_modules` enlazado rompe el build de Turbopack; hace falta `npm ci` real
>
> Su línea del índice decía: node_modules enlazado rompe Turbopack; `npm ci` real antes del validate; con poca memoria, `taskset -c 0-3` (06/11; `0-5` cayó el 05/11)

Para validar un merge en un worktree aparte, `ln -s ../node_modules` NO sirve: `next build` (Turbopack) falla con «Symlink [project]/node_modules is invalid, it points out of the filesystem root». Typecheck y lint sí pasan con el enlace, así que el rojo sale tarde. Medido el 2026-09-30 al validar el #181.

**Why:** un rojo del entorno se confunde con un rojo del código y cuesta una vuelta entera del validate.

**How to apply:** en el worktree, `npm ci --no-audit --no-fund` antes de `npm run validate` (unos minutos, pero da el verde real). Va con [validate-completo-antes-del-pr](../feedback/validate-completo-antes-del-pr.md).

**Memoria (2026-11-03):** con 16 núcleos, `tools/soporte-sap` lanza 15 procesos de `node --test` de ~1,3 GB y Claude Code mata el validate en segundo plano por falta de memoria (pasó dos veces en el goal turno25). `taskset -c 0-5 npm run validate` baja la concurrencia a 6 sin tocar el padrón (Node la toma de la afinidad de CPU; `--test-concurrency` no se admite en `NODE_OPTIONS`) y terminó en verde 36/36. Tras un corte por memoria, relanzar solo si el laboratorio lo pide.

**Con la galería de landings arriba (06/11):** `taskset -c 0-3` terminó en verde 36/36 en 12 min sin bajar de 7.4 GB disponibles; con `0-5`, el 05/11, un validate lo mató el sistema en `tools/soporte-sap` y tumbó la galería.

**Vigía de memoria (03/11):** `pgrep -f 'corre-gates.mjs validate'` se encuentra a sí mismo (la línea del vigía contiene el
patrón) y nunca termina: anclarlo, `pgrep -f '^node scripts/corre-gates.mjs validate'`. Tras traer `main` a una rama,
`npm ci` otra vez antes del validate.
