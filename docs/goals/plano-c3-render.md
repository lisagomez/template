# Modelo de amenazas (C3) — El render local de los videos de Plano

> Fecha: 2026-11-12 · Estado: **con la firma del laboratorio (2026-11-13)**, su **revisión 1, la voz en el render**, y su
> **revisión 2, el avatar y la imagen generada**, firmadas el mismo día (al final); el render, **construido en el
> laboratorio** en las fases 6, 7 y 7b del PRP-015 · Revisión: antes de rendir composiciones de un cliente real (con la
> decisión 2 construida), si un modelo llega a escribir lo que entra a la composición (hoy sale del guion, en código), al
> subir de versión HyperFrames o el navegador, al dejar entrar el clip de una persona del cliente, o tras un incidente.
>
> **aprobación humana ☑** · **Aprobado por**: lisagomez
>
> Control **C3**, sobre la plantilla `.claude/gobernanza/plantillas/modelo-amenazas.md`. Hermanos: el C3 de la subida de
> imágenes (`docs/goals/plano-c3-subida.md`, firmado el 2026-11-12) y la AISIA del flujo agent-first
> (`docs/goals/plano-aisia-agent-first.md`). Aquí solo lo que agrega rendir videos en la máquina con HyperFrames.
>
> **Qué abre la firma**: rendir videos en el laboratorio con `tools/plano-video`, con material de prueba y de Turno 25.
> **No abre** el agente que escribe las composiciones (fase 7, con su CDC), ni entregar un video fuera de Plano: eso pide
> la aprobación de una persona (fase 7).

**Activos que toca** (por daño):
1. El contenido del negocio que entra al video (textos, fotos, logo), que no debe salir de la máquina (RF-44).
2. Las llaves de la máquina: las del proceso y las de los `.env` del repo (Supabase, OpenRouter, Telegram…).
3. La máquina misma: un navegador sin ventana ejecuta la composición, y HyperFrames es código de terceros.
4. Lo que se entrega en nombre del negocio: que el video aprobado sea el que se rindió.
5. El tiempo de la máquina: un render es caro (20 s por un video de 8 s en 1080×1920).

**Fronteras que cruza** (entrada NO confiable):
- **la composición**: la escribe una persona y, desde la fase 7, un modelo;
- el material: textos, fotos y logo del negocio;
- **HyperFrames 0.9.34 y sus dependencias** (`puppeteer-core`, `hono`, `undici`…), un paquete que publica casi a diario;
- el navegador `chrome-headless-shell` 152 que baja `@puppeteer/browsers`, y el FFmpeg de la máquina.

**Atacantes relevantes** (catálogo O1-O6):
- **O1**, una composición hecha para inyectar: HTML, scripts o direcciones en lo que escribe el modelo;
- **O4**, una composición que agota la máquina;
- **O5**, HyperFrames, una dependencia o el navegador comprometidos, o que hablan por su cuenta (telemetría,
  actualizaciones, servicios en la nube);
- **O6**, el render convertido en palanca para leer llaves o salir a la red.

**Lo que se vio en el paquete** (leído como dato el 2026-11-12, sin instalarlo): no corre scripts al instalarse; firmas del
registro verificadas en sus 522 paquetes y procedencia SLSA. Manda telemetría a PostHog y busca actualizaciones por
defecto; lee del entorno llaves de HeyGen, Gemini, ElevenLabs, OpenRouter y Google; carga el `.env` de la carpeta donde
corre (solo sus propias variables); baja su Chrome si no se le da otro; y anima con GSAP de un CDN salvo que el proyecto
lo traiga. `npm audit` le marca un aviso moderado por su `undici` 7.25.0 fijado (proxies, cookies y caché HTTP).

## Amenazas y controles (construidos y probados en la fase 6)

