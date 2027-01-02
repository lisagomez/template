# Turno 25 · Sistema de diseño v2

> *Procesos que trabajan solos.* Turno 25 transforma y optimiza los procesos de pymes e industria
> pequeña y mediana. Este sistema define cómo se ve, cómo se mueve, cómo suena y con qué piezas se construye.
> Es la marca de la casa de este repositorio, y hay una sola.

Fuentes de la v2, en este orden:

1. La ficha oficial «Guía de color e identidad cromática» (Diseño 5 · V5.5):
   `sitios/turno25/public/assets/brand/ficha-pantones-turno-25.png`.
2. La entrega que la acompaña, con el logo, el isotipo y la mascota: `sitios/turno25/LEEME-entrega.md`.
3. La plantilla en producción en turno25.com: `sitios/turno25/plantilla/index.html` (su `:root`, su tipografía
   y su movimiento).
4. El marco de Emil Kowalski (`.claude/skills/emil-design-eng/SKILL.md`), como doctrina de movimiento.

La guía v1.0 (naranja `#F26419`, Source Sans 3, neutros cálidos) queda como historia en
`docs/goals/gradio-marca-turno25-fuente/`.

## Referencia visual

![Muestrario en claro](./images/muestrario-claro.png)
![Muestrario en oscuro](./images/muestrario-oscuro.png)
![turno25.com, hero](./images/landing-hero.jpg)
![Banco de motores en claro](./images/banco-claro.png)
![Banco de motores en oscuro](./images/banco-oscuro.png)
![Acceso en oscuro](./images/login-oscuro.png)

El muestrario vivo está en `/laboratorio-marca` (la app, dentro de la capa del laboratorio): cada token y cada
patrón de movimiento de los dos registros, en claro, oscuro y movimiento reducido.

## Esencia

| Valor | Qué significa en una pantalla |
|---|---|
| **Medible** | Todo empieza y termina en una cifra: horas, errores, retorno. Si no se mide, no se promete. |
| **Práctico** | Se configura en la operación real del cliente. Nada de demos eternas. |
| **Técnico y claro** | Precisión de ingeniería contada en palabras de negocio: entrada, salida, resultado. |

## Una sola fuente

Los tokens viven en `tokens.json` (este directorio, versión `2.0.0`) y de ahí se **generan** las salidas:

| Salida | Para qué |
|---|---|
| `src/app/marca.generada.css` | Variables de shadcn (HSL sin función) y de la marca, en claro (`:root`) y oscuro (`.dark`) |
| `src/shared/marca/tokens.generado.ts` | Familias, curvas, duraciones, radios y paleta para `tailwind.config.ts` y el código TS |
| `sitios/turno25/public/assets/css/marca.generada.css` | turno25.com: sus `@font-face` y el `:root` con los nombres de su plantilla (`--or`, `--ink`…) |
| `sitios/turno25/public/assets/fuentes/` | Copia byte a byte de las fuentes que usa la landing, con sus licencias |

```bash
npm run marca:genera      # regenera las salidas y copia las fuentes
npm run marca:comprueba   # exit 1 si alguien editó a mano una salida o la copia de una fuente
npm run marca:contraste   # tabla WCAG por nivel; exit 1 si un par permitido no llega (--prueba: la contraprueba)
npm run marca:capturas -- --base http://localhost:3000 --rutas /a,/b --salida <dir> --vista 1440x900
npm run marca:vitrina -- --salida <dir> [--app http://localhost:3000]   # bucles, CSP, reducido, cuadros
npm run marca:sirve-landing   # turno25.com en local con las cabeceras de _headers
```

Que la landing y la app diverjan no es posible. El `:root` de la plantilla sale de la sección `landing` de los
tokens, y `revisa:interfaz` rechaza en turno25.com cualquier color que no esté en la paleta (en el CSS, en el JS y
en los SVG en línea). Si un tono de la paleta cambia, el literal viejo deja de estar en ella y el gate cae.

## Color

### Lo que dice la ficha

| Rol | Token | Valor | Impresión |
|---|---|---|---|
| Naranja Turno 25: isotipo, «25», acción, estado activo | `naranja.500` → `primary`, `--or` | `#FF9900` | Pantone 1375 C (alt. 137 C), 137 U, CMYK 0/40/100/0 |
| Gris Pizarra: el «Turno» del logo, etiquetas y texto sutil | `pizarra.500` → `fg-3`, `--slate` | `#666666` | Cool Gray 10 C (alt. 431 C), Cool Gray 10 U, CMYK 0/0/0/60 |
| Fondo base positivo | `gris.0` | `#FFFFFF` | CMYK 0/0/0/0 |

Lo demás sale del `:root` de la plantilla: tinta `#1D1D1F`, texto secundario `#5E5E66`, papel `#F5F5F7`, líneas
`#E4E4E9` y `#D2D2D7`, y el oscuro `#161618`, `#202024`, `#323238` y `#A6A6B0`.

### Escalas

Los anclas de la ficha y la plantilla están tal cual. Los tonos que faltaban se interpolan en OKLab entre sus
vecinos: naranja 100, 400 y 900, y gris 100. `mezcla(a, b, t)` da los que dependen de otro.

- **Naranja** 50-900: `#FFF7EB` `#FFE6C1` `#FFD596` `#FFB340` `#FFA62A` `#FF9900` `#E68700` `#D97800` `#A65100` `#733F1C`.
  El 600 es el hover de la plantilla, el 700 la palabra naranja del titular, el 800 el texto naranja (`--or-ink`) y
  el 300 el naranja sobre oscuro.
- **Gris** 0-950, fríos: la regla «neutros cálidos, nada de grises azulados» de la v1.0 **cae**. La plantilla en
  producción usa neutros fríos (`#F5F5F7`, `#1D1D1F`), la ficha es su par, y dos familias de neutros en la casa
  serían dos marcas.
- **Turnito**: los cinco colores de la mascota (`#18181B`, `#27272A`, `#3A3D45`, `#52525B`, `#F4F5F8`). Solo la
  mascota los usa. La ficha no los recoge: el logo y el isotipo usan solo naranja, pizarra y blanco, la mascota no.

Los colores sueltos de la plantilla pasaron a su tono más cercano de la paleta. La mayor distancia es ΔE 0,065
(OKLab) en un gris decorativo del fondo CPQ; todo lo demás queda por debajo de 0,05. El fondo CPQ usaba el ámbar
`#F59E0B` de Tailwind, un segundo naranja: ahora es el 500 de la marca (ΔE 0,019).

### Reglas, medidas

1. **Texto sobre naranja, siempre en tinta.** Tinta sobre `#FF9900` da 7,86:1; blanco, 2,14:1 y falla. El botón
   primario usa `text-primary-foreground`, que es tinta.
2. **El naranja como texto va en su tono de tinta.** `#A65100` sobre blanco da 5,53:1 y sobre el naranja suave
   5,20:1. El 500 sobre blanco da 2,14:1: prohibido como texto. La palabra del titular de la landing va en el 700
   (3,16:1) y solo en texto grande (42-80 px, peso 800).
3. **El naranja ocupa menos del 10 % de una pantalla.** `scripts/marca/capturas.mjs` y `vitrina.mjs` lo miden píxel
   a píxel (tono 10-40°, saturación ≥ 0,45). Medido el 2027-01-01 en la interfaz (banco, acceso y muestrario, claro y
   oscuro, 1440 y 375 px): entre 0,31 % y 4,73 %. En la vitrina (turno25.com, cuatro secciones, dos anchos): entre
   0,32 % y 7,74 % (el hero a 375 px, cuyo circuito se dibuja al azar: 6,87-7,74 % en tres corridas). La vitrina
   cabe en el mismo tope y no pide otro.
4. **Texto sutil que se lee.** `fg-3` es el pizarra: 5,27:1 sobre papel y 5,74:1 sobre blanco. La v1.0 lo tenía en
   4,04:1 y solo servía para texto grande; esa restricción y su regla del revisor (`sutil-chico`) salen.

