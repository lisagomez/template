# Spec 022 — Evolución por genes y cápsulas: lo que el cliente enseña se vuelve un activo auditable, no un parche

> **Estado: propuesta, pendiente de aprobación del laboratorio.** Redactada el 2026-12-21 sin entrevista, a pedido del
> laboratorio («aplica»), a partir de la revisión de `EvoMap/evolver` (v1.94, rama `main`) frente a la hoja de ruta
> rumbo a ARIA. Se adoptan **las ideas, no el código ni la red**: 57 de sus 202 archivos `.js` están ofuscados (el
> selector, `solidify`, `policyCheck`, `mutation` y `evolve.js`), la licencia es GPL-3.0 rumbo a «source-available», y
> su hub ejecuta en la máquina comandos que él asigna y abre issues en GitHub si encuentra un token. Nada de eso entra
> aquí. Las dudas abiertas son del laboratorio; el plan y las tareas vienen después de aprobarla.

## Contexto y objetivo

Hoy lo que un cliente le enseña a la plataforma se pierde o se vuelve trabajo a mano. En el Estudio la persona «corrige
con otra frase» y la corrección no queda como dato. Las trayectorias proponen cambios a la fábrica, pero paran en el CDC
sin un formato reutilizable. Y el grafo de soluciones de la plataforma guarda arreglos, pero no los convierte en una
estrategia que sirva al siguiente cliente.

EvoMap/evolver resuelve ese hueco con tres piezas: el **gene** (una estrategia corta: señales que la disparan,
precondiciones, pasos, límites y validación), la **cápsula** (un arreglo concreto que ya funcionó, con su racha de
éxitos) y el **evento de evolución** (registro de solo agregar). Su artículo (arXiv 2604.15097) reporta que un gene
compacto controla mejor a un agente que un skill largo.

El objetivo es que cada corrección aprobada en un cliente quede como cápsula en su capa, que lo que se repite en tres
clientes suba a gene del paquete de dominio, y que nada de eso cambie código ni se active sin pasar los gates.

## Usuarios / actores

- **Persona experta del cliente**: corrige un resultado con un código de razón y aprueba o rechaza lo que se propone.
- **Admin del cliente**: fija la estrategia de su tenant y aprueba lo que se activa en su capa.
- **El laboratorio**: firma la subida de un gene al paquete de dominio y decide lo abierto.
- **El agente de la plataforma**: propone cápsulas y genes; nunca los activa solo.
- **Las verticales de Hermes**: su autoaprendizaje queda apagado (CDC del 2026-12-21) y lo que propongan entra aquí como
  cápsula candidata.
- **Los usuarios finales del cliente** (B2B2C): no usan esto, pero sus datos pueden aparecer en una corrección. Son el
  tercero de esta spec (C4).

## Historias de usuario

- H1: Como persona experta quiero que mi corrección quede guardada con su razón para no tener que repetirla en la
  siguiente corrida.
- H2: Como admin quiero ver cuántas métricas, tableros, procesos y filas mueve un cambio antes de aprobarlo.
- H3: Como admin quiero fijar una estrategia más conservadora durante mi cierre para que nada nuevo se active entonces.
- H4: Como laboratorio quiero que lo que tres clientes verificaron suba al paquete con evidencia, y no por intuición.
- H5: Como persona experta quiero que, si el mismo error vuelve después de un arreglo, me llegue a mí en lugar de que el
  agente pruebe el mismo arreglo otra vez.

## Requisitos funcionales (criterios de aceptación en EARS)