| # | Amenaza | Control | Brecha que queda |
|---|---|---|---|
| R-1 | **Código en la composición** (O1): HTML o scripts escritos por el modelo que corren en el navegador del render | La composición es un **dato** de un catálogo cerrado (escenas, textos por su ruta, fotos por su huella, logo, acción); el HTML lo escribe `compila.ts`, sin un solo script, y todo texto va escapado. Probado: un elemento desconocido o un color suelto no compilan | — |
| R-2 | **El contenido del negocio sale a la red** (RF-44) | El render corre en `unshare -rn`: una red propia con solo `lo`. Antes, la revisión rechaza todo proyecto con una dirección de red, un script, un marco, un `@import` o una ruta fuera de `assets/`. Probado con un servidor testigo: aislado no recibe nada; el mismo proyecto sin aislar, sí | — |
| R-3 | **Telemetría, actualizaciones y nube** (O5) | Apagadas por variable (`HYPERFRAMES_NO_TELEMETRY`, `DO_NOT_TRACK`, `HYPERFRAMES_NO_UPDATE_CHECK`) **y** sin red: aunque una variable dejara de valer en otra versión, no hay a dónde mandar nada. No se usan `publish`, `cloud`, `lambda` ni el registro de bloques | — |
| R-4 | **Las llaves al alcance del render** (O6, O5) | El entorno del render es nuevo: ninguna variable del proceso, solo las del render y el navegador. El proyecto es una carpeta nueva y la revisión rechaza un `.env`. Probado con llaves canario en el proceso | El render corre como el mismo usuario: lo que ese usuario puede leer del disco, el render también. Sin red no lo puede sacar, pero lo podría poner en un cuadro (decisión 2) |
| R-5 | **Un navegador cambiado** (O5) | `chrome-headless-shell` 152.0.7977.30 se baja una vez y se fija por su SHA-256 en `navegador.json`; el render lo comprueba antes de cada video y se niega con otro | — |
| R-6 | **Una versión nueva de HyperFrames** (O5) | Fijado exacto (0.9.34) en el lockfile de la raíz; `npm audit signatures` verde. Subir de versión es su propio CDC, como el SDK de A2A | Las dependencias de HyperFrames van por rango; las fija el lockfile, que se revisa en cada cambio |
| R-7 | **Un render que no termina** (O4) | Tiempo máximo por video; al pasarse se mata el espacio de procesos entero (`--pid --kill-child`: el navegador y FFmpeg también). De uno en uno. A lo más 30 s de video, ocho escenas. Probado: no queda video, ni navegador vivo, ni cambia la página | Una foto enorme se decodifica dentro del render; el tope de la subida (15 MB, 60 millones de píxeles) la acota |
| R-8 | **Un video distinto del revisado** | El render es determinista: dos renders de la misma composición dan la misma huella en cada cuadro (probado: 240 de 240, en 9:16 y 16:9). El borrador y el final solo difieren en la franja de la marca (PSNR ≥ 50 dB fuera de ella; un texto cambiado baja a ~20 dB). La fase 7 guarda la huella y compara al aprobar | El determinismo se probó en esta máquina; otra máquina con otro FFmpeg puede dar otros bytes. La comparación es contra el borrador de la misma máquina |
| R-9 | **El logo alterado** | El logo entra al proyecto byte por byte (probado por huella) y solo se escala: ni filtros ni máscaras | — |

**Separaciones que se preservan**:
- quien escribe la composición no escribe código;
- el render no ve la red, ni las llaves, ni otro navegador que el fijado;
- un render que falla no toca la página ni su versión;
- entregar un video lo decide una persona (fase 7).

## Lo que se decidió al firmar

Se firmó con las tres recomendaciones del agente, tal cual. Cambiar una después pide revisar este documento. La 1 y la 3
ya están en el código (`render.ts`: solo se llama a `render`; `TIEMPO_MAXIMO_MS` = 180 s, que se puede pedir menos y
nunca más). La 2 se construye **antes de rendir composiciones de un cliente real**; en el laboratorio no hace falta.

1. **Lo que pide HyperFrames y no se usa.** *Recomendación: no usar nunca sus comandos de nube, publicación, registro ni
   `capture` (que sí sube por las carpetas buscando un `.env`); si algún día hace falta uno, es un CDC.*
2. **Leer del disco.** El render corre como el usuario de la máquina. *Recomendación: antes de rendir composiciones de
   un cliente real, correrlo también en un espacio de archivos propio (solo el proyecto, el navegador y lo que lee
   HyperFrames), como la decodificación aparte del C3 de la subida.*
3. **El tiempo máximo.** *Recomendación: 180 s por video de hasta 30 s; se ajusta con lo que midan los renders reales.*

Firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-11-13

## Revisión 1 (2026-11-13): la voz entra al render

Este documento pedía revisarse «al entrar el agente que escribe las composiciones (fase 7)». En la fase 7 el video lleva
la voz de su guion (RF-72) y lo hace el trío del video, firmado en su CDC del mismo día (bitácora de CDC, «Plano: el
video de un encargo en ocho estaciones»).

**Qué cambió en el render**:
1. **Entra una pista de sonido**: la voz del guion, un WAV grabado en la máquina por la voz local (sin red), del largo
   del video. La revisión del proyecto admite **solo** ese archivo, comprobado por su huella, y **solo** su etiqueta
   `<audio id="voz">` tal como la escribe la compilación; cualquier otro `<audio>`, `<video>`, `<source>`, `<track>` o
   archivo de audio o video se rechaza. Después del render, el video tiene que salir con exactamente una pista; si no,
   se borra y no se entrega.
