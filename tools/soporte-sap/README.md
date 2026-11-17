# @tu-scope/soporte-sap

Soporte SAP de tres niveles para consultoras de AMS: tu equipo atiende a tus clientes con un agente que
categoriza, encuentra la solución conocida y la prepara, y con un laboratorio experto detrás; tú y tu
cliente ven los mismos números. En laboratorio: datos sintéticos, simulador en lugar de SAP y sin modelo.

## Qué hace

Lo que compra una consultora (N2) para atender a sus clientes (N3):

- **Triage con evidencia.** Cada incidencia llega con sus adjuntos (captura del error, spool en PDF, el
  XML del CFDI) leídos en local; el agente la categoriza por impacto y urgencia (ITIL) con esa evidencia y
  deja su razón y su traza sha256.
- **La solución conocida, preparada y verificada.** Si el grafo de conocimiento tiene la regla, un
  ejecutor prepara el plan y un supervisor, otro agente, lo comprueba contra el simulador; el plan llega a
  la sala A2A y lo aprueba **una persona**. Lo aprobado es exactamente lo que se aplica.
- **Lo que nadie sabía, aprendido sin exponer a nadie.** Sin regla, el caso entra anonimizado al sandbox
  (0 fugas en 277 casos, incluidas las 63 del revisor adversarial) y el experto del laboratorio lo enseña;
  sale una propuesta de regla y de CLI que firma el laboratorio.
- **SLA medido, no declarado.** Contratos N1–N2 y N2–N3 como datos versionados y un reloj con tramos de
  evidencia (corre, pausa en la espera del cliente, se reanuda).
- **Una sola versión de cada número.** Una capa semántica (dbt + MetricFlow, local) alimenta los tableros
  del laboratorio, de la consultora y del cliente, el SLA, el pricing y el chat: la misma métrica da el
  mismo número en todos.
- **Dinero y acciones.** Accionables con impacto proyectado en MXN (fórmula, supuestos y rango), un FODA
  donde cada punto cita su dato y un modelo de pricing por tier con el costo medido.
- **Onboarding de datos.** Mapea los exportes de la herramienta de tickets anterior al esquema
  contextual, limpia y enriquece con procedencia; entrada = limpias + revisión + descartadas.
- **El triage de un dump que llega por correo** (PRP-016, en local). `ss-triage --correo <carpeta>` lee
  el correo que bajó el Oráculo (su texto y sus adjuntos: CSV o `.txt`, Excel .xlsx y PDF con texto) y
  solo devuelve su **huella técnica** (transacciones, mensajes, objetos y errores de ABAP, la misma de la
  mesa del experto; el sufijo del include de una clase, `…====CM002` en la pila de llamadas, no cuenta
  como transacción ni como mensaje), lo que no leyó con su tipo y su motivo, y el triage en el sistema que nombra el
  correo (S/4HANA, ECC o los dos), sin prioridad ni parámetros y con tres avisos: matriz sintética, CLI no
  medido y D6. Lo pide el Oráculo con `atender`; el crudo llega por carpeta, nunca por argumento.
- **Las capturas de ese dump, con OCR local** (PRP-017). Con `TESSERACT_CMD`, `TESSDATA_PREFIX` y
  `LD_LIBRARY_PATH`, `ss-triage --correo` lee cada PNG, JPEG o WebP del correo (hasta seis) con el Tesseract
  de la máquina y el perfil «pantalla» del extractor, **dentro de `bwrap`**: sin red, sin ver `$HOME` salvo el
  Tesseract y `pytesseract` en solo lectura, ni el correo, sin escribir en disco, y muere con `ss-triage`. De la imagen sale su huella, con las transacciones
  confirmadas por el catálogo de la mesa (`VAO1` → `VA01`; una ambigua o de fuera, no), y un cuarto aviso.
  Con capturas reales, tras la revisión 17 de la AISIA (firmada el 2026-11-16).
- **La pila de llamadas en la huella** (PRP-018). De una pila de ST22, en texto o leída de una captura, entra también lo
  estándar de SAP por su forma y solo en su espacio de nombres: las clases, excepciones e interfaces `CL_…`, `CX_…` e
  `IF_…` (también con un espacio de nombres delante, `/IWBEP/CL_…`) y los programas `SAPL…` y `SAPM…`, en los objetos y
  después de los errores de ABAP y los nombres propios. Lo del cliente con esas formas (`ZCL_…`, `SAPLZ…`) no entra, lo
  que genera SAP (`/1BCWDY/…`) no sale, y lo estándar no elige transacción, mensaje ni módulo en el triage. Es la misma
  huella en la mesa y en el correo. Con correos, capturas o adjuntos reales, tras la revisión 18 de la AISIA (sin firmar: `docs/goals/soporte-sap-AISIA-revision-18-pantallas.md`).

