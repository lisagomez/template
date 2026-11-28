# Propuesta de CDC — la CI en paralelo, con selector en sombra y sello por gate

> **Firmada el 2026-11-26** por el laboratorio (capa A basta). La entrada firmada vive al final de
> `.claude/gobernanza/BITACORA-CDC.md` y es la que vale: al firmarla se puso al día con lo de ese día (las corridas en
> GitHub, la fusión antes de la firma). La de abajo es el borrador del 2026-11-24. Este documento se queda como
> evidencia en vez de borrarse, porque lo cita el reporte del goal.

## Lo que cambia

1. **El workflow** (`.github/workflows/gates.yml`, proyectado desde `scripts/lib/ci.mjs`): un trabajo `plan` (sin
   blobs de la historia, solo calcula), luego **cinco en paralelo**, `resto` (el perfil `validate` menos
   `prueba:tools`, con el mismo runner) y `tools` en 4 shards repartidos por LPT con las duraciones medidas, y un
   `veredicto` que solo es verde si los dos lo son. `workflow_dispatch` sigue corriendo todo.
2. **El selector** (`scripts/lib/selector.mjs`, `scripts/ci/plan.mjs`): S(Δ) por el grafo de dependencias, con
   aristas de ejecución (imports, `tools/<x>/dist/…` → el paquete `tools/<x>/`, y literales que nombran código) y de
   datos (literales que nombran un archivo o una carpeta). Un archivo sin dueño o uno global corre todo.
3. **Modo `sombra`** (`MODO_CI`): cada PR corre el padrón ENTERO y la selección solo se anota; un gate o una suite que
   falla sin estar seleccionada deja el aviso «Falso verde del selector». Pasar a `selectivo` es otro CDC.
4. **`entradas`** en el padrón para `typecheck`, `lint` y `build` (lo que leen y no se deduce del grafo), validadas
   por el cargador (`scripts/lib/gates.mjs`).
5. **El runner** (`scripts/corre-gates.mjs`): `--excepto` (población «en otro trabajo»), `--sellos` (población
   «sellado», `scripts/lib/sellos.mjs`, llave = nombre + comando + versión de Node + contenido de todo lo que el
   gate lee) y `SELECCION` (población «no seleccionado» en modo selectivo). Ninguna de las tres cuenta como pasada, y
   una corrida con algo saltado no escribe el sello del árbol que usa `predeploy`. Sin banderas, `npm run validate`
   corre y reporta exactamente como antes.
6. `npm run verifica:gates` corre también `scripts/prueba-selector.mjs`: 18 pruebas de selector, sello y poblaciones.

## Medido (300 PR de `main`, duraciones de la corrida verde 45047019316, `npm run ci:simula`)

| Palanca | Reloj por PR | Runner por PR | Runner al mes (87 corridas) |
|---|---|---|---|
| Hoy: completo en serie | 32,6 min | 32,6 | 2 835 |
| Selectivo en serie | 26,2 (−20 %) | 26,2 | 2 275 |
| **Completo en paralelo (esta propuesta, modo sombra)** | **10,8 (−67 %)** | 42,1 | 3 667 |
| Selectivo en paralelo | 10,1 (−69 %) | 35,6 | 3 095 + 1 263 de la nocturna |

- **La palanca es el paralelo, no el selector.** Con aristas de datos (un `.md` de `docs/goals` lo leen pruebas de
  `tools/`) el selector elige de media 25,5 gates y 16,2 suites y 63 de 300 PR corren todo (56 por globales). La
  propuesta simuló −53 % con un selector que no veía esas lecturas; este dice −20 %.
- **El piso ya no es `tools/soporte-sap` (7,2 + 1,4 de construir `tools/`) sino `resto`** (~9,4 min de gates de
  fuera de `tools/`). La siguiente palanca es partir `resto` (build y typecheck en su propio trabajo), no más shards.
