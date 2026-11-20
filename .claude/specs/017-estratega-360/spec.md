# Spec 017 — Estratega 360: términos equilibrados entre socios, aliados y holding, en marca blanca y en tres relojes

> **Estado: aprobada** por el laboratorio el 2026-11-19, con seis dudas abiertas; la de NOVA se resolvió al firmar (la A
> es de Adquisición). El plan y las tareas se aprobaron el mismo día (TAR-2). El 2026-11-20 se resolvió la de los rangos
> de las palancas, y quedan cinco.
>
> El paquete del laboratorio la llamaba «016»; la 016 ya es `plano-landings-agent-first`, así que va como 017. El texto del paquete está en
> `docs/goals/estratega-360-fuentes/paquete-spec-borrador.md`; esta versión lo conserva (RF-1 a RF-24) y añade la marca
> blanca, el método de los tres relojes y la estrategia por caso (RF-25 a RF-43), por la decisión del laboratorio del
> 2026-11-19: las fórmulas de ingreso contratado y de flujo de efectivo se toman en marca blanca para que el agente
> determine la estrategia por caso de uso. El prototipo que la sustenta corre tres casos FICTICIOS (Grupo Ceiba 360,
> una red dental sintética y un taller de cocinas); ninguna cifra describe a una persona o negocio real.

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

## Usuarios / actores

- **Socios internos**: fundadores y operadores con participación en la holding o en el libro principal.
- **Aliados verticales**: expertos de un sector que traen red y conocimiento (y pueden convertirse en socios de su vertical).
- **Aliados transversales**: proveedores que sirven a todo el grupo (marketing, contable, infraestructura).
- **Franquiciatarios y dueños de unidad**: dueños de un libro propio que paga regalía, fondo y fee al principal.
- **Especialistas por honorario**: cobran un porcentaje de lo cobrado y no arriesgan capital.
- **La holding o el principal**: reparte, gobierna y responde ante inversionistas.
- **El despacho que usa el producto**: un consultor, un despacho o una incubadora que lo opera con su marca.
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

## Requisitos no funcionales

- RNF-1: Una corrida completa del motor tarda menos de 50 ms (medido el 2026-11-19 en Node 26: ~9 ms la red dental, ~8 ms Ceiba, ~3 ms el taller).
- RNF-2: Cada métrica del tablero existe con el mismo nombre en la capa semántica y MetricFlow la valida contra el almacén.
- RNF-3: La participación y el equilibrio calculados en SQL coinciden con el motor (prueba de paridad).
- RNF-4: El núcleo no importa React, Next ni Supabase, ni otra herramienta del template; lo que necesita de fuera se inyecta.
- RNF-5: Con los términos y supuestos del paquete del 28/10, el motor de marca blanca reproduce al motor 0.1.0: mismas bandas, eventos y pagos, y cada fila a un peso o menos.
- RNF-6: La caja de cada libro es exactamente la suma de sus movimientos, al centavo.
- RNF-7: La estrategia de un caso es determinista y se determina en menos de 10 s en Node.

## Casos límite

- Una parte sin horas (inversionista puro): no entra al índice de equilibrio de quien opera; su referencia es la ronda.
- Una vertical sin aliado: no hay rev share ni conversión; queda marcada como lugar abierto.
- Una JV ya detonada antes de firmar: se formaliza con el factor negociado en el mes de entrada en vigor.
- Una corrida sin ronda: la necesidad de caja se cubre con deuda puente y el modelo lo dice.
- Un socio que baja a medio tiempo: su tiempo en riesgo baja y su participación se recalcula; el cambio retroactivo de acciones ya consolidadas no se hace (vesting).
- Un mes registrado con anticipos: los contratos que simuló el embudo ese mes se quitan y el anticipo neto registrado se aplica en los meses siguientes.
- Un libro que abre después del inicio (una unidad nueva): no opera ni dispone de la línea revolvente antes de su apertura.
- Una regalía de la red que empeora a una unidad nueva: se compensa con una regalía de arranque propia de esa unidad.
- Un caso sin intercompañía ni aliados: no hay palancas de esos tipos; el estratega usa las que existen.

## Impacto sobre terceros (control C4)

| Parte afectada | Daño con el sistema funcionando bien | Qué lo mitiga |
|---|---|---|
| El equipo contratado | La PTU baja si la estructura traslada utilidad a otra sociedad del grupo | RF-17 y RF-32: operaciones entre sociedades a valor de mercado, visibles y eliminadas al consolidar; dictamen fiscal antes de facturar |
| Aliados, franquiciatarios y especialistas que no están en la mesa | Se negocian términos que los afectan sin su voz (p. ej. subir una regalía) | RF-7 y RF-39: toda palanca muestra su efecto sobre todas las partes y ninguna se acepta si empeora a quien ya estaba fuera; nada se firma sin ellos (RF-23, RF-24) |
| Quien firma sin entender | Acepta un porcentaje que no corresponde a lo que aporta | RF-6, RF-7 y RF-40: índice, razón en una frase y lo que los términos no resuelven; RF-23: cita textual |
| Las partes entre sí | El plan de vida de una se usa como palanca por otra | RF-3 y RF-4: memoria por parte, solo cobertura agregada |
| Pacientes, clientes finales y aseguradoras | Una estrategia que sube precios o recorta servicio para equilibrar a los socios | El estratega no tiene palancas de precio al cliente final ni de servicio: solo mueve términos entre las partes; un cambio de precio es decisión de la persona |
| Inversionistas futuros | Cifras de laboratorio leídas como reales | Todo dato dummy se etiqueta como ficticio en cada vista; sin dato real no se publica cifra |

Ninguno de estos daños se autoriza con la firma de las partes: se diseñan fuera.

## Fuera de alcance

- Asesoría de inversión en valores (LMV art. 225).
- Redactar o firmar escrituras, estatutos o contratos definitivos: el sistema produce el term sheet y la lista de cláusulas; el abogado redacta.
- Cálculo fiscal definitivo (ISR con pagos provisionales, PTU, CUFIN, partes relacionadas, IVA en el flujo): el modelo es simplificado y lo dictamina el contador.
- Mover precios al cliente final o el nivel de servicio como palanca de equilibrio.
- Canales externos de chat (Telegram, WhatsApp, Slack) en fase 0.
- Sembrar reglas en `tools/conocimiento`: lo que falta queda «por sembrar» y lo siembra el laboratorio.

## Criterios de finalización

- Los tres casos de laboratorio corren con todas las vistas y sin errores de consola.
- Las pruebas del núcleo en verde: identidades del método, golden de Zapopan oct-2026 al peso, paridad con el motor 0.1.0, invariantes por caso y estrategia sin LLM.
- `dbt build` en verde por caso (saldo al centavo, puentes de cobro y pago, intercompañía consolidada en cero, fondo ≥ 0, paridad SQL = motor, balance, LGSM 19 y 20, propuesta que no saca a nadie de banda) y `mf validate-configs` en verde contra el almacén.
- `enchufe.json` valida con `validaEnchufe` y la composición con `compone` de `tools/capa`.
- Un revisor que no escribió el núcleo re-deriva los golden y no deja discrepancias abiertas.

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
- El cerebro de lenguaje que redacta razones y conduce la entrevista: su clase de routing y su prompt son CDC (C1); propuesta fuera del registro en `docs/goals/estratega-360-propuestas-cdc.md`.