### Qué no hace

- No toca un SAP real: implementa contra un **simulador**. Quién ejecuta en el SAP de un cliente y con qué
  acceso es una decisión abierta (D6).
- No aprueba nada solo: ni el agente ni el chat insertan una aprobación; lo impide la base (`as
  restrictive` y sin permiso a servicios) y una suite con sabotajes lo vigila.
- No pone precios ni cifras legales: precio, créditos, exclusiones y disponibilidad son parámetros por
  decidir; las metas de SLA de laboratorio citan una referencia pública o dicen «por decidir».
- No promete disponibilidad ni RPO/RTO antes de GATE 3.
- No llama a un modelo: el triage y el chat son deterministas; con modelo, el dato saldría del perímetro
  (D7, C4).
- Del correo de un cliente no devuelve el texto, ni el asunto, ni el nombre o las celdas de un adjunto, y
  no le da prioridad: la urgencia y el impacto los declara el cliente con palabras que no salen. Un PDF
  escaneado o un .xls viejo no se leen, ni una imagen sin el motor, sin `bwrap`, en GIF, TIFF o BMP, más
  de seis o sobre el tope de píxeles: se dicen con su motivo. Sin `bwrap` no hay OCR: no corre sin aislar.
- De una captura no saca el texto, ni un mensaje, error, nombre Z o nombre estándar que confirme: esos salen
  como los leyó el OCR. En el corpus de texto a pantalla completa sale el 78 % de los códigos (16 mal leídos en 33
  capturas); en el de la ventana de SAP GUI con la pila en una tabla, el 81 %, con lo estándar (47 mal leídos en 28);
  y de la pila de una captura real se leen el 61 % de las palabras (PRP-018). No manda una imagen a un motor externo.
- No mete en la huella lo del cliente con forma de SAP (`ZCL_…`, `SAPLZ…`), y por su forma deja pasar un nombre
  escrito como una clase de SAP (`CL_JUAN_PEREZ`): brecha declarada en la AISIA.

## Casos de uso

- **Una consultora con 20 clientes SAP** reparte su bandeja con la prioridad y la evidencia ya puestas, y
  resuelve lo repetido con el plan que ya verificó el supervisor.
- **Un cliente que impugna una prioridad** la ve calculada con su razón y la impugna; la resuelve su
  consultora, a su nombre.
- **El laboratorio recibe un dump por correo**: le pone la etiqueta y corre `atender` en el Oráculo; el
  reporte local le dice de qué transacción, mensaje y objeto se trata y si se parece a un caso de prueba.
- **Una consultora que migra de su herramienta de tickets** importa su historial con la cuenta cerrada y
  cada valor rastreable a su original.
- **El laboratorio que vende el producto** ve agregados por consultora y por tamaño, nunca la operación
  de un cliente que no se le escaló.
