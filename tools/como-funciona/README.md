# @tu-scope/como-funciona

El departamento del trío que explica cómo funciona algo del repo y, si se pide, critica su arquitectura. Es la skill
`how` de pstack ejecutada por el trío: los papeles de pstack son tareas del Ejecutor, cada una con el modelo de su clase
en el routing, y el Supervisor vuelve a abrir cada cita en el repo sin creerle a nadie.

## Qué hace

- **Reparte la pregunta.** El departamento, sin modelo, crea una tarea por ángulo (de 0 a 4). Sin ángulos, la pregunta
  es simple y va directo al explicador, como el paso 2b de pstack.
- **Explora en paralelo.** Cada explorador sigue su ángulo con el modelo de `busqueda-y-exploracion` y entrega sus
  hallazgos afirmación por afirmación, cada una con su etiqueta (medido, inferido o supuesto) y sus citas.
- **Explica.** El explicador (`diseno-de-arquitectura`) reconcilia lo que el Supervisor aprobó de los exploradores y
  escribe la explicación para el laboratorio (resumen, conceptos, cómo funciona, dónde vive y trampas), con las
  afirmaciones de las que depende.
- **Critica, si se pide.** Dos críticos de niveles distintos (`diseno-de-arquitectura` y `revision-de-codigo`), o los
  dos de `decision-de-gobernanza` si el subsistema decide sobre riesgo. Reciben la explicación como mapa y no la opinión
  de nadie: la entrada no tiene dónde ponerla.
- **Juzga cada paquete de cero.** El Supervisor vuelve a abrir cada cita (archivo, línea y literal, con dos líneas de
  holgura), comprueba la forma del contrato, que una afirmación «medido» lleve cita y que nada tenga forma de
  credencial. Un rechazo vuelve al Ejecutor con sus hallazgos, hasta tres intentos; al tope, la tarea se escala.
- **Lee de solo lectura.** El agente es un `claude -p` con leer, buscar y listar. Sin terminal, sin escritura, sin hooks,
  sin MCP y sin skills, con la lectura negada a los `.env*`, a `.git`, a las worktrees de otras sesiones, a los datos de
  trayectorias y a `node_modules`, y con un tope de gasto por llamada.
- **Anota el gasto.** Llamada por llamada, por las tarifas del routing y por lo que reporta `claude`. Una llamada sin
  uso queda `null`, no cero.

### Qué no hace

- No cambia nada del repo. Tampoco la crítica: lo de «actuar» es una propuesta que decide el laboratorio.
- No juzga si la explicación dice lo que el código hace. Eso es `explicacion_fiel`, declarada e inactiva: lo juzga quien
  lidera, con las citas ya comprobadas en la mano.
- No aprueba por huella: una explicación no se concreta en nada.
- No usa modelos de otros proveedores. El arnés corre modelos de Claude, y otro proveedor sería otro CDC.

## Casos de uso

- **«¿Cómo funciona X?»** desde la skill `/como-funciona`, cuando la pregunta cruza varios archivos o servicios.
- **Recorrer algo antes de tocarlo**: los hallazgos y la explicación quedan en la carpeta de la corrida, con sus citas.
- **Criticar una arquitectura** con dos opiniones sin ancla y evidencia que se sostiene en el código.

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18` (`engines`).
- **Dependencias del sistema**: `zod`; `tools/trio` construido (lo hace `build`); el CLI `claude` (Claude Code) con
  sesión iniciada, solo con `--ejecuta`.
- **CPU, GPU y memoria**: no medido. Hasta cuatro `claude -p` a la vez.
- **Servicios externos**: la API de Anthropic, a través de `claude`, solo con `--ejecuta`. Sin la bandera, ninguno.
- **Variables de entorno**: ninguna propia. `CLAUDECODE` no pasa al agente.
- **Almacenamiento**: un temporal por corrida (volumen, gasto, fallos e `informe.json`). Nada queda en el repo.
- **Salida del perímetro (C4)**: el código que el agente lee viaja a Anthropic, el mismo proveedor de la sesión. Los
  `.env*` y las worktrees ajenas no se leen.

## Estado

> **Estado: construido en laboratorio (2026-12-30), sin usuarios.** La suite propia (28 pruebas, sin modelo) está en
> verde. Hubo cuatro corridas reales con `claude -p`. Una pregunta con dos ángulos y críticos llegó a `lista` en 15
> minutos y costó 6,21 USD equivalentes de API; sin críticos, en 9 minutos y por 2,60. El explorador del nivel
> ligero parafrasea a veces lo que cita, y el Supervisor lo rechaza: en tres corridas, un mismo ángulo nunca pasó.
> El detalle está en la entrada de la bitácora del CDC. El agente de código es el CDC aparte que pedía el README del
> trío.

## Uso

```bash
# El plan: qué tareas, con qué modelo y con qué topes. No llama a nadie.
npm run como-funciona -- --pregunta "¿Cómo funciona X?" --angulo "la entrada" --angulo "el estado"

# La corrida: gasta del plan del laboratorio. --criticar suma los dos críticos; --riesgo los sube a gobernanza.
npm run como-funciona -- --pregunta "¿Cómo funciona X?" --angulo "la entrada" --criticar --ejecuta
```

```ts
import { agenteClaude, armaTrio, explica } from '@tu-scope/como-funciona'

const trio = armaTrio({ repo, raiz, agente: agenteClaude({ repo }), modelo, costea, trabajador })
const informe = await explica(trio, { pregunta, angulos, modo: 'explicar' })
```

`modelo` lleva cada clase del routing a su modelo del arnés y lanza si no hay. `costea` pone el precio de la clase.
`trabajador` es la línea con que abre cada encargo. Las plantillas de los encargos están en `prompts/` y las reglas
del Supervisor en `reglas/`: cambiar cualquiera de las dos es CDC.

## Pruebas

```bash
npm run prueba:tools -- como-funciona
```

Sin modelo y sin red: un agente fijo para el trío entero y un `claude` falso para el proceso.
