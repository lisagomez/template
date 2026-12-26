# Spec 017 — Estratega 360: términos equilibrados entre socios, aliados y holding, en marca blanca y en tres relojes

> **Estado: construida en el laboratorio, solo con casos ficticios (2026-11-25; revisada el 2026-12-25).** La
> construyeron el goal `docs/goals/estratega-360.md` (#327 y #329, 2026-11-19), la fase 7 de la enmienda de escenarios
> (#354 y #356, 2026-11-24), el catálogo de rangos firmado (la 0.1.1 en el #353, la 0.2.0 en el #359 y la 0.3.0 en el
> #367) y la entrada de una parte por su libro (#360, 2026-11-25). Después del #367 no cambió en `main` nada de
> `tools/estratega-360`, de su página ni de esta spec. La evidencia está en `docs/goals/estratega-360-reporte.md`, en las
> tareas cerradas de `tareas.md` y en la suite de la herramienta: 72 de 72 en verde el 2026-12-25 (`npm run prueba`,
> Node 26.13). Falta RF-3: el plan de vida sigue en el estado de la página (TAR-17). Siguen abiertas las reglas por
> sembrar (TAR-12) y el cerebro de lenguaje, sin cablear (TAR-16). El esquema del caso solo admite casos ficticios
> (`ficticio: z.literal(true)`, en `src/caso.ts`); que admita uno real es una enmienda que pide la spec 020 (su TAR-4) y
> que no se ha hecho.
>
> **Aprobada** por el laboratorio el 2026-11-19 (entonces ese era su estado), con seis dudas abiertas; la de NOVA se
> resolvió al firmar (la A es de Adquisición). El plan y las tareas se aprobaron el mismo día (TAR-2). El 2026-11-20
> se resolvió la de los rangos de las palancas, y quedan cinco (con las dos añadidas el 2026-12-25, siete).
>
> El paquete del laboratorio la llamaba «016»; la 016 ya es `plano-landings-agent-first`, así que va como 017. El texto del paquete está en
> `docs/goals/estratega-360-fuentes/paquete-spec-borrador.md`; esta versión lo conserva (RF-1 a RF-24) y añade la marca
> blanca, el método de los tres relojes y la estrategia por caso (RF-25 a RF-43), por la decisión del laboratorio del
> 2026-11-19: las fórmulas de ingreso contratado y de flujo de efectivo se toman en marca blanca para que el agente
> determine la estrategia por caso de uso. El prototipo que la sustenta corre tres casos FICTICIOS (Grupo Ceiba 360,
> una red dental sintética y un taller de cocinas); ninguna cifra describe a una persona o negocio real.
>
> **Enmienda del 2026-11-24, escenarios y elección (RF-44 a RF-69, RNF-8 a RNF-10): aprobada por el laboratorio
> el mismo día.** Sale de la entrevista de ese día (seis preguntas, la del daño primero); las dos dudas que dejó las
> resolvió el laboratorio al aprobarla. Lo que ya estaba aprobado no cambia. El plan y las tareas se aprobaron ese día,
> y la fase 7 que los construye entró a `main` (#354 y #356). El laboratorio confirmó ese mismo día las cuatro lecturas
> de la construcción: la caja y el techo netos de deuda puente, la salida de un eslabón y los pesos a medias (glosario y
> casos límite), y el cálculo de la vista en el navegador (plan).

## Contexto y objetivo

Las sociedades pequeñas se rompen por términos que nadie midió: un socio pone dinero y otro pone tiempo, un aliado trae
clientes y no sabe qué le toca, y la holding reparte sin reglas. Y cada negocio gana y cobra distinto: una aseguradora
paga a 60 días con tabulador, un paciente paga al momento, una constructora paga por avance de obra y un cliente
residencial deja la mitad de anticipo. El Estratega 360 es un agente de marca blanca que entrevista a cada parte,
**determina cómo gana y cómo cobra el caso** (modalidades de ingreso, tres relojes, estructura e intercompañía), mide lo
que el negocio necesita y propone términos que cada parte puede defender en la mesa: participación, retribución
mensual, anual y de largo plazo, estructura con alcances y límites de responsabilidad, modelo NOVA, plan financiero,
presupuesto y lista de cumplimiento.

El objetivo es que **cada término tenga su razón y su cifra**, que cada cifra salga del motor y se pueda mover y
recalcular, que ninguna parte pague la mejora de otra, y que nada se firme sin la cita textual y el clic de quien firma.

**Escenarios (enmienda del 2026-11-24).** Hasta aquí la estrategia se elige mirando un solo mundo, el escenario base.
Cada caso trae además un escenario conservador y uno agresivo, pero nadie los consulta al elegir, y solo mueven la
demanda de forma pareja (crecimiento, churn, precio y conversión). Medido el 2026-11-23 con la propuesta de cada caso,
las partes dentro de la banda en base, conservador y agresivo son: Ceiba 10, 9 y 9 de 10; el taller 5, 3 y 3 de 5 (en
el conservador el socio capitalista baja a 0.43); la red dental 3, 6 y 2 de 9. La propuesta que reparte perfecto en
base se rompe en cuanto bajan las ventas. Y lo que rompe una cadena de valor casi nunca es la demanda pareja, sino un
eslabón que se va, que pide más margen o que paga tarde. La enmienda hace que la estrategia se elija mirando todos los
escenarios, con los pesos que les da quien decide, y que ningún eslabón que no está en la mesa pague esa elección.
Los términos de la enmienda:

- **Choque**: un evento con mes de inicio y tamaño dentro de un escenario. Por ejemplo, que el revendedor se vaya en el mes 8.
- **Pérdida de equilibrio** de una opción en un escenario: cuánto quedan las partes fuera de la banda de equilibrio.
- **Pérdida de caja** de una opción en un escenario: cuánta caja del libro principal al final del horizonte deja de
  tener el negocio frente a la mejor opción de ese escenario. Se mide neta de deuda puente (caja − deuda): la línea
  revolvente sostiene la caja mínima, y lo que falta lo absorbe la deuda.
- **Piso** de un eslabón: el margen mínimo con el que gana igual o más que en otra parte, en el peor escenario con peso.
- **Techo** de un eslabón: el margen máximo que deja al negocio con su caja mínima pactada, en el peor escenario con peso.
  Como la revolvente siempre sostiene esa caja, se lee en la deuda puente: el margen más alto con el que la deuda máxima no
  crece más de un 25 %, la misma tolerancia de RF-39.
- **En la mesa**: las partes que negocian y firman. Los aliados, proveedores, especialistas y franquiciatarios que no
  participan, y los eslabones futuros, no están en la mesa.

> **Al día el 2026-11-25** (#360): desde que una parte sin mes de entrada propio entra cuando abre su libro, la red
> dental queda con 2, 7 y 2 de 9 partes en banda con su propuesta, no con 3, 6 y 2. Ceiba y el taller no cambian, y
> ninguna recomendación cambia (`plan.md`, «La entrada de una parte», y TAR-23). La medición del 2026-11-23 de arriba se
> deja como se hizo.

## Usuarios / actores

- **Socios internos**: fundadores y operadores con participación en la holding o en el libro principal.
- **Aliados verticales**: expertos de un sector que traen red y conocimiento (y pueden convertirse en socios de su vertical).
- **Aliados transversales**: proveedores que sirven a todo el grupo (marketing, contable, infraestructura).
- **Franquiciatarios y dueños de unidad**: dueños de un libro propio que paga regalía, fondo y fee al principal.
- **Especialistas por honorario**: cobran un porcentaje de lo cobrado y no arriesgan capital.
- **La holding o el principal**: reparte, gobierna y responde ante inversionistas.
- **El despacho que usa el producto**: un consultor, un despacho o una incubadora que lo opera con su marca.
- **Eslabones futuros**: partes que quien decide quiere sumar a su cadena de valor y que todavía no existen; no están en la mesa.
- **El agente** (el Estratega), que determina y propone y nunca firma.
- **Abogado y contador** de las partes, que dictaminan lo que el agente marca como dictamen pendiente.

## Historias de usuario

- H1: Como socio quiero decir cuánto necesito ganar hoy y en tres años, y ver si la sociedad me lo da, para decidir con números si me conviene.
- H2: Como aliado vertical quiero saber qué gano por cada cliente que traigo y cuándo me vuelvo socio de la vertical, para no regalar mi red.
- H3: Como aliado transversal quiero un fee de mercado y un premio acotado si al grupo le va bien, sin arriesgar capital.
- H4: Como holding quiero una estructura con responsabilidad limitada por sociedad, una política de dividendos que no ponga en riesgo la caja y un registro de beneficiarios controladores al día.
- H5: Como cualquiera de las partes quiero ver si lo que recibo es proporcional a lo que aporto, comparado con los demás.
- H6: Como quien dirige quiero pedir una vista en una frase y ver el tablero regenerado con cifras de la capa semántica.
- H7: Como despacho quiero dar de alta un negocio nuevo describiéndolo, sin pedirle a nadie que programe, para atender a un cliente que no se parece a los anteriores.
- H8: Como franquiciatario quiero ver qué regalía paga mi unidad, sobre qué base y cuándo llega cada peso a mi banco, para negociar sin que me cobren regalía sobre un anticipo.
- H9: Como quien decide quiero saber qué no resuelven los términos, para no firmar una estructura que ninguna palanca puede equilibrar.
- H10: Como quien decide quiero comparar dos o tres estrategias en los escenarios que me preocupan, con el peor caso de cada una a la vista, para elegir sabiendo qué arriesgo.
- H11: Como eslabón que no está en la mesa quiero que ninguna estrategia recomendada me deje ganando menos que en otra parte cuando las cosas salgan mal, para no entrar a una cadena que me va a soltar.

## Requisitos funcionales (criterios de aceptación en EARS)

**Entrevista y plan de vida**

- RF-1: EL SISTEMA registrará por cada parte su ingreso mensual objetivo hoy y a tres años, su patrimonio objetivo a
  diez años, su horizonte de salida, su prioridad, su tolerancia al riesgo, sus horas por área y sus aportaciones
  (efectivo, propiedad intelectual y red).
- RF-2: CUANDO una parte cambie una respuesta, EL SISTEMA recalculará el modelo completo y mostrará la cobertura de su plan de vida.
- RF-3: EL SISTEMA guardará el plan de vida de cada parte en la memoria del inquilino con la clave `plan-de-vida`,
  legible solo por esa parte y por quien ella autorice.
- RF-4: SI una parte pide ver el plan de vida de otra sin autorización registrada, ENTONCES EL SISTEMA mostrará solo su
  cobertura agregada (porcentaje), nunca los montos.

**Términos y equilibrio**

- RF-5: EL SISTEMA calculará la participación de cada socio interno por valor aportado ajustado al riesgo: efectivo,
  propiedad intelectual, tiempo pagado debajo de mercado durante la ventana de riesgo y red, cada uno con su
  multiplicador visible.
- RF-6: EL SISTEMA calculará para cada parte el índice de equilibrio: valor presente de lo que recibe entre valor
  presente de lo que aporta, normalizado contra el grupo que arriesga, o contra 1.0 para quien no arriesga capital.
- RF-7: CUANDO una parte quede fuera de la banda 0.85 a 1.15, EL SISTEMA propondrá al menos una palanca con su razón en
  una frase y el efecto medido sobre todas las partes.
- RF-8: EL SISTEMA aplicará los términos negociados solo hacia adelante del mes de corte; los meses reales no cambiarán.
- RF-9: EL SISTEMA mostrará la retribución de cada parte separada en mensual (fijo, fee, comisión, rev share,
  honorario, sueldo), anual (bono) y de largo plazo (dividendo neto de ISR, participación en JV y valor de salida).

**Estructura**

- RF-10: EL SISTEMA dibujará la estructura (principal, libros, entidades, vehículos por vertical o unidad, partes) con
  capas de participación, retribución, responsabilidad y flujos intercompañía.
- RF-11: CUANDO una vertical sostenga el umbral de MRR durante los meses pactados, EL SISTEMA registrará el derecho de
  conversión del aliado y su porcentaje de JV según el tramo y el factor acordado.

**Modelo NOVA**

- RF-12: EL SISTEMA modelará por línea de ingreso sus nichos (N), las ofertas que se usan en cada nicho (O), el
  vehículo de entrega y cobro (V) y la mezcla de canales de adquisición (A).
- RF-13: EL SISTEMA mostrará por nicho el CAC cargado (gasto de adquisición, comisiones de origen y nómina de
  adquisición asignada), el churn, el LTV/CAC y los meses de recuperación.

**Plan financiero**

- RF-14: EL SISTEMA proyectará mes a mes, por libro, estado de resultados devengado, flujo de efectivo y balance hasta
  el horizonte, y verificará cada mes que activo sea igual a pasivo más capital contable.
- RF-15: EL SISTEMA mostrará la necesidad máxima de financiamiento, el mes de equilibrio operativo, el capital de
  trabajo, el capital contable, la inversión y el presupuesto del año siguiente.
- RF-16: SI un dividendo propuesto deja la caja debajo de los meses de gasto fijo pactados, deja deuda puente o hay
  pérdidas sin absorber, ENTONCES EL SISTEMA lo frenará y dirá por qué.

**Cumplimiento**

- RF-17: EL SISTEMA cruzará cada término contra reglas con fuente citada del conocimiento del template y marcará
  «por sembrar» lo que todavía no tenga regla.
- RF-18: EL SISTEMA identificará a toda persona física con 25 % o más de participación en cualquier libro después de
  cada cambio de capital y lo marcará para registro de beneficiario controlador.
- RF-19: EL SISTEMA no recomendará comprar ni vender valores (LMV art. 225).

**Tablero con agente**

- RF-20: CUANDO la persona dé una instrucción, EL SISTEMA mostrará lo que entendió (tipo, métricas, dimensiones,
  filtros, periodo y componentes que toca) antes de aplicar.
- RF-21: SI la instrucción pide una métrica fuera del catálogo o una dimensión que la métrica no permite, ENTONCES EL
  SISTEMA no la sustituirá y dirá qué falta.
- RF-22: EL SISTEMA guardará cada cambio del tablero como versión que se puede volver a abrir.

**Firma**

- RF-23: EL SISTEMA enviará un term sheet a firma solo con la cita textual de quien lo pide y su clic humano (freno de la capa).
- RF-24: EL SISTEMA no firmará por ninguna parte.

**Marca blanca**

- RF-25: EL SISTEMA tratará cada negocio como un caso de configuración validada (estructura, partes, líneas,
  pagadores, costos, intercompañía y política), sin código propio del caso en el núcleo.
- RF-26: SI un caso refiere un libro, segmento, pagador, parte o entidad que no existe, ENTONCES EL SISTEMA no lo
  correrá y dirá exactamente qué referencia falta.
- RF-27: EL SISTEMA tomará la marca, el asistente y el saludo de la composición del producto, nunca del núcleo.

**Los tres relojes**

- RF-28: EL SISTEMA valorizará cada modalidad de ingreso a tarifa contratada (tabulador, cápita, privado con
  descuento, suscripción, setup, proyecto) como producción bruta menos ajustes contractuales, con el ajuste como
  contra-ingreso.
- RF-29: EL SISTEMA asentará cada movimiento de efectivo con su fecha valor, su mes de servicio de origen, su
  actividad en la vista gerencial y en la NIF, su contraparte y si es intercompañía, anticipo no aplicado o efectivo
  restringido; la caja de cada libro será la suma de sus movimientos al centavo.
- RF-30: EL SISTEMA leerá lo cobrado por periodo de caja (liquidez) y por cohorte de servicio (calidad de cobranza).
- RF-31: EL SISTEMA verificará cada mes de cada libro que cobros operativos = IC − castigos − ΔCxC + ΔAnticipos y que
  el FCO directo sea igual al indirecto (EBITDA devengado − ΔCT − impuestos pagados).
- RF-32: EL SISTEMA eliminará al consolidar los flujos entre libros (regalías, fondos, fees, licencias y cuotas
  iniciales) y mantendrá el fondo restringido con saldo no negativo.
- RF-33: EL SISTEMA calculará una regalía sobre los cobros aplicados a servicios, sin IVA ni anticipos no aplicados.
- RF-34: CUANDO se pague una cuota inicial, EL SISTEMA la registrará completa en caja de quien la recibe, la diferirá
  en su devengo durante el contrato y la tratará como inversión de quien la paga.
- RF-35: DONDE la vista sea NIF, EL SISTEMA clasificará los pagos de arrendamiento como financiamiento.
- RF-36: CUANDO un mes tenga cierre registrado, EL SISTEMA usará sus hechos en lugar de la simulación de ese libro y
  aplicará igual los términos (honorarios, regalía, fondo, fee) sobre esos hechos.
- RF-37: EL SISTEMA calculará el FCL del inversionista y el cash-on-cash sobre él, y conservará la versión sobre EBITDA
  como proxy separado.

**Estrategia por caso**

- RF-38: EL SISTEMA determinará para cada caso sus modalidades de ingreso, sus relojes por pagador (DSO, castigo,
  anticipos, DIO, DPO, ciclo de conversión), su estructura e intercompañía, sus términos, su NOVA, su plan y su lista
  de cumplimiento, leyendo el caso y corriendo el motor.
- RF-39: EL SISTEMA propondrá solo palancas que existan en la estructura del caso y aceptará una palanca solo si
  ninguna parte que ya estaba fuera de banda se aleja más y ninguna que estaba en banda sale; SI una palanca útil
  empeora a una parte, ENTONCES EL SISTEMA buscará la palanca propia de esa parte que la compense.
- RF-40: EL SISTEMA dirá qué partes siguen fuera de banda con la propuesta y por qué los términos no las resuelven.
- RF-41: EL SISTEMA producirá la misma estrategia sin modelo de lenguaje; SI un cerebro redacta una razón con una cifra
  que el motor no dio, ENTONCES EL SISTEMA descartará esa redacción y conservará la del motor.
- RF-42: EL SISTEMA marcará la figura de IVA de cada entidad (exenta, traslada o mixta) y, CUANDO una entidad exenta
  pague servicios a una que traslada, dirá que ese IVA es costo y lo dejará como dictamen pendiente del contador.
- RF-43: SI una entidad es SAS, ENTONCES EL SISTEMA comparará sus ingresos anuales con el tope vigente de la regla
  citada y verificará que no separe reserva legal.

**Escenarios y elección** (enmienda del 2026-11-24)

- RF-44: EL SISTEMA evaluará cada opción candidata en todos los escenarios del caso, no solo en el base.
- RF-45: EL SISTEMA aceptará dentro de un escenario choques con mes de inicio y tamaño, además del cambio parejo de
  crecimiento, churn, precio y conversión.
- RF-46: EL SISTEMA modelará como choque que un eslabón se vaya, que un eslabón pida más margen, que un pagador alargue
  su plazo de pago, que se vaya el cliente más grande y que suba el costo de adquisición.
- RF-47: CUANDO quien decide agregue un choque propio con su mes y su tamaño, EL SISTEMA lo incluirá en el escenario que indique.
- RF-48: EL SISTEMA medirá por opción y escenario la pérdida de equilibrio y la pérdida de caja sin mezclarlas en un solo número.
- RF-49: EL SISTEMA mostrará junto a cada opción su peor escenario y qué partes quedan fuera de banda en él.
- RF-50: CUANDO quien decide dé pesos a los escenarios, EL SISTEMA ordenará las opciones por su pérdida esperada de
  equilibrio con esos pesos.
- RF-51: SI la pérdida de caja de una opción en un escenario con peso supera el tope que fijó quien decide, ENTONCES EL
  SISTEMA no la recomendará y dirá en qué escenario lo supera.
- RF-52: SI quien decide no fija tope de caja, ENTONCES EL SISTEMA recomendará solo por la pérdida de equilibrio, con
  la pérdida de caja a la vista y diciendo que no hay tope.
- RF-53: EL SISTEMA mostrará la pérdida esperada junto a los pesos que la producen, como consecuencia de esos pesos y
  nunca como pronóstico.
- RF-54: SI quien decide no da pesos, ENTONCES EL SISTEMA no ordenará las opciones y recomendará una solo si es igual o
  mejor que las demás en todos los escenarios y en las dos pérdidas.
- RF-55: SI sin pesos ninguna opción es igual o mejor que las demás en todos los escenarios, ENTONCES EL SISTEMA dirá
  que sin pesos no hay recomendación.
- RF-56: EL SISTEMA presentará dos o tres opciones, cada una con lo que gana en su mejor escenario y lo que aguanta en el peor.
- RF-57: EL SISTEMA no elegirá una opción por quien decide.
- RF-58: CUANDO quien decide escoja una opción, EL SISTEMA la registrará con su cita textual.

**Cadena de valor** (enmienda del 2026-11-24)

- RF-59: EL SISTEMA aceptará eslabones futuros, cada uno con su mes de entrada y lo que ganaría en otra parte.
- RF-60: EL SISTEMA tomará lo que un eslabón ganaría en otra parte de lo que diga la entrevista, con su fuente.
- RF-61: SI la entrevista no lo trae, ENTONCES EL SISTEMA usará la referencia de mercado del catálogo de rangos del giro
  y dirá que es una referencia.
- RF-62: EL SISTEMA calculará el piso de cada eslabón.
- RF-63: EL SISTEMA calculará el techo de cada eslabón.
- RF-64: SI el piso de un eslabón queda por encima de su techo, ENTONCES EL SISTEMA dirá que la cadena no es viable como
  está diseñada y en qué escenario se rompe.
- RF-65: SI una opción deja a un eslabón que no está en la mesa debajo de su piso en un escenario con peso, ENTONCES EL
  SISTEMA la mostrará marcada con ese eslabón y ese escenario y no la recomendará.
- RF-66: CUANDO el eslabón marcado acepte esa opción con su cita textual, EL SISTEMA le quitará la marca.
- RF-67: SI ni la entrevista ni el catálogo dicen lo que un eslabón ganaría en otra parte, ENTONCES EL SISTEMA marcará su piso como desconocido y
  no recomendará ninguna opción que dependa de él.

**Búsqueda en todos los escenarios** (enmienda del 2026-11-24)

- RF-68: EL SISTEMA buscará la opción de menor pérdida esperada de equilibrio en todos los escenarios con peso, sin
  salir de los rangos de las palancas.
- RF-69: SI la búsqueda agota su presupuesto, ENTONCES EL SISTEMA entregará la mejor opción que encontró y dirá que no terminó.

## Requisitos no funcionales

- RNF-1: Una corrida completa del motor tarda menos de 50 ms (medido el 2026-11-19 en Node 26: ~9 ms la red dental, ~8 ms Ceiba, ~3 ms el taller).
- RNF-2: Cada métrica del tablero existe con el mismo nombre en la capa semántica y MetricFlow la valida contra el almacén.
- RNF-3: La participación y el equilibrio calculados en SQL coinciden con el motor (prueba de paridad).
- RNF-4: El núcleo no importa React, Next ni Supabase, ni otra herramienta del template; lo que necesita de fuera se inyecta.
- RNF-5: Con los términos y supuestos del paquete del 28/10, el motor de marca blanca reproduce al motor 0.1.0: mismas bandas, eventos y pagos, y cada fila a un peso o menos.
- RNF-6: La caja de cada libro es exactamente la suma de sus movimientos, al centavo.
- RNF-7: La estrategia de un caso es determinista y se determina en menos de 10 s en Node.
- RNF-8: Probar en todos los escenarios de un caso las opciones candidatas tarda menos de 10 s en Node.
- RNF-9: La búsqueda en todos los escenarios termina o se corta en 60 s o menos en Node con Ceiba, el caso más grande del laboratorio.
- RNF-10: Con el mismo caso, los mismos choques y los mismos pesos, la búsqueda entrega la misma opción en cualquier
  máquina, también cuando se corta.

## Casos límite

- Una parte sin horas (inversionista puro): no entra al índice de equilibrio de quien opera; su referencia es la ronda.
- Una vertical sin aliado: no hay rev share ni conversión; queda marcada como lugar abierto.
- Una JV ya detonada antes de firmar: se formaliza con el factor negociado en el mes de entrada en vigor.
- Una corrida sin ronda: la necesidad de caja se cubre con deuda puente y el modelo lo dice.
- Un socio que baja a medio tiempo: su tiempo en riesgo baja y su participación se recalcula; el cambio retroactivo de acciones ya consolidadas no se hace (vesting).
- Un mes registrado con anticipos: los contratos que simuló el embudo ese mes se quitan y el anticipo neto registrado se aplica en los meses siguientes.
- Un libro que abre después del inicio (una unidad nueva): no opera ni dispone de la línea revolvente antes de su apertura.

  > **2026-11-25** (#360): una parte sin mes de entrada propio entra cuando abre su libro (`entradaDe`, en
  > `src/caso.ts`), también para contar su tiempo aportado y lo que ganaría en otra parte. Un mes propio anterior a la
  > apertura vale: es quien trabaja en abrirlo.

- Una regalía de la red que empeora a una unidad nueva: se compensa con una regalía de arranque propia de esa unidad.
- Un caso sin intercompañía ni aliados: no hay palancas de esos tipos; el estratega usa las que existen.
- Un caso con un solo escenario: no hay elección entre escenarios; la estrategia es la del base y lo dice.
- Sin pesos, todo escenario cuenta como escenario con peso, para los pisos (RF-65) y para el tope de caja (RF-51).
- Pesos que no suman uno: se normalizan y se muestran normalizados.
- Pesos a medias (un escenario sin peso): no se adivinan; ni la elección ni la búsqueda corren, y se dice cuál falta.
- Se va un eslabón que no es aliado vertical: el motor no sabe qué se pierde con su salida, así que ese choque se
  plantea como «pide más margen»; la salida modela al aliado vertical, que deja de originar su parte de los clientes.
- Un escenario con peso cero: se muestra, pero no cuenta para la recomendación ni para los pisos.
- Un choque que saca a un eslabón en el mes 8: sus términos dejan de correr desde ese mes y la cadena se evalúa sin él.
- Un eslabón futuro que entra después del horizonte: no entra al cálculo y se dice.
- Dos opciones con la misma pérdida esperada: se recomienda la de mejor peor escenario.
- Un caso donde ninguna opción deja a todas las partes en banda en ningún escenario (la red dental hoy): se elige por
  pérdida, no por «todos dentro», y se dice qué partes no resuelve ninguna opción (RF-40).

## Impacto sobre terceros (control C4)

| Parte afectada | Daño con el sistema funcionando bien | Qué lo mitiga |
|---|---|---|
| El equipo contratado | La PTU baja si la estructura traslada utilidad a otra sociedad del grupo | RF-17 y RF-32: operaciones entre sociedades a valor de mercado, visibles y eliminadas al consolidar; dictamen fiscal antes de facturar |
| Aliados, franquiciatarios y especialistas que no están en la mesa | Se negocian términos que los afectan sin su voz (p. ej. subir una regalía) | RF-7 y RF-39: toda palanca muestra su efecto sobre todas las partes y ninguna se acepta si empeora a quien ya estaba fuera; nada se firma sin ellos (RF-23, RF-24) |
| Quien firma sin entender | Acepta un porcentaje que no corresponde a lo que aporta | RF-6, RF-7 y RF-40: índice, razón en una frase y lo que los términos no resuelven; RF-23: cita textual |
| Las partes entre sí | El plan de vida de una se usa como palanca por otra | RF-3 y RF-4: memoria por parte, solo cobertura agregada |
| Pacientes, clientes finales y aseguradoras | Una estrategia que sube precios o recorta servicio para equilibrar a los socios | El estratega no tiene palancas de precio al cliente final ni de servicio: solo mueve términos entre las partes; un cambio de precio es decisión de la persona |
| Inversionistas futuros | Cifras de laboratorio leídas como reales | Todo dato dummy se etiqueta como ficticio en cada vista; sin dato real no se publica cifra |
| Eslabones que no están en la mesa (enmienda de escenarios) | Quien decide casi no le da peso al escenario malo, y la opción óptima aprieta el margen de un aliado o proveedor que se cae justo cuando las cosas salen mal | RF-65 y RF-66: la opción bajo el piso se muestra marcada y nunca se recomienda; solo la cita textual del propio eslabón le quita la marca |
| Eslabones futuros | Se les diseña un margen con lo que ganarían en otra parte estimado por quien decide, y nunca entran | RF-67: sin esa cifra el piso es desconocido y nada que dependa de él se recomienda |
| Quien decide | Lee la pérdida esperada de unos pesos puestos a ojo como un pronóstico | RF-53 y RF-54: la pérdida va junto a sus pesos, y sin pesos no se ordenan las opciones |
| Socios con su dinero en riesgo | La opción que mejor reparte en base los deja muy abajo cuando bajan las ventas (el socio capitalista del taller, en 0.43) | RF-49: el peor escenario de cada opción, con quién queda fuera de banda, siempre a la vista |

Ninguno de estos daños se autoriza con la firma de las partes: se diseñan fuera.

## Fuera de alcance

- Asesoría de inversión en valores (LMV art. 225).
- Redactar o firmar escrituras, estatutos o contratos definitivos: el sistema produce el term sheet y la lista de cláusulas; el abogado redacta.
- Cálculo fiscal definitivo (ISR con pagos provisionales, PTU, CUFIN, partes relacionadas, IVA en el flujo): el modelo es simplificado y lo dictamina el contador.
- Mover precios al cliente final o el nivel de servicio como palanca de equilibrio.
- Canales externos de chat (Telegram, WhatsApp, Slack) en fase 0.
- Sembrar reglas en `tools/conocimiento`: lo que falta queda «por sembrar» y lo siembra el laboratorio.
- Estimar la probabilidad de cada escenario: los pesos los pone quien decide; el sistema no pronostica.
- Conducir la entrevista que saca los choques (el pre-mortem): es de Growth NOVA; el Estratega recibe los choques y los evalúa.
- Mezclar la pérdida de equilibrio y la de caja en un solo número.
- Negociar con un eslabón en nombre de quien decide.

## Criterios de finalización

- Los tres casos de laboratorio corren con todas las vistas y sin errores de consola.
- Las pruebas del núcleo en verde: identidades del método, golden de Zapopan oct-2026 al peso, paridad con el motor 0.1.0, invariantes por caso y estrategia sin LLM.
- `dbt build` en verde por caso (saldo al centavo, puentes de cobro y pago, intercompañía consolidada en cero, fondo ≥ 0, paridad SQL = motor, balance, LGSM 19 y 20, propuesta que no saca a nadie de banda) y `mf validate-configs` en verde contra el almacén.
- `enchufe.json` valida con `validaEnchufe` y la composición con `compone` de `tools/capa`.
- Un revisor que no escribió el núcleo re-deriva los golden y no deja discrepancias abiertas.
- Enmienda de escenarios:
  - Antes de tocar la búsqueda se reproduce la tabla del 2026-11-23: partes en banda por escenario, con la propuesta de cada caso.
  - Un caso del laboratorio trae un choque plantado (un eslabón se va en el mes 8). La opción recomendada no es la que
    solo mira el base, y la estrategia dice por qué.
  - Contraprueba: una opción que deja a un eslabón fuera de la mesa debajo de su piso nunca sale recomendada.
  - Contraprueba: un eslabón sin lo que ganaría en otra parte deja su piso desconocido y ninguna recomendación.
  - Se mide RNF-8 y RNF-9 con Ceiba, y RNF-10 corriendo la búsqueda dos veces con un corte forzado.

## Dudas abiertas

- Precio del producto: se fija con las primeras cinco entrevistas (ERP-7).
- Dónde vive el almacén de producción (Supabase del inquilino o despacho).
- Umbral de beneficiario controlador del CFF y la RMF vigente frente al 25 % de la LFPIORPI: cotejar.
- Vigencia del umbral de 75 millones de asimilados (LISR art. 94).
- **Resuelta el 2026-11-19.** NOVA: la A es de **Adquisición** (decisión del laboratorio); el paquete decía «Atención».
- **Resuelta el 2026-11-20.** Rangos de las palancas (p. ej. regalía de una red de 4 a 10 %, honorario de especialistas de
  18 a 40 %): los fija el laboratorio en un catálogo versionado que firma, por giro lo que es mercado y para todos los
  giros lo que es política suya (multiplicadores de la cap table, participación virtual). Un caso los estrecha con su
  motivo y nunca los ensancha; sin rango en el catálogo vale el supuesto del motor, y la estrategia lo dice. Los números
  con su fuente siguen pendientes (TAR-11).

  > **Ya no lo están los que tienen fuente** (2026-11-25): la 0.3.0 del catálogo, firmada por el laboratorio (#367), los
  > fija con su fuente (`docs/goals/estratega-360-rangos-fuentes.md`). Lo que no tiene fuente sigue con el supuesto del
  > motor, y la estrategia lo dice (TAR-11).

- El cerebro de lenguaje que redacta razones y conduce la entrevista: su clase de routing y su prompt son CDC (C1); propuesta fuera del registro en `docs/goals/estratega-360-propuestas-cdc.md`.

  > **Sin cambios al 2026-12-25**: ni `.claude/gobernanza/BITACORA-CDC.md` ni `.claude/routing-modelos.json` tienen la
  > clase `agente-estratega`, y no hay nada cableado. La CDC-3 (el prompt de la entrevista) la absorbió, como plantilla
  > sin modelo, la entrevista del goal `growth-nova` (campo `plan.objetivos` de `tools/growth-nova/src/expediente/campos.ts`).
  > Cablearla con un modelo es un CDC de ese goal (`docs/goals/growth-nova-propuestas/INDICE.md`).

- [NECESITA ACLARACIÓN: las huellas versionadas de las semillas de la capa semántica (`semantica/semillas/_huellas.json`,
  del 2026-11-24, `b42ffa3b`) no coinciden con lo que genera hoy el motor. Recalculadas el 2026-12-25 con la lógica de
  `semantica/genera.mjs` y sin escribir en el repo, 11 de las 29 tablas salen distintas: las ocho del motor, los términos,
  los términos intercompañía y las razones de la propuesta. Las de configuración coinciden. Después vinieron #359, #360 y
  #367, que cambiaron la propuesta, pero no comprobé que sean la causa. En `main` no consta una corrida de `dbt build` y
  MetricFlow posterior, así que RNF-2, RNF-3 y el criterio de dbt se probaron antes de esos cambios. ¿Se regenera la capa
  y se vuelve a correr?]
- [NECESITA ACLARACIÓN: ¿qué debe mostrar RF-15 como mes de equilibrio cuando el negocio ya tiene EBITDA positivo al
  empezar la serie? Hoy es el primer mes, a partir del cuarto de la serie, que cierra tres meses seguidos con EBITDA
  positivo (`src/terminos/lectura.ts`), así que en ese caso sale el cuarto mes por construcción y no un equilibrio. Lo
  señaló el reporte del goal 1 del entregable de la plataforma (rama `plataforma/entregable`, `c92c38c7`, sin PR) con la
  red dental, que da enero.]
- **Resuelta el 2026-11-24.** Sin tope de caja: se recomienda solo por equilibrio, con la pérdida de caja a la vista
  (RF-52). Esa caja es de quien decide, así que no fijar el tope es un riesgo suyo y no cae sobre terceros; la
  entrevista de Growth NOVA le pregunta el tope.
- **Resuelta el 2026-11-24.** Lo que gana un eslabón en otra parte: manda la entrevista con su fuente (RF-60); sin ella,
  la referencia de mercado del catálogo de rangos del giro, dicha como tal (RF-61); sin ninguna, el piso es desconocido (RF-67).
