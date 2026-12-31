# @tu-scope/software

El departamento de software del trío. Construye o cambia el código de una herramienta de `tools/`, o revisa sus
debilidades CWE y las arregla. Lo escribe un agente en su propio árbol de git, lo juzga un Supervisor sin modelo que
corre todo aislado, y la entrega se concreta en una rama local. Toma la lógica del departamento de software de Hermes
OS, sin puente con ese repo y con sus huecos cerrados.

## Qué hace

- **Reparte con el enjambre del trío.** Recibe una tarea, o un plan de hasta seis partes con sus dependencias. Cada
  parte nace sobre lo aprobado de las que depende. Si al final quedan varias ramas sueltas, una integración sin modelo
  las junta con `git apply --3way`, y un choque escala. El plan corre hasta dos partes a la vez y se detiene si una no
  pasa. Mira el presupuesto antes de lanzar cada parte: 15 USD si no se dice otro, hasta 40.
- **Escribe en un árbol aislado.** El Ejecutor abre un árbol de git separado en la base (un commit fijo) y llama al
  agente de escritura del trío con el modelo de la clase (C8, `implementar-feature` si no se dice otra).
  - El agente lee y edita solo dentro de su árbol, y no tiene terminal.
  - No puede tocar cómo se verifica (`package.json`, candados, configuración de TypeScript, ESLint y Playwright,
    `.claude`, `.github`, `.env`).
  - Un reintento sigue en el mismo árbol y retoma la conversación con solo lo rechazado.
- **Entrega un paquete, no un árbol.** El paquete trae la base, el parche contra la base (no contra HEAD) y lo que el
  agente afirma, que viaja y no cuenta.
- **Juzga de cero y aislado.** El Supervisor aplica el parche en un árbol limpio y corre ahí lo que él elige, nunca los
  `scripts` del árbol: construir las herramientas, `tsc` del repo entero, ESLint sobre lo tocado y las pruebas de cada
  herramienta tocada. Corre con `bwrap`: sin red, sin la carpeta personal y con el entorno vacío. Sin `bwrap` no corre
  nada.
- **Revisa el parche línea por línea.** Además de los comandos, mira el texto del parche:
  - el alcance declarado por el Orquestador;
  - que traiga al menos una prueba;
  - sin `any`, sin apagar comprobaciones (`eslint-disable`, `@ts-ignore`, `.only`, `.skip`, `cwe-ok`) y sin secretos;
  - archivos de hasta 500 líneas y RLS por tabla en las migraciones;
  - las debilidades CWE que se ven sin modelo, solo en lo que el parche agrega.

  Tocar cómo se verifica no es otro intento: escala a una persona.
- **Revisa y arregla debilidades CWE.** `--revisa-cwe` busca en la base, sin modelo y sin gastar, las debilidades del
  catálogo que se ven con un patrón (17 reglas, del Top 25 de 2026 y vecinas), y arma la tarea de arreglarlas:
  - un criterio por archivo;
  - una parte por herramienta;
  - el arreglo de cada debilidad en las notas.

  En una revisión, el Supervisor vuelve a buscar en todo el código del alcance y no aprueba mientras quede una. El
  hallazgo viaja al Ejecutor con su arreglo, y el intento siguiente lo corrige solo.
- **Concreta con la huella.** Una entrega aprobada espera a una persona. `--concreta` recalcula la huella del paquete y
  crea la rama `software/<nombre>` desde la base con ese parche y nada más, sin tocar la rama actual y sin push.
  `--auto` la concreta sola: una rama local es reversible y no publica nada.

### Qué no hace

- **No toca la app (`src/`).** Su build pide red y sus pruebas, un servidor y Playwright: el gate `app_build_y_e2e`
  está declarado e inactivo. Tampoco arranca herramientas nuevas: una herramienta sin `package.json` la arranca una
  persona.
- **No trae dependencias nuevas.** El agente no puede escribir un `package.json`. Si la tarea lo necesita, lo dice y la
  tarea escala.
- **No juzga si el cambio cumple los criterios.** Eso es `cumple_criterios`, declarada e inactiva: lo juzga quien
  concreta, con las pruebas ya en verde.
- **No ve todas las debilidades.** Las de autenticación y autorización (CWE-306, 284, 862, 287, 288, 269, 863) y la
  subida de archivos (CWE-434) dependen de la lógica: `cwe_logica` está declarada e inactiva. Las de memoria no aplican
  a TypeScript. Un patrón sospecha, no prueba: una excepción justificada la marca una persona con `cwe-ok`.
- **No reemplaza el validate completo.** No corre la app ni los gates de la fábrica. La rama concretada pasa el
  validate antes del PR.
