# Growth NOVA

Que una agencia, un despacho o un consultor le diga a una empresa de 1 a 10 personas dónde está su crecimiento y lo opere casi solo, con su marca, sin inventar una cifra.

## Qué hace

- **Entrevista solo lo que falta**, por A2A: una tarea que pregunta, queda en `INPUT_REQUIRED` y recibe la respuesta en la misma tarea. Cada pregunta sale de un hueco del expediente y «no sé» queda ausente, nunca cero.
- **Un expediente por inquilino**: identidad, giro, fuentes inventariadas (CFDI, reuniones, costos, políticas) y respuestas, cada dato con su fuente y su huella. Ninguna pieza vuelve a pedir lo que ya tiene.
- **Casos de uso que se rehacen con cada respuesta**: dolor citado (D-nn) → caso de uso (CU-nn) con el esquema del analista de producto, verificados por su propio verificador.
- **Decide adquisición con un kernel bayesiano determinista**: Beta-Binomial y Gamma-Poisson por canal, Thompson para repartir el presupuesto y pérdida esperada para cerrar un experimento; calibrado contra una verdad plantada.
- **Compara los componentes de un anuncio** (título, texto, descripción, imagen, video, botón, URL o formato) con el mismo kernel: lee la respuesta de Insights desglosada por un componente, con la consulta revisada contra el catálogo de dimensiones del glosario de Meta, y da por componente CTR, conversiones por cada mil impresiones, costo por conversión y ROAS con su rango del 90 %, la probabilidad de ser el mejor y la pérdida esperada. Cada resultado advierte que es correlacional.
- **Analiza una prueba A/B de Meta** (un estudio `SPLIT_TEST`, por ejemplo con el título como variable) con el mismo estimador: lee las celdas del estudio y sus Insights diarios, y da por celda el costo por resultado con su rango del 90 %, la probabilidad de ser la mejor, la pérdida esperada y el cambio del costo frente al control. Pone la regla de Meta (ganador con 65 % o más) junto a la del kernel y dice desde qué día se habría podido decidir con cada una. Como Meta reparte el público al azar, aquí la diferencia sí se lee como causa, dentro de la prueba; cada afirmación sobre Meta va con su cita literal, sacada de su entrada de `tools/glosario-meta` (`CITAS_PRUEBA_AB`).
- **Cuadra lo que Meta se atribuye con las ventas registradas** (la tienda o las facturas del cliente), semana por semana: compras y valor que Meta se atribuye frente a pedidos y ventas registrados, ROAS de Meta y MER (ventas registradas ÷ gasto). Avisa cuando Meta se atribuye más de lo registrado, y no suma filas con configuraciones de atribución distintas. Con el margen de contribución, da el ROAS de equilibrio (1 ÷ margen), la probabilidad de estar arriba de él y lo que queda de cada mil gastados, con un veredicto que distingue lo concluyente (ni con todas las ventas se paga) de lo que depende de la atribución. Cada afirmación sobre Meta va con su cita literal, sacada de su entrada de `tools/glosario-meta` (`CITAS_CONCILIACION`).
- **Finanzas al centavo**: contribución, CAC, LTV, payback, runway y costo de agentes como derivaciones que un verificador re-ejecuta.
- **Diagnóstico NOVA** (Nicho, Oferta, Vehículo, Adquisición) y una **estrategia** cuyo texto solo lleva números de los hechos verificados; lo causal vive en hipótesis con su experimento.
- **Términos de la red probados en los escenarios del pre-mortem**: el Estratega 360 presenta dos o tres opciones con su peor escenario y **quien decide escoge** con su cita.
- **Opera en dry-run**: un runbook con actor por paso; lo irreversible (publicar, enviar, cobrar) espera en una cola de aprobación con huella, y el ratio de automatización se calcula sobre la bitácora.

### Qué no hace

