# Herramientas mínimas por vertical: el inventario

> **Primer paso del CDC acordado el 2026-12-24**: qué herramientas ve hoy cada vertical de Hermes, cuáles usa de
> verdad y cómo se recortan en v1.0.8. Todavía no cambia nada: propone y deja al laboratorio las decisiones de la
> última sección. Medido el 2026-12-26 con la imagen fijada (`hermes-agent:v1.0.8@sha256:9e2becbb…`), las corridas 5 y
> 6 y `hermes prompt-size`, que arma el agente y mide sin llamar al modelo.
>
> Las cifras de tokens son bytes ÷ 4 del esquema de cada herramienta, el mismo método de las corridas. Las da por
> buenas la corrida con modelo real, no este documento.

## Lo que ve hoy cada vertical

Las dos ven lo mismo: **24 herramientas, unos 12 800 tokens por vuelta al modelo** (corridas 5 y 6, todas las
respuestas). Ninguna config de las verticales dice qué herramientas lleva cada plataforma (`platform_toolsets`), así
que Hermes les da su paquete entero, `hermes-<plataforma>`. `hermes prompt-size` da el mismo conjunto en `telegram`,
`slack`, `cron` y `cli`, y además `clarify`, que no sale en la corrida porque `chat -q` no tiene a nadie que conteste.

| Grupo (`toolset`) | Herramientas | Tokens |
|---|---|---|
| `cronjob` | `cronjob_manage` | 2 184 |
| `file` | `read_file`, `write_file`, `patch`, `search_files` | 1 220 |
| `skills` | `skill_manage`, `skill_view`, `skills_list` | 1 164 |
| `terminal` | `terminal`, `process_manage` | 1 076 |
| `session_search` | `session_search` | 1 075 |
| `connections` | `manage_connections` | 920 |
| `browser` | `browser_exec`, `browser_vault` | 1 210 |
| `delegation` | `delegate_task` | 792 |
| `code_execution` | `execute_code` | 734 |
| `memory` | `memory` | 645 |
| `web` | `web_search`, `web_extract` | 467 |
| `clarify` | `clarify` (solo en el gateway) | 436 |
| `tts` | `text_to_speech` | 387 |
| `grafo` (MCP) | `mcp__grafo__evaluar`, `mcp__grafo__descubrir_grafo` | 381 |
| `todo` | `todo_list` | 333 |
| `vision` | `vision_analyze` | 210 |

## Lo que usa cada vertical

La evidencia son sus instrucciones (`hermes/verticales/<vertical>/`) y, en negocio, las skills de Hermes OS en
`e122f54` (`businessos/negocio/skills/`). Clientes no tiene skills propias.

| Grupo | Negocio | Clientes | Evidencia |
|---|---|---|---|
| `grafo` | sí | sí | «Deducibilidad fiscal» de las dos: se consulta solo con estas herramientas |
| `file` | sí | sí | negocio lee los snapshots (`presupuesto.json`, `vigencias.json`, `cli-audit.json`, `tareas.json`) y escribe en `cobros_pending/`; clientes lee `proyectos.json`, `cobros_links/`, `contratos_validados/` y escribe en `facturas_pending/`, `cobros_pending/` y `contratos_pending/` |
| `tts` | sí | sí | «Voz» de las dos: el digest de negocio y los avisos cortos de clientes a su persona |
| `vision` | no | sí | clientes recibe facturas en imagen o PDF por Telegram |
| `skills` | sí | no | negocio carga `budget-report`, `cli-audit`, `trio-software`, `procesos` y las de adquisición |
| `terminal` | a decidir | no | ver la decisión 1 |
| `cronjob` | no en el chat | no en el chat | los tres crons ya existen y corren sin la herramienta; ver la decisión 2 |
| `clarify` | opcional | opcional | ninguna instrucción la pide; el modelo puede preguntar en texto |
| `delegation` | no | no | negocio la prohíbe: «Delegar a un modelo por tu cuenta» está en sus prohibiciones |
| `connections` | no | no | conecta cuentas e instala servidores MCP, y un MCP nuevo es un CDC (C1) |
| `memory` | no | no | `MEMORY.md` cambia solo por CDC y la gobernanza ya lo protege; además, ver el hallazgo 1 |
| `browser` | no | no | ninguna instrucción lo pide; `browser_vault` rellena logins, 2FA y tarjetas guardadas |
| `code_execution` | no | no | ninguna instrucción lo pide |
| `web` | no | no | ninguna lo pide, y la regla del grafo caído prohíbe buscar el veredicto por otra vía |
| `session_search` | no | no | ninguna instrucción lo pide |
| `todo` | no | no | ninguna instrucción lo pide |