La tabla completa es `npm run marca:contraste`. Cada par lleva su nivel (texto 4,5:1, grande 3:1, contorno 3:1 o
prohibido), y el comando falla si un par permitido no llega. Hoy: 55 pares permitidos en su nivel y 3 prohibidos,
declarados (blanco sobre naranja en claro y oscuro, y el 500 como texto sobre blanco).

### Estados

`exito`, `aviso`, `peligro` e `info` traen `DEFAULT`, `suave` y `texto`. **El aviso se movió al amarillo**
(`#E0B000`, texto `#735800`): el ámbar de la v1.0 quedaba a 7° de tono OKLCH del naranja nuevo, y una alerta se
confundía con la marca. El nuevo queda a 24°, fuera de la banda que mide el naranja. Los oscuros se derivan con
`mezcla()` y la v2 los adopta: pasan AA (6,63:1 el peor).

## Tipografía

| Familia | Uso | Detalle |
|---|---|---|
| **Plus Jakarta Sans** | Interfaz, titulares y textos | Variable 200-800, un archivo. La del logotipo oficial V5.5 |
| **IBM Plex Mono** | Cifras, IDs, tiempos, etiquetas y código | 400, 500, 600 y 700 (la landing usa 500-700). Siempre tabular: la cifra es el héroe |

Las dos viajan en el repo, en `src/app/fuentes/`, desde su fuente oficial: el repositorio de tokotype en un commit
pineado y el paquete de IBM en npm `2.5.0`, con su integridad comprobada. La licencia OFL va al lado y cada archivo
tiene su sha256 en `src/app/fuentes/ORIGEN.md`. Ninguna se pide a Google, ni al construir ni al servir: la CSP de
turno25.com es `font-src 'self'`.

La escala de la interfaz va de 12 a 96 px (`tipografia.tamanos`). La vitrina tiene la suya, medida contra la
plantilla: cuerpo 17 px, bajada `clamp(18px, 1.55vw, 21px)`, sección `clamp(32px, 4.3vw, 52px)`, titular
`clamp(42px, 6.2vw, 80px)` y cifra `clamp(46px, 5.4vw, 72px)`. Titulares en 800 con `tracking-display` (−0,035em);
h2 en −0,03em; etiquetas en mono 600 y mayúsculas con `tracking-etiqueta` (0,06em); la ceja de la landing, 0,08em.

El nombre se escribe «Turno 25», con espacio.

## Logo, isotipo y Turnito

Ya hay logo. La fuente única son los archivos de la entrega, y `tokens.json` → `logo` los nombra:

| Pieza | Archivo | Colores |
|---|---|---|
| Lockup (logotipo oficial V5.5) | `logo-turno-25-oficial.svg` y su recorte `logo-turno-25-recorte.svg` | «Turno» en pizarra, squircle blanco, pestaña y «25» en naranja |
| Isotipo (Squircle [25]) | `isotipo-turno-25.svg` | Naranja y blanco |
| Mascota (Turnito) | `mascota-turno-25.svg` | Naranja, blanco y la familia `turnito` |

Los tres viven en `sitios/turno25/public/assets/brand/`. Las landings de nicho (`tools/landing-nicho`) pintan el
recorte en su cabecera, a 28 px de alto; el paquete lo lleva como `marca/logo.svg`, con origen «marca» en su
procedencia. El Supervisor solo acepta como logo propio el archivo que declara la referencia aprobada
(`docs/goals/landing-nicho-casa.json`): cualquier otro `<img>` de logo sigue siendo «logo de cliente sin fuente». El lockup que la plantilla trae en línea es el mismo: cada
trazo suyo está en el recorte oficial, y `sitios/turno25/genera.prueba.mjs` falla si alguien retoca uno. La versión
sobre oscuro de la plantilla pinta «Turno» en gris 200 y el trazo del squircle en gris 450, porque el pizarra sobre
`#161618` daría 2,8:1. No hay SVG oficial sobre oscuro: esa variante es de la plantilla.

