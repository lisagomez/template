# Oráculo Empresarial (Turno 25)

Responde preguntas sobre una empresa (facturación CFDI, gastos, proveedores, inventario, contratos y políticas) a partir de
SUS documentos, con cifras calculadas y la regla citada, sin que el agente invente un número.

## Qué hace

- **Ingiere la carpeta de una empresa**, recorriéndola entera: CFDI 3.3 y 4.0 en XML, CSV/TSV, JSON, Markdown, TXT y PDF
  con capa de texto. Deduplica por SHA-256 y crea una tabla SQL por cada archivo tabular (`tabla_*`).
- **Carga una carpeta de Google Drive** (`ingestar-drive`, con sus subcarpetas) como si fuera local: la baja con el CLI
  `gog` a una carpeta temporal que se borra al terminar, exporta los Docs a Markdown y las Hojas a CSV, y cita cada
  archivo como `drive://<carpeta>/<ruta>`.
- **Carga los correos de Gmail que llevan las etiquetas de recepción del cliente** (`ingestar-gmail`, con las que
  guardó `configurar etiquetas`): el texto de cada correo y sus
  adjuntos, citados `gmail://…`. **La etiqueta es el consentimiento**: un correo sin ella no entra, aunque venga en el
  mismo hilo. Entran como **fuente externa**: se consultan y se buscan, pero no crean reglas, ni entradas de la lista
  69-B, ni el perfil de la empresa, y el RFC propio se pide en vez de adivinarlo.
- **Carga un calendario de vencimientos** (`ingestar-agenda`) como tabla (`tabla_agenda_<calendario>`: fecha de
  inicio y fin, título y descripción; sin invitados ni lugar) y **cruza cada factura en PPD** con sus eventos: «posible
  vencimiento en la agenda el …» si un evento nombra su folio, UUID, RFC o la contraparte, o «sin vencimiento».
- **Da la radiografía del negocio**: ingresos, egresos y balance neto de los CFDI, las reglas extraídas de las políticas y la
  integridad de su cadena de eventos (SHA-256).
- **Responde una pregunta** con un motor determinista que cruza reglas, finanzas, SQL y búsqueda de texto (FTS5): por
  ejemplo, si un proveedor está en la lista 69-B del SAT, qué facturas van en PPD o qué lotes están en cuarentena.
- **Deja que un agente consulte por SQL**, de solo lectura (`SELECT` o `WITH`).
- **Frena las escrituras**: una regla o una reserva contable se queda como propuesta `PENDIENTE` hasta que una persona la
  confirma con su código (`CONFIRMAR freno_…`).
- Todo eso por **CLI** (`node src/cli.ts …`) y por un **servidor MCP** por stdio con las mismas herramientas.

### Qué no hace

- **No está registrado como MCP en este repo**: ni `.mcp.json` ni una skill lo cargan. Registrarlo cambia la superficie
  de herramientas del agente y es un CDC (C1); el ejemplo está en `integracion/mcp.ejemplo.json`.
- **No trae el `instalar.sh` del paquete original**: reemplazaba `AGENTS.md`, `CLAUDE.md` y `GEMINI.md` del proyecto donde se
  corre (las instrucciones de la fábrica) y registraba el MCP en la configuración global de Antigravity.
- **No lee un PDF escaneado** sin `pdftotext`; no hace OCR.
- **No escribe en Google Drive, Gmail ni Calendar**: solo lista, busca y baja (las pruebas vigilan cada comando que
  recibe `gog`, y Gmail va siempre con `--gmail-no-send`). No archiva, marca, etiqueta, responde ni envía. Tampoco guarda
  credenciales de Google: las lleva `gog`. `ingestar-drive`, `ingestar-gmail` e `ingestar-agenda` van solo por
  terminal; no son herramientas MCP.
- **No cree lo que llega por correo**: una «regla» escrita en un correo, una lista 69-B adjunta o un perfil con otro RFC
  no cambian lo que el Oráculo dice. Un CFDI de nómina que llegue por correo (RFC, CURP y salario de un empleado) no
  se carga ni se copia. El cruce PPD y agenda es una coincidencia de texto: dice «posible».