Pesa la superficie además del costo. Negocio contesta en un grupo de Telegram de cuatro personas (`group_allowed_chats`
en `telegram-config-fragment.yaml` de Hermes OS): cualquiera del grupo puede pedirle que use cualquiera de sus 24
herramientas.

## Cómo se recorta en v1.0.8

Lo verifiqué en el código de la imagen fijada:

- **`platform_toolsets.<plataforma>`** es la lista de lo permitido en cada plataforma (`tools/toolsets.py`,
  `_get_platform_tools`). Va por grupo, no por herramienta: `file` trae siempre sus cuatro, `skills` sus tres y
  `terminal` sus dos. No hay forma de quitar solo `skill_manage` o solo `patch`.
- **Nombrar `grafo` en la lista** hace de los servidores MCP otra lista de permitidos: entra el grafo y ningún otro
  servidor, tampoco uno que traiga un plugin (`_merge_mcp_servers`).
- **`agent.disabled_toolsets`** es la lista de prohibidos y se aplica al final. También manda sobre la lista propia de
  cada cron (`cron/scheduler.py`, `_resolve_cron_disabled_toolsets`). Es la red para lo que la lista de permitidos no
  alcanza: una plataforma que no está listada y los grupos que registra un plugin, que entran aunque la lista no los
  nombre (`_enabled_plugin_toolsets`). Esto último toca al CDC del pin, porque la imagen instala plugins sin pin en cada
  arranque.
- **Los crons** usan la lista de la plataforma `cron`, salvo que el cron traiga la suya. Por omisión, un cron nunca
  recibe `cronjob` ni `clarify`.
- **El índice de skills** solo entra al prompt si hay alguna herramienta de skills (`agent/system_prompt.py`,
  `_skills_prompt`). Sin el grupo `skills`, clientes deja de cargar también las 44 skills de Hermes.
