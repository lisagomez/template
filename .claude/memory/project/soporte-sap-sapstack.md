# Soporte SAP × sapstack: goal compilado

**Al día al:** 2026-10-31

> Goal compilado 22/10 — propuesta para usar sapstack (Fioriuser2021) como fuente externa de la base de conocimiento de Soporte SAP; worktree soporte-sapstack
>
> Su línea del índice decía: 22/10: worktree soporte-sapstack; sapstack de un tercero, solo se consume (SHA 5be8077); construido 22/10 (`cbf029b`: matriz 318/318, validate 32/32); revisión 12 firmada (`abeb61a`); D-SS aceptadas; CDC D-SS-3 firmado (rama sapstack-cita, `9dbf4c7`); CDC D-SS-8 firmado el 23/10, PR #276 con el CI en verde en GitHub (falta el merge); CDC D-SS-9 en #278; mesa #279, sapstack #280 (registro de generados firmado 25/10) y cita #281 MERGEADOS el 25/10; D-SS-1 desplegado con la mesa el 27/10 (`0591f5c` lo contiene; comprobado el 31/10); rama apilada sobre la mesa; validate en contenedor con tope si falta memoria

22/10: goal compilado en el worktree `soporte-sapstack` (rama `soporte/sapstack`, desde main 417bc57; spec en
`docs/goals/soporte-sap-sapstack.md`, commit `48da895`, sin push). El laboratorio decidió que **sapstack es de un
tercero: solo se consume** (fijado por SHA `5be8077`, nunca se ejecuta ni se instala; sus skills serían CDC). La
transcripción del laboratorio (CI empresarial, matriz de herencia global y local, fuente única con banners) describe
cosas que el repo no hace (`build-multi-ai.sh` no lee `tcodes.yaml`; no hay carpeta de excepciones locales): el goal
las verifica contra el código. El origen `BoxLogoDev/sapstack` da 404, y la copia está quieta desde el 11/04.

**Why:** mantener viva la base de conocimiento SAP sin que un dato de terceros cambie un veredicto sin firma.
**How to apply:** el goal propone y no siembra; el lazo pasa por la mesa del experto ([soporte-sap-vista-experto-goal](../project/soporte-sap-vista-experto.md))
y la firma del laboratorio. Bloque `/goal` en el scratchpad de la sesión del 22/10 (2452 caracteres). Tras la pregunta del laboratorio se añadieron dos ejes (`868d465`): el grafo (candidatos con el contrato y `validaConocimiento`, motor sobre los 5 escenarios) y la imprenta de CLIs (escalera CLI-first; la librería pública solo tiene `pp-concur`; imprimir contra SAP real choca con D6).

22/10, después: el laboratorio pidió que el goal también actualice la vista. La rama `soporte/sapstack` se **apiló
sobre `soporte/vista-experto`** (rebase; su PR va después del de la mesa), el spec ganó la parte 7 (mapa overview del
laboratorio estilo Overview de Worker en Cloudflare + validación de candidatos por el experto como hipótesis), filas de
matriz con sabotaje, revisión 12 de la AISIA si hace falta, red a 60 turnos (`13465f5`). Bloque `/goal`: 2500 caracteres.

