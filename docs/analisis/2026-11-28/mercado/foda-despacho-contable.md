# FODA del buzón de CFDI para el despacho contable

> **2026-11-28** · La oferta: el buzón de CFDI recibidos (P-01 de la segunda corrida). El nicho: el despacho contable de 1
> a 10 personas que lleva varias pymes. **Fortalezas y debilidades** son del producto y salen del repo (commit analizado
> `dbbaf047` y la spec 015). **Oportunidades y amenazas** son del entorno y salen del estudio de mercado de esta carpeta.
> Las amenazas se separan en **fiscales**, **contables** y **de mercado**.
>
> Etiquetas: **[norma]** leída en el texto vigente · **[oficial]** página o comunicado de la autoridad · **[repo]** cita del
> repo con su grado · **[mercado]** prensa o proveedor · *(estimación)* cálculo propio con el supuesto a la vista ·
> *(inferencia)* lectura sin medición detrás. La lectura legal no la revisó un abogado mexicano.

## Lo que este FODA decide

1. **El buzón se vende por el riesgo, no por las horas.** La hora del auxiliar le cuesta al despacho MXN 75–98
   *(estimación)*. En cambio, un CFDI de un emisor en la lista definitiva 69-B, usado sin probar que la operación fue real,
   se multa con el **55 % al 75 % de su importe** [norma: CFF art. 84 fr. XVI]. El que firma la declaración y compra es el socio,
   y lo que compra es «que no se me cuele».
2. **Hay dos debilidades que chocan de frente con amenazas fiscales y hay que decidirlas antes del primer despacho.**
   - El buzón lee igual un CFDI cancelado y uno vigente.
   - No conoce la lista nueva de CFDI falsos del art. 49 Bis.
3. **No se compite con lo que el SAT ya da gratis.** El SAT ya ofrece la descarga, la verificación del estado y el cruce
   con la lista 69-B. El valor está en la operación de varios clientes a la vez: la cola por cliente, la bitácora de quién
   aprobó qué y las alertas.
4. **El nicho atómico se estrecha.** Es el despacho de personas morales con volumen, de más de 60–110 CFDI recibidos al mes
   *(estimación)* y fuera del RESICO, y que trabaja con su motor contable de siempre.
5. **Hay palabras que no se dicen nunca**: «válido», «deducible» ni «cumplimiento garantizado». Esto es una regla de
   producto, no un detalle de copy, porque la ley castiga la certeza que el software no puede dar.

## La matriz

| | Lo que ayuda | Lo que estorba |
|---|---|---|
| **Interno (el producto)** | **Fortalezas**: construido entero; lee el XML exacto; nada se contabiliza sin una persona; banderas 69-B fechadas que no son veredicto; corre en la máquina del despacho y no custodia la e.firma; mide horas por pyme | **Debilidades**: no consulta el estatus en el SAT; extractor medido solo con sintéticos; reglas fiscales sin verificar; lista 69-B importada a mano y sin la del 49 Bis; sin cliente, precio ni medición; sin integración con CONTPAQi o Aspel |
| **Externo (el mercado)** | **Oportunidades**: unos 15 mil microdespachos; nadie anuncia una cola con umbral; educación continua con puntos de TI; la reforma de la LISR 2027 complica los anticipos y la CUFIN; lista nueva del 49 Bis con 30 días para corregir | **Amenazas**: fiscales (CFDI falso, restricción del sello, multas por EFOS, normas que cambian cada mes, PAC revocados, SAT gratuito, RESICO a 5 M); contables (contabilidad electrónica, responsabilidad del contador, nueva DIOT); de mercado (la IA de CONTPAQi, el ancla de precio, Konta) |

## Fortalezas

