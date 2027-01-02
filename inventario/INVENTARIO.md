<!-- ALTO: ARTEFACTO AUTOGENERADO desde inventario/activos.json. No lo edites a mano: npm run inventario:vista -->
# Inventario de activos del template

> Generado por `npm run inventario:vista` desde `inventario/activos.json`. No se edita a mano:
> el gate `npm run verifica:inventario` falla si esta vista no coincide con el indice.
> Costo y clasificacion (D+I, defensibilidad) no viven aqui: se calculan con
> `npm run inventario:exporta` y viajan al ERP (spec 014, repo publico).

**98 activos** cubren **438 unidades** del repo.

| ID | Activo | Clase | Tipo | Estado | Unidades | Ubicacion |
| --- | --- | --- | --- | --- | ---: | --- |
| TPL-landing-turno25 | Landing publica de Turno 25 en turno25.com: sitio estatico con la oferta (diagnostico de 30 min y piloto de 30 dias sin costo), Turnito sin IA y la agenda de Google Calendar; Worker de archivos estaticos en la cuenta de Cloudflare de la marca y su guion de despliegue | COMERCIAL | software | produccion | 1 | `sitios/turno25` |
| TPL-conocimiento | Conocimiento del grafo: fuente unica de reglas con fuente citada, por dominio y versionada (migrado de Hermes) | CONOCIMIENTO | datos | beta | 1 | `tools/conocimiento` |
| TPL-doctrina | Doctrina de la fabrica: instrucciones del agente, reglas y memoria de proyecto | CONOCIMIENTO | config_agentica | produccion | 18 | `AGENTS.md` |
| TPL-especificaciones | Especificaciones y disenos: specs, PRPs, goals, SDD e investigaciones | CONOCIMIENTO | documento | produccion | 114 | `.claude/specs` |
| TPL-design-systems | Design systems de referencia (bento, glass, neobrutalismo...) | DISEÑO | documento | produccion | 6 | `.claude/design-systems` |
| TPL-analista-producto | Analista de producto: dolores con evidencia citada, verificador, contrato A2A no servido y corridas | FABRICA | software | beta | 2 | `scripts/analista-producto` |
| TPL-banco-motores | Banco de motores: la idea de Gradio sin Gradio. Una funcion con esquema Zod da su pantalla de bloques y su ruta API; ejecuta con validacion de entrada y salida; generador de datos de peor caso (0.1.0) | FABRICA | software | beta | 1 | `tools/banco-motores` |
| TPL-clis-impresos | CLIs impresos del manifiesto (externo: lo cataloga su fuente) | FABRICA | software | produccion | 6 | `cli:*` |
| TPL-ejemplo-herramienta | Andamio de herramienta empaquetable (el ejemplo a copiar) | FABRICA | software | produccion | 1 | `tools/ejemplo-herramienta` |
| TPL-empaquetador | Empaquetador de herramientas y su contrato | FABRICA | software | produccion | 3 | `scripts/empaqueta-herramienta.mjs` |
| TPL-feature-banco | Pantalla del banco de motores (/laboratorio-banco) y su API: OCR Tesseract, codigo GS1 y peor caso por los adaptadores del repo; tarjeta de caso compartida por los laboratorios; cerrada fuera del laboratorio | FABRICA | software | beta | 2 | `src/features/banco` |
| TPL-feature-laboratorio-calendario | Laboratorio de la herramienta de calendario: el paquete contra su simulador de Google (alcances, reservas, actividad, credencial caducada) y su recorrido | FABRICA | software | beta | 2 | `src/features/laboratorio-calendario` |
| TPL-feature-laboratorio-etiquetas | Laboratorio de la herramienta de etiquetas GS1: casos, estado real, veredictos y referencias visuales; decide que usa /etiquetas | FABRICA | software | beta | 2 | `src/features/laboratorio-etiquetas` |
| TPL-feature-laboratorio-pymes | Laboratorio de las herramientas pymes: casos, estado real y veredictos | FABRICA | software | beta | 2 | `src/features/laboratorio-pymes` |
| TPL-feature-laboratorio-sgi | Laboratorio del sistema integrado: casos deterministas, corridas reales de agentes y las 10 trampas | FABRICA | software | beta | 1 | `src/features/laboratorio-sgi` |
| TPL-feature-laboratorio-voz | Laboratorio de voz: capturas y mediciones del motor | FABRICA | software | beta | 2 | `src/features/laboratorio-voz` |
| TPL-gobernanza | Capa de gobernanza (controles C1-C8) y gates de validate | FABRICA | software | produccion | 31 | `.claude/gobernanza` |
| TPL-imprenta | Imprenta de CLIs: manifiesto servicio a CLI y su auditoria | FABRICA | software | produccion | 5 | `.claude/imprenta` |
| TPL-inventario | Inventario de activos: indice, detector, costeo y export al ERP | FABRICA | software | beta | 3 | `inventario` |
| TPL-manifiesto-gates | Manifiesto de gates: el padron de lo que el gate corre | FABRICA | software | produccion | 11 | `.claude/gates.json` |
| TPL-marca-turno25 | Marca Turno 25 v2: design system desde la ficha oficial, tokens como fuente unica y su generador (CSS de shadcn, TS de Tailwind y el CSS de turno25.com), fuentes autoalojadas, movimiento en dos registros, muestrario vivo (/laboratorio-marca), bloque etiquetado y mediciones de vitrina | FABRICA | software | beta | 2 | `scripts/marca` |
| TPL-motor-ia | Motor de IA: routing por nivel, contabilidad de tokens y trayectorias de la app | FABRICA | software | produccion | 4 | `src/lib/ai` |
| TPL-productos | El concepto de producto, su plantilla y sus manifiestos (productos/), con el gate que los cruza con el indice del portafolio y el inventario (verifica:productos) | FABRICA | software | blueprint | 2 | `productos` |
| TPL-skills | Catalogo de skills de la fabrica | FABRICA | config_agentica | produccion | 41 | `.claude/skills` |
| TPL-trayectorias | Trayectorias: trazas de ejecucion, evaluador, informe y propuestas | FABRICA | software | produccion | 4 | `scripts/trayectorias` |
| TPL-agentes-produccion | Servidor de agentes en produccion (PRP-028): respaldo cifrado de la bitacora del grafo y de los HOME de Hermes con su ensayo de restauracion (GATE 3), y la puerta de Cloudflare (tunel + Access, solo SSH) validada sin conexion | INFRA | infraestructura | blueprint | 1 | `infra/agentes` |
| TPL-cerebro-personal | Arbrain personal en dos lugares (demostracion en contenedores): Arbrain v0.2.10 de la etiqueta firmada, job que sincroniza solo el cerebro con union por registro y alto ante choque, red privada simulada, puerta de Cloudflare con Access validada sin conexion | INFRA | infraestructura | blueprint | 2 | `infra/cerebro-personal` |
| TPL-despliegue | Blueprint de despliegue self-hosted (Docker, Caddy, Hetzner, Hermes) | INFRA | infraestructura | produccion | 18 | `docker-compose.yml` |
| TPL-plataforma | Plataforma de produccion Turno 25: contrato unico (zod a MCP, CLI y Agent Card), plano de control multitenant con RLS, release firmado con SSH, agente de sync con preflight en sombra y rollback por SLO, MCP remoto OAuth 2.1, A2A con aprobacion humana, trazas OTLP sin contenido y grafo de soluciones (0.8.1, laboratorio con tenants sinteticos) | INFRA | software | blueprint | 1 | `tools/plataforma` |
| TPL-agora | Ágora: núcleo del espacio de trabajo (equipo, agentes internos y socios) con buzón, tablero, libro de costos por compromisos, aprobación de Finanzas, póliza propuesta para Contabilidad (contrato ERP-5B) y Puerta A2A cerrada; Postgres con RLS forzada, suites y sabotajes en PGlite y en Postgres real (0.1.0) | PRODUCTO | software | blueprint | 2 | `tools/agora` |
| TPL-app-base | App SaaS base (Next.js + Supabase, PWA) | PRODUCTO | software | produccion | 6 | `src/app` |
| TPL-asesor-ventas | Asesor de ventas: insights con evidencia desde una reunion diarizada | PRODUCTO | software | blueprint | 1 | `tools/asesor-ventas` |
| TPL-autocobertura | AutoCover propio: departamento de cobertura del trio, con motor de codigo que genera pruebas, las corre con node --test en encierro y con cobertura, y Supervisor que re-ejecuta sin trampas (0.1.0) | PRODUCTO | software | blueprint | 2 | `tools/autocobertura` |
| TPL-bucle-voz | Bucle de voz: turnos con identificador y cancelacion, interrupcion con puerta de eco, separador de frases, enrutador sin LLM, palabra de activacion por texto local, corte por sentido, telemetria desde el fin real del habla, cerebro en flujo y reproductor del navegador (0.1.0) | PRODUCTO | software | beta | 1 | `tools/bucle-voz` |
| TPL-calendario | Calendario: motor de agenda (un espejo, una pluma), recurrencias RFC 5545, disponibilidad y reserva sin doble reserva, actividad programada, UI React y CLI (0.1.0) | PRODUCTO | software | beta | 1 | `tools/calendario` |
| TPL-capa | Capa comun: una ventana (conversacion, lienzo, explorador y panel), operacion por intencion sin LLM, memoria del producto por inquilino, plan, voz con motores locales, el freno (cita textual y clic) y primer arranque; ranuras donde se enchufa cada modulo, con su verificador y la procedencia de lo adoptado de Arbrain (0.1.0) | PRODUCTO | software | beta | 2 | `tools/capa` |
| TPL-cli-ss-cadena | CLI ss-cadena de Soporte SAP: verifica la cadena sha256 de eventos de una incidencia (solo lectura) | PRODUCTO | software | blueprint | 1 | `tools/soporte-sap/clis/ss-cadena.mjs` |
| TPL-cli-ss-ingesta | CLI ss-ingesta de Soporte SAP: lee un documento por su vía y muestra sus campos con evidencia (solo lectura) | PRODUCTO | software | blueprint | 1 | `tools/soporte-sap/clis/ss-ingesta.mjs` |
| TPL-cli-ss-mapea | CLI ss-mapea de Soporte SAP: propone el mapeo de un exporte de tickets y muestra la cuenta (solo lectura) | PRODUCTO | software | blueprint | 1 | `tools/soporte-sap/clis/ss-mapea.mjs` |
| TPL-cli-ss-respaldo | CLI ss-respaldo de Soporte SAP: simulacro de restauración por tenant en efímero, cronometrado S/M/L (solo lectura) | PRODUCTO | software | blueprint | 1 | `tools/soporte-sap/clis/ss-respaldo.mjs` |
| TPL-cli-ss-reuso | CLI ss-reuso de Soporte SAP: cuenta el reuso desde la matriz dominio × capa del SDD; --escribe reescribe el bloque del SDD (cambia estado, dry-run por defecto) | PRODUCTO | software | blueprint | 1 | `tools/soporte-sap/clis/ss-reuso.mjs` |
| TPL-cli-ss-simulador | CLI ss-simulador de Soporte SAP: estado, simulación y ejecución contra el SAP simulado; ejecutar exige la aprobación de la sala (cambia estado, dry-run por defecto) | PRODUCTO | software | blueprint | 1 | `tools/soporte-sap/clis/ss-simulador.mjs` |
| TPL-cli-ss-triage | CLI ss-triage de Soporte SAP: categoriza una incidencia y consulta la matriz sobre el grafo; --correo devuelve solo la huella técnica de un correo bajado por el Oráculo y su triage, y con el motor lee sus capturas con el Tesseract local dentro de bwrap (solo lectura) | PRODUCTO | software | blueprint | 1 | `tools/soporte-sap/clis/ss-triage.mjs` |
| TPL-clinica-dental | Clínica dental: núcleo del portal del paciente (cuestionario y consentimientos, agenda sin doble reserva sobre Reservas, avisos por correo y Telegram con simuladores y adaptadores reales con gate, asistente con urgencias por regla y guía de voz, contrato de eventos, libro sha256 con Merkle y sello, dataLayer con consent mode, capa semántica dbt + MetricFlow, unit economics y grafo de atención) (0.1.0) | PRODUCTO | software | beta | 1 | `tools/clinica-dental` |
| TPL-como-funciona | Departamento del trio que explica como funciona algo del repo y critica su arquitectura: un plan del enjambre (exploradores en paralelo, explicador y criticos, cada uno con el modelo de su clase), sobre el agente de solo lectura del trio, y Supervisor que vuelve a abrir cada cita (0.1.0) | PRODUCTO | software | blueprint | 2 | `tools/como-funciona` |
| TPL-crecimiento-demostrado | Analitica de growth revenue con prueba para pymes: Gamma sellado con 12 invariantes, motor determinista (puente y clientes x frecuencia x ticket), kernel de derivaciones sin LLM (11 reglas, 2 teoremas demostrados en Lean), narracion con numeros verificados, agentes inyectables y pasarela A2A; laboratorio con dos pymes sinteticas y la verdad plantada (0.1.0) | PRODUCTO | software | blueprint | 1 | `tools/crecimiento-demostrado` |
| TPL-dictado | Dictado local: hablar y que el texto aparezca donde esta el cursor | PRODUCTO | software | beta | 2 | `tools/dictado` |
| TPL-documental | Estudio documental por A2A: hechos citados, guion verificado con crítico fresco, voz local, motor de animación por código, QA medido y aprobación humana por huella (0.1.0) | PRODUCTO | software | blueprint | 2 | `tools/documental` |
| TPL-erp | ERP agentico: maestro, reglas, migraciones y modulo act (externo: lo cataloga su fuente) | PRODUCTO | software | beta | 10 | `erp` |
| TPL-estratega-360 | Estratega 360 de marca blanca: motor determinista en tres relojes (produccion, devengo, caja), estratega por caso sin LLM, cumplimiento con reglas citadas y capa semantica dbt + MetricFlow sobre DuckDB (0.1.0) | PRODUCTO | software | blueprint | 1 | `tools/estratega-360` |
| TPL-estudio-dashboards | Estudio de dashboards: un agente regenera tableros desde una frase editando una especificacion validada (esquema, parches con alcance, versiones) y toda cifra sale de una capa semantica MetricFlow con procedencia; motor de senales (detectar, diagnosticar, actuar, aprender), analisis de variacion, alertas y metricas propuestas sin enviar nada, y CLI con las mismas herramientas en seco; laboratorio Golfo Norte (datos ficticios, dbt + DuckDB) (0.1.0) | PRODUCTO | software | blueprint | 1 | `tools/estudio-dashboards` |
| TPL-etiquetas-gs1 | Etiquetas GS1-128 y expediente de lote: caducidades, cadena de hashes, anclaje, agente de riesgo, inventario fisico, recepcion con foto, escaneo por zona y codigos anteriores (0.2.0) | PRODUCTO | software | beta | 1 | `tools/etiquetas-gs1` |
| TPL-extractor-documental | Extractor documental (PDF, imagen, CFDI XML) con revision humana | PRODUCTO | software | beta | 2 | `tools/extractor-documental` |
| TPL-feature-a2a | Puente A2A del extractor (Agent Card + JSON-RPC + Tasks) | PRODUCTO | software | beta | 2 | `src/features/a2a` |
| TPL-feature-agora | Ágora en la capa: la ventana del producto (jerarquía en el explorador, «Espera tu clic» en el panel, «Ver como» del laboratorio), el inicio y el alta de la organización | PRODUCTO | software | blueprint | 1 | `src/features/agora` |
| TPL-feature-agora-agentes | Ágora: agentes (idCard, topes, suspender y revocar) y la Puerta A2A cerrada contra un socio simulado | PRODUCTO | software | blueprint | 1 | `src/features/agora-agentes` |
| TPL-feature-agora-buzon | Ágora: el buzón (canal interno único por categoría, hilos de un nivel, propuestas con su huella y aprobación por rol) y la ranura de conversación | PRODUCTO | software | blueprint | 1 | `src/features/agora-buzon` |
| TPL-feature-agora-contabilidad | Ágora: cierre de costos del periodo por el freno y póliza propuesta para Contabilidad | PRODUCTO | software | blueprint | 1 | `src/features/agora-contabilidad` |
| TPL-feature-agora-costos | Ágora: costos por centro (presupuesto, comprometido, ejercido y disponible; gasto de los agentes en MXN con tipo de cambio con fuente) | PRODUCTO | software | blueprint | 1 | `src/features/agora-costos` |
| TPL-feature-agora-metricas | Ágora: métricas desde la capa semántica y tablero regenerable, cada cifra cuadrada con el libro | PRODUCTO | software | blueprint | 1 | `src/features/agora-metricas` |
| TPL-feature-agora-tablero | Ágora: el tablero (tabla, kanban y Gantt con editores por tipo de campo; los agentes solo proponen) | PRODUCTO | software | blueprint | 1 | `src/features/agora-tablero` |
| TPL-feature-auth | Autenticacion Supabase (login, registro, perfiles) | PRODUCTO | software | produccion | 1 | `src/features/auth` |
| TPL-feature-centro-de-mando | Centro de mando por voz local (/centro-de-mando): HUD con orbe, onda, subtitulos karaoke, telemetria por etapa y conversacion; rutas /api/centro-de-mando (transcribir, cerebro, lee, estado) y la medicion de punta a punta con microfono falso | PRODUCTO | software | beta | 2 | `src/features/centro-de-mando` |
| TPL-feature-cerebro-anuncios | Laboratorio del cerebro de anuncios de Growth NOVA (/laboratorio-cerebro-anuncios): las propuestas para una clinica dental sintetica con su semaforo, el consultorio, el embudo, las campanas, la atribucion y el cansancio desde las lecturas que cita la entrega; decidir una por una con el seco de anuncios-decide, la orden en modo manual y su seguimiento la semana siguiente. Solo sinteticos, almacen PGlite en memoria (PRP-025, fase 7) | PRODUCTO | software | blueprint | 1 | `src/features/cerebro-anuncios` |
| TPL-feature-clinica-dental | Portal del paciente para clínicas dentales (/clinica/[clinica]): entrar, registro con cuestionario y guía de voz, agenda con selector de avisos, mis citas con el estado de cada aviso, chatbot por texto y voz; rutas /api/clinica-dental; laboratorio (buzón, Telegram, tablero, grafo) y los recorridos y mediciones de scripts/clinica-dental | PRODUCTO | software | beta | 2 | `src/features/clinica-dental` |
| TPL-feature-crecimiento-demostrado | Pantalla del dueno (/crecimiento: respuesta con estado, cascada del puente, arbol de la prueba, certificado y replay), laboratorio de trampas (/laboratorio-crecimiento) y agente A2A local (/api/crecimiento/a2a) | PRODUCTO | software | blueprint | 1 | `src/features/crecimiento-demostrado` |
| TPL-feature-dashboard | Dashboard de la app base | PRODUCTO | software | beta | 1 | `src/features/dashboard` |
| TPL-feature-dictado | Interfaz web del dictado (pildora, ajustes e historial) | PRODUCTO | software | beta | 3 | `src/features/dictado` |
| TPL-feature-documental | Superficie A2A del estudio documental (solo localhost): Agent Card, JSON-RPC, tareas largas y aprobación humana | PRODUCTO | software | blueprint | 1 | `src/features/documental` |
| TPL-feature-estratega-360 | Lienzo de laboratorio del Estratega 360 (/laboratorio-estratega-360): entrevista con la cobertura del plan de vida, tres relojes con el puente de un mes, propuestas de dos casos lado a lado, estructura con la intercompania eliminada, tablero con agente y cumplimiento, sobre tres casos ficticios | PRODUCTO | software | blueprint | 2 | `src/features/estratega-360` |
| TPL-feature-estudio-dashboards | Lienzo de laboratorio del Estudio (/laboratorio-estudio-dashboards): barra de instrucciones con lo que entendio antes de aplicar, rejilla de componentes con procedencia a un clic, mapa de matriz de puntos con lazo y senales enlazadas, ciclo detectar-aprender, versiones y comparacion; ruta /api/estudio-dashboards (503 fuera del laboratorio) y el recorrido Playwright de scripts/estudio-dashboards | PRODUCTO | software | blueprint | 2 | `src/features/estudio-dashboards` |
| TPL-feature-estudio-pymes | Estudio de marketing para el cliente pyme (usa solo lo que el laboratorio aprobo) | PRODUCTO | software | blueprint | 2 | `src/features/estudio-pymes` |
| TPL-feature-etiquetas | Interfaz web de etiquetas y expediente (/etiquetas: etiqueta, leer, recibir, escanear, dia, mover, caducidades, conteo, expediente, riesgo, integridad); usa solo lo que aprueba su laboratorio | PRODUCTO | software | beta | 1 | `src/features/etiquetas` |
| TPL-feature-landing-pages | Landing pages en el panel (/landing-pages): la lista por negocio con su estado, el alta que conversa con el Orquestador del departamento de landings por la galeria local, el editor visual (secciones, diseno, revision y aprobacion por huella, IA por seccion y plantillas), Contactos y Publicacion, y el almacen en Supabase (tablas lp_* con RLS por membresia, sin service_role; PRP-014); publica solo en el laboratorio | PRODUCTO | software | blueprint | 14 | `src/features/landing-pages` |
| TPL-feature-project-settings | Parametrizacion por tipo de proyecto (Supabase) | PRODUCTO | software | beta | 2 | `src/features/project-settings` |
| TPL-feature-recepcion | Recepcion: el mostrador de un negocio de servicios ficticio (/recepcion) compuesto en la capa con tools/calendario (agenda, reservas sin doble reserva y cancelar por el freno), sus datos sinteticos, sus intenciones (servicios, horario, horas libres) y la lectura de solo conteos (/api/recepcion/resumen) | PRODUCTO | software | blueprint | 2 | `src/features/recepcion` |
| TPL-feature-reel | App del reel: cuentas, subida del clip y sala de aprobacion en el celular | PRODUCTO | software | blueprint | 6 | `src/features/reel` |
| TPL-feature-sgi | App del sistema integrado ISO: roadmap con puertas, documentos con huella, evidencias, riesgos, SoA, auditoria y CAPA, panel del consultor con marca blanca | PRODUCTO | software | blueprint | 8 | `src/features/sgi` |
| TPL-feature-soporte-sap | App de Soporte SAP (/soporte-sap: laboratorio, experto, sala y chat del HIL, workspace del consultor y tablero del cliente), su contrato de negocio, su vitrina en Vercel (/vitrina/soporte-sap: los tres niveles, journey, deck, manual y la sección en vivo firmada) y la mesa del experto alojada en Cloudflare (/mesa/soporte-sap: casos propios, línea de tiempo, retro durable) | PRODUCTO | software | blueprint | 5 | `src/features/soporte-sap` |
| TPL-feature-ventas-whatsapp | Panel del dueno (/ventas-whatsapp: bandeja con traspaso y tablero de ROAS), laboratorio del agente (/laboratorio-ventas-whatsapp) y rutas /api/ventas-whatsapp (webhook, flows, pagos, panel, a2a) | PRODUCTO | software | blueprint | 1 | `src/features/ventas-whatsapp` |
| TPL-glosario-meta | Glosario de formulas de Meta: definicion citada, formula ejecutable y regla de agregacion, fuente unica del analisis de datos de Meta | PRODUCTO | software | blueprint | 1 | `tools/glosario-meta` |
| TPL-grafo | Grafo regulatorio de la casa: servicio Python, Postgres propio, A2A, puente MCP por vertical y puerta | PRODUCTO | software | beta | 10 | `grafo` |
| TPL-grafo-conocimiento | Grafo de conocimiento: motor de reglas con veredicto acotado y fail-safe tipado, en paridad con el de Hermes | PRODUCTO | software | beta | 1 | `tools/grafo-conocimiento` |
| TPL-growth-nova | Growth NOVA de marca blanca, agent first: entrevista A2A que solo pregunta lo que falta, expediente por inquilino con fuente y huella, casos de uso vivos, kernel bayesiano (Beta-Binomial, Gamma-Poisson, Thompson, perdida esperada) calibrado contra la verdad plantada, unit economics derivado al centavo, estrategia NOVA con numeros dentro de los hechos, eleccion en los escenarios del pre-mortem con el Estratega 360, supervisor independiente, operacion en dry-run con cola HIL y ratio de automatizacion (0.1.0) | PRODUCTO | software | blueprint | 1 | `tools/growth-nova` |
| TPL-landing-nicho | Landings de nicho a conversion para marca blanca: etapas de funnel adaptadas, resolutor de marca con reglas duras, copy de un modelo atado a promesas aprobadas, render estatico, 27 chequeos del Supervisor sobre el paquete renderizado, nucleo del editor, contactos del formulario y publicacion por fotos detras de Caddy (0.1.0) | PRODUCTO | software | blueprint | 1 | `tools/landing-nicho` |
| TPL-oraculo-empresarial | Oraculo Empresarial (Turno 25): CLI y servidor MCP por stdio que ingieren la carpeta de una empresa (CFDI, CSV, JSON, Markdown, PDF con texto) en SQLite elastica y responden con un motor determinista con cita; SQL de solo lectura y freno de escrituras; carga por el CLI gog, solo lectura, una carpeta de Drive, los correos de Gmail con las etiquetas elegidas (fuente externa: no crean reglas ni listas 69-B) y un calendario de vencimientos, que cruza con las facturas en PPD; con atender, las etiquetas con accion dejan un reporte local por correo con la huella tecnica y el triage de Soporte SAP, y sus capturas se leen con OCR local y aislado; respaldo verificado de sus datos y la configuracion MCP para Claude, Codex y Gemini; se entrega a la empresa como distribucion autocontenida (npm run empaqueta:oraculo); sin registrar como MCP en el repo (1.5.0) | PRODUCTO | software | blueprint | 2 | `tools/oraculo-empresarial` |
| TPL-piloto-buzon-cfdi | Piloto del buzón de CFDI en la máquina del despacho: perímetro sin salida, Supabase autohospedado y su gate | PRODUCTO | software | blueprint | 9 | `scripts/buzon` |
| TPL-plano-mcp | Plano para agentes: servidor MCP por stdio y CLI plano sobre las mismas rutas de la app, con la credencial de un agente de un solo negocio (la da el laboratorio, se revoca al instante, bitacora de cada peticion); generar, ajustar, comentar, pedir revision y pedir video; aprobar, publicar y entregar un video no existen aqui (0.1.0) | PRODUCTO | software | blueprint | 1 | `tools/plano-mcp` |
| TPL-plano-video | Video de una landing en Plano: la composicion como dato (escenas con un catalogo cerrado), compilada a HTML sin scripts y rendida en local con HyperFrames 0.9.34 fijado exacto, sin red (unshare), sin llaves y con el navegador fijado por huella; 9:16 y 16:9, marca de borrador, hoja de cuadros y huella de cada cuadro (0.1.0) | PRODUCTO | software | blueprint | 1 | `tools/plano-video` |
| TPL-pymes-marketing | Herramientas de marketing para pymes: marca y voz, ventas, contenido, resenas, visibilidad y pulso | PRODUCTO | software | blueprint | 1 | `tools/pymes-marketing` |
| TPL-reel | Reel del celular para pymes: cortes, subtitulos, privacidad (caras, pantalla, voces), master determinista y sala | PRODUCTO | software | blueprint | 2 | `tools/reel` |
| TPL-sala-a2a | Sala A2A: canales, hilos de un nivel y aprobaciones como fila que ningun componente que ejecuta un modelo puede fabricar; esquema propuesto con su suite de sabotajes S1-S7 (0.1.0) | PRODUCTO | software | blueprint | 1 | `tools/sala-a2a` |
| TPL-sistema-integrado | Sistema integrado ISO 9001 + ISO/IEC 42001: catalogo propio versionado, motor de avance y puertas, agentes que proponen y documentos | PRODUCTO | software | blueprint | 1 | `tools/sistema-integrado` |
| TPL-software | Departamento de software del trio: un agente de escritura en su arbol de git, un Supervisor sin modelo que juzga el parche aislado (bwrap, sin red) con tipos, lint, pruebas y debilidades CWE, una revision CWE que arregla sola y la concrecion en una rama local con la huella aprobada (0.1.0) | PRODUCTO | software | blueprint | 2 | `tools/software` |
| TPL-soporte-sap | Soporte SAP en laboratorio: dominio de tres niveles (laboratorio, consultora, cliente), matriz problema-solucion sobre el grafo, simulador SAP y de tickets, anonimizador, cadena de eventos, mapeo y limpieza, SLA, pricing, impactos en MXN, respaldo por tenant y el agente FDE (0.1.0) | PRODUCTO | software | blueprint | 1 | `tools/soporte-sap` |
| TPL-trio | Trio Orquestador, Ejecutor y Supervisor: contrato en paridad con hermes-os-a2a, Supervisor sin modelo con reglas por departamento, Ejecutor con gasto y fallos en local, Orquestador con reintento y tope, enjambre (plan de sub-tareas con dependencias, tope de concurrencia y presupuesto), agente compartido de lectura o de escritura atado a su carpeta, A2A en tres procesos y estado en PGlite con RLS forzada (0.1.0) | PRODUCTO | software | blueprint | 1 | `tools/trio` |
| TPL-ventas-whatsapp | Vendedor con IA en WhatsApp para pymes, fases 0-3 en laboratorio: canal Cloud API, agente acotado con barreras y traspaso, comercio con Flows cifrados y liga de pago, atribucion con Conversions API y ROAS, A2A multi-inquilino, venta y renta de numeros (N-01), BSP propio con Embedded Signup y cobro (N-02), y el simulador de Meta (0.1.0) | PRODUCTO | software | blueprint | 1 | `tools/ventas-whatsapp` |
| TPL-voz | Voz: deteccion de voz (VAD) y diarizacion local | PRODUCTO | software | beta | 1 | `tools/voz` |

