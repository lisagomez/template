# Turno 25 v2: la marca oficial, el oficio de Emil y el dinamismo de vitrina. Spec

> **Spec**: `.claude/specs/034-marca-turno25-y-banco-de-motores/` (este goal enmienda su RF-1 y su RF-8 el 2027-01-01:
> la fuente de la marca pasa a ser la ficha oficial y la plantilla de turno25.com, y la familia, Plus Jakarta Sans).

> Compilado el 2027-01-01 con `/goal-compiler`. Forma: **LOOP** (ver §10). Lo que se pega en `/goal` es el
> bloque corto de `marca-turno25-v2-goal.txt`, **nunca este archivo**.
>
> Decisiones del laboratorio, tomadas al compilar (2027-01-01):
> 1. **Marca única.** `tokens.json` adopta la ficha oficial y la plantilla, se regenera, y cambia todo lo que usa
>    los tokens. No hay dos naranjas en la casa.
> 2. **La landing también se toca, en la misma rama.** Adopta el sistema v2 y el registro de vitrina, y se corrige.
>    Publicarla sigue siendo un gate humano aparte: este goal no despliega.

---

## 1. MISIÓN

Cuando termines, **Turno 25 tiene una sola marca y un solo sistema de diseño, el v2**, y el sistema es el más
completo de la casa en tres frentes:

1. **Se ve como la marca oficial.** La fuente es la ficha «Guía de color e identidad cromática» (Diseño 5 · V5.5,
   `sitios/turno25/public/assets/brand/ficha-pantones-turno-25.png`; la entrega la explica `sitios/turno25/LEEME-entrega.md`) y la plantilla que
   ya está en producción en turno25.com (`sitios/turno25/plantilla/index.html`). La guía v1.0 queda como historia,
   no como fuente.
2. **Se mueve con el criterio de Emil Kowalski.** El marco de decisión de `.claude/skills/emil-design-eng/SKILL.md`
   (frecuencia, propósito, curva, duración, resortes, rendimiento, accesibilidad) deja de ser una referencia al pie y
   pasa a ser la doctrina de movimiento del sistema, traducida a tokens y reglas de Turno 25.
3. **Tiene un registro de vitrina con el dinamismo de narmia.ai.** La interfaz de producto sigue sobria, como pide
   Emil para lo que se usa decenas de veces al día. La vitrina (turno25.com, landings de nicho) gana un vocabulario
   de movimiento con nombre, valores, disparador, propósito, presupuesto y versión reducida, estudiado en
   narmia.ai (anexo A) y medido, no copiado.

La realidad que tiene que existir:

- **`tokens.json` en `2.0.0`**, regenerado a `src/app/marca.generada.css` y `src/shared/marca/tokens.generado.ts`,
  con la app, el banco de motores, el acceso y la capa del laboratorio vestidos de v2 en claro y oscuro.
- **`turno-25.md` reescrito a v2**: esencia, color, tipografía, logo, isotipo y mascota, bloque etiquetado, los dos
  registros de movimiento, voz, alineación con shadcn, marca blanca, revisores y decisiones abiertas. Capturas de
  referencia nuevas en `images/`. El README de design systems lo refleja.
- **Un muestrario vivo** que enseña cada token y cada patrón de movimiento de los dos registros, en claro, oscuro y
  movimiento reducido. Es la prueba de que el sistema existe, y lo que Playwright fotografía.
- **La landing de turno25.com habla v2 de punta a punta**: sus colores salen de los mismos tokens (sin deriva
  posible), sus fuentes se sirven desde el propio sitio, sus transiciones cumplen a Emil, y el registro de vitrina
  entra donde explica algo.

Ambición: que alguien que abre el muestrario y la landing diga que es un sistema de referencia, al nivel de lo que
publican Linear, Vercel o Stripe, y que cada decisión tenga su cifra.

## 2. LIBERTAD TÉCNICA

Tú eliges arquitectura, formato de los tokens nuevos, cómo se proyectan a la landing, dónde vive el muestrario, qué
motor anima cada patrón (CSS con `animation-timeline`, WAAPI, GSAP ya vendorizado en la landing) y cómo se mide.
Lo que aparece aquí como sugerencia es descartable; lo que obliga está en §8 RESTRICCIONES. Optimiza por el mejor
resultado, no por el camino más corto. Si una sugerencia de este spec choca con una medición, manda la medición y
lo cuentas en el reporte.