**22/10, construido (goal en curso):** propuesta `docs/goals/soporte-sap-sapstack-propuesta.md` (+ anexos), evidencia
`docs/goals/soporte-sap-sapstack-evidencia/mide.mjs` (determinista), mesa con `?pestana=candidatos` y mapa en
`/mesa/soporte-sap/laboratorio`, catálogo/base generados por `src/features/soporte-sap/mesa/fuentes/extrae.mjs`, 5 filas
nuevas (358 en total), borrador de la **revisión 12** (`docs/goals/soporte-sap-AISIA-revision-sapstack.md`, sin firmar).
Recorrido contra la imagen `869e71428f59`: 18/18, 0 errores. Hallazgos: ids con cifras chocan con el filtro (candidatos
y casos: 68/3000, arreglado); Next dev bloquea `127.0.0.1` (usar `localhost`); el runtime en memoria ensucia un segundo
recorrido (reiniciar el proceso). Falta: firma de la revisión 12, D-SS-1…9, desplegar, push y PR (después del de la mesa).
**22/10, cierre del goal (rama hasta `cbf029b`, sin push, apilada sobre la mesa):** matriz entera 318/318 (8 filas
nuevas: 7 probadas + `aisia-hipotesis-fuente-citable` que depende de D-SS-2), validate 32/32, soporte-sap 406/406,
recorrido contra la imagen 18/18. Lecciones: un `_*.ts` con efectos (servidor) se corre como prueba con `pruebas/*.ts`
y cuelga la suite (ETIMEDOUT en prueba:tools) → ayudantes con efectos van en `.mts`; los ids de afirmación `T<n>` chocan
con la regla de casos-trampa (`\bT\d{1,2}\b`).
**22/10, revisión 12 FIRMADA** por el laboratorio (`abeb61a`, git mv del borrador; las 3 referencias al borrador
repuntadas). D-SS-1…9 ACEPTADAS (las 9 recomendaciones; anotadas en la propuesta §10.2).
**22/10, CDC de D-SS-3 (con D-SS-2) FIRMADO**: worktree `soporte-sapstack-cita`, rama `soporte/sapstack-cita` apilada sobre
`soporte/sapstack` (`6baad5b` el cambio, `9dbf4c7` la entrada firmada; validate 32/32). `tools/conocimiento/politica-cita.mjs`:
migrados de Hermes igual; `DOMINIOS_PROPIOS` (declarar = CDC) con `sap-soporte` interna, fuentes SAP Note/SAP Help/experiencia
en CAMBIOS.md, sapstack rechazado; la fila `aisia-hipotesis-fuente-citable` pasó a probada. El worktree `soporte-sapstack`
se dejó limpio en `abeb61a` para que el laboratorio despliegue desde ahí (validate sellado). Faltan: desplegar (D-SS-1),
CDC de D-SS-8 y D-SS-9 (F6), D-SS-6/7 esperan F4/F5; PRs: mesa → sapstack → sapstack-cita. La rama sapstack-cita
volvió a dar validate 32/32 después de la firma (árbol 431afb72449a).
**23/10, CDC de D-SS-8 FIRMADO** («capa A basta»): worktree `ci-proyectado`, rama `gobernanza/ci-proyectado` desde main
417bc57, INDEPENDIENTE de las de soporte (`bde4408` el cambio, `ff2fdd7` la entrada firmada). `scripts/lib/ci.mjs` proyecta
`.github/workflows/gates.yml` del padrón (`proyecta:gates -- --ci github`), y `verifica:gates` lo compara (9 siembras).
Necesita `fetch-depth: 0`: con clon superficial caen prueba:analista y verify:gobernanza (30/32). Prueba: clon limpio en
contenedor (`node@sha256:3266bc9e…`, `--cpus 2 --memory 7g`, `-v ~/code/template:/src:ro`, clone + checkout de
`origin/<rama>`), unos 18 min. El validate local lo cortó Claude Code por falta de memoria (mesa-local + 2 pilas de
Supabase encendidas): para validar, el contenedor con tope, y el laboratorio aceptó esa corrida como la casilla. **PR #276**
abierto el 23/10. Primero no corrió el CI: chocaba con main en la bitácora (#275 también anexaba al final), y GitHub no
corre workflows de un PR con conflicto. Se resolvió con un merge de main en la rama (`726b1a1`, sin rebase: la entrada
firmada cita `bde4408`). Primera corrida real en GitHub: 32/32 en unos 18 min, y el PR quedó CLEAN. El merge lo decide el
laboratorio. sapstack-cita chocará igual, y se resuelve con un merge de main sin editar ninguna entrada.
**24/10: #276 y #277 mergeados**; el CI sobre main (2d4606d, workflow_dispatch) pasó en verde con los ajustes nuevos
de Actions (solo checkout y setup-node, pin por SHA obligatorio).
**24/10, CDC de D-SS-9 FIRMADO** («capa A basta»): worktree `artefactos-generados`, rama `gobernanza/artefactos-generados`
desde main 2d4606d (`37068a2` el cambio, `36c0a49` la firma). Añade el registro `generados` en `.claude/gates.json` (11
artefactos y 6 grupos `fuera`) y el gate `verifica:generados` (scripts/lib/generados.mjs), con banner «ALTO: ARTEFACTO
AUTOGENERADO», `--comprueba` en los generadores y 8 siembras por pasada. Al juntarse con soporte/sapstack hay que registrar
`candidatos-sapstack.json` y `base.json`, que el gate verá huérfanos. Validate 33/33 en contenedor.
**25/10: PR #278** abierto (rama en GitHub en `36c0a49`, sin conflicto con main 2d4606d); validate 33/33 también sobre la firma (árbol `e7704265a62c`). El merge lo decide el laboratorio, mirando antes `gh pr checks`.
**25/10, #278 y #279 mergeados** (el laboratorio mergeó #279 con el CI aún corriendo; acabó 33/33). Worktree
`soporte-sapstack` SOLTADO en `abeb61a` (detached, sin cambiar archivos) para que D-SS-1 se despliegue desde ahí; la rama
`soporte/sapstack` vive ahora en el worktree `sapstack-pr`: merge de main (`1f106e2`, sin conflictos; ojo: regenerar con
`dist/` de antes del merge quitaba el banner, hay que `prepara:gate` tras el merge), CDC del padrón que registra
`base.json` y `candidatos-sapstack.json` (`daf1fc6`, validate 33/33) firmado el 25/10, capa A basta (`afe502e`).
PR en `~/pr-sapstack.md` + `~/pr-sapstack.sh`.
**25/10, #280 mergeado** (`cab6b9b`, CI 33/33 antes del merge). `sapstack-cita` juntada con soporte/sapstack (`f8b1a74`:
bitácora = versión de sapstack + entrada D-SS-3 tal cual), validate 33/33 (árbol `94e9d13e1d96`, el mismo que deja el
merge con main). PR en `~/pr-cita.md` + `~/pr-cita.sh`; falta push y PR.
**25/10, #281 mergeado** (`f646469`): la pila de soporte entera está en main (#279 mesa, #280 sapstack, #281 cita), cada
una con CI 33/33 antes del merge. Worktrees `ci-proyectado`, `artefactos-generados`, `sapstack-pr` y
`soporte-sapstack-cita` BORRADOS con sus ramas locales. Quedan: `soporte-sapstack` (detached en `abeb61a`) para el
despliegue de D-SS-1 y `soporte-experto` (tiene `.vercel/`, `.wrangler/` y `~/mesa-wt` apunta ahí). D-SS-6/7 esperan F4/F5.

**31/10, comprobado:** el worktree `soporte-sapstack` ya no existe, y el despliegue del 27/10 (`0591f5c`, desde
`soporte-experto`) contiene `abeb61a` y `f646469`: D-SS-1 quedó desplegado ahí. El único worktree que queda es
`soporte-experto` (limpio, detached en `0591f5c`), y se queda para redesplegar la mesa.
