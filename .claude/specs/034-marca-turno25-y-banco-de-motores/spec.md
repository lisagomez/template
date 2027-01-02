# Spec 034 — Turno 25 como marca única y un banco de motores con la idea de Gradio

> **Estado: retroactiva, pendiente de aprobación del laboratorio** (redactada el 2026-12-25).

> Registra el QUÉ del goal `docs/goals/gradio-marca-turno25.md` (compilado y lanzado el 2026-11-02), que se
> construyó sin spec propia. Lo construido: el design system `turno-25` con sus tokens como fuente única y lo que se
> genera de ellos, la app vestida con la marca, el banco de motores (`tools/banco-motores` y `/laboratorio-banco`),
> dos revisores en `validate` (interfaz y voz) y doce skills de terceros vendorizados (dos cargados, diez en un
> estante). Entró a `main` el 2026-11-03 por el #294 (`741abd9c`), con su CDC firmado ese día con «capa A basta»
> (entrada «la marca Turno 25 como fuente única…» de `.claude/gobernanza/BITACORA-CDC.md`, con la nota C3 del banco
> dentro). La evidencia está en `docs/goals/gradio-marca-turno25-reporte.md`, en
> `docs/goals/gradio-marca-turno25-capturas/*/medicion.json`, en los README de `tools/banco-motores` y
> `src/features/banco`, y en la nota `.claude/memory/project/turno25-marca-y-banco.md`. Lo que se volvió a medir para
> esta spec lleva la fecha 2026-12-25.
>
> No duplica: el Estratega 360 en marca blanca (`017-estratega-360`), Turno 25 como empresa cliente del laboratorio
> (`020-laboratorio-primer-cliente`) ni la herramienta de voz (`012-voz`). Lo de turno25.com, el CRM y las fechas de
> Ágora que trae la nota de memoria son de otros sistemas.

## Contexto y objetivo

El repo tenía cinco design systems de ejemplo, colores escritos a mano en cientos de archivos y ninguna marca propia.
Turno 25 ya tenía una guía de marca (v1.0, 26/10/2026) y el código no la usaba. A la vez, cinco laboratorios del
repo estaban hechos a mano, con la misma tarjeta de caso copiada dos veces, y cuatro envoltorios de proceso hacían
por su lado lo mismo para lanzar motores locales (goal §2).

El objetivo es doble. Primero, una sola marca con una sola fuente: cambiar Turno 25 es editar un archivo y
regenerar. Segundo, un banco de motores propio que haga lo que Gradio hace bien (declaras una función con su
esquema y la pantalla y la API salen solas) sin depender de Gradio, y que corra cada motor por el mismo adaptador que
usa producción. Dos guardianes cuidan el resultado: el humanizer para la voz y los skills de Emil Kowalski como vara
de la interfaz y el movimiento, con su parte comprobable convertida en gates.

### Decisiones del laboratorio (literales del goal y de la firma)

- «**no se adopta Gradio; se estudia y se construye una herramienta propia con su idea**» (goal, cabecera).
- La guía **v1.0** es la canónica; «La "v2" compartida por otra persona **no se usa**» (goal §3).
  **Enmienda del 2027-01-01** (goal `docs/goals/marca-turno25-v2.md`, decisión del laboratorio al compilarlo): hay una
  sola marca y su fuente es la ficha oficial «Guía de color e identidad cromática» (Diseño 5 · V5.5) con la plantilla
  de turno25.com. La v1.0 queda como historia. Cambian RF-1 y RF-8, y el logo deja de estar sin elegir: es el
  oficial V5.5 de la entrega. Lo demás sigue. El 2027-01-02 el laboratorio resolvió la única contradicción entre
  la ficha y la entrega («basate en la entrega»): el isotipo es el Squircle [25] de la entrega, no el infinito que
  dibuja la ficha, y el tamaño mínimo (96 × 28 px) y el área de respeto (0,375 de la altura) salen de la plantilla
  de la entrega.
- «La **marca** es el default de la casa en todas las apps. Los productos que salen con la marca de su cliente (el
  ERP marca blanca, por ejemplo) conservan su override» (goal §2).
- El humanizer y los skills de Emil Kowalski los pidió el laboratorio; el reparto de la ronda 5 «**sustituye el
  reparto de la ronda 4**» (goal §2).
