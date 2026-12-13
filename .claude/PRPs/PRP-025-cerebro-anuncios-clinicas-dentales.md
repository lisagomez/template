# PRP-025: El cerebro analítico de anuncios para clínicas dentales: propone, se aprueba una por una y se mide

> **Estado**: APROBADO el 2026-12-06 por el laboratorio, con la propuesta de cada una de las nueve preguntas
> **Fecha**: 2026-12-06
> **Proyecto**: Growth NOVA (`tools/growth-nova`), con términos nuevos en `tools/glosario-meta`. No toca
> `tools/clinica-dental`: aquel es el portal del paciente y aquí no entra ningún dato de un paciente.
> **Spec**: no hay una nueva. El análisis que el cerebro lee ya tiene su QUÉ en la spec 019 (RF-97 a RF-105 y RF-129 a
> RF-132), y los modos de operación en RF-72 a RF-77. **El QUÉ del cerebro se acuerda aquí**: propuestas, aprobación
> una por una, orden y seguimiento. Si llega a la plataforma, se escribe como enmienda de la spec 019 (pregunta 7).
> **Prototipo**: el «Prototipo: cerebro analítico de anuncios para clínicas dentales», un artefacto de claude.ai de otra
> persona que el laboratorio compartió el 2026-12-06 en cinco capturas. Transcrito y revisado en
> `docs/goals/growth-nova-cerebro-prototipo.md`. Lo que este PRP toma de él y lo que corrige está en «Lo que trae el
> prototipo y cómo lo toma este PRP». El laboratorio pidió además que el cerebro sea **dinámico, propositivo y
> accionable cuando se apruebe la propuesta**.
> **CDC aplicable**: **sí, de radio herramienta y con la capa A**, por el precedente del 2026-11-29: las reglas del
> supervisor de Growth NOVA (`reglas/growth.json`) entraron por CDC aunque no tienen modelo. El catálogo de propuestas
> (`catalogo/propuestas.json`) decide qué se le recomienda a un cliente que mueve dinero, así que cambiarlo cambia la
> conducta del agente. No cambia modelo, skill de `.claude/skills/`, prompt, `settings.json`, `.mcp.json` ni
> `.claude/gates.json`. **El CDC crece** si se cablea un narrador con modelo, si el paquete lleva instrucciones para el
> modelo del cliente (AISIA de datos reales §4) o si la calibración se vuelve un gate del padrón.
> **Relación con el PRP-024**: se construye encima. No cambia una cifra de los tres análisis, y sus huellas tienen que
> salir idénticas antes y después. Suma una skill de solo lectura y dos comandos del laboratorio.
> **Relación con el PRP-020, fase 17**: aquí solo existe el modo manual (RF-73). Los modos mixto y agente, y escribir
> en Meta, siguen en la fase 17 y en la revisión de la AISIA.

---

## Objetivo

Que Growth NOVA, sobre los tres análisis de anuncios del PRP-024, **proponga** a una clínica dental qué hacer con sus
anuncios de Meta. Cada propuesta lleva su evidencia, su efecto esperado con rango, sus banderas y la cifra que la
refutaría. La clínica **aprueba o rechaza cada una por separado y por escrito**, y una propuesta aprobada se vuelve una
**orden concreta** que la clínica ejecuta en Meta (modo manual). Con cada export nuevo, el cerebro **se rehace**: dice
si cada orden se aplicó y si dio lo que se esperaba según la regla fijada al aprobarla, y deja sin efecto lo que ya no
se sostiene. Todo es determinista, sin modelo, en `127.0.0.1`, por workspace y reproducible con `verifica`. Se
construye con clínicas sintéticas, y el laboratorio lo ve en **una vista como la del prototipo**. La vista se rehace
con cada semana de datos, propone con el semáforo del prototipo (actuar, vigilar, esperar) y deja decidir cada
propuesta desde ahí.

## Por Qué

| Problema | Solución |
|---|---|
| El análisis del PRP-024 entrega cifras y un veredicto, pero no dice qué hacer. Una clínica no sabe leer una probabilidad de ser el mejor ni una pérdida esperada, y la agencia traduce a mano, cada semana, sin rastro | Un catálogo cerrado de propuestas con reglas deterministas. Cada propuesta cita las entregas que la sostienen, con sus huellas |
| En una clínica, Meta cuenta leads, mensajes o citas, y el dinero llega cuando un paciente nuevo asiste y paga. Con la conciliación de hoy, `pedidos` frente a leads dispara en falso el aviso de RF-103 (siempre hay más leads que pacientes) | Una lectura de la clínica que declara la etapa de cada fuente y compara solo etapas iguales. Da el costo por paciente nuevo frente al de equilibrio |
| La AISIA de datos reales ya prevé recomendaciones («pausar un anuncio, mover presupuesto») que el cliente decide y ejecuta en Meta (§4, modo manual), pero nada las formaliza: no queda registro de qué se recomendó, quién lo aprobó ni qué pasó después | Aprobación por huella exacta, una por una, con la huella del escrito del cliente, y una orden en modo manual que queda en la carpeta del workspace |
| Una recomendación que nadie mide se vuelve fe. «Antes y después» se lee como causa | La regla que dirá si la orden funcionó se fija en la propuesta antes de aprobarla, y el seguimiento la aplica con el export siguiente. Lo que no es una prueba con reparto al azar se rotula «antes y después, no causa» |
| Los umbrales de una regla de recomendación puestos a ojo dañan: pausar el mejor anuncio, mover dinero hacia leads baratos que no asisten | Los umbrales se miden contra clínicas sintéticas con la verdad plantada, con la tasa de propuestas dañinas y útiles a la vista. Los fija el laboratorio al ver la cifra |

**Valor de negocio**: convierte el análisis en una decisión semanal que la clínica puede aprobar en minutos, y cada
decisión queda defendible: qué se propuso, con qué evidencia, quién lo aprobó y qué pasó. Es la pieza que hace que
una agencia venda Growth NOVA a clínicas dentales como servicio continuo y no como un reporte suelto.

## Qué

### Criterios de Éxito

- [x] **Ninguna cifra del PRP-024 cambia**: las huellas de las tres skills del análisis sobre los lotes de las pruebas
  salen idénticas antes y después, y RF-97 a RF-105 siguen en verde.
- [x] **Lectura de la clínica**: la carga declara la etapa de la acción de Meta (lead, mensaje o cita) y la del
  registro (paciente nuevo que asistió). El aviso de RF-103 se da solo entre etapas iguales; entre etapas distintas se
  da la tasa de una a otra con su rango. Contraprueba: con la etapa sin declarar, la carga se detiene. El registro
  sigue con fecha, total y pedidos (RF-104), donde `pedidos` son los pacientes nuevos que asistieron y `total`, lo que
  pagaron en el periodo.
- [x] **Lo concluyente solo con lo observado**: «no se paga» se declara solo si, aun contando como de Meta a todos los
  pacientes nuevos, el costo por paciente pasa el de equilibrio con lo cobrado en el periodo (la regla del MER de
  RF-105). El valor de vida del paciente, si la clínica lo declara, sale aparte, como supuesto con su fuente, y nunca
  entra a lo concluyente.
- [x] **Propuestas completas o ninguna**: cada propuesta trae su tipo del catálogo, el objeto (por su id del export),
  las entregas que la sostienen con sus huellas, el efecto esperado con rango del 90 %, sus banderas, la regla que la
  refutaría, la fecha de revisión y su huella. Una propuesta a la que le falte algo no pasa su esquema estricto
  (contraprueba).
- [x] **Catálogo cerrado**: los tipos son los de la tabla «Catálogo inicial». No hay «subir el gasto», no se genera
  un creativo y no se segmenta por edad o género. Una regla que produzca otro tipo pone la prueba en rojo.
- [x] **Propuestas que no se contradicen**: ninguna entrega propone mover presupuesto hacia un anuncio o conjunto que
  la misma entrega marca como cansado, ni pausar el que otra propuesta manda probar. Esto pasa en el prototipo:
  limpieza y revisión, «pasar el presupuesto al A» junto a «renovar el A». Contraprueba con ese caso exacto: sin la
  regla de coherencia, la prueba sale en rojo. (La mitad de pausar y probar se prueba con un id plantado: con los lotes
  de hoy un anuncio y un componente no comparten id. Ver Gotchas.)
- [x] **Una seguridad que se lee bien**:
  - nunca sale «100 %»: con M simulaciones, el tope es «más de 99.9 %»;
  - cada seguridad dice de qué afirmación es;
  - el efecto que depende de un supuesto lo dice en la misma línea: «si se alcanza la meta del 75 %», «hasta +24:
    supone que el costo por cita no sube al escalar».
  Contraprueba: el prototipo da «100.0 %» y «+24 (estimado)», y la prueba lo rechaza.
- [x] **La frecuencia como la da Meta**: el cansancio usa la frecuencia que Meta da para cada anuncio y cada semana.
  Nunca la promedia ni la rehace con sumas de filas (trampas de `frequency` en el glosario). Los conteos de personas
  salen de los campos únicos (`unique_inline_link_clicks`), no de los clics.
- [x] **Supervisor de propuestas**: re-ejecuta desde las lecturas y rechaza la propuesta que traiga una cifra que no
  esté en ellas, lenguaje causal sin prueba con reparto al azar, «incremental» sin grupo de control (RF-132) o una
  promesa. Los casos-trampa se rechazan, cada uno por la regla que se esperaba.
- [x] **Umbrales medidos, no puestos**: sobre n réplicas de clínicas sintéticas con la verdad plantada, la evidencia
  da por tipo la tasa de propuestas dañinas (pausar el anuncio plantado como mejor, mover presupuesto hacia el conjunto
  plantado como peor) y la de útiles, con su banda. Contraprueba: con los umbrales en cero, la tasa dañina sube y la
  prueba sale en rojo. El valor del umbral lo fija el laboratorio al ver la cifra.
- [x] **Reproducible**: mismos lotes, mismas decisiones y mismo catálogo dan las mismas propuestas. `verifica`
  re-ejecuta y coincide. Otro umbral en el catálogo cambia la huella del catálogo y da «no coincide».
- [x] **Una por una, por huella exacta**: no existe un comando que apruebe varias. Aprobar exige el archivo del escrito
  del cliente, que cita el id corto de esa propuesta y no dice lo contrario (se guarda su huella, nunca su texto). Va en seco salvo
  `--aplicar --confirmada-por`. Una propuesta que ya no está en la última entrega del workspace no tiene nada que
  aprobar. Rechazar lleva un motivo de una lista cerrada. Una orden aprobada y no aplicada se puede anular, también
  por escrito.
- [x] **El agente no decide**: el rol del agente no puede escribir decisiones ni órdenes (sabotaje en rojo). Nadie
  puede editar ni borrar una decisión.
- [x] **La orden es manual y lo dice**: pasos exactos para el Administrador de anuncios, con valores de y para, y la
  bandera de RF-77 si toca gasto. Se escribe en la carpeta del workspace; en pantalla solo van ids, huellas y estados.
- [x] **Dinámico, de punta a punta**: con una clínica sintética y al menos seis lotes semanales, donde unas órdenes se
  aplican y otras no (plantado), el seguimiento dice cuáles se aplicaron, al menos en las que el export permite
  saberlo, y el resultado frente a su regla. Donde no se puede saber, dice «no se puede saber con este export». Las
  propuestas no decididas quedan superadas al llegar el lote siguiente.
- [x] **Aislamiento y solo agregados**: dos clínicas de la misma agencia (el caso peligroso: competidoras en la misma
  ciudad) no ven propuestas, decisiones ni órdenes de la otra, por A2A y en la base. El canario en los nombres de los
  anuncios y en los conteos de pacientes no sale en ningún artefacto, traza, salida del CLI ni mensaje de error.
- [x] **Borrado**: borrar un lote vacía el contenido de las órdenes que salieron de él. Las decisiones quedan, con
  huellas y códigos, y la búsqueda del canario en la base, WAL incluido, pasa.
- [x] **Trazas y p95**: la skill nueva deja su árbol de trazas con la lista cerrada de claves y 0 descartados. Su p95
  se mide como en la fase 6 del PRP-024, con el tamaño y el método declarados.
- [x] **La vista del laboratorio, dinámica, propositiva y accionable** (solo con clínicas sintéticas):
  - trae las secciones del prototipo que el registro permite (pregunta 1), cada cifra sacada de la entrega del cerebro,
    sin una cifra escrita en la página;
  - al elegir otra semana, rehace las propuestas con los lotes hasta esa semana;
  - el semáforo sale del catálogo;
  - «Aprobar» y «Rechazar» muestran el mismo seco que `anuncios-decide` y aplican solo con confirmación;
  - lo aprobado aparece como orden, y con la semana siguiente, su seguimiento;
  - no acepta un workspace que no sea sintético (contraprueba).
  Se prueba con Playwright: decidir una propuesta, avanzar una semana y ver su seguimiento.
- [x] `npm run validate` completo tras el commit, y el revisor fresco (RNF-7) re-ejecuta pruebas y sabotajes de cero.

### Comportamiento Esperado (happy path, con una clínica sintética)

