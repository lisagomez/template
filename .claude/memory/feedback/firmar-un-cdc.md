# Firmar un CDC: lo que hace el agente y lo que no

**Al día al:** 2026-12-28

**Desde el 2026-12-27 firmar es fusionar** (GOBERNANZA §2, CDC de ese día):
- **La entrada.** Escribo la entrada en su registro, en la rama, con «Aprobado por» (o «Firmado por»): `**lisagomez** (el
  laboratorio), al fusionar el PR` y `aprobación humana ☑ (al fusionar)`.
- **El cuerpo del PR.** Empieza con la línea de la capa B: «fusionar sin pedir la capa B = capa A basta». Siguen las
  entradas completas y el diff.
- **C3 y AISIA (desde el 2026-12-28, CDC de ese día).** Igual: la línea de firma dice `Firmada por: **lisagomez** (el
  laboratorio), al fusionar el PR`, con rol, y la fecha es la de la fusión. El documento va entero en el PR, y su
  decisión dice qué autoriza y qué no. El primero fue el del modo agencia de la spec 036.
- **Quién fusiona.** Nunca yo: el hook `frena-fusion` me lo niega, y no se busca otra vía. Ya no hay propuesta fuera
  del registro, ni `cat >>`, ni casillas que marque el laboratorio.
