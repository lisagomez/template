# PRP-021: AutoCover propio, el departamento de cobertura del trío

> **Estado**: EN PROGRESO (fases 1 a 4 construidas en laboratorio; falta la firma del CDC y la corrida con modelo)
> **Fecha**: 2026-11-28
> **Proyecto**: template (fábrica)
> **CDC**: propuesta en `docs/goals/autocobertura-cdc.md`, sin firmar

---

## Objetivo

Un flujo que escribe pruebas unitarias para los módulos que no tienen, las corre con el runner nativo de Node y solo deja
entrar al repo las que un juez independiente re-ejecuta en verde, sin trampas y sobre el umbral de cobertura. Inspirado en
AutoCover de Uber (Scaffolder → Generator → Executor ↔ Fixer → Refactor → Validator), construido sobre el trío que ya existe
(`tools/trio`: Orquestador → Ejecutor → Supervisor) y no sobre un framework de agentes.

## Por qué

| Problema | Solución |
|----------|----------|
| `auth` y `dashboard` no tienen ninguna prueba; `destino.ts` es lo que impide que el login sea una redirección abierta | El departamento genera y valida sus pruebas, y entran con un gate (`prueba:auth`) |
| Escribir pruebas a mano para lo heredado no se hace nunca | Se pide por módulo y el trío pone el reintento, el tope y la espera a una persona |
| Un modelo que escribe pruebas tiende a hacerlas pasar a cualquier precio (skip, aserciones vacías, «arreglar» el módulo) | El Supervisor no le cree al Ejecutor: re-corre todo y tiene reglas infirmables contra eso |

**Valor**: cobertura nueva que se puede creer, porque quien la aprueba no es quien la escribió.

## Qué

### Mapa de AutoCover a esta fábrica

| AutoCover (Uber) | Aquí | Dónde |
|---|---|---|
| Scaffolder | `analiza` + `escribeAndamio`: elegibilidad, exportaciones, ruta de la prueba, workspace con la forma del repo | `tools/autocobertura/src/andamio.ts` |
| Generator | `Generador` inyectado: `generadorModelo` (clase `pruebas` de `routing-modelos.json`) o `generadorFijo` | `src/generador.ts` |
| Executor | `mide`: comando fijo `node --test`, dos corridas (encierro y cobertura), entorno limpio, tope de tiempo | `src/corredor.ts` |
| Fixer | Dos lazos: dentro del intento (la salida de la corrida vuelve al generador, `rondasMax`) y fuera (el rechazo del Supervisor vuelve con hallazgos en `observaciones`, `intentos_max`, al tope escala) | `src/motor.ts` + el Orquestador del trío |
| Refactor | **Fuera de esta versión** (ver abajo) | — |
| Validator | El Supervisor del trío con cinco chequeos propios y una regla de modelo declarada e inactiva | `src/chequeos.ts`, `reglas/autocobertura.json` |

### Criterios de éxito

- [x] Un módulo elegible sale **aprobado** solo si los cinco chequeos pasan en corridas propias del Supervisor.
- [x] El lazo de dentro corrige en el mismo intento; el de fuera reencarga con los hallazgos; al tope escala a una persona.
- [x] Una prueba con `skip`, red, disco, procesos, entorno o aserción trivial nunca se aprueba (`sin_trampas`, infirmable).
- [x] Una fuente tocada nunca se aprueba (`fuente_intacta`, infirmable): se prueba lo que el módulo hace.
- [x] La prueba no recibe ninguna variable del padre (llaves incluidas) y en el encierro no escribe disco ni lanza procesos.
- [x] Nada entra al repo sin aprobación vigente sobre la huella exacta; cambiar un byte la revoca.
- [x] Los módulos que piden dobles se omiten diciendo por qué, en vez de generar pruebas que no corren.
- [x] `src/features/auth/services/destino.ts`: 11 pruebas, 100 % de líneas, funciones y ramas, con su gate.
- [ ] Corrida con el modelo real sobre un módulo sin prueba escrita (pide `OPENROUTER_API_KEY` y la firma del CDC).

## Decisiones

1. **Sobre el trío, sin LangChain, LangGraph ni LangSmith.** El PRP-013 ya descartó LangGraph («nada del alcance lo
   necesita»), y aquí tampoco: el estado, el reintento, el tope, la huella y la espera a la persona ya los trae el trío,
   probados en paridad con `contrato.py`. Un segundo runtime de agentes duplicaría lo que ya está medido. La traza la deja
   el Orquestador (`orq.traza`) y el gasto el `LibroDeGasto`, que hacen lo que se le pediría a LangSmith aquí.
2. **El Ejecutor del trío sigue sin shell.** Lo que corre comandos es el motor de este departamento, y solo uno: `node
   --test` con argumentos fijos. El modelo escribe el archivo de prueba, nunca la línea de comando.
3. **LLM por `fetch` OpenAI-compatible**, el patrón de `landing-nicho` y `pymes-marketing`: llave y `fetch` inyectados,
   modelo pineado por la clase `pruebas` (nivel `capaz`), uso anotado en el medidor del trío. Una llamada sin datos de uso
   se anota con coste `null`, nunca cero.
4. **Elegible = se prueba solo.** Sin `'use server'`/`'use client'` y sin importar nada que no sea `node:`. Es estrecho a
   propósito: lo demás pide dobles (`mock.module` sigue experimental y los alias `@/` no resuelven en Node a pelo).
