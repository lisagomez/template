# Estudio de dashboards

Pides la vista que necesitas en una frase y la ves en segundos, con cada cifra sacada de una métrica gobernada y con su procedencia a un clic.

## Qué hace

- **Regenera un tablero desde una frase** editando una especificación declarativa (`estudio.dashboard/1`), validada por esquema y por el catálogo, y versionada: cada cambio es una versión que se puede deshacer, comparar con otra (componentes y cifras) o fijar como oficial.
- **Muestra «lo que entendí» antes de aplicar**: tipo de instrucción, métricas, dimensiones, filtros, periodo y los componentes que toca. Quien dirige corrige con otra frase o con clics; las dos vías editan la misma especificación.
- **Responde a seis tipos de instrucción**: crear (KPI, tendencia y desglose), modificar (solo el componente afectado), filtrar (filtros globales como chips), analizar (descompone una variación en mezcla y tasa, volumen y precio, y deja un hallazgo con cifras), explicar (la definición de la capa) y alertar (una regla que pide confirmación).
- **Toda cifra sale de la capa semántica** (MetricFlow) por nombre de métrica, con la definición, el dueño, los filtros que aplicaron y el SQL que compiló la capa.
- **Detecta señales de growth** recorriendo frecuencia, valor, retención y riesgo por entidad y por origen, con umbrales estadísticos declarados (z robusto ≤ −3, brecha ≥ 10 pp o 15 %, crecimiento sobre la mediana con riesgo sobre el p75), las diagnostica con consultas y propone experimentos priorizados por ICE.
- **Las mismas herramientas como CLI** (`estudio-dashboards`) para cualquier otro agente o persona.
- **Métricas de una fuente que llega ya agregada** (las de Jira, spec 021). Una métrica declara en su `meta`:
  - **su nivel** (`grano`): solo se consulta agrupada por él, y no se suma en el cliente;
  - **de cuándo son sus datos** (`frescura`): su componente lleva la fecha y la marca de desactualizada pasadas sus
    horas;
  - **que su fuente cambia sin reconstruir la capa** (`fuente`): esa consulta no se guarda en caché.

### Qué no hace

- No dibuja HTML ni escribe SQL: el agente edita la especificación y pide métricas por nombre. Un parche que toca un componente que la instrucción no pidió se rechaza entero.
- No inventa cálculos: si lo pedido no existe en el catálogo, lo dice y ofrece proponer la métrica como diff del YAML semántico; no sustituye por una parecida.
- No suma en el cliente lo que no suma (clientes distintos, razones, fotos de inventario) ni usa una métrica con desfase sobre un periodo de varios meses: al analizarla, descompone su métrica base contra el año anterior y lo dice.
- No envía nada: una alerta registrada no tiene canal; `proponer_metrica` no abre ningún PR ni toca el proyecto dbt.
- No guarda en Supabase: las versiones y alertas van por un puerto (memoria o archivo).

## Casos de uso

