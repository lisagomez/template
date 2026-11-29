# Tareas 015 — Piloto medido del buzón de CFDI recibidos

> Orden por fases del plan. Cada tarea cierra con evidencia pegada en la sesión, no con una promesa. Las
> fases 2 a 8 se construyen y prueban con corpus **sintético**. Ningún documento real entra antes del
> checkpoint de la fase 9.

## Fase 1 — Spec, plan y tareas

- [x] **TAR-1 · Spec aprobada** por el laboratorio el 2026-10-06, con cinco dudas abiertas.
- [x] **TAR-2 · Plan y tareas aprobados** por el laboratorio el 2026-10-06. `npm run verifica:specs`:
      136/136; `npm run validate`: 30/30 gates activos.

## Fase 2 — Despliegue en el despacho

- [x] **TAR-3 · Supabase autohospedado en el compose**, con imágenes pineadas por digest y la app en la
      red `interna`. Prueba: con el compose arriba, ningún servicio de documentos tiene ruta a internet.
      Hecho el 2026-10-07 en un archivo propio, `docker-compose.despacho.yml`, con db, auth, rest y storage, y
      Caddy como pasarela. Prueba en vivo con datos sintéticos:
      - desde auth, storage, la base y un contenedor nuevo en `frente` o en `interna`: **no sale**; desde Caddy
        y desde `web`, sí;
      - a través de Caddy, el operador da de alta una cuenta (200), el autorregistro se niega
        (`signup_disabled`), el inicio de sesión da un token `authenticated`, y rest y storage responden 200;
      - el dominio resuelve a Caddy desde `frente`, sin salida;
      - en reposo: base 86 MB, storage 106, rest 25, auth 11 y Caddy 17.
- [x] **TAR-4 · `configura:deploy` para el despacho**: mide la RAM, comprueba que `EXTRACTOR_RESPALDO`
      está apagado y rechaza un `SUPABASE_URL` gestionado. Prueba con el caso malo de cada uno.
      Hecho el 2026-10-07: se activa con `DESPLIEGUE=despacho` (`scripts/despacho/reglas.mjs`), y
      `scripts/despacho/llaves.mjs` genera los secretos sin imprimirlos. `prueba:buzon` da 26 en verde, con 7
      siembras del perímetro y 11 del `.env` y de la máquina.

## Fase 3 — Consentimiento y buzón

- [x] **TAR-5 · Migración del buzón**: pymes, consentimientos (se revocan, nunca se reescriben) y buzón
      por pyme, con RLS por organización. Ninguna policy usa `service_role`.
      Hecho el 2026-10-07 (`supabase/migrations/20261007100000_buzon_cfdi.sql`). Dos decisiones del camino:
      - **esquema propio, no el del extractor**: la persistencia del extractor guarda quién corrigió cada campo
        (`versiones_de_campo.autor`), y eso chocaría con el RF-21; el extractor se usa como servicio de lectura;
      - **la organización es la lista de miembros del despacho**, porque un despliegue es un despacho.

      Las políticas usan una función SECURITY INVOKER: no hace falta ninguna SECURITY DEFINER expuesta.
      `prueba:migraciones`: 5 migraciones en verde.
- [x] **TAR-6 · Ingesta solo con consentimiento** (RF-1, RF-2): un documento de una pyme sin
      consentimiento no se lee y avisa.
      En la base (2026-10-07): sin consentimiento vigente, el RLS rechaza el documento. **El aviso en pantalla
      va en la fase 4**, con la zona de ingesta.
- [x] **TAR-7 · Retiro del consentimiento** (RF-3 a RF-5): deja de leerse, se borra lo suyo con
      constancia y sale de las cifras.
      En la base (2026-10-07): revocar dispara un SECURITY DEFINER sin EXECUTE para nadie. Borra los documentos
      de la pyme y escribe la constancia, que ningún miembro puede inventar ni borrar. Un consentimiento revocado
      no se des-revoca. **Salir de las cifras (RF-5) va en la fase 6**, donde nacen las cifras.
      `prueba:buzon`: 13 pruebas de comportamiento en PGlite (miembro, ajena y anónimo), con 3 siembras que
      quitan cada regla y exigen que la conducta cambie. El gate pasa a 39.
      **Y sobre el Supabase real** (el stack de la fase 2, con datos sintéticos): las 5 migraciones del repo se
      aplican. Por la API REST, a través de Caddy, como contadora miembro:
      - documento sin consentimiento: 403 (RLS);
      - reescribir el consentimiento: 403;
      - revocar: 200, y después 0 documentos y la constancia con 1 borrado;
      - inventar una constancia: 403; un anónimo: 401;
      - la función del disparador no existe como RPC (404).

