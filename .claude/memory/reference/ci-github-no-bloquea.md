# El CI de GitHub bloquea: sin `veredicto` en verde no se fusiona

**Al día al:** 2027-01-01

> Desde el 27/12 la regla de `main` está activa: PR obligatorio y `veredicto` en verde. Un rojo bloquea la fusión aunque
> no venga del PR
>
> Su línea del índice decía: informa, no bloquea: `gh pr checks` sin `--json` (gh 2.46); PR apilado: base `main`.

24/10: el laboratorio guardó una regla de rama para `main` (check `validate` obligatorio), y GitHub la marca **Not
enforced**. Es un repo privado de cuenta personal en plan Free, y ahí GitHub no hace cumplir las reglas de rama;
los rulesets tienen el mismo límite. La regla se quedó guardada y empezará a aplicarse sola si el plan cambia. Ya no
existe (ver el 27/11).

**Why:** el CI (PR #276, D-SS-8, [soporte-sap-sapstack-goal](../project/soporte-sap-sapstack.md)) corre en cada PR a `main`, pero nada impide mergear con
el check en rojo o sin terminar.
**How to apply:** antes de proponer un merge, mirar `gh pr checks <n>` y decir el estado del check `veredicto` (hasta
el 26/11 era `validate`). Con el
check en rojo no se propone el merge: saltárselo es C5. Desde el 27/12 el repo es público por decisión firmada (C5, #501,
[herramientas-empaquetadas](../project/herramientas-empaquetadas.md)). Desde el 27/12 la regla de `main` se aplica y el CI
bloquea (ver el 01/01/2027, al final).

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

**20/12 (#448, #449 y #450), `startup_failure` en 0 s y no era la cuota:** el workflow ni arrancaba, y `gh run view` decía «This run likely failed because of a workflow file issue». La causa: el commit `0a21e064` metió `astral-sh/setup-uv`, y el repo solo deja correr `actions/checkout` y `actions/setup-node` (`gh api repos/<dueño>/<repo>/actions/permissions/selected-actions`). Ningún gate local lo ve: `verifica:gates` compara el workflow con su proyección, no con lo que GitHub permite. Antes de leer un rojo sin pasos como cuota, leer el mensaje de `gh run view`: el de pago nombra «payments» o «spending limit». Arreglado por pip con hash (rama `ci/uv-por-pip`).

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

**27/11 (#373), el rojo del 24/11 volvió, y de dónde sale:** en un repo privado, cada minuto de runner se descuenta de
lo que incluye el plan. El Free trae 12 USD al mes: unos 2.000 min de Linux de 2 núcleos, a 0,006 USD/min desde el
01/01/2026. En noviembre iban 98 corridas y 2.301 min de runner, contados por trabajo y redondeados al minuto, que es
como factura GitHub. Del 15 al 22/11 se gastaron 1.743, y el 22/11 el acumulado pasó de 2.000, justo antes del primer
bloqueo. Coincide si el repo fue privado todo el mes, pero el 26/11 se vio público
([herramientas-empaquetadas](../project/herramientas-empaquetadas.md)). La causa cierta está en Billing, y la API solo
la enseña con el permiso `user` de `gh`, que no se pide. El laboratorio arregló el cobro, y el `gh run rerun` arrancó
en segundos y gastó 38 min de runner (las corridas del 26/11, entre 23 y 27).
- **Medir el gasto:** sumar `completed_at − started_at` de `gh api repos/<repo>/actions/runs/<id>/jobs`. El `billable`
  de `/timing` dio 0 en las 105 corridas de 30 días.
- **Pro:** trae 18 USD (~3.000 min) y ramas protegidas en privado; su precio no sale en la página de precios. Por
  minutos solo compensa pasados unos 2.670 al mes.
- **La regla del 24/10 ya no está:** el 26/11, con el repo público, `main` no tenía regla de rama ni rulesets. Además
  exigía `validate`; con Pro se crea de nuevo exigiendo `veredicto`. Con el repo privado en Free, la API de reglas da 403:
  «Upgrade to GitHub Pro or make this repository public».

**28/11, en privado los runners son de 2 núcleos:** el runner Linux estándar trae 2 vCPU y 8 GB en un repo privado, y
4 vCPU en uno público (desde enero de 2024; lo dice «Supported runners and hardware resources» de GitHub). El mismo
workflow, del #372 (26/11, público) al #374 (27/11, privado): `resto` de 5,9 a 9,0 min, `tools (1)` de 4,9 a 9,6, los
otros tres `tools` de 4,0–5,9 a 5,9–7,6; de 25,4 a 39,6 min de runner y de 6:20 a 10:06 de reloj. Lo mismo en #373
(38,3) y #377 (40,3). No es el código: #374 solo tocaba memoria y todos los trabajos se alargan a la vez.
- **Lo que implica:** cada PR cuesta unos 40 min de runner, así que los 2.000 del Free dan para unas 50 corridas al mes.
  Las cifras del CDC de ci (6:19 de reloj, 23 min de runner) se midieron con 4 vCPU: en privado no valen.
- **El techo de `resto`** es de 45 min desde #377 (CDC del 28/11); lo normal en privado son 9.
- **arm64:** desde el 29/01/2026 hay runners estándar arm64 en repos privados, 2 vCPU a 0,005 USD/min (un 17 % menos).
  Sin medir: FFmpeg y los módulos nativos tendrían que funcionar en arm, y cambiar el runner es CDC.

**29/11 (#385), rojo en 13 s que NO era la cuota:** `plan` cayó en el paso `plan.mjs` y `--log-failed` salió vacío,
pero el log sí estaba: `gh api repos/<repo>/actions/jobs/<id>/logs`. Decía `could not fetch <blob> from promisor
remote`. El checkout clona con `filter: blob:none` y sin credenciales, y el PR borraba un archivo y daba de alta otros:
para decidir si eran un renombre, `git diff --name-only` leyó el contenido del borrado, que el clon no tenía, y no pudo
pedirlo. Arreglado con `--no-renames` en `cambiados` (`scripts/ci/contexto.mjs`), con prueba y contraprueba en un clon
igual al del CI (`scripts/prueba-selector.mjs`). Antes de culpar a la cuota, leer el log por la API: la cuota no deja
arrancar el job (3–5 s, sin pasos); este corrió sus pasos y falló en uno.

**04/12 (#402), en esta máquina no hay `jq`:** el vigilante con la receta de `gh run list` filtraba con `jq`, que no
está instalado. Cada vuelta daba «command not found», la comparación quedaba vacía y el bucle habría girado 45 min
sin ver el fin; el laboratorio mergeó con el CI ya en verde y lo paré. `gh` trae su propio filtro:
`gh run list --branch <rama> --json headSha,status,conclusion --jq '.[] | select(.headSha=="<sha>") | …'`. Es el error
de fondo del 19/11 con otra cara: si una pieza de la consulta falla, el bucle tiene que cortarse, no parecer `pending`.

**04/12 (#407), el PR apilado que no llegó a `main`:** el #407 iba encima del #406, con base en su rama. El laboratorio
fusionó el #406 y 38 s después el #407, antes de que GitHub lo reapuntara, así que entró en la rama del #406 y no en
`main`. Se arregló con el #409: mismo commit, base `main`, CI completo. **How to apply:** al abrir un PR apilado, decir
que se fusiona solo cuando su base ya diga `main`. Después de fusionar, comprobar con
`git merge-base --is-ancestor <commit> origin/main`.

**13/12 (#439), tercera vez:** el vigilante volvió a usar `gh pr checks --json` con el stderr a `/dev/null`, y no vio
el verde. La causa estaba en el índice: decía «sin `jq` (usa `--jq`)» junto a `gh pr checks`, y eso se leyó como
«`--json --jq` vale ahí». El índice ahora dice «SIN `--json`». Con un vistazo basta `gh pr checks <n>` en texto; para
esperar, la receta del 19/11 con `gh run list`.

**26/12 (#472 y #473), la cuenta bloqueada por pago, otra vez:** `plan` y `veredicto` caen en 2–3 s sin pasos, y
`gh run view` dice «The job was not started because your account is locked due to a billing issue». El mensaje es
distinto al del 24/11, pero es el mismo cobro. El laboratorio fusionó los dos; el #473, con el validate local en verde
(44/44 sobre el commit subido). Mientras no se arregle el pago (Billing), el CI no dice nada de ningún PR.

**27/12, el repo sigue público (C5 firmado y `verifica:privado` inactivo, #501):**
- **Actions.** En un repo público no descuentan minutos: el tope de ~2.000 min del 27/11 deja de aplicar.
- **La regla de rama** ya no da 403. Está versionada en `.github/reglas/main.json`: PR obligatorio, `veredicto` en verde, y
  ni force-push ni borrado. Se aplica tras el CDC de la firma por fusión (#498).
- **Al aplicarla,** el CI sí bloquea y esta nota cambia de título. Hasta entonces, «informa, no bloquea» sigue siendo cierto.

**01/01/2027, la regla se aplica:** la API lo confirma. El ruleset «main: solo por PR y con veredicto en verde» está
activo, y exige PR y el check `veredicto`, sin force-push ni borrado. Ese día el #530 quedó `BLOCKED` con `veredicto` en
rojo por una prueba de rendimiento que no venía del PR (RNF-7 de `tools/estratega-360`, arreglada en el #533), y pasó a
`CLEAN` cuando el CI volvió a verde.
- **How to apply:** un rojo ajeno al PR también frena la fusión. Se relanza el trabajo (`gh run rerun <id> --failed`) o
  se arregla en su propio PR.
- **El nombre del archivo se queda** (`ci-github-no-bloquea.md`) aunque ya no diga la verdad: lo enlaza la skill
  `turno25-mode`, y cambiarla es CDC.