- **Coste:** +29 % de minutos de runner (cinco preparaciones y cuatro `prepara-gate` por PR) a cambio de −67 % de
  espera. Sin nocturna en modo sombra: cada PR ya corre todo.
- **`blob:none` solo en `plan`:** el checkout completo tarda 5,3 s; en los trabajos de gates `revisa:binarios`,
  `audita:fugas`, `prueba:analista` y `verify:gobernanza` (`origin/golden-sets`) leen blobs de la historia, y con
  `persist-credentials: false` un clon parcial de un repo privado no puede traerlos después.

## Siembras (rojas sin su regla)

`node scripts/ci/plan.mjs --prueba` y `npm run verifica:gates`: un cambio en `tools/trio` activa trio, plano-video,
landing-nicho y plano-mcp (sin la regla `dist`: rojo, porque importan `../../trio/dist/…`, no versionado); un archivo
sin dueño corre todo (sin la regla: rojo); el lockfile y el padrón corren todo (sin globales: rojo); un `.md` de
gobernanza elige `verify:gobernanza` sin correr todo (sin literales: rojo). El sello cambia al cambiar una entrada,
el comando, la versión de Node o al desaparecer un archivo. `verifica:gates --prueba`: 9 de 9 con el workflow nuevo.

## Riesgo

- **Qué control podría dejar de disparar:** en modo sombra, ninguno: corre todo. En `selectivo`, una lectura que el
  grafo no ve (una ruta armada sin ningún literal de su archivo ni de su carpeta); por eso el paso a `selectivo` va
  después de la sombra (la propuesta: 2 semanas y cero falsos verdes en 30 PR o más) y con la nocturna.
- **Nombres de los checks:** el check `validate` desaparece; ahora son `plan`, `resto`, `tools (1..4)` y
  `veredicto`. Si una regla de protección de rama exige `validate`, se apunta a `veredicto`.
- **Lo que solo se prueba en GitHub:** el workflow (ámbar hasta su primera corrida). En local se probó el plan, el
  reparto, los shards contra la serie y el runner con sus poblaciones. El PR de esta rama no lo estrena: va contra
  `optimiza/binarios` y `pull_request` solo mira los PR contra `main`. La primera corrida se lanza a mano,
  `workflow_dispatch` sobre `optimiza/ci` (corre todo, sin selector), o llega cuando la pila baje a `main`.

## Entrada propuesta para la bitácora

### AAAA-MM-DD — la CI corre el padrón en cinco trabajos en paralelo, con el selector en sombra y el sello por gate — radio: sistema

- **Cambio**: el workflow proyectado pasa a `plan` → `resto` ∥ `tools` (4 shards LPT) → `veredicto`; `entradas` para
  `typecheck`, `lint` y `build` en `.claude/gates.json`; el runner gana `--excepto`, `--sellos` y `SELECCION`
  (poblaciones «en otro trabajo», «sellado» y «no seleccionado», ninguna cuenta como pasada); `MODO_CI = 'sombra'`.
  Rama `optimiza/ci`; propuesta en `docs/goals/optimiza-repo-cdc-ci.md` (se borra al pegar esta entrada).
- **Motivo**: 32,6 min por PR en serie; el 68,5 % es `prueba:tools` corriendo 29 suites una detrás de otra.
- **Medido**: 32,6 → 10,8 min de reloj por PR (−67 %) y +29 % de minutos de runner, sobre 300 PR; selector en
  sombra (−20 % solo, en serie).
- **Gate aplicado** (la casilla vacía es del laboratorio): diff revisado ☑ · `npm run verifica:gates` con
  `--prueba` 9/9 ☑ · siembras del selector y del sello ☑ · regresión capa A ☑ · `taskset -c 0-3 npm run validate`
  tras el commit ☑ · shards contra la serie en el mismo commit ☑ · primera corrida en GitHub (`workflow_dispatch` sobre `optimiza/ci`) ☐ · capa B: no
  aplica, no cambia la conducta del agente · aprobación humana ☐
- **Aprobado por**:
