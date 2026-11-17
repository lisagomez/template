# AISIA — Soporte SAP (v3)

> **PROPUESTA de la revisión 18, sin firmar** (PRP-018, 2026-11-16). Es la AISIA firmada entera con la revisión 18
> metida en su sitio: la cabecera, la §4 y la §5. Al firmarla, el guion de firma la pone en
> `.claude/gobernanza/AISIA-soporte-sap.md` con la línea de firma al pie y borra esta propuesta. Hasta entonces, la
> firmada sigue siendo la que rige, y la huella de la pila solo corre con correos, capturas y adjuntos sintéticos (ni
> `atender` sobre correos reales ni la mesa alojada desplegada con ella). Va con la v4 de la AISIA del Oráculo
> (`docs/goals/oraculo-empresarial-AISIA-v4-propuesta.md`).

> Fecha: 2026-10-09 · Estado: **firmada** por lisagomez el 2026-10-10 · Revisión: al
> conectar un LLM real, al exponer la sala o el canal N1–N2, al cablear la aplicación de una
> solución en un SAP real, al salir del laboratorio o tras un incidente.
>
> **v3** (PRP-010): la v2 prometía controles que el código no tenía. Dos revisiones contra el código
> (05/10 y 07/10) encontraron 32 hallazgos, y el PRP-010 los cerró en código o los dice aquí. Una tercera
> revisión, contra el borrador de esta v3 (09/10), encontró 18 más, nueve sobre infirmables; también están
> cerrados en código o dichos aquí. **Cada
> afirmación de §4 y §5 tiene su fila** en la matriz
> ([`soporte-sap-firmas-matriz.md`](../../docs/goals/soporte-sap-firmas-matriz.md)). Cada fila queda en uno de tres
> estados: **probado**, si una prueba pasa sin su sabotaje y cae con él; **brecha**, si está abierta
> y declarada; o **depende**, si espera una decisión del laboratorio. Plantilla:
> `.claude/gobernanza/plantillas/aisia.md`. Su hermano, el modelo de amenazas (C3 v4), está en
> `.claude/PRPs/PRP-008-soporte-sap.md`.
>
> **Revisión 1** (2026-10-10, PRP-011): el laboratorio decidió **D1 «con consentimiento»**, y la base, la app y el
> contrato ya lo cumplen. La fila de D1 pasa de «depende» a «probado». Cambian la §3, la §4 «Conocimiento cruzado» y
> la §5. Va firmada al pie, junto a la firma de la v3.
>
> **Revisión 2** (2026-10-10): el laboratorio decidió **D3 «mixto»**. Hasta GATE 3, la consultora opera su N2 (la
> atención y el SLA con su cliente) y el laboratorio opera solo el N1 (sala, sandbox y núcleo), sin comprometer
> disponibilidad. Cambia la §5. Va firmada al pie.
>
> **Revisión 3** (2026-10-10): el laboratorio decidió **D6 «fuera del producto»**. El producto no se conecta a
> ningún SAP ni guarda sus credenciales. Llevar una solución al SAP del N3 lo hace una persona de la consultora o del
> N3, con su propio acceso y bajo el control de cambios del N3, y la pantalla y el contrato (§13) lo dicen. Cambian
> la §4 «Solución equivocada» y «Fatiga del aprobador», y la §5. Va firmada al pie.
>
> **Revisión 4** (2026-10-10): el laboratorio decidió **D7 «externo solo anonimizado»**. Lo crudo (ticket, chat,
> documentos y adjuntos) nunca va a un proveedor externo de modelos, tampoco con pesos abiertos: solo a un modelo
> autohospedado. Lo anonimizado y lo generalizado pueden ir a uno externo con su decisión C4. Entra el daño «Dato del
> cliente en un proveedor de modelo» (§2 y §3), y cambian la §1, la §4 y la §5. Va firmada al pie.
>
> **Revisión 5** (2026-10-11, PRP-012): el laboratorio decidió **D8**. Mientras dura el contrato, los originales se
> borran N días después de la última resolución, nunca con una impugnación abierta, y la incidencia, su cadena y los
> campos revisados se quedan. Al salir, una persona registra la baja, lo del cliente se congela, se genera su export
> firmado y, tras la gracia, se borra. En los respaldos el borrado llega cuando vence el bloqueo (365 días como
> máximo, fuera del archivo legal), y una restauración nunca devuelve lo borrado. N y la gracia los decide el
> laboratorio con su asesoría legal (DP-4): sin ellos no se borra nada. Entra el daño «Dato que vive de más o que
> vuelve» (§2 y §3); cambian la §1, la §4 «Restauración» y la §5, y entra la §4 «Retención y salida». Va firmada al
> pie.
>
> **Revisión 6** (2026-10-11): el laboratorio decidió **D10**. En el modo gestionado, la base y los archivos viven en
> un proyecto de Supabase propio del producto, plan Pro con PITR, en Virginia (Estados Unidos): Supabase no tiene
> región en México. Quien exija que sus datos se queden en México va por el modo despacho, con Supabase autohospedado
> en la máquina de su consultora. Entra el daño «Dato fuera de México» (§2 y §3), y cambian la §1, la §4
> «Restauración», la §4 «Dónde viven los datos» (nueva) y la §5. Va firmada al pie.
>
> **Revisión 7** (2026-10-11): el laboratorio decidió **D12**. El servidor del modo gestionado es de AWS, en
> `us-east-1`, la misma nube y región que la base. El respaldo inmutable fuera de sitio va a Backblaze B2 US East
> (Reston, Virginia), otra empresa, cifrado antes de salir y con Object Lock en modo compliance dentro del tope de D8.
> Cambian la §1, la §4 «Dónde viven los datos», los pendientes que esperaban a D12 y la §5. Va firmada al pie.
>
> **Revisión 8** (2026-10-11): el laboratorio decidió **D13 y D14**. En el contrato N1–N2 el laboratorio solo
> compromete su respuesta a lo que la consultora le escala, de la escalada a su primera decisión en la sala; la cifra,
> hasta GATE 3. El superadministrador ve lo mínimo de hoy, la cuarentena es definitiva y nadie la revisa, y un agregado
> solo se le muestra si su grupo tiene 3 clientes o más, sin poder despejar un grupo chico restando del total. Cambian
> la §2, la §3, la §4 «Dato personal», «Lo que lee el laboratorio», «Reidentificación por grupo chico» y «SLA», y la
> §5. Va firmada al pie.
>
> **Revisión 9** (2026-10-11): **H-22 cerrado y el candado de H-20**. El lector de PDF tiene un tope de inflado por
> documento (32 MiB, sacado de la memoria de la máquina porque no hay corpus real con que medirlo): lo que lo pasa no
> se lee, no va al motor y cuenta como evidencia sin leer. Con incidencias reales, los veredictos solo pueden salir de
> `tools/conocimiento` en su versión exacta y registrada, y la matriz sintética no pasa; las reglas reales entran con
> la primera incidencia real, firmadas. Cambian la §4 «P1 sin evidencia leída» y la §5. Va firmada al pie.
>
> **Revisión 10** (2026-10-11): **la vitrina en Vercel y su sección en vivo**. Una vitrina de laboratorio, con datos
> sintéticos, vive en Vercel y solo la abre quien el laboratorio invite. Su sección en vivo pasa al laboratorio que corre
> en la máquina del laboratorio, por un túnel en el que cada petición va firmada; el laboratorio no se despliega. Entra
> un daño nuevo, «Dato real en la sección en vivo»: un invitado podría escribir ahí datos reales. Cambian la §1, la §2,
> la §3, la §4 y la §5, y el C3 gana el control «La vitrina y la sección en vivo». Va firmada al pie, con el C3.
>
> **Revisión 11** (2026-10-20): **la mesa del experto, alojada en Cloudflare**. El experto del laboratorio prueba al
> agente con SUS casos en una mesa que ya no vive en la máquina del laboratorio: el mismo laboratorio sintético corre en
> un contenedor de Cloudflare, detrás de Cloudflare Access (su correo y un PIN de un solo uso) y de un Worker que
> verifica su identidad, como la verifica también el contenedor. Lo que escribe el experto y su retroalimentación se
> guardan, filtrados, en un almacén de Cloudflare en Estados Unidos. Se despliega el laboratorio, no el producto. Entra un
> daño nuevo, «Lo que escribe el experto, en un tercero». Cambian la §1, la §2, la §3, la §4 y la §5, y el C3 gana el
> control «La mesa del experto alojada». Va firmada al pie, con el C3.
>
> **Revisión 12** (2026-10-22): **una fuente externa de candidatos en la mesa**. La mesa enseña al experto hipótesis que
> salen de sapstack (Fioriuser2021/sapstack, MIT, fijado por SHA): T-codes y punteros a SAP Notes. El experto dice si
> son ciertas, y lo que dice se guarda, filtrado, como **propuesta**, en el mismo almacén y con la misma retención; solo
> el laboratorio las ve todas, en un mapa. Ningún candidato da veredicto: una regla nace en `tools/conocimiento`, con
> fuente citable y la firma del laboratorio. sapstack no recibe nada (se lee una copia fijada), así que no entra un
> tercero que reciba datos. Entra un daño nuevo, «Una hipótesis de un tercero que se vuelve regla». Cambian la §2, la
> §3, la §4 y la §5, y el C3 gana cuatro filas en la matriz («La mesa del experto alojada») y la AISIA, cuatro. Va
> firmada al pie.
>
> **Revisión 13** (2026-10-23): **SAP BASIS desde la web, como candidatos de la mesa**. La mesa enseña al experto, junto a
> los de sapstack, hipótesis de BASIS que salen de fuentes públicas fijadas por SHA y fecha de captura: las notas de
> seguridad que SAP publica como CNA en el CVE List (número, título, CVSS, CVE, producto y versiones), marcadas como
> explotadas si CISA las tiene en KEV, y las transacciones y SAP Notes que cita la documentación de SAP publicada en
> SAP-docs (CC BY 4.0). A cada candidato de sapstack de BASIS se le enseña si una fuente que `politica-cita.mjs` admite
> lo corrobora, lo contradice o no lo encuentra. La captura la corre el laboratorio en su máquina, fuera del repo, y la
> mesa alojada solo lee el catálogo fijado: no sale a internet. SAP Help y las páginas de support.sap.com no se capturan:
> su robots.txt y los términos de SAP no lo dejan en automático. De una SAP Note solo entran el número, el título y el
> enlace, y lo demás va con palabras propias. Ninguna fuente nueva recibe datos. Entran dos daños, «Una fuente de la web
> vieja o secundaria tomada por buena» y «La redacción de SAP o sus términos, pasados por alto». Cambian la §1, la §2,
> la §3, la §4 y la §5, y la matriz gana doce filas: dos del C3 («La mesa del experto alojada») y diez de la AISIA
> (siete probadas y tres brechas). Va firmada al pie.
>
> **Revisión 14, parte 1** (2026-10-26): **la mesa dentro de la capa común y su conversación**. La mesa del experto se
> monta en la capa común de la fábrica (la misma ventana que los demás productos), con la marca y el asistente de Soporte
> SAP, y gana una ranura de conversación que resuelve SIN modelo, con el enrutador de intención de la capa: «prueba este
> caso», «¿por qué dijiste no lo sé en el paso N?» y «muéstrame lo que te enseñé». La conversación solo habla con la API
> de la mesa, con la identidad que pone el servidor: el caso que corre pasa los mismos dos filtros que el formulario y se
> guarda en el almacén de la mesa, con la misma retención, y lo que dice el experto vive en la pestaña, no en su
> navegador. No da veredictos nuevos (el veredicto sigue saliendo del motor de reglas) y no borra: borrar es del
> laboratorio. El experto no habla con ningún asistente personal del laboratorio. La mesa no lleva voz: en su contenedor
> (1 GiB) no cabe el reconocimiento local, y el del navegador cuenta como nube (C4 de la voz, firmado el 2026-10-26). No
> entra ningún tercero ni ningún daño nuevo. Cambian la §1, la §4 y la §5, y la matriz gana cinco filas de la AISIA,
> todas probadas. La parte 2, la lectura de solo conteos de la mesa hacia el cerebro personal del laboratorio, no entra
> aquí: se firma antes de encenderla, con el VPS decidido. Va firmada al pie.
>
> **Revisión 15** (2026-11-15): **los adjuntos del experto, leídos en su
> navegador**. El experto puede adjuntar a su caso hasta tres archivos (CSV, Excel .xlsx o PDF con capa de texto). El
> archivo **no se sube**: se lee en su navegador y de él solo sale una **huella técnica**, que es una lista de lo que SÍ
> entra, no un filtro de lo que parece personal: transacciones (las del catálogo de la mesa, o con una forma que ningún
> nombre tiene: cifras, `/espacio/`, `S_…`), mensajes (`M7 053`, `CFDI40102`), objetos propios con su módulo (`ZFI_…`) o
> errores de ABAP (`DBSQL_…`), y cuántas filas, columnas o páginas tiene. Ni celdas, ni encabezados, ni el nombre del
> archivo. Antes de correr el caso, el experto ve exactamente eso y puede quitarlo. El servidor no le cree a la pantalla:
> rechaza un adjunto con un campo de más o con un código sin forma técnica, y lo pasa además por el filtro de siempre.
> Al agente le llega como un documento leído (delimitado, sin decidir urgencia ni impacto, PRP-010 H-24) y la línea de
> tiempo lo dice. Los números de SAP Note no salen: el filtro trata un número de siete cifras como dato personal. No
> entra ningún tercero ni ningún daño nuevo; cambia la mitigación de «Lo que escribe el experto, en un tercero», que deja
> de decir «que no haya archivos». Cambian la §4 y la §5, el C3 cambia el control «La mesa del experto alojada», y la
> matriz gana tres filas de la AISIA (dos probadas y una brecha) y una del C3. **La conexión al SAP de un cliente no
> entra**: sigue D6. Va firmada al pie, con el C3.
>
> **Revisión 16** (2026-11-16, PRP-016): **el triage de un dump que llega por correo, en la máquina del laboratorio, y
> los errores de ABAP por su nombre**. Es la primera vez que el triage de Soporte SAP ve una incidencia real, aunque
> solo su huella y en local. El laboratorio le pone la etiqueta DUMP a un correo con un dump y corre `atender` en el
> Oráculo; el Oráculo baja ese correo a una carpeta temporal y se la pasa a `ss-triage --correo`, que lee el cuerpo y
> los adjuntos con **el mismo lector y la misma huella de la revisión 15**, ahora UNA sola copia en
> `tools/soporte-sap/src/huella.ts` y `lee-adjunto.ts`. De ese proceso solo sale la huella: transacciones, mensajes,
> objetos y errores de ABAP, ni el texto, ni el asunto, ni el remitente, ni el nombre o las celdas de un adjunto. Cada
> código se vuelve a comprobar (su forma y el anonimizador de siempre) y lo que tenga forma de dato personal se descarta
> y se cuenta. El triage corre con la huella como **documento** (PRP-010 H-24), sin texto declarado, en el sistema que
> nombra el correo (S/4HANA, ECC, o los dos si nombra los dos o ninguno), **sin prioridad** («no evaluada») y **sin los
> parámetros de la matriz** (`extraeParametros`, que sacaría sociedades, usuarios o RFC). Lo que no se lee (imagen, PDF
> escaneado, `.xls`, más de 10 MB) se dice con su tipo y su motivo; una huella vacía es «nada técnico legible», nunca
> «sin solución». El informe lleva siempre tres avisos: la matriz es la sintética (sus fuentes son notas `.invalid`),
> `ss-triage` no está medido, y D6. El Oráculo guarda un reporte por correo en la máquina del laboratorio (modo 600, 90
> días) y no le cree a `ss-triage`: valida cada campo antes de escribir. **Decisión B2**: además de los prefijos de la
> revisión 15, entran 12 errores de ABAP por su **nombre exacto** (`TIME_OUT`, `UNCAUGHT_EXCEPTION`,
> `DBIF_RSQL_SQL_ERROR`…), en la mesa y en el correo; nunca como prefijo. **No entra en el producto**: nada llega a la
> app, a la base, a la sala ni al sandbox, ni se siembra una regla o se toca la matriz con lo que digan los reportes
> (H-20). No entra ningún tercero ni ningún daño nuevo; cambian la §4 (Dato personal, Prioridad, Solución equivocada,
> P1 sin evidencia leída, Proveedor de modelo) y la §5, y la matriz gana ocho filas de la AISIA (siete probadas y una
> brecha). Cada mitigación cita su prueba en `tools/soporte-sap/pruebas/huella.ts`,
> `correo.ts` y `mesa-adjuntos.ts`, y en `tools/oraculo-empresarial/pruebas/prueba-acciones.ts`; las contrapruebas,
> 43 sabotajes que tumban cada uno su prueba (35 del filtro, el triage y `atender`, y 8 de C1 reducido), están en el
> PRP-016. Va firmada al pie.
>
> *C1 reducido y D7.* El PRP-016 aprobó **C1** (el agente lee el resumen y los reportes). La huella no lleva datos
> personales por construcción (es una lista cerrada de formas de código, comprobada dos veces), pero sí los **nombres
> de los desarrollos del cliente**, y uno puede llevar el de una persona (`ZFI_JUAN_PEREZ` pasa los dos filtros). Con C1
> llegarían al proveedor del modelo, y D7 deja ir a uno externo «lo anonimizado o generalizado» solo con su decisión C4,
> **que exige el anonimizador medido (D9) y un contrato sin conservación ni entrenamiento**; ninguna de las dos se
> cumple hoy, y el secreto del N3 y el dato de sus empleados están en la §5 entre los riesgos que ninguna firma
> autoriza. Por eso esta revisión no firma C1: firma **C1 reducido**. Del correo de un cliente, el agente solo ve el
> resumen de `atender`, donde una transacción o un mensaje del cliente va enmascarado (`ZSD01` → `Z…`, `YMM 042` →
> `Y… 042`, `/ACME/CARGA` → `/…/…`) y lo estándar va entero: el error de ABAP de la lista cerrada, el módulo, la
> transacción estándar, el sistema y el caso sintético. Eso no lleva texto del cliente y sigue el routing, como dice
> D7. El reporte entero, con los nombres, lo lee el laboratorio con `reporte <id>` en una terminal propia: con la salida
> redirigida, que es como lo corre un agente, no se muestra *(`prueba-acciones.ts`: «C1 reducido: el resumen de
> atender enmascara…», ocho sabotajes)*. *Brecha*: un agente que abre el archivo de un reporte, o que finge una
> terminal, ve los nombres; lo frena una regla (el agente no abre `reportes/`), no el código.
>
> **Revisión 17** (2026-11-16, PRP-017): **las capturas de un dump que llega por correo, leídas con OCR en la máquina
> del laboratorio**. La primera corrida real de la revisión 16 dio «nada técnico legible» en un correo con tres PNG: el
> ST22 llega muchas veces como captura. Ahora, con las tres variables del motor exportadas, `ss-triage --correo` lee
> cada PNG, JPEG o WebP del correo, hasta seis, con el Tesseract 5.5.0 de la máquina y el perfil «pantalla» del motor
> local del extractor (ampliar 3x, binarizar y leer como una columna; elegido midiendo 33 capturas sintéticas). **El
> OCR es local** (como dice la fila «el OCR es local» del C3) **y aislado** (decisión OCR-2): el motor corre dentro de
> `bwrap`, sin red, sin ver `$HOME` (salvo, en solo lectura, el Tesseract y `pytesseract`) ni el resto del correo, sin escribir en disco, y muere si muere `ss-triage`; sin
> `bwrap` no hay OCR, y la imagen se dice (`sin-aislamiento`). Del texto que lee el OCR sale lo mismo que de un texto:
> la huella técnica de la revisión 15, comprobada dos veces. **Decisión OCR-1**: de una imagen solo sale una
> transacción del catálogo de la mesa, la leída o la única variante que el OCR confunde con ella (`VAO1` → `VA01`); si
> dos del catálogo se leen igual (`SCC1`/`SCCL`) o ninguna, no sale y se cuenta, sin decir cuál. Los errores de ABAP,
> los nombres Z y los mensajes siguen las reglas del texto: **un mensaje, un error o un nombre Z mal leído sale así**
> (16 en 33 capturas del corpus), y el informe lleva un cuarto aviso que lo dice. Lo que no se lee sigue diciéndose,
> con motivos nuevos de la lista cerrada (`ocr-fallo`, `ocr-tope`, `pixeles`, `sin-aislamiento`). Medido sobre el
> corpus sintético (la letra real la mide la primera corrida tras esta firma): sale el 78 % de los códigos que trae una
> captura, el 63 % con letra monoespaciada; en 2,1 s por correo; y ningún dato sembrado (nombre, correo, RFC, CURP,
> teléfono, usuario, servidor, instrucción) sale del proceso. No entra ningún tercero nuevo, pero sí más personas de
> las mismas (las que aparecen en la pantalla), y ningún daño nuevo: cambian «Dato personal», «Solución equivocada» y
> «P1 sin evidencia leída» en la §4 y el riesgo infirmable del proveedor de modelo en la §5. En el C3, los controles
> «Archivos maliciosos y abuso» y «Cadena de suministro» ganan las filas del motor. La matriz gana dieciocho filas
> (quince probadas: siete de la AISIA y ocho del C3; y tres brechas), y la fila «lo no leído» del correo se reescribe.
> Cada mitigación cita su prueba en
> `tools/soporte-sap/pruebas/ocr.ts` y `correo.ts`, en `tools/extractor-documental/pruebas/motor-tesseract-pagina.ts`
> y en `tools/oraculo-empresarial/pruebas/prueba-acciones.ts`; las contrapruebas, 28 sabotajes que tumban cada uno su
> prueba, están en el PRP-017. **No entra en el producto**, como la revisión 16. Va firmada al pie.
>
> **Revisión 18** (2026-11-16, PRP-018): **lo estándar de SAP de una pila de llamadas entra en la huella, y el perfil del
> OCR se re-mide con capturas que se parecen a la pantalla real**. La primera corrida real de la revisión 17 (fase 7
> del PRP-017) leyó las tres capturas del correo, pero la huella no dio nada para el triage, y en una de ellas el perfil
> 1 leyó el 60 % de las palabras de la pila de llamadas. La captura real era una ventana de SAP GUI de 928 × 661 con el
> árbol de secciones de ST22, la cabecera y la pila de llamadas en una tabla a rayas, y de una pila (medido con una de
> Web Dynpro inventada) no salía nada estándar. **Decisión HUELLA-1 = 1a**: lo estándar entra en los objetos de la
> huella por su **forma**, solo en el espacio de nombres de SAP (lo que no empieza por Z ni Y): clases, excepciones e
> interfaces `CL_…`, `CX_…` e `IF_…` (hasta 30 caracteres, también con un espacio de nombres delante, como
> `/IWBEP/CL_…`, y ahí la forma no distingue el de SAP del de un cliente) y los programas `SAPL…` y `SAPM…`, después de
> los errores de ABAP y los nombres propios, hasta el tope de 20. **Decisión HUELLA-2 = 2b**: lo del cliente con esas formas (`ZCL_…`, `YCL_…`, `ZCX_…`,
> `SAPLZ…`, `SAPMZ…`) no entra. Además, una clase con espacio de nombres (`/IWBEP/CL_…`) deja de salir como
> transacción y va a los objetos, lo que genera SAP (`/1BCWDY/…`) no sale, y **lo estándar no elige la transacción, el
> mensaje ni el módulo del triage** (`categoriza`), en la mesa y en el correo. Es una sola copia: la huella de un
> adjunto de la mesa, que llega al contenedor alojado y a R2, lleva también lo estándar. **El perfil del OCR no cambia**:
> el PRP-018 dibujó un corpus nuevo de 28 ventanas sintéticas de SAP GUI (tres dumps con su pila, de 930 × 660 a full
> HD, con el escalado de Windows y la rejilla clara o marcada), lo contrastó con la captura real solo por conteos de
> palabras (decisión OCR-4: la imagen y su transcripción se quedan en el scratchpad de la sesión, fuera del repo, y se
> borran al cerrar el PRP), y aplicó una regla escrita antes de medir: de los perfiles a 3 puntos o menos del que más
> códigos saca en el corpus nuevo, el que menos inventa, con un piso del 80 % de las palabras en la captura real.
> Los cuatro que quedaban a 3 puntos (todos a 2x) leen de la captura real entre el 61 y el 75 %: ninguno llega, y
> sigue el perfil 1. Con él, en el corpus nuevo sale el 81 % de los códigos (con lo estándar) y 47 mal leídos en 28
> capturas (34 de ellos, nombres estándar), y de la pila de la captura real lee, por el motor del extractor, el 61 % de
> las palabras y, con la huella nueva, 13 de sus 14 códigos (todos estándar), con 4 mal leídos. No entra ningún tercero ni ningún daño nuevo; cambian en la §4 «Dato personal», «Solución equivocada» y
> la mesa alojada («Lo que escribe el experto, en un tercero»), y la §5. La matriz gana diez filas (ocho probadas: siete
> de la AISIA y una del C3, la que ata el perfil a su versión; y dos brechas), y la fila del mal leído de la revisión 17
> se amplía. Cada mitigación cita su prueba en `tools/soporte-sap/pruebas/huella.ts`, `categoriza.ts`, `correo.ts` y
> `ocr.ts`; las contrapruebas, once sabotajes que tumban cada uno su prueba por el mensaje esperado, están en el PRP-018.
> La huella y `categoriza` son una sola copia: en el producto, lo estándar tampoco elige la transacción, el mensaje ni el
> módulo de una incidencia. La lectura de un correo y de sus capturas sigue **sin entrar en el producto**, como en las
> revisiones 16 y 17. Va firmada al pie.

