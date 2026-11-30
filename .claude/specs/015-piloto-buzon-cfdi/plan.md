# Plan 015 — Piloto medido del buzón de CFDI recibidos

> Hace el papel del PRP para esta spec. Diagnóstico de forma: **LOOP**, un solo ejecutor. Casi todo lo
> que lee y revisa ya está construido en el extractor (specs 007 y 010), y el consentimiento y el
> borrado copian el patrón del reel. Lo nuevo es la arista que los junta en la máquina del despacho, más
> la medición.
>
> **Mapa de lo que existe, medido el 2026-10-06:**
> - el extractor lee el XML exacto (`./xml`, `leeCfdi40`), marca el sello como no verificado, coteja el
>   XML contra la representación impresa, devuelve confianza con evidencia por campo y trae la UI de
>   revisión (sin montar);
> - su servicio corre en una red sin salida;
> - **el buzón del ERP (5B.2) está especificado y sin código**;
> - **la lista 69-B no existe** en el repo.
>
> **Aprobado por el laboratorio el 2026-10-06.**
>
> **Enmienda del 2026-11-28 (RF-31 a RF-52 y RF-8 enmendado): aprobada por el laboratorio el mismo día.** Se
> construye en la fase 8b de las tareas, antes del checkpoint humano. Su plan está en la sección «Enmienda del
> 2026-11-28» de abajo, y su modelo de amenazas, en la del C3. Sigue siendo un **LOOP**, porque todo se apoya en
> piezas que ya existen.

## Módulos y requisitos que cubren

| Módulo | Dónde | RF |
|---|---|---|
| Despliegue en el despacho: la app, un Supabase autohospedado y el servicio del extractor (perfil `ocr`, red `interna`) | `docker-compose.yml`, `scripts/configura-deploy.mjs`, `docs/DEPLOY-HETZNER.md` | RF-6, RF-7 |
| Consentimiento por pyme: registro, retiro y borrado en cascada | `src/features/buzon-cfdi/` + migración (patrón del reel: se revoca con `revocado_en`, nunca se reescribe) | RF-1 a RF-5 |
| Ingesta del buzón, solo con consentimiento | la feature, montando `ZonaDeIngesta` del extractor | RF-1, RF-2 |
| Lectura: XML exacto, y OCR con evidencia | el servicio del extractor (`/extraer`, `/lote`) y `leeCfdi40` | RF-9, RF-10, RF-11, RF-15 |
| Cotejo del buzón: receptor igual a la pyme, folio fiscal único, XML contra impresa | la feature (las dos primeras son nuevas) y `corroboracion.ts` | RF-12, RF-13, RF-14 |
| Revisión y confirmación por CFDI, y exportación de los confirmados al sistema contable del despacho | la feature, montando `TablaDeRevision` | RF-16, RF-17 |
| Banderas 69-B con fuente y fecha | la feature: la lista pública fechada se importa | RF-18, RF-19 |
| Registro de tiempo por pyme y por mes, sin persona | la feature, en una tabla propia | RF-20, RF-21 |
| Cifras agregadas, con la pyme bajo seudónimo | la feature (exportación) | RF-8, RF-22, RF-30 |
| Parar, cerrar y borrar con constancia | la feature (patrón de `supresion.ts` y del reel) | RF-25 a RF-29 |
| «Costo actual» en el contrato | `src/features/a2a/BUSINESS_LOGIC.md` (y el del ERP según la duda 4) | RF-23, RF-24 |

## Decisiones, y lo que se descartó

- **El buzón del piloto es una feature de la app, no el 5B.2 del ERP.** El 5B.2 no tiene código y su
  pila técnica está bloqueada (D-03). Además, su diseño choca con la spec en tres puntos:
  - consulta el estatus en el SAT (choca con el RF-7);
  - genera pólizas automáticas por reglas (choca con el RF-16);
  - su bitácora registra quién hizo cada operación (choca con el RF-21).

  Lo que el piloto aprenda vuelve al 5B.2 como insumo. Esta spec **no cambia el ERP**.
- **El piloto no contabiliza: confirma y exporta.** Contabilizar ocurre en el sistema del despacho, con
  el archivo de los CFDI confirmados. El RF-16 se cumple porque nada llega a ese archivo sin
  confirmación, y la confirmación es **por CFDI**: no hay «confirmar todos».