- RF-1: EL SISTEMA representa un gene como un archivo declarativo validado por esquema, con señales que lo disparan, precondiciones, pasos, límites de impacto y validaciones, sin código ejecutable dentro.
- RF-2: CUANDO una persona aprueba una corrección con su código de razón, EL SISTEMA registra una cápsula en la capa de ese cliente, con el gene que aplicó si lo hubo, la evidencia, el autor y las dos fechas del evento (cuándo era verdad y cuándo se supo).
- RF-3: EL SISTEMA registra cada propuesta, aprobación, rechazo, activación y reversión de un gene o una cápsula como un evento de solo agregar, sin borrar ni editar uno anterior.
- RF-4: CUANDO el agente propone una cápsula o un gene, EL SISTEMA calcula y muestra su radio de impacto (métricas, tableros, procesos y filas que mueve) antes de pedir la aprobación.
- RF-5: SI el radio de impacto supera el tope declarado para ese cliente, ENTONCES EL SISTEMA rechaza la propuesta y la manda a revisión del laboratorio.
- RF-6: CUANDO una cápsula o un gene se aprueba, EL SISTEMA lo activa solo después de pasar sus validaciones, los benchmarks del paquete y una corrida en sombra sobre la historia de ese cliente.
- RF-7: SI una activación no pasa sus validaciones, ENTONCES EL SISTEMA no la aplica y deja la versión anterior en uso.
- RF-8: CUANDO tres o más clientes distintos tienen verificada una cápsula equivalente, EL SISTEMA propone al laboratorio subirla a gene del paquete de dominio, con las evidencias de cada cliente anonimizadas.
- RF-9: MIENTRAS un cliente está en estrategia `harden`, EL SISTEMA solo propone cápsulas y genes de categoría reparación y no activa ninguno nuevo de otra categoría.
- RF-10: DONDE un cliente no declaró estrategia, EL SISTEMA usa `balanced`.
- RF-11: SI el mismo código de razón vuelve a aparecer sobre la misma entidad después de activar una cápsula que lo atendía, ENTONCES EL SISTEMA escala el caso a una persona y no propone otra cápsula igual.
- RF-12: EL SISTEMA trata lo que proponga una vertical de Hermes como cápsula candidata, sujeta a los mismos requisitos, y nunca escribe en su HOME.
- RF-13: EL SISTEMA guarda las cápsulas y sus eventos solo en la capa del cliente al que pertenecen y en la región que declara su configuración.

## Requisitos no funcionales

- Formatos declarativos (YAML o JSON con esquema): ningún gene ni cápsula lleva código del cliente.
- Determinismo: aplicar el mismo gene a los mismos datos da el mismo resultado.
- Sin dependencia de EvoMap/evolver ni de su hub, en ninguna versión.
- Idioma: identificadores en inglés; mensajes y documentación en español.

## Casos límite

- Dos cápsulas que corrigen la misma entidad en sentidos opuestos: ninguna se activa sola, va a una persona.
- Una cápsula cuya evidencia caducó (la regla dejó de estar vigente): se marca y no cuenta para la regla de tres.
- Un cliente que se da de baja: sus cápsulas no cuentan para la regla de tres desde la baja, y su evidencia se borra con
  su constancia.
- Un gene del paquete que contradice una cápsula vigente de un cliente: gana la del cliente en su capa, y el conflicto
  se reporta.
- Corridas en sombra sin historia suficiente: la activación espera; no se activa sin medir.

## Impacto sobre terceros (control C4)

- **Usuarios finales del cliente**: una corrección puede citar datos de una persona (un paciente, un comprador). Daño:
  que esa cita viaje a otro cliente al subir un gene. Mitigación: RF-8 exige evidencias anonimizadas y RF-13 mantiene la
  cápsula en su capa; ningún dato personal entra a un gene. Si no se puede anonimizar, la cápsula no cuenta para la
  regla de tres.
- **Clientes que no corrigieron**: un gene mal generalizado cambia sus resultados sin que lo pidieran. Mitigación: RF-6
  (benchmarks y sombra con sus propios datos) y RF-7 (no se aplica si no pasa).
- **Personas expertas**: sus correcciones podrían usarse para medirlas. Mitigación: las cápsulas guardan autor para
  auditar, no para rankear; las vistas de aprendizaje agregan por equipo.

## Fuera de alcance

- Usar, vendorizar o conectarse a EvoMap/evolver o a su hub.
- Ajuste fino de modelos con las cápsulas.
- Que un gene cambie código, prompts del núcleo o skills de la fábrica: eso sigue siendo CDC.
- Encender el autoaprendizaje de Hermes.

## Criterios de finalización

- Esquema del gene y de la cápsula con su verificador dentro de `validate`.
- Una corrección dummy en golfo_norte queda como cápsula, pasa sombra y se activa; una segunda que no pasa no se aplica.
- Tres clientes dummy con la misma cápsula producen una propuesta de gene con evidencias anonimizadas.
- RF-11 probado: el mismo código de razón repetido escala a una persona.

## Dudas abiertas

- [NECESITA ACLARACIÓN] ¿El tope de radio de impacto lo fija el laboratorio por paquete o el admin por cliente?
- [NECESITA ACLARACIÓN] ¿Las estrategias son las cuatro de evolver (`balanced`, `innovate`, `harden`, `repair-only`) o
  un subconjunto?
- [NECESITA ACLARACIÓN] ¿Qué cuenta como «cápsula equivalente» para la regla de tres: mismo gene y mismo código de razón,
  o también la misma entidad del paquete?
- [NECESITA ACLARACIÓN] ¿Las propuestas de las trayectorias de la fábrica entran a este mismo formato o siguen su camino
  actual?