## Fase 4 — Lectura, cotejo, revisión y confirmación

- [x] **TAR-8 · Lectura por el servicio del extractor**: manda el XML (RF-9); sin XML, confianza y
      evidencia por campo (RF-10); lo que solo sale de una imagen va a revisión (RF-11); se ve «sello no
      verificado» (RF-15).
      Hecho el 2026-10-07 con `extraeConElServicio` de `src/features/a2a`, sin importar el `dist` del extractor.
      **El consentimiento se comprueba ANTES de llamar al extractor (RF-1)**: sin él, el extractor ni se llama.
      Un identificador que no pasa su validación entra marcado para revisión, en vez de perderse.
- [x] **TAR-9 · Cotejo al entrar al buzón**: receptor igual a la pyme (RF-12), folio fiscal único por
      buzón (RF-13) y discrepancia entre XML e impresa a revisión (RF-14).
      En la base (`20261007120000_buzon_lectura.sql`): el folio entra una vez por tipo; no se confirma con un
      receptor ajeno. El emparejamiento XML↔impresa (uuid, RFC, total) lo hace la app.
- [x] **TAR-10 · Revisión y confirmación por CFDI**: monta `TablaDeRevision`, sin «confirmar todos»;
      un campo en revisión bloquea la confirmación (RF-16, RF-17).
      **Desviación declarada: revisión propia, no `TablaDeRevision`.** Esa tabla marca por umbral de confianza
      (contra el RF-11 y la decisión de no fijar umbrales), y sus botones de «Eliminar» y «predeterminada» no se
      pueden ocultar. La base exige el RF-17 aunque se llame a la API a mano. Lo confirmado ya no cambia.
- [x] **TAR-11 · Exportación de confirmados** para el sistema contable del despacho. El formato lo
      decide el despacho elegido: hasta entonces, un CSV con los campos del CFDI.
      Solo lo confirmado, cada folio una vez (manda el XML) y sin fórmulas ejecutables.

      **Evidencia de la fase 4** (2026-10-07):
      - `prueba:buzon` sube a 62 pruebas: 8 de la base, 2 de ellas siembras, y 15 de la lógica y del orden de la
        ingesta;
      - **recorrido en el navegador contra el stack real**, con el Supabase del despacho, el servicio del
        extractor con Tesseract y la app (`scripts/buzon/recorrido.mjs`): **15 de 15 pasos**. Entre ellos, el
        RF-17 por la pantalla y por la API a mano (la base lo rechaza), y el folio repetido, el receptor ajeno, el
        CSV y el retiro que borra.

      **Desviación declarada: tampoco se monta `ZonaDeIngesta`.** Exigiría construir el `dist` del extractor antes
      de `next build`, y la imagen de la app no lo hace. Un selector de archivos sube de uno en uno.

## Fase 5 — Banderas 69-B

- [x] **TAR-12 · Importación de la lista pública fechada** (RF-18): se guardan la fuente y la fecha de
      la lista, y se marca al proveedor que aparece en ella.
      Hecho el 2026-10-07 (`20261007140000_buzon_lista_69b.sql`, `services/lista-69b.ts`). Formato medido sobre el
      listado real: Latin-1, la fecha en el preámbulo («actualizada al…»), 14,234 filas. Diseño:
      - **la fecha la pone el propio listado**, no quien importa; se guarda solo el RFC y la situación;
      - **un RFC puede tener varias situaciones** (82 de ellos, p. ej. «Definitivo» y «Sentencia Favorable») y se
        guardan todas;
      - **la importación es una sola llamada a la base**, todo o nada;
      - las filas de relleno (91 «RFC» sin un solo dígito) se descartan y se cuentan.

      **Escala, medida en el recorrido:** el listado real completo, 14,110 entradas, entra en 1-2 s en un stack
      desechable que después se borró.
