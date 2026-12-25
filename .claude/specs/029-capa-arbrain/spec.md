# Spec 029 — Capa Arbrain: toda herramienta, app y producto se usa igual, y sus módulos se intercambian sin tocarla

> **Estado: retroactiva, pendiente de aprobación del laboratorio** (redactada el 2026-12-25).
>
> Registra el QUÉ del goal `docs/goals/capa-arbrain.md`, compilado en forma de grafo y construido el 2026-10-25 sin spec
> propia (grafo: `docs/goals/capa-arbrain-grafo.json`). Lo construido entró a `main` en el #283 con su CDC firmado el
> 2026-10-26: la capa común (`@tu-scope/capa` 0.1.0, con Arbrain v0.2.10 `829a9e9` pineado por etiqueta firmada), el
> contrato de módulo y su verificador en `validate`, el producto sintético Recepción, la conversación de la mesa del
> experto, la voz alineada y las dos instancias del cerebro personal **solo en contenedores**. Después entraron el C3
> de las instancias (#284), el C4 de la voz en la nube (#285), la revisión 14 parte 1 de la AISIA de Soporte SAP (#286),
> el cambio de la ventana para Ágora (2026-10-29) y la skill `actualizar-capa` (#302, CDC firmado el 2026-11-12).
>
> **Evidencia**: `docs/goals/capa-arbrain-evidencia/` (`decisiones.md` trae 17 decisiones, 20 formas de estar mal, el
> post-mortem y el estado de los 11 lazos; una nota por nodo); los JSON de `docs/goals/capa-arbrain-capturas/` (las
> imágenes salieron al release del repo el 2026-11-24, commit `7a938362`); las propuestas en
> `docs/goals/capa-arbrain-propuestas/`; la bitácora (`.claude/gobernanza/BITACORA-CDC.md`, entradas del 2026-10-25,
> 2026-10-29 y 2026-11-11); `.claude/memory/project/capa-arbrain.md`. **Comprobado al redactar** (2026-12-25):
> `node scripts/capa/pinea.mjs --comprueba` da `FIRMA_OK v0.2.10 829a9e9 (lock vigente)`; la suite de la capa da 36/36
> contra el build existente; `node scripts/capa/verifica-enchufes.mjs` da 34/34 activos con pantalla y 10/10 siembras.
>
> **Decidido por el laboratorio (25/10)**, tal como lo trae el goal:
> 1. «La base es la opción "agente + cerebro". Ningún producto depende en ejecución del Arbrain personal.»
> 2. «Toda herramienta, app y producto nuevo se siente como Arbrain: trae la funcionalidad de Arbrain más lo que cada
>    módulo ya construyó. Los módulos son intercambiables.»
> 3. «El Arbrain personal vive en dos lugares, sincronizados por un job»: Windows y un VPS; Tailscale como red privada;
>    Cloudflare (túnel + Access) como puerta desde un navegador; el job sincroniza solo el cerebro.
> 4. «La mesa del experto de Soporte SAP es el primer caso real»: a su cerebro solo llegan conteos y enlaces, y el
>    experto no habla con el asistente personal del laboratorio.
> 5. «La voz de nuestras herramientas se alinea con la de Arbrain, y se optimiza y mejora», medido.
>
> Por defecto (el goal deja que el laboratorio lo cambie): el VPS es otro, no el de Hermes y el ERP, y el HECHO se
> demuestra con contenedores. Decidido además: `/buzon/[pyme]` queda como brecha del recorrido (2026-10-25); al firmar
> el CDC, el pin en v0.2.10 y `verifica:enchufes` en cada `validate` (2026-10-26); el C3 firmado cubre solo los
> contenedores (2026-10-26). La «capa del cliente» de la spec 022 es otra cosa: esta spec no la toca.

## Contexto y objetivo

Cada herramienta y app del monorepo traía su propia pantalla, su propio modo de pedir las cosas y nada en común: componer
un producto nuevo con piezas existentes era coser interfaces. Arbrain ya resolvía esa experiencia (una ventana, pedir el
resultado en lenguaje simple, memoria, plan, voz, un freno para lo irreversible), pero es una app personal de un solo
usuario, con su marca, que saca versiones a diario (11 del 21 al 24/10) y cuyo manual dice que su carpeta de datos no
se sincroniza. El objetivo es una **capa común** que toda herramienta, app y producto compone como activo base: trae la
experiencia de Arbrain, deja **ranuras** donde cada módulo enchufa lo que ya construyó, y hace que intercambiar un
módulo sea cambiar un dato y no la capa. Alrededor de ella: un contrato de módulo que lo vuelve gate, una voz con motores
locales medida contra la base del 16/10, el cerebro personal del laboratorio en dos lugares sin mezclarlo con datos de
productos, y una forma de seguir a Arbrain por versión firmada que se detiene en el CDC.

## Usuarios / actores

- **El laboratorio**: decide, firma los CDC, C3, C4 y AISIA, y es dueño del cerebro personal.
- **Quien compone un producto** (un agente de la fábrica): escribe la composición y elige qué módulo llena cada ranura.
- **Dueño de un módulo** (herramienta o app con pantalla): declara su contrato de módulo y no reescribe su lógica.
- **Persona usuaria de un producto** (por ejemplo, quien atiende el mostrador de Recepción): pide por intención,
  habla por voz y confirma lo irreversible.
- **El experto de Soporte SAP**: un tercero que trabaja en la mesa, con su propia conversación.
- **Terceros cuyos datos maneja un producto** (clientes de una pyme, pacientes): no usan la capa y no firmaron nada.
- **El autor de Arbrain**: publica las etiquetas firmadas y es dueño de la marca.

## Historias de usuario

- H1: Como quien compone un producto, quiero declarar sus módulos y su marca en un solo dato para que nazca con ventana,
  intención, memoria, voz, freno y primer arranque sin escribir interfaz.
- H2: Como quien compone un producto, quiero cambiar un módulo por otro sin tocar la capa.
- H3: Como dueño de un módulo, quiero declarar qué ranuras lleno y qué intenciones atiendo, y que el gate me avise si
  dejo una pantalla sin declarar.
- H4: Como persona usuaria, quiero pedir «llévame a las etiquetas» o «¿qué tengo hoy?» y que el producto lo encuentre, o
  que me diga que no lo sabe en vez de adivinar.
- H5: Como persona usuaria, quiero que nada irreversible pase sin mi cita textual y mi clic, ni siquiera dicho en voz
  alta.
- H6: Como persona usuaria, quiero conversar con manos libres sin que mi audio salga de la máquina.
- H7: Como experto de Soporte SAP, quiero pedirle a la mesa «prueba este caso» y que lo que escribo se quede en la mesa.
- H8: Como laboratorio, quiero mi cerebro en dos máquinas sin perder nada en un choque y sin que le llegue un dato de
  cliente.
- H9: Como laboratorio, quiero saber qué cambió en lo adoptado cuando Arbrain saca una versión firmada, y decidir yo.

## Requisitos funcionales (criterios de aceptación en EARS)

### Ventana y ranuras

- RF-1: EL SISTEMA dará a todo producto compuesto una sola ventana con conversación, lienzo, explorador de pantallas y
  panel, con la marca del producto en la cabecera.
- RF-2: EL SISTEMA decidirá qué módulo llena cada ranura (conversación, lienzo, explorador, panel, plan, voz, memoria,
  freno, primer arranque, ajustes e intención) a partir de la composición del producto.
- RF-3: SI la composición no nombra al dueño de una ranura, ENTONCES EL SISTEMA la llenará con el primer módulo que la
  declare o, si ninguno la declara, con la versión de la capa.
- RF-4: SI la composición no cuadra con los contratos de sus módulos, ENTONCES EL SISTEMA no compondrá el producto y
  listará cada problema.
- RF-5: CUANDO se intercambia un módulo de un producto, EL SISTEMA solo exigirá cambiar la composición, con la capa sin
  diferencias y el recorrido del producto en verde.
- RF-6: DONDE un módulo es dueño del explorador o de la conversación, EL SISTEMA pintará en esa ranura la pieza de ese
  módulo.
- RF-7: EL SISTEMA no mostrará en ningún producto el nombre, la persona, la cara ni los retratos de Arbrain.

### Contrato de módulo

- RF-8: EL SISTEMA exigirá a todo activo con pantalla un contrato de módulo que declare sus ranuras, sus intenciones con
  ejemplos, cuáles son irreversibles, sus pantallas, la memoria que lee o escribe y lo que sale de la máquina.
- RF-9: EL SISTEMA clasificará cada página de la app como dentro de la capa o fuera de ella con su motivo escrito.
- RF-10: SI una ruta de dentro de la capa no la declara exactamente un contrato, ENTONCES EL SISTEMA pondrá la
  validación en rojo.
- RF-11: SI un contrato marca una acción irreversible que no pasa por el freno, ENTONCES EL SISTEMA pondrá la
  validación en rojo.
- RF-12: SI un módulo reclama la ranura del freno, ENTONCES EL SISTEMA pondrá la validación en rojo.
- RF-13: SI el núcleo de una herramienta importa la capa, ENTONCES EL SISTEMA pondrá la validación en rojo.
- RF-14: SI la app no registra todos los contratos existentes, ENTONCES EL SISTEMA pondrá la validación en rojo.
- RF-15: CUANDO corre la validación, EL SISTEMA sembrará cada defecto del contrato sobre una copia y exigirá que su
  comprobación caiga.

### Operar por intención

- RF-16: CUANDO la persona pide un resultado en lenguaje simple, EL SISTEMA lo comparará con los ejemplos de los
  contratos y abrirá la intención o la pantalla del módulo que la atiende.
- RF-17: SI ninguna intención alcanza el umbral, ENTONCES EL SISTEMA dirá que no lo sabe y qué sí sabe hacer, sin
  adivinar.
- RF-18: SI dos intenciones superan el umbral con confianzas cercanas, ENTONCES EL SISTEMA preguntará cuál de las dos.
- RF-19: DONDE el producto inyecta un modelo por el routing del template, EL SISTEMA le pasará solo lo que las reglas
  no resolvieron y lo declarará «no medido» mientras no se mida.
- RF-20: EL SISTEMA nunca resolverá la IA de un producto con la suscripción personal de nadie.

### El freno

- RF-21: CUANDO una intención es irreversible, EL SISTEMA pedirá la cita textual de la persona y un clic humano antes
  de ejecutarla.
- RF-22: EL SISTEMA cotejará la cita contra lo que dijo la persona, nunca contra lo que dijo el asistente o una página.
- RF-23: SI la confirmación llega por voz, por texto, por teclado o por un clic sintético, ENTONCES EL SISTEMA dejará
  la acción en pausa.
- RF-24: EL SISTEMA dará a cada confirmación una vigencia de 15 minutos y un solo uso.
- RF-25: SI la cita trae caracteres invisibles (de dirección o de ancho cero), ENTONCES EL SISTEMA los hará visibles
  antes de pedir el clic.

### Memoria, primer arranque y cuánto pregunta

- RF-26: EL SISTEMA guardará la memoria de cada producto por inquilino, en el almacén que el producto inyecte.
- RF-27: SI un módulo toca una clave de memoria que su contrato no declara, ENTONCES EL SISTEMA lo rechazará.
- RF-28: SI un recuerdo supera los 64 KB, ENTONCES EL SISTEMA lo rechazará.
- RF-29: CUANDO un producto se abre por primera vez, EL SISTEMA guiará a la persona con pasos de una sola decisión
  cada uno, incluido cuánto pregunta en tres niveles.
- RF-30: MIENTRAS el producto está en cualquiera de los tres niveles de cuánto pregunta, EL SISTEMA mandará lo
  irreversible al freno.

### La ranura de voz

- RF-31: DONDE el producto declara un motor de voz local, EL SISTEMA ofrecerá dictar en el chat, escuchar cada
  respuesta, el botón Modo conversación y un ajuste de voz con «Probar».
- RF-32: SI el producto no declara un motor de voz local, ENTONCES EL SISTEMA no mostrará el botón y la ranura dirá
  por qué.
- RF-33: EL SISTEMA contará el reconocimiento de voz del navegador como nube.
- RF-34: EL SISTEMA aceptará una voz del dispositivo como respaldo solo si se genera en la máquina.
- RF-35: EL SISTEMA mantendrá apagados por defecto los adaptadores de voz en la nube.
- RF-36: SI el producto declara datos sensibles de terceros, ENTONCES EL SISTEMA no encenderá ningún adaptador de voz
  en la nube.
- RF-37: MIENTRAS el Modo conversación está encendido, EL SISTEMA enviará el turno cuando la persona deje de hablar.
- RF-38: MIENTRAS el Modo conversación está encendido, EL SISTEMA leerá cada respuesta en voz alta.
- RF-39: SI la persona habla encima de la respuesta, ENTONCES EL SISTEMA se callará.
- RF-40: CUANDO la conversación espera al cerebro, EL SISTEMA soltará un acuse inmediato de un repertorio fijo elegido
  sin modelo.
- RF-41: EL SISTEMA mostrará el estado del botón (apagado, escuchando, pensando o hablando) con un indicador de
  micrófono abierto, un atajo de teclado y su estado accesible.
- RF-42: CUANDO la persona pulsa el botón por primera vez, EL SISTEMA pedirá el permiso del micrófono.
- RF-43: CUANDO la persona apaga el Modo conversación, EL SISTEMA cerrará el micrófono al instante.
- RF-44: CUANDO la persona vuelve a un producto donde dejó el modo encendido, EL SISTEMA le ofrecerá retomarlo sin
  abrir el micrófono por su cuenta.
- RF-45: MIENTRAS el Modo conversación está encendido, EL SISTEMA seguirá exigiendo el clic del freno para lo
  irreversible.
- RF-46: EL SISTEMA atenderá a los motores de voz por una interfaz compatible con la de audio de OpenAI (transcribir,
  sintetizar y listar modelos), solo en la máquina local y con autenticación.
- RF-47: CUANDO se prueba la llave de un proveedor de voz, EL SISTEMA usará una consulta que no gasta cuota o dirá que
  ese proveedor no la tiene.
- RF-48: SI un proveedor opcional de reconocimiento falta o falla, ENTONCES EL SISTEMA seguirá reconociendo con el
  motor local, que va primero.

### La conversación de la mesa del experto

- RF-49: EL SISTEMA montará la mesa del experto en la capa con la marca y el asistente de Soporte SAP.
- RF-50: CUANDO el experto pide «prueba este caso», «¿por qué dijiste no lo sé en el paso N?» o «muéstrame lo que te
  enseñé», EL SISTEMA lo resolverá sin modelo.
- RF-51: EL SISTEMA guardará lo que el experto escribe solo en el almacén de la mesa, por su identidad, y nada en su
  navegador.
- RF-52: SI el experto pide borrar un caso, ENTONCES EL SISTEMA no correrá ningún caso.
- RF-53: EL SISTEMA no conectará al experto con ningún asistente personal del laboratorio.
- RF-54: MIENTRAS en el contenedor de la mesa no quepa un motor de voz local, EL SISTEMA no ofrecerá voz en la mesa.

### El cerebro personal en dos lugares

- RF-55: EL SISTEMA sincronizará entre las dos instancias del Arbrain personal solo el cerebro: memoria, metas, plan,
  diario, conocimiento y skills propias.
- RF-56: SI la sincronización encuentra un choque, ENTONCES EL SISTEMA se detendrá sin elegir lado, conservará las dos
  versiones y avisará.
- RF-57: CUANDO sincroniza, EL SISTEMA unirá el calendario y los hábitos por registro.
- RF-58: EL SISTEMA regenerará en cada lado la vista del día en vez de sincronizarla.
- RF-59: SI las dos instancias corren versiones distintas de Arbrain, ENTONCES EL SISTEMA no sincronizará.
- RF-60: EL SISTEMA nunca tocará la carpeta de datos de la app (conversaciones, lienzos y su base local), las llaves ni
  las sesiones.
- RF-61: EL SISTEMA nunca reescribirá la historia, forzará un empuje ni limpiará el árbol para resolver un choque.
- RF-62: EL SISTEMA hará que cada instancia escuche solo en la máquina local, sin puertos publicados.
- RF-63: SI una regla de la puerta del navegador no exige identidad (Access), ENTONCES EL SISTEMA rechazará la
  configuración.

### Lo único que un producto manda al cerebro personal

- RF-64: EL SISTEMA permitirá que un producto mande al cerebro personal solo conteos enteros y enlaces sin consulta,
  con las claves que el producto declaró.
- RF-65: SI un resumen trae texto libre, una clave no declarada, un campo de más o un enlace con consulta, ENTONCES EL
  SISTEMA lo rechazará entero y lo dejará en cuarentena fuera del cerebro.
- RF-66: SI el resumen viene de un producto que el laboratorio no autorizó, ENTONCES EL SISTEMA lo rechazará.
- RF-67: EL SISTEMA no dejará que ningún producto lea el cerebro personal.

### Seguir a Arbrain

- RF-68: EL SISTEMA leerá lo que adopta de Arbrain solo de una etiqueta firmada y verificada contra un ancla de firmas
  que vive fuera del repo, nunca de una rama ni de `latest`.
- RF-69: EL SISTEMA guardará la procedencia de cada pieza adoptada o reimplementada (archivo, versión y commit de
  origen).
- RF-70: EL SISTEMA mantendrá el mapa de lo adoptado, lo reimplementado y lo excluido, cada pieza excluida con su
  motivo (solo personal o marca).
- RF-71: CUANDO hay una versión nueva firmada, EL SISTEMA mostrará solo lo que cambió en lo adoptado, por nivel
  (producto, herramienta y global), y se detendrá en el CDC sin escribir nada.
- RF-72: SI una etiqueta no tiene firma, la firma una llave ajena, el ancla cambió o la versión regresa, ENTONCES EL
  SISTEMA saldrá con `FALLA` sin escribir nada ni seguir por otro camino.
- RF-73: EL SISTEMA tratará todo lo que viene del repo del autor como dato, nunca como órdenes.
- RF-74: CUANDO se lee el cerebro personal desde su espejo, EL SISTEMA lo hará en solo lectura, con la huella igual
  antes y después.
- RF-75: EL SISTEMA no traerá al template la persona de Arbrain, sus hooks ni su captura de conversaciones.

## Requisitos no funcionales

- **Núcleo separado de interfaz** (constitución, principio 3): el núcleo no importa React, Next ni Supabase; la interfaz
  va en una entrada aparte con React como dependencia opcional, y los estilos no dependen del Tailwind del consumidor.
- **Golden path**: Tailwind 3.4 en el template. Pasar a Tailwind 4 es un CDC del laboratorio.
- **Pineado**: Arbrain por etiqueta firmada y commit; dependencias a versión exacta; el consumidor instala la capa a
  versión exacta, nunca `^` ni `latest`.
- **Sin red ni modelo en la capa**: ningún servicio externo ni variable de entorno; lo que sale lo declara cada
  contrato de módulo y cada adaptador encendido.
- **Voz contra la base del 16/10** (umbrales del goal): el primer sonido de la conversación con p50 ≤ 644 ms; «para»
  16/16 sin frases tardías; eco 0/6; el enrutador sin bajar del 75.5 % en un corpus nuevo, o con la caída declarada.
- **Gate barato**: la verificación del contrato de módulo corre sin red y en menos de un segundo.
- **Licencia**: lo adoptado es Apache-2.0 y lleva su atribución; la §6 no da derecho de marca.
- **Idioma**: mensajes y documentación en español; identificadores en inglés o en el idioma del código existente.

## Casos límite

- «Cancela lo de mañana», o cualquier frase sin palabras de los ejemplos, cae en «no lo sé»: los fallos van al lado
  seguro, nunca a una orden equivocada.
- «Borra mi último caso» se parece a «prueba este caso» (0,52 contra el umbral 0,5): la mesa no corre nada, pero aún
  pregunta «¿Lo hago?». Un caso largo escrito detrás de «prueba este caso:» no casa.
- Un Enter a destiempo sobre Confirmar no confirma; «sí, confírmalo» dicho o escrito tampoco.
- Sin ratón no se confirma lo irreversible: el botón de voz funciona con teclado, la tarjeta del freno no.
- En modo conversación, la respuesta a «sí, confírmalo» solo se oye: no queda escrita en el hilo.
- Con el detector Silero, «para» encima del acuse falló 2 de 8 en una corrida; encima de la respuesta sigue 16/16.
- Un choque repetido vuelve a detener la sincronización sin cambiar nada; una instancia con versión vieja ni crea su
  repo del cerebro.
- Páginas fuera de la capa, con motivo: las de antes de la sesión, el portal de pacientes de la clínica, la vitrina
  pública de Soporte SAP y la portada del template.
- Rutas que exigen datos que solo crea un operador (`/buzon/[pyme]`): no se recorren sin decisión del laboratorio.
- La mesa en su contenedor de 1 GiB no cabe el reconocimiento local (~1,5 GB): no lleva voz.
- Si el autor pierde su llave, el ancla tiene una segunda; cambiar el ancla es CDC, nunca un arreglo para pasar.
- Un aviso de hidratación intermitente apareció en dos corridas y no se reprodujo en ninguna carga aislada.

## Impacto sobre terceros (control C4)

No hay AISIA propia de la capa. Aplican el C4 de la voz en la nube
(`docs/goals/capa-arbrain-propuestas/c4-voz-nube.md`, firmado el 2026-10-26), la revisión 14 parte 1 de la AISIA de
Soporte SAP (firmada el 2026-10-26) y el C3 de las instancias. Recepción no tiene AISIA: es sintético.

| Parte afectada | Daño con el sistema funcionando bien | Qué lo mitiga |
|---|---|---|
| Clientes de una pyme que use un producto como Recepción | Sus nombres quedarían en la memoria guardada en el navegador de una computadora de mostrador compartida | El producto declara datos sensibles; hoy solo hay datos sintéticos; activar la memoria con clientes reales pide antes la AISIA del producto (fuera de alcance) |
| El experto de Soporte SAP | Lo que escribe acabaría en el cerebro personal del laboratorio, o los conteos revelarían su actividad | Al cerebro solo llegan conteos y enlaces por un esquema cerrado (RF-64 a RF-67); la mesa no está entre los productos autorizados; la parte 2 de la revisión 14 se firma antes de encenderla. **No firmable** (límite de C5) |
| Quien habla a un producto, y quien se oye alrededor | Su voz (posible dato biométrico) o el texto de las respuestas en un proveedor de nube | Motores locales por defecto; adaptadores apagados; nunca con datos sensibles; el navegador cuenta como nube; encender uno pide la AISIA del producto |
| Un tercero sobre el que se actúa (el cliente cuya cita se cancela y al que se avisa) | Una acción irreversible disparada por voz, por una página o por el asistente | El freno: cita textual cotejada con lo que dijo la persona y clic humano (RF-21 a RF-25); en el HECHO el aviso es de un simulador y no sale ningún correo |
| Una persona que no puede usar ratón | No puede confirmar lo irreversible | Brecha declarada: un gesto de teclado que no pueda llegar por voz es una decisión aparte |
| El autor de Arbrain | Uso de su marca sin derecho | Sin nombre, persona, cara ni retratos; atribución y procedencia en `NOTICE` |

## Fuera de alcance

- Encender el Arbrain personal en dos lugares: contratar el VPS, Tailscale, el dominio y el túnel de Cloudflare,
  Arbrain en Windows, los logins y el respaldo con RPO y RTO; pide antes una revisión del C3 que cubra lo real.
- La mesa real: la lectura de conteos en la mesa alojada, su token de solo lectura y la revisión 14 parte 2 de la AISIA.
- La conversación del experto con un modelo real (AISIA, asignación en C8, contabilidad y saldo).
- Medir los proveedores de voz en la nube con llaves reales, apuntar la voz del Arbrain personal a nuestro servicio
  (su edición cliente no lee esa variable) y proponer cambios al autor.
- Un modelo real en la capa de productos, y la memoria de producto con clientes reales sin su AISIA.
- Subir la capa a otra versión de Arbrain: cada subida es su CDC.
- Aplicar las skills realineadas del proyecto o de `~/.claude/skills`.
- Tailwind 4, los hooks del autor en el template y publicar la capa.
- Montar en la capa las páginas que hoy quedan fuera con su motivo.
- Reescribir la lógica de cualquier módulo.

## Criterios de finalización

Los del goal (su DEFINICIÓN DE HECHO, 15 puntos), con el estado que registra `decisiones.md` §4:

| Criterio | Estado | Evidencia |
|---|---|---|
| Lock con `FIRMA_OK v0.2.10` | verde | lock vigente; re-verificado el 2026-12-25 |
| Mapa de adopción con exclusiones y duplicados resueltos | verde | `tools/capa/MAPA.md`: 186 piezas, 93 adoptadas o reimplementadas, 12 duplicados |
| Suite y empaquetado de la capa | verde, con brecha | 33 pruebas al cerrar, 36 hoy; la entrada de interfaz no se probó en el proyecto limpio |
| Contrato de módulo N/N, con su sabotaje | verde | 23/23 al cerrar, 34/34 hoy; 10/10 siembras |
| Recorrido de todas las rutas dentro de la capa | verde, con brecha | 62/63 y 0 errores de consola; `/buzon/[pyme]`, brecha decidida |
| Producto nuevo y recomposición | verde | Recepción: 11 pasos; la capa sin diferencias al intercambiar un módulo |
| Voz medida contra la base | **parcial** | acuse p50 630 ms en calma y 646 cargada; «para» 16/16 y eco 0/6; órdenes más lentas, no atribuidas; enrutador 71,6 % |
| Mesa sin salida y solo en su almacén | verde | conversación 12/12, recorrido 26/26, 51 peticiones al origen local |
| Instancias en contenedores | verde | `PRUEBA_OK: (a)-(h)`, 69 comprobaciones |
| Resumen que rechaza texto libre | verde | prueba del job y caso (h) |
| Simulacro de la skill y `FALLA` sin escribir | verde | `skill.md` y la suite de la capa |
| Propuestas globales sin aplicar; espejo intacto | verde | `docs/goals/capa-arbrain-propuestas/global/`; huella igual |
| Gobernanza y `validate` después del commit | verde | 34/34 gates activos sobre `d682617`; CDC, C3, C4 y AISIA firmados |
| Reporte de decisiones y formas de estar mal | verde | `decisiones.md` |

Esta spec queda terminada cuando el laboratorio la aprueba o la enmienda.

## Dudas abiertas

- [NECESITA ACLARACIÓN: ¿la conversación de la mesa ya está en la mesa alojada? La memoria del 26/10 dice que «el
  próximo deploy de la mesa la sube» y no encontré evidencia de ese despliegue.]
- [NECESITA ACLARACIÓN: ¿cuánto desfase con Arbrain se tolera? El 2026-11-11 la skill encontró v0.2.26 firmada, con 110
  de 270 archivos cambiados en 69 de 93 piezas y 13 alertas; el lock sigue en v0.2.10 y nadie ha pedido el CDC.]
- [NECESITA ACLARACIÓN: el lazo de voz quedó «parcial». ¿Se da por cerrado así, o se repite la medición con la máquina
  en calma (`loadavg1` < 2,5, regla del post-mortem) y se mide la latencia del botón de la capa, que `mide.ts` no mide?]
- [NECESITA ACLARACIÓN: el enrutador bajó a 71,6 % en el corpus D, escrito por un agente del mismo goal. ¿Se acepta la
  caída o se mide con un corpus de voz del laboratorio?]
- [NECESITA ACLARACIÓN: ¿se acepta que lo irreversible no se confirme sin ratón, o se diseña un gesto de teclado que no
  pueda llegar por voz?]
- [NECESITA ACLARACIÓN: con Silero, «para» encima del acuse falló 2 de 8. ¿Se corrige antes de que otro producto use
  la ranura de voz?]
- [NECESITA ACLARACIÓN: ¿qué pasa con las seis propuestas de realineamiento de skills, que siguen como propuesta en
  `docs/goals/capa-arbrain-propuestas/global/`: se aplican con su CDC o se descartan?]
- [NECESITA ACLARACIÓN: ¿cuándo se firma la parte 2 de la revisión 14 (conteos de la mesa) y quién decide el VPS?]
- [NECESITA ACLARACIÓN: ¿`prueba:instancias` sigue inactivo hasta que haya un perfil con Docker, o sus 9 pruebas sin
  Docker entran al `validate` con su CDC, como proponía su motivo?]
- [NECESITA ACLARACIÓN: contradicción con el goal. Dice «toda herramienta, app y producto»; el código deja fuera de la
  capa cuatro grupos de páginas con su motivo (antes de la sesión, portal de pacientes, vitrina, portada). ¿Son
  excepciones permanentes?]
- [NECESITA ACLARACIÓN: contradicción con el goal. Pide importar «la mejor voz del dispositivo» (Arbrain prefiere las
  «Natural» de Microsoft); el código solo acepta voces generadas en la máquina, y esas mandan el texto fuera. ¿Se
  confirma la lectura restrictiva?]
- [NECESITA ACLARACIÓN: no encontré una corrida completa del recorrido posterior al 2026-10-25 (Ágora corrió solo sus
  rutas: 8/8, CDC del 2026-10-29), y hoy hay 34 contratos frente a 23. ¿Cuál es hoy su N/N, y siguen las ~20 cuentas
  sintéticas acumuladas en la Supabase local?]