- **Todo corre en la máquina del despacho.** La app, un Supabase autohospedado (imágenes pineadas por
  digest) y el servicio del extractor. `EXTRACTOR_RESPALDO` queda apagado, y `configura:deploy` lo
  comprueba. Descartado:
  - **el Supabase gestionado**, porque saca los datos del despacho y no tiene región en México (la misma
    D10 de Soporte SAP);
  - **un Postgres sin Supabase**, porque la seguridad del extractor se apoya en `auth.uid()` y habría que
    reescribirla.
- **El folio fiscal único y el receptor igual a la pyme se comprueban al entrar al buzón.** Usan los
  identificadores exactos que ya devuelve `leeCfdi40`. El núcleo del extractor no cambia: su detección
  de duplicados por contenido sigue igual.
- **La lista 69-B es un archivo público fechado que el operador importa.** No hay descarga automática,
  porque la red de los documentos no tiene salida. Se guarda la fuente y la fecha de la lista, y el tipo
  de la bandera no tiene campo de veredicto, como el `veredicto: null` del grafo.
- **El registro de tiempo es propio y sin columna de persona.** Las trayectorias no sirven: no llevan
  cliente por diseño y la ruta de Tesseract no registra nada. El formulario pide pyme, mes y horas, nada
  más. Las horas del mes previo se cargan igual.
- **La pyme va bajo seudónimo.** Es aleatorio por piloto, y la tabla de correspondencia vive solo en el
  despacho y se borra al cierre. Una prueba rechaza cualquier valor con forma de RFC o UUID en el archivo
  de cifras, igual que hace el verificador de trayectorias.
- **El borrado sigue los patrones existentes**: el retiro del reel y las lápidas de `supresion.ts`. Se
  borra el contenido y queda constancia, sin datos, de que existió.
- **Sin umbrales de confianza.** Rige el RF-11. El piloto **mide** la correlación entre confianza y
  error sobre el corpus real (spec 010, RF-9) **dentro del despacho**; solo sale la cifra. Ese corpus no
  se lo queda el laboratorio, así que el piloto no cierra el RF-24 de la spec 010.

## Modelo de amenazas (C3)

**Activos.** Los CFDI y lo leído de ellos (datos de pymes y proveedores); las cuentas del despacho; el
archivo de confirmados, que entra a su contabilidad; el archivo de cifras para el laboratorio.

**Fronteras.**
- navegador del despacho ↔ app, en su red o su VPS;
- app ↔ servicio del extractor, en la red `interna`, sin salida;
- despacho → laboratorio: solo el archivo de cifras;
- importación de la lista 69-B: entra, no sale.

| Atacante | Cómo muerde aquí | Control |
|---|---|---|
| O2 · Contraparte deshonesta | Un CFDI falso, o un PDF que no corresponde a su XML | El piloto no autentica (RF-15): manda el XML, y la discrepancia va a revisión (RF-14); nada se confirma sin una persona |
| O1 · Entrada maliciosa | Un documento con texto que intenta mover a quien lo lee | En el camino no hay ningún modelo de lenguaje: el lector de XML es determinista y Tesseract no ejecuta nada; los campos se validan por esquema |
| O3 · Fatiga de aprobación | El contador confirma en lote sin mirar | La confirmación es por CFDI, sin «confirmar todos», y un campo en revisión la bloquea (RF-17) |
| Fuga hacia el laboratorio | El archivo de cifras arrastra un RFC, un nombre o un folio | Seudónimo y prueba anti-fuga en la exportación (RF-8) |
| O5 · Cadena de suministro | Una imagen de Supabase o del extractor cambiada | Las imágenes van pineadas por digest; cambiar el pineo es un CDC |
| Exposición | La app queda abierta a internet desde el VPS del despacho | Se publica solo en su red o detrás de Caddy con sesión; ningún puente A2A queda expuesto (spec 010, RF-20) |

Un solo despacho es una sola organización: el RLS separa por organización, ninguna superficie usa
`service_role` (C7), y la persona del despacho ve a todas sus pymes, que es lo correcto.

### Enmienda del 2026-11-28: el estatus importado y la lista del art. 49 Bis

**Fronteras nuevas**, las dos de entrada:
- importación del estatus que el despacho consultó: entra un archivo y no sale nada;
- alta de una publicación del art. 49 Bis: la captura una persona a partir del DOF.