- [x] **TAR-13 · Sin veredicto** (RF-19): el tipo de la bandera no tiene campo de veredicto, y una
      prueba rechaza cualquier texto de «no deducible» o de «riesgoso».
      **Decisión del laboratorio (2026-10-07):** todas las situaciones se ven tal cual las publica el SAT.
      - «Presunto» y «Definitivo» van resaltados;
      - «Desvirtuado» y «Sentencia Favorable» van sin alerta y diciendo que el contribuyente desmontó la presunción,
        para no señalar de más a quien salió limpio (C4).

      `prueba:buzon`: 10 pruebas nuevas, con un listado SINTÉTICO que imita el formato real. Recorrido: 20 de 20
      pasos, con la bandera en pantalla, su fuente y su fecha, y «No es un veredicto».

## Fase 6 — Medición

- [x] **TAR-14 · Registro de tiempo** por pyme y por mes, sin persona (RF-20, RF-21). Prueba: la tabla no
      tiene ninguna columna que identifique a quien capturó.
      Hecho el 2026-10-07 (`20261007160000_buzon_medicion.sql`). El registro es el mismo formulario los dos meses.
      Los CFDI del mes previo los declara el despacho, porque se capturaron a mano; los del mes del piloto los
      cuenta el buzón. Sin consentimiento no se registran horas. **Revocar borra también las horas**, y la
      constancia las cuenta: así la pyme sale de las cifras por construcción (RF-5, que quedó pendiente de la
      fase 3). La prueba de RF-21 de la fase 3 ya recorre la tabla nueva.
- [x] **TAR-15 · Cifras agregadas** con seudónimo (RF-8, RF-22, RF-30), y una prueba anti-fuga que
      rechaza valores con forma de RFC o UUID en el archivo.
      Hecho el 2026-10-07 (`services/medicion.ts`).
      - **La proporción de pendientes (RF-22)** es la de los CFDI recibidos en el mes del piloto que no estaban
        confirmados al cerrarlo. No cuentan ni el receptor ajeno ni la impresa de un XML.
      - **El guardián contra fugas va en la propia salida:** si el texto lleva algo con forma de RFC, de folio o de
        correo, la ruta no lo entrega.
      - `prueba:buzon`: 10 pruebas nuevas, con siembras de consentimiento y de fuga.
      - **Recorrido: 23 de 23.** Registra horas de los dos meses, sale una pyme completa, el CSV lleva solo el
        seudónimo y números, y tras revocar la pyme sale de las cifras.

## Fase 7 — Parar, cerrar y borrar

- [x] **TAR-16 · Parar el piloto** (RF-25, RF-26): cada CFDI del mes queda confirmado o en la lista de
      vuelta a captura manual, sin ninguno perdido.
      Hecho el 2026-10-07 (`20261007180000_buzon_cierre.sql`, `services/cierre.ts`, `/buzon/cierre`).
      - El piloto solo avanza: activo → parado → cerrado.
      - Parado, la base no deja entrar ningún documento, y la app lo comprueba ANTES que el consentimiento para que
        el aviso diga lo que pasa. Las horas aún se pueden completar.
      - La lista para captura manual lleva todo lo no confirmado; el receptor ajeno va marcado.
- [x] **TAR-17 · Borrado al cierre** (RF-27 a RF-29): borra todo lo generado, no toca los originales y
      deja constancia sin datos.
      Cerrar solo se puede desde parado, y la pantalla exige marcar antes que se descargaron la lista y las cifras
      (RF-30). Un SECURITY DEFINER sin EXECUTE para nadie borra pymes, consentimientos, lecturas, horas y
      listados, y deja la constancia. Quedan las cuentas y las constancias. Los originales nunca se guardaron.
      **Hallazgo del Supabase real:** su API carga `pg_safeupdate`, que rechaza un DELETE sin WHERE incluso dentro
      del SECURITY DEFINER. PGlite no la trae, así que las pruebas pasaban y el recorrido falló. Los borrados llevan
      `where true`, y una guarda nueva en `prueba:buzon` rechaza un DELETE o UPDATE sin WHERE en las migraciones del
      buzón, con su siembra.

      `prueba:buzon`: 10 pruebas nuevas (92 en total). **Recorrido contra el stack real: 29 de 29.**

