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
- **Atiende un dump de SAP que llega por correo** (`atender`, 1.3.0). Una etiqueta de Gmail puede tener una **acción**
  de un catálogo cerrado (`configurar accion "DUMP" triage-sap`). Al correr `atender`, el Oráculo baja cada correo con
  esa etiqueta a una carpeta temporal, se la pasa a `ss-triage --correo` de `tools/soporte-sap` y guarda un **reporte
  local** por correo: la huella técnica del cuerpo y de los adjuntos (transacciones, mensajes, objetos y errores de
  ABAP), lo que no se pudo leer con su tipo y su motivo, el sistema que nombra el correo (S/4HANA, ECC o los dos) y lo
  que dice el triage de Soporte SAP en cada uno. Ni el texto del correo, ni su remitente, ni su asunto, ni el nombre o
  las celdas de un adjunto salen del proceso que los lee.
- **Lee las capturas de un dump** (1.4.0): con las tres variables del motor exportadas (ver Uso), cada PNG, JPEG o WebP
  del correo, hasta seis, pasa por el Tesseract de la máquina **dentro de `bwrap`** (sin red, sin ver `$HOME` salvo el
  Tesseract y `pytesseract` en solo lectura, ni el correo, sin escribir en disco), y de la imagen sale solo su huella técnica, con las transacciones confirmadas por el
  catálogo de la mesa (`VAO1` → `VA01`). El reporte guarda el motor y cuántas transacciones no se confirmaron; el
  resumen dice qué se leyó por OCR, o que estuvo apagado.
- **Da la radiografía del negocio**: ingresos, egresos y balance neto de los CFDI, las reglas extraídas de las políticas y la
  integridad de su cadena de eventos (SHA-256).
- **Responde una pregunta** con un motor determinista que cruza reglas, finanzas, SQL y búsqueda de texto (FTS5): por
  ejemplo, si un proveedor está en la lista 69-B del SAT, qué facturas van en PPD o qué lotes están en cuarentena.
- **Deja que un agente consulte por SQL**, de solo lectura (`SELECT` o `WITH`).
- **Frena las escrituras**: una regla o una reserva contable se queda como propuesta `PENDIENTE` hasta que una persona la
  confirma con su código (`CONFIRMAR freno_…`).
- Todo eso por **CLI** (`node src/cli.ts …`) y por un **servidor MCP** por stdio con las mismas herramientas.
- **Respalda lo que guarda** (1.5.0): `respaldar` copia la base (con `VACUUM INTO`, comprobada con `integrity_check`),
  las copias de los documentos y la configuración, con el SHA-256 de cada archivo; `restaurar` verifica todas las
  huellas antes de tocar nada y, al terminar, compara los conteos con los del respaldo. Sin los reportes de `atender`.
- **Se conecta a un cliente de LLM** (1.5.0): `conectar claude-desktop|claude-code|codex|gemini` imprime el bloque de
  configuración MCP con las rutas de la máquina; `diagnostico` dice qué tiene y qué le falta la máquina.
- **Se entrega a una empresa sin el repo** (1.5.0): `npm run empaqueta:oraculo` (en la raíz) arma un zip autocontenido
  con el Oráculo y lo que `atender` usa de Soporte SAP, el grafo y el extractor, y lo prueba fuera del repo.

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
- **No carga en la base un correo con acción**: `preguntar` y `buscar` no lo ven. Una etiqueta es de recepción o tiene
  acción, nunca las dos (`configurar` lo rechaza en las dos direcciones, e `ingestar-gmail` no carga una con acción).
- **No le da prioridad a un dump**: la urgencia y el impacto los declara el cliente con palabras que no salen del
  correo, así que el reporte dice «no evaluada» (sí marca el piso de nómina si la huella es de HCM). La matriz del
  triage es la **sintética** del laboratorio: un caso en el reporte quiere decir que el dump se parece a uno de prueba, y
  nadie aplica nada en un SAP desde aquí (D6).
