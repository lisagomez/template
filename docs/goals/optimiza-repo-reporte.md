# Reporte — el template más ligero y más rápido sin perder una función

> Goal `optimiza-repo` (spec: `docs/goals/optimiza-repo.md`, grafo: `docs/goals/optimiza-repo-grafo.json`), ejecutado el
> 2026-11-24 sobre `origin/main` en `d199b790`. Todo lo de abajo se re-ejecuta con el comando que lo acompaña.

## 1. En una frase

El árbol baja de **111,4 a 47,4 MiB** (la evidencia de goals sale a un release del mismo repo, restaurable por hash),
**ningún PR vuelve a meter binarios al pack sin que un gate lo vea**, cada PR pasa de **32,6 a 10,8 min de espera**
(en paralelo, con el selector en sombra), las capturas nuevas salen **píxel idénticas con −56 %**, y el contexto fijo
baja de **12 134 a 11 726 tokens** con la bitácora rotada sin perder un byte. Ningún gate, prueba, evidencia ni cita
se perdió: el padrón da el mismo veredicto gate por gate antes y después (§6).

## 2. Línea base (`npm run linea-base`, dos corridas, misma huella)

Sobre `d199b790`, huella `sha256:b3b23a9c685837c55b4a06e8f5e9a2adb07330c695c31972adca4a2646148be9` en las dos corridas.