| # | Fortaleza | Evidencia |
|---|---|---|
| F1 | **El piloto está construido entero**, fases 1 a 8, desde el 2026-10-07. Lo que falta es el despacho, no código | [repo, registrada] D-23 |
| F2 | **Lee el XML exacto**, no su impresión en PDF, y lo dudoso va a revisión. **Nada se contabiliza sin la confirmación de una persona**, ni con un campo pendiente | [repo] spec 015, RF-16 y RF-17 |
| F3 | **Banderas 69-B con la fuente y la fecha de la lista.** La fecha la pone el propio listado, medido sobre el real (14,234 filas). **La bandera no es un veredicto** sobre el CFDI | [repo] spec 015, RF-18 y RF-19; tareas, TAR-12 |
| F4 | **Dice en cada CFDI que su sello no se verificó.** No vende una autenticidad que no tiene | [repo] spec 015, RF-15 |
| F5 | **Corre en la máquina del despacho**: ningún servicio de lectura sale de su infraestructura. **No custodia la e.firma**, porque la descarga con credenciales del cliente está vetada. La objeción más fuerte del gremio se vuelve argumento de venta | [repo] RF-7; P-07 vetado por C4 |
| F6 | **Mide las horas de captura por pyme y por mes**: el piloto produce la cifra de venta que hoy no existe | [repo] spec 015, RF-20 |
| F7 | **El motor de reglas es determinista**: sin regla, en conflicto o con la categoría en duda, no da veredicto | [repo] decision tree de `AGENTS.md`, `tools/grafo-conocimiento` |

## Debilidades

| # | Debilidad | Evidencia |
|---|---|---|
| D1 | **Un CFDI cancelado ante el SAT se lee igual que uno vigente**, porque el piloto no consulta su estatus. Lo mitiga en parte que nada se contabilice sin una persona | [repo] spec 015, casos límite y RF-16; fuera de alcance: «consultar sacaría datos del perímetro» |
| D2 | **La calidad del extractor solo está medida con corpus sintético**: los umbrales y los KPI esperan el corpus real | [repo, declarada] D-05 |
| D3 | **El OCR en CPU tarda unos 110 s por página.** No pesa cuando hay XML; pesa con PDF y fotos | [repo, registrada] D-06 |
| D4 | **Las reglas fiscales del conocimiento no están verificadas** contra la fuente oficial, y la reforma de la LISR 2027 las mueve | [repo, declarada] D-26 |
| D5 | **Sin despacho, acuerdo, consentimiento ni AISIA del piloto; sin precio y sin medición.** Además, la medición tiene abierta la duda que la valida: si la captura manual corre en doble, no mide el buzón | [repo] D-23, D-24, D-01, D-02 |
| D6 | **La lista 69-B se importa a mano** y **no hay lista del 49 Bis**, que el SAT publica en el DOF y no en datos abiertos | [repo] spec 015, plan; [mercado] IDC Online, 14-07-2026 |
| D7 | **Sin integración con el motor contable del despacho**: no encontré en el repo nada para CONTPAQi ni Aspel. El destino contable es el ERP de la casa, cuyo buzón no tiene código | [repo] búsqueda en el commit; D-21 |
| D8 | **Sin marca publicada ni canal propio**: la marca no tiene logo y las landings no pueden salir a internet | [repo, declarada] D-80, D-41 |

## Oportunidades