- **No lee de Drive** presentaciones, formularios ni dibujos de Google, ni archivos de más de 50 MB: los lista como
  omitidos, con su motivo.
- **No da veredicto sin datos**: con la base vacía lo dice (`VACIA_PENDIENTE_INGESTA`) y no responde con suposiciones.
- No se probó con datos reales: lo probado es la demo y el corpus sintético.

## Casos de uso

- **Quien dirige o administra la empresa**, al preguntar «¿cuánto facturamos y cuál es el balance?»: la cifra calculada
  de sus CFDI, no estimada.
- **Quien lleva cuentas por cobrar y por pagar**: etiqueta en Gmail los correos con facturas, los carga, y ve qué
  facturas en PPD tienen su vencimiento en el calendario de pagos y cuáles no.
- **Quien lleva lo fiscal**, cuando revisa proveedores: si alguno está en la lista 69-B del SAT, cuánto se le compró y qué
  facturas de gasto rompen la política de efectivo.
- **Quien opera almacén o cadena de frío**: qué lotes están en cuarentena y por qué, o qué pasó en una cámara en un mes.
- **Un agente de IA** con el MCP registrado (tras su CDC): responde con las herramientas `oraculo_*` en lugar de inventar.

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18` (usa `node:sqlite`, experimental en Node 22, y corre TypeScript sin compilar).
- **Dependencias del sistema**: ninguna obligatoria. `pdftotext` (poppler) para leer PDF; sin él, un PDF no se lee.
  `gog` (probado con la v0.48.0, conectado a la cuenta con permiso de lectura en Drive, Gmail y Calendar) solo para
  `ingestar-drive`, `ingestar-gmail` e `ingestar-agenda`.
- **CPU, GPU y memoria**: sin GPU. Medido el 2026-11-15 en la máquina del laboratorio (WSL2): ingerir el corpus sintético
  de 1 000 documentos tardó 6.061 s (real). Memoria: no medido.
- **Servicios externos**: ninguno en modo `local`. Con `ingestar-drive`, `ingestar-gmail` e `ingestar-agenda`, las APIs de Drive, Gmail y
  Calendar por `gog`. En modo
  `cloudflare`, la API de Cloudflare D1 (y R2 para los archivos).
- **Variables de entorno**: `ORACULO_HOME`, `ORACULO_DB_PATH`, `ORACULO_BLOBS_PATH`, `ORACULO_MODO`, `ORACULO_INQUILINO`,
  `ORACULO_RFC_EMPRESA`; y para el modo nube, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_D1_DATABASE_ID` y
  `CLOUDFLARE_R2_BUCKET`. Para Drive, las de `gog`: `GOG_BIN` (su ruta, si no está en el PATH), `GOG_ACCOUNT` y, con su
  llavero de archivo, `GOG_KEYRING_PASSWORD`; el Oráculo no las lee ni las imprime, se las pasa a `gog`.
- **Almacenamiento**: una base SQLite y una bóveda de archivos en `ORACULO_HOME` (por defecto `.oraculo/` dentro de esta
  carpeta, ignorada por git). `node src/cli.ts limpiar` borra la base, compactándola para que lo borrado no quede
  en el archivo, y las copias de los documentos; la carpeta original de la empresa no se toca.
- **Salida del perímetro (C4)**: en modo `local`, nada sale de la máquina. Las cargas de Google traen a la máquina datos
  de la cuenta de la empresa (con Gmail, también de quien le escribe); a Google solo van las peticiones de lectura.
  Con los datos reales del laboratorio, en su máquina y en modo `local`, lo autoriza la AISIA firmada el 2026-11-16
  (`.claude/gobernanza/AISIA-oraculo-empresarial.md`, retención de 90 días). Con datos de otra empresa, no: es otra
  revisión. En modo `cloudflare` (y con `oraculo_sincronizar_cloudflare`), los datos de la empresa van a Cloudflare:
  con datos reales eso incluye nómina, contratos y RFC de terceros, y **no tiene decisión C4 ni AISIA**. Hasta
  tenerlas, solo datos sintéticos.

