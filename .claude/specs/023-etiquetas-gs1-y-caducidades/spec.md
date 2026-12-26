# Spec 023 — Etiquetas GS1-128 y control de caducidades: de la etiqueta de la caja al expediente del lote

> **Estado: retroactiva, pendiente de aprobación del laboratorio** (redactada el 2026-12-25).
> Registra el QUÉ de cuatro goals construidos sin spec propia, cada uno encima del anterior:
> `docs/goals/etiquetas-gs1-caducidades.md` (2026-09-25), `docs/goals/expediente-lote-cadena-hash.md` (2026-09-26),
> `docs/goals/foto-articulo-y-caducidad-leida.md` y `docs/goals/escaneo-por-zona-y-rondas.md` (los dos del 2026-09-27).
> Registra también lo que se añadió después sin goal: los GTIN anteriores y la foto del inventario en la recepción
> (decisiones del laboratorio del 2026-09-28), el control de rollos y el laboratorio de la herramienta.
> **Lo construido**: la herramienta `tools/etiquetas-gs1/` (`@tu-scope/etiquetas-gs1` 0.2.0) y la app en `/etiquetas/*`
> y `/laboratorio-etiquetas`, en `main` por los PR #154 (2026-09-27), #175 y #177 (2026-09-28) y #178 (2026-09-29).
> **Evidencia**: el diseño `docs/SDD-etiquetas-gs1.md` (§1 a §14); las pruebas, corridas para esta spec el 2026-12-25
> (144 del núcleo, 20 de la app y 4 del laboratorio, todas en verde); las 46 capturas con su `informe.json` en
> `.datos/capturas/` de la copia principal (fuera de git, 2026-09-28); y `git log -- tools/etiquetas-gs1` (20 commits).
> No hay reporte ni post-mortem de estos goals en `docs/goals/`. Todo con datos ficticios (prefijo 952).

## Contexto y objetivo

En un CEDIS y sus sucursales la caducidad de cada caja vive en la etiqueta del proveedor, cuando la trae, y en la
memoria de quien acomoda. Lo que nadie filtra se surte vencido, el piso no sabe qué retirar ni qué lote bajar primero,
la mercancía sin GS1-128 obliga a teclear fechas, y cuando algo se pierde nadie reconstruye qué pasó con un lote.

El objetivo: cada caja y cada tarima con un código que cualquier lector entienda, con fecha y lote dentro; cualquiera
con un celular sabe en un segundo qué tiene en la mano y cuánto le queda; el día se opera escaneando, sin menús; y cada
lote tiene un expediente que nadie reescribe sin que se note. Horizonte de los goals: un CEDIS con tres sucursales carga
su catálogo, calibra su Zebra, imprime y lee el mismo día, y ante una auditoría entrega el expediente de cualquier lote
con su prueba criptográfica.

**Decisiones del laboratorio que traen los goals**, conservadas tal cual:

1. **Asignación mixta de GTIN** (2026-09-25): el del fabricante se conserva; la marca propia se numera con el prefijo
   de GS1 México, que es un parámetro; lo demás recibe un código interno de circulación restringida.
2. La librería que genera el código y la que lee con cámara **las eligió el laboratorio**, pineadas (el plan las nombra).
3. **La caducidad leída es una PROPUESTA** (2026-09-27): cuenta para semáforo, FEFO y cadena solo cuando quien registra
   la confirma o la corrige; si la deja pendiente, el lote se queda en recibo y no se surte.
4. **Cuenta el ALMACENISTA a ciegas; el SUPERVISOR abre, concilia y autoriza. Nadie autoriza lo que contó**
   (2026-09-27). El almacenista nunca ve cantidades del sistema.
5. **El catálogo recuerda los GTIN anteriores** y **la recepción guarda la foto del inventario** (ambas 2026-09-28).

El goal del expediente añade **decisiones por defecto tomadas al compilar**, que el laboratorio puede cambiar: ventas
ficticias detrás de un adaptador, raíces diarias en un central local y la regla de 2/3 cuando se conoce la vida útil.

## Usuarios / actores

- **Recibo**: escanea lo que llega, recibe directo o con foto, confirma lo leído y vincula códigos.
- **Almacenista**: opera almacén, piso y merma escaneando, sigue la ronda y cuenta a ciegas.
- **Supervisor** (dispositivo de operación): ve el día, abre y concilia conteos, autoriza, da de alta catálogo e
  impresoras. El **dispositivo de conteo** solo cuenta.
