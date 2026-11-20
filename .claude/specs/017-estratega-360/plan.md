# Plan 017 — Estratega 360 de marca blanca

> **Estado: aprobado** por el laboratorio el 2026-11-19 (TAR-2), después de firmar la spec y con los requisitos no
> funcionales ya ligados a lo que los prueba. Describe lo que construyó el prototipo de laboratorio del goal
> `docs/goals/estratega-360.md` (2026-11-19), que el laboratorio adopta como plan definitivo.
>
> Diagnóstico de forma: **GRAFO** (`docs/goals/estratega-360-grafo.json`): los tres casos se calibran en paralelo
> sobre el mismo núcleo y convergen en el estratega y la capa semántica, y un revisor contable aparte re-deriva los
> golden. El plan por fases salió de `grafo2plan.py`.

## Módulos y requisitos que cubren

| Módulo | Dónde | RF |
|---|---|---|
| Contrato del método (tres relojes, puentes, consolidación) | `tools/estratega-360/src/metodo/` | RF-28 a RF-31, RF-37 |
| Caso como configuración y su validación | `tools/estratega-360/src/caso.ts`, `laboratorio/casos/*.json` | RF-25, RF-26 |
| Motor por libro: líneas, cobranza por pagador, anticipos, inventario, partes, intercompañía, meses registrados, caja en centavos, balance | `tools/estratega-360/src/motor/` | RF-5, RF-6, RF-8, RF-9, RF-11, RF-14 a RF-16, RF-29, RF-32 a RF-36 |
| Lectura por parte e indicadores | `tools/estratega-360/src/terminos/lectura.ts` | RF-2, RF-6, RF-9, RF-15 |
| Rangos de las palancas: catálogo por giro y política, lo que estrecha el caso y supuestos del motor | `tools/estratega-360/src/rangos.ts`, `laboratorio/rangos.json` | RF-7, RF-39 |
| Estratega: diagnóstico, palancas, límites, cumplimiento, redacción inyectada | `tools/estratega-360/src/estrategia/` | RF-7, RF-12, RF-13, RF-17 a RF-19, RF-38 a RF-43 |
| Capa semántica (dbt + MetricFlow sobre DuckDB) | `tools/estratega-360/semantica/` | RF-20, RF-21, RF-30, RF-31, RNF-2, RNF-3 |
| Pantallas del laboratorio | `src/features/estratega-360/`, `src/app/(main)/laboratorio-estratega-360/` | RF-1 a RF-4, RF-10, RF-20 a RF-22, RF-27 |
| Capa: enchufe, composición y manifiesto | `src/features/estratega-360/enchufe.json`, `productos/composiciones/estratega-360.json`, `productos/estratega-360.json` | RF-23, RF-24, RF-27 |

## Requisitos no funcionales y qué los prueba

| RNF | Qué lo prueba | Estado |
|---|---|---|
| RNF-1 · corrida < 50 ms | `pruebas/invariantes.ts`: la más rápida de 15 corridas por caso | Probado |
| RNF-2 · métricas en la capa semántica | `semantica/corre.mjs`: `mf validate-configs` contra el almacén | Probado |
| RNF-3 · paridad SQL = motor | `semantica/tests/assert_paridad_equilibrio.sql` y `assert_paridad_cap_table.sql` | Probado |
| RNF-4 · núcleo sin dependencias del template | `pruebas/nucleo.ts`: el grafo de `dist/` desde cada entrada de `exports`, el JS y los `.d.ts`, solo llega a `zod`; con siembras y contraprueba | Probado (2026-11-20) |
| RNF-5 · paridad con el 0.1.0 | `pruebas/paridad-ceiba.ts`: las seis corridas del paquete | Probado |
| RNF-6 · caja = suma de movimientos | `pruebas/invariantes.ts` (`saldoConcilia` = 0) y `semantica/tests/assert_saldo_caja.sql` | Probado |
| RNF-7 · estrategia determinista y < 10 s | `pruebas/estrategia.ts`: el determinismo, y el tiempo en CPU del hilo que determina (la carga de la máquina no lo infla). Medido el 2026-11-20 en Node 26: Ceiba 4.0 s (8.0 s antes de acelerar la búsqueda), red dental 4.0 s, taller 0.3 s | Probado (2026-11-20) |

## Decisiones técnicas (aprobadas con el plan el 2026-11-19)

- **El motor se reescribió en TypeScript** en vez de portar `motor.js`: la marca blanca exige libros contables,
  pagadores, anticipos e intercompañía que el 0.1.0 no tenía. La paridad con el 0.1.0 la garantiza una prueba que corre
  los dos (RNF-5).
- **La caja se lleva en centavos enteros** y es la suma de sus movimientos: por eso el saldo concilia con tolerancia
  cero y las filas difieren del 0.1.0 en menos de un peso.
- **El estratega es una búsqueda determinista sobre el motor**, no un modelo de lenguaje: cada palanca es una corrida
  completa, y la regla «nadie paga la mejora de otro» (RF-39) es una restricción dura de la búsqueda.
- **Los rangos de las palancas son datos, no código** (decisión del laboratorio del 2026-11-20): un catálogo versionado
  que firma el laboratorio, que el núcleo recibe inyectado como las reglas. La búsqueda se mueve dentro del rango
  resuelto (caso, giro, política o motor) y la estrategia dice de dónde salió cada uno.
- **La capa semántica usa DuckDB** en un archivo (sin Docker), con el lock con hashes y el venv en
  `~/.cache/estratega-360-semantica/`, como `tools/estudio-dashboards`.
- **El cumplimiento lee `tools/conocimiento` por un puerto**; el núcleo no importa otra herramienta.

## Modelo de amenazas (control C3)

| Frontera | Amenaza | Control |
|---|---|---|
| Entrevista → caso | Una parte altera supuestos para subir su porcentaje | Cada supuesto lleva autor y versión; los términos solo cambian con firma (RF-23); el agente solo propone |
| Memoria del inquilino | Un aliado lee el plan de vida de otro | Memoria por inquilino y por parte (RF-3, RF-4); en la capa semántica solo se publica la cobertura |
| Tablero con agente | Una instrucción o una página intenta mover términos | El tablero solo edita la especificación de vista y se valida contra el catálogo (RF-20, RF-21); los términos no son editables por el agente |
| Cerebro de lenguaje (si se cablea) | Inyección que intenta cambiar una cifra o una palanca | El cerebro solo redacta; su texto pasa por el guardián de cifras (RF-41); la clase de routing y su prompt son CDC (C1) |
| Reglas citadas | Una regla editada fuera del registro cambia un veredicto | El conocimiento se fija por versión; nada se siembra desde el estratega |
| Datos de terceros | Datos reales de pacientes o clientes en un caso | Hoy todo es ficticio; un caso real exige AISIA del despacho y gate humano antes de cargarlo |

## Lo que firma el laboratorio, y cuándo

1. Esta spec (o sus cambios). **Firmada el 2026-11-19.**
2. El plan y las tareas, ya con la spec firmada. **Aprobados el 2026-11-19.**
3. El CDC del cerebro de lenguaje (clase de routing `agente-estratega` y su prompt), si se cablea.
4. Los rangos de las palancas por giro y su política, con fuente y fecha por rango, en `laboratorio/rangos.json`.
