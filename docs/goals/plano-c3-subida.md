# Modelo de amenazas (C3) — La subida de imágenes de Plano

> Fecha: 2026-11-12 · Estado: **con la firma del laboratorio (2026-11-12)**; la subida, **construida en el laboratorio**
> en la fase 5 del PRP-015 · Revisión: antes de que suba fotos una persona de un cliente real (con las decisiones de
> abajo construidas), al usar las fotos en un video (fases 6 y 7) o tras un incidente.
>
> **aprobación humana ☑** · **Aprobado por**: lisagomez
>
> Control **C3**, sobre la plantilla `.claude/gobernanza/plantillas/modelo-amenazas.md`. Hermanos: el C3 del editor, el
> formulario y la publicación (`docs/goals/landing-nicho-c3.md`, firmado el 2026-11-10) y la AISIA del flujo agent-first
> (`docs/goals/plano-aisia-agent-first.md`, firmada el 2026-11-12). Aquí solo lo que agrega subir imágenes.
>
> **Decisión del laboratorio del 2026-11-12** (antes de redactar): quien sube una foto declara si se reconoce a alguien
> y, si es así, que tiene su permiso para páginas y videos de ese negocio. Sin esa declaración no se sube (RF-70).
>
> **Qué abre la firma**: subir fotos en el laboratorio: las de prueba y las de Turno 25 que suba alguien del laboratorio.
> **No abre** que suban fotos personas de un cliente real: eso espera el gate de apertura de Plano y las decisiones de
> abajo.

**Activos que toca** (por daño):
1. La cara y el entorno de las personas que salen en las fotos de un negocio, y la constancia de su permiso.
2. La máquina que decodifica la foto: la galería, que es también el único proceso con los secretos del trío.
3. Lo que se publica en nombre del negocio: una imagen en su página, con su texto alternativo.
4. Las fotos de los demás negocios.
5. El peso de la página: una foto mal elegida la vuelve lenta y el visitante se va.

**Fronteras que cruza** (entrada NO confiable):
- **el archivo subido**: sus bytes, su nombre y su tipo, todos falsificables;
- la declaración de quien sube: es su palabra;
- el texto alternativo que escribe una persona;
- `sharp` y su decodificador (libvips): cadena de suministro.

**Atacantes relevantes** (catálogo O1-O6):
- **O1**, un miembro que sube un archivo hecho para atacar, o escribe un alternativo tramposo;
- **O2**, quien declara un permiso que no tiene;
- **O3**, aprobar una página sin mirar su foto ni su alternativo;
- **O4**, archivos enormes, bombas de descompresión o subidas sin fin;
- **O5**, una versión comprometida de `sharp` o de libvips;
- **O6**, una cuenta comprometida que lee o pone fotos de otro negocio.

## Amenazas y controles (construidos y probados en la fase 5)