1. La clínica baja su export de Meta (D-2) y arma su registro semanal en tres columnas: fecha, pacientes nuevos que
   asistieron y lo que pagaron. Si el laboratorio aprueba la pregunta 1, arma también el embudo agregado por campaña.
   Da por escrito su contribución por paciente nuevo, con su base (D-4), y, si quiere, su valor de vida con su fuente.
2. El laboratorio carga los lotes como en el PRP-024. La conciliación de la clínica declara la etapa de la acción de
   Meta y la del registro.
3. `anuncios-pide --skill propuestas --lotes <ids>` levanta el agente en `127.0.0.1`. El agente lee los lotes del
   workspace del token, corre los tres análisis, lee las decisiones y las órdenes abiertas del workspace, y aplica el
   catálogo. Sale, como mucho, k propuestas ordenadas por valor esperado, más «seguir midiendo» cuando nada alcanza, y
   la sección de seguimiento de las órdenes abiertas. Valida contra el esquema, anota la entrega con la huella del
   catálogo y responde. En pantalla: estado, entrega, huella y ruta.
4. El laboratorio entrega el paquete, y la clínica lo lee en el modelo que elija, con su cuenta (D-1). Decide cada
   propuesta y contesta por el canal que prefiera: «Apruebo P-3f2a», «Rechazo P-91c0: ya la probamos».
5. `anuncios-decide --propuesta <huella> --escrito <archivo> --persona <id>` muestra en seco qué se registraría. Con
   `--aplicar --confirmada-por` anota la decisión y, si es aprobación, escribe la orden en la carpeta del workspace.
6. La clínica ejecuta la orden en Meta.
7. Con el export de la semana siguiente, el paso 3 se repite. La entrega dice, de cada orden, si se ve aplicada y si
   la cifra cae dentro o fuera de la regla fijada al aprobar, o que no es concluyente. Las propuestas viejas sin
   decidir ya no existen, y las nuevas salen con la evidencia nueva.
8. Apelación: rechazar, anular una orden aprobada antes de aplicarla, pedir el análisis con otro export, `verifica` y
   `borra`, como en el PRP-024.

Con la clínica sintética, el laboratorio recorre los mismos pasos en la vista (fase 7). Ve las propuestas con el
semáforo del prototipo, decide cada una, avanza una semana y ve el seguimiento.

### Fuera de alcance

- **Escribir en Meta**, usar un token de Meta o aplicar algo sin una persona (los modos mixto y agente). Exige revisar
  la AISIA de datos reales (que dice «nada se aplica en Meta desde aquí»), el C3 del token, RF-77 y las reglas de los
  CLI que mueven dinero (destructivos, en seco por omisión). Es la fase 17 del PRP-020 o un PRP aparte.
- **Subir el gasto como propuesta**: subir sobre lo que Meta se atribuye es el primer daño de la AISIA («gasta de más
  por atribución»). En su lugar, el catálogo propone medir la incrementalidad con grupo de control.
- **Generar o revisar creativos y textos de anuncio**: generarlos pide un modelo (CDC), y la publicidad de servicios de
  salud tiene regulación sanitaria en México. El cerebro propone *renovar* un anuncio cansado (`renovar_anuncio`). El
  creativo nuevo lo hace la clínica o la agencia.
- **Conectores automáticos**: Meta Marketing API, WhatsApp Business API, la API de la agenda y la carga diaria
  programada que dibuja el prototipo. D-2 deja el export en manos del cliente, y el registro lo arma la clínica.
- **Mandar algo a alguien**:
  - el recordatorio a los pacientes: el cerebro lo propone (`mejorar_asistencia`) y la clínica lo hace con su agenda;
  - el mensaje del lunes y la alerta inmediata por WhatsApp o correo son un canal de chat externo (C3 y C4, gate
    humano). El canal de WhatsApp de la clínica lo cerró el laboratorio el 2026-10-20. El paquete trae el texto del
    mensaje, y la agencia lo manda a mano (pregunta 8).
- **Segmentar por edad, género u otro atributo de las personas**: en servicios de salud, excluir grupos es una
  decisión con víctima (C4), y los desgloses de Meta solo dan perfiles de grupo.
- **Datos de pacientes uno por uno**: nombres, teléfonos, tratamientos, diagnósticos, citas. El prototipo une cada
  conversación con su cita por teléfono antes de anonimizar. Eso trata datos personales de pacientes de un servicio
  de salud (sensibles en la LFPDPPP), así que queda fuera. Entran solo conteos agregados por semana (pregunta 1).
- **Una interfaz para la clínica, y la vista del laboratorio con datos reales.** Con datos reales, D-1 deja la consulta
  en el modelo del cliente (pregunta 6). La plataforma es la fase 17 del PRP-020.
- Un narrador con modelo, o instrucciones para el modelo del cliente dentro del paquete: CDC aparte.
- Un cliente real: espera la AISIA de datos reales firmada, su revisión para el vertical dental (Gobernanza), el
  contrato con `/new-app` y la aceptación escrita de la clínica.

### Lo que trae el prototipo y cómo lo toma este PRP

La transcripción y la revisión completas están en `docs/goals/growth-nova-cerebro-prototipo.md`.

| Del prototipo | Cómo lo toma este PRP |
|---|---|
| **1 · Lo que hay que hacer**: tarjetas en orden de impacto, semáforo y «3 cambios listos para aprobar» | Las propuestas del catálogo, ordenadas por valor esperado: **actuar** es un tipo que alcanza su umbral y se puede aprobar; **vigilar**, `renovar_anuncio` y lo que se acerca sin alcanzar; **esperar**, `seguir_midiendo`. Corrige lo que el prototipo hace mal: propuestas que se contradicen, «100.0 %», techos rotulados como estimados (criterios de éxito) |
| **2 · Cuatro números**: costo por cita agendada, asistencia, costo por paciente nuevo, ingreso por $1 | Los cuatro, más el costo por paciente frente al de equilibrio con la contribución que declara la clínica (D-4): el ingreso por $1 es ingreso, no ganancia. Los dos primeros piden citas agendadas y llegadas en el registro (pregunta 1) |
| **3 · Dónde se pierden los pacientes**: el embudo del clic al sillón | Clics únicos y contactos (leads o mensajes) salen de Meta; agendaron, llegaron e iniciaron, del registro agregado (pregunta 1). La fuga de asistencia da `mejorar_asistencia` |
| **4 · Qué tratamiento atrae pacientes más baratos y rentables** | Por campaña si el registro trae los conteos por campaña (pregunta 1). Si no, lo de Meta por campaña y lo de la clínica en total, y lo dice |
| **5 · ¿Llegaron por el anuncio?**: lo que Meta se atribuye contra lo que dicen en recepción | La conciliación del PRP-024 con la etapa declarada. «Dijeron que por el anuncio» es un conteo agregado más del registro, rotulado como aproximación (`ALCANCE_CONCILIACION`). Cuando lo concluyente pide un grupo de control, `medir_incrementalidad` |
| **6 · Cansancio** del anuncio | `renovar_anuncio`, con la frecuencia semanal como la da Meta y la caída de la tasa de clics (Beta-Binomial). El 90 % y las 3.5 vistas del prototipo son candidatos que la fase 3 mide, no valores |
| **7 · Lo que recibe el doctor**: el mensaje del lunes con «Responda Sí» | El texto va en el paquete, una línea por propuesta con su id corto. Se aprueba una por una («Apruebo P-3f2a»), nunca con un «Sí» a todo. La agencia lo manda a mano (pregunta 8) |
| **8 · Cómo funciona por dentro**: conectar, unir y limpiar, analizar, interpretar con IA, entregar | Conectar es el export y el registro (D-2). Unir y limpiar es la carga por lotes del PRP-024, sin unir por teléfono. Analizar son los tres análisis del PRP-024 y `bayes/`. Interpretar son las reglas deterministas del catálogo, sin modelo (D-7): la narración la hace el modelo del cliente (D-1). Entregar es el paquete y la vista del laboratorio con sintéticos |
| **El método**: Gamma-Poisson con 4,000 simulaciones, 2 % de pérdida esperada, 15 % de diferencia, 90 % y 3.5 vistas, meta de asistencia del 75 % | El 2 % es el `UMBRAL_RELATIVO` del kernel, con su fuente (Stucchio), y las 4,000 muestras son las de `metaDeClientes`. El 15 %, el 90 % y las 3.5 vistas se miden en la fase 3. La meta del 75 % es de la clínica, por escrito y con su base |
| **Dinámico** (lo pidió el laboratorio) | Cada lote nuevo da una entrega nueva: propuestas nuevas, las viejas superadas y el seguimiento de lo aprobado. En la vista, elegir otra semana lo rehace |
| **Propositivo** | El catálogo cerrado propone sin que se lo pidan: k propuestas, más «seguir midiendo» cuando nada alcanza |
| **Accionable cuando se apruebe la propuesta** | Aprobación por huella exacta, una por una, con el escrito del cliente. La aprobada se vuelve orden en modo manual, y el export siguiente dice si se aplicó y qué dio. Aplicar en Meta al aprobar es otro PRP (pregunta 2) |

---

## Contexto

### Referencias

- `.claude/PRPs/PRP-024-growth-nova-anuncios-a2a.md`: almacén con RLS en dos niveles, skills, registro de entregas,
  CLI, borrado verificado, trazas y p95. Sus Gotchas y Aprendizajes aplican tal cual.
- `.claude/gobernanza/AISIA-growth-nova-anuncios.md` (firmada el 2026-12-12): §1 partes, §2 daños, §4 «Modo
  manual» y «Atribución no es causa», §5 D-1 a D-7, y los disparadores de revisión de la cabecera.
- `.claude/gobernanza/AISIA-growth-nova.md` (firmada el 2026-11-29): construir con sintéticos en loopback cabe en ella.
- `.claude/specs/019-plataforma-t25/spec.md`: RF-72 a RF-77 (modos y RF-77: lo que sube el gasto espera a una persona
  en cualquier modo), RF-92, RF-97 a RF-105 y RF-129 a RF-132.
- `tools/growth-nova/src/creativos/` (`componentes.ts`, `estudio-ab.ts`, `conciliacion.ts`): `concilia`,
  `roasDeEquilibrio`, `rentabilidad`, `ALCANCE_*`, `ADVERTENCIA_CORRELACIONAL`, `UMBRAL_META`, `DIAS_MINIMOS_META`.
- `tools/growth-nova/src/bayes/` (`decision.ts`, `canales.ts`): Thompson para repartir (`decideCanales`), pérdida
  esperada, `MINIMO_LEADS_CONVERSION`, `UMBRAL_RELATIVO` con su fuente.
- `tools/growth-nova/src/anuncios/` (`entrega.ts`, `salida.ts`, `lotes.ts`, `borrado.ts`, `trazas.ts`) y
  `src/pglite/`, `src/a2a/anuncios.ts`, `src/laboratorio/anuncios-cli.ts`, `src/contrato.ts`.
- `tools/growth-nova/src/operacion/hil.ts`: semántica de la cola de aprobación (huella exacta, principal humano, una
  decisión por huella; «aprobar no es ejecutar»).
- `tools/growth-nova/src/supervisor/supervisor.ts` y `reglas/growth.json`: chequeos `cifra_derivada`,
  `causal_con_experimento`, `promesa_con_fuente` y `dato_fuera_de_perimetro`, y el precedente del CDC.
- `tools/growth-nova/src/laboratorio/calibracion.ts` y `src/sinteticos/`: medir contra la verdad plantada (lazo L6).
- `tools/glosario-meta`: `paid_cac`, las entradas de leads (`actions_lead`, `evento_lead`) y las de mensajería. Una
  cita o un término nuevo entra allí primero.
- `productos/growth-nova.json`: el canal `a2a-local` y la propuesta se actualizan al cerrar.

### Qué se reutiliza, qué falta

| Pieza | De dónde | Cómo |
|---|---|---|
| Los tres análisis y sus lectores | `creativos/` | tal cual; la lectura de la clínica los envuelve y no cambia ninguna cifra |
| Reparto entre conjuntos | `bayes/canales.ts` (`decideCanales`) | tal cual: leads por cada mil gastados por conjunto, con la tasa lead → paciente de toda la clínica |
| Almacén, roles, RLS en dos niveles, candado | `pglite/` y `enInquilino` del trío | tablas nuevas con el mismo mecanismo |
| Registro de entregas y `verifica` | `anuncios/entrega.ts` | más la huella del catálogo |
| Borrado con canario | `anuncios/borrado.ts` | más el vaciado de las órdenes del lote |
| Trazas | `anuncios/trazas.ts` y `./obs` de la plataforma | spans nuevos dentro de la lista cerrada |
| Semántica de aprobación | `operacion/hil.ts` | huella exacta y principal humano; el estado vive en la base con RLS, no en `cola-<inquilino>.json`, que no tiene RLS ni borrado con constancia |
| Chequeos del supervisor | `supervisor/` | se aplican a las propuestas; los que falten van al catálogo de CDC |
| Falta | — | lectura de la clínica, catálogo y su carga, `propone`, orden, seguimiento, esquemas, sintéticos dentales con verdad plantada, calibración, skill, dos comandos, migración |

### Decisiones de arquitectura