| # | Oportunidad | Evidencia |
|---|---|---|
| O1 | **15,236 despachos de 0 a 10 personas** (90 % de la rama 5412), con unos 380–610 mil RFC entre todos | [oficial] DENUE, mayo de 2026, vía [DataMéxico](https://www.economia.gob.mx/datamexico/es/profile/industry/accounting-tax-preparation-bookkeeping-and-payroll-services); RFC *(estimación)* |
| O2 | **Nadie anuncia una cola de revisión con umbral de confianza explícito.** SatFácil sugiere pólizas y deja la decisión al contador sin cola formal | [mercado] páginas de SatFácil, ContadorMx, Siigo, Alegra y CONTPAQi revisadas |
| O3 | **La educación continua es obligatoria y paga puntos de TI**: 24 puntos al año, hasta 15 por cursos de informática. Una capacitación sobre el buzón es algo que el contador necesita de todos modos | [oficial gremial] [tabla NDPC 2026](https://documentos.contadoresmexico.org.mx/membrecia/ndpc/doctos/tabla-puntuacion-NDPC-2026.pdf) |
| O4 | **La reforma de la LISR (DOF 13-11-2026, desde 2027) sube la demanda de revisar los CFDI recibidos.** Un anticipo pide su CFDI y el del total a más tardar al cierre del ejercicio siguiente, así que hay que casar CFDI entre años (arts. 25 y 27 fr. XVIII). Y lo que no cumple requisitos se resta de la CUFIN, con lo que un CFDI defectuoso también cuesta en dividendos (art. 77) | [norma] [decreto LISR](https://www.diputados.gob.mx/LeyesBiblio/ref/lisr/LISR_ref09_13nov26.pdf) |
| O5 | **Desde el 10-07-2026 hay una tercera lista**, la de emisores con CFDI declarados falsos (art. 49 Bis). El receptor tiene **30 días naturales** para corregir, y no revertirlo es causa de restricción del sello (art. 17-H Bis fr. XIV). Esa alerta no la da el portal de datos abiertos | [norma] [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf); [mercado] [IDC Online](https://idconline.mx/fiscal-contable/2026/07/14/primera-lista-sat-de-cfdi-falsos-receptores-deben-corregirse) |
| O6 | **El distribuidor de CONTPAQi puede ser aliado de reventa** si el buzón se integra con el motor que el despacho ya usa | [mercado] red de distribuidores certificados; *(inferencia)* |
| O7 | **El gremio desaconseja ceder la e.firma**, y el buzón no la pide | [mercado] IDC Online, 2018; F5 |

## Amenazas

### Fiscales

| # | Amenaza | A quién golpea | ¿Daña al buzón o sube su demanda? | Fuente |
|---|---|---|---|---|
| AF1 | **CFDI falso por operación inexistente.** Desde 2026, un CFDI vigente y timbrado es falso si no ampara una operación real (art. 29-A fr. IX). Darle efectos fiscales tiene **2 a 9 años de prisión** (art. 113 Bis), y la SHCP procede penalmente «contra cualquier actividad relacionada» (art. 49 Bis fr. XI) | Pyme y contador | **Las dos cosas.** Sube la demanda de revisión, pero ningún software ve la materialidad: si el buzón se lee como certificador, la amenaza cae sobre quien lo usa | [norma] [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf) |
| AF2 | **Restricción del sello digital de la pyme** (art. 17-H Bis) por: discrepancias entre lo declarado y los CFDI (fr. VII); cualquier infracción de los arts. 79, 81 y 83, incluidos los asientos inexactos y no enviar la contabilidad electrónica (fr. IX); y no corregir en 30 días los CFDI falsos (fr. XIV). **Un error del auxiliar deja a la pyme sin poder facturar** | Pyme, y la relación con el despacho | Sube la demanda | [norma] CFF, reforma DOF 07-11-2025 |
| AF3 | **Multa del 55 % al 75 % del importe de cada comprobante** de un EFOS definitivo usado sin probar la materialidad (art. 83 fr. XVIII, sanción del art. 84 fr. XVI) | Pyme | Sube la demanda: es la cifra de pérdida más concreta para vender | [norma] CFF |
| AF4 | **La norma cambia más rápido que un catálogo**: la RMF 2026 llevaba cuatro modificaciones al 30-10-2026, y la LISR cambia las deducciones desde 2027 | El buzón | **Daña**: una regla vieja es un veredicto falso (choca con D4) | [norma] RMF y decreto LISR; [mercado] El Contribuyente |
| AF5 | **Revocación de PAC.** La auditoría a 7 proveedores que validan cerca del **20.53 % de la facturación nacional** terminó con 5 autorizaciones revocadas y 2 en procedimiento. A eso se suma que la descarga masiva v1.5 depende de un servicio del SAT que ya se saturó | Pyme y despacho | Sube la demanda de un archivo propio del XML, pero hace frágil cualquier flujo que dependa del SAT | [oficial] [Comunicado 121, 18-10-2026](https://www.gob.mx/buengobierno/prensa/buen-gobierno-fortalece-el-combate-a-las-factureras-coadyuvando-para-la-revocacion-de-la-autorizacion-de-7-proveedores-de); los nombres solo los da la prensa |
| AF6 | **El SAT da gratis lo básico**: la descarga (portal y servicio web), el verificador de estado, la lista 69-B en CSV (al 31-10-2026), las declaraciones precargadas y la app Factura SAT | El buzón | **Daña** si se vende por esas funciones | [oficial] [SAT, datos abiertos](https://www.sat.gob.mx/minisitio/DatosAbiertos/contribuyentes_publicados.html) |
| AF7 | **El RESICO de personas físicas sube a 5 millones**: más clientes tributan sin deducciones de ISR | El despacho (igualas bajas) | Daña en parte: ahí revisar los CFDI recibidos vale menos | [norma] decreto LISR, arts. 113-E y 113-F |
| AF8 | **El SAT revisa 5 años hacia atrás**, y hasta 10 sin contabilidad o sin declaración anual. Cada complementaria reabre el plazo de lo que modifica. El Plan Maestro 2026 apunta a compradores y vendedores de facturas falsas | Despacho y pyme | Sube la demanda de una bitácora que dure lo mismo que el plazo | [norma] CFF art. 67; [mercado] [Expansión](https://expansion.mx/economia/2026/01/26/sat-plan-maestro-2026) |

### Contables

| # | Amenaza | A quién golpea | ¿Daña al buzón o sube su demanda? | Fuente |
|---|---|---|---|---|
| AC1 | **La contabilidad electrónica sigue siendo mensual** (art. 28). No enviarla cuesta de **$8,050 a $24,130**, y desde 2026 es además causa de restricción del sello (art. 17-H Bis fr. IX) | Pyme y despacho | Sube la demanda de cerrar a tiempo | [norma] CFF arts. 28, 81 fr. XLI y 82 |
| AC2 | **Responsabilidad del contador.** El art. 26 no lo vuelve responsable solidario, pero queda expuesto por otras vías: la multa de **$79,130 a $124,380** por colaborar en asientos falsos (arts. 89 fr. II y 90); la vía penal (arts. 95 y 113 Bis); y, lo más probable para un despacho chico, **la responsabilidad civil ante su cliente por negligencia o impericia** (CCF art. 2615), por ejemplo por registrar un CFDI de un EFOS que ya estaba en la lista | Despacho | Sube la demanda: una bitácora de revisión es evidencia de diligencia *(inferencia)* | [norma] CFF; CCF vía Justia |
| AC3 | **La nueva DIOT es obligatoria desde el 01-08-2025** y, según las fuentes, pasó de 25 a 54 campos, con el IVA por tasa. El cierre se encarece y compite por el tiempo del auxiliar | Despacho | Neutra: más carga, pero también menos atención para probar algo nuevo | [mercado] [EY](https://www.ey.com/es_mx/technical/tax/boletines-fiscales/nuevo-aplicativo-diot), [IDC Online](https://idconline.mx/fiscal-contable/2025/07/30/desde-el-1-de-agosto-diot-solo-en-nueva-plataforma-del-sat) |
| AC4 | **Confidencialidad y datos de terceros.** Los CFDI traen datos de los proveedores de cada pyme; el despacho es encargado de cada cliente y el buzón queda como subencargado, con contrato antes del primer dato real. El Código de Ética 2026 del IMCP refuerza la confidencialidad | Despacho y buzón | Daña si no hay contrato; ayuda si el buzón corre en local | [norma] LFPDPPP 2025; Reglamento 2011 arts. 50–55; [gremial] IMCP |
| AC5 | **Las nuevas NIF B-1 y B-3** (emitidas en diciembre de 2025) rigen desde el 01-01-2028, con aplicación anticipada en 2027. Son un costo de transición, sin una regla específica para entidades pequeñas | Despacho | Menor, y después del piloto | [interpretación] Veritas, sobre el CINIF |

### De mercado

| # | Amenaza | Fuente |
|---|---|---|
| AM1 | **CONTPAQi lanzó BENI** (septiembre de 2026), un agente de IA dentro de Anticipa, su producto de riesgo fiscal. Es la sustitución más directa, porque llega por el distribuidor que el despacho ya usa | [mercado] [ITSitio](https://www.itsitio.com/mx/?p=196557) |
| AM2 | **El ancla de precio es de MXN 12–30 por RFC al mes** por descargar y validar, y hay herramientas y librerías gratuitas del servicio web del SAT | [mercado] listas públicas; *(estimación)* |
| AM3 | **Konta vende la contabilidad completa desde MXN 699 al mes**, y una persona física en RESICO paga de 500 a 800: eso pone techo a la iguala | [mercado] [Konta](https://konta.com/precios); [Praxium](https://praxiumconsultores.com/herramientas/calculadora-honorarios-contador) |
| AM4 | **El auxiliar gana MXN 11–12 mil al mes**, así que el argumento de horas es débil por hora y solo gana fuerza con volumen | [mercado] Indeed y Jooble, julio de 2026 |

## FODA cruzado: lo que pasa a la estrategia

### FO · Usar las fortalezas para tomar las oportunidades

- **FO1 · El piloto entra por el riesgo, a través del colegio.** Un curso con puntos de educación continua (O3) sobre
  «los CFDI que te pueden restringir el sello» (AF2, AF3), con el buzón como caso práctico (F1, F3). El socio llega por
  lo que de todos modos tiene que cursar.
- **FO2 · La cola de revisión es el diferenciador** (O2), contada con lo que sí hace: lee el XML exacto, lo dudoso va a una
  persona y nada se contabiliza sin su confirmación (F2).
- **FO3 · El piloto produce su propia cifra de venta** (F6): horas por pyme y mes en despachos de clientes con volumen,
  que es donde el modelo dice que el ahorro existe.

### FA · Usar las fortalezas para neutralizar las amenazas

- **FA1 · La honestidad del producto protege contra la vía penal.** Con «sello no verificado» (F4), «la bandera no es un
  veredicto» (F3) y «sin regla no hay veredicto» (F7), **el buzón nunca da efectos fiscales: los da el contador, con su
  bitácora** (AF1). Y esa bitácora es su evidencia de diligencia ante su cliente (AC2) *(inferencia)*.
- **FA2 · El perímetro local responde a la ley de datos y a la e.firma** (F5 frente a AC4 y O7). No hay transferencia que
  contratar fuera del despacho ni una credencial ajena en un servidor.
- **FA3 · No se vende lo que el SAT da gratis** (AF6, AM2). Se vende lo que el SAT no da: la cola por cliente, la
  prioridad, la bitácora y la alerta.

### DO · Corregir las debilidades con las oportunidades

- **DO1 · Sumar la lista del 49 Bis junto a la 69-B** (D6 con O5): importarla del DOF con su fecha, igual que la 69-B. Es
  la alerta de 30 días que no está en datos abiertos. **Cambia la spec 015: va por `/spec-generator` y no se ejecuta aquí.**
- **DO2 · El piloto es la medición que falta** (D2 y D5 con O1): el corpus real del despacho cierra D-05 y fija los
  umbrales de confianza medidos, nunca a ojo.
- **DO3 · Los anticipos de la LISR 2027 van en la hoja de ruta, no en el piloto** (O4). Casar el CFDI del anticipo con el
  del total entre ejercicios es trabajo nuevo de 2027, para el que hoy no hay reglas verificadas (D4).

### DA · Minimizar las debilidades frente a las amenazas

- **DA1 · Decidir el estatus en el SAT antes del primer despacho** (D1 frente a AF1, AF2 y AF5). Hoy está fuera de
  alcance porque consultar sacaría datos del perímetro, que es una decisión C4 sobre los datos de los proveedores de
  cada pyme. Hay tres caminos:
  - **a)** el despacho consulta con su herramienta o con el verificador gratuito del SAT y el buzón importa el
    resultado con su fecha;
  - **b)** una consulta mínima (UUID, RFC emisor, RFC receptor y total) desde la máquina del despacho, con AISIA;
  - **c)** dejarlo como está y decir en la pantalla «estatus no consultado».

  **Recomendación: a)**, porque no saca nada del perímetro y no cambia ningún veredicto.
- **DA2 · Ningún veredicto de deducibilidad en el piloto** (D4 frente a AF4). Solo bandera y regla citada con su fecha de
  DOF, y el contador decide. Verificar las reglas contra la fuente oficial va antes de ofrecerlas como valor.
- **DA3 · No competir en precio ni en descarga** (D7 y D8 frente a AM1 y AM2). Si BENI absorbe la consulta fiscal, el
  buzón se queda con la cola y la bitácora, que es justo lo que un agente conversacional no da *(inferencia)*. La
  integración con CONTPAQi o Aspel es la debilidad que más cierra el canal; se mide en el piloto qué motor usa cada
  despacho antes de construirla.
- **DA4 · La bitácora tiene que durar lo que dura el plazo del SAT** (AF8 y AC2). En el piloto, RF-27 borra todo lo
  generado al terminar, y está bien para un piloto. En el producto, la bitácora de revisión con el hash del XML se
  conserva **cinco años o más** en la máquina del despacho. Es una decisión de producto para después del piloto.

## Qué cambia en la estrategia de entrada

| Pieza | Antes de este FODA | Con este FODA |
|---|---|---|
| Nicho | El despacho que captura a mano | El despacho de 1–10 personas con personas morales de volumen (más de 60–110 CFDI recibidos al mes, fuera del RESICO), sin tocar su motor contable |
| Promesa | Menos horas de captura | **«Que no se te cuele un CFDI que te restrinja el sello o te cueste el 55 % de su importe»**, y las horas como segundo argumento, medido |
| Lo que no se dice | No estaba escrito | «Válido», «deducible», «cumplimiento garantizado», «descarga del SAT con tu e.firma» |
| Canal | Distribuidor, colegio o WhatsApp, sin orden | Primero el curso con puntos en un colegio; después las comunidades de contadores; el distribuidor, cuando exista la integración |
| Precio | El ancla de MXN 12–30 por RFC | Probar un precio por el riesgo, aparte del ancla, en la entrevista con el socio |
| Antes del primer despacho | Despacho, acuerdo, consentimiento y AISIA | Lo mismo, más **DA1 decidida** y **DO1 en la spec** |

### Lo que el piloto suma a su medición

A la tabla del estudio de mercado se le agregan dos filas:

| Hueco | Qué medir | Umbral propuesto |
|---|---|---|
| Hallazgos de riesgo | Por cada 1,000 CFDI: emisores en la 69-B, en el 49 Bis, cancelados (con el camino DA1) y duplicados, confirmados por el contador | Que el socio le ponga precio aparte |
| Motor contable | Qué motor usa cada despacho del piloto y cómo entra hoy la póliza | Sin umbral: decide si la integración va primero |

## Límites

- Las cifras de multas, plazos y artículos vienen del CFF y del decreto de la LISR en su texto vigente, leídos por la
  investigación. Lo que es interpretación va marcado. **Nada de esto es opinión legal**: antes de vender, la promesa y
  el aviso los revisa un abogado.
- No se leyeron en texto primario la regla 2.7.2.12 de la RMF ni el Anexo 24, y no hay cifra oficial del uso de IA por
  el SAT ni de las restricciones de sello.
- Las fortalezas y debilidades son la foto del commit `dbbaf047`. Que una se cierre lo dirá la siguiente corrida del
  analista.
- Las fuentes completas están en `notas/`: `amenazas-fiscales-contables.md`, `regulacion.md` y
  `despacho-contable-cfdi.md`. El estudio de los tres nichos es `informe-tres-nichos.md`.
- Las preguntas que el piloto tiene que contestar con el socio están en `guion-entrevistas-despacho.md`.