- **Calidad o auditoría**: lee el expediente de un lote, sus anclas y la integridad de cada sitio.
- **Consumidor de la sucursal** y **proveedor**: no usan el sistema y no firmaron nada; reciben sus efectos.

## Historias de usuario

- H1: Como **recibo**, quiero escanear el código de cualquier caja y, si no trae la fecha, fotografiarla y solo confirmar.
- H2: Como **supervisor**, quiero que la etiqueta se revise antes de imprimir y diga en lenguaje llano qué falla.
- H3: Como **almacenista**, quiero escanear la zona y que cada escaneo haga lo que toca ahí, sin menús.
- H4: Como **almacenista**, quiero que la ronda diga qué retirar y qué bajar primero, y que se cierre al escanear.
- H5: Como **supervisor**, quiero contar pocas ubicaciones al día sin que quien cuenta vea lo esperado.
- H6: Como **auditor**, quiero demostrar, sin confiar en la sucursal, que nadie reescribió una caducidad ni una merma.
- H7: Como **supervisor**, quiero saber con semanas de anticipación qué lote en verde no se venderá a tiempo.
- H8: Como **consumidor**, quiero que lo que está en el anaquel no esté vencido.

## Requisitos funcionales (criterios de aceptación en EARS)

### Núcleo GS1 y revisión antes de imprimir

- RF-1: EL SISTEMA reconocerá todas las AIs del diccionario de sintaxis de GS1, con su longitud, su juego de caracteres
  y su necesidad de separador.
- RF-2: SI una AI lleva una comprobación que el sistema no implementa (ISO 3166 o 4217, IBAN, cupones), ENTONCES EL
  SISTEMA la informará como «no verificado» y nunca como «válido».
- RF-3: CUANDO reciba una lectura con `]C1`, con el separador GS real o sustituido, o con paréntesis, EL SISTEMA la
  reducirá a la misma cadena de elementos.
- RF-4: EL SISTEMA contará los caracteres de datos como la norma (AIs, datos y cada FNC1 separador) y rechazará más de 48.
- RF-5: SI la etiqueta combina AIs que la norma prohíbe juntas, incluida (01) con (37), ENTONCES EL SISTEMA la rechazará
  evaluando la etiqueta entera.
- RF-6: CUANDO una fecha (17) traiga el día 00, EL SISTEMA la leerá como el último día de ese mes.
- RF-7: EL SISTEMA armará la caja como (01)(17)(10) y la tarima en dos códigos, (02)(37)(17)(10) y el SSCC (00) aparte.
- RF-8: SI un lote lleva un carácter fuera de CSET 82 o no va al final, ENTONCES EL SISTEMA lo marcará con el arreglo.
- RF-9: SI el dígito verificador de un GTIN o de un SSCC no cuadra, ENTONCES EL SISTEMA ofrecerá corregirlo en un clic.
- RF-10: EL SISTEMA generará de la misma cadena un SVG y un ZPL que, decodificados, devuelven esa misma cadena.
- RF-11: CUANDO se prepare una impresión, EL SISTEMA revisará validez, dígito, días de vida, lote, 48 caracteres, cabida
  con su zona en blanco y grosor de barra, cada punto explicado en lenguaje llano.
- RF-12: SI la revisión encuentra un error (dígito, combinación, más de 48, lote prohibido, no cabe o grosor bajo el
  mínimo), ENTONCES EL SISTEMA bloqueará la impresión.
- RF-13: EL SISTEMA dará el grosor de barra en milímetros contra lo que pide GS1 para el lector del perfil: escáner
  logístico automático o pistola.

### Lectura y semáforo

- RF-14: CUANDO lea un código con la cámara del celular o con una pistola, EL SISTEMA dirá producto, lote, días de vida
  restante con su semáforo y sitio.
- RF-15: EL SISTEMA leerá EAN-13, UPC-A, EAN-8, ITF-14, GS1-128, GS1 DataMatrix y GS1 Digital Link sin comprimir, con y
  sin identificador de simbología, normalizados a GTIN-14.
- RF-16: CUANDO identifique un GTIN, EL SISTEMA dirá si leyó la pieza o la caja y lo buscará en el catálogo por nivel.
- RF-17: SI lo leído no es un código GS1 de producto (un QR de publicidad, un Code 128 sin GS1), ENTONCES EL SISTEMA lo
  rechazará con su motivo en vez de adivinar un producto.
- RF-18: EL SISTEMA calculará por categoría un semáforo de cinco estados, cada uno con su acción: verde, se surte;
  amarillo, prioridad y transferencia sugerida; naranja, promoción y exhibición; rojo, bloqueo de venta; vencido, merma.
