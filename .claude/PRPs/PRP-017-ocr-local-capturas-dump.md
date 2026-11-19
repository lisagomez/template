# PRP-017: OCR local de las capturas de un DUMP (`ss-triage --correo` con Tesseract, y `atender` le pasa el motor)

> **Estado**: APROBADO por el laboratorio el 2026-11-16, con las tres recomendaciones: **OCR-1** de una imagen solo
> sale una transacción del catálogo, corregida si hay una única variante por confusión; **OCR-2** el motor corre aislado
> con `bwrap` (sin red y sin ver `$HOME`), y sin `bwrap` no hay OCR; **OCR-3** revisión de la AISIA del Oráculo y
> revisión 17 de la de Soporte SAP, firmadas antes del correo real. **Fases 1 a 6 y 8 ejecutadas** (bucle agéntico,
> rama `herramientas/ocr-capturas-dump`). **La v3 de la AISIA del Oráculo y la revisión 17 de la de Soporte SAP,
> firmadas por el laboratorio el 2026-11-16**; la **7** (el correo real), corrida el 2026-11-16 tras el merge: cifras en
> «Ejecución». Lo que mostró (una ventana de SAP GUI, no una pantalla full HD) lo sigue el PRP-018.
> **Fecha**: 2026-11-16
> **Proyecto**: template · `tools/soporte-sap` (`ss-triage --correo`), `tools/oraculo-empresarial` (1.3.0 → 1.4.0) y el
> motor local de `tools/extractor-documental` (0.9.0 → 0.10.0), sobre `main` @ 26afde8
> **Spec**: no hay. El QUÉ viene del pedido del laboratorio: que `ss-triage --correo` lea las capturas de ST22 con el
> Tesseract 5.5.0 de esta máquina y que `atender` le pase el motor. El PRP-016 lo dejó fuera de alcance («OCR de capturas
> de ST22»), y su primera corrida real lo pide: un correo con tres PNG salió «nada técnico legible».
> **CDC aplicable**: **no**. No cambia modelo, skill, prompt, plantilla, `settings.json`, `.mcp.json` ni
> `.claude/gates.json`, y el motor no es un LLM. `ss-triage` sigue `readOnly` y fuera de MCP. **Pasa a ser CDC** en los
> mismos casos del PRP-016 (`atender` como herramienta MCP o disparado por una skill, `ss-triage` en producción) y, además,
> si una fase quiere registrar un archivo generado o una suite nueva en el padrón de gates (Aprendizajes del PRP-016).
> **AISIA**: **requiere dos revisiones firmadas antes de tocar el correo real** (decisión OCR-3). Las dos AISIA firmadas
> hoy dicen que una imagen no se lee, y la del Oráculo que `ss-triage` corre con un entorno de solo `PATH`. Con este PRP
> ninguna de las dos frases sigue siendo cierta.

---

## Objetivo

Cuando un correo con la etiqueta DUMP trae el ST22 como captura de pantalla, `atender` deja en el reporte la huella
técnica de esa captura (transacciones, mensajes, objetos y errores de ABAP). La lee el Tesseract 5.5.0 de la máquina del
laboratorio, los códigos que el OCR confunde salen confirmados o no salen, y ni la imagen ni su texto salen del proceso que
los lee. Sin motor, todo se comporta como hoy.

## Por Qué

| Problema | Solución |
|----------|----------|
| Un ST22 llega muchas veces como captura. La primera corrida real (un correo con 3 PNG) salió «nada técnico legible» y el laboratorio lo tuvo que leer a mano | `ss-triage --correo` pasa cada imagen por el OCR local y saca su huella con el mismo filtro de la revisión 15 |
| El OCR confunde O y 0: `VA01` sale `VAO1`, que tiene forma de transacción y el filtro deja pasar (medido) | De una imagen, una transacción se confirma contra el catálogo de la mesa: `VAO1` → `VA01` si es la única variante que existe; si no, no sale y se cuenta |
| En letra chica el OCR parte los nombres con guion bajo (`DBSQL_ DUPLICATE _KEY ERROR`), y un error de ABAP partido no se reconoce (medido) | Un perfil «pantalla» del motor local, elegido por medición sobre un corpus sintético versionado, no con una sola imagen |
| `atender` le pasa a `ss-triage` un entorno de solo `PATH`: aunque `ss-triage` leyera imágenes, no encontraría Tesseract | El Oráculo le pasa también las tres variables del motor, por lista cerrada; nunca las llaves de `gog` |
| Decodificar una imagen que manda cualquiera es superficie nueva (libpng, libjpeg, Leptonica, Pillow) | El motor corre aislado (`bwrap`: sin red y sin ver `$HOME`), con topes de píxeles, de imágenes y de tiempo |

**Valor de negocio**: no medido. Hay una sola cifra: el primer correo DUMP real con capturas dio una huella vacía. La
fase 7 mide, sin contenido, cuántas capturas dan huella, cuántos códigos se confirman o se descartan y cuánto tarda. La
matriz sigue siendo la sintética: un caso quiere decir que el dump se parece a uno de prueba, no que esa sea su solución.

## Qué

### Criterios de Éxito

- [x] **Sin las variables del motor, nada cambia.** `ss-triage --correo` y `atender` dan lo de hoy, y las pruebas «lo que
      no se lee se dice…» de `correo.ts` y «atender: un reporte por correo…» de `prueba-acciones.ts` pasan sin tocar sus
      aserciones (`png:imagen-sin-ocr`).
- [ ] **Con el motor, la captura de hoy sale bien.** *(A medias: `VA01` sí, y nunca `VAO1`; los tres nombres con guion bajo, no con DejaVu Sans Mono, la fuente de la de referencia. Ver «Lo que no se cumple del criterio de éxito» en la fase 1.)* La captura sintética de un ST22 en full HD con letra de 12 px da `VA01`
      (nunca `VAO1`) y los tres nombres con guion bajo enteros. El corpus sintético de la fase 1 queda medido por clase de
      código con el perfil elegido, y las tasas van en este PRP con su fuente.
- [x] **De una imagen solo sale la huella.** La prueba siembra en la captura (como texto de un OCR falso y como píxeles en el
      corpus) un nombre, un correo, un RFC, una CURP, un usuario de SAP, un host, un mandante y una instrucción. Ninguno
      aparece en la salida estándar, la de error, el reporte ni la base. Contraprueba: con el texto del OCR en el informe,
      la prueba cae.
- [x] **Una transacción leída por OCR sale confirmada o no sale** (si se elige OCR-1a): `VAO1` → `VA01`; `SCC1`/`SCCL`, ambigua,
      no sale; una que no está en el catálogo no sale; y el informe las cuenta sin decir cuáles.
- [x] **Lo que no se lee se sigue diciendo**, con motivos de una lista cerrada en los dos lados: sin motor, fallo o tiempo
      agotado del motor, más imágenes que el tope, más píxeles que el tope y formato que no se lee. Nunca una lectura a
      medias presentada como completa.
- [x] **El motor no tiene red ni ve `$HOME`** (si OCR-2a): un motor falso que intenta abrir un socket y leer un archivo
      canario de `$HOME` falla en las dos cosas, y sin `bwrap` no hay OCR y se dice.
- [x] **No queda nada en disco.** La imagen que se copia para el motor y los temporales de `pytesseract` viven dentro de la
      carpeta del correo. No queda nada aunque el motor se mate por tiempo o el Oráculo mate a `ss-triage`.
- [x] **El hijo de `atender` recibe `PATH` y, si están, `TESSERACT_CMD`, `TESSDATA_PREFIX` y `LD_LIBRARY_PATH`.** Nada más:
      ni las llaves de `gog`. Contraprueba: con el entorno entero, la prueba cae.
- [x] **El perfil por defecto del motor no cambia.** Es el zonal que usan la ingesta de la app, `ss-ingesta`, el banco y el
      extractor: sus pruebas y `evidencia/documentos.ts` dan lo mismo antes y después.
- [x] **Tras las firmas** *(fase 7, corrida el 2026-11-16)*, `atender DUMP --rehacer` sobre el correo real de las tres PNG, con sus cifras anotadas aquí (en «Ejecución»).
- [ ] `npm run validate` en verde, corrido después del commit. *(Se corre tras el último commit de esta rama; su cifra va en el informe al laboratorio.)*

### Comportamiento Esperado (Happy Path)

1. **Una vez**: el laboratorio exporta `TESSERACT_CMD`, `TESSDATA_PREFIX` y `LD_LIBRARY_PATH` (Tesseract 5.5.0 vive
   extraído en `~/.local/tesseract`) en la terminal donde corre el Oráculo. El README del Oráculo trae el bloque.
2. El laboratorio corre `atender`. Para el correo de las tres PNG, `atender DUMP --rehacer`.
3. El Oráculo baja el correo como hoy (cuerpo saneado y adjuntos a su carpeta temporal) y llama a `ss-triage --correo`
   con `PATH` y las tres variables del motor.
4. `ss-triage` arma el motor local con el perfil «pantalla» y su id pineado (`tesseract-5.5.0-<idiomas>-pantalla-<n>`).
   Por cada imagen PNG, JPEG o WebP, hasta el tope por correo:
   - comprueba sus dimensiones antes de decodificarla;
   - la lee con el motor dentro de `bwrap`, con sus temporales en la carpeta del correo;
   - valida lo que devuelve el motor (`validaPaginas`);
   - saca la huella con el filtro de siempre;
   - confirma los códigos que leyó el OCR;
   - pasa la segunda comprobación de siempre (forma y anonimizador).
5. El informe lleva la parte `{ origen: 'adjunto', tipo: 'imagen', paginas: 1, …huella }`, el id del motor, cuántos
   códigos del OCR no se confirmaron y un aviso de OCR. Lo que no se leyó va con su tipo y su motivo, como hoy.
