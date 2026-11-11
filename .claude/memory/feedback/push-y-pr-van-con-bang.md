# Push y PR van con `!`

**Al día al:** 2026-10-27

> El clasificador de auto mode bloquea `git push` + `gh pr create`; en modo default corren (14/10); si no, pasos `!` CORTOS (<100 caracteres) o un script en ~/ que el laboratorio corre con `! bash` (25/10)
>
> Su línea del índice decía: el clasificador de auto mode los niega (06/10); en modo default sí corren (14/10); `!` de menos de ~100 caracteres o script en ~/ con `! bash` (lo repetí el 25/10); push con `-u origin HEAD`, sin nombre de rama (27/10); `! cd` no persiste: `git -C`

El 2026-10-06, al abrir el PR de `paintpoints`, el clasificador de auto mode negó `git push` + `gh pr create`
(«Out-of-Place Publication») dos veces, **la segunda después de que el laboratorio escribiera «tienes permiso»**.
El permiso dicho en el chat no lo destraba; solo una regla en settings o que lo corra el laboratorio.

**Why:** reintentar tras el «sí» gasta una vuelta y vuelve a fallar igual.

**How to apply:** dejar todo listo (merge de main, validate verde tras el commit, cuerpo del PR en un archivo) y
dar de entrada los dos pasos `!` de una línea: el `push -u` y el `gh pr create --body-file`. Una regla nueva en
`settings.json` del repo es CDC (C1); no proponerla como atajo. Mismo patrón que
[firma-cdc-la-escribe-el-laboratorio](../feedback/firmar-un-cdc.md) y [pasar-secretos-sin-chat](../feedback/pasar-secretos-sin-chat.md); va después de [validate-completo-antes-del-pr](../feedback/validate-completo-antes-del-pr.md).
**Y en líneas cortas (mismo día):** un `!` de ~120 caracteres se parte al pegarlo (la terminal mete saltos donde corta)
y bash ejecuta los trozos sueltos. Funcionó en tres pasos cortos: `cp` del cuerpo a `~/pr.md` con glob, `cd` al
worktree, `gh pr create -F ~/pr.md -t "<título corto>"`. Escribir un script que lo haga, para que el laboratorio
solo lo corra, también lo bloquea el clasificador.

**2026-10-07:** `gh pr merge 228 --merge` sí pasó cuando el laboratorio escribió el comando LITERAL en el chat, sin `!`, y yo lo corrí. Segundo dato el 2026-10-15 (`gh pr merge 267 --merge`, igual: literal en el chat, lo corrí yo). Push y `gh pr create` siguen yendo con `!` (mismo día, #267: los dos con `!` y de una línea). Borrar la rama remota ya mergeada (`git push origin --delete`) sí corrió directo en auto mode, pedido explícito.

**2026-10-14, la salida:** en modo **default** (el laboratorio sale de auto mode con Shift+Tab) `git push` y `gh api -X PATCH .../pulls/N` corrieron directos: los cubren las reglas de `.claude/settings.local.json` o el cuadro de aprobación. El freno es solo el clasificador de auto mode, que lee `autoMode` de `~/.claude/settings.json` y no de los settings del proyecto; configurarlo cambia permisos = CDC completo (GOBERNANZA §2). Bypass lo pidió el laboratorio y lo desaconsejé (quita todas las paradas, también la de las firmas). Ojo: ese día `! cd` NO persistió entre pasos; usar `git -C <ruta>`.

**2026-10-25 (#283), lo repetí:** di el `gh pr create` en una sola línea de ~300 caracteres, se partió al pegarlo y no
creó nada. Funcionó dejar en `~/` un script de 3 líneas con la llamada (y el cuerpo al lado), enseñarlo, y que el
laboratorio corriera `! bash ~/pr-capa.sh`; esta vez el clasificador no bloqueó escribirlo. **Antes de dar un `!`,
contar caracteres: si pasa de ~100, va script o pasos cortos de entrada.** Después borrar los dos archivos.

**2026-10-27 (#286):** un `! git -C … push -u origin soporte/aisia-14-conversacion` de ~95 caracteres llegó sin
la última letra («conversacio») y git dijo «src refspec … does not match any» (no subió nada). **Para el push, dar
`push -u origin HEAD`**: más corto y sin nombre de rama que se pueda cortar.
