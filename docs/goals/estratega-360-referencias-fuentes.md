# Estratega 360 — fuentes para lo que gana un eslabón en otra parte (TAR-30)

> **Estado: decidido por el laboratorio el 2026-11-24, y la versión 0.2.0 de `laboratorio/rangos.json` firmada ese día.**
> Es lo que dicen las fuentes públicas de lo que ganaría cada tipo de eslabón en otra parte por el mismo aporte, para que el laboratorio
> fije la referencia de cada giro (monto, fuente, fecha) y firme la versión nueva del catálogo. Las cifras son de las
> fuentes. Donde hay una cuenta, se dice cuál es (por ejemplo, el ingreso mensual entre las 180 horas con que el motor
> cuenta un tiempo completo). Ninguna cifra la propone el modelo.

**Verificada** quiere decir que la página se abrió el 2026-11-24 y la cifra está ahí, con la cita entre comillas.
**No verificada** quiere decir que la cifra salió en un buscador pero la página no se pudo abrir. Una cifra no
verificada sirve como pista, no para el catálogo. Las dos fuentes neutrales (Banxico e IMCO) se releyeron
directamente de su página, y las cifras coinciden.

## Lo que más cambia la decisión

1. **Un solo monto al mes por giro y tipo de eslabón no escala.** Así está hoy el esquema, y dentro de un mismo tipo
   hay eslabones de tamaños muy distintos:

   | Caso | Eslabón | Tipo | Horas al mes | Recibe hoy al mes |
   |---|---|---|---|---|
   | Red dental | Especialistas de Zapopan | especialista | 640 | 253,976 |
   | Red dental | Especialistas de Norte | especialista | 400 | 60,874 |
   | Ceiba | Faro Marketing | aliado transversal | 120 | 42,858 |
   | Ceiba | Ortiz y Asociados | aliado transversal | 40 | 19,469 |

   Con la misma referencia para los dos grupos de especialistas, uno quedaría muy por debajo de su piso y el otro muy
   por encima, solo por su tamaño. **Por hora** sí escala, y es lo único que tienen todos los eslabones: sus horas
   al mes ya están en el caso (el motor las usa para valuar su tiempo).
2. **Las dos fuentes neutrales sirven para los eslabones dentales.** El IMCO da el ingreso mensual de los dentistas, y
   Banxico la tasa sin riesgo para el capital de los franquiciatarios. Las dos son de esta semana.
3. **El franquiciatario aporta capital, además de su tiempo.** Cada uno puso de 2.4 a 3.2 millones. Lo que ganaría
   en otra parte con ese dinero es dejarlo en CETES, y al final lo tendría de vuelta. Sin el capital, su
   alternativa solo cuenta su tiempo.
4. **El IMCO es el promedio de todos los dentistas, no de los especialistas que cobran por honorario.** La referencia
   queda holgada: con ella, los seis eslabones dentales reciben entre 1.25 y 3.34 veces su alternativa (tabla de
   abajo).
5. **Para los aliados transversales y los verticales, las fuentes vienen en otra base:** por empresa (contable), por
   usuario (ciberseguridad), iguala (marketing), o porcentaje de lo que traen (programas de partners, interiorismo).
   Pasarlas a pesos por hora exige suponer cuántas horas o cuántos clientes, y eso ya no es de la fuente. **Sin ellas,
   ninguna recomendación cambia:**
   - El despacho contable de la red dental queda sin referencia, así que la red sigue sin recomendar.
   - Ceiba tiene sus seis eslabones en estos tipos, y sigue igual.
   - El taller ya trae de la entrevista lo que ganan sus dos eslabones, y la entrevista manda.

## Servicios dentales

