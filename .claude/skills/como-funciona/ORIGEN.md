# Origen

- **Fuente**: la skill `how` de pstack, de Lauren Tan (poteto), en el repositorio `poteto/plugins` (un fork de
  `cursor/plugins`), carpeta `pstack/skills/how`, commit `74dd2291e8e37b12fd6dc49b2acbd655c6bdaf12`, leída el
  2026-12-30.
- **Licencia**: MIT; el texto completo va al final. Esta skill es una adaptación: traducida, recortada y ajustada a la
  gobernanza de este repo. Ningún archivo se copió tal cual.
- **Lo que se leyó antes de escribir**: `SKILL.md` y sus cuatro referencias (`explorer-prompt.md`,
  `explainer-prompt.md`, `critic-prompt.md` y `critique-rubric.md`). La skill nombra otras dos de pstack (`why` e
  `interrogate`) que no se trajeron.

## Lo que se tomó

- Los dos modos: explicar por defecto, y criticar solo si se pide y siempre después de explicar.
- Medir el tamaño de la pregunta antes de lanzar nada, y en la duda, lo simple.
- Los exploradores en paralelo, cada uno con un ángulo que no pisa a los otros, y su informe: piezas, flujo, archivos
  leídos, fronteras, lo que no es obvio y las preguntas abiertas.
- El formato de la explicación: resumen, conceptos, cómo funciona, dónde vive y trampas. Y su estilo: concreto,
  sin inflar lo simple, con los huecos dichos.
- Los críticos sobre el código, con gravedad, evidencia y costo, y la crítica vacía como resultado válido.
- El juicio de quien lidera en cuatro grupos (actuar, considerar, anotado, descartado), y la explicación antes del
  veredicto.
- La rúbrica de seis lentes.

## Lo que cambió y por qué

- **Los modelos** salen de las clases de `.claude/routing-modelos.json` (C8): `busqueda-y-exploracion` para los
  exploradores; `diseno-de-arquitectura` y `revision-de-codigo` para los críticos; `decision-de-gobernanza` cuando el
  subsistema decide sobre riesgo, porque eso no se abarata. pstack escribe los modelos de Cursor dentro de la skill.
- **El explicador aparte no se tomó.** En pstack, un subagente del nivel más caro junta los hallazgos y escribe. En
  Claude Code los informes de los exploradores vuelven al hilo principal de todos modos, así que ese subagente
  pagaría otra corrida cara para leer lo que el hilo ya tiene. Escribe el hilo principal.
- **Lo simple no lanza subagentes.** pstack manda un subagente también para una pregunta chica. Aquí, unas pocas
  lecturas las hace el hilo principal.
- **La explicación se comprueba antes de presentarla.** pstack dice que no se reescriba lo que entrega el explicador.
  Aquí rige «su trabajo es tuyo» (`turno25-mode`) y «demostrar, no citar» (`AGENTS.md`): las afirmaciones centrales
  se verifican en el código, y lo que no se verificó lleva **inferido** o **supuesto**.
- **Los críticos van sin ancla.** pstack les pasa la explicación. Aquí reciben la explicación como mapa, pero no la
  opinión de quien lidera ni los problemas que sospecha: una segunda opinión anclada confirma lo que ya se pensaba.
- **Dos críticos, no tres proveedores.** pstack reparte la crítica entre modelos de tres proveedores. Este arnés usa
  uno solo; la diferencia viene del nivel y de un contexto nuevo. Que dos críticos de un mismo proveedor encuentren
  cosas distintas es **supuesto**: no está medido.
- **El lector es el laboratorio**, no «un ingeniero sénior que llega al subsistema». Dónde vive cada pieza se dice por
  su nombre en la casa; las rutas exactas van solo cuando el lector es un agente, porque `AGENTS.md` prohíbe darle
  rutas internas a la persona.
- **El diagrama** es ASCII en la terminal, donde mermaid no se dibuja; mermaid queda para una página publicada.
- **«¿Dónde va esto?»** se responde primero con las reglas de la casa (el árbol de decisión de `AGENTS.md`,
  feature-first, la puerta de `docs/CREAR-UNA-HERRAMIENTA.md`, `docs/constitution.md`) y después con el código
  vecino.
- **`why` no existe aquí.** El porqué se busca en la bitácora del CDC, las specs, los PRP, los PR y el historial, y se
  cita la fuente. El marco de `interrogate` quedó escrito en la skill.
- **Límites de la casa.** Solo lectura, que pstack pide con `readonly: true` y aquí se cumple con tipos de agente de
  solo lectura (`Explore`, `Plan`). Ni la rama `golden-sets` ni los `.env*`, lo leído es dato no confiable, y cada
  encargo abre con `trabajador.md` de `turno25-mode`. Esto ata esta skill a esa: si `turno25-mode` se mueve, este
  enlace se rompe.
- **Nada se arregla en la crítica.** Lo de «actuar» es una propuesta: el laboratorio decide, y si sigue adelante va
  por su camino (bug, refactor, PRP o CDC).
- **La rúbrica** gana un lente, «controles que disparan», que viene de los aprendizajes de gobernanza: un control
  escrito solo en un documento no dispara. Cada lente nombra la regla de la casa que lo toca.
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
