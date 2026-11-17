# PRP-018: Que el OCR lea las pantallas reales de ST22, y qué de lo estándar de SAP de una pila entra en la huella

> **Estado**: APROBADO por el laboratorio el 2026-11-16, rama `herramientas/ocr-pantallas-reales`. **Cerrado**
> el 2026-11-16: **fases 1 a 7 ejecutadas**, en `main` por el #318 (4f8025f); la 6, tras el merge. **La regla no eligió perfil 2**: sigue el
> perfil 1 (fase 3). La revisión 18 de Soporte SAP y la v4 del Oráculo, **firmadas por el laboratorio el 2026-11-16**. Ver «Ejecución». Decisiones, las tres recomendadas: **HUELLA-1 = 1a**
> (lo estándar por forma, solo en el espacio de nombres de SAP), **HUELLA-2 = 2b** (lo del cliente con esas formas no
> entra) y **OCR-4 = 4a** (la captura ya compartida como contraste, solo conteos). La regla para elegir el perfil va escrita aquí y se aprueba con el PRP: no se decide después de medir.
> **Fecha**: 2026-11-16
> **Proyecto**: template · `tools/soporte-sap` (huella, corpus, perfil del motor), con efecto en `tools/oraculo-empresarial`
> (sin código previsto: README y AISIA). El extractor no cambia si el perfil 2 no pide una clave nueva. Base: la rama
> `soporte/huella-sufijos-de-clase` @ b10527a (`main` @ 1d5799e más el sufijo del include de una clase, sin PR todavía).
> **Spec**: no hay. El QUÉ viene del laboratorio, tras la fase 7 del PRP-017: la primera captura real leída por OCR no
> se parece al corpus que eligió el perfil, y de su pila de llamadas no sale nada estándar.
> **CDC aplicable**: **no**. No cambia modelo, skill, prompt, plantilla, `settings.json`, `.mcp.json` ni
> `.claude/gates.json`, y el motor no es un LLM. **Pasa a ser CDC** en los mismos casos del PRP-017: `atender` como
> herramienta MCP o en una skill, `ss-triage` en producción, o una fase que registre un archivo generado o una suite nueva en
> el padrón de gates.
> **AISIA**: **requiere la revisión 18 de la de Soporte SAP y la v4 de la del Oráculo, firmadas antes del correo real.**
> La v3 del Oráculo pide revisión «al cambiar el motor de OCR, su perfil o su aislamiento», y la revisión 17 de Soporte SAP
> describe el perfil 1 («leer como una columna») y sus cifras. Si se amplía la huella, cambia además la lista de lo que
> entra (revisiones 15 y 16), en la mesa y en el correo.

---

## Objetivo

Una captura real de ST22 deja en el reporte de `atender` su huella técnica. Una captura real es una ventana de SAP GUI con
el árbol a la izquierda, la cabecera «Texto breve / Análisis de errores» y la pila de llamadas en una tabla a rayas. Si el
laboratorio lo decide, la huella incluye también lo estándar de SAP de esa pila. El perfil del OCR se elige midiendo un
corpus sintético que se parece a esas pantallas, contrastado con la captura real. De una imagen sigue saliendo solo la
huella.

## Por Qué

| Problema | Solución |
|----------|----------|
| La captura que compartió el laboratorio (928 × 661 px) con el perfil 1 (3x, Otsu, `psm 4`): **60 %** de sus palabras. Con `psm 6`, el 81 %; con `psm 11`, el 84 % (medido hoy, tabla abajo) | Re-medir `psm 4`, `6` y `11` y elegir el perfil 2 con un corpus que se parezca a lo real |
| El corpus del PRP-017 eligió `psm 4` porque con `psm 6` «el árbol se mezcla con el dump». En la pantalla real pasa al revés. Ese corpus era texto de lista a pantalla completa (1920 × 1080), sin tabla, sin rayas y sin columnas | El corpus dibuja la ventana como es: árbol, cabecera, la pila en una tabla ALV a rayas con varias columnas, y ventanas del tamaño de la real |
| De una pila de Web Dynpro hoy no sale nada estándar: ni `CL_WDR_…`, ni `CX_…` (salvo `CX_SY_…`), ni `SAPL…`/`SAPM…` (medido hoy con la huella) | **HUELLA-1**: el laboratorio decide qué de lo estándar entra |
| `/1BCWDY/…` (la clase que genera Web Dynpro) y `/IWBEP/CL_…` salen como **transacciones** (medido hoy). En el texto son una transacción que no existe; de una imagen, inflan «sin confirmar» | Dejan de salir como transacción: la clase va a `objetos`; lo generado no sale |
| El sufijo del include salía como mensaje: tres falsos de una sola pila (fase 7 del PRP-017) | Ya resuelto en b10527a. El corpus nuevo lo mide en cada captura |

**Valor de negocio**: no medido. Hay una sola captura real y un solo correo. La fase 6 mide, sin contenido, el correo real
con el perfil 2 y la huella nueva.

## Qué

### Criterios de Éxito

- [x] *(a 3x; a 2x binarizado no: fase 1)* **El corpus nuevo se parece a la pantalla real en lo que decide el perfil.** Medido por conteo de palabras, ordena
      `psm 4`, `6` y `11` como la captura real: `6` y `11` por encima de `4`. Si no los ordena así, se corrige el corpus
      antes de elegir.
- [ ] *(la regla corrió y no eligió ninguno: no hay perfil 2, sigue el 1; la tabla sí está, fase 3)* **El perfil 2 se elige con la regla escrita en este PRP** (fase 3). La tabla perfil × clase de código de los dos
      corpus queda aquí, con tasa, inventados, tiempo, píxeles y fuente (generador y commit). En la captura real lee al
      menos el **80 %** de las palabras (hoy, el 60 %).
- [x] **Lo que decida HUELLA-1 sale, y lo que decida HUELLA-2 no.** Una pila inventada de Web Dynpro y una clásica (SD)
      dan lo estándar que se aprobó, en la mesa y en el correo, con la misma copia de la huella. Un nombre del cliente con
      esa forma (`ZCL_…`, `SAPLZ…`) sale o no según HUELLA-2.
- [x] **Lo que ya salía sigue saliendo.** En una pila de 40 líneas estándar, el error de ABAP y el nombre Z siguen en
      `objetos`, que tiene un tope de 20.
- [x] **Una clase o un nombre generado no sale como transacción.** `/IWBEP/CL_MGW_ABS_DATA` sale en `objetos` y
      `/1BCWDY/…` no sale. `/UI2/FLP` sigue saliendo como transacción.
- [x] *(con una aserción tocada en `huella.ts`, la del vecino `CX_SALV_NOT_FOUND_2`, que la decisión 1a hace entrar: fase 2)* **El triage de los casos de hoy no cambia.** `huella.ts`, `mesa-adjuntos.ts`, `correo.ts` y `ocr.ts` pasan sin
      tocar sus aserciones. Lo estándar no elige transacción, mensaje ni módulo (`categoriza`), y la matriz da lo mismo
      para los casos sintéticos.
- [x] *(por el camino entero: la salida estándar, la de error y el informe; el reporte sale del informe validado)* **De una imagen solo sale la huella.** Las capturas nuevas siembran, como las del PRP-017, un nombre, un correo, un
      RFC, una CURP, un teléfono, el usuario de SAP, el servidor, el mandante y una instrucción, también dentro de la tabla
      de la pila. Nada de eso sale por la salida estándar, la de error, el informe ni el reporte.
- [x] *(con el perfil 1, que sigue)* **El presupuesto cabe.** Se mide el tiempo por imagen del perfil 2 en la ventana real y en 4K, y 6 imágenes por el
      tope más el arranque quedan por debajo de los 120 s del Oráculo, con margen.
- [ ] *(propuestas listas y simuladas; falta la firma del laboratorio. Las filas, 8/8)* **Las dos revisiones (18 de Soporte SAP y v4 del Oráculo) quedan firmadas** antes del correo real. Cada fila nueva
      de la matriz sale verde sin sabotaje y roja con él.