- RF-19: MIENTRAS nadie haya editado los umbrales de una categoría, EL SISTEMA los presentará como valores de ejemplo.
- RF-20: MIENTRAS un lote esté en rojo, EL SISTEMA exigirá quién lo autoriza para liquidarlo o donarlo.
- RF-21: CUANDO un artículo cambie de GTIN, EL SISTEMA seguirá identificando como suyas las cajas con el código anterior.
- RF-22: SI una importación o un vínculo da a otro artículo un código anterior, ENTONCES EL SISTEMA lo detendrá como
  conflicto para decisión humana.

### Impresión

- RF-23: EL SISTEMA mandará el ZPL a la Zebra por Zebra Browser Print o por un agente local del sitio al puerto 9100.
- RF-24: CUANDO el agente reciba un trabajo, EL SISTEMA exigirá una credencial de un solo uso atada a impresora, sitio,
  huella del ZPL y copias, con vida de 10 minutos como máximo.
- RF-25: SI un trabajo llega sin credencial, con una falsa, ajena, vencida o reusada, o con el ZPL cambiado, ENTONCES EL
  SISTEMA lo rechazará sin imprimir.
- RF-26: EL SISTEMA mandará solo a impresoras de la lista del sitio y solo comandos ZPL de una lista permitida.
- RF-27: MIENTRAS la impresora esté caída o sin papel, EL SISTEMA conservará el trabajo en cola y reintentará.
- RF-28: EL SISTEMA guardará un perfil por impresora y sitio (dpi, tamaño real, desplazamientos, oscuridad, velocidad y
  lector) e imprimirá una etiqueta de calibración con los desplazamientos rotulados.
- RF-29: DONDE el visor externo Labelary se haya activado a propósito, EL SISTEMA avisará en cada uso que el ZPL sale
  del perímetro.

### Catálogo y asignación de GTIN

- RF-30: EL SISTEMA aceptará la plantilla de catálogo en Excel o en CSV y dará el mismo plan para las mismas filas.
- RF-31: CUANDO se suba el catálogo, EL SISTEMA validará los códigos que trae y marcará los inválidos.
- RF-32: EL SISTEMA asignará con la regla mixta: conserva el GTIN del fabricante, numera la marca propia con el prefijo
  de la casa sin reutilizar nunca un número, y da a lo demás un código interno marcado de circulación restringida.
- RF-33: SI la caja de un fabricante no trae su GTIN de caja, ENTONCES EL SISTEMA le dará un código interno con una nota
  para pedírselo, sin derivar nada del prefijo ajeno.
- RF-34: SI un GTIN aparece en dos artículos, una marca propia trae un prefijo ajeno o cambia el GTIN de un fabricante,
  ENTONCES EL SISTEMA detendrá esa fila como conflicto para decisión humana.
- RF-35: CUANDO se resuba un catálogo, EL SISTEMA mostrará el diff (nuevos, cambiados, sin cambio y conflictos) sin
  duplicar ninguna asignación.
- RF-36: EL SISTEMA registrará quién asignó cada código y cuándo.
- RF-37: EL SISTEMA exportará el catálogo con sus fotos, dónde viene su caducidad, su formato y sus GTIN anteriores.

### Zonas, tablero y FEFO

- RF-38: EL SISTEMA leerá la zona de una etiqueta GS1-128 con el GLN del sitio (414) y la zona o el rack (254).
- RF-39: EL SISTEMA dará por sitio lo que vence esta semana y este mes, lo vencido y el orden FEFO sugerido.
- RF-40: EL SISTEMA dejará fuera del FEFO y de piso lo vencido y lo que está en días de retiro.
- RF-41: CUANDO se resurta piso y otro lote del mismo artículo venza antes, EL SISTEMA avisará cuál bajar primero.

### Expediente del lote: cadena, anclaje y agente de riesgo

- RF-42: EL SISTEMA llevará por sitio un registro solo-agregar de eventos con secuencia y enlace al anterior, y el
  expediente de un lote será una vista de esa cadena.
- RF-43: EL SISTEMA calculará la huella de cada evento sobre el registro completo canonicalizado, operador y fecha
  incluidos, de modo que reordenar los campos no la cambie.
- RF-44: SI se altera cualquier campo de un evento registrado, ENTONCES EL SISTEMA fallará la verificación en esa
  secuencia exacta.
- RF-45: CUANDO haya que corregir un evento, EL SISTEMA agregará una CORRECCION que lo referencia por su huella.
- RF-46: SI el estado guardado no coincide con su reconstrucción desde la cadena, ENTONCES EL SISTEMA lo declarará
  manipulación con su sitio, lote, zona y cajas.