- **No atiende solo**: `atender` corre cuando el laboratorio lo pide, no con un cron ni con avisos de Gmail. No lee un
  PDF escaneado ni un `.xls` viejo, ni una imagen sin el motor, sin `bwrap`, en GIF, TIFF o BMP, más de seis por correo
  o de más de 80 MP a 3x: los dice con su motivo. Una huella vacía es «nada técnico legible», nunca «sin solución».
- **No lee perfecto una captura**: en el corpus sintético de texto a pantalla completa sale el 78 % de los códigos (el
  63 % con letra monoespaciada); en el de la ventana de SAP GUI con la pila en una tabla, el 81 %, y de la pila de una
  captura real se leen el 61 % de las palabras (PRP-018). Un mensaje, un error de ABAP, un nombre Z o un nombre estándar
  mal leídos salen así; el reporte lo avisa. Una imagen
  pegada dentro del HTML del cuerpo puede no llegar como adjunto (`gog` baja el cuerpo saneado): si no llega, el
  reporte no la menciona. No manda una imagen a ningún motor externo.
- **No da veredicto sin datos**: con la base vacía lo dice (`VACIA_PENDIENTE_INGESTA`) y no responde con suposiciones.
- **No escribe en la configuración de un cliente de LLM**: `conectar` imprime el bloque y quien opera la máquina lo pega.
- **No cifra los respaldos**, como no cifra la base (AISIA §5), ni los programa: `respaldar` corre cuando se pide. Un
  respaldo no alarga la retención: caduca a los 90 días y `limpiar` borra los de la casa (no los copiados a otro sitio).
- **La distribución no lleva el repo**: ni el ERP, ni la memoria, ni la gobernanza, ni las pruebas, ni este README.
  De Soporte SAP solo va lo que alcanza `ss-triage`, en un archivo (sin su pricing, su FDE ni su laboratorio).
- No se probó con datos reales: lo probado es la demo y el corpus sintético.

## Casos de uso

- **Quien dirige o administra la empresa**, al preguntar «¿cuánto facturamos y cuál es el balance?»: la cifra calculada
  de sus CFDI, no estimada.
- **Quien lleva cuentas por cobrar y por pagar**: etiqueta en Gmail los correos con facturas, los carga, y ve qué
  facturas en PPD tienen su vencimiento en el calendario de pagos y cuáles no.
- **Quien lleva lo fiscal**, cuando revisa proveedores: si alguno está en la lista 69-B del SAT, cuánto se le compró y qué
  facturas de gasto rompen la política de efectivo.
- **Quien opera almacén o cadena de frío**: qué lotes están en cuarentena y por qué, o qué pasó en una cámara en un mes.
- **Quien da soporte SAP**: etiqueta DUMP el correo con el dump de un cliente y corre `atender`; el reporte le dice de
  qué transacción, mensaje y objeto se trata, para qué sistema y si se parece a un caso de la matriz, sin abrir el
  correo en otro lado.
- **Un agente de IA** con el MCP registrado (tras su CDC): responde con las herramientas `oraculo_*` en lugar de inventar.
- **El laboratorio, al entregar el Oráculo a una empresa**: `npm run empaqueta:oraculo` desde un commit limpio da el zip,
  su `.sha256` y un manifiesto con la versión de cada pieza; la empresa lo descomprime, corre `npm run diagnostico` y
  conecta su Claude, Codex o Gemini con `npm run conectar`, sin acceso al repo.
