# Tareas 037 — Growth NOVA de marca blanca, agent first

> Una casilla marcada apunta a un artefacto que **existe y se verificó**. Spec retroactiva: lo cerrado se cerró en el
> goal del 2026-11-29 (rama `growth/nova-marca-blanca`, en `main` por el #388), y cada lazo citado está en verde en
> `docs/goals/growth-nova-grafo.json` y en la suite de la herramienta, 242/242 el 2026-12-25. Lo abierto es lo que la
> spec deja como duda o como «Fuera de alcance» con condición.

## Cerradas

- [x] **TAR-1 · Mapa de piezas.** Hecho cuando: cada pieza tiene su fila (aporte, formato, hueco, cómo entra) y una
      prueba vigila que se importa y no se copia. → `docs/goals/growth-nova-mapa.md`; lazo L1 en `pruebas/estructura.ts`.
- [x] **TAR-2 · Marca blanca por inquilino.** Hecho cuando: el inquilino sale del token, uno sin registrar es error y la
      prueba cruzada entre Turno 25 y la Agencia Lumbre no ve nada ajeno. → lazo L14 (`pruebas/lazos-b.ts`). (RF-1 a RF-4)
- [x] **TAR-3 · Pyme sintética con la verdad sellada.** Hecho cuando: misma semilla, mismos datos, y el código bajo
      prueba que lea la verdad pone la prueba en rojo. → lazo L2; `src/sinteticos/verdad.ts`.
- [x] **TAR-4 · Inventario con procedencia.** Hecho cuando: toda fuente lleva ruta y huella y lo ausente se dice. →
      lazo L3; en Turno 25, ingresos ausentes (reporte, «Turno 25»). (RF-5, RF-7)
- [x] **TAR-5 · Expediente único.** Hecho cuando: el barrido de las entradas de cada pieza contra el expediente no
      encuentra un dato pedido dos veces. → lazo L18. (RF-6, RF-8)
- [x] **TAR-6 · Entrevista de descubrimiento por A2A.** Hecho cuando: una tarea pasa por la espera de entrada con una
      pregunta por hueco hasta cerrar, y la de Turno 25 queda abierta. → lazos L19 y L20; `entrevista.json` (22 turnos
      en una tarea de la pyme; Turno 25 en su primera pregunta, con 22 campos pendientes). (RF-9 a RF-20)
- [x] **TAR-7 · Casos de uso vivos.** Hecho cuando: cada caso cita una respuesta o un segmento con huella, una
      respuesta con dolor nuevo los mueve y una sin dolor no. → lazo L21; `entrevista.json`. (RF-21 a RF-25)
- [x] **TAR-8 · Hechos con procedencia.** Hecho cuando: un hecho sin fuente o con huella falsa pone la suite en rojo. →
      lazo L4; `productos.json` (38 hechos de la pyme, 7 de Turno 25). (RF-26, RF-27)
- [x] **TAR-9 · Kernel bayesiano determinista.** Hecho cuando: misma semilla, mismo posterior, y con datos
      insuficientes «no medido». → lazo L5; `pruebas/bayes.ts`. (RF-28 a RF-32)
- [x] **TAR-10 · Calibración contra la verdad plantada.** Hecho cuando: la cobertura del 90 % cae en su banda, la
      asignación converge al canal plantado y el regret baja. → lazo L6; `calibracion.json` (1,000 réplicas, diez
      parámetros entre 88.2 % y 91.6 %; 194 de 200 réplicas convergen).
- [x] **TAR-11 · Finanzas al centavo.** Hecho cuando: cada derivación se re-ejecuta y cierra al centavo, y el costo de
      agentes sale de la contabilidad con `null` ≠ 0. → lazo L7; `productos.json` (`fallosFinanzas` vacío). (RF-33 a RF-35)
- [x] **TAR-12 · Diagnóstico NOVA.** Hecho cuando: N, O, V y A traen un hecho citado o el hueco con su pregunta. →
      lazo L8; `productos.json` (`diagnostico`). (RF-36, RF-37)
- [x] **TAR-13 · Estrategia restringida.** Hecho cuando: con el redactor apagado salen las mismas cifras y decisiones,
      todo número está en los hechos y toda causa es hipótesis. → lazos L9 y L10; `estrategias.json`. (RF-38 a RF-43, RF-71)
- [x] **TAR-14 · El caso del Estratega desde el expediente.** Hecho cuando: el caso derivado pasa la validación del
      Estratega y lo que no viene del expediente va como supuesto con su origen. → lazo L22; `productos.json`. (RF-44, RF-45)
- [x] **TAR-15 · Escenarios del pre-mortem.** Hecho cuando: cada choque cita su respuesta con huella y un peso que no
      se dio queda ausente. → lazo L23; `eleccion.json` (`escenarios`). (RF-46 a RF-49)
- [x] **TAR-16 · Elección en la misma tarea.** Hecho cuando: la tarea espera con dos o tres opciones hasta la cita de
      quien decide, la falla plantada cambia la recomendación y, sin el choque, vuelve la del base. → lazos L25 y L26;
      `eleccion.json` («robusta» con el choque, «hoy» sin él). (RF-50 a RF-54)
- [x] **TAR-17 · El Estratega como pieza.** Hecho cuando: la suite no toca `tools/estratega-360`, y un cambio sembrado
      ahí la pone en rojo. → lazo L24.
- [x] **TAR-18 · Supervisor independiente.** Hecho cuando: diez casos-trampa o más, todos rechazados por la regla
      esperada, y las dos estrategias limpias aprobadas. → lazo L11; `supervisor.json` (13 de 13); CDC de las siete
      reglas firmado el 2026-11-29. (RF-55 a RF-57)
- [x] **TAR-19 · Operación y ratio.** Hecho cuando: un ciclo completo en dry-run da un ratio de 0.95 o más, calculado
      por script, y cada paso humano lo exige una regla. → lazo L13; `operacion.json` (0.971 en la pyme, 0.962 en
      Turno 25, sin defectos). (RF-58, RF-59, RF-64 a RF-66, RF-72)
- [x] **TAR-20 · Cola HIL.** Hecho cuando: lo irreversible espera con su huella, una aprobación de prueba pasa en la
      pyme y una huella ajena se rechaza. → lazo L12; `hil.json` (Turno 25 con tres pendientes y nada ejecutado).
      (RF-60 a RF-63)
- [x] **TAR-21 · Contrato y agente A2A.** Hecho cuando: la Agent Card y la ayuda salen del contrato, y el CLI tiene lo
      que anuncia. → lazo L15; `contrato.json`. (RF-67 a RF-70)
- [x] **TAR-22 · Producto.** Hecho cuando: la fila del índice, el manifiesto y el asiento del inventario existen y sus
      verificadores pasan. → lazo L16; `productos/growth-nova.json`; `TPL-growth-nova` en `inventario/activos.json`.
- [x] **TAR-23 · Firmas del laboratorio.** Hecho cuando: AISIA, C3 y CDC están firmados por el laboratorio y ninguna
      entrada dice «pendiente». → lazo L17; `.claude/gobernanza/AISIA-growth-nova.md` y la entrada del 2026-11-29 de
      `.claude/gobernanza/BITACORA-CDC.md`.
- [x] **TAR-24 · Gate completo.** Hecho cuando: `npm run validate` en verde tras el commit. → 43 pasaron y 0 rojos
      sobre `132f9350` (CDC del 2026-11-29); la suite, 242/242 el 2026-12-25 en este worktree.

## Abiertas

- [ ] **TAR-25 · Aprobar esta spec.** Hecho cuando: el laboratorio la aprueba y la cabecera dice «aprobada» con su fecha.
- [ ] **TAR-26 · La cabecera del goal al día.** Hecho cuando: `docs/goals/growth-nova.md` nombra esta spec en su línea
      «Spec» y deja de decir «sin lanzar todavía»; `npm run verifica:specs` lo comprueba.
- [ ] **TAR-27 · Contestar la entrevista de Turno 25.** Hecho cuando: el laboratorio contesta sus 22 campos (entre ellos
      ingresos, pesos y tope de caja) y la estrategia de la casa deja de tener huecos que él puede cerrar.
- [ ] **TAR-28 · Las capturas Playwright.** Hecho cuando: las capturas del punto 15 de la definición de hecho están en
      una ruta que existe, o el reporte dice dónde están.
- [ ] **TAR-29 · Contrato del producto con `/new-app`.** Hecho cuando: `productos/growth-nova.json` tiene su ruta de
      contrato (hoy `null`), con negocio, precio y dónde vive el expediente.
- [ ] **TAR-30 · Revisión de la AISIA del goal para un cliente real o para salir de loopback.** Hecho cuando: la firma
      el laboratorio, con IdP real, tareas persistidas, el alta en el registro de la plataforma y la cita literal de
      los clientes del cliente ante la agencia decidida. Depende de que la spec 017 acepte casos reales.
- [ ] **TAR-31 · Cablear el redactor de preguntas con modelo.** Hecho cuando: su CDC está firmado, con la clase de
      routing `redaccion-entrevista` pineada, y absorbe la CDC-3 del Estratega. Solo si el laboratorio lo decide.
- [ ] **TAR-32 · Cablear el narrador de la estrategia con modelo.** Hecho cuando: su CDC está firmado, con la clase
      `narracion-estrategia` pineada, y RF-38 a RF-41 siguen en verde con el modelo encendido.
- [ ] **TAR-33 · Cruzar promesas con reglas.** Hecho cuando: el caso COD-02 de la pyme sale marcado, en el supervisor o
      en la letra O, con su contraprueba; o el laboratorio lo saca del alcance.
- [ ] **TAR-34 · El alta del cliente por A2A.** Hecho cuando: el laboratorio decide si sigue siendo requisito y, si sí,
      la agencia da de alta a su cliente sin tocar archivos, con su prueba de aislamiento.
- [ ] **TAR-35 · Decaimiento en el kernel.** Hecho cuando: la meta y el reparto usan ventana o decaimiento (Russo et
      al., §6.3) y la calibración se repite; o el laboratorio lo descarta (reporte, riesgo 7).
