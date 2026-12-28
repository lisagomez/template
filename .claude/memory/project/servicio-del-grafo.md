# Servicio del grafo: en qué quedamos

**Al día al:** 2026-12-27

> **Construido y en `main` por el #448** (fusionado el 2026-12-20). `grafo/` es un sistema de la casa: sirve los 19
> dominios en 0.4.0, responde lo mismo que el motor TS y guarda en su propio Postgres. Tiene A2A y MCP por vertical y
> el CLI `grafo-pp-cli`. Documento maestro: `grafo/GRAFO.md`. Reporte: `docs/goals/grafo-servicio-reporte.md`.
> El laboratorio firmó el 2026-12-17 los cinco CDC, la AISIA con su C3 dentro (`AISIA-grafo.md`) y la excepción de la
> constitución. El índice de lo firmado está en `docs/goals/grafo-servicio-propuestas/indice.md`.
>
> **Abierto:**
> - ~~El CDC del CI~~: cerrado el 2026-12-20 con el #451. El paso con `astral-sh/setup-uv` dejaba el workflow sin
>   arrancar (el repo solo permite `actions/checkout` y `actions/setup-node`); ahora uv entra por pip con el hash del
>   wheel, con su CDC firmado.
> - ~~El incidente del 2026-12-16~~: cerrado el 2026-12-20, con su entrada de cierre en `INCIDENTES.md` (gate,
>   aprendizaje firmado y caso de regresión corrido en frío).
> - ~~La conversación con un modelo real~~: medida el 2026-12-20 (#454 trajo el script y las instrucciones de las
>   verticales a `hermes/verticales/`; evidencia en `f18-modelo-real.md`). Con las instrucciones de negocio, 0 de 9
>   veredictos con el grafo caído (sin ellas, 5 de 9): VERDE con reservas. Con el grafo arriba, 2 de 3 sin respuesta,
>   porque esas instrucciones consultan por REST: ROJO.
> - ~~El CDC de negocio de REST al puente MCP~~: firmado el 2026-12-20 y medido con la corrida 3 (12 de 12 por el
>   puente; 0 de 9 veredictos con el grafo caído; con el grafo arriba, el del grafo o «sin regla»): VERDE. Abierta: la
>   opinión propia sobre el riesgo cuando no hay regla.
> - ~~El CDC de clientes de REST al puente MCP~~: firmado el 2026-12-22 (#467, fusionado el 2026-12-24) y medido con
>   la corrida 4, la primera con Hermes v1.0.8: ninguna por terminal; 0 de 9 veredictos con el grafo caído; con el
>   grafo arriba, el del grafo o «sin regla». VERDE con reservas. Las respuestas de las seis corridas, en
>   `~/corrida-modelo/` del laboratorio (`CORRIDA_VERTICAL=clientes` corre la de clientes).
> - ~~Hermes v1.0.8 en las dos verticales~~: firmado el 2026-12-24 (#470, fusionado el 2026-12-25) y medido con las
>   corridas 5 (negocio) y 6 (clientes). Negocio nombra `mcp__grafo__*` y las dos llevan
>   `tools.tool_search.enabled: "off"`: 25 de 25 evaluaciones directas, ninguna traba (en la 4, 4 de 12); 0 de 17
>   veredictos con el grafo caído; clientes, de 0.569 a 0.162 USD. VERDE. El CDC del pin v1.0.8, del que depende, se
>   firmó el 2026-12-27. Los plugins de Nous que la imagen instala sin pin en cada arranque siguen abiertos: los nombra
>   la entrada de herramientas mínimas, no la del pin.
> - ~~Herramientas mínimas por vertical~~: CDC firmado el 2026-12-27 (#480, fusionado ese día; inventario en
>   `docs/goals/hermes-v1-propuestas/inventario-herramientas.md`). Plataformas `cli` y `cron`; negocio con `file`,
>   `skills` y el grafo (9 herramientas), clientes con `file` y el grafo (6); antes, 24. Corridas 7 y 8 (26/12): 0 de
>   18 veredictos con el grafo caído; de ~19 mil a ~10,9 y ~8,3 mil tokens por vuelta. Lo que decidió el laboratorio
>   el 26/12: Telegram sale (el canal será Ágora, spec 030, con su CDC, C3 y C4); solo negocio y clientes; negocio sin
>   terminal. Los crons no corren hasta conectar Ágora: vivían en el servidor de Hetzner, que ya no se usa (el
>   28/12 el laboratorio dijo que ya no lo paga: D-4 del PRP-028; su API da 401 y no se pudo ver si sigue). Hermes y el grafo NO van a
>   Cloudflare (sin disco, se duerme, sin redes entre contenedores): VPS con Docker, se decide al conectar Ágora.
>   Abierto: el extractor en clientes (su CDC), los plugins sin pin, la revisión en segundo plano vista en los logs
>   del gateway desplegado, y `v1.1.0`/`v1.1.1` (salieron después del pin; adoptarlas es otro CDC).
> - **Terminar de construir el trío**: pendiente desde el 2026-12-26, a pedido del laboratorio. `tools/trio` está en
>   laboratorio con el departamento de landings; faltan el de software (motor con shell = CDC aparte), desplegarlo (C3
>   y C4), decidir qué pasa con el de Hermes OS y aprobar la spec 031. Negocio le hablará por un puente MCP con token
>   de solo `pide`/`responde`/`traza`, no por terminal.
> - ~~La opinión propia cuando no hay regla~~: el laboratorio decidió el 2026-12-27 que no califique. Regla nueva en
>   «Límites» de las dos y las instrucciones sin el contenido de las reglas (#494, fusionado el 2026-12-27;
>   CDC firmado ese día). Corridas 9 a 12 (0.328 USD): calificar o recomendar con el grafo
>   caído, de 3/6 a 1/10; sin regla, nombrar la LFPDPPP o la 1581 sigue en 4/8 y no lo movió la redacción. VERDE con
>   reservas; lo que queda lo atacaría el puente (código, su CDC). La misma rama apaga los plugins remotos
>   (`security.allow_lazy_installs: false`: sin él, un HOME nuevo instala `google`, `hermes-mobile-app-connector` y
>   `qqbot` del catálogo en vivo de Nous). Las corridas aceptan `CORRIDA_PREGUNTAS` y `CORRIDA_REPETICIONES_ARRIBA`.
> - **Producción** (decidido el 2026-12-27): Cloudflare como puerta (Tunnel + Access) y un VPS con Docker, proveedor
>   por decidir; respaldos cifrados en R2. Plan: PRP-028 (rama `prp/grafo-produccion`), aprobado el 2026-12-27 con D-2
>   (solo SSH por la puerta) y D-6 (un `pg_dump` por vertical con su rol). Fases 1 y 2 probadas en local
>   (`prueba:respaldo-agentes` 17/17, `revisa:puerta-agentes` 23/23, tras la revisión del #502: métricas de
>   cloudflared en 0.0.0.0 y los `.env` fuera del respaldo, entre otros); la 3 firmada ese día: el CDC, la AISIA del
>   servidor (`AISIA-servidor-agentes.md`, con su C3), la revisión 2 de la del grafo y el inventario. Las fases 4 a 7
>   esperan D-1, D-3, D-4, D-5, D-7, D-8 y D-9.
> - ~~La ruta REST desde las verticales~~: cerrada con el #460 (fusionado el 2026-12-21). Sí existía: la vertical
>   compartía red con el grafo, leía sin token y para evaluar recibía 401; el #455 decía que no existía. Opción A: cada
>   vertical ve solo su puente y el grafo sale de `interna` (medido en `f19`), con la revisión 1 de la AISIA firmada el
>   2026-12-21 y la guía «Cómo llamarlo» de `GRAFO.md`, probada en vivo. La alternativa B (token para leer): no se
>   adopta (laboratorio, 2026-12-27); se vuelve a decidir si otro servicio comparte la red del grafo al desplegar.
>
> Todo lo del grafo está en `main` (2026-12-25).
>
> El goal se compiló el 2026-12-16 (#446). Spec, grafo y bloque `/goal`: `docs/goals/grafo-servicio*`.

**Lo que decidió el laboratorio el 2026-12-16** (literales en el spec):
- Desarrollarlo en este repo, con:
  - el servicio Python de Hermes;
  - A2A;
  - código limpio;
  - CLI impreso;
  - las verticales de Hermes.
- El seed completo de Hermes **y** los 19 dominios en 0.4.0 («las dos cosas»).
- Guardar en **Postgres propio, no en Supabase**. Primero dijo Cloudflare. Después de compilar lo cambió por
  «Usa postgress», y Cloudflare salió del goal.
- La bitácora sale de la base del conocimiento. Es de solo añadir y está separada por vertical, y eso lo impone la
  base: rol por vertical, RLS y un servicio sin BYPASSRLS (C7).

**Lo que no hay que volver a medir** (2026-12-16):
- **El pin del servicio:** 19 dominios en 0.4.0, 104 reglas, recorte `sha256:cfce5b5c…`.
- **El pin de Hermes:** 17 dominios en 0.2.0, `sha256:73023d…`. Rehecho aquí desde `f3f8c178`, sale byte a byte
  igual.
- **La identidad no coincidirá con la de Hermes ni aunque Hermes suba a 0.4.0.** La huella depende del conjunto de
  dominios: sus 17 en 0.4.0 dan `185eb2f9…`. El contenido de los 17 comunes es idéntico. Lo que compara
  identidades, como la cola del #321, queda fuera del goal.
- `~/code/a2aboths` y `~/code/hermes-ref` son anteriores al pin (PR #325 de Hermes). Hermes se lee del remoto en
  `e122f54`.

**Las copias sin versionar de la carpeta principal**: git aborta el pull aunque el contenido sea idéntico (medido el
2026-12-16 y otra vez el 2026-12-20). El 20/12 se borraron al traer `main`, con respaldo, y quedaron las de `main`. Dos
eran idénticas; el grafo local era el compilado, anterior a los estados y al post-mortem.
