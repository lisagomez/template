# Tareas 032 — Estudio documental por A2A

> Una casilla marcada apunta a un artefacto que **existe y se verificó**: un archivo, un commit, una prueba corrida o
> una medida registrada. Spec retroactiva: lo cerrado se cerró entre el 2026-11-18 y el 2026-11-30, antes de escribirla.
> Las suites se volvieron a correr en esta rama el 2026-12-25: `tools/documental` 68/68 y los tres casos «estudio
> documental» de `scripts/prueba-a2a.ts` en verde. Lo abierto es, sobre todo, lo que solo destraba una corrida real con
> saldo o una decisión del laboratorio.

## Cerradas

- [x] **TAR-1 · Superficie A2A local.** → `src/features/documental/services/servidor/a2a.ts` y las rutas de
      `src/app/api/documental/` (commit `8638e71e`). Agent Card, encargo validado, `ListTasks` cerrado, sin flujo,
      `CancelTask` que detiene al trabajador. (RF-1..RF-11)
      Hecho cuando: el caso «fuera de localhost 403, sin credencial o con una inventada 401» de `prueba:a2a` está en
      verde (2026-12-25), y el lazo l01 del grafo registra en vivo 401, 403, WORKING, REJECTED y CANCELED (2026-11-18).
- [x] **TAR-2 · Credenciales por huella.** → `tools/documental/src/node/almacen.ts`, `scripts/documental/credencial.ts`
      (el secreto va a un archivo 600 y no se imprime). (RF-4)
      Hecho cuando: la prueba «almacén: credenciales por huella, revocación, y una aprobación que cae si cambia un byte
      del paquete» de `pruebas/gobierno.ts` está en verde.
- [x] **TAR-3 · Estaciones retomables y progreso.** → `tools/documental/src/tareas.ts` (12 estaciones y transiciones),
      `src/node/estudio.ts` (`etapa`, `reabreDesde`). (RF-8, RF-11, RF-12)
      Hecho cuando: el nodo «encargo» del grafo registra el progreso por estación visible en GetTask (tarea `37386175…`)
      y la corrida `0a98163a` sacó de la caché 45 de 46 llamadas (goal, «Estado al 2026-11-20»).
- [x] **TAR-4 · Expediente de hechos.** → `src/hechos.ts`, `src/cifras.ts`, `src/node/fuentes.ts`,
      `src/node/estaciones.ts` (`investiga`, `tramosDeLectura`, `unoPorDominio`, `corrobora`, `extraeHechos`). (RF-13..RF-20)
      Hecho cuando: los sabotajes de `pruebas/hechos.ts`, `pruebas/node.ts` y `pruebas/guion.ts` (hecho sin fuente,
      fragmento no literal, lo sensible con dos fuentes, expediente reusado, porcentaje que no cuadra) están en verde, y el
      expediente real tuvo
      73 hechos verificados de 8 fuentes, con el verificador en 0 (tarea `28c25f60…`).
- [x] **TAR-5 · Guion con crítico fresco.** → `src/node/ciclo-guion.ts`, `src/node/estaciones.ts`, `src/tensiones.ts`,
      prompts `guion-esqueleto.md`, `guion-capitulo.md`, `guion-correccion.md` y `critica.md` (commits `b825b1d6` a
      `a21d3c54`). Rondas, memoria, tensiones, reserva, caché del proveedor, poda y corrección por frase. (RF-21..RF-30)
      Hecho cuando: los 31 casos de `pruebas/guion.ts` están en verde y la corrida `9fed2702` sacó el guion de cero en
      rango a la primera (46 hechos, 1207 palabras).
- [x] **TAR-6 · Reglas de estilo sembradas y fijadas.** → `scripts/documental/estilo.ts` (`VERSION_DEL_ESTILO`
      0.4.0) sobre `tools/conocimiento` 0.4.0. (RF-26)
      Hecho cuando: el caso «el revisor de estilo lee `mx-guion-documental` del conocimiento fijado» de `prueba:a2a`
      está en verde (2026-12-25) y la firma de conocimiento de la 0.4.0 consta en el CDC del 2026-11-21.
