# El CI de GitHub informa, no bloquea

**Al día al:** 2026-11-26

> El CI de GitHub Actions (gates / validate) informa pero no bloquea: plan Free, la regla de rama de main queda «Not enforced» (24/10)
>
> Su línea del índice decía: plan Free: la regla de rama de main queda «Not enforced» (24/10); mirar `gh pr checks` antes de proponer un merge; `--watch` puede salir con `pending` (03/11)

24/10: el laboratorio guardó una regla de rama para `main` (check `validate` obligatorio), y GitHub la marca **Not
enforced**. Es un repo privado de cuenta personal en plan Free, y ahí GitHub no hace cumplir las reglas de rama;
los rulesets tienen el mismo límite. La regla se quedó guardada y empezará a aplicarse sola si el plan cambia.

**Why:** el CI (PR #276, D-SS-8, [soporte-sap-sapstack-goal](../project/soporte-sap-sapstack.md)) corre en cada PR a `main`, pero nada impide mergear con
el check en rojo o sin terminar.
**How to apply:** antes de proponer un merge, mirar `gh pr checks <n>` y decir el estado del check `validate`. Con el
check en rojo no se propone el merge: saltárselo es C5. No proponer hacer público el repo para conseguir la protección:
es privado a propósito ([template-es-para-herramientas-reusables](../project/herramientas-empaquetadas.md)).

**31/10 (#292), rojo intermitente de `tools/dictado` en el CI:** 1 de 169 falló en GitHub, con un PR que no tocaba
dictado; en local, 169/169 tres veces; `gh run rerun <id> --failed` salió en verde. `prueba:tools` solo imprime el
conteo, no el nombre de la prueba: si se repite, hacer que imprima las `not ok` antes de perseguirla.

**03/11:** `gh pr checks <n> --watch` salió una vez enseguida con el check aún `pending` (el #295). Para vigilar, un bucle
en segundo plano que consulta cada 30 s hasta que el estado deje de ser `pending`. El laboratorio puede mergear con el CI
corriendo; si lo hace, comparar el árbol del merge con el validado en local (`git rev-parse <sha>^{tree}`).

**19/11 (#324), el bucle que no terminaba:** el `gh` de esta máquina es el 2.46.0 y su `gh pr checks` **no acepta
`--json`** («unknown flag»). El bucle mandaba el error a `/dev/null`, nunca vio el fin y siguió dando vueltas ~40 min
después del verde. Lo que sí sirvió (#321 y #322): `gh run list --branch <rama> --json headSha,status,conclusion`,
filtrando por el `headSha` recién subido —justo tras el push, `gh pr checks` aún enseña el run viejo en rojo— y saliendo
con `status == completed`. Sin silenciar el stderr: un error de la consulta tiene que cortar el bucle, no parecer `pending`.

**24/11 (#355), rojo en 3–5 s y sin log:** el job no llegó a arrancar. `--log-failed` sale vacío; la causa la da la
anotación de `gh run view <id>`: «The job was not started because recent account payments have failed or your spending
limit needs to be increased». Desde las 11:00 UTC de ese día salía igual en todas las ramas. Ese rojo no dice nada
del código: la señal es el validate local, y arreglar el pago (Billing & plans) le toca al laboratorio. Ese mismo día
el vigilante repitió el error del 19/11 (`gh pr checks --json` con el stderr a `/dev/null`) y dio vueltas 80 min. Vale la
receta de `gh run list`.
El 25/11 el laboratorio puso al día el método de pago (Settings → Billing and licensing → Payment information). El
`gh run rerun` de #361 arrancó a los pocos segundos, sin push nuevo.

**25/11 (#361–#366), lo que pasa con una pila de PR:** `pull_request` solo mira los PR contra `main`, así que uno
apilado (base `optimiza/…`) no lanza nada. Para probar el workflow de una rama: `gh workflow run gates.yml --ref <rama>`,
que corre todo (`--todo` fuera de `pull_request`). Y volvió a morder `gh pr edit`: falla por «Projects (classic)» sin
tocar el cuerpo. Ya está en `.claude/rules/aprendizajes-stack.md` (13/09), con su salida por `gh api -X PATCH`.

**25/11 (#361), el rojo de `tools/dictado` se repitió, ahora con nombre:** `hook: sin dictado en el puerto sale 0…`,
`write EPIPE`, 1 de 169, en un PR que no toca dictado. El workflow nuevo de `optimiza/ci` pasó esa misma suite a la
vez. La causa: sin dictado, `scripts/habla-respuesta.sh` sale en su línea 8 sin leer stdin, y la prueba
(`pruebas/hook-habla.ts`, `corre`) escribe en `hijo.stdin` sin escuchar su `'error'`. Si el hijo ya cerró la tubería,
el EPIPE queda sin manejar. El hook hace bien en no leer; el arreglo es de la prueba.

**26/11, arreglado en #368** (`dictado/hook-sin-epipe`): `corre` tolera solo `EPIPE` y resuelve cuando el stdin
cierra. Un caso nuevo fuerza la carrera escribiendo con el hijo zombi (`/proc/<pid>/stat`), porque tras `'exit'` node
ya destruyó el stdin y la escritura no llega. Sin el oyente, 20 de 20 rojos con el mismo `write EPIPE`. #368 entró en
`main` el 26/11; una rama que salió de antes aún puede dar este rojo: se fusiona `main` o se repite con
`gh run rerun <id> --failed` (con #361 salió verde).