- **Quien opera la máquina de la empresa**: `npm run respaldar -- /otro/disco` antes de actualizar o cada día, y
  `restaurar` si la base se daña o se borra por error; la restauración se comprueba sola.

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18` (usa `node:sqlite`, experimental en Node 22, y corre TypeScript sin compilar).
- **Dependencias del sistema**: ninguna obligatoria. `pdftotext` (poppler) para leer PDF; sin él, un PDF no se lee.
  `gog` (probado con la v0.48.0, conectado a la cuenta con permiso de lectura en Drive, Gmail y Calendar) solo para
  `ingestar-drive`, `ingestar-gmail`, `ingestar-agenda` y `atender`. `atender` necesita además `tools/soporte-sap`,
  `tools/grafo-conocimiento` y `tools/extractor-documental` del repo, construidas (`npm run prepara:gate` en la raíz):
  si faltan, lo dice y no guarda nada. Para leer capturas (opcional): Tesseract 5.5.0 con `eng`, `python3` con Pillow y
  `pytesseract`, y `bwrap` (bubblewrap, probado con la 0.11.1, sin privilegios); sin `bwrap` no hay OCR.
- **CPU, GPU y memoria**: sin GPU. Medido el 2026-11-15 en la máquina del laboratorio (WSL2): ingerir el corpus sintético
  de 1 000 documentos tardó 6.061 s (real). Memoria: no medido. Una captura full HD, 1,27 s de OCR de media (2,06 s el
  correo entero, por `ss-triage` y `bwrap`), y una 4K, 4,6 s (PRP-017, corpus sintético); tope de 15 s por imagen.
- **Servicios externos**: ninguno en modo `local`. Con `ingestar-drive`, `ingestar-gmail` e `ingestar-agenda`, las APIs de Drive, Gmail y
  Calendar por `gog`. En modo
  `cloudflare`, la API de Cloudflare D1 (y R2 para los archivos).
- **Variables de entorno**: `ORACULO_HOME`, `ORACULO_DB_PATH`, `ORACULO_BLOBS_PATH`, `ORACULO_MODO`, `ORACULO_INQUILINO`,
  `ORACULO_RFC_EMPRESA`; y para el modo nube, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_D1_DATABASE_ID` y
  `CLOUDFLARE_R2_BUCKET`. Para Drive, las de `gog`: `GOG_BIN` (su ruta, si no está en el PATH), `GOG_ACCOUNT` y, con su
  llavero de archivo, `GOG_KEYRING_PASSWORD`; el Oráculo no las lee ni las imprime, se las pasa a `gog`.
  `ORACULO_SS_TRIAGE`, la ruta de `ss-triage` si no es la del repo; corre con `PATH` y, si están, las tres del motor
  de OCR (`TESSERACT_CMD`, `TESSDATA_PREFIX` y `LD_LIBRARY_PATH`), por lista cerrada: nunca las de `gog`.
- **Almacenamiento**: una base SQLite y una bóveda de archivos en `ORACULO_HOME` (por defecto `.oraculo/` dentro de esta
  carpeta, ignorada por git). `node src/cli.ts limpiar` borra la base, compactándola para que lo borrado no quede
  en el archivo, y las copias de los documentos; la carpeta original de la empresa no se toca. Los reportes de
  `atender` van en `reportes/<acción>/` junto a la base (carpeta 700, archivos 600), duran 90 días (`atender` borra los
  vencidos al empezar) y `limpiar` los borra todos. **No se respaldan**: no están en ningún inventario de respaldo.
  En la distribución (1.5.0), sin `ORACULO_HOME` la casa es `~/.oraculo-empresarial`, fuera del paquete, para que
  cambiar de versión no toque los datos. `respaldar` deja cada respaldo en `respaldos/` junto a la base (o en la carpeta
  que se le dé), carpeta 700 y archivos 600; lo que guarda está en la tabla de «Respaldo», abajo.
