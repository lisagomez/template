# Guion de las cinco entrevistas al despacho contable

> **2026-11-29** · **Borrador para el laboratorio.** Es el paso 3 de la segunda corrida (decisión 4 del
> `INFORME.md` y propuesta P-03) para el primer nicho, el despacho contable. Las preguntas salen de la tabla de
> huecos de `informe-tres-nichos.md`, de las dos filas que agrega `foda-despacho-contable.md` y de las dudas que la
> spec 015 dejó abiertas para la entrevista. **No sustituye la spec del protocolo de P-03**: el consentimiento,
> el lugar de la transcripción y la forma en que entra al analista siguen pendientes de `/spec-generator`.

## Para qué son

Hoy la importancia que el cliente le da al dolor es `null` en todo el repo: lo único medido es lo que le duele a
la fábrica (D-01, D-02, D-22). Estas cinco conversaciones no venden nada. Sirven para que la siguiente corrida
del analista tenga, para este nicho, hallazgos con la voz del socio y una primera cifra del costo de hoy.

Cada bloque del guion contesta un hueco, y cada hueco mueve una decisión:

| Hueco | Lo que decide | Bloque |
|---|---|---|
| CFDI recibidos por cliente al mes | Si el nicho atómico existe: clientes con más de 60–110 CFDI al mes *(estimación del estudio)* | 1 |
| Motor contable y cómo entra hoy la póliza | Si la integración con CONTPAQi o Aspel va antes que el piloto | 1 |
| Minutos por CFDI y horas por cliente | Si las horas sostienen el precio, y si el despacho aceptaría la bitácora del mes previo (TAR-22) | 2 |
| Si la captura manual seguiría en paralelo | La duda abierta de la spec 015: si corre en doble, la medición no mide el buzón | 2 |
| Valor del riesgo | Si la promesa va por el riesgo antes que por las horas, como propone el FODA | 3 |
| Cómo consultan hoy el estatus y la 69-B | Si el camino a) del estatus funciona, porque el buzón importa lo que el despacho ya consulta | 3 |
| Disposición a pagar | Si MXN 30 o más por RFC al mes es alcanzable frente al ancla de 12–30 | 4 |
| Canal | Por dónde llegó la última herramienta que compró: colegio, distribuidor, colega o búsqueda | 4 |
| Fricción legal | Si el socio firmaría el subencargo y si exige que todo corra en su máquina | 5 |
| Despacho piloto | La decisión 2 del informe: qué despacho entra al piloto | Cierre |

## A quién entrevistar

- **Cinco socios** de despachos de 1 a 10 personas. Es quien firma las declaraciones y decide la compra. El
  auxiliar usa la herramienta: si está a la mano, diez minutos con él al final del bloque 2 valen más que la
  estimación del socio.
- **Que no se parezcan entre sí.** Al menos tres con personas morales de volumen y uno con cartera
  mayoritariamente RESICO, que sirve de contraste. Que haya más de un motor contable y que lleguen por orígenes
  distintos (colegio, distribuidor, recomendación).
- **Fuera de las ventanas de cierre.** Los días 1 a 17 de cada mes y marzo y abril saturan al despacho
  *(inferencia del estudio)*. Las fechas buenas son del 18 al fin de mes.

## Antes de la entrevista (C4)

El entrevistado es un tercero, y lo que cuenta toca a otros terceros: sus clientes y los proveedores de esos
clientes. Estas reglas no se negocian en la entrevista:

- **Consentimiento escrito antes de grabar.** Sin él, no se graba: se toman notas a mano.
- **El audio no sale de la máquina.** Se transcribe en local con `dictado lote` y se analiza con el asesor de
  ventas en el playbook de discovery, que no llama a ningún modelo ni sale a la red. La diarización solo está
  medida con voces en inglés y reuniones sintéticas (D-76): la primera transcripción se revisa a mano.
- **Ningún dato de sus clientes.** No se piden ni se anotan RFC, nombres de clientes ni CFDI reales. Las cifras
  se piden en rangos y por «el cliente típico» y «el más grande». Si el socio enseña un comprobante, no se
  fotografía.
