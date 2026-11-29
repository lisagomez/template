# AISIA — Growth NOVA en laboratorio: la pyme sintética y Turno 25

> Fecha: 2026-11-29 · Estado: **firmada** por lisagomez el 2026-11-29 · Revisión: antes de cualquier cliente
> real, al exponer el agente A2A fuera de `127.0.0.1`, al cablear un modelo (redactor o narrador) o tras un incidente.
>
> Plantilla: `.claude/gobernanza/plantillas/aisia.md`. Al firmarse pasa a `.claude/gobernanza/AISIA-growth-nova.md`.
> Lleva su C3 dentro (§2 bis), como la AISIA del borde. Reemplaza las propuestas `aisia-growth-nova.md` y
> `c3-superficie-a2a.md` de `docs/goals/growth-nova-propuestas/`.

## Alcance

Lo que esta firma cubre: `tools/growth-nova` (rama `growth/nova-marca-blanca`) operando en **laboratorio**, con dos
inquilinos: Agencia Lumbre (ficticia) con su cliente sintético Tostadora Bruma, y Turno 25 (la casa) con lo que la casa
tiene en el repo. Todo en `127.0.0.1`, sin modelo de lenguaje, sin canal de chat y en dry-run.

Lo que **no** cubre: ningún cliente real ni dato real de un tercero; exponer el A2A a un socio o a internet; cablear el
redactor de preguntas o el narrador con modelo; ejecutar un paso irreversible (enviar, cobrar, publicar).

## 1. Partes afectadas

- **El dueño de la empresa cliente** (en laboratorio, la dueña sintética; en la casa, el laboratorio): contesta la
  entrevista, escoge entre las opciones y aprueba lo irreversible.
- **La agencia que revende** con su marca: ve el expediente de su cliente, sus casos de uso y su estrategia.
- **Los clientes del cliente** (las cafeterías, los suscriptores), que **no firman nada**: sus palabras en reuniones
  grabadas y su RFC en los CFDI entran al expediente.
- **Los eslabones fuera de la mesa** (revendedor, agencia, especialista futuro), que no negocian: sus términos (rev
  share, fee) aparecen en las opciones del Estratega 360.

## 2. Daños posibles SIN atacante

| Daño | Cómo ocurre operando «bien» |
|---|---|
| Una cifra inventada decide un gasto | el narrador escribe un número que ningún hecho sostiene, o una causa como si fuera un hecho |
| Un eslabón queda bajo su piso sin saberlo | la opción escogida le baja su parte por debajo de lo que ganaría en otra parte |
| El agente escoge por el dueño | el sistema presenta como «escogida» una opción que nadie escogió |
| La palabra de un cliente del cliente sale del perímetro | una cita de una reunión o un RFC viaja en la estrategia o en los casos de uso |
| Un hueco se lee como cero | los ingresos ausentes de Turno 25 se suman como cero y la estrategia parece completa |
| Algo irreversible se dispara | un paso de publicar, enviar o cobrar se ejecuta sin aprobación |

## 2 bis. Con atacante: el C3 de la superficie A2A y del CLI

**Activos que toca**: el expediente de cada inquilino, la cola HIL y el secreto HMAC de los tokens del proceso (llave
efímera, nunca impresa ni guardada).

| Amenaza | Control | Demostrado |
|---|---|---|
| Un inquilino lee o responde la tarea de otro | el inquilino sale del token del servicio del trío; una tarea ajena es «no existe» | lazo L14 |
| Una skill que el token no abre | el servicio exige la skill en el token | servicio del trío |
| Un agente aprueba lo irreversible | aprobar no está en A2A ni MCP (`superficies: []`); la sala exige un principal humano | lazos L12 y L15 |
| Una huella distinta aprueba otra cosa | `aprobado(taskId, sha256)` con la huella exacta; una huella ajena se rechaza | lazo L12, `hil.json` |
| Inyección por una respuesta | las respuestas son datos: ningún modelo las lee y el estructurador es determinista | lazo L20 |
| Agotar la tarea con respuestas inválidas | tres reintentos seguidos cierran la tarea con su motivo | `entrevista/departamento.ts` |
| Una Agent Card o un `--help` escritos a mano | las skills y el `--help` salen del contrato; la prueba compara y exige que el CLI tenga lo que anuncia | lazo L15 |

**Fuera de esta firma, y condición para salir de loopback**: un IdP real en lugar del secreto HMAC del proceso; tareas
persistidas (hoy en memoria: el mismo riesgo 4 de la plataforma t25); el alta en el registro de la plataforma.

## 3. Severidad × probabilidad × reversibilidad

| Daño | Severidad | Probabilidad (con esta firma) | ¿Reversible? |
|---|---|---|---|
| Cifra inventada | media | baja: el supervisor la rechaza (13 casos-trampa) | sí, antes de operar |
| Eslabón bajo su piso | alta | baja: la opción viene marcada y no es recomendable | no del todo: es dinero de un tercero |
| El agente escoge | media | baja: sin cita textual no hay registro | sí |
| Fuga de la palabra de un tercero | alta | nula en laboratorio (datos sintéticos, loopback) | no: el dato ya salió |
| Hueco leído como cero | media | baja: ausente se dice «no medido» | sí |
| Irreversible sin aprobación | alta | nula: todo en dry-run y la cola exige huella | depende: un cobro se reembolsa, un envío no |

## 4. Mitigaciones

- **Números ⊆ hechos** con el narrador restringido de crecimiento-demostrado y un supervisor que re-ejecuta desde el
  expediente (lazos L10 y L11).
- **Piso de cada eslabón**: el Estratega marca la opción y no la recomienda; un piso desconocido no recomienda nada
  (lazo L26). Es daño a un tercero: **no es firmable** y no tiene vía de registro de riesgo.
- **Escoge quien decide**, con su cita textual (`registraEleccion` del Estratega).
- **C4**: todo en `127.0.0.1`; el supervisor rechaza literales de reunión, RFC, correos y teléfonos en el paquete; el
  «quién» de un caso es el segmento, no la persona; los RFC se seudonimizan con la llave del inquilino.
- **Ausente no es cero** (lazo L3) y **nada irreversible sin aprobación por huella** (lazo L12).
- **Apelación**: el dueño corrige su respuesta en la misma tarea; una elección se cambia con otra elección registrada.

## 5. Decisión

**Mitigar**, solo en el alcance de arriba: Growth NOVA opera en laboratorio con la pyme sintética y con Turno 25, en
loopback y en dry-run. Para un cliente real hacen falta una revisión de esta AISIA, el contrato del producto
(`/new-app`), un cambio de la spec 017 (el Estratega solo acepta casos ficticios) y decidir dónde vive el expediente.
Que los casos de uso lleguen a la agencia con la cita literal del cliente del cliente queda por decidir en esa revisión
(recomendación: la agencia ve la cita seudonimizada y solo el dueño ve el literal).

Firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-11-29