- **Las propuestas no se guardan: se derivan.** Son una función pura de los lotes vivos, las decisiones del workspace
  y el catálogo, y su huella va en la huella del resultado de la entrega. Aprobar re-deriva la última entrega de
  propuestas del workspace (como `verifica`) y busca la huella pedida. Si ya no está, no hay nada que aprobar. Así
  «superada» no es un estado que alguien escriba, y una propuesta no puede retocarse entre que se lee y se aprueba.
- **El agente solo lee.** La skill nueva lee lotes, decisiones y órdenes, y anota su entrega como las otras tres (la
  pregunta 1 del PRP-024 ya lo dio por solo lectura). Las decisiones y las órdenes las escribe solo el CLI, con el rol
  de carga. No hay skill A2A que escriba, así que no se dispara la revisión de la AISIA por eso.
- **La regla de refutación va dentro de la propuesta.** Cifra, dirección, umbral y lote en que se revisa quedan bajo
  la huella que se aprueba: nadie mueve la meta después. El seguimiento la aplica tal cual.
- **El seguimiento no es causa.** Comparar antes y después de una orden lleva siempre «antes y después, no causa: la
  temporada y el resto de la cuenta también cambian». Solo cerrar o lanzar una prueba A/B habla de causa, y dentro de
  la prueba (`ALCANCE_PRUEBA_AB`).
- **«Aplicada» se lee del export, no de la palabra.** Un anuncio pausado deja de tener impresiones desde la fecha de la
  orden, y un presupuesto movido se ve en el gasto diario del conjunto. Si el export no trae el nivel que hace falta,
  el seguimiento dice «no se puede saber con este export» y no supone nada.
- **k propuestas, ordenadas por valor esperado, y «seguir midiendo» como respuesta válida.** Es contra la fatiga de
  aprobación (O3): el sistema no empuja a actuar cada semana. k vive en el catálogo (pregunta 5).
- **El catálogo es un archivo versionado** (`catalogo/propuestas.json`, con zod estricto; no en `reglas/`, que el
  supervisor lee entera como reglas de departamento) con los tipos, los umbrales
  medidos con su evidencia, k y su versión. Su huella va en cada entrega. Cambiarlo es CDC, como `reglas/growth.json`.
- **La orden vive y muere con su lote.** Guarda lo que el seguimiento necesita (objeto, de y para, regla), vence con el
  lote que la produjo y se vacía con él. Después, el seguimiento dice «la orden se borró con su lote».
- **El escrito del cliente no se guarda.** El CLI comprueba que cita el id corto de la propuesta y guarda su huella,
  como la prórroga del PRP-024. El archivo se queda donde el laboratorio lo recibió, fuera del repo.
- **El CLI no imprime cifras ni nombres**, igual que en el PRP-024. `anuncios-cli.ts` ya tiene 279 líneas: los dos
  comandos nuevos van en su propio archivo para no pasar de 500.

### Catálogo inicial

Los umbrales salen de la fase 3; ninguno se escribe antes. «Objeto» es el id del anuncio o del conjunto en el export.

| Tipo | Se propone cuando | La orden (modo manual) | Banderas | Cómo se sigue |
|---|---|---|---|---|
| `seguir_midiendo` | ninguna regla alcanza su evidencia mínima, o la prueba A/B duró menos de `DIAS_MINIMOS_META` | ninguna; dice qué export hace falta y cuándo | — | se rehace con el lote siguiente |
| `pausar_anuncio` | componentes o prueba: probabilidad de ser el mejor y pérdida esperada pasan su umbral, con datos mínimos | pausar el anuncio en el Administrador de anuncios | correlacional si sale de componentes; reversible | sin impresiones desde la fecha; costo por lead y por paciente del conjunto frente a la regla |
| `cerrar_prueba_ab` | prueba A/B: la regla del kernel y la de Meta (`UMBRAL_META`) se sostienen desde un día dado, con la duración mínima cumplida | terminar la prueba y dejar la celda ganadora | causal dentro de la prueba (`ALCANCE_PRUEBA_AB`) | la celda que queda mantiene su costo dentro del rango |
| `lanzar_prueba_ab` | componentes: una diferencia correlacional que vale la pena probar con reparto al azar | crear la prueba con esas celdas, duración y reparto, con el presupuesto que ya existe | usa presupuesto; no sube el total | la prueba aparece en el export siguiente |
| `mover_presupuesto` | Thompson entre conjuntos por lo cobrado por cada mil (fase 2), solo entre conjuntos con 10 contactos y 10 pacientes en la ventana (fase 3) | mover tanto, de un conjunto a otro, sin cambiar el total | calidad del lead por conjunto no medida (supuesto; por campaña sí, si entra el embudo de la pregunta 1); techo optimista: al escalar sube el costo, y la tarjeta dice «hasta»; RF-77 si un conjunto sube | gasto diario de cada conjunto; leads y pacientes nuevos frente al rango esperado |
| `bajar_gasto` | conciliación de la clínica: el veredicto concluyente «no se paga» | bajar el presupuesto diario de tanto a tanto | reduce alcance; lo gastado no vuelve | gasto y pacientes nuevos frente a la regla |
| `medir_incrementalidad` | el costo por paciente pasa el equilibrio solo con lo que Meta se atribuye (sin veredicto concluyente) | diseñar un estudio con grupo de control: cuál, cuánto dura y qué decide | no mide nada hasta que exista el estudio | el estudio aparece en el export siguiente |
| `corregir_medicion` | mezcla de atribución (RF-102), bases distintas, días sin fila o etapa sin declarar | qué volver a exportar o declarar, con la consulta indicada | — | el lote siguiente ya no trae el aviso |
| `renovar_anuncio` | cansancio: la frecuencia semanal del anuncio (la que da Meta, sin promediar) pasa su umbral, y la probabilidad de que su tasa de clics bajara (Beta-Binomial, primeras semanas contra últimas) pasa la suya | renovar la imagen o el texto (lo hace la clínica o la agencia; el cerebro no lo genera). Mientras tanto no se le mueve presupuesto (coherencia) | la temporada también baja los clics; el creativo nuevo sigue la regulación sanitaria de la publicidad | frecuencia y tasa de clics del anuncio renovado |
| `mejorar_asistencia` | solo si el registro trae citas agendadas y llegadas (pregunta 1): la asistencia queda bajo la meta que la clínica declara por escrito, con una probabilidad que pasa su umbral | no es una orden en Meta. Es una propuesta a la clínica (recordatorio 24 h antes, confirmar por mensaje, pedir anticipo): ella elige y lo hace con su agenda | el efecto supone llegar a la meta (supuesto); el cerebro no le manda nada a ningún paciente | la asistencia frente a la regla, antes y después, no causa |

En la vista, **actuar** es un tipo que alcanzó su umbral y se puede aprobar; **vigilar**, `renovar_anuncio`; **esperar**,
`seguir_midiendo`, lo que choca con la coherencia y lo que pasa de las k de la semana. Lo que «se acerca» sin alcanzar
no sale: la calibración no lo midió (ver Aprendizajes, fase 3). La regla de coherencia corre después de todas: si dos propuestas
chocan, gana la que protege (`renovar_anuncio` antes que `mover_presupuesto` hacia ese anuncio), y la otra sale como
«esperar» con el motivo.

### Arquitectura propuesta

```
tools/growth-nova/
├── catalogo/propuestas.json          # catálogo versionado; cambiarlo es CDC (no en reglas/: ver Aprendizajes)
├── migraciones/propuesta-anuncios.sql  # + gn_decisiones, gn_ordenes, + huella_catalogo (idempotente, sin aplicar)
├── src/cerebro/                      # núcleo puro: sin PGlite, sin SDK, sin sinteticos/
│   ├── clinica.ts        # lectura de la clínica: etapas, costo por paciente nuevo, equilibrio (sobre concilia)
│   ├── catalogo.ts       # carga y valida el catálogo; su huella
│   ├── medidas.ts        # lo que miden las reglas: anuncios por conjunto, conjuntos (Thompson), cansancio, asistencia
│   ├── reglas.ts         # una regla por tipo: candidatas que alcanzan o se acercan, cada cifra escrita con Cifras
│   ├── cifras.ts         # las cifras de los textos, anotadas; la seguridad sin «100 %»
│   ├── propone.ts        # (lecturas, órdenes abiertas, catálogo) → propuestas, con coherencia y k
│   ├── orden.ts          # propuesta aprobada → orden en modo manual
│   ├── supervisa.ts      # el supervisor: re-ejecuta y juzga cada propuesta, regla por regla
│   ├── seguimiento.ts    # orden + lote siguiente → ¿aplicada? ¿resultado frente a su regla? (fase 6)
│   └── salida.ts         # esquemas estrictos de la entrega del cerebro
├── src/sinteticos/clinica-dental.ts  # clínicas con verdad plantada (solo pruebas y medición, L2)
├── src/laboratorio/calibracion-cerebro.ts  # tasas de propuestas dañinas y útiles
├── src/laboratorio/cerebro-cli.ts    # anuncios-propuestas, anuncios-decide
├── src/a2a/anuncios.ts               # + growth-nova.anuncios_propuestas
├── src/contrato.ts                   # + la skill y los dos comandos (contrato 0.3.0)
├── evidencia/calibracion-cerebro.json, p95-anuncios.json
└── pruebas/cerebro-*.ts
tools/glosario-meta/src/entradas/     # + términos de la clínica, con cita o fórmula
src/features/cerebro-anuncios/        # la vista del laboratorio (solo sintéticos), con su enchufe.json
src/app/(main)/laboratorio-cerebro-anuncios/page.tsx  # force-dynamic, como laboratorio-crecimiento
```

### Modelo de datos (propuesta, sin aplicar; cerrado en la fase 4)

> **Cómo quedó** (`migraciones/propuesta-anuncios.sql`, 2026-12-07). Difiere de lo de abajo en esto:
> - `gn_entregas` lleva además `lotes` (los lotes que leyó una entrega de propuestas, con sus huellas) y `ordenes` (los
>   ids de las órdenes abiertas que leyó). Su `lote` es el del export semanal, sin el cual no hay propuestas.
> - Una sola aprobación o rechazo por propuesta, y una sola anulación, van como índices únicos parciales.
> - `gn_ordenes` tiene una orden por propuesta.
> - El motivo exige solo su forma (`^[a-z_]+$`); la lista cerrada está en el contrato (`MOTIVOS_DE_DECISION`, fase 5).
> - `gn_constancias.ordenes` cuenta las órdenes que se vaciaron con el lote (fase 5).
> - `gn_lotes.tipo` admite `semanas`, `clinica` y `embudo`.

> En la misma base PGlite del PRP-024, fuera del repo, y **sin respaldo** (decisión del 2026-12-06). Si se pierde la
> máquina se pierden las decisiones; la clínica conserva sus escritos. RPO y RTO siguen «desconocidos» (GATE 3).

```sql
alter table gn_entregas add column if not exists huella_catalogo text;  -- null en las tres skills del análisis

create table if not exists gn_decisiones (  -- solo se agrega; huellas y códigos, sin contenido
  n bigint generated always as identity primary key,
  agencia text not null, espacio text not null,
  propuesta text not null,                -- huella de la propuesta
  entrega text not null,                  -- la entrega de propuestas de donde salió
  tipo text not null,                     -- tipo del catálogo
  accion text not null check (accion in ('aprueba','rechaza','anula')),
  motivo text,                            -- lista cerrada; obligatorio al rechazar o anular
  huella_escrito text not null,           -- huella del escrito del cliente, nunca su texto
  persona text not null, confirmada_por text not null, cuando timestamptz not null
);

create table if not exists gn_ordenes (
  agencia text not null, espacio text not null, orden text not null,
  propuesta text not null, lote text not null,  -- el lote que la sostuvo
  contenido text,                          -- objeto, de y para, regla; storage external; null tras borrar
  huella_contenido text not null,
  emitida_en timestamptz not null, vence_en timestamptz not null, borrado_en timestamptz,
  primary key (agencia, espacio, orden)
);

-- RLS habilitada y FORZADA en las dos, con la misma política de dos niveles (app.agencia y app.espacio).
-- growth_nova_analisis: select en gn_decisiones y gn_ordenes (borrado_en is null). Nada más.
-- growth_nova_carga: insert en gn_decisiones; insert en gn_ordenes y update solo para vaciar (contenido, borrado_en).
-- Disparadores: una sola aprobación o rechazo por propuesta; anular solo una orden aprobada y vigente; el contenido
--   de una orden solo se vacía. Ningún rol tiene DELETE ni TRUNCATE.
```

---

## Gobernanza

### Modelo de amenazas (control C3), ¿quién nos ataca?

- **Activos que toca**, por daño: los lotes de la clínica (gasto, pacientes nuevos e ingresos agregados, su
  contribución); las propuestas y órdenes, que revelan la estrategia de una clínica a su competidora; el registro de
  decisiones; el secreto de los tokens y el del colector (efímeros).
- **Fronteras que cruza**:
  - el export y el registro (no confiables, como en el PRP-024);
  - **el escrito de aprobación**, que llega por un canal que elige el cliente y puede no ser de quien dice ser;
  - la petición A2A (el workspace sale del token);
  - **la vista del laboratorio**: una página de la app con botones que escriben decisiones. Solo abre workspaces
    sintéticos, y cada escritura pasa por el seco y la confirmación, como en el CLI;
  - la terminal del laboratorio, que lee un modelo con cuenta del laboratorio (D-1 la deja fuera para las cifras).