## Por producto

El dueño de cada pieza (`producto`), con su estado y, si es un CLI, su grado. Lo que un producto compone sin ser su dueño está en su manifiesto (`productos/`).

| Producto | ID | Activo | Estado | Grado |
| --- | --- | --- | --- | --- |
| estratega-360 | TPL-estratega-360 | Estratega 360 de marca blanca: motor determinista en tres relojes (produccion, devengo, caja), estratega por caso sin LLM, cumplimiento con reglas citadas y capa semantica dbt + MetricFlow sobre DuckDB (0.1.0) | blueprint | — |
| estratega-360 | TPL-feature-estratega-360 | Lienzo de laboratorio del Estratega 360 (/laboratorio-estratega-360): entrevista con la cobertura del plan de vida, tres relojes con el puente de un mes, propuestas de dos casos lado a lado, estructura con la intercompania eliminada, tablero con agente y cumplimiento, sobre tres casos ficticios | blueprint | — |
| growth-nova | TPL-feature-cerebro-anuncios | Laboratorio del cerebro de anuncios de Growth NOVA (/laboratorio-cerebro-anuncios): las propuestas para una clinica dental sintetica con su semaforo, el consultorio, el embudo, las campanas, la atribucion y el cansancio desde las lecturas que cita la entrega; decidir una por una con el seco de anuncios-decide, la orden en modo manual y su seguimiento la semana siguiente. Solo sinteticos, almacen PGlite en memoria (PRP-025, fase 7) | blueprint | — |
| growth-nova | TPL-growth-nova | Growth NOVA de marca blanca, agent first: entrevista A2A que solo pregunta lo que falta, expediente por inquilino con fuente y huella, casos de uso vivos, kernel bayesiano (Beta-Binomial, Gamma-Poisson, Thompson, perdida esperada) calibrado contra la verdad plantada, unit economics derivado al centavo, estrategia NOVA con numeros dentro de los hechos, eleccion en los escenarios del pre-mortem con el Estratega 360, supervisor independiente, operacion en dry-run con cola HIL y ratio de automatizacion (0.1.0) | blueprint | — |
| recepcion | TPL-feature-recepcion | Recepcion: el mostrador de un negocio de servicios ficticio (/recepcion) compuesto en la capa con tools/calendario (agenda, reservas sin doble reserva y cancelar por el freno), sus datos sinteticos, sus intenciones (servicios, horario, horas libres) y la lectura de solo conteos (/api/recepcion/resumen) | blueprint | — |
| soporte-sap | TPL-cli-ss-cadena | CLI ss-cadena de Soporte SAP: verifica la cadena sha256 de eventos de una incidencia (solo lectura) | blueprint | no medido |
| soporte-sap | TPL-cli-ss-ingesta | CLI ss-ingesta de Soporte SAP: lee un documento por su vía y muestra sus campos con evidencia (solo lectura) | blueprint | no medido |
| soporte-sap | TPL-cli-ss-mapea | CLI ss-mapea de Soporte SAP: propone el mapeo de un exporte de tickets y muestra la cuenta (solo lectura) | blueprint | no medido |
| soporte-sap | TPL-cli-ss-respaldo | CLI ss-respaldo de Soporte SAP: simulacro de restauración por tenant en efímero, cronometrado S/M/L (solo lectura) | blueprint | no medido |
| soporte-sap | TPL-cli-ss-reuso | CLI ss-reuso de Soporte SAP: cuenta el reuso desde la matriz dominio × capa del SDD; --escribe reescribe el bloque del SDD (cambia estado, dry-run por defecto) | blueprint | no medido |
| soporte-sap | TPL-cli-ss-simulador | CLI ss-simulador de Soporte SAP: estado, simulación y ejecución contra el SAP simulado; ejecutar exige la aprobación de la sala (cambia estado, dry-run por defecto) | blueprint | no medido |
| soporte-sap | TPL-cli-ss-triage | CLI ss-triage de Soporte SAP: categoriza una incidencia y consulta la matriz sobre el grafo; --correo devuelve solo la huella técnica de un correo bajado por el Oráculo y su triage, y con el motor lee sus capturas con el Tesseract local dentro de bwrap (solo lectura) | blueprint | no medido |
| soporte-sap | TPL-feature-soporte-sap | App de Soporte SAP (/soporte-sap: laboratorio, experto, sala y chat del HIL, workspace del consultor y tablero del cliente), su contrato de negocio, su vitrina en Vercel (/vitrina/soporte-sap: los tres niveles, journey, deck, manual y la sección en vivo firmada) y la mesa del experto alojada en Cloudflare (/mesa/soporte-sap: casos propios, línea de tiempo, retro durable) | blueprint | — |
| soporte-sap | TPL-sala-a2a | Sala A2A: canales, hilos de un nivel y aprobaciones como fila que ningun componente que ejecuta un modelo puede fabricar; esquema propuesto con su suite de sabotajes S1-S7 (0.1.0) | blueprint | — |
| soporte-sap | TPL-soporte-sap | Soporte SAP en laboratorio: dominio de tres niveles (laboratorio, consultora, cliente), matriz problema-solucion sobre el grafo, simulador SAP y de tickets, anonimizador, cadena de eventos, mapeo y limpieza, SLA, pricing, impactos en MXN, respaldo por tenant y el agente FDE (0.1.0) | blueprint | — |
| ventas-whatsapp | TPL-feature-ventas-whatsapp | Panel del dueno (/ventas-whatsapp: bandeja con traspaso y tablero de ROAS), laboratorio del agente (/laboratorio-ventas-whatsapp) y rutas /api/ventas-whatsapp (webhook, flows, pagos, panel, a2a) | blueprint | — |
| ventas-whatsapp | TPL-ventas-whatsapp | Vendedor con IA en WhatsApp para pymes, fases 0-3 en laboratorio: canal Cloud API, agente acotado con barreras y traspaso, comercio con Flows cifrados y liga de pago, atribucion con Conversions API y ROAS, A2A multi-inquilino, venta y renta de numeros (N-01), BSP propio con Embedded Signup y cobro (N-02), y el simulador de Meta (0.1.0) | blueprint | — |

