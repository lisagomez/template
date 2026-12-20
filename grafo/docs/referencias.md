# Referencias: qué se adopta y qué no

Tres sistemas que ya resolvieron partes de este problema: reglas con fuente, servidas por API y con decisiones
reproducibles. Se estudiaron antes de tocar el código, el 2026-12-16.

## OpenFisca: reglas como código con fecha, servidas por API

<https://openfisca.org/doc/> · <https://legislation.fr.openfisca.org/swagger>

Modela la legislación como variables y parámetros. Cada parámetro guarda **valores fechados**, y cada uno lleva su
`reference` a la norma. Cada cálculo se pide **para un periodo**. La Web API publica su propia especificación
OpenAPI (`/spec`) y cuelga de ella todo lo que consume (`/calculate`, `/parameters`, `/variables`).

**Se adopta:**
- **La fecha del hecho la elige quien pregunta.** El motor juzga con las reglas vigentes **a esa fecha**, no a la de
  hoy (RF-13). Si falta, se dice (`fecha_supuesta`).
- **El OpenAPI sale del servicio vivo.** El CLI se imprime de él, no de un documento escrito aparte.
- **Ninguna cifra sin su referencia**, como ya exige el contrato: `fuente_cita`, y `verificar: true` en los montos.

**No se adopta:** las fórmulas como código Python. Aquí la regla es **dato generado de la fuente única** y el motor es
genérico. Escribirlas en Python crearía una segunda fuente.

## Open Policy Agent: la bitácora de decisiones

<https://www.openpolicyagent.org/docs/management-decision-logs>

Cada decisión se registra con `decision_id`, la **revisión del bundle** de políticas que la tomó, la entrada, el
resultado y la hora. El registro sale de solo añadir. Antes de registrar se puede **enmascarar** la entrada con una
política propia (`system.log.mask`). Con la revisión del bundle, una decisión se puede reproducir.

**Se adopta:**
- **Cada evaluación de la bitácora guarda la identidad del conocimiento.** Es el equivalente de la revisión del
  bundle: `@tu-scope/conocimiento@0.4.0 sha256:…`. Reproducir exige esa misma identidad. Si el conocimiento cargado es
  otro, se dice, no se recalcula con otras reglas.
- **El registro es de solo añadir, y no por costumbre:** la base rechaza `UPDATE` y `DELETE` con el rol del servicio.
- **Un punto único de enmascarado** antes de guardar. Hoy guarda la entrada sintética tal cual. Qué se recorta de una
  pregunta real (texto de clientes, casos de SAP) lo decide la AISIA de la bitácora, y el código tiene un solo sitio
  donde aplicarlo.
- **Se guarda la respuesta publicada, no la interna.** Así ninguna fuente de un dominio interno entra en la bitácora.

**No se adopta:** el envío a un colector remoto. La bitácora vive en el Postgres propio, dentro del perímetro.

## Catala: la ley como código, con su texto al lado

<https://catala-lang.org/> · <https://hal.science/hal-03159939>

Cada bloque de código va pegado al artículo que implementa (programación literaria). La prioridad entre reglas se
declara con **lógica por defecto**: una excepción gana a la regla base porque lo dice, no por su posición en el
archivo.

**Se adopta:**
- **Ninguna prioridad implícita por orden.** Dos reglas vigentes que dictan veredictos distintos dan `conflicto`, sin
  veredicto. La rectora sale por fecha y, a igual fecha, por clave, explícito. En Hermes decidía el orden del seed
  (SDD §3).
- **Cada veredicto cita la regla que lo dicta** (`fuente`), salvo en los dominios de cita `interna`, donde la política
  de cita lo retiene a propósito.

**No se adopta:** un lenguaje propio y su compilador. La declaración de que una regla reemplaza a otra ya existe en el
contrato (`reemplaza` con `vigente_hasta` cerrado), y basta.
