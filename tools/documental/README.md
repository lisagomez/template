# @tu-scope/documental

Estudio de documentales de negocios por encargo: un agente pide un tema por A2A y recibe, horas después y sin que nadie
toque nada en medio, un documental de 8 a 12 minutos en español listo para que una persona lo apruebe y lo suba a
YouTube. Spec y grafo: `docs/goals/documental-a2a.md` · identidad del canal (por confirmar): `marca/biblia.md`.

## Qué hace

- **Hechos con fuente**: lee artículos públicos (Wikipedia fijada por revisión y medios reconocidos que esos artículos
  citan), extrae hechos y se queda solo con los que el código encuentra **tal cual** en el texto de su fuente. Las cifras
  se cotejan por valor entre idiomas («DKK 1.4 billion» = «1400 millones»). Lo que toca la reputación de alguien exige
  dos fuentes de dominios raíz distintos (dos Wikipedias cuentan como una) y se atribuye en el guion.
- **Guion con crítico fresco**: un guionista escribe sobre los hechos (prólogo con tesis, capítulos por año, contrapunto,
  cierre); el código revisa que cada frase cite hechos que existen y que sus cifras salgan de ellos, y las reglas de
  estilo del grafo (`mx-guion-documental`) frenan lo que una frase agrega a sus hechos; un crítico que solo ve hechos y
  frases manda corregir hasta seis rondas. Al corregir, el guionista toca solo las frases señaladas (y como mucho su
  vecina): lo demás queda palabra por palabra. Con 3 bloqueantes o menos, lo último lo resuelve una persona por A2A
  (`DOCUMENTAL_PERSONA=1`).
- **Voz local verificada**: cada frase se graba con Piper es_MX (de `tools/plano-video`) y el transcriptor local la
  compara con el guion (ninguna cifra distinta); el transcriptor da el instante de cada palabra, y con eso la imagen se
  enciende cuando se dice.
- **Animación por código** (oficio de god-animation): un motor de canvas en Chromium sin ventana dibuja cada cuadro como
  función pura del tiempo, con un catálogo cerrado de planos (apertura tecleada, capítulo, titular, cifra que corre,
  gráfica, línea de tiempo, documento, cita, comparación, imagen con movimiento, cierre, miniatura), el año y la barra de
  progreso siempre visibles y el sello del canal como motivo. La escaleta es un dato; nadie escribe HTML ni código.
- **Imágenes generadas con tope** para los momentos de atmósfera: cada una pasa por una revisión visual (sin rostro
  reconocible, logo ni texto) y, si no pasa en dos intentos, su plano se cambia por la ficha de su hecho.
- **Sonido en la misma línea de tiempo**: música y efectos sintetizados por código; cada corte lleva su golpe en el
  cuadro exacto; la voz manda (la música baja sola debajo de ella).
- **Máster y QA**: 1920×1080, 30 fps, H.264 + AAC 48 kHz, −14 LUFS; ffprobe, sonoridad EBU R128, destellos (WCAG 2.3.1),
  hoja de cuadros y sincronía imagen-sonido con los scripts de god-animation.
- **Paquete y Supervisor**: título, descripción con todas las fuentes y la declaración de IA, capítulos con los tiempos
  reales, SRT, miniatura 1280×720 y un short 9:16; 14 reglas en código y un modelo distinto al que produjo revisan el
  paquete. La huella del manifiesto es lo que una persona aprueba.

### Qué no hace

- **No publica** en YouTube ni en ningún lado: aprobar no sale a la red; subir lo hace la persona.
- No descarga ni reutiliza videos, música, fotos o logos de terceros, ni genera rostros o voces de personas reales.
- No usa la voz premium ni el avatar de plano-video: quedan apagados hasta que el laboratorio dé la llave y firme su C4.
- No se expone fuera de `localhost`: abrir la superficie A2A a un socio o a internet es gate humano con C3 + C4.

## Casos de uso

- **Un agente (Hermes, otro agente de la fábrica) encarga un documental**: manda `{"tema": "...", "minutos": 10}` por
  A2A y consulta la tarea con `GetTask`; ve el progreso estación por estación y, al final, el paquete esperando aprobación.