- No escoge por el cliente: presenta opciones y registra la que escoge quien decide, con su cita textual.
- No envía, cobra ni publica: aprobar no es ejecutar; todo queda en dry-run hasta la firma del laboratorio.
- No contesta la entrevista por nadie: en Turno 25 la entrevista queda abierta para el laboratorio.
- No conecta canales de chat externos (Telegram, Slack, WhatsApp): exigen C3 + C4.
- No dice qué componente de un anuncio CAUSA más conversiones: Meta reparte cada componente a quien predice que responderá, así que la comparación es correlacional; la causa pide un experimento con reparto al azar. Tampoco llama a Meta: lee la respuesta que alguien ya bajó.
- No reproduce la confianza que reporta Meta en una prueba A/B: Meta no publica su cálculo, solo que simula la prueba «tens of thousands of times». La probabilidad de ser la mejor del kernel es la cifra análoga, no la misma; si se baja lo que reporta Meta (`/<OBJECTIVE_ID>?fields=results`), se pone al lado.
- No mide incrementalidad: cuadrar lo atribuido con lo registrado no dice cuánto vendió de más la publicidad. Una compra que habría ocurrido sin el anuncio cuenta igual para Meta, y el registro incluye las ventas que no vinieron de Meta; eso lo mide un experimento con grupo de control. Lo dice cada resultado (`ALCANCE_CONCILIACION`).
- No llama a ningún modelo de lenguaje: las preguntas son de plantilla y el narrador con modelo es un puerto apagado (cablearlo es CDC).
- No reimplementa las piezas: las importa (trío, plataforma, Estratega 360, crecimiento-demostrado, asesor de ventas, sala-a2a, pymes-marketing, landing-nicho, el verificador del analista).

## Casos de uso