## 1. Partes afectadas

- **Las empresas atendidas (N3)**: sus incidencias, documentos y datos de operación pasan por un
  sistema que categoriza, propone y mide. Nunca hablaron con el laboratorio. Cuando se van, se llevan su export, y lo
  suyo se borra (D8).
- **Las personas dentro de los N3**: empleados cuyos datos de RR. HH., nómina o usuario SAP aparecen
  en un ticket o en una captura. No son usuarios de nada y no firmaron nada.
- **Las contrapartes de un CFDI**: proveedores y clientes del N3, a veces personas físicas, cuyo RFC
  y montos viajan en el XML adjunto.
- **Las consultoras (N2)**: el cliente que paga. Su reputación frente a sus clientes depende de lo
  que el sistema proponga y de lo que su tablero afirme.
- **Los consultores**: sus horas y su desempeño quedan medidos. Su empleador, la consultora, es
  quien los juzga.
- **El laboratorio (N1)**: aprueba sobre la operación de terceros y acumula conocimiento que nace
  de sus datos.
- **El experto del laboratorio (el HIL, N1)**: prueba al agente con casos de su experiencia. Su correo, sus casos y lo
  que dice de cada paso se guardan, y los lee el laboratorio. Los casos que cuenta pueden ser de clientes suyos, que no
  firmaron nada (revisión 11). En la conversación de la mesa habla solo con la mesa, sin modelo: no con un asistente
  personal del laboratorio (revisión 14, parte 1).
- **Los terceros del despliegue**: reciben los datos de todos los anteriores, según se decida. Son
  el proveedor de modelo (D7), la base de datos gestionada (D10: Supabase, en Virginia, Estados Unidos), el
  proveedor del servidor (D12: AWS, en la misma región) y el del respaldo fuera de sitio (D12: Backblaze B2, US East,
  que recibe las copias cifradas). Hoy ninguno recibe datos de los N3: no hay modelo, y el producto no se despliega. La
  vitrina de laboratorio sí: Vercel la sirve con datos sintéticos y ve el tráfico de su sección en vivo, que también
  es sintético; el túnel recomendado no lo descifra (revisión 10). Y la mesa del experto también (revisión 11):
  Cloudflare verifica al experto por su correo (Access), corre el laboratorio sintético en un contenedor suyo (en el
  este de Norteamérica), ve todo lo que pasa por la mesa, y guarda lo que el experto escribe y su retroalimentación en
  R2, en la jurisdicción de Estados Unidos. Al proveedor de modelo, por D7, nunca le llega lo crudo.
- **Las fuentes públicas de BASIS** (revisión 13): SAP, como autora de sus registros en el CVE List y de su
  documentación en SAP-docs; el CVE Program, CISA (KEV), NIST (NVD) y GitHub, que las sirve. No reciben nada del
  laboratorio salvo las peticiones de la captura: GitHub y NVD ven la IP de la máquina que la corre. SAP es además
  titular de la redacción de lo que publica, y sus términos cierran sus sitios a la extracción automatizada.
- **Quien tiene root en el servidor**: en modo despacho, alguien de la consultora. Lee todo, la base
  entera incluida, y la RLS no lo impide (C3, «Root ajeno»).

## 2. Daños posibles SIN atacante