- «Subir el techo de 12 000 para que quepan más es **decisión del laboratorio**, no del goal» (goal §2).
- Al firmar el CDC (2026-11-03, «capa A basta») el laboratorio aceptó la forma del banco (núcleo en `tools/`,
  pantalla en la app), las dos skills cargadas y los dos gates con su alcance. La misma entrada dice lo que NO
  aprueba: subir el techo, mover un skill del estante, la v1.1, migrar Ágora, Soporte SAP, Recepción o clínicas,
  redesplegar, elegir logo y exponer el banco fuera de esta máquina.
- El banco es solo de laboratorio y solo con datos sintéticos; exponerlo exige auth, límite de peticiones, C3 y C4
  (nota de memoria y nota C3 de la firma).

## Usuarios / actores

- **El laboratorio**: dueño de la marca. Decide la v1.1, el logo y qué producto migra; firma los CDC.
- **Agente o desarrollador de la fábrica**: registra un motor en el banco, escribe interfaz y texto, y pasa los
  revisores.
- **Quien abre el banco en esta máquina**: el laboratorio o un agente con navegador, con datos sintéticos.
- **Usuario final de las superficies vestidas** (acceso, capa del laboratorio): lee lo que la marca pinta, en claro y
  en oscuro, con o sin movimiento reducido.
- **Productos de marca blanca** (Ágora, Soporte SAP, Recepción, portal de clínicas) y sus clientes: no deben cambiar
  de marca por este sistema.
- **Autores upstream** (humanizer, Emil Kowalski, fuentes OFL): sus licencias viajan con lo vendorizado.

## Historias de usuario

- H1: Como laboratorio quiero cambiar la marca editando un solo archivo y regenerando, para que ningún color se quede
  atrás.
- H2: Como agente quiero declarar una función con su esquema y tener su pantalla y su API sin escribirlas, para probar
  un motor antes de que llegue a un producto.
- H3: Como agente quiero que el banco corra el motor por el adaptador de producción, para que lo que pasa en el banco
  sea lo que sale.
- H4: Como laboratorio quiero que una salida basura del motor no llegue a la pantalla, ni su valor crudo.
- H5: Como agente quiero datos de peor caso deterministas para ver si un bloque se rompe con un nombre de 50 letras,
  árabe o una cifra de 13 dígitos.
- H6: Como laboratorio quiero que un gate cace `transition-all`, `100vh` o «de clase mundial» sin que nadie se
  acuerde de mirar.
- H7: Como laboratorio quiero los skills de terceros pineados y revisables por diff, sin pagar contexto por los que
  casi no uso.
- H8: Como usuario final quiero leer el título del acceso en oscuro (antes era texto claro sobre blanco).
- H9: Como persona que pide movimiento reducido quiero que la interfaz no se desplace.

## Requisitos funcionales (criterios de aceptación en EARS)

**Una sola fuente de la marca**

- RF-1: EL SISTEMA tendrá una sola fuente de la marca Turno 25, legible por máquina y transcrita de la ficha oficial
  y de la plantilla de turno25.com (enmienda del 2027-01-01; antes, de la guía v1.0).
- RF-2: EL SISTEMA generará desde esa fuente las variables de tema de la app, en claro y en oscuro.
- RF-3: EL SISTEMA generará desde esa fuente las familias tipográficas, curvas, duraciones, radios y paleta que usa
  el código.
- RF-4: EL SISTEMA abrirá cada salida generada con un aviso de no editar que nombra su fuente y el comando que la
  regenera.
- RF-5: SI una salida generada no coincide con lo que produce su fuente, ENTONCES EL SISTEMA saldrá con 1 en la
  comprobación y la validación quedará en rojo.
- RF-6: CUANDO se pida el contraste, EL SISTEMA imprimirá la razón WCAG de cada par texto/fondo que emiten los tokens,
  en claro y en oscuro, con su lectura AA.
- RF-7: EL SISTEMA asignará el naranja de la marca a la acción primaria y nunca al fondo suave de hover.

**La app habla Turno 25**

- RF-8: EL SISTEMA servirá Plus Jakarta Sans e IBM Plex Mono desde el propio repo, sin pedir fuentes a un tercero al
  construir ni al servir (enmienda del 2027-01-01; antes, Source Sans 3).
- RF-9: EL SISTEMA mostrará las cifras en la familia monoespaciada con dígitos tabulares.
- RF-10: EL SISTEMA ofrecerá un bloque etiquetado compartido, con etiqueta en la esquina y dos variantes: neutra y
  resultado.
