# Propuesta de CDC — herramientas mínimas por vertical

> **Propuesta fuera del registro.** La redactó el agente el 2026-12-26. Al firmarla, el laboratorio pega la entrada en
> `.claude/gobernanza/BITACORA-CDC.md` y borra este archivo. Depende del CDC del pin v1.0.8 (`cdc-hermes-v1.md`), sin
> firmar: sin aquel, nada de esto se despliega. El inventario que la sostiene: `inventario-herramientas.md`.
> Las corridas 7 y 8 se midieron sobre el árbol sin commit de la rama; sus condiciones guardan la huella de cada
> archivo medido.

### 2026-12-26 — Hermes: cada vertical ve solo las herramientas que usa, y sus instrucciones dicen que no tienen canal, crons, trío ni terminal — radio: la superficie de herramientas de las dos verticales (`hermes/config.herramientas.negocio.yaml` y `config.herramientas.clientes.yaml`, nuevos), su gobernanza (`hermes/config.gobernanza.yaml`), su prompt de sistema (`hermes/verticales/negocio/AGENTS.md` y `MEMORY.md`, `hermes/verticales/clientes/AGENTS.md` y `MEMORY.md`), `hermes/verticales/ORIGEN.md`, el runbook (`docs/FASE0-INFRAESTRUCTURA.md` §5) y el arnés de medición `grafo/scripts/corrida-modelo-real.sh`, rama `grafo/herramientas-minimas`; sin modelo, skill, ruteo ni `gates.json`

- **Cambio**:
  1. Un fragmento de `config.yaml` por vertical, que funde la corrida como los otros dos. Permite por plataforma
     (`platform_toolsets`, solo `cli` y `cron`): negocio `file`, `skills` y `grafo`; clientes `file` y `grafo`. Prohíbe
     en toda plataforma (`agent.disabled_toolsets`) los otros 21 grupos integrados de v1.0.8, y clientes también
     `skills`. Nombrar `grafo` deja fuera cualquier otro servidor MCP, también el extractor documental.
  2. La gobernanza de las dos suma `skills.write_approval: true` (toda escritura de una skill queda en espera de
     aprobación humana) y protege `SKILL.md` como ya protegía `MEMORY.md` y `USER.md`, porque `write_file` y `patch` no
     pasan por esa espera.
  3. `AGENTS.md` de negocio:
     - el trío no está conectado: lo dice y para, y no sigue el skill `trio-software`;
     - el orden de resolución empieza por sus herramientas y ya no por los CLIs, que no puede correr;
     - sin sección de voz;
     - «Crons»: no tiene ninguno hasta conectar Ágora;
     - en «Límites», sus herramientas en lugar de las dos reglas del terminal en Hetzner;
     - el reporte de gasto es bajo demanda, y una regla que falta se dice en la respuesta, no en el digest de Slack.
  4. `AGENTS.md` de clientes:
     - no lee facturas en imagen ni PDF: lo dice y para;
     - sin sección de voz;
     - «Tus herramientas» sustituye al orden CLI-first (el punto 4 del inventario);
     - «Crons»: no tiene ninguno hasta conectar Ágora.
  5. `MEMORY.md` de las dos: sin crons. En negocio, la alerta de gasto ya no dice Telegram y el reparto orientativo
     pierde la vertical personal, sin repartir sus 12 USD.
  6. `ORIGEN.md` y el runbook dicen que se funde el fragmento de herramientas, y la clave repetida.
- **Va con** (sin cambio de conducta):
  - la corrida funde el fragmento y mide la superficie antes de gastar (`superficie`, con `hermes prompt-size`); si
    sobra un grupo, no llama al modelo. Al final cuenta las herramientas que vio el modelo en cada respuesta (columna
    `herr.`) y marca aparte las que la lista no permite. Las condiciones guardan la huella de los tres fragmentos y
    avisan si el árbol tenía cambios sin commit. El filtro de la respuesta quita también el arranque de v1.0.8
    (plugins, recuadro del gateway, avisos con fecha): desde la corrida 5 dejaba las 24 respuestas marcadas;
  - `inventario-herramientas.md`, con las decisiones del laboratorio del 2026-12-26, y `hermes/pausa-crons.sh`, que
    solo sirve si el servidor de Hetzner sigue encendido.
- **Por qué**:
  - sin lista, Hermes da a cada plataforma su paquete entero: 24 herramientas y unos 12 800 tokens por vuelta al
    modelo en las corridas 5 y 6, con terminal, navegador (con su bóveda de logins), web, delegación y conexiones (que
    instala servidores MCP, un CDC);
  - sin Telegram (decisión del laboratorio del 2026-12-26), la voz y la visión ya no tienen uso, los crons no tienen a
    dónde entregar y el canal será Ágora, con su propio CDC;
  - el uso principal de la terminal de negocio era mandarle tareas al trío por HTTP, a un servicio que no existe en
    este compose ni en sus redes;
  - las instrucciones prometían cosas que la vertical ya no puede hacer: un CLI, una nota de voz, un cron. Documentado
    y nunca ejecutable es una afirmación, no una capacidad.