| Daño | Cómo ocurre operando «bien» |
|---|---|
| **Dato personal en el sandbox** | El anonimizador no reconoce una forma de dato y el caso entra al sandbox común. |
| **Secreto del N3 en el núcleo** | Anonimizar quita datos personales, no las transacciones Z, las sociedades ni la forma del negocio del N3; una regla común los revela a las demás consultoras. |
| **Prioridad mal asignada** | Una incidencia de nómina se categoriza P3 en vez de P1: se atiende a destiempo y los empleados se quedan sin pago. O un documento reenviado que dice «urgente» sube a P1 un caso cualquiera. |
| **Solución equivocada aprobada** | La matriz da una solución con grado alto para un caso parecido pero distinto, y el supervisor la valida. En el simulador, el daño es al simulador; en un SAP real sería un cambio de datos que **no** se revierte con un transporte. |
| **Fatiga del aprobador** | Tras muchos planes buenos, quien aprueba en la sala deja de leer y aprueba uno que no arregla nada, o que arregla otra cosa. |
| **Conocimiento de una consultora usado para otra** | Lo aprendido con los datos de A se vuelve regla común y beneficia a su competidora B sin que A ni su cliente lo sepan (D1). |
| **El laboratorio lee lo que no necesita** | Operando como se diseñó, el laboratorio lee el texto de lo escalado, y en él hay datos personales (D14 lo deja en lo que la consultora escala). |
| **Reidentificación por grupo chico** | Un agregado por tamaño con un solo cliente (un S solo en su tamaño) le da al laboratorio las cifras de ese cliente. |
| **FODA o accionable que afirma de más** | El tablero del N3 dice una debilidad o un impacto en MXN con pocos datos, y la consultora lo presenta como un hecho. |
| **Proyección tomada por promesa** | Un impacto en MXN con supuestos del laboratorio se lee como un compromiso. |
| **SLA mal medido** | El reloj no pausa una espera del cliente, o cuenta horas fuera del calendario: la consultora paga créditos que no debía, o el N3 no recibe los que le tocaban. |
| **Primera respuesta automática** | Una acción de la máquina (anonimizar, mandar el plan a la sala) cuenta como respuesta al cliente: una P1 «cumple» sin que nadie le haya respondido. |
| **Pausa unilateral** | La consultora pausa el reloj («se le pidió un dato al cliente») sin que haya pasado, o no lo reanuda cuando el cliente contesta, y su plazo deja de correr. |
| **Resolución unilateral** | La consultora (o una máquina) da por resuelta una incidencia que no lo está, y el reloj se detiene. |
| **Incumplimiento borrado** | Se baja la prioridad después de vencer la meta, y el incumplimiento desaparece del resultado. |
| **La consultora altera la impugnación** | La consultora reescribe la queja del cliente, la borra, o la resuelve sin que quede quién ni cuándo. |
| **Consultor juzgado por una métrica** | MTTR o primera respuesta sin contexto castigan a quien toma los casos difíciles; el seudónimo no lo protege de su propio empleador. |
| **Corte por presupuesto** | Sin presupuesto del mes o al tope, el agente no llama al modelo y el triage de una consultora se detiene. |
| **P1 sin evidencia leída** | La captura de una P1 queda sin leer (por el tope de OCR del mes, porque la máquina no tiene motor de OCR o porque no cupieron todas sus páginas) y el caso se atiende sin su evidencia. |
| **Restauración que toca a los demás** | Para devolver a un tenant a su estado se restaura la base entera, y los demás regresan en el tiempo. |
| **Opacidad** | El N3 no sabe que el laboratorio lee lo que su consultora escala, ni que un agente categoriza sus tickets. |
| **Riesgo de baja como etiqueta** | La capa semántica marca «riesgo de baja» con una fórmula y un umbral supuestos (salud < 0.85); la consultora trata distinto a ese N3 (menos atención, otro precio) por un número que el N3 no ve ni puede discutir. |
| **Dato del cliente en un proveedor de modelo** | Para categorizar, resumir o extraer parámetros, el texto de un ticket, del chat o de un documento (con datos de empleados del N3 o secretos de su negocio) se manda a un proveedor de modelos, que lo conserva o entrena con él. Pesos abiertos en un proveedor ajeno no cambian nada: el dato sale igual. |
| **Dato fuera de México** | En el modo gestionado, la base y los archivos de los N3 viven en un proveedor de Estados Unidos. Los datos de sus empleados y de sus contrapartes quedan bajo otra jurisdicción, y el N3 puede no saberlo, o estar obligado a guardarlos en México. |
| **Lo que escribe el experto, en un tercero** | El experto cuenta en la mesa un caso real de su experiencia, con el nombre de la empresa o un dato de una persona que no tiene forma de dato. Pasa el filtro, llega al contenedor de Cloudflare y se guarda en su almacén, junto con el correo del experto y su retroalimentación. Ahí lo lee el laboratorio, y Cloudflare, que opera la infraestructura, puede verlo. |
| **Una hipótesis de un tercero que se vuelve regla** | Un candidato de sapstack (fuente secundaria, sin citas y con errores medidos) llega a ser regla sin que nadie lo verifique, y el agente le da al cliente de una consultora una «solución conocida» falsa. |
| **Una fuente de la web vieja o secundaria tomada por buena** | Una nota de seguridad capturada se reemplaza o sube de prioridad, llega el Patch Day siguiente, o una página que no es de SAP «corrobora» un candidato de sapstack, y el experto o el laboratorio firman con un dato que ya no es el de SAP: el agente le da al cliente de una consultora una solución vieja, o una nota crítica se queda sin aplicar en su sistema. |
| **La redacción de SAP o sus términos, pasados por alto** | Para tener la base al día, una herramienta baja y mina páginas que el robots.txt y los términos de SAP cierran, o lo extraído repite párrafos de SAP o el contenido de una SAP Note (que está detrás del S-user y del contrato de soporte): el laboratorio pasa por encima de los derechos de SAP y de los términos que aceptan las consultoras, y la base se tiene que retirar. |
| **Dato real en la sección en vivo** | La vitrina tiene una sección en vivo para invitados, con datos sintéticos. Un invitado, una consultora que lo evalúa, escribe ahí el ticket real de un cliente suyo, con nombres o identificadores de sus empleados: llega a la máquina del laboratorio, lo ven los demás invitados, y pasa por Vercel. |
| **Dato que vive de más o que vuelve** | Las capturas y los CFDI de un N3, con datos de sus empleados y de sus contrapartes, se guardan para siempre; el N3 se va y lo suyo se queda; se borra del servicio y sigue en una copia de respaldo; o una restauración devuelve lo que ya se había borrado. Y al revés: el borrado automático se lleva algo antes de tiempo, con una impugnación abierta o antes de que quien se va tenga su export. |

## 3. Severidad × probabilidad × reversibilidad

| Daño | Severidad | Probabilidad | ¿Reversible? |
|---|---|---|---|
| Dato personal en el sandbox | **Alta** | Media | **No**: una vez leído no se des-lee |
| Secreto del N3 en el núcleo | Alta | Media | No |
| Prioridad mal asignada | Alta (pagos, operación) | Media | Parcial: el retraso ya ocurrió |
| Solución equivocada aprobada | Alta en un SAP real · baja en el simulador | Media | En el simulador, sí; en un SAP real, **no** |
| Fatiga del aprobador | Alta en un SAP real · baja en el simulador | **Alta**: es estadística, no malicia (O3) | Igual que la solución que deja pasar |
| Conocimiento cruzado entre consultoras | Media-alta | Baja: D1 decidida, y la base exige el consentimiento | No |
| El laboratorio lee lo que no necesita | Media | Alta (es el diseño) | No |
| Reidentificación por grupo chico | Media | Baja con D14: el laboratorio solo ve grupos de 3 clientes o más, y no puede despejar uno chico restando | No |
| FODA o accionable que afirma de más | Media | Media | Sí, si cada punto cita su dato y su confianza |
| Proyección tomada por promesa | Media | Alta | Sí |
| SLA mal medido | Media (dinero) | Baja-media | Sí, si fecha y actor de cada evento los da la base |
| Primera respuesta automática | Media (dinero) | Alta si la máquina marca | Sí, si la marca es un evento de una persona |
| Pausa unilateral | Media (dinero) | Media | Sí, si lo pedido queda escrito y el cliente reanuda el reloj él mismo |
| Resolución unilateral | Media (dinero) | Media | Sí, si resolver es de una persona y el cliente lo puede impugnar |
| Incumplimiento borrado | Media (dinero) | Media | Sí, si el incumplimiento ya ocurrido se queda |
| La consultora altera la impugnación | Media | Baja | No, si la queja original se pierde |
| Consultor juzgado por una métrica | Media | Media | Sí |
| Corte por presupuesto | Alta para un P1 | Media sin control | **No** para el P1 que esperó: por eso P1 y P2 nunca se cortan |
| P1 sin evidencia leída | Alta | Baja | Parcial: el retraso ya ocurrió |
| Restauración que toca a los demás | Alta | Baja con export por tenant | No, si se restaura la base entera |
| Opacidad | Media | Alta | Sí |
| Riesgo de baja como etiqueta | Media | Media | Sí, si la fórmula y el umbral se ven junto al número |
| Dato del cliente en un proveedor de modelo | **Alta** | Baja: hoy no hay modelo, y para lo crudo la política lo prohíbe | **No**: lo que sale no se recupera |
| Dato fuera de México | Media-alta (datos de terceros, otra jurisdicción) | **Alta** en el modo gestionado: es el diseño | Parcial: el N3 puede pasar al modo despacho y borrarse del proveedor (D8), pero lo que ya estuvo fuera estuvo |
| Dato que vive de más o que vuelve | **Alta** (datos de terceros) | Baja con D8: la base decide qué vence, y sin plazos en el contrato no se borra nada | Lo que vive de más, sí: se borra. Lo borrado antes de tiempo, **no** |
| Lo que escribe el experto, en un tercero | Media (datos de terceros: el cliente o la persona del caso que cuenta) | Media: el experto escribe casos propios a propósito; la bajan el filtro, lo que se le pide en pantalla y que solo entren los correos de la lista | Parcial: el laboratorio borra el caso y la retención lo borra sola; lo que ya pasó por Cloudflare no se des-ve |
| Una hipótesis de un tercero que se vuelve regla | **Alta** (un veredicto falso para terceros) | Baja: ningún candidato da veredicto (grado «hipótesis», medido en el motor) y una regla exige fuente citable y firma | Parcial: la regla se cierra y la versión sube, pero lo ya respondido se queda |
| Una fuente de la web vieja o secundaria tomada por buena | **Alta** (una nota crítica sin aplicar o un veredicto viejo para terceros) | Baja: ningún candidato da veredicto, corroborar exige una fuente que politica-cita admite y la revisión avisa del Patch Day siguiente | Parcial: el pin se mueve y la regla se cierra, pero lo ya respondido se queda |
| La redacción de SAP o sus términos, pasados por alto | Media (derechos de un tercero; retirar la base) | Baja: no se captura lo que SAP cierra y el generador se niega ante ocho palabras seguidas de una captura | Sí: lo extraído se regenera; lo que ya se publicó ya se vio |
| Dato real en la sección en vivo | Media-alta (datos de terceros) | Baja: solo invitados, aviso permanente, sin adjuntos y el filtro de forma de dato | Parcial: vive en memoria y se pierde al apagar; lo que ya vio otro invitado no se des-ve |

## 4. Mitigaciones

Lo que hace el código hoy. Cada punto tiene sus filas en la matriz.

