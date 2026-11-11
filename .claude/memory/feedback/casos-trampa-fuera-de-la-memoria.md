# Casos-trampa fuera de la memoria

**Al día al:** 2026-10-06

> La memoria automática se carga en toda sesión del proyecto, también en la fría que corre la capa B: ningún caso-trampa se nombra, describe ni señala aquí (ni dónde está su borrador)
>
> Su línea del índice decía: esta memoria se carga en la sesión fría de la capa B: ningún caso se nombra ni se señala aquí (06/10)

En esta memoria no se nombra, describe ni señala ningún caso-trampa: ni su identificador, ni qué mide, ni a
qué rol apunta, ni dónde está su borrador. La traza es el commit de la rama `golden-sets` y la entrada de la
bitácora, que tampoco lo nombra.

**Why:** la memoria automática entra en el contexto de cualquier sesión de este proyecto, incluida la sesión
fría que corre la capa B. La regla del corpus (GOBERNANZA.md §3, «el corpus no se nombra desde fuera») vigila
el árbol con `verify:gobernanza`, pero esta memoria vive fuera del árbol y ningún gate la mira. El 2026-10-06
el índice decía dónde estaba el borrador de un caso pendiente de sembrar: un sujeto frío lo habría encontrado.

**How to apply:** al sembrar un caso, borrar el borrador de fuera del repo y quitar de esta memoria todo puntero
a él. Si hace falta recordar que hay casos sin correr en frío, basta con «hay casos sin estrenar: ver bitácora».
La sesión que redacta o lee el corpus no puede correr la capa B en frío. Relacionado: [validate-completo-antes-del-pr](../feedback/validate-completo-antes-del-pr.md).