- **Salida del perímetro (C4)**: en modo `local`, nada sale de la máquina. Las cargas de Google traen a la máquina datos
  de la cuenta de la empresa (con Gmail, también de quien le escribe); a Google solo van las peticiones de lectura.
  Con los datos reales del laboratorio, en su máquina y en modo `local`, lo autoriza la AISIA firmada el 2026-11-16
  (`.claude/gobernanza/AISIA-oraculo-empresarial.md`, retención de 90 días). Con datos de otra empresa, no: es otra
  revisión. `atender` no saca nada de la máquina (ni `ss-triage` ni el triage llaman a un servicio), pero lo que trae
  son correos de **clientes del laboratorio** con datos de otra empresa: con correos reales necesita la **v2 de la
  AISIA**, y la revisión 16 de la de Soporte SAP. Lo que el agente lee va al proveedor del modelo, así que el resumen
  de `atender` enmascara los nombres del cliente (`Z…`, `Y…`, `/…/…`) y el reporte entero, que los lleva, solo lo
  enseña `reporte <id>` en una terminal (C1 reducido). Es una regla, no un cerrojo: un agente que abre el archivo, lo ve.
  Estado de la v2: firmada el 2026-11-16 (`.claude/gobernanza/AISIA-oraculo-empresarial.md`).
  `atender` puede correr con los correos reales que el laboratorio etiquete, en su máquina.
  Las capturas (1.4.0) se leen en la máquina, con el OCR local y aislado: **ninguna imagen ni su texto salen del
  perímetro**. Con capturas reales necesitan la **v3 de la AISIA** y la revisión 17 de la de Soporte SAP.
  Estado de la v3: firmada el 2026-11-16 (`.claude/gobernanza/AISIA-oraculo-empresarial.md`).
  Con las tres variables exportadas, `atender` lee las capturas reales que el laboratorio etiquete, en su máquina.
  Con el PRP-018, la huella del reporte lleva también lo estándar de SAP de una pila de llamadas (`CL_…`, `SAPL…`…), y
  eso pide la **v4 de la AISIA** y la revisión 18 de la de Soporte SAP.
  Estado de la v4: firmada el 2026-11-16 (`.claude/gobernanza/AISIA-oraculo-empresarial.md`).
  `atender` vuelve a correr sobre los correos reales que el laboratorio etiquete, con la huella de la pila.
  En modo `cloudflare` (y con `oraculo_sincronizar_cloudflare`), los datos de la empresa van a Cloudflare: con datos
  reales eso incluye nómina, contratos y RFC de terceros, y **no tiene decisión C4 ni AISIA**. Hasta tenerlas, solo
  datos sintéticos.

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
node src/cli.ts configurar accion "DUMP" triage-sap                       # una vez: la etiqueta DUMP tiene acción
node src/cli.ts atender                                                    # un reporte local por correo con DUMP
node src/cli.ts atender "DUMP" --rehacer                                   # solo esa etiqueta, y vuelve a analizar
node src/cli.ts reporte 18c2f0a1b2c3d4e5         # el reporte entero de un correo: solo en tu terminal, no en un agente
node src/cli.ts limpiar                        # borra la base, las copias de los documentos y los reportes
node src/cli.ts respaldar /otro/disco          # 1.5.0: respaldo verificado (sin carpeta, en respaldos/ de la casa)
node src/cli.ts respaldos                      # los que hay, del más nuevo al más viejo
node src/cli.ts restaurar <carpeta-del-respaldo>   # con datos en la casa, --forzar (y antes respalda lo de ahora)
node src/cli.ts conectar codex                 # el bloque MCP para Codex; también claude-desktop, claude-code, gemini
node src/cli.ts diagnostico                    # qué tiene y qué le falta la máquina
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

### Las acciones por etiqueta: DUMP y el triage de Soporte SAP

**Para leer las capturas** (1.4.0), una vez por terminal, antes de `atender` (con el Tesseract extraído en
`~/.local/tesseract`, como en la máquina del laboratorio; en otra máquina, sus rutas):

```bash
export TESSERACT_CMD="$HOME/.local/tesseract/usr/bin/tesseract"
export TESSDATA_PREFIX="$HOME/.local/tesseract/usr/share/tesseract-ocr/5/tessdata"
export LD_LIBRARY_PATH="$HOME/.local/tesseract/usr/lib/x86_64-linux-gnu"
```

Sin ellas, el OCR está apagado y el resumen lo dice («apagado»); sin `bwrap`, «sin aislamiento». Son rutas, no
secretos, y el Oráculo no le pasa a `ss-triage` nada más que ellas y `PATH`.

1. **En Gmail**, crear la etiqueta DUMP (y, si se quiere, un filtro que la ponga, como arriba).
2. **Decírselo al Oráculo, una vez**: `node src/cli.ts configurar accion "DUMP" triage-sap`. Se comprueba que la
   etiqueta existe y no lleva operadores; la acción tiene que ser del catálogo (hoy, solo `triage-sap`), y una
   etiqueta de recepción no puede tener acción.
