# Plan 026 — Centro de mando por voz local

> Cierra el **CÓMO** de [`spec.md`](./spec.md). Es un plan **retroactivo**: cuenta cómo quedó construido en `main`
> al 2026-12-25, con las decisiones y su porqué tal como las registran el reporte del goal
> (`docs/goals/centro-de-mando-voz-reporte.md`), el post-mortem y la bitácora CDC. El diseño detallado de la
> herramienta vive en `tools/bucle-voz/README.md`, y el de la app, en `src/features/centro-de-mando/README.md`.

## Módulos

### `tools/bucle-voz/` → `@tu-scope/bucle-voz` 0.1.0

Es una herramienta nueva, porque hay tres consumidores reales y ninguna de las dos existentes era su casa: `voz`
detecta y no conversa, y `dictado` transcribe y pega. El núcleo no tiene dependencias y todo se inyecta.

| Subpath | Contenido (`src/`) | Cubre |
|---|---|---|
| `.` | `bucle.ts` (`creaBucle`: estados, modos, especulación, enrutado, historial), `turnos.ts` (un `AbortController` por turno, `vigente(id)`), `oido.ts` (pausa, reanudación, cierre, cola de trozos O(1)), `canal-voz.ts` (frases en paralelo, orden, reintento, aviso), `separador.ts`, `enrutador.ts` + `catalogo.ts` (`ORDENES_ES`, `VERBOS_ESCRITURA`), `activacion.ts` (límites Unicode, `pareceEco`), `interrupcion.ts` (puerta de eco), `cierre.ts` (juez por texto), `telemetria.ts`, `reloj-audio.ts`, `control.ts`, `hora.ts`, `audio.ts` (PCM16 simétrico, WAV, nivel), `texto.ts` | RF-1..RF-45 |
| `./openrouter` | `openrouter.ts`: `creaCerebroCompat` (SSE compatible con OpenAI, coste por llamada, rechazo de alias) y `leeSse` | RF-24, RF-51, RF-52 |
| `./navegador` | `navegador/reproductor.ts`: `<audio>` nativo, karaoke, atenuar, `preservesPitch` | RF-33, RF-38, RF-46 |

Los puertos que se inyectan son `Transcriptor`, `Cerebro`, `Sintetizador`, `Reproductor`, `Lector` y el reloj, y
están en `tipos.ts`. Por eso el bucle entero se prueba con reloj falso y puertos falsos, sin navegador.

### La app `/centro-de-mando`

| Pieza | Qué hace |
|---|---|
| `src/app/(main)/centro-de-mando/page.tsx` | La página. Pinta `components/centro-de-mando.tsx` |
| `components/` | El HUD: el orbe y la onda en canvas, los subtítulos karaoke, la telemetría por etapa, el registro y los modos. La disposición viene del `CommandCenterLive` de business-os (MIT, `LICENSE-FUENTE`) |
| `hooks/use-centro-de-mando.ts` | El emparejamiento por enlace (token en el hash, sin arrastrar la búsqueda) y las teclas: ESPACIO pulsa y suelta, ESC desactiva, ninguna dentro de un campo y `blur` suelta |
| `services/sesion.ts` | Abre el micrófono una vez (`capturaMicrofono` de `voz`, con `echoCancellation`), y monta el detector, el oído, el bucle y el reproductor |
| `services/detector.ts` y `silero-navegador.ts` | Energía calibrada, Silero, y Silero con una puerta de nivel. Silero es el defecto, y `?detector=` elige otro. Si Silero no carga, se usa la energía y el aviso sale en ámbar |
| `services/puertos.ts` y `cliente.ts` | Hora, fecha, telemetría y ayuda se contestan en la página; agenda y gasto, en el servidor. Las frases fijas se sintetizan al arrancar (caché caliente) |
| `services/servidor/transcribe.ts` | Habla con el demonio de `dictado` en `127.0.0.1` y hace dos pasadas en paralelo para lo corto: la directa y otra con la portadora «Escucha.» delante |
| `services/servidor/cerebro.ts` y `prompt-cerebro.ts` | Toma el modelo del routing (`cerebro-de-voz`), comprueba llave y tope antes de abrir el flujo, devuelve NDJSON y usa `maxTokens` 160 |
| `services/servidor/gasto.ts` y `datos.ts` | El libro `~/.centro-de-mando/gasto.jsonl`, con tokens y coste sin texto; el tope es `CENTRO_MANDO_TOPE_USD` (1 por defecto), y al 100 % hay corte |
| `services/servidor/agenda.ts` | El `Lector` de `tools/calendario` sobre `agenda-espejo.json`, sembrado con datos sintéticos por `scripts/centro-de-mando/siembra-agenda.ts` |

