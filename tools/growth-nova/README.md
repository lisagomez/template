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
- **Analiza el export de Meta de un cliente real**, por workspace y por A2A (PRP-024): el laboratorio carga el export (y, para la conciliación, el registro de ventas y el margen por escrito) con el CLI en el workspace del cliente, dentro de su agencia, y el agente A2A en `127.0.0.1` corre los tres análisis de arriba y devuelve solo agregados, con el glosario de la entrega. Cada entrega queda registrada con sus huellas, y `anuncios-verifica` la re-ejecuta y dice si se reproduce. El plazo de cada lote se fija al cargarlo; solo se alarga antes de vencer, con la petición escrita del cliente y una constancia, y cada comando avisa de los vencidos. Al borrar, se busca el contenido del lote en cada archivo de la base, WAL incluido, y queda una constancia con huellas y conteos; con el lote se van sus paquetes de la carpeta del workspace, y un lote sin testigos propios sale «NO verificable», nunca verificado. Cada pedido deja una traza sin contenido.
- **Trae de Meta, en solo lectura, las mismas consultas que el análisis lee del export**, por ahora solo en workspaces ficticios (PRP-026).
  - **Conectar**: `anuncios-conecta` conecta un workspace a una cuenta publicitaria con el token de un usuario del sistema. Comprueba contra Meta que los permisos concedidos sean exactamente los declarados (`ads_read`; `public_profile`, que Meta agrega a todo token, no cuenta) y que el token alcance una sola cuenta, la declarada.
  - **Traer**: `anuncios-trae` pide cada consulta con el periodo explícito, página por página, solo por GET a una lista cerrada de rutas, con la versión fijada (`v27.0`) y `appsecret_proof`. Lo carga por el mismo camino que un export: mismos lectores y mismas huellas. El lote dice de dónde vino: la conexión, la consulta, la versión pedida y la que sirvió Meta.
  - **Desconectar**: `anuncios-desconecta` borra el archivo del token y deja una constancia.
  - **Cómo se probó**: contra un Meta simulado en `127.0.0.1`, y una vez contra la cuenta sandbox del laboratorio (`evidencia/sandbox-meta.json`, 2026-12-12).
- **Propone qué hacer con los anuncios de una clínica dental**, por ahora solo con clínicas sintéticas (PRP-025). La skill A2A `anuncios_propuestas` lee los lotes del workspace y las órdenes abiertas, y aplica el catálogo cerrado de `catalogo/propuestas.json`, con los umbrales medidos contra la verdad plantada. Los lotes son el export semanal por anuncio y, si los hay, la clínica con su registro y su margen, el embudo por campaña, los componentes y la prueba A/B.
  - **Qué sale**: a lo más tres propuestas para aprobar, cada una con su evidencia, su efecto con rango, sus banderas y la cifra que la refutaría; o «seguir midiendo».
  - **Antes de que salga**, el supervisor re-ejecuta la entrega y la juzga.
  - **Cada entrega queda en el registro** con la huella del catálogo, sus lotes y las órdenes que leyó. `verifica` la reproduce, y con otro catálogo dice «no coincide».
  - **Se decide una por una**: el CLI del laboratorio lista las propuestas de la última entrega y registra lo que decidió la clínica, por la huella exacta de cada propuesta y con el escrito que cita su id corto. Al aprobar, escribe la orden en modo manual (los pasos para el Administrador de anuncios, con cada valor de y para) en la carpeta del workspace. El paquete trae el mensaje para la clínica, que la agencia manda a mano.
  - **Sigue cada orden con el export siguiente**: dice si se ve aplicada, leído del export (un anuncio pausado deja de tener impresiones; un presupuesto cambiado se ve en el gasto diario) o «no se puede saber con este export» cuando no lo muestra (la agenda de la clínica, un estudio con grupo de control). Y aplica tal cual la regla que la propuesta fijó al aprobarse: con el rango al nivel del catálogo (95 %), se sostiene, se refuta o no es concluyente. Todo seguimiento lleva «antes y después, no causa». Lo no decidido queda superado con el lote siguiente.
  - **La vista del laboratorio** (`/laboratorio-cerebro-anuncios`, en la app del template; su README está en `src/features/cerebro-anuncios`): el mismo cerebro sobre una clínica sintética, semana por semana. Las propuestas salen con el semáforo del catálogo, se decide con el mismo seco de `anuncios-decide`, se simula lo que la clínica aplica y, con la semana siguiente, se ve el seguimiento. Cada cifra de la página sale de la entrega (`VistaDelCerebro`, `tableroDe`).
- **Finanzas al centavo**: contribución, CAC, LTV, payback, runway y costo de agentes como derivaciones que un verificador re-ejecuta.
- **Diagnóstico NOVA** (Nicho, Oferta, Vehículo, Adquisición) y una **estrategia** cuyo texto solo lleva números de los hechos verificados; lo causal vive en hipótesis con su experimento.
- **Términos de la red probados en los escenarios del pre-mortem**: el Estratega 360 presenta dos o tres opciones con su peor escenario y **quien decide escoge** con su cita.
- **Opera en dry-run**: un runbook con actor por paso; lo irreversible (publicar, enviar, cobrar) espera en una cola de aprobación con huella, y el ratio de automatización se calcula sobre la bitácora.

### Qué no hace