- **`skill_manage` tiene su guarda**: con `skills.write_approval: true`, toda escritura de una skill queda en espera
  de aprobación humana y no se aplica. `write_file` y `patch` no pasan por esa guarda (lo dice el propio
  `approval/write_approval.py`, #60440). Lo cierra sumar `SKILL.md` a `security.protected_instruction_extra_patterns`,
  que ya pide aprobación para `MEMORY.md` y `USER.md`.

## Lo que decidió el laboratorio el 2026-12-26

- **Telegram sale de las verticales.** El canal será Ágora (spec 030): «toda la comunicación del negocio, entre el
  equipo y los agentes internos o externos, se genera y se guarda en el buzón de Ágora». Conectarlas a Ágora es su
  propio CDC, con C3 y C4: hoy la Puerta A2A de Ágora solo atiende en laboratorio y desde la misma máquina, y
  encender un modelo real en Ágora está fuera de su alcance.
- **Quedan solo negocio y clientes.** El Hermes personal del laboratorio se paró y se desactivó el mismo día (no es
  del repo); las menciones a la vertical `personal` en las instrucciones salen en este CDC.
- **Negocio pierde la terminal.** Su uso principal, mandar tareas al trío por HTTP, apunta a un servicio que aquí no
  existe, así que quitarla no pierde nada hoy. Su `AGENTS.md` cambia en este CDC: sin ejecutor desplegado, lo dice y
  para.
- **Queda pendiente terminar de construir el trío.** `tools/trio` está construido en laboratorio con el departamento
  de landings. Falta el de software, porque darle al Ejecutor un motor con shell es un CDC aparte. Faltan también
  desplegarlo (gate humano, con C3 y C4), decidir qué pasa con el trío de Hermes OS (hoy hay dos) y aprobar la spec
  031. Cuando se despliegue, negocio le hablará por un puente MCP como el del grafo, con un token que solo abre
  `pide`, `responde` y `traza`: aprobar y decidir exigen token de persona.
- **Los crons no corren hasta conectar Ágora.** Los tres entregaban en Telegram. Vivían en el servidor de Hetzner,
  que el laboratorio ya no usa: el 2026-12-26 no respondía ni a SSH, ni a ping, ni en 80/443. Al desplegar las
  verticales no se crean hasta conectar Ágora. Si ese servidor sigue encendido, `hermes/pausa-crons.sh` los pausa (por
  omisión solo lista; `--aplica` pausa y anota qué pausó; `--reanuda` reanuda solo eso), probado el 2026-12-26 con las
  imágenes v2026.6.19 y v1.0.8; falta que el laboratorio confirme si está borrado. Las secciones «Crons» de
  `AGENTS.md` y `MEMORY.md` cambian en este CDC: hoy dicen que existen y corren.
- **Hermes y el grafo no se alojan en Cloudflare.** Cloudflare Containers no guarda el disco (un contenedor dormido
  despierta con el de la imagen), se duerme sin tráfico (y con él el reloj de los crons), no tiene redes entre
  contenedores (el aislamiento de la opción A de la AISIA del grafo se apoya en ellas) y el grafo necesita su Postgres
  con disco. Lo recomendado es un VPS con Docker y el `docker-compose.yml` de este repo, de proveedor libre, con
  Cloudflare delante solo como puerta (túnel o Access). Dónde se despliega se decide al conectar Ágora; hasta entonces
  las corridas son en la máquina del laboratorio.

Mientras Ágora no esté conectada, nadie conversa con las verticales y sus crons no corren: solo consultan el grafo
cuando alguien las corre desde `cli`. Eso deja solo dos plataformas y saca la voz (salía como nota de voz de
Telegram) y `vision` (las facturas llegaban por Telegram).

## La propuesta

| | Negocio | Clientes |
|---|---|---|
| Permitidos | `file`, `skills`, `grafo` | `file`, `grafo` (y `extractor` si su HOME de producción lo trae: con la lista, un MCP que no se nombra no entra) |
| Plataformas | `cli`, `cron` | `cli`, `cron` |
| Prohibidos | `browser`, `connections`, `code_execution`, `delegation`, `memory`, `session_search`, `todo`, `web`, `image_gen`, `computer_use`, `cronjob`, `clarify`, `terminal`, `tts`, `vision`, `kanban`, `video`, `video_gen`, `x_search`, `discord`, `discord_admin` | los mismos, más `skills` |
| Guardas | `skills.write_approval: true` y `SKILL.md` protegido | `SKILL.md` protegido |

`cli` va en la lista porque es la plataforma de la corrida y la del operador cuando entra al contenedor: la medición
tiene que ver lo mismo que producción. La lista de prohibidos cubre cualquier plataforma que no esté listada, también
la de un plugin que se instale al arrancar.

## Cuánto pesa

Medido sin red con `hermes prompt-size` sobre un HOME armado como en la corrida, en Telegram. Sin red no aparecen el
grafo (no hay puente), ni `vision_analyze` ni `cronjob_manage` (dependen del proveedor): sus pesos se suman de las
corridas 5 y 6. La fila de hoy toma las herramientas de las corridas y el prompt de la misma medida sin red.

| | Herramientas | Tokens de herramientas | Prompt de sistema |
|---|---|---|---|
| Hoy, las dos | 24 | 12 807 | negocio 8 455 · clientes 7 668 |
| Negocio sin `terminal` | 10 | 3 157 | 7 979 |
| Negocio con `terminal` | 12 | 4 215 | 8 089 |
| Clientes | 8 | 2 201 | 6 095 |

Por vuelta al modelo, negocio ahorraría unos 10 100 tokens sin `terminal` y unos 8 950 con ella. Clientes ahorraría
unos 12 200: a lo de las herramientas se suma el índice de skills, que sale del prompt. El 24/12 estimé de 6 a 8 mil; la
medida sin red da más. La corrida dirá cuánto queda con la caché de prompt y con el modelo real.

Esta tabla es de antes de sacar Telegram. Sin la voz ni `vision`, negocio queda en 9 herramientas (unos 2 800 tokens) y
clientes en 6 (unos 1 600). Es la cuenta de restar sus pesos; se vuelve a medir con la lista final.

**Medido con el modelo el 2026-12-26** (corridas 7 y 8, con la lista final): el modelo vio 9 herramientas en negocio y
6 en clientes, en las 12 respuestas de cada una. La entrada por vuelta bajó de unos 19 800 a 10 900 tokens en negocio y
de unos 19 200 a 8 300 en clientes, y el costo de la corrida de 0.140 a 0.092 USD y de 0.162 a 0.087. El detalle, en
su entrada de `.claude/gobernanza/BITACORA-CDC.md` (la del 2026-12-26, firmada el 2026-12-27).

## Lo que decide el laboratorio

> Planteado el 2026-12-26, antes de sacar Telegram. El punto 1 lo decidió el laboratorio ese día (arriba); el 2 y el
> 3 dejan de aplicar sin plataformas de chat, y los crons se pausan. Sigue abierto el 4.

1. **`terminal` en negocio.** Hay tres usos escritos. `trio-software` manda la tarea por HTTP a
   `http://ejecutor-a2a:4100/`, que no existe en el compose de este repo ni en las redes de la vertical (`grafo-negocio`
   y `web`). La skill `procesos` corre `scripts/genera_presupuesto.py`. `cli-audit` lee un JSON con `cat` o con
   `read_file`, y `read_file` basta. Mi recomendación es quitarla: es la puerta a ejecutar comandos desde un grupo de
   Telegram, y su uso más fuerte apunta a un servicio que aquí no está. Si se quita, `AGENTS.md` de negocio cambia en
   «Límites», en el orden CLI-first y en el trío: es el mismo CDC.
2. **`cronjob_manage` fuera del chat.** Es la herramienta más pesada (2 184 tokens) y solo sirve para crear o editar
   crons, y los tres que hay (`digest-negocio`, `cierre-semanal`, `repaso-clientes`) siguen corriendo sin ella. Crear o
   cambiar uno es cambiar un prompt que corre solo, así que le toca CDC, y lo haría el operador con `hermes cron`.
   Recomiendo quitarla.
3. **`clarify`.** Pesa 436 tokens y solo hace una pregunta con botones. Recomiendo quitarla; si el laboratorio la
   quiere en Telegram, no cambia el riesgo.
4. **El orden CLI-first de clientes.** Sin `terminal`, clientes no puede correr ningún CLI, y su `AGENTS.md` le pide
   usar los instalados. Propongo quitar esa sección en el mismo CDC.

## Hallazgos de paso, fuera de este CDC

1. **El `MEMORY.md` de las verticales no llega al prompt.** En v1.0.8 Hermes lee la memoria de `memories/MEMORY.md`, y
   la corrida (como `init-verticales.sh` de Hermes OS) la copia a la raíz del HOME. En los prompts de las corridas 5 y 6
   están `AGENTS.md` y `SOUL.md`, pero no el presupuesto de 30 USD de negocio ni la plantilla de propuestas de clientes.
   `AGENTS.md` de negocio dice que el presupuesto «está definido en MEMORY.md». Arreglarlo es su propio CDC.
2. **La skill `budget-report` contradice a `AGENTS.md` de negocio.** La skill (Hermes OS) prohíbe usar herramientas
   porque el presupuesto «ya está en el prompt»; `AGENTS.md` manda leer `presupuesto.json` con `read_file`. Las skills
   no están en este repo: lo que corre en el servidor no se ha comparado.
3. **La config de producción salió del asistente de Hermes** (`hermes setup`, en `init-verticales.sh`). Si ya trae
   bloques `platform_toolsets:` o `agent:`, el fragmento va dentro de ellos: con una clave repetida, Hermes descarta el
   archivo entero (medido en v1.0.8 el 2026-12-24).

## Lo que sigue

Con las decisiones del laboratorio: un fragmento por vertical que funde la corrida como funde los otros dos, una
comprobación en la corrida que mida las herramientas con `prompt-size` antes de gastar, y las corridas 7 (negocio) y 8
(clientes) con las mismas preguntas. La entrada de bitácora se redacta fuera del registro y se firma al final.
