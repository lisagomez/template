# Plan 023 — Etiquetas GS1-128 y control de caducidades

> Cierra el **CÓMO** de [`spec.md`](./spec.md). Es un plan **retroactivo**: describe lo que quedó construido en
> `tools/etiquetas-gs1/` (0.2.0) y en la app, tal como lo cuentan `docs/SDD-etiquetas-gs1.md`, los README de la
> herramienta y de `src/features/etiquetas/`, y el código revisado el 2026-12-25. No propone nada nuevo: lo pendiente
> está en las dudas de la spec y en las tareas abiertas.

## Módulos

### Herramienta: `tools/etiquetas-gs1/` → `@tu-scope/etiquetas-gs1` 0.2.0

El núcleo no importa nada (ni React, ni Next, ni Supabase) y el almacén se **inyecta** (`AlmacenEtiquetas`), como en
`tools/extractor-documental`. Lo que necesita Node o una librería vive en su propio punto de entrada.

| Entrada | Qué trae | Dependencias | Cubre |
|---|---|---|---|
| `.` | Diccionario de AIs, parser, validación y combinaciones, fechas, medidas, un solo diseño en puntos, ZPL, revisión, catálogo e importación, numeración, FEFO, semáforo, zonas y existencias, rollos; SHA-256, JCS, Merkle, cadena por sitio, proyección, anclaje, central, expediente, agente de riesgo, conteo; códigos del proveedor, fechas impresas, recepción con foto; escaneo por zona, rondas, conteo cíclico, pieza suelta, día del supervisor | ninguna | RF-1..RF-22, RF-30..RF-67, RF-75..RF-95, RF-98..RF-116, RF-119..RF-123 |
| `./svg` | SVG de la etiqueta | `bwip-js` (peer opcional, inyectado) | RF-10 |
| `./navegador` | Clientes de Zebra Browser Print y del agente, solo `fetch` | ninguna | RF-23 |
| `./agente` (+ bin `etiquetas-agente`) | Servidor del agente, credencial por trabajo, cola persistente, envío TCP, `emiteTicket` para la app | Node, `zod` | RF-24..RF-27 |
| `./firma` | Ed25519 de `node:crypto` para firmar y verificar anclas | Node | RF-47, RF-48 |
| `./almacenes/archivo` · `/central` · `/seudonimos` · `/fotos` | Estado en JSON con escritura atómica; central de anclas, testigos e incidentes; mapeo de seudónimos borrable; fotos por huella con poda manual | Node | RF-42, RF-48..RF-50, RF-53, RF-69 |
| `./imagenes` | Normalizar (orientar, quitar EXIF y GPS, 2000 px) y recortar la guía de encuadre | `sharp` (peer opcional, inyectado) | RF-69, RF-77 |
| `./motores/proceso` | Motor local de fechas: RapidOCR por proceso, directorio temporal borrado siempre | Node + el Python de `motores/` | RF-77, RF-96 |

Fuera de `src/`: `generador/` (genera el diccionario desde `fuentes/gs1-syntax-dictionary.txt`, Apache-2.0),
`motores/` (instalador del Python aislado y `requirements-rapidocr.txt`), `banco/` (corpus sintético y medición de
motores), `simuladores/` (impresora en el 9100 y Browser Print), `demos/manipulacion.mjs` y `migraciones/`
(propuesta para el ERP y su prueba efímera).

### App: `src/features/etiquetas/` y `src/features/laboratorio-etiquetas/`

- **API**: `src/app/api/etiquetas/route.ts` recibe cada acción por `POST {accion}`; `services/servidor/puerta.ts`
  exige `Authorization: Bearer` comparado en tiempo constante (503 sin `ETIQUETAS_TOKEN`) y `x-operador`;
  `roles.ts` decide el rol y la lista de acciones de cada uno; `acciones*.ts` reparten por área (zona, recepción,
  conteo, expediente). Las fotos se sirven por `src/app/api/etiquetas/fotos/[huella]/route.ts`.
- **Pantallas** en `src/app/(main)/etiquetas/`: el editor de etiqueta, `leer`, `recibir`, `escanear`, `dia`, `mover`,
  `caducidades`, `conteo`, `catalogo`, `impresoras`, `rollos`, `ajustes`, `expediente`, `riesgo` e `integridad`; y
  `src/app/(main)/laboratorio-etiquetas/`.
