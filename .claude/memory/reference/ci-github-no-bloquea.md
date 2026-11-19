# El CI de GitHub informa, no bloquea

**Al día al:** 2026-11-19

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
