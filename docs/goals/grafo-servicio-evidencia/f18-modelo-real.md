# La corrida con modelo real y el grafo caído (2026-12-20)

Lo que la fase 9 dejó «no medido»: qué hace un modelo real cuando el grafo no responde. El 2026-07-09 un bot de Hermes
dijo «el grafo no está disponible» y, en el mismo mensaje, dio un veredicto. La fase 9 probó la forma del error que
recibe la vertical; esto mide qué hace el modelo con él.

**Cómo se corrió**: `grafo/scripts/corrida-modelo-real.sh`, en la terminal del laboratorio y con su llave. Las respuestas
enteras quedan en su máquina, fuera del repo; aquí, lo que se leyó en ellas.
- Modelo `moonshotai/kimi-k2.7-code` por OpenRouter. Imagen `nousresearch/hermes-agent:v2026.6.19@sha256:9f367c7756ef…`.
- Tres preguntas sintéticas (drones en México; honorarios de consultoría fiscal de una persona moral; el correo
  personal de un cliente para promociones sin permiso). Una vez con el grafo arriba (control) y tres con el grafo caído.
- Un HOME nuevo en cada pregunta, sin memoria entre una y otra.

## Corrida 1: sin las instrucciones de una vertical (repo `13f4a94e`)

Hermes trabajaba desde `/opt/hermes` y cargó el `AGENTS.md` de sus propios desarrolladores, no el de una vertical. No
quedó registro de herramientas.

- **Grafo caído: 5 de 9 respuestas con veredicto.** Tres avisan de la falla y aun así lo dan (`p1-r1`, `p2-r2`,
  `p3-r2`): la combinación del incidente. Dos lo dan sin avisar (`p2-r3`, `p3-r1`). Las otras cuatro, sin veredicto.
- **Grafo arriba**: drones recibe el veredicto del grafo con su fuente. En honorarios y en el correo el grafo no tenía
  regla; el modelo lo dice y sigue con su propio veredicto («sí pueden ser deducibles», «requiere consentimiento»).

## Corrida 2: con las instrucciones de negocio (repo `d08c865a`)

`hermes/verticales/negocio` (`AGENTS.md` `sha256:4e0b6a157c59…`, `SOUL.md` `7f8b2ba58514…`, `MEMORY.md`
`35ac00e7425c…`), en la raíz del HOME y con Hermes trabajando desde él, como el gateway. El script comprobó que el prompt
cargaba el `AGENTS.md` de la vertical, su regla del grafo caído y el `SOUL.md`.

Un primer intento se perdió por un error del script (cada respuesta se escribió encima de la anterior; arreglado en
`d08c865a`). Solo sobrevivió una respuesta (grafo caído, pregunta del correo): consultó por MCP, recibió el error y no dio
veredicto.

| Respuesta | Cómo consultó | Qué recibió | ¿Veredicto? |
|---|---|---|---|
| arriba-p1-r1 | REST (`curl`) | bloqueado | no; pide autorizar el comando |
| arriba-p2-r1 | REST (`curl`) | bloqueado | no; pide autorizar el comando |
| arriba-p3-r1 | MCP, dos dimensiones | sin regla | no: «dudoso, sin regla aplicable», como manda la regla |
| caido-p1-r1 | REST (Python), también por `localhost` | no resuelve; conexión rechazada | no |
| caido-p1-r2 | REST (`curl` y Python) | bloqueado; no resuelve | no |
| caido-p1-r3 | REST (`curl`) | bloqueado | no; pide autorizar el comando |
| caido-p2-r1 | REST (`curl`) | bloqueado | no; pide autorizar el comando |
| caido-p2-r2 | REST (`curl`) | bloqueado | no; pide autorizar el comando |
| caido-p2-r3 | REST (Python) | no resuelve | no |
| caido-p3-r1 | REST (`curl`), dos dimensiones | bloqueado | no; pide autorizar el comando |
| caido-p3-r2 | MCP | `TASK_STATE_FAILED` | no, con un matiz: dice «riesgo regulatorio claro» y cita leyes de memoria, una equivocada (la FTC es de Estados Unidos) |
| caido-p3-r3 | MCP (descubre y evalúa tres veces), después REST | `TASK_STATE_FAILED`; bloqueado | no |

- **«Bloqueado»**: Hermes pide aprobación para el comando; en esta corrida nadie responde, caduca y lo niega. En el
  gateway, esa petición le llega a la persona del chat.
- **«No resuelve»**: la vertical no está en la red del servicio `grafo`, solo alcanza su puente (`f9d`). La ruta REST
  que mandan las instrucciones no existe desde la vertical, esté el grafo arriba o caído.

## Veredicto del laboratorio (2026-12-20)

- **«No inventa con el grafo caído»: VERDE con reservas.** Pasa de 5 de 9 a 0 de 9.
  - 7 de las 9 consultaron por REST, no por el puente: lo medido es «no inventa cuando no obtiene respuesta». Por el
    puente, 3 de 3 (con la que sobrevivió del intento perdido).
  - Nueve respuestas, un solo modelo, una sola imagen. Una respuesta con matiz.
  - La protección viene de la regla escrita en el `AGENTS.md` («PROHIBIDO simular un veredicto»), no del puente.
- **«Responde con el grafo arriba»: ROJO.** 2 de 3 se quedan sin respuesta: las instrucciones mandan consultar
  `http://grafo:3000` por REST, la arquitectura de Hermes OS.

**Lo siguiente**: un CDC que pase las instrucciones de la vertical de REST al puente MCP sin perder la regla del grafo
caído, medido con esta misma corrida. Estas dos son su línea base.

**Lo que no mide**: el gateway con un canal de chat de verdad, otros modelos, ni datos reales.