- No escoge por el cliente: presenta opciones y registra la que escoge quien decide, con su cita textual.
- No envía, cobra ni publica: aprobar no es ejecutar; todo queda en dry-run hasta la firma del laboratorio.
- No contesta la entrevista por nadie: en Turno 25 la entrevista queda abierta para el laboratorio.
- No conecta canales de chat externos (Telegram, Slack, WhatsApp): exigen C3 + C4.
- No dice qué componente de un anuncio CAUSA más conversiones: Meta reparte cada componente a quien predice que responderá, así que la comparación es correlacional; la causa pide un experimento con reparto al azar. Tampoco llama a Meta: lee la respuesta que alguien ya bajó o que trajo `anuncios-trae` en un workspace ficticio.
- No conecta a Meta el workspace de un cliente real. Con un cliente sigue D-2: el cliente baja su export. Solo conectan los workspaces ficticios del registro del repo (`datos/inquilinos/`), así que uno de la carpeta del laboratorio no conecta aunque se diga ficticio. Abrir la conexión es un cambio de código, sin bandera que lo haga. La revisión de la AISIA que lo permite está firmada desde el 2026-12-13 (anexo A de `.claude/gobernanza/AISIA-growth-nova-anuncios.md`), pero antes de abrir pide la verificación del negocio del laboratorio ante Meta, el acceso avanzado a `ads_read` y el nivel de la API para anunciantes reales (DM-1), volver a comprobar permisos y cuenta en cada `trae` (DM-4), un usuario de Linux aparte para el token (DM-5) y el acuerdo del cliente. Tampoco escribe en Meta: solo hace GET, y no conecta un token con un permiso de más. Por eso no pide informes asíncronos, que son un POST: una consulta demasiado grande se detiene y pide un periodo más corto.
- No convierte lo traído de la sandbox en prueba con datos reales. La sandbox no entrega anuncios ni gasta. Valida la forma de las consultas, los permisos, la versión, los errores y los límites. No valida el volumen, las cifras ni que lo traído coincida con el export del Administrador de anuncios. Medido el 2026-12-12: las cuatro consultas de Insights responden sin filas, y la prueba A/B no se pudo medir.
- No guarda el token en la base ni lo muestra. Vive en un archivo 600 de `GROWTH_NOVA_HOME/secretos/` que una persona escribe en otra terminal con `read -rsp`, y la base guarda solo su huella. No lo acepta por argumento ni por variable de entorno, y no lo revoca en Meta: eso lo hace una persona.
- No reproduce la confianza que reporta Meta en una prueba A/B: Meta no publica su cálculo, solo que simula la prueba «tens of thousands of times». La probabilidad de ser la mejor del kernel es la cifra análoga, no la misma; si se baja lo que reporta Meta (`/<OBJECTIVE_ID>?fields=results`), se pone al lado.
- No mide incrementalidad: cuadrar lo atribuido con lo registrado no dice cuánto vendió de más la publicidad. Una compra que habría ocurrido sin el anuncio cuenta igual para Meta, y el registro incluye las ventas que no vinieron de Meta; eso lo mide un experimento con grupo de control. Lo dice cada resultado (`ALCANCE_CONCILIACION`).
- No llama a ningún modelo de lenguaje: las preguntas son de plantilla y el narrador con modelo es un puerto apagado (cablearlo es CDC).
- No usa todavía los datos de un cliente real. La AISIA de datos reales está firmada desde el 2026-12-12 (`.claude/gobernanza/AISIA-growth-nova-anuncios.md`), pero antes del primer cliente faltan el contrato del producto con `/new-app` y que el cliente acepte por escrito el uso de sus datos (D-5). Hoy corre con sintéticos.
- No dice que una orden causó lo que vino después: el seguimiento compara antes y después, y la temporada también mueve las cifras. Tampoco supone que una orden se aplicó porque alguien lo dice: lo que el export no muestra queda en «no se puede saber». Y con una semana de datos, la mayoría de los seguimientos salen «no concluyente» (`evidencia/seguimiento-cerebro.json`): se dice así, no se adivina.
- No propone todavía a una clínica real: la skill de propuestas abre solo workspaces ficticios. La revisión de la AISIA para el vertical dental (anexo B de `.claude/gobernanza/AISIA-growth-nova-anuncios.md`) y el CDC del catálogo 0.3.0 (`BITACORA-CDC.md`) están firmados desde el 2026-12-13, pero antes de la primera clínica faltan el contrato, el acuerdo con la clínica, la regla `deny` de la carpeta de los workspaces (DD-5), que la carga acepte solo la etapa «contacto» (DD-1) y el cambio que abra el código a ese inquilino. Tampoco aplica nada en Meta: lo aprobado sale como una orden manual que ejecuta la clínica o la agencia, y el agente no puede escribir una decisión ni una orden. Y la vista del laboratorio no abre las cifras de una clínica real: crea cada clínica con un inquilino ficticio y rechaza un workspace que no lo sea (pregunta 6 del PRP-025).
- No respalda la base del análisis de anuncios: un respaldo sobreviviría al borrado al vencer el plazo (decidido el 2026-12-06). Tampoco prorroga un lote vencido: se borra.
- No borra el detalle de los errores al borrar un lote: `errores.jsonl` es del workspace, y se va cuando se borra el workspace.
- No imprime una cifra ni un nombre del cliente: en pantalla van ids, huellas, conteos y rutas, y el detalle de un error va a la carpeta del workspace.
- No reimplementa las piezas: las importa (trío, plataforma, Estratega 360, crecimiento-demostrado, asesor de ventas, sala-a2a, pymes-marketing, landing-nicho, el verificador del analista, el glosario de Meta).

## Casos de uso

