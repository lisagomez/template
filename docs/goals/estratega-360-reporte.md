# Estratega 360 de marca blanca — reporte del goal

> Goal: `docs/goals/estratega-360.md` (2026-11-19). Rama `estratega_360` en su worktree; sin push ni PR. Todo con casos
> FICTICIOS. Spec 017 en BORRADOR, sin firmar al cerrar el goal; después entró a `main` (#327) y el laboratorio la firmó el
> 2026-11-19, con NOVA resuelta: la A es de Adquisición. El mismo día aprobó el plan y las tareas (TAR-2).

## Qué existe ahora

- **`tools/estratega-360`**: el método de los tres relojes (`METODO.md`), un motor de marca blanca donde un caso es
  configuración (JSON validado con Zod), un estratega que determina la estrategia de cada caso sin modelo de lenguaje, y
  las semillas de su capa semántica. 22 pruebas (`npm run prueba`).
- **Tres casos** en `tools/estratega-360/laboratorio/casos/`: Grupo Ceiba 360 (el del paquete, ahora datos), una red dental
  sintética sin marca (de las fórmulas; Zapopan oct-2026 registrado) y un taller de cocinas que el núcleo no conocía.
- **Capa semántica** `tools/estratega-360/semantica/`: dbt + MetricFlow sobre DuckDB (lock con hashes), 58 modelos, 19
  modelos semánticos, 97 métricas, 79 pruebas. `node tools/estratega-360/semantica/corre.mjs`.
- **Lienzo** `/laboratorio-estratega-360`: entrevista, tres relojes, propuestas lado a lado, estructura, tablero con agente
  y cumplimiento. Enchufe registrado; producto `estratega-360` (manifiesto y composición); inventario.
- **Spec 017** (`.claude/specs/017-estratega-360/`): 43 RF en EARS, C4 en la spec, C3 en el plan; plan y tareas como
  propuesta sin aprobar.
- **Revisión contable independiente**: `docs/goals/estratega-360-revision-contable.md`.

## Evidencia por punto de la definición de hecho

| # | Qué | Dónde se ve |
|---|---|---|
| 1 | Golden de Zapopan al peso, y la fórmula vieja 125,732 con su delta (41,500 en CxC − 18,000 de anticipo) | `pruebas/golden-dental.ts` (el motor, sobre el caso) y `pruebas/metodo.ts` (el método solo) |
| 2 | Ceiba contra el 28/10: paridad en modo 0.1.0 en las seis corridas; con el método corregido, cada delta | `pruebas/paridad-ceiba.ts` (dos tablas) |
| 3 | Marca blanca: el alta del tercer caso (3fb5a4b) toca 2 archivos de `laboratorio/casos/` y ninguno de `src/` | `git show --stat 3fb5a4b`; grep de nombres de caso en `src/` |
| 4 | Estrategia por caso, distinta, y la misma sin LLM | `pruebas/estrategia.ts` |
| 5 | dbt y MetricFlow en verde por caso, con las pruebas de puente | `semantica/corre.mjs` |
| 6 | Revisor sin discrepancias abiertas: 11 en la primera pasada, 4 en la segunda, **0 en la tercera** (commit 5cae1bb); M4 y P1 aceptadas como simplificaciones declaradas | `docs/goals/estratega-360-revision-contable.md` |
| 7 | Capturas a 1360 px claro y 390 px oscuro, 0 errores de consola, sin desborde; tablero entendido y métrica fuera de catálogo rechazada | `docs/goals/estratega-360-capturas/` y su `recorrido.json` (`scripts/estratega-360/capturas.mjs`) |
| 8 | `validaEnchufe`, `compone`, `verifica:productos`, `verifica:specs`, `inventario:vista` | en la sesión del goal |
| 9 | `npm ci` y `taskset -c 0-3 npm run validate` tras el commit | en la sesión del goal |

## Decisiones (y por qué)

- **Reescribir el motor en TypeScript, no portarlo.** La marca blanca exigía libros contables, pagadores con curva,
  anticipos, inventario e intercompañía que el 0.1.0 no tenía. La paridad con el 0.1.0 la garantiza una prueba que corre
  los dos motores; donde el método corrigió una regla del 0.1.0 (LGSM 19), hay un modo `compat010` solo para medir.
- **Un caso es datos.** El núcleo no nombra ningún caso; lo que un caso necesita y el núcleo no tiene se agrega como
  tipo genérico, nunca como código del caso.
- **La caja en centavos enteros.** El saldo concilia con tolerancia cero; el residuo del redondeo (≤ 0.05 por mes,
  medido) va a resultados en una columna visible y el balance cierra en 0.00.
- **El estratega es búsqueda determinista sobre el motor**, con una restricción dura: nadie que ya estaba fuera de banda
  queda peor (RF-39), con pares compensados (p. ej. regalía de la red + regalía de arranque de la unidad nueva). Lo que
  los términos no resuelven se dice (RF-40) en vez de forzarlo.
- **Sin modelo de lenguaje cableado.** Un redactor inyectado solo reescribe razones y su texto pasa por un guardián de
  cifras. La clase de routing y los prompts quedan como propuesta de CDC (`estratega-360-propuestas-cdc.md`).
- **DuckDB para la capa semántica** (sin Docker), como `tools/estudio-dashboards`; el venv sale del lock con hashes.
- **El tablero valida con `tools/estudio-dashboards`** (`validaDashboard`) contra una foto del catálogo de la capa
  (`laboratorio/foto-catalogo.mjs`); las cifras del laboratorio las calcula el motor con la misma definición.
- **Sin API nueva**: el motor corre en el navegador (< 50 ms) y la página es un componente de servidor.

## Lo que podría estar mal o incompleto

| Riesgo | Estado |
|---|---|
| El tercer caso no es independiente del todo: el esquema del núcleo tiene un tipo de entidad `taller` desde el primer commit, y el autor del núcleo sabía que habría un caso con anticipos e inventario (lo pedía la spec) | **Declarado.** El alta del caso no tocó `src/`, pero el diseño de los tipos genéricos sí lo anticipó |
| Los rangos de las palancas (regalía 4–10 %, honorario 18–40 %, multiplicadores) son supuestos del motor | **Declarado**: TAR-11, los fija el laboratorio por giro |
| La red dental queda con 3 de 9 partes en banda: el HQ con tres unidades no paga el tiempo de sus socios | **Declarado como límite estructural** (RF-40) en la propuesta, no forzado |
| El IVA de la intercompañía queda fuera del flujo del caso dental (la §9 de la fuente lo omite) | **Resuelto como política** `ivaEnFlujo`; el estratega cuantifica el costo y evalúa la propuesta con IVA dentro (sensibilidad) |
| ISR y PTU simplificados (sin pagos provisionales ni deducción de la PTU) | **Declarado** en la spec y en la UI: no son cifras fiscales |
| El fondo de marketing se reconoce como ingreso restringido del principal | **Declarado** en `METODO.md`; su saldo no es distribuible y el motor lo resta de lo repartible |
| El plan de vida vive en el estado de la página, no en la memoria del inquilino (RF-3) | **Pendiente**: TAR-17 |
| La búsqueda de palancas es voraz (una palanca a la vez, más pares compensados): puede no encontrar la mejor combinación | **Declarado**; es determinista y explica cada paso |
| La ronda de Ceiba y las cifras de referencia (salario mínimo, UMA, Banxico) vienen del paquete del 28/10 | **Declarado**: supuestos editables con su fecha |
| El costo de determinar una estrategia (≈8 s en Ceiba) | Medido; la página lo calcula una vez por proceso |
| Las reglas «por sembrar» (LISR 140 y 94, LFT 117/127, LIVA 15 XIV, NIF D-1 y B-2, LMV 13, LFPIORPI 25 %, RESICO) | **Pendiente del laboratorio** (TAR-12); nada se sembró |

| La cobranza neta de 2031 sale entre 90 % y 92 %: el horizonte corta las cohortes de fin de año (nota del revisor) | **Declarado**: es lectura, no error; un tablero debe marcar esas cohortes como abiertas |
| Los identificadores de las partes chocaron con el patrón de los casos-trampa (`\bT\d{1,2}\b`) y tumbaron `verify:gobernanza` en el primer validate | **Resuelto**: `AT1`; ver auto-blindaje abajo |

## Hallazgos para el laboratorio (fuera de este goal)

- **NOVA** (resuelto el 2026-11-19): el paquete decía Nicho, Oferta, Vehículo y **Atención**; el spec de growth-nova
  interpretó **Adquisición**, y el laboratorio decidió **Adquisición**. El motor (`adquisicion`), la capa semántica
  (`gasto_adquisicion`, `canales_adquisicion`) y la spec ya lo dicen; «atención» queda solo para la atención clínica
  (costo de atención) y la de servicio al cliente.
- **MetricFlow consulta pypi.org en cada invocación** (dbt-metricflow 0.15) y `MF_DISABLE_UPDATE_CHECK` no lo apaga: la
  constante `SIN_TELEMETRIA` de `tools/estudio-dashboards` promete algo que no ocurre. `semantica/corre.mjs` lo corta con un
  proxy muerto y un `TMPDIR` propio. Afecta a las capas semánticas de otras herramientas.
- **LGSM 19 en el 0.1.0**: el motor del paquete repartía en abril con pérdidas acumuladas al cierre del año que aprueba la
  asamblea (Ceiba, 2029-04 y 2030-04). El método corregido lo frena; el delta está medido en `paridad-ceiba.ts`.

## Propuestas de CDC (fuera del registro)

`docs/goals/estratega-360-propuestas-cdc.md`: la clase de routing `agente-estratega` (nivel `capaz`), el prompt del
redactor de razones y, si se quiere entrevista conversada, el de la entrevista. Nada está cableado ni escrito en la bitácora.

## Post-mortem al grafo

1. **Fricciones.** Lo más caro fue la intercompañía y los meses registrados: cada corrección de la revisión contable
   cambió un detalle del cierre (cohortes, anticipos, retenciones, IVA). El estado de una cosa vive en dos lados (el motor y
   la capa SQL) y los dos tenían que coincidir.
2. **Hallazgos mapeados al grafo.** El revisor (nodo `revision-contable`, lazo L10) cazó 11 discrepancias en `nucleo` y
   `caso-dental` que las pruebas propias no veían, porque toleraban un peso o miraban otra cosa; la capa dbt (L8) cazó otras
   4 (puente de pago, política en meses reales, LGSM 19, costo registrado) con su archivo de hallazgos que falla cuando un
   hallazgo se corrige y nadie lo quita. Ese archivo es el lazo que más pagó: **se vuelve regla** del dominio.
3. **Reglas nuevas.** Las invariantes ahora exigen balance en 0.00, residuo de redondeo ≤ 0.50, caja nunca negativa,
   cohorte ≤ IC × 1.02, FCO de la red sin intercompañía y que ninguna palanca de ningún tipo mueva un mes real.
4. **Auto-blindaje.** Un id de parte formado por la letra T y un dígito (el despacho contable transversal) es indistinguible, para el verificador de
   gobernanza, de un identificador de caso-trampa de la capa B, y el primer `validate` salió en rojo por eso. Regla para
   todo caso y semilla nuevos: ningún id con la forma `T` + dígitos; se propone anotarla en
   `.claude/rules/aprendizajes-gobernanza.md` (tocar reglas es decisión del laboratorio).
5. **Intocable.** El golden de la fuente como prueba del motor sobre el caso (no sobre cifras escritas a mano), la paridad
   que corre el motor viejo junto al nuevo, y el revisor que no escribió el núcleo.