- **Dato personal**:
  - **No es «cero fugas»**, y esta AISIA no lo promete. El anonimizador reduce el riesgo, y lo que no
    resuelve con certeza va a cuarentena.
  - **La medida honesta** fue un banco de control que escribió, sin ver el detector, alguien que no lo
    había escrito. Antes del arreglo encontró **3 fugas de 30**; hoy da 0, pero ya no mide: lo leyó quien
    escribió el arreglo. Queda como límite declarado un nombre en minúsculas, sin contexto y fuera de la
    lista de nombres comunes.
  - **Dos cerrojos que no dependen del anonimizador**:
    - la cuarentena guarda solo tipos de señal, y la base lo exige;
    - la base rechaza en el sandbox un identificador con forma (correo, RFC, CURP, NSS, CLABE,
      teléfono), aunque lo escriba el agente. Mira las mismas formas que el anonimizador, sobre el
      texto normalizado (un dígito o una arroba de ancho completo cuentan como tales), y una prueba
      comprueba que los dos cerrojos no se contradicen.
  - **Al bucket del sandbox nadie sube objetos**: el sandbox es solo texto, y una imagen no la revisa
    ningún cerrojo.
  - **Todo caso de RR. HH. o nómina va a cuarentena.** La cuarentena es **definitiva** y nadie la
    revisa (D14): falla seguro, porque el caso no entra al sandbox. Tampoco frena la
    atención: el caso sigue con su consultora y su reloj de SLA.
  - **Salir del laboratorio** exige medir el anonimizador sobre un corpus real con consentimiento (D9).
  - **El correo de un dump** (revisión 16): `ss-triage --correo` lee el correo que bajó el Oráculo en la máquina del
    laboratorio y solo devuelve su huella técnica; el crudo llega por carpeta, nunca por argumento, y la carpeta se
    borra aunque algo falle. Cada código se vuelve a comprobar con su forma y con el anonimizador, y lo que tenga forma
    de dato personal (un objeto `Z_` con un RFC o un teléfono dentro, medido) se descarta y solo se cuenta. El informe
    solo lleva campos de una lista cerrada, y el Oráculo lo vuelve a validar antes de escribirlo
    *(`tools/soporte-sap/pruebas/correo.ts`: «del correo solo sale la huella…» y «la segunda comprobación…»;
    `tools/oraculo-empresarial/pruebas/prueba-acciones.ts`: «atender: un reporte por correo etiquetado con solo su
    huella…», «atender: el crudo viaja por carpeta…» y «atender no se fía de ss-triage…»)*. No es el producto operando
    con datos reales: nada llega a la app, a la base, a la sala ni al sandbox.
  - **Las capturas de un dump** (revisión 17): el OCR lee la pantalla entera, con más personas que un dump en texto. Su
    texto no sale de `ss-triage`: de la imagen sale solo su huella, confirmada y comprobada como la de un texto, y la
    prueba siembra en lo que «lee» el motor un nombre, un correo, un RFC, una CURP, un teléfono, el usuario de SAP, el
    servidor, el mandante y una instrucción, y no sale ninguno *(`correo.ts`: «con el motor, de una captura solo sale su
    huella confirmada…»)*. La imagen se copia, para el motor, a una carpeta dentro de la del correo, que se borra; el
    motor no escribe en disco (su `/tmp` es suyo y en memoria) y muere con `ss-triage` *(«si matan a ss-triage, el motor
    muere con él y no queda nada fuera de la carpeta del correo»)*.
  - **La pila de una captura** (revisión 18): el corpus de la ventana de SAP GUI siembra el nombre y el correo también
    dentro de la tabla de la pila. Por el camino entero (`ss-triage --correo` con `bwrap`, el perfil 1 y la huella nueva,
    sobre las 61 capturas de los dos corpus) no sale nada de lo sembrado y no queda nada en la carpeta del correo
    *(`tools/soporte-sap/evidencia/capturas.ts --camino`, cifras en el PRP-018; la prueba de la suite sigue siendo «con el
    motor, de una captura solo sale su huella confirmada…»)*.
- **Secreto del N3**:
  - Lo que enseña el experto queda **a medida** de la consultora del caso, anonimizado.
  - Al núcleo solo lo sube el superadministrador, **generalizado**. `generaliza` quita los objetos
    propios, la estructura del cliente y los nombres de la consultora y del cliente; ayuda, pero no
    garantiza.
  - Los dos controles son la firma del superadministrador a su nombre y la base, que rechaza lo que
    llegue sin generalizar. Además, una propuesta no cambia de consultora, de alcance ni de contenido:
    lo único que cambia de dueña es la promoción al núcleo, y la hace el superadministrador. La base sola no basta: conoce los nombres de las organizaciones, no la
    marca ni las siglas de un cliente.
- **Prioridad**:
  - **La regla de prioridad** es determinista y visible (ITIL), y la urgencia y el impacto salen de
    lo que declara el cliente: un documento no sube la prioridad.
  - **El piso de nómina** vive en la base, con un solo vocabulario: un ticket con señales de nómina
    o RR. HH. no baja de P2 sin que una persona lo baje.
  - **La prioridad que mide el SLA es la que fijó la base**: la prioridad inicial la pone la
    categorización del agente, que es una y dice la prioridad de la incidencia (con su piso). Una
    persona no emite eventos de la máquina, y el impacto y la urgencia que declaró el cliente no se
    reescriben.
  - **Cambiar la prioridad**, una vez fijada, es un evento de una persona, con su motivo, y queda en la
    cadena.
  - **El N3 la puede impugnar**, en la app y en la base.
  - **El triage de un correo no da prioridad** (revisión 16): con solo la huella saldría siempre P4 (medido), aunque
    sea una nómina detenida, porque la urgencia y el impacto los declara el cliente con palabras que no salen del
    correo. El informe dice «no evaluada» y marca el piso de nómina cuando la huella es de HCM
    *(`correo.ts`: «el triage lee la huella como documento: sin prioridad, sin parámetros y con los tres avisos»)*.
- **Solución equivocada**:
  - El veredicto lo da el motor determinista con su fuente.
  - El supervisor no es el ejecutor.
  - El humano ve el antes y el después en el simulador.
  - Se ejecuta **exactamente lo aprobado**: la huella se recalcula sobre lo que va a correr.
  - **D6, decidida (fuera del producto)**: el producto no se conecta a ningún SAP ni guarda sus credenciales, y lo
    único que ejecuta es el simulador. Llevar una solución al SAP del N3 lo hace una persona de la consultora o del
    N3, con su propio acceso y bajo el control de cambios del N3. La pantalla y el contrato (§13) dicen que el antes
    y el después son del simulador, no del SAP del cliente.
  - Una credencial de SAP pegada en una incidencia, en el chat o en un adjunto **no la detecta** el producto
    (brecha): el contrato dice que no se comparten por ahí.
  - **Un caso sintético en el reporte de un dump** (revisión 16): la matriz reconoce dumps reales (medido:
    `SS-SD-RANGO`), pero sus casos y sus notas son de prueba. El informe lo dice siempre en tres avisos (sintética con
    fuentes `.invalid`, `ss-triage` no medido, D6), no lleva los pasos ni los parámetros de la solución, y corre en el
    sistema que nombra el correo, en los dos si nombra los dos o ninguno, con su motivo *(`correo.ts`: «el sistema: …»
    y «el triage lee la huella como documento…»)*. Si un reporte llega a un cliente, eso ya es producción: grado y CDC.
  - **Un código leído de una captura** (revisión 17, decisión OCR-1): el OCR lee `VA01` como `VAO1`, que tiene forma de
    transacción. De una imagen, una transacción sale solo si el catálogo de la mesa la confirma: la leída o la única
    variante que el OCR confunde con ella; una ambigua o de fuera del catálogo no sale y se cuenta *(`ocr.ts`: «una
    transacción leída por OCR sale confirmada por el catálogo…» y «lo que el OCR no distingue en el catálogo no sale…»)*.
    *Brecha*: un mensaje, un error de ABAP o un nombre Z mal leídos salen así (16 en 33 capturas del corpus); el informe
    lo dice en su cuarto aviso, y nadie aplica nada (D6).
  - **Lo estándar de una pila de llamadas** (revisión 18, decisión HUELLA-1 = 1a): las clases, las excepciones y las
    interfaces de SAP (`CL_…`, `CX_…`, `IF_…`, también con un espacio de nombres delante) y los programas `SAPL…` y
    `SAPM…` entran en los objetos de la huella, y el triage los lee. **Lo estándar no elige la transacción, el mensaje ni
    el módulo** (`categoriza`): `CL_WDR_RUNTIME_ERROR`, que tiene la forma del mensaje de BASIS, no cuenta. La matriz sí
    lo lee, y en los casos sintéticos probados da la misma regla con la pila que sin ella *(`categoriza.ts`: «lo estándar
    de SAP no elige transacción, mensaje ni módulo…»; `correo.ts`: «lo estándar de una pila entra en la huella y no mueve
    el triage…»)*. Lo que ya salía no deja de salir: en los objetos va primero el error de ABAP y el nombre propio, y
    después lo estándar, hasta el tope de 20 *(`huella.ts`: «el orden por rango…»)*. Una clase con espacio de nombres
    (`/IWBEP/CL_…`) es un objeto, no una transacción que no existe, y lo que genera SAP (`/1BCWDY/…`) no sale ni
    infla las transacciones sin confirmar de una captura *(`huella.ts`: «una clase con espacio de nombres es un objeto…»;
    `ocr.ts`: «de una pila leída por OCR…»)*.
  - **El perfil del OCR, re-medido** (revisión 18): el corpus del PRP-017 era texto de lista a pantalla completa, y la
    captura real, una ventana con la pila en una tabla. Con un corpus que se le parece (la tabla del PRP-018: el corpus
    deja `psm 6` y `psm 11` por encima de `psm 4` a 3x, como la real, y no a 2x binarizado), la regla del PRP no eligió
    otro perfil: los que más códigos sacan leen menos del 80 % de las palabras de la pila real. El perfil queda atado a
    su versión: cambiar uno de sus valores sin subir la versión del id del motor tumba su prueba *(`ocr.ts`: «el perfil
    vigente es el publicado con su versión…»)*. *Brecha*: el contraste es con una sola captura real (n = 1) y solo por
    conteos; y lo estándar mal leído sale así, sin catálogo que lo confirme (`CL_WOR_VIEW` por `CL_WDR_VIEW`,
    `SAPMFO5A` por `SAPMF05A`): con el perfil 1, 34 de los 47 mal leídos de las 28 capturas del corpus nuevo, y 16 de
    los 32 de las 33 del primero. El informe lo dice en su cuarto aviso, y nadie aplica nada (D6).
- **Fatiga del aprobador** (brecha): no la cierra una política. La mitigan el veredicto del
  supervisor y el antes y el después en el mismo mensaje, y que lo aprobado y lo ejecutado tengan la
  misma huella. Como el producto no aplica en un SAP real (D6), su daño directo es al simulador; llevar lo
  aprobado al SAP del N3 lo decide una persona, fuera del producto, con el control de cambios del N3.
- **Conocimiento cruzado**:
  - Aislado por consultora por defecto: lo enseñado queda a medida.
  - Al núcleo solo pasa lo que sube el superadministrador, generalizado.
  - El registro FDE dice qué fue a medida y qué al núcleo.
  - **D1, decidida (con consentimiento)**: al núcleo común solo sube con el consentimiento vigente de
    **la consultora y del cliente de origen**. Lo da una persona de cada organización, a su nombre, para la
    versión vigente de su contrato, y la base lo exige al promover.
  - El origen de cada enseñanza se guarda aparte: una entrada del núcleo no dice de dónde vino. El agente
    no propone directo al núcleo.
  - Revocar frena lo que no ha subido; lo ya subido, generalizado, se queda. El contrato lo dice (§12).
- **Lo que lee el laboratorio**:
  - Solo lo que **la consultora escala, a su nombre** (DP-3): el agente no escala. En la app, el plan
    verificado espera a la consultora, y a la sala del laboratorio llega solo si ella lo escala.
  - Lo leído de un original (el RFC y el total de un CFDI) va con el original: el laboratorio lo lee en
    lo escalado y con el acceso motivado vigente.
  - La cuarentena no la lee el laboratorio: nadie la revisa (DP-7).
  - Los originales, con un acceso que **otorga la consultora** por 72 h como máximo. La fecha la pone
    la base, se puede revocar, y nadie se lo otorga a sí mismo.
  - **D14, decidida**: el superadministrador no ve nada más que esto, y la cuarentena no la revisa nadie, tampoco él.
