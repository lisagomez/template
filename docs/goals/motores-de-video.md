# Motores de video: la prueba comparativa de la spec 018, medida y a ciegas — Spec del goal

> Compilado con `/goal-compiler` el 2026-11-19 en el worktree `prod_video_a2a`, sobre `origin/main` (`68cd15f`), y traído
> a `171a859` el mismo día: la línea 26 de Node (#321 y #322).
> **Entrada**: la spec que escribió el laboratorio con `/spec-generator` el 2026-11-18, titulada «Spec 017», en
> `/mnt/c/Users/gsore/Downloads/spec.md` (`sha256:0ad757aef15575f2f4c85e36a9449bf6c762d7127acb85ed3f00ae4350bb1f35`).
> **Se registra como la 018** (decisión del laboratorio, 2026-11-19): el 017 lo tomó la rama `estratega_360` esa mañana.
> Lo registrado es la entrada con «Spec 018» en la línea 1 y nada más
> (`sha256:e5cbffb1bdca224dff2b709b782ab02febe836ecf6b2c8341bdeff909eec43a0`).
> Esa spec manda: este documento no cambia ningún requisito. Solo dice cómo se recorre con `/goal` y dónde se detiene.
>
> **Forma: GRAFO.** De las cuatro preguntas del diagnóstico, tres dan sí:
> - hay contextos especializados (escenas, banco, nube, evaluación);
> - el flujo se lee como diagrama;
> - el criterio cambia en cada nodo (sintéticas, igualdad, tope, ceguera, regla).
>
> El fan-out es pequeño: tres motores por escena que convergen en el paquete ciego. **Test de colapso**: si se junta todo
> en un solo loop, se pierden dos cosas que la spec exige: que quien genera no evalúe y que la correspondencia no se fugue
> a la vista del evaluador. Por eso es grafo. Está en `docs/goals/motores-de-video-grafo.json` y el plan de abajo se
> deriva de él.
>
> **Se recorre en cuatro tramos**, uno por `/goal`, cortados en los gates humanos. Ningún `/goal` cruza un gate.
>
> **Al retomar, 2026-11-21, el tramo A quedó hecho y espera el gate 1.** Lo que cambió desde el 19 en `main` (@ db48ea3),
> sin tocar ningún requisito:
> - la 017 entró (`017-estratega-360`) y la spec ya está registrada como 018;
> - `@a2a-js/sdk` pasó a **1.3.0** con su CDC (#334): el banco usa el que fija `main`;
> - la RX 9070 XT ya calcula con ROCm 7.2.1 en la distro `ubuntu-gpu`. No cambia el plan: la spec pide RunPod Secure
>   Cloud, y los 16 GB de la tarjeta no alcanzan los 32 GB mínimos de LTX-2.5.
>
> Plan y C3: `.claude/specs/018-motores-de-video/plan.md` y `.claude/PRPs/PRP-019-prueba-de-motores-de-video.md`. Banco:
> `tools/banco-video`.

## Lo que hay hoy (medido el 2026-11-19)

| Qué | Hecho |
|---|---|
| La spec | Pasa `verifica:specs`: **154/154**, probado como 017 en una copia temporal ya borrada (el verificador no lee la línea 1). Las diez secciones están, los 40 requisitos usan EARS y las cinco dudas van en «Dudas abiertas». |
| El número | La rama local `estratega_360`, todavía sin subir, registró `.claude/specs/017-estratega-360` el 2026-11-19 a las 09:04. El 018 está libre en todas las ramas y worktrees. `verifica:specs` exige numeración **correlativa desde 001, sin saltos ni repetidos**, y `main` llega hasta la 016: la 018 solo pasa cuando la 017 ya está en `main`. |
| El protocolo | Cada `.claude/specs/NNN-<nombre>/` lleva `spec.md`, `plan.md` y `tareas.md`. El PRP siguiente es el **019**. El C3 va en el plan y el C4 ya está en la spec (`Impacto sobre terceros`). |
| GPU local | **No hay cómputo.** Hay una AMD RX 9070 XT en Windows, pero WSL no la usa: sin ROCm, sin CUDA y sin `sudo` (ver la nota de entorno de la memoria). Todo cómputo de video va a RunPod. |
| Herramientas de la máquina | FFmpeg 8.0.1 y `ffprobe`; Docker 29 sin `sudo`; Node 26.13.1 (`main` exige `>=26.13` desde el #322). |
| Lo que ya existe en el repo | `tools/banco-motores` (de un esquema Zod saca pantalla y ruta API, con «caso de laboratorio» y datos sintéticos) y su pantalla `src/features/banco`, solo para el laboratorio. También `tools/plano-video` (video local con FFmpeg) y `tools/reel`. Son candidatos a reusar, no una obligación. |
| El trío | `tools/trio` reparte, ejecuta y juzga en tres roles: Orquestador (única pluma del estado), Ejecutor con motor inyectado y Supervisor que vuelve a correr las reglas. Trae `LibroDeGasto` (anota cada llamada en disco antes de seguir; sin dato guarda `null`; separa tarifa de lo reportado), topes que fallan cerrado, reintento con tope, aprobación por huella exacta y una corrida que sobrevive a un cliente que cuelga. **Su tope mira lo ya gastado, no el clip siguiente**, y **un error transitorio del proveedor no gasta intento**. Construido en laboratorio, sin usuarios reales; su C3, C4 y CDC siguen sin firmar. |
| A2A | El trío corre como tres procesos A2A en `127.0.0.1`, con Agent Cards firmadas que el cliente verifica antes de delegar, y `@a2a-js/sdk` fijado (1.1.0 el 2026-11-19; 1.3.0 desde el #334). `levantaLaboratorio` genera secretos de un solo uso. `prueba:a2a` exige declarar toda ruta de servidor nueva de `src/app` en `RUTAS_FUERA_DEL_BRIDGE`. |
| La traza del trío | El Orquestador anota cada paso de una tarea con su hora: recibida, tarea, resultado, veredicto, escala, espera de una persona, aprobación, fallo de corrida. `traza(inquilino, taskId)` devuelve esa lista. |
| Cron | `cron` está activo en WSL (systemd) y el usuario no tiene crontab. WSL no arranca con Windows: un cron de aquí no corre con la máquina apagada. |
| Trayectorias | La spec 011 tiene tres líneas: `fabrica`, `aplicacion` y `herramientas`. Una corrida de medición va en `herramientas`: se escribe una `trayectoria.json` y entra con `npm run trayectorias:ingesta`. `verifica:trayectorias`, dentro del validate, rechaza todo lo que no sea forma: texto, nombres de archivo, campos libres. El hook de cierre, versionado en `.claude/settings.json`, ya captura cada sesión en `fabrica`. |
| Observabilidad | Nada en el repo usa OpenTelemetry ni un colector de trazas. Lo que hay es el registro de AI Gateway, la consola y la API de RunPod, la traza del trío y su libro de gasto. |
| Workers AI | El catálogo trae modelos de video cerrados de terceros (Veo 3, Runway Gen-4.5, Kling v3, Seedance 2.0, Vidu Q3 Pro y otros) y también `lightricks/ltx-2-5-fast`, de la familia de uno de los motores a prueba. Visto el 2026-11-19 en `developers.cloudflare.com/ai/models/`. |
| Cuentas y llaves | **Sin verificar**: la cuenta de RunPod con saldo, el token de Cloudflare (Workers AI y AI Gateway) y su `account_id`. Son dudas abiertas de la spec. |
| Validate | Unos 12 minutos con `taskset -c 0-3`. Con más núcleos, el sistema lo ha matado por memoria. Tras traer `main`, `npm ci` otra vez antes de correrlo. |

## MISION

Que exista la **primera medición honesta** del generador de tomas: cuánto cuesta y cuánto tarda un minuto de video
terminado con Wan 2.2 y con LTX-2.5, en la misma GPU de RunPod Secure Cloud, frente a un modelo cerrado de Workers AI.
Debe ser lo bastante buena para que el laboratorio decida con ella sin volver a medir. Eso significa:

- clips calificados a ciegas por el laboratorio;
- una recomendación que sale de una regla sellada antes de ver un solo clip;
- cada cifra sale de lo que de verdad se cobró, y lo que no se sabe dice «desconocido».

El horizonte no es un experimento de una vez, sino un **banco de prueba que se puede volver a correr**. La spec lo pide
en H5 y en «Fuera de alcance»: otros motores, como HunyuanVideo, «pueden ir en otra corrida con esta misma spec». La
próxima corrida, con otra versión de un motor u otro motor, debe costar una configuración y no una reconstrucción. Con
el registro de RF-10 y RF-11, otra persona repite cualquier clip en las mismas condiciones.

Lo que la prueba **no** hace está en su «Fuera de alcance» y no se negocia:

- no adopta un motor (RF-37: es un CDC);
- no publica nada (RF-40);
- no decide entre rentar y comprar: da las cifras para esa decisión.

## DECISIONES DEL LABORATORIO (2026-11-19)

### Cloudflare

Se usan tres cosas, y ninguna cambia el perímetro de la spec: Cloudflare ya recibe las escenas aprobadas y sus fotogramas.

1. **Workers AI, como referencia**: un modelo de video cerrado del catálogo que no sea de la familia Wan ni LTX.
2. **Workers AI, para los fotogramas clave**: un modelo de imagen **alojado por Cloudflare** (los `@cf/`), para que la
   descripción no pase a un tercero. Cuesta dinero, así que se hacen después del gate 1 y dentro del tope de 25 USD.
   Esto resuelve la duda abierta «¿quién hace los fotogramas clave?».
3. **AI Gateway** delante de toda llamada a Workers AI: deja tiempo, estado y costo de cada una. Si el Gateway no
   informa el costo de un modelo, ese costo es «desconocido» (RF-15). Una estimación del Gateway no es lo cobrado:
   cada costo del libro dice de dónde sale.

**Lo que no se usa, y por qué:**
- **Stream**: recodifica los videos, y la spec pide presentarlos como salieron.
- **R2**: llevaría los clips a Cloudflare, fuera del perímetro de la spec. 39 clips caben en disco local.
- **Tunnel y Access**: la evaluación es en esta máquina. Abrirla hacia fuera es otra decisión, con su C3 y su gate.
- **D1, KV, Durable Objects y Queues**: piezas de más para este volumen.

### El trío, en A2A local

**Punto de partida preferido, no obligatorio**: el banco se arma como un **departamento de prueba del trío**, con sus tres
partes como procesos A2A en `127.0.0.1`. Si el plan demuestra que no encaja, dice por qué y qué usa en su lugar.

**Por qué**:
- cubre cerca de la mitad del banco: libro de gasto, topes, Supervisor que no le cree al Ejecutor, reintento, aprobación
  por huella para el gate 2 y una corrida que sobrevive a caídas;
- mide los motores con la misma pieza que usaría el producto: si el laboratorio adopta uno, el generador de tomas puede
  ser otro departamento con el mismo motor inyectado, y adoptar se reduce a configuración más el CDC.

**Los cinco puntos que el plan resuelve**:
1. **El tope predice (RF-22)**: se detiene antes del clip que, según el anterior del mismo motor, pasaría de 25 USD. Hoy
   el trío solo mira lo gastado.
2. **Todo error del proveedor cuenta como fallido**, con su costo y un solo reintento con semilla nueva (RF-16, RF-17,
   RF-19). Hoy un transitorio no gasta intento, y la tasa de fallos saldría baja.
3. **La GPU queda fuera del trío**: encender, apagar sin depender de esta máquina (RF-23), sincronizar y borrar (RF-24).
4. **La evaluación a ciegas queda fuera del trío**: su aprobación es un sí a una huella, no una calificación.
5. **Es un departamento de prueba, no el generador de tomas (RF-37)**: ni su nombre ni su configuración lo convierten en
   el motor del producto.

Los puntos 1 y 2 piden cambiar `tools/trio`: es una herramienta empaquetada, así que va como versión nueva con sus pruebas.

**A2A**:
- entre los agentes del banco, no hacia RunPod ni hacia Workers AI, que son APIs que llama el motor del Ejecutor;
- la demora de cada salto A2A se registra aparte: los segundos de GPU (RF-13) se miden del lado de la GPU y la espera
  de la referencia (RF-14), donde el Ejecutor llama a Workers AI;
- exponer el departamento fuera de esta máquina queda fuera (ver «Fuera del hecho»).

### Sincronización y crons

- **Los clips se traen a esta máquina al terminar cada uno**, con su SHA-256 verificada contra la de origen. En RunPod no
  se borra nada que no esté aquí verificado: RF-24 borra allá, y el paquete ciego se arma con las copias de aquí.
- **El apagado por inactividad (RF-23) no depende de esta máquina.** Si WSL, el orquestador o la conexión se caen con la
  GPU encendida, la GPU se apaga igual. El método preferido es un **vigilante dentro del pod**: muere con el pod y no
  copia la llave de RunPod a otro servicio. Un cron de WSL o de una sesión no sirve, porque cae con la máquina; una
  rutina en la nube o un Cron Trigger de Workers sí sobreviven, pero ponen la llave en otro lugar y eso va en el C3.
- **A las 24 horas de la limpieza**, una comprobación de solo lectura vuelve a pedir a la API 0 pods y 0 volúmenes de la
  prueba, deja su salida y se borra sola. Basta con un crontab de WSL o un cron de sesión; si la máquina está apagada no
  corre, pero lo urgente ya lo cubrió el vigilante del pod.
- **Ningún cron lanza un tramo, gasta ni corre una corrida.** Eso se salta el gate humano del gasto.

### Trayectorias, trazabilidad y observabilidad

- **Trazabilidad: un hilo por clip.** El `task_id` del trío identifica cada clip, y ese mismo id aparece en:
  - el registro por clip;
  - su asiento del libro de gasto;
  - la traza del trío;
  - la invocación en RunPod (o, en la referencia, los metadatos de su llamada a AI Gateway);
  - la correspondencia sellada.

  Los fotogramas se enhebran por su escena. Cada asiento lleva además la referencia de su origen: el job de RunPod o el
  registro de AI Gateway. **El paquete ciego no lleva el `task_id`, solo sus códigos**: un id que se repite entre el
  paquete y el registro rompería la ceguera.
- **Un informe recalculable.** Cada cifra del informe se vuelve a calcular desde el registro por clip y el libro de
  gasto, y tiene que dar lo mismo. La que no se puede recalcular no entra al informe.
- **Observabilidad: un comando de estado, de solo lectura.** El tramo C corre solo y gasta, y hasta ahora solo el
  vigilante y el tope lo vigilaban. El comando enseña:
  - clips hechos y pendientes por escena;
  - el gasto contra el tope, con su proyección;
  - el último latido del vigilante del pod;
  - los últimos fallos.

  No muestra clips, miniaturas ni archivos, para no romper la ceguera, y no llama a nada que cobre. En el tramo C se
  pega su salida al cerrar cada escena.
- **Trayectorias.** Al terminar el tramo D, la corrida deja su trayectoria en la línea `herramientas` de la spec 011: solo
  forma, con agregados por motor (clips intentados y fallidos, tiempos, USD y GPU por minuto, costo `null` sin dato). Se
  escribe después de revelar y nunca lleva la correspondencia, porque queda en git. Las sesiones de cada tramo no hay que
  añadirlas: el hook de cierre ya las captura en `fabrica`.

**Lo que no se usa, y por qué:**
- **OpenTelemetry o un colector de trazas**: sería una dependencia nueva para una sola corrida, y el hilo por `task_id`
  ya da la traza de punta a punta. Si el banco llega a correr seguido, se propone aparte.
- **Avisos por un canal de chat** (Telegram, Slack…): es superficie de entrada hacia un agente con llaves, y exige C3 y
  C4. El estado se consulta en esta máquina.

## GRAFO DEL SISTEMA

Fuente: `docs/goals/motores-de-video-grafo.json`. Los nodos son **artefactos**; las aristas, transformaciones tipadas
(script, agente, manual, mixta); los lazos, comparadores con su referencia. Todos los estados empiezan en `pendiente` y
solo pasan a cumplido con evidencia pegada en la sesión.

- **17 nodos**: spec → {plan, regla, escenas} → banco → **firma** → fotogramas → **lista** → motores → clips →
  {gasto, local} → {limpieza, ciego} → **calificaciones** → informe → trayectoria. `local` son los clips ya traídos a
  esta máquina.
- **Cinco aristas manuales**, que cortan los tramos:
  - tres hacia `firma`: el plan, las descripciones de las escenas, y el gasto con las llaves;
  - una hacia `lista`: la aprobación de RF-3;
  - una hacia `calificaciones`.
- **23 lazos**:
  - **Los que guardan la honestidad de la prueba**: `l-regla-antes` (la regla se sella antes del primer clip),
    `l-ceguera` (la correspondencia nunca aparece en la sesión, solo su huella) y `l-completitud` (sin todas las
    calificaciones no se revela nada).
  - **Los que guardan el dinero**: `l-tope`, `l-origen-costo`, `l-inactividad` (con el orquestador caído), `l-limpio`
    y `l-limpio-24h`.
  - **Los que guardan los datos y la arquitectura**: `l-sincronizado` (nada se borra allá sin su copia verificada aquí)
    y `l-a2a` (solo `127.0.0.1`, tarjetas firmadas, demora por salto aparte).
  - **Los que guardan la traza**: `l-hilo` (un `task_id` por clip de punta a punta, fuera del paquete ciego),
    `l-trazable` (cada cifra del informe se recalcula), `l-estado` (el avance a la vista, sin enseñar clips ni llamar
    a nada que cobre) y `l-trayectoria` (solo forma, sin la correspondencia).
- **El libro de gasto se abre en el tramo B**, con el costo de los fotogramas. El plan lo ubica en la fase 8 porque es
  la última que le escribe, pero el tope vale desde el primer centavo.

### Plan derivado

Plan derivado con `python3 -I .claude/skills/goal-compiler/scripts/grafo2plan.py docs/goals/motores-de-video-grafo.json`,
con dos sustituciones:

- El nombre del autor de la skill en los checkpoints → «checkpoint del laboratorio».
- «spawnear subagente (Sonnet)» → «subagente (modelo según C8)». El routing C8 dice que lo que decide sobre riesgo
  **no se abarata**: el plan, el PRP, el C3 y la regla sellada van con el modelo que `.claude/routing-modelos.json`
  asigna a esa clase, no con el barato.

> Derivado DETERMINISTA del grafo `motores-de-video` por grafo2plan.py — no es juicio, es topología.
> Regla: dentro de una fase, grupos hacia artefactos DISTINTOS corren EN PARALELO;
> los gates de la fase se corren ANTES de avanzar a la siguiente.

#### Fase 1 · ⚡ GRUPOS EN PARALELO

**→ produce `plan.md + tareas.md + PRP-019: GPU y región Secure Cloud, referencia de Workers AI, ejecución de motores, modelo de imagen para los fotogramas, apagado sin esta máquina, C3 y costo estimado por toma`**
- ◆ subagente (modelo según C8) · **escribir plan, tareas y PRP-019 con el C3 y las elecciones que la spec deja al plan** (desde Spec 018 registrada en .claude/specs/018-motores-de-video/ (la entrada con «Spec 018» en la línea 1 y nada más, huella verificada), con 017-estratega-360 ya en main)

**→ produce `Regla de decisión RF-33/34/35 sellada con huella ANTES de ver un clip`**
- ◆ subagente (modelo según C8) · **escribir la regla como código y publicar su huella** (desde Spec 018 registrada en .claude/specs/018-motores-de-video/ (la entrada con «Spec 018» en la línea 1 y nada más, huella verificada), con 017-estratega-360 ya en main)

**→ produce `10 escenas sintéticas (descripción, 5 s, declaración RF-2) + las 3 verticales elegidas`**
- ◆ subagente (modelo según C8) · **escribir las escenas sintéticas y elegir las verticales** (desde Spec 018 registrada en .claude/specs/018-motores-de-video/ (la entrada con «Spec 018» en la línea 1 y nada más, huella verificada), con 017-estratega-360 ya en main)

**Gates al cerrar la fase:**
- ↻ cada escena declara que no lleva personas reales, marcas, lugares identificables ni voces de terceros [pendiente] — referencia: RF-2: 10/10 declaraciones
- ↻ la huella de la regla se publica antes del primer clip y es la misma al revelar [pendiente] — referencia: huella pegada en la sesión del tramo A

#### Fase 2

**→ produce `Banco de prueba: un departamento de prueba del trío en modo A2A local (127.0.0.1, tarjetas firmadas), con registro por clip enhebrado por el task_id del trío, libro de gasto con tope predictivo, comando de estado de solo lectura, apagado que no depende de esta máquina, sincronización y limpieza, empaquetado ciego, plantilla de evaluación e informe recalculable; probado contra proveedores simulados`**
- ◆ subagente (modelo según C8) · **construir el banco con dry-run por defecto y probarlo contra simulados** (desde plan.md + tareas.md + PRP-019: GPU y región Secure Cloud, referencia de Workers AI, ejecución de motores, modelo de imagen para los fotogramas, apagado sin esta máquina, C3 y costo estimado por toma)

**Gates al cerrar la fase:**
- ↻ sin la bandera explícita de gasto, el banco no llama a RunPod ni a Workers AI; se cazan contra simulados las siembras de tope predictivo, error del proveedor contado como fallido, apagado con el orquestador caído, costo nulo, reintento, tarjeta A2A falsa, ceguera y completitud [pendiente] — referencia: salida de las pruebas del banco, N/N siembras cazadas
- ↻ las tres partes del trío solo en 127.0.0.1; el cliente verifica la firma de cada Agent Card antes de delegar; los secretos TRIO_* no se imprimen; la demora de cada salto A2A se registra aparte de RF-13 y RF-14 [pendiente] — referencia: arranque de los tres procesos y verificación de firmas pegados en la sesión
- ↻ un comando de solo lectura enseña el avance: clips hechos y pendientes por escena, gasto contra tope con su proyección, último latido del vigilante del pod y últimos fallos; no muestra clips, miniaturas ni archivos, y no llama a nada que cobre [pendiente] — referencia: su salida contra simulados en el tramo A y al cerrar cada escena en el tramo C

#### Fase 3

**→ produce `Gate 1 firmado por el laboratorio: plan + descripciones de las escenas + autorización de hasta 25 USD + llaves presentes`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ⏸ checkpoint del laboratorio · **el laboratorio revisa y firma el plan** (desde plan.md + tareas.md + PRP-019: GPU y región Secure Cloud, referencia de Workers AI, ejecución de motores, modelo de imagen para los fotogramas, apagado sin esta máquina, C3 y costo estimado por toma)
- ⏸ checkpoint del laboratorio · **el laboratorio revisa las descripciones de las escenas** (desde 10 escenas sintéticas (descripción, 5 s, declaración RF-2) + las 3 verticales elegidas)
- ⏸ checkpoint del laboratorio · **el laboratorio autoriza el gasto y pasa las llaves por terminal** (desde Banco de prueba: un departamento de prueba del trío en modo A2A local (127.0.0.1, tarjetas firmadas), con registro por clip enhebrado por el task_id del trío, libro de gasto con tope predictivo, comando de estado de solo lectura, apagado que no depende de esta máquina, sincronización y limpieza, empaquetado ciego, plantilla de evaluación e informe recalculable; probado contra proveedores simulados)

#### Fase 4

**→ produce `Fotogramas clave 1280×720 (10) y 720×1280 (3), hechos con un modelo de imagen de Workers AI alojado por Cloudflare`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ subagente con scripts · **generar los fotogramas en Workers AI a través de AI Gateway, dentro del tope** (desde Gate 1 firmado por el laboratorio: plan + descripciones de las escenas + autorización de hasta 25 USD + llaves presentes)
- ▸ correr script (determinista) · **cada escena aprobada da la descripción de su fotograma** (desde 10 escenas sintéticas (descripción, 5 s, declaración RF-2) + las 3 verticales elegidas)

**Gates al cerrar la fase:**
- ↻ solo modelos alojados por Cloudflare (@cf/), sin tercero; 1280×720 y 720×1280; cada llamada pasa por AI Gateway y su costo entra al libro de gasto [pendiente] — referencia: registro de AI Gateway y lo cobrado por Cloudflare

#### Fase 5

**→ produce `Gate 2: la lista completa (descripción + fotograma + declaración) aprobada por escrito (RF-3)`**
- ⏸ checkpoint del laboratorio · **el laboratorio aprueba la lista completa por escrito (RF-3)** (desde Fotogramas clave 1280×720 (10) y 720×1280 (3), hechos con un modelo de imagen de Workers AI alojado por Cloudflare)

#### Fase 6

**→ produce `Motores montados en RunPod Secure Cloud: versiones y SHA-256 de cada archivo de pesos (RF-10)`**
- ◆ subagente con scripts · **rentar la GPU en Secure Cloud, armar el apagado autónomo y montar los dos motores abiertos** (desde Gate 2: la lista completa (descripción + fotograma + declaración) aprobada por escrito (RF-3))

**Gates al cerrar la fase:**
- ↻ solo Secure Cloud; si la GPU solo está en Community Cloud, no se usa y se avisa (RF-39); el mismo tipo de GPU para los dos abiertos (RF-7) [pendiente] — referencia: tipo de nube y de GPU leídos de la API de RunPod
- ↻ GPU encendida sin clip en curso se apaga a los 10 minutos (RF-23), aunque esta máquina, el orquestador o la conexión se caigan [pendiente] — referencia: vigilante dentro del pod (preferido); siembra en seco con el orquestador muerto; en la corrida, estado del pod en la API

#### Fase 7

**→ produce `Clips de los tres motores + registro por clip (RF-11, RF-13 a RF-19)`**
- ▸ correr script (determinista) · **generar escena por escena, los tres motores antes de la siguiente (RF-12); la referencia a través de AI Gateway** (desde Motores montados en RunPod Secure Cloud: versiones y SHA-256 de cada archivo de pesos (RF-10))

**Gates al cerrar la fase:**
- ↻ ninguna escena sale hacia un motor sin la lista completa aprobada por escrito; solo salen escenas aprobadas y sus fotogramas (RF-3, RF-38) [pendiente] — referencia: aprobación escrita del laboratorio en la sesión (gate 2)
- ↻ mismas escenas, fotogramas, duración y resolución para los tres; orden por escena; sin fotograma clave en la referencia se marca (RF-8, RF-9, RF-12) [pendiente] — referencia: registro por clip
- ↻ fallido = error, sin salida o duración fuera de ±10 %; un solo reintento con semilla nueva registrada (RF-16, RF-17) [pendiente] — referencia: duración medida contra 5 s

#### Fase 8 · ⚡ GRUPOS EN PARALELO

**→ produce `Libro de gasto acumulado (fotogramas, GPU, almacenamiento, referencia), cada costo con su origen; desconocido = null`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ▸ correr script (determinista) · **el costo de los fotogramas abre el libro de gasto** (desde Fotogramas clave 1280×720 (10) y 720×1280 (3), hechos con un modelo de imagen de Workers AI alojado por Cloudflare)
- ▸ correr script (determinista) · **sumar el costo cobrado después de cada clip** (desde Clips de los tres motores + registro por clip (RF-11, RF-13 a RF-19))

**→ produce `Clips sincronizados a esta máquina, cada uno con su SHA-256 igual a la de origen`**
- ▸ correr script (determinista) · **traer cada clip al terminarlo y verificar su SHA-256** (desde Clips de los tres motores + registro por clip (RF-11, RF-13 a RF-19))

**Gates al cerrar la fase:**
- ↻ aviso a 20 USD; parada antes del clip que, según el anterior del mismo motor, pasaría de 25 USD; costo desconocido = null, nunca 0 (RF-15, RF-21, RF-22) [pendiente] — referencia: lo cobrado según cada proveedor, no la tarifa inicial
- ↻ cada costo dice de dónde sale: lo cobrado (RunPod, facturación de Cloudflare) o el registro de AI Gateway; una estimación no es lo cobrado [pendiente] — referencia: campo de origen en cada asiento del libro
- ↻ cada asiento lleva su identificador (la escena en los fotogramas, el task_id del trío en los clips) y el de su origen (el registro de AI Gateway o el job de RunPod); el mismo task_id une registro por clip, traza del trío y correspondencia sellada; el paquete ciego no lo lleva, solo sus códigos [pendiente] — referencia: un cruce de registro, libro y traza del trío: 0 asientos o clips sin hilo; siembra de un clip sin asiento cazada
- ↻ cada clip tiene su copia aquí, con la misma SHA-256 que en RunPod, antes de borrarlo allá [pendiente] — referencia: huella de origen y de destino por clip en el registro

#### Fase 9 · ⚡ GRUPOS EN PARALELO

**→ produce `GPU apagada; pesos y clips borrados de RunPod; gasto final registrado`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ▸ correr script (determinista) · **no se borra en RunPod lo que no está aquí verificado** (desde Clips sincronizados a esta máquina, cada uno con su SHA-256 igual a la de origen)
- ▸ correr script (determinista) · **apagar y borrar al terminar o al detenerse, solo lo que ya está aquí con su huella** (desde Libro de gasto acumulado (fotogramas, GPU, almacenamiento, referencia), cada costo con su origen; desconocido = null)

**→ produce `Paquete ciego: sin audio, códigos aleatorios, orden aleatorio; correspondencia sellada fuera de la vista`**
- ▸ correr script (determinista) · **quitar audio, asignar códigos, barajar por escena, sellar la correspondencia** (desde Clips sincronizados a esta máquina, cada uno con su SHA-256 igual a la de origen)

**Gates al cerrar la fase:**
- ↻ la API de RunPod confirma 0 pods y 0 volúmenes de la prueba (RF-24) [pendiente] — referencia: salida de la API tras borrar
- ↻ a las 24 horas, una comprobación de solo lectura vuelve a confirmar 0 pods y 0 volúmenes y se borra sola [pendiente] — referencia: su salida, pegada en el tramo D
- ↻ sin audio; el código no deriva del motor; orden aleatorio; la correspondencia no aparece en la sesión: solo su huella (RF-25 a RF-28) [pendiente] — referencia: huella de la correspondencia pegada antes de evaluar

#### Fase 10

**→ produce `Calificaciones del laboratorio (4 criterios 1-5 + «lo publicaría tal cual»)`**
- ⏸ checkpoint del laboratorio · **el laboratorio califica a ciegas** (desde Paquete ciego: sin audio, códigos aleatorios, orden aleatorio; correspondencia sellada fuera de la vista)

#### Fase 11

**→ produce `Informe RF-36 con la recomendación por regla (o la marca de incompleto)`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ▸ correr script (determinista) · **revelar solo con todo calificado y aplicar la regla sellada** (desde Calificaciones del laboratorio (4 criterios 1-5 + «lo publicaría tal cual»))
- ▸ correr script (determinista) · **la regla que se aplica es la sellada, comprobada por huella** (desde Regla de decisión RF-33/34/35 sellada con huella ANTES de ver un clip)
- ▸ correr script (determinista) · **costo y tiempo por minuto terminado, fallidos y memoria máxima** (desde Libro de gasto acumulado (fotogramas, GPU, almacenamiento, referencia), cada costo con su origen; desconocido = null)
- ▸ correr script (determinista) · **el informe registra la limpieza y el gasto final** (desde GPU apagada; pesos y clips borrados de RunPod; gasto final registrado)

**Gates al cerrar la fase:**
- ↻ si falta una calificación, no se revela (RF-31); la huella de la correspondencia al revelar es la sellada [pendiente] — referencia: N clips × 5 respuestas
- ↻ el informe dice evaluador único, escenas no ciegas por marca de agua, fps de cada motor, «no cabe» con su memoria, e incompleto si hubo tope (RF-35) [pendiente] — referencia: casos límite de la spec
- ↻ cada cifra del informe se recalcula desde el registro por clip y el libro de gasto y da lo mismo; la que no se puede recalcular no entra [pendiente] — referencia: salida del recálculo; siembra de una cifra alterada cazada en el tramo A

#### Fase 12

**→ produce `Trayectoria de la corrida en la línea herramientas (spec 011): forma y agregados por motor, sin la correspondencia; ingresada con trayectorias:ingesta`**
- ▸ correr script (determinista) · **escribir la trayectoria de la corrida desde el informe e ingresarla con trayectorias:ingesta** (desde Informe RF-36 con la recomendación por regla (o la marca de incompleto))

**Gates al cerrar la fase:**
- ↻ solo forma: agregados por motor (clips intentados y fallidos, tiempos, USD y GPU por minuto, costo null sin dato); nunca la correspondencia, nombres de archivo ni texto de las escenas [pendiente] — referencia: verifica:trayectorias en verde, dentro del validate

## LOS CUATRO TRAMOS

| Tramo | Fases del plan | Gasto | Empieza cuando | Termina en |
|---|---|---|---|---|
| **A · En seco** | 1 y 2, y el paquete de firma | **US$0** | `main` trae `.claude/specs/017-estratega-360` y se trajo a la rama | el gate 1: el laboratorio firma el plan, las descripciones y el gasto, y pasa las llaves |
| **B · Fotogramas** | 4 | centavos, dentro del tope | el laboratorio escribió el gate 1 firmado en la sesión | la lista completa entregada para el gate 2 (RF-3) |
| **C · La corrida** | 6 a 9 | **≤ 25 USD**, contando B | el laboratorio aprobó la lista por escrito | los clips aquí, el paquete ciego entregado y RunPod limpio |
| **D · Revelar** | 11 y 12 (la 10 son las calificaciones del laboratorio) | US$0 | el laboratorio dice que terminó de calificar | el informe RF-36, la trayectoria de la corrida y la spec cerrada |

## LIBERTAD TECNICA

El ejecutor elige:

- la arquitectura del banco, partiendo del trío (ver «Decisiones»), y cómo habla con RunPod, Workers AI y AI Gateway
  (API directa o CLI, ver CLI-first en «Restricciones»);
- cómo se ejecutan los motores (ComfyUI, scripts de referencia de cada proyecto o un contenedor propio);
- el modelo de imagen concreto (entre los alojados por Cloudflare) y la forma de la plantilla de evaluación;
- cómo se garantiza el apagado sin esta máquina;
- cómo viaja el `task_id` a cada proveedor y la forma del comando de estado (un comando de terminal o una vista de solo
  lectura).

Las herramientas que nombra este documento (`tools/banco-motores`, `tools/plano-video`, FFmpeg) son sugerencias
descartables. Lo único que no se elige está en «Restricciones reales».

## INVESTIGA ANTES DE CONSTRUIR

Antes del plan, y con fuentes citadas en él:

1. **Wan 2.2 y LTX-2.5**, en sus repositorios y fichas oficiales:
   - la licencia leída en la fuente (RF-6);
   - la memoria que piden a 1280×720 y 720×1280 y si admiten fotograma clave;
   - los cuadros por segundo de salida y los ajustes de inferencia que recomiendan sus autores.
2. **RunPod Secure Cloud**:
   - qué GPU tiene memoria de sobra para los dos (LTX-2.5 pide 32 GB) y en qué regiones;
   - de dónde sale **lo cobrado** (no la tarifa) y cómo se apaga y se borra por API;
   - qué ofrece para que un pod se apague solo, sin depender de quien lo lanzó;
   - cómo se lleva un identificador propio (el `task_id`) en cada invocación, y cómo se lee después.
3. **Workers AI y AI Gateway**:
   - qué modelos de video tiene el catálogo ese día, con qué precio por clip, si admiten fotograma clave y si pasan la
     petición a un tercero (la spec lo nombra en sus actores);
   - que la referencia sea **cerrada y de otra familia**: `lightricks/ltx-2-5-fast` no sirve de vara;
   - qué modelos de imagen alojados por Cloudflare dan 1280×720 y 720×1280, y su precio;
   - qué registra AI Gateway de cada llamada (tiempo, estado, costo) y para qué modelos informa el costo;
   - si AI Gateway admite metadatos propios por llamada (para el `task_id` o la escena) y cómo se busca después una
     llamada en su registro;
   - de dónde sale lo cobrado por Cloudflare (facturación de la cuenta).
4. **El trío**: su README, `contrato.ts`, `ejecutor/gasto.ts`, `errores.ts`, la traza del Orquestador y sus pruebas,
   antes de proponer cambios.
5. **Las trayectorias**: `trayectorias/README.md` y `scripts/trayectorias/formato.mjs`, que dicen qué campos admite una
   trayectoria y qué rechaza el verificador.
6. **Evaluación a ciegas**: cómo se presentan los clips sin sesgo de orden ni de marca. Bastan dos o tres referencias,
   como las recomendaciones de evaluación subjetiva de video de la UIT.

Antes de cada edición grande, reafirma en una línea qué nodo del grafo estás produciendo.

## DEFINICION DE HECHO (evidencia visible en la conversación)

El evaluador de `/goal` solo ve la conversación. Cada punto se demuestra con salida pegada, no con una promesa.

### Tramo A — en seco

- **La condición de entrada**: `main` traído a la rama, con `.claude/specs/017-estratega-360` dentro; la salida de
  `ls .claude/specs` pegada.
- **La spec**: `.claude/specs/018-motores-de-video/spec.md` es la de entrada con «Spec 018» en la línea 1 y nada más:
  el `diff` contra la entrada pegado, con su única línea, y la SHA-256 pegada, igual a la registrada de arriba. Lleva
  `plan.md` y `tareas.md` al lado, y `npm run verifica:specs` en verde.
- **El plan**:
  - `PRP-019` y `plan.md` resuelven las dudas que la spec deja al plan: GPU y región, referencia (cerrada, de otra
    familia, y si admite fotograma), ejecución de los motores, modelo de imagen para los fotogramas y apagado sin esta
    máquina;
  - cada elección va con su fuente;
  - incluyen el **C3** (amenazas de las llaves de RunPod y Cloudflare y de lo que sale del perímetro) y un costo
    estimado por toma y por fotograma, con el cálculo de si alcanzan 25 USD para las 39 tomas;
  - dicen cómo cubre el trío el banco y cómo se resuelven sus cinco puntos (ver «Decisiones»).
- **La regla**: RF-33, RF-34 y RF-35 escritas como código, probadas con casos que pasan y que no, y su huella SHA-256
  pegada en la sesión.
- **Las escenas**: 10 descripciones sintéticas, cada una con su declaración RF-2, y las 3 verticales elegidas (RF-5),
  enseñadas en la sesión.
- **El banco**:
  - los tres procesos del trío arrancados en `127.0.0.1`, con la verificación de firma de cada Agent Card pegada;
  - si cambiaste `tools/trio`, sus pruebas en verde y su versión nueva;
  - las pruebas pegadas, en verde, contra proveedores **simulados**;
  - siembras cazadas, N de N:
    - el tope: aviso a 20 USD y parada **antes** del clip que, según el anterior del mismo motor, pasaría de 25;
    - el apagado: inactividad de 10 minutos, también **con el orquestador muerto**;
    - el costo: un costo nulo no suma cero, y una estimación no pasa por lo cobrado;
    - los clips: duración fuera de ±10 %, un error transitorio del proveedor contado como fallido y un solo reintento
      con semilla nueva;
    - A2A: una tarjeta con firma falsa no recibe trabajo;
    - la sincronización: un clip cuya copia no coincide en huella no se borra en RunPod;
    - la nube: Community Cloud rechazada;
    - la ceguera: clip sin audio y códigos que no derivan del motor;
    - la revelación: bloqueada si falta una calificación;
    - el hilo: un clip sin asiento o sin traza, y un `task_id` dentro del paquete ciego;
    - el informe: una cifra que no sale del registro y el libro;
  - la salida del **comando de estado** contra los simulados, sin clips ni miniaturas;
  - la prueba de que, **sin la bandera de gasto**, ninguna llamada sale a RunPod ni a Workers AI.
- **El paquete del gate 1**, pegado en la sesión: qué firma el laboratorio (plan, descripciones, gasto de hasta 25 USD)
  y cómo pasa las llaves por terminal (ver «Restricciones»).
- **El cierre**:
  - commit en la rama y `taskset -c 0-3 npm run validate` completo en verde **después** del commit;
  - la lista de las formas en que esto podría estar mal, cada una resuelta o declarada.

### Tramo B — fotogramas

- **La autorización**: la firma del gate 1 del laboratorio citada; las llaves de Cloudflare confirmadas enmascaradas
  (presente o ausente y su largo, nunca el valor).
- **El modelo**: su identificador `@cf/` y su versión, y que lo aloja Cloudflare.
- **Los fotogramas**: los 13 (10 a 1280×720 y 3 a 720×1280), enseñados con capturas o enlaces y con su resolución
  medida.
- **El gasto**: cada llamada en AI Gateway, el costo por fotograma con su origen y el libro abierto con ese total. Cada
  asiento lleva su escena y la referencia de su llamada en el registro de AI Gateway.
- **El paquete del gate 2**: la lista completa (descripción, fotograma y declaración RF-2 de cada escena) entregada para
  que el laboratorio la apruebe por escrito.
- **El cierre**: commit, validate verde después del commit y la lista de lo que podría estar mal.

### Tramo C — la corrida

- **La autorización**: la aprobación escrita de la lista (gate 2) citada; las llaves de RunPod confirmadas enmascaradas.
- **Los motores**:
  - la GPU, su tipo de nube (`SECURE`) y su región, leídos de la API;
  - el vigilante dentro del pod (o el método que fijó el plan) armado **antes del primer clip**, y cómo se comprobó;
  - versiones de motor y programa y SHA-256 de cada archivo de pesos (RF-10);
  - «no cabe» con la memoria medida, si pasa.
- **Los clips**:
  - el registro por clip completo (RF-11, RF-13 y RF-14), con la referencia a través de AI Gateway y la demora A2A aparte;
  - el hilo de cada clip: su `task_id` en el registro, el libro, la traza del trío y su origen (RunPod o AI Gateway), con
    el cruce que da 0 clips sin hilo;
  - la salida del comando de estado al cerrar cada escena;
  - cada clip traído a esta máquina, con su SHA-256 igual a la de origen;
  - fallidos con su costo y su reintento (RF-16 y RF-17);
  - el orden por escena (RF-12) y la marca «sin fotograma clave» donde toque (RF-9).
- **El gasto**:
  - el acumulado tras cada clip, sumando el de B, el aviso a 20 USD si llegó y la parada antes de 25 si tocó;
  - el total final, que sale de lo cobrado.
- **La limpieza**: hecha después de la sincronización, con la salida de la API con **0 pods y 0 volúmenes** de la prueba
  (RF-24), y la comprobación de las 24 horas programada: de solo lectura y que se borra sola.
- **El paquete ciego**:
  - entregado al laboratorio sin audio, con códigos y orden aleatorio por escena;
  - la **huella** de la correspondencia pegada, nunca su contenido;
  - la plantilla de evaluación lista, con los 4 criterios y el sí o no.
- **El cierre**: commit, validate verde después del commit y la lista de lo que podría estar mal.

### Tramo D — revelar

- **La completitud**: N clips × 5 respuestas, y la huella de la correspondencia igual a la sellada en C.
- **La regla**: su huella igual a la sellada en A.
- **La limpieza, otra vez**: la salida de la comprobación de las 24 horas; si aún no corrió, la API consultada en ese
  momento, con 0 pods y 0 volúmenes.
- **El informe RF-36**, por motor:
  - calificación, distancia a la referencia, costo y tiempo por minuto terminado (fallidos incluidos, RF-18);
  - proporción de fallidos, memoria máxima, licencia y fps;
  - la recomendación de RF-33 o RF-34, o la marca de incompleto de RF-35;
  - lo que dice la spec sobre su alcance: evaluador único, escenas no ciegas por marca de agua, gasto final (fotogramas
    incluidos) y, si pasó de 25 USD, por cuánto y por qué.
- **El recálculo**: cada cifra del informe vuelta a calcular desde el registro por clip y el libro de gasto, con la
  salida pegada.
- **La trayectoria**: la de la corrida, en la línea `herramientas`, ingresada con `npm run trayectorias:ingesta`. Solo
  forma y agregados por motor, sin la correspondencia, y `verifica:trayectorias` en verde.
- **El cierre de la spec**: `tareas.md` marcado y `verifica:specs` y validate en verde después del commit.

## COMANDO DE VALIDACION

Declara tu comando en el primer checkpoint del tramo A. Debe incluir:

- `npm run verifica:specs`;
- las pruebas del banco (con sus siembras);
- `npm run typecheck`, si tocaste TypeScript.

Córrelo tras cada cambio grande y pega su salida. Al cerrar un tramo, después del commit, va el validate completo con
`taskset -c 0-3 npm run validate` (unos 12 minutos). Con más núcleos, el sistema lo ha matado por memoria.

## RESTRICCIONES REALES

- **La spec 018 manda.** Sus 40 requisitos, sus casos límite y su «Fuera de alcance». Si algo de este documento la
  contradice, gana la spec y lo dices.
- **Gasto = gate humano.** Rentar una GPU o llamar a un modelo que cobra es una acción con costo: no ocurre sin la firma
  del gate 1 escrita por el laboratorio en la sesión. El banco corre en **dry-run por defecto** y lo que mueve dinero se
  marca destructivo. El tope es de 25 USD para toda la prueba, fotogramas incluidos; no se negocia en caliente.
- **Llaves**:
  - el laboratorio las guarda en una terminal WSL aparte, con
    `read -rsp 'Pega la llave y pulsa Enter: ' T && umask 077 && mkdir -p <dir> && printf '%s' "$T" > <archivo>; unset T`;
  - tú solo confirmas presencia y largo;
  - nunca en el chat, en un registro, en un commit ni en la memoria;
  - la llave de RunPod no se copia a ningún otro servicio sin decirlo en el C3.
- **La ceguera es del laboratorio**:
  - la correspondencia de códigos y motores no aparece en la conversación, en un nombre de archivo que vea el
    evaluador ni en un commit legible antes de revelar; solo su huella;
  - el `task_id` no entra al paquete ciego, y el comando de estado no enseña clips, miniaturas ni archivos;
  - **tú no calificas** ningún clip ni opinas cuál parece mejor.
- **Trazas y trayectorias**:
  - la trayectoria es solo forma: nunca la correspondencia, nombres de archivo ni el texto de las escenas;
  - se escribe en el tramo D, después de revelar;
  - ningún aviso sale por un canal de chat externo: eso exige C3 y C4.
- **Perímetro**:
  - solo Secure Cloud (RF-39) y solo escenas aprobadas y sus fotogramas (RF-38);
  - los fotogramas, solo con modelos alojados por Cloudflare: si un modelo pasa la petición a un tercero, ese tercero no
    está en el perímetro de la spec;
  - nada se publica (RF-40);
  - no se adopta ni se configura ningún motor en el generador de tomas (RF-37).
- **La referencia**: un modelo cerrado del catálogo de Workers AI que no sea de la familia Wan ni LTX. Si ninguno
  sirve, detente y llévalo al gate 1 como duda: no cambies de proveedor por tu cuenta.
- **AI Gateway**: toda llamada a Workers AI pasa por él.
- **El trío y A2A**:
  - el banco es un departamento **de prueba**, en el laboratorio: no se llama ni se configura como el generador de
    tomas (RF-37);
  - solo `127.0.0.1`; la firma de cada Agent Card se verifica antes de delegar; los secretos `TRIO_*` no se imprimen;
  - el SDK queda en el que fija `main` (1.3.0 desde el #334): actualizarlo es la skill `actualizar-a2a` y un CDC;
  - una ruta de servidor nueva en `src/app` se declara en `RUTAS_FUERA_DEL_BRIDGE` de `scripts/prueba-a2a.ts`;
  - cambiar `tools/trio` es una versión nueva con sus pruebas.
- **Crons**: ninguno lanza un tramo, gasta ni corre una corrida. El único que programa la prueba es la comprobación de
  limpieza de las 24 horas, de solo lectura, y se borra sola.
- **Pineo (C1)**: imágenes, motores, modelos y paquetes van por versión exacta o digest, nunca `latest`.
- **CLI-first**: antes de razonar contra una API, mira si ya hay CLI (`.claude/imprenta/manifiesto.json`). Instalar o
  imprimir uno es un CDC: se propone en el gate 1 y no se instala sin firma. Llamar a la API directamente no lo es.
- **Repo**:
  - se trabaja en el worktree `prod_video_a2a` y su rama, sin tocar la carpeta principal;
  - todo archivo nuevo lleva su asiento en `inventario/activos.json` y `npm run inventario:vista`;
  - antes del commit, busca en lo nuevo `T` seguida de dígitos y hex de 64 sin `sha256:`, que la regla anti-fuga
    rechaza (está en la nota «validate completo antes del PR» de la memoria);
  - `git push` y `gh pr create` pueden pedir que los corra el laboratorio con `!`.
- **Nombre**: a quien decide se le dice «el laboratorio».

## ESTIMACION DE GASTO

- **Tramo A: US$0** en nube. Solo los tokens de la sesión.
- **Tramo B: centavos**: 13 fotogramas con un modelo de imagen de Workers AI. Ya cuentan para el tope.
- **Tramo C: lo que quede hasta 25 USD**, con parada automática (RF-22) y apagado autónomo (RF-23). Hoy no está medido si
  alcanza para las 39 tomas: la primera escena da el costo real.
- **Tramo D: US$0.**

## FUERA DEL HECHO (cada una la abre el laboratorio)

- Adoptar el motor ganador o integrarlo al generador de tomas: es un CDC con su propio plan.
- Publicar cualquier clip; eso lleva su spec y la AISIA del producto de medios.
- Decidir entre rentar y comprar una GPU, o habilitar la AMD local con ROCm.
- Otra corrida con otros motores (HunyuanVideo, ArtCraft): mismo banco, nueva corrida.
- Calificar fuera de esta máquina (Tunnel y Access) o archivar los clips en R2: cambian el perímetro o abren superficie.
- Exponer el departamento por A2A fuera de esta máquina, a un socio o a internet: skill `add-a2a`, gate humano, C3 y C4.
- Un tablero permanente o trazas distribuidas (OpenTelemetry) para el banco: si llega a correr seguido, con la dependencia
  nueva propuesta aparte.
- Un vigía semanal de versiones nuevas de Wan y LTX y del catálogo y los precios de Workers AI, que **propone** otra
  corrida y no la corre: el patrón de `vigila:versiones`, que en el padrón está declarado como gate que solo propone.

## RED DE SEGURIDAD

- **Tramo A**: si `main` no trae `.claude/specs/017-estratega-360`, detente antes de registrar la spec y dilo: la 018
  dejaría un salto y `verifica:specs` saldría en rojo. No la registres como 017 ni cambies otra spec. Si tras 60 turnos
  no converge, detente y pega el estado de cada nodo y lazo del grafo.
- **Tramo B**: si ningún modelo alojado por Cloudflare da las dos resoluciones, o falta una llave, detente y proponlo en
  la sesión. No cambies de método por tu cuenta.
- **Tramo C**: detente y reporta al tocar el tope, si la GPU solo está en Community Cloud, si un motor no cabe, si falta
  una llave, si el apagado autónomo no se puede armar o si la API no confirma la limpieza. Si un clip no se puede traer
  con su huella, detente antes de borrarlo en RunPod y pregunta. Lo que no se pudo borrar se
  nombra; no se da por limpio.
- **Tramo D**: si falta una calificación, no reveles. Di cuáles faltan y detente. Si una cifra del informe no se puede
  recalcular desde el registro y el libro, no la pongas: di cuál y por qué.
- **Siempre**: una cifra que no se midió es «desconocido», nunca una estimación con cara de dato. Un gate humano se
  espera; no se rodea.

## BLOQUES /goal

Lo que se pega en `/goal` son estos bloques, uno por tramo, **nunca este archivo**. Medidos con `wc -m` el 2026-11-19.

### Tramo A — en seco (2230 caracteres)

```
/goal Recorre el TRAMO A (en seco, US$0) de /home/gsore/code/template/.claude/worktrees/prod_video_a2a/docs/goals/motores-de-video.md. Léelo ENTERO, y la spec que cita; antes de cada edición grande, reafirma en una línea qué nodo del grafo produces. Antes de registrar la spec, trae main: si no trae .claude/specs/017-estratega-360, detente y dilo.
Outcome: la prueba de motores de video queda lista para firmar: spec 018 registrada, plan con C3, regla sellada, 10 escenas sintéticas y un banco (el trío en A2A local) que mide, topa el gasto, se apaga solo, enhebra cada clip por su task_id, enseña su estado y empaqueta a ciegas, probado contra simulados.
Libertad técnica salvo las RESTRICCIONES del archivo; el trío es el punto de partida salvo que el plan pruebe que no encaja. Investiga en fuentes oficiales lo que pide INVESTIGA.
VALIDA: declara tu comando en el primer checkpoint (con npm run verifica:specs y las pruebas del banco); córrelo tras cada cambio grande y pega su salida.
HECHO cuando (el evaluador solo ve esta conversación: pega la evidencia):
- .claude/specs/018-motores-de-video/spec.md difiere de la entrada solo en la línea 1 (Spec 018), su SHA-256 es sha256:e5cbffb1bdca224dff2b709b782ab02febe836ecf6b2c8341bdeff909eec43a0 y verifica:specs está en verde
- PRP-019 y plan.md resuelven las dudas de plan y los cinco puntos del trío, con fuentes, C3 y costo por toma y fotograma; referencia cerrada, ni Wan ni LTX
- la huella de la regla RF-33/34/35 pegada
- las 10 escenas con su declaración RF-2 y las 3 verticales
- el trío en 127.0.0.1 con firmas de tarjeta verificadas; el banco en verde con las siembras N/N (tope predictivo, error del proveedor como fallido, apagado con el orquestador muerto, clip sin hilo, cifra no recalculable); la salida del comando de estado; sin bandera de gasto nada sale a la nube
- el paquete del gate 1 pegado: qué firma el laboratorio y cómo pasa las llaves
- commit y taskset -c 0-3 npm run validate en verde después del commit
- la lista de lo que podría estar mal, resuelta o declarada
RESTRICCIONES: US$0; nada que cobre; ninguna llave en la sesión; no cruces el gate 1.
RED DE SEGURIDAD: si tras 60 turnos no converges, detente y pega el estado de cada nodo y lazo.
```

### Tramo B — fotogramas (1459 caracteres)

```
/goal Recorre el TRAMO B (fotogramas, dentro del tope de 25 USD) de /home/gsore/code/template/.claude/worktrees/prod_video_a2a/docs/goals/motores-de-video.md. Léelo ENTERO, con la spec 018, su plan.md y el PRP-019. Antes de gastar, cita la firma del gate 1 que escribió el laboratorio en la sesión; si no está, detente.
Outcome: las escenas aprobadas tienen su fotograma clave, hecho con un modelo de imagen alojado por Cloudflare, con cada llamada y su costo registrados, y el laboratorio recibe la lista completa para aprobarla.
VALIDA: el comando declarado en el tramo A; córrelo tras cada cambio grande y pega su salida.
HECHO cuando (el evaluador solo ve esta conversación: pega la evidencia):
- la firma del gate 1 citada y las llaves de Cloudflare confirmadas enmascaradas (presente y largo)
- el identificador @cf/ del modelo y su versión
- los 13 fotogramas (10 a 1280×720 y 3 a 720×1280) enseñados, con su resolución medida
- cada llamada en AI Gateway y el costo por fotograma con su origen; el libro de gasto abierto con ese total
- la lista completa (descripción, fotograma y declaración RF-2 de cada escena) entregada para el gate 2
- commit y validate en verde después del commit; la lista de lo que podría estar mal
RESTRICCIONES: las del archivo; ningún clip; ninguna llamada a RunPod; no cruces el gate 2.
RED DE SEGURIDAD: si ningún modelo alojado por Cloudflare da las dos resoluciones, o falta una llave, detente y proponlo en la sesión.
```

### Tramo C — la corrida (1947 caracteres)

```
/goal Recorre el TRAMO C (la corrida, tope 25 USD contando los fotogramas) de /home/gsore/code/template/.claude/worktrees/prod_video_a2a/docs/goals/motores-de-video.md. Léelo ENTERO, con la spec 018, su plan.md y el PRP-019. Antes de gastar, cita la aprobación escrita de la lista (gate 2) que escribió el laboratorio; si no está, detente.
Outcome: los tres motores generan las mismas escenas aprobadas en igualdad de condiciones, cada clip queda medido, registrado y traído aquí, el gasto no pasa de 25 USD y el laboratorio recibe un paquete ciego listo para calificar.
VALIDA: el comando declarado en el tramo A; córrelo tras cada cambio grande y pega su salida.
HECHO cuando (el evaluador solo ve esta conversación: pega la evidencia):
- la aprobación del gate 2 citada y las llaves de RunPod confirmadas enmascaradas (presente y largo)
- GPU, nube SECURE y región leídas de la API; el vigilante del pod armado antes del primer clip, y cómo se comprobó
- versiones y SHA-256 de cada archivo de pesos
- el registro por clip completo (referencia por AI Gateway, demora A2A aparte), fallidos con su reintento, orden por escena; el hilo de cada task_id con 0 clips sin hilo
- la salida del comando de estado al cerrar cada escena
- cada clip aquí con su SHA-256 igual a la de origen
- el gasto tras cada clip (sumando el del tramo B) y el total según lo cobrado
- la API confirma 0 pods y 0 volúmenes, y la comprobación de 24 h queda programada (solo lectura, se borra sola)
- el paquete ciego entregado y la huella de la correspondencia pegada, nunca su contenido
- commit y validate en verde después del commit; la lista de lo que podría estar mal
RESTRICCIONES: las del archivo; tú no calificas ningún clip; nada se publica; solo Secure Cloud.
RED DE SEGURIDAD: al tocar el tope, sin Secure Cloud, si un motor no cabe, si falta una llave, si el apagado autónomo no se arma o si un clip no llega con su huella, detente y reporta antes de borrar.
```

### Tramo D — revelar (1449 caracteres)

```
/goal Recorre el TRAMO D (revelar, US$0) de /home/gsore/code/template/.claude/worktrees/prod_video_a2a/docs/goals/motores-de-video.md. Léelo ENTERO, con la spec 018.
Outcome: el informe RF-36 dice, con la regla sellada antes de ver los clips, si se adopta un motor abierto, y la spec 018 queda cerrada.
VALIDA: el comando declarado en el tramo A; pega su salida.
HECHO cuando (el evaluador solo ve esta conversación: pega la evidencia):
- las calificaciones están completas (N clips × 5 respuestas); si falta una, no reveles: di cuáles faltan y detente
- la huella de la correspondencia es igual a la del tramo C y la de la regla, igual a la del tramo A
- la salida de la comprobación de limpieza de 24 h, o si aún no corrió, la API ahora, con 0 pods y 0 volúmenes
- el informe RF-36 por motor (calificación, distancia a la referencia, costo y tiempo por minuto terminado, fallidos, memoria máxima, licencia y fps), con la recomendación RF-33/34 o la marca RF-35, el gasto final con los fotogramas y lo que la spec pide decir sobre su alcance
- cada cifra del informe recalculada desde el registro y el libro; la trayectoria de la corrida en la línea herramientas, sin la correspondencia, con verifica:trayectorias en verde
- tareas.md marcado; verifica:specs y validate en verde después del commit
RESTRICCIONES: las del archivo; no adoptes, instales ni configures ningún motor.
RED DE SEGURIDAD: si tras 20 turnos no converges, detente y reporta.
```
