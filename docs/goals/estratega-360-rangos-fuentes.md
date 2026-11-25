# Estratega 360 — fuentes para los rangos de las palancas (TAR-11, paso 2)

> **Estado: decidido por el laboratorio el 2026-11-25, y la 0.3.0 de `laboratorio/rangos.json` firmada ese día.** Los
> rangos con fuente están ahí (abajo, «Decidido el 2026-11-25»); lo que no tiene fuente sigue con el supuesto del motor.
> Las referencias de lo que gana un eslabón en otra parte (TAR-30, 0.2.0) tienen su propio documento:
> `estratega-360-referencias-fuentes.md`. Esta tabla junta
> lo que dicen las fuentes públicas para cada palanca, para que el laboratorio fije cada rango (mínimo, máximo,
> fuente, fecha) y firme la versión. Las cifras son de las fuentes; donde no hay fuente, se dice. Ningún rango de
> aquí lo propone el modelo.

**Verificada** quiere decir que la página se abrió el 2026-11-21 y la cifra está ahí, con la cita entre comillas.
**No verificada** quiere decir que la cifra salió en un buscador pero la página no se pudo abrir (403, 404 o PDF sin
texto). Una cifra no verificada sirve como pista, no para el catálogo.

## Lo que más cambia la decisión

1. **Los multiplicadores de la cap table solo cuentan en proporción, y la de Slicing Pie no cabe en el motor.** El
   porcentaje de cada socio es su valor entre la suma de todos (`src/motor/terminos.ts:52-53`): multiplicar los tres
   por lo mismo no cambia nada. Slicing Pie recomienda 4 al efectivo y 2 a lo no monetario, una proporción
   efectivo : tiempo de **2**. Con los rangos del motor (efectivo 1–2.5, tiempo 1.5–3) esa proporción va de 0.33 a
   **1.67**: la de Slicing Pie queda fuera. En los casos, Ceiba está en 1.0 (2 : 2) y la red dental y el taller en
   **0.75** (1.5 : 2), donde el tiempo pesa más que el efectivo, al revés de esa fuente.
2. **Especialistas dentales: la única fuente con cifras es de Estados Unidos, y el caso queda por debajo.** Endodoncia
   35–45 %, periodoncia y cirugía «35 % y más», generales 28–35 %. El caso paga 28 % y el techo del motor es 40 %. No
   se encontró una fuente mexicana pública.
3. **El fee mensual es un solo tipo por giro, pero en Ceiba son tres servicios distintos** (marketing, contable,
   ciberseguridad), y el contable depende de cuántas empresas lleva el despacho. Por empresa, los casos caen dentro
   del rango de mercado. Por caso, no.
4. **Varias fuentes miden sobre otra base que el motor.** Las regalías de franquicia se pagan sobre la venta bruta, y
   el motor las cobra sobre lo cobrado. El rev share de HubSpot se paga sobre lo que trae el partner, y el del motor
   sobre todo el ingreso del segmento. Antes de copiar un número hay que decidir si la diferencia de base importa.

## Política del laboratorio (todos los giros)