- **Atacante relevante**:
  - **O1**: inyección por el nombre de un anuncio. Las reglas del catálogo no leen nombres, y la orden lleva el nombre
    solo en el archivo del workspace, nunca en la terminal.
  - **O2**: un export alterado (como en el PRP-024) o **una aprobación que no es del cliente**, por ejemplo alguien de
    la agencia que aprueba por él. El escrito tiene que citar el id corto de la propuesta y quedan su huella, quién lo
    recibió y quién confirmó. La identidad de quien escribe no se verifica técnicamente.
  - **O3**: **la fatiga de aprobación, que aquí es el atacante principal**: propuestas cada semana y una clínica que
    aprueba sin leer. Mitigaciones: una aprobación por propuesta, sin «aprobar todas»; k chico; banderas arriba;
    «seguir midiendo» como respuesta válida; y el seguimiento enseña qué dio cada orden aprobada.
  - **O6**: el rol del agente no escribe decisiones ni órdenes, no tiene bypass ni DELETE.
  - **O4 y O5**: sin modelo ni dependencias nuevas; PGlite 0.5.8 y `@a2a-js/sdk` 1.3.0 siguen pineados.
- **Controles**: cada criterio de éxito con su sabotaje en rojo (RNF-6), el supervisor sobre las propuestas, y
  `127.0.0.1` para el agente y el colector.
- **Brechas que quedan abiertas a propósito**:
  - la identidad de quien aprueba (ver O2): la cierra el acuerdo (D-5) nombrando a la persona que aprueba;
  - nada técnico impide que el agente del laboratorio abra la carpeta del workspace, donde ahora también hay órdenes.
    La regla `deny` de `settings.json` que recomendó el PRP-024 sigue siendo un CDC aparte, recomendado antes del
    primer cliente;
  - todo vive en una máquina.

### Evaluación de impacto / AISIA (control C4), ¿a quién dañamos sin atacante?

> Construir y probar con clínicas sintéticas en loopback cabe en la AISIA firmada del 2026-11-29. **Una clínica real
> no**: espera la AISIA de datos reales firmada (D-3 a D-5) **y su revisión para el vertical dental**, porque su §1 no
> nombra a los pacientes ni al sector salud. La fase 8 deja esa revisión como propuesta sin firmar.

- **Partes afectadas**:
  - la clínica, que decide gasto con estas propuestas;
  - la agencia, que responde por ellas;
  - **los pacientes de la clínica**, que no firman nada: sus datos no entran (tres columnas agregadas por día, sin
    tratamiento ni nombre);
  - **las personas que ven los anuncios**, pacientes posibles de un servicio de salud: lo que se pausa, se mueve o se
    prueba cambia quién recibe la información;
  - **otra clínica de la misma agencia**, competidora: aislamiento en dos niveles;
  - el laboratorio, que opera.
- **Daño posible con el sistema operando bien**:
  - **Mover dinero hacia leads baratos que no asisten.** El costo por lead difiere por conjunto, pero la tasa lead →
    paciente es de toda la clínica. Lo mitiga la bandera «calidad del lead no medida», y la calibración mide cuántas
    veces pasa con la verdad plantada.
  - **Pausar lo que funcionaba** por leer causa en una diferencia correlacional. Lo mitigan la bandera de
    `ADVERTENCIA_CORRELACIONAL`, los umbrales medidos y `lanzar_prueba_ab` como alternativa.
  - **Leer «aprobada» como «aplicada».** Lo mitiga que la orden dice que es manual y que el seguimiento la lee del
    export.
  - **Leer el seguimiento como causa.** Lo mitiga el rótulo «antes y después, no causa» en cada seguimiento.
  - **Inflar el equilibrio con el valor de vida declarado.** Lo mitiga que lo concluyente use solo lo cobrado en el
    periodo y que el valor de vida salga aparte, como supuesto.
  - **Una clínica chica con pocos pacientes por semana** recibe rangos anchos y casi siempre «seguir midiendo». Es lo
    correcto, y se le dice por qué.
  - **Sello de goma** (O3, también sin atacante): aprobar cada semana sin leer.
- **Reversibilidad**: pausar y reactivar se deshacen. Mover o bajar presupuesto se deshace hacia adelante; lo gastado
  no vuelve. Una orden aprobada y no aplicada se anula por escrito. El cerebro no ejecuta nada en Meta.
  **Vía de apelación**: rechazar con motivo, anular, pedir el análisis con otro export, `verifica` y borrar.
- **Infirmable**: lo que recaiga sobre los pacientes. Aquí el rediseño es que sus datos no entran y que el catálogo no
  segmenta personas, no que alguien lo firme.
- **Decisión**: **mitigar**, con sintéticos en loopback ahora. Con una clínica real, la revisión de la AISIA de datos
  reales decide.

---

## Blueprint (Assembly Line)

> Solo fases. Las subtareas se generan al entrar a cada una con `/bucle-agentico`. Al empezar:
> `npm --prefix tools/growth-nova run prueba` y `npm run prueba:tools -- trio growth-nova` en verde, y la huella de las
> tres skills del análisis sobre los lotes de las pruebas anotada como línea base.

### Fase 1: La clínica sintética y su lectura
**Estado**: hecha el 2026-12-06, en la rama `growth-nova/cerebro-anuncios`. Construido:
- `src/sinteticos/clinica-dental.ts`, con el caso del prototipo plantado;
- `src/cerebro/` (`clinica.ts`, `embudo.ts`, `semanas.ts`, `terminos.ts`);
- la regla `regla_conversiones_personalizadas_salud` en el glosario, con su cita verificada;
- `pruebas/cerebro-clinica.ts`: 12 pruebas y 13 sabotajes en rojo.
Growth NOVA queda en 126/126, el glosario en 40/40 y el trío en 143/143. La línea base de las tres skills se tomó sobre
`18182aff` y está fijada en la prueba.
**Objetivo**: clínicas dentales sintéticas con la verdad plantada (anuncios, conjuntos, leads, tasa lead → paciente,
pacientes nuevos e ingresos por semana, y efectos plantados de órdenes aplicadas y no aplicadas). Si el laboratorio
aprueba la pregunta 1, también el embudo agregado por semana y campaña. Llevan la frecuencia y el alcance semanales
por anuncio, un anuncio que se cansa y el caso exacto del prototipo: el anuncio más barato es el cansado. La lectura de
la clínica, con etapas declaradas, costo por paciente nuevo y equilibrio, sobre `concilia`. Los términos nuevos en el
glosario. Antes de usar un evento de Meta para clínicas, se verifica con cita qué restringe Meta a los anunciantes de
salud y bienestar (ver Gotchas).
**Validación**:
- las huellas de las tres skills del análisis, idénticas a la línea base;
- las sumas del embudo cuadran con las de Meta y el registro, como en el prototipo;
- el aviso de RF-103 no sale entre lead y paciente, y sí entre etapas iguales;
- sin etapa declarada, la carga se detiene;
- «no se paga» solo con lo observado, y el valor de vida aparte;
- cada término de la salida tiene su entrada del glosario o su fórmula propia (RF-129, RF-130);
- L2: el núcleo no importa los sintéticos dentales.

### Fase 2: El catálogo de propuestas y su supervisor
**Estado**: hecha el 2026-12-06, en la rama `growth-nova/cerebro-propuestas`. Construido:
- `catalogo/propuestas.json` (0.1.0): los diez tipos, k = 3, el método (ventana de 4 semanas, 2 por lado para el
  cansancio) y los umbrales en null. Con él solo sale lo que no pide umbral; los demás tipos salen en `noEvaluados`;
- `src/cerebro/`: `catalogo.ts`, `cifras.ts`, `medidas.ts`, `reglas.ts`, `propone.ts`, `orden.ts`, `salida.ts` y
  `supervisa.ts`, con 12 reglas del supervisor. `PROMESA` e `IDENTIFICADORES` pasaron a `src/supervisor/patrones.ts`
  para que el cerebro no cargue el motor del trío; el supervisor de la estrategia los importa de ahí, sin cambio;
- `pruebas/cerebro-propuestas.ts`: 14 pruebas y 24 sabotajes en rojo. Growth NOVA queda en 140/140.
Decisiones tomadas al construirla (se revisan con la calibración):
- `mover_presupuesto` reparte por **lo cobrado por cada mil gastados** (contactos por mil × pacientes por contacto ×
  lo cobrado por paciente, de su campaña con el embudo), con el kernel de canales tal cual (la Gamma escalada por lo
  cobrado por paciente). Por pacientes, el presupuesto se iría al tratamiento más barato: en la clínica sintética,
  limpieza da 4 pacientes por mil y $780 cada uno, e implantes, 1.5 y $18,000;
- el orden entre las que se aprueban es la prioridad del catálogo y, dentro de un tipo, la mediana del efecto: los
  efectos de tipos distintos no están en la misma unidad (contactos, pesos, pacientes);
- las rechazadas no cambian nada todavía: entran con las decisiones en la fase 5.
**Objetivo**: `catalogo/propuestas.json` con los diez tipos y los umbrales todavía sin valor; la regla de coherencia y
la forma de decir la seguridad; `propone`, `orden` y los
esquemas estrictos; los chequeos del supervisor sobre las propuestas.
**Validación**:
- una propuesta incompleta no pasa su esquema;
- un tipo fuera del catálogo pone la prueba en rojo;
- los casos-trampa (cifra inventada, causa sin prueba, «incremental», promesa, el nombre de un anuncio en un texto
  libre) se rechazan, cada uno por su regla;
- el caso del prototipo (mover presupuesto hacia el anuncio cansado) no sale: sale `renovar_anuncio`, y el
  movimiento queda en «esperar» con su motivo. Sin la regla de coherencia, la prueba sale en rojo;
- ninguna seguridad sale como «100 %», y todo efecto que depende de un supuesto lo nombra (contraprueba con las
  tarjetas del prototipo);
- mismas entradas, misma huella; otro catálogo, otra huella.

### Fase 3: Calibración contra la verdad plantada
**Estado**: hecha el 2026-12-07, en la rama `growth-nova/cerebro-calibracion`. Construido:
- `src/sinteticos/`: `clinicaAleatoria` y `titulosAleatorios`.
  - La clínica aleatoria trae anuncios parecidos o no, cansancio en parte de ellos, la asistencia alrededor de la meta y
    campañas chicas.
  - Los títulos traen ruido, correlación o causa, un tercio cada uno.
  - La clínica y los títulos de siempre no cambian.
- `src/laboratorio/calibracion-cerebro.ts`: mide con lo mismo que producción (`medidas.ts`) y barre cada umbral. Da
  propuestas, dañinas (de las que salen) y útiles (de las oportunidades), con banda de Jeffreys al 90 %.
- `evidencia/calibracion-cerebro.json`: 1,000 réplicas, semilla 25, con la huella de las primeras 60 y de sus curvas.
  `node tools/growth-nova/evidencia/calibracion-cerebro.ts` la rehace en unos dos minutos.
- `pruebas/cerebro-calibracion.ts`: 6 pruebas, y 15 sabotajes en rojo, cuatro de ellos sobre el catálogo.
- El catálogo 0.2.0, con su propuesta de CDC sin firmar en `docs/goals/growth-nova-propuestas/cdc-catalogo-propuestas.md`.

Decidido por el laboratorio el 2026-12-07, al ver la tabla:
- **El criterio**: de la rejilla, el umbral que más acierta sin que la banda del 90 % de las dañinas pase de 5 %
  (`criterio.topeDeDaninas` en el catálogo). Con él:
  - `pausar_anuncio` queda en 0.9;
  - `renovar_anuncio`, en 2 vistas y 0.99;
  - `mejorar_asistencia`, en 0.85;
  - `lanzar_prueba_ab`, en 0.5 y 25 %.
  La frecuencia del prototipo (3.5) no protege: lo que separa al anuncio cansado es exigir 99 % de que su tasa de clics
  bajó.
- **`mover_presupuesto` exige 10 contactos y 10 pacientes por conjunto**, el mínimo del kernel. Con eso, sus dañinas con
  99 % bajan de 5.9 % a 2.5 %, pero la banda llega a 5.8 %. Por el criterio, queda sin umbral y no se evalúa.

Cambio frente al plan, sin pregunta: lo que «se acerca» sin alcanzar su regla ya no sale.
**Objetivo**: medir, por tipo y en n réplicas, la tasa de propuestas dañinas y útiles en función de cada umbral, con
la banda y la semilla declaradas, en `evidencia/calibracion-cerebro.json`. El laboratorio fija los umbrales al ver la
tabla.
**Validación**:
- la evidencia trae n, semilla, tamaños, método y la curva por umbral;
- con los umbrales en cero, la tasa dañina sube (contraprueba);
- **el catálogo con los umbrales fijados entra por su CDC** (propuesta de entrada fuera del registro; la firma es del
  laboratorio).

### Fase 4: La skill A2A de propuestas
**Estado**: hecha el 2026-12-07, en la rama `growth-nova/cerebro-skill`. Construido:
- **La skill** `growth-nova.anuncios_propuestas`, en el contrato 0.3.0 (`src/a2a/propuestas.ts`):
  - lee los lotes en una consulta y las órdenes abiertas, y propone con el catálogo del repo;
  - el supervisor juzga antes de responder;
  - anota la entrega con la huella del catálogo, sus lotes y las órdenes que leyó.