- **La agencia que revende**, cuando da de alta a un cliente nuevo: sube su paquete de fuentes y abre la entrevista con su marca; recibe los casos de uso del cliente mientras contesta.
- **El dueño de la empresa**, cuando contesta el pre-mortem («imagine que dentro de un año esto salió mal»): ve sus choques estructurados, pone sus pesos y escoge entre las opciones con su peor escenario a la vista.
- **El laboratorio**, desde Claude Code Remote Control: lista la cola de aprobaciones y aprueba o rechaza por huella; una huella distinta se rechaza.
- **Turno 25 (la casa)**: su inventario sale del repo (marca, índice de productos, manifiestos, promesas); sus ingresos quedan ausentes y su entrevista, abierta.
- **La agencia con un cliente que anuncia en Meta**, cuando el cliente le manda su export: el laboratorio lo carga en el workspace del cliente, pide el análisis y le entrega el paquete con sus cifras agregadas y el glosario; si el cliente pide guardar sus datos más tiempo, por escrito, se prorroga antes de que venzan.
- **La agencia con una clínica dental**, cada semana (hoy con clínicas sintéticas; con una real, cuando se firme su AISIA): la clínica manda su export de Meta, su registro de la semana y su embudo por campaña; el laboratorio los carga y pide las propuestas; la agencia le manda el mensaje del paquete, con hasta tres propuestas para aprobar, y la clínica contesta una por una («Apruebo P-3f2a»). El laboratorio registra cada decisión con ese escrito, la clínica ejecuta la orden en Meta, y con el export siguiente el paquete dice si se aplicó y qué dio frente a su regla.
- **El laboratorio, antes de abrir la conexión con Meta a un cliente**, conecta el workspace ficticio `sandbox-meta` a la cuenta sandbox de Meta y corre `evidencia/sandbox-meta.ts`. Así sabe qué consultas acepta Meta, con qué errores y qué cabeceras de uso manda, sin datos de nadie. La corre otra vez al cambiar de versión de la API.
- **El laboratorio, en la vista del cerebro**, antes de tener una clínica real: ensaya ese mismo lazo con una clínica sintética, decide en la página, avanza una semana y ve el seguimiento; con otra semilla, otra clínica.

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18`.
- **Dependencias del sistema**: ninguna fuera de Node; `zod` 4.6.1 y, para el A2A, el peer opcional `@a2a-js/sdk` 1.3.0.
- **CPU, GPU y memoria**: medido el 2026-11-29 en esta máquina: la calibración de 1,000 réplicas tarda 450 ms; la asignación de 200 réplicas × 26 semanas, 3.2 s; la estrategia en escenarios del caso derivado, 0.9 s. Sin GPU.
- **Latencia y memoria del análisis de anuncios y de las propuestas**: medido el 2026-12-07 en esta máquina (AMD Ryzen 7 5700G, 16 hilos, WSL2; Node 26.13.1, PGlite 0.5.8, SDK de A2A 1.3.0). Los tamaños:
  - componentes: sintéticos de 30 anuncios × 5 títulos × 90 días;
  - prueba A/B: 3 celdas × 14 días;
  - conciliación: 20 conjuntos × 90 días;
  - propuestas: la clínica sintética, con 8 anuncios en 4 campañas × 12 semanas, 336 filas diarias, 83 días de registro y 60 filas de embudo (145 KB).

  Percentil de rango más cercano. Cifras en ms, p50 / p95 / máximo:

  | Skill | Con el agente arriba, desde el cliente (n = 40) | De eso, el análisis o la propuesta | Un proceso por pedido, como el CLI (n = 10) | Memoria residente máxima de ese proceso |
  |---|---|---|---|---|
  | Componentes | 39.9 / 43.9 / 50.8 | 25.0 / 26.4 / 27.1 | 813 / 848 / 848 | 431 MB |
  | Prueba A/B | 121.4 / 127.1 / 133.1 | 113.9 / 118.7 / 124.1 | 865 / 897 / 897 | 411 MB |
  | Conciliación | 9.6 / 10.5 / 12.1 | 3.8 / 4.1 / 4.3 | 796 / 815 / 815 | 404 MB |
  | Propuestas | 153.6 / 160.6 / 164.5 | proponer 74.1 / 79.0 / 80.4, y el supervisor 70.5 / 74.4 / 74.9 | 964 / 993 / 993 | 422 MB |

  Con el agente arriba, el análisis es lo que pesa; leer el lote tarda hasta 13 ms de p95 y anotar la entrega, 3 ms.
  - **Las propuestas** pesan dos veces: el supervisor re-ejecuta la propuesta entera para juzgarla. Leer sus tres lotes y las órdenes abiertas tarda 4 ms de p95. En un proceso por pedido tardan unos 100 ms más que las otras skills: proponer, recién compilado, llega a 120 ms de p95.
  - **Con el agrupado lineal** (2026-12-06), componentes bajó de 90 a 48 ms de p95.
  - **Las muestras**: 40 por skill, tras 5 de calentamiento.
  - **En un proceso por pedido**, unos 300 ms quedan fuera del comando: arrancar Node, cargar los módulos y cerrar al salir. Otros 400 ms quedan dentro del comando pero fuera del agente: abrir la base, levantar el agente, leer su tarjeta y cerrarlo. Con n = 10, el p95 es el máximo.
  - **El primer comando** en un `GROWTH_NOVA_HOME` nuevo crea la base (el initdb de PGlite): 2.4 s y 769 MB de memoria residente, una vez (entre 730 y 850 MB en las corridas).
  - **Con la base creada**, cargar el lote de componentes (13,500 filas, 5.5 MB) tarda 0.81 s y llega a 434 MB; cada uno de los tres lotes de la clínica, unos 0.78 s (una sola medición de cada una).

  - **La vista del laboratorio** (medido el 2026-12-07 con las trece semanas de una clínica sintética, en el servidor de Next): 173 ms por semana en la mediana (282 en la peor) y unos 890 MB de memoria residente en el pico, casi todo de PGlite. Su base vive en memoria, una por proceso del servidor.

  Las cifras valen para esos tamaños. Con el export real se vuelve a medir con `node tools/growth-nova/evidencia/p95-anuncios.ts`, que escribe `evidencia/p95-anuncios.json` con la máquina, la carga del sistema, las versiones, la huella del código y el desglose por etapa leído de las trazas. No hay umbral: lo fija el laboratorio al ver la cifra.
- **Servicios externos**: ninguno. El A2A y el colector de trazas escuchan solo en `127.0.0.1`. Con un cliente real, Meta no recibe nada: el cliente baja su export con su propio acceso. Solo con un workspace ficticio conectado, el CLI del laboratorio llama a `https://graph.facebook.com` (`v27.0`), por GET y con `appsecret_proof`. El agente A2A no tiene la conexión.
- **Variables de entorno**: `GROWTH_NOVA_HOME`. Para la cola HIL es opcional (por omisión `~/.growth-nova-lab`); para el análisis de anuncios es obligatoria, fuera del repo (dentro, por enlace o sin definir, se rechaza).
- **Almacenamiento**: en memoria durante la corrida; el CLI escribe la cola HIL en `GROWTH_NOVA_HOME` (`cola-<inquilino>.json`) y se borra borrando ese archivo. El análisis de anuncios guarda en `GROWTH_NOVA_HOME`, con permisos 700: la base PGlite (`base/`, un solo proceso a la vez), los inquilinos reales (`inquilinos/`), las trazas (`trazas/`) y, por workspace, los paquetes, las órdenes y el detalle de los errores (`workspaces/`). La base no se respalda. Las pruebas escriben en temporales (`mkdtemp`).
  - **La conexión con Meta** guarda en `GROWTH_NOVA_HOME/secretos/` el secreto de la app (`meta-app.secreto`) y el token de cada workspace (`<agencia>/<espacio>/meta.token`). Son archivos 600 en carpetas 700, y uno más abierto, un enlace o uno de otro usuario no se lee. En la base, `gn_conexiones` guarda la huella del token, nunca el token.