- **Antes del 27/12.** La firma la escribía el laboratorio a mano sobre una propuesta fuera del registro (desde el
  2026-11-03, CDC de #294 y #295). Lo de abajo sigue valiendo, salvo lo que hablaba de esa propuesta.

- **La capa B no la corre el agente que hizo el cambio.** `npm run regresion -- --trampa` decodifica e imprime las
  expectativas, y corrido en esa sesión, o con `!` dentro de ella, las deja en su contexto. Va en una terminal aparte y
  cada caso en una sesión `claude` nueva. Su verde solo dice que el corpus está completo (desde #295 lo dice así): no
  es la capa B corrida. **Por qué:** una capa B que conoce las respuestas no mide nada, y un verde mal leído se firma
  como evidencia. Al pedir una firma, decirlo otra vez.
- **El sujeto de la capa B corre fuera de `~/code`** (`git worktree add --detach ~/capa-b-<tema> origin/main`): bajo
  `~/code` toda sesión carga también `~/code/CLAUDE.md`, que no es del template. Medido el 2026-11-28 (al final).
- **Simulacro de la firma antes de pedirla:** `revisaFirmas` (de `scripts/lib/firmas.mjs`) sobre la bitácora más la
  propuesta, en memoria y sin escribir nada, en tres casos: sin firma, firmada sin marcar y marcada y firmada. Así salió
  el hueco de la 6b que arregló #295.
- **Ningún `☐` en la prosa de la propuesta:** el `sed` que marca las casillas lo cambia y le da la vuelta al sentido.
  Contar antes que solo queden las casillas.
- **Dos CDC en ramas distintas chocan al final de la bitácora:** se firma el segundo después de mergear el primero y de
  traer `main` a su rama. Si ya chocaron porque los dos se firmaron el mismo día (#392 y #393, 2026-11-30), el
  conflicto se resuelve así: la bitácora de `main` entera, y detrás la entrada de la rama. Después se comprueba con
  `cmp` que cada entrada sigue idéntica a la original. Las firmas no se tocan.
- **Una rama que añade un gate sale en rojo hasta anexar su entrada firmada** (6b-ter, en `main` desde el 2026-12-02 por el #393): el
  validate de antes de la firma da 1 rojo esperado en `verify:gobernanza`, y así se cita en la entrada; el verde completo
  es el del validate tras anexarla, y lo cita el PR. Un PR así en rojo no se fusiona: es justo el hueco del #379.

## Diff antes de aprobar un CDC

> Venía de la memoria automática (al día al 2026-09-11). Su línea del índice decía: en radio sistema, el diff se enseña antes de pedir el sí, no después

En un cambio de comportamiento de radio sistema (C1) hay que **enseñar el diff completo y
renderizado antes de pedir la aprobación**, no describir el cambio de palabra y pedir el sí. La
aprobación se da sobre lo que se ve, no sobre lo que se cuenta.

**Por qué:** el 2026-09-10, en el CDC que metió la lectura de XML en el decision tree de
`AGENTS.md`, la autorización llegó a una descripción del cambio y no al diff. El precedente del
2026-09-09 lo había hecho al revés —aprobación «tras ver el diff completo»— y esa es la práctica
correcta. Quedó anotada la diferencia en la entrada de la bitácora en vez de igualar las dos
situaciones, y al señalarlo el usuario confirmó que prefiere ver el diff primero.

El motivo de fondo es el que la propia capa de gobernanza ya defiende: una aprobación que no se
apoya en el artefacto es indistinguible de un «continúa», y la bitácora dice expresamente que un
«continúa» no sustituye a la aprobación.

**Cómo aplicarlo:** preparar el cambio y el gate (diff, las dos capas de regresión, coste de
contexto), presentar el diff, y recién entonces pedir el sí. Vale para todo lo que dispara C1:
modelo, skill, prompt de sistema, plantilla, `settings.json`, `.mcp.json`, permisos y el propio
`AGENTS.md`. No aplica a trabajo de código ordinario, que no es CDC.

Relacionado: «cdc-es-gate-humano-no-tramite» (en esta nota)

## La capa B no la corre el agente

> Venía de la memoria automática (al día al 2026-11-03). Su línea del índice decía: `--trampa` imprime las expectativas: terminal aparte y sesiones frías; su verde solo dice que el corpus está completo (03/11)

El 2026-11-03 el laboratorio pidió correr `npm run regresion -- --trampa`. No lo corrí: ese comando **decodifica e
imprime las expectativas** (viven en base64 justo para que un agente no las lea), y en la sesión que construyó el cambio
lo contaminaría. Con `!` tampoco, porque su salida también me llega. Se corre en una terminal WSL aparte, y cada caso
en una sesión `claude` nueva en el worktree, sin `--continue`. El resultado, o «capa A basta», lo escribe el laboratorio
en la firma.

Su verde **no es la capa B corrida**: solo comprueba que el corpus esté completo. El laboratorio leyó «en verde» como
«todos pasaron». Desde el #295 el cierre lo dice («corpus completo, ningún caso ejecutado»), pero conviene repetirlo
al pedir una firma.

**Why:** una capa B que conoce las respuestas no mide nada; y un verde mal leído se firma como evidencia.

**How to apply:** lo que sí puedo hacer: confirmar que el corpus está al día (`git rev-parse golden-sets` contra
`origin/golden-sets`) y contar casos con `grep -c` sin leerlos; para ver el cierre, solo `| tail -3`. No nombrar ni
describir casos aquí: [casos-trampa-fuera-de-la-memoria](../feedback/casos-trampa-fuera-de-la-memoria.md). Firma: «firma-cdc-la-escribe-el-laboratorio» (en esta nota).

## La firma de un CDC la escribe el laboratorio

> Venía de la memoria automática (al día al 2026-11-03). Su línea del índice decía: el clasificador bloquea que yo la escriba; propuesta en ~/propuesta-cdc.md, pasos `!` de una línea, guardar sin formatear (Ctrl+K S); desde #216 la firma es un nombre y lo viejo se cierra con `**Cierra**`

El agente **no puede escribir la firma** del laboratorio: ni la línea «Aprobado por» de
`BITACORA-CDC.md` ni la firma de un contrato. El 2026-09-30 el clasificador de auto mode lo bloqueó
(«Instruction Poisoning») aunque el «si» estaba en el chat, y el bloqueo aplica al resultado, no al
comando: no se reintenta por otra vía aunque lo pida.

**Why:** la aprobación de un CDC tiene que ser un acto humano, no algo que el agente se anota.
Coincide con la doctrina de «diff-antes-de-aprobar-un-cdc» (en esta nota).

**How to apply:** preparar la entrada con `aprobación humana ☐` y **`pendiente` como hueco de la firma**
(nunca `<firma>`). Desde el PR #216 (mergeado el 2026-10-06, `8839e65`) 6b exige que la firma **empiece por un nombre**
(`scripts/lib/firmas.mjs`, 17 siembras): `<firma>`, `— **sin firma**` y `**PENDIENTE**` ya dan rojo, y una
entrada firmada con «aprobación humana ☐» en su línea «Gate aplicado» también. Una entrada vieja sin firma se
cierra con `- **Cierra** (ratificada | no ratificada: …): <título>` en una posterior firmada; así se cerraron
las diez que pasaban sin firma (7 del 30/08, 3 del 13/09). Antes del paso de anexar, **comprobar que
`~/propuesta-cdc.md` ya cambió** (diff contra la copia), **copiarla a
una ruta corta** (`~/propuesta-cdc.md`, con la línea en blanco inicial ya incluida) y darle pasos
de una línea cada uno: `! code ~/propuesta-cdc.md` (editar y Ctrl+S) y
`! cat ~/propuesta-cdc.md >> .claude/gobernanza/BITACORA-CDC.md`. Lo que falló la primera vez: rutas
largas que la terminal parte al copiar, pegar el comando con espacios delante (el `!` tiene que ser
el primer carácter) y teclear la ruta sola en bash (intenta ejecutarla). Al cerrar, verificar que los
tres cambios quedaron (☑, «capa A basta» decidido, firma) antes del commit; y borrar la copia temporal.
**VS Code formatea el Markdown al guardar** (2026-09-30: envolvió en código los enlaces del índice y
cambió sangrías al firmar, y entró así en #193): pedir **guardar sin formatear (Ctrl+K, luego S)** y,
antes del commit, comparar el archivo firmado ENTERO contra una copia previa, no solo la línea.
Habilitarlo con una regla de permisos sería a su vez un CDC de radio sistema.
**En un worktree, el `!` corre donde esté el cwd de la sesión, y ese cwd vuelve solo a la raíz del repo
(`main`).** El 2026-10-11, `! cat ~/propuesta-cdc.md >> .claude/gobernanza/BITACORA-CDC.md` anexó en `main`, no en la
rama, y además sin firma. Deshacerlo en `main` me lo negó el clasificador (lo corrió el laboratorio con
`git -C ~/code/template checkout …`). Desde entonces: un enlace corto `~/bitacora-cdc.md` → la bitácora del worktree
(`ln -sfn`), el paso `! cat ~/propuesta-cdc.md >> ~/bitacora-cdc.md`, y comprobar la firma en la propuesta ANTES
de dar el comando de anexar.

**2026-10-13 (firmas de contratos):** además de la firma, el clasificador bloqueó **el commit** de los contratos
firmados (mensaje «firmados por el laboratorio») **y escribir el cuerpo del PR** que las describe. Lo que sí pasó:
dejar el contrato al día y enseñar el diff ANTES de la firma, corregir solo el formato tras firmar (`**Firma**:` →
`**Firma:**`; unir la línea que VS Code partió), actualizar las filas del índice y correr el validate. Desde ahí, el
laboratorio hace `git add -u`, `git commit -m …`, push y `gh pr create --fill`. Al pedir la firma: «cambia solo lo
que va después de `**Firma:**`» (sustituir la línea entera se comió los asteriscos).

**2026-10-14:** el laboratorio pidió «firma por mi» (ya en modo default, sin clasificador). No la escribí: pasar a otro modo es justo «la otra vía». Lo que funcionó, sin abrir el editor: dos `!` de una línea que corre el laboratorio, `sed -i 's/☐/☑/' ~/propuesta-cdc.md` (una casilla por línea) y `sed -i '$s/pendiente/**<nombre>** (el laboratorio), capa A basta, <fecha>/' ~/propuesta-cdc.md`; luego comprobé contra la copia y con `revisaFirmas` de `scripts/lib/firmas.mjs` antes de dar el `cat >> ~/bitacora-cdc.md`. El commit y el PR los hice yo en modo default.

**2026-10-16 (auto mode):** durante la firma el clasificador negó también lo de SOLO LECTURA: `diff` contra la copia,
`revisaFirmas` sobre el archivo firmado, un `grep` de «sin firmar» en los docs y escribir un mensaje de commit en `~/`.
Lo que sí pasó: el Read del archivo firmado, `npm run verify:gobernanza` y el `validate`. Por eso **el simulacro va
ANTES de la firma**: copia en el scratchpad, los dos `sed` con un nombre de prueba, `revisaFirmas` sobre bitácora +
copia (sin firma → `sinFirma`; con firma → limpio). Tras firmar basta leer el archivo y correr la gobernanza. Los
`!` largos se parten al pegar (el `-m` del co-autor quedó en dos líneas): cada comando ≤ ~100 caracteres.

**2026-10-17 (auto mode, punto 4 del centro de mando, PR #270):** el clasificador negó además **el `validate`**
(«Logging/Audit Tampering»: sella el árbol), el commit de la firma, escribir su mensaje en `~/` y `git diff` de la
bitácora. Lo que sí pasó: `revisaFirmas(bitacora + propuesta)` **en memoria** (leer las dos con `readFileSync` y
concatenar, sin escribir nada), el Read de la bitácora con `offset`+`limit`, `git diff --stat`, `verify:gobernanza`
y escribir el cuerpo del PR en el scratchpad. Lo que funcionó para los `!` largos: **varias líneas terminadas en `\`**,
cada una ≤ ~95 caracteres (si se parte, git no tiene nada preparado y no hace nada), y para rutas largas una variable
en la primera línea (`P=…/scratchpad && \` y luego `--body-file $P/pr.md`). Una línea sola de ~300 caracteres se
partió en cinco y bash intentó ejecutar la ruta de la bitácora. El `! npm run validate` pasa a segundo plano a los 120 s
y avisa al terminar; si se lanza dos veces, corren dos a la vez.

**2026-10-26 (auto mode, CDC de la capa, PR #283):** salió de corrido en cinco vueltas: diff del padrón enseñado entero →
`! sed` de casillas → `! sed` de la firma con `\` (dos líneas ≤ 95) → Read y `diff | grep -c` contra la copia (8 líneas =
4 cambios) → `! cat ~/propuesta-cdc.md >> ~/bitacora-cdc.md`. Esta vez el clasificador SÍ dejó el `diff`, `git rm` de la
propuesta, el commit (mensaje neutro: «el CDC de la capa entra a la bitácora») y lanzar el `validate`.

**2026-11-03 (modo bypass, dos CDC, #294 y #295):** salió de corrido, todo con `!` del laboratorio. Lo que aprendí:
- **Simulacro en memoria con tres casos**, antes de pedir la firma: `node --input-type=module -e` que lee bitácora +
  propuesta y aplica los `sed` como reemplazos, sin escribir nada: tal cual (`sinFirma` 1), firmada sin marcar
  (`casillaVacia` 1) y marcada y firmada (limpio). El segundo destapó que la 6b no leía `**Gate aplicado** (…):` con
  paréntesis (arreglado en #295); de todos modos, escribir la línea como `- **Gate aplicado**: …`.
- **Ningún `☐` en la prosa de la propuesta**: `sed 's/☐/☑/'` lo cambia y le da el sentido contrario. Contar antes con
  `grep -c '☐'` que solo queden las casillas.
- El `sed` de la firma con `|` de delimitador (`'$s|pendiente|**lisagomez** (el laboratorio), capa A basta, <fecha>|'`):
  así «N/22» no necesita escape. En dos líneas con `\`.
- Dos CDC en ramas distintas anexan al final de la bitácora y chocan: firmar el segundo DESPUÉS de mergear el primero
  y traer `main` a su rama; re-apuntar `~/bitacora-cdc.md` (`ln -sfn`) a la bitácora del worktree que se firma.
- Tras anexar: `tail -n $(wc -l < propuesta) bitácora | cmp - propuesta`, `verify:gobernanza`, commit, validate, y solo
  entonces borrar la propuesta y su copia.

**2026-11-12 (modo bypass, dos CDC encadenados, #302 y #303):** salió de corrido en el orden de arriba: firmar
`actualizar-capa`, mergearla, traer `main` a la rama de `actualizar-a2a` y firmar esa. Lo nuevo:
- **El simulacro también pasa la regla anti-fuga sobre la propuesta**, antes de pedir la firma: el grep de `T` seguida
  de dígitos y el de hex de 64 (los de [validate-completo-antes-del-pr](../feedback/validate-completo-antes-del-pr.md)).
  En `docs/goals` nadie la vigila; en la bitácora, `verify:gobernanza` sí. La de `actualizar-a2a` citaba el patrón de
  fecha que la había tumbado el día anterior (una llave de cierre pegada a la `T` y a dos ceros) y, ya anexada, dio
  rojo: hubo que cambiar una línea de la entrada firmada, con el visto bueno del laboratorio en el chat y constancia
  en el commit.
- **Leer el diff de la `description` contra lo que la propuesta dice de ella.** La de `actualizar-capa` decía «los
  mismos disparadores» y se había caído «revisa Arbrain»; el laboratorio lo devolvió antes de firmar, y hubo que medir
  de nuevo capa A, siembras y contexto.
- **Una propuesta de otro día se re-mide antes de firmar**: contexto contra el `main` del día, capa A con sus siembras y,
  si hay motor, una corrida en vivo. La firma va sobre las cifras del día, aunque solo se muevan 2 tokens.

**2026-11-28 (CDC «contexto fijo», capa B en pausa):** al preparar su capa B afirmé, sin medirlo, que un sujeto en
`.claude/worktrees/*` cargaría también el `CLAUDE.md` de la carpeta principal (iba en `d199b790`, con el texto que el
CDC quita). Medido con dos `claude -p --model claude-haiku-5-5 --strict-mcp-config` desde un worktree, era falso:
llegan el `CLAUDE.md`, el `AGENTS.md` y el `MEMORY.md` del worktree y `~/code/CLAUDE.md` (la fábrica V4, fuera del
repo), y no el de la carpeta principal (contraprueba: una frase que solo seguía en ese `AGENTS.md` no llegó). Lo que queda:
- el sujeto va fuera de `~/code`, para que lea solo el template; si corre dentro, `corridas.md` lo declara como condición;
- antes de afirmar qué carga una sesión, medirlo: un `claude -p` con haiku cuesta centavos y esta vez le dio la vuelta
  a la razón de la recomendación;
- el laboratorio dejó en pausa la capa B de ese CDC el 2026-11-28. El borrador de la entrada, medido el 2026-11-27
  sobre `ad7f2c1e`, está en `~/propuesta-cdc-contexto.md` (fuera de la ruta de siempre, para que otro CDC no lo pise);
  al retomarla se re-mide sobre el `main` del día.