| Atacante | Cómo muerde aquí | Control |
|---|---|---|
| O1 · Entrada maliciosa | El archivo de estatus trae fórmulas, filas enormes o columnas cambiadas | Se valida por esquema y la importación es todo o nada, como la 69-B; nada del archivo se ejecuta ni sale en el CSV de confirmados |
| O2 · Contraparte deshonesta | Un proveedor no puede tocar el estatus, porque lo da el SAT. Lo que sí puede mentir es la impresa | No cambia: manda el XML (RF-9) y el estatus se casa por folio fiscal exacto (RF-33) |
| Error de quien importa | Un estatus pegado a otro CFDI o una consulta con fecha imposible | Solo el folio exacto (RF-33); lo que no casa o es anterior a la emisión no se asigna y se avisa (RF-34, RF-35); una fecha futura se rechaza; se guarda la huella del archivo |
| Error de quien captura el art. 49 Bis | Un RFC mal tecleado señala a otro proveedor (C4) | El RFC se valida con su formato, y antes de guardar la pantalla dice «esto marcará N CFDI de M pymes» y pide confirmar; la bandera lleva el oficio y la fecha para cotejar (RF-45) |
| O3 · Fatiga de aprobación | «Estatus no consultado» en todos los CFDI acostumbra a no leerlo | Es una línea que no bloquea (RF-38); lo que sí importa, «cancelado» o «no encontrado», va a revisión y bloquea (RF-39) |
| Certeza falsa (C4) | «Vigente» leído como «válido» o una fecha límite mal contada | Ningún estatus es veredicto (RF-40); no hay fecha límite calculada (RF-49); una prueba rechaza «válido», «deducible» y «fecha límite» en lo que se muestra |
| Fuga hacia el laboratorio | El tiempo de estatus arrastra un folio | Va en el mismo archivo de cifras, con el mismo guardián anti-fuga (RF-8) |

No se abre ninguna frontera de salida. El buzón no consulta al SAT (RF-32) ni vigila el DOF, así que la red de los
documentos sigue sin salida.

## Cobertura de los criterios de finalización

| Criterio | Cómo se cumple |
|---|---|
| Todos los RF con prueba en verde sobre corpus sintético | Las pruebas de la feature en un gate nuevo, `prueba:buzon` |
| Demo del flujo completo | Recorrido con Playwright: consentimiento → lectura → revisión → confirmación → cierre → borrado |
| Acuerdo, consentimiento, AISIA y C3 antes del primer documento real | Checkpoint humano en las tareas. El C3 es este plan; la AISIA, `plantillas/aisia.md` |
| Cifras, constancias y contrato al cierre | Fase final de las tareas |

## Gates y riesgos

- **El gate nuevo `prueba:buzon` es un CDC (C1)**, porque cambia el padrón de `.claude/gates.json`. Va
  con su entrada de bitácora y la firma del laboratorio.
- **Inventario**: el activo nuevo es la feature del buzón, cuyo dueño es el Extractor documental. Una
  unidad nueva pide `npm run inventario:vista`.
- **Riesgo · el peso del Supabase autohospedado** en la máquina de un despacho pequeño. `configura:deploy`
  mide la RAM real antes de prometer nada.
- **Riesgo · la duda 1** (el proceso manual en doble) invalida la medición si no se resuelve antes del mes
  previo.
- **Riesgo · el despacho no tiene máquina** (duda 5): el piloto no arranca hasta resolverlo.

## Las dudas abiertas de la spec, en el plan

| Duda | Qué hace el plan mientras sigue abierta |
|---|---|
| 1 · ¿El manual corre duplicado? | El checkpoint humano la exige resuelta antes del mes previo |
| 2 · ¿En qué plazo se borra? | El borrado es inmediato al pedirlo; el plazo solo cambiaría el aviso |
| 3 · ¿Basta una pyme? | La exportación lleva el número de pymes con los dos meses completos; el umbral lo pone el laboratorio |
| 4 · ¿Qué contrato recibe la cifra? | El del extractor seguro; el del ERP no tiene el campo, y añadirlo es decisión del laboratorio |
| 5 · ¿Qué pone el despacho? | `configura:deploy` dice si su máquina alcanza; sin máquina, el piloto no arranca |

## Enmienda del 2026-11-28: estatus ante el SAT y lista del art. 49 Bis

**Mapa de lo que existe, medido el 2026-11-28:**
- el patrón de importación fechada y todo o nada está construido para la 69-B (`buzon_importa_69b`, con fuente, fecha,
  huella y conteo de descartes), y su bandera no tiene campo de veredicto;
