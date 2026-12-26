# Tareas 028 — Estudio de dashboards: pedir una vista en una frase y que cada cifra salga de una métrica gobernada

> Una casilla marcada apunta a un artefacto que **existe y se verificó** (commit, archivo o prueba). Spec retroactiva:
> lo cerrado se cerró entre el 2026-10-20 y el 2026-12-02, antes de escribirla. Lo abierto son las decisiones y las
> firmas que la spec deja en «Dudas abiertas».

## Cerradas

- [x] **TAR-1 · Datos fijados.** → `4e2f520`, `laboratorio/datos.json`,
      `docs/goals/estudio-dashboards-medicion/regeneracion.json`.
      Hecho cuando: los 7 sha256 coinciden con los del zip y regenerarlos con semilla da los mismos 7 (numpy 2.5.4,
      pandas 3.0.6). Cumplido según el reporte.
- [x] **TAR-2 · Plano de datos.** → `laboratorio/golfo_norte`, `semantica/requirements.{in,lock}`.
      Hecho cuando: `dbt build` da PASS=67 (12 tablas, 10 vistas, 45 pruebas) y `mf validate-configs` sale sin errores
      ni avisos (reporte §Plano de datos).
- [x] **TAR-3 · Tabla de cifras.** → `laboratorio/corre.mjs`, `laboratorio/directo.py`, `cifras.md`.
      Hecho cuando: cada cifra de la propuesta trae MetricFlow y conteo directo, y lo que no cuadra está explicado sin
      ajustar ninguna definición. Hay 62 filas: 53 iguales, 8 sin métrica y 1 trampa.
- [x] **TAR-4 · Set v1 congelado antes del prompt.** → `734f32f` (`sha256:647b0b27…`), anterior a `bc9b066`.
      Hecho cuando: el commit que congela el set precede al primer prompt en la historia. (RF-66)
- [x] **TAR-5 · Núcleo: esquema, parches, versiones, consultor y resolver.** → `a2ce3f9`; `pruebas/validacion-y-parches.ts`,
      `pruebas/versiones-y-consultas.ts`.
      Hecho cuando: se rechazan la métrica inventada, la dimensión inválida, el SQL libre, el filtro fuera de dominio y
      el parche que toca de más, y deshacer y comparar pasan. (RF-1..RF-15, RF-21, RF-30..RF-32)
- [x] **TAR-6 · Análisis de variación y métrica con desfase.** → `07140f2` (rechazo) y luego `fbd3864` (descompone la
      métrica base).
      Hecho cuando: analizar ene–sep 2026 da +22.7 % contra la capa real, y no la trampa (set v3, §Protocolo).
      (RF-22, RF-33)
- [x] **TAR-7 · Motor de señales.** → `src/senales.ts`, `laboratorio/perfil.json`.
      Hecho cuando: las 3 señales sembradas salen contra la capa real (Oaxaca −44.6 % y Mérida −43.3 % en frecuencia;
      campaña 66.3 % contra orgánico 82.7 %; Tampico +34.8 % con 10 SKU bajo reorden), y la prueba comprueba que
      ninguna regla nombra tiendas, regiones ni segmentos. (RF-44..RF-48)
- [x] **TAR-8 · Agente, prompt y adaptador del modelo.** → `bc9b066` (`estudio-agente/1`), `4025151` (`/3`), prompt
      `/4`; `pruebas/agente.ts` con el canario de contaminación del set.
      Hecho cuando: el plan se valida antes de aplicarse y el texto solo lleva cifras respaldadas. (RF-3, RF-16, RF-26..RF-28)
- [x] **TAR-9 · Medición con el LLM real, el nivel más barato primero.** → `13471a3`, `1793809f`;
      `medicion-*.json` y `llamadas.jsonl`.
      Hecho cuando: hay precisión por nivel y por tipo, latencia p50 y p95, y el gasto por saldo ≤ US$2. Fue US$1.4797.
- [x] **TAR-10 · Segundo catálogo.** → `1b4a2a1`, `segundo-catalogo.json`.
      Hecho cuando: la capa de soporte-sap carga tal cual, con 38 métricas, un tablero válido con datos y el diff del
      núcleo vacío. (RF-53, RF-54)
- [x] **TAR-11 · CLI.** → `e0e350a`, `45d4420`, `recorrido-cli.md`, `pruebas/cli.ts`.
      Hecho cuando: cada subcomando tiene su recorrido contra la capa real, va en seco por defecto, sale con los
      códigos 0/2/3/4/5 y la paridad con el núcleo está probada. Grado: no medido. (RF-55..RF-58)
- [x] **TAR-12 · Lienzo, ruta y recorrido.** → `6c39579`; `recorrido.json`; 28 PNG en el release (`evidencia.manifest.json`).
      Hecho cuando: los 7 flujos pasan en escritorio y celular (14 de 14), con 0 peticiones externas, 0 errores de
      consola y axe sin violaciones serias. (RF-17, RF-39..RF-43, RF-60..RF-65)
