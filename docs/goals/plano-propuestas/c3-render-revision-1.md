# Propuesta de revisión 1 del C3 del render: la voz entra al render (fase 7)

> Redactada por el agente el 2026-11-13, en la fase 7 del PRP-015, rama `landing/plano-spec`. El C3 del render
> (`docs/goals/plano-c3-render.md`, firmado el 2026-11-13) pide revisarse «al entrar el agente que escribe las
> composiciones (fase 7)». Al firmar, el laboratorio agrega esta revisión a ese documento y este archivo se borra.

## Qué cambió en el render

1. **Entra una pista de sonido**: la voz del guion, un WAV grabado en la máquina por la voz local (sin red), del largo
   del video. La revisión del proyecto admite **solo** ese archivo, comprobado por su huella, y **solo** su etiqueta
   `<audio id="voz">` tal como la escribe la compilación; cualquier otro `<audio>`, `<video>`, `<source>`, `<track>` o
   archivo de audio o video se rechaza. Después del render, el video tiene que salir con exactamente una pista; si no,
   se borra y no se entrega.
2. **La composición ya no la escribe un modelo**: las láminas salen del guion, en código (una escena por frase, con
   textos de la versión). El modelo, cuando lo haya, escribe el guion, que es texto y pasa por el respaldo, el crítico y
   el Supervisor antes de acercarse al render. La amenaza R-1 (código en la composición) baja: nada escrito por un
   modelo llega al HTML.
3. **La casa temporal del render se borra al terminar**, también si falla. Con voz, el navegador crea en ella el
   directorio de PulseAudio como enlace; quedaba dentro del paquete y el trío lo leía al sacar su huella.

## Amenazas nuevas

| # | Amenaza | Control | Brecha que queda |
|---|---|---|---|
| R-10 | **Otro sonido en el video** (música sin derechos, un audio inyectado) | La revisión admite solo la voz por su huella y una etiqueta; el video sale con una pista o no se entrega; el Supervisor (`video_formato`) vuelve a contar las pistas | — |
| R-11 | **La voz no dice el guion** (la voz sintética lee mal una cifra o se salta algo) | Cada frase se transcribe al grabarla y se regraba si no coincide; el Supervisor (`video_voz_dice_el_guion`) vuelve a oír el video escena por escena | Una palabra de cada diez se tolera; una cifra, nunca |
| R-12 | **El navegador del render busca el audio de la máquina** (PulseAudio) | Sin red (`unshare -rn`) y con un entorno nuevo: no hay servidor de audio que encontrar; lo que crea queda en su casa temporal, que se borra | Con el render corriendo como el usuario de la máquina, el espacio de archivos propio (decisión 2 del C3) es lo que lo cierra del todo |

## Lo que decide el laboratorio al firmar

Que el render reciba la voz con estos controles. *Recomendación: firmar; la decisión 2 del C3 (espacio de archivos
propio antes de un cliente real) sigue pendiente y ahora cubre también R-12.*

Firmada por: ____________  Rol: ____________  Fecha: ____________
