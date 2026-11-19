# Spec 016 — Estratega 360: términos equilibrados entre socios, aliados y holding

> **Estado: BORRADOR para revisión del laboratorio.** Propuesta de producto con un prototipo de
> laboratorio (caso ficticio Grupo Ceiba 360, datos dummy). Ninguna cifra describe a una persona o
> negocio real. El plan y las tareas se escriben después de firmar esta spec, no antes.

## Contexto y objetivo

Las sociedades pequeñas se rompen por términos que nadie midió: un socio pone dinero y otro pone
tiempo, un aliado trae clientes y no sabe qué le toca, y la holding reparte sin reglas. El Estratega
360 es un agente que entrevista a cada parte, mide lo que el negocio necesita para crecer y propone
términos que cada parte puede defender en la mesa: participación, retribución mensual, anual y de
largo plazo, estructura con alcances y límites de responsabilidad, modelo de negocio NOVA, plan
financiero, presupuesto y lista de cumplimiento.

El objetivo es que **cada término tenga su razón y su cifra**, que cada cifra se pueda mover y
recalcular, y que nada se firme sin la cita textual y el clic de quien firma.

## Usuarios / actores

- **Socios internos**: fundadores y operadores con participación en la holding.
- **Aliados verticales**: expertos de un sector (salud, comercio, industria) que traen red y conocimiento.
- **Aliados transversales**: proveedores que sirven a todas las verticales (marketing, contable, infraestructura).
- **La holding**: tenedora que reparte, gobierna y responde ante inversionistas.
- **El agente** (el Estratega), que propone y nunca firma.
- **Abogado y contador** de las partes, que dictaminan lo que el agente marca como dictamen pendiente.

## Historias de usuario

- H1: Como socio quiero decir cuánto necesito ganar hoy y en tres años, y ver si la sociedad me lo da,
  para decidir con números si me conviene.
- H2: Como aliado vertical quiero saber qué gano por cada cliente que traigo y cuándo me vuelvo socio
  de la vertical, para no regalar mi red.
- H3: Como aliado transversal quiero un fee de mercado y un premio acotado si al grupo le va bien, sin
  arriesgar capital.
- H4: Como holding quiero una estructura con responsabilidad limitada por sociedad, una política de
  dividendos que no ponga en riesgo la caja y un registro de beneficiarios controladores al día.
- H5: Como cualquiera de las partes quiero ver si lo que recibo es proporcional a lo que aporto,
  comparado con los demás.
- H6: Como quien dirige quiero pedir una vista en una frase y ver el tablero regenerado con cifras de
  la capa semántica.

## Requisitos funcionales (criterios de aceptación en EARS)

**Entrevista y plan de vida**

- RF-1: EL SISTEMA registrará por cada parte su ingreso mensual objetivo hoy y a tres años, su
  patrimonio objetivo a diez años, su horizonte de salida, su prioridad, su tolerancia al riesgo, sus
  horas por área y sus aportaciones (efectivo, propiedad intelectual y red).
- RF-2: CUANDO una parte cambie una respuesta, EL SISTEMA recalculará el modelo completo y mostrará la
  cobertura de su plan de vida.
- RF-3: EL SISTEMA guardará el plan de vida de cada parte en la memoria del inquilino con la clave
  `plan-de-vida`, legible solo por esa parte y por quien ella autorice.
- RF-4: SI una parte pide ver el plan de vida de otra sin autorización registrada, ENTONCES EL SISTEMA
  mostrará solo su cobertura agregada (porcentaje), nunca los montos.

**Términos y equilibrio**

- RF-5: EL SISTEMA calculará la participación de cada socio interno en la holding por valor aportado
  ajustado al riesgo: efectivo, propiedad intelectual, tiempo pagado debajo de mercado durante la
  ventana de riesgo y red, cada uno con su multiplicador visible.
- RF-6: EL SISTEMA calculará para cada parte el índice de equilibrio: valor presente de lo que recibe
  entre valor presente de lo que aporta, normalizado contra el grupo que arriesga, o contra 1.0 para
  quien no arriesga capital.
- RF-7: CUANDO una parte quede fuera de la banda 0.85 a 1.15, EL SISTEMA propondrá al menos una palanca
  con su razón en una frase y el efecto medido sobre todas las partes.
- RF-8: EL SISTEMA aplicará los términos negociados solo hacia adelante del mes de corte; los meses
  reales no cambiarán.
- RF-9: EL SISTEMA mostrará la retribución de cada parte separada en mensual (fijo, fee, comisión,
  rev share, honorario), anual (bono) y de largo plazo (dividendo neto de ISR, participación en JV y
  valor de salida).

**Estructura**

- RF-10: EL SISTEMA dibujará la estructura (holding, operadoras, vehículos por vertical, nichos, partes)
  en un mapa que la persona pueda mover, con capas de participación, retribución y responsabilidad.
- RF-11: CUANDO una vertical sostenga el umbral de MRR durante los meses pactados, EL SISTEMA registrará
  el derecho de conversión del aliado y su porcentaje de JV según el tramo y el factor acordado.

**Modelo NOVA**

- RF-12: EL SISTEMA modelará por vertical sus nichos (N), las ofertas modulares que se usan en cada nicho
  (O), el vehículo de entrega y cobro (V) y la mezcla de canales de atención (A).
- RF-13: EL SISTEMA mostrará por nicho el CAC cargado (atención, comisiones y nómina de adquisición
  asignada), el churn, el LTV/CAC y los meses de recuperación.

**Plan financiero**

- RF-14: EL SISTEMA proyectará mes a mes estado de resultados, flujo y balance hasta el horizonte, y
  verificará cada mes que activo sea igual a pasivo más capital contable.