## Fuentes que se escanean

- `tools/*/`
- `tools/*/clis/*.mjs`
- `productos/`
- `src/features/*/`
- `src/lib/*/`
- `src/app/`
- `src/shared/`
- `src/types/`
- `public/`
- `.claude/skills/*/`
- `.claude/specs/*/`
- `.claude/goals/*/`
- `.claude/PRPs/*.md`
- `.claude/design-systems/*/`
- `.claude/hooks/*`
- `.claude/rules/*.md`
- `.claude/gobernanza/`
- `.claude/imprenta/`
- `.claude/memory/`
- `.claude/*.json`
- `docs/*.md`
- `docs/*/`
- `scripts/*.mjs`
- `scripts/*.ts`
- `scripts/*/`
- `supabase/migrations/*.sql`
- `hermes/*`
- `trayectorias/`
- `inventario/`
- `erp/*/`
- `erp/*.md`
- `grafo/*/`
- `grafo/*`
- `infra/*/`
- `sitios/*/`
- `AGENTS.md`
- `CLAUDE.md`
- `GEMINI.md`
- `Dockerfile`
- `docker-compose.yml`
- `Caddyfile`
- `.hermes-baseline.json`
- `opencode.json`
- `cli-impreso`

Una unidad que ninguna fila cubre pone el gate en rojo: el asiento nace con la pieza.