- **La renovación de un cliente**: salud de la cuenta y riesgo de baja (con su fórmula a la vista) y los
  accionables en MXN para la conversación.

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18` (`engines`); la capa semántica, Python 3.12 con `requirements.lock`
  (dbt-core 1.12.5, dbt-metricflow 0.15.0) instalado por `uv`.
- **Dependencias del sistema**: el núcleo, ninguna (el motor de reglas, el lector de documentos y el
  almacén se inyectan). Para leer imágenes, Tesseract local (`spa`; las capturas del correo, `eng`) y
  Python 3 con Pillow y `pytesseract`, y para las del correo además `bwrap`; para la capa semántica,
  Docker con `postgres@sha256:b0f9…` (el corredor lo levanta y lo tira).
- **CPU, GPU y memoria**: CPU de aplicación 0.518 ms por incidencia y OCR 0.29 s por página (medidos,
  2026-10-04, `medicion/estimado.json`); sin GPU. Una captura full HD por el perfil «pantalla», 1,27 s de
  media; un correo con una, 2,06 s por `ss-triage` y `bwrap`; una 4K, 4,6 s (2026-11-16,
  `evidencia/capturas.ts`, corpus sintético). La máquina por tamaño (S, M, L) se deriva en el SDD §14 y
  §15. Memoria: no medido.
- **Servicios externos**: ninguno en el laboratorio. En producción, Supabase (Auth, base y Storage) con la
  propuesta de esquema aplicada (no aplicada todavía).
- **Variables de entorno**: `SOPORTE_SAP_LABORATORIO` (solo laboratorio; `configura:deploy` la rechaza en
  producción), `TESSERACT_CMD`, `TESSDATA_PREFIX`, `LD_LIBRARY_PATH` (OCR local), `SS_DBT_VENV` (opcional)
  y, en el corredor de la capa semántica, `SS_PG_HOST`, `SS_PG_PORT`, `SS_PG_USER`, `SS_PG_PASSWORD`,
  `SS_PG_DB`.
- **Almacenamiento**: 23 tablas `ss_*` con RLS forzada y tres buckets privados (`ss-originales`,
  `ss-sandbox`, `ss-exportes`) con ruta por tenant y nombre por sha256 (`migraciones/propuesta-soporte-sap.sql`);
  respaldo por tenant con export lógico (SDD §13). Crecimiento por tamaño: SDD §14.
- **Salida del perímetro (C4)**: ninguna. Los documentos se leen en local, dbt y MetricFlow corren
  locales, el corredor apaga la telemetría y no hay modelo. Un motor externo de OCR se rechaza aun con
  firma: los tickets llevan datos de terceros (límite de C5).

## Estado

Laboratorio (`blueprint`): 148 pruebas propias en verde, la suite de la sala con sus sabotajes S1–S7, y
el recorrido de la app (`/soporte-sap`) con Playwright. Nada se ha desplegado ni expuesto; el esquema es
una propuesta probada en un Postgres efímero.

## Cómo está hecho

| Pieza | Dónde |
|---|---|
| Niveles, roles y tenencia; RLS y buckets | `migraciones/propuesta-soporte-sap.sql`, `pruebas/aislamiento.ts`, `pruebas/esquema.ts` |
| Triage, matriz sobre el grafo, simulador | `src/categoriza.ts`, `src/matriz.ts`, `src/simulador.ts` |
| Huella técnica (una copia: mesa y correo) | `src/huella.ts`, `src/lee-adjunto.ts`, `src/catalogo-mesa.ts`, `pruebas/huella.ts` |
| El correo de un dump (`ss-triage --correo`) | `src/correo.ts`, `src/sistema.ts`, `pruebas/correo.ts` |
| Sus capturas: OCR aislado y confirmación | `src/motor-pantalla.ts`, `src/confirma-ocr.ts`, `pruebas/ocr.ts`, `documentos/capturas-st22.mjs` y `ventana-st22.mjs`, `evidencia/capturas.ts` |
| Ejecutor → supervisor → sala | `src/enjambre.ts` (la sala es `tools/sala-a2a`) |
| Ingesta de documentos | `src/ingesta.ts` (el extractor documental se inyecta) |
| Anonimizador | `src/anonimiza.ts`, `src/lexico.ts`, `pruebas/_adversariales.ts` |
| Cadena de eventos | `src/cadena.ts` |
| Mapeo, limpieza y enriquecimiento | `src/mapeo.ts`, `src/limpieza.ts` |
| Capa semántica y corte | `semantica/` (dbt + MetricFlow), `src/corte.ts`, `src/superficies.ts` |
| Contratos SLA y reloj | `src/sla.ts`, `contratos/plantilla-contrato-sla.md` |
| Chat del HIL | `src/chat.ts` |
| Pricing, impactos y FODA | `src/pricing.ts`, `src/impactos.ts` |
| Respaldo por tenant y estimado | `src/respaldo.ts`, `src/estimado.ts` |
| CLIs (dry-run, «no medido») | `clis/` y `clis/manifiesto.json` |

Evidencias reproducibles: `node tools/soporte-sap/evidencia/<tema>.ts` (aislamiento, cadena, documentos,
anonimizacion, datos, estimado, respaldo, semantica, chat-sla, pricing, impactos) y
`node tools/soporte-sap/semantica/corre.mjs` para regenerar el corte. Diseño completo:
[`docs/SDD-soporte-sap.md`](../../docs/SDD-soporte-sap.md).
