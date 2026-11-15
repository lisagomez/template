# Oficio · lo que ya asombró, destilado

Esto no se le dicta al modelo en la primera invocación. Sirve para **ver** cada ronda
y para escribir el empuje de la siguiente cuando algo falla. Cada regla trae su evidencia.

## Sonido pegado a la imagen

- **Misma línea de tiempo.** En código puro el golpe sonoro se programa en el cuadro exacto del
  corte; no se ajusta a oído después. Medido (25 sep, `scripts/sincronia.py`): en «occidente» la
  energía de ataque junto al corte es **3.2×** la media, ~90 ms después (3 cuadros); en Donald
  2.2× a +57 ms. Los que mezclan audio ajeno quedan ~1.9× y con desfase.
- Vara: un corte sin golpe o un golpe sin imagen se nota. Si la medición baja de ~2×, empujar.

## Estructura que sostiene 2 minutos

Anatomía de «occidente» (136 s, 24 cortes/min):
- **Un motivo que hila todo:** el fuego de Prometeo abre, cruza las eras y cierra
  («THE FIRE IS STILL BURNING… ACCELERATE»). El cierre repite la apertura, transformada.
- **Tres actos de materia:** oscuro con fuego → pergamino con dibujo lineal por era → espacio
  oscuro. El cambio de material marca el cambio de acto.
- **Una palabra enorme por escena** en dorado o rojo; el resto es susurro tipográfico.
- **Instrumentos de orientación:** año en la esquina y barra de progreso abajo; el espectador
  siempre sabe dónde está en el tiempo.

## Dopamina: nosotros + un medidor que sube + futuro

Comparación medida de «occidente» contra una práctica propia sobre Oriente con el mismo prompt. «Occidente» habla en
primera persona plural con verbos de conquista («we measured, we sailed, we learned»), lleva un
número que sube en la esquina (Kardashev, K 0.4 → «TYPE III») y termina en el futuro
(«ACCELERATE»). Nunca se queda quieto (0% de segundos quietos contra 20%) y el volumen sube de
principio a fin. Oriente r1 narró en tercera persona, como museo, y se sintió «bonito pero no
dopaminérgico». Si la vara es emoción, cada escena debe ser un logro que empuja algo.

## Sincronía con audio ajeno: el audio se vuelve datos (método mexicat)

Cuando la pista no la genera el modelo (una canción o **tu propia voz**), primero se
analiza y después se anima: voz separada de la música, letra o narración alineada palabra por
palabra (a veces por sílaba), beats, compases, bombos, tarolas y envolventes de energía en un
JSON. Cada escena lee esos datos: la palabra se enciende al decirse, el golpe cae en el bombo.
Nadie ajusta a oído. Herramientas que usó: Demucs, alineación forzada CTC contrastada con
Whisper y análisis de beats. Código: carpeta `analysis/` de github.com/mexicat/pdoom-video.

## Biblia antes del código (método mexicat)

Antes de programar, el modelo escribe su tratamiento (`docs/TREATMENT.md` en su repo): la idea
en un párrafo, una paleta mínima con un acento dueño de un solo momento, tipografías con un papel
cada una, un motivo que cruza toda la pieza (la chispa naranja), el tono y **una lista explícita
de lo prohibido** («nada de neón morado, cerebros brillantes, lluvia de Matrix, destellos de
lente; nada que se vea hecho por IA»). Luego un motor común y **un subagente por escena**, todos
contra la misma biblia. Esto no contradice «rieles, no riendas»: la biblia la escribe el modelo,
no se le impone.

## Acabado «motion graphics premium»

- Movimiento con carácter: acelera fuerte, se sostiene y hace «snap». Nunca flota.
- Profundidad: 3D por raymarching o three.js; resplandor solo en el color de acento, halo y grano.
- Desenfoque de movimiento por subcuadros: promediar ~4 subcuadros con un obturador corto
  quita el temblor de las líneas finas.
- Ritmo de materia: alternar láminas oscuras y de papel; el acento no cambia entre ellas.
- Las palabras son parte de la imagen (escritas, tecleadas, selladas), no subtítulos encima.

## Respiración y ritmo (destilado de video-shotcraft, aesthetic-rules R1–R4)

- Lo que se quiere recordar se sostiene quieto ≥1 s; el título final, más.
- La velocidad viene de la aceleración, no de moverse rápido y parejo; nada lineal.
- La primera versión casi siempre sale rápida: si hay duda, respirar más.
- Sacudidas de pantalla completa o flashes: máximo 3 por pieza, en los golpes más fuertes. El
  resto de los golpes mueve elementos, no la cámara.
- Brillo decorativo repartido por todos lados se ve barato; un solo punto de luz bueno, no.

## Técnica

- **Determinismo:** nada de `Math.random()` ni reloj; semillas fijas para que cada cuadro se
  pueda reproducir y corregir.
- **Nitidez:** texto en 3D se rasteriza a 2–4× y se reduce; si se ve borroso, revisar resolución
  de textura antes que la cámara.
- El modelo rinde más en terminal y navegador que operando programas ajenos (pleometric).