3. **Poner la etiqueta** a un correo con un dump y correr `node src/cli.ts atender`. Por pantalla, una línea por
   correo: el ID de Gmail, la fecha, los sistemas, el módulo, la transacción, el mensaje, el caso de la matriz (o «sin
   caso», o «nada técnico legible»), lo que no se leyó, qué se leyó por OCR y la ruta del reporte. Una transacción o un mensaje del cliente
   sale enmascarado (`ZSD01` → `Z…`, `YMM 042` → `Y… 042`, `/ACME/CARGA` → `/…/…`); lo estándar, entero.
4. **Leer el reporte entero**, con esos nombres, en una terminal propia: `node src/cli.ts reporte <id>`. Con la salida
   redirigida (un agente, una tubería) no se muestra, porque lo que lee un agente va al proveedor del modelo (C1
   reducido, PRP-016).

Cada corrida analiza hasta 25 correos (dice `quedan: true` si faltaron), salta los que ya tienen reporte (salvo con
`--rehacer`) y no analiza los de más de 90 días. La etiqueta se pone por mensaje: si se etiqueta una conversación
entera, cada respuesta con el dump citado sale en su propio reporte.

Por MCP (stdio): `node src/cli.ts mcp`. Herramientas: `oraculo_ingestar_carpeta`, `oraculo_preguntar`,
`oraculo_radiografia`, `oraculo_sql`, `oraculo_reglas`, `oraculo_proponer_cambio`, `oraculo_confirmar_freno` y
`oraculo_sincronizar_cloudflare`.

## Distribución para una empresa (1.5.0)

Hasta la 1.4.0 la empresa recibía un zip con solo esta carpeta (el último, la 1.2.0), y desde la 1.3.0 `atender`
necesita `ss-triage` de `tools/soporte-sap`, que carga el grafo, el extractor y dos catálogos de la mesa por rutas del
monorepo: fuera de él, se detenía. `npm run empaqueta:oraculo` (en la raíz; `scripts/empaqueta-oraculo.mjs`) arma
`distribucion/oraculo-empresarial-<versión>.zip` (ignorada por git) con su `.sha256`:

- esta carpeta sin `pruebas/`, `integracion/`, `.oraculo/`, `sintetico/` ni este README (lleva el del laboratorio);
- `ss-triage` en **un archivo** por esbuild, con solo lo que usa de Soporte SAP, el grafo, el extractor y zod;
- el `tesseract.py` del extractor y los dos catálogos de la mesa **recortados** a los códigos de transacción;
- en la raíz: el lanzador `oraculo.mjs` (comprueba Node y calla el aviso de SQLite), un `package.json` con los
  `npm run`, la guía `GUIA-EMPRESA.md` como README, `CAMBIOS.md` y `oraculo-distribucion.json`, el manifiesto con la
  versión de cada pieza, el commit de origen (y si estaba limpio) y el SHA-256 de cada archivo. Su presencia es lo que
  saca la casa a `~/.oraculo-empresarial`.

Lo vigila una **lista cerrada**: un archivo fuera de ella tumba el empaquetado. Después la prueba descomprime el zip en
un temporal con otro HOME y sin variables del Oráculo y corre la versión, `npm run demo`, `diagnostico`, el handshake MCP
(solo JSON-RPC en la salida, la versión real, `tools/list` y una llamada), `atender` de punta a punta con un `gog` falso,
respaldar → limpiar → restaurar y `conectar`. Medido el 2026-11-18: 40 archivos, 267 KB; los 15 pasos en verde.
Contraprueba del mismo día: sin los catálogos cae `atender`, y con un archivo de más cae la lista cerrada.

Entregarlo es gate humano: el script no publica ni sube nada. Con datos reales de una empresa hace falta su AISIA
(la v4 cubre solo los datos del laboratorio, y nombra «registrar el Oráculo como MCP» y «datos de otra empresa» entre
sus disparadores de revisión): hasta entonces, la demo o datos ficticios, como con la 1.2.0.

### Respaldo

Lo que no está en esta tabla no se respalda (`docs/FASE0-INFRAESTRUCTURA.md` §9). `respaldar` es el nivel N0 (§9.2):
copia local con la restauración comprobada en cada `restaurar`; llevarla a otro disco es decisión de quien opera la
máquina. RPO y RTO: **desconocidos** hasta cerrar el GATE 3 en la máquina de la empresa.

