# Plataforma t25 — reporte de cierre del goal

> Rama `plataforma/t25` (worktree desde `origin/main` en `880a0ad`). Todo en esta máquina, en `127.0.0.1`, con cinco
> tenants sintéticos derivados de Golfo Norte (ficticia) y uno efímero para la baja. Nada se publicó ni se expuso.
> Evidencia en `tools/plataforma/evidencia/`; grafo con estados en `plataforma-t25-grafo.json`; propuestas sin firmar
> en `plataforma-t25-propuestas/`.

## Qué existe ahora

| Pieza | Dónde | Evidencia |
|---|---|---|
| Contrato único (zod → MCP, CLI, Agent Card) | `src/contrato`, `src/contratos` | `pruebas/contrato.ts` (7/7) |
| Plano de control con RLS forzada | `migraciones/001-004`, `src/control` | `pruebas/control.ts` (7/7) |
| Release firmado + registro + canales + estado de celda | `src/release`, `src/laboratorio/construye-release.ts` | `pruebas/release.ts` (9/9) |
| Agente de sync (preflight en sombra, aprobación, SLO, rollback) | `src/sync` | `evidencia/f1-recorrido.txt`, `pruebas/sync.ts` (9/9) |
| Runtime por ranura, MCP stdio, mantenimiento | `src/runtime` | `evidencia/f1-mcp-stdio.txt` |
| F1 en su red (compose, puerta, registro) | `laboratorio/red`, `src/laboratorio/red.ts` | L7 en este reporte, `f1-recorrido.txt` |
| IdP, MCP remoto OAuth 2.1, web por rol | `src/superficies` | `f2-mcp-remoto.md` (16/16), `capturas/`, `f2-presupuesto.md` |
| Trazas OTLP sin contenido, errores t25 | `src/obs` | `otel-trazas.txt` |
| A2A + sala + grafo de soluciones + runbooks | `src/superficies/a2a*.ts`, `src/grafo` | `f3-a2a-grafo.txt` |
| Borde emulado (D1 por binding) | `borde/`, `src/borde` | `borde-8-6.md` |
| Operación §9 | `src/operacion`, `cli-operacion.ts`, `cli-baja-y-salida.ts` | `operacion-9.md`, `operacion-9-salida-y-baja.md`, `f9-anillo-congelado.txt` |
| Sabotajes | `evidencia/sabotajes.ts` | `sabotajes.md` (43/43 en rojo, con los que reproducen al revisor) |
| Veredicto del revisor fresco | `evidencia/veredicto-revisor.md` | su archivo (no lo escribe el constructor) |

## Decisiones (qué elegí y por qué)

- **Una herramienta nueva, `tools/plataforma`**, con núcleo sin plataforma (L9 lo prueba) y adaptadores en subpaths. No
  se tocó `AGENTS.md`, reglas, skills, `gates.json`, `routing-modelos.json`, `settings.json` ni bitácoras.
- **Contrato**: el zod vive en la plataforma; el Oráculo sigue sin dependencias y lee un JSON GENERADO (la prueba compara
  lo que corre con la fuente). Del Estudio se reusó `HERRAMIENTAS` tal cual: ningún esquema copiado.
- **Tokens** ES256 con `node:crypto` (sin `jose`), **firma de releases con SSH** (`ssh-keygen` firma; Node verifica
  SSHSIG, así el tenant no necesita binarios). Sigstore keyless quedó fuera: publica en un log público.
- **Releases autocontenidos** (cada producto con sus dependencias pineadas) para que el tenant en su red no necesite red;
  tar.gz determinista.
- **Ranuras + puntero atómico**: aplicar es `rename`; revertir, volver a la ranura que nunca se tocó.
- **Doradas contra un conteo directo propio** (`laboratorio/directo-doradas.py`): el `directo.py` del Estudio está atado
  al dataset completo de Golfo Norte.
- **El defecto de SLO es de runtime** (12 MetricFlow): pasa el preflight y quema la memoria de la celda. Es el caso que
  el preflight NO puede ver, y por eso existe el SLO.