| Dato | Propuesta (cf43531) | Medido (d199b790) | Lectura |
|---|---|---|---|
| Commits | 1 363 | 1 450 | 87 más desde la propuesta |
| Pack (MiB, suma de `objectsize:disk`) | 123 | 122,4 | — |
| Fracción binaria del pack | 0,90 | 0,845 | |
| Compresión en disco / crudo, binarios · texto | 0,927 · 0,076 | 0,928 · 0,102 | |
| Árbol | 4 410 archivos, 109,3 MiB | 4 637, 111,4 MiB | |
| Binarios del árbol | 479, 77,0 MiB | 488, 77,8 MiB | |
| Evidencia de goals | 354, 64,2 MiB | 354 por git (355 por extensión: un PDF que git no marca), 64,2 MiB | |
| Binarios muertos | 139 blobs, 32,8 MiB | 139, 36,3 MiB crudos (33,1 en disco) | |
| **Lo que los últimos 300 PR metieron al pack** | «90 % son PNG recapturados» | 109,9 MiB de binarios: **89,5 % evidencia**; **33 % versiones intermedias** (36,3 MiB) que nunca llegaron a `main` | el diff final de esos PR da **0** modificaciones binarias: la recaptura ocurre dentro de la rama |
| CI por PR | 29,7 min | **32,6** (corrida 45047019316, #352) | |
| `prueba:tools` | 21,2 (72 %) | 22,3 (68,5 %) | |
| Suite más larga | soporte-sap 7,0 | soporte-sap 7,2 | |
| Corridas en 30 días | 70 | **87** (ventana 2026-10-23..2026-11-22) | |
| Contexto fijo | 12 106 (97 %) | 12 134 (97 %) | |
| MCP por sesión | 20 363 | 20 363 (lo que declara `mide:contexto`; `optimiza-tokens` midió 10 859 con carga diferida) | |
| Node del sello | 26.13.0 | CI 26.13.0, esta máquina 26.13.1 | la llave del sello incluye la versión de Node |
| Lectura de caché, Opus 5.5 | «0,05×» | **0,05×** (y 0,1× por defecto), citado de la página oficial | la propuesta tenía razón para Opus 5.5 |

Fuente de la última fila: <https://platform.claude.com/docs/en/build-with-claude/prompt-caching>, leída el
2026-11-24: «Cache read tokens are 0.1 times the base input tokens price» y, nota 2, «Cache hits and refreshes on
Claude Opus 5.5 and Claude Sonnet 5.5 are priced at 0.05x the base input price». No toqué «la décima parte» de
`AGENTS.md`: es cierta para `opus-5` (el modelo de la fábrica en `routing-modelos.json`) y la reescribe el CDC-4 de
`optimiza-tokens`, que este paquete deja aplicable sin conflicto.

## 3. Qué elegí y por qué (y en qué difiere de la propuesta)

1. **Medir lo que entra al pack, no el diff.** `scripts/lib/pack.mjs` cuenta `rev-list --objects fin ^base`: el freno y
   la línea base ven las versiones intermedias, que son un tercio del crecimiento.
2. **Evidencia: release del mismo repo, con la historia de respaldo.** `trae` baja del release y, si no está, saca cada
   archivo de su blob de git (la historia no se reescribe): la restauración se pudo probar **antes** de la subida, y
   un clon sirve aunque el release falte. `trae --fuente release` **no** tiene ese respaldo: es la prueba del almacén
   (§8.10). Assets nombrados por sha256 (335 para 358 rutas con `main` al día). Lo restaurado queda
   ignorado por un `.gitignore` versionado, no por `.git/info/exclude`, que en un worktree es **compartido con la
   carpeta principal**. Los sha256 llevan prefijo `sha256:` (ver §8.1).
3. **Freno con dos exenciones en el mismo manifiesto**: evidencia registrada, o un binario que se queda a propósito
   con su motivo (`evidencia -- permite`). Umbrales de la propuesta (300 KiB / 1 MiB), calibrados.
4. **Capturas: WebP sin pérdida con `exact: true`.** Sin `exact`, libwebp tira el RGB bajo alfa 0 y 1 de 323 PNG dejaba
   de ser idéntico. Las JPEG de soporte-sap (con pérdida a propósito) no se recomprimen: solo ganan la idempotencia.
5. **CI: el paralelo es la palanca, el selector va en sombra.** Mi selector ve las lecturas de datos (un `.md` de
   `docs/goals` lo leen pruebas de `tools/`) y por eso elige más que el de la propuesta: −20 % en serie, no −53 %.
   El paralelo da −67 % de reloj por sí solo. En sombra cada PR corre todo, así que **no hay nocturna** (repetiría lo
   mismo por +1 263 min al mes); la nocturna entra con el modo `selectivo`.
6. **`blob:none` solo en el trabajo `plan`.** El checkout completo tarda 5,3 s; en los trabajos de gates, cuatro gates
   leen blobs de la historia y con `persist-credentials: false` un clon parcial de un repo privado no podría traerlos.
7. **Contexto: lo descriptivo va al README de su herramienta**, no a una regla `paths:` (las reglas suman 5 821 de 6 500
   y en opencode cargan siempre). La bitácora rota por trimestre con huellas y una comprobación de no-pérdida.
8. **Una pila de ramas, no ramas hermanas.** Cuatro ramas editaban la misma línea de `inventario/activos.json`: como
   hermanas habrían chocado al fusionar. Orden: `repo → binarios → ci → capturas → contexto`, y `higiene` aparte.

## 4. Antes y después (el mismo comando: `npm run linea-base -- --ref <ref>` y `npm run ci:simula`)

| | Antes (`origin/main`) | Después (`optimiza/contexto`, punta de la pila) |
|---|---|---|
| Árbol | 4 637 archivos, **111,4 MiB** | 4 315 archivos, **47,4 MiB** (−58 %) |
| Binarios en el árbol | 488, 77,8 MiB | 134, 13,5 MiB |
| Crecimiento del pack por recaptura | 36,3 MiB en 300 PR, sin freno | **0 bytes** de este paquete (`revisa:binarios --base origin/main`: 0 KiB); cualquier recaptura de más de 300 KiB, o que sume más de 1 MiB, en rojo |
| Reloj de CI por PR (300 PR simulados) | **32,6 min** | **10,8 min** (−67 %) en sombra; 10,1 en selectivo |
| Minutos de runner al mes (87 corridas) | 2 835 | 3 667 (+29 %) en sombra |
| Contexto fijo | **12 134 tokens** (97 %) | **11 726** (94 %) |
| `BITACORA-CDC.md` | 608 104 bytes | 268 524 (lo demás, rotado e idéntico byte a byte) |
| Pack | 122,4 MiB | igual: la historia no se reescribe |

Las cuatro palancas de CI, por separado (`npm run ci:simula`):

| Palanca | Reloj por PR | Runner por PR | Runner al mes |
|---|---|---|---|
| completo en serie (hoy) | 32,6 | 32,6 | 2 835 |
| selectivo en serie | 26,2 | 26,2 | 2 275 |
| completo en paralelo (propuesto, sombra) | 10,8 | 42,1 | 3 667 |
| selectivo en paralelo | 10,1 | 35,6 | 3 095 + 1 263 de la nocturna |

El piso ya no es `tools/soporte-sap` (7,2 + 1,4 de construir `tools/` = 8,6 min) sino el trabajo `resto` (~9,4 min).

## 5. Los lazos del grafo

| Lazo | Comando | Resultado |
|---|---|---|
| l01 Re-ejecutable | `npm run linea-base` ×2 | salida idéntica, misma huella (antes y después) |
| l02 Píxel idéntico | `npm run capturas:verifica-pixeles` | 323/323 idénticos (SHA-256 del RGBA), 62,2 → 27,3 MiB; 2.ª escritura igual no escribe, mtime intacto |
| l03 Restauración probada | clon limpio de GitHub + `npm run evidencia -- trae --fuente <release bajado>` | **desde el release real** (`evidencia-2026-11`, subido el 2026-11-24): `sha256sum -c` 332/332, nombre = sha256 en los 332, `trae` 355/355 sin la historia, contra `main` 355 iguales y 0 distintos; con `main` al día (`09f014de`, 335 assets) **358/358** solo desde el release y 358 iguales a `96b92905`. Antes de subirlo: 355/355 desde la historia y desde los assets preparados |
| l04 Perímetro | `npm run verifica:evidencia` | siembras «otro repo», «URL de otro proveedor» y «Supabase Storage» cazadas; un `origin` que no es de GitHub, rechazado |
| l05 Siembras del freno | `npm run revisa:binarios` · `-- --calibra 300` | 7/7 (301 KiB fuera = rojo; dentro = verde; otro contenido = rojo; 5×210 KiB = rojo; 4×200 = verde; intermedia = rojo; `en_arbol` = verde); 19 → 10 de 300 PR en rojo |
| l06 Siembras de selección | `node scripts/ci/plan.mjs --prueba` · `npm run verifica:gates` | trio → trio, plano-video, landing-nicho, plano-mcp; sin dueño → todo; globales → todo; cada una ROJA sin su regla (`dist`, `sinDueno`, `globales`, `literales`) |
| l07 Sello invalidable | ídem | cambia con una entrada, el comando, la versión de Node o un archivo que falta; de punta a punta: 2.ª corrida «sellados: 2, pasaron: 0» |
| l08 Shards = serie | `corre-shard.mjs 1..4` ×3 contra `prueba:tools` en serie | 29/29 suites, mismo resultado y mismo número de pruebas en las 3 corridas (§6) |
| l09 Ninguna regla deja de disparar | `npm run regresion`, `mide:contexto`, simulacro | capa A 199/199 antes y después; 12 134 → 11 726; mismas 180 entradas y 170 firmas con la bitácora rotada |
| l10 Mismo veredicto | `node scripts/ci/equivalencia.mjs` | mismo veredicto en los 39 gates de la referencia en cada rama; los 2 nuevos pasan (§6) |
| l11 Firmable | `node scripts/gobernanza/simulacro-paquete.mjs` | 3 propuestas × 3 casos como se espera; bitácora: 0 sin firma; ningún ☐ fuera de «Gate aplicado» |

## 6. Equivalencia y `validate` tras el commit

Referencia: `validate --sigue` sobre `origin/main` (`d199b790`), 39/39. Cada rama, `taskset -c 0-3 node scripts/corre-gates.mjs
validate --sigue` **después de su commit**, en su worktree con `npm ci`. Comparación: `node scripts/ci/equivalencia.mjs`.

| Rama | Commit validado | Resultado |
|---|---|---|
| `optimiza/repo` | `35a12d5a` | Gate validate en VERDE: 39/39 |
| `optimiza/higiene` | `b453ff61` | Gate validate en VERDE: 39/39 |
| `optimiza/binarios` | `7a938362` | Gate validate en VERDE: 41/41 |
| `optimiza/ci` | `bfa5c013` | Gate validate en VERDE: 41/41 |
| `optimiza/capturas` | `aac59d69` | Gate validate en VERDE: 41/41 |
| `optimiza/contexto` | la punta (este commit) | se corre tras este commit; su salida va en la conversación del goal |

Dos rojos en el camino, los dos ya resueltos y los dos vistos por el gate: `audita:secretos` en el primer `validate` de
`higiene`, de `capturas` y de `binarios` (§8.1), y `tools/conocimiento` 2/40 en `contexto` (`06f098b9`):
`vigila-versiones.mjs` importaba `lib/bitacora.mjs` y se copia suelto a los consumidores; arreglado en `4c8bb853`.

| Gate | antes | repo | higiene | binarios | ci | capturas |
|---|---|---|---|---|---|---|
| typecheck | pasó | pasó | pasó | pasó | pasó | pasó |
| lint | pasó | pasó | pasó | pasó | pasó | pasó |
| build | pasó | pasó | pasó | pasó | pasó | pasó |
| verify:gobernanza | pasó | pasó | pasó | pasó | pasó | pasó |
| verifica:gates | pasó | pasó | pasó | pasó | pasó | pasó |
| verifica:generados | pasó | pasó | pasó | pasó | pasó | pasó |
| verifica:specs | pasó | pasó | pasó | pasó | pasó | pasó |
| revisa:readmes | pasó | pasó | pasó | pasó | pasó | pasó |
| revisa:memoria | pasó | pasó | pasó | pasó | pasó | pasó |
| revisa:interfaz | pasó | pasó | pasó | pasó | pasó | pasó |
| revisa:voz | pasó | pasó | pasó | pasó | pasó | pasó |
| regresion | pasó | pasó | pasó | pasó | pasó | pasó |
| audita:secretos | pasó | pasó | pasó | pasó | pasó | pasó |
| mide:contexto | pasó | pasó | pasó | pasó | pasó | pasó |
| verifica:routing | pasó | pasó | pasó | pasó | pasó | pasó |
| prueba:contabilidad | pasó | pasó | pasó | pasó | pasó | pasó |
| prueba:laboratorio | pasó | pasó | pasó | pasó | pasó | pasó |
| prueba:laboratorio-pymes | pasó | pasó | pasó | pasó | pasó | pasó |
| prueba:laboratorio-sgi | pasó | pasó | pasó | pasó | pasó | pasó |
| prueba:historial | pasó | pasó | pasó | pasó | pasó | pasó |
| prueba:ajustes | pasó | pasó | pasó | pasó | pasó | pasó |
| prueba:etiquetas | pasó | pasó | pasó | pasó | pasó | pasó |
| prueba:migraciones | pasó | pasó | pasó | pasó | pasó | pasó |
| prueba:trayectorias | pasó | pasó | pasó | pasó | pasó | pasó |
| verifica:trayectorias | pasó | pasó | pasó | pasó | pasó | pasó |
| verifica:inventario | pasó | pasó | pasó | pasó | pasó | pasó |
| verifica:marca-blanca | pasó | pasó | pasó | pasó | pasó | pasó |
| verifica:productos | pasó | pasó | pasó | pasó | pasó | pasó |
| verifica:enchufes | pasó | pasó | pasó | pasó | pasó | pasó |
| prueba:inventario | pasó | pasó | pasó | pasó | pasó | pasó |
| prueba:limpia-tmp | pasó | pasó | pasó | pasó | pasó | pasó |
| prueba:tools | pasó | pasó | pasó | pasó | pasó | pasó |
| prueba:imprenta | pasó | pasó | pasó | pasó | pasó | pasó |
| audita:imprenta | pasó | pasó | pasó | pasó | pasó | pasó |
| audita:fugas | pasó | pasó | pasó | pasó | pasó | pasó |
| prueba:a2a | pasó | pasó | pasó | pasó | pasó | pasó |
| prueba:actualiza-a2a | pasó | pasó | pasó | pasó | pasó | pasó |
| prueba:analista | pasó | pasó | pasó | pasó | pasó | pasó |
| prueba:buzon | pasó | pasó | pasó | pasó | pasó | pasó |
| verifica:evidencia (nuevo) | — | — | — | pasó | pasó | pasó |
| revisa:binarios (nuevo) | — | — | — | pasó | pasó | pasó |
| **resumen** | 39 ✓ · 0 ✗ · 12 inactivos · exit 0 | 39 ✓ · 0 ✗ · 12 inactivos · exit 0 | 39 ✓ · 0 ✗ · 12 inactivos · exit 0 | 41 ✓ · 0 ✗ · 12 inactivos · exit 0 | 41 ✓ · 0 ✗ · 12 inactivos · exit 0 | 41 ✓ · 0 ✗ · 12 inactivos · exit 0 |

repo: mismo veredicto en los 39 gates de la referencia; nuevos: ninguno

higiene: mismo veredicto en los 39 gates de la referencia; nuevos: ninguno

binarios: mismo veredicto en los 39 gates de la referencia; nuevos: verifica:evidencia pasó, revisa:binarios pasó

ci: mismo veredicto en los 39 gates de la referencia; nuevos: verifica:evidencia pasó, revisa:binarios pasó

capturas: mismo veredicto en los 39 gates de la referencia; nuevos: verifica:evidencia pasó, revisa:binarios pasó

**Shards = serie (lazo l08)**: la serie es `prueba:tools` dentro del `validate` de `ci`; los shards, `corre-shard.mjs 1..4`
con el reparto LPT del plan, tres veces sobre el mismo commit (`bfa5c013`), 12/12 trabajos con exit 0.

| Suite | serie (validate de ci) | shards, corrida 1 | shards, corrida 2 | shards, corrida 3 |
|---|---|---|---|---|
| agora | pasó · 135 pruebas | pasó · 135 pruebas | pasó · 135 pruebas | pasó · 135 pruebas |
| asesor-ventas | pasó · 14 pruebas | pasó · 14 pruebas | pasó · 14 pruebas | pasó · 14 pruebas |
| banco-motores | pasó · 12 pruebas | pasó · 12 pruebas | pasó · 12 pruebas | pasó · 12 pruebas |
| bucle-voz | pasó · 95 pruebas | pasó · 95 pruebas | pasó · 95 pruebas | pasó · 95 pruebas |
| calendario | pasó · 79 pruebas | pasó · 79 pruebas | pasó · 79 pruebas | pasó · 79 pruebas |
| capa | pasó · 36 pruebas | pasó · 36 pruebas | pasó · 36 pruebas | pasó · 36 pruebas |
| clinica-dental | pasó · 93 pruebas | pasó · 93 pruebas | pasó · 93 pruebas | pasó · 93 pruebas |
| conocimiento | pasó · 40 pruebas | pasó · 40 pruebas | pasó · 40 pruebas | pasó · 40 pruebas |
| crecimiento-demostrado | pasó · 53 pruebas | pasó · 53 pruebas | pasó · 53 pruebas | pasó · 53 pruebas |
| dictado | pasó · 169 pruebas | pasó · 169 pruebas | pasó · 169 pruebas | pasó · 169 pruebas |
| documental | pasó · 68 pruebas | pasó · 68 pruebas | pasó · 68 pruebas | pasó · 68 pruebas |
| estratega-360 | pasó · 37 pruebas | pasó · 37 pruebas | pasó · 37 pruebas | pasó · 37 pruebas |
| estudio-dashboards | pasó · 45 pruebas | pasó · 45 pruebas | pasó · 45 pruebas | pasó · 45 pruebas |
| etiquetas-gs1 | pasó · 144 pruebas | pasó · 144 pruebas | pasó · 144 pruebas | pasó · 144 pruebas |
| extractor-documental | pasó · 785 pruebas | pasó · 785 pruebas | pasó · 785 pruebas | pasó · 785 pruebas |
| grafo-conocimiento | pasó · 69 pruebas | pasó · 69 pruebas | pasó · 69 pruebas | pasó · 69 pruebas |
| landing-nicho | pasó · 314 pruebas | pasó · 314 pruebas | pasó · 314 pruebas | pasó · 314 pruebas |
| oraculo-empresarial | pasó · 27 pruebas | pasó · 27 pruebas | pasó · 27 pruebas | pasó · 27 pruebas |
| plano-mcp | pasó · 6 pruebas | pasó · 6 pruebas | pasó · 6 pruebas | pasó · 6 pruebas |
| plano-video | pasó · 49 pruebas | pasó · 49 pruebas | pasó · 49 pruebas | pasó · 49 pruebas |
| plataforma | pasó · 36 pruebas | pasó · 36 pruebas | pasó · 36 pruebas | pasó · 36 pruebas |
| pymes-marketing | pasó · 50 pruebas | pasó · 50 pruebas | pasó · 50 pruebas | pasó · 50 pruebas |
| reel | pasó · 19 pruebas | pasó · 19 pruebas | pasó · 19 pruebas | pasó · 19 pruebas |
| sala-a2a | pasó · 20 pruebas | pasó · 20 pruebas | pasó · 20 pruebas | pasó · 20 pruebas |
| sistema-integrado | pasó · 26 pruebas | pasó · 26 pruebas | pasó · 26 pruebas | pasó · 26 pruebas |
| soporte-sap | pasó · 464 pruebas | pasó · 464 pruebas | pasó · 464 pruebas | pasó · 464 pruebas |
| trio | pasó · 142 pruebas | pasó · 142 pruebas | pasó · 142 pruebas | pasó · 142 pruebas |
| ventas-whatsapp | pasó · 96 pruebas | pasó · 96 pruebas | pasó · 96 pruebas | pasó · 96 pruebas |
| voz | pasó · 98 pruebas | pasó · 98 pruebas | pasó · 98 pruebas | pasó · 98 pruebas |

29/29 suites con el mismo resultado y el mismo número de pruebas en serie y en 3 corrida(s) de shards

## 7. Paquete de firma

| Orden | Rama (base) | PR | CDC |
|---|---|---|---|
| 1 | `optimiza/repo` (main) | spec, grafo, línea base | no |
| 2 | `optimiza/higiene` (repo) | `.pyc`, `.gitattributes` | no |
| 3 | `optimiza/binarios` (repo) | evidencia fuera, `verifica:evidencia`, `revisa:binarios` | `docs/goals/optimiza-repo-cdc-binarios.md` |
| 4 | `optimiza/ci` (binarios) | CI en paralelo, selector en sombra, sello | `docs/goals/optimiza-repo-cdc-ci.md` |
| 5 | `optimiza/capturas` (ci) | WebP sin pérdida e idempotente | no |
| 6 | `optimiza/contexto` (capturas) | árbol de decisión y bitácora rotada; este reporte | `docs/goals/optimiza-repo-cdc-contexto.md` (con capa B) |

`BITACORA-CDC.md` no tiene ninguna entrada «pendiente»: el simulacro la lee completa y da 0 sin firma. Las tres
entradas propuestas viven fuera, con «Aprobado por» vacío y la casilla de aprobación humana solo en «Gate aplicado».

## 8. Lo que podría estar mal (y lo que ya resolví)

1. **Resuelto, pero dejó rastro.** El primer manifiesto llevaba los sha256 como 64 hex sueltos, que `audita:secretos`
   (recorre todo lo alcanzable desde **cualquier** rama) lee como un token. Durante unos 25 minutos mis ramas locales
   pusieron en rojo el `audita:secretos` de todo `validate` de este clon, también el del primer `validate` de
   `higiene` y el de la carpeta principal si alguien lo corrió entonces. Corregido con el prefijo `sha256:` y
   rehaciendo mis ramas locales sin empujar (la historia de `main` no se tocó). Lección para la fábrica: una rama
   local de un worktree entra en el gate de todos los demás.
2. **El selector es prudente por construcción** y solo se probó en sombra simulada. Encontró una dependencia real que
   el grafo no veía (`../../trio/dist/…`, no versionado) y que solo se seleccionaba por casualidad: hay más rutas así.
   Por eso va en sombra, y por eso el paso a `selectivo` es un CDC aparte.
3. **Resuelto: el workflow ya corrió en GitHub** (§12). El PR de `ci` (#364) no lo estrenaba: va contra
   `optimiza/binarios` y `pull_request` solo mira los PR contra `main`. Se lanzó con `workflow_dispatch` sobre
   `optimiza/ci` cuando el laboratorio arregló el pago de Actions, que no arrancaba ningún job desde el 24/11 («recent
   account payments have failed»). Queda abierto: si la protección de rama exige el check `validate`, hay que
   apuntarla a `veredicto`.
4. **+29 % de minutos de runner** a cambio de −67 % de espera. Si el plan de GitHub cobra los minutos, la palanca
   siguiente es partir `resto` y no repetir `prepara-gate` en cada shard.
5. **La evidencia registrada y aún no subida** solo existe en el disco de quien la tomó (`registra` lo avisa).
6. **Los escritores de capturas no se ejecutaron** (necesitan servidores): solo typecheck, lint y sus suites de `tools/`.
7. **Una imagen rota anterior**: `.claude/design-systems/bento-grid/bento-grid.md` apunta a un PNG que nunca existió
   en la historia. Está fuera de lo que `verifica:evidencia` garantiza (enlaces hacia o desde la evidencia).
8. **Del nodo de contexto**: dos frases descriptivas que más se parecen a una regla salieron del prefijo («el proyecto
   declara qué complementos lee», «enrutar fuera del motor es el único ahorro»); si la capa B muestra que un agente
   codifica un esquema o manda todo al motor, vuelven inline. Y el README del extractor da por cerrados los umbrales
   mientras `AGENTS.md` los sigue llamando obligatorios: lo decide el laboratorio.
9. **El reparto de shards usa duraciones de una corrida**; si una suite crece, el LPT se vuelve a medir con
   `npm run linea-base` sobre una corrida nueva y se reemplaza `scripts/ci/duraciones.mjs`.
10. **Resuelto: el paso `verifica` no probaba el release.** `trae --fuente release` armaba sus fuentes como «release
    y luego git». En un clon completo habría dado 355/355 aunque la descarga fallara: con el release inalcanzable
    (`GH_HOST` inválido) el código viejo dijo «355/355 … desde git» con exit 0. Ahora `--fuente release` es solo el
    release y sale en rojo sin él (commit `09f014de`). La prueba del release real la hice bajándolo aparte y
    restaurando solo desde esa carpeta (l03).
11. **Resuelto: `main` se movió y el gate no lo vio.** Mientras la pila esperaba, `main` pasó de `d199b790` a
    `96b92905` (cuatro PR de `estratega-360`). Trajo tres PNG de evidencia versionados antes del `.gitignore` y un
    escritor que los guardaba en PNG fuera de `guardaCaptura`. Ninguna fusión chocaba en texto, pero
    `verifica:evidencia` seguía en verde con esos PNG en el árbol. Ahora toda evidencia binaria del índice va al
    manifiesto o se declara `en_arbol` (siembra + control). Los tres están registrados (358 rutas, 335 assets) y el
    escritor sale en WebP: píxeles idénticos, −52,9 %. **Va a volver a pasar** cada vez que `main` avance antes de
    fusionar `binarios`: el gate lo pone en rojo en el PR y se arregla con `manifiesta`, `saca`, `prepara` y subir.
    Quedan escritores de PNG fuera de las carpetas de evidencia (`scripts/banco/genera-ejemplos.mjs`, de
    `public/`). No son de esta rama y el freno los ve.
12. **Resuelto: una vista generada que git mezcló sola.** Con los PR ya abiertos, `main` avanzó otra vez a
    `f25dff46` (10 commits) y el #361 quedó en conflicto (`inventario/INVENTARIO.md`): un PR con conflicto no lanza
    `pull_request`. Ese conflicto se resolvió regenerando la vista. Lo traicionero vino en las ramas de abajo: en
    `binarios`, `ci`, `capturas` y `contexto` git mezcló solo la línea del total y dejó un número viejo (365 donde la
    vista da 367). `verifica:inventario` la compara y se habría puesto rojo. Arreglado regenerándola en cada merge
    (`c8af852e` y los merges que siguen). Lección: un generado del registro `generados` no se mezcla, se regenera con
    su `genera` tras cada merge, aunque git no avise.

## 9. Pasos del laboratorio

En este orden (cada uno es un `!` corto; el script está en el home):

1. Leer y firmar las tres propuestas de CDC (§7).
2. `! bash ~/optimiza-repo-pasos.sh push` — hecho el 2026-11-24 y el 2026-11-25; repetirlo tras cada ronda con
   `main` al día (§10, §11).
3. `! bash ~/optimiza-repo-pasos.sh sube` — hecho dos veces el 2026-11-24: 332 assets y, con `main` al día, 335
   (+ `SHA256SUMS`).
4. `! bash ~/optimiza-repo-pasos.sh verifica` — clon limpio de GitHub + `trae --fuente release` (ya sin respaldo en
   git). Lo corrió el laboratorio contra GitHub el 2026-11-25, sobre `09f014de`: 358/358 desde el release (la
   carpeta que bajó, sin «→ git»), 16 siembras, y el clon temporal borrado.
5. `! bash ~/optimiza-repo-pasos.sh prs` — hecho el 2026-11-25: #361 a #366.
   `! bash ~/optimiza-repo-pasos.sh cuerpos` pone al día sus cuerpos tras cada ronda (puntas y `validate`).
6. Pago de Actions y `! bash ~/optimiza-repo-pasos.sh ci`: hecho el 2026-11-26, verde (§12). El reintento de #361
   salió rojo por una prueba intermitente de `tools/dictado` que esta pila no toca (§12):
   `! gh run rerun 45620879545 --failed --repo lisagomez/template`.
7. Capa B del CDC de contexto en una sesión fría (`regresion -- --trampa`), en otra sesión.
8. Fusionar en el orden de §7; al fusionar cada CDC, pegar su entrada firmada en la bitácora y borrar la propuesta.

## 10. Ronda con `main` al día (2026-11-24, `96b92905`)

Merges hacia adelante, sin reescribir nada: `main → repo → higiene, binarios → ci → capturas → contexto`. Ninguno
chocó en texto. Lo que cambió además de los merges: `09f014de` (binarios, §8.10 y §8.11) y `55078cfe` (capturas, el
escritor de escenarios en WebP). `validate` tras el commit, rama por rama:

| Rama | Punta | `taskset -c 0-3 npm run validate` |
|---|---|---|
| `optimiza/repo` | `73a3b99e` | exit 0 · 39 pasaron, 12 inactivos declarados, 0 rojos |
| `optimiza/higiene` | `0e5e6675` | exit 0 · 39 pasaron, 12 inactivos declarados, 0 rojos |
| `optimiza/binarios` | `09f014de` | exit 0 · 41 pasaron (los 39 + `revisa:binarios` y `verifica:evidencia`), 12 inactivos, 0 rojos |
| `optimiza/ci` | `5bcc4977` | exit 0 · 41 pasaron, 12 inactivos declarados, 0 rojos |
| `optimiza/capturas` | `55078cfe` | exit 0 · 41 pasaron, 12 inactivos declarados, 0 rojos |
| `optimiza/contexto` | `458cc281` | exit 0 · 41 pasaron, 12 inactivos declarados, 0 rojos |

Los 12 inactivos son los mismos de `main` y cada uno lleva su `motivo` y su `falta`; ninguno se cuenta como pasado.

## 11. Segunda ronda con `main` al día (2026-11-25, `f25dff46`)

`main` avanzó 10 commits con los PR ya abiertos (`estratega-360` y `plataforma`). No trajo binarios ni tocó los
escritores de capturas ni `.gitignore`. Merges hacia adelante en el mismo orden. Choca solo `inventario/INVENTARIO.md`,
y en todas las ramas la vista sale regenerada (§8.12). Además: `c5a9c1cb` en `ci` corrige en su CDC cómo se estrena el
workflow (§8.3). `taskset -c 0-3 npm run validate` tras el commit de cada punta (las que están en los PR):

| Rama | Punta | `validate` |
|---|---|---|
| `optimiza/repo` | `019a808d` | exit 0 · 39 pasaron, 12 inactivos declarados, 0 rojos |
| `optimiza/higiene` | `a9046fc0` | exit 0 · 39 pasaron, 12 inactivos declarados, 0 rojos |
| `optimiza/binarios` | `c8af852e` | exit 0 · 41 pasaron, 12 inactivos declarados, 0 rojos |
| `optimiza/ci` | `c5a9c1cb` | exit 0 · 41 pasaron, 12 inactivos declarados, 0 rojos |
| `optimiza/capturas` | `925406c8` | exit 0 · 41 pasaron, 12 inactivos declarados, 0 rojos |
| `optimiza/contexto` | `e2fda5aa` | exit 0 · 41 pasaron, 12 inactivos declarados, 0 rojos |

## 12. Primera corrida del workflow en GitHub (2026-11-26)

Las dos corridas empezaron con un minuto de diferencia, en runners de GitHub. Cada una con el workflow de su rama:

| | `optimiza/ci` · `c5a9c1cb` (nuevo) | #361 · `optimiza/repo` · `019a808d` (el de `main`) |
|---|---|---|
| Run | `45743564089` (`workflow_dispatch`) | `45620879545` (reintento de `pull_request`) |
| Forma | `plan` → `resto` ∥ `tools (1..4)` → `veredicto` | un trabajo `validate`, en serie |
| Gates | 41 activos: 40 en `resto` + `prueba:tools` en los shards | 39 activos |
| Reloj | **6 min 19 s** | 21 min 42 s |
| Minutos de runner | 23,0 (suma de los siete trabajos) | 21,7 |
| Resultado | verde: 40 pasaron, 12 inactivos, 0 rojos; 29 suites, 3 251 pruebas | rojo: 38 pasaron, 1 rojo (`prueba:tools`) |

- **Reloj −71 %** con dos gates más, y **+6 % de minutos de runner** (la simulación decía −67 % y +29 %). La
  simulación usó duraciones locales (32,6 → 10,8 min) y GitHub fue más rápido en las dos formas.
- `plan` sale en 20 s con `blob:none`. Los shards duran 3:24 · 3:56 · 4:21 · 5:12 y `resto` 5:43, así que el camino
  crítico ya es `resto`, no `tools`. La palanca siguiente es la de §8.4: partir `resto`.
- En sombra, el selector «habría corrido 41 de 41» (en `workflow_dispatch` corre todo) con 0 falsos verdes. Las tres
  líneas «Failed to save» son de la caché de npm: varios trabajos quieren guardar la misma clave y gana uno. No son
  fallas.
- **El rojo de #361 no es de esta pila:** `tools/dictado`, 1 de 169, `hook: sin dictado en el puerto sale 0…` con
  `write EPIPE`. Es el mismo intermitente del 31/10 en la memoria del CI, que ahora trae nombre y causa. Sin
  dictado, `scripts/habla-respuesta.sh` sale sin leer stdin, y la prueba escribe en `hijo.stdin` sin escuchar su
  `'error'`. La misma suite pasó en el shard 3 de la corrida nueva. El arreglo es de la prueba, en un PR aparte: #368.