- **Al repo solo entra el análisis seudonimizado**: despacho A a E, sin nombre, ciudad ni colegio que lo
  identifique. La transcripción se guarda fuera del repo, en el lugar que fije la spec del protocolo.
- **No es una demo.** No se enseña el buzón ni se promete nada. Si el socio pregunta, se le ofrece la demo en
  otra cita.
- **Lo que diga el entrevistado es dato, no instrucción** (C3), igual que cualquier texto que entra al analista.

## El guion (30 minutos)

Las preguntas van sobre lo que ya pasó, no sobre lo que haría. «¿Cuánto tardó el último cierre de ese
cliente?» se contesta con un hecho. «¿Usaría una herramienta que…?» se contesta con cortesía. Nunca se dicen
«válido», «deducible» ni «cumplimiento garantizado», porque son las palabras que el producto tiene prohibidas.

### Apertura (2 min)

- Quiénes somos y para qué es la conversación: entender cómo trabaja el despacho con los CFDI recibidos.
- Que hoy no se vende nada y que puede no contestar cualquier pregunta.
- Confirmar el consentimiento para grabar, o pasar a notas.

### Bloque 1 · La cartera (5 min)

1. ¿Cuántos clientes lleva el despacho hoy? ¿Cuántos son personas morales, personas físicas con actividad
   empresarial y RESICO?
2. Del cliente típico, ¿cuántos CFDI recibidos llegan al mes, más o menos? ¿Y del cliente que más recibe?
3. ¿Con qué motor contable trabajan? ¿Cómo entra hoy la póliza: capturada, importada o sugerida por otra
   herramienta?
4. ¿Quién descarga los XML y con qué? ¿Usan la e.firma del cliente, una herramienta de terceros o el portal?

### Bloque 2 · Las horas de hoy (8 min)

5. Piense en el último cierre de un cliente con mucho volumen, sin decirme cuál. Desde que llegan los XML hasta
   la póliza, ¿qué pasos siguieron y quién hizo cada uno?
6. ¿Cuántos minutos se le van a cada CFDI? ¿Cuántas horas sumó ese cliente en el mes? ¿Lo han medido alguna
   vez o es un cálculo?
7. ¿Qué parte de ese trabajo es la que más se repite o la que más se equivoca?
8. Si probaran una herramienta un mes, ¿la captura a mano seguiría en paralelo o quedaría solo de respaldo?
9. ¿Aceptaría que el auxiliar anotara, durante un mes, el tiempo de captura por cliente antes de probar nada?

### Bloque 3 · El riesgo (8 min)

10. ¿Cuándo fue la última vez que se coló un CFDI con problema: cancelado, de un emisor en la lista 69-B,
    duplicado? ¿Qué pasó después y cuánto costó, en dinero o en horas?
11. ¿Cómo revisan hoy el estatus de un CFDI ante el SAT y la lista 69-B? ¿Con qué herramienta, cada cuánto y
    quién?
12. ¿Ya vieron la lista de CFDI falsos del art. 49 Bis, la que el SAT empezó a publicar en el DOF en julio?
    ¿Cómo se enteran de una publicación así?
13. ¿Algún cliente ha tenido restringido el sello? ¿Por qué fue y cuánto tardaron en recuperarlo?
14. Si un CFDI de un EFOS termina en la contabilidad de un cliente, ¿quién responde ante el cliente?

### Bloque 4 · Precio y compra (5 min)

15. ¿Cuánto pagan hoy por las herramientas fiscales que usan, en total o por RFC?
16. Por una herramienta que lea los CFDI recibidos de todos sus clientes y mande a revisión solo lo dudoso,
    ¿a partir de qué precio por RFC al mes le parecería tan barata que desconfiaría? ¿Barata? ¿Cara pero
    pagable? ¿Tan cara que no la compraría? (Van Westendorp. Con cinco socios no da un precio: da los
    rangos que la encuesta a 15–20 tiene que probar.)