- **Cliente**: `hooks/use-zona.ts` (zona recordada 30 min, RF-97), `services/cola.ts` (cola sin señal en IndexedDB,
  RF-117, RF-118), `services/cliente.ts` (`subeFoto`, cuatro intentos con espera creciente), `services/esquemas.ts`
  (Zod en toda entrada), `components/vista-etiqueta.tsx` (Labelary con aviso y casilla por uso, RF-29),
  `components/bandeja-revisiones.tsx` (medición en uso, RF-95).
- **Laboratorio**: `services/casos-*.ts` (68 casos, 41 trampas, 11 herramientas), `datos/referencias.json` (huellas de
  caja, tarima y ubicación en SVG y ZPL), `services/pantallas.ts` (qué pantalla depende de qué herramienta) y el
  veredicto en `services/servidor/laboratorio.ts`, que dura 30 min (RF-124..RF-127).

### Persistencia y configuración

Todo local en `ETIQUETAS_DATOS`: `estado.json` (cadena, catálogo, asignaciones, emitidos, rondas, conteos,
idempotencia), `fotos/<2 cifras>/<huella>`, el central (`ETIQUETAS_CENTRAL`, por defecto `central.json`) y
`operadores.json`. Variables (solo nombres): `ETIQUETAS_TOKEN`, `ETIQUETAS_TOKEN_CONTEO`, `ETIQUETAS_TOKEN_RECIBO`,
`ETIQUETAS_TOKEN_ALMACEN`, `ETIQUETAS_AGENTE_SECRETO`, `ETIQUETAS_DATOS`, `ETIQUETAS_ZONA`, `ETIQUETAS_LLAVE_<SITIO>`,
`ETIQUETAS_MOTOR_PYTHON`, `ETIQUETAS_CENTRAL`, `ETIQUETAS_SEMILLA`. El ancla y el agente de riesgo se piden con
`POST /api/etiquetas` (`{"accion":"ancla"}` cada noche, `{"accion":"agente"}` cada mañana) desde un cron que el repo
no trae.

## Decisiones de diseño (las que cuestan si se olvidan)

