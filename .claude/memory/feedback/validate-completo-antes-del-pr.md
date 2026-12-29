# Validate completo antes del PR

**Al día al:** 2026-12-28

> En esta nota los ejemplos de la regla van partidos (`T`+`0`): escritos enteros, la propia regla la marcaría.

> Antes de abrir un PR en el template, correr `npm run validate` entero (con `npm ci`) y DESPUÉS del commit (la gobernanza solo ve archivos versionados); el #183 dejó main en rojo por verifica:inventario
>
> Su línea del índice decía: no solo gobernanza+lint, y después del commit (la gobernanza lee `git ls-files`; la regla `T`+dígitos muerde `T`+`0`)

Antes de abrir (y sobre todo de pedir que se mergee) un PR en el template, corre **`npm run validate`
completo** en su copia de trabajo (`npm ci` primero: el worktree no trae `node_modules`; ~12 s).
Un symlink a `node_modules` de main sirve para scripts sueltos, no para validar.

**Why:** el 2026-09-29 el PR #183 (una migración nueva) se abrió con solo `verify:gobernanza` y lint;
`verifica:inventario` exige que TODO archivo nuevo tenga asiento en `inventario/activos.json`, y
`main` quedó en rojo desde el merge hasta el PR #185, que lo destapó al correr validate entero.

**How to apply:** todo archivo nuevo → su unidad en `inventario/activos.json` + `npm run inventario:vista`.
Todo paso nuevo de validate → nombrado en `README.md` (lo exige verify:gobernanza). Y `validate`
entero antes del PR, siempre.

**Y después del commit, no antes (2026-09-30, rama `ventas_ia_waba`):** `verify:gobernanza` lee
`git ls-files`, así que un validate en verde con los archivos SIN versionar no los revisó. Tras el
commit saltó la regla anti-fuga del corpus (una `T` seguida de 1-2 dígitos, gruesa a propósito): la
constante `T`+`0` de las pruebas y un `${dia}` + `T` + `12:00` de fecha ISO. Se renombra en el código; la regla no
se toca. Una fila nueva en el índice del portafolio suma una comprobación: la cifra va en
`README.md` y `.claude/README.md`. Igual `audita:secretos`: lee la historia ALCANZABLE, así que un
falso positivo ya commiteado no se arregla con otro commit; si no se publicó, se rehace el commit
(`reset --soft origin/main` + uno solo) y lo viejo deja de ser alcanzable. Evitar `NOMBRE_SECRET:
<expresión de 12+ caracteres>` al inicio de línea (esquemas Zod, env de un e2e): expresión con nombre.
Reincidió el mismo día en dos ramas (fase 8 y custodio, 2026-12-28), con la nota ya escrita: al tocar un esquema Zod,
`npm run audita:secretos` corre ANTES del commit, no se espera al validate.
**Y el push va encadenado con `&&` al validate, nunca con `;` (2026-10-02, PR #204):** un documento
nuevo en `docs/` sumó una unidad a `TPL-especificaciones`, `inventario/INVENTARIO.md` quedó viejo y
`verifica:inventario` dio rojo; como el commit y el push venían tras `;`, se subieron igual y hubo que
arreglarlo con otro commit. Todo archivo nuevo, también un `.md` de `docs/`, pide `npm run inventario:vista`.
**Y también después de traer `main` a una rama, aunque git no marque conflicto.** El 2026-11-30, #392 y #394
subieron cada uno el total de `INVENTARIO.md` de 381 a 382. Git lo tomó como el mismo cambio y dejó 382, cuando el
real era 383: el CI de #394 cayó en `verifica:inventario`. El 2026-12-02 #395 sí dio conflicto en ese archivo. En
los dos casos, `npm run inventario:vista` lo resolvió. Una mezcla hecha en local que no se sube caduca: #393 esperó
dos días sin push, `main` avanzó y hubo que mezclar otra vez.
**`prueba:tools` en rojo con «0 falladas de 0» en `tools/dictado`** (2026-10-02, una vez en ~10 corridas):
intermitente; la suite sola pasó 148/148 y el validate repetido salió verde. Se corre la suite sola
antes de culpar al cambio, y no se sube nada hasta que el validate repetido pase.
**Tres más del goal de crecimiento (2026-10-02):** la notación de trimestre «`T`+`3` 2026» / `2026-` + `T` + `3` choca
con la misma regla anti-fuga: se usa la de los reportes trimestrales de México, «3T 2026» con id
`2026-3T`. Un hash PÚBLICO (checksum de un binario) va con prefijo `sha256:`, la convención que
`audita:secretos` excluye; sin prefijo es «hex de 64 estilo HCLOUD». Y toda ruta de servidor nueva
(`src/app/**/route.ts`) se declara, con su justificación de seguridad, en `RUTAS_FUERA_DEL_BRIDGE` de
`scripts/prueba-a2a.ts`, o `prueba:a2a` da rojo.
**La regla anti-fuga muerde también `` `${fecha}` `` + `T` + `00:00:00Z` (2026-10-15, goal calendario):** una `T`+dígitos
justo después de `}` o de una comilla. En código se calcula con `Date.UTC(...)` o restando fechas con
`ordinalFecha(leeFecha(x))`, nunca concatenando `T`+`00`. Buscarlo ANTES del commit con
`grep -rnP "(?<![0-9A-Za-z_])T\d"` sobre lo nuevo. La intermitencia de `tools/dictado` reapareció
(«1 falladas de 148» con la suite sola en verde 2/2): el validate repetido salió 32/32.
**Reincidí en las dos el 2026-11-05 (goal landing-nicho), con esto ya escrito aquí:** la constante `T`+`25` y huellas de 64 hex sin `sha256:` en un documento de evidencia. Costó dos validates y rehacer un commit. Antes del primer commit de un goal: correr el grep de arriba y `grep -cE '(^|[^0-9a-f:])[0-9a-f]{64}([^0-9a-f]|$)'` sobre lo nuevo.
**Y el script del PR se escribe con el validate ya en verde (2026-12-24, #468):** lo dejé en `~/` mientras el validate
corría; el laboratorio lo corrió y fusionó, y la descripción decía «verde» cuando salió rojo: `mide:contexto`, el índice
de la memoria en 1305 de 1300 tokens por una línea alargada (lo arregló el #469). Desde el 2026-12-27 `revisa:memoria`
avisa pasado el 90 % de ese tope, con el contador de `mide:contexto`; el rojo sigue siendo de `mide:contexto`, así que
al tocar `MEMORY.md` se corre antes del commit.
**Una página o una ruta nueva pide cuatro registros que el validate solo ve al final (2026-12-28, fase 8 del modo
agencia):** costó tres validates de media hora y rehacer un commit. Antes del primero: la pantalla en el `enchufe.json`
de su feature (`verifica:enchufes`); la ruta de `src/app/api/` en `RUTAS_FUERA_DEL_BRIDGE` de `scripts/prueba-a2a.ts`,
con su motivo (`prueba:a2a`); color de tokens y campos a 16 px (`revisa:interfaz`); y la regla de arriba sobre los
nombres de secreto en un esquema Zod (`audita:secretos`), que ya estaba escrita. Esos cuatro corren en segundos. Y si
igual hay que validar a ciegas, `npm run validate -- --sigue` enseña todos los rojos en una vuelta.
Relacionado: [supabase-mcp-solo-lectura](../reference/supabase-mcp.md), [crecimiento-demostrado-goal](../project/crecimiento-demostrado.md), [calendario-goal](../project/calendario.md), [landing-nicho-goal](../project/editor-de-landings.md).
