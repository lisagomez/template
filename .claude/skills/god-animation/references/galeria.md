# Galería · referencias y estilos

Si guardas copias locales, usa `~/animacion/referencias/`, fuera del repo (videos y hojas de
cuadros en `analisis/*.hoja.jpg`). La URL es la fuente durable; si falta el archivo, se vuelve a bajar
con `yt-dlp <url>`. Nuevas referencias entran aquí con la misma
forma: qué es, cómo se hizo, qué enseña.

## Código puro

| Pieza | Estilo | Qué enseña |
|---|---|---|
| **vittorio · occidente** · 2:16 · [post](https://x.com/IterIntellectus/status/2103212539895017864) | Pergamino sepia y dibujo lineal de monumentos, tipografía romana dorada y roja, actos oscuros con fuego y espacio | Motivo que hila (fuego), una palabra por escena, año y barra de progreso, sincronía 3.2×. Un solo intento |
| **Vincent · partículas / Anthropic** · 3:44 · [post](https://x.com/VincentWei93/status/2103381720410333314) | Oscuro cálido con partículas y luz, luego papel marfil con líneas finas y un solo acento coral; chino | Contención: pocas cosas en pantalla, mucha luz y tiempo. Música de fondo también por código |
| **other__reality** · 2:37 · [post](https://x.com/other__reality/status/2102514581684052169) | Código puro sobre canción ajena | Versión pura de la misma canción que pleometric; ritmo más lento (12 cortes/min) |
| **mexicat · sparks** · 2:37 · [post](https://x.com/_mexicat/status/2103108369569726802) · repo MIT en [github](https://github.com/mexicat/pdoom-video) | HUD oscuro con un solo naranja, «láminas de un tratado ilustrado del fin del mundo»: grabado, osciloscopio, papel burocrático, 3D por raymarching; tipografía gigante | **Código puro confirmado por el autor** (TypeScript + three.js en navegador, Chrome sin ventana + ffmpeg; sin APIs de imagen). La música es ajena: la sincronía sale de **analizar la canción** (stems con Demucs, letra alineada palabra por palabra, beats, kicks y envolventes) y que cada escena lea esos datos. Una biblia de estilo (`docs/TREATMENT.md`), un motor común (`docs/ENGINE.md`) y un subagente por escena. Millones de tokens en xhigh y varias correcciones de rumbo |
| **pleometric · feed TikTok** · 0:47 vertical · [post](https://x.com/pleometric/status/2102572941699354900) | Vertical, código puro | Formato vertical nativo |
| **Himanshu · showreel** · 0:15 · [post](https://x.com/himanshutwtxs/status/2103495232637882858) (y [versión Medium](https://x.com/himanshutwtxs/status/2103496795540389960), [réplica de Pulkit](https://x.com/_pulkitxm/status/2103507418428973338)) | Blanco y gris carbón con un azul y un rojo, tipografía condensada, anotaciones a mano | El modelo se «presentó» enseñando los principios de animación con notas en pantalla: squash, stagger, ease in-out contra lineal, follow-through, anticipación. Prompt de una línea: «showreel para un currículum, go all out» |
| **Himanshu · Mem0** · [post](https://x.com/himanshutwtxs/status/2103503774203752450) | Promo de producto oscura con acento amarillo | Un solo intento sin instrucciones. Estructura de promo completa: problema («tu agente olvida») → producto → 2 líneas de código → métricas que corren → prueba social (estrellas en GitHub) → tagline → logo |

## Pieza viva

| Pieza | Estilo | Qué enseña |
|---|---|---|
| **Axton · moyun** · [demo](https://axtonliu.github.io/moyun/) · código MIT en [github](https://github.com/axtonliu/moyun) (55 KB) | Tinta shanshui sobre papel de arroz, sello rojo, guqin | Un HTML sin dependencias puede contener simulación de fluidos, audio sintetizado y poesía propia. El prompt no pidió nada de eso |
| **Abhishek · «Tether»** · 4:38 · [post](https://x.com/abhishek_n/status/2103483912551092483) · con el prompt «magnum opus» de Pradeep | Cine fotorrealista procedural: tejido, luna sobre el mar, nubes al atardecer, ciudad costera, luces que suben | No es dibujo: es render 3D en tiempo real con shaders propios (niebla volumétrica, agua, nubes, profundidad de campo, bokeh). Un protagonista (el cometa y su hilo) y un arco. Stills de Pradeep: burbuja sobre pasto con desenfoque real |

## Mixto (imagen o video generado + código)

| Pieza | Estilo | Qué enseña |
|---|---|---|
| **Donald Jewkes** · 2:21 · [post](https://x.com/donaldjewkes/status/2102801274173587569) | Anime pop sobre papel crema, rayos rosas y azul marino, sellos de fecha y P(doom) | Referencias de un modelo de video calcadas y compuestas; 12 h autónomas desde 5 min de voz. 42 cortes/min |
| **pleometric · PC-98** · 2:37 · [post](https://x.com/pleometric/status/2103082510607610023) | Anime retro japonés PC-98 desde su galería de imágenes | Apuntar al modelo a una galería propia fija el estilo. 68 cortes/min. En el hilo del post explica su flujo |

## Estilos vistos (para nombrar en un empuje, no para imponer)

Pergamino y dibujo lineal · tinta shanshui · partículas cálidas sobre negro · marfil con línea
fina y acento único · anime pop de papel · anime PC-98 · HUD técnico oscuro con un color ·
tipografía cinética gigante.

## Bibliotecas consultables (no instaladas)

- video-shotcraft (de Vincent): 157 tarjetas de toma con demos Remotion y 149 SFX libres
  (Apache 2.0). Sirve para buscar un movimiento concreto; sus reglas ya están en `oficio.md`.
- [JohnHeibel/PDoomVideo](https://github.com/JohnHeibel/PDoomVideo): código fuente de un video
  de Opus 5.5 sobre «I'm Upping My P(doom)».
