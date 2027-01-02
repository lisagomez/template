# @tu-scope/estratega-360

Un estratega de sociedades de marca blanca: entiende cómo gana y cómo cobra un negocio, mide cada cifra en tres relojes
(producción, devengo y caja) y propone términos equilibrados entre socios, aliados, dueños de unidad, especialistas y la
holding, con su razón en una frase. Un caso es configuración (JSON validado), no código.

## Qué hace y qué no

| Hace | No hace |
|---|---|
| **Simula cualquier caso** mes a mes por libro contable: líneas de ingreso con embudo y cohortes, cobranza por pagador con su curva y su castigo, anticipos, inventario, partes, intercompañía, impuestos, dividendos con reserva legal, deuda puente y balance cuadrado | Tener código de un caso: los casos viven en `laboratorio/casos/*.json` |
| **El método de los tres relojes** (`METODO.md`): IC a tarifa contratada, cash inflow/outflow por actividad y vista, puentes, consolidación sin intercompañía, FCL y COC | Calcular impuestos definitivos: el modelo fiscal es simplificado y lo dictamina el contador |
| **Determina la estrategia de un caso** (`./estrategia`): modalidades, relojes, estructura, palancas que no empeoran a nadie, lo que los términos no resuelven y la lista de cumplimiento contra reglas citadas | Usar un modelo de lenguaje para decidir: un cerebro inyectado solo redacta, y si pone una cifra que el motor no dio se descarta |
| **Semillas de la capa semántica** (`./semantica`) para dbt + MetricFlow | Mover precios al cliente final ni firmar nada |

## Casos de uso

- **Una mesa de socios** que va a formalizar, sumar un aliado o levantar capital: ¿quién aporta qué y qué le toca?
- **Una red con unidades** (franquicia, clínicas): regalía sobre lo cobrado, fondo restringido, cuota inicial diferida y la
  consolidación de la red.
- **Un negocio por proyecto** con anticipos e inventario: el capital de trabajo que pide y el puente que necesita.

Los tres casos del laboratorio (Ceiba 360, una red dental sintética y un taller de cocinas) son ficticios.

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18` (`engines`). El núcleo no importa React, Next, Supabase ni otra herramienta, y corre igual
  en el navegador.
- **Dependencias del sistema**: ninguna para el núcleo. La capa semántica (opcional) pide `uv` y Python 3.12 (dbt Core
  1.12.5, dbt-duckdb 1.11.1, dbt-metricflow 0.15.0, por `semantica/requirements.lock` con hashes); DuckDB en un archivo,
  sin Docker.
- **CPU, GPU y memoria**: sin GPU. Una corrida tarda menos de 50 ms (medido el 2026-11-19 en Node 26: ~3 a ~9 ms por
  caso); determinar una estrategia, de 0.3 a 8 s según el caso; la capa semántica completa, ~31 s con el entorno ya
  creado. Memoria no medida aparte.
- **Servicios externos**: ninguno. Las reglas de cumplimiento entran por un puerto (`reglasDeConocimiento` sobre
  `@tu-scope/conocimiento`, en la versión que fije quien lo use) y el cerebro de lenguaje, si se cablea, se inyecta
  (`Redactor`); hoy no hay ninguno cableado.
- **Variables de entorno**: el núcleo no lee ninguna. `semantica/corre.mjs` y `laboratorio/foto-catalogo.mjs` aceptan
  `E360_DUCKDB` (ruta del almacén) y `E360_DBT_VENV` (entorno de dbt); ninguna es un secreto.
- **Almacenamiento**: ninguno en el núcleo: un caso entra como JSON y la corrida sale en memoria. La capa semántica
  escribe sus semillas en `semantica/semillas/` (ignoradas por git salvo sus huellas) y el almacén DuckDB en
  `~/.cache/estratega-360-semantica/`.
- **Salida del perímetro (C4)**: nada sale. El núcleo no hace red; el plan de vida de una parte no sale de su caso. Si se
  cablea el cerebro de lenguaje, recibe solo la plantilla de una razón y las cifras que el motor ya calculó, y esa
  decisión es un CDC (`docs/goals/estratega-360-propuestas-cdc.md`). MetricFlow intenta consultar pypi.org al
  arrancar: `corre.mjs` lo corta.

## Uso

```js
import { simula, validaCaso, lecturaPartes } from '@tu-scope/estratega-360'
import { determina, reglasDeConocimiento } from '@tu-scope/estratega-360/estrategia'

const { caso } = validaCaso(json)               // o { ok: false, problemas }
const sim = simula(caso, { escenario: 'base' })  // finanzas por libro y mes, movimientos de caja, pagos, eventos
const rapida = simula(caso, { movimientos: false }) // lo mismo sin el libro de movimientos: para correrlo cientos de veces
const estrategia = determina(caso, reglasDeConocimiento(conocimiento), catalogoDeRangos)
```

### Rangos de las palancas

La búsqueda solo mueve cada palanca dentro de un rango, y ese rango sale de `laboratorio/rangos.json` (`validaCatalogoRangos`).
Es un catálogo versionado que firma el laboratorio:

- `giros`: lo que es mercado, por giro (regalías, honorarios, rev share, comisiones). Cada caso declara su `giro`.
- `politica`: lo que es política del laboratorio y vale para todos los giros (multiplicadores de la cap table,
  participación virtual).
- Cada rango lleva `min`, `max`, `fuente` y `fecha`. Con `escala: "relativa"` va en veces el valor vigente del caso.
- Un caso puede estrechar un rango con su `motivo` (`rangos` en el caso), nunca ensancharlo: si lo intenta, no se
  aplica y la estrategia lo avisa.
- Lo que el catálogo no fija usa el supuesto del motor (`RANGOS_MOTOR`). La estrategia lo dice en `rangos` y en cada
  palanca propuesta, y la página del laboratorio lo muestra: un supuesto no se presenta como mercado.
- Si el catálogo fija algún rango, tiene que ir firmado (`firma`), o `pruebas/rangos.ts` se pone en rojo.

`npm run prueba` corre las identidades del método, el golden de la fuente, la paridad con el motor del paquete
(`pruebas/paquete-2026-10-28/`), las invariantes de todo caso del laboratorio, el estratega con el tope de 10 s por
estrategia (RNF-7, en CPU del hilo), los rangos de las palancas (`pruebas/rangos.ts`), la copia del caso idéntica a la de JSON
(`pruebas/clona.ts`) y la guarda del núcleo
(`pruebas/nucleo.ts`: desde cada entrada de `exports`, el JS y los tipos solo llegan a `zod`).
