# plano-video

El video de una landing en Plano (spec 016, PRP-015 fases 6 y 7): un video corto con la marca, los textos, las fotos y
la voz de una versión, en 9:16 y en 16:9, hecho **en la máquina**, sin red y sin llaves, en las estaciones de la lámina
«De un encargo a un video».

## Qué hace

- **Las estaciones** (`src/estaciones/`, fase 7): los **hechos** (solo lo que dice la versión aprobada y el brief
  confirmado); el **guion** (cada frase con los hechos que la respaldan, revisado en código: hecho inexistente, cifra o
  promesa sin hecho, lo prohibido, pantalla sin citar); el **crítico fresco**, que solo ve hechos y frases y manda
  corregir hasta tres rondas; las **láminas**, que salen del guion (una escena por frase, del largo de su voz más un
  respiro); y la **cola de entrega** (título, descripción, segundo de la miniatura; la descripción termina diciendo qué
  se generó con IA, la voz siempre y el presentador o la imagen si los lleva, y esa línea no se corta). Guionista y crítico tienen modelo
  (clases `guion-de-video` y `critica-de-guion`) y una versión sin modelo que no inventa nada.
- **La voz** (`voz.ts`): la voz Piper es_MX fijada en `voz.json` graba cada frase, el transcriptor Parakeet la verifica
  (ninguna cifra distinta; del resto, una palabra de cada diez) y se regraba hasta tres veces. La pista pone cada frase
  en el primer cuadro de su escena. La voz Piper no sale idéntica dos veces: la pista se guarda por su huella y se reusa,
  y así el mismo video sale igual.
- **La composición es un dato.** Escenas en fila (1 a 10 s cada una, hasta 30 s en total, en cuadros enteros a
  30 cuadros por segundo), cada una con un fondo de la marca y hasta cinco elementos de un catálogo cerrado: un texto
  nombrado por su ruta en la versión, una foto del negocio por su huella, el logo y la acción principal. Las entradas son
  de un catálogo corto (`aparece`, `sube`, `desliza`, `ninguna`). Quien escribe la composición no escribe HTML ni
  código: `compila.ts` la convierte en un `index.html` **sin scripts**, con animaciones CSS que HyperFrames adelanta
  cuadro por cuadro. Un texto que no está en la versión, una foto que no es del negocio o una fuente sin archivo no
  compilan.
- **El material** es lo único que entra: los colores y las fuentes de la marca (con su archivo: una fuente de la máquina
  cambiaría los cuadros), los textos de la versión, las fotos del negocio y su logo **byte por byte** (se escala, no se
  redibuja).
- **El proyecto se revisa antes de rendir** (`revisaProyecto`): ninguna dirección de red, script, marco, enlace,
  `@import`, `.env` ni nada que suene, y toda ruta dentro de `assets/`.
- **El render** (`render.ts`) corre HyperFrames 0.9.34 (fijado exacto en la raíz) dentro de
  `unshare -rn --pid --fork --kill-child`: red propia con solo `lo`, procesos propios. El entorno es nuevo (ni una llave
  del proceso) con la telemetría, la búsqueda de actualizaciones y la carga de `.env` apagadas, y el navegador es el
  fijado en `navegador.json`, comprobado por su huella antes de cada render. Con tiempo máximo (`TIEMPO_MAXIMO_MS`,
  180 s: se puede pedir menos, nunca más): al pasarse se mata todo el espacio de procesos y no queda video. De uno en uno.
  De HyperFrames solo se usa `render`: ni su nube, ni publicar, ni su registro, ni `capture`.
- **La marca de borrador** es una franja fija arriba (`ZONA_BORRADOR`); la página se compone igual sin ella.
- **Los servicios externos** (`src/externos/`, fase 7b), apagados para cada negocio hasta que una persona del cliente con
  permiso de aprobar los enciende: la **voz** de ElevenLabs (verificada con el transcriptor local, como la local), una
  **imagen generada** por OpenAI (solo si el negocio no tiene fotos; a WebP sin red) y un **avatar** de HeyGen que dice la
  voz ya verificada, mudo, en un recuadro que aparta el texto. Las llaves las tiene solo el **proceso de medios**; su
  **puerta** mira antes de cada llamada si está encendido, que lo que sale sea solo el guion o la indicación (ni correo,
  ni teléfono, ni dirección web), la caché por huella y por negocio, y el tope del mes (`externos.json`: 5, 5 y 10 USD);
  y anota la bitácora sin contenido ni llave. Si no se puede, la estación se hace con lo local y se dice.
- **Ver sin ver entero** (`cuadros.ts`): la huella de cada cuadro (`framemd5`), la hoja de doce cuadros de principio a
  fin, la medida del video y la comparación del borrador con el final fuera de la franja (PSNR por cuadro, umbral 50 dB).