## 3. INVESTIGA ANTES DE CONSTRUIR

1. **La plantilla** (`sitios/turno25/plantilla/index.html`, ~1000 líneas de CSS en línea, y
   `sitios/turno25/public/assets/js/sitio.js`): su `:root` (líneas 31-49), su tipografía, sus secciones (`hero`,
   `band`, `dark jr`, `casos`, `industrias`, `contacto`), y el movimiento que ya tiene (§5.3).
2. **La ficha oficial** y el logo: `logo-turno-25-oficial.svg`, `isotipo-turno-25.svg` y `mascota-turno-25.svg`
   (Turnito) en `sitios/turno25/public/assets/brand/`. Solo usan `#FF9900`, `#666666` y `#FFFFFF`.
3. **Emil**: `.claude/skills/emil-design-eng/SKILL.md` entero, y del estante (`.claude/estante/emil-kowalski/`, se leen
   por ruta) `animate`, `review-animations`, `animation-performance` y `mobile-native`.
4. **narmia.ai/en**: el anexo A resume lo que ya se extrajo de su CSS público. Míralo en vivo con Playwright (escritorio
   y 375 px, con y sin movimiento reducido) para calibrar ritmo y densidad, no para copiar.
5. **Dos o tres referencias más** de sistemas con registro de marketing separado del de producto (p. ej. Linear,
   Vercel Geist, Stripe). Decide con eso el límite de loops perpetuos por pantalla.
6. **El sistema actual**: `turno-25.md`, `tokens.json`, `scripts/marca/` (generador, contraste, capturas, revisores) y
   quién consume los tokens (§7).

Reafirma el objetivo en una línea antes de cada edición grande.

## 4. COLOR, TIPOGRAFÍA E IDENTIDAD (v2)

### 4.1 Lo que dice la fuente

| Rol | Ficha / plantilla | v1.0 (sale) |
|---|---|---|
| Naranja Turno 25 (Pantone 1375 C) | `#FF9900` (`--or`) | `#F26419` |
| Hover / press | `#E68700` (`--or-hover`) | `#FF8238` / `#D94F0C` |
| Texto naranja sobre claro | `#A65100` (`--or-ink`) | `#B33D0B` |
| Resultado suave / borde | `#FFF7EB` / `#FFD596` | `#FFF5ED` / `#FFCBA6` |
| Gris Pizarra (Cool Gray 10 C): «Turno» del logo | `#666666` (`--slate`) | no existía |
| Tinta | `#1D1D1F` | `#141312` |
| Texto secundario | `#5E5E66` | `#5C5953` |
| Papel | `#F5F5F7` | `#F7F7F5` |
| Superficie | `#FFFFFF` | `#FFFFFF` |
| Líneas | `#E4E4E9` / `#D2D2D7` | `#E3E1DD` / `#CFCCC6` |
| Oscuro: fondo / tarjeta / línea / texto | `#161618` / `#202024` / `#323238` / `#A6A6B0` | escala cálida |
| Sombras | `0 4px 14px` / `0 14px 36px` / `0 24px 54px` a 4-9 % de tinta | las de v1.0 |
| Familia de interfaz | Plus Jakarta Sans 400-800 | Source Sans 3 |
| Familia de cifras | IBM Plex Mono 500-700 | IBM Plex Mono 400-600 |

### 4.2 Lo que tienes que resolver tú, con medición

- **Escalas completas** (50-900 del naranja, la escala neutra y la oscura) a partir de esos anclas. La regla «neutros
  cálidos, nada de grises azulados» de v1.0 **cae**: la plantilla usa neutros fríos y la marca los adopta. Dilo en el
  documento, con el porqué.
- **Contraste** (`npm run marca:contraste`): tinta `#1D1D1F` sobre `#FF9900` da 7,86:1 y pasa; blanco sobre
  `#FF9900`, 2,14:1, y falla (medido al compilar; `#A65100` sobre blanco da 5,53:1 y `#666666`, 5,74:1). La regla «texto sobre naranja, siempre en tinta» sigue, ahora con más razón.
  Texto naranja sobre claro va en el tono `ink`. `fg-3` y los estados oscuros derivados (decisiones abiertas de la
  v1.1) se resuelven o se heredan con su cifra.
- **La regla del 10 % de naranja** sigue en la interfaz. En la vitrina mídela sobre las capturas de la landing y
  declara el valor real; si la vitrina necesita otro tope, proponlo con la cifra, no lo subas en silencio.
