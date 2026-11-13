# Modelo de amenazas (C3) — El render local de los videos de Plano

> Fecha: 2026-11-12 · Estado: **con la firma del laboratorio (2026-11-13)**; el render, **construido en el laboratorio**
> en la fase 6 del PRP-015 · Revisión: antes de rendir composiciones de un cliente real (con la decisión 2 construida),
> al entrar el agente que escribe las composiciones (fase 7), al subir de versión HyperFrames o el navegador, o tras un
> incidente.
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
