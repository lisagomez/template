# Limpieza de worktrees y ramas

1. Lista los worktrees con `git worktree list` (las rutas salen de ahí, nunca escritas a mano). Para cada rama:
   si está fusionada en `origin/main`, si tiene cambios sin commit, si tiene un PR abierto y cuándo se tocó.
2. Comprueba quién lo usa: otra sesión de `claude` puede estar escribiendo ahí (`ps`, las fechas de los archivos). Si
   está en uso, no se toca.
3. Fusionado, limpio y sin uso: `git worktree remove` y `git branch -d`. Con cambios sin commit, enséñale el diff al
   laboratorio y espera su decisión.
4. La carpeta principal del repo y su rama no se tocan. Tampoco `git stash` a secas: la pila es de todos.
5. Borrar ramas remotas fusionadas es del laboratorio, o va con su sí.

**Respuesta**: qué se quitó, qué se quedó y por qué (en uso, cambios sin commit).
