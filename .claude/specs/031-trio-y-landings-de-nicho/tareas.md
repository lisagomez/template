# Tareas 031 — El trío en el template y las landings de nicho a conversión

> Una casilla marcada apunta a un artefacto que **existe y se verificó**. Spec retroactiva: lo cerrado se cerró en la
> corrida 1 del goal (2026-11-05, rama `landing/trio-nicho`, en `main` desde el #300); lo abierto es lo que la parada, el
> retrospectivo y la corrida 2 dejaron pendiente. Cada tarea nombra el lazo del grafo (`docs/goals/landing-nicho-grafo.json`).

## Cerradas

- [x] **TAR-1 · Triaje de Hermes al template** (L1). Hecho cuando: cada módulo del trío de Hermes tiene fila y veredicto,
      y cada hueco de los dos SDD tiene cierre o motivo. → `docs/goals/landing-nicho-triaje.md`.
- [x] **TAR-2 · Contrato en paridad** (L2). Hecho cuando: los casos válidos e inválidos de `contrato.py` dan lo mismo en
      TypeScript. → `tools/trio/src/contrato.ts`, `pruebas/contrato.ts`: «las 64 transiciones dan lo mismo» y los 66 casos
      en verde el 2026-12-25. (RF-4)
- [x] **TAR-3 · Supervisor sin modelo** (L3). Hecho cuando: gate que no corre es rechazo, regla activa sin runner no arranca,
      lo que afirma el Ejecutor no cuenta y una infirmable no se apaga. → `src/supervisor/`, `pruebas/supervisor.ts`.
      (RF-9 a RF-15)
- [x] **TAR-4 · Ejecutor** (L4). Hecho cuando: el cliente que cuelga no mata la corrida, el gasto parcial queda y el fallo
      se escribe en local. → `src/ejecutor/`, `pruebas/ejecutor.ts`. (RF-6 a RF-8, RF-20 a RF-24)
- [x] **TAR-5 · Orquestador** (L5). Hecho cuando: tope de intentos y de gasto escalan y un timeout no se lee como caído.
      → `src/orquestador/`, `pruebas/orquestador.ts`. (RF-2, RF-16 a RF-19, RF-25 a RF-27, RF-33, RF-34)
- [x] **TAR-6 · Tres servicios A2A** (L6). Hecho cuando: tres PID distintos, el inquilino sale del token y lo ajeno responde
      como inexistente. → `src/a2a/`, `pruebas/tres-procesos.ts`; traza en la evidencia. (RF-1, RF-3, RF-28 a RF-31, RF-35)
- [x] **TAR-7 · Estado con aislamiento por inquilino** (C7). Hecho cuando: todas las tablas con RLS forzada, el rol sin
      bypass, y una fila de otro inquilino ni se lee ni se escribe. → `src/pglite/`, `migraciones/propuesta-trio.sql` (sin
      aplicar), `pruebas/pglite.ts`. (RF-32)
- [x] **TAR-8 · Etapas y perfiles** (L8). Hecho cuando: cada etapa de al menos tres perfiles cae en exactamente una
      canónica y nada expone un escritor de etapas. → `tools/landing-nicho/src/etapas.ts`, `datos/perfiles/`; la tabla de
      mapeo total (7, 13 y 11 etapas) en la evidencia. (RF-42 a RF-45)
- [x] **TAR-9 · Resolutor de marca** (L9). Hecho cuando: los tres estados y una regla dura que choca se reporta sin
      alterarse. → `src/marca.ts`; «verde lima y crema» escala en la evidencia (`evidencia/marca-choca.ts`). (RF-37 a RF-41)
- [x] **TAR-10 · Lector de contexto** (L10). Hecho cuando: sin contexto sale la neutra de `descubre` con el hueco dicho.
      → `src/contexto.ts`; Nogal y Sal sin contexto, aprobada, con sus cuatro faltantes. (RF-46 a RF-49)
- [x] **TAR-11 · Redactor con modelo real** (L18). Hecho cuando: una siembra de modelo que inventa cifra, plazo o garantía
      queda rechazada, cada llamada lleva su gasto y el tope se respeta. → `src/redactor/`; US$0.6289 de US$3 en 82
      llamadas, cero sin costear. (RF-54 a RF-56)
- [x] **TAR-12 · Generador con procedencia** (L11). Hecho cuando: cada claim, precio e imagen del paquete con su procedencia,
      y lo que falta POR CONFIRMAR. → `src/generador.ts`; pruebas «cada promesa tiene dueño» y «lo que falta queda POR
      CONFIRMAR». (RF-57, RF-58)
- [x] **TAR-13 · Render determinista** (L12). Hecho cuando: misma especificación, misma huella, sin terceros. → `src/render/`;
      `sha256:4ec02f89f95c…` dos veces, igual en disco y en el veredicto. (RF-59, RF-60)
- [x] **TAR-14 · Corpus y Turno 25** (L20). Hecho cuando: las cuatro cifras de ejemplo de la guía no aparecen en ninguna
      página y su siembra se caza. → `corpus/`, `docs/goals/landing-nicho-casa.json`; 0 encontradas en las 10 páginas, con
      variantes. (RF-66, RF-81)
- [x] **TAR-15 · Chequeos del Supervisor** (L13). Hecho cuando: una siembra por chequeo, cazada. → `src/chequeos/`,
      `reglas/landing.json`; 53 de 53 siembras y 27 de 27 chequeos, más 7 de 7 con navegador real. (RF-61 a RF-80)
- [x] **TAR-16 · Matriz de punta a punta** (L14). Hecho cuando: 2 marcas ficticias × 3 nichos × 3 etapas más Turno 25,
      aprobadas por el Supervisor, con medidas de móvil, naranja bajo 10 % y cero cruces. → 31 de 31 en 36 intentos;
      naranja de 1.96 a 6.18 %; cruces 0. (RF-50 a RF-53, RF-69, RF-70)
- [x] **TAR-17 · Aprobación por huella y revocación**. Hecho cuando: aprobar otra huella falla, la exacta concreta y un byte
      cambiado revoca. → salida de `evidencia/aprueba.ts` en la evidencia. (RF-26, RF-27)
- [x] **TAR-18 · Galería y nota de la parada** (L19). Hecho cuando: cada página servida en local, con captura móvil y
      escritorio y costo por página. → `docs/goals/landing-nicho-parada.md`, galería en `127.0.0.1:4780`. El nodo `galeria`
      del grafo sigue en ámbar. (RF-82)
- [x] **TAR-19 · Validate tras el último commit**. Hecho cuando: `npm run validate` en verde sobre el último commit de la
      corrida. → 36 de 36 sobre `427ebac` el 2026-11-06, reproducido a pedido del laboratorio (memoria
      `project/editor-de-landings.md`).
- [x] **TAR-20 · Asiento en el inventario**. Hecho cuando: las dos herramientas tienen fila. → `TPL-trio` y
      `TPL-landing-nicho` en `inventario/activos.json`.

## Abiertas

- [ ] **TAR-21 · Respuesta de la parada** (L21, del laboratorio). Hecho cuando: la nota trae «sigue», «ajusta» o «para».
- [ ] **TAR-22 · El «Estado» visible y «sin compromiso»** (del laboratorio). Hecho cuando: la nota dice si el «Estado» se
      queda y si «sin compromiso» entra al filtro, y el render o el filtro lo reflejan.
- [ ] **TAR-23 · CDC del prompt del redactor, del juego de reglas y del uso del modelo**. Hecho cuando: hay una entrada
      firmada en `.claude/gobernanza/BITACORA-CDC.md` que los nombra, o el laboratorio dice dónde está la firma.
- [ ] **TAR-24 · C3 y AISIA del trío y de la generación**. Hecho cuando: existen firmados, o el laboratorio declara que los
      del 2026-11-10 los cubren.
- [ ] **TAR-25 · Marca desde una liga, de punta a punta**. Hecho cuando: una prueba en los tres procesos carga una marca
      por liga, enseña la vista previa y espera el «sí».
- [ ] **TAR-26 · Siembras con navegador real al padrón** (retrospectivo; es CDC). Hecho cuando: un perfil con Chromium en
      `.claude/gates.json` corre `evidencia/siembras-navegador.ts`, con su entrada firmada.
- [ ] **TAR-27 · Gate de C1 sobre reglas y prompt** (retrospectivo; es CDC). Hecho cuando: `validate` cae si la huella de
      las reglas o del prompt cambia sin una fila firmada en la bitácora.
- [ ] **TAR-28 · Reglas corregibles o no** (retrospectivo). Hecho cuando: un hallazgo que el redactor no puede corregir
      escala al primer intento, con su prueba.
- [ ] **TAR-29 · README del trío al día**. Hecho cuando: el README dice `@a2a-js/sdk` 1.3.0, como el `package.json`.
- [ ] **TAR-30 · Corrida 2: departamento de software** (L7, solo con el «sigue»). Hecho cuando: `git diff --stat` del
      núcleo del trío vacío al darlo de alta.
- [ ] **TAR-31 · Corrida 2: medición** (L15). Hecho cuando: eventos propios y un tablero nicho × etapa con todo dato
      sintético rotulado y ninguna tasa presentada como real.
- [ ] **TAR-32 · Corrida 2: producto sobre la capa** (L16). Hecho cuando: recorrido completo en navegador con «Espera tu
      clic», cero errores de consola y los gates de interfaz y enchufes en verde.
- [ ] **TAR-33 · Corrida 2: verificador independiente, reporte y borradores** (L17). Hecho cuando: existen
      `docs/goals/landing-nicho-decisiones.md`, `docs/goals/landing-nicho-lo-que-podria-estar-mal.md` y los borradores de
      CDC, C3, C4 y riesgos, y lo roto por el verificador queda arreglado o declarado abierto.
- [ ] **TAR-34 · Siguientes pasos, sin hacer sin decisión**. Hecho cuando: el laboratorio decide sobre migrar al trío los
      pares de `soporte-sap`, `agora` y `crecimiento-demostrado`, sobre si Hermes adopta este trío y sobre sacar el token
      HMAC a una pieza común.