| Activo | ¿Reconstruible? | Criticidad | En el respaldo |
|---|---|---|---|
| La base (`empresa.sqlite`) | Solo volviendo a ingerir, si la carpeta original y los correos siguen ahí | Media | Sí, con `VACUUM INTO` e `integrity_check` |
| Las copias de los documentos (`archivos/`) | Igual que la base | Media | Sí |
| `configuracion.json` (RFC, etiquetas, calendario, acciones) | Sí, a mano | Baja | Sí |
| Los reportes de `atender` (`reportes/`) | Sí: se rehacen con `atender --rehacer` mientras el correo siga etiquetado | — | **No** (AISIA: no se respaldan) |
| El código | Sí: el zip de la versión y su `.sha256` | Baja | No |

## El corpus sintético

`npm run generar-sintetico` escribe en `sintetico/` (ignorada por git) 1 000 documentos de una empresa ficticia: CFDI de
ingresos, de egresos y de nómina, contratos, tablas operativas, políticas y expedientes de calidad. El generador lleva
una semilla fija: el 2026-11-15 se regeneró y salió **idéntico byte a byte** al corpus del paquete original (1 000
archivos, 0 diferencias). Por eso no se guarda en el repo.

## Integración con un agente

`integracion/` guarda, como referencia y sin cargarse solas, lo que el paquete original activaba en el proyecto: las
instrucciones de agente (su `AGENTS.md`/`GEMINI.md`), su skill y un ejemplo de `.mcp.json`. Activar cualquiera de las tres
es un CDC (C1): diff, `npm run regresion`, aprobación del laboratorio y entrada en `BITACORA-CDC.md`.
Fuera del repo, en la máquina de una empresa, el bloque lo da `conectar` (1.5.0) y no sale `integracion/`: las reglas
de uso que el agente necesita ya viajan en el `initialize` del servidor (`instructions`).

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
`limpiar` no borre la configuración; cuatro sabotajes más, y cada uno la tumba. Y las acciones por etiqueta
(`prueba-acciones.ts`, 1.3.0): `configurar accion` contra el catálogo y en las dos direcciones del solape, y `atender`
de punta a punta con el `ss-triage` real y un `gog` falso, con un nombre, un correo, un RFC, una CURP, un usuario de
SAP, una razón social, una sociedad, un número de documento y valores de un dump sembrados en el asunto, el remitente,
el cuerpo, el nombre de un adjunto y sus celdas: ninguno sale por pantalla, al reporte ni a la base. También que solo
lee de Gmail, que el crudo va por carpeta y no por argumento, la temporal borrada tras un fallo, la segunda corrida
sin trabajo, el tope, la caducidad, `limpiar` y que no se fía de la salida de `ss-triage`. Su contraprueba
(2026-11-16): veintiún sabotajes, y cada uno tumba al menos una prueba. Y C1 reducido (misma prueba): el resumen
enmascara los nombres Z, Y y de espacio de nombres y deja entero lo estándar, el reporte los guarda y `reporte` no los
enseña con la salida redirigida; ocho sabotajes más, y cada uno la tumba. Y el OCR (misma prueba, 1.4.0): `ss-triage`
recibe `PATH` y las tres variables del motor y nada más, la salida con OCR se valida con sus listas cerradas, y de punta
a punta, con el `ss-triage` real, `bwrap` real y un Tesseract falso, la captura deja su huella en el reporte v2 sin que
nada de lo sembrado en ella salga; siete sabotajes, y cada uno tumba la suya (PRP-017). La de punta a punta se salta en
una máquina sin `bwrap`, python3 o `pytesseract`.
Y el respaldo (`prueba-respaldo.ts`, 1.5.0): la base vuelve entera tras `limpiar` con los conteos comprobados y sin los
reportes, archivos en modo 600, un byte cambiado (con el mismo tamaño) lo caza la huella y la casa no se toca, con datos
pide `--forzar` y respalda antes, caduca a los 90 días y uno vencido no se restaura; la casa sale del paquete en la
distribución, y `conectar` da JSON y TOML válidos sin ningún secreto del entorno. Su contraprueba (2026-11-18): sin la
comprobación de la huella cae la del byte cambiado, y sin borrar los respaldos en `limpiar` cae la primera.