- **Salida del perímetro (C4)**: nada sale de la máquina. Las palabras de los clientes de un inquilino (segmentos de reunión, respuestas literales) viven en su expediente; el supervisor rechaza un paquete que las lleve. Exponer el A2A a un socio o a internet es gate humano con C3 + C4: la AISIA firmada el 2026-11-29 (`.claude/gobernanza/AISIA-growth-nova.md`, con su C3 dentro) cubre solo el laboratorio en loopback. Con un workspace ficticio conectado, salen hacia Meta las consultas (ruta, campos, periodo y el id de la cuenta sandbox) con el token en la cabecera, sin ningún dato de un cliente.

## Instalar

En el monorepo: `npm run prepara:gate` construye todas las herramientas en orden. Solo esta: `npm --prefix tools/growth-nova run build`.

## Uso

- **Núcleo** (`@tu-scope/growth-nova`): `expedienteNuevo`, `inventariaPaquete`/`inventariaCasa`, `departamentoEntrevista` (un `Departamento` del trío), `casosDeUso`, `posterioresDe`/`decideCanales`, `consultaDeComponente`/`leeComponentes`/`analizaComponentes`, `consultaDePruebaAB`/`leePruebaAB`/`analizaPruebaAB`, `consultaDeVentasMeta`/`leeVentasMeta`/`leeRegistro`/`concilia`, `roasDeEquilibrio`/`rentabilidad`, `unitEconomics`, `presentaOpciones`, `diagnostica`, `redactaEstrategia`, `supervisorGrowth`, `corre` (el ciclo), `colaNueva`/`encola`/`decideHil`.
- **Contrato** (`CONTRATO_GROWTH_NOVA`): el tipo `Contrato` de `tools/plataforma`; la Agent Card, el `tools/list` y el `--help` salen de él (`aSkills`, `aToolsList`, `aAyuda`).
- **A2A** (`./a2a`): `manejadorGrowth` sobre `creaServicioA2A` del trío; skills `growth-nova.entrevista`, `.casos_de_uso`, `.estrategia`, `.siguiente_decision`; las tres del análisis de anuncios (`manejadorAnuncios`) y `.anuncios_propuestas` (`manejadorPropuestas`, que recibe `{ lotes: [<id>, …] }`, un lote por tipo y siempre el semanal).
- **Laboratorio** (`./laboratorio`): `corrida()` corre los dos inquilinos de punta a punta; `cobertura()` y `asignacion()` miden el kernel contra la verdad plantada. `correLazo()` corre el cerebro semana tras semana sobre una clínica sintética, con decisiones y aplicaciones plantadas, y `observaLazo()`/`mideSeguimiento()` miden el seguimiento contra la verdad (`node tools/growth-nova/evidencia/seguimiento-cerebro.ts`, unos tres minutos). `VistaDelCerebro` es el mundo de la vista del laboratorio: sobre un almacén en memoria (`abreBaseEnMemoria`), da cada semana de una clínica sintética con sus propuestas, sus órdenes, su seguimiento, sus recordatorios y su tablero (`tableroDe`, que solo lee las lecturas que la entrega cita por su huella); decide con el mismo seco y la misma escritura que `anuncios-decide`.
- **CLI** (Remote Control): `node tools/growth-nova/dist/cli.js cola --inquilino turno-25` y `node tools/growth-nova/dist/cli.js aprueba <huella> --inquilino agencia-lumbre --accion aprobar --persona <id>` (en seco salvo `--aplicar --confirmada-por <id>`).
- **CLI de componentes**: `node tools/growth-nova/dist/creativos/cli.js consulta --dimension title_asset` imprime la consulta de Insights a pedir (sin token ni llamada); `node tools/growth-nova/dist/creativos/cli.js analiza --entrada respuesta.json --dimension title_asset --accion offsite_conversion.fb_pixel_purchase --salida analisis.json` analiza la respuesta guardada. `--ausente-es-cero` solo si la acción estuvo medida todo el periodo: Meta omite las acciones sin ocurrencias.
- **CLI de pruebas A/B**: `node tools/growth-nova/dist/creativos/cli.js consulta-ab` imprime las lecturas (celdas del estudio, Insights diarios y, opcional, lo que reporta Meta); `node tools/growth-nova/dist/creativos/cli.js analiza-ab --entrada prueba.json --accion offsite_conversion.fb_pixel_purchase --control <celda> --salida celdas.json --evolucion evolucion.json` analiza un JSON `{celdas, insights}` ya bajado.
- **CLI de ventas**: `node tools/growth-nova/dist/creativos/cli.js consulta-ventas` imprime lo que hay que bajar de Meta (gasto, compras y valor por conjunto y día, con `attribution_setting`); `node tools/growth-nova/dist/creativos/cli.js concilia --insights meta.json --registro ventas.json --accion offsite_conversion.fb_pixel_purchase --margen 0.4 --salida semanas.json` cuadra semana por semana. El registro es `{desde, hasta, ventas: [{fecha, total, pedidos}]}`: el periodo que la exportación cubre completo (un día sin ventas dentro de él cuenta como cero), validado con zod. `--margen` es el de contribución: lo que queda de cada venta tras el costo del producto, el envío y las comisiones, sin los anuncios.
- **CLI del análisis de anuncios** (el laboratorio, con `GROWTH_NOVA_HOME` definido): `node tools/growth-nova/dist/laboratorio/anuncios-cli.js` y uno de estos comandos (también por `dist/cli.js`):
  - `anuncios-carga --inquilino <ws> --tipo componentes|prueba_ab|conciliacion --insights <f> --accion <t> [--dimension <d>] [--control <c>] [--ausente-es-cero] [--registro <f> --margen <m> --base <b>] --plazo-dias <n> --persona <id>`: carga el lote e imprime su id, las huellas de los archivos y su vencimiento. El plazo cuenta desde la carga: 30 días, salvo que el cliente pida otro por escrito, y como mucho 90 (D-3).
    - Los lotes del cerebro, solo en un workspace ficticio: `--tipo semanas --insights <f> --accion <t> [--accion <t2>]` (el export semanal por anuncio); `--tipo clinica --insights <diario> --registro <f> --accion <t>… --etapa-meta contacto|cita|paciente_nuevo --etapa-registro cita|paciente_nuevo --margen <m> --base <b>`; `--tipo embudo --embudo <f>`. Sin la etapa declarada, la carga de la clínica se detiene.
  - `anuncios-pide --inquilino <ws> --skill <tipo> --lote <id>`: levanta el agente, pide la skill y escribe el paquete en la carpeta del workspace. Las propuestas: `--skill propuestas --lotes <id,id,…>`, un lote por tipo y siempre el semanal; su paquete trae además el mensaje para la clínica.
  - `anuncios-propuestas --inquilino <ws>`: re-deriva la última entrega de propuestas y lista cada una con su id corto, semáforo, tipo, huella, banderas y lo decidido, y las órdenes del workspace con su seguimiento en códigos (`aplicada: si|no|no_se_puede_saber|todavia_no · regla: se_sostiene|refutada|no_concluyente|pendiente|no_se_puede_saber`). Sin una cifra: los textos del seguimiento van en el paquete. Una entrega que no se reproduce no se lista.
  - `anuncios-decide --inquilino <ws> --propuesta <huella> --decision aprueba|rechaza|anula --escrito <archivo> --persona <id> [--motivo <código>] [--aplicar --confirmada-por <id>]`: en seco salvo con `--aplicar` y `--confirmada-por` juntos. Una sola propuesta, de la última entrega (la de la semana más reciente) y para aprobar; el escrito del cliente tiene que citar su id corto (se guarda su huella, no su texto) y no decir lo contrario: uno que la rechaza no sirve para aprobarla, ni uno que dice dos cosas sobre ella. El seco dice qué dice el escrito sobre esa propuesta, o que no lo dice y hay que leerlo. Rechazar lleva un motivo de `MOTIVOS_DE_DECISION.rechaza`; anular, solo una orden vigente que el export no muestra aplicada, con uno de `MOTIVOS_DE_DECISION.anula`. Al aprobar escribe la orden en `workspaces/<agencia>/<ws>/ordenes/`; al anular la quita. Nadie edita ni borra una decisión.
  - `anuncios-verifica --inquilino <ws> --entrega <id>`: re-ejecuta la entrega y dice si se reproduce.
  - `anuncios-borra --inquilino <ws> --lote <id> --motivo plazo|peticion --persona <id> [--aplicar --confirmada-por <id>]`: en seco salvo `--aplicar`; borra con constancia verificada y quita los paquetes del lote de la carpeta del workspace. Vacía también las órdenes que salieron de él (las de una entrega que lo leyó) y las busca en los archivos de la base; las decisiones quedan, con huellas y códigos.
  - `anuncios-prorroga --inquilino <ws> --lote <id> --dias <n> --peticion <archivo> --persona <id> [--aplicar --confirmada-por <id>]`: en seco salvo `--aplicar`; alarga el plazo de un lote que no ha vencido y guarda la huella de la petición escrita, no su texto. No pasa de 90 días desde la carga (D-3): pasar de ahí reabre la AISIA.
  - `anuncios-vencidos [--inquilino <ws>] [--dias <n>]`: los lotes vencidos y los que vencen en `n` días (7 por omisión), de un workspace o de todos.
  - **La conexión con Meta**, solo en un workspace ficticio (PRP-026). Los tres comandos aceptan `--meta http://127.0.0.1:<puerto>` para el simulado (`dist/laboratorio/meta-simulado.js`).
    - `anuncios-conecta --inquilino <ws> --cuenta act_<id> --persona <id> [--permisos ads_read] [--aplicar --confirmada-por <id>]`. En seco no llama a Meta: dice si el token y el secreto de la app están (presencia y largo), cómo guardarlos en otra terminal si faltan, y qué se comprobará. Con `--aplicar` lo comprueba contra Meta (permisos exactos y una sola cuenta) y anota la conexión. Solo se declara `ads_read`: un token que traiga además un permiso de escritura, como `ads_management`, no conecta.
    - `anuncios-trae --inquilino <ws> --tipo semanas|clinica|conciliacion|componentes|prueba_ab --desde <AAAA-MM-DD> --hasta <AAAA-MM-DD> [--dimension <d>] [--estudio <id>]`, con las opciones de `anuncios-carga` para ese tipo salvo `--insights`: trae de Meta y carga como un export. Una versión servida distinta de la pedida detiene la carga.
    - `anuncios-desconecta --inquilino <ws> --persona <id> [--motivo peticion|token-invalido|revocada] [--aplicar --confirmada-por <id>]`: borra el archivo del token y deja la constancia en la conexión. Recuerda que revocarlo en Meta lo hace una persona. Borrar el archivo a mano también detiene el siguiente `anuncios-trae`.
    - `node tools/growth-nova/evidencia/sandbox-meta.ts --inquilino sandbox-meta [--estudio <id>] [--caducidad "<lo que dice el panel>"]` mide la sandbox y escribe `evidencia/sandbox-meta.json`, sin valores ni ids. Hace pocas llamadas, porque el nivel de desarrollo de la API tiene un tope bajo. No es un gate: necesita red y token.