- **Tamaño mínimo**: 96 × 28 px el lockup. Es la regla de la plantilla de la entrega a 540 px o menos
  (`.logo svg { height: 28px; width: 96px; }`), lo menor que la entrega usa.
- **Área de respeto**: 0,375 veces la altura del lockup por cada lado. Es el menor aire que la entrega le deja,
  medido con Playwright: 15 px sobre 40 de alto en la barra a 1440 px (a 375 px, 21 sobre 28, o 0,75; en el pie,
  16 px sobre 34, o 0,47). La ficha no trae estas cifras; el laboratorio decidió el 2027-01-02 tomarlas de la
  entrega.
- **Qué no se hace**: recolorear el naranja o el pizarra, poner blanco sobre el naranja, separar la pestaña del
  squircle, estirarlo, o usar el lockup claro sobre fondos oscuros.

La ilustración de la ficha dibuja un isotipo distinto, un infinito rotado 90°. La entrega llama «Isotipo / icono
Squircle [25]» a `isotipo-turno-25.svg` y la plantilla en producción usa ese. El laboratorio lo decidió el 2027-01-02
(«basate en la entrega»): el isotipo es el Squircle [25] de la entrega, y el dibujo de la ficha no es un archivo de
la marca.

## El bloque etiquetado

El motivo de la marca: un panel con una etiqueta en la esquina que muestra entrada → salida o antes → después. En la
plantilla es la pestaña naranja de las tarjetas; en la app, `BloqueEtiquetado`.

```tsx
import { BloqueEtiquetado, Cifra } from '@/shared/components/bloque-etiquetado'

<BloqueEtiquetado etiqueta="Antes">Captura manual de 140 facturas al mes · <Cifra valor={38} unidad="h/mes" /></BloqueEtiquetado>
<BloqueEtiquetado etiqueta="Después" variante="resultado">Extractor documental · <Cifra valor={2} unidad="h/mes" /></BloqueEtiquetado>
```

La variante `resultado` (naranja suave) es **solo** para el resultado. La etiqueta se corta con elipsis y el
contenido parte palabras largas: probado con los datos de peor caso.

## Movimiento en dos registros

La doctrina es el marco de Emil Kowalski, en el orden de su skill: ¿se anima?, ¿para qué?, ¿qué curva?, ¿cuánto
dura? Su texto no se toca. Entra aquí traducido a tokens y reglas de Turno 25. Los valores salen de
`tokens.json` → `movimiento`.

### Registro de interfaz: la app, el banco, el acceso y la capa del laboratorio

**¿Se anima?** Por frecuencia. Lo que se usa más de cien veces al día (atajos, paleta de comandos, acciones de
teclado) no se anima nunca. Lo de decenas de veces al día (hover, navegar una lista) casi nada. Lo ocasional (un
modal, un aviso) lleva la animación estándar. Lo raro o primerizo puede llevar deleite.

**¿Para qué?** Consistencia espacial, estado, explicación, respuesta, o evitar un salto. «Se ve bonito» no basta en
algo que se ve a menudo.

| Token | Valor | Tailwind | Cuándo |
|---|---|---|---|
| `curvas.salida` | `cubic-bezier(.23,1,.32,1)` | `ease-out` (y la de por defecto) | entrar, salir, responder |
| `curvas.entrada-salida` | `cubic-bezier(.77,0,.175,1)` | `ease-in-out` | lo que se mueve dentro de la pantalla |
| `curvas.color` | `ease` | sin clase propia | hover y cambios de color (Emil) |
| `curvas.lineal` | `linear` | `linear` | movimiento constante: carril, progreso |
| `duraciones.rapida` | 160 ms | `duration-rapida` | pulsación, tooltip |
| `duraciones.base` | 200 ms | `duration-base` | popover, menú, un aviso que entra |
| `duraciones.lenta` | 250 ms | `duration-lenta` | panel, modal, lo que entra despacio |