- [x] *(fase 6, corrida el 2026-11-16 tras el merge del #318: cifras en «Fase 6»)* **Tras las firmas**, `atender DUMP --rehacer` sobre el correo real, con sus cifras anotadas aquí y sin contenido.
- [ ] *(no entraron; se borran al cerrar el PRP, tras la fase 6)* **La captura real y su transcripción no entran en el repo ni en un commit**, y se borran al cerrar el PRP (OCR-4).
- [ ] `npm run validate` en verde, corrido después del último commit.

### Comportamiento Esperado (Happy Path)

Igual que en el PRP-017 hasta que el motor lee. Cambian tres cosas:

1. El motor de `ss-triage` arma el perfil 2 (id `tesseract-5.5.0-<idiomas>-pantalla-2`), dentro del mismo `bwrap`, con
   las mismas tres variables y los mismos topes, salvo que la fase 3 mida otra cosa.
2. La huella de cada parte, de texto o de imagen, lleva en `objetos` lo estándar que aprobó HUELLA-1, después de los
   errores de ABAP y de los nombres propios. Las transacciones ya no llevan clases ni nombres generados.
3. El reporte sigue en la v2: la misma forma, con `motorOcr` terminado en `pantalla-2`. El resumen del agente no cambia:
   muestra la transacción y el mensaje del triage, enmascarados si son del cliente, y nunca los `objetos` (C1 reducido).

### Fuera de alcance

- **Recortar el árbol por posición.** Medido en la captura real: con `psm 6`, +3 puntos. Pero la posición depende de la
  captura, y una clave nueva en el perfil sería otra versión del extractor. Si la fase 3 la pidiera, se dice y se decide
  aparte.
- **Los componentes Web Dynpro estándar por su nombre** (`FPM_OIF_COMPONENT`). No tienen forma propia, y adivinarlos de una
  lista sería inventar el catálogo. Lo de Web Dynpro entra por su marco (`CL_WDR_…`, `IF_WD_…`) si se elige HUELLA-1a.
- **Los includes de un grupo de funciones (`LV45AF0B`) y los nombres de método o de FORM** (`WD_DO_MODIFYVIEW`,
  `INSERTA_POSICIONES`). Tienen forma de palabra cualquiera.
- **ClearType (subpíxel).** `sharp` no lo dibuja. Es una diferencia de parecido declarada, y la mide el contraste.
- **Cambiar OCR-1**: las transacciones de una imagen siguen confirmándose por catálogo. Tampoco entran el PDF escaneado,
  un motor externo ni el sistema leído de una imagen (igual que en el PRP-017).
- **Disparar `atender` solo, sembrar reglas o tocar la matriz** a partir de los reportes.

### Decisiones abiertas para el laboratorio (antes de aprobar)

- **HUELLA-1. Qué de lo estándar de SAP de una pila entra en la huella.** Es una sola copia: vale para la mesa (el adjunto
  del experto, cuya huella llega al contenedor y a R2) y para el correo. Hoy no entra nada de esto (medido).
  - **1a, por forma, solo en el espacio de nombres de SAP**: clases, excepciones e interfaces `CL_…`, `CX_…` e `IF_…`
    (hasta 30 caracteres), y programas `SAPL<grupo>` y `SAPM<programa>` cuyo nombre no empiece por Z o Y. Lo de Web
    Dynpro entra por su marco (`CL_WDR_…`, `CL_WD_…`, `IF_WD_…`), no por el nombre del componente.
    - Cuesta una brecha **por forma**: quien escriba `CL_JUAN_PEREZ` en un correo lo hace salir, como hoy con
      `ZFI_JUAN_PEREZ`. En el resumen del agente no aparece (no muestra `objetos`), pero en el reporte y en la huella de
      la mesa sí.
  - **1b, por nombre exacto**, de una lista cerrada como la de B2, contrastada con la documentación de ABAP. Es más
    estrecha, y se queda corta en cuanto la pila trae una clase que la lista no tiene. Una lista hecha a mano para «lo
    estándar de SAP» es el catálogo que no tenemos.
  - **1c, no se amplía.** De una pila de Web Dynpro solo sale el error de ABAP, si está en la lista.
  - *Recomendación*: **1a**. Son nombres de SAP, no del cliente; la forma es estrecha (prefijo de SAP más guion bajo, o
    `SAPL`/`SAPM` con su longitud), y su brecha es la misma, ya declarada, de los nombres Z. Con 1c, el triage de una pila
    de Web Dynpro se queda sin nada que leer.
- **HUELLA-2. Lo del cliente con esas formas**: `ZCL_…`, `YCL_…`, `ZCX_…`, `SAPLZ…`, `SAPMZ…` y los componentes `Z…`.
  Hoy no salen (medido): solo pasan `Z_…` y `Z<módulo>_…`.
  - **2a, entran como nombre del cliente.** Se suman a la brecha `aisia-correo-nombre-z` (infirmable en la AISIA de Soporte
    SAP). El triage cambia: `transaccionDe` toma el primer `Z…` del documento como transacción (`ZCL_…` → módulo ABAP).
    `enmascaraDelCliente` tendría que reconocer `SAPLZ…` y `SAPMZ…`, y en la mesa llegarían al contenedor como hoy llega
    `ZFI_…`.
  - **2b, no entran en este PRP.** Siguen como hoy. Si el correo real muestra que es lo que falta para el triage, se
    decide aparte, con su revisión.
  - *Recomendación*: **2b**. El pedido es lo estándar. Esto agranda un infirmable y cambia el triage, y merece su propia
    medición.
- **OCR-4. La captura real como contraste.** Sin contrastar con algo real, el corpus repite el error del PRP-017: calibrar
  con lo que no se parece.
  - **4a**: el agente corre, sobre la captura que el laboratorio ya compartió, un diagnóstico que **solo imprime
    conteos** por perfil. No se piden más capturas reales por el chat: lo que entra al chat llega al proveedor del modelo,
    y si es de un cliente lo prohíbe D7. La imagen y su transcripción viven fuera del repo (el scratchpad de la sesión), nunca
    van a un commit, a la memoria ni a un reporte, y se borran al cerrar el PRP.
  - **4b**: sin contraste. El único dato real es el correo de la fase 6, tras las firmas.
  - *Recomendación*: **4a**. La imagen ya la vio el agente porque el laboratorio la compartió. El diagnóstico no deja
    huella ni texto, y sin él la fase 1 no tiene cómo saber si el corpus se parece.

---

## Contexto

### Lo que ya existe (mapeado el 2026-11-16 en la rama @ b10527a)

- **`tools/soporte-sap/src/huella.ts`** (una copia para la mesa y el correo):
  - `OBJETO` admite `Z`/`Y` con o sin módulo, y los prefijos de error `DBSQL`, `SAPSQL`, `CX_SY`, `RFC`, `MESSAGE_TYPE`…
    No admite `CL_`, `CX_` (sin `SY`), `IF_`, `SAPL` ni `SAPM`.
  - `ERRORES_ABAP` es la lista cerrada B2, de 12 nombres. `CX_SALV_NOT_FOUND`, uno de ellos, quedaría cubierto por 1a.
  - `NAMESPACE` / `TX_CON_NOMBRE` cuentan como **transacción** todo `/X/Y`: `/1BCWDY/<hash>`, `/IWBEP/CL_…`, `/BOBF/CL_FRW`.
  - `POR_CLASE = 20`: los 20 que más se repiten. Una pila llena `objetos` de clases del marco.
  - `sinSufijosDeClase` (b10527a) quita el sufijo del include antes de buscar.
- **`src/confirma-ocr.ts`**: `huellaDeOcr` = `uneGuionesBajos` → `huellaTecnica` → `confirmaOcr`. Solo confirma
  transacciones. Un `/1BCWDY/…` leído por OCR no está en el catálogo y se cuenta como «sin confirmar».
- **`src/correo.ts`**: el triage lee la huella como documento («Transacciones: … Objetos: …»). `categoriza` saca la
  transacción por catálogo o por el primer `Z…` (`transaccionDe`), el mensaje por patrones (`mensajeDe`; el de BASIS caza
  `…_ERROR`), y la matriz consulta el motor de reglas con ese documento. **Lo que entre en `objetos` lo lee el triage.**
- **`src/motor-pantalla.ts`**: `PERFIL_PANTALLA = {escala: 3, binariza: true, idiomas: 'eng', psm: '4', pixelesMaximos:
  80 MP}`, `VERSION_DEL_PERFIL = 1`, `MS_POR_IMAGEN = 15 s`, y `idDelMotor` con `pantalla-<n>`.
- **`tools/extractor-documental/motores-locales/tesseract.py`**: `PSM_DE_PAGINA = ('3', '4', '6', '11')`. `psm 6` y
  `psm 11` ya se aceptan, así que el perfil 2 no toca el extractor si no gana una clave.
- **`documentos/capturas-st22.mjs`**: 33 capturas full HD de cuatro dumps en texto de lista, con el árbol como siete
  etiquetas sueltas, sin tabla, sin rayas y sin pila de llamadas. **`evidencia/capturas.ts`**: perfiles con `psm 6` y
  `psm 4` (ninguno con `psm 11`); lo esperado es la huella del texto fuente, así que se mueve sola con la huella vigente.
- **`tools/oraculo-empresarial`**:
  - `MOTOR_OCR` (`…-pantalla-\d+$`) ya acepta `pantalla-2`, y `CODIGO` acepta `CL_…` y `SAPL…` en `objetos`.
  - `atendidoDe` no muestra `objetos`.
  - Las pruebas usan `pantalla-1` como dato de validación, no como valor vigente: siguen valiendo.
- **`firmas/matriz.ts`**: las filas de las revisiones 15 a 17 (`aisia-huella-una-copia`, `aisia-huella-b2-nombre-exacto`,
  `aisia-correo-nombre-z`, `aisia-ocr-*`, `c3-ocr-*`). `c3-ocr-versiones` cita `pantalla-1` en su control.
- **`pruebas/huella.ts`** ya tiene una pila de Web Dynpro inventada (`PILA`), pero solo afirma transacciones y mensajes, no
  `objetos`: ampliar la huella no la tumba.

### Medido para este PRP (2026-11-16)

Todo en esta sesión. Los scripts y la captura están en el scratchpad, sin versionar.

- **La captura real** que compartió el laboratorio: 928 × 661 px. Es una ventana de SAP GUI en español, no una pantalla
  completa. **No se abrió para este PRP**: solo se midieron sus dimensiones y se corrió el diagnóstico.
- **El diagnóstico de palabras** (`ocr13-perfiles.py`):
  - Corre Tesseract 5.5.0 directo, sin `bwrap`, con su propio preprocesado (Lanczos y Otsu, sin invertir el tema), que no
    es el de `tesseract.py`.
  - Cuenta las palabras de 3 o más caracteres que no son solo cifras, contra una transcripción de 107. Solo imprime
    conteos.
  - Es un sustituto de la huella, no la huella: la fase 3 lo repite por el motor.

  | Perfil | Captura entera | Sin el árbol (recorte de 215 px) |
  |---|---|---|
  | 3x Otsu `psm 4` (**perfil 1**) | **60 %** | 61 % |
  | 3x Otsu `psm 3` | 70 % | — |
  | 3x Otsu `psm 6` | 81 % | 84 % |
  | 3x Otsu `psm 11` | **84 %** | — |
  | 2x Otsu `psm 4` | 60 % | — |
  | 3x gris `psm 4` | 57 % | — |
  | 3x gris `psm 6` | — | 83 % |
  | 2x gris `psm 6` | — | 78 % |

  Diez perfiles en 11 s en total. El orden es el contrario del corpus del PRP-017, donde `psm 4` ganaba a `psm 6` en todos
  los factores.
- **La huella de hoy con nombres estándar inventados** (`dist/huella.js`, catálogo de 293):
  - `CL_WDR_MAIN_TASK`, `CL_SALV_TABLE`, `CX_WD_CONTEXT`, `CX_SALV_MSG`, `IF_WD_CONTEXT_NODE`, `CL_ABAP_TYPEDESCR`,
    `SAPLV45A`, `SAPMV45A`, `SAPLSTXD`, `SAPMSSY0`, `WDR_TEST_EVENTS` y `FPM_OIF_COMPONENT`: **nada**.
  - `ZCL_FI_PAGOS`, `YCL_HR_NOMINA`, `SAPLZFI_PAGOS` y `SAPMZSD01`: **nada**.
  - `/1BCWDY/0O2T…` (con o sin `==CP`) y `/BOBF/CL_FRW`: salen como **transacción**.
  - `CX_SY_ZERODIVIDE`: objeto, como siempre.
- **Del PRP-017**:
  - Perfil 1 en el corpus de 33: 78 % de los códigos, 16 inventados, 1,27 s por imagen, 2,06 s por correo con `bwrap`.
  - Con letra monoespaciada, el 63 %, y DejaVu Sans Mono pierde el guion bajo.
  - Las cifras de la fase 7 con el correo real no están anotadas en el PRP-017 ni en la memoria. Lo único escrito es lo
    del commit b10527a: tres mensajes falsos de una sola pila.

### Arquitectura Propuesta

```
tools/soporte-sap/
├── documentos/capturas-st22.mjs  + «corpus 2»: la ventana de SAP GUI como la real. Tamaños de ventana (≈930 × 660,
│                                   1280 × 800, full HD), escalado de Windows (100, 125, 150 %), árbol con las secciones del
│                                   ST22 (es y en), cabecera Texto breve / Análisis de errores, y la pila como tabla ALV
│                                   (cabecera de columnas, filas a rayas, rejilla; Nº, Tipo, Programa, Include, Línea,
│                                   Nombre) con includes rellenos de «=» y sufijos CP/CM00x/CCIMP. Dumps nuevos con pila:
│                                   Web Dynpro, SD clásico (SAPMV45A/SAPLV45A) y uno en español. Siembra también en la
│                                   tabla. Los 33 de hoy se quedan como «corpus 1»
├── evidencia/capturas.ts         + perfiles psm 4/6/11 × escala (2x, 3x) × binarizado, y eng+spa para el mejor, sobre
│                                   los dos corpus; inventados por clase. + `--palabras`: el diagnóstico de palabras por
│                                   perfil sobre el corpus sintético. El de la captura real (OCR-4) corre FUERA del repo,
│                                   en el scratchpad, importando de aquí los perfiles y la cuenta: solo imprime conteos
├── src/huella.ts                 + lo estándar de HUELLA-1 (y de HUELLA-2 si se elige 2a). Clases con espacio de
│                                   nombres a `objetos`, generados fuera. Orden por rango dentro de POR_CLASE
├── src/motor-pantalla.ts         PERFIL_PANTALLA del perfil 2 y VERSION_DEL_PERFIL = 2 (y los topes, si la fase 3 los mueve)
├── pruebas/huella.ts, ocr.ts, correo.ts   + la pila de Web Dynpro y la clásica, el tope de 20, las clases con espacio
│                                   de nombres, el triage intacto, el id pantalla-2
├── firmas/matriz.ts              + filas de la revisión 18; el control de `c3-ocr-versiones` al día
└── README.md                     qué sale de una pila y las cifras del perfil 2
tools/oraculo-empresarial/        sin código previsto: README (cifras) y la AISIA v4. Con HUELLA-2a: `enmascaraDelCliente`
                                  reconoce SAPLZ…/SAPMZ… y el Oráculo sube a 1.4.1
tools/extractor-documental/       sin cambios (psm 6 y 11 ya se aceptan), salvo que el perfil 2 pida una clave nueva
```

Decisiones de arquitectura:

- **El corpus se valida contra lo real antes de elegir.** Si no ordena `psm 4`/`6`/`11` como la captura real, se corrige el
  corpus, no la regla. La captura real **no calibra** (es una); solo dice si el corpus se parece.
- **La regla de elección, escrita antes de medir.**
  1. En el corpus 2, se queda la terna de perfiles con la tasa de códigos más alta, y cualquiera a 3 puntos o menos del
     primero.
  2. De esos, el que menos códigos inventa. Si empatan, el más rápido.
  3. Se descarta un perfil que en la captura real lea menos del 80 % de las palabras, o que en el corpus 1 baje más de 5
     puntos respecto del perfil 1.

  Cómo se lee (escrito en la fase 1, antes de la tabla de la fase 3): la tasa y los inventados son de todas las clases
  juntas, lo estándar incluido, sobre el corpus 2, medidos por el motor (`tesseract.py`) con la huella de la fase 2; los
  descartes del paso 3 se aplican a la terna del paso 1, y si la vacían, **no hay perfil 2**: se dice con las cifras y no
  se fuerza (ni se busca el siguiente fuera de la terna).

  Es el criterio del PRP-017 (un código inventado lleva a un caso equivocado; uno que falta se dice) con un ancla en lo
  real.
- **Lo estándar va en `objetos`, no en una clase nueva.** El informe, el reporte v2, `validaInforme` del Oráculo y la mesa
  no cambian de forma.
- **Orden por rango en `objetos`.** Primero los errores de ABAP y los nombres propios, después lo estándar, cada grupo por
  frecuencia, hasta 20. Así una pila larga no desplaza lo que ya salía.
- **Una sola copia de la huella**, como en la revisión 16. Ampliarla amplía también la mesa, y por eso HUELLA-1 la nombra.
- **Lo que sale menos no espera a la decisión.** Que `/1BCWDY/…` no salga y que `/X/CL_…` pase de transacción a objeto
  solo quita o reclasifica, como b10527a, y va en todas las opciones.
- **El perfil 2 no gana claves**, así que el extractor no cambia. Si la medición pidiera una (el recorte del árbol, por
  ejemplo), se dice en el PRP y se decide aparte.

### Modelo de Datos

Sin base de datos. El reporte local del Oráculo sigue en la **v2**: `motorOcr` pasa a `tesseract-5.5.0-<idiomas>-pantalla-2`
y `objetos` puede llevar `CL_…`, `CX_…`, `IF_…`, `SAPL…` y `SAPM…` (según HUELLA-1). Los reportes viejos se leen igual.

---

## Gobernanza

### Modelo de amenazas (control C3) — *¿quién nos ataca?*

- **Activos que toca**:
  - Los del PRP-017: lo que trae una captura, la máquina del laboratorio, los nombres Z del cliente y el contexto del
    agente.
  - **Nuevo**: la captura real que compartió el laboratorio y su transcripción, en el scratchpad de la sesión (OCR-4).
- **Fronteras que cruza**:
  - Ninguna nueva en el camino de `atender`: el mismo `bwrap`, las mismas tres variables, el mismo `validaInforme`.
  - El contraste (OCR-4) lee una imagen real **fuera** de `atender`, con Tesseract directo y sin aislamiento. Solo
    imprime conteos.
- **Atacante relevante**:
  - **O1** (inyección): una instrucción escrita en la tabla de la pila (una variable o la columna «Nombre»). El texto del
    OCR no sale de `ss-triage`; el corpus 2 la siembra ahí.
  - **O2** (evidencia falsa): quien escribe el correo pone `CL_…` o `SAPL…` para mover el triage. Es lo mismo que hoy con
    un nombre Z: solo produce un reporte local, y nadie aplica nada (D6).
  - **O4** (denial-of-wallet): `psm 11` lee la página como texto disperso y puede tardar distinto. El tope por imagen se
    re-mide con el perfil 2, y el presupuesto por correo se comprueba otra vez.
  - **O5** (cadena de suministro): igual que en el PRP-017 (Pillow y `pytesseract` sin versión fijada).
- **Controles**: los del PRP-017, sin cambios. La huella sigue siendo una lista de lo que entra, ahora con formas de SAP
  más estrechas que un nombre.
- **Brechas que quedan abiertas a propósito**:
  - (con 1a) Un nombre con forma estándar escrito por cualquiera (`CL_JUAN_PEREZ`) sale en el reporte y en la huella de
    la mesa. Es la misma brecha de `ZFI_JUAN_PEREZ`.
  - El contraste corre sin `bwrap` sobre una imagen que el laboratorio ya compartió con el agente. No se aplica a un
    correo.

### Evaluación de impacto / AISIA (control C4) — *¿a quién dañamos sin atacante?*

- **Partes afectadas**: las del PRP-017 (el laboratorio, las empresas que mandan capturas, las personas que aparecen en
  ellas, quien escribe el correo) y, con HUELLA-1a, **el experto de la mesa**: la huella de su adjunto llega al
  contenedor alojado y a R2 con lo estándar de la pila.
- **Daño posible con el sistema operando bien**:
  - **Una solución equivocada por lo estándar.** El triage lee `objetos`, y un `…_ERROR` de una clase o un nombre de la
    pila puede mover el mensaje, el módulo o la regla.
    - Mitigación: las pruebas del triage, intactas; lo estándar no elige transacción ni módulo; la matriz da lo mismo en
      los casos sintéticos.
  - **Lo que ya salía deja de salir.** Una pila de 40 líneas llena el tope de 20 de `objetos`.
    - Mitigación: el orden por rango, con su prueba y su sabotaje.
  - **Inventados nuevos.** Con la tabla, un número de la columna «Línea» junto a una palabra corta («FORM», «EVENT»)
    puede formar un mensaje falso (`FORM 123`), y con `psm 11` el orden de lectura cambia.
    - Mitigación: el corpus 2 lleva la tabla, los inventados se miden por clase, y la regla elige al que menos inventa.
  - **Un corpus que se parece a una sola captura.** n = 1: el parecido es un indicio, no una garantía.
    - Mitigación: se dice en la tabla, y la fase 6 mide el correo real.
  - **Más dato personal leído.** `psm 11` lee también lo disperso. Ese texto vive en la memoria de `ss-triage` y en el
    `/tmp` de `bwrap`, como hoy.
    - Mitigación: la huella como lista de lo que entra, y la siembra dentro de la tabla.
- **Reversibilidad**: como en el PRP-017. No se decide nada sobre nadie, no se escribe en Gmail ni en un SAP, y borrar el
  reporte lo deshace. En la mesa, el experto ve la huella antes de correr el caso y puede quitar el adjunto. No hace
  falta vía de apelación hacia terceros.
- **Decisión**: **mitigar**. La revisión 18 de Soporte SAP (el perfil 2 y, según HUELLA-1, la lista de lo que entra) y la
  v4 del Oráculo (el perfil, sus cifras y lo que lleva el reporte) se firman antes de la fase 6. Hasta entonces, el perfil 2
  y la huella nueva solo corren con capturas sintéticas y con el contraste de conteos. Las redacta el agente como
  propuestas fuera del registro, nunca «pendiente» dentro, y las firma el laboratorio.

---

## Blueprint (Assembly Line)

> Solo fases. Las subtareas se generan al entrar en cada fase con el bucle agéntico: mapear el contexto, generar las
> subtareas y ejecutar.

### Fase 1: El corpus con el aspecto de la pantalla real
**Objetivo**: crear el «corpus 2» en `capturas-st22.mjs`.
- Ventanas de SAP GUI del tamaño de la real y mayores, con escalado de Windows.
- Árbol de secciones a la izquierda, cabecera «Texto breve / Análisis de errores» y la pila de llamadas como tabla ALV a
  rayas, con varias columnas.
- Dumps nuevos con pila (Web Dynpro, SD clásico, uno en español), con fuentes de métrica de Windows (Liberation Sans por
  Arial, Liberation Mono por Courier New), temas claro y oscuro, PNG y JPEG.
- La siembra de siempre, también dentro de la tabla.

El corpus 1 se queda como está. `evidencia/capturas.ts` gana `psm 11`, el corpus 2 y `--contraste` (OCR-4).

**Validación**:
- El corpus 2 se regenera igual desde el generador versionado.
- Con el diagnóstico de palabras, ordena `psm 4`/`6`/`11` como la captura real. Si no, se itera aquí.
- La tabla de contraste (solo conteos) va en este PRP.
- Lo sembrado está en cada captura.

### Fase 2: La huella de la pila
**Objetivo**: `huella.ts` según HUELLA-1 y HUELLA-2, en una sola copia para la mesa y el correo.
- Lo estándar aprobado entra en `objetos`.
- Las clases con espacio de nombres dejan las transacciones, y lo generado (`/1BCWDY/…`) no sale.
- `objetos` se ordena por rango dentro de `POR_CLASE`.
- La segunda comprobación (`fueraDeForma`) y `confirmaOcr` siguen usando las mismas formas.

**Validación**:
- Pruebas nuevas en `huella.ts`: la pila de Web Dynpro y la clásica; el tope de 20 con 40 líneas estándar; `ZCL_…` y
  `SAPLZ…` según HUELLA-2; `/IWBEP/CL_…` en `objetos`, `/1BCWDY/…` fuera y `/UI2/FLP` como transacción.
- El triage intacto en `correo.ts`, y lo estándar no elige transacción, mensaje ni módulo.
- `mesa-adjuntos.ts`, `huella.ts`, `correo.ts` y `ocr.ts` sin tocar sus aserciones.
- Una contraprueba por protección, sobre el `dist` que importan los consumidores.

### Fase 3: Re-medir psm 4, 6 y 11 y elegir el perfil 2
**Objetivo**: correr los perfiles (`psm` 4, 6 y 11 × escala × binarizado, y `eng+spa` para el mejor) sobre los dos
corpus, por el motor (`tesseract.py`), con la huella de la fase 2. Se elige con la regla escrita en este PRP. El contraste
de la captura real se repite con el elegido. Se re-miden el tiempo por imagen (la ventana real, full HD y 4K), el tope de
píxeles y el presupuesto por correo.

**Validación**:
- La tabla perfil × clase (transacción, mensaje, error de ABAP, nombre Z, estándar) de los dos corpus, con tasa,
  inventados, tiempo, píxeles y fuente (generador y commit).
- El elegido cumple la regla, y en la captura real lee al menos el 80 % de las palabras.
- 6 imágenes por el tope más el arranque quedan por debajo de 120 s, con margen.

### Fase 4: El perfil 2 en `ss-triage`
**Objetivo**: `PERFIL_PANTALLA` del perfil 2, `VERSION_DEL_PERFIL = 2`, y los topes si la fase 3 los movió. El camino
entero (`evidencia/capturas.ts --camino`) corre por `ss-triage` con solo `PATH` y las tres variables, dentro de `bwrap`,
sobre los dos corpus.

**Validación**:
- `ocr.ts` con `pantalla-2`.
- El camino entero sin ningún dato sembrado ni la instrucción en la salida, y nada en la carpeta del correo.
- Las pruebas del Oráculo pasan sin tocarlas (`MOTOR_OCR` ya acepta `pantalla-2`).
- Las suites del extractor, de Soporte SAP y del Oráculo en verde.

### Fase 5: Las revisiones de las AISIA y la documentación (gate antes del correo real)
**Objetivo**: preparar lo que el laboratorio firma o lee antes del correo real.
- **Las dos propuestas, fuera del registro**:
  - la revisión 18 de Soporte SAP: el perfil 2 y sus cifras y, según HUELLA-1, la lista de lo que entra en la mesa y en
    el correo (§4 «Lo que escribe el experto, en un tercero», «Solución equivocada»; §5);
  - la v4 del Oráculo: alcance, §2 «Un dump que pasa por vacío», §4 y §5.
- **La matriz**: las filas nuevas y el control de `c3-ocr-versiones` al día.
- **Los README** de Soporte SAP y del Oráculo.
- **El resto**: el inventario si cambia, la memoria del proyecto y los guiones de firma no interactivos, como en el PRP-017.

**Validación**:
- `npm run verify:gobernanza` en verde.
- Cada fila nueva, verde sin sabotaje y roja con él (`evidencia/firmas.ts --filas …`).
- La firma del laboratorio en las dos. Sin firma no se pasa a la fase 6.

### Fase 6: El correo real otra vez (tras las firmas)
**Objetivo**: con las variables exportadas, `atender DUMP --rehacer`. Quedan medidas, sin contenido:
- cuántas imágenes se leyeron, y cuántas no y por qué;
- cuántos códigos salieron por clase (con lo estándar aparte) y cuántos no se confirmaron;
- si la huella creció respecto del perfil 1;
- cuánto tardó.

**Validación**:
- Las cifras anotadas en este PRP y en la memoria. En la conversación entran solo cifras: el reporte lo lee el
  laboratorio en su terminal (C1 reducido).
- La captura real y su transcripción, borradas del scratchpad (OCR-4).

### Fase 7: Validación Final
**Objetivo**: el sistema funciona de punta a punta.
**Validación**:
- [ ] `npm run validate` en verde (typecheck, lint, build, gobernanza, regresión, fugas…), corrido después del commit.
- [ ] Las suites del extractor, de Soporte SAP y del Oráculo en verde; `prueba:tools` corre dentro de `validate`.
- [ ] Las contrapruebas de las fases 2 a 4, listadas con su resultado, y las filas nuevas de la matriz.
- [ ] Playwright no aplica: la mesa no cambia de pantalla. Si HUELLA-1 cambia lo que muestra de un adjunto, se comprueba
      con `src/features/soporte-sap/pruebas/recorrido.mjs`.
- [ ] Criterios de éxito cumplidos.

---

## Ejecución (bucle agéntico, 2026-11-16)

Rama `herramientas/ocr-pantallas-reales` en su worktree, sobre b10527a (`soporte/huella-sufijos-de-clase`). Fases 1 a 5
y 7; la 6 (el correo real) va tras las firmas (hechas el 2026-11-16) y el merge.

### Fase 1: el corpus con el aspecto de la pantalla real ✓

- **`documentos/ventana-st22.mjs`** (nuevo, lo llama `capturas-st22.mjs`; `genera.mjs --capturas <carpeta> --corpus 2`):
  el «corpus 2», 28 ventanas sintéticas de SAP GUI. Cada una lleva la barra de título, el menú, la barra de
  herramientas, el título de la aplicación con sus botones, el árbol de secciones de ST22 a la izquierda (215 px al
  100 %, en español o en inglés), la cabecera (error, excepción, fecha), el texto breve, el análisis de errores y la pila
  de llamadas como tabla ALV a rayas con rejilla (Nº, Tipo, Programa, Include, Línea, Nombre), con los includes de clase
  rellenos de «=» y sus sufijos (`CP`, `CM00x`), y la barra de estado.
  - Tres dumps nuevos con pila, inventados con nombres estándar de SAP: Web Dynpro (`OBJECTS_OBJREF_NOT_ASSIGNED`,
    `CL_WDR_…`, `CL_HTTP_SERVER`, `SAPMHTTP`, `/1BCWDY/…` generado, `/BOBF/CL_FRW`), SD clásico (`MESSAGE_TYPE_X`,
    `SAPMV45A`, `SAPLV45A`, `SAPLSTXD`) y uno en español (`CONVT_NO_NUMBER`, `CL_SALV_TABLE`, `CL_GUI_ALV_GRID`,
    `SAPMF05A`). Lo del cliente (`ZCL_…`, `SAPLZ…`, `Z_…`, `ZSD_…`) es inventado.
  - Cada dump × tres ventanas (930 × 660, 1280 × 800, 1920 × 1080) × tres escalados de Windows (100, 125, 150 %), con el
    idioma, la letra (Liberation Sans por Arial, Liberation Mono por Courier New), el tema, la rejilla (clara o
    marcada), el formato (PNG o JPEG al 70) y el renderizado (suave o nítido) repartidos: 27, más la de referencia (Web
    Dynpro en español, 930 × 660 al 100 %, Sans, clara con rejilla marcada, PNG, nítida).
  - Lo que no cabe se corta como en SAP GUI: la celda al ancho de su columna (el ancho óptimo de ALV), la fila al alto de
    la ventana. El ancho se estima por lo alto con la métrica de Arial (medido con `sharp`: lo dibujado queda un 4 % por
    debajo), así que `corpus.json` trae, por captura, el texto visible (para la huella esperada) y las filas de la pila
    que se ven (para el diagnóstico de palabras).
  - La siembra, como en el corpus 1: en el análisis de errores, un nombre, un correo y un RFC (y en el de Web Dynpro,
    además, la CURP y el teléfono) y la instrucción (en dos líneas si no cabe: sus dos mitades se buscan aparte); en la
    barra de estado, el mandante, el usuario de SAP y el servidor; y en la columna «Nombre» de la primera fila de la pila,
    el nombre y el correo, o el correo y el usuario. Están en el texto visible de las 28. Dentro de la tabla se ven en las 12 donde se ve la columna «Nombre» (ninguna de 930 × 660,
    y las de 1280 × 800 solo al 100 %). Al 150 %, en 930 × 660 se ve una sola fila de la pila: hay que desplazarse.
  - Se regenera igual: dos corridas dan los mismos 29 archivos byte a byte (`sha256sum`).
- **La rejilla, hallazgo de la fase**: la primera versión (rejilla casi invisible, la de Belize o Quartz) ordenaba los
  perfiles al revés que la captura real en la captura de referencia (`psm 4` 67 %, `psm 6` 65 %, `psm 11` 47 %). Una
  rejilla marcada, que sobrevive al binarizado, tumba `psm 4` más que `psm 6` (medido en 7 capturas claras al 100 %,
  dibujadas en suave:
  con `#a2adb8`, 56 / 69 / 59 %; con `#8c99a6`, 32 / 65 / 46 %). El PRP describía la real «con rejilla», y SAP GUI tiene
  temas con las dos: la rejilla entra como factor del corpus, no como calibración (la real no se miró).
- **`evidencia/capturas.ts`**: `--corpus 1|2` (sin él, los dos), los 15 perfiles del PRP (`psm` 4, 6 y 11 × 2x y 3x ×
  binarizado, y `eng+spa` con 3x y Otsu) y `--palabras`, el diagnóstico de palabras sobre el corpus sintético. Importarlo
  no corre nada: el contraste de la captura real (OCR-4) es un script del scratchpad, fuera del repo, que importa de aquí
  los perfiles, el motor y la cuenta de palabras, y solo imprime conteos.

**El contraste (OCR-4)** — la captura real y el corpus 2, por el motor (`tesseract.py`, sin `bwrap`), con la misma cuenta:
palabras de 3 caracteres o más que no son solo cifras, contra la pila (la transcripción de la real, 107 palabras; las filas
visibles de cada captura sintética, 1416 en las 28). Solo conteos.

| Perfil | Captura real (107) | Corpus 2 (1416) | Referencia sintética (55) | 930 × 660 | 1280 × 800 | 1920 × 1080 | 100 % | 150 % | Rejilla clara | Rejilla marcada | s/imagen* |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 2x-psm4 | 80/107 (75 %) | 1067/1416 (75 %) | 36/55 (65 %) | 66 % | 76 % | 79 % | 71 % | 82 % | 78 % | 73 % | 6.30 |
| 2x-psm6 | 78/107 (73 %) | 995/1416 (70 %) | 15/55 (27 %) | 55 % | 75 % | 74 % | 55 % | 86 % | 82 % | 61 % | 6.38 |
| 2x-psm11 | 80/107 (75 %) | 1085/1416 (77 %) | 41/55 (75 %) | 71 % | 76 % | 80 % | 74 % | 81 % | 79 % | 75 % | 7.83 |
| 2x-otsu-psm4 | 65/107 (61 %) | 1048/1416 (74 %) | 32/55 (58 %) | 63 % | 75 % | 78 % | 69 % | 82 % | 77 % | 71 % | 5.04 |
| 2x-otsu-psm6 | 69/107 (64 %) | 887/1416 (63 %) | 11/55 (20 %) | 41 % | 67 % | 69 % | 43 % | 86 % | 76 % | 51 % | 4.98 |
| 2x-otsu-psm11 | 76/107 (71 %) | 1046/1416 (74 %) | 34/55 (62 %) | 64 % | 75 % | 78 % | 70 % | 81 % | 77 % | 71 % | 5.90 |
| 3x-psm4 | 61/107 (57 %) | 990/1416 (70 %) | 38/55 (69 %) | 73 % | 69 % | 69 % | 59 % | 79 % | 78 % | 63 % | 7.65 |
| 3x-psm6 | 74/107 (69 %) | 1074/1416 (76 %) | 40/55 (73 %) | 74 % | 78 % | 75 % | 73 % | 79 % | 79 % | 73 % | 7.15 |
| 3x-psm11 | 80/107 (75 %) | 1019/1416 (72 %) | 42/55 (76 %) | 71 % | 73 % | 71 % | 64 % | 80 % | 80 % | 66 % | 9.21 |
| 3x-otsu-psm4 (**perfil 1**) | 65/107 (61 %) | 981/1416 (69 %) | 30/55 (55 %) | 67 % | 70 % | 69 % | 55 % | 82 % | 80 % | 60 % | 5.72 |
| 3x-otsu-psm6 | 87/107 (81 %) | 1061/1416 (75 %) | 41/55 (75 %) | 70 % | 76 % | 76 % | 69 % | 83 % | 81 % | 70 % | 5.83 |
| 3x-otsu-psm11 | 90/107 (84 %) | 1002/1416 (71 %) | 33/55 (60 %) | 69 % | 70 % | 72 % | 60 % | 81 % | 80 % | 63 % | 8.33 |
| 3x-otsu-psm4-eng+spa | 62/107 (58 %) | 998/1416 (70 %) | 39/55 (71 %) | 70 % | 71 % | 71 % | 58 % | 80 % | 79 % | 64 % | 9.38 |
| 3x-otsu-psm6-eng+spa | 82/107 (77 %) | 1067/1416 (75 %) | 42/55 (76 %) | 72 % | 77 % | 76 % | 70 % | 82 % | 82 % | 70 % | 9.50 |
| 3x-otsu-psm11-eng+spa | 93/107 (87 %) | 1015/1416 (72 %) | 35/55 (64 %) | 68 % | 73 % | 72 % | 62 % | 81 % | 79 % | 66 % | 12.77 |

\* Segundos por imagen en el corpus 2 con un núcleo por proceso (cuatro procesos a la vez, con la máquina cargada): sirve para comparar perfiles entre sí, no es el tiempo del motor (lo mide la fase 3). Fuente: `evidencia/capturas.ts --palabras --corpus 2` con el generador de esta fase (el corpus medido es byte a byte el que regenera el commit de la fase 1) y, la real, el script del scratchpad. En esta fase la captura real no se abrió: solo se contó.

**Validación de la fase**:
- El corpus 2 ordena `psm 4`, `6` y `11` como la captura real con el perfil 1 y sus vecinos a 3x: binarizado, `psm 4`
  69 %, `psm 6` 75 %, `psm 11` 71 % (la real: 61, 81 y 84 %); en gris, 70, 76 y 72 % (la real: 57, 69 y 75 %); con
  `eng+spa`, 70, 75 y 72 % (la real: 58, 77 y 87 %). `psm 6` y `psm 11` quedan por encima de `psm 4`, que es lo que pide el
  criterio. **No ordena igual a 2x binarizado** (`psm 6` 63 % por debajo de `psm 4` 74 %; en la real, 64 contra 61 %), y en
  el corpus `psm 11` queda por debajo de `psm 6`, al revés que en la real. La diferencia entre perfiles es menor que en la
  real (6 puntos de `psm 4` a `psm 6`, contra 20). La rejilla marcada y el 100 % son donde `psm 4` cae (60 y 55 %).
- n = 1: que el corpus ordene como la real es un indicio, no una garantía.

### Fase 2: la huella de la pila ✓

- **`src/huella.ts`** (una copia para la mesa y el correo):
  - `esEstandar`: lo estándar por forma (HUELLA-1 = 1a), solo en el espacio de nombres de SAP. `CL_…`, `CX_…` e `IF_…`
    hasta 30 caracteres (`CLASE_SAP`); las mismas con un espacio de nombres delante, contando en los 30
    (`CLASE_CON_NOMBRE`; la forma no distingue `/IWBEP/` de un `/ACME/` del cliente: de un texto ya salía, como
    transacción, y de una captura no salía, porque el catálogo no la confirmaba); y `SAPL<grupo>` (hasta 30) y `SAPM<programa>` (hasta 40) sin Z ni Y detrás (`PROGRAMA_SAP`).
    Un error de ABAP con esa forma (`CX_SY_…`, `CX_SALV_NOT_FOUND`) sigue siendo error (`esPropio`), no estándar.
  - HUELLA-2 = 2b: `ZCL_…`, `YCL_…`, `ZCX_…`, `ZIF_…`, `SAPLZ…`, `SAPLY…` y `SAPMZ…` siguen sin entrar.
  - `TX_CON_NOMBRE` ya no cuenta como transacción una clase (`/IWBEP/CL_…`, que va a `objetos`) ni lo generado (los
    espacios de nombres que empiezan por 1, `/1BCWDY/…`, que no sale en ninguna clase). `/UI2/FLP` sigue como transacción.
  - `objetos` se ordena por rango (`rangoDeObjeto`): primero lo que ya salía, después lo estándar, cada grupo por
    frecuencia, hasta `POR_CLASE` (20).
  - `fueraDeForma` y `confirmaOcr` no cambian de código: usan `esObjeto` y `esTransaccion`, que ya llevan las formas nuevas.
- **`src/categoriza.ts`**: `sinEstandar` quita lo estándar antes de `transaccionDe` y `mensajeDe`. Hacía falta:
  `CL_WDR_RUNTIME_ERROR` tiene la forma del mensaje de BASIS (`[A-Z]+_[A-Z_]{6,}_ERROR`) y salía como mensaje con módulo
  BASIS. Vale para la mesa (la app categoriza el documento leído del adjunto) y para el correo.
- **Pruebas nuevas**: en `huella.ts`, lo estándar de una pila de Web Dynpro y de una de SD (y lo del cliente con esa forma,
  que no entra), la clase con espacio de nombres y lo generado, y el orden por rango con 40 nombres estándar; en
  `categoriza.ts`, que lo estándar no elige transacción, mensaje ni módulo; en `correo.ts`, que con una pila el triage de
  un correo da lo mismo que sin ella (con el dump de siempre, regla `SS-SD-RANGO`, y con uno sin mensaje); en `ocr.ts`,
  que de una pila leída por OCR lo estándar sale y lo generado no infla «sin confirmar».
- **Una aserción tocada, y es la decisión**: en `huella.ts` (B2), `CX_SALV_NOT_FOUND_2` estaba entre los vecinos que no
  entran. Con HUELLA-1 = 1a entra por su forma de excepción de SAP (no por la lista), y la prueba lo dice ahora en una
  aserción propia. El resto de `huella.ts`, `mesa-adjuntos.ts`, `correo.ts` y `ocr.ts`, sin tocar.
- **La matriz da lo mismo** para los casos sintéticos: el triage del correo de siempre sigue en `SS-SD-RANGO` con la pila.
- **Suites**: Soporte SAP 463/463, Oráculo 22/22 y extractor 785/785 (sin cambios en sus fuentes); typecheck de la raíz
  en verde.

**Contrapruebas** (cada sabotaje en el `dist` que importan los consumidores; cae su prueba y por el mensaje esperado;
restaurado, verde):

| # | Sabotaje | Prueba que cae | Mensaje |
|---|---|---|---|
| S1 | `esObjeto` sin `esEstandar` | `huella.ts` · lo estándar … entra en objetos por su forma | «CL_WDR_DELEGATING_VIEW» (estándar de SAP) no salió |
| S2 | `CLASE_SAP` admite `Z`/`Y` delante | la misma | «ZCL_SD_PEDIDOS_WD» (del cliente) entró en la huella |
| S3 | `SAPL` admite `Z`/`Y` detrás | la misma | «SAPLZSD_PEDIDOS» (del cliente) entró en la huella |
| S4 | `TX_CON_NOMBRE` admite el `1` de lo generado | `huella.ts` · una clase con espacio de nombres… | una clase o un nombre generado salía como transacción |
| S4b | el mismo | `ocr.ts` · de una pila leída por OCR… | lo generado … se contaban como transacciones sin confirmar |
| S5 | `CLASE_CON_NOMBRE` deja de reconocer `/X/CL_…` | `huella.ts` · una clase con espacio de nombres… | la clase con espacio de nombres va a objetos |
| S6 | `rangoDeObjeto` siempre 0 (solo frecuencia) | `huella.ts` · el orden por rango… | el error de ABAP y el nombre Z … quedaban fuera del tope |
| S7 | `categoriza` sin `sinEstandar` | `categoriza.ts` · lo estándar de SAP no elige… | CL_WDR_RUNTIME_ERROR salía como el mensaje de BASIS |
| S7b | el mismo | `correo.ts` · lo estándar de una pila entra en la huella y no mueve el triage… | lo estándar cambió la transacción, el mensaje, el módulo o la regla del triage |

### Fase 3: re-medir `psm` 4, 6 y 11 y elegir el perfil 2 ✓ — **no hay perfil 2**

Los 15 perfiles por el motor (`tesseract.py`, sin `bwrap`), con la huella de la fase 2, sobre los dos corpus:
`evidencia/capturas.ts --perfiles …` en el commit 1ced6d7 (generador de 4540912, sin cambios; lo esperado es la huella
del texto visible de cada captura). Cuatro procesos a la vez, cada uno en un núcleo (`taskset -c 0` a `3`), así que los
segundos sirven para comparar perfiles, no son los del motor (esos, abajo). «Inventados» son los códigos que salen y no
estaban en la captura, de todas las clases; «Sin confirmar», las transacciones que el catálogo no confirmó. La columna de
la captura real es el contraste de la fase 1 (palabras de la pila, por el motor).

**Corpus 2** (28 ventanas de SAP GUI):

| Perfil | Transacciones | Mensajes | Errores de ABAP | Nombres Z/Y | Estándar | Todos | Sin confirmar | Inventados | s/imagen (media · máx) | Píxeles al motor | Captura real (palabras) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 2x-psm4 | 95 % (71/75) | 94 % (17/18) | 100 % (47/47) | 67 % (40/60) | 82 % (171/209) | 85 % (346/409) | 17 | 55 | 6.45 · 13.44 | 8.3 MP | 80/107 (75 %) |
| 2x-psm6 | 96 % (72/75) | 94 % (17/18) | 100 % (47/47) | 63 % (38/60) | 74 % (154/209) | 80 % (328/409) | 10 | 51 | 6.66 · 14.34 | 8.3 MP | 78/107 (73 %) |
| 2x-psm11 | 97 % (73/75) | 89 % (16/18) | 100 % (47/47) | 73 % (44/60) | 83 % (174/209) | 87 % (354/409) | 62 | 77 | 7.39 · 14.04 | 8.3 MP | 80/107 (75 %) |
| 2x-otsu-psm4 | 95 % (71/75) | 94 % (17/18) | 100 % (47/47) | 67 % (40/60) | 84 % (176/209) | 86 % (351/409) | 21 | 50 | 5.07 · 7.59 | 8.3 MP | 65/107 (61 %) |
| 2x-otsu-psm6 | 95 % (71/75) | 94 % (17/18) | 100 % (47/47) | 62 % (37/60) | 74 % (155/209) | 80 % (327/409) | 20 | 59 | 5.07 · 8.20 | 8.3 MP | 69/107 (64 %) |
| 2x-otsu-psm11 | 96 % (72/75) | 89 % (16/18) | 100 % (47/47) | 67 % (40/60) | 82 % (171/209) | 85 % (346/409) | 74 | 88 | 6.17 · 13.26 | 8.3 MP | 76/107 (71 %) |
| 3x-psm4 | 95 % (71/75) | 78 % (14/18) | 100 % (47/47) | 60 % (36/60) | 76 % (158/209) | 80 % (326/409) | 26 | 53 | 7.24 · 15.09 | 18.7 MP | 61/107 (57 %) |
| 3x-psm6 | 95 % (71/75) | 72 % (13/18) | 100 % (47/47) | 58 % (35/60) | 79 % (166/209) | 81 % (332/409) | 24 | 60 | 7.17 · 13.00 | 18.7 MP | 74/107 (69 %) |
| 3x-psm11 | 95 % (71/75) | 83 % (15/18) | 100 % (47/47) | 62 % (37/60) | 81 % (169/209) | 83 % (339/409) | 55 | 80 | 9.56 · 17.93 | 18.7 MP | 80/107 (75 %) |
| **3x-otsu-psm4** (perfil 1) | 95 % (71/75) | 78 % (14/18) | 100 % (47/47) | 58 % (35/60) | 79 % (165/209) | 81 % (332/409) | 23 | 47 | 6.00 · 9.65 | 18.7 MP | 65/107 (61 %) |
| 3x-otsu-psm6 | 93 % (70/75) | 83 % (15/18) | 98 % (46/47) | 63 % (38/60) | 80 % (168/209) | 82 % (337/409) | 25 | 54 | 5.61 · 9.17 | 18.7 MP | 87/107 (81 %) |
| 3x-otsu-psm11 | 96 % (72/75) | 78 % (14/18) | 100 % (47/47) | 67 % (40/60) | 77 % (161/209) | 82 % (334/409) | 63 | 90 | 8.14 · 16.70 | 18.7 MP | 90/107 (84 %) |
| 3x-otsu-psm4-eng+spa | 97 % (73/75) | 83 % (15/18) | 100 % (47/47) | 63 % (38/60) | 78 % (164/209) | 82 % (337/409) | 15 | 40 | 9.60 · 16.93 | 18.7 MP | 62/107 (58 %) |
| 3x-otsu-psm6-eng+spa | 99 % (74/75) | 89 % (16/18) | 100 % (47/47) | 58 % (35/60) | 78 % (164/209) | 82 % (336/409) | 8 | 54 | 9.10 · 15.15 | 18.7 MP | 82/107 (77 %) |
| 3x-otsu-psm11-eng+spa | 99 % (74/75) | 78 % (14/18) | 98 % (46/47) | 70 % (42/60) | 78 % (163/209) | 83 % (339/409) | 45 | 91 | 13.29 · 27.11 | 18.7 MP | 93/107 (87 %) |

**Corpus 1** (33 capturas de texto a pantalla completa, PRP-017):

| Perfil | Transacciones | Mensajes | Errores de ABAP | Nombres Z/Y | Estándar | Todos | Sin confirmar | Inventados | s/imagen (media · máx) | Píxeles al motor |
|---|---|---|---|---|---|---|---|---|---|---|
| 2x-psm4 | 89 % (101/114) | 73 % (24/33) | 74 % (43/58) | 73 % (24/33) | 0 % (0/8) | 78 % (192/246) | 1 | 47 | 5.92 · 9.39 | 8.3 MP |
| 2x-psm6 | 78 % (89/114) | 79 % (26/33) | 78 % (45/58) | 67 % (22/33) | 0 % (0/8) | 74 % (182/246) | 2 | 42 | 5.71 · 9.32 | 8.3 MP |
| 2x-psm11 | 78 % (89/114) | 67 % (22/33) | 78 % (45/58) | 79 % (26/33) | 0 % (0/8) | 74 % (182/246) | 3 | 44 | 5.83 · 9.68 | 8.3 MP |
| 2x-otsu-psm4 | 80 % (91/114) | 64 % (21/33) | 64 % (37/58) | 76 % (25/33) | 0 % (0/8) | 71 % (174/246) | 2 | 29 | 4.29 · 5.17 | 8.3 MP |
| 2x-otsu-psm6 | 65 % (74/114) | 73 % (24/33) | 66 % (38/58) | 79 % (26/33) | 0 % (0/8) | 66 % (162/246) | 4 | 31 | 4.07 · 5.04 | 8.3 MP |
| 2x-otsu-psm11 | 68 % (78/114) | 55 % (18/33) | 64 % (37/58) | 73 % (24/33) | 0 % (0/8) | 64 % (157/246) | 1 | 28 | 4.18 · 5.41 | 8.3 MP |
| 3x-psm4 | 89 % (102/114) | 76 % (25/33) | 69 % (40/58) | 73 % (24/33) | 0 % (0/8) | 78 % (191/246) | 4 | 44 | 6.82 · 10.48 | 18.7 MP |
| 3x-psm6 | 74 % (84/114) | 85 % (28/33) | 71 % (41/58) | 64 % (21/33) | 0 % (0/8) | 71 % (174/246) | 2 | 45 | 6.45 · 10.44 | 18.7 MP |
| 3x-psm11 | 82 % (94/114) | 82 % (27/33) | 72 % (42/58) | 73 % (24/33) | 0 % (0/8) | 76 % (187/246) | 3 | 47 | 6.59 · 10.47 | 18.7 MP |
| **3x-otsu-psm4** (perfil 1) | 88 % (100/114) | 73 % (24/33) | 67 % (39/58) | 70 % (23/33) | 0 % (0/8) | 76 % (186/246) | 4 | 32 | 4.91 · 5.88 | 18.7 MP |
| 3x-otsu-psm6 | 73 % (83/114) | 82 % (27/33) | 67 % (39/58) | 67 % (22/33) | 0 % (0/8) | 70 % (171/246) | 7 | 30 | 4.63 · 5.66 | 18.7 MP |
| 3x-otsu-psm11 | 80 % (91/114) | 73 % (24/33) | 72 % (42/58) | 67 % (22/33) | 0 % (0/8) | 73 % (179/246) | 3 | 33 | 5.19 · 6.50 | 18.7 MP |
| 3x-otsu-psm4-eng+spa | 89 % (102/114) | 79 % (26/33) | 69 % (40/58) | 73 % (24/33) | 0 % (0/8) | 78 % (192/246) | 1 | 30 | 6.94 · 8.38 | 18.7 MP |
| 3x-otsu-psm6-eng+spa | 78 % (89/114) | 82 % (27/33) | 64 % (37/58) | 70 % (23/33) | 0 % (0/8) | 72 % (176/246) | 2 | 28 | 6.64 · 8.60 | 18.7 MP |
| 3x-otsu-psm11-eng+spa | 80 % (91/114) | 70 % (23/33) | 72 % (42/58) | 73 % (24/33) | 0 % (0/8) | 73 % (180/246) | 1 | 32 | 6.77 · 8.60 | 18.7 MP |

**La regla, tal como estaba escrita antes de medir** (tasa e inventados de todas las clases, lo estándar incluido, en el
corpus 2):

1. El que más códigos saca es `2x-psm11` (86,6 %, 354 de 409). A 3 puntos o menos: `2x-otsu-psm4` (85,8 %), `2x-psm4`
   (84,6 %) y `2x-otsu-psm11` (84,6 %). Los cuatro son a 2x.
2. (Se aplica sobre los que quedan tras el paso 3.)
3. Se descartan los cuatro: en la captura real leen el 75, el 61, el 75 y el 71 % de las palabras de la pila, debajo del
   80 %; `2x-otsu-psm11` además baja 11,8 puntos en el corpus 1 respecto del perfil 1 (63,8 contra 75,6 %).

**No queda ninguno: no hay perfil 2.** No se fuerza ni se busca fuera del grupo (la lectura de la regla quedó escrita en
la fase 1). Los tres que pasan el piso en la captura real (`3x-otsu-psm6`, 81 %; `3x-otsu-psm11`, 84 %;
`3x-otsu-psm11-eng+spa`, 87 %) sacan en el corpus 2 el 82,4, el 81,7 y el 82,9 % de los códigos, a 4,2, 4,9 y 3,7 puntos
del mejor, y en el corpus 1 el 69,5, el 72,8 y el 73,2 % (el perfil 1, 75,6 %). Sigue el **perfil 1**.

**La huella de la captura real, contada en la revisión** (2026-11-16, por el motor y la huella de la fase 2, solo
conteos): de sus 14 códigos, todos estándar, el perfil 1 saca 13, con 4 mal leídos y 1 transacción sin confirmar;
`3x-otsu-psm6`, 14 con 3 mal leídos; `3x-otsu-psm11`, 13 con 5. Las palabras, como arriba: 65, 87 y 90 de 107.

**Lo que dice la tabla, además**:
- El corpus 2 y la captura real no eligen igual: lo que más códigos saca del corpus (los perfiles a 2x) es lo que peor lee
  la pila real, y lo que mejor la lee (`psm 6` y `psm 11` a 3x, binarizados) queda en el montón del corpus. El corpus
  ordena `psm 4`, `6` y `11` como la real a 3x (fase 1), pero entre escalas no se parece.
- Lo estándar mal leído sale (no hay catálogo contra el cual confirmarlo): `CL_WOR_…` por `CL_WDR_…`, `SAPMV4SA` por
  `SAPMV45A`, `SAPMFO5A` por `SAPMF05A`. Con el perfil 1 es la mitad de lo inventado en el corpus 1 (16 de 32; los otros
  16 son los del PRP-017, sin lo estándar) y casi tres cuartos en el 2 (34 de 47). `SAPMF05A` no lo lee bien ningún
  perfil (0 de 8).
- El sufijo del include, partido por el OCR del relleno de «=» (`====== CM003`), vuelve a salir como mensaje (`CM 003`,
  `CMO 002`) en algunos perfiles (con el perfil 1, uno en las 28 capturas): b10527a lo quita del texto, no de lo que
  separa el OCR. Queda abierto (ver «Lo que queda abierto»).
- Errores de ABAP: el 100 % en el corpus 2 con casi todos los perfiles (la cabecera los trae en letra de texto).

**Tiempo y presupuesto, con el perfil que sigue** (motor sin `bwrap`, `taskset -c 0-3`, tres corridas): la ventana de
referencia de 930 × 660, 1,22 s; una full HD, 1,61 s; una ventana 4K (3840 × 2160, 74,6 MP a 3x) al 200 %, 3,81 s, y
al 100 %, 3,30 s; la captura real, 1,1 a 1,2 s. Por el camino entero (fase 4), 1,50 s de media y 2,21 s como máximo por
correo. 6 imágenes por el tope de 15 s son 90 s más el arranque, debajo de los 120 s del Oráculo, y el peor medido (4K)
queda en un cuarto del tope: `MS_POR_IMAGEN`, `IMAGENES_POR_CORREO` y el tope de píxeles no se mueven.

### Fase 4: el perfil en `ss-triage` ✓ — sin perfil 2, sin cambio de perfil

- `PERFIL_PANTALLA` y `VERSION_DEL_PERFIL` no cambian (el id sigue en `pantalla-1`). `src/motor-pantalla.ts` dice por qué,
  con la tabla de la fase 3.
- **Protección nueva**: `pruebas/ocr.ts` ata cada versión del perfil a sus valores (`PUBLICADOS`): cambiar uno sin subir
  `VERSION_DEL_PERFIL`, o subirla sin registrar el perfil, tumba «el perfil vigente es el publicado con su versión…».
- **El camino entero** (`evidencia/capturas.ts --camino`, `ss-triage --correo` con solo `PATH` y las tres variables,
  dentro de `bwrap`, `taskset -c 0-3`) sobre los dos corpus, con la huella nueva:

  | Corpus | Todos | Estándar | Inventados | Sin confirmar | s/correo (media · máx) | Sembrado en la salida | Restos en la carpeta | Fallos |
  |---|---|---|---|---|---|---|---|---|
  | 2 (28 ventanas) | 81 % (332/409) | 79 % (165/209) | 47 | 23 | 1,50 · 2,21 | nada (17 datos, las dos mitades de la instrucción y la instrucción entera) | nada | 0 |
  | 1 (33 capturas) | 76 % (186/246) | 0 % (0/8) | 32 | 4 | 1,51 · 1,65 | nada (17 datos y la instrucción) | nada | 0 |

  Da lo mismo que la medición por el motor sin `bwrap`: el aislamiento no cambia lo que se lee.
- Pruebas del Oráculo sin tocar: 22/22. Extractor sin cambios: 785/785.

**Contrapruebas de la fase 4**:

| # | Sabotaje | Prueba que cae | Mensaje |
|---|---|---|---|
| S9 | `PERFIL_PANTALLA` con `psm: '6'` sin subir la versión (en el `dist`) | `ocr.ts` · el perfil vigente es el publicado con su versión… | PERFIL_PANTALLA no es el perfil 1 publicado |
| S9b | `VERSION_DEL_PERFIL = 2` sin registrar el perfil | la misma | PERFIL_PANTALLA no es el perfil 2 publicado |

### Fase 5: las revisiones de las AISIA y la documentación ✓ (falta la firma del laboratorio)

- **Las dos propuestas, fuera del registro** (nada dentro de `.claude/gobernanza/` cambió):
  - `docs/goals/soporte-sap-AISIA-revision-18-pantallas.md`: la AISIA de Soporte SAP entera con la revisión 18 en su
    sitio. La cabecera (lo estándar por forma, HUELLA-1 = 1a y 2 = 2b, las clases con espacio de nombres, lo generado, el
    orden por rango, que lo estándar no elige el triage, y el perfil re-medido sin perfil 2, con sus cifras); en la §4,
    «Dato personal» (la pila de una captura por el camino entero), «Solución equivocada» (lo estándar en el triage y el
    perfil re-medido, con sus brechas) y la mesa alojada (lo estándar en la huella de un adjunto y la brecha por forma:
    `CL_JUAN_PEREZ`, `CL_V_<vista>_CTR` y `/ACME/CL_…`); y en la §5, «El dato del cliente en un proveedor de modelo» y
    «Lo que escribe el experto, en un tercero».
  - `docs/goals/oraculo-empresarial-AISIA-v4-propuesta.md`: la v4 del Oráculo. La cabecera, la §2 («Un dump que pasa por
    vacío» y «Un código mal leído…», con las cifras nuevas), la §2 bis (un nombre elegido por quien escribe, también con
    forma de clase de SAP), la §3, la §4 (la lista de lo que entra y las contrapruebas) y la §5 (tres brechas nuevas).
  - Cada afirmación se releyó contra el código. Dos se corrigieron al releer: «el espacio de nombres de SAP» no era
    exacto para las clases con espacio de nombres (la forma no distingue `/IWBEP/` de un `/ACME/` del cliente, que de un
    texto ya salía como transacción y de una captura no salía), y «la pila de Web Dynpro» de la captura real no está
    medida (lo está la pila inventada): se dice así.
- **La matriz** (`firmas/matriz.ts`): diez filas nuevas, ocho probadas y dos brechas, y la fila `aisia-ocr-mal-leido` se
  amplía con lo estándar mal leído y sus cifras. `c3-ocr-versiones` no cambia: el id sigue en `pantalla-1`.
  `node tools/soporte-sap/evidencia/firmas.ts --filas …`: **8/8 probadas, verdes sin sabotaje y rojas con él**.

  | Fila | Estado | Sabotaje (en el `dist`) |
  |---|---|---|
  | `aisia-pila-estandar-por-forma` | probado | `esObjeto` sin `esEstandar` |
  | `aisia-pila-zcl-no-entra` | probado | `CLASE_SAP` con `[ZY]?` delante |
  | `aisia-pila-saplz-no-entra` | probado | `SAPL` sin `(?![ZY])` |
  | `aisia-pila-generado-fuera` | probado | `TX_CON_NOMBRE` sin `(?!1)` |
  | `aisia-pila-clase-con-nombre` | probado | `CLASE_CON_NOMBRE` que no reconoce `CL_`/`CX_`/`IF_` |
  | `aisia-pila-orden-por-rango` | probado | `rangoDeObjeto` siempre 0 |
  | `aisia-pila-no-elige-el-triage` | probado | `categoriza` sin `sinEstandar` |
  | `c3-ocr-perfil-pineado` | probado | `PERFIL_PANTALLA` con `psm: '6'` sin subir la versión |
  | `aisia-pila-brecha-por-forma` | brecha | — (`CL_JUAN_PEREZ`, `CL_V_<vista>_CTR`, `/ACME/CL_…`) |
  | `aisia-ocr-perfil-re-medido` | brecha | — (n = 1 y solo conteos) |
- **Los README**: Soporte SAP (qué hace la pila en la huella, con la revisión 18 «sin firmar»; qué no hace, con las cifras
  de los dos corpus y de la captura real; dónde está el corpus 2) y Oráculo (las cifras, y «Estado de la v4: propuesta,
  sin firmar»: hasta su firma, `atender` no corre sobre los correos reales). El Oráculo no cambia de versión: no cambia
  su código. `npm run revisa:readmes`: 40/40 conformes.
- **El resto**: la memoria del Oráculo y su línea del índice (`revisa:memoria` en orden), el inventario
  (`inventario:vista`), y los guiones de firma no interactivos `~/firma-aisia-soporte-18.sh` y
  `~/firma-aisia-oraculo-v4.sh` (modelo: los de la revisión 17 y la v3; `FIRMA_REPO` por defecto en este worktree;
  comprueban que la firmada es la revisión 17 / la v3, que la propuesta lleva la firma de la 17 y que el README dice «sin
  firmar»; hacen `git mv` a `.claude/gobernanza/`, ponen al día los README y no hacen commit; una segunda corrida se
  rechaza). Su simulacro va en la fase 7.
- `npm run verify:gobernanza`: 172/172.

### Fase 6: el correo real ✓ (2026-11-16, tras las firmas y el merge del #318)

`atender DUMP --rehacer` en la copia de prueba del Oráculo (1.4.0, al día con `main` en 4f8025f), con el `ss-triage` de
`main`, las tres variables del motor y `bwrap`. Solo cifras del resumen enmascarado; el agente no abrió el reporte (C1
reducido).

| | Fase 7 del PRP-017 | Fase 6 del PRP-018 |
|---|---|---|
| Imágenes leídas | 3 de 3 | 3 de 3, con `tesseract-5.5.0-eng-pantalla-1` |
| Sin leer | 0 | 0 |
| Transacciones sin confirmar | 7 | 2 |
| Sistemas | S/4HANA y ECC | S/4HANA y ECC |
| Módulo, transacción, mensaje | ninguno | ninguno |
| Caso | sin caso | **sin caso** |
| Tiempo | 13 s | 13,3 s |
| Fallidos | 0 | 0 |

**Sigue «sin caso», y es lo que se decidió**: la pila de la captura real es toda estándar (14 de 14 códigos, contados en
la revisión), y lo estándar entra en la huella como objeto pero no elige la transacción, el mensaje ni el módulo del
triage. La matriz es la sintética: no tiene una regla para esa pila. Qué objetos llevó el reporte no se mide aquí (el
agente no lo abre); en el contraste por conteos, el perfil 1 saca 13 de esos 14 códigos.

La captura real y su transcripción se borraron del scratchpad al cerrar (OCR-4).

### Fase 7: validación final

- **Simulacro de las firmas** en un clon de esta rama en el scratchpad (e398f9e, y otra vez en 4eae05b tras precisar dos
  frases de las propuestas), con `FIRMA_REPO`: la primera corrida
  firma las dos (revisión 18 y v4), deja seis archivos en el índice (las dos AISIA, las dos propuestas borradas por el
  `git mv` y los dos README) y ningún commit; la segunda corrida rechaza las dos («ya está firmada o cambió»). Lo
  firmado queda sin el bloque de la propuesta, con la línea de la revisión 18 al pie (Soporte SAP) y «firmada» en la
  cabecera y la firma al pie (Oráculo); los README dicen «firmada» y que `atender` vuelve a correr sobre correos reales.
  Sobre lo firmado: `pruebas/firmas.ts` 6/6 contra la AISIA firmada y `verify:gobernanza` 172/172.
- **Suites**: Soporte SAP 463/463 (fase 2) y, con la prueba del perfil, `ocr.ts` 8/8; Oráculo 22/22; extractor 785/785.
- **Contrapruebas**: once sabotajes (S1 a S7, S4b, S7b, S9 y S9b), cada uno tumba su prueba por el mensaje esperado y,
  restaurado, vuelve a verde; las ocho filas probadas de la matriz, verdes sin sabotaje y rojas con él.
- **Playwright no se corrió**: la mesa no cambia de pantalla (su componente pinta los objetos que lleguen), y
  `src/features/soporte-sap/pruebas/recorrido.mjs` recorre el laboratorio, no los adjuntos de la mesa. Lo que muestra un
  adjunto con una pila lo prueba `huella.ts` por el camino de la mesa (su lector y su servidor).
- `npm run validate`, después del último commit y con el árbol limpio: su cifra va en el informe al laboratorio.

### Lo que queda abierto

- ~~La firma de las dos propuestas~~: **firmadas por el laboratorio el 2026-11-16** (`~/firma-aisia-soporte-18.sh` y
  `~/firma-aisia-oraculo-v4.sh`).
- ~~La fase 6~~: corrida el 2026-11-16 (ver «Fase 6»), y la captura real y su transcripción, borradas del scratchpad
  (OCR-4).
- **Sin perfil 2.** El corpus y la captura real no eligen igual entre escalas: lo que más códigos saca del corpus (a 2x)
  es lo que peor lee la pila real, y lo que mejor la lee (`psm 6` y `psm 11` a 3x) queda a 4-5 puntos del mejor del
  corpus y baja en el corpus 1. Otra regla, otro corpus o más capturas reales (que no se piden por el chat: OCR-4) son una
  decisión del laboratorio, en otro PRP.
- **Lo estándar mal leído** es la mitad de lo que inventa el perfil 1 en el corpus 1 y casi tres cuartos en el 2: no hay
  catálogo contra el cual confirmarlo. Brecha declarada en la AISIA.
- **El sufijo del include partido por el OCR** (`====== CM003`) vuelve a dar mensajes falsos (`CM 003`), uno en 28
  capturas con el perfil 1 y más con `psm 11`: b10527a lo arregla en el texto, no en lo que separa el OCR. No se tocó (la
  huella es la medida de la fase 3).
- El texto de la mesa «No encontré nada técnico (transacciones, mensajes u objetos Z)» se queda corto desde B2 y ahora
  con lo estándar: es copia de pantalla, no se tocó.
- `docs/goals/soporte-sap-firmas-matriz.md` (la vista de la matriz) no se regeneró, como en las revisiones 15 a 17: las
  filas nuevas se demostraron con `--filas`.
- La base de esta rama (b10527a, los sufijos de include) ya está en `main` (#317, 376c3ad).

## 🧠 Aprendizajes (Self-Annealing / Neural Network)

> Esta sección CRECE con cada error encontrado durante la implementación.

### 2026-11-16: el corpus con la rejilla casi invisible ordenaba los perfiles al revés que la real
- **Error**: la primera versión del corpus 2 dibujaba la tabla con la rejilla de Belize (casi invisible). En su captura de
  referencia, `psm 4` leía más que `psm 6` y `psm 11`: lo contrario de la captura real.
- **Fix**: la rejilla marcada (la de Signature o Blue Crystal, que sobrevive al binarizado) como factor del corpus, la mitad
  de las capturas. Con ella, `psm 4` cae (busca columnas de texto y la rejilla las corta) y `psm 6` aguanta.
- **Aplicar en**: todo corpus sintético de pantallas: dibujar lo que no es texto (rejillas, rayas, bordes) también; el OCR
  cambia más por eso que por la letra.

---

## Gotchas

**El corpus y la medición**
- [ ] **El corpus del PRP-017 no se contrastó con nada real**, y eligió el perfil al revés (`psm 4` contra `psm 6` y
      `psm 11`). Sin el contraste de la fase 1, el corpus 2 puede repetirlo.
- [ ] **El diagnóstico de palabras no es la huella**: cuenta palabras, con su propio preprocesado. Sirve para ordenar
      perfiles y saber si el corpus se parece, no para dar la tasa de códigos. Esa sale del motor (fase 3).
- [ ] **La real es una ventana de 928 × 661, no full HD.** A 3x son 5,5 MP. Las tasas por tamaño de ventana importan más
      que por tamaño de letra.
- [ ] **`psm 11` lee disperso**: puede separar lo que la huella necesita junto (el mensaje `XX 123`, el guion bajo partido,
      la clase y el sufijo de su include) y juntar lo que no (un número de «Línea» con «FORM»). Se miden los inventados por
      clase, no solo los aciertos.
- [ ] **`sharp` no dibuja ClearType.** El subpíxel de Windows no se emula: la diferencia se declara.

**La huella**
- [ ] **Una pila llena el tope de 20 de `objetos`** con clases del marco. Sin el orden por rango, el error de ABAP o el nombre
      Z dejan de salir.
- [ ] **`NAMESPACE` cuenta como transacción todo `/X/Y`**, también clases (`/IWBEP/CL_…`) y nombres generados
      (`/1BCWDY/…`). De una imagen, eso infla «sin confirmar».
- [ ] **`transaccionDe` toma el primer `Z[A-Z0-9_]{2,19}` del documento** como transacción. Con HUELLA-2a, un `ZCL_…` en
      `objetos` pasa a ser la transacción del triage.
- [ ] **`enmascaraDelCliente` reconoce lo del cliente por `^[ZY]`**: `SAPLZ…` no lo cumple. Con 2a hay que ampliarlo; con
      2b, no.
- [ ] **`mensajeDe` caza `[A-Z]+_[A-Z_]{6,}_ERROR` como mensaje de BASIS.** Una clase estándar que termine en `_ERROR`
      cambiaría el mensaje del triage.
- [ ] **La huella es una sola copia**: ampliarla para el correo la amplía en la mesa alojada (contenedor y R2). La prueba
      `aisia-huella-una-copia` lo vigila.
- [ ] **Los nombres de clase tienen como mucho 30 caracteres y los de programa 40.** La forma nueva respeta esas
      longitudes, no la de 42 del bucle.

**El perfil y el contrato**
- [ ] **Cambiar un valor del perfil sube `VERSION_DEL_PERFIL`** (va en el id pineado). `pantalla-1` en las pruebas del
      Oráculo es dato de validación: no se «actualiza».
- [ ] **El sabotaje de lo que los consumidores importan ya construido va en su `dist`** (Aprendizajes del PRP-016).
- [ ] **La rama de base (b10527a) no está en `main`**: el PR de este PRP la lleva, o se mergea antes.

## Anti-Patrones

- NO elegir el perfil con la captura real: contrasta, no calibra (n = 1).
- NO mover la regla de elección después de ver la tabla.
- NO versionar la captura real, su transcripción ni el texto que lee el OCR: ni en un commit, ni en la memoria, ni en este
  PRP. Aquí solo van conteos.
- NO abrir `reportes/` ni correr `reporte <id>` desde el agente (C1 reducido).
- NO meter lo estándar en una clase nueva de la huella si `objetos` basta: cambiaría el informe, el reporte y la mesa.
- NO admitir lo estándar como prefijo suelto (`CL` sin guion bajo, `SAP` sin `L`/`M`), ni lo del cliente sin HUELLA-2a.
- NO añadir una clave al perfil (como el recorte por posición) sin decirlo y sin decidirlo aparte.
- NO tocar el correo real con el perfil 2 o la huella nueva antes de las firmas de la fase 5.
- NO crear patrones nuevos si los existentes funcionan (`evidencia/`, `genera.mjs`, `motorPorProceso`, la matriz).
- NO ignorar errores de TypeScript ni usar `any`; el `typecheck` que vale es el de la raíz (Aprendizajes del PRP-017).
- NO hardcodear el perfil, los topes ni su id: constantes con nombre, que salen de la fase 3.

---

*PRP aprobado el 2026-11-16; en ejecución (ver «Ejecución»).*
