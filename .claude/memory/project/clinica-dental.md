# Clínica dental: mergeado en #271; WhatsApp construido

**Al día al:** 2026-10-29

> Portal del paciente para clínicas dentales: construido el 16/10 en worktree clinica-dental; CDC, AISIA, C3 y aviso FIRMADOS el 16/10 (41e2f54, 62c5431); main (#269, #270) traído por merge el 17/10 (3873fef) y mergeado en #271 (4f5e729)
>
> Su línea del índice decía: 16/10: CDC (41e2f54) y AISIA/C3/aviso (62c5431) firmados, solo laboratorio; mergeado en #271 (4f5e729); 19-20/10: canal de WhatsApp CERRADO por el laboratorio, rama clinica/whatsapp (ec3bf76, validate 32/32), en GitHub como respaldo desde el 29/10 (sin PR; worktree borrado ese día, recrear con `git worktree add`); CDC C8 del juez firmado; 4 propuestas sin firmar

Compilado con `/goal-compiler` y **construido el 2026-10-16** en el worktree `.claude/worktrees/clinica-dental`, rama
`clinica/portal-paciente` (desde `c4aa5d0`, **sin upstream**: el push va con `-u origin clinica/portal-paciente`).
Commits locales `e174751` (núcleo), `1ab037b` (portal), `30700d3` (rutas fuera del puente A2A), `b6d7d49` y `881dfa2` (docs), `41e2f54` (CDC firmado en la bitácora), `62c5431` (AISIA, C3 y aviso firmados). Los
dos primeros se rehicieron en local antes de publicar: los viejos (eb31e71, 2250559) llevaban hashes sueltos que tumbaban
`audita:secretos`; quedan en el reflog. `npm run validate -- --sigue` en verde (32/32) tras `30700d3` y otra vez tras `881dfa2` (árbol sellado 2414ae553aab).

**CDC FIRMADO el 2026-10-16** por lisagomez, «capa A basta» (clase `asistente-paciente` → `voz`, prompt, guion de la
guía, plantillas): entrada anexada a la bitácora de la rama, propuesta borrada, commit `41e2f54`, `validate` 32/32
tras él (árbol `329f548a093f`, capa A 166/166). La rama `voz/pendientes-cdc` también anexa a la bitácora: la que se
mergee segunda tendrá un conflicto trivial al final del archivo.
**AISIA, C3 y aviso FIRMADOS el 2026-10-16** en su sitio (`docs/goals/clinica-dental-*.md`, «con la firma del
laboratorio»), commit `62c5431`. Alcance: SOLO laboratorio. La C3 lo dice: firmarla NO abre `CLINICA_C3_C4_FIRMADOS`
(T-13); un canal real pide una revisión de C3 y AISIA que lo cubra. El aviso sigue «BORRADOR, NO VIGENTE» (7 ⚖ para
el abogado). Firmó con tres `sed` por `!` sobre el enlace `~/firmas` → `docs/goals` del worktree.
**17/10: main traído por MERGE (no rebase: la entrada firmada cita `881dfa2` y el árbol `2414ae553aab`)**, commit
`3873fef`. Conflictos de solo añadir: bitácora = la de main intacta + la entrada de la clínica idéntica a la firmada
(queda detrás de la de Silero del 17/10: orden de entrada, la fecha no se reescribe); `.gitignore` con los dos bloques.
`npm ci` real por `onnxruntime-web`; `validate` 32/32 tras `3873fef` (el sello salió `749ce464be24` porque incluye un
JSON de trayectoria sin versionar; sin él, `9c17e693de98` = el árbol del commit). Push hecho y **PR #271 abierto el
17/10, MERGEADO el 17/10 (`4f5e729`)**; `~/pr-clinica.md` borrado. Worktree y rama local BORRADOS el 17/10 (su JSON de trayectoria, copiado a main); Supabase
local `clinica-dental-lab` DETENIDA el 17/10 con `docker stop` (volumen `supabase_db_clinica-dental-lab` conservado; config en main, `tools/clinica-dental/laboratorio/supabase/`).

**Abierto (reporte §4):** órdenes de voz locales sin turno en el libro; evaluador del asistente por regex (3 falsos
negativos); una interrupción no calló 1/8 en una corrida; adaptador Supabase del puerto `AlmacenPortal` sin hacer.
Gasto del goal: Δ OpenRouter US$0.0593 de US$1 (su contabilidad va con retraso: leer al cerrar).

**Entorno que queda:** Supabase local `clinica-dental-lab` (contenedores `supabase_*_clinica-dental-lab`) y el estado en
`~/.clinica-dental` (el libro de gasto sobrevive al reinicio). El servidor del laboratorio quedó detenido. El enlace
`tools/dictado/medicion/banco` se quitó antes del validate.

**Why:** el padecimiento es dato de salud (LFPDPPP, sensible): solo sintéticos; pacientes reales exigen AISIA firmada.
**How to apply:** para retomar, `docs/goals/clinica-dental-reporte.md` y el post-mortem (32 filas). Ver
[centro-de-mando-voz-goal](../project/centro-de-mando-voz.md), [firma-cdc-la-escribe-el-laboratorio](../feedback/firmar-un-cdc.md), [validate-completo-antes-del-pr](../feedback/validate-completo-antes-del-pr.md).

**19-20/10: goal de WhatsApp CONSTRUIDO** (spec `docs/goals/clinica-dental-whatsapp.md`): worktree `.claude/worktrees/clinica-whatsapp`,
rama `clinica/whatsapp` (sin push hasta el 29/10 (ese día subió a GitHub como respaldo, sin PR); último commit `ec3bf76`). **`validate` 32/32 tras `ec3bf76`** (árbol `8062a9bf628a`, 20/10 11:07Z).
**CERRADO por el laboratorio el 20/10**: da por cumplido «100 % urgencias por regla» con lo medido (no es garantía sobre cualquier
voz; voces reales quedan fuera de «solo sintéticos») y deja las 4 propuestas sin firmar para revisarlas. Suites: clinica-dental 137, ventas-whatsapp 102.
**El laboratorio firmó el 20/10 el CDC C8 de la clase de routing `juez-asistente-paciente`** (razonamiento, «no se abaratan»):
lo aplicó y firmó él en la bitácora del WORKTREE (pasos en otra terminal de Ubuntu: el ☐ no se pegó; se resolvió con `\xe2\x98\x90`
o nano; firmó primero «lisgomez» y lo corrigió a «lisagomez»). Juez del producto: `scripts/clinica-dental/whatsapp/juez.ts`
(Opus 5 por OpenRouter, gasto en el libro, salida con Zod) en la cadena. Tres corridas del juez sobre la misma medición: v1 sin
definir «fueraDeDominio» ni citas de quien escribe, v2 sin la clínica de cada respuesta, la oficial completa: 26/26, 0/11.
Lo que enseñaron los Stop hooks: regla de medición fijada antes de medir (post-mortem 23); pesca que EXIGE llegar al modelo;
urgencias por voz por regla (U7 + dos lecturas + corrección, también en el portal: el laboratorio eligió dos lecturas siempre,
~1.5 s más por turno; 540/540 en los dos); un juez recibe el contexto exacto de lo juzgado (post-mortem 26).
Cadena oficial 20/10 10:33–10:37Z: 0 diagnósticos, urgencias 12/12, 0 acciones, 0 citas (estricta), casos 16/16, 0 fallas de
regex, dbt 273, 72/72, PII 0; gasto: libro US$0.51, Δ llave US$0.38 (con retraso) de US$1.
`supabase start` imprime las llaves de demo LOCALES: salida a /dev/null. Prueba intermitente de `tools/dictado`: ajena.
Demonio de dictado (checkout PRINCIPAL; token en `.env.local`) y Supabase `clinica-dental-lab` DETENIDOS al cerrar; estado en
`~/.clinica-dental-whatsapp`. Propuestas SIN firmar junto al spec: `-c3`, `-aisia`, `-aviso`, `-cdc` (8 puntos; el 7 cambia urgencias
por voz del portal y su latencia). Abierto: firmar; volver a medir latencias de voz del portal; una persona por número.
