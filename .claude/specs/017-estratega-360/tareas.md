# Tareas 017 — Estratega 360 de marca blanca

> **Estado: aprobadas** por el laboratorio el 2026-11-19 (TAR-2), con la spec ya firmada. Lo marcado `[x]` lo construyó
> el prototipo de laboratorio del goal del 2026-11-19 (entró a `main` en el #327), con su evidencia en
> `docs/goals/estratega-360-reporte.md`. Lo `[ ]` espera una decisión del laboratorio. Todo con
> casos ficticios.
>
> **Enmienda del 2026-11-24 (fase 7, TAR-21 a TAR-32): aprobada** por el laboratorio el mismo día (TAR-22).
>
> **Al día el 2026-12-25.** Lo `[x]` no lo construyó solo el #327: la fase 7 entró por el #354 y el #356, y el catálogo y
> la entrada por libro, por el #353, el #359, el #360 y el #367. Quedan tres abiertas, TAR-12, TAR-16 y TAR-17, y ninguna
> se movió después del 2026-11-25. La suite de la herramienta sigue en verde (72 de 72, `npm run prueba`, 2026-12-25).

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
- [x] **TAR-11 · Rangos de las palancas** por giro, fijados por el laboratorio. El mecanismo ya está (2026-11-20): el
  catálogo `laboratorio/rangos.json`, con los giros dental, software y consultoría y cocinas; cada caso declara su giro
  y la estrategia dice qué rangos siguen con el supuesto del motor. La 0.1.1, firmada por el laboratorio el 2026-11-24
  (#353), fija la política de los multiplicadores de la cap table (efectivo de 1 a 4, tiempo fijo en 2), con su fuente.
  La 0.2.0 trae las referencias de TAR-30 (#359). La 0.3.0 (#367), firmada por el laboratorio el 2026-11-25, fija los
  rangos de mercado que tienen fuente: el fee por servicio (el contable por empresa, el de marketing), el honorario de los
  especialistas dentales, las regalías, el rev share, la comisión de origen y la participación virtual. Las fuentes y
  el antes y el después están en `docs/goals/estratega-360-rangos-fuentes.md`. Lo que no tiene fuente sigue con el
  supuesto del motor y la estrategia lo dice (decisión del 2026-11-22). El dato mexicano de los especialistas lo traen
  las primeras entrevistas.
  > **2026-12-25**: la 0.3.0 sigue siendo la vigente (`laboratorio/rangos.json`). El goal `growth-nova` la lee tal cual
  > y no la toca (`tools/growth-nova/src/laboratorio/mundo.ts`); un giro que no está en el catálogo sale como «supuesto
  > del motor». Nada de eso reabre esta tarea.
- [ ] **TAR-12 · Sembrar las reglas que faltan** (LISR 140, LISR 94, LFT 117 y 127, LIVA 15 fr. XIV, NIF D-1, NIF B-2, LMV 13, LFPIORPI 25 %, RESICO): las siembra el laboratorio, con su firma.

## Fase 4 — Capa semántica

- [x] **TAR-13 · dbt + MetricFlow por caso** con las pruebas del método y la paridad SQL = motor.

## Fase 5 — Pantallas, capa y producto

- [x] **TAR-14 · Pantallas del laboratorio** sobre los tres casos.
- [x] **TAR-15 · Enchufe, composición y manifiesto** validados por la capa.
- [ ] **TAR-16 · CDC del cerebro de lenguaje** (clase de routing y prompt), si el laboratorio decide cablearlo.
  > **2026-12-25**: sin firmar y sin cablear. De las tres propuestas, la CDC-3 (la entrevista) ya no espera aquí: la
  > absorbió como plantilla sin modelo el goal `growth-nova`, y cablearla con modelo es un CDC suyo. La CDC-1 y la CDC-2
  > (la clase `agente-estratega` y el redactor de razones) siguen siendo de esta tarea.
- [ ] **TAR-17 · Memoria del inquilino real** para el plan de vida (hoy, estado en la página del laboratorio).
  > **2026-12-25, sigue abierta.** El goal `growth-nova` (2026-11-29) pregunta el plan de vida en su entrevista y lo
  > guarda en el expediente del inquilino (campo `plan.objetivos`), del que deriva el caso
  > (`tools/growth-nova/src/terminos/caso.ts`). Eso no cierra RF-3: el expediente es por inquilino, no una memoria por
  > parte con la clave `plan-de-vida`. La página del laboratorio cumple RF-4 a su manera, porque de las demás partes solo
  > muestra la cobertura (`src/features/estratega-360/components/vista-entrevista.tsx`), pero sin una autorización
  > registrada que la abra.

## Fase 6 — Cierre

- [x] **TAR-18 · Revisión contable independiente** sin discrepancias abiertas.
- [x] **TAR-19 · PR**: #327 (el prototipo) y #329 (spec firmada y la A de Adquisición), mergeados el 2026-11-19 a
  pedido del laboratorio.
- [x] **TAR-20 · Guardas de RNF-4 y RNF-7** (2026-11-20). RNF-4 en `pruebas/nucleo.ts`: lo que carga un consumidor,
  el JS y los tipos, solo depende de `zod`. RNF-7 en `pruebas/estrategia.ts`, en CPU del hilo, después de acelerar la
  búsqueda sin cambiar una cifra (el laboratorio eligió acelerar antes que mover el tope): Ceiba bajó de 8.0 a 4.0 s
  contra el tope de 10 s.

## Fase 7 — Escenarios y elección (enmienda del 2026-11-24)

- [x] **TAR-21 · Enmienda de la spec aprobada** por el laboratorio el 2026-11-24 (RF-44 a RF-69, RNF-8 a RNF-10), con
  sus dos dudas resueltas.
- [x] **TAR-22 · Plan y tareas de la enmienda aprobados** por el laboratorio el 2026-11-24.
- [x] **TAR-23 · Golden de la tabla del 2026-11-23**: partes en banda por escenario con la propuesta de cada caso
  (Ceiba 10/9/9, taller 5/3/3, red dental 3/6/2), como prueba y antes de tocar el motor. Hecho el 2026-11-24 en
  `pruebas/escenarios.ts`, commiteado antes del primer cambio al motor. El 2026-11-25 la red dental pasó a 2/7/2: una
  parte sin mes de entrada propio entra ahora cuando abre su libro (ver el plan).
- [x] **TAR-24 · Choques y tramos por mes en el motor** (RF-45 a RF-47): esquema con topes, `hasta` de la parte y el
  multiplicador `cac`. Un escenario sin choques da lo mismo que hoy (TAR-23 y RNF-5), y RNF-1 sigue en pie. Hecho: cinco
  tipos, invariantes del motor sobre cada uno y sobre todos juntos, y el efecto de cada uno medido el mes en que entra.
- [x] **TAR-25 · Evaluación en todos los escenarios y las dos pérdidas** (RF-44, RF-48, RF-49), con RNF-8 medido en
  Ceiba.
- [x] **TAR-26 · Elección** (RF-50 a RF-58): pesos, tope, sin tope, dominancia, sin recomendación, empates, pesos
  normalizados, peso cero y el registro con cita, probados sobre tablas sembradas.
- [x] **TAR-27 · Cadena** (RF-59 a RF-67): lo que gana cada eslabón en otra parte, piso y techo, cadena no viable,
  marca bajo el piso, su levantamiento y el piso desconocido. Con contraprueba sembrada: una opción bajo el piso de un
  eslabón fuera de la mesa nunca sale recomendada.
- [x] **TAR-28 · Búsqueda en todos los escenarios** (RF-68, RF-69), con el presupuesto en corridas fijado midiendo
  Ceiba; RNF-9, y RNF-10 con un corte forzado dos veces.
- [x] **TAR-29 · Choque plantado en el taller**: el estudio de interiorismo que origina los proyectos residenciales se
  va en 2027-05, ocho meses después del corte. La opción recomendada no es la que solo mira el base, y la estrategia
  dice por qué; contraprueba sin el choque. Hecho: con pesos 40/20/20/20 la recomendada pasa a «la que mejor aguanta el
  peor escenario» (0.442 contra 0.462) y sin el choque vuelve a la de hoy. El margen es delgado, y la razón no es que la
  otra aguante mejor la salida del estudio (ahí pierde 0.709 contra 0.639): la salida le quita a la de hoy su ventaja en
  ese escenario. La explicación lo dice así.
- [x] **TAR-30 · Referencias de mercado de lo que gana un eslabón en otra parte**, por giro y tipo de eslabón: el
  esquema del catálogo las admite; los números con su fuente, y la firma de la versión nueva, son del laboratorio. El
  laboratorio decidió el 2026-11-24 que van por hora de aporte, con el capital que todavía no se invierte a la tasa de
  CETES. El catálogo 0.2.0
  trae las del giro dental (IMCO y Banxico), y los aliados transversales y verticales quedan sin referencia. Las fuentes
  están en `docs/goals/estratega-360-referencias-fuentes.md`. La 0.2.0 la firmó el laboratorio el 2026-11-24 y entró a
  `main` por el #359.
- [x] **TAR-31 · Vista de escenarios** en la página del laboratorio (opciones, dos pérdidas, peor escenario y marcas),
  probada con Playwright. Hecho: se calcula en el navegador (un worker); `scripts/estratega-360/capturas.mjs --solo-escenarios`.
- [x] **TAR-32 · Validate completo** en el worktree, después del commit, y PR: #354 (spec, plan y tareas) y #356 (la fase
  7), los dos con el validate en verde (39 de 39 gates activos) y mergeados el 2026-11-24 a pedido del laboratorio. El CI
  de GitHub no corrió: la cuenta tenía la facturación detenida.