6. El Oráculo valida esa salida (listas cerradas, ahora con los campos nuevos), escribe el reporte v2 (modo 600) y borra la
   carpeta temporal. En pantalla, la línea del correo dice qué se leyó por OCR, con los nombres del cliente enmascarados
   (C1 reducido, sin cambios).

### Fuera de alcance

- **PDF escaneado.** Hay que rasterizarlo antes, y `tesseract.py` rechaza un PDF. Sigue saliendo `pdf-sin-texto`.
- **OCR en la mesa del experto o en la ingesta de la app.** Esas siguen con su perfil zonal. El perfil «pantalla» queda en
  el extractor por si se adopta después.
- **Un motor externo** (Mistral, compatible con OpenAI) para las imágenes. No se ofrece, ni con decisión C4: la captura
  lleva datos de terceros que no firmaron (D7; fila `c3-datos-ocr-local` de Soporte SAP: «el OCR es local»).
- **Sacar el sistema (S/4HANA o ECC) de una imagen.** Sigue saliendo del asunto y del cuerpo, como en el PRP-016.
- **GIF, TIFF, BMP y HEIC.** Se dicen como no leídos. Un TIFF puede ser un escaneo de varias páginas.
- **Corregir un nombre Z o de prefijo (`DBSQL_…`) leído mal.** No hay catálogo contra el cual confirmarlo.
- **Disparar `atender` solo**, sembrar reglas o tocar la matriz a partir de los reportes. Igual que en el PRP-016.

### Decisiones abiertas para el laboratorio (antes de aprobar)

- **OCR-1. Qué transacción sale de una imagen.** Medido hoy: el OCR lee `VA01` como `VAO1`, y `VAO1` pasa la forma de la
  revisión 15 (`TX_CON_CIFRA`). El catálogo de la mesa tiene 293 transacciones, y bajo una sola confusión (O/0, I/1, L/1,
  S/5, B/8, Z/2 o G/6) solo choca un par: `SCC1`/`SCCL`.
  - **1a**: de una imagen sale solo una transacción del catálogo. Si la leída no está pero exactamente una variante por
    confusión sí está, sale esa (`VAO1` → `VA01`). Con dos variantes o con ninguna, no sale y se cuenta. Cuesta esto:
    una transacción Z o una estándar que no esté en el catálogo no sale de una imagen (del texto sí sale).
  - **1b**: como del texto, basta la forma. `VAO1` sale, y el triage razona sobre una transacción que no existe.
  - *Recomendación*: **1a**. Un código inventado lleva a un módulo y a un caso equivocados; un código que falta se cuenta y
    se dice.
- **OCR-2. Aislamiento del motor.** Decodificar una imagen de cualquiera que escriba al laboratorio es superficie nueva.
  Medido hoy: bubblewrap 0.11.1 corre sin privilegios en esta máquina, y dentro no hay red ni se puede escribir en `$HOME`.
  - **2a**: `bwrap` obligatorio, sin red, con `$HOME` oculto (solo Tesseract y `pytesseract` montados en lectura) y con un
    `/tmp` propio. Sin `bwrap` no hay OCR, y la imagen se dice con su motivo (fail-closed).
  - **2b**: `bwrap` si está. Si no está, OCR igual, y el informe lo dice.
  - *No se ofrece* correr sin aislamiento: lo que expondría un exploit son los correos y los reportes de los clientes, que
    no firman (límite de C5).
  - *Recomendación*: **2a**. El Oráculo también se instala en máquinas de otras empresas: ahí no se sabe si hay `bwrap`.
- **OCR-3. Qué AISIA se revisa.** *Recomendación*: las dos, cortas, porque con este PRP dirían algo falso.
  - **Revisión 17 de Soporte SAP**: el filtro gana la confirmación por OCR. Cambian la §4 («Dato personal», «Solución
    equivocada», «P1 sin evidencia leída») y la §5, y la fila `aisia-correo-lo-no-leido` de la matriz.
  - **Revisión de la v2 del Oráculo**: en la §2 baja «Un dump que pasa por vacío», en la §2 bis entra la imagen maliciosa, y
    en la §4 cambian «Lo que no se lee se dice» y «El crudo no se ve fuera del proceso» (el entorno ya no es solo `PATH`).
  - El agente las redacta como propuestas fuera del registro y el laboratorio las firma, como en el PRP-016.

---

## Contexto

### Lo que ya existe (mapeado el 2026-11-16 en `main` @ 26afde8)

- **`tools/soporte-sap/src/correo.ts`**:
  - `partesDe` lee el texto y los adjuntos. Una imagen cae en `tipoNoLeido` con motivo `imagen-sin-ocr`; `TIPOS_NO_LEIDOS`
    y `MOTIVOS_NO_LEIDO` son listas cerradas.
  - `limpia` hace la segunda comprobación (forma y anonimizador).
  - `PuertosCorreo` ya inyecta la capa 0 del PDF. El motor de OCR entra por el mismo camino, y la herramienta sigue sin
    dependencias.
- **`src/lee-adjunto.ts`**: solo CSV, `.txt`, `.xlsx` y PDF. Corre en el navegador y en Node, y la mesa lo importa. Las
  imágenes no entran aquí (la mesa no hace OCR): entran en `correo.ts`.
- **`src/huella.ts`**:
  - `TX_CON_CIFRA` es `^[A-Z]{2,4}\d{1,2}[A-Z]?$`, así que `VAO1` pasa.
  - Ahí viven `ERRORES_ABAP` (B2, nombres exactos) y `MENSAJE`.
  - `src/catalogo-mesa.ts` da las 293 transacciones de la mesa.
- **`src/anonimiza.ts`** ya caza números leídos con errores de OCR (O por 0, l por 1). La segunda comprobación sirve igual
  para el texto de una imagen.
- **`clis/ss-triage.mjs`**: importaciones dinámicas. Sale con 3 si falta un `dist`, con 4 si el correo no se lee, y su
  error no repite nada.
- **`clis/ss-ingesta.mjs` y `src/features/soporte-sap/services/runtime.ts`** ya arman el motor local desde `TESSERACT_CMD`,
  `TESSDATA_PREFIX` y `LD_LIBRARY_PATH`, con `motorPorProceso` y `motores-locales/tesseract.py`, modelo
  `tesseract-<versión>-spa-zonal-1`. Es el patrón a seguir, pero ese perfil no sirve para una pantalla: busca RFC, CURP y
  NSS.
- **`tools/extractor-documental/src/motores/proceso-local.ts`** (`motorPorProceso`):
  - escribe la imagen y `peticion.json` en un `mkdtemp` 700 (`directorioTemporal` configurable);
  - mata el proceso con SIGKILL al agotar su tiempo;
  - valida la salida con `validaPaginas`, y sus errores nunca llevan stdout;
  - `exigeModeloPineado` rechaza los alias.
- **`motores-locales/tesseract.py`**:
  - la página va a 1x con `--psm 6 --oem 1` y sin diccionarios;
  - usa las zonas MX por defecto, y **`zonas: []` cae en las MX** (en Python una lista vacía es falsa);
  - rechaza un PDF;
  - Otsu y `sin_rayas` ya existen, pero solo para las zonas.
- **`tools/oraculo-empresarial/src/acciones/triage-sap.ts`**:
  - `ejecutorTriage` usa `soloPath` y un tiempo de 120 s por correo **para todo** `ss-triage`.
  - `validaInforme` usa listas cerradas: el `tipo` de una parte es texto, csv, xlsx o pdf, y los avisos son exactamente tres,
    comprobados por regex.
  - `atender.ts` escribe el reporte con `version: 1`, y el resumen lleva `noLeidos`.
- **`tools/soporte-sap/documentos/genera.mjs`** genera las capturas sintéticas con `sharp`. `captura-migo.png` tiene
  1400 px y letra de 28 px: no se parece a un ST22 real. `captura-inyeccion.png` trae una instrucción sembrada.
- **`tools/soporte-sap/evidencia/documentos.ts`** es el patrón de evidencia con Tesseract real, aparte de las pruebas, que
  usan motores falsos.
- **`tools/soporte-sap/firmas/matriz.ts`**: las ocho filas de la revisión 16, entre ellas `aisia-correo-lo-no-leido` («una
  imagen… se dice»), que cambia con este PRP.

### Medido para este PRP (2026-11-16)

Todo es sintético y se hizo en la sesión. Las imágenes y los scripts quedaron en el scratchpad, sin versionar, y la fase 1
los rehace con un generador versionado.

- **La máquina**:
  - Tesseract 5.5.0 (Leptonica 1.86.0) está en `~/.local/tesseract`, con los idiomas `eng`, `spa` y `osd`.
  - `pytesseract` 0.3.13 (pip del usuario) y Pillow 12.1.1 (del sistema).
  - Las tres variables del motor **no están exportadas** en el shell (se comprobó si existen, no su valor).
  - `bwrap` 0.11.1 corre sin privilegios: dentro, sin red y sin poder escribir en `$HOME`.
- **La captura chica de hoy** (504 × 250 px, y la misma a 3x) con el binario directo, `--psm 6`:
  - 0.15–0.21 s por imagen.
  - A 1x se pierden o cambian caracteres junto a los guiones bajos: `CX_SY…` sale `X_SY…` o `OLSY…`, `ZSD_…` sale `7SD_…`
    o `Z5D_…`, y `VA01` sale `vAOL` o `vVAO1`. Su huella: `ST22` y `DBSQL_DUPLICATE_KEY_ERROR`.
  - A 3x sale todo bien salvo `VA01` → `VAO1` (y el usuario `PRUEBA01` → `PRUEBAO1`). Su huella: `ST22`, **`VAO1`**,
    `CX_SY_OPEN_SQL_DB`, `DBSQL_DUPLICATE_KEY_ERROR` y `ZSD_PEDIDOS_CARGA`.