### Qué no hace

- Ningún sonido más que la voz del guion (RF-72): la revisión admite solo esa pista, por su huella y su etiqueta, y
  el avatar, por su huella y su etiqueta **muda**; rechaza todo otro `<audio>`, `<video>` o archivo de audio o video; un
  video que sale con otra cantidad de pistas se borra y no se entrega. Dura a lo más 30 s (RF-71).
- **El trío del video** (`trioDeVideo`): quien reparte (el departamento deja la verdad de la versión en su expediente),
  un agente por video (`motorVideo`, en su carpeta) y el **Supervisor de video** (`reglas/video.json`: formato y una
  pista, respaldo y lo prohibido, textos de la versión, logo, imágenes, avatar, marca de borrador, la voz oída desde el
  video, cada frase en su cuadro, destellos por WCAG 2.3.1, texto quieto y la cola: doce reglas). Un rechazo vuelve al agente con sus hallazgos; una
  persona aprueba la huella exacta.
- Todavía no: el logo subido por el negocio, un clip de alguien del cliente en cámara (pide su C3 de subida de video),
  ni ninguna llamada a un servicio externo real (sus adaptadores solo se han probado contra uno simulado).

## Casos de uso

- **Una persona pide el video de su landing**: sale en 9:16 (historias y reels) y en 16:9 (YouTube, pantallas), con la
  marca de borrador hasta que una persona lo apruebe.
- **El agente de video propone una pieza** (fase 7): escribe la composición, se compila y se rinde aquí, y el Supervisor
  de video la juzga por su hoja de cuadros.