- **No publica, no abre PR y no fusiona.**

## Casos de uso

- **«Implementa X en la herramienta Y»** desde la skill `/software`, con criterios que se pueden probar.
- **Una feature de una herramienta en fases**, desde las fases de su PRP: cada parte, verificada, sobre la anterior.
- **«Revisa las debilidades de Y y arréglalas»**: un escaneo gratis primero y, si hay algo, el arreglo verificado.

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18` (`engines`) y `git`.
- **Dependencias del sistema**:
  - `zod`, y `tools/trio` construido (lo hace `build`);
  - `bwrap` (bubblewrap) con espacios de nombres de usuario, para el Supervisor;
  - el CLI `claude` con sesión iniciada, solo con `--ejecuta`.
- **CPU, GPU y memoria**: medido el 2026-12-31: juzgar un paquete del trío en este repo tardó 156 s y el proceso usó
  70 MB. Hay que sumar los hijos: construir las 35 herramientas tarda unos 90 s, y el `tsc` del repo, unos 6 s con
  1,2 GB. Los juicios van de a uno.
- **Servicios externos**: la API de Anthropic, a través de `claude`, solo con `--ejecuta`. El Supervisor no sale a la
  red.
- **Variables de entorno**: ninguna propia. El Supervisor no pasa ninguna a lo que corre.
- **Almacenamiento**: una carpeta por corrida en `~/.cache/trio-software-*`, con el volumen, los árboles, el gasto y
  `informe.json`. Cada árbol pesa unos 80 MB y se quita al terminar; los paquetes quedan.
- **Salida del perímetro (C4)**: el código que el agente lee de su árbol viaja a Anthropic, el mismo proveedor de la
  sesión. Los `.env*` y lo que está fuera del árbol no se leen.

## Estado

> **Estado: construido en laboratorio (2026-12-31), sin usuarios.**
> - La suite propia está en verde, sin modelo, y 23 sabotajes la ponen en rojo.
> - El Supervisor aislado juzgó un paquete real de este repo y corrió sus gates de verdad.
> - El primer escaneo CWE del repo dio 29 avisos. Leídos uno por uno, 13 eran falsos positivos (el `exec` de una
>   expresión regular o de SQLite tomado por un comando, la definición de un Worker, las guardas de `__proto__`), y 6
>   estaban en scripts de evidencia y de e2e, que la revisión ya no mira. Las reglas se afinaron con esos casos y
>   quedan 14, todos nombres de tabla o de columna pegados en SQL.
> - Las revisiones reales (`--revisa-cwe`, con `claude`) arreglaron solas el trío (2 intentos, 1,22 USD), el extractor
>   documental (1 intento, 0,34 USD) y el Oráculo (2 intentos, 4,21 USD, partiendo un archivo largo). La plataforma
>   escaló por dos errores del departamento, ya corregidos: el aislamiento escondía el `.git`, y la regla no aceptaba
>   una función de validación pasada como referencia.
> - El detalle está en la entrada de la bitácora del CDC.

## Uso

```bash
# El plan: tareas, modelos, presupuesto, gates y aislamiento. No llama a nadie.
npm run software -- --objetivo "Agregar X a la herramienta Y" --criterio "X responde Z" --herramienta y

# Revisar las debilidades CWE de una herramienta: el escaneo es gratis; con --ejecuta las arregla.
npm run software -- --revisa-cwe --herramienta y --auto --ejecuta

# Concretar una entrega aprobada en una rama local, con la huella que aprobó una persona.
npm run software -- --concreta <carpeta de la corrida> --huella <12 caracteres> --rama software/x
```

```ts
import { armaTrio, construye, ejecutaAislado, resuelveBase } from '@tu-scope/software'
import { agenteClaude } from '@tu-scope/trio/agente'

const agente = agenteClaude({ repo, superficie: 'escritura' })
const trio = armaTrio({ repo, raiz, agente, modelo, costea, trabajador, ejecuta: ejecutaAislado() })
const informe = await construye(trio, { objetivo, criterios_aceptacion, herramientas: ['y'], base: resuelveBase(repo) })
agente.cierra()
```

La plantilla del encargo está en `prompts/`, las reglas del Supervisor en `reglas/` y el catálogo CWE en `src/cwe.ts`:
cambiar cualquiera de los tres es CDC. Las razones de cada regla y lo que vino de Hermes están en
`.claude/skills/software/ORIGEN.md`.

## Pruebas

```bash
npm run prueba:tools -- software
```

Sin modelo: un agente falso que escribe en su árbol, repos de juguete de git y un ejecutor falso para el Supervisor.
Las dos pruebas de aislamiento corren `bwrap` de verdad y se saltan, diciéndolo, donde no hay.