- RF-47: CUANDO se pida el ancla de un periodo, EL SISTEMA firmará con la llave del sitio la raíz de Merkle de sus
  eventos y la entregará al central.
- RF-48: CUANDO el central reciba un ancla, EL SISTEMA la aceptará solo si la raíz recalculada coincide, la firma es de la
  llave registrada del sitio y continúa el ancla anterior.
- RF-49: SI alguien recalcula entera la cadena de un sitio, ENTONCES EL SISTEMA la delatará contra el ancla.
- RF-50: SI se borra el último evento antes de anclar, ENTONCES EL SISTEMA lo detectará por el testigo de cabeza.
- RF-51: EL SISTEMA dará la prueba de inclusión de un evento en la raíz de su día sin revelar los demás.
- RF-52: CUANDO se transfiera un lote, EL SISTEMA enlazará por huella la salida en origen con la entrada en destino.
- RF-53: EL SISTEMA guardará en la cadena solo un seudónimo aleatorio del operador, con su mapeo aparte y borrable.
- RF-54: CUANDO se reciba un lote, EL SISTEMA exigirá la fracción de vida útil de su categoría (2/3 por defecto) o, sin
  vida útil en el catálogo, el mínimo absoluto de la categoría.
- RF-55: SI un lote no llega a la vida mínima, ENTONCES EL SISTEMA lo registrará RECHAZADO con una devolución que lleva
  los datos leídos, la regla aplicada y la huella del evento.
- RF-56: CUANDO corra el agente de riesgo, EL SISTEMA comparará por lote y sitio los días de inventario con los días
  vendibles hasta el rojo.
- RF-57: SI un lote en verde no se venderá a tiempo, ENTONCES EL SISTEMA recomendará transferir, promover o exhibir.
- RF-58: EL SISTEMA registrará en la cadena cada recomendación y si una persona la ejecutó o la descartó.
- RF-59: SI no hay dato de venta de un artículo, ENTONCES EL SISTEMA no lo evaluará, en vez de tratarlo como cero.
- RF-60: SI la cadena, la reconstrucción, las anclas o los testigos no verifican, ENTONCES EL SISTEMA no actuará sobre
  ese sitio y dará el motivo para abrir un incidente.
- RF-61: DONDE las ventas vengan del ERP, EL SISTEMA las leerá solo en lectura y no sugerirá transferencias.

### Inventario físico

- RF-62: SI la integridad completa del sitio no verifica, ENTONCES EL SISTEMA no abrirá el conteo.
- RF-63: CUANDO se abra un conteo, EL SISTEMA fijará un punto de corte, de modo que lo movido después no sea faltante.
- RF-64: MIENTRAS se cuenta, EL SISTEMA no devolverá lo esperado, ni en el reconteo lo contado en la primera ronda.
- RF-65: SI quien recuenta o quien autoriza es quien contó, ENTONCES EL SISTEMA lo rechazará.
- RF-66: CUANDO se aplique un conteo, EL SISTEMA agregará un CONTEO por lote con la huella del acta y la diferencia.
- RF-67: SI un faltante se repite en la misma ubicación en dos conteos, ENTONCES EL SISTEMA abrirá un incidente.

### Foto del artículo y caducidad leída de una foto

- RF-68: EL SISTEMA aceptará la foto del artículo desde la cámara o desde un archivo, en el catálogo y en la ficha.
- RF-69: CUANDO guarde una foto, EL SISTEMA la orientará, le quitará EXIF y GPS y la guardará por su huella, sin duplicar.
- RF-70: SI el archivo no es una imagen por sus bytes, o es un SVG, ENTONCES EL SISTEMA lo rechazará.
- RF-71: CUANDO se cambie la foto de un artículo, EL SISTEMA registrará quién y cuándo y conservará la anterior.
- RF-72: EL SISTEMA mostrará la foto del artículo dondequiera que se identifica el producto, del lector al expediente.
- RF-73: EL SISTEMA guardará por artículo dónde viene impresa la caducidad y lo mostrará antes de fotografiarla.
- RF-74: DONDE se carguen fotos en masa, EL SISTEMA las asociará por nombre de archivo y nunca descargará una URL.
- RF-75: CUANDO un código traiga (17) y (10), EL SISTEMA recibirá sin pedir foto.
- RF-76: SI llega un GTIN desconocido, ENTONCES EL SISTEMA ofrecerá vincularlo a un artículo viendo sus fotos, con traza
  y sin asignarlo solo.