## Pruebas

`npm --prefix tools/growth-nova run prueba`: el kernel contra valores cerrados, la estructura (L01, L02) y los lazos L03–L26 del grafo `docs/goals/growth-nova-grafo.json`, cada uno con una contraprueba que rompe lo vigilado y tiene que ponerlo en rojo; y los componentes del anuncio (`pruebas/creativos.ts`): con reparto al azar el análisis recupera la verdad plantada, y con el reparto de Meta la misma comprobación cae; y la prueba A/B (`pruebas/prueba-ab.ts`): con el público repartido al azar recupera la mejor celda plantada y el cambio real frente al control, en una prueba informal la misma comprobación cae, y en una prueba A/A los rangos cubren el cero; y la conciliación de ventas (`pruebas/conciliacion.ts`): cuadra semana por semana al centavo, la alarma se prende cuando Meta cuenta compras de más y no sin ellas, los cuatro veredictos salen con su verdad plantada, el rango del ROAS cubre el plantado, y con 20 % o 90 % de incrementalidad plantada el cuadre sale idéntico (el límite, probado). El análisis de anuncios con datos de un cliente (`pruebas/anuncios-*.ts`, PRP-024): RLS en dos niveles con el caso de dos workspaces de la misma agencia, solo agregados con un canario en cada fila, el registro de entregas y `verifica`, el borrado verificado en los archivos de la base, las trazas sin contenido, la prórroga y el aviso de vencidos; y la medida del p95 (`pruebas/p95.ts`). El cerebro para clínicas dentales (`pruebas/cerebro-clinica.ts`, PRP-025): la línea base de las tres skills fijada, el aviso de RF-103 solo entre etapas iguales, «no se paga» solo con lo cobrado, el embudo que cuadra con el registro y la frecuencia tal como la da Meta; y sus propuestas (`pruebas/cerebro-propuestas.ts`): el catálogo cerrado de `catalogo/propuestas.json` con los umbrales medidos (solo `mover_presupuesto` sin umbral, porque ningún punto cumple el criterio), la propuesta incompleta que no pasa su esquema, el caso del prototipo (lo que manda presupuesto al anuncio cansado espera), la seguridad sin «100 %» y los casos-trampa que el supervisor rechaza, cada uno por su regla; y su calibración (`pruebas/cerebro-calibracion.ts`): la evidencia de 1,000 clínicas con la verdad plantada (`evidencia/calibracion-cerebro.json`) se reproduce, con los umbrales en cero la tasa de propuestas dañinas sube, y cada umbral del catálogo es un punto medido que cumple el criterio del laboratorio. La skill de propuestas (`pruebas/cerebro-skill.ts`) prueba:

