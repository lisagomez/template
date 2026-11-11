# Rama nueva con otra sesión activa

**Al día al:** 2026-10-02

> antes de cambiar de rama en ~/code/template, comprobar si otra sesión de Claude está escribiendo en el mismo árbol; si sí, rama nueva en worktree
>
> Su línea del índice decía: si otro `claude` escribe en el árbol, no hacer switch ni stash: la rama nueva va en worktree (02/10)

El 2026-10-02 el laboratorio pidió una rama nueva para trabajar en pymes-marketing mientras otra sesión de
`claude` (pts/0, abierta desde el 30/09) seguía escribiendo el riesgo 5 del reel en el mismo árbol. Hice stash
de 3 archivos y `git switch`; en ese momento ya había 7 archivos modificados más. Lo revertí en unos 2 minutos
(volví a la rama y apliqué el stash sin conflicto), pero durante ese rato la otra sesión vio los archivos
base sin sus cambios.

**Why:** el `gitStatus` del arranque es una foto, y otra sesión puede estar editando el mismo árbol de trabajo.
Cambiar de rama o hacer stash ahí le mueve el suelo a esa sesión.

**How to apply:** antes de `git switch` o `stash`, mirar si hay otro `claude` corriendo (`ps aux | grep claude`)
y las fechas de modificación de los archivos sucios. Si alguien está escribiendo, la rama nueva va en un worktree aparte
(`git worktree add ../template-<tema> -b <rama> main`) y la carpeta principal no se toca. Ver
[validate-en-worktree](../feedback/validate-en-worktree.md): en el worktree hace falta `npm ci` de verdad.
