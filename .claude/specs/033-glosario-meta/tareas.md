# Tareas 033 — Glosario de fórmulas de Meta: la fuente única de las cifras de anuncios

> Una casilla marcada apunta a un artefacto que **existe y se verificó**. La spec es retroactiva: lo cerrado se cerró
> antes de escribirla (goal del 2026-12-04, #402; después #405, #413, #420 y #442). Lo abierto es lo que la spec deja
> como duda. «Hoy» es la suite corrida el 2026-12-25 contra el `dist` construido, sin L8. Las rutas sin prefijo son de
> `tools/glosario-meta/`.

## Cerradas

- [x] **TAR-1 · El enlace entero (L1).** → `fuentes/indice.json`, `fuentes/mapa.json`, `pruebas/l1-enlace.ts`.
      Hecho cuando: cada sección del índice de `/docs` y de los `llms.txt` tiene fila, cubierta o descartada con su
      motivo. Hoy: 210 secciones, 39 cubiertas y 171 descartadas. (RF-38)
- [x] **TAR-2 · El uso actual del repo.** → `fuentes/uso-actual.json`. Hecho cuando: cada fórmula de Meta que el repo
      calculaba tiene `archivo:línea` y va a una entrada o a un descarte. 24 fórmulas en `274e8efc` (16 a entradas, 8
      a descartes). (RF-39)
- [x] **TAR-3 · Fichas por área.** → `fichas/{anuncios,organico,mensajeria,medicion,negocio}.json`. Hecho cuando: cada
      área tiene sus fichas con URL y clase. 440 fichas según L3 (hoy). (RF-3, RF-4)
- [x] **TAR-4 · La forma de la entrada y el motor.** → `src/tipos.ts`, `src/expresion.ts`, `src/agrega.ts`,
      `src/glosario.ts`, `src/insights.ts`, `pruebas/formulas.ts` (11 pruebas). Hecho cuando: razón de sumas, `null`
      no es cero, ÷0 = `null`, no aditivas a `null` con varias filas, foto, ventanas y tipos sin mezclar, y la fila
      cruda de Insights, en verde. Hoy en verde. (RF-1..RF-35)
- [x] **TAR-5 · Fusión sin pérdidas (L3).** → `src/entradas/*.ts`, `src/entradas/descartes.ts`, `pruebas/l3-fusion.ts`.
      Hecho cuando: entradas + descartes = fichas + uso actual, en las dos direcciones. Hoy: 539 orígenes → 449
      entradas + 76 descartes. (RF-39)
- [x] **TAR-6 · Cita o no entra (L2).** → `fuentes/citas.json`, `scripts/verifica-citas.mjs`, `pruebas/l2-cita.ts`.
      Hecho cuando: cada cita se encuentra literal en su página. 629 citas en 116 páginas, 0 sin encontrar, consultadas
      el 2026-12-06. (RF-3..RF-8)
- [x] **TAR-7 · Vigencia (L4).** → `pruebas/l4-vigencia.ts`. Hecho cuando: cada entrada lleva versión y fecha, y lo
      no vigente lleva su reemplazo o «sin reemplazo» con la cita. Hoy: 66 no vigentes (18 con reemplazo, 48 sin).
      (RF-12, RF-13)
- [x] **TAR-8 · Sin red (L5).** → `pruebas/l5-sin-red.ts`. Hecho cuando: nada nombra la Graph API, un token ni un
      cliente de red, y todas las entradas se calculan con la red envenenada. Hoy en verde (35 archivos). (RF-42)
- [x] **TAR-9 · Revisión ciega (L6).** → `fuentes/revision-ciega.json`, `pruebas/l6-revision.ts`. Hecho cuando: cada
      discrepancia queda resuelta con cita o baja a no verificada, y el revisor es de otro modelo. Hoy:
      claude-sonnet-5-5, 52 discrepancias (47 corregidas, 1 bajada, 4 rechazadas con cita, 0 abiertas). (RF-40, RF-41)
- [x] **TAR-10 · Casos dorados (L7).** → `dorados/*.json`, `pruebas/l7-dorados.ts`. Hecho cuando: cada caso da su
      esperado y la cuenta ingenua de cada trampa no. Hoy: 23 casos y 7 trampas cazadas. (RF-20..RF-30)
- [x] **TAR-11 · La capa cuadra (L8).** → `capa/`, `scripts/capa.mjs`, `scripts/contraprueba-capa.mjs`,
      `pruebas/l8-capa.ts`. Hecho cuando: `mf validate-configs` en verde, MetricFlow = conteo directo, golfo_norte y el
      set congelado intactos, y la contraprueba cae. Evidencia: reporte, §5 y §9 (2026-12-04), y la bitácora del
      2026-12-13. **No se corrió para esta spec.** (RF-48..RF-52)
- [x] **TAR-12 · Una sola fuente en los consumidores (L9).** → `pruebas/l9-una-fuente.ts`, `scripts/detector.mjs`.
      Hecho cuando: el detector no encuentra nada en pymes-marketing ni en ventas-whatsapp, y los archivos que
      calculaban importan el glosario. Hoy: 0 hallazgos, 4 archivos importan. (RF-43)
- [x] **TAR-13 · Sin cambio silencioso (L10).** → `fuentes/cambios.json` (8 cambios),
      `tools/pymes-marketing/pruebas/glosario.ts`, `tools/ventas-whatsapp/pruebas/glosario.ts`. Hecho cuando: cada
      diferencia contra la foto de antes está listada con su porqué y nada sobra. Evidencia: reporte, §8
      (pymes-marketing 52/52 y ventas-whatsapp 98/98, 2026-12-04). **Las suites no se corrieron para esta spec.**
      (RF-46, RF-47)
- [x] **TAR-14 · Generado = fuente (L11).** → `scripts/genera.mjs`, `GLOSARIO.md`, `capa/models/semantic/sem_meta.yml`,
      `pruebas/l11-generado.ts`. Hecho cuando: `genera.mjs --comprueba` sale con 0 y cada métrica de la capa lleva la
      descripción del glosario con su URL. Hoy en verde. (RF-17, RF-48, RF-53, RF-54)
- [x] **TAR-15 · El Estudio sobre la capa de Meta.** → `capa/estudio.config.json`,
      `src/features/estudio-dashboards/services/servidor/runtime.ts` (`ESTUDIO_CAPA=meta`). Hecho cuando:
      `describir_metrica` de `cpm` y `purchase_roas` da fórmula, clase y URL de Meta, y `consultar_metricas` iguala el
      conteo directo. Evidencia: reporte, §9. Las capturas no están en el repo (Dudas abiertas de la spec). (RF-50, RF-51)
- [x] **TAR-16 · Dimensiones por componente del anuncio.** → `src/dimensiones.ts`, `pruebas/dimensiones.ts` (#405,
      2026-12-04). Hecho cuando: 11 desgloses citados literal y `revisaConsulta` con sus siembras en verde. Hoy en
      verde. (RF-36, RF-37)
- [x] **TAR-17 · Nueve reglas de medición desde growth-nova.** → `src/entradas/medicion.ts` (#413, 2026-12-05). Hecho
      cuando: las 8 reglas de la prueba A/B y la de atribución por conjunto, citadas literal. Sí, con la verificación
      literal; no pasaron por L6.
- [x] **TAR-18 · Regla de conversiones personalizadas de salud.** → `src/entradas/medicion.ts` (#420, 2026-12-06).
      Hecho cuando: la entrada existe con su cita verificada. La cita la reconoce L2 hoy; no pasó por L6.
- [x] **TAR-19 · Los generados en el padrón.** → `generados` de `.claude/gates.json` (artefacto `glosario-meta`). Hecho
      cuando: `verifica:generados` los ve con su banner. CDC firmado el 2026-12-13. (RF-54)
- [x] **TAR-20 · Una rama del árbol de decisión.** → `AGENTS.md`, rama «¿Qué es el CPM?». Hecho cuando: la rama manda
      las cifras de Meta al glosario. CDC firmado el 2026-12-13; la rama está en el `AGENTS.md` de hoy.
- [x] **TAR-21 · L9 en todo el repo.** → `pruebas/l9-una-fuente.ts` (dos pruebas nuevas), `fuentes/l9-excepciones.json`,
      el CTR del tablero del cerebro de growth-nova. Hecho cuando: cada hallazgo en `tools/<x>/src` y
      `src/features/<x>` tiene excepción con motivo y ninguna excepción sobra. Hoy: 68 carpetas, 5 hallazgos y 5
      excepciones. CDC firmado el 2026-12-13. (RF-44, RF-45)
- [x] **TAR-22 · El reporte del goal.** → `docs/goals/glosario-meta-reporte.md`. Hecho cuando: lleva decisiones, lo
      que podría estar mal, las propuestas de CDC y el grafo actualizado. Existe, con §11 al día al 2026-12-13.

## Abiertas

- [ ] **TAR-23 · Aprobación de esta spec.** Hecho cuando: el laboratorio la aprueba y la cabecera lo dice con fecha.
- [ ] **TAR-24 · La cabecera del goal declara su spec.** Hecho cuando: `docs/goals/glosario-meta.md` lleva
      `> **Spec**: .claude/specs/033-glosario-meta/` y `node scripts/verifica-specs.mjs` da ✓ en «declara su spec».
      Fuera del alcance de esta redacción, que no toca `docs/goals/`.
- [ ] **TAR-25 · La tarjeta de tarifas de WhatsApp.** Hecho cuando: el laboratorio decide si
      `tools/ventas-whatsapp/src/meta/tarifas.ts` pasa a «up to 7 days» y al cupo de 1,000 mensajes (hoy dice 72 h).
- [ ] **TAR-26 · El «39 días sin resultados» de pymes-marketing.** Hecho cuando: se decide si se corrige y bajo qué
      spec, y si se corrige, una prueba lo fija.
- [ ] **TAR-27 · Revisión ciega de las 10 entradas posteriores al goal.** Hecho cuando: el laboratorio decide si basta
      la cita literal, o `fuentes/revision-ciega.json` las incluye y L6 sigue en verde.
- [ ] **TAR-28 · El ×100 de los «percentage».** Hecho cuando: una página de Meta lo confirma, o el laboratorio acepta
      la inferencia para clientes reales.
- [ ] **TAR-29 · Cuadrar la capa con una exportación real.** Hecho cuando: L8 corre sobre una exportación real, bajo la
      AISIA que la cubra.
- [ ] **TAR-30 · Calendario de re-verificación de citas.** Hecho cuando: se decide quién corre `verifica-citas.mjs` y
      cada cuánto, y `fuentes/citas.json` lleva una fecha de consulta posterior al 2026-12-06.
- [ ] **TAR-31 · AISIA de los consumidores.** Hecho cuando: el laboratorio decide si pymes-marketing y ventas-whatsapp
      necesitan una AISIA para mostrar estas cifras a un cliente real.
- [ ] **TAR-32 · Desglose fuera del catálogo.** Hecho cuando: se decide si `revisaConsulta` avisa de un desglose que
      no conoce, y si avisa, una siembra lo fija.
- [ ] **TAR-33 · Declaraciones de los consumidores.** Hecho cuando: `engines.node` de pymes-marketing es compatible
      con el `>=22.18` del glosario, y growth-nova lo declara como peer (o el README deja de decir que todos lo
      declaran).
