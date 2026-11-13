# Propuesta de revisión 2 del C3 del render: el avatar entra al render (fase 7b)

> Redactada por el agente el 2026-11-13, en la fase 7b del PRP-015, rama `landing/plano-spec`. El C3 del render
> (`docs/goals/plano-c3-render.md`, con su revisión 1 de la voz) se revisa al cambiar lo que entra a la composición. Al
> firmar, el laboratorio agrega esta revisión a ese documento y este archivo se borra.

## Qué cambió en el render

1. **Entra un video**: el avatar de HeyGen, un MP4 que dice la voz del guion ya grabada y verificada. La revisión del
   proyecto admite **solo** `assets/avatar.mp4`, comprobado por su huella, y **solo** su etiqueta tal como la escribe la
   compilación: `<video id="avatar" class="clip avatar" … muted playsinline>`. Sin `muted`, o con otro `<video>` (aunque
   apunte al mismo archivo), no se rinde. Sin voz no hay avatar, y uno más corto que el video no compila.
2. **Entra una imagen generada** por OpenAI en el lugar de la foto, convertida a WebP en la máquina sin red; el render ya
   admitía imágenes de `assets/`.
3. **Las escenas dejan libre el recuadro del avatar** (abajo en 9:16, a la derecha en 16:9): el texto no queda debajo.

## Amenazas nuevas

| # | Amenaza | Control | Brecha que queda |
|---|---|---|---|
| R-13 | **El avatar trae su propio sonido** y se mezcla con la voz | Etiqueta muda exacta en la revisión; el Supervisor (`video_avatar`) vuelve a mirar que vaya una vez y muda. Probado con un clip que trae un tono de 1 kHz: en el video queda 35 dB debajo de la voz, y en la banda de 1 kHz igual que la voz sola | — |
| R-14 | **Un MP4 hecho para atacar** al navegador o a FFmpeg | El navegador del render corre sin red (`unshare -rn`) y con entorno nuevo; FFprobe lo mide sin red y con sus procesos propios | Como R-12: el espacio de archivos propio (decisión 2 del C3) lo cierra del todo |
| R-15 | **Un avatar que no es el que devolvió HeyGen** | Huella en la revisión del proyecto; el Supervisor la compara con la que confirma el proceso de medios para ese negocio | — |
| R-16 | **El final no sale igual que el borrador con avatar** (y no se puede aprobar) | Probado: dos renders con el mismo avatar dan los mismos cuadros, y el final es el borrador fuera de la franja (PSNR mínima 53,8 dB) | Si una versión nueva del navegador decodifica distinto, el final no se aprueba: falla cerrado |

## Lo que decide el laboratorio al firmar

Que el render reciba el avatar y la imagen generada con estos controles. *Recomendación: firmar; la decisión 2 del C3
(espacio de archivos propio antes de un cliente real) sigue pendiente y ahora cubre también R-14.*

Firmada por: ____________  Rol: ____________  Fecha: ____________