- **El laboratorio revisa y aprueba**: ve el máster, la miniatura y la descripción con sus fuentes, y aprueba la huella
  exacta con su credencial de persona; si cambia un byte del paquete, la aprobación ya no vale.
- **Un encargo que no pasa**: si el Supervisor rechaza, el trabajo vuelve una vez a la estación culpable con sus
  hallazgos; si vuelve a fallar, la tarea termina fallida con el veredicto, no en las manos de una persona.

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18` (`engines`). El núcleo (`.`) no importa nada; `./node` necesita lo demás.
- **Dependencias del sistema**: `ffmpeg` (libx264, aac), Chromium de Playwright `1.63.0` (fijado en la raíz, peer
  opcional), la voz local de `tools/plano-video` (`npm run voz` ahí: Piper es_MX y Parakeet, fijados por huella), y para
  la sincronía el entorno `~/.venvs/god-animation` (numpy, librosa) que documenta `.claude/estante/god-animation/ORIGEN.md`.
- **CPU, GPU y memoria**: sin GPU. Medido en esta máquina (16 núcleos, 15 GB): render ≈ 30 cuadros/s con 4 tramos (un
  documental de 8,5 min en ≈ 8,5 min); la voz ≈ 0,05 s por segundo de audio; el transcriptor pide ≈ 1,3 GB.
- **Servicios externos**: OpenRouter (texto con los modelos de `.claude/routing-modelos.json` y las imágenes con el modelo
  de `externos.json`), y lectura de páginas públicas (Wikipedia y medios de la lista `MEDIOS`).
- **Variables de entorno**: `OPENROUTER_API_KEY` (nunca se imprime), `DOCUMENTAL_CARPETA` (opcional; por omisión
  `~/.documental`), `DOCUMENTAL_ENV_ARCHIVO` (opcional, para el trabajador).
- **Almacenamiento**: todo en `DOCUMENTAL_CARPETA`, fuera del repo: tareas, credenciales (solo su huella), aprobaciones
  (solo agregar), caché de modelos por huella y cada producción (fuentes, guion, voz, imágenes, máster, paquete).
- **Salida del perímetro (C4)**: a OpenRouter salen el tema, el texto de fuentes públicas, el guion y las indicaciones de
  imagen; nada personal ni llaves. La voz no sale. Tope de 5 USD por video, fail-closed, con aviso al 80 %.

## Uso

```ts
import { verificaExpediente, verificaGuion, componer, midaRubrica } from '@tu-scope/documental';   // núcleo
import { produce, creaAlmacen } from '@tu-scope/documental/node';                                  // estudio completo
```

El trabajador de la app (`scripts/documental/trabajador.ts <tarea>`) conecta el routing, la contabilidad y la voz, y lo
lanza la superficie A2A (`/api/documental/a2a`) por cada encargo.

## Medido (2026-11-18, en esta máquina)

| Qué | Medida |
|---|---|
| Investigación | 8 fuentes, 73 hechos verificados contra el texto literal (7 descartados), ≈ 0,13 USD |
| Voz | 92 frases verificadas en ≈ 12 s desde la caché (≈ 3 min la primera vez); 1 regrabada |
| Render | 15 259 cuadros (8,48 min) en ≈ 8,5 min con 4 tramos, ≈ 30 cuadros/s, sin GPU |
| Máster | 1920×1080, 30 fps, H.264 + AAC 48 kHz, −14,1 LUFS, pico −1,8 dBTP, destellos ≤ 0,5/s |
| Sincronía (`sincronia.py`) | pico de ataque 3,9–4,3× la media junto al corte (vara del oficio ≥ 2×) |
| Guion | ninguno aprobó solo; la corrida 77404c5f (estilo y persona encendidos) llegó a la persona con 3 frases tras 3 pasadas del crítico, por 1,05 USD |

El primer documental entregable no existe todavía: el saldo de la llave se agotó antes. Lo medido arriba sale de un
**borrador técnico no entregable** (`scripts/documental/borrador-tecnico.ts`).