- **MCP remoto propio** (sin el SDK oficial): resource server con RFC 9728/8707, sin sesión. **Trazador OTel propio**:
  exporta OTLP estándar sin cargar el SDK en el tenant. **Web BFF en la herramienta, no en Next**: es la consola del
  laboratorio; la web de producción iría en `src/` (golden path) y hablaría con el mismo MCP remoto.
- **A2A** con `@a2a-js/sdk` 1.3.0 siguiendo el patrón de `crecimiento-demostrado`; aprobaciones con `tools/sala-a2a`.
- **Estado de celda firmado bajo `t25-canal`** para no editar el ancla (un ancla editada deja a todos en `ancla_cambiada`).
- **Miniflare 5** del wrangler pineado, con su convertidor v4 y la telemetría APAGADA (viene encendida).

## Dónde la propuesta estaba mal o desactualizada

- Decía `@a2a-js/sdk` 1.1.0: está en 1.3.0 desde el #334.
- «Sigstore/cosign»: incompatible con «nada se publica» (keyless sube a un log público). Va SSH; Sigstore, propuesta.
- «Regresión de conducta (capa A)» en el preflight: la capa A del repo es la de skills; para el tenant se hicieron sondas
  de conducta propias. La de skills sigue en el `validate`.
- El preflight no ve fallas de carga: el release 1.3.0 lo prueba. El SLO tras aplicar no es opcional.
- Contract sin expand en una instalación desde cero: la regla «expand en un release anterior» bloqueaba instalar la
  última versión. Se refinó (en base nueva se salta y SE ANOTA; ver hallazgos).

## Hallazgos del recorrido (fallas reales que el propio recorrido destapó y se arreglaron)

1. **C4**: el reporte saliente citaba una cifra dorada en su motivo → ahora solo nombres de pasos (prueba en `sync.ts`).
2. Un contract saltado en la instalación inicial no quedaba anotado y el release siguiente lo reclamaba → se anota
   (regresión en `sync.ts`); dos tenants instalados con el agente defectuoso se reinstalaron (datos sintéticos; con
   datos reales haría falta una migración de reparación con runbook).
3. El orquestador arrancaba dos runtimes por tenant si dos vigilancias se solapaban → una a la vez.
4. La web leía las columnas de MetricFlow por posición (las tarjetas mostraban cifras cruzadas) → por nombre.
5. El MCP remoto no propagaba `traceparent` → árbol de punta a punta.
6. **A2A**: una tarea fallida quedaba sin dueño y otro tenant podía leerla → dueño antes de trabajar, sin dueño = no existe.
7. Orden de evaluación al publicar en la sala (el canal no existía todavía).
8. El MCP por stdio cerraba antes de responder lo que tenía en vuelo.
9. Un commit incluyó `borde/node_modules` y una L9 se marcó morada con la contraprueba en rojo → corregidos antes de
   seguir (el commit se reescribió; L9 se marcó solo tras el verde).
10. **Cadena de releases**: el 1.7.1 se construyó con cambios sin commit (su procedencia apunta a otro código), y durante
    el desarrollo se reconstruyeron versiones ya publicadas en el mismo número. → el constructor ahora rechaza las dos
    cosas (prueba `release.ts`); los releases ya publicados del laboratorio se quedan como están y la nota lo declara.
11. **Gobernanza (el `validate`)**: el código de error `«T»+«25-…»` tiene la forma de un identificador de caso-trampa («T» +
    dos dígitos) y `verify:gobernanza` lo rechazó → `t25-…` en minúsculas (la propuesta decía mayúsculas).
12. El README no cumplía el contrato product first de `revisa:readmes` → reescrito con la sección de infraestructura de
    la casa; el índice de propuestas dejó de llamarse README.
13. `audita:secretos` vio un token en un sha256 sin prefijo (la huella del contrato) en la HISTORIA de la rama → la huella
    se escribe `sha256:…` y la rama, nunca publicada, se aplanó en un commit para que ese blob no viaje en un clon.