## Futuro

`PLAN-FUTURO-SAAS-Y-ENCRIPTACION.md`: la arquitectura propuesta para nube, cifrado, Cloudflare propio del cliente (BYOC)
y suscripciones. Es una propuesta, sin construir.

## Cambios

El resumen para la empresa, que viaja en la distribución, está en `CAMBIOS.md`; aquí, el detalle.

- **2.0.0** (2026-11-25): solo el número, porque el cambio es mayor. Frente al primer contrato de 1.6.0, las entradas
  estrictas rompen a quien mandaba campos de más y `oraculo_sincronizar_cloudflare` cambia su efecto. La 1.6.1 lo
  declaraba como parche y el preflight de la plataforma la rechazó (`clasifica` y `saltoCubre` en `tools/plataforma`).
  La huella sigue siendo `f5914226f5aa`. La lleva el release 2.0.0 del laboratorio.
- **1.6.1** (2026-11-24): solo el número. La 1.6.0 se repartió con dos contratos distintos (antes y después del CDC del
  2026-11-22); la 1.6.1 es la del contrato corregido (`src/contrato.generado.json`, huella `f5914226f5aa`), y la lleva
  el release 1.9.0 del laboratorio de la plataforma. Herramientas, entradas e `instructions`, iguales.
- **1.5.0** (2026-11-18): la distribución autocontenida (`npm run empaqueta:oraculo`, arriba), la casa fuera del paquete
  en ella (`src/casa.ts`), `respaldar`, `restaurar` y `respaldos` (`src/respaldo.ts`), `conectar` (`src/conectar.ts`),
  `diagnostico` (`src/diagnostico.ts`) y `version`; `limpiar` borra también los respaldos de la casa, y el servidor MCP
  informa la versión del `package.json` (decía 1.0.0). Las `instructions` del servidor no cambian. Prueba nueva:
  `prueba-respaldo.ts`.
- **1.4.0** (2026-11-16): las capturas de un correo con acción se leen con OCR local (PRP-017). `atender` le pasa a
  `ss-triage` `PATH` y, si están, `TESSERACT_CMD`, `TESSDATA_PREFIX` y `LD_LIBRARY_PATH`, por lista cerrada; con ellas,
  `ss-triage` lee cada PNG, JPEG o WebP (hasta seis) con el Tesseract de la máquina dentro de `bwrap`, y sin `bwrap` no
  hay OCR. `validaInforme` acepta los campos nuevos con sus listas cerradas (`motorOcr` pineado, `ocrSinConfirmar`, el
  tipo `imagen`, los motivos `ocr-fallo`, `ocr-tope`, `pixeles` y `sin-aislamiento`, y el cuarto aviso). El reporte pasa
  a la versión 2 y el resumen de cada correo dice qué se leyó por OCR (`ocr`). Sin las variables, todo igual que en la
  1.3.0. Con correos reales, solo tras la firma de la v3 de la AISIA. Tres pruebas nuevas en `prueba-acciones.ts`.
- **1.3.0** (2026-11-16): acciones por etiqueta de Gmail (PRP-016). `configurar accion "<etiqueta>" triage-sap` y
  `atender [etiqueta] [--rehacer]`, que deja un reporte local por correo con la huella técnica y el triage de Soporte
  SAP (`ss-triage --correo`); `limpiar` borra también los reportes; `ingestar-gmail` rechaza una etiqueta con acción.
  El resumen enmascara los nombres del cliente y `reporte <id>` enseña el reporte entero solo en una terminal.
  De `src/ingesta/gmail.ts` salen `correosEtiquetados`, `bajaAdjunto` y `fechaDe`. Con correos reales, solo tras la
  firma de la v2 de la AISIA. Prueba nueva: `prueba-acciones.ts` (el `gog` falso pasa a `pruebas/_gog-falso.ts`).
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
