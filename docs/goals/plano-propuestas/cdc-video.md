# Propuesta de CDC: el video de Plano, de un encargo a un video (fase 7)

> Redactada por el agente el 2026-11-13, en la fase 7 del PRP-015 (Plano), rama `landing/plano-spec`. Va **fuera** de la
> bitácora: al firmar, el laboratorio la pasa a `.claude/gobernanza/BITACORA-CDC.md` con su firma y este archivo se
> borra. El agente que hizo el cambio no corre la capa B.
>
> Radio: herramientas (`tools/plano-video` y el servicio de videos de `tools/landing-nicho`), un juego de reglas nuevo
> del Supervisor, dos clases de ruteo nuevas con sus prompts, y la voz y el transcriptor locales fijados por huella.

## Cambio

1. **Las estaciones del video** (`tools/plano-video/src/estaciones/`), sobre la lámina «De un encargo a un video, ocho
   estaciones» que eligió el laboratorio el 2026-11-13:
   - **quien reparte** (`departamentoVideo`): deja en su expediente la verdad de la versión aprobada (sus hechos, sus
     textos, la huella del logo, lo que la marca no usa) y crea la tarea; no escribe nada;
   - **un agente por video** (`motorVideo`), en su carpeta por tarea e intento: hechos, guion, crítico fresco, voz
     verificada, láminas, render en 9:16 y 16:9, hojas de cuadros, cola de entrega y miniatura;
   - el **trío del video en un proceso** (`trioDeVideo`): Orquestador, Ejecutor y Supervisor, como el trío de landings.
2. **El Supervisor de video** (`tools/plano-video/reglas/video.json`, juego de reglas nuevo, 10 reglas):

   | Regla | Qué juzga | Infirmable |
   |---|---|---|
   | `video_formato` | 9:16 y 16:9 a 30 cuadros por segundo, 30 s o menos (RF-71) y una sola pista: la voz (RF-72) | sí |
   | `video_respaldo` | cada frase se apoya en un hecho de la versión o del brief; nada de lo que la marca no usa (RF-75, RF-33) | sí |
   | `video_textos_de_la_version` | en pantalla, solo textos de la versión aprobada | sí |
   | `video_logo` | el logo, si va, byte por byte (RF-55) | sí |
   | `video_borrador` | el borrador lleva su marca (RF-46) | sí |
   | `video_voz_dice_el_guion` | oída desde el video, cada escena dice su frase (RF-78) | sí |
   | `video_destellos` | tres destellos por segundo como máximo, por región (RF-57, WCAG 2.2 criterio 2.3.1) | sí |
   | `video_texto_quieto` | cada texto queda quieto al menos 1 s | no |
   | `video_voz_en_su_cuadro` | cada frase empieza a menos de 0,35 s del corte de su escena (RF-56) | no |
   | `video_cola` | título, descripción y miniatura para quien lo sube (RF-84) | no |

   Cada chequeo lee la verdad del expediente, no lo que el paquete dice de sí mismo; vuelve a medir el video con FFmpeg y
   a oírlo con el transcriptor. Sin expediente o sin video, el chequeo no es ejecutable y nunca cuenta como pasado.
3. **El guionista y el crítico de modelo** (`src/estaciones/modelo.ts`, prompts en `promptsGuion` y `promptsCritica`) y
   **dos clases de ruteo** en `.claude/routing-modelos.json`: `guion-de-video` (nivel **capaz**, como
   `redaccion-de-marketing`) y `critica-de-guion` (nivel **razonamiento**: quien juzga no es más débil que quien
   escribe). El crítico **no ve** el tratamiento ni las rondas anteriores, solo los hechos y las frases; un «aprobado» con
   objeciones cuenta como rechazo; tres rondas y luego una persona. **Hoy no corren en ningún proceso**: la galería no
   tiene la llave del modelo y usa el guion de plantilla (la voz lee lo que la página ya dice) y el crítico por reglas.
4. **La voz y el transcriptor locales** (`tools/plano-video/voz.json`, bajados con `npm run voz`): `sherpa-onnx-node`
   1.13.8, la voz Piper es_MX «claude» high y el transcriptor Parakeet TDT 0.6B v3 int8, por huella. **El release de
   sherpa-onnx reemplazó el archivo del transcriptor el 2026-11-07** con el mismo nombre (otra huella, 465 MB en vez de
   640): se fijó el digest que publica GitHub para el archivo actual. La huella que fija el dictado ya no baja.
