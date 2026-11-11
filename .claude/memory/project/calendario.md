# Calendario: mergeado en #267

**Al día al:** 2026-10-15

> Goal tools/calendario (15/10) mergeado en #267 (26d944d, 15/10); qué decidió el laboratorio y qué queda en fases aparte
>
> Su línea del índice decía: 15/10: tools/calendario en main (worktree y rama local borrados); 79 pruebas, validate 32/32 tras el último commit; mergeado en #267 (26d944d, 15/10); gog no medido; fases aparte: en vivo, migración, WhatsApp/voz, business-os, publicar

Goal compilado y corrido el 2026-10-15: `tools/calendario`, el módulo Calendar de business-os-new
(commit 749d89e, MIT) portado como herramienta «un espejo, una pluma», con disponibilidad y reserva.
Worktree `.claude/worktrees/calendario`, rama `calendario/herramienta` (commits 969554b, 762ce4c,
b8b67f7 y siete más del 15/10: refactor, validación del CLI y dry-runs de `crea`/`actualiza`/`borra`), **Mergeado en #267** (26d944d, 15/10); worktree, rama local y rama de GitHub borrados. Spec: `docs/goals/calendario.md`. Laboratorio: `/laboratorio-calendario`,
con el recorrido `node scripts/calendario/recorrido.ts --base http://localhost:<puerto>` (5/5).
Cierre: 73 pruebas, empaqueta verde (también `--en` con React 19) y validate 32/32.
Después (15/10): refactor de cli/gog/simulador sin cambio de comportamiento (f44fa95) y el CLI
valida con Zod `--notificar`, `--alcance`, fechas de `consulta` y cuenta vacía (b8ca0e8); los dry-runs de `crea`, `actualiza` y `borra` van por el mismo camino que la escritura (`planeaActualiza`/`planeaBorra` leen solo el espejo; sin sincronizar, no hay plan): 79 pruebas.
Validate completo tras el último commit (70fc1c5): 32/32. PR #267 abierto por el laboratorio con `!`
(cuerpo en `~/pr-calendario.md`; `~/pr.md` es del incidente del 13/10). Lo mergeó el laboratorio con el comando literal en el chat (`gh pr merge 267 --merge`), como el 07/10.

Decidido por el laboratorio: herramienta para el template **y los productos que agendan** (WhatsApp,
voz); el HECHO contra un simulador de Google; `gog` queda escrito y «no medido».

**Why:** fases aparte que abre el laboratorio: prueba en vivo con `gog` y una cuenta de PRUEBA,
aplicar la migración (Supabase pausado), conectar WhatsApp o voz (cada uno con su C3 y su AISIA),
reemplazar el módulo en business-os y publicar.
**How to apply:** antes de usar `./gog` en serio, la prueba en vivo; antes de conectar un producto, su
AISIA (quien reserva es un tercero). Propuestas sin aplicar: que `prueba:tools` construya todas las
herramientas antes de correrlas (falla en un worktree recién creado) y que imprima qué prueba falló;
que el goal-compiler no prometa `prueba:tools -- <nombre>` (no filtra), sino `npm --prefix tools/<x> run prueba`.
Ver [validate-completo-antes-del-pr](../feedback/validate-completo-antes-del-pr.md), [rama-nueva-con-otra-sesion-activa](../feedback/rama-nueva-en-worktree.md).