| Eslabón | Qué dice la fuente | Fuente | Por hora (÷ 180) | Ajuste de base |
|---|---|---|---|---|
| Especialista | Con posgrado: `"ING_POSG":30581.44815` pesos al mes; solo licenciatura `21844.35588`; el posgrado sube el ingreso «39.99» % | [IMCO, Compara Carreras](https://comparacarreras.imco.org.mx/compara/), carrera «Estomatología y odontología general», en el código de la página · verificada | 169.90 | Es el promedio de todos los dentistas con posgrado, empleados o por su cuenta. No separa especialidades ni a quien cobra por honorario |
| Especialista (contexto) | Ortodoncista «$22,307 al mes», «$131.22 por hora» (Jooble, «a partir del 25 de noviembre de 2026»); endodoncista «$ 227,400 al año», «Basado en 24 salarios» (Talent.com, 2026); ortodoncista «$16,669 al mes» (Glassdoor) y «$15,648» (Indeed) | [Jooble](https://mx.jooble.org/salary/ortodoncista) · [Talent.com](https://mx.talent.com/salary?job=endodoncista) · [Indeed](https://mx.indeed.com/orientacion-profesional/pago-salario/cuanto-gana-ortodoncista) · verificadas | 131.22 · 117 | Son sueldos de vacantes, de empleados. Un especialista que cobra por honorario no entra ahí |
| Especialista (porcentaje) | «un porcentaje (habitualmente entre 30% y 50% en Chile, según especialidad y quién pone materiales y laboratorio)»; «Pago por porcentaje de producción (30%–50%)» | [CIMAOS](https://cimaos.com/blog/pago-por-produccion-dentistas), 3-ago-2026, Chile · [Doctocliq](https://doctocliq.com/blog/modelos-pago-dentistas-consultorio), 11-ago-2025, «Latinoamérica» · verificadas | — | Las dos venden software dental y no citan fuente. No hay porcentaje público de México. Dentalia (cadena mexicana) solo dice «contratación por honorarios», sin cifra |
| Franquiciatario (su tiempo) | Promedio de la carrera `"INGRESO":22241.06379`; con 30 horas o más a la semana `23018.08942`; el 42 % trabaja por su cuenta y el 13 % emplea a otros | IMCO, Compara Carreras (la misma) · verificada | 123.56 (promedio) · 127.88 (30 h o más) | El IMCO no separa a quien dirige su clínica. El «Director clinica dental» de Talent.com (144,000 al año, «8,947 salarios») no es creíble para ese puesto |
| Franquiciatario (su capital) | CETES a 28 días: tasa de rendimiento «6.20» (nota «3/ Por ciento anual»), en la subasta que Banxico fecha el 26/11/2026 (la anterior, 6.19). A 350 días, 6.88; a 364, 6.95 (12/11/2026) | [Banxico, cuadro CF107](https://www.banxico.org.mx/SieInternet/consultarDirectorioInternetAction.do?sector=22&accion=consultarCuadro&idCuadro=CF107&locale=es), series SF43936 y SF43945 · verificada | — | Es la tasa de subasta, antes de impuestos. Una franquicia arriesga y CETES no: comparar con la tasa sin riesgo da la alternativa más baja posible |
| Franquiciatario (contexto) | «el retorno de la inversión en el mes 25 a 27» (Dental Perfect, inversión de «2.5 millones de pesos»); «Retorno de inversión 24-36 meses» (Inspira Dent); «16 a 18 meses» (Mi Dentista) | [AMF, 6-ene-2017](https://amfranquicias.mx/clasificar/turismo-dental-en-mexico-gran-auge/) · [Inspira Dent](https://inspiradent.mx) · [Franquicias en México](https://franquiciasenmexico.com/franquicias-mi-dentista/) · verificadas | — | Los publica el propio franquiciante: es lo que promete, no lo medido |
| Aliado transversal (contable) | PYME persona moral «$3,000-7,000» al mes, por empresa | [Praxium, tabulador 2026](https://praxiumconsultores.com/blog/tabulador-de-honorarios-contables-2026) · verificada (TAR-11) | — | Por empresa, no por hora. Lo publica un despacho que vende ese servicio |

## Software y consultoría

| Eslabón | Qué dice la fuente | Fuente | Por hora | Ajuste de base |
|---|---|---|---|---|
| Aliado vertical (su tiempo) | Paquete «Básico», 25 horas de consultor: «Mex$ 23,000.00» | [Odoo, packs](https://www.odoo.com/es_MX/pricing-packs), sin fecha · verificada | 920 (23,000 ÷ 25) | Es lo que Odoo le cobra al cliente, con su margen. El consultor gana menos. En Clutch, los despachos de ERP en México declaran de «$25 - $49 / hr» a «$100 - $149 / hr» en dólares ([Clutch](https://clutch.co/mx/it-services/erp), 24-nov-2026), y son despachos, no personas |
| Aliado vertical (su red) | Odoo: «una comisión del 10 % sobre la suscripción de Odoo Enterprise durante un año»; partners «Up to 20%». Siigo Aspel: «8% por planes mensuales y semestrales y 10% por planes anuales». Zoho: «15% de la ganancia que recibe Zoho por la venta en los 12 meses subsecuentes». Shopify: «20% of monthly base platform fee». Kommo: «un 35% recurrente» | [Odoo afiliados](https://www.odoo.com/es_ES/affiliate) · [Odoo partners](https://www.odoo.com/es_MX/page/become-a-partner) · [Siigo](https://www.siigo.com/mx/partners) · [Zoho](https://www.zoho.com/affiliate/business.html) · [Shopify](https://help.shopify.com/en/partners/how-to-earn) · [Kommo](https://www.kommo.com/es/blog/kommo-partners/) · verificadas | — | Es un porcentaje de lo que pagan los clientes que el aliado trae, por un plazo (de un año a mientras dure). En pesos depende de cuánto traiga. HubSpot (20 % por tres años) ya estaba en TAR-11 |
| Aliado transversal (marketing) | Agencia «$8,000 MXN - $25,000 MXN / mes» (TAR-11); community manager por su cuenta «entre 150 y 400 MXN» por hora | [Cronoshare, community manager](https://www.cronoshare.com.mx/salarios/community-manager), 2026 · verificada | 150 a 400 | El community manager es una persona sola, Faro es una agencia. Clutch da agencias mexicanas desde «$25 - $49 / hr» en dólares ([Clutch](https://clutch.co/mx/agencies/digital-marketing)) |
| Aliado transversal (contable) | Praxium por empresa (arriba). «Empresa mediana completa», $7,000 a $15,000 al mes | [CuantoMeCuesta](https://cuantomecuesta.com/mx/contador/), abril de 2026 · verificada, sin la cita textual | — | CuantoMeCuesta no dice cómo obtuvo las cifras. El Colegio de Contadores no publica arancel ([Forbes México, 5-mar-2024](https://www.forbes.com.mx/como-establece-sus-honorarios-un-contador-confiable/)) |
| Aliado transversal (ciberseguridad) | «el 22 % de los encuestados cobra a sus clientes entre 50 y 100 dólares por usuario al mes» | [Kaseya](https://www.kaseya.com/es-la/resource/msp-pricing-managed-it-services-pricing/), encuesta de 2023, 1,091 proveedores, 83 % de América · verificada | — | Por usuario, en dólares, y lo publica quien vende software a esos proveedores. El mantenimiento de Cronoshare (800 a 4,200 al mes) habla de un IVA del 21 %, que es el de España |

## Cocinas y closets a la medida

| Eslabón | Qué dice la fuente | Fuente | Ajuste de base |
|---|---|---|---|
| Aliado vertical (interiorismo) | «entre el 6% y el 15%, aproximadamente» del costo de la obra; «entre $300 MXN/m2 y $800 MXN/m2»; una cocina «$5,900» por proyecto | [Cronoshare, diseño de interiores](https://www.cronoshare.com.mx/cuanto-cuesta/diseno-interiores), 6-ene-2026 · [Habitissimo](https://www.habitissimo.com.mx/presupuesto/diseno-de-interiores) · verificadas | Es lo que cobra el despacho por diseñar, no lo que le paga un taller por referir. Ethan Allen (Canadá, muebles) paga 7 % al diseñador (TAR-11). La FCARM tiene pendiente el arancel de interiorismo |
| Aliado transversal (contable) | Praxium por empresa | Praxium 2026 · verificada | El caso ya trae de la entrevista lo que ganaría (8,000) |

En el taller, los dos eslabones traen de la entrevista lo que ganarían en otra parte, y la entrevista manda sobre el
catálogo (RF-60). Una referencia de cocinas solo serviría para un eslabón futuro.

## Lo que deja ver la referencia por hora en la red dental

Cuenta hecha con el motor, en el escenario base y con los términos de hoy:
- **Especialistas:** 169.90 por hora, lo que gana un dentista con posgrado (en el catálogo, 169.9).
- **Franquiciatarios:** 123.56 por hora por su tiempo (el promedio de la carrera), más el 6.20 % anual sobre su
  capital, y el capital de vuelta al final.
- **Valor presente:** a la tasa de descuento del caso, con la misma ventana que usa el motor para su tiempo. Los de
  Norte cuentan desde 2027-05, cuando abre su unidad (corregido el 2026-11-25; antes contaban desde el corte).

| Eslabón | Alternativa al mes | Valor presente de la alternativa | Valor presente de lo que recibe | Recibe ÷ alternativa |
|---|---|---|---|---|
| Dr. Méndez (Zapopan) | 36,707 | 2,747,408 | 9,168,406 | 3.34 |
| Dra. Ibarra (Centro) | 34,641 | 2,488,240 | 7,179,943 | 2.89 |
| Dr. Navarro (Norte) | 38,774 | 2,781,753 | 3,748,475 | **1.35** |
| Especialistas de Zapopan | 108,736 | 4,562,627 | 11,675,106 | 2.56 |
| Especialistas de Centro | 88,348 | 3,707,135 | 9,383,071 | 2.53 |
| Especialistas de Norte | 67,960 | 2,457,594 | 5,665,675 | 2.31 |

El franquiciatario de Norte es el más cercano a su piso: una opción que le baje el sueldo de director o que caiga en
el escenario conservador puede dejarlo debajo. Los especialistas quedan holgados porque el IMCO es un promedio de
empleados y de quienes trabajan por su cuenta.

## Lo que decidió el laboratorio (2026-11-24)

1. **La referencia va por hora de aporte**, y se multiplica por las horas al mes del eslabón.
2. **El capital del franquiciatario rinde CETES a 28 días (6.20 %)**, y vuelve al final de su ventana. **Solo cuenta el
   que todavía no pone**: el de quien entra, o abre su unidad, después del corte. Quien ya metió su dinero no puede
   llevárselo a CETES. Hoy eso deja fuera a Zapopan y Centro, que ya operan, y cuenta el de Norte, que abre en 2027-05.
3. **Las cifras del IMCO:**
   - Especialistas: con posgrado, 30,581.45 al mes, o 169.9 por hora.
   - Franquiciatarios: el promedio de la carrera, 22,241.06 al mes, o 123.56 por hora.
4. **Los aliados transversales y verticales quedan sin referencia por ahora.** Su piso sigue desconocido hasta que lo
   traiga la entrevista.

El catálogo 0.2.0 lleva las dos referencias dentales (`giros.dental.referencias`), y el laboratorio lo firmó el
2026-11-24.
El esquema cambió: la referencia lleva `porHora` y `tasaCapital` en lugar de un monto al mes, y ninguna versión
firmada usaba el campo viejo. La tabla de holguras de arriba cuenta el capital de los tres. Con la decisión 2,
Zapopan y Centro quedan con 22,241 al mes y 933,237 en valor presente.

## Dos errores de la fase 7 que destapó la referencia

1. **La palanca propia de un eslabón tomaba primero la que no estaba en la lista de prioridad.** A los
   franquiciatarios les tocaba su sueldo de director. Lo paga su propia unidad, así que subirlo solo le pasa el dinero
   de un bolsillo suyo a otro. A los aliados verticales de Ceiba les tocaba el factor de JV en lugar de su rev share,
   y a dos transversales su tope mensual en lugar de su fee. Ahora lo que no está en la lista va al final, y a los
   franquiciatarios les toca la regalía de su unidad.
2. **El piso y el techo suponían que subir la palanca siempre le da más al eslabón.** Con la regalía, que paga él, es
   al revés. El glosario de la spec define los dos como margen: en lo que paga, el piso de su margen es la regalía más
   alta que acepta, y el techo la más baja que aguanta la deuda de la red.

Los dos tienen su prueba de regresión, y su contraprueba falla sin el arreglo.

## Antes y después (0.1.1 firmada contra 0.2.0 con la firma puesta en memoria, como la pondría el laboratorio)

**No cambia ninguna propuesta ni ninguna recomendación.** En los tres casos son iguales:
- la propuesta de la estrategia base, con los mismos ajustes y las mismas palancas sin fuente;
- la búsqueda en escenarios, con las mismas corridas (red dental 1 671, taller 364, Ceiba 3 516);
- sin pesos, ninguna recomendación;
- Ceiba y el taller, en todo: Ceiba no tiene referencias para sus tipos de eslabón, y en el taller manda la
  entrevista.

**Lo que cambia es la cadena de la red dental.** Antes, los siete eslabones tenían el piso desconocido. Después:

| Eslabón | Su palanca | Lo que dice la cadena (con los términos de hoy) |
|---|---|---|
| Dr. Méndez (Zapopan) | regalía de su unidad | de 5.4 % (techo de su margen, agresivo) a 10 % (piso de su margen, base): aun con la regalía más alta del rango gana su alternativa; hoy paga 6.0 % |
| Dra. Ibarra (Centro) | regalía de su unidad | de 5.2 % (techo de su margen, agresivo) a 10 % (piso de su margen, base); hoy paga 6.0 % |
| Dr. Navarro (Norte) | regalía de su unidad | **no es viable:** ni con la regalía mínima del rango gana en el conservador lo que ganaría en otra parte |
| Especialistas de Zapopan | honorario sobre lo cobrado | de 18 % (piso, base) a 34 % (techo, conservador); hoy 28 % |
| Especialistas de Centro | honorario sobre lo cobrado | de 18 % (piso, base) a 33 % (techo, conservador); hoy 28 % |
| Especialistas de Norte | honorario sobre lo cobrado | de 18 % (piso, base) a 33 % (techo, conservador); hoy 28 % |
| Despacho contable | — | su piso sigue desconocido |

Las marcas pasan de «piso desconocido» en los siete a dos en cada opción (la inicial, la de hoy y la que mejor
aguanta):
- **Dr. Navarro, bajo su piso en el escenario conservador.** Recibe de 1.2 a 1.7 millones en valor presente, según la
  opción, contra 2.8 millones de su alternativa (3.0 antes de la corrección del 2026-11-25, abajo).
- **El despacho contable, con el piso desconocido.**

Con pesos (50 % el base, 25 % cada uno de los otros) tampoco se recomienda nada: Norte queda bajo su piso en todas las
opciones.

El piso de los especialistas cae en el mínimo del rango (18 %): con el ingreso promedio de los dentistas con posgrado,
ganan su alternativa aun con el honorario más bajo. **Lo que la referencia sí descubre es la unidad de Norte:** en el
escenario conservador, su dueño ganaría más empleado como dentista y con su dinero en CETES, aun con la tasa sin
riesgo, que es la alternativa más baja posible. Aunque el despacho contable tuviera referencia, la red seguiría sin
recomendar nada mientras ninguna opción le pague a Norte su piso en el conservador.

**El mes de entrada de Norte (corregido el 2026-11-25).** Norte abre en 2027-05, pero ni su dueño ni sus especialistas
traían mes de entrada como parte. El motor no les pagaba nada antes de la apertura, pero su tiempo aportado y su
alternativa contaban desde noviembre de 2026. No era un dato que faltara en el caso: el estratega calculaba la misma
ventana con dos reglas. Ahora una parte sin mes propio entra cuando abre su libro, en los tres cálculos.
- **Las alternativas bajan:** la del dueño de Norte, de 3.01 a 2.78 millones en valor presente; la de sus
  especialistas, de 2.85 a 2.46. Su holgura pasa de 1.25 a 1.35 y de 1.99 a 2.31.
- **La búsqueda propone otra cosa:** con la de hoy, la directora de Centro con 72 mil de sueldo, no 81 mil, y el
  multiplicador de IP en 1, no en 2.25. Las otras dos opciones con palancas también se mueven.
- **Ninguna recomendación cambia:** con pesos o sin ellos, Norte sigue bajo su piso en el conservador con todas las
  opciones. La cadena dice lo mismo que arriba.
- **Ceiba y el taller quedan iguales:** no tienen libros que abran después del corte.
