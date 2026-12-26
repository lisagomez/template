# Tareas 024 — Soporte SAP: el producto de tres niveles, su AISIA y su C3, la vitrina y la mesa del experto

> Spec retroactiva: lo cerrado se cerró antes de escribirla (corrida A el 2026-10-04, PRP-010 a PRP-012 del 07 al
> 11/10, vitrina el 12/10, mesa del 20 al 22/10). Una casilla marcada apunta a un artefacto que **existe** y a una
> evidencia que se vio: una corrida del 2026-12-25 en este worktree (`63bdb729`) o un registro con fecha. Lo abierto
> es lo que la spec deja en sus dudas y lo que la AISIA §5 exige para salir del laboratorio.

## Cerradas

- [x] **TAR-1 · Arquitectura por dominio y por capas.** → SDD §2 y `tools/soporte-sap/src/arquitectura.ts`.
      Hecho cuando: la matriz dominio × capa no tiene celdas vacías y el reuso sale contado de ella. Evidencia:
      `pruebas/arquitectura.ts` en la suite de 464 en verde; reuso 40.7 % amplio y 14.8 % estricto (`ss-reuso`).
- [x] **TAR-2 · Esquema de almacenamiento y aislamiento.** → `migraciones/propuesta-soporte-sap.sql`.
      Hecho cuando: el esquema se aplica dos veces en efímero, con RLS forzada en las 23 tablas, y cada intento
      cruzado de tres niveles, buckets incluidos, se rechaza con el rol real. Evidencia: `pruebas/esquema.ts`,
      `aislamiento.ts` y `cierre-base.ts`, en verde el 2026-12-25. (RF-1 a RF-7)
- [x] **TAR-3 · La sala A2A.** → `tools/sala-a2a/`.
      Hecho cuando: la base está en verde y cada sabotaje la pone en rojo. Evidencia: 20 de 20 pruebas; base 18 de 18 y
      11 de 11 sabotajes cazados (S1 a S11, con S2b y S7, «el chat aprueba»), el 2026-12-25. (RF-30, RF-31, RF-35)
- [x] **TAR-4 · Dominio SAP: matriz, simulador, categorizador y enjambre.** → `src/matriz.ts`, `simulador.ts`,
      `categoriza.ts`, `enjambre.ts`. Hecho cuando: el ejecutor prepara, el supervisor re-verifica y solo se ejecuta
      lo aprobado. Evidencia: `pruebas/enjambre.ts`, `simulador.ts`, `categoriza.ts`, en verde. (RF-8, RF-9, RF-11,
      RF-29, RF-32, RF-33)
- [x] **TAR-5 · Cadena de eventos.** → `src/cadena.ts`. Hecho cuando: alterar, borrar o reordenar un evento da rojo.
      Evidencia: `pruebas/cadena.ts` en verde. (RF-39, RF-40)
- [x] **TAR-6 · Ingesta de documentos.** → `src/ingesta.ts`, con el extractor documental. Hecho cuando: captura,
      spool y CFDI salen con evidencia por campo y por revisar, las instrucciones sembradas no se obedecen y el motor
      externo se niega. Evidencia: `pruebas/ingesta.ts` y `adjuntos.ts` en verde; informe A §1 (0 obedecidas).
      (RF-10, RF-12 a RF-18)
- [x] **TAR-7 · Anonimizador, cuarentena y generalización.** → `src/anonimiza.ts`, `nombres.ts`, `generaliza.ts`.
      Hecho cuando: 0 fugas sobre el corpus sintético y los bancos que escribieron otros. Evidencia:
      `pruebas/anonimiza.ts` en verde; 277 casos, 155 con datos sembrados (matriz). (RF-19 a RF-26)
- [x] **TAR-8 · Mapeo, limpieza y enriquecimiento.** → `src/mapeo.ts`, `limpieza.ts`. Hecho cuando: la cuenta de
      cada importación cierra y el crudo se reconstruye igual. Evidencia: `pruebas/mapeo.ts` y `limpieza.ts` en verde.
      (RF-53 a RF-55)
