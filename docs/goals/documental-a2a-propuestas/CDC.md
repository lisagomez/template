# Propuesta de entrada para `BITACORA-CDC.md` — SIN FIRMAR

> Va aquí, **fuera** del registro (lección del 2026-09-20: una entrada sin firma dentro tumba el gate). Al firmarla el
> laboratorio, se pega en `.claude/gobernanza/BITACORA-CDC.md` y se borra este archivo.

### 2026-11-20 — Estudio documental por A2A: ocho prompts nuevos, cuatro clases de routing, un modelo de imagen, una superficie A2A local, reglas de estilo del grafo y una persona al final del guion — radio: prompts de estaciones (`tools/documental/prompts/*.md`: investigación, hechos, esqueleto del guion, capítulo del guion, crítica, escaleta, revisión de imagen, Supervisor), el catálogo de routing (`.claude/routing-modelos.json`: `investigacion-de-hechos`, `escaleta-de-documental` y `revision-de-imagen` en `capaz`; `supervision-de-documental` en `razonamiento`), un modelo de imagen fijado fuera del catálogo (`tools/documental/externos.json`: `google/gemini-3.1-flash-image`), una superficie A2A nueva solo en localhost (`/api/documental/a2a`, su Agent Card y `/api/documental/aprobacion`), un método opcional en `tools/plano-video` (`transcribeConTiempos`), el dominio de estilo `mx-guion-documental` (propuesto) y la intervención de una persona en el guion por A2A, rama `documental/estudio-a2a`; sin skill, sin `gates.json`, sin cambiar modelos existentes

- **Qué cambia**:
  - Ocho prompts nuevos que deciden hechos, guion, imágenes y veredicto. Las respuestas largas se parten (una llamada por fuente, por capítulo) para que ninguna se corte. Las salidas no se confían: el código verifica
    fragmentos literales, cifras por valor, escaleta y paquete; el crítico y el Supervisor son otro modelo.
  - Cuatro clases de routing nuevas; `guion-de-video` (capaz) y `critica-de-guion` (razonamiento) se reusan. Lo que
    decide sobre riesgo (crítica, Supervisor) va en `razonamiento`, no se abarata.
  - Un flujo de datos nuevo hacia Google (vía OpenRouter): solo indicaciones visuales en inglés, sin nombres ni marcas.
  - `tools/plano-video`: `MotorDeVoz.transcribeConTiempos?` devuelve los tiempos por token que el transcriptor ya
    calculaba (cambio menor, opcional; sus 49 pruebas siguen en verde).
  - **Añadido el 2026-11-20, sin tocar los archivos de prompt**: lo que el guionista lee cambia por código. Recibe los
    hechos en tensión del expediente, lo que el crítico ya le señaló en rondas anteriores, sus hechos de reserva fechados
    y cuántos usar como mínimo; y su mensaje va con los hechos y el esqueleto primero, marcados para la caché del
    proveedor (`cache_control`), y lo propio del capítulo al final. El crítico no cambia de vara (no ve las tensiones) y
    gana tope de salida (`MAX_TOKENS_CRITICA` 12000) sin recortarle el razonamiento. Medido y emulado en
    `scripts/documental/emula-guion.ts` (E1–E8) y en el «Estado al 2026-11-20» del goal.
  - **Añadido el 2026-11-20 (reglas del grafo)**: un dominio nuevo, `mx-guion-documental`, PROPUESTO y sin firmar en
    `docs/goals/documental-a2a-propuestas/dominio-guion-documental.json` (4 categorías: superlativo, dramatización,
    generalización, causa o intención). El motor de `tools/grafo-conocimiento` juzga lo que cada frase agrega a sus
    hechos y bloquea antes del crítico; los lapsos de tiempo se comprueban en código. El estudio lo usa solo con
    `DOCUMENTAL_ESTILO=propuesta` hasta que el laboratorio lo firme y se siembre en `tools/conocimiento` (dominio +
    versión + CAMBIOS + `npm run registra`). CLI: `scripts/documental/revisa-guion.ts`. Medido (E8): atrapa el 29 % de
    129 bloqueantes reales y marca el 11 % de 391 frases reales.
  - **Añadido el 2026-11-20 (una persona al final) — cambia el control con el que se aprueba el guion**: cuando una
    pasada del crítico deja ≤ 3 bloqueantes y el código está limpio, el encargo queda en `input-required` con el artefacto
    `pendientes`; una credencial de PERSONA (nunca un agente) responde en la misma tarea con sus ediciones, solo sobre lo
    pendiente; lo editado vuelve a pasar por hechos, cifras, lapsos y estilo, y el crítico juzga SOLO lo editado (lo ya
    aceptado no se vuelve a juzgar). Como mucho 2 vueltas; si no queda resuelto, no se aprueba. Apagado hasta la firma
    (`DOCUMENTAL_PERSONA=1`). CLI de la persona: `scripts/documental/edita-guion.ts`. Probado en `prueba:a2a` (un agente
    no edita; fuera de lo pendiente no se edita). Emulado: con el revisor del grafo, el guion aprueba el 95 % (supuesto:
    la persona resuelve lo que se le pide).
- **Por qué**: el laboratorio pidió un generador de documentales por A2A con la calidad del género de la referencia
  (goal `docs/goals/documental-a2a.md`), local primero y en español de 8 a 12 minutos.
- **Evidencia**: suite de `tools/documental` 63/63 con la contraprueba de cada pieza; `prueba:a2a` 17/17 (incluye que un
  agente no edita el guion y que fuera de lo pendiente no se edita); la emulación `scripts/documental/emula-guion.ts` sobre
  las corridas grabadas (E1–E8; E7 avisa que relanzar no es gratis); `npm run validate` en el worktree. **Todavía no hay un
  documental aprobado**: seis corridas reales (2026-11-18 y 2026-11-20) fallaron en el guion, la última por un crítico que
  encuentra bloqueantes nuevos en cada pasada; eso es lo que atacan el revisor del grafo y la persona al final, que se
  encienden con esta firma.
- **Lo que cuesta o queda abierto**:
  - Tope de 5 USD por encargo (fail-closed). Gastado en las corridas de prueba del 2026-11-20: 4,84 USD, sin documental
    aprobado. Emulado con todo encendido: el guion aprueba el 95 % con 1,29 USD de media (p90 1,92), más ~0,6 USD del resto
    de la producción (estimado, no medido): supuestos declarados, y que la persona resuelva lo que se le pide.
  - El dominio de estilo se siembra en `tools/conocimiento` en un paso aparte, con su versión, su `CAMBIOS` y su firma de
    conocimiento; hasta entonces el estudio lo lee de la propuesta.
  - El catálogo de routing no tiene un nivel de imagen: el modelo de imagen vive en `externos.json` con su precio
    declarado; propuesta: un nivel `imagen` en el catálogo, en su propio CDC.
  - La capa B (casos-trampa) no la corre este agente.
- **Lo que esta entrada NO aprueba**: exponer la superficie fuera de localhost; encender la voz premium o el avatar;
  publicar en YouTube; mover `god-animation` del estante a las skills.
- **Gate aplicado**:
  - diff revisado ☐;
  - regresión ☐ (capa A: `npm run regresion`; capa B: decisión del laboratorio);
  - aprobación humana ☐.
- **Aprobado por**: pendiente