- **Tres lotes que solo lee el cerebro**: `semanas`, `clinica` y `embudo`, validados al cargar. Sus tipos viven en
  `src/anuncios/tipos.ts`.
- **`src/anuncios/propuestas.ts`**: las lecturas desde los lotes, la anotación y `verificaPropuestas`.
- **La migración**: `gn_decisiones` y `gn_ordenes`, con RLS forzada y sus disparadores, y `huella_catalogo`, `lotes` y
  `ordenes` en `gn_entregas`.
- **Los spans** `SELECT gn_ordenes`, `propone` y `supervisa`, y el p95 en caliente: 155.9 ms con n = 40 (proponer, 75.7, y el supervisor, que re-ejecuta, 71.8).
- **`pruebas/cerebro-skill.ts`**: 9 pruebas, y 29 sabotajes en rojo. Growth NOVA queda en 157/157.

Decisiones tomadas al construirla:
- **Solo workspaces ficticios.** Un inquilino real recibe «no existe», en el manejador y en el servicio, aunque su token
  traiga la skill. Una clínica real espera la revisión de la AISIA para el vertical dental, y el catálogo vale solo con
  sintéticos hasta que se firme su CDC.
- **El lote ancla es el semanal**: el `lote` de la entrega es el export semanal por anuncio, sin el cual no hay
  propuestas, y los demás van en `lotes`. La semana de la entrega es la última de ese export. Borrar cualquiera de los
  lotes se lleva el paquete (`entregasDelLote` mira las dos columnas).
- **`verifica` relee las órdenes por id.** La entrega anota los ids de las órdenes abiertas que leyó. Si una se vació
  con su lote, la entrega ya no se reproduce: «ordenes».
- **Abierta es vigente y sin anular.** La decide el reloj del agente contra `vence_en`.
- **La orden guarda su objeto**: `ordenDe` agrega el de la propuesta, que el cerebro lee para no volver a proponerla.
- **El CLI va en la fase 5**: cargar los lotes nuevos, pedir las propuestas con `anuncios-pide` y escribir las
  decisiones. Por eso el p95 en frío de la skill se mide entonces, y la lista cerrada de motivos se fija ahí.
**Objetivo**: `growth-nova.anuncios_propuestas` en el contrato, de solo lectura. Su entrada son solo referencias a
lotes. Incluye la migración, el seguimiento de órdenes abiertas en la salida, la huella del catálogo en el registro de
entregas, los spans dentro de la lista cerrada, el rechazo para un inquilino real de todo lo que no sea análisis, y el
p95 medido.
**Validación**:
- la Agent Card sale del contrato (L15);
- dos clínicas de la misma agencia no se ven, por A2A y en la base;
- el canario no sale en ningún artefacto ni traza;
- `verifica` reproduce una entrega de propuestas, y otro catálogo da «no coincide»;
- el p95 de la skill nueva va en la evidencia y en el README.

### Fase 5: Decidir una por una y emitir la orden
**Estado**: hecha el 2026-12-07, en la rama `growth-nova/cerebro-cli`. Construido:
- **`anuncios-propuestas` y `anuncios-decide`** (contrato 0.4.0, `src/laboratorio/cerebro-cli.ts`), con la lógica pura
  en `src/anuncios/decisiones.ts` para que la vista de la fase 7 muestre el mismo seco.
- **`anuncios-carga`** toma los tres lotes del cerebro (`--tipo semanas|clinica|embudo`, solo en un workspace
  ficticio), y **`anuncios-pide --skill propuestas --lotes`** escribe el paquete con el mensaje para la clínica.
- **El almacén**: `ultimaDePropuestas` (la re-deriva con `reproducePropuestas`), `decisiones`, `ordenes`, `decide`
  (la decisión y su orden en una transacción) y `ordenesDelLote`.
- **El borrado** vacía las órdenes del lote y busca su contenido en los archivos de la base. La constancia cuenta
  cuántas (`gn_constancias.ordenes`).
- **El p95 en frío** de las propuestas: 993 ms con n = 10, un proceso por pedido, y 422 MB de memoria residente
  máxima. En caliente, 160.6 ms con n = 40.
- **`pruebas/cerebro-cli.ts`**: 8 pruebas, y 30 sabotajes en rojo. Growth NOVA queda en 166/166.

Decisiones tomadas al construirla:
- **Decidir re-deriva la última entrega.** Las propuestas no se guardan. Lo que no está en la última entrega del
  workspace está superado. Si la última no se reproduce (otro código, otro catálogo, una orden vaciada), no se lista ni
  se decide, y se piden las propuestas otra vez.
- **Solo se decide lo que está para aprobar** («actuar»), una vez, y no si el lote ancla ya venció. Anular es solo para
  una orden vigente y sin anular. La base repite cada regla que puede: la decisión doble, la anulación sin orden y la
  orden sin aprobación.
- **El escrito cita el id corto**, sin distinguir mayúsculas ni el tipo de guion; «P-3f2a0» no cita «P-3f2a». Se guarda
  su huella. Un escrito puede citar varias propuestas («Apruebo P-3f2a y rechazo P-91c0»), pero cada comando decide una.
- **La lista cerrada de motivos** está en el contrato (`MOTIVOS_DE_DECISION`). Rechazar: `ya_se_probo`,
  `no_aplica_a_la_clinica`, `fuera_de_presupuesto`, `prefiere_esperar` y `no_confia_en_la_evidencia`. Anular:
  `cambio_de_plan`, `ya_no_aplica`, `aprobada_por_error` y `no_se_pudo_aplicar`. El laboratorio puede cambiarla.
- **`--persona` y `--confirmada-por` son ids**, no nombres. Que la persona sea la del acuerdo (pregunta 4) no se valida:
  no hay registro del acuerdo hasta D-5, con un cliente real.
- **La orden en la carpeta** del workspace (`ordenes/<O-…>.json`, 600). Al anularla sale de la carpeta; la base guarda
  su contenido hasta que se borra su lote.
- **Borrar un lote vacía las órdenes de toda entrega que lo leyó**, no solo las de su lote ancla: la clínica y el embudo
  también ponen cifras en una orden. Lo que queda de ellas y de sus decisiones (ids, huellas, tipos, códigos) no cuenta
  como testigo, ni lo que otra orden viva también dice (los pasos se repiten).
- **El mensaje para la clínica** va en el paquete (pregunta 8): una línea por propuesta para aprobar, con su id, y cómo
  contestar una por una. Lo arma una plantilla, sin modelo.

**Objetivo**: `anuncios-propuestas` (ids, tipos, banderas y huellas, sin cifras) y `anuncios-decide`: aprueba,
rechaza o anula, en seco salvo `--aplicar --confirmada-por`, con el escrito del cliente; la orden en la carpeta del
workspace; el borrado que vacía las órdenes del lote.
**Validación**:
- una propuesta superada no tiene nada que aprobar;
- un escrito que no cita el id corto se rechaza;
- no se puede decidir dos veces;
- el rol del agente no escribe decisiones (sabotaje);
- la salida de los dos comandos sobre datos con canario no trae ni el canario ni una cifra;
- tras `borra`, el contenido de la orden no está en ningún archivo de la base.

### Fase 6: El lazo dinámico de punta a punta
**Estado**: hecha el 2026-12-07, en la rama `growth-nova/cerebro-lazo`. Construido:
- **El seguimiento** (`src/cerebro/seguimiento.ts`): la entrega trae `seguimiento`, una fila por orden abierta (antes,
  `enSeguimiento` solo nombraba las que la regla volvía a dar). De cada una:
  - si se ve aplicada, leído del export: el anuncio pausado sin impresiones, el presupuesto en el gasto diario. Lo que el
    export no muestra (la agenda, un estudio con grupo de control, qué celda quedó activa) dice «no se puede saber con
    este export»;
  - el resultado frente a su regla, en su semana de revisión: se sostiene, se refuta o no es concluyente, con el rango
    al nivel del catálogo. Antes de esa semana, pendiente;
  - «antes y después, no causa», en todos. El supervisor juzga sus textos con las mismas reglas que las propuestas.
- **El paquete y el listado**: el mensaje para la clínica trae «Lo que ya aprobó» con cada seguimiento; `anuncios-propuestas`
  lo muestra en códigos, sin cifras.
- **El catálogo 0.3.0**: `metodo.nivelDelSeguimiento` en 0.95. Su CDC sin firmar crece con la tabla del seguimiento.
- **La clínica sintética** planta pausas (el presupuesto se queda en el conjunto), presupuestos, asistencia y temporada,
  y da la verdad de cada semana (`verdadDeLaSemana`). Sin cambios, sale igual que antes (huellas comprobadas).
- **El lazo** (`src/laboratorio/lazo-cerebro.ts`): `correLazo` corre semana tras semana por el camino de la skill, con el
  supervisor, y `observaLazo`/`mideSeguimiento` miden contra la verdad. `evidencia/seguimiento-cerebro.json`: 200
  réplicas, semilla 61, 668 órdenes con su métrica plantada.
- **`pruebas/cerebro-lazo.ts`**: 13 pruebas, entre ellas el mismo lazo por el CLI y la base, que da las mismas seis
  entregas, y 25 sabotajes en rojo. Growth NOVA queda en 180/180.

Decidido por el laboratorio el 2026-12-07, al ver la medida:
- **El nivel del seguimiento es 95 %**, con el criterio de la fase 3 aplicado a los veredictos concluyentes. Con el 95 %,
  2.2 % salen del lado contrario a la verdad plantada (banda hasta 5.0 %); con el 90 %, 6.7 % (hasta 10.1 %). A cambio,
  dice algo en el 21 % de las órdenes: una semana de una pausa rara vez alcanza.
- **El nivel vive en el catálogo**: cambiarlo es CDC, y su huella va en cada entrega.

Medido: «aplicada», donde el export la muestra, acierta 1,973 de 1,973 veces. Sin rango (la mediana sola), una de cada
cuatro órdenes se juzga al revés.

**Objetivo**: seis o más semanas de una clínica sintética: lote → propuestas → decisiones plantadas → órdenes
aplicadas o no → lote siguiente → seguimiento → propuestas nuevas.
**Validación**:
- el seguimiento acierta qué órdenes se aplicaron donde el export permite saberlo, y dice «no se puede saber» donde no;
- el resultado frente a la regla cae del lado del efecto plantado, o sale «no concluyente» cuando el efecto plantado
  es menor que el ruido;
- el rótulo «antes y después, no causa» está en todo seguimiento que no sale de una prueba A/B;
- una corrida repetida da las mismas huellas.

### Fase 7: La vista del laboratorio
**Estado**: hecha el 2026-12-07, en la rama `growth-nova/cerebro-vista`. Construido:
- **El mundo de la vista**, sin React (`src/laboratorio/vista-cerebro.ts`, `VistaDelCerebro`): cada semana carga los tres
  lotes por `preparaLote` y llama en proceso al mismo manejador que sirve el A2A (`manejadorPropuestas`), con su
  supervisor y su registro de entregas; `verifica` reproduce la entrega de la vista. Decidir usa `planDeDecision`, el
  seco de `anuncios-decide` (`secoDe`) y la misma escritura (`decide`) al confirmar.
- **El tablero** (`src/laboratorio/tablero-cerebro.ts`): los cuatro números de la ventana del catálogo contra la
  anterior, el equilibrio, el embudo, las campañas, lo que dicen en recepción y el cansancio, desde las lecturas que la
  entrega cita por su huella (`compruebaRastro`; `huellasDe` ahora se exporta). Cada cifra sale escrita, sin «100 %».
- **El almacén en memoria** (`abreBaseEnMemoria`), nunca el del CLI. Medido con las trece semanas de una clínica: 173 ms
  por semana en la mediana (282 en la peor) y unos 890 MB de memoria residente en el pico, casi todo de PGlite.
- **La app**: `/laboratorio-cerebro-anuncios` (`force-dynamic`) y `src/features/cerebro-anuncios` (componentes,
  acciones de servidor validadas con zod, `enchufe.json` con una sola intención de efecto «lee», README). El activo
  `TPL-feature-cerebro-anuncios` entró al inventario.
- **`pruebas/cerebro-vista.ts`**: 9 pruebas, y 13 sabotajes en rojo. Growth NOVA queda en 189/189.
- **El recorrido** (`src/features/cerebro-anuncios/pruebas/recorrido.mjs`): 13 pasos en verde y 0 errores de consola,
  con una captura por paso en `docs/goals/growth-nova-cerebro-vista/` (en el manifiesto de evidencia; subirlas al release
  es del laboratorio), y 5 sabotajes de la página en rojo, cada uno en el paso que lo vigila (un dígito escrito a mano, una cifra fija, los botones en una semana anterior, el seguimiento sin su rótulo y un «100 %»).

Decisiones tomadas al construirla:
- **Se decide solo en el presente**, la última semana a la que llegó la clínica. Una semana anterior se mira con lo que
  existía entonces: las decisiones y órdenes de después no salen, y la skill tampoco las sigue, porque las órdenes
  abiertas que lee son ahora las emitidas a esa hora (`emitida_en <= ahora` en `ordenesAbiertas`). Con el reloj de la
  pared eso no cambia nada.