- que da el mismo resultado que con las lecturas armadas a mano;
- que la entrada son solo referencias a lotes;
- que dos clínicas de la misma agencia no se ven, y que un inquilino real no la abre;
- que lo que ya tiene una orden abierta no se vuelve a proponer;
- que el agente no escribe decisiones ni órdenes;
- que `verifica` sale «no coincide» con otro catálogo;
- que el supervisor detiene lo que no pasa;
- y que el canario no sale en el artefacto, el registro ni la traza.

Decidir y emitir la orden desde el CLI (`pruebas/cerebro-cli.ts`) prueba:

- el recorrido entero: cargar los tres lotes, pedir, listar y decidir, en seco y aplicando, con la orden en la carpeta y ni el canario ni una cifra en pantalla;
- que una propuesta superada no tiene nada que decidir, y que un escrito que no cita su id corto se rechaza;
- que no se decide dos veces, ni varias a la vez, ni lo que no está para aprobar, y que el motivo es de la lista cerrada;
- que anular es solo para una orden vigente, y que lo anulado vuelve a poder proponerse;
- que borrar un lote vacía sus órdenes (también las que salieron de la clínica o del embudo), que su contenido no queda en ningún archivo de la base, y que las decisiones quedan;
- que solo abre un workspace ficticio, y que dos clínicas de la misma agencia no se ven las decisiones.

El lazo dinámico (`pruebas/cerebro-lazo.ts`, PRP-025, fase 6) prueba:

- ocho semanas de una clínica sintética: lote, propuestas, decisiones plantadas, órdenes aplicadas o no, lote siguiente, seguimiento y propuestas nuevas, con el supervisor cada semana; la orden se sigue hasta que vence con su lote;
- que lo no decidido queda superado y lo que tiene una orden abierta no se vuelve a proponer;
- que «aplicada» acierta donde el export lo muestra (una pausa a media semana se ve con la semana siguiente; el presupuesto movido o bajado, en el gasto diario) y dice «no se puede saber» donde no;
- que el resultado cae del lado de lo plantado o no es concluyente, que la temporada refuta una orden aplicada (y sin ella se sostiene), y que todo seguimiento dice «antes y después, no causa»;
- que el supervisor juzga también los textos del seguimiento (una cifra retocada, lenguaje causal, una entrega sin el rótulo), y que una asistencia con el rango casi en 100 % no se escribe «100 %»;
- que una corrida repetida da las mismas huellas, y que la evidencia de 200 réplicas se reproduce y, con el nivel del catálogo, cumple el criterio del laboratorio (sin rango, no);
- y que por el CLI y la base el mismo lazo da las mismas seis entregas, con el seguimiento en el paquete y, en códigos, en el listado.