5. **El umbral lo pone el Orquestador, no el Ejecutor**: va al expediente (90 % de líneas y 100 % de funciones por defecto) y
   el Supervisor lo lee de su lado.
6. **Lcov, el mismo formato que el gate de cobertura** (`verifica:cobertura`, rama `ci/cobertura-linea-base`): pruebas en
   `src/features/*/pruebas/*.ts`, que ese gate encuentra solo.

## Fuera de esta versión

- **Refactor.** En AutoCover deduplica y ordena las pruebas generadas. Aquí todavía no hay corpus que lo justifique (una
  sola prueba entró) y un paso que reescribe tras el Validator obligaría a validar dos veces. Cuando haya diez módulos
  cubiertos y se vea la repetición, va como un chequeo (avisar) antes que como un reescritor.
- **Módulos con dependencias** (`auth/services/acciones.ts`, Supabase, Next). Necesitan dobles; es la fase siguiente.
- **`dashboard`**: hoy no tiene lógica que probar. `features/dashboard` son carpetas vacías y `/dashboard` es una página de
  texto fijo (`.tsx`, fuera del alcance del andamio). Se cubre cuando tenga servicios.
- **Juicio de sentido** («¿estas aserciones prueban lo que importa?»): `pruebas_con_sentido`, declarada con `runner: modelo`
  e inactiva. Lo juzga la persona que revisa el PR.
- **Correr en CI o por lote.** Hoy es `npm run autocobertura -- <módulos>` a mano.

## Blueprint

- **Fase 1, andamio y corredor**: elegibilidad, workspace, `node --test` en encierro y con cobertura. ✓
- **Fase 2, generador y lazo de dentro**: `Generador`, prompt expuesto en `promptsDe` (superficie de CDC), rondas. ✓
- **Fase 3, validador**: cinco chequeos, reglas con infirmables y obligatorias, el departamento en el trío. ✓
- **Fase 4, primer módulo**: `auth/services/destino.ts` por el flujo, gate `prueba:auth`. ✓
- **Fase 5, corrida con modelo**: firmado el CDC, un módulo sin prueba previa, con gasto medido. Pendiente.
- **Fase 6, dobles**: módulos con dependencias inyectables. Pendiente de caso.

## Gobernanza

### Modelo de amenazas (C3)

| Superficie | Amenaza | Mitigación |
|---|---|---|
| Código generado que se ejecuta | Una prueba exfiltra llaves | Entorno limpio: solo `PATH`, `NODE_ENV`, `TZ`, `LANG`, `NO_COLOR`. Probado con una variable sembrada |
| Ídem | Escribe o borra disco, lanza procesos | Corrida en encierro con `--permission` (lectura solo del workspace). Probado con una escritura fuera y un `execFileSync` |
| Ídem | Sale a la red | **No lo cierra Node 22** (el modelo de permisos no cubre red). Lo cierra `sin_trampas` estáticamente (`fetch`, `node:net/http/https/…`, `import()` dinámico). Límite declarado: es un filtro, no un sandbox. Endurecerlo es correr el corredor en un contenedor sin red |
| Ídem | La segunda corrida (cobertura) ya no va en encierro | Solo corre si la primera pasó, con el mismo texto; `sin_trampas` cierra los caminos para comportarse distinto (`process.env`, disco, `import()`) |
| Ídem | No termina | Tope por corrida (60 s), mata el grupo de procesos |
| Prompt | Inyección desde el código fuente | La fuente va entre `<fuente>` como dato; lo que escriba el modelo pasa igual por el Supervisor |
| Rutas | `../` o absolutas para leer fuera del repo | `rutaValida` en el departamento y en el motor |

### AISIA (C4)

No decide sobre terceros ni maneja sus datos: el insumo es código del repo y la salida es un archivo de prueba que revisa
una persona. Lo único que sale del perímetro es el código fuente del módulo hacia el proveedor del modelo (OpenRouter),
igual que en cualquier sesión de agente sobre este repo; con `--prueba` no sale nada. El daño posible es un verde que
miente, y por eso `fuente_intacta` y `sin_trampas` son infirmables.

### CDC (C1)

Cambia la superficie de herramientas del agente (un motor que ejecuta código generado), un prompt nuevo y el padrón de gates
(`prueba:auth`). Propuesta con diff, regresión y lo medido en `docs/goals/autocobertura-cdc.md`. La firma es del laboratorio.

## Aprendizajes

- **En Node 22 el modelo de permisos y la cobertura no conviven**: la cobertura necesita escribir su temporal y el reporter
  lcov hace `fsync`, que el modelo de permisos prohíbe; y dos `--allow-fs-read` seguidos se pisan (vale el último). Por eso
  dos corridas. Medido también en Node 26.13.1 (`.nvmrc`): la misma combinación sigue sin correr, así que se quedan las dos. La suite pasa 28/28 en 22.23.5 y en 26.13.1.
- **Una espera de microtarea en el Orquestador ahoga a los hijos**: con `dormir: async () => {}` el sondeo no cede al bucle
  de eventos y el `close` de `node --test` nunca llega. Las pruebas del departamento usan una espera real y corta.
- **`¿bug?:` en `paraQueEsLaCuenta`**: crear cuenta desde `/sgi` dice «apruebas tus reels». La prueba fija lo que hace hoy
  y lo marca; corregirlo es decisión aparte.
