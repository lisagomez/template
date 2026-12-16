# Servicio del grafo: en qué quedamos

**Al día al:** 2026-12-16

> Goal compilado el 2026-12-16 con `/goal-compiler`, en `main` por el #446 y **sin lanzar**. Pide traer el grafo de
> Hermes con su historia (servicio Python, `grafo-a2a`, `grafo-gate` y seed completo) y servir los 19 dominios de la
> fuente única. Spec, grafo y bloque `/goal`: `docs/goals/grafo-servicio*`.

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

**Al lanzarlo:**
- Se pega el bloque de `docs/goals/grafo-servicio-goal.txt` (2880 caracteres), nunca el spec.
- Se trabaja en el worktree `.claude/worktrees/grafo-servicio`, rama `grafo/servicio-python`.
- **La carpeta principal todavía guarda las tres copias sin versionar**, idénticas a las de `main`. Hay que borrarlas
  antes de traer `main`: medido el 2026-12-16, git aborta aunque el contenido sea el mismo.
