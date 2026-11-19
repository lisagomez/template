# Estratega 360 — mapa de piezas

> Fase 1 del goal `docs/goals/estratega-360.md` (nodo `mapa-piezas`, lazo L1 «nada se reimplementa»). Escrito el
> 2026-11-19 leyendo el paquete del laboratorio y el código del template en la rama `estratega_360` (26afde8).

## El paquete: qué es cada pieza y a dónde va

| Pieza del paquete | Qué hace | Destino | Cómo |
|---|---|---|---|
| `motor/motor.js` (0.1.0) | Simula el grupo mes a mes, cap table, equilibrio, plan de vida | `tools/estratega-360/src/` | **Se reescribe** en TypeScript como motor de marca blanca; el original queda como referencia de paridad en `tools/estratega-360/pruebas/paquete-2026-10-28/` |
| `motor/supuestos.js` | El caso Ceiba (ficticio) | `tools/estratega-360/laboratorio/casos/ceiba.json` | **Se convierte** a datos (JSON validado con Zod); fuera de `src/` |
| `motor/genera-seeds.js` | Corre el motor y escribe los CSV | `tools/estratega-360/semantica/genera.ts` | Se reescribe: un generador para cualquier caso |
| `dbt/estratega_360/` (93 nodos) | Staging, marts, 26 pruebas, 14 modelos semánticos, 59 métricas | `tools/estratega-360/semantica/` | Se generaliza: `caso` como dimensión, más el libro de movimientos de efectivo y las pruebas de puente |
| `tableros/*.json` | Tres tableros `estudio.dashboard/1` | `tools/estratega-360/laboratorio/tableros/` | Se portan; se validan con `validaDashboard` de `tools/estudio-dashboards` |
| `capa/enchufe.json` | Enchufe del módulo | `src/features/estratega-360/enchufe.json` | Se adapta a la ruta del laboratorio y se registra (`scripts/capa/registra-enchufes.mjs`) |
| `capa/composicion.json` | Producto compuesto | `productos/composiciones/estratega-360.json` | Se porta; `compone` lo valida |
| `capa/producto.json` | Manifiesto (plantilla 4) | `productos/estratega-360.json` | Se porta y se completa (25 campos de `verifica:productos`) |
| `spec/spec.md` («016») | Spec borrador | `.claude/specs/017-estratega-360/` | **Se renumera**: la 016 ya es `plano-landings-agent-first`. Se añaden `plan.md` y `tareas.md` (los exige `verifica:specs`) como propuesta sin aprobar |
| `web/` (una página, `app.js` de 775 líneas) | Prototipo en el visor de claude.ai | `src/features/estratega-360/` + `src/app/(main)/laboratorio-estratega-360/` | Se reescribe en React; nada de `window.claude`; archivos ≤ 500 líneas |

## Lo que se importa del template (no se copia)

| Pieza | Contrato que se usa | Para qué |
|---|---|---|
| `tools/capa` | `validaEnchufe(x)`, `compone(x, enchufes)`; gate `verifica:enchufes` | Enchufe y composición del producto |
| `tools/estudio-dashboards` | `dashboardEsquema` (`estudio.dashboard/1`), `validaDashboard(cat, x)`, `construyeCatalogo` | Validar los tableros y rechazar una métrica fuera de catálogo (`metrica_inexistente`) sin sustituirla |
| `tools/grafo-conocimiento` + `tools/conocimiento` 0.2.0 | `seleccionaDominios`, `evaluaSeguro` → `motivo: 'regla' \| 'sin_regla'` con `fuente{clave, cita, vigencia}` | Lista de cumplimiento: lo que tiene regla sale con su fuente; lo que no, «por sembrar» |
| `src/lib/ai/contabilidad.ts` + `.claude/routing-modelos.json` | `registraUso`, `ClaseDeTarea` | Solo si se cablea un cerebro: la clase `agente-estratega` **no existe** y darla de alta es CDC (propuesta fuera del registro) |
| `inventario/activos.json` | Unidad por carpeta: `tools/estratega-360` y `src/features/estratega-360` | Dos asientos nuevos; `verifica:inventario` y `inventario:vista` |
| `productos/PLANTILLA.md` v4 | 25 campos, fila en `BUSINESS_LOGIC.md` §1 | Manifiesto del producto |

## Lo que choca y cómo se resuelve

| Choque | Resolución |
|---|---|
| La spec del paquete dice 016 y la 016 existe | Va como 017 |
| `verifica:specs` exige `spec.md`, `plan.md` y `tareas.md`; la spec del paquete dice que el plan va después de la firma | Plan y tareas se escriben como **propuesta sin aprobar**, igual que las specs 004 y 005; el C3 va en el plan |
| La ruta con Claude del prototipo usa `window.claude` (solo el visor de claude.ai) | El núcleo funciona sin LLM. El cerebro es un puerto inyectado; la clase de routing y su prompt quedan como propuesta de CDC |
| El dbt del paquete se instalaba con `pip` sin lock | `requirements.in` + `requirements.lock` con hashes (`uv pip compile --generate-hashes`), venv en `~/.cache/estratega-360-semantica/venv-<sha12>`, como `tools/estudio-dashboards/semantica` |
| DuckDB del paquete frente a Postgres de `clinica-dental` | DuckDB en un archivo: sin Docker y es lo que usa `estudio-dashboards`. Medido el 2026-11-19: el dbt del paquete sale 93/93 y `mf validate-configs` en verde con este lock (dbt-core 1.12.5, dbt-duckdb 1.11.1, duckdb 2.0.0, metricflow 0.213.0) |
| Una ruta de API nueva obliga a tocar `scripts/prueba-a2a.ts` | El motor es puro y corre en el navegador (< 50 ms): las vistas no necesitan API |
| Toda página de `(main)` la declara un enchufe registrado | El enchufe declara `/laboratorio-estratega-360` y se regenera `src/shared/capa/enchufes.ts` |
| NOVA: el paquete dice **Atención**; growth-nova (sin commitear en la carpeta principal) interpretó **Adquisición** | Se usó la del paquete y la discrepancia fue al reporte. **Resuelta el 2026-11-19**: el laboratorio decidió Adquisición |
| `tools/clinica-dental` parece la red dental de las fórmulas | No lo es (portal del paciente). La red dental es un caso nuevo y sintético del Estratega |

## Reglas de conocimiento que ya existen (0.2.0) y las que no

Existen: `MX-LGSM-19-20-UTILIDADES-RESERVA` (reserva legal y utilidades), `MX-LMV-225-ASESOR-INVERSIONES`,
`MX-CFF-32BTER-BENEFICIARIO-CONTROLADOR` (sin umbral de 25 %), `MX-NIF-D5-ARRENDAMIENTOS`, `MX-LISR-27-V`
(retención del 10 % a honorarios de persona física), `MX-LGSM-260-263-SAS` (tope de ingresos de la SAS).

Por sembrar (no se siembran en este goal): LMV art. 13 (SAPI), LISR art. 140 (10 % sobre dividendos), LISR art. 94
(asimilados), LFT arts. 117 y 127 (PTU), LFPIORPI con el umbral del 25 %, LIVA art. 15 fr. XIV y RLIVA art. 41
(servicios exentos), NIF D-1 (ingresos), NIF B-2 (flujo de efectivo), RESICO 1.25 %.