14. Al aplanar, `origin/main` ya había avanzado (#335–#340, otra sesión): un `reset --soft origin/main` dejó el commit
    sobre una base que no era la suya, con un diff que habría REVERTIDO trabajo ajeno. Se vio en el log antes de seguir:
    se recompuso sobre `880a0ad` y se rebasó sobre el `origin/main` actual (solo chocó el inventario, resuelto).

### Lo que encontró el revisor fresco (y mis sabotajes no cubrían)

15. **BLOQUEANTE · A2A sin chequeo de permiso**: el runtime confía en la superficie y el frente A2A no comprobaba el
    permiso de la herramienta: un agente y un auditor ejecutaban `oraculo_sql`, `oraculo_confirmar_freno` era alcanzable
    y `agente_tablero` llegaba sin la guardia de presupuesto. → el frente comprueba permiso, superficie y efecto (una
    destructiva no la llama un agente); `agente_tablero` solo por MCP. Plataforma 0.4.0, release 1.8.0.
16. **BLOQUEANTE · tareas A2A entre tenants**: el dueño se miraba solo en `params.message.taskId`; con `task_id` un
    tenant tomaba (y le quitaba) la tarea de otro. → el dueño se exige en el almacén de tareas del SDK, por donde pasa
    cualquier forma de nombrarla; el plan pendiente también se ata al tenant.
17. Menores: colector sin secreto (sembraba incidentes y un JSON inválido tumbaba el proceso) → secreto + 400; la
    congelación fallaba abierta si se borraba el estado → cerrada si ya se vio; la suite contaba una excepción como rojo
    y una fila era tautológica → «no concluyente» y restauración real; dependencia del monorepo sin declarar → en el README.
18. Re-verificación del revisor (sobre 1.8.0): **B1 y B2 corregidos, sin bloqueantes**, con 4 menores abiertos que también
    se cerraron: un JSON válido de forma inesperada tumbaba el colector y un cuerpo inválido `/sala/decide` → 400; un
    espejo que repite el estado «en verde» VIEJO descongelaba la celda → el tenant recuerda el `desde` y un estado más
    viejo es replay (congelada); el simulacro de restauración usa la misma función que su sabotaje; la fila del dueño usa
    `GetTask`/`CancelTask`; las herramientas hermanas, declaradas como peers opcionales; `Object.hasOwn` al resolver una
    skill; un colector con secreto vacío no arranca. Los planes pendientes que dejaron sus sondas murieron al reiniciar el
    laboratorio (sus mensajes en la sala quedan inertes). Los arreglos del colector y del runtime viajan en el próximo
    release: los publicados no se rehacen.

19. **El diff del CDC del Oráculo** (enseñado campo por campo antes de pedir la firma) destapó dos cambios que nadie
    había buscado: la descripción del campo `pregunta` perdió un ejemplo al pasar al esquema zod, y el generador marcaba
    `openWorldHint: false` en todas las herramientas, también en la que sale a Cloudflare. → texto restaurado y marca
    `mundoAbierto` en el contrato (también en `agente_tablero`, que llama a un modelo); commit `72294a11`, con su
    `validate`. La entrada del CDC la firmó el laboratorio el 2026-11-22 (capa A basta) y está en `BITACORA-CDC.md`;
    su borrador se borró de `plataforma-t25-propuestas/`.

20. **La segunda y la tercera comprobación del revisor** (pedidas porque di por cerrados sus 4 menores sin que él lo
    viera): cerró M1 (a), M2, M3, M4, N9 y N11, y **reabrió M1 (b)**: un cuerpo `null` (JSON válido) en `/sala/decide`
    pasaba el `try` nuevo y tumbaba el proceso entero del laboratorio. → todos los manejadores van envueltos en
    `aguanta` y JSON que no es objeto da 400; N13 (vista vieja sin `desde`), N14 (el ataque original exacto), N16 (JWT
    con cabecera `null` = 500; texto interno del error en A2A) y N18 (la fila exige «not found») cerrados; N17 escrito
    en el README. Sabotajes 43/43. Tercera comprobación: «sin bloqueantes y sin menores abiertos».
21. **Al pegar el informe de preflight para el cierre**: la dorada de participación e-commerce salía «10.4541 | 10.4541 |
    ✗ DISTINTA» — la diferencia era real (10.454084 contra 10.454098) y el redondeo la escondía a quien aprueba. → una
    dorada distinta se escribe con la precisión que la haga visible, con su prueba.
22. **Un rojo tapado por otro**: subí la plataforma a 0.4.1 sin subir la versión de su contrato. Mi suite local ya
    fallaba en `release.ts`, y lo atribuí a un `npm ci` que yo mismo había interrumpido (faltaba `zod`): ese fallo de
    carga escondía el de versión, que solo salió en el `validate` tras el `npm ci` limpio. → contrato a 0.4.1. La
    lección: un rojo «explicado» no se descarta hasta verlo en verde con la causa quitada.
23. **Al repetir los simulacros de §9 para el cierre**: `mueveTenant` empezaba borrando el destino, así que con origen =
    destino (repetir el simulacro con el tenant ya movido) **borraba el tenant** antes de copiarlo. → guarda (0.4.2). El
    revisor (5.ª comprobación, M6) la rompió con enlaces —un padre enlazado o un origen que es un enlace— y con un destino
    ocupado por OTRO tenant, que también se borraba: la guarda comparaba rutas como texto. → el destino ya no se borra
    nunca (si existe, no se mueve), rutas reales, y se deshace solo la copia propia; prueba con sus casos y contraprueba.
    El simulacro se repitió en sentido inverso (t-norte de pool-1 a pool-2: queda en pool-2).
24. **Incidente del laboratorio, mío**: el guion con el que repetí la restauración se cayó DESPUÉS de borrar el disco de
    t-golfo y t-centro y ANTES de restaurarlo (pasé el `.tgz` a una función que mide directorios). Datos sintéticos: se
    restauraron del mismo respaldo, tomado segundos antes, y la corrida siguiente lo comprobó (huellas ✓, doradas 6/6).
    → el guion mide antes de borrar y restaura en un `finally`. Con datos reales esto exigiría el procedimiento de C6.

25. **Al preparar el CDC 3 (después del cierre)**: el borrador pedía un gate nuevo `verifica:contratos` sin saber que el
    padrón ya tiene un registro de generados (`verifica:generados`, D-SS-9). El contrato del Oráculo estaba fuera de ese
    registro, y su banner iba en una clave propia (`_generado`), así que ni siquiera la comprobación de huérfanos lo
    veía. → banner `_ALTO` y artefacto `contrato-oraculo` en `generados`, con cuatro contrapruebas en rojo; el
    laboratorio lo firmó el 2026-11-22 (plataforma 0.4.3). Escribí el borrador sin mirar qué mecanismo existía ya.

La lección que generaliza: **un sabotaje solo prueba el camino que alguien imaginó**. Mis 29 sabotajes pasaban y el
revisor entró por dos puertas que nadie había sembrado. Por eso el revisor fresco va DESPUÉS de la suite, no en su lugar.

## Cómo podría estar mal o incompleto (cada una, resuelta o declarada)

| # | Riesgo | Estado |
|---|---|---|
| 1 | El IdP es sintético (sin contraseña): el SSO demuestra el flujo, no la autenticación | declarado; IdP real = decisión del laboratorio |
| 2 | La RLS cubre el plano de control; los datos de producto se aíslan por base (SQLite/DuckDB por tenant) | declarado; la fuga es 0 por SQL, MCP, A2A, web y D1 |
| 3 | «Cualquier instancia atiende» (MCP sin sesión): el diseño no guarda sesión, pero se probó con UNA instancia | declarado |
| 4 | Las tareas A2A viven en memoria (la sala sí persiste): reiniciar pierde tareas en curso | MEDIDO el 2026-11-24 y corregido el 25 (`tools/plataforma/evidencia/riesgo-4-medida.txt`): la aprobación de una tarea perdida no se usa nunca y queda huérfana en la sala. El revisor fresco encontró que dos peticiones a la vez aplicaban dos veces con una sola aprobación: arreglado en 0.5.1 (`pruebas/a2a.ts`). Una caída del proceso a media aplicación no la ve la medida. El laboratorio eligió aceptarlo hasta la fase 13 o la 15 del PRP-020; la entrada espera su firma en `plataforma-t25-propuestas/riesgo-4-tareas-a2a.md` |
| 5 | Las doradas cubren 6 cifras; el resto solo aparece en el diff semántico | declarado en cada informe |
| 6 | El SLO se mide con tráfico sintético, no con carga real | declarado en cada informe |
| 7 | SBOM sin escaneo de vulnerabilidades; procedencia SLSA L1 a lo sumo | declarado |
| 8 | Procedencia de 1.7.1 y versiones reconstruidas en el mismo número | RESUELTO hacia adelante en el constructor; los releases del laboratorio ya publicados (1.0.0–1.7.1) no se rehacen y su procedencia de 1.7.1 queda declarada como inexacta |
| 13 | La evidencia `.txt` y las capturas grabadas antes del cambio muestran `«T»+«25-DAT-004»` en mayúsculas | declarado: son el registro de lo que salió entonces; las corridas nuevas dan `t25-dat-004` |
| 9 | Containers (MetricFlow en el borde), Hyperdrive y Postgres elástico no se ejercieron | declarado: fuera del alcance emulado |
| 10 | Las celdas del laboratorio comparten máquina; solo el tenant movido tiene raíz de celda propia | declarado |
| 11 | El trazador es propio; los nombres siguen las convenciones GenAI/MCP pero no se validaron con herramientas oficiales | declarado; la versión va pineada en el `schemaUrl` |
| 12 | Rutas absolutas de esta máquina en el compose generado | declarado: lo genera `red.ts` por máquina |
| 14 | N19 del revisor: tres caminos todavía devuelven el texto de una excepción (estado de una tarea A2A cuando el ejecutor lanza, «URI malformed» de la web ante una cookie rota, `detalle` del IdP) | RESUELTO en 0.4.4 (2026-11-24): texto fijo en los tres; en el A2A, el error t25 con la huella en la traza; pruebas en `pruebas/superficies.ts` |
| 15 | N20: la Agent Card viva anuncia `0.3.0` y el MCP remoto `0.2.0`, escritos a mano, mientras el paquete es 0.4.1 | RESUELTO en 0.4.4 (2026-11-24): salen de `VERSION_PLATAFORMA`, también el `scope` de las trazas OTLP (decía `0.2.0`); prueba contra los servidores que corren |
| 16 | N21: una dorada de 1000 o más que se escribe con más precisión pierde el separador de miles | RESUELTO en 0.4.5 (2026-11-24, PRP-020 fase 9): el separador se conserva al subir la precisión; caso en `pruebas/sync.ts` que cae sin el arreglo |
| 17 | El `oraculo-1.6.0.tgz` del registro del laboratorio lleva el contrato anterior a las dos correcciones del CDC (huella `70e367ae…` → `f5914226…`) con el mismo número | RESUELTO el 2026-11-25 (PRP-020, fase 11): el release 2.0.0 lleva el Oráculo 2.0.0 con la huella `f5914226…` y está aplicado en t-golfo, t-centro y t-norte con el SLO dentro (`tools/plataforma/evidencia/release-2.0.0.txt`). Antes, el 1.9.0 (Oráculo 1.6.1) se publicó y el preflight lo rechazó: el cambio de contrato es mayor y lo declaraba como parche. Desde 0.5.0 el constructor aplica esa regla antes de publicar |
| 18 | Los `modelos` del `release.json` son los de `.claude/routing-modelos.json`; solo el usado (`claude-haiku-5.5-20261007`) lleva fecha | declarado: el pineado de los otros tres lo vigila el gate C8 del repo, no la plataforma |
| 19 | N22 del revisor: si la escritura de la bitácora falla justo después de actualizar el plano, `mueveTenant` deshace la copia pero el plano queda con el tenant en la celda nueva, sin datos en ese disco y sin rastro de quién lo movió | RESUELTO en 0.4.4 (2026-11-24): el `update` y la bitácora van en una transacción; prueba con la falla inyectada en la bitácora |

## Gasto de LLM

0,007928 USD en 12 llamadas al agente (9 de t-centro, 3 de t-golfo; la que cortó el presupuesto no llegó al modelo) (`anthropic/claude-haiku-5.5-20261007`, pineado por el release), todas con coste
medido (0 sin dato). Tope del goal: 10 USD.

## Validación y veredicto

- **Revisor fresco** (`evidencia/veredicto-revisor.md`, escrito por él): primera pasada «con 2 bloqueantes»; tras los
  arreglos y su re-verificación, **«sin bloqueantes»**; segunda comprobación: reabrió un menor (punto 20); tercera:
  **«sin bloqueantes y sin menores abiertos»**; cuarta, sobre `2c8554f9` (N16, N18, el informe de preflight y la
  versión del contrato): **«sin bloqueantes y sin menores abiertos»**, 35/35 y 43/43; deja N19–N21 como notas (riesgos 14–16).
  Quinta, sobre `b7693a0a` (la guarda de `mueveTenant`): **abrió M6** (enlaces y destino ocupado borraban un tenant).
  Sexta, sobre `009a25ac`: **M6 cerrado, «sin bloqueantes y sin menores abiertos»**, 36/36; deja N22 (riesgo 19).
- **`npm run validate` completo** sobre el commit `009a25ac` (el último con código), tras el commit, con `npm ci` y
  `taskset -c 0-3` (el comando exacto del goal, sin `--sigue`): **38/38 gates activos en verde**, 12 inactivos, 0 rojos;
  la suite de la plataforma, 36 pruebas; la del Oráculo, 27 (`evidencia/validate-final.txt`). Lo mismo antes sobre
  `2c8554f9` y `93bded04`. El commit que sigue solo añade esta evidencia; su propio `validate` va en la conversación.
- Antes, sobre `27fba1a4` (`taskset -c 0-2`, `--sigue`, sin `npm ci`; el evaluador lo marcó con razón): **38/38
  gates activos en verde**, 12 inactivos declarados con su motivo, 0 rojos. La suite de
  la plataforma corrió dentro (`prueba:tools`: 34 pruebas). Los rojos que dio en el camino (gobernanza por el código de
  error y por describirlo, README, auditoría de secretos, tipos de la suite de sabotajes) están en los hallazgos 11–13.
  El commit siguiente solo quita una variable sin usar y cierra este reporte; su `validate` también va en la conversación.

## Post-mortem al grafo

| Hallazgo | Elemento del grafo | Qué se volvió |
|---|---|---|
| Cifra dorada en el reporte (C4) | arista `sync → otel` / reporte | regla en `motivoSaliente` + prueba |
| Contract saltado sin anotar | lazo L5 | regla en `planMigraciones` + regresión |
| Dos runtimes por tenant | arista `sync → pool` | guarda en el orquestador |
| Tarea A2A sin dueño legible | lazo L11 | negar por defecto + sabotaje vivo |
| A2A sin permiso; `task_id` (revisor) | nodo `a2a`, lazos L8 y L11 | permiso, superficie y efecto en el frente; dueño en el almacén; 7 sabotajes vivos nuevos |
| Procedencia / inmutabilidad | nodo `release`, lazo L3 | dos rechazos en el constructor + prueba |
| Telemetría de Miniflare encendida | nodo `borde` | apagada en el adaptador + nota en el CDC 4 |
| `reset --soft` sobre un `origin/main` que se movió | proceso del ejecutor (fuera del grafo del producto) | antes de aplanar o rebasar, comparar la base del commit con `git merge-base`, nunca suponer que `origin/main` sigue donde estaba |
Lo que funcionó y no se toca: el preflight en sombra con doradas contra un conteo directo; el rollback por puntero; la
puerta como única salida; la aprobación humana atada al sha256.