- el RF-17 lo exige la base: el disparador de `buzon_documentos` no deja pasar a `confirmado` un CFDI con un campo en
  `revisionHumana`, y un confirmado ya no cambia;
- el folio fiscal está en `buzon_documentos.uuid`, en mayúsculas y con su formato comprobado;
- las horas viven en `buzon_horas`, por pyme y por mes;
- el retiro borra los documentos de la pyme, y el cierre borra pymes y listas con `where true`;
- **no hay estatus ni lista del art. 49 Bis en ninguna parte del repo.**

| Módulo | Dónde | RF |
|---|---|---|
| Estatus importados, casados por folio y con fecha de consulta, fuente y huella del archivo | migración nueva + `services/estatus.ts` (puro, como `lista-69b.ts`) | RF-31, RF-33 a RF-35, RF-41 |
| El estatus «cancelado» o «no encontrado» bloquea la confirmación hasta que una persona lo revise | el disparador de confirmación, que suma esa condición a la del RF-17 | RF-39 |
| Lo que ve el contador: estatus con fecha y fuente, «estatus no consultado», banderas del art. 49 Bis con oficio, fecha, la nota y la regla del plazo | `revision-documento.tsx` | RF-36 a RF-38, RF-40, RF-44 a RF-49 |
| Alta de una publicación del art. 49 Bis: oficio, fecha de publicación en el DOF, fuente y RFC | migración nueva + `services/lista-49bis.ts` + un formulario junto a `importa-lista-69b.tsx` | RF-44 a RF-46 |
| Avisos de lo que llega después de confirmar | una vista calculada, sin tabla de avisos: confirmados con estatus posterior, y confirmados de un RFC publicado | RF-42, RF-43, RF-50 |
| Tiempo de estatus aparte | `buzon_horas` gana una columna propia, que puede ir vacía; las cifras la llevan | RF-51, RF-52, RF-8 |
| Retiro y cierre | los estatus caen en cascada con su documento; las importaciones y la lista del art. 49 Bis se borran al cierre, y la constancia los cuenta | RF-4, RF-27, RF-29 |

**Decisiones, y lo que se descartó:**
- **El estatus entra con dos formatos.** Uno es el archivo de metadatos de la descarga masiva del SAT, que el despacho
  ya tiene. El otro es un CSV mínimo (folio, estatus, fecha de consulta y fuente), que cualquier herramienta o una
  consulta a mano en el verificador del SAT pueden llenar. **El formato de los metadatos se mide sobre la
  documentación oficial o un archivo real antes de escribir el lector**, como se hizo con la 69-B. Si el formato no
  trae la fecha de la consulta, la declara quien importa, y en pantalla se ve que es declarada.
- **«No encontrado» solo sale del verificador**, porque los metadatos solo listan lo que el SAT tiene. El CSV mínimo
  lo admite.
- **La revisión del estatus es su propia marca.** El RF-39 no reescribe los campos del CFDI: el disparador también
  bloquea la confirmación mientras el último estatus sea «cancelado» o «no encontrado» y nadie lo haya marcado como
  revisado después de importarlo. La marca guarda cuándo se revisó, pero no quién (RF-21).
- **La publicación del art. 49 Bis se captura a mano.** Hasta la primera, del 2026-07-10, son pocos oficios, y el
  DOF no los da en datos abiertos. Leer el DOF solo sería código para un volumen que no existe; se revisa si las
  publicaciones crecen.
- **Los avisos se calculan y no se guardan.** Una tabla de avisos tendría que borrarse, deduplicarse y entrar en el
  cierre; una consulta sobre lo que ya está en la base da lo mismo.
- **La columna de tiempo de estatus puede ir vacía.** En el mes previo no se consultaba, y vacío no es cero.
- **Descartado: consultar el estatus desde el buzón** (RF-32), aunque sea con una consulta mínima. Abriría salida en
  la red de los documentos y sacaría datos de los proveedores (C4). El laboratorio eligió el camino a) el 2026-11-28.

**Gates y riesgos:**
- Las pruebas nuevas entran en `prueba:buzon`, con siembras que quitan cada regla: el bloqueo del RF-39, el casado
  por folio exacto, el rechazo de la fecha imposible y el texto sin veredicto. Si la `guarda` del gate en el padrón
  deja de describir lo que mide, ponerla al día es un CDC.
- `prueba:migraciones` aplica la migración nueva, y la guarda del buzón exige `where` en cada DELETE y UPDATE.
- **Riesgo · el formato de los metadatos.** Si medido no trae el estatus de cancelación, el despacho usaría solo el
  CSV mínimo, con más trabajo. Lo dice la tarea de formato antes de construir.