- RF-11: SI la etiqueta o el contenido de un bloque etiquetado no caben en su ancho, ENTONCES EL SISTEMA cortará la
  etiqueta con elipsis y partirá las palabras largas del contenido sin desbordar.
- RF-12: MIENTRAS la persona tenga activa la preferencia de movimiento reducido, EL SISTEMA reducirá toda transición a
  1 ms.
- RF-13: EL SISTEMA mantendrá el naranja por debajo del 10 % de los píxeles en cada superficie migrada, en claro y en
  oscuro.
- RF-14: EL SISTEMA pondrá el texto sobre naranja en tinta, nunca en blanco.
- RF-15: EL SISTEMA vestirá con Turno 25 el acceso (login y alta) y la capa del laboratorio.
- RF-16: DONDE un producto tenga identidad propia o salga con la marca de su cliente, EL SISTEMA conservará su acento.

**El banco de motores**

- RF-17: CUANDO se registre una función con su esquema de entrada y de salida, EL SISTEMA derivará de ese esquema su
  pantalla de bloques.
- RF-18: EL SISTEMA expondrá cada función registrada por una ruta API que valida con el mismo esquema que la pantalla.
- RF-19: EL SISTEMA elegirá el bloque de cada campo por su tipo: texto, texto largo, número, opción, booleano, lista,
  tabla, objeto o JSON.
- RF-20: DONDE el tipo del campo no baste para elegir su bloque, EL SISTEMA tomará el bloque declarado en la metadata
  del campo (imagen, audio, archivo, texto largo).
- RF-21: SI un ejemplo de una función no se declara sintético, ENTONCES EL SISTEMA rechazará registrar la función.
- RF-22: SI dos funciones comparten identificador, ENTONCES EL SISTEMA rechazará el registro.
- RF-23: SI la entrada no cumple su esquema, ENTONCES EL SISTEMA la rechazará antes de tocar el motor y dará la ruta
  de cada problema (422 por la API).
- RF-24: SI el motor devuelve algo fuera de su esquema de salida, ENTONCES EL SISTEMA no lo mostrará ni pondrá su valor
  crudo en la respuesta (500 por la API).
- RF-25: SI el motor falla, ENTONCES EL SISTEMA devolverá solo la primera línea de su error, con 200 caracteres como
  máximo (502 por la API).
- RF-26: SI el cuerpo de una llamada pasa de 8 MB, ENTONCES EL SISTEMA la rechazará con 413.
- RF-27: SI una imagen de entrada no es PNG, JPEG o WebP en data URL o pasa de 4 MB, ENTONCES EL SISTEMA la
  rechazará como entrada inválida.
- RF-28: MIENTRAS una función corre, EL SISTEMA mostrará el tiempo transcurrido y un control para cancelar.
- RF-29: CUANDO la persona cancele una ejecución en curso, EL SISTEMA dará la etapa «cancelada» (499 por la API).
- RF-30: CUANDO se cancele un motor que corre como proceso, EL SISTEMA terminará el proceso con todos sus hijos.
- RF-31: CUANDO una ejecución termina bien, EL SISTEMA mostrará la salida en bloques de resultado con su duración en
  milisegundos.
- RF-32: EL SISTEMA correrá cada motor por el adaptador que usa producción, con su validación, su temporal borrado
  siempre y sus errores sin la salida estándar del proceso.
- RF-33: EL SISTEMA mostrará en la pantalla de cada función su llamada por API y el esquema JSON de su entrada.
- RF-34: CUANDO se pida la lista de funciones por la API, EL SISTEMA devolverá de cada una sus bloques, sus ejemplos y
  el esquema JSON de entrada y de salida.
- RF-35: SI la máquina no declara el motor que una función necesita, ENTONCES EL SISTEMA responderá «no medido» en vez
  de fingir un resultado.
- RF-36: EL SISTEMA registrará por lo menos dos motores que funcionan de punta a punta con datos sintéticos.
- RF-37: EL SISTEMA no guardará las entradas ni las salidas de las funciones.

**Cerrado fuera del laboratorio**

- RF-38: MIENTRAS el banco no esté habilitado de forma expresa en la máquina, EL SISTEMA responderá 404 en su página y
  en su API.
- RF-39: MIENTRAS la app corra en modo producción, EL SISTEMA responderá 404 en el banco aunque esté habilitado.
- RF-40: SI la petición no viene de esta máquina (Host no local o un reenvío que no es loopback), ENTONCES EL SISTEMA
  responderá 404.
