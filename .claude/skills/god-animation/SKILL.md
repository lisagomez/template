---
name: god-animation
description: "Exprimir al máximo la capacidad creativa del modelo en animación de todo tipo: videos generados por código (imagen, música y efectos), piezas vivas interactivas en un HTML, y flujos mixtos con imágenes generadas. Guarda las palabras que desatan al modelo, el oficio aprendido, la galería de referencias y estilos, y la bitácora de prácticas. Usar ante 'haz una animación/video de X', 'como el de civilización occidental', 'sorpréndeme', 'practiquemos animación' o al analizar referencias nuevas. NO: editar grabaciones reales."
disable-model-invocation: true
---

# god-animation · rieles, no riendas

Documenta lo que ya encontramos: las palabras que hacen rendir mejor al
modelo, las referencias de código, de imagen y de estilos. Default: **libertad total por código**;
el modelo genera imagen y sonido como considere. Tampoco se le dicta la historia: se le da el
tema y la vara, y él decide qué contar.

## Tesis

Los mejores resultados de sep 2026 salieron de **una frase y libertad**, no de plantillas.
Vincent (autor de video-shotcraft, 9.5K estrellas) recomienda desinstalar las skills de video;
pleometric observó que Claude rinde peor amarrado a herramientas de terceros (incluso Remotion)
y mejor en terminal y navegador con una sola restricción de formato. Por eso esta skill no
trae recetario ni motor obligatorio. Trae tres cosas:

1. **Invocación** que sube la vara y abre el medio → [references/invocacion.md](references/invocacion.md)
2. **Oficio** destilado de lo que ya asombró (sincronía, motivo, respiración) → [references/oficio.md](references/oficio.md)
3. **Memoria viva**: galería de referencias y estilos, y bitácora de cada práctica →
   [references/galeria.md](references/galeria.md) · bitácora en `docs/animacion/practicas.md` (fuera de la skill)

## Modos

| Modo | Cuándo | Referente |
|---|---|---|
| **Código puro** (default) | Video renderizado: imagen, música y SFX salen del mismo código y la misma línea de tiempo | vittorio «occidente», Vincent «partículas», other__reality |
| **Pieza viva** | El resultado se toca: un HTML sin dependencias, en tiempo real | Axton «moyun» (tinta con fluidos en GPU + guqin sintetizado) |
| **Mixto** | El estilo pide personajes o ilustración rica: imágenes generadas como referencia o capa, compuestas y animadas por código | Donald Jewkes, pleometric (PC-98) |

En modo mixto la generación de imágenes usa la herramienta que tengas (por ejemplo la
skill `image-generation`). Si el modelo no pide imágenes, no se las imponemos.

## Ciclo de trabajo

1. **Invocar.** Compilar el prompt con la anatomía de `invocacion.md`: identidad, vara
   heterogénea, tema abierto, tiempo sin prisa, medio libre, solo restricciones de entrega.
   No meter tu opinión sobre el contenido; si alguien la pide, se da aparte, pero el
   prompt no la dicta.
2. **Dejar trabajar.** Sesión larga y autónoma en una carpeta de práctica fuera del repo
   (`~/animacion/practicas/<fecha>-<slug>/`), para que los videos no entren a git. Donald dejó 12 horas.
3. **Ver con ojos.** Hoja de cuadros y medición de sincronía con [scripts/](scripts/):
   `hoja.sh <video>` y `sincronia.py <video>` (con `~/.venvs/god-animation/bin/python`: con
   `python3` a secas falla, ver `ORIGEN.md`). Mirar los cuadros, no confiar en el log.
4. **Empujar la vara, no comparar.** La ronda siguiente se escribe contra la vara
   («¿esto deja boquiabierto a un niño y a un experto?»), nunca contra una versión base. Las
   piezas que más asombraron tuvieron varias rondas.
5. **Registrar.** Una entrada en `docs/animacion/practicas.md`, fuera de la skill, así que se
   escribe sin CDC: prompt exacto, rondas, qué asombró, qué falló, qué palabra funcionó. Si una
   lección se repite en dos prácticas, se **propone** para `oficio.md`; si un prompt nuevo
   funciona, para `invocacion.md`. Editar la skill es un CDC: las propuestas se juntan y entran juntas.

## Estilos y vara

Dos capas, cada una entregada en su momento para no bajar el techo del modelo:
1. **Gusto, siempre visible:** fichas de una página, [estilos/motion.md](estilos/motion.md)
   (diario, la cara manda) y [estilos/cinematico.md](estilos/cinematico.md) (piezas especiales).
   Son palabras, no ejemplos, y son de muestra: reescríbelas con el gusto de tu canal.
2. **Referencias como vara:** el agente genera sus ideas a ciegas primero y solo después ve
   `galeria.md` para superarla; mejor aún, las ve un agente crítico aparte que juzga el resultado.

Si un agente en blanco le gana a uno con estilos, adelgaza los estilos.

## Límites

- No es edición de grabaciones reales (en este repo no hay skill para eso). Si una pieza de aquí
  va a un video, se entrega como pieza y la edición decide cómo integrarla.
- Los videos de referencia no vienen en el paquete (pesan ~1 GB). La fuente durable es la URL
  de cada post en `galeria.md`; se bajan con `yt-dlp <url>` a `~/animacion/referencias/`, fuera del repo.
- video-shotcraft se consulta como biblioteca, no se instala (sus reglas de estética están
  destiladas en `oficio.md`).