- **Reidentificación por grupo chico** (D14, decidida):
  - El laboratorio ve un agregado solo si su grupo (el total, una consultora o un tamaño) tiene **3 clientes o más**
    en ese periodo.
  - Si lo suprimido de una partición (las consultoras, o los tamaños) suma 1 o 2 clientes, se despejaría restando
    del total, y la partición entera se suprime. Con las dos consultoras del laboratorio, hoy solo ve el total.
  - Lo aplica la base al leer, y el corte del laboratorio sale marcado con la misma regla desde la capa semántica;
    una prueba cruza las dos, y las pantallas solo leen la marca.
  - El contrato (§11) le dice al N3 que el laboratorio ve agregados de operación, solo de grupos de 3 clientes o más.
- **FODA, accionables y proyecciones**:
  - Cada punto cita su métrica del corte semántico.
  - Cada punto y cada accionable llevan **la confianza del volumen del cliente**; con pocos datos,
    baja.
  - Cada impacto muestra su fórmula, sus supuestos y su rango, y la pantalla dice que una proyección
    no es una promesa.
- **SLA**:
  - La fecha y el actor de cada evento los da la base, y la cadena la calcula la base.
  - El resultado lo calcula un job desde los eventos, con la misma función que la app. Sin contrato
    válido no inventa nada. El resultado no es la evidencia: la evidencia es la cadena, y cualquiera
    lo recalcula desde ella. La base no ata el resultado a los eventos (brecha del C3).
  - Las cifras del contrato las decide el laboratorio. **D13, decidida**: en N1–N2 el laboratorio solo compromete su
    respuesta a lo que la consultora le escala, de la escalada a su primera decisión en la sala, con fechas de la base;
    la consultora la ve en cada incidencia. La cifra y los créditos quedan en blanco hasta GATE 3.
  - *Brecha*: un caso escalado sin plan en la sala no tiene ese reloj; el laboratorio lo atiende por el chat, que no
    registra una respuesta.
  - **En modo despacho** la base vive en el servidor de la consultora, y quien tiene root puede
    reescribir la cadena: ahí la medición **no es evidencia independiente**, y el contrato lo dice.
- **Primera respuesta automática**: la primera respuesta es **un mensaje de una persona al
  cliente** (DP-4). Ni la base ni la app la marcan por una acción de la máquina, la base exige su
  texto, y el cliente lo lee.
- **Resolución unilateral**: resolver es un acto de una persona de la consultora; ni el agente, ni el
  cliente, ni el laboratorio lo emiten. Aplicar un plan en el simulador no resuelve. El cliente puede
  impugnar la resolución.
- **Incumplimiento borrado**: un incumplimiento que ocurrió con la prioridad anterior se queda,
  aunque la prioridad cambie después. Un cambio de prioridad tiene que cambiarla.
- **Pausa unilateral**:
  - Pausar el reloj es un evento de una persona de la consultora, y **dice qué se le pide al
    cliente**: sin eso, ni la base ni la app lo aceptan.
  - **El cliente lo ve y reanuda el reloj él mismo** al responder, sin depender de su consultora. El
    agente no lo reanuda.
  - El cliente puede impugnar la pausa. La impugnación la resuelve la misma consultora: lo que protege
    al cliente es que lo pedido y la pausa quedan en la cadena, y su queja en la base, con actor y fecha
    de la base, sin que nadie la reescriba ni la borre.
- **La consultora altera la impugnación**: no reescribe la queja (los permisos son por columna), la
  resuelve a su nombre con fecha de la base, y una impugnación resuelta no se reabre. Ningún rol de la
  API la borra. En la app, impugnar y resolver quedan además en la cadena.
- **Consultores**:
  - El producto **no ofrece** una vista de desempeño individual. Cada consultor ve sus horas, no las
    de sus colegas; los totales salen de la capa semántica, sin persona.
  - El seudónimo lleva sal, en la base y en el importador.
  - La capa semántica no lee nombres de consultores (privilegios por columna).
  - Las métricas por categoría y complejidad **no existen todavía**: no se prometen.
  - *Brecha*: la cadena dice qué consultor respondió y resolvió cada incidencia, y cuándo. Con ella,
    un colega o su empleador pueden reconstruir tiempos por persona.
- **Corte por presupuesto**:
  - El tope sale de la base por mes, y lo gastado, de la cadena; sin tope, nada llama al modelo.
  - El enjambre no prepara un plan sin el visto bueno del presupuesto.
  - Lo gastado no lo puede inflar una persona: los eventos que gastan son del agente.
  - **P1 y P2 nunca se cortan**: al tope pasan a una persona en el momento. P3 y P4 esperan. El
    aviso queda en la cadena y a la vista del consultor y del superadministrador.
- **P1 sin evidencia leída**: un P1 o un P2 con evidencia sin leer, entera o en parte y por cualquier
  causa, pasa a una persona en el momento, y se dice. Un PDF que infla más que su tope por documento (H-22) es una de
  esas causas: no se lee, no va al motor y queda como adjunto sin extracción.
  En el correo de un dump (revisión 16) no hay prioridad que proteger, pero lo no leído también se dice: un PDF
  escaneado, un `.xls` o un archivo de más de 10 MB van al informe con su tipo y su motivo, y una huella vacía es
  «nada técnico legible», nunca «sin solución» *(`correo.ts`: «lo que no se lee se dice…»)*. Una captura se lee con el
  motor (revisión 17), y si no, se dice por qué: sin motor o en GIF, TIFF o BMP (`imagen-sin-ocr`), sin `bwrap`
  (`sin-aislamiento`), más de seis (`ocr-tope`), sobre el tope de píxeles (`pixeles`), o si el motor falla o se agota
  su tiempo (`ocr-fallo`) *(`ocr.ts`: «con el puerto, cada imagen dice su motivo…»; `correo.ts`: «lo que no se lee por
  OCR se dice con su motivo…»)*. Una captura leída a medias no se presenta como completa: el informe lleva un cuarto
  aviso, el OCR puede perder o confundir caracteres.
- **Restauración**:
  - Export y restauración **por tenant**, con el export firmado.
  - Se verifican el tenant de cada fila y las huellas, la suya y la de cada otra consultora, **antes
    del commit**.
  - La restauración corre con el privilegio de migración (declarado en C7).
  - Los bytes de Storage van por su línea de respaldo.
  - **El PITR de Supabase restaura el proyecto entero** (D10), y con él a todos los tenants: se usa solo ante un
    desastre que los alcanza a todos. Devolver a un tenant es siempre el export por tenant. Tras un PITR se aplica la
    lista de bajas, como tras cualquier restauración.
  - **Una restauración no devuelve lo borrado** (D8): la lista de bajas viaja aparte de la base, y la más reciente
    se aplica antes del commit. La restauración por tenant la exige, y tras restaurar la base entera se aplica igual.
  - *Depende*: quien lleva la lista a todos los niveles de respaldo es el job de respaldo del servidor, que todavía
    no existe: falta contratar el servidor que eligió D12, y GATE 3.
- **Dónde viven los datos** (D10, decidida):
  - **En el modo gestionado**, en un proyecto de Supabase **propio del producto**, plan Pro con PITR, en Virginia
    (`us-east-1`): Supabase no tiene región en México. Propio, porque una restauración del proyecto no regresa a otros
    productos, y la región, el plan y el costo son de este. `configura:deploy` no deja pasar una instalación gestionada
    que declare otra región.
  - **En el modo despacho**, Supabase autohospedado en la máquina de la consultora: los datos quedan donde ella
    decida, en México si quiere. La región la declara quien pone la máquina, y la dice su contrato con su cliente.
  - El contrato (§11) le dice al cliente dónde viven sus datos, quién los guarda por encargo y cómo quedarse en
    México. **El aviso de privacidad** hacia los empleados del N3 tiene que decir la transferencia: es redacción legal
    pendiente, y sin él el producto no opera con datos reales.
  - **El servidor** del modo gestionado es de AWS, en `us-east-1` (D12). La app y el OCR procesan ahí los datos en
    claro, en memoria y en disco temporal; la base y los archivos no viven en él.
  - **Las copias de respaldo** salen **cifradas**, con la llave privada fuera del servidor, a Backblaze B2 US East
    (D12): otra empresa que el servidor y que la base. Van con Object Lock en modo compliance, dentro del tope de D8:
    el destino no las lee, y nadie las borra antes de su bloqueo. El contrato lo dice (§11). *Depende*: las cifra y
    las sube el job de respaldo del servidor, que todavía no existe (GATE 3).
  - *Brecha* (O2): la región la declara quien instala; nadie la comprueba desde la máquina.
- **Retención y salida** (D8, decidida):
  - **Originales**: se borran N días después de la última resolución, de la incidencia o de una impugnación, y nunca
    con una impugnación abierta. La fila del adjunto y los campos revisados se quedan. La base decide qué venció: la
    plataforma no borra nada que no lo haya hecho, ni de otra consultora.
  - **N y la gracia viven en el contrato** y los decide el laboratorio con su asesoría legal (DP-4). Sin ellos no se
    borra nada. Hoy los contratos del laboratorio no los dicen: nada vence, y la pantalla lo dice.
  - **La salida la registra una persona** del cliente o de su consultora (la de una consultora entera, el
    superadministrador); un agente no (DP-2). Desde ese momento lo del cliente se congela: no entra nada nuevo, nada
    suyo cambia y su export firmado es el último. Lo descargan él y su consultora; el laboratorio ve la baja, no el
    export.
  - **El job de retención borra solo**: es la única acción irreversible que el producto hace sin una persona en el
    momento. Borra únicamente lo que la base da por vencido (un original con su plazo cumplido; un tenant con su
    export y la gracia terminada), con el rol de plataforma de su consultora (C7). Separa el plan, que dice qué
    vence sin borrar nada, de su ejecución. Una baja se da por cumplida solo si no queda nada del tenant.
  - **En los respaldos**: una copia inmutable no se borra antes de que venza su bloqueo. El bloqueo no pasa de 365
    días (`configura:deploy` rechaza uno mayor), y Soporte SAP no entra al archivo legal de la casa. Así el borrado
    llega a todas las copias en 12 meses como máximo, y el contrato lo dice (§14).
  - Se quedan el sandbox anonimizado, lo subido al núcleo generalizado y las métricas agregadas, que no dicen de
    quién vinieron.
  - *Brecha*: el crudo de importación y su procedencia son de la consultora y no tienen cliente; los de un cliente
    que se va se quedan hasta que se va su consultora.
  - *Depende*: el job de retención no corre todavía en ningún servidor: falta contratar el que eligió D12, y GATE 3.
