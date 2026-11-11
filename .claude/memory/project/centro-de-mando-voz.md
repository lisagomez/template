# Centro de mando por voz: mergeado en #268 y #269

**Al día al:** 2026-10-18

> Goal CONSTRUIDO el 16/10 en worktree centro-de-mando-voz (rama voz/centro-de-mando, 0b64fa0): CDC firmado, validate 32/32, mergeado en #268 (c4aa5d0); puntos 3, 5 y 6 firmados en voz/pendientes-cdc (2d827cc), mergeados en #269 (8de562f); punto 4 (Silero en el navegador) firmado el 17/10 y mergeado en #270 (9275e88); decisiones del laboratorio, Jev aparte y hallazgos de seguridad de business-os
>
> Su línea del índice decía: 16/10: CDC firmado, validate 32/32, mergeado en #268 (c4aa5d0); puntos 3, 5 y 6 firmados el 16/10 en voz/pendientes-cdc (2d827cc, validate 32/32), mergeados en #269 (8de562f); punto 4 (Silero en el navegador) firmado el 17/10 y mergeado en #270 (9275e88); worktrees centro-de-mando-voz y silero-navegador BORRADOS el 17/10, con sus ramas; OpenRouter tope US$1 + enrutador, Jev aparte; bucket público y ESC en business-os avisados

**Construido el 2026-10-16** (sesión dc98a50c): commits `df864ad` + `7d72e9b` en la rama, **sin push**.
`validate` 32/32 sobre `7d72e9b` (re-corrido en la sesión siguiente: el log original se perdió al cerrar).
Suites voz 98, dictado 150, bucle-voz 77. Órdenes p50 644/p95 802 ms; cerebro 1895/2644; interrupción
16/16, p50 208 ms; gasto US$0.0266. **CDC firmado el 16/10** (puntos 1 routing `voz` y 2 prompt v3; commit
`0b64fa0`, validate 32/32, árbol `27011cff97a1`). Los puntos 3-6 de la propuesta (skill global de dictado, Silero,
spec 012, AGENTS.md) quedaron FUERA, cada uno a su entrada. **PR #268 MERGEADO** el 16/10 (`c4aa5d0`); abierto el 16/10 (push hecho; descripción = primer commit, dice aún «CDC pendiente de firma»). Pendiente: merge; poner al día los docs
que aún dicen «sin firmar» (propuesta de la rama: no borrarla, la cita la entrada); trailer Co-Authored-By de
`0b64fa0` partido en dos líneas por la terminal (cosmético).

**Puntos 3, 5 y 6 FIRMADOS el 16/10** («capa A basta»), en el worktree `.claude/worktrees/voz-pendientes` (BORRADO tras el merge, con su rama local; `~/bitacora-cdc.md` apunta de nuevo a la copia principal), rama
`voz/pendientes-cdc` desde `c4aa5d0` (sin upstream: el push va con `-u`). Commits `1bcbdb4` (docs al día),
`38b31a9` (spec 012-voz + rama de voz en AGENTS.md, +231 tokens → 6,578/8,000) y `2d827cc` (bitácora, 3 entradas).
`validate` 32/32 tras `2d827cc`, árbol `70c164052982`. Skill global `dictado` línea 67 APLICADO al firmar (copia
previa en el scratchpad de la sesión fa26410e). Punto 4 (Silero en el navegador):
fase aparte, falta corpus con ruido de sala. PR #269 MERGEADO el 16/10 (`8de562f`). El skill dictado decía «la dueña»: CDC firmado el 18/10
(rama `gobernanza/dictado-laboratorio`, mergeado en #273, `c62dad2`; worktree y rama local borrados), ver [decir-laboratorio-no-duena](../feedback/decir-laboratorio.md).

**Punto 4 (Silero v6.2 en el navegador) FIRMADO el 17/10** («capa A basta»), worktree
`.claude/worktrees/silero-navegador`, rama `voz/silero-navegador`: `fbfc165` (el cambio) + `371ce77` (bitácora).
`validate` 32/32 tras `371ce77`, árbol `00fb673c81e4`. **PR #270 MERGEADO el 17/10 (`9275e88`).** Eco arreglado en
dos partes (puerta de nivel en la app + subida lenta de la pérdida en `bucle-voz`, 78 pruebas): 0 de 6
auto-interrupciones. Abierto: «para» con cafetería a 10 dB 4 de 8; sin sala ni micrófono reales. Worktree y rama
local BORRADOS el 17/10, y la rama remota también. `~/bitacora-cdc.md` ya apunta a la copia principal; `~/propuesta-cdc.md` borrada.
Ese día el clasificador de auto mode me negó anexar la firma, el commit de la firma, el `validate` y hasta leer el
diff de la bitácora: los corrió el laboratorio con `!` (ver [firma-cdc-la-escribe-el-laboratorio](../feedback/firmar-un-cdc.md)).

Compilado con `/goal-compiler` el 2026-10-15 desde `main` (`26d944d`). Forma LOOP.
Worktree `.claude/worktrees/centro-de-mando-voz` (BORRADO el 17/10 con su rama local y la remota: estaba entero en main), rama `voz/centro-de-mando`, `npm ci` real hecho;
spec sin commit en `docs/goals/centro-de-mando-voz.md` (entra en el primer commit del goal, con
inventario). Bloque `/goal` de 1 989 caracteres.

Decidido por el laboratorio: (1) se construye en el template; business-os recibe solo una propuesta
escrita (su repo es de solo lectura, ahí trabaja otra sesión); (2) cerebro OpenRouter con versión
fijada y tope US$1, con un enrutador intercambiable delante (línea base local) para que las órdenes
cortas no pasen por el LLM; (3) Jev de TypeSafe queda fuera del HECHO, como candidato «no medido».

Jev (revisado el 15/10): modelo de decisiones tipadas (choice/score/noul/box), no genera texto; sirve
de enrutador, no de cerebro. En contra: inglés primero, retención cero solo en plan empresarial,
acceso anticipado, cifras del fabricante. Versiones fijables `jev-1.14.0`/`jev-1.13.0`. Sin llave aquí.

Saldo al 15/10: cuenta OpenRouter US$2.59, llave US$3.30 de margen sobre su tope de US$15.

**Hallazgos de seguridad en business-os-new (749d89e), avisados, no arreglados:** `VoiceInput` sube
cada nota de voz a un bucket PÚBLICO `chat-audio` con nombre predecible antes de transcribir; ESC en
el HUD manda `sessionId: null` y puede abortar TODAS las sesiones del daemon; `sessions/[id]/messages`
escribe con `service_role` sin comprobar dueño.

**Why:** el análisis cruzado costó dos agentes y ~35 min; lo esencial está en el spec.
**How to apply:** si se lanza, pegar el bloque (no el spec), con effort alto, desde una sesión con la
llave y el saldo revisados. Ver [calendario-goal](../project/calendario.md) (mismo patrón), [tools-dictado-en-que-quedamos](../project/dictado.md),
[sgi-app-iso-saldo-openrouter](../project/sgi-app-iso.md), [rama-nueva-con-otra-sesion-activa](../feedback/rama-nueva-en-worktree.md).
