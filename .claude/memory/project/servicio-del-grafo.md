# Servicio del grafo: en qué quedamos

**Al día al:** 2026-12-26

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
>   veredictos con el grafo caído; clientes, de 0.569 a 0.162 USD. VERDE. Depende del CDC del pin v1.0.8
>   (`docs/goals/hermes-v1-propuestas/cdc-hermes-v1.md`), sin firmar: sin aquel no se despliega. Para ese CDC: la
>   imagen instala plugins de Nous sin pin en cada arranque.
> - **Herramientas mínimas por vertical**: el CDC siguiente, acordado el 2026-12-24. Inventario hecho el 2026-12-26
>   (`docs/goals/hermes-v1-propuestas/inventario-herramientas.md`, rama `grafo/herramientas-minimas`): las dos ven 24
>   herramientas (~12,8 mil tokens) y se recortan con `platform_toolsets` + `agent.disabled_toolsets`, por grupo y no
>   por herramienta. Ese día el laboratorio decidió: Telegram sale de las verticales y el canal será Ágora (spec 030,
>   su propio CDC con C3 y C4); quedan solo negocio y clientes; negocio pierde la terminal. Propuesta: plataformas
>   `cli` y `cron`; negocio con `file`, `skills` y `grafo` (9 herramientas, ~2,8 mil); clientes con `file` y `grafo`
>   (6, ~1,6 mil). Los crons no corren hasta conectar Ágora: vivían en el servidor de Hetzner, que el laboratorio ya no
>   usa (el 26/12 no respondía a nada; falta que confirme si está borrado; si sigue encendido, `hermes/pausa-crons.sh`).
>   Hermes y el grafo NO van a Cloudflare (sin disco, se duerme, sin redes entre contenedores): VPS con Docker, se
>   decide al conectar Ágora. Hecho el 26/12: `hermes/config.herramientas.<vertical>.yaml`, `SKILL.md` protegido y
>   `skills.write_approval` en la gobernanza, `AGENTS.md`/`MEMORY.md` de las dos (punto 4 aplicado: sin CLI-first en
>   clientes), la corrida mide la superficie antes de gastar y cuenta lo que vio el modelo, ensayos en verde y la
>   propuesta `cdc-herramientas-minimas.md`. Corridas 7 y 8 el 26/12: 9 y 6 herramientas vistas, 0 de 18 veredictos
>   con el grafo caído, ~10,9 mil y ~8,3 mil tokens por vuelta (antes ~19 mil), 0.092 y 0.087 USD. Falta: el veredicto
>   del laboratorio, el commit, el `validate` y la firma.
> - **Terminar de construir el trío**: pendiente desde el 2026-12-26, a pedido del laboratorio. `tools/trio` está en
>   laboratorio con el departamento de landings; faltan el de software (motor con shell = CDC aparte), desplegarlo (C3
>   y C4), decidir qué pasa con el de Hermes OS y aprobar la spec 031. Negocio le hablará por un puente MCP con token
>   de solo `pide`/`responde`/`traza`, no por terminal.
> - **La opinión propia cuando no hay regla**: abierta desde la corrida 3; en la 4, una recomendación y una ley
>   nombrada de memoria; en la 6, «no autorizo el envío». Lo decide el laboratorio.
> - ~~La ruta REST desde las verticales~~: cerrada con el #460 (fusionado el 2026-12-21). Sí existía: la vertical
>   compartía red con el grafo, leía sin token y para evaluar recibía 401; el #455 decía que no existía. Opción A: cada
>   vertical ve solo su puente y el grafo sale de `interna` (medido en `f19`), con la revisión 1 de la AISIA firmada el
>   2026-12-21 y la guía «Cómo llamarlo» de `GRAFO.md`, probada en vivo. Abierta: la alternativa B (token para leer),
>   sin decidir.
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
