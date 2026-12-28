# Spec 022 — Evolución por genes y cápsulas: lo que el cliente enseña se vuelve un activo auditable, no un parche

> **Estado: construida en el laboratorio (2026-12-27).** Las fases 1 a 5 están en `main` (#477, #479, #482, #488, #496
> y #503, y `sin_conflicto` v2 por el #493); la fase 6 y el cierre, en la rama `evolucion/f6-hermes`. Se cumplen los
> cinco criterios de finalización y RF-12, con clientes dummy, datos ficticios y todo en `127.0.0.1`: la evidencia de cada
> tarea está en `tareas.md`, y lo que la construcción cambió del plan, al final de `plan.md`. El laboratorio firmó el
> gene `sustituye-metrica@1` y los CDC de `reglas/evolucion.json` (v1 y v2) y de `reglas/evolucion-paquete.json`. No
> está hecho, ni aprobado: usarla con clientes reales (antes van sus AISIA), aplicar la migración 011 en una base real,
> que el lienzo aplique las declaraciones del paquete y exponer cualquier pieza fuera de `127.0.0.1`. Las tres dudas
> declaradas siguen abiertas; ninguna bloquea mientras todo corra en `127.0.0.1`.
>
> Antes decía **«Estado: propuesta, pendiente de aprobación del laboratorio»**. Redactada el 2026-12-21 sin entrevista, a pedido del
> laboratorio («aplica»), a partir de la revisión de `EvoMap/evolver` (v1.94, rama `main`) frente a la hoja de ruta
> rumbo a ARIA. Se adoptan **las ideas, no el código ni la red**: 57 de sus 202 archivos `.js` están ofuscados (el
> selector, `solidify`, `policyCheck`, `mutation` y `evolve.js`), la licencia es GPL-3.0 rumbo a «source-available», y
> su hub ejecuta en la máquina comandos que él asigna y abre issues en GitHub si encuentra un token. Nada de eso entra
> aquí. Las dudas abiertas son del laboratorio; el plan y las tareas vienen después de aprobarla.
>
> **Enmendada el 2026-12-26** con las decisiones del laboratorio sobre sus cuatro dudas y el primer dominio («de acuerdo
> con lo que propones», sobre el análisis de cómo construirla encima del trío de `tools/trio`). Lo nuevo: RF-14 a RF-23,
> una nota en RF-6, una fila de C4, dos entradas de «Fuera de alcance», un criterio de finalización y tres dudas nuevas.
> **Aprobada el 2026-12-26** por el laboratorio («si»), junto con el plan y las tareas. Las tres dudas abiertas desde
> esa fecha quedan declaradas: el plan usa en el laboratorio los valores que propone para las dos primeras, y la
> tercera no bloquea nada mientras todo corra en `127.0.0.1`.
>
> **2026-12-26, fase 1 en construcción** (rama `evolucion/f1-formatos`): formatos, clave y primer gene. El laboratorio
> decidió que los identificadores van en español (requisitos no funcionales).
>
> **2026-12-27, fase 1 en `main` (#477 y #479) y fase 2 en construcción** (rama `evolucion/f2-sombra`): la historia de
> golfo_norte, el libro de la capa, la acción `corregir` y el departamento `evolucion` del trío. El laboratorio autorizó el
> gasto de la historia («autorizo el gasto de la fase 2»). Lo que la fase cambió del plan está al final de `plan.md`. Esta
> spec no cambia de texto.
>
> **2026-12-27, fase 2 en `main` (#482) y fase 3 en construcción** (rama `evolucion/f3-activa`): aprobar y activar, el
> gancho `ajustaPlan` del agente, revertir y el gene del paquete contra la cápsula del cliente. Las pruebas usan un
> modelo doble; el recorrido en el lienzo gastó US$0.00389, y el laboratorio autorizó ese gasto. Lo que cambió del plan
> está al final de `plan.md`. Esta spec no cambia de texto.
>
> **2026-12-27, fase 3 en `main` (#488)**. Después, el laboratorio pidió que el Supervisor también vea la segunda forma
> de contradecirse (rama `evolucion/sin-conflicto`, CDC de las reglas v2, firmado el mismo día). Esta spec no cambia de texto.
>
> **2026-12-27, `sin_conflicto` v2 en `main` (#493) y fase 4 en construcción** (rama `evolucion/f4-estrategia`): `harden` y
> `balanced`, la recurrencia que va a una persona sin crear otra cápsula y la corrección sin gene que no cambia nada.
> Sin gasto de modelo. Lo que cambió del plan está al final de `plan.md`. Esta spec no cambia de texto.
>
> **2026-12-27, fase 4 en `main` (#496) y fase 5 en construcción** (rama `evolucion/f5-regla-de-tres`): la migración 011
> de la plataforma, el departamento `evolucion-paquete` y su juego de reglas (CDC). Sin gasto de modelo. Lo que cambió
> del plan está al final de `plan.md`. Esta spec no cambia de texto.
>
> **2026-12-27, fase 5 en `main` (#503, CDC de `reglas/evolucion-paquete.json` firmado) y fase 6 y cierre en
> construcción** (rama `evolucion/f6-hermes`): la puerta A2A por la que una vertical de Hermes propone cápsulas, con las
> mismas reglas que la corrección de una persona. Sin gasto de modelo ni reglas nuevas. Lo que cambió del plan está al
> final de `plan.md`. Fuera de la cabecera y de una nota en «Criterios de finalización», esta spec no cambia de texto.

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

**Primer dominio (2026-12-26): el Estudio de dashboards, sobre golfo_norte.** Es el único producto con un set de
referencia contra el cual correr la sombra sin inventar la medida. Los demás dominios (el Oráculo, Soporte SAP, Growth
NOVA) entran después, cada uno con su paquete y sus genes.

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

> **Nota del 2026-12-26 sobre RF-6.** Las validaciones, los benchmarks y la sombra corren **antes** de pedir la
> aprobación, para que la persona apruebe algo ya medido. La activación comprueba después que lo aprobado sea, byte a
> byte, lo que se midió (RF-17).

Agregados el 2026-12-26 (decisiones del laboratorio y lo que salió del análisis sobre el trío):

- RF-14: EL SISTEMA acepta el código de razón de una corrección solo de una lista cerrada por dominio, nunca como texto libre.
- RF-15: CUANDO una persona aprueba una cápsula o un gene que pasó sus validaciones, EL SISTEMA lo activa como una versión nueva de la capa de ese cliente y conserva la anterior en su historial.
- RF-16: CUANDO una persona revierte una cápsula o un gene activo, EL SISTEMA registra la reversión como otra versión, sin borrar ninguna anterior.
- RF-17: SI lo que se va a activar no es byte a byte lo que la persona aprobó, ENTONCES EL SISTEMA no lo activa y pide revisarlo de nuevo.
- RF-18: EL SISTEMA comparte entre clientes solo la clave de equivalencia y el conteo de cápsulas verificadas, nunca su contenido ni su evidencia.
- RF-19: EL SISTEMA considera equivalentes dos cápsulas con el mismo gene, el mismo código de razón y la misma entidad del paquete de dominio.
- RF-20: EL SISTEMA acepta solo dos estrategias por cliente: `balanced` y `harden`.
- RF-21: EL SISTEMA usa como tope de radio de impacto el que el laboratorio fija para el paquete, o uno menor si el admin del cliente lo declara.
- RF-22: SI el admin del cliente declara un tope mayor que el del paquete, ENTONCES EL SISTEMA rechaza ese tope y conserva el del paquete.
- RF-23: SI ningún gene del paquete cubre una corrección, ENTONCES EL SISTEMA la registra como cápsula no activable y no cambia nada en ese cliente.

## Requisitos no funcionales

- Formatos declarativos (YAML o JSON con esquema): ningún gene ni cápsula lleva código del cliente.
- Determinismo: aplicar el mismo gene a los mismos datos da el mismo resultado.
- Sin dependencia de EvoMap/evolver ni de su hub, en ninguna versión.
- Idioma: identificadores, mensajes y documentación en español, como el Estudio y el trío (decidido por el laboratorio
  el 2026-12-26, al empezar la fase 1). Antes decía: «identificadores en inglés; mensajes y documentación en
  español». Es una desviación declarada del principio 8 de `docs/constitution.md`, la misma que ya tiene el resto del
  repo; los nombres `balanced` y `harden` se quedan porque los fija RF-20.

## Casos límite

- Dos cápsulas que corrigen la misma entidad en sentidos opuestos: ninguna se activa sola, va a una persona.
- Una cápsula cuya evidencia caducó (la regla dejó de estar vigente): se marca y no cuenta para la regla de tres.
- Un cliente que se da de baja: sus cápsulas no cuentan para la regla de tres desde la baja, y su evidencia se borra con
  su constancia.
- Un gene del paquete que contradice una cápsula vigente de un cliente: gana la del cliente en su capa, y el conflicto
  se reporta.
- Corridas en sombra sin historia suficiente: la activación espera; no se activa sin medir.
- Una corrección que ningún gene cubre: queda como cápsula no activable (RF-23) y sirve de señal para que el laboratorio
  diseñe un gene; el cliente sigue igual.
- Una persona aprueba y, antes de activar, alguien cambia la cápsula: no se activa (RF-17).
- El admin del cliente intenta subir su tope por encima del del paquete: se rechaza y queda el del paquete (RF-22).

## Impacto sobre terceros (control C4)

- **Usuarios finales del cliente**: una corrección puede citar datos de una persona (un paciente, un comprador). Daño:
  que esa cita viaje a otro cliente al subir un gene. Mitigación: RF-8 exige evidencias anonimizadas y RF-13 mantiene la
  cápsula en su capa; ningún dato personal entra a un gene. Si no se puede anonimizar, la cápsula no cuenta para la
  regla de tres.
- **Clientes que no corrigieron**: un gene mal generalizado cambia sus resultados sin que lo pidieran. Mitigación: RF-6
  (benchmarks y sombra con sus propios datos) y RF-7 (no se aplica si no pasa).
- **Personas expertas**: sus correcciones podrían usarse para medirlas. Mitigación: las cápsulas guardan autor para
  auditar, no para rankear; las vistas de aprendizaje agregan por equipo.
- **Clientes que sí corrigieron** (agregado el 2026-12-26): que la cuenta entre clientes revele a otro cliente qué
  corrigió uno. Mitigación: RF-18 (entre clientes viajan solo la clave y el conteo) y RF-14 (el código de razón sale de
  una lista cerrada, así que la frase de la persona, que puede nombrar a alguien, no se guarda en la cápsula).

## Fuera de alcance

- Usar, vendorizar o conectarse a EvoMap/evolver o a su hub.
- Ajuste fino de modelos con las cápsulas.
- Que un gene cambie código, prompts del núcleo o skills de la fábrica: eso sigue siendo CDC.
- Encender el autoaprendizaje de Hermes.
- Las propuestas de las trayectorias de la fábrica (decidido el 2026-12-26): siguen su camino por CDC. Cambian skills y
  prompts de la fábrica, que esta spec ya deja fuera.
- Dominios distintos del Estudio en esta iteración (decidido el 2026-12-26): el Oráculo, Soporte SAP y Growth NOVA
  esperan a que el Estudio cierre sus criterios.

## Criterios de finalización

- Esquema del gene y de la cápsula con su verificador dentro de `validate`.
- Una corrección dummy en golfo_norte queda como cápsula, pasa sombra y se activa; una segunda que no pasa no se aplica.
- Tres clientes dummy con la misma cápsula producen una propuesta de gene con evidencias anonimizadas.
- RF-11 probado: el mismo código de razón repetido escala a una persona.
- (Agregado el 2026-12-26) Tras activar la cápsula, la misma instrucción en golfo_norte sale bien a la primera, sin otra
  corrección (H1), y revertirla devuelve la conducta anterior.

> **2026-12-27: los cinco se cumplen en el laboratorio.** Las pruebas de cada uno:
> - el verificador corre dentro de `validate`, en `prueba:tools`;
> - la corrección que pasa y la que no: `evolucion-trio.ts` y `evolucion-activa.ts` (fases 2 y 3);
> - los tres clientes: `tools/plataforma/pruebas/evolucion-regla-de-tres.ts` (fase 5);
> - RF-11: `evolucion-estrategia.ts` (fase 4);
> - H1 y revertir: `evolucion-activa.ts`, con un modelo doble (fase 3).
>
> Fuera de la lista, RF-12 también se cumple, en `evolucion-hermes.ts` (fase 6). Todo eso vale con clientes dummy;
> nada de esto se probó con un cliente real.

## Dudas abiertas

Cerradas por el laboratorio el 2026-12-26:

- El tope de radio de impacto: lo fija el laboratorio por paquete y el admin solo puede bajarlo (RF-21, RF-22).
- Las estrategias: solo `balanced` y `harden` (RF-20). `repair-only` es casi `harden`, e `innovate` no tiene uso hoy.
- La cápsula equivalente: mismo gene, mismo código de razón y misma entidad del paquete (RF-19). Sin la entidad, tres
  «métrica equivocada» sobre métricas distintas no son la misma lección.
- Las trayectorias de la fábrica: siguen su camino por CDC («Fuera de alcance»).

Abiertas desde el 2026-12-26:

- [NECESITA ACLARACIÓN] ¿Cuánta historia de un cliente basta para la sombra? El plan propone un mínimo; sin número, «la
  activación espera» no se puede comprobar.
- [NECESITA ACLARACIÓN] ¿Cuál es el tope de radio de impacto del paquete del Estudio? El plan propone uno para el
  laboratorio.
- [NECESITA ACLARACIÓN] Fuera del laboratorio, ¿quién emite la credencial de la persona que aprueba? Es la misma duda
  abierta de la spec 031: el trío no autentica personas.