- [x] **TAR-7 · Persona al final.** → `ciclo-guion.ts` (`conPersona`, `personaEnCarpeta`), el ejecutor de la superficie
      (`continua`), `scripts/documental/edita-guion.ts` (commit `70726fd3`). (RF-31..RF-36)
      Hecho cuando: el caso «el guion que espera ediciones lo edita solo una PERSONA, y solo lo pendiente» de
      `prueba:a2a` y los sabotajes de la persona de `pruebas/guion.ts` están en verde.
- [x] **TAR-8 · Voz local verificada.** → `src/node/voz.ts` (`grabaGuion`, `comparaNarracion`) sobre la voz de
      `tools/plano-video`. (RF-37, RF-38)
      Hecho cuando: «la narración tolera nombres extranjeros, nunca una cifra distinta» está en verde y el borrador
      grabó 92 frases verificadas con 1 regrabada (nodo «voz» del grafo).
- [x] **TAR-9 · Escaleta, saneador y catálogo de planos.** → `src/escaleta.ts`, `src/escaleta-sin-modelo.ts`,
      `tools/documental/motor/`. (RF-40..RF-42)
      Hecho cuando: los sabotajes «cifra en pantalla sin respaldo y cita no literal» e «imagen que nombra a una entidad o
      pide un logo o un rostro» de `pruebas/composicion.ts` están en verde.
- [x] **TAR-10 · Sonido, montaje, render y máster.** → `src/composicion.ts`, `src/node/sonido.ts`, `render.ts`,
      `master.ts`, `qa.ts`. (RF-46, RF-48..RF-51)
      Hecho cuando: «la composición cubre todo el tiempo… y cada corte tiene su golpe» está en verde, y el borrador
      técnico midió 1920×1080, 30 fps, H.264 + AAC 48 kHz, 8,48 min, −14,1 LUFS, pico −1,8 dBTP, destellos 0,5/s y
      sincronía 3,86–4,29× (README de la herramienta y grafo).
- [x] **TAR-11 · Paquete y reglas del Supervisor en código.** → `src/paquete.ts`, `src/supervisor.ts`,
      `src/node/entrega.ts`, `src/node/huella-paquete.ts`. (RF-53..RF-55, RF-57)
      Hecho cuando: «el paquete: capítulos con tiempos reales, todas las fuentes y la declaración de IA» y «asset sin
      licencia o sin huella» están en verde, y el borrador generó título, descripción, capítulos, SRT, miniatura y short.
- [x] **TAR-12 · Aprobación humana por huella.** → `src/gobierno.ts` (`decide`), `almacen.ts` (`aprueba`),
      `src/app/api/documental/aprobacion/route.ts`. (RF-58..RF-61)
      Hecho cuando: «una credencial de agente o de servicio no aprueba; la huella exacta sí importa» está en verde y el
      lazo l13 del grafo registra el 403 de la ruta a un agente.
- [x] **TAR-13 · Tope de gasto y contabilidad.** → `src/gobierno.ts` (`exigeMargen`), `src/node/llm.ts`, el
      registrador del trabajador. (RF-63..RF-65)
      Hecho cuando: los sabotajes «tope de gasto: la llamada que lo pasaría no se hace» y «el cliente de modelos no llama
      si el tope no alcanza» están en verde.
- [x] **TAR-14 · Gobernanza firmada.** → C3 y AISIA en `docs/goals/documental-a2a-propuestas/`; CDC del 2026-11-20 y
      del 2026-11-21 en `.claude/gobernanza/BITACORA-CDC.md`.
      Hecho cuando: las cuatro piezas llevan «aprobación humana ☑» y la firma del laboratorio con su fecha.

## Abiertas

- [ ] **TAR-15 · Imágenes con modelo en una corrida real.** Implementadas y probadas en unidad, nunca estrenadas
      (nodo «imagenes» en gris). (RF-43, RF-44)
      Hecho cuando: una producción tiene imágenes generadas con su revisión visual registrada y la regla R08 en verde.
- [ ] **TAR-16 · Escaleta con modelo en una corrida real.** El borrador usó la escaleta sin modelo. (RF-40)
      Hecho cuando: una producción tiene una escaleta hecha por capítulo con modelo y el verificador de pantalla en 0.
- [ ] **TAR-17 · Supervisor con modelo en una corrida real.** Hasta hoy solo corrieron sus reglas en código (12–13 de
      14 en el borrador). (RF-56)
      Hecho cuando: un `veredicto.json` lleva los hallazgos del modelo y 0 bloqueantes.
- [ ] **TAR-18 · El primer documental entregable.** Es la definición de hecho del goal. (Criterios de finalización)
      Hecho cuando: un encargo por A2A pasa de `submitted` a `completed` con la aprobación de una persona sobre la huella
      del paquete, y su gasto, con los `null` declarados, es de 5 USD o menos.
- [ ] **TAR-19 · Saber qué fue de la corrida `77404c5f`.** Quedó en `input-required` con 3 frases el 2026-11-21.
      Hecho cuando: el laboratorio dice si se reanuda o se cierra, y esta spec lo registra.
- [ ] **TAR-20 · Ritmo de narración dentro de la rúbrica.** El borrador dio 136 palabras por minuto, por debajo de 140.
      (RF-52)
      Hecho cuando: el laboratorio decide si se ajusta el piso del guion, el ritmo de la voz o la rúbrica, y la regla R13
      queda en verde sobre un máster real.
- [ ] **TAR-21 · Aviso al 80 % del tope, visible.** Hoy se calcula y nadie lo muestra.
      Hecho cuando: una prueba demuestra que el aviso aparece en la tarea o en la bitácora de la producción al cruzar el
      80 %.
- [ ] **TAR-22 · Render con tiempo máximo y límite de encargos simultáneos** (C3, R2), y caducidad de la espera (C3, R3).
      Hecho cuando: el laboratorio decide si se exigen y, si se exigen, una prueba de cada uno está en rojo sin él y en
      verde con él.
- [ ] **TAR-23 · Crítico y Supervisor fuera del alcance del abaratamiento.** Hecho cuando: el laboratorio decide si
      `critica-de-guion` y `supervision-de-documental` entran a `no_se_abaratan`, con su CDC si entran.
- [ ] **TAR-24 · El pin del conocimiento.** La decisión del 2026-11-29 (0.5.0) vive en la rama `conocimiento/version-2027`
      sin merge. Hecho cuando: `VERSION_DEL_ESTILO` y el paquete coinciden con lo que el laboratorio decida, y el caso del
      revisor de `prueba:a2a` está en verde.
- [ ] **TAR-25 · Documentos del goal al día.** El lazo l04 («≤ 3 rondas»), el nodo `guion` del grafo, la ruta
      `.claude/estante/god-animation/` del goal y la versión del SDK en `src/features/documental/README.md`.
      Hecho cuando: los cuatro dicen lo mismo que el código, o el laboratorio decide que manda esta spec.
- [ ] **TAR-26 · El goal declara su spec.** `node scripts/verifica-specs.mjs` marca `docs/goals/documental-a2a.md` sin
      la línea «> **Spec**:» en la cabecera.
      Hecho cuando: esa línea apunta a `.claude/specs/032-estudio-documental-a2a/` y el verificador la da en verde.
- [ ] **TAR-27 · Marca y voz.** La marca «Expediente» sigue por confirmar, y cambiar de voz exige tocar el trabajador.
      Hecho cuando: el laboratorio confirma la marca y decide si la voz tiene que cambiarse por configuración.