## Uso

```bash
cd tools/oraculo-empresarial
npm run demo                                   # ingiere demo-empresa/ y enseña la radiografía
npm run generar-sintetico                      # crea sintetico/: 1 000 documentos de una empresa ficticia
node src/cli.ts ingestar ./sintetico
node src/cli.ts ingestar-drive "https://drive.google.com/drive/folders/<id>" RFC_DE_LA_EMPRESA   # necesita gog
node src/cli.ts configurar rfc RFC_DE_LA_EMPRESA                          # una vez; las etiquetas y el
node src/cli.ts configurar etiquetas "Facturas recibidas,Proveedores"     # calendario se comprueban en Google
node src/cli.ts configurar calendario "Vencimientos"
node src/cli.ts ingestar-gmail                                            # los correos con esas etiquetas
node src/cli.ts ingestar-agenda 2026-01-01 2026-12-31                     # el calendario, como tabla
node src/cli.ts preguntar "¿Qué proveedores están en la lista 69-B?"
node src/cli.ts sql "SELECT sku, lote_id, estado_lote FROM tabla_inventario_lotes_gs1 WHERE estado_lote != 'DISPONIBLE'"
node src/cli.ts reglas
node src/cli.ts limpiar                        # borra la base y las copias de los documentos
```

### Conectar la cuenta de Google de la empresa

Con `gog` v0.48.0 instalado y el JSON de un cliente OAuth de escritorio de la empresa (su propio proyecto de Google
Cloud), `bash conectar-google.sh /ruta/a/client_secret_….json` la conecta **solo lectura**: `gmail.readonly`,
`calendar.readonly` y `drive.readonly`. Pide el correo y la contraseña del llavero sin mostrarla, y los deja en
`~/.config/gogcli/oraculo.env` (modo 600), que se carga en cada terminal con `set -a; . ~/.config/gogcli/oraculo.env; set +a`.

### Las etiquetas de recepción las configura el cliente

Que el correo con facturas llegue etiquetado lo hace Gmail con un filtro que el cliente crea en su cuenta; el Oráculo
no crea filtros ni etiquetas (no tiene permiso de ajustes, a propósito). En Gmail:

1. **Crear la etiqueta**: en la barra lateral, «Etiquetas» → «+» (por ejemplo, «Facturas recibidas»).
2. **Crear el filtro**: en la búsqueda, «Mostrar opciones de búsqueda»; en «Contiene las palabras», `filename:xml`, y
   marcar «Tiene archivos adjuntos» (o en «De», las direcciones de los proveedores). «Crear filtro» → «Aplicar la
   etiqueta: Facturas recibidas» y «Aplicar el filtro también a las conversaciones que coincidan» → «Crear filtro».
3. **Decírselo al Oráculo**: `node src/cli.ts configurar etiquetas "Facturas recibidas"`. Se comprueba que existe; con
   operadores de búsqueda o mal escrita, no se guarda.

Un filtro amplio (todo adjunto XML) deja entrar lo que mande cualquiera. Por eso lo que llega por correo es fuente
externa. La configuración vive en `configuracion.json` junto a la base, modo 600, y `limpiar` no la toca.

Por MCP (stdio): `node src/cli.ts mcp`. Herramientas: `oraculo_ingestar_carpeta`, `oraculo_preguntar`,
`oraculo_radiografia`, `oraculo_sql`, `oraculo_reglas`, `oraculo_proponer_cambio`, `oraculo_confirmar_freno` y
`oraculo_sincronizar_cloudflare`.

## El corpus sintético