- RF-77: CUANDO se fotografíe la caducidad, EL SISTEMA leerá la zona encuadrada y propondrá fecha y lote, con la zona
  marcada y el texto leído tal cual.
- RF-78: EL SISTEMA dirá la fecha propuesta sin ambigüedad posible, con el día de la semana y los días que le quedan.
- RF-79: SI dos tomas no dicen lo mismo carácter por carácter, ENTONCES EL SISTEMA enseñará las dos y no propondrá
  ninguna.
- RF-80: SI no hay una fecha con rótulo en lo leído, ENTONCES EL SISTEMA dirá «no encontré una fecha» y no propondrá
  ninguna, aunque el motor devuelva cifras.
- RF-81: SI el texto remite a otra cara del envase, ENTONCES EL SISTEMA dirá que la fecha no está en esa cara.
- RF-82: SI una fecha admite dos lecturas (DD/MM o MM/DD, DDMMAA o AAMMDD), ENTONCES EL SISTEMA dejará elegir a la persona.
- RF-83: CUANDO una persona elija una lectura, EL SISTEMA fijará ese formato para el artículo en la siguiente propuesta.
- RF-84: SI solo se lee la fabricación, ENTONCES EL SISTEMA propondrá fabricación más vida útil marcada como derivada.
- RF-85: SI la fecha leída es imposible en el calendario, ENTONCES EL SISTEMA la rechazará y sugerirá la variante única
  que sale de leer un 8, 9 o 6 como 0.
- RF-86: EL SISTEMA distinguirá «consumo preferente» de «caducidad» y dirá cuál leyó.
- RF-87: EL SISTEMA aplicará la regla de recepción sobre la fecha confirmada, no sobre la propuesta.
- RF-88: MIENTRAS una caducidad leída no esté confirmada, EL SISTEMA no la contará para semáforo, FEFO ni existencias.
- RF-89: MIENTRAS un lote esté pendiente de confirmar, EL SISTEMA rechazará moverlo, venderlo, transferirlo o surtirlo.
- RF-90: EL SISTEMA solo aceptará la confirmación de quien registró la recepción.
- RF-91: CUANDO se lea una foto de caducidad, EL SISTEMA registrará la propuesta en la cadena antes de que nadie decida.
- RF-92: CUANDO se confirme, EL SISTEMA registrará la huella de la foto, lo leído, lo propuesto, lo confirmado, si se
  corrigió, el motor con su versión y el seudónimo de quien confirmó.
- RF-93: EL SISTEMA decidirá en el servidor si la confirmación corrigió la propuesta guardada en la cadena.
- RF-94: CUANDO se corrija una caducidad confirmada, EL SISTEMA agregará una CORRECCION con foto nueva y motivo.
- RF-95: EL SISTEMA enseñará cuántas lecturas se confirmaron tal cual y cuántas se corrigieron, por motor y formato.
- RF-96: SI el motor local no está o «Fecha por foto» no está aprobada, ENTONCES EL SISTEMA recibirá con la fecha
  tecleada y la foto como evidencia.

### Escanear por zona, rondas y conteo cíclico

- RF-97: CUANDO se escanee o se toque una zona, EL SISTEMA la recordará en ese equipo hasta otra zona o 30 minutos
  sin escanear.
- RF-98: CUANDO se escanee un código dentro de una zona, EL SISTEMA hará la acción de esa zona para el rol del equipo.
- RF-99: EL SISTEMA decidirá el rol en el servidor por el código del dispositivo: operación, recibo, almacenista o conteo.
- RF-100: SI un rol pide una acción o una zona que no es suya, ENTONCES EL SISTEMA la rechazará aunque la pantalla la
  mande.
- RF-101: EL SISTEMA no entregará al almacenista ni al dispositivo de conteo ninguna cantidad del sistema.
- RF-102: CUANDO se escanee en recibo un código del proveedor sin (17)(10), EL SISTEMA abrirá ahí la recepción con foto.
- RF-103: CUANDO se escanee en almacén una caja ubicada, EL SISTEMA dará lote, semáforo y rack, y «baja primero ése» si
  otro lote del artículo vence antes.
- RF-104: CUANDO se escanee en piso una caja en rojo o vencida, EL SISTEMA retirará todas sus cajas de piso.
- RF-105: CUANDO se escanee una caja en merma, EL SISTEMA registrará la baja con su motivo.
- RF-106: CUANDO se pida deshacer, EL SISTEMA agregará una CORRECCION solo sobre el propio movimiento y dentro de 15
  minutos.
