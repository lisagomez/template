# Spec 033 — Glosario de fórmulas de Meta: la fuente única de las cifras de anuncios, citada, ejecutable y con su regla de agregación

> **Estado: retroactiva, pendiente de aprobación del laboratorio** (redactada el 2026-12-25).
> Registra el QUÉ del goal `docs/goals/glosario-meta.md` (compilado el 2026-12-04, con su topología en
> `docs/goals/glosario-meta-grafo.json`), que se construyó ese mismo día sin spec propia y entró a `main` en el #402.
> Lo construido es la herramienta `tools/glosario-meta`: 449 entradas al 2026-12-25 (439 al cerrar el goal), la capa
> sintética de anuncios de Meta que sirve el Estudio, y pymes-marketing y ventas-whatsapp importando sus cifras de Meta
> en vez de calcularlas. Después del goal entraron las dimensiones por componente (#405, 2026-12-04), nueve reglas de
> medición (#413, 2026-12-05), la regla de conversiones de salud (#420, 2026-12-06) y tres CDC firmados (#442, 2026-12-13).
> La evidencia está en el reporte `docs/goals/glosario-meta-reporte.md`, el README de la herramienta, sus pruebas, las
> tres entradas del 2026-12-13 en `.claude/gobernanza/BITACORA-CDC.md` y la nota `.claude/memory/project/glosario-meta.md`.
> Las cifras de hoy salen de la suite corrida el 2026-12-25 contra el `dist` ya construido: 40 de 42 pruebas en verde,
> sin correr L8.
>
> **Decisiones del laboratorio que esta spec conserva:**
> - 2026-12-04, en el goal, literal: «el glosario es **una fuente única** que importan las piezas que hoy leen datos de
>   Meta. Estudio-dashboards lo expone como métricas de su capa. pymes-marketing y ventas-whatsapp dejan de calcular
>   ROAS y costo por resultado por su cuenta.»
> - 2026-12-05, al aprobar el PRP-024: las citas de los análisis de anuncios salen del glosario (commit `42b0e9bb`).
> - 2026-12-13, tres CDC firmados con «capa A basta»: los dos generados entran al registro del padrón; una rama del
>   árbol de decisión de `AGENTS.md` manda aquí las cifras de Meta; L9 vigila todo el repo, no solo dos consumidores.

## Contexto y objetivo

Hasta el 2026-12-04 el repo tenía tres versiones de la misma cuenta: pymes-marketing calculaba el costo por resultado y
llamaba «frecuencia» al máximo de las frecuencias diarias, ventas-whatsapp calculaba su ROAS por fila y en total, y
nadie decía de dónde salía cada definición. Un ROAS de la semana promediado desde los días, o un alcance sumado entre
días, da una cifra que Meta nunca reportó, y con esa cifra un cliente decide cuánto gastar.

El objetivo es un glosario de referencia que un analista senior de performance tendría junto al monitor, con cada
fórmula ejecutable, citada y verificable, y que sea la única fuente de cada cifra de Meta del repo. Cada entrada dice
qué es la cifra (la definición de Meta, con su URL y su fecha), cómo se calcula y cómo se agrega entre filas. Lo que no
es de Meta lo dice su clase, y lo que no se puede agregar sin mentir sale sin valor y con el motivo, nunca aproximado.

## Usuarios / actores

- **Quien dirige**: pregunta en el Estudio «¿qué es el CPM?» o «¿por qué mi ROAS de la semana no es el promedio de los días?».
- **Quien diagnostica una campaña**: lee frecuencia, costo por resultado, CTR de enlace, ROAS de compra o costo por
  conversación de WhatsApp calculados con la regla de Meta.
- **El asesor de ventas**: traduce cifras de Meta a negocio (ROAS de equilibrio, CAC, ticket promedio, periodo de recuperación).
- **Las piezas consumidoras**: pymes-marketing y ventas-whatsapp (los consumidores del goal), growth-nova (desde el #405,
  del 2026-12-04) y el Estudio, que expone la capa.
- **Un agente de la fábrica**: necesita un ROAS o un CPM; la rama del árbol de decisión lo manda aquí.
- **El laboratorio**: decide lo que el goal deja abierto y firma los CDC.
- **El cliente anunciante**, que no usa el glosario pero gasta con sus cifras: es a quien protege la sección de impacto.

## Historias de usuario

- H1: Como quien dirige, quiero la definición de Meta de una métrica con su URL, su fórmula y cómo se agrega, para no
  confiar en una explicación de memoria.
- H2: Como quien diagnostica, quiero que el ROAS de varios días salga de las sumas y no del promedio de los días, para
  no leer una cifra que Meta nunca dio.
- H3: Como quien diagnostica, quiero que el alcance y la frecuencia de un periodo no se inventen desde filas diarias,
  para no ver una frecuencia que no es la del periodo.
- H4: Como asesor, quiero que cada fórmula diga si es de Meta, derivada de campos de Meta o de negocio, para saber a
  quién atribuirla ante el cliente.
- H5: Como quien compara periodos, quiero ver lo que Meta retiró o renombró con su fecha y su reemplazo, para no
  comparar impresiones de antes con vistas de ahora.
- H6: Como dueño de un consumidor, quiero que pasar a la fuente única liste cada cifra o veredicto que cambie con su
  porqué, para que nada cambie en silencio.
- H7: Como agente, quiero pedir una cifra de Meta por su nombre y que una que no existe sea un error, para no escribir
  la cuenta a mano.

## Requisitos funcionales (criterios de aceptación en EARS)

**Lo que lleva cada entrada**

- RF-1: EL SISTEMA identificará cada entrada con un nombre estable, igual al campo de Meta cuando Meta lo devuelve.
- RF-2: EL SISTEMA dará en cada entrada su nombre en español, la API y los niveles en que existe, y su unidad.
- RF-3: EL SISTEMA dará en cada entrada una definición con su texto literal, su URL y su fecha de consulta.
- RF-4: EL SISTEMA asignará a cada entrada una de cinco clases según su fuente: de Meta, del Centro de ayuda de Meta,
  derivada de campos de Meta, de negocio o no verificada.
- RF-5: SI una entrada se atribuye a Meta, ENTONCES EL SISTEMA exigirá que su cita esté literal en una página de Meta.
- RF-6: SI Meta no escribe la fórmula, ENTONCES EL SISTEMA marcará la entrada como derivada con su derivación desde
  campos citados, o como no verificada.
- RF-7: EL SISTEMA no atribuirá a Meta una definición o una fórmula que solo dice un blog, un proveedor u otro tercero.
- RF-8: SI Meta da una razón o un promedio ya calculado sin publicar sus componentes, ENTONCES EL SISTEMA dará el campo
  tal cual y no le inventará una fórmula.
- RF-9: EL SISTEMA dará en cada entrada una de ocho reglas de agregación, con su porqué y, si existe, la frase de Meta
  que la respalda.
- RF-10: EL SISTEMA declarará en cada entrada si depende de la ventana de atribución, del tipo de acción, del desglose
  o de un umbral de privacidad.
- RF-11: EL SISTEMA marcará en campos separados las entradas que Meta llama estimadas y las que llama «in development».
- RF-12: EL SISTEMA dará en cada entrada la versión de la API contra la que se verificó, o que su página no es versionada.
- RF-13: SI una entrada está deprecada, en retiro o retirada, ENTONCES EL SISTEMA dará su fecha, la cita que lo dice y
  su reemplazo, o declarará que no lo tiene.
- RF-14: EL SISTEMA dará en cada entrada el error típico al usarla.
- RF-15: DONDE una entrada sea una regla de cálculo (ventana, deduplicación, tarifa), EL SISTEMA la enunciará en prosa
  con su cita.
- RF-16: SI se pide agregar una regla de cálculo, ENTONCES EL SISTEMA fallará en vez de tratarla como una cifra.

**Calcular y agregar**

- RF-17: EL SISTEMA calculará cada fórmula desde una sola expresión, de la que salen también su texto para personas y
  su métrica en la capa del Estudio.
- RF-18: SI se pide una entrada que no existe, ENTONCES EL SISTEMA fallará con un error que dice que se propone como
  entrada, en vez de devolver un valor vacío.
- RF-19: CUANDO agregue varias filas de una cifra aditiva, EL SISTEMA las sumará.
- RF-20: CUANDO agregue varias filas de una razón, EL SISTEMA la recalculará con las sumas de sus componentes y nunca
  con el promedio de las razones.
- RF-21: SI a una fila le falta un dato, ENTONCES EL SISTEMA no lo tomará como cero.
- RF-22: SI a alguna fila le falta un dato, ENTONCES EL SISTEMA marcará el resultado como incompleto con el número de
  filas que faltaron.
- RF-23: SI a todas las filas les falta el dato, ENTONCES EL SISTEMA devolverá la cifra sin valor y con el motivo.
- RF-24: SI una fórmula divide entre cero, ENTONCES EL SISTEMA devolverá la cifra sin valor, nunca cero ni infinito.
- RF-25: SI se agregan varias filas de una cifra que Meta deduplica (alcance, frecuencia, únicos), ENTONCES EL SISTEMA
  devolverá la cifra sin valor con el motivo de que solo Meta la da en el nivel pedido.
- RF-26: SI se agregan varias filas de una cifra estimada o modelada por Meta, o de una razón sin componentes, ENTONCES
  EL SISTEMA devolverá la cifra sin valor y con su motivo.
- RF-27: CUANDO agregue una foto como los seguidores, EL SISTEMA tomará la última de cada entidad en el tiempo y sumará
  entre entidades.
- RF-28: DONDE la entrada sea el pico entre filas, EL SISTEMA devolverá el valor más alto bajo un nombre distinto del de
  la cifra del periodo.
- RF-29: SI las filas mezclan ventanas de atribución, ENTONCES EL SISTEMA devolverá la cifra sin valor y con el motivo.
- RF-30: SI las filas mezclan tipos de resultado o de acción, ENTONCES EL SISTEMA devolverá la cifra sin valor y con el
  motivo.
- RF-31: CUANDO reciba una sola fila con la cifra que Meta ya calculó en ese nivel, EL SISTEMA devolverá esa cifra
  marcada con origen Meta.
- RF-32: SI el campo de Meta de una entrada es un insumo de su fórmula, ENTONCES EL SISTEMA no lo devolverá como la
  cifra de la entrada.
- RF-33: CUANDO reciba una fila cruda de Insights, con números como cadenas y acciones como listas, EL SISTEMA la
  convertirá en las variables de la fórmula leyendo la ventana pedida.
- RF-34: SI una acción no aparece en la fila cruda, ENTONCES EL SISTEMA la leerá como dato ausente y no como cero.
- RF-35: SI una entrada genérica por tipo de acción se pide sin el tipo, ENTONCES EL SISTEMA fallará en vez de elegir uno.

**Desgloses por componente del anuncio**

- RF-36: EL SISTEMA catalogará los desgloses por componente del anuncio con lo que agrupa cada uno, las métricas que
  Meta admite con él y si se combina con otros, todo citado.
- RF-37: CUANDO se revise una consulta antes de pedirla, EL SISTEMA nombrará cada choque con lo que Meta publica: un
  desglose que no se combina, una métrica que no admite o un nivel donde no está.

**Cobertura y trazabilidad**

- RF-38: EL SISTEMA tendrá una fila por cada sección del índice de la documentación de Meta y de sus índices por área,
  cubierta o descartada con su motivo.
- RF-39: EL SISTEMA dará cuenta de cada ficha que leyeron los extractores y de cada fórmula que el repo calculaba antes,
  como entrada o como descarte con su motivo.
- RF-40: EL SISTEMA registrará la revisión ciega con el modelo que la hizo, distinto del de los extractores, y la
  resolución de cada discrepancia.
- RF-41: SI una discrepancia de la revisión ciega queda sin resolver con cita, ENTONCES EL SISTEMA bajará la entrada a
  no verificada.
- RF-42: EL SISTEMA no hará peticiones de red ni usará un token de Meta al calcular ni en sus pruebas.

**Una sola fuente**

- RF-43: EL SISTEMA dará a pymes-marketing y a ventas-whatsapp cada cifra de Meta que muestran, sin que ninguno la
  calcule por su cuenta.
- RF-44: SI el código de una herramienta o una feature del repo calcula en línea una cifra de Meta, ENTONCES EL SISTEMA
  pondrá el gate en rojo hasta que se importe del glosario o se declare como excepción con su motivo.
- RF-45: SI una excepción declarada ya no corresponde a ningún cálculo del código, ENTONCES EL SISTEMA pondrá el gate
  en rojo.
- RF-46: CUANDO pasar a la fuente única cambie una cifra o un veredicto que un consumidor mostraba, EL SISTEMA lo
  listará con su porqué.
- RF-47: SI una cifra de un consumidor cambia sin estar listada, o una listada no cambia, ENTONCES EL SISTEMA pondrá en
  rojo la suite de ese consumidor.

**El Estudio y lo generado**

- RF-48: EL SISTEMA generará desde las entradas la capa de anuncios de Meta del Estudio, con la definición citada de
  cada métrica como su descripción.
- RF-49: EL SISTEMA dejará fuera de la capa, con su motivo escrito, toda métrica que la capa no puede agregar sin
  mentir.
- RF-50: CUANDO el Estudio describa una métrica de la capa de Meta, EL SISTEMA dará su fórmula, su clase, su definición
  con la URL de Meta y su regla de agregación.
- RF-51: CUANDO el Estudio consulte la capa de Meta sobre los datos sintéticos, EL SISTEMA dará las mismas cifras que
  el conteo directo.
- RF-52: MIENTRAS el Estudio sirve la capa de Meta, EL SISTEMA mantendrá sin cambios el núcleo del Estudio, golfo_norte
  y su set de referencia congelado.
- RF-53: EL SISTEMA generará desde las mismas entradas el glosario legible para personas, con su tabla por área y clase.
- RF-54: SI la capa o el glosario legible difieren de lo que generan las entradas, ENTONCES EL SISTEMA pondrá el gate
  en rojo.

## Requisitos no funcionales

- **Sin dependencias**: el glosario no importa React, Next, Supabase ni ningún paquete (constitución, art. 3).
- **Agregar bien se prueba con trampas**: 23 casos dorados con 7 trampas plantadas (alcance sumado, promedio de razones,
  dato ausente como cero, mezcla de tipos, mezcla de ventanas, división entre cero y foto sumada en el tiempo). Otro
  agente calculó los esperados sin el código del glosario, y la cuenta ingenua de cada trampa no da el esperado.
- **Citas literales con fecha**: 629 citas en 116 páginas, todas encontradas al volver a bajarlas el 2026-12-06. Valen
  a esa fecha: las pruebas no van a la red, y re-verificarlas es un paso a mano.
- **Medido el 2026-12-04** (README): cargar el glosario tarda unos 20 ms y suma unos 22 MB de memoria; 10,000
  agregaciones de CPM, unos 10 ms; construir y cuadrar la capa, unos 9 s.
- **Peso**: unos 900 KB de fuente; un componente de navegador que lo importe lo arrastra entero (reporte, §10).
- **Plataforma**: Node 22.18 o posterior.
- **Nada sale del perímetro**: la capa es sintética y el glosario no envía nada a ningún lado.
- **Idioma**: nombres y documentación en español; las citas, en el idioma de la página de Meta.

## Casos límite

- Sin filas: la cifra sale sin valor y con el motivo «sin filas».
- Números como cadena, vacíos o un guion: el guion y el vacío son dato ausente, no cero.
- Con una sola fila manda la cifra de Meta, salvo que sea un insumo: el costo por venta valía el gasto entero hasta que
  L10 lo cazó el 2026-12-04 (reporte, §8).
- Una foto en varias filas con alguna sin fecha: sale sin valor, porque no se sabe cuál es la última.
- Que el alcance no se sume entre días es inferencia de la deduplicación: Meta lo escribe solo para los niveles.
- La escala ×100 de los «percentage» de Meta (CTR y tasas) se infiere de la palabra y de los ejemplos.
- `purchase_roas` se lee como `omni_purchase` por el rótulo de Meta: es inferencia, declarada en su derivación.
- No hay un campo de Meta con el tipo de resultado: la mezcla se detecta con la columna de tipo de la exportación.
- Meta da cuatro fechas para el retiro del alcance de Facebook: se toma v26.0 y el conflicto se declara en la entrada.
- Nueve métricas de reacciones que el changelog da por deprecadas y la referencia v27 sigue listando: «dudoso».
- La consulta revisada trae un desglose que no está en el catálogo (edad, uno inventado): hoy no se dice nada.

## Impacto sobre terceros (control C4)

No hay una AISIA propia del glosario. La más cercana es `.claude/gobernanza/AISIA-growth-nova-anuncios.md` (firmada el
2026-12-12), que cubre el análisis de growth-nova que consume el glosario. Ninguna AISIA nombra a pymes-marketing ni a
ventas-whatsapp. Lo de abajo sale del goal, del reporte y de esa AISIA.

| Parte afectada | Daño con el sistema funcionando bien | Qué lo mitiga |
|---|---|---|
| El cliente anunciante | Una razón promediada o un alcance sumado le muestra un ROAS, un CPM o una frecuencia que Meta no dio, y gasta de más o apaga lo que funcionaba | Las razones se recalculan con sumas (RF-20); lo deduplicado sale sin valor (RF-25); casos dorados con las trampas plantadas |
| El cliente anunciante | Una cifra incompleta se lee como completa: días sin fila, acciones omitidas | El dato ausente no es cero y el resultado dice cuántas filas faltaron (RF-21, RF-22, RF-34); el panel del dueño muestra «—» donde antes mostraba 0 |
| El cliente anunciante | Se suman ventanas de atribución o tipos de resultado distintos | Sale sin valor y con el motivo (RF-29, RF-30) |
| El cliente anunciante | Compara un periodo con otro cuando Meta cambió la definición | Vigencia con fecha y reemplazo (RF-13); «in development» marcado (RF-11) |
| El cliente anunciante | Lee como causa un ROAS que Meta se atribuye | Fuera del glosario: lo cubren la AISIA de growth-nova y la spec 019 (RF-131, RF-132) |
| La agencia o el asesor | Presenta como de Meta una fórmula que Meta no escribe | Clase por entrada, cita literal en página de Meta (RF-5, RF-7) y revisión ciega con otro modelo (RF-40) |
| Quien usa pymes-marketing o ventas-whatsapp | Pasar a la fuente única le cambia un veredicto sin aviso | Cambios listados y vigilados por la suite del consumidor (RF-46, RF-47); en los fixtures no cambió ningún veredicto |
| Las personas que ven los anuncios | Ninguno: Meta solo da conteos agregados y la capa es sintética | La herramienta no lee ni guarda datos de personas |

**El límite.** El daño principal recae sobre el dinero del cliente, que no firmó: una cifra mal agregada no se
autoriza con una entrada del registro de riesgo. Por eso el diseño responde «sin valor y con el motivo» donde una
aproximación habría sido cómoda, y por eso la frecuencia diaria máxima no se llama «frecuencia».

## Fuera de alcance

- Llamar a Meta: no hay token ni peticiones a la Graph API; se leen filas que alguien ya bajó.
- Calcular el alcance o la frecuencia de un periodo desde filas diarias: eso solo lo da Meta.
- Decidir umbrales y veredictos de negocio, como si una frecuencia de 3 es mucha: es de cada consumidor.
- Decir qué componente causa más conversiones, o llamar incremental a una cifra sin grupo de control.
- Ejecutar como funciones las 75 reglas de cálculo: están citadas y enunciadas, y la que cobra cada mensaje de
  WhatsApp sigue en la tarjeta de tarifas de ventas-whatsapp.
- Actualizar esa tarjeta de tarifas y corregir el «39 días sin resultados» de pymes-marketing: los dos son decisiones del
  laboratorio (Dudas abiertas).
- Cuadrar la capa con datos reales: la capa es sintética.
- El glosario que acompaña la entrega de un análisis de anuncios: lo define la spec 019 (RF-129 a RF-132), que saca sus
  citas de aquí.
- Vigilar con L9 lo que no es `src`: scripts, laboratorio, pruebas e2e y los YAML de la capa.
- Publicar el paquete en npm, que es gate humano, o empaquetar los consumidores.

## Criterios de finalización

Retroactiva: estos son los que el goal se puso y la evidencia con que se cerraron.

- Los 11 lazos del grafo en verde, cada uno con su contraprueba en rojo (grafo y reporte, §5; el 2026-12-25 se
  corrieron 40 de 42 pruebas en verde, todas menos las dos de L8).
- La tabla por área y clase, y la cobertura del enlace sección por sección (reporte, §1 y §4; `GLOSARIO.md` al día).
- La revisión ciega: 52 discrepancias con otro modelo, 0 abiertas (reporte, §6).
- Las suites de los consumidores en verde, con la lista de lo que cambió (reporte, §8).
- El Estudio describe el CPM y el ROAS de compra con fórmula y URL de Meta, y sus consultas igualan el conteo directo
  (reporte, §9).
- `npm run validate` en verde tras el commit: según la nota de memoria, el #402 entró con el CI `gates` en verde.
- Pendiente: la aprobación de esta spec por el laboratorio.

## Dudas abiertas

- [NECESITA ACLARACIÓN: ¿se actualiza la tarjeta de tarifas de ventas-whatsapp a la ventana gratuita «up to 7 days» y
  al cupo de 1,000 mensajes que ya publica Meta, o el simulador del piloto sigue con 72 h? Abierta desde el 2026-12-04.]
- [NECESITA ACLARACIÓN: el aviso «39 días sin resultados» de pymes-marketing con una fila por periodo, ¿se corrige, y
  bajo qué spec?]
- [NECESITA ACLARACIÓN: las 10 entradas que entraron después del goal (las 9 reglas de medición del 2026-12-05 y la de
  conversiones de salud del 2026-12-06) solo pasaron por la verificación literal; la revisión ciega es del 2026-12-04.
  ¿Se revisan a ciegas o basta la cita literal?]
- [NECESITA ACLARACIÓN: ¿basta la inferencia por ejemplos para el ×100 de CTR y tasas, o se exige una página de Meta que
  lo diga antes de usarlo con un cliente real?]
- [NECESITA ACLARACIÓN: ¿con qué exportación real se cuadra la capa, y cuándo? Hoy solo está probada con sintéticos.]
- [NECESITA ACLARACIÓN: ¿cada cuánto y quién vuelve a verificar las citas? Ningún gate lo hace, porque necesita red, y
  la última verificación es del 2026-12-06.]
- [NECESITA ACLARACIÓN: ¿hace falta una AISIA para las cifras que pymes-marketing y ventas-whatsapp muestran a un
  cliente real, o alcanza la de growth-nova?]
- [NECESITA ACLARACIÓN: la revisión de una consulta no avisa de un desglose fuera de su catálogo. ¿Debe avisar?]
- [NECESITA ACLARACIÓN: pymes-marketing declara Node 20 o posterior, pero el glosario, que es su peer obligatorio, pide
  22.18. ¿Se sube el del consumidor?]
- [NECESITA ACLARACIÓN: growth-nova importa el glosario en 8 archivos de `src` sin declararlo como peer, y el README
  dice que los consumidores lo declaran. ¿Se declara o se corrige el README?]

**Contradicciones entre el goal y lo construido** (registradas, no resueltas por esta spec):

- El goal dice que la referencia de campos de Insights es un cascarón JS que pide navegador. Tiene una variante `.md`
  que se lee sin navegador. Quien sí pide navegador es el Centro de ayuda (reporte, §3).
- El goal pide capturas de Playwright del Estudio. El reporte las pone en `docs/goals/glosario-meta-capturas/`, pero
  `.gitignore` excluye los PNG de `docs/goals/` y git no tiene rastro de ellas: hoy no se pueden ver.
- El goal limitaba L9 a pymes-marketing y ventas-whatsapp. Desde el CDC del 2026-12-13 vigila cada `tools/<x>/src` y
  `src/features/<x>`, con cinco excepciones con su motivo.
- El goal dejaba los generados sin el banner del padrón. Desde el CDC del 2026-12-13 llevan el banner y están
  registrados en `generados`.