| Palanca | Qué dice la fuente | Fuente | Motor hoy | Casos hoy | Ajuste de base |
|---|---|---|---|---|---|
| `mult-efectivo`, `mult-tiempo`, `mult-ip` | «I recommend a non-cash multiplier of two (2) and a cash multiplier of four (4).» | [Slicing Pie, *Multipliers*](https://support.slicingpie.com/portal/kb/articles/multipliers) (sin fecha) · verificada | efectivo 1–2.5 · tiempo 1.5–3 · IP 1–2.5 | Ceiba 2 / 2 / 1.5 · dental y cocinas 1.5 / 2 / 1.5 | Solo cuenta la proporción (hallazgo 1). El motor valúa el tiempo como la brecha contra la tarifa de mercado por la ventana de riesgo (`terminos.ts:39-44`). Que Slicing Pie cuente el tiempo como «no monetario» está en su libro: en la página no se verificó |
| `participacion-virtual` | FAST v3: estándar (reunión mensual) «0.50% \| 0.25% \| 0.10%» en pre-seed, seed y serie A; experto «1.00% \| 0.75% \| 0.50%». Vesting de ejemplo a dos años con «three-month cliff» | [Founder Institute, FAST](https://fi.co/fast), «Version 3 - Updated July, 2026» · verificada | 0–1 % | Ceiba 1 % · 0.5 % · 0.5 % · dental 0.3 % · cocinas 0 | FAST es equity real para un asesor que normalmente no cobra. Aquí es participación virtual encima de un fee. Su techo (1 %) coincide con el del motor |
| `factor-jv` | — | Sin fuente de mercado: es política de conversión | 0.4–2 | Ceiba 1 en las tres verticales | — |

## Software y consultoría (caso Ceiba)

| Palanca | Qué dice la fuente | Fuente | Motor hoy | Caso hoy | Ajuste de base |
|---|---|---|---|---|---|
| `rev-share` | «Partner Revenue Share is equal to 20% of the monthly recurring Net Revenue and is paid for up to three (3) years.» | [HubSpot, Solutions Program Policies](https://www.hubspot.com/partners/solutions-program-policies) (página de 2026) · verificada | 0–20 % | Salud 8 % · Comercio 7 % · Industria 10 % | HubSpot paga sobre lo que el partner trae, durante 36 meses. El motor paga sobre todo el ingreso del segmento mientras no se convierte en JV (`lineas.ts:125`). El 20–30 % de «reseller» que circula en blogs de proveedores no se verificó |
| `comision-origen` | «We offer a generous 15% commission on the first year's contract value» | [Agorapulse, Referral Partner](https://www.agorapulse.com/partners/referral/) (sin fecha) · verificada | 0–25 % | 15 % | La misma forma que el motor: un porcentaje del ingreso de los clientes que trajo el aliado durante una ventana de 12 meses (`lineas.ts:122`, `ventanaComisionMeses: 12`). Es un solo dato verificado. El 10–20 % y el 10–25 % de los glosarios no se verificaron |
| `fee-mensual` · marketing (Faro) | «$8,000 MXN - $25,000 MXN / mes», promedio «alrededor de $12,000 MXN al mes», extremos de $4,000 a $30,000; «IVA incluido» | [Cronoshare, agencia de marketing digital](https://www.cronoshare.com.mx/cuanto-cuesta/agencia-marketing-digital), 6-ene-2026, plataforma de servicios · verificada | 0.5–1.6 × vigente | 20,000 | Es un precio promedio de marketplace, no una encuesta |
| `fee-mensual` · contable (Ortiz) | PYME persona moral «$3,000-7,000»; mediana empresa «$8,000-15,000»; startup SAPI «$4,000-12,000» (MXN al mes, antes de IVA, con nómina e IMSS hasta cierto número de empleados) | [Praxium, tabulador 2026](https://praxiumconsultores.com/blog/tabulador-de-honorarios-contables-2026), 10-sep-2026, despacho, corte de junio de 2026 · verificada | 0.5–1.6 × vigente | 18,000 por tres empresas (Holding, Fábrica, Comercial) | Por empresa son 6,000: dentro del rango PYME. La fuente la publica un despacho que vende ese servicio |
| `fee-mensual` · ciberseguridad (Nube Segura) | «$8,000 MXN - $22,000 MXN», sin periodo: la página no dice si es mensual o pago único | [Cronoshare, ciberseguridad](https://www.cronoshare.com.mx/cuanto-cuesta/servicio-ciberseguridad-empresas), 9-ene-2026 · verificada pero **no utilizable** | 0.5–1.6 × vigente | 15,000 | — |
| `honorario-setup` | — | Sin fuente verificada (la de Paddle da 404) | 0–50 % | 0 en los tres aliados | — |
| `pct-ingresos`, `tope-mensual` | — | Sin fuente: es una cuota de éxito sobre el ingreso total, sin un mercado comparable | 0–2 % · 5,000–60,000 | Faro 1 % · Nube 0.4 %, tope 60,000 | — |

## Servicios dentales (caso red dental)

| Palanca | Qué dice la fuente | Fuente | Motor hoy | Caso hoy | Ajuste de base |
|---|---|---|---|---|---|
| `regalia-red` | «The average royalty fees have remained stable at 6% over the past seven years»; rango de 0 % a 40 %; comida 5.2 %, no comida 6.3 %; el 20 % de las marcas exige una regalía mínima | [FRANdata, *A Look at Franchise Royalty Fees 2012-2018*](https://www.frandata.com/wp-content/uploads/2018/12/Avg-Royalty-Report.pdf), 2018, 2,425 marcas de EE. UU. · verificada | 4–10 % | 6 % | FRANdata mide sobre venta bruta y el motor sobre lo cobrado. No hay cifra pública de franquicias dentales en México: va en la Circular de Oferta de Franquicia de cada marca, que es privada. El 6 % de la AMF para restaurantes (2016) no se verificó |
| `regalia-unidad` (arranque) | Ejemplo de regalía escalonada: «1- 12 months from opening date: 4% of gross sales; 13-24 month from opening date: 5% of gross sales; 25 months from opening date through the end of the term: 6%»; el 12.5 % de las marcas da descuentos | FRANdata 2018 (la misma) · verificada | 3–10 % | 6 % en las tres unidades | Es el caso de una sola marca (Palm Beach Tan), no un promedio: el arranque empieza en dos tercios de la tasa plena |
| `honorario-especialista` | «anywhere from 28-35% for general practices, 35-45% for endodontics and 35% and up for periodontic and oral surgery practices», sobre «adjusted production or collections». Ortodoncia por día: «$900-$1,600» | [Cain Watters, *Determine Associate Compensation*](https://www.cainwatters.com/digitalblogs/determine-associate-compensation/), 19-nov-2021 · verificada | 18–40 % | 28 % | Todo es de EE. UU. El caso queda bajo el piso de especialistas (35 %), y el techo de endodoncia (45 %) pasa el del motor (40 %) |
| `honorario-especialista` (contexto) | «Most associates are offered 35% of collections»; sobre producción, «in the neighborhood of 25%» | [Dental Economics, *Options for associate compensation*](https://www.dentaleconomics.com/practice/article/14074431/options-for-associate-compensation), 11-ene-2023 · verificada | | | Son dentistas generales. Ortodoncia y cirugía maxilofacial suelen pagar sueldo base más bono ([Dental Economics, 11-mar-2022](https://www.dentaleconomics.com/practice/overhead-and-profitability/article/14233195/appropriate-compensation-for-associate-dentists)) |
| `sueldo-director` | Odontología general «salario mensual promedio de 21,804 pesos»; con posgrado «hasta 39,857 pesos» (IMCO) | [Expansión, 3-oct-2025](https://expansion.mx/carrera/2025/10/03/cuando-es-dia-del-odontologo-mexico), cita al IMCO sin dar el año · verificada | 0.6–1.8 × vigente (27,000–81,000) | 45,000 | El IMCO mide a quien estudió la carrera, no a quien dirige una clínica. El caso paga más que el promedio con posgrado. El promedio de Data México del sector (9,170, 1T 2026) incluye a auxiliares y no aplica. El sueldo de director de clínica que publica Indeed no se pudo abrir |
| `fee-mensual` · contable | Praxium: PYME «$3,000-7,000» por empresa | Praxium 2026 (la misma) · verificada | 0.5–1.6 × vigente | 22,000 por cuatro empresas (HQ y tres unidades) | Por empresa son 5,500: dentro del rango PYME |

## Cocinas y closets a la medida (caso taller de cocinas)

| Palanca | Qué dice la fuente | Fuente | Motor hoy | Caso hoy | Ajuste de base |
|---|---|---|---|---|---|
| `comision-origen` | Diseñadores de interiores: «equal to 7% of the amount of the purchase, net of taxes», y 10 % sobre lo que pase de 50,000 al año; constructores, inmobiliarias y home stagers: «a referral fee equal to 2%» | [Ethan Allen Trade FAQs](https://www.ethanallen.ca/on/demandware.static/-/Library-Sites-ethanallen-shared/default/dw0205ef1d/pdf/trade/EATrade_FAQs.pdf), 2023, Canadá · verificada | 0–25 % | 8 % | Son muebles, no cocinas. Se paga hasta que el cliente recibe y paga, lo mismo que «sobre lo cobrado». No se encontró un programa de cocinas en México. El «15 % es lo acostumbrado» de un foro de carpinteros no se verificó |
| `fee-mensual` · contable | Praxium: PYME persona moral «$3,000-7,000»; mediana empresa «$8,000-15,000» | Praxium 2026 · verificada | 0.5–1.6 × vigente | 12,000 por una empresa | El caso queda arriba del rango PYME y dentro del de mediana empresa |

## Decidido el 2026-11-25: los rangos de la 0.3.0

Las nueve fuentes se volvieron a abrir el 2026-11-25, y las citas siguen ahí. De FRANdata se leyó además el promedio
por sector: va de 4.3 % (fotografía) a 10 % (servicios a empresas), y Health & Fitness está en 5.8 %.

| Palanca | Giro | Rango | De dónde sale |
|---|---|---|---|
| `participacion-virtual` | todos (política) | 0 a 1 % | El máximo de FAST. El piso 0 es no darla, porque aquí va encima de un fee |
| `regalia-red` | dental | 4.3 % a 10 % | El promedio por sector de FRANdata, del más bajo al más alto |
| `regalia-unidad` | dental | 4 % a 10 % | El arranque del ejemplo escalonado (4 %) y el sector más alto |
| `honorario-especialista` | dental | 28 % a 45 % | Cain Watters, de la práctica general más baja a la endodoncia más alta. Es referencia de EE. UU. |
| `fee-contable` | dental y software | 3 a 7 mil por empresa | Praxium, PYME persona moral |
| `fee-contable` | cocinas | 8 a 15 mil por empresa | Praxium, mediana empresa. El taller paga 12 mil, y su entrevista dice que otro despacho le cobraría 8 mil |
| `fee-marketing` | software | 8 a 25 mil al mes | Cronoshare |
| `rev-share` | software | 0 a 20 % | El 20 % de HubSpot es el techo |
| `comision-origen` | software | 0 a 15 % | El 15 % de Agorapulse es el techo |
| `comision-origen` | cocinas | 2 % a 10 % | Ethan Allen: 2 % a constructores, 7 % y 10 % a diseñadores |

Donde la fuente mide sobre otra base que el motor (las regalías y el rev share), la cifra se copia tal cual y la fuente
lo dice. Siguen con el supuesto del motor, sin fuente: el fee de TI (su fuente no dice si es al mes o un solo pago), el
factor de JV, el honorario de setup, el porcentaje de ingresos y su tope, el sueldo de director y el multiplicador de
la IP.

**El fee va por servicio.** La parte declara el servicio que presta y, si es el contable, cuántas empresas lleva: en
Ceiba 3, en la red dental 4 y en el taller 1. Un rango por empresa sin ese dato no se aplica, y la estrategia lo avisa.

### Antes y después (0.2.0 firmada contra 0.3.0 con la firma puesta en memoria)

- **Palancas sin fuente:** en Ceiba bajan de 21 a 12, en la red dental de 13 a 4 y en el taller de 4 a 1.
- **Ceiba:** la propuesta de hoy baja la comisión de origen a 7.5 % (antes 8.3 %). La opción que mejor aguanta sube el
  fee de Faro a 22 mil (antes 21 mil). Sigue sin recomendación, porque no se sabe el piso de sus seis aliados.
- **La red dental:**
  - La propuesta de hoy ya no sube el fee del contable a 23 mil, porque ese monto no es un paso de la búsqueda en el
    rango nuevo. Deja el arranque de Norte en 5 % (antes 3 %) y sube el multiplicador del efectivo a 3.
  - Con esa propuesta, las partes en banda pasan de 2/7/2 a 1/5/1 (base, conservador y agresivo).
  - El piso de los especialistas sube a 28 %, lo que cobran hoy, y su techo sigue en 33 o 34 % en el conservador.
  - Sigue sin recomendación: Norte queda bajo su piso en el conservador con todas las opciones.
- **El taller:**
  - La comisión de origen de su aliado tiene techo de 10 % (antes 19 %), y la propuesta de hoy la deja en 10 % (antes
    12.5 %). Con eso queda una parte menos en banda en el base.
  - El contable va de 8 a 15 mil. Su piso sigue en los 8 mil de su entrevista.
  - Con pesos (50 % el base, 20 % el conservador, 10 % el agresivo y 20 % sin el estudio), **se recomienda la de hoy, y
    ya no la que mejor aguanta el peor escenario.** Con los pesos de la prueba de la falla plantada (40/20/20/20), la
    falla sigue cambiando la recomendación.

## Lo que decide el laboratorio

**Decidido el 2026-11-22:** fee mensual partido por servicio, con el contable por empresa (punto 2, opción a);
especialistas dentales con la referencia de EE. UU. dicha como tal, y el dato mexicano en las primeras cinco
entrevistas (punto 3); bases distintas: la cifra se copia tal cual y el motivo dice que la base es otra (punto 4).
Lo que no tiene fuente sigue con el supuesto del motor (punto 5).

**Decidido el 2026-11-23:** multiplicadores, opción a. El catálogo 0.1.0 los fija como política: efectivo de 1 a 3 y
tiempo de 1.5 a 3, así que la proporción efectivo : tiempo va de 0.33 a 2 y la de Slicing Pie queda en el techo. La
IP sigue con el supuesto del motor. **Abrir el rango no cambia ninguna propuesta:** en las tres estrategias, la
búsqueda deja los mismos ajustes, la misma cap table y el mismo puente, y solo bajan en dos las palancas sin fuente
(Ceiba 23 → 21, la red dental 15 → 13, el taller 6 → 4). En Ceiba y en el taller la búsqueda baja el efectivo a 1,
el piso, con el tiempo en 2: proporción de **0.5**, al revés de Slicing Pie. Si el laboratorio quiere que el efectivo
pese más que el tiempo, lo que falta es subir el piso del efectivo (con el tiempo en 2, un piso de 2 da proporción 1),
no el techo. Las semillas de la capa semántica no cambian. La 0.1.0 la firmó el laboratorio el 2026-11-24.

**Decidido el 2026-11-24:** el tiempo queda fijo en 2, el de Slicing Pie para lo no monetario, y el efectivo va de 1
a 4, así que caben los números literales de Slicing Pie (4 : 2). La proporción efectivo : tiempo va de 0.5 a 2, y el
peso del dinero frente al tiempo lo pone solo el efectivo. Catálogo 0.1.1. **No cambia ninguna propuesta:** en las
tres estrategias la búsqueda deja los mismos ajustes, la misma cap table, el mismo puente y las mismas palancas sin
fuente (Ceiba 21, la red dental 13, el taller 4). Los tres casos ya traían el tiempo en 2 y la búsqueda nunca lo
movía; sigue bajando el efectivo a 1 en Ceiba y en el taller. El piso del efectivo, que es lo que haría pesar más el
dinero, sigue en 1. Las semillas de la capa semántica no cambian. La 0.1.1 la firmó el laboratorio el 2026-11-24.

1. **Multiplicadores.** Opción a: tomar la proporción de Slicing Pie y abrir el rango para que quepa (por ejemplo,
   efectivo hasta 3 con tiempo en 1.5). Opción b: dejarlos como política propia, con el motivo escrito en la
   fuente. En cualquiera de las dos, el catálogo debería fijar la **proporción**, porque el valor suelto no significa
   nada.
2. **Fee mensual.** Opción a: partir el tipo por servicio (`fee-contable`, `fee-marketing`, `fee-ti`) y fijar el
   contable **por empresa**, lo que es un cambio de código pequeño en `src/rangos.ts`. Opción b: dejar el rango
   relativo, que no tiene fuente de mercado y la estrategia lo seguirá diciendo.
3. **Especialistas dentales.** Tomar la referencia de EE. UU. diciendo que lo es, o esperar el dato mexicano. Las
   primeras cinco entrevistas (ERP-7) pueden preguntarlo.
4. **Bases distintas.** Para regalía y rev share: decidir si la cifra de la fuente se copia tal cual o se ajusta,
   porque lo cobrado es menor que la venta bruta.
5. **Lo que no tiene fuente** (`factor-jv`, `honorario-setup`, `pct-ingresos`, `tope-mensual`, el fee de
   ciberseguridad) sigue con el supuesto del motor, y la estrategia lo marca, o el laboratorio lo fija como política
   con su motivo.

Con esas decisiones, la versión 0.1.0 del catálogo se llena con estas fuentes, se corre el antes y el después de
las tres estrategias, y el laboratorio la firma.