- **La agencia que revende**, cuando da de alta a un cliente nuevo: sube su paquete de fuentes y abre la entrevista con su marca; recibe los casos de uso del cliente mientras contesta.
- **El dueño de la empresa**, cuando contesta el pre-mortem («imagine que dentro de un año esto salió mal»): ve sus choques estructurados, pone sus pesos y escoge entre las opciones con su peor escenario a la vista.
- **El laboratorio**, desde Claude Code Remote Control: lista la cola de aprobaciones y aprueba o rechaza por huella; una huella distinta se rechaza.
- **Turno 25 (la casa)**: su inventario sale del repo (marca, índice de productos, manifiestos, promesas); sus ingresos quedan ausentes y su entrevista, abierta.

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18`.
- **Dependencias del sistema**: ninguna fuera de Node; `zod` 4.6.1 y, para el A2A, el peer opcional `@a2a-js/sdk` 1.3.0.
- **CPU, GPU y memoria**: medido el 2026-11-29 en esta máquina: la calibración de 1,000 réplicas tarda 450 ms; la asignación de 200 réplicas × 26 semanas, 3.2 s; la estrategia en escenarios del caso derivado, 0.9 s. Sin GPU.
- **Latencia y memoria del análisis de anuncios**: medido el 2026-12-06 en esta máquina (AMD Ryzen 7 5700G, 16 hilos, WSL2; Node 26.13.1, PGlite 0.5.8, SDK de A2A 1.3.0), con sintéticos de 30 anuncios × 5 títulos × 90 días (componentes), 3 celdas × 14 días (prueba A/B) y 20 conjuntos × 90 días (conciliación). Percentil de rango más cercano. Cifras en ms, p50 / p95 / máximo:

  | Skill | Con el agente arriba, desde el cliente (n = 40) | De eso, el análisis | Un proceso por pedido, como el CLI (n = 10) | Memoria residente máxima de ese proceso |
  |---|---|---|---|---|
  | Componentes | 83.7 / 89.9 / 90.0 | 69.3 / 74.5 / 76.1 | 824 / 835 / 835 | 420 MB |
  | Prueba A/B | 102.7 / 124.4 / 125.2 | 95.0 / 116.0 / 117.2 | 833 / 854 / 854 | 399 MB |
  | Conciliación | 10.4 / 12.5 / 15.2 | 3.7 / 4.6 / 5.6 | 734 / 786 / 786 | 395 MB |

  Con el agente arriba, el análisis es lo que pesa; leer el lote tarda hasta 11 ms y anotar la entrega, 2 ms. Las 40 muestras van tras 5 de calentamiento por skill. En un proceso por pedido, unos 300 ms quedan fuera del comando (arrancar Node, cargar los módulos y cerrar al salir) y unos 400 ms, dentro del comando pero fuera del agente: abrir la base, levantar el agente, leer su tarjeta y cerrarlo. Con n = 10, el p95 es el máximo. El primer comando en un `GROWTH_NOVA_HOME` nuevo crea la base (el initdb de PGlite): 2.3 s y 806 MB de memoria residente, una vez. Con la base creada, cargar el lote de componentes (13,500 filas, 5.5 MB) tarda 0.8 s y llega a 446 MB (una sola medición de cada una). Las cifras valen para ese tamaño: con el export real se vuelve a medir con `node tools/growth-nova/evidencia/p95-anuncios.ts`, que escribe `evidencia/p95-anuncios.json` con la máquina, las versiones, la huella del código y el desglose por etapa leído de las trazas. No hay umbral: lo fija el laboratorio al ver la cifra.
- **Servicios externos**: ninguno. El A2A escucha solo en `127.0.0.1`.
- **Variables de entorno**: `GROWTH_NOVA_HOME` (dónde guarda el CLI la cola HIL; opcional, por omisión `~/.growth-nova-lab`).
- **Almacenamiento**: en memoria durante la corrida; el CLI escribe la cola HIL en `GROWTH_NOVA_HOME` (`cola-<inquilino>.json`) y se borra borrando ese archivo. Las pruebas escriben paquetes de estrategia en un temporal (`mkdtemp`).
- **Salida del perímetro (C4)**: nada sale de la máquina. Las palabras de los clientes de un inquilino (segmentos de reunión, respuestas literales) viven en su expediente; el supervisor rechaza un paquete que las lleve. Exponer el A2A a un socio o a internet es gate humano con C3 + C4: la AISIA firmada el 2026-11-29 (`.claude/gobernanza/AISIA-growth-nova.md`, con su C3 dentro) cubre solo el laboratorio en loopback.

## Instalar

En el monorepo: `npm run prepara:gate` construye todas las herramientas en orden. Solo esta: `npm --prefix tools/growth-nova run build`.

## Uso

- **Núcleo** (`@tu-scope/growth-nova`): `expedienteNuevo`, `inventariaPaquete`/`inventariaCasa`, `departamentoEntrevista` (un `Departamento` del trío), `casosDeUso`, `posterioresDe`/`decideCanales`, `consultaDeComponente`/`leeComponentes`/`analizaComponentes`, `consultaDePruebaAB`/`leePruebaAB`/`analizaPruebaAB`, `consultaDeVentasMeta`/`leeVentasMeta`/`leeRegistro`/`concilia`, `roasDeEquilibrio`/`rentabilidad`, `unitEconomics`, `presentaOpciones`, `diagnostica`, `redactaEstrategia`, `supervisorGrowth`, `corre` (el ciclo), `colaNueva`/`encola`/`decideHil`.
- **Contrato** (`CONTRATO_GROWTH_NOVA`): el tipo `Contrato` de `tools/plataforma`; la Agent Card, el `tools/list` y el `--help` salen de él (`aSkills`, `aToolsList`, `aAyuda`).
- **A2A** (`./a2a`): `manejadorGrowth` sobre `creaServicioA2A` del trío; skills `growth-nova.entrevista`, `.casos_de_uso`, `.estrategia`, `.siguiente_decision`.
- **Laboratorio** (`./laboratorio`): `corrida()` corre los dos inquilinos de punta a punta; `cobertura()` y `asignacion()` miden el kernel contra la verdad plantada.
- **CLI** (Remote Control): `node tools/growth-nova/dist/cli.js cola --inquilino turno-25` y `node tools/growth-nova/dist/cli.js aprueba <huella> --inquilino agencia-lumbre --accion aprobar --persona <id>` (en seco salvo `--aplicar --confirmada-por <id>`).
- **CLI de componentes**: `node tools/growth-nova/dist/creativos/cli.js consulta --dimension title_asset` imprime la consulta de Insights a pedir (sin token ni llamada); `node tools/growth-nova/dist/creativos/cli.js analiza --entrada respuesta.json --dimension title_asset --accion offsite_conversion.fb_pixel_purchase --salida analisis.json` analiza la respuesta guardada. `--ausente-es-cero` solo si la acción estuvo medida todo el periodo: Meta omite las acciones sin ocurrencias.
- **CLI de pruebas A/B**: `node tools/growth-nova/dist/creativos/cli.js consulta-ab` imprime las lecturas (celdas del estudio, Insights diarios y, opcional, lo que reporta Meta); `node tools/growth-nova/dist/creativos/cli.js analiza-ab --entrada prueba.json --accion offsite_conversion.fb_pixel_purchase --control <celda> --salida celdas.json --evolucion evolucion.json` analiza un JSON `{celdas, insights}` ya bajado.
- **CLI de ventas**: `node tools/growth-nova/dist/creativos/cli.js consulta-ventas` imprime lo que hay que bajar de Meta (gasto, compras y valor por conjunto y día, con `attribution_setting`); `node tools/growth-nova/dist/creativos/cli.js concilia --insights meta.json --registro ventas.json --accion offsite_conversion.fb_pixel_purchase --margen 0.4 --salida semanas.json` cuadra semana por semana. El registro es `{desde, hasta, ventas: [{fecha, total, pedidos}]}`: el periodo que la exportación cubre completo (un día sin ventas dentro de él cuenta como cero), validado con zod. `--margen` es el de contribución: lo que queda de cada venta tras el costo del producto, el envío y las comisiones, sin los anuncios.

## Pruebas

`npm --prefix tools/growth-nova run prueba`: el kernel contra valores cerrados, la estructura (L01, L02) y los lazos L03–L26 del grafo `docs/goals/growth-nova-grafo.json`, cada uno con una contraprueba que rompe lo vigilado y tiene que ponerlo en rojo; y los componentes del anuncio (`pruebas/creativos.ts`): con reparto al azar el análisis recupera la verdad plantada, y con el reparto de Meta la misma comprobación cae; y la prueba A/B (`pruebas/prueba-ab.ts`): con el público repartido al azar recupera la mejor celda plantada y el cambio real frente al control, en una prueba informal la misma comprobación cae, y en una prueba A/A los rangos cubren el cero; y la conciliación de ventas (`pruebas/conciliacion.ts`): cuadra semana por semana al centavo, la alarma se prende cuando Meta cuenta compras de más y no sin ellas, los cuatro veredictos salen con su verdad plantada, el rango del ROAS cubre el plantado, y con 20 % o 90 % de incrementalidad plantada el cuadre sale idéntico (el límite, probado). Corre en `npm run prueba:tools`.

## Cambios

- 0.1.0 (2026-11-29): primera versión, del goal `docs/goals/growth-nova.md`.
- 2026-12-04, sin versión nueva: `metaDeClientes` daba metas falsas con más de ~745 interesados esperados por canal y periodo (el Poisson de Knuth se desbordaba: con 3,000 esperados sorteaba ~745). El muestreador del kernel trae ahora `poisson(media)`, exacto con cualquier media; con media ≤ 500 sortea igual que antes, así que nada de lo ya calibrado cambia.
- 2026-12-04, sin versión nueva: componentes del anuncio (`src/creativos/`, CLI `dist/creativos/cli.js`) con el kernel y el catálogo de dimensiones del glosario de Meta; generador sintético con verdad plantada y reparto de Meta (`sinteticos/creativos.ts`).
- 2026-12-04, sin versión nueva: prueba A/B de Meta (`src/creativos/estudio-ab.ts`, CLI `consulta-ab`/`analiza-ab`) con el estimador de los componentes (`estimaGrupos`), la regla de Meta junto a la del kernel y la evolución día por día; generador sintético de una prueba de títulos con reparto al azar, informal o A/A (`sinteticos/estudio-ab.ts`).
- 2026-12-04, sin versión nueva: conciliación de lo que Meta se atribuye con las ventas registradas y ROAS de equilibrio (`src/creativos/conciliacion.ts`, CLI `consulta-ventas`/`concilia`); generador sintético con incrementalidad plantada y compras repetidas (`sinteticos/ventas.ts`).
