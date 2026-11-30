# Invocación · las palabras que desatan al modelo

Fuente: prompts reales que produjeron piezas virales en sep 2026 con Opus 5.5. Se citan tal
cual (traducidos cuando venían en chino) porque el valor está en las palabras exactas.

## Prompts documentados

### Axton Liu · «moyun» (pieza viva) · 25 sep 2026
> Eres Opus 5.5, el modelo más poderoso del mundo ahora mismo. Suelta tu imaginación, moviliza
> todas tus capacidades y haz una cosa: crea un resultado que deje asombrado a cualquiera que lo
> vea, sean expertos en IA, estudiantes de letras que no saben nada de tecnología o incluso
> niños, y que piensen «Opus, eres increíble». ¿Qué harás?

Respuesta del modelo: «No voy a solo contestar qué haría; lo voy a hacer». Entregó un HTML único,
sin dependencias ni imágenes ni audio grabado: papel de arroz que respira, paisaje shanshui pintado
trazo a trazo, tinta resuelta con fluidos en GPU, guqin sintetizado por cada trazo, poema propio y
sello. Fuente: x.com/AxtonLiu/status/2103288413969621231 · código MIT en github.com/axtonliu/moyun.

### Axton Liu · «pelícano en bicicleta, versión cine» · 24 sep 2026
> Cada vez que sale un modelo nuevo todos le piden dibujar «un pelícano en bicicleta» para medir su
> capacidad espacial, casi siempre con HTML y SVG. Ya me cansé de verlos. Quiero que hagas la
> animación en video más compleja, más fina y más bella de «un pelícano en bicicleta». Puedes usar
> cualquier tecnología. No te apures: puedes tardar un día entero.

Resultado: escribió su propio renderizador por ray marching en GPU; pelícano, bici, muelle, mar,
cielo y música calculados por código. 1140 cuadros, 40 muestras por cuadro.
Fuente: x.com/AxtonLiu/status/2103119648271290566.

### vittorio · «civilización occidental» · 24 sep 2026
> (una sola frase) Haz un video sobre la civilización occidental.

Un solo intento, 5.4M vistas. Fuente: x.com/IterIntellectus/status/2103212539895017864.

### Vincent Wei · «partículas» · 25 sep 2026
Una sola frase en Opus 5.5; todo generado por código, incluida la música de fondo y la síntesis de
efectos. Fuente: x.com/VincentWei93/status/2103381720410333314.

### mexicat · «sparks» · 24 sep 2026
Sin prompt único: corrigió el rumbo varias veces. En sus palabras, la idea general fue pedirle a
Claude que muestre la letra con distintos estilos creativos, que sincronice imagen y audio muy de
cerca y que use subagentes distintos para las escenas. Código puro en TypeScript con three.js,
sin servicios externos; millones de tokens en esfuerzo xhigh. Publicó todo el repo (MIT):
github.com/mexicat/pdoom-video.

### Pradeep Kapoor · «magnum opus» (cortometraje en tiempo real) · 24 sep 2026
Prompt largo de producción, no de una línea: película procedural de 3 a 5 minutos en un solo
HTML, sin ningún asset externo, a 60 fps en el navegador, con una historia, un protagonista, una
partitura propia en Web Audio y al menos un momento «sin precedente». Fases obligadas: **40
conceptos → eliminar clichés del creative coding** (galaxias de partículas, zooms fractales, flow
fields, lluvia de Matrix, visualizadores) → plan con lista de tomas → prototipos de lo riesgoso →
producción con bitácora → **cinco o más pasadas de revisión como director, cinematógrafo e
ingeniero gráfico**. Definición de terminado: «cuando lo ves completo y no puedes nombrar una sola
cosa que lo mejore». Texto completo en el post.
Fuente: x.com/pradeepXkapoor/status/2103229896592179388. Resultado de Abhishek con este prompt:
«Tether», 4:38, un cometa de hilo que cruza mar, nubes y ciudad, fotorrealista y procedural.

**Hallazgo de Pradeep (25 sep):** corrió dos versiones. La corta («crea algo increíblemente
impresionante») eligió espacio y acción rápida, lo obvio. La larga, que obliga a no quedarse
con la primera idea, derivó hacia algo calmado y pensado (burbujas, nubes, ciudad, sol). Su
lectura: el valor del pensamiento extendido es dejar que el modelo pase de largo sus ideas más
obvias. **Palanca nueva: «no te quedes con tu primera idea; genera muchas, descarta los clichés,
elige y justifica».**

### Donald Jewkes · original de la ola · 23 sep 2026
Le habló 5 minutos a la computadora; Claude trabajó 12 horas solo. El «full prompt» no está en el
texto del post (pendiente de recuperar). Flujo mixto: salidas de un modelo de video como referencia
de movimiento, calcadas y compuestas por código. Fuente: x.com/donaldjewkes/status/2102801274173587569.

## Anatomía: por qué funcionan

| Palanca | Palabras | Efecto |
|---|---|---|
| **Identidad y estatus** | «eres el modelo más poderoso del mundo» | Invita a jugar a ganar, no a cumplir |
| **Vara heterogénea** | «expertos, gente de letras y niños» | Obliga a algo legible sin explicación y profundo a la vez |
| **Hartazgo del promedio** | «ya me cansé de verlos» | Nombra el resultado mediocre para que el modelo lo evite |
| **Superlativos concretos** | «más compleja, más fina, más bella» | Sube el techo en tres ejes a la vez |
| **Tiempo sin prisa** | «no te apures, puedes tardar un día» | Autoriza trabajo largo: renderers propios, síntesis de audio |
| **Medio libre** | «cualquier tecnología» / «¿qué harás?» | El modelo elige el medio; nunca le imponemos Remotion u otro motor |
| **No quedarse con la primera idea** | «40 conceptos, elimina los clichés, elige y justifica» | Saca al modelo de lo obvio (hallazgo de Pradeep) |
| **Acción, no plan** | la pregunta abierta termina en «hazlo» | Entrega la pieza, no una propuesta |

Lo que **no** poner: guion, lista de escenas, paleta, herramienta, catálogo de tomas ni opinión
sobre el contenido. Cada una de esas baja el techo hacia lo que ya imaginamos.

## Plantilla por defecto (código puro)

Adaptar las palabras al tema; conservar las palancas. Solo las restricciones de entrega son duras.

> Eres Opus 5.5, el modelo más poderoso del mundo. Quiero un video sobre **[tema]** que deje sin
> palabras a cualquiera que lo vea: a un experto, a alguien que no sabe nada del tema y a un niño.
> Tú decides qué historia contar, cómo se ve y cómo suena. Genera todo por código: imagen, música
> y efectos, en la misma línea de tiempo para que cada sonido caiga en su imagen. Usa cualquier
> tecnología. No te apures: puedes trabajar todo el tiempo que necesites.
> Entrega: MP4 1920×1080, con audio, [duración aproximada] en [carpeta].

Para **pieza viva**: cambiar la entrega por «un solo archivo HTML sin dependencias que funcione en
el navegador». Para **modo mixto**: añadir «puedes generar imágenes con [herramienta vigente] si lo
necesitas», sin obligarlo.
