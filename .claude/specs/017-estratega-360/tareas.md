# Tareas 017 — Estratega 360 de marca blanca

> **Estado: aprobadas** por el laboratorio el 2026-11-19 (TAR-2), con la spec ya firmada. Lo marcado `[x]` lo construyó
> el prototipo de laboratorio del goal del 2026-11-19 (entró a `main` en el #327), con su evidencia en
> `docs/goals/estratega-360-reporte.md`. Lo `[ ]` sigue abierto: una parte espera una decisión del laboratorio y otra,
> trabajo (TAR-20). Todo con casos ficticios.

## Fase 0 — Spec, plan y tareas

- [x] **TAR-1 · Spec firmada** por el laboratorio el 2026-11-19 (y NOVA resuelta: la A es de Adquisición).
- [x] **TAR-2 · Plan y tareas aprobados** por el laboratorio el 2026-11-19, ya con la spec firmada.

## Fase 1 — Método y núcleo

- [x] **TAR-3 · Contrato del método** con identidades probadas en 500 casos sembrados y el golden de la fuente.
- [x] **TAR-4 · Motor de marca blanca** por libro, con la caja en centavos y el balance verificado cada mes.
- [x] **TAR-5 · Paridad con el motor 0.1.0** en las seis corridas del paquete.

## Fase 2 — Casos

- [x] **TAR-6 · Ceiba** como datos (`laboratorio/casos/ceiba.json`).
- [x] **TAR-7 · Red dental sintética** con Zapopan oct-2026 registrado: el motor reproduce la fuente al peso.
- [x] **TAR-8 · Tercer caso** (taller de cocinas) dado de alta sin tocar `src/`.

## Fase 3 — Estratega y cumplimiento

- [x] **TAR-9 · Diagnóstico, palancas, límites y cumplimiento** con reglas citadas de `tools/conocimiento` (0.2.0 al construirlo; 0.3.0 al traer `main`, con las mismas reglas).
- [x] **TAR-10 · La misma estrategia sin modelo de lenguaje**, con el guardián de cifras probado.
- [ ] **TAR-11 · Rangos de mercado de las palancas** por giro, fijados por el laboratorio.
- [ ] **TAR-12 · Sembrar las reglas que faltan** (LISR 140, LISR 94, LFT 117 y 127, LIVA 15 fr. XIV, NIF D-1, NIF B-2, LMV 13, LFPIORPI 25 %, RESICO): las siembra el laboratorio, con su firma.

## Fase 4 — Capa semántica

- [x] **TAR-13 · dbt + MetricFlow por caso** con las pruebas del método y la paridad SQL = motor.

## Fase 5 — Pantallas, capa y producto

- [x] **TAR-14 · Pantallas del laboratorio** sobre los tres casos.
- [x] **TAR-15 · Enchufe, composición y manifiesto** validados por la capa.
- [ ] **TAR-16 · CDC del cerebro de lenguaje** (clase de routing y prompt), si el laboratorio decide cablearlo.
- [ ] **TAR-17 · Memoria del inquilino real** para el plan de vida (hoy, estado en la página del laboratorio).

## Fase 6 — Cierre

- [x] **TAR-18 · Revisión contable independiente** sin discrepancias abiertas.
- [x] **TAR-19 · PR**: #327 (el prototipo) y #329 (spec firmada y la A de Adquisición), mergeados el 2026-11-19 a
  pedido del laboratorio.
- [ ] **TAR-20 · Guardas de RNF-4 y RNF-7**. La de RNF-4 ya está (`pruebas/nucleo.ts`, 2026-11-20): lo que carga un
  consumidor, el JS y los tipos, solo depende de `zod`. Falta la del tiempo de la estrategia: Ceiba tarda 7.6 s contra
  el tope de 10 s, así que antes de guardarla o se acelera la búsqueda o el laboratorio ajusta el tope.