- **Pedir otra vez el mismo video**: la misma composición da el mismo video, cuadro por cuadro; lo revisado es lo que se
  entrega.

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18` (`engines`), Linux con espacios de nombres de usuario (`unshare -rn` sin privilegios).
- **Dependencias del sistema**: `hyperframes` 0.9.34 fijado exacto en la raíz del repo, FFmpeg y `ffprobe` (probado con
  8.0.1), `unshare` (util-linux) e `ip` (iproute2). Sin aislamiento el render no corre: nunca corre sin él.
- **CPU, GPU y memoria**: unos 20 s de CPU por un video de 8 s en 1080×1920, un render a la vez; sin GPU (el navegador
  va en software). La voz: unos 1,2 s por tres frases, y el transcriptor pide unos 1,3 GB de memoria mientras corre.
- **Voz**: `sherpa-onnx-node` 1.13.8 (Apache-2.0), la voz Piper es_MX «claude» high (79 MB; su ficha dice apache-2.0) y
  el transcriptor Parakeet TDT 0.6B v3 int8 (465 MB, CC-BY-4.0), fijados por huella en `voz.json` y bajados una vez a
  `.voz/` (fuera de git) con `npm run voz`.
- **Navegador**: `chrome-headless-shell` 152.0.7977.30, fijado por su huella en `navegador.json`; 261 MB en
  `.navegador/` (fuera de git), bajado una vez con `npm run navegador`.
- **Servicios externos**: ninguno. Internet solo para bajar el navegador y la voz la primera vez.
- **Variables de entorno**: ninguna. El render corre con un entorno nuevo, sin heredar nada del proceso.
- **Almacenamiento**: cada video en su carpeta: el MP4 (medido: unos 500 KB por un video de 8 s), el proyecto compilado y
  la casa temporal del render, unos 6,5 MB en total. No guarda nada fuera de ella; guardar los videos aprobados es la fase 7.
- **Salida del perímetro (C4)**: ninguna. El contenido del negocio (textos, fotos, logo) no sale de la máquina: el render
  no tiene red (RF-44) y ningún modelo ve las fotos.

## Uso

```bash
npm run navegador     # una vez: baja chrome-headless-shell 152.0.7977.30 a .navegador/ y comprueba su huella
npm run voz           # una vez: baja la voz y el transcriptor fijados en voz.json a .voz/ y comprueba sus huellas
npm run build
```

```ts
import { composicionBase, rindeVideo } from '@tu-scope/plano-video';
const c = composicionBase(material, { titular: 'bloques.0.titular', apoyo: 'bloques.0.bajada', imagen: huella });
const v = await rindeVideo(c, material, { proporcion: '9:16', borrador: true, carpeta }); // hasta 180 s
```

Con voz: hechos → guion → voz → láminas → pista → render.

```ts
import { armaPista, cargaMotorDeVoz, grabaFrases, guionDePlantilla, hechosDe, laminasDe, rindeVideo } from '@tu-scope/plano-video';
const hechos = hechosDe({ textos: material.textos, accion: material.accion });
const guion = guionDePlantilla(hechos); // o guionCriticado(…) con guionista y crítico de modelo
const voz = await grabaFrases(guion.frases.map((f) => f.texto), cargaMotorDeVoz());
const l = laminasDe(guion, voz.frases.map((f) => f.segundos), material);
const pista = armaPista(voz.frases, l.inicios, duracion);
const v = await rindeVideo(l.composicion, material, { proporcion: '9:16', borrador: true, carpeta, voz: { wav: pista.wav, huella: pista.huella, segundos: pista.segundos } });
```

Lo que este render puede hacer lo fija su C3 (`docs/goals/plano-c3-render.md`, firmado el 2026-11-13): solo el comando
`render` de HyperFrames, 180 s como máximo por video y, antes de rendir composiciones de un cliente real, un espacio de
archivos propio para el render.

## Pruebas

`npm run prueba` (también en `prueba:tools`): el contrato y la compilación, la revisión del proyecto con cada cosa que
no debe pasar, el entorno sin llaves, la huella del navegador, el corte por tiempo y que desde dentro del aislamiento
un servidor testigo de la máquina no recibe nada; y las estaciones (hechos, respaldo del guion, guion ↔ crítico, láminas,
cola, la voz dentro del proyecto) y la voz con un motor falso (qué es «dice el guion», regrabar, la pista); y los
servicios externos contra un proveedor simulado con testigo (apagado no sale nada, solo el texto de la frase, caché por
negocio, tamiz, tope y aviso, HeyGen no baja de un dominio ajeno, un fallo no deja ver la llave, el proceso de medios
exige su secreto), el agente con voz, imagen y avatar externos y su vuelta a lo local, y las reglas `video_imagenes` y
`video_avatar` con sus siembras (47 de 47 el 2026-11-13). Usan un CLI y un motor de voz falsos: no piden navegador ni
modelos, ni llaman a ningún servicio.

Con el navegador y FFmpeg, `node evidencia/render-navegador.ts [carpeta]`: Turno 25 con una foto y un logo, en 9:16 y
16:9 (26 de 26 el 2026-11-13): dos renders con la misma huella en los 240 cuadros, el borrador que solo cambia en su
franja (PSNR mínima 54,7 y 53,9 dB fuera de ella; un texto cambiado baja a 19,5 y 23,1), la hoja de cuadros, el logo
idéntico, un proyecto con una dirección de red que no se rinde y, saltándose la revisión, no llega al testigo (sin
aislar, sí), un render cortado que no deja video, ni navegador vivo, ni cambia la página, los videos sin pista de
sonido, una composición de 32 s que no se rinde, y un proyecto con audio que no pasa la revisión y que, rendido
saltándosela, sí sale con sonido y el medidor lo ve.

Con la voz, `node evidencia/voz-navegador.ts [carpeta]`: el guion de plantilla de Turno 25 con la voz y el transcriptor
de verdad (13 de 13 el 2026-11-13): las tres frases grabadas y verificadas al primer intento, una cifra cambiada que no
pasa, el video con una sola pista que, transcrita desde el MP4, dice la frase de cada escena, cada frase a 40-50 ms del
corte de su escena, el mismo video (316 cuadros y el mismo sonido) con la voz guardada, y una pista ajena que no se rinde.

De punta a punta, `node evidencia/trio-navegador.ts [carpeta]`: el encargo de Turno 25 por el trío del video en un proceso
(todo en verde el 2026-11-13): quien reparte deja la verdad en su expediente, el agente hace el video, el Supervisor aprueba
con las doce reglas en verde (68 s), la descripción para subirlo dice que la voz se generó con IA, una persona aprueba la
huella exacta y un byte cambiado la revoca; y, sobre copias del
video real, caen una frase que la voz no dice, la voz corrida 0,6 s, cuatro destellos por segundo y un formato que falta,
mientras dos destellos por segundo pasan.

El avatar con el navegador de verdad, `node evidencia/avatar-navegador.ts [carpeta]` (11 de 11 el 2026-11-13), con un
clip de prueba que trae su propio tono de 1 kHz: en 9:16 y 16:9, una sola pista y el tono 35 dB debajo de la voz; el
avatar se ve y se mueve en su recuadro; dos renders con los mismos cuadros; el final es el borrador fuera de la franja
(PSNR mínima 53,8 dB); y un avatar que sonaría no pasa la revisión.

Con los tres servicios encendidos y simulados en la máquina, `node evidencia/trio-externos-navegador.ts [carpeta]`
(8 de 8 el 2026-11-13): sobre Turno 25 sin fotos, el Supervisor aprueba con las doce reglas un video con voz externa,
imagen generada y avatar; la descripción para subirlo dice que la voz, el presentador y una imagen se generaron con IA; a
«ElevenLabs» salen solo frases del guion; a «OpenAI», una indicación sin correo, teléfono ni dirección; una sola pista y
el tono del avatar no se cuela; el mismo encargo otra vez no llama a ningún servicio.
