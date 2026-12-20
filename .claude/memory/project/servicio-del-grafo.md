# Servicio del grafo: en qué quedamos

**Al día al:** 2026-12-20

> **Construido y en `main` por el #448** (fusionado el 2026-12-20). `grafo/` es un sistema de la casa: sirve los 19
> dominios en 0.4.0, responde lo mismo que el motor TS y guarda en su propio Postgres. Tiene A2A y MCP por vertical y
> el CLI `grafo-pp-cli`. Documento maestro: `grafo/GRAFO.md`. Reporte: `docs/goals/grafo-servicio-reporte.md`.
> El laboratorio firmó el 2026-12-17 los cinco CDC, la AISIA con su C3 dentro (`AISIA-grafo.md`) y la excepción de la
> constitución. El índice de lo firmado está en `docs/goals/grafo-servicio-propuestas/indice.md`.
>
> **Abierto:**
> - **El CDC del CI.** El commit `0a21e064` puso `uv 0.13.12` en el trabajo `resto` de `gates.yml` y dijo «el PR no
>   se fusiona hasta firmar su entrada en la bitácora». Se fusionó con el #448 **sin esa entrada**: ni firmada ni
>   redactada en `main`. Es el mismo hueco del 2026-11-28 (`aprendizajes-gobernanza.md`). Falta redactarla y que el
>   laboratorio la firme.
> - **El incidente del 2026-12-16**, por las claves de prueba que quedaron en la transcripción (`INCIDENTES.md`). Ya
>   está su gate, `prueba:grafo`; faltan su caso C2 y su aprendizaje, y los dos son CDC.
> - **La conversación con un modelo real** quedó «no medido» (decisión del 2026-12-17). Antes de producción hace falta
>   una corrida con un modelo real y el grafo caído.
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