- **Riesgo · el art. 49 Bis cambia de forma.** Si el SAT empieza a publicar la lista en su portal en otro formato, la
  captura a mano sigue sirviendo y el lector se añade aparte.

**Las dudas nuevas de la spec, en el plan:**

| Duda | Qué hace el plan mientras sigue abierta |
|---|---|
| ¿Hay bajas de la lista del art. 49 Bis? | No hay forma de retirar una bandera; si las hay, se añade una situación «baja», como «Desvirtuado» en la 69-B |
| ¿Conteos de riesgo al laboratorio? | No se exportan: el RF-8 no los incluye y el RF-30 lo cierra. Si el laboratorio los pide, es otra enmienda |

## Aprendizajes

### 2026-10-07: `: ` dentro de un mensaje de `${VAR:?...}` rompe el YAML del compose
- **Error**: `${POSTGRES_PASSWORD:?falta POSTGRES_PASSWORD: corre ...}` no es YAML válido: el segundo `: ` abre un
  mapa. Lo cazó `prueba:buzon` al leer el compose. Docker tampoco lo habría aceptado.
- **Fix**: el mensaje va sin `: `, con paréntesis: `(corre scripts/despacho/llaves.mjs)`.
- **Aplicar en**: todo mensaje de variable obligatoria en un compose.

### 2026-10-07: el `roles.sql` oficial de Supabase corta la inicialización si falta un servicio
- **Error**: el `roles.sql` oficial cambia la contraseña de `supabase_functions_admin`, un rol que crea
  `webhooks.sql`. Sin ese script, el `ALTER` fallaba y cortaba el resto: storage se quedaba sin su contraseña
  (`28P01`) y las migraciones de la imagen no corrían. Por eso auth fallaba con «must be owner of function uid».
- **Fix**: `despacho/db/roles.sql` no lleva esa línea, y su cabecera dice por qué.
- **Aplicar en**: todo Supabase autohospedado recortado. Al quitar un servicio, se quita también lo que sus
  scripts de inicio dan por hecho.

### 2026-10-07: un identificador inválido desaparecía en silencio del buzón
- **Error**: el extractor no devuelve como campo un RFC que no pasa el dígito verificador: lo lista en
  `identificadoresInvalidos`. El buzón ignoraba esa lista, y el RFC del emisor se perdía sin aviso. Eso dejaba
  vacía la columna del CSV y habría dejado sin bandera 69-B al proveedor. Lo destapó el recorrido en el navegador,
  no las pruebas unitarias: su fixture no traía identificadores inválidos.
- **Fix**: `clasifica` mete cada identificador inválido como campo marcado para revisión, con lo leído y un aviso.
  Prueba nueva en `prueba:buzon`.
- **Aplicar en**: todo consumidor del extractor. Lo que el servicio separa en `identificadoresInvalidos` se lee
  también.

### 2026-10-07: Next 16 corta a 10 MB, sin error, el cuerpo de lo que pasa por `proxy.ts`
- **Error**: `proxyClientMaxBodySize` vale 10 MB por defecto y el cuerpo se trunca SIN fallar. Un CFDI puede pesar
  20 MB (el límite del extractor).
- **Fix**: `/api/buzon` no está en el matcher de `src/proxy.ts`, y cada ruta comprueba sesión, origen y pertenencia
  (`services/servidor/ruta.ts`).
- **Aplicar en**: toda ruta que reciba archivos de más de 10 MB.

### 2026-10-07: el Supabase real rechaza un DELETE sin WHERE, aunque vaya dentro de una función
- **Error**: el cierre fallaba solo en el Supabase real con «DELETE requires a WHERE clause» (código 21000). Su API
  carga `pg_safeupdate` en las sesiones de PostgREST, y la extensión alcanza también al SECURITY DEFINER disparado
  desde esa sesión. Las pruebas en PGlite pasaban, porque PGlite no la trae; lo cazó el recorrido.
- **Fix**: los borrados masivos llevan `where true`, explícito. Una guarda en `prueba:buzon` rechaza un DELETE o
  UPDATE sin WHERE en las migraciones del buzón, con su siembra.
- **Aplicar en**: toda migración de Supabase. La guarda solo mira las del buzón; extenderla a `prueba:migraciones` es
  cambiar un gate, y va con su propio CDC si el laboratorio lo quiere.