- **Lo que la clínica hace en Meta se simula a mano**, con un botón por orden vigente, desde el lunes de la semana en
  curso (`plantaDe` del lazo). Lo que el export no muestra (un estudio, una prueba, la medición) no se simula.
- **Lo aprobado sale de las propuestas** (su objeto tiene una orden abierta y no se vuelve a proponer) y aparece en «Lo
  aprobado», con sus pasos, su regla, su seguimiento y «Anular», con el mismo seco.
- **La clínica por omisión es la semilla 2**, la del caso del prototipo; otra semilla abre otra clínica con las mismas
  campañas. «Empezar de nuevo» es otro workspace: la base no borra.
- **«Cómo funciona por dentro» del prototipo es «De dónde sale cada cifra»**: la entrega, su huella, el catálogo y la
  huella de cada lectura.
- **Ningún dígito de la página se escribe a mano**: va en `data-cifra` (con su valor en `data-valor`), en
  `data-origen="entrega"` o en `data-origen="id"`, y el recorrido lo comprueba.
- **Como la pidió el laboratorio al verla** (2026-12-07): sin el explorador (el menú lateral izquierdo) ni el panel de la
  capa; arriba, la conversación con Brújula (la misma de la capa, con `Hilo` y su tarjeta del freno, y un compositor
  propio); a la derecha, solo los recordatorios del cerebro (`recordatoriosDe`: qué decidir, qué falta aplicar, cuándo
  se revisa cada orden o qué dio, y cuándo vence). Si algo irreversible espera un clic, el aviso va ahí: el freno no se
  esconde. Solo en esta pantalla (`ventana.css`, por `data-capa-modulo`), sin tocar `tools/capa`, que es la versión
  firmada de Arbrain. Para eso el módulo entró a la composición del laboratorio, que además deja a Brújula llevar a la
  vista. El recorrido lo comprueba (pasos 1, 4, 6 y 13), y sus contrapruebas caen: sin la hoja vuelven el menú y el
  panel, y sin recordatorios cae su prueba.
- **El paso a Next**: PGlite en `serverExternalPackages`, y diez rutas de growth-nova y una de `landing-nicho` sin
  `new URL(rel, import.meta.url)` (ver Aprendizajes). Misma ruta, comprobado.

**Objetivo**: el prototipo en la app del template, sobre la entrega del cerebro de una clínica sintética, en
`/laboratorio-cerebro-anuncios`, con las secciones del prototipo que el registro permite (pregunta 1).
- **Dinámica**: corre al abrir la página (`force-dynamic`), y elegir otra semana rehace las propuestas con los lotes
  hasta esa semana.
- **Propositiva**: el semáforo y el orden salen del catálogo.
- **Accionable**: «Aprobar» y «Rechazar» muestran el seco de `anuncios-decide` y aplican con confirmación. Lo aprobado
  aparece como orden y, con la semana siguiente, su seguimiento.
- Usa su propia base de sintéticos, nunca la del CLI (PGlite: un proceso por carpeta).
**Validación**:
- Playwright: decidir una propuesta, avanzar una semana y ver su seguimiento;
- cada cifra de la página sale de la entrega: con otra semilla cambian todas (contraprueba de una cifra escrita a mano);
- un workspace que no sea sintético se rechaza (contraprueba);
- «100 %» no aparece nunca, y el caso del anuncio cansado sale como en la fase 2;
- el `enchufe.json` declara solo abrir la vista (efecto «lee»). Decidir no es una intención que el enrutador por voz
  o por texto pueda disparar: se hace con un clic y su confirmación en la página.

### Fase 8: Validación final
**Estado**: hecha el 2026-12-08, en la rama `growth-nova/cerebro-validacion`.
- **Revisor fresco** (RNF-7, sobre `89f4ffd6`, en su propio worktree): 189/189 y 143/143 de cero, y el recorrido 13/13.
  De 36 sabotajes suyos, 14 dejaban todo en verde, y encontró cuatro fallos que comprobó con un script:
  - **H1**: una anulación de después cambiaba lo que la skill veía de una semana pasada (la vista sí la mostraba
    vigente). Las órdenes abiertas excluyen ahora solo las anulaciones de antes de la hora del pedido.
  - **H2**: pedir otra vez con los lotes de la semana vieja revivía una propuesta superada: «la última entrega» era la
    última anotada. Ahora es la de la semana más reciente (`gn_entregas.semana`, columna nueva).
  - **H3**: un escrito que rechazaba servía para aprobar. Ahora no puede decir lo contrario ni dos cosas sobre esa
    propuesta (`loQueDice`), y el seco dice qué dice.
  - **H4**: se anulaba una orden que el export ya mostraba aplicada, y su seguimiento desaparecía. Ahora no se anula;
    anular lee la última entrega sin exigirla, en el CLI y en la vista.
- **Los sabotajes que quedaban en verde**, cada uno con su prueba y su contraprueba en rojo:
  - los permisos por columna (S01) y el rol con que lee el agente (S03);
  - rechazar sin citar el id (S04), la huella guardada igual a la del escrito (S05) y el id pegado a otra letra (S30);
  - los clics únicos (S11) y la frecuencia de Meta en la vista (S32);
  - causa en cualquier fila del seguimiento (S12);
  - el camino de error (S14), y los ids del export y los tipos fuera de la traza (S34);
  - ni una cifra en la pantalla del CLI (S15);
  - la pausa de lo que otra manda probar (S21, con un id plantado);
  - la calibración atada al método del catálogo (S27, S28);
  - y en la página, un texto escrito a mano (P1) y una cifra calculada (P2).

  S08 (pausar sin `decidido`) es un mutante equivalente: en 200 réplicas no cambia nada.
- **Lo que cazó P1/P2 en la página**: el encabezado contaba las propuestas para aprobar y lo marcaba como de la entrega.
  Ahora da los ids, y la página publica los datos de la semana (`data-prueba="origen"`) para que el recorrido compruebe
  en cada paso que lo marcado está ahí tal cual.
- **25 contrapruebas de la fase, en rojo**:
  - nueve de los hallazgos (H1 a H4, S04, S05, S15 y S30);
  - catorce de los sabotajes;
  - las dos de la página.

  Growth NOVA queda en 193/193, el trío en 143/143 y el recorrido en 13/13.
- **Lo de papel**:
  - el README de growth-nova, con la vista, el caso de uso con la clínica y su medida;
  - el manifiesto del producto;
  - la revisión de la AISIA para el vertical dental, con DD-1 a DD-5: firmada el 2026-12-13 como anexo B de
    `.claude/gobernanza/AISIA-growth-nova-anuncios.md`;
  - el CDC del catálogo, con el diff y los dos validate en verde: firmado el 2026-12-13 (`BITACORA-CDC.md`).
**Objetivo**: sistema funcionando de punta a punta y documentado.
**Validación**:
- [x] `npm --prefix tools/growth-nova run prueba` y `npm run prueba:tools -- trio growth-nova` en verde;
- [ ] `npm run validate` completo tras el commit, incluidos `verifica:productos` y `verifica:inventario` (un PRP
  nuevo mueve la vista del inventario: `npm run inventario:vista`);
- [x] README de growth-nova (qué hace, qué no, casos de uso con la clínica, infraestructura con el p95 nuevo);
- [x] `productos/growth-nova.json`: el canal `a2a-local` nombra la skill nueva y la propuesta, el cerebro;
- [x] propuesta sin firmar de la revisión de la AISIA de datos reales para el vertical dental, en
  `docs/goals/growth-nova-propuestas/`, con su `INDICE.md` al día;
- [x] propuesta de entrada de la bitácora CDC fuera del registro, con el diff del catálogo y su evidencia;
- [x] revisor fresco (RNF-7): re-ejecuta pruebas y sabotajes de cero, y cada hallazgo se cierra con prueba y
  contraprueba;
- [x] criterios de éxito cumplidos y la memoria del proyecto (`project/growth-nova.md`) al día.

---

## Preguntas para el laboratorio (respondidas el 2026-12-06)

1. **El embudo de la clínica**: ¿el registro semanal trae citas agendadas, llegadas e inicios de tratamiento, y
   «dijeron que por el anuncio», por campaña? Siempre agregados: la clínica cuenta por campaña en su sistema y aquí
   solo llegan los totales, sin pacientes ni teléfonos. ¿Y la meta de asistencia, por escrito y con su base?
   - Sin el embudo no hay secciones 3 a 5 del prototipo, ni dos de sus cuatro números, ni `mejorar_asistencia`.
   - Con él, `mover_presupuesto` mide la calidad del lead por campaña en lugar de suponerla.
   Propuesta: sí, con sintéticos en este PRP, como un tipo de lote nuevo (`embudo`) que no cambia el registro de
   RF-104. Para una clínica real lo cubre la revisión de la AISIA para el vertical dental.
   **Decidido el 2026-12-06**: sí: embudo agregado por semana y campaña, con sintéticos, como lote `embudo` aparte del registro de RF-104; la meta de asistencia, por escrito con su base.
2. **«Accionable»**: ¿alcanza con una orden en modo manual que la clínica ejecuta en Meta, o el prototipo aplica en
   Meta al aprobar? Propuesta: manual. Aplicar en Meta reabre la AISIA de datos reales, pide el C3 del token y cae bajo
   RF-77 y las reglas de los CLI que mueven dinero: es otro PRP.
   **Decidido el 2026-12-06**: orden en modo manual; aplicar en Meta es otro PRP.
3. **El valor del paciente**: ¿lo concluyente solo con lo cobrado en el periodo, y el valor de vida aparte como
   supuesto? Propuesta: sí.
   **Decidido el 2026-12-06**: sí: lo concluyente solo con lo cobrado en el periodo; el valor de vida aparte, como supuesto.
4. **Quién aprueba**: ¿solo la persona de la clínica que nombre el acuerdo (D-5), o también la agencia con mandato
   escrito? Propuesta: la persona del acuerdo; la agencia solo si el acuerdo le da el mandato por escrito.
   **Decidido el 2026-12-06**: la persona del acuerdo; la agencia solo con mandato escrito en el acuerdo.
5. **k**: ¿cuántas propuestas por entrega? El prototipo enseña seis tarjetas, de las que tres se aprueban.
   Propuesta: hasta tres que se aprueban (actuar), más las de vigilar y esperar, que no se aprueban. Se revisa con el
   seguimiento.
   **Decidido el 2026-12-06**: hasta tres que se aprueban, más las de vigilar y esperar.
6. **La vista con datos reales**: ¿la vista del laboratorio se abre alguna vez con las cifras de una clínica real?
   Propuesta: no en este PRP. Con datos reales manda D-1, y una pantalla de la agencia con las cifras de un cliente es
   una superficie nueva que pide su revisión de la AISIA.
   **Decidido el 2026-12-06**: no en este PRP: la vista solo con sintéticos.
7. **El QUÉ**: ¿basta este PRP, o se escribe ya una enmienda de la spec 019 (RF-133 en adelante)? Propuesta: basta
   este PRP para el laboratorio, y la enmienda se escribe cuando el cerebro vaya a la plataforma (fase 17).
   **Decidido el 2026-12-06**: basta este PRP; la enmienda de la spec 019, cuando vaya a la plataforma.
8. **El mensaje del lunes**: ¿cómo le llega al dentista? Propuesta: el paquete trae el texto listo, con una línea
   por propuesta y su id corto, y la agencia lo manda a mano por su canal. La respuesta aprueba una por una, nunca con
   un «Sí» a todo. Mandarlo en automático por WhatsApp es otro PRP, con C3 y C4.
   **Decidido el 2026-12-06**: el paquete trae el texto y la agencia lo manda a mano; la respuesta aprueba una por una.
9. **El CDC**: ¿confirma que el catálogo entra por CDC de radio herramienta con la capa A, como las reglas del
   supervisor el 2026-11-29?
   **Decidido el 2026-12-06**: sí: CDC de radio herramienta con la capa A, firmado por el laboratorio en la fase 3.

---

## 🧠 Aprendizajes (Self-Annealing / Neural Network)

> Esta sección CRECE con cada error encontrado durante la implementación.

### 2026-12-06: el borrador del PRP se escribió sin ver el prototipo
- **Error**: el agente que redactó el PRP no pudo abrir el artefacto ajeno y rellenó el prototipo con supuestos.
- **Fix**: el laboratorio pasó capturas, se transcribieron y revisaron (`docs/goals/growth-nova-cerebro-prototipo.md`)
  y el PRP se corrigió contra ellas antes de aprobarlo.
- **Aplicar en**: todo PRP que parta de un prototipo. Si no se pudo ver, se piden capturas antes de redactar.

### 2026-12-06: la misma página de Meta en dos rutas no dice lo mismo
- **Error**: la cita de la restricción de salud no estaba en `documentation/ads-commerce/.../custom-conversion`, y sí
  en `docs/marketing-api/reference/custom-conversion/`.
- **Fix**: la entrada cita la ruta donde `verifica-citas.mjs` encontró el texto literal.
- **Aplicar en**: toda cita nueva del glosario. La URL es la que verificó el script, no la que se supone equivalente.

