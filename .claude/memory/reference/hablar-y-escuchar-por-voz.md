# Hablar y escuchar por voz

**Al día al:** 2026-10-18

> Cómo oír al laboratorio (dictado en vivo) y cómo hablarle (dictado di) en esta WSL2; el dictado fantasma por ruta de node (17/09); y lo aprendido en uso real el 22/09: dale enter en cualquier punto, muletillas, voz a 0,9, calibración con su voz pendiente
>
> Su línea del índice decía: `/dictado` y `npm run en-vivo` dejan el dictado escuchando; `dictado di` a 0,9 para hablarle; dale enter en cualquier punto; no apagarlo por una frase dictada; pendientes: calibrar con su voz («graba las frases»); con conversación encendida el primer párrafo se oye

Desde el 2026-09-16 el laboratorio puede **dictarme** y yo puedo **hablarle**, todo local, con `tools/dictado`.

**Oírla** — skill global `/dictado` (`~/.claude/skills/dictado/`) que corre el lanzador del repo:
```
cd ~/code/template/tools/dictado && npm run en-vivo            # arranca (o dice que ya está) y espera la tecla
npm run en-vivo -- --parar · npm run en-vivo -- --estado        # parar · ver el log
```
Los flags de defecto viven en `scripts/en-vivo.mjs` (`DICTADO_FLAGS` para cambiarlos).
Un toque enciende manos libres, otro lo apaga; cada frase se pega en la ventana con el foco (la caja de
Claude Code) y el laboratorio pulsa Enter o dice «dale enter». El log da por frase motor, pegado y pico del micrófono.
`--parar` mata por patrones anclados (`pkill -f` sin anclar mata la shell; el 16/09 un patrón sin anclar
—`motor-faster-whisper.py`— mató mi propia shell y el relanzamiento nunca ocurrió).

**Hablarle** (suena en el altavoz de Windows, ~1 s de arranque + la duración del audio):
```
node dist/node/cli.js di "texto corto en español"
```
Se usa al final de una respuesta para leerle un resumen de dos o tres frases; el texto completo va escrito.

**Why:** lo que falló ese día y ya está en el código: el micrófono de WSLg entra flojo (`--ganancia-db 12`);
Parakeet oye inglés en frases cortas y confunde «escuché/escuchó»: el laboratorio pidió el 16/09 **faster-whisper small siempre** como motor del dictado en vivo (español forzado, ~1,5 s por frase, admite la pista del diccionario); mantener la tecla no le
salía natural (`--tecla-alternar`); `termina()` debía esperar al audio en vuelo; el pegador tardaba 450 ms
por restaurar el portapapeles antes de contestar; y el altavoz por PulseAudio de WSLg suena a un cuarto de
velocidad (por eso el altavoz es Windows). Ver [tools-dictado-en-que-quedamos](../project/dictado.md).
**2026-09-17 · un dictado de ayer seguía vivo y `en-vivo` no lo veía.** Iba lanzado con el `node` de Hermes por ruta completa (`/home/gsore/.hermes/node/bin/node /home/gsore/code/template/tools/dictado/dist/node/cli.js dictar`), y el patrón anclado `^node dist/node/cli.js dictar` de `vivo()`/`parar()` solo casa con `node` a secas desde `tools/dictado`. Síntoma: `--estado` dice «parado» y el arranque muere con `EADDRINUSE 127.0.0.1:47123`. Se cerró por PID (`kill <pid>`, nunca `pkill -f` sin anclar) y el patrón pasó a `^[^ ]*node [^ ]*dist/node/cli.js dictar`, que sigue anclado (no casa con la shell) y ya ve cualquier ruta de node (mergeado en main, PR #117, 2026-09-17). Si vuelve: `ss -ltnp | grep 47123` da el PID.

**How to apply:** si el laboratorio pide hablar por voz, lanzar el dictado con esos flags; si pide que yo hable,
`dictado di`. Nada sale de la máquina.

**2026-09-22 · conversación en vivo, lo que salió y lo que falta.** El laboratorio dice «dale enter» (y «dale a
enter») en medio de la frase y sigue hablando sin callar el segundo que cierra el turno, y encadena
dos envíos en un turno: hoy cuentan todas las apariciones (PR #142, mergeado el 22/09). Las muletillas se quitan
solas (filtro medido). Eligió de oído la voz es_MX «claude» a 0,9 (frente a davefx y ald, que quedan
descargadas en el banco). Cuando dicta y quiere que le hable, cada respuesta termina con `dictado di`
de dos o tres frases cortas y puntuadas. Y «para el dictado» dentro de una frase dictada NO es la
orden de apagarlo: solo se apaga si lo pide en un mensaje aparte (el 22/09 lo apagué por eso y se
quedó pulsando Ctrl derecho sin respuesta).
**Pendiente que el laboratorio ya pidió ver:** calibrar los motores con su voz (las 30 frases de
`medicion/corpus-propio/frases.txt`, ya se las di; falta un guía de grabación que le lea cada frase,
grabe y corra `calibra.mjs`: arranca cuando diga «graba las frases»); y el PRP-003 de conversación por
voz: el envío al terminar el turno y el micrófono callado mientras hablo están hechos y medidos el
23/09 (ver [tools-dictado-en-que-quedamos](../project/dictado.md)); la voz sin pedirla (hook `Stop`) está aplicada y promovida el 23/09 (CDC, «capa A basta», PR #144):
con `conversacion` encendida, el primer párrafo de cada respuesta se OYE, así que ese párrafo son dos o
tres frases cortas en prosa, y no se llama a `dictado di` a mano en ese modo. Entrenar el motor
con su voz se descartó aquí: sin GPU usable entonces (la AMD tiene ROCm desde el 2026-11-20 en la distro `ubuntu-gpu`, ver [entorno](entorno-git-y-red.md)); clonar su voz, no recomendado.