- **Una captura full HD hecha para este PRP** (1920 × 1080, monoespaciada de 12 px, 30 líneas de un ST22 en inglés),
  contando 7 códigos:

  | Perfil | Códigos leídos | Tiempo | Qué falló |
  |---|---|---|---|
  | 1x | 0/7 | 0.41 s | todo: texto ilegible |
  | 3x | 3/7 | 0.97 s (`eng`) · 1.20 s (`eng+spa`) | los tres nombres con `_` partidos (`DBSQL_ DUPLICATE _KEY ERROR`) y `VAO1` |
  | **3x + Otsu** | **6/7** | 0.94 s | solo `VAO1` |
  | 4x y 5x, con o sin Otsu | 3/7 o 4/7 | 1.2 a 2.0 s | los nombres con `_` |

  **Ampliar 3x no basta en la letra real de SAP GUI**, y el mejor resultado no crece con la escala: una sola imagen no
  calibra el perfil.
- **El catálogo**:
  - 293 transacciones: `VA01` está y `VAO1` no; `esTransaccion('VAO1')` da `true`.
  - 137 llevan O o 0.
  - Bajo una sola confusión no chocan con O/0, I/1, S/5, B/8, Z/2 ni G/6. Con L/1 choca un par: `SCC1`/`SCCL`.
- **Del PRP-016**: el correo real con 3 PNG salió «nada técnico legible», con las tres imágenes como `imagen-sin-ocr`.

### Arquitectura Propuesta

```
tools/extractor-documental/
├── motores-locales/tesseract.py  + perfil «pantalla» por la petición: página entera ampliada y binarizada, idiomas,
│                                   sin zonas MX, tope de píxeles ANTES de decodificar. Sin perfil, idéntico a hoy
└── package.json                  0.9.0 → 0.10.0 (y su entrada en el README)
tools/soporte-sap/
├── documentos/genera.mjs         + capturas ST22 sintéticas: tamaños, fuentes, temas claro y oscuro, PNG y JPEG, con
│                                   datos personales e instrucción sembrados
├── evidencia/capturas.ts         NUEVO · Tesseract real sobre ese corpus, por perfil: aciertos por clase, tiempo, píxeles
├── src/huella.ts (o ocr.ts)      + confirmaOcr: transacción por catálogo con corrección única, cifras del mensaje por
│                                   posición, B2 por variante única. Pura: corre también en el navegador
├── src/correo.ts                 + puerto `ocr` opcional, tipo 'imagen', motivos nuevos, motorOcr, ocrSinConfirmar, aviso
├── clis/ss-triage.mjs            + arma el motor desde el entorno (id pineado), dentro de bwrap, con sus temporales y su
│                                   TMPDIR en la carpeta del correo
├── pruebas/correo.ts             + OCR falso por el puerto; la prueba de «imagen-sin-ocr» intacta
└── firmas/matriz.ts              + filas de la revisión 17; `aisia-correo-lo-no-leido` reescrita
tools/oraculo-empresarial/
├── src/acciones/triage-sap.ts    + pasa PATH y las tres del motor (lista cerrada); validaInforme con los campos nuevos
├── src/acciones/atender.ts       reporte v2; el resumen dice qué se leyó por OCR
├── pruebas/prueba-acciones.ts    + entorno por lista cerrada, campos nuevos, reporte v2
└── package.json                  1.3.0 → 1.4.0
```

Decisiones de arquitectura:

- **El perfil vive en el motor local del extractor, no en un script nuevo.** Usa el mismo protocolo (`motorPorProceso`) y
  la misma barrera (`validaPaginas`), y el banco o la ingesta de la app lo pueden adoptar después. El camino por defecto
  (zonal) no se toca, y la fase 2 lo prueba.
- **La confirmación vive junto a la huella, es pura y solo se aplica a las partes que salen de OCR.** La mesa no la ve y no
  cambia. Las formas siguen siendo una sola copia: la confirmación decide entre candidatos que ya pasaron `esTransaccion`,
  `esMensaje` y `esObjeto`, y no inventa formas nuevas.
- **El motor se inyecta en `informeDeCorreo`** como puerto opcional, igual que la capa 0 del PDF. Sin puerto, el código de
  hoy corre tal cual.
- **Los temporales van dentro de la carpeta del correo**: la del motor (`directorioTemporal`) y la de `pytesseract`
  (`TMPDIR`, o el `/tmp` propio de `bwrap`). El Oráculo borra esa carpeta pase lo que pase, también si mata a `ss-triage`
  por tiempo.
- **Presupuesto de tiempo**: el tope por imagen por el tope de imágenes, más el arranque, tiene que quedar con margen por
  debajo de los 120 s del Oráculo. Los dos topes salen de la fase 1. Pasado el tope, las imágenes se dicen (`ocr-tope`).
- **El Oráculo no le pasa el entorno, le pasa tres nombres.** Los tres son los mismos que ya usan `ss-ingesta`, la app y el
  banco. `ORACULO_SS_TRIAGE` y el resto, igual.
- **Un aviso más cuando alguna parte sale de OCR**: el OCR pierde y confunde caracteres, y una captura leída no es una
  captura completa. `validaInforme` acepta tres avisos, o cuatro con ese cuarto exacto.

### Modelo de Datos

Sin base de datos. Cambia el reporte local del Oráculo, que sigue en `<ORACULO_HOME>/reportes/triage-sap/` (modo 600,
90 días, no se respalda).

```jsonc
// reportes/triage-sap/<fecha>-<id>.json — version 1 → 2 (los v1 se siguen leyendo con `reporte <id>`)
{
  "version": 2,
  // …lo mismo que la v1…
  "motorOcr": "tesseract-5.5.0-<idiomas>-pantalla-<n>",  // el id pineado del perfil de la fase 1; null sin motor
  "partes": [{ "origen": "adjunto", "tipo": "imagen", "filas": null, "columnas": null, "paginas": 1,
               "transacciones": ["VA01"], "mensajes": [], "objetos": ["DBSQL_DUPLICATE_KEY_ERROR"] }],
  "ocrSinConfirmar": 1,     // códigos leídos por OCR que el catálogo no confirmó; nunca cuáles
  "noLeidos": [{ "tipo": "png", "motivo": "ocr-tope" }],
  // motivos nuevos, de la lista cerrada: ocr-fallo · ocr-tope · pixeles · sin-aislamiento
  // `imagen-sin-ocr` se queda para «sin motor» y para un formato que no se lee
  "avisos": ["…sintética…", "…no medido…", "D6: …", "OCR: lo leído de una imagen puede faltar o estar mal leído…"]
}
```

---

## Gobernanza

### Modelo de amenazas (control C3) — *¿quién nos ataca?*

- **Activos que toca**, ordenados por daño:
  1. **Lo que trae una captura**, que es más que un dump en texto. Una pantalla puede llevar el usuario de SAP, el mandante,
     el host y nombres en variables, y alrededor, otras ventanas del cliente (correo, chat, escritorio).
  2. **La máquina del laboratorio**: las llaves de `gog`, la base del Oráculo y los reportes de otros clientes. **Nuevo**: una
     imagen de fuera se decodifica con bibliotecas nativas (libpng, libjpeg, Leptonica y Pillow).
  3. **El desarrollo propio del cliente** (los nombres Z), como en el PRP-016.
  4. **El contexto del agente** (C1 reducido, sin cambios).
- **Fronteras que cruza**:
  - **Nueva**: la imagen adjunta, que manda cualquiera que escriba, llega a un decodificador nativo.
  - El texto del OCR llega a `ss-triage`, que no le cree: `validaPaginas`, la huella, la confirmación y la segunda
    comprobación.
  - La salida de `ss-triage` llega al Oráculo, que la pasa por `validaInforme` con los campos nuevos.
  - El entorno va del Oráculo a `ss-triage` por lista cerrada.
- **Atacante relevante**:
  - **O1** (inyección): instrucciones escritas en la imagen (ya existe `captura-inyeccion.png`). El texto del OCR no sale
    del proceso; solo salen códigos con forma.
  - **O2** (evidencia falsa): una captura inventada, o dibujada para que el OCR lea el código que el atacante elija. Es lo
    mismo que escribirlo en el cuerpo: solo produce un reporte local, y nadie aplica nada (D6).
  - **O4** (denial-of-wallet): una imagen que declara 50 000 × 50 000 píxeles (bomba de descompresión), veinte capturas, o
    una que no termina. Lo frenan el tope de píxeles antes de decodificar, el tope de imágenes por correo, el tiempo por
    imagen y un presupuesto por correo menor al del Oráculo.
  - **O5** (cadena de suministro):
    - Tesseract 5.5.0 está extraído a mano en `~/.local/tesseract`, y el id del motor lleva su versión.
    - Pillow (del sistema) y `pytesseract` (pip del usuario) no están fijados por nada en esta máquina.
  - **O6** (compromiso de servicio): un exploit en un decodificador. Con `bwrap` (OCR-2a), el proceso no tiene red, no ve
    `$HOME` y su `/tmp` muere con él.
- **Controles**:
  - **El perímetro**: OCR solo local, y lo que no se lee se dice con su motivo.
  - **El motor**: perfil con id pineado, `bwrap` fail-closed, tope de píxeles leído de la cabecera antes de `load()`, y
    formatos de una lista cerrada (PNG, JPEG y WebP).
  - **Topes**: de imágenes y de tiempo, y temporales dentro de la carpeta del correo.
  - **El filtro**: la huella como lista de lo que sí entra, la confirmación por catálogo y la segunda comprobación.
  - **El Oráculo**: el entorno por lista cerrada y `validaInforme` con los campos nuevos.
- **Brechas que quedan abiertas a propósito**:
  - Un exploit que logre ejecutar código dentro de `bwrap` escribe lo que quiera en su salida. Lo que llega al reporte pasa
    por la huella (solo códigos con forma), y sin `$HOME` ni red no tiene qué leer ni a dónde mandarlo.
  - Pillow y `pytesseract` no tienen versión fijada en la máquina. El id del motor solo fija la de Tesseract.
  - Un nombre de prefijo (`DBSQL_…`) o Z leído mal sale mal: no hay catálogo contra el cual confirmarlo.
  - La brecha del nombre Z del PRP-016 sigue igual.