- RF-107: CUANDO responda a un escaneo, EL SISTEMA dará el resultado con color a pantalla completa, vibración y tono.
- RF-108: CUANDO se fotografíe la fecha de una pieza suelta de piso, EL SISTEMA propondrá su lote entre los del sitio.
- RF-109: SI la pieza no cuadra con ningún lote conocido, ENTONCES EL SISTEMA registrará un HALLAZGO sin mover inventario.
- RF-110: CUANDO empiece el día, EL SISTEMA generará desde el estado la ronda de cada sitio: retirar, resurtir FEFO,
  promover, confirmar pendientes, ubicar lo que sigue en recibo y contar.
- RF-111: EL SISTEMA ordenará la ronda por el recorrido (recibo, almacén, piso, merma) y la congelará al generarla.
- RF-112: EL SISTEMA cerrará una tarea solo con el escaneo que la prueba, como evento de la cadena.
- RF-113: SI una tarea ya no aplica, ENTONCES EL SISTEMA la cerrará sola con su motivo.
- RF-114: SI una tarea se atrasa, ENTONCES EL SISTEMA la escalará al supervisor como aviso alto.
- RF-115: EL SISTEMA elegirá cada día pocas ubicaciones de conteo (3 por defecto) por riesgo, con su razón escrita.
- RF-116: EL SISTEMA dará al supervisor en una pantalla el avance de las rondas, los pendientes con su antigüedad, lo que
  entró hoy a rojo, los conteos por conciliar, los hallazgos y las recomendaciones sin decidir.
- RF-117: MIENTRAS no haya señal, EL SISTEMA guardará cada escaneo en el equipo y dirá cuántos faltan por subir.
- RF-118: CUANDO vuelva la señal, EL SISTEMA subirá los escaneos en orden sin aplicar dos veces el mismo.

### Foto del inventario, rollos y laboratorio

- RF-119: CUANDO se registre una recepción, EL SISTEMA guardará en el evento las cajas del lote y del artículo en el
  sitio antes y después, sin la merma.
- RF-120: SI la foto del inventario no cuadra con la reconstrucción desde la cadena, ENTONCES EL SISTEMA lo delatará.
- RF-121: CUANDO se imprima, EL SISTEMA anotará las etiquetas contra la impresora y el rollo que tiene puesto.
- RF-122: SI lo impreso no tiene precio de rollo, ENTONCES EL SISTEMA dirá «Incompleto: falta precio», nunca cero.
- RF-123: CUANDO el gasto pase del 80 % del presupuesto o la proyección lo supere, EL SISTEMA avisará sin bloquear.
- RF-124: EL SISTEMA dará los casos de cada herramienta con estado pasa, falla o no medido, y el no medido dirá por qué.
- RF-125: SI una herramienta no está aprobada por su laboratorio, ENTONCES EL SISTEMA apagará en la app la pantalla que
  depende de ella.
- RF-126: SI la máquina no tiene el motor local y el corpus real, ENTONCES EL SISTEMA no aprobará «Fecha por foto».
- RF-127: SI cambia el SVG o el ZPL de una etiqueta de referencia, ENTONCES EL SISTEMA dejará la suite en rojo hasta
  aprobarlo a propósito.

## Requisitos no funcionales

- **Norma**: GS1 General Specifications Release 26.0, GS1 Barcode Syntax Dictionary, GS1 Digital Link 1.4,
  NOM-051-SCFI/SSA1-2010, RFC 8785 (canonicalización) y RFC 6962 (árbol de Merkle y pruebas de inclusión).
- **Solo datos ficticios** en el repo (prefijo 952); nunca un GTIN con prefijo ajeno. Las fotos reales del laboratorio
  no entran a git ni salen de la máquina.
- **La base compartida no se toca**: persistencia propia; la integración al ERP es una propuesta sin aplicar.
- **Nada sale del perímetro por defecto** (C4): vista previa y lectura locales, Labelary apagado de fábrica, ningún
  motor externo y ningún aviso fuera de la app.
- **Secretos**: las llaves de sitio nunca se imprimen; se ve presente o ausente, su largo y la huella de la pública.
- **Versiones exactas** de toda dependencia y del motor de lectura; cambiar el motor medido es un CDC.
- **Lectura de fechas en CPU, sin GPU**: 1 a 6 s por foto; la cascada de la app, mediana de 1674 ms en recortes reales
  y 5691 ms en el sintético con dos tomas (SDD §11, 2026-09-27).