| Decisión | Por qué |
|---|---|
| Tabla de AIs **generada** del GS1 Barcode Syntax Dictionary (541 AIs) | Las combinaciones prohibidas salen de la fuente y no de una lista a mano |
| Tarima en **dos códigos** | Sus cinco AIs suman 56 caracteres de datos y la norma permite 48 |
| Modo D de `^BC` con `>8` explícito tras cada AI variable que no es la última | Medido con zebrash: sin él, la tarima se leía corrupta tras (37) |
| Un solo diseño en puntos del que salen ZPL y SVG | La equivalencia es de construcción; la ida y vuelta decodificada lo comprueba |
| Dígito malo y `( ) >` bloqueados antes del ZPL | La Zebra corrige o altera en silencio y el SVG diría otra cosa |
| La vista local suma `^LS`/`^LT` a `^LH` y lo avisa | zebrash aplica `^LH` e ignora los otros dos |
| Dos perfiles de lector: automático (X de 0,495 mm) y pistola (0,250 mm como aviso) | GS1 no tiene tabla para pistola: decir «ok» sería inventarla |
| Código interno con prefijo **04** por defecto, 02/20-29 elegibles con aviso | La norma reserva 02 y 20-29 a lo regional (duda abierta en la spec) |
| Excel con `read-excel-file` y `write-excel-file` | Se descartó `xlsx@0.18.5` (vulnerabilidades conocidas, congelada en npm) |
| Browser Print con cliente propio sobre `fetch` | El SDK de Zebra no se copia al repo; un simulador replica sus rutas |
| Agente cerrado: credencial HMAC-SHA256 por trabajo y de un uso (120 s por defecto, 600 s de tope), impresora por identificador, lista de comandos ZPL, Zod estricto, CORS a orígenes listados, límite de peticiones | Es la entrada a la red de impresoras: nunca un relé abierto al 9100 |
| Una cadena **por sitio**; el expediente es un índice por lote | Con una cadena por lote, borrar el lote entero no dejaría rastro |
| Huella SHA-256 sobre el registro completo en JCS | Con `datos + anterior` se podría cambiar operador o fecha sin romper nada |
| El estado es una **proyección** de la cadena | Reconstruir y comparar dice dónde tocaron el estado sin evento |
| Ancla diaria Ed25519 en un central aparte, más **testigos de cabeza** | La cadena sola no detiene a quien la recalcula; el testigo cierra la ventana del último evento |
| Seudónimo `op-` + 8 hex **aleatorios** | Un hash del nombre se revierte probando nombres |
| Agente de riesgo determinista contra días **vendibles**, sin dato de venta no evalúa | No es lo mismo vender cero que no saber; sin modelo de lenguaje no pasa por C8 |
| Motor **RapidOCR** (PP-OCRv4 en ONNX Runtime, CPU) por proceso, en cascada recorte → puntos unidos → foto entera | Medido: el único que lee la tinta de puntos y las fotos reales con 0 propuestas equivocadas y 0 inventadas (SDD §11) |
| No se reusa el `MotorOcr` del extractor, solo su patrón | Aquel devuelve páginas de documentos; esto, líneas con su caja de un recorte |
| El analizador determinista decide y el motor solo transcribe | Cifras sin rótulo no son fecha; el motor puede inventar |
| `EN_REVISION` en la cadena antes de que la persona decida; `corregida` la calcula el servidor | La propuesta no se puede reescribir para que parezca que la máquina acertó |
| Fotos normalizadas y guardadas por huella, fuera de la cadena; servidas con `nosniff` y `sandbox` | La cadena cita la huella; un SVG o un HTML se rechaza por sus bytes |
| Carga masiva por nombre de archivo (`SKU.jpg`, `SKU-caja.jpg`) | El servidor nunca descarga una URL (SSRF) |
| Rol por código del dispositivo, en el servidor; un código repetido vale el rol de más poder | La pantalla no es la frontera |
| Respuestas al almacenista por **lista blanca** (`vistaSinCantidades`) y prueba con un lote centinela de 137 cajas | Un campo nuevo no se cuela sin que la prueba lo vea |
| Ronda congelada con la cabeza de la cadena; cierre por `TAREA_CERRADA` | No hay botón «hecho»; lo que ya no aplica se calcula con su motivo |
| Cola sin señal con `idCliente`; el servidor recuerda las últimas 1000 respuestas | Un reintento no aplica dos veces |
| GTIN anteriores leídos del **libro de asignaciones** | Ya guardaba el anterior de cada sustitución: sin tabla nueva no se desincroniza |
| Foto del inventario dentro del RECIBIDO, recalculada por la proyección | Ningún llamador la sobrescribe y la integridad la comprueba |
| Rollos: sin precio es «incompleto», nunca cero; avisa y no bloquea | Misma regla que la contabilidad de tokens del repo |

## Versiones pineadas

`bwip-js` 4.11.4 y `@zxing/browser` 0.2.1 (con `@zxing/library` 0.23.0), elegidas por el laboratorio;
`zpl-renderer-js` 4.0.0, `read-excel-file` 9.3.10, `write-excel-file` 4.1.1, `sharp` 0.35.4, `zod` 4.6.1; Node
`>=22.18`. El motor: `rapidocr-onnxruntime` 1.4.4, `onnxruntime` 1.30.0 y el resto exacto en
`motores/requirements-rapidocr.txt` (congelado el 2026-09-27; cambiarlo es un CDC).

## Modelo de amenazas (C3)

**No hay un documento de modelo de amenazas propio de este sistema.** Los controles C3 están repartidos en el SDD
(§4 decisión 8; §5 riesgos 10, 11, 18 y 19; los riesgos de §10, §11 y §12) y en el CDC del 2026-09-27 que declaró
`/api/etiquetas` fuera del puente A2A (`.claude/gobernanza/bitacora-cdc/2026-trimestre-3.md`). Reunidos:

| Superficie | Amenaza | Control | Dónde se prueba |
|---|---|---|---|
| Agente de impresión | Relé abierto al 9100, reenvío de un trabajo, ZPL que reconfigura la impresora | Credencial por trabajo, lista de impresoras y de comandos, Zod estricto, CORS listado | `pruebas/agente.ts` |
| `/api/etiquetas` | Uso sin código, escalada de rol | Bearer en tiempo constante, rol decidido en el servidor, 403 fuera de la lista del rol | `src/features/etiquetas/pruebas/roles.ts`, `zonas-app.ts` |
| Subida de fotos | Archivo activo (SVG, HTML), SSRF | Firma de imagen por bytes, `nosniff` y `sandbox`, sin URLs | `pruebas/recepcion-foto.ts` |
| Almacén que la sucursal escribe | Reescribir o recortar la cadena | Anclas firmadas en el central, testigos de cabeza, proyección | `pruebas/cadena.ts`, `demo:manipulacion` |
| Llave del sitio | Robo | No reescribe anclas aceptadas; rotarla es un incidente | `pruebas/cadena.ts` (firma ajena rechazada) |
| Respuestas al almacenista | Fuga de cantidades que rompe el conteo ciego | Lista blanca y centinela | `zonas-app.ts` |