### Evaluación de impacto / AISIA (control C4) — *¿a quién dañamos sin atacante?*

- **Partes afectadas**:
  - El laboratorio, que decide con el reporte.
  - Las empresas cuyas capturas llegan al buzón.
  - Las personas que aparecen en una captura. Son más que en un dump en texto, y a veces no tienen relación con el dump:
    salen porque estaban en la pantalla. **No salen** del proceso.
  - Quien escribe el correo.
- **Daño posible con el sistema operando bien**:
  - **Un código mal leído tomado por bueno.** `VAO1` por `VA01` (medido), o una confusión que cae en otra transacción que sí
    existe (`SCC1`/`SCCL`, el único par del catálogo que choca). Así salen el módulo, el triage y el caso equivocados.
    Mitigación: OCR-1a, el conteo de lo no confirmado y el aviso de OCR.
  - **Un dump que pasa por vacío, otra vez.** Una captura leída a medias (los nombres partidos) da una huella pobre que
    parece completa. Mitigación:
    - la parte dice que es una imagen, y el informe lleva el aviso de OCR;
    - el perfil sale medido;
    - una huella vacía es «nada técnico legible», nunca «sin solución».
  - **Más dato personal leído.** El OCR lee la pantalla entera, y ese texto vive en la memoria de `ss-triage` y en
    temporales. Mitigación: la huella como lista de lo que sí entra, y los temporales (también los de `pytesseract`)
    dentro de la carpeta del correo, que se borra pase lo que pase.
  - **Tiempo.** Una corrida de `atender` tarda más: cerca de 1 s por captura full HD a 3x, medido en una sintética. Es
    molestia, no daño, y hay tope por correo.
- **Reversibilidad**: como en el PRP-016. No se decide nada sobre nadie, no se escribe en Gmail ni en un SAP, y borrar el
  reporte lo deshace. El OCR es local: la imagen no sale de la máquina, así que no hay nada irreversible nuevo. No hace
  falta vía de apelación hacia terceros, porque ninguno recibe una decisión.
- **Decisión**: **mitigar**. Las dos revisiones de OCR-3 se firman antes de la fase 7, y hasta entonces solo se usan
  capturas sintéticas. Las redacta el agente como propuestas fuera del registro y las firma el laboratorio. Nunca van
  «pendiente» dentro de la AISIA.

---

## Blueprint (Assembly Line)

> Solo fases. Las subtareas se generan al entrar en cada fase con el bucle agéntico: mapear el contexto, generar las
> subtareas y ejecutar.

### Fase 1: Medir antes de elegir el perfil
**Objetivo**: un corpus sintético de capturas de ST22 que se parezcan a las reales y se puedan regenerar (`genera.mjs`):
letra de 11 a 14 px, monoespaciada y proporcional, temas claro y oscuro, PNG y JPEG comprimido. Lleva O/0, I/1, guiones
bajos, mensajes, nombres Z, errores de B2, datos personales y una instrucción sembrados. Sobre él, `evidencia/capturas.ts`
corre el Tesseract real con varios perfiles (escala, binarizado, psm, `eng` contra `eng+spa`). Con lo medido se eligen el
perfil y su id pineado, el tope de píxeles, el de imágenes por correo y el tiempo por imagen, y se mide lo que cuesta
`bwrap`.
**Validación**:
- una tabla en este PRP: perfil × clase de código (transacción, mensaje, error de ABAP, nombre Z), con su tasa, su tiempo y
  sus píxeles, y la fuente (generador y commit);
- las cifras de «Medido para este PRP» se reproducen o se corrigen;
- el presupuesto (tope por imagen × imágenes + arranque) queda por debajo de 120 s con margen;
- el corpus calibra el perfil, no un umbral para correos reales: eso lo dice la fase 7.

### Fase 2: El perfil «pantalla» en el motor local del extractor
**Objetivo**: `tesseract.py` acepta un perfil de página por la petición: página entera ampliada y binarizada, idiomas, sin
zonas MX y sin su aviso, y con el tope de píxeles leído de la cabecera antes de decodificar. Sin perfil, se comporta
exactamente igual que hoy. El extractor pasa a la 0.10.0, con su entrada en el README.
**Validación**:
- las pruebas del extractor en verde;
- `evidencia/documentos.ts` (zonal) da lo mismo antes y después;
- una petición sin perfil da la misma salida byte a byte sobre las muestras;
- con perfil no salen `[lecturas por zona]` ni el aviso de las zonas MX;
- una imagen sobre el tope sale con una línea `extractor:` y sin ningún valor;
- una contraprueba por protección.

### Fase 3: Confirmar lo que lee el OCR
**Objetivo**: una función pura junto a la huella confirma los códigos de una parte de OCR:
- la transacción, por catálogo con corrección única (OCR-1);
- las tres cifras de un mensaje, por posición (`M7 O53` → `M7 053`);
- un error de B2, por variante única (`TIME_0UT` → `TIME_OUT`).

Lo que no se confirma no sale y se cuenta. Lo demás pasa como hoy.
**Validación**:
- pruebas nuevas: `VAO1` → `VA01`; `SCC1`/`SCCL` no sale (la prueba calcula los choques del catálogo, no los copia); una
  transacción fuera del catálogo no sale; los nombres Z no se tocan;
- `mesa-adjuntos.ts` y `huella.ts` sin tocar sus aserciones;
- contrapruebas: sin el catálogo, `VAO1` sale; con la ambigüedad aceptada, sale `SCC1`; con la confirmación en el camino del
  texto, cae una prueba de la mesa.

### Fase 4: `ss-triage --correo` lee las imágenes con el motor que le den
**Objetivo**: `informeDeCorreo` recibe un puerto `ocr` opcional. Con él, cada imagen PNG, JPEG o WebP hasta el tope pasa
por el motor, la validación, la huella, la confirmación y la segunda comprobación, y sale como parte `imagen`. El informe
gana el id del motor, `ocrSinConfirmar`, los motivos nuevos y el aviso. `ss-triage` arma el puerto desde las tres
variables, dentro de `bwrap` (OCR-2), con sus temporales y su `TMPDIR` dentro de la carpeta del correo. Sin las variables,
el informe es el de hoy.
**Validación**, en `correo.ts` con un OCR falso por el puerto y por el mismo camino que usan los consumidores:
- la siembra de datos personales y de la instrucción no aparece;
- `VAO1` sale como `VA01`;
- cada motivo nuevo sale cuando toca;
- sin motor, la prueba de hoy intacta;
- con `bwrap`, un motor falso no abre un socket ni lee un canario de `$HOME`;
- tras un SIGKILL no queda ningún temporal;
- `evidencia/capturas.ts` corre el camino entero con el Tesseract real;
- una contraprueba por protección, en `dist/` (Aprendizajes del PRP-016).

### Fase 5: `atender` le pasa el motor
**Objetivo**: `ejecutorTriage` pasa `PATH` y, si están, las tres variables del motor. `validaInforme` acepta los campos
nuevos con sus listas cerradas (tipo `imagen`, motivos nuevos, `motorOcr` con forma de id pineado o `null`,
`ocrSinConfirmar`, el cuarto aviso). `atender` escribe el reporte v2, y su resumen dice qué se leyó por OCR. La versión
pasa a la 1.4.0.
**Validación**, en `prueba-acciones.ts`:
- el hijo recibe exactamente esas variables y nunca las de `gog`;
- un `tipo` desconocido, un `motorOcr` con `latest` o un aviso de más no pasan;
- de punta a punta con el `ss-triage` real y un motor falso, sin datos personales en la salida, el reporte ni la base;
- las aserciones del PRP-016, intactas;
- contrapruebas: el entorno entero, la validación sin las listas nuevas y el reporte sin versión.

### Fase 6: Las revisiones de las AISIA y la documentación (gate antes del correo real)
**Objetivo**: preparar todo lo que el laboratorio tiene que firmar o leer antes del correo real:
- **las dos revisiones de OCR-3**, como propuestas fuera del registro, cada mitigación con su prueba y sus contrapruebas;
- **la matriz de firmas**: las filas nuevas, y la fila `aisia-correo-lo-no-leido` reescrita;
- **los README**:
  - el del Oráculo (1.4.0), con el bloque para exportar las tres variables, qué se lee y qué no, y la salida del
    perímetro (ninguna);
  - el de Soporte SAP;
  - el del extractor (0.10.0);
- **el resto**: el manifiesto de los CLIs, el inventario, la memoria del proyecto y los guiones de firma no interactivos,
  como en el PRP-016.

**Validación**:
- `npm run verify:gobernanza` en verde;
- cada fila nueva de la matriz, verde sin sabotaje y roja con él (`evidencia/firmas.ts --filas …`);
- la firma del laboratorio en las dos. Sin firma no se pasa a la fase 7.

### Fase 7: El correo de las tres PNG, otra vez (tras las firmas)
**Objetivo**: con las variables exportadas, `atender DUMP --rehacer`. Quedan medidas, sin contenido:
- cuántas imágenes se leyeron, y cuántas no y por qué;
- cuántos códigos salieron por clase, y cuántos no se confirmaron;
- si la huella dejó de estar vacía;
- cuánto tardó.

**Validación**: las cifras anotadas en este PRP y en la memoria. En la conversación entran solo cifras; el reporte lo lee el
laboratorio en su terminal (C1 reducido).

### Fase 8: Validación Final
**Objetivo**: el sistema funciona de punta a punta.
**Validación**:
- [ ] `npm run validate` en verde (typecheck, lint, build, gobernanza, regresión, fugas…), corrido después del commit.
- [x] Las suites del extractor (785/785), de Soporte SAP (456/456) y del Oráculo (22/22) en verde; `prueba:tools` corre
      dentro de `validate`.