- **Determinismo**: semáforo, ronda, conteo cíclico y agente de riesgo sin modelo de lenguaje (no pasan por C8).
- **Plataformas**: escritorio y celular (390×844); la cámara exige https o localhost.
- **Agilidad medida** en celular (SDD §12): retirar un lote rojo, de 3 toques y 2 pantallas a 0 y 1; contar, de 27
  toques y 25 escaneos a 15 y 14.
- **El «hoy»** lo pone el servidor en `America/Mexico_City`, configurable. **Idioma**: español.

## Casos límite

- Día 00 y siglo fuera de la ventana −49/+50; un símbolo de 48 caracteres y uno de 49.
- Tarima con sus cinco AIs en un código: 56 caracteres, no cabe (captura 07).
- Los avisos (grosor reducido, prefijo 952, día 00) se enseñan y no bloquean; un lote con `(`, `)` o `>` bloquea el ZPL.
- Excel que se come los ceros o pone el GTIN en notación científica: se normaliza o se marca inválido.
- Pistola con teclado en español; UPC-E sin expandir («el dígito no cuadra»); DataBar solo por pistola; Digital Link
  comprimido, que no se lee y se dice.
- «CAD 241123» sin separador, la O del mes impresa como cero, «03/04/26» de un importado, la fecha en el cuello de
  una botella, una foto sin fecha donde el motor devuelve cifras, y una fecha más lejana que la vida útil (se avisa).
- Borrar un evento y rehacer el estado a mano antes del testigo: indetectable en local esos segundos; lo reducen el
  testigo inmediato, los enlaces de transferencia y el ancla por hora.
- Reiniciar el agente dentro de la vida de una credencial (120 s por defecto) dejaría reimprimir esa misma etiqueta.
- Robo de la llave de un sitio: firma anclas nuevas, pero no reescribe las ya aceptadas.
- Un escaneo encolado que ya no aplica al subir: el servidor lo decide contra el estado de ese momento y lo dice.
- Un lote que entra a rojo después de generar la ronda: no entra en la de hoy; lo avisa el día del supervisor.
- Escanear el lote correcto sin moverlo: lo destapa el conteo cíclico.
- El etiquetado manual de un artículo con una revisión de foto abierta no se bloquea: se podría registrar dos veces.

## Impacto sobre terceros (control C4)

No hay AISIA propia en `.claude/gobernanza/` (búsqueda del 2026-12-25). El análisis de daño es la §6 de
`src/features/etiquetas/BUSINESS_LOGIC.md`, firmada por el laboratorio **como hipótesis** el 2026-10-13, que se
vuelve a firmar con la primera cadena real. De ahí sale esta tabla:

| Parte afectada | Daño con el sistema funcionando bien | Qué lo mitiga |
|---|---|---|
| Consumidor de la sucursal (no firmó) | Una fecha mal leída y confirmada, o un umbral mal puesto, deja a la venta algo vencido o en retiro | Lectura como propuesta (RF-88); lo pendiente no se surte (RF-89); vencido y retiro fuera de piso (RF-40); rojo sin venta normal (RF-18); umbrales de ejemplo (RF-19). **Infirmable** (límite de C5): no se relaja con firma |
| Personal de recibo, almacén y conteo | Sus actos quedan en una cadena inmutable; un faltante repetido puede señalar a alguien por un error del sistema, con identidad débil | Seudónimo y mapeo borrable (RF-53); reconteo por otro y autoriza quien no contó (RF-65); el patrón abre un incidente, nunca una sanción (decisión del laboratorio, 2026-09-30) |
| Proveedor | Rechazo de lo que llega con menos vida que un umbral aún de ejemplo | Devolución con lo leído, la regla y la huella (RF-55); fracción configurable |
| Persona captada en una foto | Dato personal cuya huella queda en lo inmutable | Guía de encuadre y lectura del recorte; sin EXIF ni GPS (RF-69); la foto se puede quitar del almacén sin romper la cadena |
| La cadena comercial (firma propia) | Promociones con porcentajes de ejemplo; datos del negocio fuera si se activa Labelary | El agente recomienda y una persona decide (RF-57, RF-58); Labelary apagado y con aviso por uso (RF-29) |

## Fuera de alcance

- Hardware real: Zebras de 203 y 300 dpi, Browser Print instalado, pistolas en español y verificador de calidad del
  símbolo (ISO/IEC 15416). Todo se probó con simuladores (SDD §7).
- Separar el central de los sitios (firma en el agente de cada sitio y envío por red): hoy un solo servidor hace de
  todos (SDD §10).