`npm run generar-sintetico` escribe en `sintetico/` (ignorada por git) 1 000 documentos de una empresa ficticia: CFDI de
ingresos, de egresos y de nómina, contratos, tablas operativas, políticas y expedientes de calidad. El generador lleva
una semilla fija: el 2026-11-15 se regeneró y salió **idéntico byte a byte** al corpus del paquete original (1 000
archivos, 0 diferencias). Por eso no se guarda en el repo.

## Integración con un agente

`integracion/` guarda, como referencia y sin cargarse solas, lo que el paquete original activaba en el proyecto: las
instrucciones de agente (su `AGENTS.md`/`GEMINI.md`), su skill y un ejemplo de `.mcp.json`. Activar cualquiera de las tres
es un CDC (C1): diff, `npm run regresion`, aprobación del laboratorio y entrada en `BITACORA-CDC.md`.

## Pruebas

`npm run prueba` (también la corre `npm run prueba:tools`): de punta a punta, en memoria y por el protocolo MCP. Cubre la
ingesta de la demo, las tablas elásticas, las cifras deterministas y la cadena SHA-256, la detección de un proveedor en
69-B y de un CFDI en PPD, las reglas con su cita y el freno de las escrituras. Y que `limpiar` no deja rastro: ni
copias de los documentos ni restos en el archivo de la base o su WAL, por la línea de comandos y con la base abierta.
Y `ingestar-drive` contra un `gog` falso (`prueba-drive.ts`): dos páginas, una subcarpeta, Docs y Hojas exportados, lo
omitido con su motivo, un nombre que intenta salirse de la carpeta, que solo lista y baja, y que la temporal se borra.
Y `ingestar-gmail` e `ingestar-agenda` (`prueba-gmail-agenda.ts`), con ataques a propósito: un correo sin la etiqueta
en un hilo etiquetado, un correo con una «regla», una lista 69-B, un perfil con otro RFC y una nómina adjuntos, una «etiqueta» con
operadores de búsqueda, invitados y lugar en un evento; y el cruce PPD y agenda con coincidencia y sin ella. Su
contraprueba (2026-11-16): doce sabotajes, uno por protección, y cada uno tumba al menos una prueba. Y `configurar`
(misma prueba): etiquetas y calendario comprobados en Google, el RFC, el modo 600, las cargas sin argumentos y que
`limpiar` no borre la configuración; cuatro sabotajes más, y cada uno la tumba.

## Futuro

`PLAN-FUTURO-SAAS-Y-ENCRIPTACION.md`: la arquitectura propuesta para nube, cifrado, Cloudflare propio del cliente (BYOC)
y suscripciones. Es una propuesta, sin construir.

## Cambios

- **1.2.0** (2026-11-16): `ingestar-gmail` (los correos con las etiquetas que elijas, texto y adjuntos) e
  `ingestar-agenda` (un calendario como tabla), como fuente externa; el motor cruza las facturas en PPD con la agenda.
  `ingestarCarpetaEmpresa` recibe sus opciones en un objeto (`etiquetaOrigen`, `fuenteExterna`). `configurar` guarda el
  RFC, las etiquetas de recepción y el calendario del cliente. Prueba nueva: `prueba-gmail-agenda.ts`.
- **1.1.0** (2026-11-16): `ingestar-drive` carga una carpeta de Google Drive por el CLI `gog`, solo lectura.
  `ingestarCarpetaEmpresa` acepta cómo citar cada archivo (por defecto, su ruta). Prueba nueva: `prueba-drive.ts`.
- **1.0.1** (2026-11-16): `limpiar` borra también las copias de los documentos (antes quedaban las 7 de 7 de la
  demo) y compacta la base, que guardaba lo borrado (el RFC 69-B de la demo, 11 veces). Prueba nueva: `prueba-limpiar.ts`.
- **1.0.0** (2026-11-15): entra al template desde el paquete `oraculo-empresarial-turno25.zip`, como herramienta y sin
  tocar las instrucciones de la fábrica. Las rutas de la máquina de origen se cambiaron por rutas del repo; el corpus
  sintético se regenera en lugar de guardarse.