La vista del laboratorio (`pruebas/cerebro-vista.ts`, PRP-025, fase 7) prueba:

- que la clínica del prototipo sale como en la fase 2: el anuncio cansado vigila y nada le manda presupuesto;
- decidir, avanzar una semana y ver el seguimiento («aplicada» si la clínica la aplicó, no si no), y que lo que el export no muestra no se simula;
- que se decide solo en la última semana, y que una anterior se mira sin las decisiones ni las órdenes de después;
- que cada cifra del tablero sale de la entrega: con otra semilla ninguna se queda fija, y con otra huella no hay tablero;
- que un workspace que no es sintético se rechaza en la vista, antes que en la skill;
- que una corrida repetida da las mismas propuestas, que `verifica` reproduce la entrega y que empezar de nuevo es otro workspace;
- los recordatorios (qué decidir, qué falta aplicar, cuándo se revisa, qué dio y cuándo vence), y que ninguna cifra se escribe «100 %».

El recorrido en el navegador vive con la página (`src/features/cerebro-anuncios/pruebas/recorrido.mjs`, Playwright, contra la app corriendo).

La conexión con Meta (`pruebas/meta-*.ts`, PRP-026) corre contra el simulado en `127.0.0.1`, y ninguna prueba sale de ahí. Prueba:

- solo GET a la lista cerrada de rutas, sin redirecciones y sin seguir una página hacia otro host o ruta;
- que cada consulta sale de su `consulta*()` y sus `CAMPOS_*`, con la versión fijada;
- los permisos exactos (`public_profile` aparte, y cualquier otro de más no conecta) y una sola cuenta;
- que solo abre un workspace ficticio del registro del repo, y que la conexión de uno no sirve en otro de la misma agencia;
- que el token va solo al host contra el que se conectó: otro simulado no recibe ninguna llamada;
- que el canario del token no sale: ni en pantalla, trazas, base con WAL, lotes, errores, argv ni entorno;
- `appsecret_proof` en cada llamada;
- que los mismos bytes, traídos o cargados, dan la misma huella del export y del resultado;
- la desconexión con constancia, los límites sin bucle, el token revocado que pide reconectar y las trazas sin contenido;
- que el simulado manda las cabeceras de uso que mandó Meta;
- y que la evidencia de la sandbox (`pruebas/meta-evidencia.ts`) no lleva valores ni ids.

Cada control con su sabotaje en rojo. Corre en `npm run prueba:tools`.

## Cambios

- 0.1.0 (2026-11-29): primera versión, del goal `docs/goals/growth-nova.md`.
- 2026-12-04, sin versión nueva: `metaDeClientes` daba metas falsas con más de ~745 interesados esperados por canal y periodo (el Poisson de Knuth se desbordaba: con 3,000 esperados sorteaba ~745). El muestreador del kernel trae ahora `poisson(media)`, exacto con cualquier media; con media ≤ 500 sortea igual que antes, así que nada de lo ya calibrado cambia.
- 2026-12-04, sin versión nueva: componentes del anuncio (`src/creativos/`, CLI `dist/creativos/cli.js`) con el kernel y el catálogo de dimensiones del glosario de Meta; generador sintético con verdad plantada y reparto de Meta (`sinteticos/creativos.ts`).
- 2026-12-04, sin versión nueva: prueba A/B de Meta (`src/creativos/estudio-ab.ts`, CLI `consulta-ab`/`analiza-ab`) con el estimador de los componentes (`estimaGrupos`), la regla de Meta junto a la del kernel y la evolución día por día; generador sintético de una prueba de títulos con reparto al azar, informal o A/A (`sinteticos/estudio-ab.ts`).
- 2026-12-04, sin versión nueva: conciliación de lo que Meta se atribuye con las ventas registradas y ROAS de equilibrio (`src/creativos/conciliacion.ts`, CLI `consulta-ventas`/`concilia`); generador sintético con incrementalidad plantada y compras repetidas (`sinteticos/ventas.ts`).
- 2026-12-05 y 2026-12-06, sin versión nueva: el análisis de anuncios con los datos de un cliente (PRP-024): almacén PGlite con RLS en dos niveles, las tres skills A2A, el registro de entregas con `verifica`, el CLI del laboratorio con el borrado verificado, las trazas sin contenido (plataforma 0.7.1) y el p95 medido (`evidencia/p95-anuncios.ts`).
- 2026-12-06, sin versión nueva: agrupar las filas del análisis es lineal (antes copiaba la lista del grupo en cada fila). Con 13,500 filas, el análisis de componentes pasa de 65 a 25 ms; el resultado no cambia. Como cambia la huella del código, una entrega anotada antes ya no verifica por «código»: no había ninguna real.
- 2026-12-08, sin versión nueva: lo que encontró el revisor fresco del PRP-025 (fase 8).
  - **«La última entrega»** es la de la semana más reciente de su export semanal (`gn_entregas.semana`, columna nueva de la migración) y no la última anotada: pedir otra vez con los lotes viejos ya no revive una propuesta superada.
  - **Las órdenes abiertas** que lee la skill excluyen solo las anulaciones de antes de la hora del pedido: una semana pasada se ve igual que antes de anular.
  - **El escrito** no puede decir lo contrario de la decisión (`loQueDice`), y **no se anula** una orden que el export ya muestra aplicada.
  - Pruebas nuevas: los permisos por columna, el rol con que lee el agente, el camino de error y los ids del export fuera de la traza, los clics únicos, la frecuencia de Meta en la vista, la pausa de lo que otra manda probar y la calibración atada al método del catálogo.
