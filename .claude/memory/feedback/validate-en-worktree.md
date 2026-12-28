# Validate en worktree

**Al día al:** 2026-12-27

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

**La carpeta del validate no se toca mientras corre (05/12):** el validate construye y prueba lo que hay en disco, no el
commit. Editar la siguiente fase en la misma carpeta dejó un resultado que no valía para el commit sellado. Mientras
corre, trabajar en otro worktree, o validar el commit en uno aparte (`git switch --detach <sha>` con su `npm ci`).

**Lo barato primero (05/12):** el validate se para en el primer rojo, y dos vueltas de ~20 min se perdieron por cosas
de segundos: un error de tipos en una prueba de `tools/` (el `tsc --noEmit` de la raíz las revisa; la suite de la
herramienta no) y una «T» con dígitos en un canario (`verify:gobernanza`). Antes del validate: `npx tsc --noEmit` y
`node scripts/verifica-gobernanza.mjs`.

**Un bloque de núcleos por validate (27/12):**
- **El problema.** Con varias sesiones a la vez, todas usaban `taskset -c 0-3` y se repartían esos 4 de 16 núcleos. A las
  15:48 había dos validates en 0-3 que llevaban 21 y 28 min.
- **La receta.** Antes de lanzar uno, elegir el primer bloque libre:
  `for b in 0-3 4-7 8-11 12-15; do pgrep -f '^npm run validate' | xargs -r -n1 taskset -cp 2>/dev/null | grep -q ": $b\$" || { echo $b; break; }; done`
  y después `taskset -c <bloque> npm run validate`.
- **Lo medido ese día.** Corrieron hasta tres a la vez (0-3, 4-7 y 8-11) sin cortes por memoria, con 6–7 GB disponibles.
  Cada uno tardó 27–34 min, no los 12 del 06/11: separar núcleos quita el reparto de CPU, pero no la memoria ni el disco.
- **Cuándo esperar.** Con cuatro corriendo, o con menos de 6 GB disponibles (`free -g`), se espera.