5. **Los umbrales**, que deciden qué pasa:
   - «la voz dice el guion»: ninguna cifra distinta y, del resto, a lo más una palabra de cada diez (una palabra
     cambiada en una frase de diez o más pasa; una cifra cambiada, nunca);
   - tardanza de la voz, 0,35 s; texto quieto, 1 s; destellos, 3 por segundo;
   - el final sin marca contra el borrador revisado, PSNR por cuadro fuera de la franja de 50 dB o más (el umbral de la
     fase 6).

## Por qué

La spec 016 pide el video con voz en ocho estaciones (RF-71 a RF-85, decididos el 2026-11-13), juzgado por un
Supervisor antes de mostrarlo (RF-50), sin destellos (RF-57) y con cada frase respaldada (RF-75).

## Demostrado (2026-11-13, en el worktree)

- `tools/plano-video`, 28 de 28 pruebas: el respaldo con seis siembras (hecho inexistente, pantalla sin citar, cifra,
  garantía, superlativo, lo prohibido); guion ↔ crítico (se corrige con las objeciones, tres rondas, el crítico no ve el
  tratamiento); la voz con un motor falso; el detector de destellos con series de valor conocido; las reglas que cargan
  con sus exigidas; y una siembra por cada regla que se juzga sin video.
- `evidencia/voz-navegador.ts`, 13 de 13: con la voz y el transcriptor de verdad, las frases verificadas al primer
  intento, una cifra cambiada que no pasa, cada escena del MP4 dice su frase, cada frase a 40-50 ms del corte, y el mismo
  video (316 cuadros y el mismo sonido) con la voz guardada.
- `evidencia/trio-navegador.ts`, 17 de 17: de punta a punta sobre Turno 25, el Supervisor aprueba con las diez reglas en
  verde (67 s), una persona aprueba la huella exacta y un byte cambiado la revoca; sobre copias del video real caen una
  frase que la voz no dice, la voz corrida 0,6 s, cuatro destellos por segundo y un formato que falta; dos destellos por
  segundo pasan.
- `tools/landing-nicho`, 295 de 295: la migración de videos con seis siembras y la galería (pedir, recoger, aprobar,
  desactualizado, POR CONFIRMAR, final distinto del borrador).

## Lo que cuesta o queda abierto

- **Los prompts no se han probado con un modelo.** Su capa B (un golden de guiones con y sin respaldo y de críticas) la
  corre el laboratorio, o se firma «capa A basta» para todo lo demás y los prompts quedan inactivos hasta tenerla, cuando
  el guionista de modelo tenga su proceso con la llave.
- **El detector de destellos es un tamiz**, no una certificación: gris de FFmpeg linealizado y cuartos de la imagen como
  área. Lo calibran clips sintéticos (4 por segundo caen, 2 pasan).
- **La voz Piper**: su ficha dice apache-2.0; se confirma su uso comercial antes de un cliente real (duda abierta de la
  spec). No sale idéntica dos veces: lo repetible es la pista guardada.
- **Zona segura de las redes**: no hay regla todavía; las láminas dejan márgenes por construcción.

## Salida del perímetro (C4)

Ninguna. La voz, el transcriptor y el render corren en la máquina sin red; la galería no llama a ningún modelo. Los
servicios externos (ElevenLabs, HeyGen, el generador de imágenes) son la fase 7b, con su propio C4 y su AISIA.

## Lo que decide el laboratorio al firmar

1. **Las diez reglas y cuáles son infirmables.** *Recomendación: tal cual.*
2. **Los umbrales** de arriba. *Recomendación: tal cual; se ajustan con lo que midan los videos reales, revisando este CDC.*
3. **El transcriptor re-fijado** (la huella nueva de Parakeet) y la voz Piper. *Recomendación: aceptar el re-fijado y
   confirmar la licencia de la voz antes de un cliente real.*
4. **Las clases de ruteo y sus niveles**, y **los prompts**. *Recomendación: aceptar las clases con sus niveles y dejar
   los prompts inactivos hasta su capa B.*

## Gate aplicado

- diff revisado ☐ (en el chat, en palabras, antes de pedir la firma);
- regresión ☐: las suites de `tools/plano-video` y `tools/landing-nicho`, y `npm run validate` completo;
- capa B: la corre el laboratorio, o «capa A basta» con los prompts inactivos;
- aprobación humana ☐.

Firmada por: ____________  Rol: ____________  Fecha: ____________