- **La curva de salida es la de Emil.** La v1.1 tenía abierta su curva fuerte; la plantilla ya la usaba en el botón
  de Turnito (160 ms) y en la entrada del aviso (200 ms). Se midió contra la de la v1.0 (`.2,.8,.2,1`): al 10 % del
  tiempo llevan 39,8 % y 39,7 % del recorrido, y al 25 %, 77,5 % y 76,7 %. Son indistinguibles, y quedarse con una
  es tener un token menos: se quedó la de la plantilla y la doctrina.
- **La entrada-salida también es la de Emil**: a mitad de tiempo va en 59,6 % del recorrido, contra 50 % de la v1.0.
  Arranca más firme lo que se mueve en pantalla.
- **Todo bajo 300 ms.** La `lenta` de la v1.0 era 320 ms; la v2 la deja en 250 ms, el techo de Emil para un menú.
- **Nunca** `ease-in` en la respuesta de la interfaz, nunca `transition-all`, nunca desde `scale(0)`: desde 0,95 o
  más, con opacidad.
- **Resortes** para lo que sigue al puntero y se puede interrumpir: la inclinación 3D de las tarjetas de industrias
  en turno25.com vuelve con el resorte de la vitrina (`cubic-bezier(.2,1.4,.4,1)`, por CustomEase), solo con puntero
  fino.
- **Rendimiento**: solo `transform` y `opacity`; `filter`, `clip-path` o una propiedad registrada cuando se
  justifica, y nada que anime el layout. Una sombra que crece no se anima: es una capa que aparece por opacidad.
- **Accesibilidad**: con `prefers-reduced-motion` no hay desplazamientos (`globals.css` deja las transiciones en
  1 ms), y el hover que mueve algo va bajo `(hover: hover) and (pointer: fine)`.

Los patrones de componente, con el token que usan, se ven en el muestrario:

| Patrón | Valores | Regla |
|---|---|---|
| Botón que responde al presionar | `scale(0.97)` · `rapida` · `salida` | todo lo que se presiona responde; el `Button` compartido ya lo hace |
| Popover con origen | `scale(0.96)` a 1 · `base` · `transform-origin` en el disparador | crece desde quien lo abre; un modal, desde el centro |
| Tooltip sin espera en el segundo | `rapida` la primera vez, 0 ms las siguientes | la espera evita abrirlo sin querer |
| Entrada con `@starting-style` | opacidad y `translateY` · `base` · `salida` | entrada sin JavaScript, interrumpible |
| Entrada y salida asimétricas | entra en `lenta`, sale en `rapida` | lento donde decides, rápido donde el sistema responde |
| Revelar con `clip-path` | `inset(0 100% 0 0)` a `inset(0)` · `lenta` · `entrada-salida` | revela sin tocar el layout |

### Registro de vitrina: turno25.com y las landings de nicho

La interfaz de producto sigue sobria. La vitrina gana un vocabulario de movimiento con nombre, estudiado en
narmia.ai y medido, no copiado. Vive en `sitios/turno25/public/assets/css/vitrina.css`, la misma hoja que carga el
muestrario. Sus valores son tokens `movimiento.vitrina`, y `revisa:interfaz` no los deja pasar en la interfaz de
producto.

