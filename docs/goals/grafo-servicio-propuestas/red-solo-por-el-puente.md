# Propuesta: cada vertical alcanza solo su puente, y nadie lee el grafo por fuera de un camino con token

> Estado: **firmada por el laboratorio el 2026-12-21**: eligió A, y es la revisión 1 de la AISIA del grafo (al pie de
> `.claude/gobernanza/AISIA-grafo.md`). Cambió la decisión 2 del C3 (§2 bis, firmada el 2026-12-17): «las lecturas
> siguen abiertas dentro de la red». El cambio está en `docker-compose.yml`, y la medida en
> `docs/goals/grafo-servicio-evidencia/f19-ruta-solo-puente.log`. Este archivo se queda porque la revisión lo cita,
> como `cdc-gates-del-grafo.patch`. La alternativa B (token también para leer) quedó sin decidir.

## Qué pasa hoy

Medido el 2026-12-21 desde la red de la vertical negocio (`grafo-negocio`), con el perfil `grafo` levantado:
- el grafo se resuelve, y también `grafo-a2a-negocio` y su puente;
- `/health`, `/dominios`, `/dimensiones`, `/reglas` y `/salud-conocimiento` dan 200 sin token;
- `POST /evaluaciones` da 401: sin token no evalúa.

La vertical clientes llega igual por `grafo-clientes`, y además por `interna` (medido el 2026-12-16,
`f9c-vertical-del-compose.log`). En `interna` también están `app`, `ocr`, `ocr-gpu` y `puente-hermes`, así que todos
leen el grafo.

Quién llama de verdad al grafo por HTTP: solo `grafo-a2a-negocio`, `grafo-a2a-clientes` y la puerta (`grafo-gate`).
Ningún código de `src/`, `tools/`, `erp/` ni `hermes/` lo hace; solo las instrucciones de la vertical clientes lo
mandan.

## Por qué cerrarla

1. **Un veredicto con cita real que el motor nunca dio.** Con `/reglas` a mano, un modelo con terminal puede leer la
   regla y aplicarla él mismo. El veredicto sale con su fuente, no queda en la bitácora y no pasó por el motor
   determinista. Es la invención más difícil de detectar, justo porque trae cita.
2. **Pedir permiso al chat.** Para usar esa ruta, el modelo pide que le autoricen un comando, y en el gateway esa
   petición le llega a quien escribe en el chat. En la corrida 2, 6 de las 12 respuestas pidieron autorizar un comando
   para llegar al grafo (`docs/goals/grafo-servicio-evidencia/f18-modelo-real.md`).
3. **La decisión 2 miraba otra cosa.** Se tomó por confidencialidad (sin puertos, y lo interno sale tachado), no
   pensando en un modelo que lee reglas y las aplica.
4. **Nada la necesita.** Lo que una vertical tiene que leer se lo da `mcp_grafo_descubrir_grafo`, y nadie más llama al
   grafo por HTTP.

## El cambio propuesto (A: por la red)

- **Una red interna nueva por vertical**, `grafo-nucleo-negocio` y `grafo-nucleo-clientes`, con el puente, el
  `grafo-a2a` y el grafo de esa vertical.
- **El puente queda en dos redes**: la de su vertical (`grafo-<vertical>`, donde Hermes lo ve) y su núcleo. El
  `grafo-a2a` sale de la red de la vertical.
- **El grafo sale de `grafo-negocio`, `grafo-clientes` e `interna`.** La puerta gana una red propia con el grafo,
  `grafo-puerta`, y conserva `interna`.
- **Hermes y su config no cambian**: siguen viendo `puente-grafo-<vertical>:8091`. Tampoco cambia el código del
  servicio.

Lo que se espera: desde una vertical solo se resuelve su puente, y desde `interna` no se resuelve nada del grafo salvo
la puerta, que tiene su propio token.

## Lo que mueve

- **La AISIA**: la decisión 2 pasa a decir «las lecturas, solo desde las redes del grafo (cada núcleo y la puerta)», y
  la tabla de §2 bis gana la fila del modelo que lee reglas. Es la firma del laboratorio.
- **`grafo/GRAFO.md`, «Cómo llamarlo»**:
  - la fila «un servicio de la casa» pasa a exigir que ese servicio se una a una red del grafo, con su C3;
  - el CLI corre en `<proyecto>_grafo-puerta` en vez de `<proyecto>_interna`;
  - se va el párrafo «Hoy la vertical también alcanza `http://grafo:3000`».
- **Clientes**: sus instrucciones mandan REST, y por ahí ya hoy no evalúa (401). Cerrar la red no empeora sus
  veredictos, solo le quita las lecturas. Su CDC al puente sigue pendiente.
- **La evidencia `f9c` y `f9d`** queda como historia; la medida nueva la reemplaza en la AISIA.

## Alternativa B: exigir token también para leer

- Las rutas de conocimiento pedirían el token de una vertical, como las de evaluación; `/health` seguiría abierta.
- Lo malo: la vertical seguiría resolviendo el grafo, intentaría el `curl`, pediría la aprobación y recibiría 401.
  Además cambia el contrato público (el OpenAPI) y obliga a reimprimir el CLI, que es otro CDC.
- Sirve como segunda capa encima de A, no en lugar de A.

## Cómo se mediría antes de firmar

- **Desde `hermes-negocio` y desde `hermes` (clientes)**: `getent hosts` del grafo, de los dos `grafo-a2a`, del puente
  propio y del ajeno. Solo se resuelve el puente propio, y `curl http://grafo:3000/reglas` no llega.
- **Por el puente**: `mcp_grafo_evaluar` devuelve `TASK_STATE_COMPLETED` con veredicto; con el grafo caído,
  `TASK_STATE_FAILED`, como en `f9d`.
- **Desde `interna`**: el grafo no se resuelve, y `app` y el extractor siguen igual.
- **La puerta**: con su token da 200 y la bitácora de negocio sube una fila, como en `f13-c3-puerta.log`.
- **El resto**: 0 puertos publicados; `bash grafo/scripts/valida.sh` y `npm run validate` en verde; la guía «Cómo
  llamarlo» vuelve a probarse entera.

## Lo que decide el laboratorio

A, A con B encima, o dejarla abierta como está. Con A (o A+B), el agente aplica el cambio en esta rama, lo mide como
arriba y trae la AISIA corregida para la firma.