### 2026-12-06: una clínica cuenta contactos con dos acciones
- **Error**: `leeVentasMeta` lee una acción, y una clínica tiene leads del formulario y conversaciones de WhatsApp.
- **Fix**: `leeContactosDeMeta` lee cada acción con el mismo lector y las suma por día, sin tocar `creativos/`.
- **Aplicar en**: toda lectura nueva que necesite más de una acción. Se envuelve el lector, no se reescribe, y la línea
  base de las huellas lo vigila.

### 2026-12-06: `reglas/` es del supervisor, entera
- **Error**: el PRP ponía el catálogo en `reglas/propuestas.json`. `cargaReglas` del trío lee cada `.json` de esa carpeta
  como reglas de un departamento, y uno que no lo es tumba el arranque del supervisor.
- **Fix**: el catálogo vive en `catalogo/propuestas.json`, con su esquema propio, y la carpeta va en `files`.
- **Aplicar en**: todo archivo de configuración nuevo: antes de elegir la carpeta, mirar quién la lee entera.

### 2026-12-06: el caso del prototipo solo «se acercaba»
- **Error**: con la semilla 1, pausar el anuncio B de limpieza (lo que manda el presupuesto al A, el cansado) da 87.9 %
  frente a un umbral candidato de 90 %: se acerca sin alcanzar. La coherencia miraba solo lo que alcanza, y la
  propuesta quedaba en «vigilar» apuntando al anuncio cansado.
- **Fix**: la coherencia corre sobre todo lo que no protege, alcance o no. El supervisor mira todo lo que no espera.
  En la fase 3, lo que se acerca dejó de salir, y la prueba del caso usa la semilla 2, donde el caso alcanza su regla.
- **Aplicar en**: toda regla entre propuestas: lo que se vigila también se lee como una recomendación.

### 2026-12-07: lo que «se acerca» no estaba medido y llenaba la entrega
- **Error**: con los umbrales calibrados, renovar pide 2 vistas, y casi todo anuncio pasa esa mitad de la regla. Con la
  semilla 1 salían siete tarjetas de «vigilar» por semana, y la calibración solo había medido las que alcanzan su regla
  entera.
- **Fix**: solo sale lo que alcanza. Vigilar queda para el anuncio que de verdad se cansó.
- **Aplicar en**: todo estado intermedio de una regla: si se muestra, se calibra como lo demás.

### 2026-12-07: comparar los extremos infla la seguridad
- **Error**: `mover_presupuesto` elige el conjunto con más probabilidad de rendir más y el que menos rinde, entre cuatro
  parecidos. Con la previa débil de cada conjunto y campañas chicas, 99 % de seguridad dio 5.9 % de propuestas hacia el
  conjunto que de verdad cobra menos. El modelo no tiene sesgo: lo observado está a 1 % de lo esperado. Lo que pasa es
  que se confía de más.
- **Fix**: el mínimo de 10 contactos y 10 pacientes del kernel, decidido por el laboratorio, bajó las dañinas a 2.5 %.
  La banda (hasta 5.8 %) todavía pasa el tope, y mover queda sin umbral. El arreglo de fondo es una previa compartida
  entre los conjuntos de la clínica, con su calibración y su CDC.
  Una medición previa de 400 réplicas había dado 0 dañinas con 99 %. Eran pocas propuestas: se presentó como «lo
  arregla» y no lo arreglaba. Se decide con la corrida completa.
- **Aplicar en**: toda probabilidad de «A mejor que B» con A y B elegidos por los mismos datos.

### 2026-12-07: una condición que la calibración no ejercita no está medida
- **Error**: con el gasto de la clínica base, ningún conjunto se quedaba sin los datos mínimos. Quitar esa condición no
  cambiaba ninguna curva (sabotaje en verde).
- **Fix**: la clínica aleatoria trae campañas chicas (del 5 % al 120 % del gasto), y la huella de la evidencia cubre las
  primeras 60 réplicas, donde hay casos sin datos mínimos para pausar y para mover.
- **Aplicar en**: toda calibración: un sabotaje en verde sobre una condición dice que los datos no la tocan.

### 2026-12-07: la banda de Jeffreys no contiene el 0 ni el 1
- **Error**: con 0 dañinas, el límite de abajo de Beta(½, n + ½) es mayor que 0, y la banda no contenía la tasa.
- **Fix**: con x = 0 el límite de abajo es 0, y con x = n el de arriba es 1 (Brown, Cai y DasGupta, 2001).
- **Aplicar en**: toda tasa con su banda.

### 2026-12-07: qué es «dañina» para una prueba A/B
- **Error**: la primera definición contaba como dañino probar dos títulos con el mismo efecto que Meta enseña a públicos
  distintos. Esa es justo la prueba que sirve: muestra que la diferencia era del público.
- **Fix**: dañina es probar dos componentes que rinden igual en la verdad, mismo efecto y mismo público. Se planta por
  tercios (ruido, correlación, causa), y la definición va en la evidencia.
- **Aplicar en**: toda verdad plantada: antes de contar daños, preguntar qué haría bien la propuesta.

### 2026-12-07: los lectores del cerebro entraban a la huella del análisis
- **Error**: al sumar los lotes nuevos a `lotes.ts`, el análisis (`entrega.js` importa de ahí la huella del margen)
  arrastraba los lectores del cerebro. La prueba del cierre de imports salió en rojo. Había dos salidas, y ninguna
  servía:
  - meter el cerebro en la huella del análisis, y que cada cambio del cerebro dejara «no coincide» en las entregas del
    PRP-024;
  - o dejar una huella que no cubre lo que se importa.
- **Fix**: los tipos y la huella del margen pasan a `src/anuncios/tipos.ts`, y la prueba exige que el análisis no
  importe el cerebro. Las propuestas tienen su propia lista de código (`CODIGO_DE_PROPUESTAS`), con su prueba de cierre.
- **Aplicar en**: todo import nuevo en `src/anuncios/` que el análisis use.

### 2026-12-07: una guarda repetida pide su propia prueba
- **Error**: dos sabotajes salieron en verde.
  - Quitar la guarda del servicio que niega las propuestas a un inquilino real no se notaba, porque el manejador también
    lo niega y la prueba usaba el manejador de verdad.
  - Quitar la revisión de cada lote en `verificaPropuestas` tampoco, porque un conteo aparte cazaba lo mismo.
- **Fix**: la guarda del servicio se prueba con un manejador de propuestas que siempre contesta, con su contraprueba (la
  ficticia sí llega). En `verifica` queda una sola revisión.
- **Aplicar en**: toda defensa en profundidad: cada capa con una prueba que la vea sola. Si dos revisiones hacen lo
  mismo en la misma función, sobra una. En la fase 5 se aplicó antes de sabotear: en las órdenes de un lote, «su lote
  ancla es este» sobraba (la entrega que la aprobó ya lo dice) y se quitó.

### 2026-12-07: dos sabotajes en verde y cuatro que no compilaban
- **Error**: de 31 sabotajes de la fase 5, dos salieron en verde y cuatro no compilaban.
  - Aplicar con `--confirmada-por` y sin `--aplicar` no se notaba: ninguna prueba pasaba solo una de las dos llaves.
  - Quitar de los testigos del borrado lo que queda de las órdenes y sus decisiones tampoco: eso ya está fuera de los
    archivos del contenido (el id y la propuesta, en los índices de `gn_ordenes`; el tipo, en `gn_decisiones`), y la
    búsqueda general lo descarta. Era otra guarda repetida.
  - `if (false) return no(…${x.id}…)` no compila: dentro de una rama que nunca corre, TypeScript deja la variable en
    `never`.
- **Fix**: la prueba pasa cada llave sola y espera el seco. La exclusión que sobraba se quitó. Los sabotajes usan una
  condición que solo es falsa al correr (`&& x.id === ''`). Quedan 30, todos en rojo.
- **Aplicar en**: todo comando en seco con dos llaves, y todo sabotaje que apague una rama.

### 2026-12-07: el seguimiento listaba solo lo que se volvía a proponer
- **Error**: en la fase 4, `enSeguimiento` nombraba una orden abierta solo si la regla la volvía a dar esa semana. Una
  pausa aplicada deja el anuncio sin gasto, la regla ya no lo compara, y la orden desaparecía de la entrega justo cuando
  había algo que seguir.
- **Fix**: `seguimiento` trae todas las órdenes abiertas que leyó la entrega. Lo que se vuelve a proponer se filtra
  aparte. El sabotaje que restaura el filtro viejo sale en rojo.
- **Aplicar en**: todo «lo que ya se está haciendo» que se deriva de lo que se propondría: el cambio que se pidió borra
  la señal que lo hacía visible.

### 2026-12-07: el supervisor cazó el «90 %» del propio seguimiento, y un «100.0 %» de asistencia
- **Error**: el texto del seguimiento decía «(rango del 90 %)» escrito a mano, y el supervisor lo rechazó por
  `cifra_derivada`. Después, con 200 réplicas, una asistencia con el rango hasta 99.96 % se escribió «100.0 %», y lo
  rechazó por `seguridad_legible`.
- **Fix**: el nivel también se escribe con `Cifras`. La asistencia se trunca al décimo de punto, como la seguridad.
- **Aplicar en**: todo texto que el supervisor lee: cada número pasa por `Cifras`, también los que parecen de método.
  Una proporción que puede llegar a 1 se trunca, no se redondea.

### 2026-12-07: con el rango del 90 %, uno de cada quince veredictos concluyentes salía al revés
- **Error**: el seguimiento juzgaba con el 90 %, el rango de todo el cerebro, sin medirlo. Medido contra la verdad
  plantada, el 6.7 % de los «se sostiene» y «se refuta» caían del lado contrario (la banda hasta 10.1 %). Los casos eran
  órdenes sin efecto, con la verdad pegada al umbral: el 5 % de una cola del rango.
- **Fix**: se midieron cuatro niveles y el laboratorio eligió el 95 % con su criterio de la fase 3. El nivel pasó al
  catálogo, con su CDC.
- **Aplicar en**: todo nivel o umbral que decide lo que se le dice a un cliente: se mide como los umbrales y vive en el
  catálogo. El rango «de la casa» es una convención de lectura, no una regla de decisión.

### 2026-12-07: una política de medida que lee la huella de la propuesta cambia con el catálogo
- **Error**: la política plantada decidía con los bits de la huella de cada propuesta, que lleva la del catálogo dentro.
  Pasar el catálogo a 0.3.0 habría cambiado qué se aprobaba y qué se aplicaba, y la medida con él.
- **Fix**: la política lee la huella del tipo, el objeto y la semana. La medida con el 0.3.0 dio las mismas cifras que
  con el 0.2.0.
- **Aplicar en**: toda medida que se usa para elegir un parámetro: que no dependa del parámetro que elige.

### 2026-12-07: el truncado del «100 %» no tenía quien lo ejercitara
- **Error**: de 25 sabotajes de la fase 6, uno salió en verde: quitar el truncado de la asistencia. Ninguna prueba llevaba
  un rango que llegara a 99.95 %; el caso apareció una sola vez, en la medida de 200 réplicas. Otro no compilaba: el
  rótulo es un literal, y TypeScript no deja poner otra cadena.
- **Fix**: una prueba planta la asistencia en 99.9 % y exige el rango cerca de 1, «a 99.9 %» y ningún «100 %». El rótulo
  se sabotea con una condición que solo falla al correr, y el esquema que lo exige, con su propia prueba (una entrega sin
  rótulo no pasa). Quedan 25, todos en rojo.
- **Aplicar en**: todo arreglo que salió de una corrida grande: la prueba planta el caso y comprueba que lo ejercita.

### 2026-12-07: un tipo exportado con `export *` choca en el índice
- **Error**: `Decision` (la de la clínica, en `src/anuncios/decisiones.ts`) ya existía en `src/bayes/`. El índice del
  paquete reexporta los dos con `export *` y `tsc` dio TS2308. Node no lo habría visto: los tipos no existen al correr.
- **Fix**: `DecisionDeLaClinica`. El nombre dice de quién es la decisión.
- **Aplicar en**: todo tipo nuevo en un módulo que el índice reexporta: un nombre genérico (`Decision`, `Resultado`,
  `Estado`) choca tarde o temprano.

### 2026-12-07: la tarjeta completa es la del contrato
- **Error**: la primera versión quitaba la skill de propuestas de la Agent Card cuando el servicio no la traía
  cableada, y L15 salió en rojo.
- **Fix**: la tarjeta completa es siempre la del contrato y solo `solo` filtra. Sin su manejador, la skill responde «no
  existe».
- **Aplicar en**: toda skill nueva del contrato.

### 2026-12-07: un canario que el lector suma no queda guardado
- **Error**: el gasto canario, en una fila del export diario, no quedaba en el lote: el lector suma las filas de cada
  día. Lo cazó la comprobación de que el canario se plantó, que está para que la prueba no sea ciega.
- **Fix**: el canario va donde el almacén guarda el valor tal cual (una semana de un anuncio, un día del registro). El
  conteo canario de pacientes tiene cinco cifras y se busca sin un dígito hexadecimal al lado, porque la entrega lleva
  huellas en hexadecimal.
- **Aplicar en**: todo canario: antes de buscarlo fuera, comprobar que está dentro.

