# Origen

- **Fuente**: la skill `poteto-mode` de pstack, de Lauren Tan (poteto), en el repositorio `cursor/plugins`, carpeta
  `pstack/skills/poteto-mode`, commit `af458a9b16b38f5777f6961c27cd628910380dfa`, leída el 2026-12-30.
- **Licencia**: MIT; el texto completo va al final. Esta skill es una adaptación: traducida, recortada y ajustada a la
  gobernanza de este repo. Ningún archivo se copió tal cual.
- **Lo que se leyó antes de escribir**: `SKILL.md`, `worker.md`, los 22 playbooks, la guía
  `docs/guide/02-poteto-mode.md`, la skill `no-comments` y los agentes `poteto-agent` y `comment-sicko`. No se
  instaló el plugin ni se corrió ninguno de sus scripts (`watch-pr`, `worktree-audit.sh`, `bootstrap.ts`).

## Lo que se tomó

- La forma: una puerta manual que elige un playbook y copia sus pasos a la lista de tareas.
- Los no negociables; la autonomía, con «No es una respuesta válida»; los subagentes, nuevos por defecto y con su
  trabajo bajo la responsabilidad de quien los lanza; y el archivo para subagentes (`worker.md` pasa a
  `trabajador.md`).
- Cómo responder: primero lo que cambia, frases cortas, evidencia o etiqueta, y nunca pasarle a la persona una
  comprobación que puedes correr tú.
- Los 24 principios, en un solo archivo: `references/principios.md`.
- Doce playbooks: investigación, bug, feature, refactor, rendimiento, prototipo, abrir un PR, vigilar un PR (de
  Babysit), retomar, pausar, corrida autónoma y limpieza de worktrees.

## Lo que cambió y por qué

- **Los modelos** salen de `.claude/routing-modelos.json` (C8). pstack los escribe dentro de la skill; aquí el modelo
  va pineado en un solo sitio, y cambiarlo es un CDC.
- **La autonomía se ajusta a la gobernanza.** pstack deja hacer sin preguntar las acciones externas reversibles (el
  chat del equipo, los tickets). Aquí fusionar es del laboratorio, los secretos llegan por una terminal aparte y los
  clics en un panel ajeno los da el laboratorio.
- **`no-comments` no se adoptó tal cual.** Su agente borra todo comentario salvo cinco excepciones. El código de este
  repo guarda en comentarios el porqué de muchas decisiones (incidentes, mediciones, restricciones de un proveedor),
  y esa historia vale. Quedó una pasada sobre el diff propio: fuera la narración y el código comentado; se queda el
  porqué con su fuente; y un «no tocar» se propone como prueba o contrato.
- **El PR** sigue el formato de la casa (la línea de la capa B, «Qué trae», «Pruebas») y pide el validate completo.
  No usa el de pstack (`type(scope)`, `Why`, `Blast Radius`).
- **No se tomaron** los playbooks atados a Cursor o a su nube (Bugbot, Autopilot, Shipping con verificadores en la
  nube, visual parity, trace forensics, hillclimb, eval, runtime forensics, plan multi-fase), ni los principios como
  24 skills separadas. El plan multi-fase ya lo cubren `/prp` y `/bucle-agentico`.
- **Se añadieron** `cdc`, `servicio-real` e `incidente`, que salen de cómo trabaja este repo. La regla de mirar en
  pequeño una captura que puede llevar un secreto sale del incidente del 2026-12-30.
- **La regla de los dos puntos** de pstack («no colon as a connector») no se tomó: en español los dos puntos
  introducen una explicación con toda normalidad. La de la raya larga sí.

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