- Aplicar la propuesta al ERP, leer ventas de producción o aplicar diferencias de conteo a su contabilidad: gate humano.
- Avisos fuera de la app (web push), por pasar por servidores ajenos (C4).
- Cola de fotos que sobreviva a recargar la página y Service Worker: solo se encolan escaneos, con la página abierta.
- Motores de lectura externos y Digital Link comprimido.
- Identidad fuerte (hoy, código del dispositivo más nombre declarado: SDD §5, riesgo 18) y usar la traza para sancionar.
- Control pieza por pieza en piso (SDD §9) y poda automática de fotos (borrar es irreversible).
- Empaquetar o publicar la herramienta, conectar impresoras reales y un gate propio para su laboratorio (CDC).

## Criterios de finalización

- El laboratorio aprueba esta spec, con sus dudas respondidas o aceptadas como abiertas.
- `npm run prueba:etiquetas` en verde dentro de `npm run validate`: 168 pruebas el 2026-12-25 (144 + 20 + 4).
- `npm run capturas:etiquetas` regenera los 46 flujos de escritorio y celular (última corrida vista: 2026-09-28).
- El laboratorio de la herramienta da 68 de 68 casos en «pasa» con motor y corpus (informe del 2026-09-28).
- La propuesta para el ERP pasa su prueba efímera, corrida a mano (su gate está inactivo: necesita Docker).
- Cada RF queda trazado a su prueba o a su captura en `tareas.md`.

## Dudas abiertas

- [NECESITA ACLARACIÓN: el goal pide el código interno en 02/20-29; el código usa 04 por defecto porque la norma
  reserva esos rangos a lo regional, y el SDD (§4, decisión 5) lo deja al laboratorio. ¿04 o 02/20-29?]
- [NECESITA ACLARACIÓN: el goal escribe la tarima como (00)(02)(37)(17)(10); se construyó en dos códigos porque en uno
  suma 56 caracteres. ¿Lo ratifica el laboratorio?]
- [NECESITA ACLARACIÓN: el primer goal pide cuatro estados de semáforo y el SDD §1 aún dice cuatro; el goal del
  expediente y el código tienen cinco. ¿Se da por superado y se corrige el SDD?]
- [NECESITA ACLARACIÓN: el control de rollos no sale de ningún goal, solo del commit `49f15356`. ¿Lo pidió el
  laboratorio?]
- [NECESITA ACLARACIÓN: el commit `7691dac0` llama al laboratorio de la herramienta «punto 1 de la revisión para pasar
  la herramienta al laboratorio»; no encontré esa revisión. ¿Cuál es su fuente?]
- [NECESITA ACLARACIÓN: el goal del expediente pide que cada sitio firme y envíe su ancla a un central que la sucursal
  no escribe; hoy firma todo un servidor. ¿Se separa antes de la primera instalación?]
- [NECESITA ACLARACIÓN: Labelary no se ejercitó contra el servicio real (SDD §4, decisión 9). ¿Se prueba o se retira?]
- [NECESITA ACLARACIÓN: los nonces del agente viven en memoria. ¿Se persisten para cerrar la reimpresión tras reiniciar?]
- [NECESITA ACLARACIÓN: ¿se bloquea el etiquetado manual de un artículo con una revisión de foto abierta?]
- [NECESITA ACLARACIÓN: la validación (a) a (v) de la propuesta ERP solo consta en el SDD y los commits; no la corrí.
  ¿Se corre en verde antes de aprobar?]
- [NECESITA ACLARACIÓN: ¿quién de calidad fija los umbrales del semáforo, la vida mínima y los porcentajes de promoción?]
- [NECESITA ACLARACIÓN: ¿cuáles son los plazos de retención de la cadena y del respaldo de seudónimos?
  (`BUSINESS_LOGIC.md` §4: pendientes)]
- [NECESITA ACLARACIÓN: el corpus real son 7 miniaturas (2 por confirmar) y GLM-OCR quedó sin medir. ¿Con qué fotos
  de andén se miden el motor y los umbrales, y cuándo?]
- [NECESITA ACLARACIÓN: el adaptador de ventas del ERP está probado en efímero y sin conectar (C4). ¿Se conecta?]
- [NECESITA ACLARACIÓN: no encontré evidencia de `npm run empaqueta etiquetas-gs1` en verde ni de publicar la 0.2.0.
  ¿Se empaqueta?]
- [NECESITA ACLARACIÓN: ¿basta la §6 de `BUSINESS_LOGIC.md`, firmada como hipótesis, o el daño al consumidor pide una
  AISIA propia?]
- [NECESITA ACLARACIÓN: ¿qué cadena lo usa primero, y con qué KPI? (`BUSINESS_LOGIC.md` §3 y §5: pendiente)]