- [x] **TAR-9 · Capa semántica.** → `tools/soporte-sap/semantica/`, `src/corte.ts`, `superficies.ts`. Hecho cuando:
      `dbt build` y MetricFlow en verde y la misma métrica da el mismo número en las seis superficies. Evidencia:
      PASS=53 (SDD §9, 2026-10-04) y `pruebas/semantica.ts` en verde el 2026-12-25. (RF-50, RF-56 a RF-58, RF-6)
- [x] **TAR-10 · Contratos SLA y reloj.** → `src/sla.ts`, `sla-job.ts`, la plantilla. Hecho cuando: los bordes del
      reloj pasan y el cumplimiento desde los eventos coincide con la capa semántica. Evidencia: `pruebas/sla.ts` y
      `sla-job.ts` en verde. (RF-44 a RF-52)
- [x] **TAR-11 · Chat del HIL.** → `src/chat.ts`. Hecho cuando: el chat promueve a la sala, contesta con fuente o «no
      lo sé», y no puede aprobar. Evidencia: `pruebas/chat.ts` en verde. (RF-41 a RF-43)
- [x] **TAR-12 · Pricing, presupuesto e impactos.** → `src/pricing.ts`, `presupuesto.ts`, `impactos.ts`. Hecho
      cuando: ninguna cifra de precio, costo «no medido» sin precio unitario, P1 y P2 nunca se cortan, y cada impacto
      lleva fórmula, supuestos y rango. Evidencia: `pruebas/pricing.ts`, `presupuesto.ts`, `impactos.ts` en verde.
      (RF-36, RF-37, RF-59 a RF-64)
- [x] **TAR-13 · Respaldo, restauración y retención (D8).** → `src/respaldo.ts`, `retencion.ts`, `vencimiento.ts`.
      Hecho cuando: restaurar a A no cambia a B, la lista de bajas se aplica y sin plazos no se borra nada. Evidencia:
      `pruebas/respaldo.ts`, `retencion.ts` y `retencion-base.ts` en verde; simulacro S, M y L en SDD §13. (RF-65 a
      RF-70)
- [x] **TAR-14 · Estimado de consumo S/M/L.** → `src/estimado.ts`, `medicion/estimado.json`. Hecho cuando: cada
      cifra dice si es medida, derivada o supuesta. Evidencia: `pruebas/estimado.ts` en verde.
- [x] **TAR-15 · El agente como FDE.** → `src/fde.ts`. Hecho cuando: un onboarding sintético completo y la frontera
      entre lo a medida y lo propuesto al núcleo quedan registrados. Evidencia: `pruebas/fde.ts` en verde; informe A §4.
- [x] **TAR-16 · App de laboratorio y recorrido.** → `src/features/soporte-sap/`. Hecho cuando: el recorrido de punta
      a punta pasa con 0 errores de consola. Evidencia: `pruebas/app.ts` en verde (ejecuta el runtime); recorrido 34 de
      34 (goal de la vitrina). (RF-8 a RF-49 de punta a punta)
- [x] **TAR-17 · Listo para cualquier VPS.** → perfil `despliegue` del manifiesto, `configura:deploy` en `predeploy`.
      Hecho cuando: el laboratorio y una región gestionada distinta de D10 se rechazan. Evidencia: `pruebas/despliegue.ts`
      y `superficie.ts` en verde. (RF-71 a RF-74)
- [x] **TAR-18 · Cierre de controles y firma.** → PRP-010; la AISIA v3 y el C3 v4. Hecho cuando: el laboratorio firma
      con cada afirmación en su fila. Evidencia: «Firmada por» de la AISIA, 2026-10-10, y la línea de firma de
      `src/features/soporte-sap/BUSINESS_LOGIC.md`.
- [x] **TAR-19 · Matriz de trazabilidad y kit de firma.** → `firmas/matriz.ts`, `evidencia/firmas.ts`,
      `firmas/aterriza.mjs`, `docs/goals/soporte-sap-kit-de-firma.md`. Hecho cuando: cada fila tiene estado y un
      comando. Evidencia: 418 filas declaradas el 2026-12-25 (366 probadas, 45 brechas, 7 «depende»). (RF-75 a RF-78)
