# AISIA — la bitácora del grafo (propuesta sin firmar)

**La pregunta**: ¿a quién podemos dañar con lo que el grafo guarda y responde, sin que nadie nos ataque?

Hoy solo entran **datos sintéticos** (restricción del goal). Esta AISIA es la que tiene que estar firmada ANTES de que
una pregunta real llegue a la bitácora.

## 1. Partes afectadas

- **Clientes de la vertical `clientes`**: sus preguntas pueden describir operaciones propias (un gasto, una cláusula).
- **Terceros dentro de una pregunta de `soporte_sap`**: un caso de SAP puede traer datos de un cliente de la consultora.
- **Quien recibe el veredicto** (la vertical, el copiloto): actúa sobre él.

## 2. Daños posibles SIN atacante

1. **La bitácora guarda texto de terceros que no hacía falta guardar.** Hoy guarda la pregunta entera
   (`bitacora.enmascara` es la identidad).
2. **Recortar la pregunta rompe la reproducción.** Para reproducir hace falta la descripción del concepto: lo que se
   enmascare ya no se puede volver a evaluar igual. Enmascarar y reproducir tiran en sentidos opuestos.
3. **Retención sin plazo.** La bitácora es de solo añadir: nada caduca y nada se borra, tampoco a petición de un titular.
4. **Un veredicto viejo leído como actual.** Cada evaluación lleva su identidad y su fecha de corte, pero un consumidor
   puede ignorarlas.
5. **Pérdida.** La bitácora no se regenera del pin: si el volumen se pierde y no hay respaldo, se pierde la historia.

## 3. Severidad × probabilidad × reversibilidad

| Daño | Severidad | Probabilidad hoy | Reversible |
|---|---|---|---|
| 1. Texto de terceros guardado | alta (datos personales) | baja (solo sintéticos) → alta con datos reales | no: es de solo añadir |
| 2. Enmascarar rompe reproducir | media | segura en cuanto se enmascare | sí (decisión de diseño) |
| 3. Retención sin plazo | alta | segura con datos reales | no |
| 4. Veredicto viejo como actual | media | media | sí |
| 5. Pérdida sin respaldo | media | baja | no |

## 4. Mitigaciones

- **Hechas**: datos sintéticos solamente; la bitácora separada por vertical por rol y RLS (`test_postgres`); solo añadir
  impuesto por la base; ninguna fuente interna en lo guardado; identidad y corte en cada evaluación; Postgres solo en su
  red interna, sin puertos.
- **Por decidir antes de datos reales**: qué guarda `enmascara` (propuesta: categoría, importe y una huella de la
  descripción, y la descripción completa solo en `negocio`); un plazo de retención con su procedimiento, que tendrá que
  convivir con el solo añadir (p. ej. particionar por mes y archivar la partición vencida, con firma); el asiento de
  respaldo de abajo.

## 5. Decisión

**Mitigar.** Sin esta AISIA firmada no entra ninguna pregunta real. Cliente real en `soporte_sap` o `clientes`: además, el
límite de C5 (el daño a terceros no se acepta firmando, se rediseña).

## Asiento de respaldo (para `docs/FASE0-INFRAESTRUCTURA.md` §9.1 y `BUSINESS_LOGIC.md` §4)

| Activo | Dónde | Qué se respalda | RPO / RTO |
|---|---|---|---|
| Bitácora del grafo | volumen `grafo_pg`, esquema `bitacora` | `pg_dump -n bitacora` diario | **desconocidos** hasta cerrar el GATE 3 (restauración probada) |
| Conocimiento del grafo | esquema `conocimiento` | nada: se regenera del pin (`migra.py siembra`) | n/a |

**Aprobado por**:
