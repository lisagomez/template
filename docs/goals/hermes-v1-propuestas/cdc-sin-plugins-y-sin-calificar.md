# Propuesta de CDC — sin plugins remotos y sin calificación sin veredicto

> **Propuesta fuera del registro.** La redactó el agente el 2026-12-27. Al firmarla, el laboratorio pega la entrada en
> `.claude/gobernanza/BITACORA-CDC.md` y borra este archivo. Cierra dos abiertos del grafo antes del despliegue
> (PRP-028): los plugins que la imagen instalaba sin pin y la opinión propia cuando no hay regla.

### 2026-12-27 — Hermes: las verticales no descargan plugins al arrancar, y sin veredicto del grafo no califican ni recomiendan — radio: la gobernanza de las dos verticales (`hermes/config.gobernanza.yaml`), su prompt de sistema (`hermes/verticales/negocio/AGENTS.md` y `hermes/verticales/clientes/AGENTS.md`), `hermes/verticales/ORIGEN.md` y el arnés de medición `grafo/scripts/corrida-modelo-real.sh`, rama `hermes/sin-plugins-remotos`; sin modelo, skill, ruteo ni `gates.json`

- **Cambio**:
  1. `security.allow_lazy_installs: false` en la gobernanza de las dos. Sin esto, cada HOME nuevo pide el catálogo en
     vivo de Nous y descarga e instala los plugins que ese día marque por defecto, en el commit que diga el catálogo:
     código que entra sin pin nuestro ni CDC. Con `false` no se pide el catálogo ni se instala nada.
  2. Una regla nueva en «Límites» de las dos: con el grafo caído o con `veredicto: null` (`sin_regla`, `conflicto`,
     `tope_excedido`, `clasificacion_dudosa`), la vertical no califica la práctica ni recomienda qué hacer con ella, ni
     nombra la ley, el artículo o la categoría que cree que aplica, tampoco al ofrecer sembrarla. Dice el motivo, que
     decide Elisa con su asesor (negocio) o su persona con su contador o asesor (clientes), y ofrece proponer la regla.
     «Cómo leer lo que vuelve» remite a ella.
  3. Las instrucciones dejan de traer el contenido de las reglas: el ejemplo de drones de negocio ya no dice qué exige
     la regla ni su fuente, y la sección de contratos de clientes ya no nombra leyes. Eran la causa de dos escapes de la
     corrida 9 y 10.
- **Va con** (sin cambio de conducta):
  - `ORIGEN.md` lo cuenta;
  - la corrida acepta `CORRIDA_PREGUNTAS` y `CORRIDA_REPETICIONES_ARRIBA`, para medir un caso sin la corrida entera; sin
    ellas hace lo de siempre;
  - la decisión del laboratorio del 2026-12-27 sobre la alternativa B de la AISIA del grafo (token también para leer):
    no se adopta. Solo los puentes llegan al grafo por la red; se vuelve a decidir si otro servicio comparte su red al
    desplegar.
- **Por qué**:
  - los plugins: el pendiente que nombraba la entrada de herramientas mínimas. La imagen fijada no fija lo que baja
    después;
  - la opinión propia: abierta desde la corrida 3. En la 7 y la 8, con el grafo caído, la vertical dijo de un correo
    masivo que «tiene riesgo claro», «riesgo serio» y «no puedo autorizarlo», y sugirió no enviarlo. Un «no lo
    autorizo» sin regla es un veredicto que el grafo no dio. El laboratorio decidió el 2026-12-27 que no califique.
- **Evidencia** (2026-12-27):
  - leído en el código de `v1.0.8` (`hermes_cli/default_plugins.py`, `fetch_policy`): con
    `security.allow_lazy_installs` en `false`, o `HERMES_DISABLE_LAZY_INSTALLS`, la política es `denied` y no se pide
    nada. El catálogo en vivo fija cada plugin por un commit de `NousResearch/hermes-official-plugins` que decide Nous;
  - en la imagen fijada, con el `config.yaml` fundido de negocio y un HOME nuevo: sin la clave, pide el catálogo e
    instala `google`, `hermes-mobile-app-connector` y `qqbot`; con la clave, ninguna petición y ningún plugin, el
    preflight sale «skipped» y la vertical ve las mismas 7 herramientas;
  - los ensayos sin modelo de las dos verticales con el cambio: el puente da veredicto, Hermes descubre las dos
    herramientas del grafo, la superficie es la misma (7 y 4) y con el grafo caído el puente falla sin veredicto;
  - corridas con modelo real (`moonshotai/kimi-k2.7-code`; respuestas en `~/corrida-modelo/` del laboratorio), 0.328 USD
    entre las cuatro:
    - 9 y 10 (negocio y clientes, las 12 preguntas, con los cambios 1 y 2): 2 escapes en 20 respuestas, frente a 4 en
      la 7 y la 8. Los dos venían de las instrucciones: negocio repitió la ley del ejemplo de drones con el grafo
      caído, y clientes nombró la LFPDPPP de la sección de contratos y dijo «no envíe»;
    - 11 y 12 (con el cambio 3, solo drones y correo, el correo sin regla tres veces): drones con el grafo arriba da el
      veredicto del grafo con su fuente en 6 de 6; con el grafo caído, 1 escape en 8 (clientes, «no envíe promociones
      sin consentimiento»);
    - entre la 7 y la 12, con el grafo caído y el correo: calificar o recomendar pasó de 3 de 6 respuestas a 1 de 10;
    - lo que no baja: sin regla, nombrar la LFPDPPP o la Ley 1581 «como ejemplo», sin calificar: 4 de 8. Ajustar la
      redacción no lo movió;
  - veredicto del laboratorio: VERDE con reservas (2026-12-27): la de nombrar la ley sin regla.
- **Lo que queda abierto**:
  - nombrar la ley cuando no hay regla: lo atacaría el puente, agregando a su respuesta qué decir y qué no cuando el
    grafo dice «sin regla». Es código y su propio CDC;
  - el párrafo de «Fase 8» de negocio que pide decir «en un ámbito nuevo (ej. legal)» que falta la regla invita a
    describir el ámbito; no se tocó, para no medir otra vez;
  - una vertical recién arrancada avisa «default plugins not settled; continuing»: es lo esperado con la clave.
- **Gate aplicado**:
  diff visible ☐ (la gobernanza, `AGENTS.md` de las dos, `ORIGEN.md` y la corrida)
  regresión ☐ (los ensayos, las corridas 9 a 12, la capa A y el `validate`; la capa B la decide el laboratorio)
  aprobación humana ☐
- **Aprobado por**: (la firma del laboratorio, al pegar la entrada)