| Ruta | Entrada (Zod) | Qué hace |
|---|---|---|
| `POST /api/centro-de-mando/transcribir` | `x-frecuencia-hz` = 16000; PCM16 par, de 30 s como máximo (413) | Transcribe en el demonio local, sin escribir a disco. Responde 503 si el demonio está caído |
| `POST /api/centro-de-mando/cerebro` | hasta 17 mensajes `usuario`/`asistente`, de 4 000 caracteres como máximo | Flujo del cerebro. Responde 402 sin presupuesto |
| `POST /api/centro-de-mando/lee` | `orden` ∈ `agenda-hoy`, `agenda-manana`, `gasto` | La lista cerrada de lecturas. No hay forma de pedir una escritura |
| `GET /api/centro-de-mando/estado` | — | Da presencias, nunca valores: si el demonio responde, el modelo, la versión del prompt, si hay llave, el gasto y si hay agenda |
| `POST /api/centro-de-mando/voz` | texto de 600 caracteres como máximo, una voz de una lista cerrada de tres y velocidad entre 0,6 y 1,6 | Piper local, con la lista fija de voces |

Las cinco piden `Authorization: Bearer <DICTADO_MOVIL_TOKEN>`, que `src/shared/lib/token-dictado.ts` compara en
tiempo constante: 503 si el servidor no tiene token y 401 si el token no vale.

## Decisiones de diseño (las que cuestan si se olvidan)

| Decisión | Por qué |
|---|---|
| Un turno, un identificador, un `AbortController` | Los cinco síntomas del defecto 2 de la fuente vienen de no numerar los turnos |
| El micrófono siempre abierto; escuchar es un estado lógico | Interrumpir exige oír mientras la máquina habla, y un `getUserMedia` por turno es latencia y reentrancia |
| Una puerta de eco propia sobre la cancelación del navegador: margen de 6 dB y una referencia que es el máximo de lo que sonó en [−300, +200] ms | Chrome no cancela lo que suena por Web Audio. Con el nivel del instante, hubo 6 de 6 auto-interrupciones a −20 dB; con la ventana, 0 |
| La confirmación de la interrupción, a 120 ms (cuatro marcos) | Con 150 ms, un «Para.» de 230 ms con la puerta encima no cortaba 3 de 4 veces (post-mortem, hallazgos 15 y 16) |
| La pérdida de eco aprendida sube a la quinta parte de lo que baja (0,01 y 0,05) | Subiendo igual de rápido se iba a la media de lo observado, y con Silero hubo 6 de 6 auto-interrupciones (CDC del 2026-10-17) |
| La voz por `<audio>` nativo, con dos elementos reutilizados | Mantiene la referencia de la cancelación de eco, `preservesPitch` y el desbloqueo de iOS |
| Especulación en la pausa (200 ms) y cierre por sentido | Esconde la transcripción (~230 ms) dentro del silencio que hay que esperar. Las órdenes bajaron de ~900 a ~600 ms |
| El cierre por silencio, a 600 ms | La tabla medida con Silero en `dictado` (500 ms parte el 17 % de las frases; 700 ms, el 6,7 %) |
| El anclaje de idioma con dos pasadas | Parakeet oye inglés en órdenes cortas, y el respaldo con idioma forzado tarda ~1,7 s |
| Un enrutador por reglas y parecido (0,8 para orden, 0,55 para dudoso), con la escritura detectada por el verbo | Es una línea base local, medible y sin red. Lo dudoso va al cerebro, que es el error barato. Clasificar con el LLM sumaría latencia y coste y sacaría el texto de las órdenes |
| La palabra de activación por texto local (umbral 0,8) | No hay un modelo local de activación en español sin llave. La Web Speech API manda el audio a Google |
| Solo los turnos que fueron al cerebro entran en su historial (`bucle.ts`, al confirmar o interrumpir) | Las lecturas locales, como la agenda, no salen de la máquina en la vuelta siguiente |
| El cerebro en el nivel `voz` del routing: `anthropic/claude-haiku-5.5-20261007`, fijado con fecha | Primer token p50 de 752 ms, frente a 956 ms de haiku-4.5, y diez veces más barato. Cambiar `ligero` habría movido seis clases sin medir |
| El prompt `cerebro-voz-3 (2026-10-16)`, elegido entre tres redacciones medidas | Su primera frase mide 24 caracteres de mediana, frente a 60. La primera frase corta es latencia |
| El tope de gasto en el servidor, con un libro JSONL y la contabilidad del repo | Es el tope duro del laboratorio. Una llamada abortada se anota con coste `null` |
| Silero v6.2 en el navegador (`onnxruntime-web` 1.29.0 exacta; pesos de la etiqueta `v6.2` con huella, que `npm run prepara:silero` deja en `public/` sin versionar) | Con una cafetería a 10 dB, Silero resolvió 15 de 16 órdenes y la energía, 1 de 16. El coste es ~90 ms más de cierre en limpio |
| Los pesos de `voz` y `dictado`, en referencias inmutables con `sha256` comprobada | El Silero «v5» del banco era la v6.2: se bajaba de `raw/master`, que se movió (post-mortem, hallazgo 3) |

