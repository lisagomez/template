# @tu-scope/autocobertura

El departamento de cobertura del trío: escribe pruebas unitarias para un módulo que no tiene, las corre con el runner
nativo de Node y solo deja entrar las que el Supervisor re-ejecuta en verde, sin trampas y sobre el umbral. Es el AutoCover
de Uber (Scaffolder → Generator → Executor ↔ Fixer → Validator) montado sobre `tools/trio`, sin framework de agentes.

## Qué hace

- **Andamia.** Lee el módulo del repo, dice si se prueba solo y por qué no cuando no, y arma un workspace con la forma del
  repo: la fuente en su ruta y la prueba en `<feature>/pruebas/<nombre>.ts`.
- **Genera.** Un `Generador` inyectado escribe el archivo de prueba: un modelo por la clase `pruebas` de
  `routing-modelos.json`, o versiones ya escritas para juzgarlas sin red ni gasto.
- **Corre.** `node --test` con comando fijo, dos veces: en encierro (`--permission`, sin disco ni procesos) y con cobertura
  (lcov, acotada al módulo, **sin** encierro). Entorno limpio: ninguna llave del padre llega a la prueba.
- **Arregla.** Si la corrida cae, su salida vuelve al generador en el mismo intento. Si el Supervisor rechaza, el trío
  reencarga con los hallazgos, y al tope escala a una persona.
- **Juzga de cero.** Cinco chequeos del Supervisor: `solo_lo_suyo`, `fuente_intacta` y `sin_trampas` (infirmables las dos
  últimas), `pruebas_pasan` y `cobertura_minima`. Lo que mide el motor viaja y no cuenta.
- **Espera a una persona.** `copiaAprobada` solo copia al repo una prueba con aprobación vigente sobre su huella.

### Qué no hace

- No prueba módulos con dependencias (`'use server'`, Supabase, Next, alias `@/`): los omite y dice por qué.
- No refactoriza ni deduplica pruebas (el Refactor de AutoCover): fuera de esta versión, ver PRP-021.
- No cierra la red de la prueba con un sandbox: en Node 22 la cierra un filtro estático (`sin_trampas`).
- No encierra la corrida de cobertura, y el motor ejecuta lo generado antes de que `sin_trampas` lo lea: una prueba que se
  porta bien con permisos y no sin ellos escribe fuera del workspace (medido el 2026-11-28). Por eso **con modelo no se
  corre**: `npm run autocobertura` sin `--prueba` sale con exit 2 hasta el CDC de la fase 5.
- No juzga si una prueba tiene sentido: eso lo hace la persona que revisa el PR.
- No publica ni hace commit. Lo aprobado entra al repo por PR.

## Casos de uso

- **Cubrir lo heredado sin pruebas** (cerrado hasta el CDC de la fase 5: con modelo no se corre):
  `npm run autocobertura -- src/features/auth/services/destino.ts`.
- **Juzgar una prueba escrita a mano o por otro agente** con el mismo juez: `--prueba <archivo>`.
- **Primer departamento con agente de código del trío**: el patrón para darle shell acotada a otro departamento.

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18` (`engines`), con type stripping y `--experimental-test-coverage`.
- **Dependencias del sistema**: `zod`; `tools/trio` construido (lo hace `build`).
- **CPU, GPU y memoria**: no medido. Dos procesos de Node por corrida, uno a la vez.
- **Servicios externos**: OpenRouter, solo con el generador de modelo. Con `--prueba`, ninguno.
- **Variables de entorno**: `OPENROUTER_API_KEY`, solo con el generador de modelo. Se confirma presente, nunca se imprime.
- **Almacenamiento**: un temporal de laboratorio (volumen, expediente, gasto y fallos); no queda nada en el repo sin
  `--aprueba`.
- **Salida del perímetro (C4)**: el código fuente del módulo hacia el proveedor del modelo, con el generador de modelo.

## Estado

> **Estado: construido en laboratorio (2026-11-28, PRP-021).** 28 pruebas propias. Primer módulo cubierto:
> `auth/services/destino.ts`, 100 % de líneas y funciones, juzgado con `--prueba`. Sin corrida con modelo todavía, y cerrada:
> el CDC del 2026-11-28 lo firmó con candado (`docs/goals/autocobertura-cdc.md` queda como evidencia).

## Uso

Con `generadorModelo`, lo que escriba el modelo se ejecuta sin encierro en la corrida de cobertura: no se usa hasta el
CDC de la fase 5. Con `generadorFijo` (pruebas ya escritas) sí.

```ts
import { armaTrio, generadorModelo, copiaAprobada, idDeTarea } from '@tu-scope/autocobertura'

const trio = armaTrio({ repo, raiz: laboratorio, generador: generadorModelo({ url, llave, modelo, clase: 'pruebas', costea }) })
await trio.orq.pide('repo', 'autocobertura', { modulos: ['src/features/auth/services/destino.ts'] })
await trio.orq.quietas()
const fila = await trio.orq.lee('repo', idDeTarea('src/features/auth/services/destino.ts'))
await trio.orq.aprueba('repo', fila.task_id, fila.huella, 'el laboratorio') // una persona, sobre la huella exacta
await copiaAprobada(trio, repo, 'repo', fila.task_id)
```

## Pruebas

```bash
npm run prueba:tools -- autocobertura
```
