# plano-video

El video de una landing en Plano (spec 016, PRP-015 fase 6): un video corto con la marca, los textos y las fotos de una
versión, en 9:16 y en 16:9, rendido **en la máquina**, sin red y sin llaves.

## Qué hace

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
- **Ver sin ver entero** (`cuadros.ts`): la huella de cada cuadro (`framemd5`), la hoja de doce cuadros de principio a
  fin, la medida del video y la comparación del borrador con el final fuera de la franja (PSNR por cuadro, umbral 50 dB).

### Qué no hace

- No escribe la composición: la de `composicionBase` es una de tres escenas para probar; la del agente es la fase 7.
- Todavía no lleva sonido: su único sonido será la voz del guion (RF-72, decidido el 2026-11-13), que pone su estación
  en la fase 7. Hasta entonces la revisión rechaza `<audio>`, `<video>` y todo archivo de audio o video, y un video que
  sale con una pista de sonido se borra y no se entrega. Dura a lo más 30 s (RF-71).
- No guarda videos ni los aprueba (fase 7) y no mide destellos (fase 7).
- No guarda el logo del negocio: lo recibe como archivo. Subirlo es parte de la fase 7.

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
  va en software).
- **Navegador**: `chrome-headless-shell` 152.0.7977.30, fijado por su huella en `navegador.json`; 261 MB en
  `.navegador/` (fuera de git), bajado una vez con `npm run navegador`.
- **Servicios externos**: ninguno durante el render. Internet solo para bajar el navegador la primera vez.
- **Variables de entorno**: ninguna. El render corre con un entorno nuevo, sin heredar nada del proceso.
- **Almacenamiento**: cada video en su carpeta: el MP4 (medido: unos 500 KB por un video de 8 s), el proyecto compilado y
  la casa temporal del render, unos 6,5 MB en total. No guarda nada fuera de ella; guardar los videos aprobados es la fase 7.
- **Salida del perímetro (C4)**: ninguna. El contenido del negocio (textos, fotos, logo) no sale de la máquina: el render
  no tiene red (RF-44) y ningún modelo ve las fotos.

## Uso

```bash
npm run navegador     # una vez: baja chrome-headless-shell 152.0.7977.30 a .navegador/ y comprueba su huella
npm run build
```

```ts
import { composicionBase, rindeVideo } from '@tu-scope/plano-video';
const c = composicionBase(material, { titular: 'bloques.0.titular', apoyo: 'bloques.0.bajada', imagen: huella });
const v = await rindeVideo(c, material, { proporcion: '9:16', borrador: true, carpeta }); // hasta 180 s
```

Lo que este render puede hacer lo fija su C3 (`docs/goals/plano-c3-render.md`, firmado el 2026-11-13): solo el comando
`render` de HyperFrames, 180 s como máximo por video y, antes de rendir composiciones de un cliente real, un espacio de
archivos propio para el render.

## Pruebas

`npm run prueba` (también en `prueba:tools`): el contrato y la compilación, la revisión del proyecto con cada cosa que
no debe pasar, el entorno sin llaves, la huella del navegador, el corte por tiempo y que desde dentro del aislamiento
un servidor testigo de la máquina no recibe nada. Usan un CLI falso: no piden navegador.

Con el navegador y FFmpeg, `node evidencia/render-navegador.ts [carpeta]`: Turno 25 con una foto y un logo, en 9:16 y
16:9 (26 de 26 el 2026-11-13): dos renders con la misma huella en los 240 cuadros, el borrador que solo cambia en su
franja (PSNR mínima 54,7 y 53,9 dB fuera de ella; un texto cambiado baja a 19,5 y 23,1), la hoja de cuadros, el logo
idéntico, un proyecto con una dirección de red que no se rinde y, saltándose la revisión, no llega al testigo (sin
aislar, sí), un render cortado que no deja video, ni navegador vivo, ni cambia la página, los videos sin pista de
sonido, una composición de 32 s que no se rinde, y un proyecto con audio que no pasa la revisión y que, rendido
saltándosela, sí sale con sonido y el medidor lo ve.