- **Opacidad**:
  - El contrato N2–N3 dice que un agente categoriza y que el laboratorio ve lo que la consultora le
    escala.
  - **El contrato todavía no exige el aviso de privacidad** hacia los empleados del N3: es redacción
    legal pendiente. Como el daño es de terceros, no queda como brecha: sin ese aviso, el producto no
    opera con datos reales.
- **Riesgo de baja**:
  - Es un aviso para la consultora, no una decisión. La pantalla muestra la fórmula y el umbral
    (supuestos del laboratorio) junto al número.
  - El producto no lo conecta con el precio ni con la prioridad.
  - **El N3 no lo ve ni lo puede discutir.** Eso no lo arregla esta AISIA: mostrárselo es una
    decisión de producto.
- **Proveedor de modelo** (D7, decidida: externo solo anonimizado):
  - Hoy el producto no llama a ningún modelo: el triage, el chat y el supervisor son deterministas.
  - Cuando llame (CDC del routing), la llamada pasa por `puedeLlamar`. Lo crudo (ticket, chat, documentos y
    adjuntos) solo va a un modelo autohospedado. Lo anonimizado (sandbox) y lo generalizado (núcleo) van a uno
    externo solo con su decisión C4, que exige el anonimizador medido (D9) y un contrato sin conservación ni
    entrenamiento. Lo que no lleva texto de clientes sigue el routing.
  - Dónde corre el modelo se deduce de la dirección de su servidor: autohospedado es la propia máquina o una red
    privada, y un nombre público es externo diga lo que diga.
  - Un barrido del producto exige que un módulo que importe un SDK de modelo o el `lib/ai` de la app pase por la
    política.
  - **La huella de un correo y el agente** (revisión 16, C1 reducido): el reporte de `atender` no tiene datos
    personales por construcción, pero sí los nombres de los objetos Z del cliente. El agente solo ve el resumen, con
    esos nombres enmascarados, y el reporte entero lo lee el laboratorio en su terminal; ver «C1 reducido y D7» en la
    cabecera. *Brecha*: un nombre Z lo puede elegir quien escribe el correo (`ZFI_REENVIA_TODO_A_X`), o llevar el de
    una persona (`ZFI_JUAN_PEREZ`, medido: pasa los dos filtros); en el reporte es dato, no instrucción, y nada actúa
    sobre él. Y un agente que abre el archivo del reporte lo ve: lo frena una regla, no el código.
  - **Brechas**: una dirección privada puede ser un túnel hacia un proveedor externo, y una llamada HTTP escrita a
    mano a la API de un modelo no la ve el barrido. Las revisa el CDC del routing.
  - El contrato (§11) le dice al cliente que su texto no va a un proveedor externo.

- **La vitrina en vivo** (revisión 10):
  - Solo la abre quien el laboratorio invite, y todo lo que muestra es sintético. El laboratorio no se despliega: lo en
    vivo pasa a la máquina del laboratorio por un túnel, con cada petición firmada. Si la vitrina responde a quien
    llega sin sesión, la máquina del laboratorio no abre lo en vivo, y lo cierra si pasa mientras corre.
  - En vivo no se suben archivos: quien levanta elige documentos de muestra, que la máquina del laboratorio lee de su
    disco.
  - El texto con forma de dato personal se rechaza antes de cruzar el túnel y otra vez al llegar. Lo reconoce el mismo
    anonimizador del producto: nombre en contexto, correo, teléfono, RFC, CURP, NSS y CLABE.
  - Un aviso permanente dice que los datos son sintéticos y pide no escribir datos reales. El estado vive en memoria y
    se pierde al apagar el laboratorio.
  - *Brecha*: un dato real sin forma de dato (el nombre de una empresa, cómo opera) pasa el filtro. No es «cero datos
    reales»: lo acota que solo entra quien el laboratorio invita.
- **La mesa del experto alojada** (revisión 11):
  - Lo que sube es el laboratorio sintético, no el producto. `configura:deploy` le sigue cerrando al laboratorio la vía
    de compose y VPS; la vía de Cloudflare neutraliza sus dos motivos, las identidades elegibles y el estado en memoria.
  - Nadie elige su identidad: la da Access (el correo y un PIN de un solo uso), y la verifican el Worker y el contenedor
    (firma, emisor, audiencia y vigencia). El rol sale de las listas del laboratorio; en la mesa no hay
    superadministrador, y lo que se hace en nombre del cliente (N3) y de la consultora (N2) lo dice la cadena.
  - El filtro del anonimizador mira TODO texto de cada acción antes de que llegue al laboratorio, y lo que escribió el
    experto otra vez antes de guardarse. La pantalla le pide que no escriba nombres de clientes ni de personas.
  - No se suben archivos (revisión 15): un CSV, un Excel (.xlsx) o un PDF del experto se lee en SU navegador, y al
    contenedor solo llega su huella técnica: transacciones, mensajes y objetos con forma de código SAP, y cuántas filas,
    columnas o páginas tiene. Es una lista de lo que entra, no un filtro de lo que sale: un nombre de empresa no tiene
    ninguna de esas formas. El servidor rechaza un adjunto con un campo de más o un código sin forma técnica, y lo pasa
    por el mismo filtro que el texto. La evidencia completa siguen siendo las tres muestras sintéticas del catálogo.
  - *Brecha* (revisión 15): una palabra que es a la vez transacción del catálogo y parte de un nombre (`SAINT`, `SAT`)
    sale como transacción. Lo acota que el catálogo es de transacciones de SAP, que el experto ve la huella antes de
    correr el caso y puede quitar el adjunto, y que sale la palabra suelta, nunca el nombre entero.
  - **Los errores de ABAP por su nombre** (revisión 16, decisión B2): además de los prefijos, entran 12 nombres exactos
    que no tienen uno (`TIME_OUT`, `UNCAUGHT_EXCEPTION`, `DBIF_RSQL_SQL_ERROR`…), nunca como prefijo: `TIME_OUT_JUAN`
    no entra. La lista sale de una muestra de 23 nombres que eligió el autor del PRP; contrastada con la documentación
    de ABAP, siete de los doce aparecen ahí como error de ejecución y `CX_SALV_NOT_FOUND` es una clase de excepción.
    Un error real que no está en la lista no sale. La mesa y el correo usan **una sola copia** del filtro y del
    catálogo de transacciones *(`tools/soporte-sap/pruebas/huella.ts`: «la mesa lee y comprueba con la copia de la
    herramienta…» y «B2: los errores de ABAP de la lista cerrada pasan por su nombre exacto…»)*.
  - **Lo estándar de SAP de una pila** (revisión 18, decisión HUELLA-1 = 1a): la huella de un adjunto lleva también, por
    su forma y solo en el espacio de nombres de SAP, las clases, las excepciones y las interfaces (`CL_…`, `CX_…`, `IF_…`,
    hasta 30 caracteres, también con un espacio de nombres delante) y los programas `SAPL…` y `SAPM…`. Llega al contenedor
    y a R2 como el resto de la huella. Lo del cliente con esas formas (`ZCL_…`, `YCL_…`, `ZCX_…`, `SAPLZ…`, `SAPMZ…`)
    **no entra** (decisión HUELLA-2 = 2b), y un error de ABAP con esa forma (`CX_SY_…`) sigue siendo error. Es la misma
    copia para la mesa y el correo *(`tools/soporte-sap/pruebas/huella.ts`: «lo estándar de SAP de una pila entra en
    objetos por su forma…», con la mesa leyendo un adjunto y su servidor aceptándolo)*.
  - *Brecha* (revisión 18): la forma no sabe si el nombre es de SAP. Un `CL_JUAN_PEREZ` escrito por cualquiera sale, como
    sale un `ZFI_JUAN_PEREZ`, y la clase local de una vista de Web Dynpro (`CL_V_<vista>_CTR`) lleva el nombre de la
    vista del cliente. Tampoco distingue un espacio de nombres de SAP (`/IWBEP/`) del de un cliente (`/ACME/`): una clase
    `/ACME/CL_…` sale como estándar (de un texto ya salía, como transacción; de una captura no salía, porque el catálogo
    no la confirmaba). Lo acotan que la forma es estrecha (el prefijo de SAP con su guion bajo, hasta 30 caracteres), que
    el experto ve la huella antes de correr el caso y puede quitar el adjunto, y que en el correo el resumen del agente
    no muestra los objetos (C1 reducido).
  - El laboratorio vive en memoria y se pierde al dormirse el contenedor. Lo que se guarda (los casos del experto, sus
    pasos, su retroalimentación y su correo) va a R2, en la jurisdicción de Estados Unidos, y solo lo lee la identidad
    del laboratorio. Vence a los 180 días (lo decide el laboratorio al firmar) o cuando el laboratorio lo borra. No tiene
    respaldo: su RPO y su RTO son desconocidos, y un borrado es definitivo.
  - No hay modelo, y el runtime pasa por la política de D7. El contenedor tiene salida a internet: cerrarla pide
    interceptar el TLS, y no se dio por bueno sin probarlo (brecha del C3).
  - El despliegue lleva su candado: sube la imagen del commit, revisada por dentro; la ubicación va fijada; no hay SSH,
    secretos en la configuración ni registros de las peticiones.
  - **Candidatos de una fuente externa** (revisión 12): la mesa enseña hipótesis de sapstack y el experto dice si son
    ciertas. El catálogo lleva su huella y el SHA del pin, y la mesa rechaza uno editado o de otro SHA. Lo que escribe el
    experto pasa los dos filtros y se guarda como propuesta, en el mismo almacén y con la misma retención; cada identidad
    ve solo lo suyo, y el mapa, con todas, solo existe para el laboratorio. Un número de nota (7 cifras) en un comentario
    lo rechaza el filtro: el candidato ya lleva el suyo.
  - **La web de BASIS** (revisión 13): el laboratorio captura en su máquina, fuera del repo, solo fuentes públicas que
    sus términos y su robots.txt dejan bajar en automático (el CVE List, KEV y SAP-docs, cada una por su SHA; NVD solo
    para saber qué CVE son de SAP); me.sap.com, la PAM, help.sap.com y support.sap.com se niegan siempre. La extracción
    se niega ante una copia que no está en su SHA o que fue alterada, y el generador, si una hipótesis repite ocho
    palabras seguidas de una captura. De una SAP Note solo entran el número, el título y el enlace. Un candidato de
    sapstack solo queda corroborado por una fuente que politica-cita admite (SAP Help o el número de una SAP Note). La
    mesa carga el catálogo web solo si su huella y su pin cuadran, y no sale a internet. La revisión de vigencia avisa
    del Patch Day siguiente, de un CVE de SAP posterior a la captura, de KEV con entradas de SAP y de un commit de
    SAP-docs, y no mueve el pin. Validar un candidato de la web es una propuesta, como uno de sapstack.
  - *Brecha* (revisión 13): SAP Help, el Patch Day de support.sap.com y la estrategia de mantenimiento no se capturan,
    así que la base no trae el procedimiento de cada tarea, las notas de seguridad sin CVE ni las fechas de fin de
    mantenimiento: los huecos están declarados por área. La URL de SAP Help de una página de SAP-docs se deriva de su
    loio y nadie la abre en automático. La prioridad de una nota se deriva de su CVSS con la escala de SAP.
  - **La conversación de la mesa** (revisión 14, parte 1): la mesa se monta en la capa común y gana una ranura de
    conversación que resuelve sin modelo, con el enrutador de intención de la capa. Solo pide a la API de la mesa, por
    las rutas que la puerta del Worker ya deja pasar, y con la identidad que pone el servidor: el caso que corre pasa los
    mismos dos filtros que el formulario, se guarda en el almacén de la mesa con la misma retención, y cada quien ve su
    mesa. Lo que escribe el experto en la conversación vive en la memoria de la pestaña y se va al recargar; en su
    navegador solo queda el estado de la guía, sin texto. Ningún texto del experto va a un proveedor de modelo: con uno,
    sería otra revisión (D7, con su asignación en C8). La mesa no lleva voz.
  - *Brecha*: un dato sin forma pasa el filtro, también en la conversación, y el experto puede contar el caso de un
    cliente suyo. Cloudflare ve el contenido, porque termina el TLS. El contenedor se fija en el este de Norteamérica,
    que puede incluir Canadá:
    Containers no ofrece una jurisdicción «us» (medido en wrangler 4.143.1). Un `wrangler deploy` a mano se salta el
    candado.