- [x] **TAR-20 · Decisiones D1, D3, D6, D7, D8, D10, D12, D13 y D14.** Hecho cuando: cada una tiene su revisión de la
      AISIA firmada. Evidencia: revisiones 1 a 8 firmadas el 10 y 11/10 (AISIA, pie).
- [x] **TAR-21 · La vitrina en Vercel.** → `src/features/soporte-sap/vitrina/`, `scripts/vitrina/`. Hecho cuando: la
      revisión 10 está firmada antes de abrir el túnel y las filas nuevas caen con su sabotaje. Evidencia: revisión 10
      firmada el 2026-10-12; matriz 293 de 293 ese día (nota de la vitrina); `pruebas/vitrina-*.ts` en
      verde. (RF-79 a RF-90)
- [x] **TAR-22 · El incidente del `.env` en Vercel.** → `scripts/vitrina/sin-env.mjs`. Hecho cuando: el candado
      corre entre el build y la subida y el incidente está registrado. Evidencia: `.claude/gobernanza/INCIDENTES.md`,
      entrada del 2026-10-12; «despliega.sh corre el candado» en verde. (RF-90)
- [x] **TAR-23 · La mesa del experto alojada.** → `src/features/soporte-sap/mesa/`, `scripts/laboratorio-alojado/`.
      Hecho cuando: la revisión 11 está firmada antes de que entre el experto y la mesa abre con la máquina apagada.
      Evidencia: revisión 11 firmada el 2026-10-22; matriz 311 de 311 el 21/10 (nota de la mesa); `pruebas/mesa-experto.ts` y `laboratorio-alojado.ts` en verde;
      recorrido alojado 29 de 29 el 2026-11-15 (nota de la mesa). (RF-91 a RF-105)

## Abiertas

- [ ] **TAR-24 · Regenerar el documento de la matriz.** Hecho cuando: `firmas.ts --md` corre entero en verde y
      `docs/goals/soporte-sap-firmas-matriz.md` cuenta las mismas filas que el código (hoy 378 frente a 418).
- [ ] **TAR-25 · Invitar al experto real.** Hecho cuando: su correo está en la política y en las listas, y entra por su
      cuenta. Pendiente del laboratorio.
- [ ] **TAR-26 · Correr el recorrido alojado con un adjunto** tras el despliegue del 2026-11-15. Hecho cuando: sus 31
      pasos pasan con 0 errores de consola.
- [ ] **TAR-27 · Decidir si el estado del simulador se comparte o va uno por caso.** Hecho cuando: el laboratorio lo
      decide y, si cambia, la fila por caso deja de depender de una sola instancia.
- [ ] **TAR-28 · Las decisiones abiertas D2, D4, D5, D9, D11 y D15.** Hecho cuando: cada una dice «Decidida» con fecha
      en el goal, o queda dicho que sigue con su valor seguro.
- [ ] **TAR-29 · La lista de salida de la AISIA §5**: el anonimizador medido sobre corpus real (D9), el aviso de
      privacidad, N y la gracia en el contrato, el §12 legal, el job de respaldo del servidor, las reglas reales en
      `tools/conocimiento` (H-20) y GATE 3. Hecho cuando: cada punto tiene su evidencia y la AISIA se revisa.
- [ ] **TAR-30 · Las dudas de la spec sin respuesta**: el arnés de modelo real, Vercel en la lista de terceros y las
      502 líneas de `runtime.ts`. Hecho cuando: cada una se responde y la spec o el código cambian.
- [ ] **TAR-31 · El mapa de RF a prueba.** Hecho cuando: cada RF nombra su prueba o su fila de la matriz.
- [ ] **TAR-32 · Que los cuatro goals declaren esta spec** con la línea `> **Spec**:` de su cabecera, que vigila
      `scripts/verifica-specs.mjs`. Hecho cuando: el verificador da verde en los cuatro.
