# Pasar secretos sin chat

**Al día al:** 2026-12-12

> Para que el laboratorio me entregue un token, lo que funcionó es `read -rsp` en una terminal WSL aparte; el portapapeles con `!` falló dos veces y yo no puedo guardarlo
>
> Su línea del índice decía: `read -rsp` en terminal WSL aparte; el portapapeles con `!` falló y yo no puedo guardar secretos (auto mode)

Cuando haga falta que el laboratorio me pase un secreto (token, llave), dale directamente, para **una terminal
WSL aparte** y en la misma terminal, dos pasos en líneas cortas (72 caracteres o menos):
1. `umask 077` · `D="$HOME/<carpeta>"` · `mkdir -p "$D"` · `read -rsp 'Token: ' T` — `read` va al final de lo que se
   pega, porque si le siguen más líneas pegadas se come la siguiente como si fuera el secreto;
2. tras pegar el secreto y Enter: `printf %s "$T" > "$D/<archivo>"; echo " ${#T}"; unset T`.

Nada de variables que solo existen en mi sesión (`$GROWTH_NOVA_HOME` no está en la otra terminal). Después verifico
el archivo enmascarado (largo y contra la API). Growth NOVA ya lo imprime así (`comoGuardar`, PRP-026).

**Why:** el 2026-09-29 falló todo lo demás:
- se pegó un token en el chat, hubo que revocarlo;
- leer el portapapeles con un comando `!` falló dos veces, porque al copiar el comando se pisaba el token;
- el comando largo se partía en varias líneas al pegarlo (otra vez el 2026-12-09 y el 2026-12-12, después del `>`:
  error de sintaxis, nada guardado);
- guardar el secreto yo, o configurar sus permisos por Playwright, lo bloquea el clasificador de auto
  mode («Secret-Store Writes», «Unauthorized Persistence»).

**How to apply:** avisa de antemano «no lo pegues aquí», ve directo al método de `read -rsp` y que
cada línea sea corta. Los pasos que crean o configuran credenciales en un panel son
del laboratorio: yo preparo y reviso, no pulso.
Relacionado: [supabase-mcp-solo-lectura](../reference/supabase-mcp.md).