## Fase 8 — Gate y demo

- [x] **TAR-18 · Gate `prueba:buzon` en `validate`**. **CDC (C1)**: entrada en la bitácora con la firma del
      laboratorio. **Adelantado a la fase 2** (2026-10-07): el padrón pone en rojo un archivo de pruebas que
      ningún gate corre, así que el gate entra con su primera prueba. CDC firmado el 2026-10-07 («capa A basta»). Las
      pruebas de las fases siguientes se suman a este mismo gate. Su `guarda` en el padrón describía solo la fase 2:
      se puso al día en un solo CDC al cerrar la fase 8 (2026-10-07), no uno por fase.
- [x] **TAR-19 · Recorrido con Playwright** del flujo completo sobre corpus sintético, con capturas.
      Hecho el 2026-10-07: `npm run recorrido:buzon` (`scripts/buzon/recorrido.sh`) lo hace todo con un comando.
      Levanta un stack desechable del despacho, aplica las 9 migraciones, da de alta una cuenta sintética, arranca
      el extractor y la app, corre los **29 pasos** y lo borra todo: contenedores, volúmenes y secretos. Capturas y
      pasos en `recorrido/`. No es un gate, porque necesita Docker.
- [x] **TAR-20 · Inventario y contrato**: el activo de la feature, con dueño el Extractor documental, y
      `npm run inventario:vista`.
      `TPL-piloto-buzon-cfdi` entra en la fila del Extractor documental del índice del portafolio. El contrato del
      extractor dice que su «Costo actual» se medirá con este piloto (RF-23, RF-24).

## Fase 8b — Enmienda del 2026-11-28: estatus ante el SAT y lista del art. 49 Bis

> Sale de la enmienda de la spec (RF-31 a RF-52 y RF-8 enmendado) y de la sección del mismo nombre en el plan, aprobados
> por el laboratorio el 2026-11-28. Va
> antes del checkpoint humano y con corpus sintético, como las fases 2 a 8. Las tareas siguen en TAR-25 para no
> renumerar las de las fases 9 y 10, que se citan desde fuera.