- [x] **TAR-13 · Tres lectores y consultas en paralelo.** → `6c6aac4`.
      Hecho cuando: las cifras, los avisos y el SQL son idénticos con 1, 3 y 4 procesos, y al filtrar los datos bajan de
      p50 354 a 141 ms.
- [x] **TAR-14 · Set v2 adjudicado a ciegas.** → `cdf43d6`, `evaluacion/ADJUDICACION.md`.
      Hecho cuando: está congelado antes de medir sobre él, con 94 conformes y 6 corregidas.
- [x] **TAR-15 · Set v3 a ciegas y los dos arreglos medidos.** → `fbd3864`, `2788f91`, `cb5b5f0`; en `main` por el #277.
      Hecho cuando: los arreglos quedan congelados antes del set y el set antes de medir, con los dos núcleos
      intercalados (`docs/goals/estudio-dashboards-set-v3.md`).
- [x] **TAR-16 · CDC firmado.** → `.claude/gobernanza/BITACORA-CDC.md`, entrada del 2026-10-22.
      Hecho cuando: la clase de routing, el prompt `estudio-agente/4`, la configuración del modelo y la superficie CLI
      están firmados por el laboratorio (capa A basta).
- [x] **TAR-17 · Empaquetado y validate.** → nodo `nucleo` del grafo («empaqueta verde»); regresión del CDC.
      Hecho cuando: `npm run empaqueta` está en verde y el validate completo da 32/32 tras el último commit.
- [x] **TAR-18 · El build no sigue el venv.** → `935d812` (`turbopackIgnore` en `src/metricflow`).
- [x] **TAR-19 · Métricas de una fuente ya agregada (spec 021, fase 7).** → `a939266`, `2baf7aa`, `01666d4`;
      `pruebas/grano-y-frescura.ts`.
      Hecho cuando: la suite da 53 pruebas, 51 en verde y 2 saltadas sin la capa real (corrida del 2026-12-25 en este
      worktree). (RF-35..RF-38)

## Abiertas

- [ ] **TAR-20 · Gate ≥ 90 % por tipo sobre el set oficial.** El v1 no lo cumple de forma estable (analizar 14/16 en 7
      de 8 corridas) y el v3 tampoco (crear y filtrar). Se cerró con el fallo reportado (decisión del 2026-10-21).
      Hecho cuando: el laboratorio decide el set de regresión, y el nivel propuesto pasa el umbral sobre él sin que el
      set se haya relajado.
- [ ] **TAR-21 · Las tensiones del contrato del set.** Son las tres del adjudicador del v2 y las dieciséis del v3.
      Hecho cuando: `evaluacion/CONTRATO.md` dice qué hacer con una gráfica que el esquema no tiene, con `metricas` en
      filtrar y con el eje de tiempo en modificar, y el laboratorio elige entre más preguntas por tipo y un umbral con
      intervalo.
- [ ] **TAR-22 · La adopción de los dos arreglos.**
      Hecho cuando: el laboratorio confirma que el merge del #277 fue la adopción, o los revierte.
- [ ] **TAR-23 · Registrar el resultado de un experimento** (etapa «aprender» del goal).
      Hecho cuando: el sistema guarda el resultado de un experimento propuesto y lo muestra como aprendizaje, o el goal y
      la etiqueta «resultados registrados» del lienzo dicen lo que hace hoy.
- [ ] **TAR-24 · README de la feature** `src/features/estudio-dashboards/`.
      Hecho cuando: existe y `npm run revisa:readmes` lo da conforme.
- [ ] **TAR-25 · Firmas de lo que entró como propuesta.**
      Hecho cuando: el laboratorio firma el estado de las dos filas del inventario y la fila de rutas públicas, o las
      corrige.
- [ ] **TAR-26 · El README del paquete al día.** Hoy dice «51 pruebas (2026-10-22)» y la suite tiene 53.
      Hecho cuando: el README da el conteo actual y la fecha.
- [ ] **TAR-27 · Reglas de auto-blindaje del post-mortem.** Las del razonamiento oculto, el desfase validado a dos
      granos, DuckDB en solo lectura, la huella con `sha256:` y la latencia repartida por tramo siguen propuestas y sin
      aplicar (`estudio-dashboards-propuestas-firma.md` §5).
      Hecho cuando: el laboratorio decide cuáles van a `.claude/rules/` y quedan escritas allí.
- [ ] **TAR-28 · C3 y AISIA antes de salir del laboratorio.**
      Hecho cuando: hay un modelo de amenazas de la ruta y del CLI, y una AISIA de qué sale al proveedor con datos
      reales (dominios de las dimensiones incluidos), firmados por el laboratorio antes de encenderlo con datos reales o
      fuera de `ESTUDIO_LABORATORIO=1`.
- [ ] **TAR-29 · Aprobación de esta spec.**
      Hecho cuando: el laboratorio la aprueba, o la corrige y la aprueba, y su estado lo dice en la cabecera.