- RF-41: SI se pide una función que no existe, ENTONCES EL SISTEMA responderá el mismo 404 que con el banco cerrado.
- RF-42: EL SISTEMA no hará ninguna petición fuera de localhost durante un recorrido completo del banco.

**Datos de peor caso**

- RF-43: CUANDO se pidan datos de peor caso de una familia con una semilla, EL SISTEMA devolverá los mismos datos cada
  vez que se repita esa semilla.
- RF-44: EL SISTEMA rotulará como sintético cada dato de peor caso y dirá qué rompe.
- RF-45: EL SISTEMA cubrirá nueve familias de peor caso: nombres, correos, etiquetas, cifras, montos, colecciones,
  fechas, textos y estados.

**Reúso en los laboratorios**

- RF-46: EL SISTEMA pintará los casos de los laboratorios de etiquetas y de pymes con una sola tarjeta de caso.

**Los guardianes**

- RF-47: CUANDO corre la validación, EL SISTEMA revisará la interfaz con once reglas de movimiento, móvil y color, y
  cada hallazgo citará su regla de origen.
- RF-48: SI un hallazgo de interfaz es nuevo o sube contra el inventario de lo heredado, ENTONCES EL SISTEMA saldrá
  con 1.
- RF-49: SI el texto sutil aparece en un tamaño menor que el texto grande de WCAG, ENTONCES EL SISTEMA lo contará
  como hallazgo de interfaz. (Retirado por la enmienda del 2027-01-01: `fg-3` pasa al pizarra, 5,27:1 sobre papel,
  el texto sutil cumple en cualquier tamaño y la regla `sutil-chico` sale del revisor.)
- RF-50: SI se pide reescribir la línea base de la interfaz y algún hallazgo subió, ENTONCES EL SISTEMA se negará a
  reescribirla.
- RF-51: CUANDO corre la validación, EL SISTEMA revisará la voz de las superficies de la marca con ocho patrones, y
  cada hallazgo citará su regla de origen.
- RF-52: SI una superficie del alcance de la voz trae un hallazgo o no existe, ENTONCES EL SISTEMA saldrá con 1.
- RF-53: CUANDO un revisor corre en modo de prueba, EL SISTEMA sembrará una falla por regla o por familia y saldrá con
  1 si alguna no se caza.
- RF-54: EL SISTEMA revisará sin modificar los archivos revisados, sin red y sin modelo de lenguaje.
- RF-55: EL SISTEMA cargará en cada sesión solo dos skills de terceros: `humanizer` y `emil-design-eng`.
- RF-56: EL SISTEMA guardará diez skills de Emil Kowalski fuera de los skills cargados, legibles por ruta y sin coste
  por sesión.
- RF-57: EL SISTEMA conservará cada archivo vendorizado igual al de su commit pineado, comprobable por su huella
  sha256.
- RF-58: EL SISTEMA llevará junto a cada skill vendorizado su licencia y su origen (repo, commit, fecha y licencia).
- RF-59: EL SISTEMA usará la tabla Sí/No de la voz de Turno 25 como muestra de voz del humanizer.
- RF-60: EL SISTEMA tomará las curvas y duraciones de movimiento solo de los tokens de la marca.
- RF-61: EL SISTEMA no tendrá Gradio como dependencia: ni en Python, ni en npm, ni por CDN.

## Requisitos no funcionales

- **Núcleo separado de interfaz** (constitución, principio 3): el núcleo del banco no importa React, Next ni Node y
  corre en el navegador, en Node y en un Worker. Una siembra de sus pruebas lo comprueba.
- **Cero salida de datos**: sin CDN, sin analítica, sin llamadas a terceros. Medido con el navegador el 2026-11-02:
  entre 37 y 38 peticiones por recorrido del banco, todas a `localhost` (README de `src/features/banco`).
- **Contraste**, medido el 2026-12-25 con `marca:contraste`: pasan AA en claro y en oscuro todos los pares que emiten
  los tokens salvo dos. Blanco sobre naranja da 3,18:1, y la guía lo prohíbe. `fg-3` sobre papel en claro da 4,04:1;
  su uso queda acotado a texto grande (RF-49). En oscuro, `fg-3` da 7,48:1.
- **Naranja por pantalla**, medido el 2026-11-02 en ocho capturas: entre 0,79 % y 1,73 % (reporte del goal).
- **Presupuesto de contexto**: los dos skills cargados suman 169 tokens por sesión. Al firmar, el total era 11 477 de
  12 000. Medido de nuevo el 2026-12-25 en este worktree: 12 335 de 12 500, con todo lo que se carga hoy.