| Patrón | Valores | Disparador | Para qué | Dónde sí · dónde no | Coste | Reducido |
|---|---|---|---|---|---|---|
| Entrada escalonada | 700 ms · 8 px · escalón 45 ms · `salida` | al cargar | ordena la lectura del hero | hero · nada que se lea a diario | transform, opacity | estado final |
| Palabra que se asienta | desenfoque 6 px y `scaleX(1.12)` a 1 · 700 ms | al cargar, tras su palabra | lleva la vista a la palabra naranja | una palabra por titular · párrafos | filter, transform | estado final |
| Revelado por scroll | 24 px · `entry 0-60 %` · `salida` | scroll (`animation-timeline: view()`) | marca que empieza un bloque | secciones y tarjetas · lo visible al cargar | transform, opacity, sin JS | sin animación |
| Contador por dígito | 450 ms · −40 % · escalón 45 ms | al entrar en pantalla, una vez | la cifra se asienta sin contar números que no son | cifras aprobadas · tablas, datos vivos | transform, opacity | estado final |
| Brillo de cifra | 600 ms · naranja 500 | tras el dígito, una vez | cierra la entrada de la cifra | las mismas cifras · en bucle | repinta la cifra una pasada | sin brillo |
| Sello | escala 1,4 a 1 · 600 ms · resorte (rebasa 5,3 %) | al entrar en pantalla, una vez | señala el resultado | un resultado por pantalla · producto | transform, opacity | estado final |
| Destello del CTA | 1 200 ms · dos pasadas y se detiene | al cargar | señala la acción principal | el CTA principal · en bucle | repinta el botón 4,8 s en total | sin destello |
| Borde con brillo | 16 s · naranja 500 y 300 | bucle | marca la tarjeta de la acción | una tarjeta · listas, producto | ángulo registrado: repinta el borde | quieto |
| Carril infinito | 32 s · lineal | bucle, que en turno25.com acelera el scroll | enseña la amplitud de lo que se construye | capacidades · lo que hay que leer entero | transform | quieto |
| Deriva lenta | 140 s · lineal | bucle | da vida a un fondo | fondos · nada con texto | transform | quieto |
| Pulso vivo | 2,4 s · escala 1,6 · respiración | bucle | dice «en marcha» | un estado vivo real · decoración | transform, opacity | quieto |
| Cristal | `backdrop-filter` 20 px (velo 14 px) | siempre | la barra deja ver lo que pasa debajo | la barra · superficies grandes | backdrop-filter | igual |

Reglas del registro, medidas con `npm run marca:vitrina` el 2027-01-01:

- **Todo vive bajo `prefers-reduced-motion: no-preference`.** Con movimiento reducido, turno25.com da cero
  animaciones en `document.getAnimations()`, cero bucles de GSAP activos y el SMIL del fondo de `/cotizador/` en
  pausa, en `/` y `/cotizador/`, a 1440 y 375 px. La pulsación y el hover del botón tampoco desplazan: quedan en
  `transform: none` (medido forzando `:active`).
- **Sin JS se ve todo.** Lo que entra una sola vez al verse (el sello, los dígitos de las cifras) solo arranca oculto
  si `sitio.js` corrió y marcó `data-v-js`; sin JS, la cifra es texto y el sello se ve.
- **Tope de tres bucles corriendo a la vez por pantalla.** Nadie publica un límite. La guía de animación de Windows
  pide una sola ilustración a la vez y efectos que llaman la atención de 1 a 3 s. WCAG 2.2.2 pide un control de
  pausa para el movimiento automático de más de 5 s. El circuito del hero cuenta como un bucle ambiental. Medido a
  pasos de media pantalla: el máximo es tres (circuito, carril y la antena de Turnito, en el primer pliegue), en las
  dos rutas y los dos anchos.
- **Fuera de pantalla, en pausa.** Un IntersectionObserver pausa cada bucle (los de GSAP, los de CSS y el SMIL del
  fondo de `/cotizador/`, que antes seguía corriendo) cuando sale
  de la vista. Medido: ninguno corre fuera de pantalla. La contraprueba (`--contraprueba`, un observador que nunca
  avisa) da rojo.
- **El botón de pausa para todos**, los de GSAP y los de CSS (`data-v-pausa`). Lo que dura más de 5 s lo necesita.
  El destello dura 4,8 s en total y no.
- **Sin animar el layout.** El progreso del recorrido pasó de `width` a `scaleX`. 60 cuadros por segundo en la
  emulación móvil de Playwright (Pixel 7, hero con sus bucles, 3 s), ningún cuadro de más de 20 ms y ninguna tarea
  larga.