## Gobernanza

- **CDC (C1, C8)**: el nivel `voz`, la clase `cerebro-de-voz` y el prompt se firmaron el 2026-10-16. Los puntos 3
  (skill global de dictado), 5 (spec `012-voz`) y 6 (rama de `AGENTS.md`) se firmaron el mismo día, y el 4 (Silero
  en el navegador) el 2026-10-17. Todos llevan «capa A basta», y la propuesta es `docs/goals/propuesta-cdc.md`.
- **C4**: el audio no sale. El texto de las preguntas abiertas va a OpenRouter (con Anthropic detrás), por decisión
  del laboratorio del 2026-10-15, solo para el laboratorio. No hay AISIA, y `enchufe.json` declara esa única salida.
- **Modelo de amenazas (C3)**: **no hay uno propio de esta superficie.** Lo que hay son controles sin documento de
  amenazas: el Bearer en tiempo constante en las cinco rutas (el helper acepta tokens desde 16 caracteres; el SDD del
  servicio de dictado pide 32 o más), Zod en toda entrada, el límite de 30 s del audio, el demonio solo en
  `127.0.0.1`, listas cerradas de lecturas y voces, el tope de gasto, y las cinco rutas declaradas en el inventario
  de superficies de `scripts/prueba-a2a.ts`. El C3 más cercano es el del servicio de dictado
  (`docs/SDD-dictado.md` §7.1), pensado para el modo remoto. El de un despliegue es la fase 4 de Fuera de alcance.

## Añadido después del goal (pendiente de una duda abierta de la spec)

El goal capa-arbrain (CDC del 2026-10-25, firmado el 2026-10-26) tocó esta herramienta y esta app sin subir la
versión:

- `src/acuse.ts`, el acuse inmediato portado de Arbrain v0.2.10 (Apache-2.0): una frase fija sin contenido factual,
  que se elige con la decisión del enrutador, no entra al historial y se corta como cualquier frase.
- `src/navegador/voz-dispositivo.ts`, la voz del dispositivo solo si es local; las voces de red no cuentan.
- El cerebro simulado (`CEREBRO_SIMULADO_MS`, nunca en producción), que marca el turno en la telemetría.
- El corpus D del enrutador, con 71,6 % (una caída declarada), y `enchufe.json` para la capa.

## Medición

`scripts/centro-de-mando/`: `microfono-falso.ts` inyecta voces Piper con la verdad de terreno, y `mide.ts` toma lo
que suena por `captureStream`, que es una cota conservadora porque suma ~100–150 ms. Lo acompañan
`mide-enrutador.ts`, `mide-transcripcion.ts`, `mide-detector.ts` (banco de ruido DEMAND y FLEURS fuera del repo, en
`banco-ruido.ts`), `resume.ts`, `resume-detector.ts`, `capturas.ts` y los guiones de depuración de eco y corte. Los
corpus están en `tools/bucle-voz/medicion/`: el enrutador A, B, C y D, y la activación. Las cifras se midieron
contra `next dev`, no contra el build (reporte, «qué podría estar mal»).

## Pruebas

`tools/bucle-voz/pruebas/` (`activacion`, `acuse`, `bucle`, `enrutador`, `hora-audio`, `interrupcion`, `oido`,
`openrouter`, `separador`, `telemetria`, `voz-dispositivo`, más el banco `banco.ts`) corren contra `dist/`, sin red,
sin audio y sin modelos: eran 77 al cerrar el goal, 78 con el CDC de Silero y 95 en la corrida del 2026-12-25. El
token del enlace se prueba en `src/features/laboratorio-voz/pruebas/emparejamiento.ts`. La app no tiene suite
propia de rutas.

## Empaquetado y consumidores

`npm run empaqueta bucle-voz` es el contrato. No hay salida citada en la evidencia del goal: queda como duda abierta de la spec.
Dentro del monorepo se consume por ruta relativa a `tools/bucle-voz/dist/`, la misma convención que usa
`laboratorio-voz` con `voz`. Lo importan el HUD, el portal de `clinica-dental` y `src/shared/capa/modulos/voz.ts`.
Fuera, el contrato es la versión exacta por tarball.