- **Rendimiento informativo**, sin umbral: el OCR de la factura sintética tardó 617 ms en CPU (2026-11-02).
- **Pineo**: el banco depende solo de `zod` en versión exacta (4.6.1). Los skills van pineados por commit
  (`225a6f39` el humanizer, `f1090bec` Emil Kowalski); nunca siguen al HEAD del upstream.
- **Idioma y voz**: español, de tú, sin emoji; el nombre se escribe «Turno 25», con espacio.

## Casos límite

- Un esquema de función que no es un objeto: el banco se niega a describirlo.
- Un campo que admite nulo: el bloque sale del tipo no nulo.
- Un cuerpo sin `entrada` o que no es JSON: 400.
- Cancelar con la señal ya abortada antes de arrancar el motor: no se lanza el proceso.
- Cancelar con Tesseract corriendo: antes del arreglo seguía hasta su tope de 120 s. Medido en vivo el 2026-11-02:
  cortando a los 223 y a los 445 ms, 50 ms después no queda Python, ni Tesseract, ni temporal.
- Una URL larga de GS1 Digital Link en un campo de una línea: el campo crece con el contenido; el recorrido mide 0
  desbordes.
- Datos extremos: etiqueta vacía o de un carácter, árabe de derecha a izquierda, cifras de 13 dígitos, correos sin
  cortes.
- `next dev` escucha en la red aunque no se use el modo móvil: por eso se mira el Host. Quien falsea a propósito el
  Host y `x-forwarded-for` pasa (medido: 200); esa barrera es la red.
- El naranja se mide por tono y cuenta también el ámbar de los avisos: cuenta de más, nunca de menos.
- Los estados en oscuro no están en la guía: se derivan y pasan AA (de 6,80:1 a 8,33:1), como propuesta para la v1.1.
- La primera vez que se escribe el inventario de interfaz, con la línea base vacía, se escribe aunque haya hallazgos.

## Impacto sobre terceros (control C4)

No hay AISIA para este sistema: ninguna de `.claude/gobernanza/AISIA-*.md` lo cubre. La salida del perímetro que
declara la firma del CDC es «ninguna». La tabla sale del goal (§8), de la firma y de los README.

| Parte afectada | Daño con el sistema funcionando bien | Qué lo mitiga |
|---|---|---|
| Personas reales cuyos documentos, voces o caras se cargaran en el banco | El banco las procesaría sin consentimiento ni aviso | Solo datos sintéticos: los ejemplos se rechazan si no se declaran sintéticos (RF-21), el banco no guarda nada (RF-37) ni saca nada de la máquina (RF-42), y solo abre en esta máquina (RF-38 a RF-40). El campo de imagen sí acepta subir un archivo: lo sintético es una regla de uso (ver Dudas) |
| Quien llegue al banco desde la red | Correr un OCR o un parser en una máquina ajena sin permiso | 404 fuera de esta máquina, en producción o sin la bandera. Exponerlo exige auth de la app, límite de peticiones, un C3 completo y un C4: está fuera de alcance |
| Usuario final de las superficies vestidas | Texto que no se lee (`fg-3`, el título del acceso en oscuro), hovers naranjas o movimiento que marea | Contraste medido (RNF), regla de texto sutil (RF-49), el naranja fuera del hover (RF-7), movimiento reducido (RF-12) |
| Productos de marca blanca y sus clientes (Ágora, Soporte SAP, Recepción, clínicas) | Perder su identidad, o un redespliegue no pedido de lo que ya está en producción | Conservan su acento (RF-16) y su motivo en el inventario; migrarlos o redesplegar es otra decisión |
| Autores upstream (humanizer, Emil Kowalski, fuentes OFL) | Usar su trabajo sin la licencia o alterado | Licencia y origen al lado (RF-58), texto sin tocar y huella comprobable (RF-57) |

## Fuera de alcance

- El logotipo: hay tres direcciones y ninguna está elegida. Se usa el wordmark tipográfico de la v1.0. (Lo supera la
  enmienda del 2027-01-01: el logo es el oficial V5.5 de la entrega.)
- La v1.1 de la marca: subir `fg-3`, adoptar los estados oscuros derivados y las curvas de Emil Kowalski. (La
  enmienda del 2027-01-01 lo trae a la v2: `fg-3` en el pizarra, los oscuros derivados y las dos curvas de Emil.)