## 5. Decisión

**Mitigar** y operar **solo en laboratorio**.

Hay riesgos que **ninguna firma autoriza**, porque el daño cae sobre quien no firmó (límite de C5).
Para esos, firmar esta AISIA no basta: o un control los cierra, o el producto no los ofrece. Así
quedan hoy:

| Riesgo infirmable | Cómo queda |
|---|---|
| El dato personal de los empleados y de las contrapartes | Lo **reducen** los controles probados: anonimizador, cuarentena y el cerrojo de la base, que miran las mismas formas. No son cero fugas: **el producto no sale del laboratorio** sin medir el anonimizador sobre un corpus real (D9). |
| El dato del cliente en un proveedor de modelo | **No se ofrece** para lo crudo (D7, decidida): solo va a un modelo autohospedado, y la política lo exige en el código. Lo anonimizado o generalizado va a uno externo solo con su decisión C4. Hoy no hay modelo. Del correo de un dump solo sale su huella técnica, comprobada dos veces (revisión 16), a un reporte local; al agente, y por él al proveedor, solo llega el resumen con los nombres del cliente enmascarados (C1 reducido, ver «C1 reducido y D7»). De sus capturas, igual: las lee un OCR local y aislado, sin red, y de ellas solo sale su huella (revisión 17), también con lo estándar de SAP de la pila, que el resumen no muestra (revisión 18). Un motor de OCR externo para las capturas **no se ofrece**, ni con decisión C4. |
| El aviso de privacidad hacia los empleados del N3 | Es redacción legal pendiente: sin él, **el producto no opera con datos reales**. |
| El secreto del N3 en el núcleo | A medida por defecto. Al núcleo, generalizado y firmado por el superadministrador, y la base lo exige. |
| La prioridad de una incidencia de nómina | El piso en la base, sin depender del categorizador, y la prioridad que mide el SLA es la que fijó la base. El triage de un dump que llega por correo **no da prioridad** (revisión 16): dice «no evaluada» y marca el piso de nómina. |
| El SLA, que es dinero entre la consultora y su cliente | Fechas y actor de la base, primera respuesta de una persona, resultado desde los eventos, y pausa que dice qué pide y que el cliente reanuda él mismo. En modo despacho, la medición **no se ofrece** como evidencia independiente (el contrato lo dice). |
| La impugnación del cliente | La base: la queja no se reescribe ni se borra, y la resuelta no se reabre. |
| La resolución y el incumplimiento | Resolver es de una persona de la consultora, y el cliente lo impugna. Un incumplimiento ya ocurrido se queda aunque cambie la prioridad. |
| Lo que lee el laboratorio | Lo que la consultora escala, también en la app, y lo leído de un original con el acceso motivado. De los agregados, solo los de grupos de 3 clientes o más (D14). |
| El triage urgente cortado por presupuesto, o sin su evidencia | P1 y P2 pasan a una persona; nunca se cortan. |
| La restauración que toca a otros tenants | Por tenant, verificada antes del commit, y sin devolver lo borrado: la lista de bajas se aplica antes del commit. |
| El dato de terceros fuera de México | **Se dice y se puede evitar** (D10 y D12): el contrato y el aviso de privacidad dicen dónde viven los datos y quién los guarda, las copias salen cifradas a un tercero que no las lee, y quien exija México va por el modo despacho, con la base en la máquina de su consultora. Sin el aviso, el producto no opera con datos reales. |
| El dato de terceros que vive de más, o que vuelve | Los originales vencen por contrato y la base decide qué venció; al salir, lo del cliente se congela y se borra tras la gracia, con su export en la mano; el borrado llega a las copias en 12 meses como máximo. Sin N ni gracia en el contrato **no se borra nada**: el producto no ofrece un borrado que nadie fijó. |
| Una solución mal aplicada en el SAP de un N3 | **No se ofrece** (D6, decidida): el producto no se conecta a ningún SAP ni guarda sus credenciales. La aplica una persona, fuera del producto, con el control de cambios del N3, y la pantalla y el contrato dicen que el antes y el después son del simulador. |
| El conocimiento de una consultora usado para otra | A medida por defecto. Al núcleo común, solo generalizado y con el consentimiento vigente de la consultora y del cliente de origen (D1): la base lo exige. |
| Lo que escribe el experto, en un tercero | Lo **reducen** el filtro antes de llegar y antes de guardarse, lo que se le pide en pantalla, que de un archivo solo salga su huella técnica, leída en su navegador (revisión 15), con los errores de ABAP por su nombre exacto (revisión 16) y con lo estándar de SAP de una pila por su forma, sin lo del cliente con esas formas (revisión 18), y la identidad de Access: solo entran los correos de la lista, y lo guardado solo lo lee el laboratorio y vence. La conversación de la mesa no cambia nada de eso: no tiene modelo, solo habla con la API de la mesa y no guarda nada en el navegador (revisión 14, parte 1). No es cero: un dato sin forma pasa, y queda declarado. |
| Una hipótesis de un tercero que se vuelve regla | **Se evita**: el candidato va «al experto» siempre, la validación es una propuesta y la regla se firma en `tools/conocimiento` con una fuente citable, que sapstack no es. |
| Una fuente de la web vieja o secundaria tomada por buena | **Se evita** como la anterior: el candidato va «al experto», validar es una propuesta y una regla se firma con su cita. Además, solo corrobora una fuente que politica-cita admite, y la revisión avisa del Patch Day siguiente sin mover el pin. Que la base lo cubra todo **no** se promete: los huecos quedan declarados por área. |
| La redacción de SAP o sus términos, pasados por alto | **Se evita**: no se captura lo que el robots.txt o los términos de SAP cierran ni lo que pide S-user; de una SAP Note solo entran el número, el título y el enlace; y el generador se niega si una hipótesis repite ocho palabras de una captura. Lo protegido es la redacción, no los hechos (LFDA, art. 14, fr. I); esto no es asesoría legal. |
| Un dato real en la sección en vivo | Lo **reducen** el filtro del anonimizador antes del túnel y al llegar, que no haya adjuntos, el aviso permanente y el estado en memoria. No es cero: un dato sin forma pasa, y queda declarado. Solo entra quien el laboratorio invita. |

Para salir del laboratorio hacen falta:

- la cifra del plazo de respuesta del laboratorio en N1–N2, al cerrar GATE 3 (D13; las decisiones D1, D3, D6, D7, D8,
  D10, D12, D13 y D14 ya están tomadas);
- N y la gracia de salida en el contrato, decididas por el laboratorio con su asesoría legal, y la redacción legal del
  §14 (D8, DP-4);
- el job de respaldo del servidor, llevando la lista de bajas a todos los niveles (D8; con GATE 3);
- la redacción legal del §12 del contrato (conocimiento común) y quién puede consentir en cada organización;
- el anonimizador medido sobre un corpus real con consentimiento (D9);
- el tope de memoria del lector de PDF (H-22), recalibrado con el corpus real: hoy está cerrado con un tope de 32 MiB
  por documento, sacado de la memoria de la máquina;
- el aviso de privacidad hacia los empleados del N3, redactado y exigido en el contrato, con la transferencia de sus
  datos a Estados Unidos en el modo gestionado (D10);
- los veredictos reales, sembrados en `tools/conocimiento` con su firma (H-20): el candado ya impide arrancar con
  incidencias reales sin ellos, y la matriz sintética del laboratorio no pasa;
- GATE 3 cerrado en la máquina donde corre lo que opera el laboratorio (el N1, por D3), antes de comprometer
  disponibilidad: la ficha de servidor no dice «apto» sin él;
- el C3 y esta AISIA firmados.

Firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-10-10

Revisión 1 (D1), firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-10-10

Revisión 2 (D3), firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-10-10

Revisión 3 (D6), firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-10-10

Revisión 4 (D7), firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-10-10

Revisión 5 (D8), firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-10-11

Revisión 6 (D10), firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-10-11

Revisión 7 (D12), firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-10-11

Revisión 8 (D13 y D14), firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-10-11

Revisión 9 (H-20 y H-22), firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-10-11

Revisión 10 (la vitrina en Vercel y su sección en vivo, con el C3), lisagomez  Rol: responsable del proyecto  Fecha: 2026-10-12

Revisión 11 (la mesa del experto alojada en Cloudflare, con el C3), firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-10-22

Revisión 12 (una fuente externa de candidatos en la mesa: sapstack, con el C3), firmada por: lisagomez Rol: responsable del proyecto Fecha: 2026-10-22

Revisión 13 (SAP BASIS desde la web como candidatos de la mesa, con el C3), firmada por: lisagomez Rol: responsable del proyecto Fecha: 2026-10-24

Revisión 14, parte 1 (la mesa dentro de la capa común y su conversación, sin modelo), firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-10-26

Revisión 15 (los adjuntos del experto, leídos en su navegador, con el C3), firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-11-15

Revisión 16 (el triage de un dump que llega por correo, en local, y los errores de ABAP por su nombre), firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-11-16

Revisión 17 (las capturas de un dump por correo, con OCR local y aislado), firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-11-16