- **Estados** (`exito`, `aviso`, `peligro`, `info`): comprueba que conviven con el naranja nuevo sin confundirse con
  `aviso`. Si hay que moverlos, con la tabla de contraste.
- **Tipografía**: Plus Jakarta Sans autoalojada (variable si existe en la fuente oficial), IBM Plex Mono con los pesos
  que use la plantilla, escala de display y tracking medidos contra la plantilla.
- **Logo, isotipo y mascota**: ya existen, y «todavía no hay logo» deja de ser verdad. El documento dice área de
  respeto, tamaño mínimo, versiones sobre claro y oscuro, y qué no se hace con ellos. Los SVG tienen **una sola
  fuente** en el repo; quien los necesite los lee o los copia de ahí con un paso comprobable.

## 5. MOVIMIENTO EN DOS REGISTROS

### 5.1 Registro de interfaz (producto: app, banco, acceso, capa del laboratorio)

La doctrina es el marco de Emil, en el orden de su skill, con los valores de Turno 25:

- **¿Se anima?** Por frecuencia: lo de 100+ veces al día (atajos, paleta de comandos, acciones de teclado) no se anima
  nunca; lo de decenas de veces, casi nada; lo ocasional, estándar; lo raro o primerizo puede tener deleite.
- **¿Para qué?** Consistencia espacial, estado, explicación, respuesta, evitar saltos. «Se ve bonito» no basta si se
  ve a menudo.
- **Curva**: nunca `ease-in` en la interfaz, nunca `transition-all`, nunca desde `scale(0)`. La v1.1 tenía abierta la
  curva fuerte de Emil (`cubic-bezier(0.23, 1, 0.32, 1)`): **la plantilla ya la usa** para la pulsación del botón
  (160 ms) y la entrada del aviso (200 ms). Decide si entra como token con una captura comparativa, y deja la
  decisión escrita.
- **Duración**: la tabla de Emil (pulsación 100-160 ms, tooltips 125-200, menús 150-250, modales 200-500) mapeada a
  los tokens; la interfaz se queda bajo 300 ms.
- **Resortes** para gestos y lo que sigue al puntero (la inclinación 3D de las tarjetas de la plantilla es ese caso),
  interrumpibles. **Rendimiento**: solo `transform` y `opacity` (y `filter` o propiedades registradas donde se
  justifique), nada que anime el layout. **Accesibilidad**: `prefers-reduced-motion` y hover solo con puntero fino.
- Patrones de componente que el documento enseña con el token que usan: botón que responde al presionar, popover con
  origen, tooltip sin retraso en el segundo hover, `@starting-style` para entradas, entrada y salida asimétricas,
  `clip-path` para revelar.

### 5.2 Registro de vitrina (marketing: turno25.com y landings de nicho)

Un vocabulario con nombre propio en español. Cada patrón lleva en el documento: valores (tokens), disparador,
propósito, dónde sí y dónde no, coste y su versión con movimiento reducido. Punto de partida (anexo A), calíbralo:

| Patrón | Qué hace | Para qué en Turno 25 |
|---|---|---|
| Entrada escalonada | el texto sube 8 px y aparece, 600-700 ms, curva `salida`, escalón corto | titulares y bajadas del hero |
| Palabra que se asienta | el espaciado de letras se cierra y el desenfoque se va | la palabra en naranja del titular |
| Revelado por scroll | CSS `animation-timeline: view()` con `animation-range: entry`, y respaldo donde no exista | secciones y tarjetas |
| Borde con brillo | gradiente cónico que gira sobre una propiedad registrada (`@property`) | la tarjeta destacada, el estado activo |
| Destello del CTA | un brillo cruza el botón cada pocos segundos | el CTA principal, uno por pantalla |
| Brillo de cifra | un degradado recorre la cifra | «la cifra es el héroe», solo cifras aprobadas |
| Contador por dígito | cada dígito cae y se asienta | cifras aprobadas, al entrar en pantalla |
| Sello | escala de 1,6 a 1 con rebote | el «Después» del bloque etiquetado, un resultado |
| Carril infinito | desplazamiento lineal a −50 %, y la plantilla ya lo acelera con la velocidad del scroll | industrias, procesos |
| Deriva lenta | giro de 360° en minutos | anillos y fondos decorativos |
| Pulso vivo | respiración de un punto o un disco | «en marcha», Turnito disponible |
| Cristal | `backdrop-filter` de 4 a 24 px | la barra que se esconde al bajar |

