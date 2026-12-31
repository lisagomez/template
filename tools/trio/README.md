# @tu-scope/trio

Tres agentes con fronteras que no se negocian: un Orquestador que entiende y reparte, un Ejecutor que hace y un
Supervisor independiente que re-ejecuta sin creerle a nadie. Un departamento nuevo es configuración.

## Qué hace

- **Reparte y lleva el estado.** El Orquestador recibe una solicitud, conversa lo que le falte, crea las tareas y es el
  único que escribe su estado.
- **Hace en aislado.** El Ejecutor toma una tarea por vez, en un directorio por inquilino, tarea e intento, con un motor que
  se inyecta.
- **Juzga de cero.** El Supervisor corre las reglas del departamento sobre el artefacto. Lo que afirma el Ejecutor viaja y
  no cuenta, un gate que no corre es rechazo y una regla activa sin runner impide arrancar.
- **Reintenta con tope.** Un rechazo vuelve con sus hallazgos. Al tope escala a una persona, y un fallo del proveedor no
  gasta intento.
- **Espera a una persona.** Aprobado por el Supervisor no es concretado: una persona aprueba la huella exacta y cambiar un
  byte la revoca.
- **Sobrevive.** La corrida no vive dentro de una petición: un cliente que cuelga no la mata. El gasto se anota llamada por
  llamada y todo fallo se escribe en local antes de viajar.

### Qué no hace

- No publica ni despliega. Aprobar no es publicar.
- No trae motor con shell. El Ejecutor corre lo que se le inyecte, y darle un agente de código es un CDC aparte.
- No trae el enjambre de Hermes: un plan de sub-tareas no entra hasta que haya un caso real.
- No autentica personas: un token con `persona` abre aprobar. Quién emite ese token lo decide el proyecto.

## Casos de uso

- **Un departamento de landings** (`tools/landing-nicho`): otro agente pide una página por A2A y recibe un paquete aprobado.
- **Explicar el repo** (`tools/como-funciona`): la skill `/como-funciona` pide una explicación, y el Supervisor vuelve a
  abrir cada cita en el código. Su motor es un agente de solo lectura, con su propio CDC.
- **Cualquier trabajo con un artefacto juzgable**: se declaran reglas y un motor, y el trío pone el reintento, el tope, la
  espera a la persona y la huella.
- **Reemplazar un par ejecutor-supervisor hecho a mano**: `soporte-sap`, `agora` y `crecimiento-demostrado` tienen uno
  propio. Migrarlos es decisión aparte.

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18` (`engines`).
- **Dependencias del sistema**: `zod` en el núcleo. `@a2a-js/sdk` 1.1.0 y `@electric-sql/pglite` 0.5.8 son peers opcionales,
  solo para `./a2a` y `./pglite`.
- **CPU, GPU y memoria**: no medido. Sin modelo en el núcleo.
- **Servicios externos**: ninguno. Lo que salga a la red lo decide el motor que se inyecte.
- **Variables de entorno**: las de los procesos de `./a2a` (`TRIO_SECRETO_INTERNO`, `TRIO_SECRETO_CLIENTES`, `TRIO_LLAVE`,
  `TRIO_PUBLICAS`, `TRIO_BASE`, `TRIO_PUERTO`). `levantaLaboratorio` las genera de un solo uso.
- **Almacenamiento**: `AlmacenTrio`. En laboratorio, PGlite con RLS forzada; `migraciones/propuesta-trio.sql` queda como
  propuesta sin aplicar. El gasto y los fallos van a archivos del Ejecutor.
- **Salida del perímetro (C4)**: ninguna desde el núcleo. A2A escucha solo en `127.0.0.1`: exponerlo es gate humano, con C3 y
  C4.

## Estado

> **Estado: construido en laboratorio, sin usuarios reales (corrida 1 del goal `landing-nicho`, 2026-11-05).** Contrato en
> paridad con `contrato.py` de hermes-os-a2a@97d9f9e: 66 casos y 64 transiciones que genera el propio `contrato.py`. Tres
> procesos por A2A con sus sabotajes en rojo. C3, C4 y CDC siguen sin firmar: sus borradores son de la corrida 2.

## Uso

```ts
import { cargaReglas, creaEjecutor, creaOrquestador, creaSupervisor, LibroDeGasto } from '@tu-scope/trio'

const reglas = cargaReglas('reglas/', { chequeos: new Set(['saludo']) }) // una regla activa sin runner lanza aquí
const supervisor = creaSupervisor({ reglas, chequeos: { saludo }, volumen })
const ejecutor = creaEjecutor({ motor, volumen, datos, libro: new LibroDeGasto('gasto.jsonl'), topes })
const orquestador = creaOrquestador({ almacen, ejecutor: puertoE, supervisor: puertoS, departamentos: [miDepartamento] })

const fila = await orquestador.encarga('mi-inquilino', { objetivo, criterios_aceptacion, departamento: 'demo' })
await orquestador.aprueba('mi-inquilino', fila.task_id, huella, 'el laboratorio') // solo una persona, y aprobar no publica
```

Un departamento son tres cosas: un archivo de reglas, un motor y un `Departamento` que dice el siguiente paso. En tres
procesos, con `./a2a`: `creaServicioA2A`, `manejadorEjecutor`, `manejadorSupervisor`, `manejadorOrquestador`.

`./pglite` exporta también `enInquilino(db, ajustes, rol, fn)` (2026-12-05, sin cambiar la conducta de
`AlmacenPglite`, que lo usa): abre una transacción, fija los ajustes que leen las políticas y baja a un rol sin bypass.
Lo usa el almacén del análisis de anuncios de Growth NOVA con `app.agencia` y `app.espacio`.

## Lo que se trajo de Hermes

Se reconstruyó el contrato, no los archivos. El mapa módulo por módulo, cada hueco de las auditorías con su cierre y las tres
desviaciones con su motivo están en `docs/goals/landing-nicho-triaje.md`. La más visible: aquí el Orquestador le pasa el
RESULTADO al Supervisor, para que el Ejecutor no pueda usarlo de oráculo. En este repo los roles no se llaman Hermes: Hermes es
el producto de Nous.

## Pruebas

```bash
npm run prueba:tools -- trio
```

Regenerar la paridad pide un clon de hermes-os-a2a: `python3 pruebas/fixtures/genera-paridad.py <businessos/trio-contrato>`.
