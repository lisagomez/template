# P-01 · Buzón de CFDI recibidos para el despacho contable

> El despacho deja de capturar a mano los CFDI que reciben sus pymes. **36** puntos, solidez
> **registrada**. Siguiente paso: `/new-app` con el despacho real (recomendado, no ejecutado).

## Usuario

El despacho contable que lleva la contabilidad de varias pymes mexicanas: el capturista y el
contador que cierran cada mes. Las pymes del despacho son terceros: sus CFDI pasan por aquí.

## La tarea que hoy le cuesta

Cada mes, por cada pyme, hay que capturar y conciliar los CFDI recibidos. En el ERP de la casa
entran a mano y su buzón no tiene código (D-21). El buzón del piloto **se construyó entero el
2026-10-07** con corpus sintético y está **varado en el checkpoint humano**: no hay despacho, ni
acuerdo, ni consentimiento, ni AISIA del piloto (D-23). La calidad del extractor sigue medida solo con
sintéticos (D-05), el OCR en CPU es lento (D-06) y las reglas fiscales del grafo no están verificadas
contra la fuente oficial (D-26, D-27).

## Cuánto le cuesta

**No medido.** Las horas de captura por pyme y mes son exactamente lo que el piloto iba a medir.
Hay un riesgo de método además: si la captura manual corre en doble durante el piloto, la cifra no
mide el buzón (D-24).

## Promesa

Los CFDI recibidos de cada pyme entran solos, leídos del XML exacto, con lo dudoso en una cola de
revisión humana. **No hace**: autenticar el CFDI (leer el XML no verifica el sello), descargar del SAT
con las credenciales del cliente (P-07, vetado) ni dar un veredicto fiscal sin regla verificada.

## Métrica de éxito

Horas de captura por pyme y mes, el mes previo (manual) contra el mes del piloto, en el mismo
despacho. Errores de captura detectados en la conciliación. Referencia: el registro de tiempos que el
despacho lleva antes de empezar (TAR-22 de la spec 015).

## Qué se recombina

- `TPL-piloto-buzon-cfdi`: el buzón del piloto, fases 1 a 8 construidas.
- `TPL-extractor-documental`: el lector exacto de XML, el OCR y la revisión humana.
- `TPL-erp`: el destino contable, donde hoy entran a mano.
- `TPL-grafo-conocimiento` y `TPL-conocimiento`: las reglas de deducibilidad (verificarlas antes de
  ofrecerlas como valor añadido).
- `TPL-feature-a2a`: el puente por el que otro agente pide extracciones (cerrado a partners).

**Falta construir**: nada para el piloto. **Falta decidir**: el despacho, su consentimiento, la AISIA
del piloto, la duda 1 de la spec (captura en doble) y la máquina donde corre.

## App o herramienta

Herramienta ya empaquetada más la app del piloto. Cambia el contrato del extractor
(`src/features/a2a/BUSINESS_LOGIC.md`), que se vuelve a firmar con el corpus real.

## Amenazas (C3)

Un CFDI malicioso o un PDF con instrucciones incrustadas que el OCR lea como texto. Quien tenga acceso
a la cola de revisión. El contenido del documento es dato, nunca instrucción.

## Terceros (C4)

Las pymes del despacho y sus proveedores: sus datos fiscales salen de su perímetro solo si el modo de
despliegue lo permite. Por eso el extractor corre en la máquina del despacho o en su VPS. Un veredicto de
deducibilidad mal fundado mueve impuestos de una pyme que no firmó: sin regla verificada, no hay
veredicto.

## Fuera de alcance

La descarga masiva del SAT (P-07), cobrar en el piloto, otros países.

## Siguiente paso

`/new-app` con el despacho elegido, para volver a firmar el contrato del extractor con su corpus
real y cerrar TAR-21. Es el paso humano que lleva parado desde el 2026-10-07: no hace falta otro plan.
