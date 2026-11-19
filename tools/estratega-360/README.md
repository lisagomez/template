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

- **Runtime**: Node `>=22.18`. El núcleo no importa React, Next, Supabase ni otra herramienta; corre igual en el navegador.
- **CPU y memoria**: una corrida tarda menos de 50 ms (medido el 2026-11-19 en Node 26: ~3 a ~9 ms); determinar una
  estrategia, de 0.3 a 8 s según el caso.
- **Capa semántica** (opcional): `uv` y Python 3.12 con `semantica/requirements.lock` (hashes); DuckDB en un archivo, sin
  Docker. `node semantica/corre.mjs` la construye y la prueba.
- **Servicios externos**: ninguno. Las reglas de cumplimiento entran por un puerto (`reglasDeConocimiento` sobre
  `@tu-scope/conocimiento` en la versión que fije quien lo use).

## Uso

```js
import { simula, validaCaso, lecturaPartes } from '@tu-scope/estratega-360'
import { determina, reglasDeConocimiento } from '@tu-scope/estratega-360/estrategia'

const { caso } = validaCaso(json)               // o { ok: false, problemas }
const sim = simula(caso, { escenario: 'base' })  // finanzas por libro y mes, movimientos de caja, pagos, eventos
const estrategia = determina(caso, reglasDeConocimiento(conocimiento))
```

`npm run prueba` corre las identidades del método, el golden de la fuente, la paridad con el motor del paquete
(`pruebas/paquete-2026-10-28/`), las invariantes de todo caso del laboratorio y el estratega.