- Migrar a Turno 25 Ágora, Soporte SAP, Recepción o el portal de clínicas, y el resto del color heredado del
  inventario.
- Redesplegar cualquier superficie (la vitrina en Vercel, la mesa en Cloudflare).
- Exponer el banco fuera de esta máquina, y cargarle datos reales.
- Empaquetar o publicar el banco: tiene un solo consumidor.
- De Gradio: `share`, Spaces y Hub, analítica, modo MCP, clientes públicos y su auth propia.
- Subir el techo del presupuesto de contexto o pasar un skill del estante a los cargados (cada uno es un CDC).
- Cinco skills de Emil Kowalski que no entran: `animate-expo`, `write-swift`, `ask-sonner`, `pick-ui-library` y
  `apple-design`.
- Inscribir los revisores en el manifiesto de la imprenta: es para servicios externos.
- Las pruebas de fechas de Ágora (#293, #297), que viajan en el mismo reporte pero son otro sistema.

## Criterios de finalización

- `marca:comprueba` sale con 0, y con 1 si se edita a mano un color generado (siembra del reporte). Vuelto a correr el
  2026-12-25: 0.
- `revisa:interfaz --prueba` caza 11 de 11 reglas y `revisa:voz --prueba` sus ocho familias; sin siembra los dos
  salen conformes. Vuelto a correr el 2026-12-25: igual.
- Las pruebas del banco en verde dentro de `prueba:tools`, con sus dos siembras. El 2026-12-25: 12 de 12.
- Naranja bajo 10 % en las capturas, contraste medido y cero peticiones fuera de `localhost` (reporte).
- `npm run validate` en verde después del commit, en worktree con `npm ci`: 36 de 36 gates activos sobre `0b83fc6`
  (firma del CDC).
- El CDC firmado por el laboratorio (2026-11-03) y esta spec aprobada por él.

## Dudas abiertas

- [NECESITA ACLARACIÓN: el goal §8 dice que el banco «usa la auth de la app», y el código no pide sesión: `/laboratorio-banco` y `/api/banco` no pasan por el proxy de sesión y se cierran con la bandera, fuera de producción y con un Host local. ¿Se enmienda el goal o el banco debe pedir sesión ya?]
- [NECESITA ACLARACIÓN: el goal §1.4 pide «una composición libre para lo que la forma automática no cubra (es la idea de `Blocks`)» y en el código no hay nada parecido; el README del banco no la cuenta en su 20 %. ¿Baja a fuera de alcance o queda como tarea?]
- [NECESITA ACLARACIÓN: el goal pide un bloque de entrada y de salida por tipo. Imagen, audio y archivo tienen bloque de entrada, pero a la salida se pintan como texto plano. ¿Hace falta su bloque de salida antes de registrar un motor que devuelva una imagen?]
- [NECESITA ACLARACIÓN: el goal nombra cuatro adaptadores de proceso. El banco usa solo el del extractor documental; GS1 entra por su núcleo TS y no por su adaptador de proceso, y ni el dictado ni MetricFlow están conectados, así que el streaming para voz no se construyó. ¿Bastan los dos motores de punta a punta que pide RF-36?]
- [NECESITA ACLARACIÓN: el goal pide que «un laboratorio existente migra al banco». Lo hecho es que etiquetas y pymes comparten la tarjeta de caso del banco, y sus casos no corren como funciones del banco. ¿Es esa la lectura que aprueba el laboratorio?]
- [NECESITA ACLARACIÓN: el banco no impide subir una imagen propia por su campo de imagen; «solo sintéticos» se cumple por uso. ¿Basta la regla de uso, o el banco debe impedirlo?]
- [NECESITA ACLARACIÓN: ¿cuándo se decide la v1.1 de la marca (subir `fg-3`, los estados oscuros derivados, las curvas de Emil Kowalski) y con qué captura comparativa?]
- [NECESITA ACLARACIÓN: hay textos que se quedaron atrás. `turno-25.md` dice «presupuesto de 12 000 tokens (hoy van 11 477)», y el 2026-12-25 el techo es 12 500 con 12 335 medidos. Las `_nota` de `revisa:interfaz`, `revisa:voz` y `marca-turno25` en `.claude/gates.json` siguen diciendo «pendiente del CDC del padron», aunque se firmó el 2026-11-03. ¿Se corrigen en un cambio aparte?]