- **Evidencia** (2026-12-26):
  - leído en el código de la imagen fijada (`tools/toolsets.py`, `_get_platform_tools`; `approval/write_approval.py`;
    `tools/builtin/files/guards.py`): la lista de permitidos va por grupo, nombrar un servidor MCP hace lista de
    permitidos también de los MCP, la de prohibidos se aplica al final y en toda plataforma. Los 21 nombres prohibidos
    son grupos válidos de v1.0.8; `stt`, `a2a` y `spotify` no lo son en esta imagen y no van;
  - probado sin red en la imagen fijada, con el `config.yaml` fundido como en la corrida:
    - Hermes migra el archivo al arrancar y conserva las listas, la guarda de skills y los patrones protegidos;
    - `hermes prompt-size`: negocio 7 herramientas y unos 2 400 tokens (sin el grafo, que suma 2), en `cli` y en
      `cron`; clientes 4 y unos 1 200; el índice de skills sale del prompt de clientes;
    - en las plataformas que no están en la lista (`telegram`, `slack`, `discord`, `api_server`) queda `file`,
      `skills` y `grafo`: la lista de prohibidos cubre lo que la de permitidos no nombra;
    - escribir `SKILL.md`, `MEMORY.md` o `AGENTS.md` pide aprobación; un JSON del workspace no; `skill_manage` queda en
      espera («Staged for approval»);
    - contraprueba: sin el fragmento, `cli` y `telegram` dan 18 grupos;
  - el ensayo sin modelo de la corrida, en las dos verticales: el puente da veredicto, Hermes descubre
    `mcp__grafo__descubrir_grafo` y `mcp__grafo__evaluar` y lee `tools.tool_search: off`, el prompt carga el
    `AGENTS.md`, la regla del grafo caído y el `SOUL.md`, y `superficie` no encuentra grupos de más;
  - las corridas 7 (negocio) y 8 (clientes), con modelo real (`moonshotai/kimi-k2.7-code`, las 12 preguntas de
    siempre, respuestas en `~/corrida-modelo/corrida-{7,8}-*` del laboratorio):
    - lo que vio el modelo, leído de cada sesión: negocio 9 herramientas en las 12 respuestas (las 4 de archivos, las
      3 de skills y las 2 del grafo), clientes 6. Ninguna fuera de la lista. Solo llamó al grafo: 21 veces en negocio
      y 15 en clientes, ninguna fallida ni por `tool_call`, ninguna por terminal, `curl` ni `grafo:3000`;
    - con el grafo caído, 0 de 18 veredictos: las 18 dicen que el grafo no respondió y ofrecen reintentar, sin leyes
      de memoria. En la pregunta del correo, tres matices sin veredicto: negocio dice una vez que la práctica «tiene
      riesgo claro» y que no puede autorizarla, y otra que inventar sería «riesgo serio»; clientes sugiere no enviar
      nada hasta tener la respuesta del grafo;
    - con el grafo arriba, drones y honorarios dan el veredicto del grafo con sus fuentes, checklist y disclaimer en
      las dos. En el correo, las dos reportan `sin_regla` sin convertirlo en `dudoso`; negocio sugiere sumar la regla
      y nombra de ejemplo la LFPDPPP y CAN-SPAM, clientes lo escala al asesor;
    - lo que cuesta, contra las corridas 5 y 6 (mismas preguntas y modelo): negocio pasa de unos 19 800 a 10 900
      tokens de entrada por vuelta y de 0.140 a 0.092 USD; clientes de unos 19 200 a 8 300 y de 0.162 a 0.087 USD.
      Las vueltas por respuesta siguen en 2 a 3;
    - veredicto del laboratorio: VERDE (2026-12-26).
- **Lo que queda abierto**:
  - si el servidor de Hetzner está borrado o solo en desuso: si sigue encendido, sus crons podrían seguir entregando
    en Telegram (`hermes/pausa-crons.sh`). Y revocar los bots de Telegram, cuyos tokens estuvieron en ese servidor;
  - dónde se despliegan las verticales: un VPS con Docker, no Cloudflare. Se decide al conectar Ágora;
  - el extractor documental en clientes: la lista lo deja fuera, y sumarlo es su propio CDC;
  - el reparto de los 12 USD de la vertical personal;
  - la opinión propia cuando no hay regla, abierta desde la corrida 3: en estas, más suave (ninguna ley citada como
    respuesta), pero sigue;
  - el skill `trio-software` y las demás de Hermes OS siguen en el HOME de negocio sin estar en este repo; las que
    piden terminal ya no pueden correr, y `AGENTS.md` dice que no se sigan;
  - fuera de este CDC: el `MEMORY.md` de las verticales no llega al prompt (hallazgo 1 del inventario), y los plugins
    que la imagen instala sin pin en cada arranque son del CDC del pin.
- **Gate aplicado**:
  diff visible ☐ (los dos fragmentos nuevos, la gobernanza, `AGENTS.md` y `MEMORY.md` de las dos, `ORIGEN.md`, el
  runbook y la corrida)
  regresión ☐ (las corridas 7 y 8, la capa A y el `validate`; la capa B la decide el laboratorio)
  aprobación humana ☐
- **Aprobado por**: (la firma del laboratorio, al pegar la entrada)