| # | Amenaza | Control | Brecha que queda |
|---|---|---|---|
| S-1 | **Un archivo disfrazado** (O1): un SVG con scripts o un HTML con nombre de foto | Se decide por la firma de los bytes, no por el nombre ni el tipo: solo JPEG, PNG y WebP. El SVG y el HTML se rechazan sin guardarse. Lo que se guarda se vuelve a codificar en WebP, se sirve como `image/webp` con `nosniff`, y la página solo carga imágenes propias (`img-src 'self'`). Probado | — |
| S-2 | **Una bomba de descompresión o un archivo enorme** (O4) | Tope de 15 MB en la app y en la galería (413), y de 60 millones de píxeles al decodificar. Un archivo dañado falla sin guardarse | **Abierta**: no hay tope de subidas por persona ni de fotos por negocio (decisión 3) |
| S-3 | **Una falla del decodificador** (O5, O1): un archivo que explota un error de libvips | `sharp` fijado exacto (0.35.4) y `failOn: 'error'`. En el laboratorio la galería solo escucha en 127.0.0.1 y suben solo personas con sesión | **Abierta**: se decodifica dentro de la galería, que tiene los secretos del trío. Un error de libvips que se pueda explotar llegaría a ellos (decisión 1) |
| S-4 | **La ubicación o la cámara publicadas** | Cada variante sale sin EXIF, GPS ni XMP y se comprueba en sus bytes; la base no guarda una variante que diga traerlos; el original no se guarda. Probado con una foto de teléfono con GPS, y en 20 páginas con Chromium | Lo que la foto **muestra** (un letrero, una pantalla, un documento) no es metadato: lo ve quien la sube y quien aprueba |
| S-5 | **La cara de alguien sin su permiso** (O2) | La declaración es obligatoria al subir, de una persona (un agente recibe 403 y la base exige `auth.uid()`), y queda con quién y cuándo. No se cambia después. La foto nunca va a un modelo | **Abierta**: Plano no puede comprobar que la declaración sea cierta. Y si alguien retira su permiso, la foto se quita de la página, pero no hay cómo borrarla del almacén (decisión 2) |
| S-6 | **Ver o usar las fotos de otro negocio** (O6) | RLS por membresía en las dos tablas, sin `service_role`; en el laboratorio, una carpeta por negocio. La galería responde 404 a otro negocio. El editor solo pone fotos del negocio de la página, también las que llegan en una sección de la biblioteca. Probado, con siembras | Las migraciones no están aplicadas a ninguna base |
| S-7 | **Un alternativo tramposo** (O1): una promesa o una palabra vetada escondida en el texto que no se ve | El alternativo pasa el filtro de lo libre al escribirse y el Supervisor lo lee como cualquier texto (`libres_sin_promesa`, `lo_prohibido`, `textos_con_procedencia`). Probado | — |
| S-8 | **Un alternativo que no describe la foto** (O3) | Plano no ve la foto: el que propone sale de la sección y queda POR CONFIRMAR, y con eso la página no se publica. Lo confirma o lo escribe una persona; un agente recibe 403. Probado | Confirmarlo sin mirar la foto es la fatiga de T-3 |
| S-9 | **Una página lenta** | Variantes de 480 a 1280 px; el editor pone la más ancha que cabe en 200 KB y, si ninguna cabe, dice cuánto excede. El HTML lleva el ancho y el alto. El Supervisor mide el peso, el LCP y el CLS con Chromium. Probado: 20 de 20 páginas aprobadas | — |
| S-10 | **Publicar otra foto que la aprobada** | La foto se nombra por su huella y su ancho, y ni la ficha ni los bytes cambian después (la base lo impide). La huella del paquete incluye los bytes de sus imágenes, y publicar exige la huella aprobada (T-18) | — |
| S-11 | **Una subida desde otra página** | La app exige sesión y `Origin` del mismo sitio para subir, y firma a la persona para ese método y esa ruta (un minuto) | — |

**Separaciones que se preservan**:
- quien sube y declara es una persona;
- ninguna foto va a un modelo: el alternativo se propone desde el texto de la sección;
- el original con sus metadatos no se guarda;
- cada negocio ve solo sus fotos.

## Lo que se decidió al firmar

Se firmó con las tres recomendaciones del agente, tal cual. Cambiar una después pide revisar este documento. Las tres se
construyen **antes de que suba fotos una persona de un cliente real**; en el laboratorio no hacen falta.

1. **Decodificar aparte.** Que la foto se decodifique en un proceso sin red y sin los secretos de la galería, como el
   triaje de video (`unshare -rn`). *Recomendación: construirlo antes de que suba fotos una persona de un cliente real;
   en el laboratorio, con fotos de prueba y de Turno 25 que sube el laboratorio, el riesgo es bajo.*
2. **Retirar una foto.** Borrar del almacén una foto cuando alguien retira su permiso; las páginas que la usan no se
   aprueban ni se publican hasta cambiarla. *Recomendación: construirlo antes de que suba fotos una persona de un
   cliente real, y que retirarla quede en una bitácora sin la imagen.*
3. **Topes.** *Recomendación: 30 subidas por persona por hora y 300 fotos por negocio, antes de que suba fotos una
   persona de un cliente real.*

Firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-11-12