- **Ningún patrón inventa contenido.** El contador y el brillo solo tocan cifras que `genera.mjs` deja publicar.

En turno25.com, GSAP 3.13.0 recibe las mismas curvas que el CSS por CustomEase, vendorizado de la misma versión, y
lee sus duraciones de los tokens: `revisa:interfaz` tumba un `duration:` o un `ease:` escrito a mano en `sitio.js`
(solo `ease: 'none'`, lineal, va escrita; el `sitio.js` anterior daba 22 hallazgos). La coreografía del hero suma
tres duraciones: `escena` (1,8 s, la entrada del chip), `latido` (5,5 s, su respiración) e `inercia` (1 s, el carril
vuelve a su velocidad tras el scroll). Las partículas pasan de `power2.in` a la entrada-salida, y la inclinación y la
antena de `elastic.out` al resorte de la vitrina. El SMIL del fondo de `/cotizador/` no puede leer tokens (vive en el
SVG); se pausa con el botón, con movimiento reducido y fuera de pantalla, y `marca:vitrina` lo mide. Lo
que se conserva de la plantilla: el titular partido (ahora en CSS, que corre fuera del hilo principal mientras la
página carga y arma el circuito), el circuito vivo, el carril que sigue al scroll, la barra que se esconde, el
recorrido fijado, la inclinación 3D de industrias, el texto del cierre que se ilumina y la antena de Turnito. Lo que
se corrigió: `transition: all` y las curvas sueltas, los botones sin respuesta al presionar, el ancho del progreso,
los bucles que seguían corriendo con el hero fuera de pantalla, los campos de 15 px (iOS hace zoom por debajo de
16), y el carril del recorrido, que pasaba por encima del titular y del contador «0X / 05».

**De narmia.ai se tomó** el vocabulario (entrada de texto, palabra que se asienta, revelado por scroll, borde con
brillo, destello, brillo y contador de cifra, sello, carril, deriva, respiración, cristal), sus valores de partida y
dos hechos medidos: su curva dominante es la de salida de la casa, y casi todo su movimiento es CSS. **No se tomó**:
su marca, colores, tipografías, textos, mascota ni código; el `letter-spacing` animado (recalcula el layout: aquí es
`scaleX`); el destello en bucle cada 3,6 s (aquí dos pasadas, por WCAG 2.2.2); el brillo de cifra en bucle; ni su
densidad de bucles.

## Voz

Cercana, concreta, de tú. Español por defecto, inglés como traducción completa. Sin emoji.

| Sí | No |
|---|---|
| Recuperas 36 horas al mes en facturación. | `Soluciones disruptivas de clase mundial.` |
| Agenda un diagnóstico | `¡¡Contáctanos YA!! (con un cohete)` |
| Necesitamos acceso de solo lectura al banco para continuar. | `Error 403: permisos insuficientes en el conector.` |
| You get 36 hours back every month. | `Unlock synergies with AI-powered 360° solutions.` |

Esta tabla es la **muestra de voz** que se le pasa al skill `humanizer`: su regla dice que la muestra manda sobre
sus patrones.

## Alineación con shadcn

| Marca | shadcn |
|---|---|
| `accent` (naranja 500) | `primary` |
| `accent-fg` (tinta) | `primary-foreground` |
| `bg-page` (papel) | `background` |
| `bg-surface` | `card`, `popover` |
| `fg-1` / `fg-2` | `foreground` / `muted-foreground` |
| `bg-subtle` | `muted`, `secondary` y el `accent` de shadcn |
| `border-default` / `border-strong` | `border` / `input` |
| `focus-ring` (naranja 800; 300 en oscuro) | `ring` |
| `error.600` | `destructive` |
| `radius-md` (8 px) | `--radius: 0.5rem` |

**Trampa de nombres**: el `accent` de la marca es el naranja; el `--accent` de shadcn es el fondo suave del hover.
Si los cruzas por nombre, todos los hovers se vuelven naranjas y la regla del 10 % se rompe.

## Alineación con Gradio

