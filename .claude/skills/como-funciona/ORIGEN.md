# Origen

- **Fuente**: la skill `how` de pstack, de Lauren Tan (poteto), en el repositorio `poteto/plugins` (un fork de
  `cursor/plugins`), carpeta `pstack/skills/how`, commit `74dd2291e8e37b12fd6dc49b2acbd655c6bdaf12`, leída el
  2026-12-30.
- **Licencia**: MIT; el texto completo va al final. Esta skill es una adaptación: traducida, recortada y ajustada a la
  gobernanza de este repo. Ningún archivo se copió tal cual.
- **Lo que se leyó antes de escribir**: `SKILL.md` y sus cuatro referencias (`explorer-prompt.md`,
  `explainer-prompt.md`, `critic-prompt.md` y `critique-rubric.md`). La skill nombra otras dos de pstack (`why` e
  `interrogate`) que no se trajeron. Las plantillas adaptadas viven en `tools/como-funciona/prompts/`.

## Lo que se tomó

- Los dos modos: explicar por defecto, y criticar solo si se pide y siempre después de explicar.
- Medir el tamaño de la pregunta antes de lanzar nada, y en la duda, lo simple. La pregunta simple va a un explicador
  solo (el paso 2b de pstack); la compleja, a exploradores y después al explicador (2a y 3).
- Los papeles y su modelo por papel: exploradores rápidos en paralelo, un explicador del nivel más alto y críticos de
  niveles distintos.
- El encargo del explorador y su informe: piezas, flujo, archivos leídos, fronteras, lo que no es obvio y las
  preguntas abiertas.
- El formato de la explicación: resumen, conceptos, cómo funciona, dónde vive y trampas. Y su estilo: concreto, sin
  inflar lo simple, con los huecos dichos.
- Los críticos sobre el código, con gravedad, evidencia y costo, y la crítica vacía como resultado válido.
- El juicio de quien lidera en cuatro grupos (actuar, considerar, anotado, descartado), y la explicación antes del
  veredicto.
- La rúbrica de seis lentes.

## Lo que cambió y por qué

- **Lo ejecuta el trío** (decisión del laboratorio, 2026-12-30). En este repo, el trío es el equivalente de los
  modelos de pstack: quien reparte es el Orquestador con el departamento `como-funciona`, sin modelo; cada papel de
  pstack es una tarea del Ejecutor; y el Supervisor juzga cada paquete de cero. Un departamento nuevo es configuración:
  reglas, motor y plan (`tools/como-funciona`).
- **Los modelos** salen de las clases de `.claude/routing-modelos.json` (C8): `busqueda-y-exploracion` para los
  exploradores, `diseno-de-arquitectura` para el explicador, `diseno-de-arquitectura` y `revision-de-codigo` para los
  críticos, y `decision-de-gobernanza` para los dos cuando el subsistema decide sobre riesgo, porque eso no se abarata.
  El bloque `arnes` del mismo archivo da el identificador en Claude Code. pstack escribe los modelos de Cursor dentro de
  la skill.
- **El agente es un `claude -p` de solo lectura.** pstack lanza subagentes con `readonly: true`. Aquí el motor del
  Ejecutor corre el agente compartido del trío: `claude -p` con leer, buscar y listar, sin terminal, sin hooks, sin MCP
  y sin skills, con la lectura negada a `.env*`, `.git`, las worktrees ajenas, los datos de trayectorias y
  `node_modules`, salida estructurada y tope de gasto por llamada. Corre con caché de cinco minutos y sin las
  instrucciones de la casa: las reglas que hacen falta llegan con `trabajador.md`. Cada cambio a ese agente es un CDC,
  en la bitácora.
- **El Supervisor no existe en pstack.** Vuelve a abrir cada cita (archivo, línea y literal), comprueba la forma, las
  etiquetas y que nada tenga forma de credencial. Un rechazo vuelve con sus hallazgos, hasta tres intentos, y al tope
  se escala. El trío suma además el libro de gasto con topes. pstack confía en que quien lidera lea bien.
- **Lo reparte el enjambre del trío.** El departamento pide un plan: los exploradores sin dependencias, el explicador
  después de ellos y los críticos al final. El Orquestador lanza cada tarea cuando terminaron las suyas, hasta cuatro
  a la vez (cuatro Ejecutores, cada uno con una tarea), y mira el presupuesto del plan antes de lanzar cada una. Como
  en pstack, un explorador que no pasa no detiene a los demás y el explicador trabaja con lo aprobado. Lo que una
  tarea necesita y no llegó (un explicador sin ningún explorador aprobado, un crítico sin explicación) se frena sin
  llamar al modelo.
- **La explicación se comprueba antes de presentarla.** pstack dice que no se reescriba lo que entrega el explicador.
  Aquí el Supervisor ya comprobó que las citas existen; que digan lo que la explicación concluye lo comprueba quien
  lidera («su trabajo es tuyo», `turno25-mode`; «demostrar, no citar», `AGENTS.md`). Lo que no se comprobó lleva
  **inferido** o **supuesto**.
- **Lo trivial no lanza el trío.** Una función o un dato lo contesta quien lidera, con su cita.
- **Los críticos van sin ancla.** pstack les pasa la explicación. Aquí también, como mapa, pero la entrada del
  departamento no tiene dónde poner la opinión de quien pide: la regla es de estructura, no de buena voluntad.
- **Dos críticos, no tres proveedores.** pstack reparte la crítica entre modelos de tres proveedores. El arnés corre
  modelos de Claude; la diferencia viene del nivel y de un contexto nuevo. Que dos críticos de un mismo proveedor
  encuentren cosas distintas es **supuesto**: no está medido.
- **El lector es el laboratorio**, no «un ingeniero sénior que llega al subsistema». El explicador nombra las piezas
  por su nombre en la casa; las rutas van en las afirmaciones, porque `AGENTS.md` prohíbe darle rutas internas a la
  persona.
- **El diagrama** es ASCII en la terminal, donde mermaid no se dibuja; mermaid queda para una página publicada.
- **«¿Dónde va esto?»** se responde primero con las reglas de la casa (el árbol de decisión de `AGENTS.md`,
  feature-first, la puerta de `docs/CREAR-UNA-HERRAMIENTA.md`, `docs/constitution.md`) y después con el código
  vecino.
- **`why` no existe aquí.** El porqué se busca en la bitácora del CDC, las specs, los PRP, los PR y el historial, y se
  cita la fuente. El marco de `interrogate` quedó escrito en la skill.
- **Nada se arregla en la crítica.** Lo de «actuar» es una propuesta: el laboratorio decide, y si sigue adelante va
  por su camino (bug, refactor, PRP o CDC).
- **La rúbrica** gana un lente, «controles que disparan», que viene de los aprendizajes de gobernanza: un control
  escrito solo en un documento no dispara. Cada lente nombra la regla de la casa que lo toca.
- **Cada encargo abre con `trabajador.md` de `turno25-mode`.** Esto ata esta skill a esa: si `turno25-mode` se mueve,
  el comando no arranca y lo dice.
- **La activa el modelo.** Como en pstack, la skill no es solo manual, así que su descripción se paga en cada sesión.
  El costo medido va en la entrada de la bitácora.

## Licencia de la fuente

```
MIT License

Copyright (c) 2026 Lauren Tan

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