Reglas del registro, medibles:

- Todo vive bajo `prefers-reduced-motion: no-preference`; con movimiento reducido se ve el estado final, sin loops.
- Los loops perpetuos se **pausan fuera de pantalla** y hay un **tope de loops simultáneos por pantalla** que tú fijas
  con la investigación y mides (p. ej. con `document.getAnimations()`).
- Sin animar el layout; 60 fps en la emulación móvil de Playwright, sin tareas largas atribuibles al movimiento.
- Ningún patrón inventa contenido: un contador o un brillo de cifra solo toca cifras que `genera.mjs` ya deja publicar.
- Los valores nuevos son tokens (`tokens.json`), no literales sueltos; los que solo sirven a la vitrina se marcan así
  para que `revisa:interfaz` no los deje pasar en la interfaz de producto.

### 5.3 Lo que la plantilla ya tiene (se conserva o se mejora, no se tira)

En `sitio.js`, con GSAP 3.13.0 y ScrollTrigger: titular partido (0,75 s, `power4.out`, escalón 0,045), halo y anillos
con escala en bucle, flujos de trazo en el circuito, tarjetas que suben con escalón 0,1, contadores de 1,5 s, carril
a 32 s que sigue la velocidad del scroll, barra que se esconde al bajar, recorrido fijado con progreso (`scrub` 0,6),
tarjetas con inclinación 3D y retorno elástico, texto que se colorea con el scroll, la antena de Turnito, y un corte
global con movimiento reducido. Lo que incumple a Emil está en su CSS: `transition: all 0.18s ease`,
`transition: all 0.2s ease` y curvas `ease` sueltas. Las curvas de GSAP (`power3.out`, `power4.out`, `sine.inOut`) se
mapean a tokens o se justifican.

## 6. LA LANDING (sitios/turno25)

- **Colores desde los tokens**: el `:root` de la plantilla sale de `tokens.json` por un paso comprobable (generado con
  banner `ALTO` y `--comprueba`, o el mecanismo que elijas con la misma garantía). Que la landing y la app diverjan
  tiene que ser imposible, no improbable.
- **Fuentes propias**: Plus Jakarta Sans e IBM Plex Mono servidas desde el sitio; la CSP de `public/_headers` pasa a
  `font-src 'self'` y quita `fonts.googleapis.com` de `style-src`. Ninguna petición a Google al cargar.
- **Transiciones** con propiedades y curvas de la marca; el registro de vitrina donde explique algo (hero, cifras,
  recorrido, cierre). La CSP no admite scripts en línea y una prueba lo vigila.
- **Sin contenido nuevo**: ni cifras de resultado, ni testimonios, ni logos de clientes. Las reglas de `genera.mjs`
  (cifras aprobadas, `POR CONFIRMAR`, huecos sin llenar) siguen intactas.
- `public/` se regenera con `node sitios/turno25/genera.mjs` y va en el mismo commit que la plantilla, porque
  `despliega.sh` exige que sean idénticos.

## 7. QUIÉN CONSUME LA MARCA (lo que tiene que seguir en verde)

- `src/app/marca.generada.css`, `src/shared/marca/tokens.generado.ts`, `src/app/globals.css`, `src/app/layout.tsx`
  (la carga de fuentes), `src/shared/capa/marca-laboratorio.css`, `tailwind.config.ts`.
- `tools/landing-nicho`: `pruebas/piezas.ts` afirma `acento === '#F26419'` y `logo === null` («aún no hay logo y no
  se inventa»). Con v2 las dos cambian: el acento nuevo y el logo oficial, leído de su fuente única, nunca inventado.
  También `pruebas/disenos.ts`, `servicios/galeria.ts` (su constante `ESTILO` lleva la paleta v1.0 entera como
  literal: fondo, texto, bordes y acento; que salga de los tokens o quede declarada), `servicios/laboratorio.ts` (lee
  `src/app/fuentes/`) y las reglas duras con versión de `docs/goals/landing-nicho-casa.json`.
- **Fuentes de la app**: `src/app/layout.tsx` carga con `next/font/local` lo que hay en `src/app/fuentes/` (Source
  Sans 3 variable y Plex Mono 400-600, con su OFL al lado y **sin** `ORIGEN.md` ni sha256). Ese es el sitio de las
  familias v2; quien lea esa carpeta cambia con ellas.