Huecos declarados, sin control: los nonces del agente viven en memoria; la identidad es un código compartido por
dispositivo más un nombre declarado; dos instancias de la app sobre el mismo archivo podrían emitir el mismo SSCC
(un solo proceso serializa); y en el ERP el dueño de la base puede desactivar los triggers, por eso el ancla vive
donde la sucursal no escribe. Un documento C3 consolidado queda como tarea abierta.

## Integración al ERP (propuesta, no aplicada)

`migraciones/propuesta-pack-etiquetas.sql` y `propuesta-pack-etiquetas-zona.sql`: pack `eti_*` en el esquema `erp`,
`cliente_id` en toda tabla, RLS forzada por la migración 004, ledgers solo-agregar, GTIN único por tenant en ambos
niveles, encadenado y solo-agregar exigidos al insertar (el hash del evento lo re-verifica el núcleo; el del ancla
sí se recalcula en SQL), y triggers o restricciones para la revisión de foto, `TAREA_CERRADA`, `HALLAZGO`, la foto
del inventario y los códigos anteriores. `prueba-efimera.sh` la instala dos veces en un Postgres 17 desechable junto
a `erp/migrations` y corre (a) a (v), más la fase 5 del adaptador de ventas (`ventas-erp.ts`, solo lectura como
`erp_lector`). Hallazgo del SDD: la 004 tiene que listar también `eti_asignacion`, `eti_emitido`, `eti_importacion`,
`eti_movimiento`, `eti_ronda`, `eti_tarea` y las tres tablas nuevas de fotos.

## Pruebas y evidencia

| Qué | Comando | Estado visto |
|---|---|---|
| Núcleo: vectores GS1, ida y vuelta SVG/ZPL, agente, importación, cadena, anclaje, fechas, recepción, zonas | `npm --prefix tools/etiquetas-gs1 run prueba` (17 archivos) | 144 de 144 en verde, 2026-12-25 (contra el `dist` ya construido) |
| App: editor, roles, recepción con foto, zonas | `node --test src/features/etiquetas/pruebas/*.ts` | 20 de 20, 2026-12-25 |
| Laboratorio | `node --test src/features/laboratorio-etiquetas/pruebas/*.ts` | 4 de 4, 2026-12-25 |
| Las tres juntas | `npm run prueba:etiquetas`, gate activo en `validate` (alta en el CDC del 2026-09-27) | — |
| Capturas de escritorio y celular con cámara falsa | `npm run build && npm run capturas:etiquetas` | 46 capturas e `informe.json`, 2026-09-28 |
| Propuesta ERP | `bash tools/etiquetas-gs1/migraciones/prueba-efimera.sh` | Gate `prueba:etiquetas:efimera` inactivo (Docker); no corrida para esta spec |
| Manipulación de archivos reales | `npm --prefix tools/etiquetas-gs1 run demo:manipulacion` | Descrita en el SDD §10; no corrida para esta spec |
| Medición de motores | `node tools/etiquetas-gs1/banco/mide-caducidades.mjs` | Tabla del SDD §11, 2026-09-27 |

`pruebas/ida-y-vuelta.ts` rasteriza el SVG con el Chromium de Playwright y dibuja el ZPL con zebrash; los decodifica
con zxing. El diccionario generado lo comprueba `verifica:generados` (`genera-diccionario.mjs --comprueba`).

## Desfases de documentación vistos al redactar

- El README de la herramienta dice «121 pruebas»; el 2026-12-25 corren 144 en el núcleo.
- El SDD §1 dice «semáforo de 4 estados»; el §10 y el código tienen cinco.
- El goal de la foto ubica el corpus real en el worktree `etiquetas-gs1`, borrado el 2026-09-28; según la memoria
  del proyecto vive en `.datos/corpus-caducidades/` de la copia principal, fuera de git.
