# tools/dictado: en qué quedamos

**Al día al:** 2026-10-18

> tools/dictado: prueba en vivo HECHA (16/09); defectos desde el 21/09; PRP-003 conversación por voz: fases 1-2 mergeadas (PR #143) y fase 3 (hook Stop + skill) aprobada y promovida el 23/09 (PR #144, «capa A basta»); pendientes empaquetar 0.2.0, prueba en vivo y fase 4; cómo se prueba en sesión
>
> Su línea del índice decía: prueba en vivo HECHA el 16/09; defectos desde el 21/09; PRP-003 fases 1-2 mergeadas (PR #143), fase 3 hook Stop + skill promovida el 23/09 (PR #144, «capa A basta»); pendientes: empaquetar 0.2.0, prueba en vivo, fase 4; cómo probar en sesión

`tools/dictado/` (PR #109, 2026-09-16) cerró el GOAL `docs/GOAL-dictado-wsl2.md`. **La prueba en
vivo con el laboratorio está hecha** el 2026-09-16 (casos a y b rellenados en `docs/SDD-dictado.md` §6:
dictó a Claude Code y al Bloc de notas). No volver a darla por pendiente.

**Defectos vigentes (PR #139, 2026-09-21):** ya no son los flags de la memoria del 16/09. Salen de
`DICTADO_DATOS/ajustes.json` (`dictado ajustes` los enseña con su origen): motor **parakeet** con
**faster-whisper:small de respaldo** (`respaldo: auto`, solo repite si el idioma no cuadra), ganancia
**0 dB** (+12 saturaba a −0,7 dBFS el 19/09), silencio **1000 ms** (700 partía el 6,7 % de las frases),
pegar por portapapeles. `en-vivo` fija encima `--modo manos-libres --tecla --tecla-alternar --icono`.
El skill global `~/.claude/skills/dictado/SKILL.md` aún cita los flags viejos en «Reglas»: manda el script.

**Cómo se prueba en una sesión:** `cd ~/code/template/tools/dictado && npm run en-vivo` (arranca en
~2 s, dice «tecla global conectada» y el pid). Un toque de Ctrl derecho enciende manos libres, otro
lo apaga; cada frase se pega en la ventana con el foco ~1,5 s después de callar. Confirmar con
`npm run en-vivo -- --estado` (líneas `✓` con texto, motor y pico). El demonio de transcripción no
arranca sin `DICTADO_MOVIL_TOKEN`; solo afecta a las rutas web, no al dictado de escritorio.

**PRP-003 conversación por voz (PR #143, mergeado el 2026-09-23):** fases 1 y 2 HECHAS y
MEDIDAS (`tools/dictado/medicion/mide-conversacion.mjs`, informe en `corpus-propio/conversacion-2026-09-23.md`):
`envioMs` = 1500 ms (0 falsos envíos con pausas de hasta 2 s; 2000 aguanta 3 s), y mientras habla el
agente solo se cierra la PUERTA LÓGICA del audio (no se para ffmpeg: no añadía seguridad y costaba
~210 ms), 0 fugas de la voz en 70 respuestas, primer audio 60 ms, puerta a 150 ms. `dictado di` delega
en el `dictar` en marcha por 127.0.0.1:47126 (`--local` lo evita). La medición A destapó un Enter a
mitad de frase (pegado que llega con voz nueva en marcha) ya corregido. Mergeado en main el 23/09 (PR #143).
**Fase 3 (hook `Stop`), 23/09:** código en `tools/dictado/scripts/habla-respuesta.{sh,mjs}` +
`src/respuesta.ts` (`paraVoz`), medición C (no-op 3 ms; encendida 51 ms, 10/10). CDC APROBADO y PROMOVIDO
por el laboratorio con los dos diffs delante («aprobar los dos», «capa A basta»; PR #144 y #145 mergeados el
23/09): `.claude/settings.json` con el hook `Stop` y el skill global `~/.claude/skills/dictado/SKILL.md`
con el modo conversación. La capa B no se corrió, a propósito y declarado en la bitácora (dos
entradas). **Pendiente:** empaquetar
0.2.0, prueba en vivo con el laboratorio con la sala en silencio (un vídeo sonando abre el VAD y el agente
espera hasta 5 s por RF-40; `umbralVozDb` es el mando), y la fase 4 (barge-in, RF-44, TAR-21).

**Why:** una sesión del 22/09 arrancó creyendo la prueba pendiente y los flags viejos.
**How to apply:** ver [hablar-y-escuchar-por-voz](../reference/hablar-y-escuchar-por-voz.md) para hablarle (`dictado di`) y los errores ya vistos.
