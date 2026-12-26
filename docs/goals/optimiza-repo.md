# El template más ligero y más rápido sin perder una sola función — Spec

> **Spec**: no aplica — optimiza el repo sin quitar ni cambiar ninguna función (su propio título); propuesto el 2026-12-25, lo decide el laboratorio.

> Compilado con `/goal-compiler` el 2026-11-20 sobre `origin/main` en `cf43531` (#333).
> Forma: **GRAFO** (4/4 en el diagnóstico). Topología en `docs/goals/optimiza-repo-grafo.json`; el plan de
> orquestación de abajo lo deriva `grafo2plan.py` y no se improvisa.
>
> **Entrada:** la propuesta del laboratorio del 2026-11-20 (https://claude.ai/artifact/3EhNHFfTByvBeTkrV1wvaq, y su
> resumen `optimizacion-repo-template-2026-11-20.md`). Léela entera antes de empezar: el docs connector la lee, y
> no se descarga con WebFetch.
>
> **Decidido por el laboratorio al compilar:** la evidencia que sale del árbol va a **assets de un release del
> mismo repo privado** (no a Git LFS ni a Supabase Storage). **No se reescribe la historia**: 377 citas a SHA reales
> en gobernanza, memoria, goals y docs dependen de ella. Ambas decisiones son restricciones.

## MISIÓN

Cuando termines, el template pesa y tarda **lo que tiene que pesar y tardar**. Ni un megabyte ni un minuto de
CI se va en algo que no aporta, y **ninguna función, gate, prueba, evidencia ni cita se pierde por el camino**.

Concretamente existe:

1. **Una llave de entrada cerrada para los binarios.** Ningún PR vuelve a meter megas de capturas al árbol sin que
   un gate lo vea. Las capturas nuevas salen de Playwright en WebP sin pérdida, idénticas píxel a píxel, y solo se
   escriben si cambiaron los píxeles. Hoy el 90 % del crecimiento de la historia son PNG recapturados.
2. **La evidencia visual fuera del árbol y verificable por hash.** Las capturas de `docs/goals/` y `.claude/goals/`
   viven en un release del mismo repo, con un `evidencia.manifest.json` versionado (ruta, sha256, bytes). Un comando
   las trae y verifica en cualquier clon. Ningún Markdown queda con una imagen rota.
3. **Una CI que corre lo que el cambio toca, en paralelo, y lo demás cada noche.** Cada gate declara sus entradas;
   un selector calcula los gates afectados con el grafo de imports y, ante la duda, corre todo. `prueba:tools` se
   reparte en 4 trabajos por LPT, el checkout baja sin los blobs muertos y una corrida completa nocturna atrapa lo
   que la selección no vio. Un gate no seleccionado se reporta como tal y **nunca como pasado**. La propuesta
   simuló 29,7 → 10,2 min por PR; tu selector, no el de la propuesta, dice la cifra real.
4. **Un prefijo de contexto más chico sin que deje de disparar una regla.** Lo descriptivo del árbol de decisión de
   `AGENTS.md` sale del prefijo; lo que obliga se queda inline. `BITACORA-CDC.md` (557 759 caracteres) se rota con un
   índice y sus 8 lectores siguen validando todas las firmas. Esto se compone con los borradores CDC-3 y CDC-4 de
   `optimiza-tokens`, ya en `main`, y no los duplica.
5. **Todo listo para firmar.** Cada cambio está en su rama con `validate` verde después del commit, su prueba de
   equivalencia corrida y, si es CDC, su propuesta fuera de la bitácora con diff, regresión y simulacro de firma. El
   laboratorio solo lee, firma y corre unos pocos pasos `!`.

Nivel de referencia: lo que haría un equipo de productividad de ingeniería de Google con este repo (presubmit por
grafo de dependencias, postsubmit completo, acciones selladas por hash de entradas), con la disciplina de prueba de
HILBERT: **el agente propone, el verificador decide, y lo que no verifica se parte en cambios más chicos**.

## LO QUE YA SE MIDIÓ (punto de partida; re-mídelo, no lo copies)

| Dato | Propuesta (cf43531) | Comprobado al compilar |
|---|---|---|
| Pack git | 123 MiB, 1 363 commits; 90 % binarios | — |
| Árbol | 4 410 archivos, 109,3 MiB; 479 binarios = 77 MiB | — |
| Evidencia en `docs/goals/` + `.claude/goals/` | 354 archivos, 64,2 MiB (83 % del peso binario) | al menos 20 scripts y módulos de `scripts/` y `tools/` nombran esas carpetas: inventaria cuáles **leen** imágenes |
| Blobs muertos | 139, 32,8 MiB | — |
| WebP sin pérdida / oxipng | −56 % / −25 %, píxel idéntico 25/25 | sharp 0.35.4 ya pineado en `package.json` |
| CI | 29,7 min por PR; `prueba:tools` 21,2 min (72 %); `fetch-depth: 0` | workflow `gates.yml` proyectado desde `scripts/lib/ci.mjs`; corrida verde 44719630340 |
| CI selectiva, sin paralelo | 14,1 min por PR (−53 %), simulado sobre 300 commits; con los 4 trabajos, 10,2 (−66 %) | Añadido el 2026-11-24. Mide cada palanca por separado con **tu** selector: sin la cifra intermedia no se sabe cuánto aporta el selector y cuánto el reparto |
| Piso del paralelo | `tools/soporte-sap`: 7,0 min | Añadido el 2026-11-24. Ningún reparto en 4 baja de la suite más larga; si el piso domina, la palanca es partir esa suite, no el LPT. Es la misma que agota la memoria con más de 4 núcleos (ver COMANDO DE VALIDACIÓN) |
| Frecuencia de la CI | 70 corridas en 30 días | Añadido el 2026-11-24. Hace falta para pasar de minutos por PR a minutos al mes en el reporte; re-mídela con `gh run list` |
| Node del sello | 26.13.0 | CI fija 26.13.0; esta máquina corre 26.13.1 (`.nvmrc` = 26). La llave del sello tiene que saberlo |
| Contexto fijo | 12 106 tokens por sesión, 97 % del tope de 12 500 | Añadido el 2026-11-24. Desde entonces entraron los CDC-3 y CDC-4 de `optimiza-tokens`: es la cifra que más puede haber cambiado. Re-mídela con `npm run mide:contexto` (topes en `.claude/presupuesto-contexto.json`) antes de decidir cuánto recorta la fase 4 |
| MCP | 20 363 tokens/sesión | **Cifra vieja**: `optimiza-tokens` midió 10 859 con carga diferida |
| Lectura de caché en Opus 5.5 | «0,05×, no 0,1×» | **Sin verificar**: la propuesta no abrió la página de precios y `routing-modelos.json` dice 0,50 vs 5,00 (0,1×). No toques «la décima parte» de `AGENTS.md` sin la página oficial abierta y citada |
| Git LFS | — | No instalado en esta máquina, que no tiene sudo |
| Releases del repo | — | Ninguno todavía |
| `main` local | — | 31 commits detrás de `origin/main`, y otra sesión tiene cambios sin commitear en la carpeta principal |

## LIBERTAD TÉCNICA

Tú eliges cómo se calcula el grafo de imports, el formato del manifiesto, cómo se nombran los assets, cómo se
declaran las entradas de cada gate, el reparto de ramas y PR, y el diseño de cada script. Las fases, cifras y
herramientas de la propuesta son **hipótesis medidas por otra sesión, no requisitos**. Si encuentras una palanca
mejor, la tomas y lo dices. Si una cifra no se sostiene, la corriges con la tuya. Optimiza por el mejor resultado
que puedas demostrar, no por seguir el plan al pie de la letra.

## INVESTIGA ANTES DE CONSTRUIR

- Lee la propuesta entera y `docs/goals/optimiza-tokens-reporte.md` §6–7: las dos se solapan en el contexto.
- Lee de la fuente lo que vas a usar, no de memoria: el `filter` de `actions/checkout` en la versión pineada, los
  límites de assets por release de GitHub y la página de precios de prompt caching si vas a tocar la cifra de caché.
- Reafirma el objetivo en una línea antes de cada edición grande.

## GRAFO DEL SISTEMA

Nodos = artefactos; aristas = transformaciones tipadas; lazos = comparadores con referencia. La fuente es el JSON
(`docs/goals/optimiza-repo-grafo.json`): al cerrar cada nodo, **cambia su `estado` con la evidencia en el JSON**.
Morado solo con prueba corrida en este repo; lo que necesita GitHub para estrenarse (el workflow nuevo, la subida
del release) queda **ámbar** hasta su primera corrida real.

```
propuesta ─▶ linea-base ─┬─▶ higiene ───────────────────────────────┐
                         ├─▶ almacen-evidencia ─┬─▶ capturas ───────┤
                         │          (release)   └─▶ freno-binarios ─┤
                         ├─▶ capturas, freno-binarios (umbrales)    ├─▶ equivalencia ─▶ paquete-cdc ─▶ reporte ─▶ firmas
                         ├─▶ ci-selectivo ─┬─▶ sello-por-gate ──────┤                                        (FUERA DEL GOAL)
                         │                 └─▶ ci-paralelo ─────────┤
                         ├─▶ ci-paralelo (LPT) ─────────────────────┤
                         └─▶ contexto-fijo ─────────────────────────┘
```

Los 11 lazos, con su referencia exacta, están en el JSON. Los que más importan:

- **Píxel idéntico:** SHA-256 del RGBA decodificado igual en **todas** las imágenes convertidas, no en una muestra.
- **Restauración probada:** clon limpio + `trae` = todos los archivos con sha256 igual. Sin eso nada sale del árbol.
- **Perímetro:** la evidencia solo va al release del mismo repo privado.
- **Siembras:** el freno, la selección y el sello tienen cada uno siembras que se ponen rojas si falta su regla,
  como hace hoy `verifica:gates --prueba`.
- **Mismo veredicto:** el padrón `validate` da el mismo resultado gate por gate antes y después de cada cambio.
- **Ninguna regla deja de disparar:** regresión capa A verde antes y después; `revisaFirmas` valida las mismas
  firmas con la bitácora rotada.

## PLAN DE ORQUESTACIÓN (derivado con `grafo2plan.py`)

Dentro de una fase, lo que escribe artefactos distintos corre en paralelo; los gates de la fase se corren antes de
pasar a la siguiente. Donde varias aristas llegan al mismo artefacto hay **convergencia**: un solo dueño o un merge
explícito, porque un merge que tira una fuente en silencio es el fallo típico de un grafo.

| Fase | Produce (en paralelo si hay varios) | Gates al cerrar |
|---|---|---|
| 1 | `linea-base` (script) | Re-ejecutable |
| 2 | `higiene` · `almacen-evidencia` · `ci-selectivo` · `contexto-fijo` | Restauración probada · Perímetro · Siembras de selección · Ninguna regla deja de disparar |
| 3 | `capturas` (convergencia) · `freno-binarios` (convergencia) · `sello-por-gate` · `ci-paralelo` (convergencia) | Píxel idéntico · Siembras del freno · Sello invalidable · Shards = serie |
| 4 | `equivalencia` (convergencia de las 6 ramas) | Mismo veredicto |
| 5 | `paquete-cdc` | Firmable |
| 6 | `reporte` | — |
| 7 | `firmas`: checkpoint del laboratorio, **fuera del goal** | — |

Los subagentes que el plan sugiere en Sonnet valen para explorar y para el código mecánico. **`contexto-fijo` y
`paquete-cdc` son gobernanza**: tocan el prompt del agente y las propuestas de CDC, y no se abaratan (C8,
`.claude/routing-modelos.json`). Dos subagentes solo coexisten si escriben archivos disjuntos.

## DEFINICIÓN DE HECHO (evidencia visible en la conversación)

El evaluador solo ve la conversación. Cada punto se demuestra pegando la salida, no contándola.

1. **Línea base:** el script versionado, su salida de dos corridas iguales y la tabla propuesta-contra-medido.
2. **Cada lazo** del grafo con su comando y su salida en verde, incluidas las siembras rojas cuando falta la regla.
3. **Informe de equivalencia:** una tabla gate por gate con el veredicto antes y después de cada rama.
4. **`validate` completo en verde después del commit** en cada rama (las últimas líneas pegadas).
5. **Antes y después medidos con el mismo comando:** tamaño del árbol, crecimiento del pack por recaptura, minutos de
   CI por PR (simulados sobre los últimos 300 commits con **tu** selector) y tokens del contexto fijo.
6. **Paquete de firma:** la lista de ramas y propuestas de CDC, la salida del simulacro de `revisaFirmas` en los 3
   casos y la confirmación de que `BITACORA-CDC.md` no tiene nada «pendiente».
7. **El grafo actualizado:** el diff del JSON con cada `estado` cambiado y su evidencia; nada en morado sin prueba.
8. **Reporte** `docs/goals/optimiza-repo-reporte.md`: qué elegiste y por qué, lo que difiere de la propuesta, lo que
   podría estar mal o incompleto (y lo que resolviste de eso), el orden de firma y los pasos `!` del laboratorio.

## COMANDO DE VALIDACIÓN

En el worktree, tras cada cambio grande y con la salida pegada:

```
npm run verifica:gates && npm run verify:gobernanza && npm run typecheck
```

Además, el comando de lazo del nodo que tocaste. Al cerrar cada fase, y siempre **después del commit**:

```
taskset -c 0-3 npm run validate
```

Con más núcleos, `tools/soporte-sap` agota la memoria y el sistema mata el validate (ya pasó dos veces). Si lo mata
por memoria, no lo relances en bucle: repórtalo.

## RESTRICCIONES REALES

- **Worktree propio sobre `origin/main`** (`git worktree add .claude/worktrees/optimiza-repo -b optimiza/repo
  origin/main`, después `npm ci --no-audit --no-fund`). La carpeta principal tiene trabajo de otra sesión: ni
  switch, ni stash, ni escribir ahí. Copia esta spec y su grafo a tu rama.
- **Historia intacta:** nada de `filter-repo`, `--depth 1` ni force-push. Tampoco se convierten en sitio los PNG
  que se quedan en el árbol: suma unos 27 MiB al pack.
- **Nada se borra:** los binarios sin referencia por nombre son fixtures o evidencia de goals cerrados. La
  evidencia sale del árbol solo con la restauración probada, y los fixtures de `tools/` no son de esta fase.
- **CDC (C1):** el padrón (`.claude/gates.json`), el workflow, `AGENTS.md`/`GEMINI.md`, las reglas y la bitácora
  se cambian solo con propuesta **fuera** de la bitácora, nunca con «pendiente» dentro. La firma es del
  laboratorio. Tú corres la capa A; **la capa B la corre otra sesión**: no ejecutes `regresion -- --trampa`.
- **Gates:** un gate que no corre se declara `activo: false` con `motivo` y `falta`. «No seleccionado» y
  «sellado» son poblaciones propias y nunca cuentan como pasado.
- **Push, PR, subida al release y merge** los frena el clasificador de auto mode. Déjalos como pasos `!` de menos de
  100 caracteres cada uno, o como script en `~/` que el laboratorio corre. No los reintentes.
- **Todo archivo nuevo** lleva su entrada en `inventario/activos.json` + `npm run inventario:vista`.
- **Sin dependencias nuevas sin pinear**, y una dependencia nueva es CDC. sharp 0.35.4 ya está.
- **Secretos:** nunca imprimas el valor de un token; `gh` ya está autenticado.

## RED DE SEGURIDAD

- Un lazo que sigue rojo tras dos intentos: **parte el cambio** en uno más chico (HILBERT). Si tras tres particiones
  no verifica, saca esa fase del paquete, déjala ámbar o gris en el grafo y repórtala. El resto sigue.
- Si el conjunto no converge en ~150 turnos, detente y reporta el bloqueo con el estado del grafo.