### 2026-12-07: Turbopack no deja pasar `new URL(rel, import.meta.url)` ni PGlite empaquetado
- **Error**: la primera página de la vista dio 500. PGlite empaquetado falló con «Received an instance of URL», y con PGlite
  fuera del bundle cayó growth-nova: diez constantes de ruta se escribían `fileURLToPath(new URL(rel, import.meta.url))`,
  forma que Turbopack toma por un recurso del bundle. Después, `landing-nicho/dist/etapas.js` dio «Module not found» con
  la misma forma sobre una carpeta. Llega por la marca de los inquilinos, que el manejador de la skill necesita.
- **Fix**: `serverExternalPackages: ['@electric-sql/pglite']`, y `rutaDesde(import.meta.url, rel)`
  (`src/comun/ruta.ts`), que conserva la barra final. En `landing-nicho`, la misma URL con `pathToFileURL`. Se comprobó
  que dan la misma ruta.
- **Aplicar en**: todo `dist` de una herramienta que importe una página de Next. Entró a `aprendizajes-stack`.

### 2026-12-07: la contraprueba de la semilla comparaba el texto, y el texto redondea
- **Error**: el recorrido dio 11 cifras «fijas» entre las semillas 3, 5 y 7, todas de la frecuencia. La clínica sintética
  planta la misma frecuencia de arranque en toda semilla, y el muestreo solo la mueve en el tercer decimal: «1.6» se
  escribe igual con valores distintos. La prueba de la herramienta comparaba el valor y no lo vio.
- **Fix**: cada cifra lleva su valor en `data-valor`, y el recorrido compara eso. Una cifra escrita a mano tiene el mismo
  valor en todas las semillas, y un dígito suelto lo caza la otra comprobación.
- **Aplicar en**: toda contraprueba de «sale de los datos»: se compara el valor, no su escritura.

### 2026-12-07: el filtro de las decisiones de después no tenía quien lo ejercitara
- **Error**: de 13 sabotajes de la herramienta, uno salió en verde: quitar el filtro que esconde, en una semana anterior,
  las decisiones de después. Una aprobación de después no se nota, porque su propuesta es de otra semana y tiene otra
  huella. Lo que sí se nota es una anulación posterior: la orden saldría «anulada» en la semana en que estaba vigente.
- **Fix**: la prueba de la semana anterior anula la orden en la semana 13 y exige verla vigente en la 12. Quedan 13, todos
  en rojo.
- **Aplicar en**: todo filtro por tiempo: la prueba lo ejercita con lo único que lo cambia.

### 2026-12-07: el README de la feature se escribió sin el skill `readme`
- **Error**: el `validate` cayó en `revisa:readmes`: «Qué no hace» iba como sección aparte, y la infraestructura no traía
  sus viñetas (runtime, dependencias, CPU y memoria, servicios externos).
- **Fix**: la estructura del gate, y la memoria medida en vez de supuesta.
- **Aplicar en**: todo README de `tools/` o `src/features/`: se escribe con `/readme`, que conoce lo que el gate exige.

### 2026-12-07: el velo del primer arranque de la capa tapa los clics del recorrido
- **Error**: el recorrido no pudo hacer clic: la guía de primer arranque de la capa del laboratorio intercepta el puntero.
- **Fix**: el contexto de Playwright marca la guía como vista en `localStorage`, como `scripts/recepcion/capturas.ts`.
- **Aplicar en**: todo recorrido de una pantalla de `(main)`.

### 2026-12-08: un revisor fresco encontró cuatro fallos que 189 pruebas en verde no veían
- **Error**: H1 a H4 (ver la fase 8). Tres eran de tiempo o de orden: una anulación de después, «la última» por orden
  de anotación y no por semana, y una orden aplicada que se podía anular. La prueba de H1 existía, pero miraba el estado
  que pintaba la vista, no lo que veía la skill.
- **Fix**: cada uno con su prueba y su contraprueba en rojo, y la prueba de H1 compara la huella del resultado de la
  semana antes y después de anular.
- **Aplicar en**: toda prueba de «se mira como estaba»: comparar lo que calcula el agente, no solo lo que se pinta.

### 2026-12-08: un sabotaje en verde no siempre es un hueco
- **Error**: S08 (pausar sin `decidido`) quedó en verde, y parecía un hueco. Medido: en 200 réplicas, ninguna
  comparación pasa 0.9 sin estar decidida. Es un mutante equivalente.
- **Fix**: antes de escribir una prueba, medir si el sabotaje cambia algo. Si no cambia nada, se anota y no se inventa una
  prueba.
- **Aplicar en**: toda tabla de sabotajes: «verde» se distingue de «equivalente».

### 2026-12-08: la página contaba y lo marcaba como de la entrega
- **Error**: el recorrido revisaba el marcado (`data-cifra`, `data-origen`), no la procedencia. El encabezado contaba las
  propuestas para aprobar con `.length` y lo envolvía en `DeLaEntrega`.
- **Fix**: la página publica los datos de la semana, y el recorrido exige que cada texto marcado y cada par de valor y
  texto estén ahí tal cual. El encabezado da los ids.
- **Aplicar en**: todo chequeo de «sale de X»: comparar con X, no con la etiqueta que dice que sale de X.

### 2026-12-08: volver a correr el recorrido reescribe las capturas registradas
- **Error**: el `validate` cayó en `verifica:evidencia`: el recorrido de la fase 8 reescribió dos capturas (el encabezado
  con ids y el seco que dice qué dice el escrito), y su sha256 ya no era el del manifiesto.
- **Fix**: `npm run evidencia -- registra <ruta…>` con las que cambiaron (reemplaza su entrada); subirlas al release
  sigue siendo del laboratorio.
- **Aplicar en**: todo recorrido que escriba en una carpeta de evidencia ya registrada: registrar después de correrlo, o
  correr las contrapruebas en el scratchpad, como P1 y P2.

### 2026-12-06: el typecheck de la raíz también lee `pruebas/` (dos veces)
- **Error**: en las fases 1 y 2, la prueba nueva pasó con `node --test` y con el `tsc` de la herramienta, y el
  `validate` salió rojo en typecheck: el `tsconfig` de la raíz incluye `tools/*/pruebas/*.ts` y el de la herramienta no.
  Anotaciones a mano en los callbacks (`(f: { date_start: string }) =>`) chocan con el tipo inferido.
- **Fix**: dejar que los callbacks infieran el tipo de lo que devuelve el sintético, y antes del commit correr
  `npx tsc --noEmit` en la raíz (5 s), no solo el `tsc -p` de la herramienta.
- **Aplicar en**: toda prueba nueva en `tools/*/pruebas/`. En la fase 1 no se anotó, y por eso se repitió. En la fase 4
  se corrió antes del commit y cazó siete errores en las pruebas y la evidencia: la regla funciona. En la fase 5 cazó dos
  más: la bandera `s` de una regex (el `target` de la raíz es anterior a ES2018) y un objeto armado con `...` que perdía
  la firma de índice.

### 2026-12-06: el verificador del kernel lee el español al pie de la letra
- **Error**: «queda bajo 71.4 %» salió como dirección falsa (`baj[óo]` lee «bajo» como «bajó»). «No causa», «subirá» o
  un número en palabras («los dos anuncios») también se leen.
- **Fix**: «por debajo de», ningún número en palabras, nada de «causa» en un texto de propuesta (el rótulo «antes y
  después, no causa» va en el alcance y en el seguimiento). La prueba de la entrega limpia lo vigila.
- **Aplicar en**: todo texto que pase por `verificaNarracion`.

---

## Gotchas

- [x] **Meta y los anunciantes de salud** (verificado el 2026-12-06).
  - **Lo que Meta sí dice, con cita**: desde el 2025-09-02 marca y bloquea las conversiones personalizadas que sugieren
    una condición de salud. Entró al glosario como `regla_conversiones_personalizadas_salud`, con la cita literal de
    la página de Custom Conversions. Dice lo mismo de los públicos personalizados y similares.
  - **Consecuencia**: la clínica mide con eventos estándar (lead, conversación) y no nombra una conversión
    personalizada por un tratamiento.
  - **Lo que ninguna de las páginas revisadas dice**: si estas restricciones aplican en México, ni si los anunciantes
    de salud tienen limitados los eventos estándar. Queda **desconocido**. El cerebro lee lo que trae el export y no
    supone que hay compras ni citas.
- [ ] **En una clínica, `action_values` suele venir vacío**: un lead no trae valor. El ROAS de Meta sale nulo y lo que
  cuenta es el MER contra lo registrado.
- [x] **RF-103 compara etapas** (fase 1): leads contra pacientes siempre da «Meta se atribuye más». Sin la etapa declarada,
  el aviso miente.
- [ ] **Pocos pacientes por semana**: con `MINIMO_LEADS_CONVERSION` y una clínica chica, la mayoría de las semanas
  saldrá «seguir midiendo». No se baja el mínimo para que haya propuestas.
- [ ] **La temporada dental** (diciembre, regreso a clases, aguinaldo) mueve la demanda: el seguimiento de antes y
  después la absorbe como si fuera efecto de la orden. De ahí el rótulo.
- [ ] **Una orden que se ejecuta a medias** (pausa uno de dos anuncios) se ve en el export como «aplicada en parte».
  El seguimiento lo dice así y no la redondea. **Hoy** (revisor de la fase 8, leído del código): `presupuesto()` exige
  que se vean todos los cambios, así que una orden a medias sale «no», nunca «sí». Solo `mover_presupuesto` lleva dos
  cambios, y no se evalúa. Un estado «en parte» queda para cuando mover tenga umbral.
- [ ] **«No pausar lo que otra manda probar» no se dispara con los lotes de hoy** (revisor de la fase 8): lo que se
  pausa es un anuncio y lo que se prueba, un componente (un título, una imagen), y no comparten id. La regla se prueba
  con un id plantado. Que se dispare de verdad pide saber qué anuncios llevan cada componente: la lectura de componentes
  tendría que guardarlo, y eso cambia la huella del análisis del PRP-024. Lo decide el laboratorio.
- [x] **El id corto de una propuesta tiene que ser legible y no chocar** (fase 2: «P-» y 4 hex o más, el más corto sin choque) con el patrón que `verify:gobernanza` lee
  como identificador de caso (una «T» mayúscula seguida de dígitos). Usar otra letra, como «P-» más hexadecimal.
- [ ] **Antes de `concilia` hay que comprobar que el parámetro llega a la salida** (aprendizaje del PRP-024 sobre
  `ausenteEsCero`): con huecos sin declarar, la rentabilidad sale nula y una contraprueba de semilla o margen pasa en
  verde al revés.
- [x] **La frecuencia no se promedia** (fase 1) (glosario, `frequency`): el prototipo dice «4.0 veces en promedio por semana»
  y su gráfica termina en ~4.3. La frecuencia de un periodo se le pide a Meta para ese periodo
  (`time_increment`), y con desgloses horarios Meta devuelve 0, no nulo.
- [x] **Clics no son personas** (fase 1): «8,130 personas hicieron clic» en el prototipo son clics. Personas son los campos
  únicos, que además son estimados y no se suman entre filas.
- [x] **«100 %» con 4,000 muestras** (fase 2: `Cifras.seguridad` trunca): la resolución es 1/4000. Si ninguna muestra contradice, se dice «más de 99.9 %».
- [x] **PGlite admite un proceso por carpeta** (fase 7: almacén en memoria) (`base.lock`, PRP-024): la vista no abre la base del CLI. Usa la suya,
  de sintéticos, en memoria o en su propia carpeta.
- [x] **Turbopack rastrea el disco que toca un route handler** (fase 7: además reescribe `new URL(rel, import.meta.url)`; ver Aprendizajes) (aprendizajes del stack): la página de la vista importa
  el `dist` de growth-nova, y la base de sintéticos se crea con `mkdtemp` o en memoria, nunca en una ruta de `process.env`.
- [x] **La calibración genera muchas filas** (fase 3: 1,000 réplicas en unos dos minutos; las pruebas rehacen 60): los generadores de `sinteticos/` sacan la binomial como suma de
  uniformes (PRP-024). Las pruebas usan tamaños chicos, y la evidencia, el tamaño completo.

## Anti-Patrones

- NO cambiar una cifra de RF-97 a RF-105: el cerebro envuelve, no reescribe (L1 lo vigila).
- NO poner un umbral a ojo: se mide en la fase 3 y lo fija el laboratorio.
- NO proponer subir el gasto, un creativo nuevo ni segmentar personas.
- NO aprobar varias propuestas con un comando, ni aprobar sin el escrito del cliente.
- NO guardar el texto del escrito del cliente, ni imprimir en la terminal una cifra o un nombre.
- NO dejar que el agente escriba decisiones u órdenes, ni conceder DELETE o BYPASSRLS (C7).
- NO presentar el seguimiento de antes y después como causa, ni lo atribuido como incremental (RF-132).
- NO llamar a Meta ni guardar un token de Meta.
- NO cambiar el catálogo sin CDC (C1), ni meter instrucciones para un modelo en el paquete.
- NO usar `sinteticos/` en el camino de un inquilino real (L2).

---

*PRP aprobado el 2026-12-06. Fases 1 y 2 hechas el 2026-12-06; de la 3 a la 7, el 2026-12-07; la 8, el 2026-12-08.*