- **Quien dirige una empresa**, cuando necesita una vista que hoy le pide a un analista («margen por región sin mayoreo, resalta las tiendas debajo del 23 %»): la ve en segundos, con lo que el agente entendió a la vista antes de aplicarla (spec `docs/goals/estudio-dashboards.md`, §MISION).
- **Quien dirige un área**, cuando una cifra cambió y quiere saber por qué («¿por qué cayó el margen en julio?», «¿por qué estas tiendas bajaron?» sobre una selección del mapa): un hallazgo que separa mezcla y tasa con cifras de sus consultas.
- **Growth y operación**, cada vez que abren el tablero: las señales que pasan su umbral, ligadas a las tiendas del mapa, con hipótesis, experimento, métrica guía y guardarraíl.
- **Otro agente o una persona en la terminal**, cuando quiere consultar o editar la misma capa sin el lienzo: el CLI, en seco por defecto.
- **Otro proyecto del repo con capa MetricFlow** (soporte-sap, clinica-dental), cuando quiere preguntarle a su capa: el núcleo no sabe de ninguna empresa; se midió sobre `tools/soporte-sap/semantica` sin cambiar una línea del núcleo.

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18` (`engines.node`).
- **Dependencias del sistema**: para el adaptador de MetricFlow, Python 3.12 por `uv` con el lock con hashes `semantica/requirements.lock` (dbt-core 1.12.5, dbt-duckdb 1.11.0, duckdb 1.5.5, dbt-postgres 1.11.0, dbt-metricflow 0.15.0 → metricflow 0.213.0). El núcleo no necesita ninguna (solo `zod` 4.6.1).
- **CPU, GPU y memoria**: sin GPU. El proceso de MetricFlow sobre golfo_norte ocupa 216–227 MB de RSS (observado con `ps` el 2026-10-20); arranca en ~0.45 s y una consulta en frío tarda p95 33 ms (medición del 2026-10-20, `docs/goals/estudio-dashboards-medicion/`). Con `procesos: 3` (el lienzo y la medición) son tres: 212, 182 y 178 MB de RSS, ~570 MB juntos (`ps`, 2026-10-20), y regenerar un tablero con un filtro nuevo baja de p50 354 a 141 ms. CPU: no medido.
- **Servicios externos**: OpenRouter, solo para el agente (`./openrouter`); el núcleo, el CLI sin `agente` y el adaptador de MetricFlow no llaman a ninguno.
- **Variables de entorno**: `OPENROUTER_API_KEY` (subcomando `agente` del CLI), `ESTUDIO_MF_VENV` (entorno de Python alterno, opcional); el laboratorio: `ESTUDIO_GN_DATOS`, `GN_DATOS`, `GN_DUCKDB`, `GN_DBT_TARGET`.
- **Almacenamiento**: el entorno de Python en `~/.cache/estudio-dashboards-semantica/venv-<huella del lock>` (362 MB el 2026-10-20); la base DuckDB del laboratorio en `~/.cache/estudio-dashboards-semantica/golfo_norte/` (29 MB); versiones, alertas y gasto en el almacén que se configure (`~/.estudio-dashboards/<nombre>` en el CLI); `target/` y `logs/` del proyecto dbt, ignorados por git. Se borra quitando esas carpetas.
- **Salida del perímetro (C4)**: el agente manda a OpenRouter el prompt (catálogo de métricas con sus dominios), la especificación del tablero y la instrucción. En el laboratorio los datos son ficticios (Distribuidora Golfo Norte) y no hay decisión C4 de por medio; con datos reales hace falta una antes de encender el agente. Las cifras y las tablas no salen de la máquina.

## Uso

```ts
import { cargaCatalogo, consultor, ejecutaHerramienta, interpreta, memoriaVersiones, memoriaAlertas } from '@tu-scope/estudio-dashboards'
import { puertoMetricFlow } from '@tu-scope/estudio-dashboards/metricflow'
import { modeloOpenRouter } from '@tu-scope/estudio-dashboards/openrouter'

