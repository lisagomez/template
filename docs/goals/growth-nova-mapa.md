# Growth NOVA — mapa de piezas (fase 1 del plan)

> Medido el 2026-11-29 en `growth/nova-marca-blanca` (desde `main` 127d0286), leyendo el contrato y las pruebas de
> cada pieza. Es el artefacto `mapa-piezas` del grafo y la referencia del lazo **L1 (nada se reimplementa)**: cada
> pieza tiene su fila; lo que ya existe se importa y la prueba `pruebas/estructura.ts` lo vigila leyendo los imports.

Letras: **N** nicho · **O** oferta · **V** vehículo · **A** adquisición · **$** finanzas · **⛓** trazabilidad.

| Pieza | Aporta | Formato (entra → sale) | Hueco para este goal | Cómo entra a growth-nova |
|---|---|---|---|---|
| `tools/asesor-ventas` | N, O (dolor, objeción, presupuesto, stakeholders) · ⛓ cada insight cita `segmentoIdx` + literal | `Reunion` + `Transcripcion{segmentos[]}` → `AnalisisReunion{insights[{categoria, evidencia[{segmentoIdx, inicioS, cita}]}]}` (`src/tipos.ts:22,44,170`) | sin huella de la fuente; léxico es-MX por regex | `analizarReunion` + `playbookPorTipo` del `dist`; la huella la pone growth-nova (sha256 del segmento) |
| `tools/crecimiento-demostrado` | $ (puente de ingresos, N×frecuencia×ticket en centavos) · ⛓ Γ sellado + kernel con certificado | CFDI 4.0 XML → `gammaDesdeFuentes` → `Gamma{hash}` → `ejecutaPlan(g, e, plan)` → `Hecho{id, valor}` (`motor/plan.ts:99`) | frecuentista; nada bayesiano | se importan `gammaDesdeFuentes`, `ejecutaPlan`, `verificaNarracion` (números ⊆ hechos), `generador` (mulberry32) y, en el generador sintético, `comprobanteXml` |
| `tools/extractor-documental/xml` | lector de CFDI que crecimiento exige inyectado | XML → árbol | — | se inyecta a `gammaDesdeFuentes` como hace `crecimiento-demostrado/pruebas/_ayuda.ts` |
| `tools/oraculo-empresarial` | O, $ (reglas de la casa `[COD-nn]` con cita, cifras por SQL) | carpeta de documentos → `consultarOraculo` (`motores/oraculo.ts:48`) | sin `dist`; imports `.ts` y `node:sqlite` | **puerto inyectado** (`LectorDeDocumentos`): el núcleo no lo importa; lo cablea el laboratorio. Sus CFDI de «Grupo Industrial Turno 25» son la demo ficticia del Oráculo: **no son ingresos de Turno 25** |
| `tools/grafo-conocimiento` + `tools/conocimiento` | freno de A y O: veredicto con regla citada; sin regla, sin veredicto | `Pregunta{contexto, conceptos}` → `Resultado{conceptos[{motivo, veredicto, fuente}]}` (`motor.ts:224`) | sin dominio de publicidad ni PROFECO; sí `mx-datos-personales-prospeccion` (LFPDPPP 2025) | `evaluaSeguro` sobre `mx-datos-personales-prospeccion` para los canales de outbound; lo no sembrado se dice «sin regla» |
| `tools/landing-nicho` | N, O, V (nichos, promesas con fuente, marca blanca) | `corpus/<slug>.json` (`esquemaInquilino`), `esquemaMarca` (`src/contratos.ts:40`) | — | la marca de cada inquilino valida con `esquemaMarca`; las promesas de Turno 25 se leen de `docs/goals/landing-nicho-casa.json` por `cargaInquilinos` |
| `tools/pymes-marketing` | V (contenido de 30 días, aprobación que se revoca si cambia la huella) | `estrategiaDe30Dias`, `aprueba`/`vigencia` | nada se publica (bien) | el runbook nombra sus pasos de contenido como actor «agente» y su aprobación como paso humano con regla |
| `tools/ventas-whatsapp` | V, A (atribución por canal, ROAS) · ⛓ cadena verificable | `tableroDelDueno` → `FilaCanal` | piloto, AISIA en borrador | **no se conecta** (canal externo: C3 + C4); el runbook lo declara vehículo propuesto, sin ejecutar |
| `tools/agora` | $ (presupuesto, comprometido, ejercido, costo de modelo) | Postgres/PGlite, montos `numeric` en MXN | no trabaja en centavos | no entra al núcleo: el costo de agentes sale de la contabilidad de tokens |
| contabilidad de tokens (`src/lib/ai/contabilidad.ts`) | $ (gasto de modelo con `null ≠ 0`, aviso 80 %) | `estadoPresupuesto(gastado, presupuesto, filasSinCosto)` | sin `dist` (se importa el `.ts`) | el costo de agentes del unit economics: con el modelo apagado, **0 llamadas y coste 0 medido**; una fila sin uso sería `null` y se dice |
| trío (`tools/trio`) | ⛓ orquestador + supervisor; **la única tarea A2A multi-turno** | `Departamento.avanza(s, entrada) → {tipo:'pregunta'}` deja la tarea en `INPUT_REQUIRED` (`orquestador.ts:27-38`; `enlaces.ts:124-131`) | TaskStore del SDK en memoria (lo durable es `AlmacenTrio`) | **la entrevista y la elección son `Departamento`s del trío**: se importan `creaOrquestador`, `AlmacenMemoria`, `creaServicioA2A`, `sirve`, `creaClienteA2A`, `emiteToken`; no hay servidor A2A propio |
| `tools/sala-a2a` | ⛓ aprobación humana sobre un sha256 exacto | `publica` → `registraAprobacion` → `aprobado(s, taskId, sha256)` (`sala.ts:120,148,164`) | no calcula la huella ni persiste | **la cola HIL es un `EstadoSala`**: encolar = `publica`, aprobar/rechazar = `registraAprobacion`, ejecutar exige `aprobado(...)` con la misma huella |
| `tools/capa` | ventana común (React) y freno de un clic | `creaFreno`, `compone` | la ventana exige React | no entra al núcleo; la vista del laboratorio es la del template |
| trayectorias (`scripts/trayectorias/`) | ⛓ traza de forma por corrida | `trayectoria.json` + `npm run trayectorias:ingesta` | solo forma, nunca contenido | el ciclo de operación escribe su trayectoria con `validaTrayectoria` |
| `tools/estratega-360` | términos de la red (rev share, comisión, cap table) · escenarios con choques, dos pérdidas, piso y techo, elección | `validaCaso` (`caso.ts:273`), `estrategiaEnEscenarios(c, rangos, {pesos, topeCaja})` (`estrategia/en-escenarios.ts:29`), `registraEleccion` (`eleccion.ts:113`) | sin marca «supuesto» en el esquema; TAR-17 (memoria del inquilino) sin hacer | **se importa del `dist` y no se toca**: el caso se deriva del expediente y pasa `validaCaso`; cada valor que no viene del expediente va en una lista de supuestos con su origen |
| `new-app` (8 preguntas) | N, O (dolor, costo, solución, flujo, usuario, datos, KPI, destino) | entrevista en Claude Code → `BUSINESS_LOGIC.md` | ningún código la lee | sus 8 preguntas son 8 campos del expediente con su pregunta literal de plantilla |
| analista de producto (`esquema.md` + `verifica-evidencia.mjs`) | N, O (D-nn dolor citado → CU-nn caso de uso) · ⛓ el literal citado existe en la fuente | `verifica(corrida, repo)` exportado (`verifica-evidencia.mjs:337`); `repo` se inyecta | solo mira el repo; exige candidatos y one-pagers | **se importa el verificador** con un `repo` que sirve las respuestas y los segmentos del expediente: E-ESQUEMA, E-CITA, E-GRADO, E-HUERFANO y E-COBERTURA aplican; E-ONEPAGER, E-VETO, E-PUNTUACION, E-BORRADOR y E-INFORME son del portafolio de productos del repo y se declaran no aplicables |
| `tools/plataforma` (t25) | ⛓ contrato único → skills A2A, `tools/list` MCP, `--help` CLI | `Contrato{producto, version, herramientas[]}` → `aSkills`, `aToolsList`, `aAyuda`, `huellaContrato` (`contrato/generadores.ts`) | **su A2A solo enruta `tools/call`**: no hace tareas multi-turno; el alta en `CONTRATOS` exige tocar `contratos/index.ts`, `permisos.ts` y `runtime/tenant.ts` | el contrato de growth-nova vive en la herramienta con el tipo `Contrato` de la plataforma; **la Agent Card sale de `aSkills`** y la sirve el servicio A2A del trío. El alta en el registro de la plataforma queda propuesta (ver el reporte) |
| Turno 25 (la casa) | N, O, V (marca, índice de productos, manifiestos, promesas y nichos) | `.claude/design-systems/turno-25/`, `BUSINESS_LOGIC.md` §1, `productos/*.json`, `docs/goals/landing-nicho-casa.json` | **sin ingresos**: ausentes, no cero | inventario con ruta y huella; su entrevista queda abierta para el laboratorio |