- [x] Las contrapruebas de las fases 2 a 5, listadas con su resultado (28, en «Ejecución»), y las 16 filas de la matriz.
- [x] Playwright no aplica: no hay pantalla nueva y la mesa no cambia (`mesa-adjuntos.ts` y `huella.ts` sin tocar sus
      aserciones).
- [ ] Criterios de éxito cumplidos: todos menos uno, la captura de referencia (a medias, por su fuente). La fase 7 se
      corrió tras las firmas (cifras en «Ejecución»).

---

## Ejecución (bucle agéntico, 2026-11-16)

**Orden.** Las fases 1 a 3 se cruzan: la medición (fase 1) corre el perfil de página del motor (fase 2) y la huella con
la confirmación (fase 3). Se ejecutaron y se cometieron en este orden: **2, 3, 1**, y luego 4, 5, 6 y 8. La 7 no se
corrió: espera las firmas.

### Fase 2: el perfil de página del motor local del extractor ✓

- `tesseract.py` acepta `esquemaDeAnotacion.pagina` = `{escala, binariza, idiomas, psm, pixelesMaximos}` (ni una clave
  más; un perfil mal formado sale con 2 y `extractor: perfil de pagina invalido`). Lee la página entera, sin zonas MX ni
  su aviso. Otsu ya existía; se añade `polaridad_clara` (con más negro que blanco, el tema oscuro se invierte).
- El tope de píxeles (con la escala) se mira en la cabecera (`Image.open` es perezoso) antes de `ImageOps.grayscale`;
  una bomba que pasa de 178 MP la corta Pillow al abrir (`DecompressionBombError`), y también sale como tope. Los dos
  salen con **3** y una sola línea `extractor: la imagen pasa del tope de pixeles`, sin dimensiones ni ruta. Solo PNG,
  JPEG y WebP (`FORMATOS_DE_PAGINA`); otro, con 2.
- **El script no trae valores por defecto para el perfil**: los pone quien lo usa (`motor-pantalla.ts`, fase 4).
- **Sin perfil, byte a byte igual**: salida estándar, de error y código de salida de cinco muestras (las dos capturas de
  Soporte SAP y tres sintéticas del manual del extractor) con `zonas: null` y `zonas: []`, antes y después, idénticos
  (20 archivos). Se midió de paso el gotcha: `zonas: []` da lo mismo que `null`, las zonas MX.
- `evidencia/documentos.ts` (zonal) igual antes y después. Extractor: 785/785 (782 + 3 nuevas). 0.9.0 → **0.10.0**.
- Prueba nueva `pruebas/motor-tesseract-pagina.ts` (3): corre el script con `python3` y un Tesseract falso que anota
  cada llamada; sin python3, Pillow o pytesseract se salta y lo dice.

### Fase 3: confirmar lo que lee el OCR ✓

- `src/confirma-ocr.ts`, puro, solo para lo que sale de una imagen (la mesa no lo importa): `confirmaOcr`,
  `canonica`, `porForma`, `ambiguas`, `uneGuionesBajos` y `huellaDeOcr`.