- **Una rama sin fusionar ni PR**, `plataforma/marca-turno25` (2026-11-28, worktree `.claude/worktrees/plataforma-marca`),
  añade una tercera salida del generador (`tools/plataforma/src/superficies/marca.generada.ts`) y una copia de las
  fuentes v1.0. No está en `main` y este goal no la integra ni la toca; el reporte la nombra como choque seguro si
  algún día se fusiona.
- `tools/growth-nova/src/inventario/inventario.ts`, `productos/composiciones/laboratorio.json`, `inventario/activos.json`.
- Marca blanca: Ágora, Soporte SAP, Recepción y el portal de clínicas **conservan su acento**; `verifica:marca-blanca`
  sigue en verde.

## 8. RESTRICCIONES REALES

- **Dónde**: worktree aparte (`git worktree add ~/code/template-marca-v2 -b marca/turno25-v2 main`), con `npm ci`. La
  carpeta principal no se toca: otras sesiones escriben en ella.
- **Gobernanza**: tocar design-system y plantilla pide **re-auditoría registrada en
  `.claude/gobernanza/BITACORA-CDC.md`** (GOBERNANZA §2). La entrada va en la rama con «Aprobado por: **lisagomez**
  (el laboratorio), al fusionar el PR». El agente no fusiona ni firma. Si el trabajo pide cambiar `.claude/gates.json`
  (p. ej. ampliar el alcance de un revisor en el padrón), es CDC completo: se propone en el PR, no se fuerza. Un
  revisor que cambie lleva su siembra `--prueba` que cae.
- **Emil sin tocar**: el texto de `.claude/skills/emil-design-eng/SKILL.md` es del upstream, pineado por sha256 en
  `ORIGEN.md`. Su doctrina entra por el sistema de diseño, no editando el skill.
- **Fuentes vendorizadas**: desde su fuente oficial, pineadas por versión o commit, con licencia OFL al lado y sha256
  en un `ORIGEN.md`, igual que Emil. Ni la app ni la landing piden fuentes a Google, ni al construir ni al servir.
- **narmia.ai**: se estudia su dinamismo. No se copian su marca, colores, tipografías, textos, mascota ni código.
- **Lo generado** (banner `ALTO`) no se edita a mano: se regenera.
- **Sin publicar**: `despliega.sh` solo con `--dry-run`. Nada sale a turno25.com.
- **Voz**: el documento pasa `revisa:voz` y la muestra de voz de la marca; sin muletillas.
- Push de la rama y PR abierto, **después** del `validate` completo en verde tras el commit. Fusionar es del laboratorio.

## 9. DEFINICIÓN DE HECHO (evidencia pegada en la conversación)

1. Salida del comando de validación (§9.1) en verde, y `taskset -c <bloque libre> npm run validate` en verde en el
   worktree, tras el commit.
2. Tabla de `npm run marca:contraste` v2 completa: todos los pares en AA salvo los que la marca prohíbe, declarados.
3. Capturas de Playwright a 1440 y 375 px, con la consola limpia:
   - el muestrario en claro y en oscuro; cada patrón de vitrina en dos fotogramas (antes y después) que demuestren el
     movimiento;
   - banco de motores y acceso en claro y oscuro con v2;
   - turno25.com (`/` y `/cotizador/` desde `genera.mjs --vista`): hero, cifras, recorrido y cierre.
4. Movimiento reducido emulado: capturas con el estado final y `document.getAnimations()` sin loops corriendo; y con
   movimiento normal, la prueba de que los loops fuera de pantalla están en pausa y de que se respeta el tope.
5. Red de la landing: cero peticiones a `fonts.googleapis.com` y `fonts.gstatic.com`; CSP nueva pegada.
6. Porcentaje de naranja por captura (`marca:capturas`), interfaz y vitrina por separado.
7. `revisa:interfaz` y `revisa:voz` limpios; `node --test sitios/turno25/genera.prueba.mjs` y la suite de
   `landing-nicho` en verde; toda afirmación nueva con su contraprueba en rojo.
8. Entrada de re-auditoría en la bitácora, rama subida y PR abierto (sin fusionar), con la línea de la capa B.
9. Reporte: decisiones (con la cifra que las sostiene), qué se tomó de narmia y qué no, qué cambió en el documento
   sección por sección, las decisiones que quedan para el laboratorio, y las formas en que esto podría estar mal o
   incompleto, resueltas o declaradas.

### 9.1 Comando de validación (tras cada cambio grande, con la salida pegada)