// `procesos` (por defecto 1): varios lectores en paralelo, solo sobre un perfil de solo lectura.
const puerto = puertoMetricFlow({ proyecto: 'ruta/al/proyecto-dbt', perfiles: 'ruta/al/proyecto-dbt', procesos: 3 })
const ctx = { consultor: consultor(puerto, await cargaCatalogo(puerto)), versiones: memoriaVersiones(), alertas: memoriaAlertas(), fechaCorte: '2026-09' }
await ejecutaHerramienta(ctx, 'consultar_metricas', { metricas: ['ventas_netas'], agrupar: ['tienda__region'], periodo: { desde: '2026-01', hasta: '2026-09' } })
```

Subpaths: `.` (núcleo: esquema, validación, parches, versiones, consultor, resolver, análisis, señales, alertas, propuestas, herramientas, agente), `./metricflow` (adaptador de proceso), `./openrouter` (modelo pineado, razonamiento y proveedor explícitos; `conReserva` repite con razonamiento propio si la respuesta trunca), `./almacenes/archivo`, `./evolucion` (genes y cápsulas de la spec 022: formatos, revisión contra el dominio del Estudio, clave de equivalencia y carga de los genes de `genes/` con la firma del laboratorio; el libro de la capa de cada cliente, con su historia; estrategia y topes; aplicar una cápsula a un plan, su radio de impacto, el benchmark del paquete y la sombra sobre la historia; la corrección con código de razón; la capa vigente de un cliente, que el agente aplica por su gancho `ajustaPlan`; la regla de tres: la evidencia anonimizada que da cada capa y la propuesta de gene del paquete. El núcleo del Estudio no lo importa, y `./evolucion` no carga el trío: el departamento `evolucion` lo arma `dist/evolucion/trio/laboratorio.js`, con las reglas de `reglas/evolucion.json`, y `dist/evolucion/trio/activa.js` activa y revierte con la aprobación vigente del trío; el departamento `evolucion-paquete` lo arma `dist/evolucion/trio/paquete-laboratorio.js`, con las reglas de `reglas/evolucion-paquete.json`; y `dist/evolucion/trio/hermes.js` es la puerta A2A de una vertical de Hermes, en 127.0.0.1: propone cápsulas al departamento `evolucion` con las mismas reglas que una persona, y no aprueba ni activa). La huella que firma el laboratorio: `npm --prefix tools/estudio-dashboards run huella:gene -- genes/<archivo>.json`.

### CLI

`estudio-dashboards <subcomando> --config <archivo.json> [--entrada '<json>'] [--aplicar] [--confirmada-por <nombre>]`, con `listar_metricas`, `describir_metrica`, `consultar_metricas`, `leer_dashboard`, `editar_dashboard`, `analizar_variacion`, `ver_senales`, `crear_alerta`, `proponer_metrica`, `comparar_versiones`, `volver_version`, `fijar_oficial` y `agente "<instrucción>" --tablero <t>`. Lo que escribe va en seco salvo `--aplicar`. Códigos: 0 bien · 2 uso · 3 rechazo del esquema o del catálogo · 4 falla de la capa · 5 modelo no disponible. Grado: **no medido**.

## Laboratorio

`laboratorio/` trae el proyecto dbt `golfo_norte` (datos ficticios; los 7 CSV fuera de git en `.datos/`, fijados por sha256 en `datos.json`), su configuración (`estudio.config.json`, `perfil.json`, `geografia.json`, tableros base) y:

- `corre.mjs`: verifica los hashes, `dbt build`, `mf validate-configs` y la tabla de cifras (propuesta · MetricFlow · conteo directo).
- `catalogo.mjs`: la foto del catálogo que usan las pruebas y el set de referencia.
- `segundo-catalogo.mjs`: el Estudio sobre la capa de soporte-sap, sin tocar el núcleo.

`evaluacion/` tiene el contrato del set de referencia, el set congelado (100 preguntas, huella en `set-referencia.sha256`), el set v2 adjudicado por un revisor independiente y ciego (`set-referencia-v2.json`, `ADJUDICACION.md`), su validador y `mide.mjs` (medición con el LLM real, con tope de gasto).

## Pruebas

`npm --prefix tools/estudio-dashboards run prueba`: 105 pruebas (2026-12-27, fase 6; 100 con la fase 4, 95 con `sin_conflicto` v2, 94 con la fase 3, 83 con la fase 2, 61 el 2026-12-26 y 51 el 2026-10-22). Cubren los casos malos (métrica inventada, dimensión inválida, SQL libre, filtro fuera de dominio, parche que toca de más), versiones, consultor, resolver (también con respuestas desordenadas y con dos procesos reales), narración con cifras respaldadas, alertas, propuestas, agente con modelo doble (incluido el canario de contaminación del set), CLI (paridad y códigos) los formatos de la evolución (siembras del gene y de la cápsula, firma y clave de equivalencia), su fase 2 (el libro que se rompe al editarlo, la sombra y el benchmark, el trío que juzga una corrección de golfo_norte y el banco de datos personales contra `anonimiza` de Soporte SAP), su fase 3 (activar con la aprobación vigente, un byte cambiado que no entra, la misma instrucción que sale bien a la primera con el modelo doble, revertir y el gene del paquete que cede ante la cápsula del cliente), su fase 4 (`harden` y `balanced`, la recurrencia que va a una persona y la corrección sin gene que no cambia la capa), su fase 6 (una vertical simulada de Hermes que propone por A2A: cada cápsula sale igual que por la app de la persona, la vertical no aprueba, no responde ni ve lo ajeno, tiene su tope, y nada escribe hacia ella) y, si están el entorno y los datos, la capa real (tablero, las 3 señales sembradas y el análisis de julio).

## Mediciones

Del 2026-10-20, en `docs/goals/estudio-dashboards-medicion/`: tabla de cifras (`cifras.md`), regeneración de los datos con semilla (`regeneracion.json`), precisión del agente por nivel y por tipo (`medicion-*.json`), libro de llamadas con el gasto (`llamadas.jsonl`) y el segundo catálogo (`segundo-catalogo.json`). Del 2026-12-27, la historia de golfo_norte: `mide.mjs --solo desarrollo --vueltas` guarda el plan de cada respuesta de desarrollo (`medicion-voz-desarrollo-historia-v3.json`, US$0.0130) y `laboratorio/historia.mjs` la pasa al libro de la capa del laboratorio (`laboratorio/capa/`). La partición retenida no se guarda: está a ciegas.

## Cambios

- 0.1.0 (2026-10-20): primera versión, en laboratorio.
- Sin versión nueva (2026-12-26): `./evolucion` y `genes/`, fase 1 de la spec 022 (`.claude/specs/022-evolucion-por-genes/`). Todavía no cambia ninguna conducta del Estudio.
- Sin versión nueva (2026-12-27): fase 2 de la spec 022. Trae el libro de la capa y la historia de golfo_norte, el departamento `evolucion` del trío con `reglas/evolucion.json` (su CDC espera la firma) y la acción `corregir` del lienzo. El `build` construye primero el trío. El laboratorio firmó el gene `sustituye-metrica@1` y el CDC de las reglas el mismo día. Todavía no cambia la conducta del agente: aprobar y activar son de la fase 3.
- Sin versión nueva (2026-12-27): fase 3 de la spec 022. Una persona aprueba la cápsula sobre su huella y se activa como versión nueva de la capa del cliente; el agente aplica la capa vigente después del modelo (`ajustaPlan`, opcional: sin él, el Estudio hace lo de siempre) y revertir escribe otra versión. `Vuelta` gana `ajustes`. Las reglas del Supervisor no cambian.
- Sin versión nueva (2026-12-27): fase 5 de la spec 022, la regla de tres. Cada activación y cada reversión avisan al conteo central de la plataforma (`avisa`). Con tres clientes, el departamento `evolucion-paquete` del trío del laboratorio arma la propuesta de gene del paquete con la evidencia anonimizada en cada capa, y su Supervisor la juzga con `reglas/evolucion-paquete.json` (CDC firmado por el laboratorio el mismo día). La prueba de punta a punta vive en la plataforma (`tools/plataforma/pruebas/evolucion-regla-de-tres.ts`), con su conteo real en PGlite: la plataforma ya depende del `dist` del Estudio, y del otro lado las dos quedaban en ciclo.
- Sin versión nueva (2026-12-27): `reglas/evolucion.json` versión 2 (CDC firmado por el laboratorio el mismo día). `sin_conflicto` escala a una persona también cuando la cápsula sale de la misma métrica que una activa hacia otra distinta, no solo en sentido contrario.
- Sin versión nueva (2026-12-27): fase 4 de la spec 022. La estrategia del cliente (`balanced` o `harden`) se declara en su capa (`estrategia.json`) y la leen el trío y el activador; una que no es de las dos se rechaza sin anotar. La recurrencia va a una persona sin crear otra cápsula. Las reglas del Supervisor no cambian.
- Sin versión nueva (2026-12-27): fase 6 de la spec 022. Una vertical de Hermes propone cápsulas por A2A (`dist/evolucion/trio/hermes.js`, local): la vertical y el inquilino salen de la credencial firmada, solo abre `pide` al departamento `evolucion`, la cápsula lleva su autor (`hermes-<vertical>`), tiene un tope de 2 por día y cliente, y el libro asienta lo que decidió el Supervisor, como en la app. Las reglas del Supervisor no cambian, y nada escribe hacia Hermes.