- [x] **TAR-25 · Formatos medidos antes de escribir un lector** (2026-11-28, con fuentes primarias):
      - **Metadatos de la descarga masiva** (WS v1.5): separador `~` sin entrecomillado (manual del SAT), encabezado
        de 12 columnas `Uuid~RfcEmisor~…~Estatus~FechaCancelacion`, fin de línea CRLF con saltos sueltos DENTRO de los
        nombres. `Estatus` 1 vigente y 0 cancelado (catálogos de dos librerías; ningún renglón real con 0 a la vista).
        **El archivo no trae la fecha de la solicitud**, ni la traen las respuestas del servicio: la declara quien
        importa. Si la solicitud omite `EstadoComprobante`, el SAT entrega solo vigentes: lo que no viene no prueba
        nada. La codificación no se pudo medir sin un archivo real: se detecta (UTF-8 o Latin-1).
      - **Verificador** (`ConsultaCFDIService`): `Estado` es «Vigente», «Cancelado» o «No Encontrado» (el último,
        medido con datos ficticios). Su `ValidacionEFOS` es del 69-B, no del 49 Bis.
      - **Art. 49 Bis en el DOF**: primera publicación el 2026-07-10
        (https://dof.gob.mx/nota_detalle.php?codigo=5793257&fecha=10/07/2026). Cada oficio trae un anexo con RFC,
        nombre, oficio de resolución y fechas de notificación, **sin folios, periodo ni montos**: la bandera solo
        puede ir por RFC. Al 2026-11-28, 16 oficios con 16 contribuyentes. El número de oficio se parece al de las
        listas del 69-B: se buscan por «fracción X del artículo 49 Bis». En datos abiertos del SAT no está.
      La nota completa, con citas, quedó fuera del repo (en el scratchpad de la sesión): aquí va lo que decide.
- [x] **TAR-26 · Migración del estatus y del art. 49 Bis** (`20261128100000_buzon_estatus_49bis.sql`): estatus casados
      por documento, importaciones con fuente, fecha declarada o no y huella, la marca de revisado que pone la base
      una sola vez, las publicaciones del art. 49 Bis por RFC (desde 2026, nunca del futuro) y `horas_estatus` en
      `buzon_horas`, que puede ir vacía. Redefine la regla de confirmación, el retiro y el cierre, y la constancia
      cuenta lo nuevo. `prueba:migraciones` en verde.
      **Las siembras se apuntan a la definición VIGENTE** (`vigenteDe` en `despacho-pglite.mjs`): al redefinir tres
      funciones, cuatro siembras viejas dejaron de sembrar. Ya había pasado en la fase 6.
- [x] **TAR-27 · Importar el estatus** (`services/estatus.ts`, `servidor/estatus.ts`, `/api/buzon/estatus`): el
      lector se elige por el contenido (metadatos del SAT o CSV mínimo); casa por folio exacto; lo que no casa, lo
      anterior a la emisión, lo futuro y lo que trae dos estatus distintos no se asigna y se cuenta con su motivo.
      **El estatus va a cada documento con ese folio**: lo cazó el recorrido. El mismo folio estaba, como «receptor
      ajeno», en el buzón de otra pyme, y con un documento por folio el estatus caía en el ajeno.
- [x] **TAR-28 · El bloqueo del RF-39**, en la base: con el último estatus «cancelado» o «no encontrado» sin marca,
      no se confirma, tampoco por la API a mano. Siembra que quita la condición: se confirmaría.
- [x] **TAR-29 · Lo que ve el contador** (`revision-documento.tsx`): estatus con fecha, fuente y «fecha declarada»
      si lo es; «estatus no consultado» sin bloqueo; la discrepancia entre estatus; la bandera del art. 49 Bis con
      oficio, fecha del DOF, la nota y la regla del plazo. Pruebas: ningún texto dice «válido», «deducible», «fecha
      límite», «vence el» ni «a más tardar».
- [x] **TAR-30 · Alta de una publicación del art. 49 Bis** (`alta-49bis.tsx`, `/api/buzon/lista-49bis`): primero el
      alcance («esto marcará N CFDI de M pymes»), después guardar; RFC con formato y sin repetir.
- [x] **TAR-31 · Avisos tras confirmar** (`services/avisos.ts`, `avisos-tras-confirmar.tsx`): calculados, sin tabla.
      La contabilidad y el CSV de confirmados no cambian.
- [x] **TAR-32 · Tiempo de estatus**: columna aparte en el registro y al final del CSV de cifras (`horas_estatus`),
      vacía en el mes previo; el guardián anti-fuga sigue igual.
- [x] **TAR-33 · Recorrido e inventario** (2026-11-28):
      - `prueba:buzon`: **150 pruebas en verde** (113 antes de la enmienda; 37 nuevas), en **84 s con dos
        núcleos**. Había llegado a 137 s contra un tope de 120: el arnés ahora clona una base ya migrada en vez de
        migrar en cada prueba (ver aprendizajes del plan);
      - **recorrido contra el stack real: 42 de 42 pasos** (eran 29), con las capturas `08b` a `08e`;
      - `TPL-piloto-buzon-cfdi` cubre la migración nueva; `inventario:vista` al día.

## Fase 9 — Checkpoint humano (sin código)

- [ ] **TAR-21 · Antes del primer documento real**:
  - fase 8b cerrada (enmienda del 2026-11-28);
  - despacho elegido;
  - su máquina medida (duda 5);
  - duda 1 resuelta;
  - acuerdo del piloto firmado;
  - consentimiento escrito de al menos una pyme;
  - AISIA del piloto firmada (`plantillas/aisia.md`).

## Fase 10 — Piloto y cierre

- [ ] **TAR-22 · Mes previo**: el despacho registra el tiempo de captura manual por pyme.
- [ ] **TAR-23 · Mes del piloto**: buzón en uso, con el mismo registro de tiempo.
- [ ] **TAR-24 · Cierre**:
  - cifras entregadas al laboratorio;
  - constancia de cada borrado;
  - «Costo actual» en el contrato, con cifra y fuente (RF-23) o «desconocido» con el motivo (RF-24).
