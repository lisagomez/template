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
- **Reparte en enjambre.** Un departamento pide un plan: sub-tareas con sus dependencias. El Orquestador lo valida como
  Hermes (sin ciclos, dependencias que existen), lanza cada sub-tarea cuando terminaron las suyas, nunca más de
  `fan_out_max` a la vez, y deja de lanzar cuando el plan agota su presupuesto. Cada sub-tarea pasa por su Ejecutor y su
  Supervisor como cualquier tarea, y recibe dónde quedó lo aprobado de las que dependía. Al cerrar, el departamento decide
  el siguiente paso.
- **Presta un agente, de lectura o de escritura.** `./agente` es un `claude -p` para el motor de cualquier departamento.
  - La superficie de lectura lee, busca y lista.
  - La de escritura además edita y crea, sin terminal y sin tocar cómo se verifica (`package.json`, configuración,
    `.claude`, `.git`).
  - Ninguna sale de su carpeta. Medido el 2026-12-31: con `Grep` y `Glob` permitidos a secas, buscaba fuera.
  - Lleva el caché de cinco minutos y no carga las instrucciones de la casa.
  - Puede retomar la conversación de un intento al siguiente.
  - Cada respuesta dice lo que costó esa llamada, también al retomar, cuando `claude` reporta lo de la sesión entera.

### Qué no hace

- No publica ni despliega. Aprobar no es publicar.
- No trae motor con terminal. El agente de escritura edita sin terminal, y lo que escribe solo corre en el Supervisor de
  su departamento, aislado (`tools/software`).
- No arma el plan con un modelo: lo pide el departamento. El Planner con modelo de Hermes sería otro CDC.
- No integra diffs como Hermes: si un plan necesita juntar lo de sus sub-tareas, el departamento lo pide como una tarea más,
  y el Supervisor la juzga de cero.
- No autentica personas: un token con `persona` abre aprobar. Quién emite ese token lo decide el proyecto.

## Casos de uso

- **Un departamento de landings** (`tools/landing-nicho`): otro agente pide una página por A2A y recibe un paquete aprobado.
- **Construir y arreglar código** (`tools/software`): la skill `/software` pide una tarea o un plan por fases, el agente
  de escritura implementa en su árbol de git, el Supervisor juzga el parche aislado (tipos, lint, pruebas, debilidades
  CWE) y la entrega queda en una rama local con su huella.
- **Explicar el repo** (`tools/como-funciona`): la skill `/como-funciona` pide una explicación, el enjambre reparte a
  exploradores, explicador y críticos, y el Supervisor vuelve a abrir cada cita en el código. Su motor usa `./agente`.
- **Repartir trabajo en paralelo que hay que verificar**: un plan con dependencias, tope de concurrencia y presupuesto,
  en lugar de un coordinador hecho a mano. Cada sub-tarea declara su clase del routing (C8).
- **Cualquier trabajo con un artefacto juzgable**: se declaran reglas y un motor, y el trío pone el reintento, el tope, la
  espera a la persona y la huella.
- **Reemplazar un par ejecutor-supervisor hecho a mano**: `soporte-sap`, `agora` y `crecimiento-demostrado` tienen uno
  propio. Migrarlos es decisión aparte.

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18` (`engines`).
- **Dependencias del sistema**: `zod` en el núcleo. `@a2a-js/sdk` 1.1.0 y `@electric-sql/pglite` 0.5.8 son peers opcionales,
  solo para `./a2a` y `./pglite`.
- **CPU, GPU y memoria**: no medido. Sin modelo en el núcleo.
- **Servicios externos**: ninguno en el núcleo. Lo que salga a la red lo decide el motor que se inyecte; `./agente` llama a
  la API de Anthropic a través del CLI `claude` (Claude Code) con sesión iniciada, y lo que lee viaja ahí.
- **Variables de entorno**: las de los procesos de `./a2a` (`TRIO_SECRETO_INTERNO`, `TRIO_SECRETO_CLIENTES`, `TRIO_LLAVE`,
  `TRIO_PUBLICAS`, `TRIO_BASE`, `TRIO_PUERTO`). `levantaLaboratorio` las genera de un solo uso.
- **Almacenamiento**: `AlmacenTrio`. En laboratorio, PGlite con RLS forzada; `migraciones/propuesta-trio.sql` queda como
  propuesta sin aplicar. El gasto y los fallos van a archivos del Ejecutor.
- **Salida del perímetro (C4)**: ninguna desde el núcleo. A2A escucha solo en `127.0.0.1`: exponerlo es gate humano, con C3 y
  C4.

## Estado

> **Estado: construido en laboratorio, sin usuarios reales (corrida 1 del goal `landing-nicho`, 2026-11-05).** Contrato en
> paridad con `contrato.py` de hermes-os-a2a@97d9f9e: 102 casos (36 del plan del enjambre) y 64 transiciones que genera el
> propio `contrato.py`. Tres procesos por A2A con sus sabotajes en rojo. C3, C4 y CDC siguen sin firmar: sus borradores son
> de la corrida 2.
>
> **El enjambre y `./agente` (2026-12-30, CDC firmado al fusionar).** 12 sabotajes del enjambre, cada uno en rojo. Los usa
> `como-funciona` desde el 2026-12-31 (CDC firmado al fusionar): una pregunta con dos ángulos llegó a `lista` en 425 s y
> por 1,90 USD. Retomar la conversación depende del tamaño: en una tarea chica costó más que empezar de cero (0,027 contra
> 0,017 USD) y en esa exploración, mucho menos (0,04 contra 0,19 a 0,30 por reintento). Se enciende por departamento;
> `como-funciona` lo enciende. La cifra de 0,05 que daba este README contaba la sesión entera: `claude` la reporta así al
> retomar, y el agente ahora resta lo que ya llevaba.
>
> **El agente de escritura y el departamento de software (2026-12-31, CDC firmado al fusionar).** El agente quedó
> atado a su carpeta en sus dos superficies, medido con `claude` real. Lo usa `tools/software`; el detalle, en la
> entrada de la bitácora.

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

```ts
// El enjambre: el departamento devuelve un plan, y el Orquestador necesita con qué leer el gasto.
const orquestador = creaOrquestador({ ...lo_de_arriba, ejecutor: grupoDeEjecutores([e1, e2, e3]), gasto: gastoDeTareas(libro, 1) })
const paso = {
  tipo: 'plan', fase: 'explorando', datos: {},
  plan: {
    presupuesto_usd: 3, fan_out_max: 3, si_falla: 'sigue', // 'detiene' (como Hermes) es el defecto
    sub_tareas: [
      { task_id: 'a', objetivo, criterios_aceptacion, limites: { clase: 'busqueda-y-exploracion' } },
      { task_id: 'b', depende_de: ['a'], objetivo, criterios_aceptacion, limites: { clase: 'diseno-de-arquitectura' } },
    ],
  },
}
// Al cerrar: departamento.avanza(solicitud, { enjambre: { estado, aprobadas, fallidas, … } }) dice el paso siguiente.
// Tras reiniciar, o tras relanzar una sub-tarea escalada: orquestador.reanuda(inquilino, solicitud).
```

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