Gradio no es una dependencia del repo: se estudió su arquitectura y se tomó su idea en el **banco de motores**
(`tools/banco-motores` + `/laboratorio-banco`): una función con su esquema Zod de entrada y salida, un bloque
etiquetado por tipo, `POST /api/banco/<id>` con el mismo esquema, ejemplos sintéticos y progreso con cancelación. Lo
que no se tomó: `share`, Spaces y Hub, analítica, modo MCP y la auth propia.

## Marca blanca

Turno 25 es el default de la casa. Conservan su acento propio, por decisión de producto:

| Producto | Acento | Por qué |
|---|---|---|
| Ágora | `#2a5db0` | Producto con identidad propia |
| Soporte SAP | `#0284c7` | Desplegado (vitrina y mesa); migrarlo exige redesplegar |
| Recepción | `#b45309` | Producto con identidad propia |
| Portal de clínicas | por clínica | Cada clínica es un inquilino con su marca |

La capa del laboratorio sí habla Turno 25 (`src/shared/capa/marca-laboratorio.css`, acotada a
`data-capa-ventana="laboratorio"`), y la composición del laboratorio (`productos/composiciones/laboratorio.json`)
lleva el naranja v2. `npm run verifica:marca-blanca` vigila que los demás conserven el suyo.

## Revisores (gates de `validate`)

| Revisor | Qué caza | Regla de origen |
|---|---|---|
| `npm run revisa:interfaz` | En `src/`: movimiento (`transition-all`, `ease-in`, `scale-0`, curvas y duraciones fuera de los tokens de interfaz, animar el layout), móvil (`100vh`, inputs de menos de 16 px, hover sin puntero, destello al tocar, `viewport-fit`), color literal, y la vitrina fuera del muestrario. En turno25.com, sin inventario: curvas y duraciones sueltas (también `duration:` y `ease:` de GSAP), color fuera de la paleta y fuentes pedidas a cualquier host | Skills de Emil Kowalski (`f1090bec`) y esta guía |
| `npm run revisa:voz` | En 23 superficies (este documento, el banco, el acceso, la plantilla y los mensajes de turno25.com y el muestrario): `no es X, es Y`, palabras de catálogo, restos de chat, emoji (no «©», «®» ni «™»), `usted`, exclamación doble, errores crudos y guiones en cadena | Humanizer (`225a6f39`) y la voz de esta guía |
| `npm run marca:contraste` | Un par texto/fondo permitido que no llega a su nivel | WCAG 2.2, 1.4.3 y 1.4.11 |

Lo que ya existía en `src/` y no cumple está en `inventario-interfaz.json` con su motivo por módulo: es la agenda.
El gate falla si algo sube o si un archivo nuevo trae color literal. Cada revisor tiene `--prueba`, con una siembra
por regla que tiene que caer.

## Skills

| Dónde | Skills | Cuándo |
|---|---|---|
| `.claude/skills/` (se cargan) | `humanizer`, `emil-design-eng` | Siempre a mano: reescribir en la voz y el criterio de oficio |
| `.claude/estante/emil-kowalski/` (se leen por ruta) | `review-animations`, `animation-performance`, `mobile-native`, `break-ui`, `remove-animations`, `animate`, `find-animation-opportunities`, `improve-animations`, `prototype`, `animation-vocabulary` | Al animar algo (`animate`), al revisar movimiento (`review-animations`), al tocar la PWA (`mobile-native`), al probar con datos extremos (`break-ui`) |

El estante no cuesta contexto por sesión. Pasar un skill del estante a `.claude/skills/` es un CDC.

## Decisiones abiertas del laboratorio

- **El aviso de privacidad** de turno25.com (v1.2, revisado por un abogado) sigue diciendo que el sitio manda la IP
  de quien visita a Google Fonts. Tras la v2 ya no es así: el aviso declara de más, no de menos. Quitar esa línea es
  del laboratorio y su abogado.
- Migrar Ágora, Soporte SAP, Recepción o el portal de clínicas a Turno 25, producto por producto.