- RF-15: EL SISTEMA mostrará la necesidad máxima de financiamiento, el mes de equilibrio operativo, el
  capital de trabajo, el capital contable, la inversión y el presupuesto del año siguiente por trimestre.
- RF-16: SI un dividendo propuesto deja la caja debajo de tres meses de gasto fijo, deja deuda puente o
  hay pérdidas sin absorber, ENTONCES EL SISTEMA lo frenará y dirá por qué.

**Cumplimiento**

- RF-17: EL SISTEMA cruzará cada término contra reglas con fuente citada del conocimiento del template y
  marcará «por sembrar» lo que todavía no tenga regla.
- RF-18: EL SISTEMA identificará a toda persona física con 25% o más de participación después de cada
  cambio de capital y lo marcará para registro de beneficiario controlador.
- RF-19: EL SISTEMA no recomendará comprar ni vender valores (LMV art. 225).

**Tablero con agente**

- RF-20: CUANDO la persona dé una instrucción, EL SISTEMA mostrará lo que entendió (tipo, métricas,
  dimensiones, filtros, periodo y componentes que toca) antes de aplicar.
- RF-21: SI la instrucción pide una métrica fuera del catálogo o una dimensión que la métrica no permite,
  ENTONCES EL SISTEMA no la sustituirá y dirá qué falta.
- RF-22: EL SISTEMA guardará cada cambio del tablero como versión que se puede volver a abrir.

**Firma**

- RF-23: EL SISTEMA enviará un term sheet a firma solo con la cita textual de quien lo pide y su clic
  humano (freno de la capa).
- RF-24: EL SISTEMA no firmará por ninguna parte.

## Requisitos no funcionales

- RNF-1: Una corrida completa del motor (84 meses, 11 nichos, 10 partes) tarda menos de 50 ms en un
  navegador de escritorio (medido: ~10 ms en Node 22 el 2026-10-28).
- RNF-2: Cada métrica del tablero existe con el mismo nombre en `models/semantic/sem_metricas.yml` y
  MetricFlow la valida contra el almacén.
- RNF-3: La participación y el equilibrio calculados en SQL coinciden con el motor (prueba de paridad).
- RNF-4: El núcleo del motor no importa React, Next ni Supabase.

## Casos límite

- Una parte sin horas (inversionista puro): no entra al índice de equilibrio de quien opera; su
  referencia es la ronda.
- Una vertical sin aliado: no hay rev share ni conversión; queda marcada como lugar abierto.
- Una JV ya detonada antes de firmar: se formaliza con el factor negociado en el mes de entrada en vigor.
- Una corrida sin ronda: la necesidad de caja se cubre con deuda puente y el modelo lo dice.
- Un socio que baja a medio tiempo: su tiempo en riesgo baja y su participación se recalcula; el
  cambio retroactivo de acciones ya consolidadas no se hace (vesting).

## Impacto sobre terceros (control C4)

| Parte afectada | Daño con el sistema funcionando bien | Qué lo mitiga |
|---|---|---|
| El equipo contratado | La PTU baja si la estructura traslada utilidad a otra sociedad del grupo | RF-17: operaciones entre sociedades a valor de mercado y dictamen fiscal antes de facturar |
| Aliados que no están en la mesa | Se negocian términos que los afectan sin su voz | RF-7: toda palanca muestra su efecto sobre todas las partes; nada se firma sin ellos (RF-23, RF-24) |
| Quien firma sin entender | Acepta un porcentaje que no corresponde a lo que aporta | RF-6 y RF-7: índice y razón en una frase; RF-23: cita textual |
| Las partes entre sí | El plan de vida de una se usa como palanca por otra | RF-3 y RF-4: memoria por parte, solo cobertura agregada |
| Inversionistas futuros | Cifras de laboratorio leídas como reales | Todo dato dummy se etiqueta como ficticio; sin dato real no se publica cifra |

Ninguno de estos daños se autoriza con la firma de las partes: se diseñan fuera.

## Modelo de amenazas (control C3)

- Una parte altera supuestos para subir su porcentaje: cada supuesto lleva autor y versión; los
  términos solo cambian con firma.
- Un aliado lee el plan de vida de otro: memoria por inquilino y por parte (RF-3, RF-4).
- Una instrucción del tablero o una página intenta mover términos: el tablero solo edita la
  especificación de vista; los términos no son editables por el agente sin la persona.

## Fuera de alcance

- Asesoría de inversión en valores (LMV art. 225).
- Redactar o firmar escrituras, estatutos o contratos definitivos: el sistema produce el term sheet y la
  lista de cláusulas; el abogado redacta.
- Cálculo fiscal definitivo (ISR, PTU, CUFIN, partes relacionadas): el modelo es simplificado y lo
  dictamina el contador.
- Canales externos de chat (Telegram, WhatsApp, Slack) en fase 0.

## Criterios de finalización

- El prototipo corre el caso ficticio con todas las vistas y sin errores de consola.
- `dbt build` en verde (pruebas de balance, paridad con el motor, LGSM 19 y 20, propuesta en banda).
- `mf validate-configs` en verde contra el almacén.
- `enchufe.json` valida con `validaEnchufe` y la composición con `compone` de `tools/capa`.

## Dudas abiertas

- Precio del producto: se fija con las primeras cinco entrevistas (ERP-7).
- Dónde vive el almacén de producción (Supabase del inquilino o despacho).
- Umbral de beneficiario controlador del CFF y la RMF vigente frente al 25% de la LFPIORPI: cotejar.
- Vigencia del umbral de 75 millones de asimilados (LISR art. 94).