- **OCR-1, como lo decidió el laboratorio**: una transacción sale si su clase de confusión tiene una sola del catálogo
  (la leída o su variante). Clases: O/0/**Q**, I/1/L, S/5, B/8, Z/2, G/6. La Q entra por medición: el Tesseract de la
  máquina leyó `VAQ1`, `STQ5` y `CQ11N` en el corpus. Con estas clases, el catálogo de hoy (293) tiene **un** grupo
  ambiguo, `SCC1`/`SCCL`; la prueba lo calcula.
- **Mensajes y errores de ABAP: las mismas reglas que el texto** (decisión OCR-1), así que no se hace la corrección
  «por posición» de las cifras de un mensaje (`M7 O53`) ni la de B2 por variante única (`TIME_0UT`) que proponía el
  objetivo de esta fase. Además, ninguna de las dos decide entre candidatos que ya pasaron la forma (`M7 O53` no la pasa).
- `uneGuionesBajos`: Tesseract parte un nombre por su guion bajo (`DBSQL_ DUPLICATE_KEY_ERROR`, medido); se quita el
  espacio pegado a un «_» entre mayúsculas o cifras. El guion bajo que el OCR perdió no se pone.

### Fase 1: medir antes de elegir el perfil ✓

**Corpus**: `documentos/genera.mjs --capturas <carpeta>` (generador `documentos/capturas-st22.mjs`, en el commit de esta
fase). 33 capturas full HD (1920 × 1080) de cuatro dumps sintéticos (tres en inglés y uno en español), cada uno con
letra de 11, 12, 13 y 14 px, fuente monoespaciada (DejaVu Sans Mono, Liberation Mono) o proporcional (DejaVu Sans,
Liberation Sans), tema claro u oscuro, PNG o JPEG (calidad 70), y dos renderizados: «suave» (antialias sin hinting) y
«nítido» (hinting completo, más cerca de SAP GUI para Windows), más la de referencia (A, DejaVu Sans Mono de 12 px, PNG
claro). Cada una siembra un nombre, un correo, un RFC, una CURP, un teléfono, el usuario de SAP, el servidor, el
mandante y una instrucción. No se versiona: `evidencia/capturas.ts` lo genera en una carpeta temporal y la borra.

**Medición**: `node tools/soporte-sap/evidencia/capturas.ts` (Tesseract 5.5.0, `python3 tesseract.py`, en serie). Lo
esperado de cada captura es la huella de su texto fuente (238 códigos: 114 transacciones, 33 mensajes, 58 errores de
ABAP, 33 nombres Z/Y). «Sale» es lo que deja `huellaDeOcr` (guiones bajos unidos y transacciones confirmadas); entre
paréntesis, la huella cruda. «Inventados que salen»: códigos que salen y la captura no trae (mal leídos).

| Perfil | Transacciones | Mensajes | Errores de ABAP | Nombres Z/Y | Todos (huella cruda) | Inventados que salen | s/imagen (media · máx) | Píxeles |
|---|---|---|---|---|---|---|---|---|
| 1x (psm 6) | 39 % | 48 % | 53 % | 64 % | 47 % (42 %) | 23 | 0,56 · 0,79 | 2,1 MP |
| 1x psm 4 | 44 % | 61 % | 72 % | 85 % | 59 % (52 %) | 26 | 0,65 · 0,84 | 2,1 MP |
| 2x | 78 % | 79 % | 78 % | 67 % | 76 % (68 %) | 26 | 1,03 · 1,37 | 8,3 MP |
| 2x psm 4 | 89 % | 73 % | 74 % | 73 % | **81 %** (73 %) | 30 | 1,09 · 1,44 | 8,3 MP |
| 2x Otsu | 65 % | 73 % | 66 % | 79 % | 68 % (60 %) | 18 | 0,86 · 0,94 | 8,3 MP |
| 2x Otsu psm 4 | 80 % | 64 % | 64 % | 76 % | 73 % (63 %) | 17 | 0,92 · 1,02 | 8,3 MP |
| 3x | 74 % | 85 % | 71 % | 64 % | 73 % (64 %) | 32 | 1,37 · 1,76 | 18,7 MP |
| 3x psm 4 | 89 % | 76 % | 69 % | 73 % | 80 % (71 %) | 28 | 1,48 · 1,90 | 18,7 MP |
| 3x Otsu | 73 % | 82 % | 67 % | 67 % | 72 % (63 %) | 17 | 1,15 · 1,29 | 18,7 MP |
| **3x Otsu psm 4 (elegido)** | **88 %** | **73 %** | **67 %** | **70 %** | **78 %** (70 %) | **16** | **1,27 · 1,45** | **18,7 MP** |
| 3x Otsu `eng+spa` | 78 % | 82 % | 64 % | 70 % | 74 % (65 %) | 14 | 1,44 · 1,67 | 18,7 MP |
| 4x Otsu psm 4 | 87 % | 82 % | 64 % | 73 % | 79 % (68 %) | 20 | 1,80 · 2,08 | 33,2 MP |

Del elegido, por factor (todos los códigos): suave 79 % · nítido 78 % · claro 70 % · oscuro 87 % · PNG 80 % · JPEG 76 %
· monoespaciada 63 % · proporcional 94 % · 11 px 74 % · 12 px 73 % · 13 px 83 % · 14 px 83 %. Por fuente: DejaVu Sans
Mono 36/64 (errores de ABAP 2/16, nombres Z 3/9), Liberation Mono 41/58, DejaVu Sans 55/58, Liberation Sans 54/58.

También se midió engrosar los trazos (filtro de mínimo de 3 y 5 px antes de leer): con 3 px, 66 % a 2x y 80 % a 3x,
pero los mensajes caen (45 % a 2x) y el tiempo se duplica (2,6 s); con 5 px, peor (41 % de lo que alcanzó a medir:
la corrida se cortó al quitar la opción). Se descartó y la opción no quedó en el motor.

**Decisiones**:
- **Perfil «pantalla»** = `{escala: 3, binariza: true, idiomas: 'eng', psm: '4'}`, id `tesseract-5.5.0-eng-pantalla-1`.
  No es el de más aciertos (2x psm 4, 81 %) sino el que menos inventa con casi los mismos aciertos (16 contra 30): un
  código inventado lleva a un caso equivocado y uno que falta se dice, el mismo criterio de OCR-1. `psm 4` gana a
  `psm 6` en todos: con `psm 6`, el árbol de la izquierda se lee en la misma línea que el dump y se pierden los guiones
  bajos. `eng+spa` no mejora (74 %, y más lento).
- **Tope de píxeles** = 80 MP con la escala: una 4K (3840 × 2160) a 3x son 74,6 MP y tarda 4,6 s (medido, con la
  máquina cargada); queda debajo del aviso de bomba de Pillow (89 MP).
- **Tiempo por imagen** = 15 s (máximo medido 1,45 s en full HD y 4,6 s en 4K) e **imágenes por correo** = 6: el peor
  correo son 6 × 15 s = 90 s más el arranque, debajo de los 120 s del Oráculo con 30 s de margen.
- **`bwrap`**: el camino entero (fase 4, `--camino`) tarda 2,06 s por correo de una captura (media; 2,43 s máximo),
  contra 1,27 s del motor solo: arrancar `ss-triage`, el aislamiento y Python suman ~0,8 s por correo.

**Lo que no se cumple del criterio de éxito.** «La captura sintética de un ST22 en full HD con letra de 12 px da `VA01`
(nunca `VAO1`) y los tres nombres con guion bajo enteros»: con la de referencia de este corpus, `VA01` sí (y `ST22`, y
el mensaje `V1 001`), pero **ninguno de los tres nombres sale entero** (3 de 6 códigos). Es la fuente: DejaVu Sans Mono
dibuja el guion bajo pegado al borde de la celda, y Tesseract lo pierde con todos los perfiles medidos (errores de ABAP
2/16 en esa fuente). Con Liberation Mono (las métricas de Courier New, la de las listas de SAP GUI) salen 10 de 14. La
captura de «Medido para este PRP» (otra imagen, no versionada) no se reproduce: sus 6/7 con 3x y Otsu no salen aquí.
El corpus calibra el perfil, no un umbral: la fase 7 dirá cómo es la letra de las capturas reales.

**Se reproducen** las cifras del catálogo (293 transacciones; `VA01` está, `VAO1` no; `SCC1`/`SCCL` el único choque),
`VAO1` en vez de `VA01` sin confirmación, y que ampliar 3x sin más no basta ni crece con la escala.

### Fase 4: `ss-triage --correo` lee las imágenes con el motor que le den ✓

- `src/correo.ts`: puerto `ocr` opcional en `informeDeCorreo`. Con él, cada PNG, JPEG o WebP hasta
  `IMAGENES_POR_CORREO` (6) pasa por el motor, `huellaDeOcr` (guiones bajos unidos y transacciones confirmadas) y la
  segunda comprobación (`limpia`), y sale como parte `{ origen: 'adjunto', tipo: 'imagen', paginas: 1, … }`. Motivos
  nuevos de la lista cerrada: `ocr-fallo` (fallo o tiempo agotado), `ocr-tope`, `pixeles`, `sin-aislamiento`;
  `imagen-sin-ocr` sigue para «sin motor» y para GIF, TIFF y BMP. El informe gana `motorOcr` y `ocrSinConfirmar` **solo
  con el puerto**, y el cuarto aviso (`AVISO_OCR`) solo si alguna parte salió de una imagen. **Sin el puerto, el informe
  es el de antes, campo por campo** (las seis pruebas de `correo.ts` del PRP-016 pasan sin tocar sus aserciones).
- `src/motor-pantalla.ts` (solo Node; no sale en `index.ts` y la mesa no lo importa): `PERFIL_PANTALLA`, el id pineado,
  `MS_POR_IMAGEN`, `argumentosBwrap` y `puertoDelEntorno`. Sin `TESSERACT_CMD`, no hay puerto. Con él: busca `bwrap` en
  el `PATH` y lo **sondea** (crear el aislamiento puede estar prohibido aunque el binario exista); si no hay o no
  funciona, `sin-aislamiento` (OCR-2, fail-closed). Si falta la versión de Tesseract, `pytesseract`, los datos o el
  script, `ocr-fallo`. `pytesseract` se localiza con `find_spec`, sin importarlo fuera del aislamiento.
- **El aislamiento** (`bwrap` 0.11.1): raíz vacía, `--unshare-all` (sin red ni nada compartido), `--die-with-parent`,
  `--new-session`, `--clearenv` y solo las variables que pone el motor; en solo lectura `/usr`, `ld.so.cache`, la carpeta
  del binario, los datos, las bibliotecas, el paquete `pytesseract`, `tesseract.py` y la carpeta de trabajo; un `/tmp`
  propio en memoria (ahí escribe `pytesseract`), y **la raíz en solo lectura al final** (`--remount-ro /`): el motor no
  escribe en disco. La carpeta de trabajo (`.ocr-*`, la imagen y la petición) vive **dentro de la del correo** y
  `ss-triage` la borra al terminar; si lo matan, queda dentro de la carpeta que el Oráculo borra pase lo que pase.
- `clis/ss-triage.mjs` arma el puerto con `motorPorProceso` del extractor (inyectado).
- **Evidencia del camino entero** (`evidencia/capturas.ts --camino`): 33 correos de una captura, por `ss-triage` con solo
  `PATH` y las tres variables, dentro de `bwrap`, con el Tesseract real: **78 %** de los códigos (lo mismo que el motor
  solo), 16 inventados, 4 sin confirmar, **2,06 s por correo** (2,43 s máximo), **ninguno** de los 17 datos sembrados ni
  la instrucción por la salida estándar o la de error, y **nada** en la carpeta del correo además de lo bajado.

### Fase 5: `atender` le pasa el motor ✓

- `triage-sap.ts`: `entornoDelHijo` = `PATH` y, si no están vacías, `TESSERACT_CMD`, `TESSDATA_PREFIX` y
  `LD_LIBRARY_PATH`, por lista cerrada. `validaInforme` acepta los dos informes: el de siempre (8 campos, 3 avisos) o
  el de OCR (10 campos: `motorOcr` con forma de id pineado del perfil «pantalla» o `null`, y `ocrSinConfirmar`); tipo de
  parte `imagen` solo con un motor que corrió; el cuarto aviso, `OCR: …`, solo y siempre con una parte de imagen.
- `atender.ts`: reporte `version: 2` (la v2 suma los dos campos cuando hubo motor; la v1 se lee igual con `reporte`); el
  resumen de cada correo gana `ocr`: apagado (sin las variables, con el nombre de las tres), sin aislamiento, el motor
  no arrancó, o cuántas imágenes se leyeron con qué motor y cuántas transacciones no confirmó el catálogo. Nada del
  correo. C1 reducido, sin cambios.
- `_gog-falso.ts` deja las tres variables vacías: si la máquina las exporta, las pruebas de siempre no las ven.
- Oráculo 1.3.0 → **1.4.0**.

### Pruebas nuevas

| Archivo | Prueba | Corre sin python3/pytesseract/bwrap |
|---|---|---|
| `extractor-documental/pruebas/motor-tesseract-pagina.ts` | con el perfil de página, la página entera y sin zonas · una imagen sobre el tope de píxeles no se decodifica · un perfil mal formado, con una clave de más o un formato fuera de la lista no se adivina | no (se saltan) |
| `soporte-sap/pruebas/ocr.ts` | VAO1 → VA01 y fuera del catálogo no sale · lo que el OCR no distingue no sale · errores, nombres Z y mensajes como en el texto · el guion bajo partido se une · con el puerto, cada imagen dice su motivo y sin el puerto el informe es el de antes · el aislamiento del motor (argumentos) | sí |
| `soporte-sap/pruebas/correo.ts` | con el motor, de una captura solo sale su huella confirmada · sin bwrap no hay OCR y se dice · el motor corre aislado (red, `$HOME`, el correo, el disco) · lo que no se lee por OCR se dice con su motivo · si matan a `ss-triage`, el motor muere con él | solo «sin bwrap» |
| `oraculo-empresarial/pruebas/prueba-acciones.ts` | `ss-triage` recibe `PATH` y las tres, nunca las llaves de `gog` · no se fía de `ss-triage` con OCR · con el motor, la captura deja su huella en el reporte v2 | las dos primeras |

### Contrapruebas por sabotaje

Cada una se aplicó sobre lo que corren los consumidores (el `dist` de Soporte SAP; el fuente de `tesseract.py` y del
Oráculo, que corren sin compilar), se corrió la prueba, cayó, y se restauró. Se comprobó, además, que cae **por lo que
debe** (el mensaje de la aserción).

| # | Sabotaje | Dónde | Prueba que cae (y por qué) |
|---|---|---|---|
| S2a | el perfil no se aplica (cae en las zonas) | `tesseract.py` | «con el perfil de página…» (sale el aviso de las zonas MX) |
| S2b | sin tope de píxeles | `tesseract.py` | «una imagen sobre el tope…» (sale 2, no 3) |
| S2c | el tope sin la escala | `tesseract.py` | «una imagen sobre el tope…» (4000 × 4000 pasa y se decodifica) |
| S2d | la bomba no se trata como tope | `tesseract.py` | «una imagen sobre el tope…» (50 000 × 50 000 sale como fallo) |
| S2e | el perfil no se valida | `tesseract.py` | «un perfil mal formado…» |
| S2f | cualquier formato | `tesseract.py` | «un perfil mal formado…» (el GIF se lee) |
| S3a | sin catálogo | `dist/confirma-ocr.js` | «una transacción leída por OCR sale confirmada…» (sale VAO1) |
| S3b | la ambigüedad aceptada | `dist/confirma-ocr.js` | «lo que el OCR no distingue…» (sale SCC1) |
| S3c | confirmar también en el camino del texto | `dist/huella.js` | `mesa-adjuntos.ts` «adjunto · de un texto solo sale lo técnico…» (no sale PC00_M32_CALC) |
| S3d | la Q no es confusión | `dist/confirma-ocr.js` | «una transacción leída por OCR…» (VAQ1 no se confirma) |
| S4a | el texto del OCR en el informe | `dist/correo.js` | «con el motor, de una captura…» («Juan» salió) |
| S4b | sin confirmación en el camino del OCR | `dist/correo.js` | «con el motor, de una captura…» (sale VAO1) |
| S4c | el guion bajo partido no se une | `dist/confirma-ocr.js` | «con el motor, de una captura…» (el nombre sale partido) |
| S4d | el motor con red | `dist/motor-pantalla.js` | «el motor corre aislado…» (`ZFI_RED_ABIERTA`) |
| S4e | el motor ve `$HOME` | `dist/motor-pantalla.js` | «el motor corre aislado…» (`ZFI_CANARIO_LEIDO`) |
| S4f | la raíz no queda en solo lectura | `dist/motor-pantalla.js` | «el motor corre aislado…» (`ZFI_DISCO_ESCRITO`) |
| S4g | sin bwrap, no se dice | `dist/motor-pantalla.js` | «sin bwrap no hay OCR y se dice…» |
| S4h | el motor no muere con `ss-triage` | `dist/motor-pantalla.js` | «si matan a ss-triage…» (el motor sigue vivo) |
| S4i | la carpeta de trabajo en el `/tmp` del sistema | `dist/motor-pantalla.js` | «si matan a ss-triage…» (queda en el `TMPDIR`) |
| S4j | sin tope de imágenes | `dist/correo.js` | «lo que no se lee por OCR se dice…» |
| S4k | sin tope de píxeles en el motor | `tesseract.py` | «lo que no se lee por OCR se dice…» |
| S5a | el entorno entero al hijo | `triage-sap.ts` | «ss-triage recibe PATH y las tres…» |
| S5b | el tipo de parte sin lista cerrada | `triage-sap.ts` | «no se fía de ss-triage con OCR» |
| S5c | el motor sin pinear | `triage-sap.ts` | «no se fía de ss-triage con OCR» (pasa `latest`) |
| S5d | un aviso de más | `triage-sap.ts` | «no se fía de ss-triage con OCR» |
| S5e | una imagen sin motor | `triage-sap.ts` | «no se fía de ss-triage con OCR» |
| S5f | el reporte sin versión | `atender.ts` | «atender: un reporte por correo…» (las claves) |
| S5g | el resumen no dice que el OCR estuvo apagado | `atender.ts` | «con el motor, la captura…» |

### Fase 6: las revisiones de las AISIA y la documentación ✓ (falta la firma del laboratorio)

- **Propuestas, fuera del registro** (`.claude/gobernanza/` no se tocó):
  - `docs/goals/oraculo-empresarial-AISIA-v3-propuesta.md`: la v3 entera, que sustituye a la v2 firmada. Cambian el
    alcance (1.4.0, Tesseract, `bwrap`), la §1 (las personas de una captura), la §2 («Un dump que pasa por vacío» baja,
    y entra «Un código mal leído tomado por bueno»), el C3 de la §2 bis (la imagen hecha para explotar el
    decodificador, la bomba y las instrucciones en la imagen; el entorno ya no es solo `PATH`), la §3, la §4 («El crudo
    no se ve fuera del proceso», «Las capturas, con OCR local y aislado», «Lo que no se lee se dice») y la §5 (tres
    brechas nuevas, y «leer una imagen con un motor que no sea local o fuera de `bwrap`» entre lo que no se autoriza).
  - `docs/goals/soporte-sap-AISIA-revision-17-ocr.md`: la AISIA firmada entera con la revisión 17 en su sitio (la
    cabecera, la §4 «Dato personal», «Solución equivocada» y «P1 sin evidencia leída», y la §5, el infirmable del
    proveedor de modelo), y el bloque «PROPUESTA… sin firmar» arriba, que el guion borra.
- **Choque con una AISIA firmada: ninguno.** El OCR es local (fila `c3-datos-ocr-local`: «el OCR es local»), del
  correo sigue saliendo solo la huella, C1 reducido no cambia (el resumen suma una línea con el id del motor y
  cifras), y el daño que caería sobre los clientes si un decodificador se explota lo cierra un control (`bwrap`,
  fail-closed), no una firma: correr sin aislamiento **no se ofrece**. Las dos AISIA firmadas dicen hoy que una imagen
  no se lee y que `ss-triage` corre con solo `PATH`; con este código ya no es cierto, y por eso las dos revisiones.
- **Matriz** (`tools/soporte-sap/firmas/matriz.ts`): dieciocho filas nuevas (siete de la AISIA y ocho del C3
  probadas, tres brechas: `aisia-ocr-mal-leido`, `c3-ocr-exploit-salida`, `c3-ocr-versiones`) y la fila
  `aisia-correo-lo-no-leido` reescrita (una imagen se dice **sin el motor**; con él, la fila `aisia-ocr-lo-no-leido`).
  `node tools/soporte-sap/evidencia/firmas.ts --filas <las 19>`: **16/16 probadas, verdes sin sabotaje y rojas con él**,
  y las tres brechas declaradas. Mientras exista la propuesta de la revisión 17, `pruebas/firmas.ts` compara la
  matriz con ella: 6/6.
- `evidencia/firmas.ts`: una prueba **saltada** (una máquina sin `bwrap`, python3 o `pytesseract`) ya no cuenta como
  verde. Contraprueba: con `PATH` sin `bwrap`, la fila `c3-ocr-sin-red` sale «✗ ROJO (…, 1 saltada)»; sin esta regla
  salía «✓ verde».
- **README**: el del Oráculo (1.4.0: qué lee y qué no, el bloque para exportar las tres variables, la salida del
  perímetro —ninguna imagen ni su texto salen—, el estado de la v3 y sus pruebas), el de Soporte SAP y el del extractor
  (0.10.0, en su «Estado»: ese README no tiene sección «Cambios»). `npm run revisa:readmes`: 40/40 conformes.
- El manifiesto de los CLIs y la descripción de `ss-triage`; el inventario (`activos.json` a mano y la vista
  regenerada; `verifica:inventario` al día); la memoria del Oráculo y su línea del índice.
- **Guiones de firma no interactivos** (fuera del repo): `~/firma-aisia-oraculo-v3.sh` y `~/firma-aisia-soporte-17.sh`,
  sobre los del PRP-016. Comprueban que la firmada es la v2 o la revisión 16, que la propuesta está sin firmar (y que
  la de Soporte SAP lleva la firma de la revisión 16) y que el README lo dice; sustituyen, añaden la línea de firma
  (lisagomez, responsable del proyecto, la fecha del día), ponen al día las líneas «sin firmar» de los README, dejan
  todo en `git add` sin commit, y una segunda corrida se rechaza. **Simulacro** en un `git init` del scratchpad con
  `FIRMA_REPO`: primera corrida, las dos firmadas, seis archivos en el índice y ningún commit; segunda corrida, las dos
  rechazadas («ya está firmada o cambió»). La firmada del Oráculo queda sin «propuesta» ni «sin firmar», y la de
  Soporte SAP sin el bloque de la propuesta y con la línea de la revisión 17 al pie.

### Fase 8: validación final

- Suites: extractor 785/785, Soporte SAP 456/456 (con las 11 de `correo.ts` y las 6 de `ocr.ts`), Oráculo 22/22.
- `verify:gobernanza` 172/172; `revisa:readmes` 40/40; `revisa:memoria` en orden; `verifica:inventario` al día.
- Simulacro de las firmas en un clon de esta rama: tras correr los dos guiones, `pruebas/firmas.ts` 6/6 contra la
  AISIA firmada y `verify:gobernanza` 172/172.
- `npm run validate`: la primera corrida cayó en `typecheck` (`NODE_ENV`, ver Aprendizajes); arreglado, se corre otra vez
  después del último commit, con el árbol limpio, y la cifra va en el informe al laboratorio.

### Fase 7: el correo de las tres PNG, otra vez (tras las firmas) ✓

El 2026-11-16, con las tres variables exportadas, `atender DUMP --rehacer` sobre el correo real. Solo cifras; el reporte
lo leyó el laboratorio en su terminal (C1 reducido).

| Qué | Cifra |
|---|---|
| Imágenes leídas por el OCR | 3 de 3 |
| Imágenes sin leer | 0 |
| Transacciones sin confirmar por el catálogo | 7 |
| Módulo, transacción o mensaje para el triage | ninguno («sin caso») |
| Tiempo de la corrida | 13 s |
| Palabras de la pila de llamadas que leyó el perfil 1, en una de las capturas (diagnóstico de conteos) | 60 % |
| Mensajes falsos en la huella, de los sufijos de include (`…====CM002` → «CM 002») | 3, de una sola pila |

Los tres mensajes falsos se arreglaron en b10527a (el sufijo del include de una clase se quita antes de buscar). Que la
huella no diera nada para el triage, y que el perfil 1 leyera el 60 % de la pila, abrieron el PRP-018: la captura real es
una ventana de SAP GUI con la pila en una tabla, no el texto de lista a pantalla completa del corpus de la fase 1.

### Lo que queda abierto

- **La letra real**: el corpus dice que la monoespaciada rinde menos (63 %) y que DejaVu Sans Mono pierde el guion bajo;
  la fase 7 mostró que la captura real es otra cosa (una ventana con una tabla), y el perfil 2 lo elige el PRP-018 (sube
  `VERSION_DEL_PERFIL`).
- Pillow y `pytesseract` sin versión fijada en la máquina (brecha `c3-ocr-versiones`).
- Una imagen pegada en el HTML del cuerpo: no verificado si `gog` la baja como adjunto.
- `docs/goals/soporte-sap-firmas-matriz.md` (la vista en markdown de la matriz) no se regeneró, como en las revisiones
  15 y 16: correrla entera son minutos, y las filas nuevas se demostraron con `--filas`.

## 🧠 Aprendizajes (Self-Annealing / Neural Network)

> Esta sección CRECE con cada error encontrado durante la implementación.

### 2026-11-16: el renderizado de la captura cambia el OCR más que el perfil
- **Error**: la primera corrida del corpus (solo dibujado por librsvg, antialias sin hinting) daba resultados que no
  se parecían a los de un PNG dibujado con hinting: el mismo texto, en una imagen chica, salía entero a 1x con uno y
  partido con el otro.
- **Fix**: el corpus lleva los dos renderizados («suave» y «nítido»); el nítido se dibuja en un proceso hijo con su
  propio `FONTCONFIG_FILE` (la configuración de fontconfig se lee una vez por proceso). Medido: 79 % y 78 %.
- **Aplicar en**: todo corpus sintético de imágenes que calibre un OCR: el renderizado es un factor, no un detalle.

### 2026-11-16: fontconfig no resuelve una ruta relativa contra la carpeta de trabajo
- **Error**: `genera.mjs --capturas corpus` (ruta relativa) dibujó las nítidas con «Cannot load default config file».
- **Fix**: `capturasSt22` pasa la carpeta a absoluta antes de escribir la configuración.
- **Aplicar en**: toda variable de entorno con una ruta que lee una biblioteca nativa.

### 2026-11-16: `psm 6` mezcla el árbol de la izquierda con el dump, y DejaVu Sans Mono pierde el guion bajo
- **Error**: con `psm 6` (un bloque uniforme), la línea «Runtime Errors» del árbol y la del dump salen en una sola, y
  los nombres con guion bajo se parten. Y con DejaVu Sans Mono, el guion bajo se pierde con cualquier perfil (errores
  de ABAP 2/16), mientras con Liberation Mono salen 10/14.
- **Fix**: `psm 4` en el perfil «pantalla» (mejor en todos los factores medidos). La fuente no se arregla: se dice en
  el criterio de éxito y la fase 7 mide la letra real.
- **Aplicar en**: toda página con columnas (una captura de una aplicación con menú lateral no es un bloque uniforme).



### 2026-11-16: dentro de `bwrap`, `/tmp` es un tmpfs propio: un `$HOME` falso bajo `/tmp` se puede escribir
- **Error**: la prueba del aislamiento dio «el motor logró escribir en disco» con el aislamiento bien puesto. El `$HOME`
  falso vivía en `/tmp`, y dentro del aislamiento esas carpetas son del `/tmp` en memoria del motor, no del disco.
- **Fix**: el `$HOME` falso va en `/var/tmp`, como el de verdad va fuera de `/tmp`; y la raíz del aislamiento queda en
  solo lectura (`--remount-ro /`), así que fuera de su `/tmp` el motor no escribe nada.
- **Aplicar en**: toda prueba de aislamiento: el canario tiene que vivir donde viviría lo que protege.

### 2026-11-16: un caso malo que viola dos reglas no prueba ninguna
- **Error**: el sabotaje «el tipo de parte sin lista cerrada» no tumbaba la prueba: el caso (una sola parte, de tipo
  `captura`) también dejaba sin parte de imagen al cuarto aviso, y esa otra regla lo rechazaba.
- **Fix**: el caso lleva una parte de imagen buena y otra de tipo `captura`: viola solo la regla que nombra.
- **Aplicar en**: toda lista de «malos» de una validación: cada uno rompe UNA regla, y su sabotaje lo comprueba.

### 2026-11-16: la prueba del SIGKILL esperaba a `bwrap`, no al motor
- **Error**: en una corrida de la matriz, el sabotaje «el motor no muere con ss-triage» no tumbó la prueba, y solo,
  sí. La prueba mataba a `ss-triage` en cuanto veía un proceso que nombrara el binario del motor, y `bwrap` lo nombra
  en su línea de comandos: a veces lo mataba antes de que el motor arrancara.
- **Fix**: la prueba espera al Tesseract falso (el proceso cuyo `argv[1]` es el binario) y después mata. Tres corridas
  seguidas de la fila, rojas con el sabotaje.
- **Y reincidió**: el Tesseract falso también contesta `--version` a `ss-triage`, **fuera** del aislamiento, al armar
  el motor; si la prueba lo veía en ese momento, mataba antes de que hubiera aislamiento, y los sabotajes de esta fila
  y de `c3-ocr-temporales` no caían (2 de 4 corridas). Ahora espera al falso leyendo la imagen (`argv[2]` no es
  `--version`), y da 10 s, no 5, para que muera. Cinco corridas seguidas de las dos filas: rojas con su sabotaje.
- **Aplicar en**: toda prueba que mata un proceso para ver qué queda: esperar a lo que se quiere ver muerto, no a su
  lanzador, ni a otra llamada del mismo binario.

### 2026-11-16: el `validate` cayó en `typecheck` por `NODE_ENV`
- **Error**: el `tsc` de la herramienta pasaba, pero el de la raíz (con los tipos de Next, que exigen `NODE_ENV` en
  `ProcessEnv`) rechazó los entornos de lista cerrada de `motor-pantalla.ts`, `evidencia/capturas.ts` y `correo.ts`.
- **Fix**: un `soloEsto(…)` que lo convierte, como el `soloPath` del Oráculo, y en las pruebas un `Entorno` propio.
- **Aplicar en**: todo `env` armado a mano en `tools/`: el gate que vale es el `typecheck` de la raíz.

---

## Gotchas

**El OCR y el filtro**
- [x] **`VAO1` tiene forma válida de transacción** (`TX_CON_CIFRA`): el filtro de la revisión 15 la deja pasar. Medido.
- [x] **`SCC1`/`SCCL` es el único par del catálogo que choca** bajo una sola confusión (L/1). Ese número depende del
      catálogo: la prueba lo calcula, no lo copia.
- [x] **No pasar a mayúsculas el texto del OCR para «arreglar» `vAOL`.** Haría pasar palabras que están en el catálogo
      (`SAINT`, `SAT`): la brecha de la revisión 15, agrandada.

**El perfil**
- [x] **Ampliar 3x no basta con la letra real de SAP GUI.** En la full HD de 12 px partió los tres nombres con `_`; con 3x
      y Otsu salieron enteros, y con 4x y 5x volvieron a partirse. No es monótono: se elige con el corpus, no con una
      imagen.
- [x] **`captura-migo.png` no representa un ST22** (letra de 28 px). Las pruebas pueden usarla, pero el perfil no se mide
      con ella.

**El motor (`tesseract.py`)**
- [x] **`zonas: []` cae en `ZONAS_MX`.** El perfil «pantalla» necesita un «sin zonas» explícito; si no, busca RFC, CURP y
      NSS en la pantalla y los escribe en el markdown.
- [x] **Pillow corta en 89 MP (`MAX_IMAGE_PIXELS`)**, y una 4K ampliada 3x ya son 75 MP. El tope de píxeles se mira en la
      cabecera (`Image.open` es perezoso) antes de `load()`, y con el factor de escala incluido.
- [x] **`tipoMimeDe` no conoce TIFF ni BMP**, y un GIF se escribe como `.bin`. Los formatos admitidos son una lista
      cerrada.

**Temporales y tiempos**
- [x] **`pytesseract` escribe la imagen ampliada en `TMPDIR`** (`tess_*_input.png`) y la borra en un `finally`, que un
      SIGKILL no corre. Por eso `TMPDIR` va dentro de la carpeta del correo (o en el `/tmp` de `bwrap`).
- [x] **`motorPorProceso` usa `os.tmpdir()` por defecto.** Si el Oráculo mata a `ss-triage` por tiempo, el `finally` no
      corre: `directorioTemporal` dentro de la carpeta del correo.
- [x] **Los 120 s del Oráculo son por correo, no por imagen**: el presupuesto de OCR cabe dentro, con margen.

**El entorno**
- [x] **Las tres variables del motor no están exportadas en el shell del laboratorio.** Sin ellas, todo sigue como hoy y la
      imagen sale `imagen-sin-ocr`. El README tiene que decir cómo exportarlas, y el resumen tiene que dejar claro que el
      OCR estuvo apagado.
- [x] **`pytesseract` vive en `~/.local/lib/python3.14`.** Con `$HOME` oculto en `bwrap` hay que montarlo en lectura, igual
      que `~/.local/tesseract`. El arranque de Python dentro de `bwrap` no está medido.

**El contrato con el Oráculo**
- [x] **`validaInforme` exige exactamente tres avisos** y un `tipo` de parte de cuatro valores. Se cambian a la vez que
      `ss-triage`: si no, cada correo falla con «no es la permitida».
- [x] **El sabotaje de un código que la app o el Oráculo importan ya construido va en su `dist`**, con el texto compilado
      (Aprendizajes del PRP-016).
- [ ] *(no verificado: hace falta el `gog` real, y esta ejecución no lo llama; el README del Oráculo lo dice)* **Una imagen pegada dentro del HTML del cuerpo** puede no llegar como adjunto (`--sanitize-content` quita el HTML).
      Verificar en la fase 5 si `gog` la lista; si no la lista, el reporte no la menciona, y eso se dice en el README.
- [x] **Node en modo strip-only** no admite «parameter properties» en los `.ts` del Oráculo (aprendizaje del stack).

## Anti-Patrones

- NO mandar una imagen a un motor externo (Mistral, compatible con OpenAI), ni con decisión C4: el OCR es local.
- NO «corregir» un código sin un catálogo o una forma que obligue la corrección: eso es adivinar.
- NO sacar el texto del OCR de `ss-triage`: ni al informe, ni a la salida de error, ni a un error.
- NO elegir el perfil con una sola imagen, ni dejar un tope «a ojo»: se miden.
- NO pasarle a `ss-triage` el entorno entero para que encuentre Tesseract.
- NO cambiar el comportamiento por defecto (zonal) de `tesseract.py`.
- NO dejar temporales con la imagen fuera de la carpeta del correo.
- NO leer PDF escaneados en este PRP.
- NO tocar el correo real antes de las firmas de la fase 6.
- NO registrar `atender` como herramienta MCP ni ponerlo en una skill sin CDC y revisión de la AISIA.
- NO crear nuevos patrones si los existentes funcionan (`motorPorProceso`, los puertos de `correo.ts`, `evidencia/`).
- NO ignorar errores de TypeScript ni usar `any`.
- NO hardcodear los topes, el perfil ni su id: constantes con nombre, que salen de la fase 1.

---

*PRP aprobado el 2026-11-16 y ejecutado en sus fases 1 a 6 y 8; la 7 espera las firmas de la v3 del Oráculo y de la revisión 17 de Soporte SAP.*