- 2026-12-08 al 2026-12-12, sin versión nueva: la conexión de solo lectura con Meta (PRP-026).
  - **Nuevo**: `src/meta/` (consultas derivadas, cliente de solo lectura, permisos y secretos), el Meta simulado en `./laboratorio`, y los comandos `anuncios-conecta`, `anuncios-desconecta` y `anuncios-trae` en el contrato, sin superficie A2A.
  - **La base**: la tabla `gn_conexiones`, con RLS forzada y sin permisos para el agente. El lote gana su origen (`export` o `meta`), la conexión, la huella de la consulta, la versión pedida y la servida, y el periodo. Una versión servida distinta detiene la carga (`version-servida-distinta`).
  - **El lector de celdas** acepta una lista de páginas, como llega de Meta. Una celda en una sola página da lo mismo que antes.
  - **El workspace ficticio `sandbox-meta`**, en Agencia Lumbre, conectado el 2026-12-12 a la sandbox del laboratorio. La medición está en `evidencia/sandbox-meta.json`.
  - **Lo que encontró el revisor fresco** (2026-12-12):
    - La conexión guarda su host (`gn_conexiones.host`), y el token va solo ahí. Antes, `--meta` hacia otro puerto de 127.0.0.1 lo recibía en claro. Una conexión sin host es de Meta.
    - Solo conectan y traen los inquilinos del registro del repo.
    - La versión que dice Meta se valida.
    - `ads_management` ya no se declara (H10, decidido por el laboratorio): la fase 4 midió que la sandbox no lo exige.
    - Pruebas nuevas: el tope de reintentos, FORCE RLS en toda tabla `gn_*`, la regla de estructura por el cierre transitivo de los imports, el patrón del entorno con corchetes, y el canario de punta a punta.
- 2026-12-13, sin versión nueva: una consulta demasiado grande para Meta se detiene y pide un periodo más corto. El cliente reconoce el tiempo agotado (100/1504018 y 2/1504038) y el exceso de datos (100/1487534), no los reintenta, y `anuncios-trae` dice que se acorte el periodo con `--desde` y `--hasta`. Los informes asíncronos de Insights no entran, porque son un POST y la conexión es solo GET (decidido por el laboratorio). El Meta simulado gana el caso `tiempo-agotado`.
- 2026-12-13, sin versión nueva: el CTR del cansancio, en el tablero del cerebro, sale del glosario de Meta (`ctr`) y ya no de una cuenta en línea. La cifra no cambia, y una prueba nueva la fija contra los clics y las impresiones del export. Lo cazó L9 del glosario al recorrer todo el repo (CDC del 2026-12-13).
- 2026-12-12, sin versión nueva: el tope de D-3, decidido por el laboratorio al firmar la AISIA de datos reales. Un lote vive como mucho 90 días desde su carga, prórrogas incluidas (`PLAZO_MAXIMO_DIAS`).
  - **Lo exigen** la carga, el contrato (`plazoDias` hasta 90), `anuncios-prorroga` en seco y al aplicar, el almacén (`pasa-del-maximo`) y la base (`gn_lotes_plazo_maximo`).
  - **Los lotes de antes**: la restricción entra `NOT VALID` y no mira los borrados, así que un lote anterior que pase de 90 días no rompe la migración, no se puede prorrogar y sí se puede borrar.
- 2026-12-07, sin versión nueva: la vista del laboratorio (PRP-025, fase 7).
  - **Nuevo**: `VistaDelCerebro` y `tableroDe` en `./laboratorio`, `abreBaseEnMemoria` en el almacén, y `estadoDePropuesta` en las decisiones.
  - **Las órdenes abiertas** que lee la skill son las emitidas a la hora del pedido (`emitida_en <= ahora`). Con el reloj de la pared no cambia nada; en la vista, una semana anterior no ve las órdenes de después.
  - **Las rutas** a archivos del paquete se arman con `rutaDesde` en lugar de `new URL(rel, import.meta.url)`, que Turbopack reescribe al importar el `dist` desde la app. Es la misma ruta, comprobado, y las huellas de las tres skills del análisis no cambian.
- 2026-12-07, contrato 0.4.0 (el paquete sigue en 0.1.0): decidir una por una (PRP-025, fase 5).
  - **Comandos nuevos**: `anuncios-propuestas` y `anuncios-decide`; `anuncios-carga` toma los lotes del cerebro, y `anuncios-pide`, las propuestas.
  - **Motivos**: `MOTIVOS_DE_DECISION`, la lista cerrada para rechazar y anular.
  - **Borrado**: vacía las órdenes del lote; la constancia lleva cuántas (`gn_constancias.ordenes`).
- 2026-12-07, catálogo 0.3.0 (contrato y paquete sin cambio): el lazo dinámico (PRP-025, fase 6).
  - **El seguimiento** (`src/cerebro/seguimiento.ts`): la entrega trae `seguimiento` (antes `enSeguimiento`), una fila por orden abierta, con «aplicada» leída del export y el resultado frente a su regla. El supervisor juzga también sus textos.
  - **El catálogo** gana `metodo.nivelDelSeguimiento` (0.95), elegido por el laboratorio al ver `evidencia/seguimiento-cerebro.json`; su CDC sin firmar crece con esa tabla.
  - **La clínica sintética** planta pausas (su presupuesto se queda en el conjunto), presupuestos, asistencia y temporada, y da la verdad de cada semana (`verdadDeLaSemana`). Sin cambios, sale igual que antes.
- 2026-12-07, contrato 0.3.0 (el paquete sigue en 0.1.0): la skill `anuncios_propuestas` (PRP-025, fase 4).
  - **Lotes nuevos**: `semanas`, `clinica` y `embudo`, que solo lee el cerebro.
  - **Tablas nuevas**: `gn_decisiones` y `gn_ordenes`, con RLS forzada y sus disparadores.
  - **El registro de entregas** guarda además la huella del catálogo, los lotes y las órdenes.
  - **El análisis no cambia una cifra**, y su huella de código no incluye el cerebro.
- 2026-12-06, sin versión nueva: `anuncios-prorroga` y `anuncios-vencidos`. La base rechaza un cambio de plazo sin su prórroga (`gn_prorrogas`), y cada comando avisa de los lotes vencidos de su workspace.