```bash
npm run marca:genera && npm run marca:comprueba && npm run marca:contraste \
  && npm run revisa:interfaz && npm run revisa:voz \
  && node --test sitios/turno25/genera.prueba.mjs \
  && npm run prueba:tools -- landing-nicho && npx tsc --noEmit
```

Si agregas una proyección o un revisor, súmalo a este comando y dilo.

## 10. FORMA: LOOP

Diagnóstico de la Fase 1.5: ¿contextos especializados separados? no, es un solo oficio (marca y movimiento).
¿fan-out/fan-in real? no. ¿flujo que se lee como diagrama? no, es secuencial. ¿cambia el criterio de éxito por nodo?
poco. 0-1 síes, y el test de colapso lo confirma: un agente lo hace sin perder nada. El heartbeat es §9.1; la parada,
§9.

**Red de seguridad**: detente y reporta ante cualquier riesgo de publicar o fusionar, tres rojos seguidos por la misma
causa, 40 turnos sin un lazo nuevo en verde, o una decisión de marca que la ficha y la plantilla no resuelven (p. ej.
se contradicen).

## 11. POST-MORTEM (Fase 5)

Al cerrar: fricciones y huecos del ejecutor, cada uno mapeado a un gate, regla o estado (¿el revisor no veía la
vitrina? ¿el generador no sabía proyectar a la landing?), y lo que funcionó declarado intocable. Lo que aplique a más
de una marca va al skill o a `.claude/rules/aprendizajes-*.md`.

---

## Anexo A. El dinamismo de narmia.ai (extraído de su CSS público el 2027-01-01)

Next.js con módulos CSS; el movimiento es casi todo CSS (`@keyframes`, propiedades registradas y scroll-driven), no
una librería de JS. 115 reglas `prefers-reduced-motion: reduce`. Su curva dominante es `cubic-bezier(.2,.8,.2,1)`
(70 usos), **la misma que el token `salida` de Turno 25**; le siguen `cubic-bezier(.22,1,.36,1)` (26) y resortes
como `cubic-bezier(.2,1.4,.4,1)` y `cubic-bezier(.34,1.56,.64,1)`.

| Patrón (nombre en su CSS) | Valores observados |
|---|---|
| Entrada de texto (`textIn`) | `opacity 0→1`, `translateY(8px)→0`; `.6s` y `.7s .15s`, curva `(.2,.8,.2,1)`, `both` |
| Palabra (`wordIn`) | `letter-spacing .42em→.14em`, `blur(6px)→0`; `.7s (.2,.8,.2,1)` |
| Revelado por scroll (`revealIn`) | `translateY(24px)→0`; `animation-timeline: view()`, `animation-range: entry entry 60%` / `entry cover 38%`, dentro de `@supports` |
| Borde con brillo (`glint`, `beam`) | `@property --glint-angle` / `--beam-angle` de 0 a 360deg con `conic-gradient`; `16s linear infinite` y `2.4s linear infinite` |
| Destello del CTA (`ctaShine`) | brillo de `left:-60%` a `140%` en el 45 % del ciclo; `3.6s ease-in-out infinite` |
| Barrido de tarjeta (`cardSweep`) | una pasada, `1.8s (.2,.8,.2,1) .4s` |
| Brillo de cifra (`numShine`) | `background-position` 0→100 % entre el 8 y el 38 % del ciclo; `6s ease-in-out 1.4s infinite` |
| Contador por dígito (`digitTick`) | `opacity .2→1`, `translateY(-40%)→0`; `.45s (.2,.8,.2,1)` |
| Sello (`stamp`) | `scale(1.6)→1`, `opacity 0→1`; `.6s cubic-bezier(.2,1.4,.4,1)` |
| Carril (`lane`, `marquee`) | `translate(0)→(-50%)`; `var(--lane-duration, 60s) linear infinite` |
| Deriva (`drift`) | `rotate(360deg)`; `140s linear infinite reverse` |
| Respiración (`discBreath`, `livePulse`) | fondo y halo que crecen y vuelven; `2.4s ease-in-out infinite` |
| Progreso (`dotFill`) | `scaleX(0)→1`, `linear forwards` |
| Cristal | `backdrop-filter: blur(4px / 6px / 8px / 24px)` |

No se toma de narmia: Manrope, JetBrains Mono, Space Grotesk e Instrument Serif; su paleta dorada y verde; su
mascota; sus textos; su código.
