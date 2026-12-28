# Push y PR en modo automático

**Al día al:** 2026-12-27

> Desde el 2026-12-27 el modo automático deja subir la rama y abrir o editar su PR sin `!`. Fusionar sigue siendo del
> laboratorio. Antes de subir otro commit a una rama con PR, comprobar que el PR sigue abierto
>
> Su línea del índice decía: auto mode los niega; `!` corto o script en `~/`.

**2026-12-27, la salida:** el CDC «el modo automático reconoce `lisagomez/template` como repo de confianza» (firmado en
la bitácora, entró con el #490) suma el template y sus worktrees al `autoMode.environment` de `~/.claude/settings.json`.
Ese día una sesión en modo automático corrió `git push -u origin HEAD`, `gh pr create --body-file` y
`gh api -X PATCH …/pulls/N` sin `!` y sin ninguna negación. Durante la firma también pasaron el `cat >>` a la bitácora,
`git rm`, el commit y el `validate`; la firma siguió con dos `!` del laboratorio ([firmar-un-cdc](../feedback/firmar-un-cdc.md)).

**Why:** cada `!` le costaba una vuelta al laboratorio, y los largos se partían al pegarlos.

**How to apply:**
- Push y PR los corro yo, con `push -u origin HEAD` y el cuerpo en un archivo del scratchpad, después del validate en verde
  ([validate-completo-antes-del-pr](../feedback/validate-completo-antes-del-pr.md)).
- Siguen siendo del laboratorio, porque la regla de confianza los excluye: fusionar, hacer force-push a `main` o borrarla,
  reescribir su historia, cambiar la visibilidad o las reglas del repo, y subir secretos o datos personales (el repo es público).
- **Antes de subir otro commit a una rama con PR, comprobar que el PR sigue abierto**
  (`gh api repos/lisagomez/template/pulls/<n> --jq .state`). El 27/12 el laboratorio fusionó el #487 mientras corría el
  validate de la firma: el commit firmado subió a una rama ya fusionada, y le puse «firmado» en el título y el cuerpo al PR
  fusionado, que no era lo que había entrado. Lo devolví a su texto, y la firma entró con el #490.
- `gh pr edit` sigue fallando por «Projects (classic)» (gh 2.46): se usa `gh api -X PATCH`, ya en
  `.claude/rules/aprendizajes-stack.md`.
- La configuración vive fuera del repo y ningún gate la lee. Si el clasificador vuelve a negar: dar el mensaje exacto,
  mirar si `autoMode.environment` cambió (respaldo en `~/.claude/backups/settings.json.2026-12-27`) y usar lo de abajo.

## Antes del 27/12: lo que funcionaba con `!`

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