### 2026-11-28: redefinir una función en una migración nueva deja muertas las siembras de la vieja
- **Error**: la enmienda redefine la regla de confirmación, el retiro y el cierre. Cuatro siembras seguían sembrando en
  la definición vieja, la migración nueva la pisaba y la conducta no cambiaba: «la siembra no cayó». Ya había pasado en
  la fase 6, arreglado entonces con el nombre del archivo escrito a mano.
- **Fix**: `vigenteDe(funcion)` en `despacho-pglite.mjs` busca la última migración que la define, y las siembras la usan.
- **Aplicar en**: toda siembra sobre una función que una migración posterior pueda redefinir.

### 2026-11-28: el mismo folio puede estar en el buzón de dos pymes
- **Error**: el casado por folio guardaba un documento por folio. El XML del recorrido estaba en su pyme y, como
  «receptor ajeno», en otra; el estatus caía en el ajeno y el CFDI confirmado seguía diciendo «estatus no consultado».
  Las pruebas puras no lo veían: su fixture tenía un documento por folio.
- **Fix**: el estatus es del CFDI y va a cada documento con ese folio, salvo la impresa emparejada. Prueba nueva.
- **Aplicar en**: todo lo que case por folio: el índice único es por pyme y tipo, no global.

### 2026-11-28: el recorrido estaba roto en `main` por la guía de primer arranque
- **Error**: la guía de la capa (Brújula) abre un diálogo modal en una sesión nueva y se come los clics: el recorrido
  se cortaba en el primer clic tras entrar, con o sin la enmienda. Además, `recorrido.sh` copiaba solo `*.png` y las
  capturas salen en WebP desde aac59d69: cada corrida dejaba la carpeta sin capturas, en silencio.
- **Fix**: la guía se da por terminada en `localStorage` antes de cargar, como en los recorridos del banco y de
  Estratega 360; se copian `*.webp`; al cortarse queda una captura y las líneas de error de la app.
- **Aplicar en**: todo recorrido en el navegador sobre el layout principal.

### 2026-11-28: `prueba:buzon` se había comido su tope
- **Error**: con dos núcleos node corre los archivos de uno en uno, y cada prueba de base migraba de cero (~5,9 s, 2,4
  de ellos solo en arrancar PGlite). Con la enmienda la suite llegó a 137 s contra un tope de 120.
- **Fix**: el arnés guarda por archivo de pruebas la base migrada y la clona (~0,65 s). Para una siembra, la base hasta
  justo antes de la migración sembrada, y aplica desde ahí. 84 s con dos núcleos. El tope no se tocó.
- **Aplicar en**: toda suite sobre PGlite con migraciones; medir con `taskset -c 0-1` antes de subir pruebas.

### 2026-11-29: PostgREST corta en 1000 filas sin avisar, y PGlite no
- **Error**: el Supabase del despacho entrega como máximo 1000 filas por respuesta (`PGRST_DB_MAX_ROWS`), en 200 y sin
  decirlo. Importar el estatus leía todos los documentos de una vez: pasando de 1000, el «cancelado» de un folio de más
  allá salía como «el folio no está en el buzón», no se guardaba y no bloqueaba nada (RF-39). Lo mismo cortaba los
  avisos, el alcance del 49 Bis y, desde antes de la enmienda, lo que vuelve a captura manual al parar (RF-26) y las
  cifras del laboratorio (RF-8). Además, los ids del estatus iban todos en la URL: con cientos, el servidor la
  rechaza, el error se ignoraba y la pantalla decía «estatus no consultado». Las pruebas en PGlite no tienen ni el tope
  ni el largo de URL; lo cazó la revisión de la rama, no una prueba.
- **Fix**: `services/servidor/paginas.ts`: `todas` lee por páginas ordenadas por `id` hasta una página vacía y lanza
  si hay error; `enTandas` manda los `in` de cien en cien. Toda lectura del buzón que crece con los documentos pasa por
  ahí. `prueba-buzon-paginas.mjs` las corre contra `postgrest-falso.mjs`, que corta en 1000 y rechaza la URL larga;
  sin la paginación caen ocho de sus doce pruebas (contraprueba del 2026-11-29). El falso también rechaza una columna
  que la tabla no tiene: así se cazó un `id` pedido a `buzon_lista_69b_rfc`, cuya llave es compuesta.
- **Aplicar en**: toda lectura de Supabase que pueda pasar de 1000 filas, y toda lista de ids en un filtro `in`.
