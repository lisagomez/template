# Tareas 035 — Crecimiento demostrado: analítica de ingresos con prueba para pymes, por A2A

> Una casilla marcada apunta a un artefacto que **existe y se verificó**. Spec retroactiva: lo cerrado se construyó
> el 2026-10-02 (`8a1067f`) y entró a `main` el 2026-10-14 (#264). La evidencia de las pruebas es la corrida del
> 2026-12-25 al redactar (`node --test pruebas/*.ts` en `tools/crecimiento-demostrado/`, contra el `dist` ya
> construido: 53/53); la del laboratorio, la A2A por HTTP y las capturas es el REPORTE del 2026-10-02. Lo abierto es
> lo que la spec deja en «Fuera de alcance» o en «Dudas abiertas».

## Cerradas

- [x] **TAR-1 · Γ sellado con sus invariantes.** → `src/datos/`, `src/comun/`. Hecho cuando: `pruebas/gamma.ts` (7)
      sella las dos pymes, nombra cada exclusión, atribuye la global por su periodo, deja de verificar un Γ alterado,
      detiene 12/12 sucios por su invariante y trata la inyección como dato. ✔ en la corrida. (RF-1..RF-11)
- [x] **TAR-2 · Especificación versionada por pyme.** → `src/ontologia/especificacion.ts`; SA-01 a SA-10 de las
      sintéticas en `src/sinteticos/pymes.ts`. Hecho cuando: la especificación entra por su esquema y su hash viaja en
      Γ y en el certificado. ✔ (`pruebas/kernel.ts`, «spec ajena»). (RF-12, RF-13)
- [x] **TAR-3 · Motor: plan cerrado, bridge, clientes × frecuencia × ticket y caché.** → `src/motor/`. Hecho cuando:
      `pruebas/motor.ts` (7) da el puente igual a la verdad al centavo, la partición de siete clases en todas las
      transiciones, LMDI exacto, SQL rechazado y caché por hash. ✔ (RF-14..RF-21)
- [x] **TAR-4 · Kernel de 11 reglas y 2 teoremas.** → `src/kernel/`. Hecho cuando: `pruebas/kernel.ts` (9) acepta el
      puente honesto con certificado, re-verifica el certificado y rechaza cada motivo propio. ✔ (RF-22..RF-36)
- [x] **TAR-5 · Inferencia con semilla e interanual por omisión.** → `src/motor/estadistica.ts`. Hecho cuando: la
      permutación es determinista con la semilla (`pruebas/motor.ts`) y la trampa `n_chico` da evidencia insuficiente
      sin p. ✔ (RF-37..RF-39)
- [x] **TAR-6 · Narración restringida.** → `src/narracion/`. Hecho cuando: `pruebas/narracion.ts` (6) lee los
      formatos de México, no adivina la coma europea y bloquea la cifra inventada, el verbo al revés y la causa sin
      hipótesis, también tras vocal acentuada. ✔ (RF-40..RF-45)
- [x] **TAR-7 · Agentes y orquestador.** → `src/agentes/`. Hecho cuando: `pruebas/laboratorio.ts` (4) corre cada
      trampa con su estado, niega el hijo con permisos de más y emite la propuesta solo con `proponer_accion`;
      `pruebas/estructura.ts` impide que un agente importe el kernel o el motor. ✔ (RF-46..RF-55)
- [x] **TAR-8 · Determinismo y verdad separada.** → `src/comun/canonico.ts`, `src/laboratorio/replay.ts`. Hecho
      cuando: `pruebas/replay.ts` da huellas idénticas en dos procesos, `pruebas/comun.ts` rechaza el flotante y
      `pruebas/estructura.ts` prueba que el núcleo no importa la verdad. ✔ (RF-56..RF-58)
- [x] **TAR-9 · Identidades del bridge en Lean.** → `lean/Puente.lean`, `lean/comprueba.sh`. Hecho cuando:
      `bash lean/comprueba.sh` con Lean 4.34.1 sale con 0 (✔ el 2026-12-25) y sin el binario sale con 2. (RF-59, RF-60)
- [x] **TAR-10 · Agente A2A.** → `src/a2a/`, `src/app/api/crecimiento/a2a/`. Hecho cuando: `pruebas/a2a.ts` (4)
      verifica la tarjeta firmada, mapea cada veredicto a su estado y niega lo ajeno con el mismo «no existe» (✔), y
      `e2e/a2a-http.mjs` lo repite por HTTP real (REPORTE, 2026-10-02). (RF-61..RF-66)
- [x] **TAR-11 · Pantallas del dueño y del laboratorio.** → `src/features/crecimiento-demostrado/`. Hecho cuando: las
      capturas de `e2e/capturas.mjs` salen 12/12 en escritorio y celular sin errores de consola (REPORTE, 2026-10-02).
      (RF-67..RF-70)
- [x] **TAR-12 · Adaptador del ERP de solo lectura.** → `src/datos/erp.ts`. Hecho cuando: `pruebas/erp.ts` (3) solo
      admite lectura, da el mismo Γ desde un fixture de `cfd_timbre` que desde los XML y rechaza la fila fuera de
      contrato. ✔ (RF-71, RF-72)
- [x] **TAR-13 · Siembras.** → `pruebas/siembras.ts`. Hecho cuando: las 19 mutaciones del `dist` tumban su batería.
      ✔ 19/19 en la corrida.
- [x] **TAR-14 · Contrato, AISIA y CDC-0 firmados; merge.** Hecho cuando: `BUSINESS_LOGIC.md` firmado como hipótesis
      (`276edbf`), la entrada del CDC-0 en `BITACORA-CDC.md` (`43cb40c`) y el merge del #264 (`8934c16`). ✔
- [x] **TAR-15 · SDK A2A 1.3.0.** Hecho cuando: el peer de `package.json` dice 1.3.0 exacta con su CDC firmado del
      2026-11-20 (`f512b1a`). ✔

## Abiertas

- [ ] **TAR-16 · Aprobar esta spec.** Hecho cuando: la cabecera de `spec.md` dice «aprobada por el laboratorio» con
      fecha, y cada duda abierta tiene respuesta o sigue declarada.
- [ ] **TAR-17 · El goal nombra su spec.** Hecho cuando: `docs/goals/crecimiento-demostrado.md` lleva su línea
      `> **Spec**:` hacia `.claude/specs/035-crecimiento-demostrado/` y `node scripts/verifica-specs.mjs` no marca
      ese goal.
- [ ] **TAR-18 · CDC-1, un LLM real.** Hecho cuando: hay entrada firmada en `BITACORA-CDC.md` con las dos clases de
      routing, la decisión C4 de qué sale al proveedor, la llave y el saldo comprobados enmascarados, y la medición
      (aceptación al primer intento, intentos por respuesta, narraciones bloqueadas y coste, `null` si falta el uso).
- [ ] **TAR-19 · El extractor lee `CfdiRelacionados` e `InformacionGlobal`.** Hecho cuando: `leeCfdi40` los traduce
      en vez de dejarlos en `noLeido`, su skill A2A los devuelve, y aquí se deja de leerlos aparte.
- [ ] **TAR-20 · Una pyme real.** Hecho cuando: su dueño declara ontología y SA, la llave del seudónimo vive en una
      bóveda, se decide la retención de certificados y Γ (contrato §4), y los parámetros de inferencia se calibran.
- [ ] **TAR-21 · La cola `sis_propuesta`.** Hecho cuando: existe la migración 008 del ERP (D-42) y una propuesta
      entra a ella con gate humano.
- [ ] **TAR-22 · Gate de Lean activo.** Hecho cuando: Lean 4.34.1 está donde corre el gate, verificado contra
      `lean/toolchain.sha256`, y `prueba:lean-crecimiento` pasa a activo con su CDC.
- [ ] **TAR-23 · Modelo de amenazas antes de exponer.** Hecho cuando: hay un C3 propio de la pasarela, con la AISIA
      y el gate humano firmados, antes de abrirla a un partner o a internet.
- [ ] **TAR-24 · Documentos al día.** Hecho cuando: los dos README y el comentario de la pasarela dicen
      `@a2a-js/sdk` 1.3.0, y el grafo y el README de la feature reflejan el contrato y la AISIA firmados.
- [ ] **TAR-25 · Decidir las desviaciones del goal.** Hecho cuando: el laboratorio responde las dudas sobre la
      lectura de ventas de `pymes-marketing`, el segundo participante A2A, la correspondencia de Lean, el botón
      «proponer» y la vista de clientes × frecuencia × ticket.