## Lo que NO existía y construye este goal

NOVA como diagnóstico, el kernel bayesiano (no había `lgamma`, Beta incompleta ni Thompson en el repo: buscado el
2026-11-29), la calibración contra una verdad plantada propia, el expediente por inquilino, la entrevista de
descubrimiento, los casos de uso de un cliente, los escenarios que salen de un pre-mortem, la elección en una tarea
A2A, el runbook con actor por paso, la cola HIL sobre la sala y el ratio de automatización.

## Decisiones de esta fase

1. **La entrevista es un `Departamento` del trío.** `pide`/`responde` ya resuelven el `INPUT_REQUIRED` en la misma
   tarea; growth-nova solo decide la siguiente pregunta desde los huecos del expediente.
2. **La Agent Card sale del contrato de la plataforma, servida por el trío.** El tipo `Contrato` y sus generadores son
   de la plataforma; el transporte multi-turno es del trío. Registrar growth-nova en `CONTRATOS` haría que el A2A de la
   plataforma lo anunciara sin poder sostener una tarea de varios turnos: se propone, no se hace.
3. **El Oráculo entra por un puerto.** Sin `dist`, importarlo arrastraría `.ts` y `node:sqlite` al núcleo.
4. **El verificador del analista se importa, no se copia**, con un `repo` inyectado que es el expediente.
5. **El Estratega es una pieza cerrada**: suite 72/72 en verde en este worktree (tras `prepara:gate`: en un worktree
   recién creado `pruebas/estrategia.ts` falla por `tools/conocimiento/dist` sin construir, que no es del código).