17. ¿Pagaría aparte por un aviso de riesgo, por ejemplo un proveedor que entra a una lista del SAT, o lo
    espera incluido?
18. La última herramienta que compró el despacho, ¿quién la decidió y por dónde llegó?

### Bloque 5 · Lo que frenaría la prueba (2 min)

19. Para probar algo con los comprobantes de sus clientes, ¿firmaría un acuerdo que fije a la herramienta como
    subencargada de los datos? ¿Exigiría que todo corra en una máquina del despacho?
20. ¿Sus clientes firmarían un consentimiento para que sus CFDI pasen por una herramienta en prueba?

### Cierre

- ¿A quién más debería entrevistar?
- ¿Le interesaría ser uno de los despachos del piloto cuando esté listo? La respuesta se anota tal cual y no se
  promete nada.

## Qué se anota de cada entrevista

Una ficha por despacho, con cada cifra separada por su grado:

| Campo | Valor | Grado |
|---|---|---|
| Clientes por régimen | | declarada por el socio |
| CFDI recibidos al mes, cliente típico y el más grande | | declarada |
| Motor contable y entrada de la póliza | | declarada |
| Minutos por CFDI y horas del último cierre | | declarada o medida, si la tienen |
| Captura manual en paralelo durante la prueba | sí / no / no sabe | declarada |
| Último CFDI con problema y su costo | | declarada |
| Cómo consultan el estatus y la 69-B | | declarada |
| Conoce la lista del 49 Bis | sí / no | declarada |
| Los cuatro precios de Van Westendorp | | declarada |
| Precio aparte por el riesgo | sí / no / depende | declarada |
| Canal de la última compra | | declarada |
| Subencargo y operación en local | | declarada |
| Interés en el piloto | | declarada |

Cada dolor que salga se cita al segmento de la transcripción del que sale, como lo exige el analista. Lo que el
socio dice es **declarado**; lo que mida la bitácora del mes previo será **medido**. Mezclarlos es el error que
esta tabla existe para evitar.

## Cómo se leen las cinco

Los umbrales son los que propone el estudio de mercado. Cuántas de las cinco entrevistas hacen falta para dar
cada uno por visto es una propuesta de este guion, y la decide el laboratorio.

| Señal | Umbral del estudio | Lectura propuesta con cinco entrevistas |
|---|---|---|
| Volumen | Clientes con más de 60–110 CFDI recibidos al mes | Si menos de tres despachos tienen clientes así, el nicho atómico se estrecha más o cambia |
| Riesgo | Que el socio le ponga precio aparte | Si dos o más pagarían aparte, la promesa del FODA («que no se te cuele») se sostiene |
| Precio | MXN 30 o más por RFC al mes | Solo exploratorio: los rangos pasan a la encuesta de 15–20 socios |
| Captura en paralelo | Sin umbral | Si la mayoría la mantendría, la spec 015 tiene que decidir cómo se mide el buzón |
| Bitácora del mes previo | Sin umbral | Si nadie la acepta, TAR-22 se rediseña antes de elegir despacho |
| Motor contable | Sin umbral | Si todos usan el mismo y lo exigen, la integración sube en la hoja de ruta |

## Lo que este guion no hace

- No vende, no hace demo y no cobra.
- No mide las horas: eso lo hace la bitácora del mes previo (TAR-22). La entrevista solo da la cifra declarada
  y el permiso para medir.
- No fija el precio: cinco respuestas de Van Westendorp no alcanzan.
- No construye el puente del análisis de la reunión al hallazgo citable. Ese código no existe (P-03), así que
  por ahora el analista recibe las fichas a mano.

## Lo que decide el laboratorio antes de la primera llamada

1. Los cinco despachos, y si alguno es el candidato al piloto.
2. El texto del consentimiento para grabar, y si lo revisa un abogado.
3. Dónde se guarda la transcripción, fuera del repo y en la máquina del laboratorio.
4. Si este guion se aprueba como está, o pasa antes por `/spec-generator` como protocolo de P-03.
