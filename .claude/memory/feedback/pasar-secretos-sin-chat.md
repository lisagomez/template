# Pasar secretos sin chat

**Al día al:** 2026-09-30

> Para que el laboratorio me entregue un token, lo que funcionó es `read -rsp` en una terminal WSL aparte; el portapapeles con `!` falló dos veces y yo no puedo guardarlo
>
> Su línea del índice decía: `read -rsp` en terminal WSL aparte; el portapapeles con `!` falló y yo no puedo guardar secretos (auto mode)

Cuando haga falta que el laboratorio me pase un secreto (token, llave), dale directamente un comando
para **una terminal WSL aparte**:
`read -rsp 'Pega el token y pulsa Enter: ' T && umask 077 && mkdir -p <dir> && printf '%s' "$T" > <archivo> && echo " guardado (${#T} car.)"; unset T`
y después verifico el archivo enmascarado (largo, prefijo de 4, contra la API).

**Why:** el 2026-09-29 falló todo lo demás:
- se pegó un token en el chat, hubo que revocarlo;
- leer el portapapeles con un comando `!` falló dos veces, porque al copiar el comando se pisaba el token;
- el comando largo se partía en varias líneas al pegarlo;
- guardar el secreto yo, o configurar sus permisos por Playwright, lo bloquea el clasificador de auto
  mode («Secret-Store Writes», «Unauthorized Persistence»).

**How to apply:** avisa de antemano «no lo pegues aquí», ve directo al método de `read -rsp` y que
el comando sea de una sola línea corta. Los pasos que crean o configuran credenciales en un panel son
del laboratorio: yo preparo y reviso, no pulso.
Relacionado: [supabase-mcp-solo-lectura](../reference/supabase-mcp.md).