2. **La composición no la escribe un modelo**: las láminas salen del guion, en código (una escena por frase, con textos
   de la versión). El modelo, cuando lo haya, escribe el guion, que es texto y pasa por el respaldo, el crítico y el
   Supervisor antes de acercarse al render. La amenaza R-1 (código en la composición) baja: nada escrito por un modelo
   llega al HTML.
3. **La casa temporal del render se borra al terminar**, también si falla. Con voz, el navegador crea en ella el
   directorio de PulseAudio como enlace; quedaba dentro del paquete y el trío lo leía al sacar su huella.

**Amenazas nuevas**:

| # | Amenaza | Control | Brecha que queda |
|---|---|---|---|
| R-10 | **Otro sonido en el video** (música sin derechos, un audio inyectado) | La revisión admite solo la voz por su huella y una etiqueta; el video sale con una pista o no se entrega; el Supervisor (`video_formato`) vuelve a contar las pistas | — |
| R-11 | **La voz no dice el guion** (la voz sintética lee mal una cifra o se salta algo) | Cada frase se transcribe al grabarla y se regraba si no coincide; el Supervisor (`video_voz_dice_el_guion`) vuelve a oír el video escena por escena | Una palabra de cada diez se tolera; una cifra, nunca |
| R-12 | **El navegador del render busca el audio de la máquina** (PulseAudio) | Sin red (`unshare -rn`) y con un entorno nuevo: no hay servidor de audio que encontrar; lo que crea queda en su casa temporal, que se borra | Con el render corriendo como el usuario de la máquina, el espacio de archivos propio (decisión 2) es lo que lo cierra del todo |

**Lo que se decidió al firmar la revisión**: que el render reciba la voz con estos controles, como recomendó el agente.
La decisión 2 (espacio de archivos propio antes de un cliente real) sigue pendiente y ahora cubre también R-12.

Firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-11-13

## Revisión 2 (2026-11-13): el avatar y la imagen generada entran al render

En la fase 7b, con el permiso de cada cliente, el video puede llevar un avatar de HeyGen y una imagen del generador de
OpenAI (RF-79 a RF-83). Lo que sale a esos servicios está en el C3 de los servicios externos
(`docs/goals/plano-c3-servicios-externos.md`); aquí, lo que cambia en lo que entra a la composición.

**Qué cambió en el render**:

1. **Entra un video**: el avatar de HeyGen, un MP4 que dice la voz del guion ya grabada y verificada. La revisión del
   proyecto admite **solo** `assets/avatar.mp4`, comprobado por su huella, y **solo** su etiqueta tal como la escribe la
   compilación: `<video id="avatar" class="clip avatar" … muted playsinline>`. Sin `muted`, o con otro `<video>` (aunque
   apunte al mismo archivo), no se rinde. Sin voz no hay avatar, y uno más corto que el video no compila.
2. **Entra una imagen generada** por OpenAI en el lugar de la foto, convertida a WebP en la máquina sin red; el render ya
   admitía imágenes de `assets/`.
3. **Las escenas dejan libre el recuadro del avatar** (abajo en 9:16, a la derecha en 16:9): el texto no queda debajo.

**Amenazas nuevas**:

| # | Amenaza | Control | Brecha que queda |
|---|---|---|---|
| R-13 | **El avatar trae su propio sonido** y se mezcla con la voz | Etiqueta muda exacta en la revisión; el Supervisor (`video_avatar`) vuelve a mirar que vaya una vez y muda. Probado con un clip que trae un tono de 1 kHz: en el video queda 35 dB debajo de la voz, y en la banda de 1 kHz igual que la voz sola | — |
| R-14 | **Un MP4 hecho para atacar** al navegador o a FFmpeg | El navegador del render corre sin red (`unshare -rn`) y con entorno nuevo; FFprobe lo mide sin red y con sus procesos propios | Como R-12: el espacio de archivos propio (decisión 2 del C3) lo cierra del todo |
| R-15 | **Un avatar que no es el que devolvió HeyGen** | Huella en la revisión del proyecto; el Supervisor la compara con la que confirma el proceso de medios para ese negocio | — |
| R-16 | **El final no sale igual que el borrador con avatar** (y no se puede aprobar) | Probado: dos renders con el mismo avatar dan los mismos cuadros, y el final es el borrador fuera de la franja (PSNR mínima 53,8 dB) | Si una versión nueva del navegador decodifica distinto, el final no se aprueba: falla cerrado |

**Lo que se decidió al firmar la revisión**: que el render reciba el avatar y la imagen generada con estos controles, como
recomendó el agente. La decisión 2 (espacio de archivos propio antes de un cliente real) sigue pendiente y ahora cubre
también R-14.

Firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-11-13
