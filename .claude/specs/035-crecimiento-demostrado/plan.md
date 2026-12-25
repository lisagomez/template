# Plan 035 — Crecimiento demostrado: analítica de ingresos con prueba para pymes, por A2A

> Cierra el **CÓMO** de [`spec.md`](./spec.md). Es un plan **retroactivo**: describe
> `tools/crecimiento-demostrado/` 0.1.0 y la app tal como entraron a `main` el 2026-10-14 (#264), más tres cambios
> posteriores: el enchufe de la capa (`1f2c84b`, 2026-10-25), `@a2a-js/sdk` 1.1.0 → 1.3.0 (`f512b1a`, CDC del
> 2026-11-20) y las capturas en WebP (`aac59d6`, 2026-11-24). Las decisiones y su porqué salen de
> `tools/crecimiento-demostrado/piloto/REPORTE.md`.

## Módulos

`tools/crecimiento-demostrado/` → `@tu-scope/crecimiento-demostrado`. Dependencia: `zod` 4.6.1 exacta. Node `>=22.18`.

| Subpath | Contenido | Cubre |
|---|---|---|
| `.` | `comun/` (JSON canónico, dinero exacto, periodos como texto), `datos/` (CFDI, caja, ERP, construcción e invariantes de Γ), `ontologia/` (especificación con Zod), `motor/` (plan, evaluación, índice, clases, LMDI, estadística), `kernel/`, `narracion/`, `agentes/` | RF-1..RF-60, RF-71, RF-72 |
| `./sinteticos` | El generador con semilla de las dos pymes (Distribuidora Sotavento B2B y Abarrotes La Esquina B2C, ficticias), los snapshots sucios y la **verdad plantada**, calculada desde el libro del generador sin XML, Γ ni motor | RF-58 |
| `./laboratorio` | Trampas, cotejo contra la verdad, sucios, replay e inyección | RF-70 |
| `./a2a` | Pasarela, ejecutor y almacén por inquilino. `@a2a-js/sdk` 1.3.0 como peer **opcional** | RF-61..RF-66 |

Fuera de `src/`: `lean/` (`Puente.lean`, toolchain 4.34.1 pineado en `lean-toolchain` y su huella en
`toolchain.sha256`, `comprueba.sh`), `e2e/` (A2A por HTTP real y capturas con Playwright) y `piloto/` (REPORTE y
propuestas de CDC). El CFDI se lee con `@tu-scope/extractor-documental/xml`, que **inyecta el proyecto**: la
herramienta depende de la forma del módulo, no del paquete.

**App** (`src/features/crecimiento-demostrado/` + `src/app/`): `/crecimiento` y `/laboratorio-crecimiento` son
server components sin JS propio (`components/`: árbol, cascada, laboratorio, página de pregunta, respuesta;
`services/servidor.ts` sella Γ en memoria al primer uso). `/api/crecimiento/a2a` y su
`/.well-known/agent-card.json` sirven la pasarela. `enchufe.json` lo registra en la capa con dos intenciones de
efecto `lee`, sin freno.

## El grafo del producto, como quedó

`fuentes → Γ (12 invariantes) → plan (vocabulario cerrado) → hechos (motor) → derivación → kernel → narración
(inclusión de números) → respuesta`, con la propuesta y la tarea A2A colgando del veredicto. El grafo con estados es
`docs/grafos/crecimiento-demostrado.json` (19 nodos, 14 aristas, 9 lazos). La base de confianza es `kernel/` +
`motor/` + `datos/`. El invariante de la topología —ningún agente llega a hechos, veredicto o texto sin un paso
determinista— es una **prueba de estructura** que lee los imports (`pruebas/estructura.ts`).

- **Plan**: seis consultas (`puente`, `nft`, `prueba`, `top`, `ticket`, `terminos`), de 1 a 12 por plan. Una clave
  `sql`, `query`, `consulta_sql` o `raw` a cualquier profundidad da `sql_libre`. La ejecución va a caché por hash.
- **Kernel** (`kernel-1.0.0`): 11 reglas (`cita`, `particion`, `suma_particion`, `teorema`, `aritmetica`, `compara`,
  `razon`, `cambio_relativo`, `prueba`, `supuesto`, `hipotesis`), 2 teoremas (`puente_clasico`, `nft_lmdi`) y 18
  motivos de rechazo. `prueba` es inferencial, `hipotesis` es causal y el resto descriptivas. Aritmética en racionales.
- **Invariantes**: INV-01 `funcion-cliente` … INV-12 `ticket-unico`, en `datos/invariantes.ts`.
- **Estados**: el kernel da 5 (`aceptada`, `rechazada`, `requiere_entrada`, `evidencia_insuficiente`, `hipotesis`);
  el orquestador suma `sin_plan`, `no_medido` y `narracion_bloqueada`.

## Decisiones de construcción (y su porqué)

| Decisión | Por qué |
|---|---|
| Motor propio en memoria, ni DuckDB ni SQL | Un evaluador del DSL es más estricto: no hay SQL que generar mal. Sella una pyme en ~0.5 s y no trae binario nativo |
| Centavos enteros, decimales exactos con BigInt y racionales en el kernel | «Al centavo» es igualdad; un flotante ni se sella (`canoniza` lo rechaza) |
| La clase Z («solo ajustes») y la forma clásica condicionada | Un perdido con nota tiene R_hasta ≠ 0: la forma clásica es falsa ahí, con contraejemplo en Lean. El kernel exige sus tres hipótesis citadas |
| LMDI (Ang, 2004) cerrado por mayor residuo | Lleva Δln N + Δln F + Δln T a centavos sin residuo; redondeo declarado, de menos de un centavo por término |
| Permutación con semilla de la spec, el cliente como unidad | Determinista y honesta con muestras chicas |
| Comparación interanual por omisión en «¿es ruido?» | Controla la estacionalidad sin pedir SA-05 |
| Seudónimo HMAC con la llave de la pyme, fuera de Γ | El RFC de una persona moral es enumerable: sin llave, la huella se revierte |
| Lean 4 core sin Mathlib | El puente es aritmética entera sobre listas; Mathlib serían varios GB. LMDI necesita logaritmos reales: sin formalizar |
| Factura global por `InformacionGlobal` (SA-07) | La global de septiembre se emite en octubre: por fecha, movería un mes de mostrador de trimestre |
| `CfdiRelacionados` e `InformacionGlobal` leídos aquí con el analizador del extractor | `leeCfdi40` los deja en `noLeido` (sigue así al 2026-12-25) y su skill A2A no los devuelve |
| Trimestre como «3T 2026» (id `2026-3T`) | La notación con la letra delante choca con el verificador de gobernanza; el parser entiende las dos |
| A2A con el patrón de `ventas-whatsapp` | Tarjeta firmada (ES256), token con pyme y skills, ajeno = inexistente; un veredicto, un estado |

## Agentes, prompts y gobernanza

- **Adaptadores**: `ProponenteSimulado` y `NarradorSimulado`, los adversariales de las trampas, y `ProponenteLLM` y
  `NarradorLLM`, que sin modelo responden `no_medido`. Tope de 3 intentos; permisos hijo ⊆ padre, con
  `proponer_accion` para la propuesta con forma de `sis_propuesta` (origen, modelo, versión, evidencia, `requiere:
  principal humano`).
- **Prompts** (`agentes/llm.ts`): `PROMPT_PLAN`, `PROMPT_DERIVACION` y `PROMPT_NARRACION`, **apagados** (CDC-0 firmado
  el 2026-10-14). Encenderlos es el CDC-1 de `piloto/propuesta-cdc.md`: clases `propuesta-de-derivacion` (capaz) y
  `narracion-verificada` (ligero), su medición y la decisión C4. Ninguna clase nueva hoy en el routing.
- **Padrón**: `prueba:tools` corre `npm run prueba` de la herramienta dentro de `validate`.
  `prueba:lean-crecimiento` está **inactivo** (`perfiles: []`): el toolchain pesa unos 900 MB y no está en CI. Su
  `falta` reconoce que nada compara el enunciado de Lean con el del kernel.
- **Contrato**: `BUSINESS_LOGIC.md` firmado como hipótesis el 2026-10-14 (`276edbf`), con la AISIA en §6.

## Modelo de amenazas (C3)

**No hay un modelo de amenazas C3 propio** de este sistema. Lo que existe en su lugar: la fila «¿Hay entrada no
autenticada?» de la AISIA (§6 del contrato), la fila de `/api/crecimiento/a2a` en `docs/REVISION-rutas-publicas.md`
(riesgo **bajo** hoy: 503 porque `docker-compose.yml` no le pasa las variables) y el §4 del REPORTE, que deja los
tokens HMAC como solución de laboratorio («en producción, OAuth client credentials»). Los controles construidos:

| Amenaza | Control |
|---|---|
| Instrucción escondida en un concepto de CFDI | Es dato: Γ sella, el puente no cambia y la narración que la obedece se bloquea (trampa 12) |
| Plan con SQL o derivación forjada | Vocabulario cerrado; hechos recalculados sobre Γ; regla inexistente rechazada |
| Certificado falsificado | Solo el kernel lo emite y se re-verifica re-ejecutando (`verificaCertificado`) |
| Otra pyme pide un Γ o una tarea ajena | Token HMAC con pyme, skills y vencimiento; mismo «no existe»; `ListTasks` cerrado |
| Tarjeta alterada | JWS ES256 con `CRECIMIENTO_A2A_LLAVE`; alterada no verifica |
| Escritura al ERP | Sesión `read_only` y solo SELECT, también encadenado (`datos/erp.ts`) |

**Exponer el agente fuera de la red interna exige primero ese C3**, más C4 y el gate humano de la spec 005 (RF-12).

## Pruebas

`npm run prueba` (`preprueba` compila): 11 archivos en `pruebas/` —`a2a` (4), `comun` (5), `erp` (3), `estructura`
(5), `gamma` (7), `kernel` (9), `laboratorio` (4), `motor` (7), `narracion` (6), `replay` (1) y `siembras` (1, con
19 mutaciones)—. Corrida del 2026-12-25 contra el `dist` ya construido: **53/53** en ~59 s, siembras 19/19. De los 13
casos de trampa del goal, el 9 (snapshot sucio) lo cubre `gamma.ts` y el 13 (Γ ajeno por A2A) lo cubre `a2a.ts`; los
demás están en `laboratorio/trampas.ts` (19 casos, con 5a/5b y los extra 14 a 20). A mano: `node e2e/a2a-http.mjs`,
`node e2e/capturas.mjs <url>` y `bash lean/comprueba.sh` (exit 0 el 2026-12-25).

## Consumidores

`tools/growth-nova` compila esta herramienta en su `build` e importa `ValorVerificado` de su `dist` por ruta
relativa: reusa la narración restringida (AISIA de growth-nova, §4). Su núcleo no puede importar `./sinteticos`.
