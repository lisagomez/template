# Amenazas fiscales y contables (México, noviembre de 2026) para (a) despachos contables de 1 a 10 personas y (b) una herramienta que ingiere los CFDI recibidos de sus pymes y manda los dudosos a una cola de revisión humana

> Convención de etiquetas en cada hallazgo:
> - **[NORMA]**: lo leí en el texto primario, con artículo exacto. Son dos textos: el decreto de reforma a la LISR (DOF 13-11-2026, PDF de la Cámara de Diputados) y el CFF compilado por Diputados ("Última reforma DOF 09-04-2026").
> - **[NORMA, vía secundaria]**: norma, regla de la RMF u oficio que reporta una fuente secundaria. No lo leí en el texto primario.
> - **[OFICIAL SAT]** / **[OFICIAL]**: página o comunicado de una autoridad (SAT, gob.mx, Secretaría de Economía) que no es norma.
> - **[INTERPRETACIÓN]**: lectura de despachos, consultoras, revistas gremiales o comentaristas.
> - **[MERCADO]**: prensa, blogs de proveedores, notas de producto.
> - **[NORMA GREMIAL]**: autorregulación del IMCP o el CINIF. No es ley.
>
> Esta nota no repite lo que ya cubre `regulacion.md`: CFF arts. 29, 29-A fr. IX, 113 Bis, 17-D, 17-F, 30, 52 (presunción) y 95 fr. VI y IX; web service v1.5; LFPDPPP 2025; cuarta modificación de la RMF 2026 en general; y la mención genérica del decreto LISR del 13-11-2026. Aquí agrego el texto de los arts. 78-A a 78-F y de los demás cambios a la LISR, la maquinaria del CFF que alcanza al receptor y al tercero, la revocación de PAC, las listas, la contabilidad electrónica, la caducidad, lo gremial y el mercado.
>
> Paquete 2027: incluye reformas a la LISR, a la Ley Federal de Derechos y a la Ley Aduanera, pero **no encontré una reforma al CFF para 2027** — [INTERPRETACIÓN, según la ficha de búsqueda] [Holland & Knight, 17-09-2026](https://www.hklaw.com/es/insights/publications/2026/09/impactos-fiscales-del-paquete-economico-2027-de-mexico); [Diputados, iniciativas del paquete 2027](https://www.diputados.gob.mx/PEF_2027/inicio.htm). El CFF vigente es el de la reforma DOF 07-11-2025, que entró en vigor en 2026. La última reforma compilada (DOF 09-04-2026) toca el art. 141 y una reforma de telecomunicaciones, no la materia de esta nota — [CFF compilado](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf).

---

## 1. Reforma a la LISR (DOF 13-11-2026): qué exigen los arts. 78-A a 78-F y los cambios a los arts. 25, 27, 28, 77 y 113-E, desde cuándo, a quién, y qué significa para el despacho y para la herramienta

### Takeaway
El "Mecanismo de Control de las Deducciones" (arts. 78-A a 78-F, vigente desde el 01-01-2027) solo alcanza a personas morales con más de **50 millones de pesos** de ingresos acumulables, y exceptúa a las que tienen menos de cinco ejercicios en el RFC. Casi ninguna pyme cliente de un despacho de 1 a 10 personas llega a ese tamaño. Para este nicho pesan más otros cambios del mismo decreto:
- **Anticipos (arts. 25 y 27 fr. XVIII):** el anticipo se deduce si se tiene su CFDI y, a más tardar el último día del ejercicio siguiente, el CFDI por el total. Esto obliga a casar CFDI entre ejercicios.
- **CUFIN (art. 77):** las partidas que "no cumplan con los requisitos fiscales" se restan de la utilidad fiscal neta. Un CFDI defectuoso pasa a costar también en dividendos.
- **Pagos al extranjero (art. 27 fr. V):** solo se deducen en el ejercicio en que se pagan y se entera la retención.
- **RESICO de personas físicas (arts. 113-E y 113-F):** el tope y la tabla suben a **5 millones de pesos**. Más clientes podrán tributar sin deducciones de ISR.

En conjunto, la reforma **sube la demanda** de una herramienta que revise los CFDI recibidos (anticipos, CUFIN), salvo en los clientes RESICO.

### Cited Findings
**Vigencia y alcance del decreto**
- [NORMA] El decreto se publicó en el DOF el viernes 13-11-2026. Fue aprobado por el Congreso el 03-11-2026 y expedido el 10-11-2026. "Único. El presente Decreto entrará en vigor el 1 de enero de 2027." — [Decreto LISR, DOF 13-11-2026 (Diputados)](https://www.diputados.gob.mx/LeyesBiblio/ref/lisr/LISR_ref09_13nov26.pdf)
- [NORMA] Artículo Primero del decreto:
  - Reforma los arts. 22, 27 fr. V (primer párrafo) y XVIII (segundo párrafo), 28 fr. XXXII, 77, 78, 113-E (con la TABLA MENSUAL), 113-F (TABLA ANUAL), 113-H fr. II, 147 fr. VII, 153 párrafo quinto, 206, 209 y 214.
  - Adiciona el art. 25 párrafo tercero, el art. 27 fr. XVIII párrafo cuarto y el Capítulo X del Título II (arts. 78-A a 78-F).
  - Deroga el art. 36 fr. III párrafo cuarto, el art. 74 párrafo segundo y el Capítulo VI del Título II (arts. 59 a 71, régimen opcional para grupos de sociedades).
  - Fuente: [Decreto LISR](https://www.diputados.gob.mx/LeyesBiblio/ref/lisr/LISR_ref09_13nov26.pdf)

**Mecanismo de Control (arts. 78-A a 78-F)**
- [NORMA] Art. 78-A: aplica a "las personas morales residentes en México que obtengan ingresos acumulables de los señalados en este Título superiores a 50 millones de pesos y determinen utilidad fiscal del ejercicio". La PTU se calcula "sin considerar los límites establecidos en el presente Capítulo". — [Decreto LISR](https://www.diputados.gob.mx/LeyesBiblio/ref/lisr/LISR_ref09_13nov26.pdf)
- [NORMA] Art. 78-B, límite de deducciones:
  - Si las deducciones autorizadas son **≤ ingresos acumulables × 0.9667**, el límite es **deducciones × 0.9900**.
  - Si son mayores, el límite es **ingresos × 0.9667**.
  - El excedente se disminuye "en los veinte ejercicios siguientes", actualizado.
  - Si no se disminuye pudiendo hacerlo, "perderá el derecho".
  - El derecho es personal e intransferible, incluso por fusión o escisión, y lo pendiente "no se considerará pérdida fiscal".
  - Fuente: [Decreto LISR](https://www.diputados.gob.mx/LeyesBiblio/ref/lisr/LISR_ref09_13nov26.pdf)
- [NORMA] Art. 78-C: las pérdidas de ejercicios anteriores se aplican hasta **utilidad fiscal (ya con el límite del 78-B) × 0.5000**; el remanente, en 20 ejercicios. Art. 78-D: el mismo 50 % rige en los pagos provisionales para quien tuvo más de 50 millones en el ejercicio anterior. — [Decreto LISR](https://www.diputados.gob.mx/LeyesBiblio/ref/lisr/LISR_ref09_13nov26.pdf)
- [NORMA] Art. 78-E, excepciones:
  - coordinados, AGAPES, maquila (salvo enajenaciones nacionales) y quiebra;
  - beneficios de deducción inmediata o adicional, respecto del beneficio;
  - **contribuyentes con "menos de cinco ejercicios fiscales de haber obtenido su inscripción en el Registro Federal de Contribuyentes"**, salvo que la empresa reciba los activos o la clientela de otra con los mismos socios, y con facultad de la autoridad para desconocer reestructuras hechas para aprovechar la excepción;
  - fusionadas o escindidas dentro de ese plazo, aseguradoras y expendios de gasolina y diésel con permiso.
  - El art. 78-F faculta al SAT a emitir reglas.
  - Fuente: [Decreto LISR](https://www.diputados.gob.mx/LeyesBiblio/ref/lisr/LISR_ref09_13nov26.pdf)
- [NORMA] Transitorio Segundo fr. I: en los pagos provisionales de **2027**, la persona moral que en su última anual tuvo más de 50 millones multiplica su coeficiente de utilidad **por 1.0658** si sus deducciones fueron ≤ 0.9667 de los ingresos, o **por 2.6162** si fueron mayores. Además, limita las pérdidas en los provisionales al 0.5000 de la utilidad. Fr. III: el capítulo se aplica a las fusiones y escisiones "a partir del 8 de septiembre de 2026". Fr. V: los grupos de sociedades se desintegran el 01-01-2027 y el impuesto diferido se paga a más tardar el 31-12-2027 (el del tercer ejercicio anterior, el 31-03-2027). — [Decreto LISR](https://www.diputados.gob.mx/LeyesBiblio/ref/lisr/LISR_ref09_13nov26.pdf)

**Cambios que sí tocan a la pyme típica**
- [NORMA] Art. 25, nuevo párrafo tercero: "Tratándose de anticipos por la prestación de servicios y el otorgamiento del uso o goce temporal de bienes, la deducción procederá únicamente en el ejercicio en que se preste el servicio o transcurra el periodo de uso o goce". Cuando abarca más de un ejercicio, procede "solo en la parte efectivamente recibida u otorgada". — [Decreto LISR](https://www.diputados.gob.mx/LeyesBiblio/ref/lisr/LISR_ref09_13nov26.pdf)
- [NORMA] Art. 27 fr. XVIII, segundo párrafo reformado: los anticipos por los gastos del art. 25 fr. III "serán deducibles en el ejercicio en el que se efectúen, siempre que se cuente con el comprobante fiscal del anticipo en el mismo ejercicio en el que se pagó y con el comprobante fiscal que ampare la totalidad de la operación por la que se efectuó el anticipo, a más tardar el último día del ejercicio siguiente". El nuevo párrafo cuarto mantiene la exigencia de ambos comprobantes también para los anticipos del art. 25 párrafo tercero. — [Decreto LISR](https://www.diputados.gob.mx/LeyesBiblio/ref/lisr/LISR_ref09_13nov26.pdf)
- [NORMA] Art. 27 fr. V (y art. 147 fr. VII para personas físicas): los pagos al extranjero "sólo se podrán deducir en el ejercicio en el que se pague la contraprestación y se entere la retención" del art. 153 párrafo quinto, y siempre que se cumpla con la información del art. 76. El art. 153 párrafo quinto obliga al retenedor a enterar "en la fecha de la exigibilidad, del devengo o al momento en que efectúe el pago, lo que suceda primero". — [Decreto LISR](https://www.diputados.gob.mx/LeyesBiblio/ref/lisr/LISR_ref09_13nov26.pdf)
- [NORMA] Art. 28 fr. XXXII: no son deducibles "Los intereses netos del ejercicio que excedan del monto que resulte de multiplicar la utilidad fiscal ajustada por el 20%". — [Decreto LISR](https://www.diputados.gob.mx/LeyesBiblio/ref/lisr/LISR_ref09_13nov26.pdf). IDC reporta que antes era el 30 % ([IDC, 13-11-2026](https://idconline.mx/fiscal-contable/2026/11/13/reforma-lisr-2027-en-el-dof-impacto-y-entrada-en-vigor), citado en `regulacion.md`).
- [NORMA] Art. 77, párrafo tercero fr. II, y párrafo quinto: en el cálculo de la utilidad fiscal neta y en la disminución de CUFIN se restan las partidas no deducibles, "así como aquellas que no cumplan con los requisitos fiscales previstos en las disposiciones aplicables". — [Decreto LISR](https://www.diputados.gob.mx/LeyesBiblio/ref/lisr/LISR_ref09_13nov26.pdf)
- [NORMA] RESICO de personas físicas, art. 113-E:
  - Puede optar por el régimen quien en el ejercicio anterior no haya excedido "cinco millones de pesos", y lo pierde al excederlos en el año.
  - TABLA MENSUAL: hasta $25,000, 1.00 %; hasta $50,000, 1.10 %; hasta $83,333.33, 1.50 %; hasta $208,333.33, 2.00 %; **hasta $5,000,000.00, 2.50 %**.
  - El art. 113-F (TABLA ANUAL, "Hasta 5,000,000.00 2.50%") y el art. 113-H fr. II ("cinco millones") se alinean con ese tope.
  - El mismo párrafo dice que la autoridad "podrá asignar al contribuyente el régimen que le corresponda, sin que medie solicitud del contribuyente".
  - Fuente: [Decreto LISR](https://www.diputados.gob.mx/LeyesBiblio/ref/lisr/LISR_ref09_13nov26.pdf)
- [NORMA] Transitorio Tercero, apartado A fr. I ("Plan México"):
  - Estímulo optativo de deducción inmediata de bienes nuevos de activo fijo adquiridos del 01-01-2027 al 30-09-2030.
  - Requisitos: buzón tributario habilitado (CFF art. 17-K), opinión de cumplimiento positiva (art. 32-D) y constancia del Comité de Evaluación.
  - Obliga a llevar "un registro específico de las inversiones" con la documentación comprobatoria, el tipo de bien, el proceso en que se usa, el porcentaje, el ejercicio y la fecha de baja.
  - Fuente: [Decreto LISR](https://www.diputados.gob.mx/LeyesBiblio/ref/lisr/LISR_ref09_13nov26.pdf)

### Inferences
- **Mecanismo 78-A a 78-F → golpea poco al nicho.** A quién golpea: personas morales con más de 50 millones de ingresos y más de cinco años en el RFC; algún cliente mediano del despacho. Desde el 01-01-2027, y en 2027 ya con los provisionales (factor 1.0658 o 2.6162). Para el despacho es más cálculo y más asesoría en esos pocos clientes. Para la herramienta es **neutral**: el tope se aplica al total de las deducciones, no a cada CFDI.
- **Anticipos entre ejercicios (arts. 25 y 27 fr. XVIII) → sube la demanda.** El despacho tendrá que **rastrear cada CFDI de anticipo recibido y verificar que llegue el CFDI del total a más tardar el 31-12 del año siguiente**. Si no llega, la deducción del anticipo pierde soporte. Es una tarea de casar CFDI entre periodos que una cola de "anticipo sin CFDI final" resuelve sin emitir veredicto. Golpea a pymes y despacho desde los anticipos que se paguen en 2027.
- **CUFIN (art. 77) → sube la demanda.** Desde el ejercicio 2027, cada gasto con CFDI que no cumple requisitos ya no solo es no deducible: también reduce la CUFIN, y eso encarece los dividendos que reparta la persona moral. Sube el costo de **no detectar** un CFDI defectuoso, y con él el valor de la cola.
- **Pagos al extranjero (art. 27 fr. V) → neutral o ligera demanda.** Golpea a pymes que importan servicios, como software y publicidad digital. La deducción depende de un entero de retención que no está en el CFDI recibido; muchas veces ni hay CFDI, sino factura extranjera. La herramienta solo puede marcar "pago al extranjero sin evidencia de retención".
- **RESICO de personas físicas a 5 millones → amenaza parcial para la herramienta.** Golpea a la herramienta y al despacho a la vez. Más personas físicas podrán quedarse en un régimen que paga ISR sobre ingresos cobrados, sin deducciones, y para ese cliente la revisión de deducibilidad de ISR pierde valor. Los CFDI recibidos le siguen importando para el IVA acreditable, inferencia mía porque el decreto no toca la LIVA. Para el despacho, el cliente RESICO paga una iguala baja (sección 11), lo que empuja hacia abajo el precio por RFC que tolerará pagar.
- **Desde cuándo:** todo rige desde el 01-01-2027. La RMF 2027, que debería salir hacia fines de diciembre de 2026 (inferencia por la cadencia anual), traerá las reglas del art. 78-F y las del Plan México. Habrá otra ola de cambios de reglas en enero de 2027.

### Gaps
- No verifiqué en el texto primario el tope anterior del RESICO de personas físicas. La cifra de 3.5 millones que suele citarse no la releí en esta sesión, así que no la afirmo.
- No encontré todavía reglas del SAT (art. 78-F) ni análisis de firmas sobre cómo documentar el par anticipo + CFDI del total.
- No leí la LIVA. El impacto del RESICO en el IVA acreditable es inferencia.

---

## 2. Paquete CFF 2026: ¿hay responsabilidad nueva para contadores, asesores o terceros que participan en el uso de CFDI falsos? (arts. 26, 89-90, 95, 113 Bis, 49 Bis, 52, 91-A/B, 197-202)

### Takeaway
El CFF vigente **no hace al contador externo responsable solidario** del impuesto de su cliente: el art. 26 no tiene ninguna fracción para asesores o contadores. Sí lo expone por tres vías, todas leídas en el texto:
- **Infracción de tercero (art. 89):** asesorar para omitir o "colaborar en la… inscripción de cuentas, asientos o datos falsos en la contabilidad". Multa de **$79,130 a $124,380**, más un agravante.
- **Vía penal:** art. 95 y art. 113 Bis, más el art. 49 Bis fr. XI, que manda proceder penalmente "contra cualquier actividad relacionada con comprobantes fiscales falsos".
- **Dictamen:** para el contador público inscrito que dictamina, amonestación, suspensión de hasta 3 años o cancelación del registro (arts. 52 y 91-A/B).

Un despacho que solo lleva contabilidad y cumplimiento no es "asesor fiscal" de esquemas reportables (arts. 197-202), salvo que diseñe o ponga a disposición el esquema.

### Cited Findings
- [NORMA] Art. 26 (responsables solidarios), fracciones I a XIX: retenedores, liquidadores y síndicos, directores y gerentes, adquirentes de negociaciones, representantes de no residentes, socios o accionistas, escindidas, quienes reciben servicios de personal (fr. XVI) y otros. **Ninguna fracción alcanza al contador o al asesor fiscal externo.** Revisé las fracciones del texto compilado. — [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)
- [NORMA] Art. 89, "infracciones cuya responsabilidad recae sobre terceros":
  - "I. Asesorar, aconsejar o prestar servicios para omitir total o parcialmente el pago de alguna contribución en contravención a las disposiciones fiscales."
  - "II. Colaborar en la alteración o la inscripción de cuentas, asientos o datos falsos en la contabilidad o en los documentos que se expidan."
  - "III. Ser cómplice en cualquier forma no prevista…"
  - "IV. Al que permita o publique… anuncios para la adquisición o enajenación de comprobantes fiscales que amparen operaciones inexistentes, falsas o actos jurídicos simulados."
  - No se incurre en la fr. I si se manifiesta por escrito que el criterio es diverso al de la autoridad.
  - Fuente: [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)
- [NORMA] Art. 90: multa de **$79,130.00 a $124,380.00** por las infracciones del art. 89 (actualizada DOF 28-12-2025). Si la asesoría es diversa a los criterios publicados por la autoridad, la multa sube "de un 10% a un 20% del monto de la contribución omitida, sin que dicho aumento exceda del doble de los honorarios cobrados". — [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)
- [NORMA] Art. 49 Bis fr. XI (adicionado DOF 07-11-2025): "La Secretaría de Hacienda y Crédito Público procederá penalmente contra cualquier actividad relacionada con comprobantes fiscales falsos, en términos de lo dispuesto en el artículo 113 Bis de este Código." — [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf). El art. 113 Bis ("dé efectos fiscales a comprobantes fiscales falsos", de 2 a 9 años) y el art. 95 fr. VI y IX ya están en `regulacion.md`.
- [NORMA] Art. 52, para el dictamen:
  - Fr. III, párrafo reformado DOF 07-11-2025: "Cuando derivado de la elaboración del dictamen el contador público inscrito tenga conocimiento de que el contribuyente ha incumplido con las disposiciones fiscales y aduaneras, deberá informarlo a la autoridad fiscal" conforme a reglas del SAT.
  - Si el contador no cumple, la autoridad "exhortará o amonestará… o suspenderá hasta por tres años los efectos de su registro".
  - Si hay reincidencia, si el contador "hubiere participado en la comisión de un delito de carácter fiscal" o si no exhibe sus papeles de trabajo, "se procederá a la cancelación definitiva de dicho registro".
  - Fuente: [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)
- [NORMA] Art. 91-A: es infracción del contador que dictamina no observar en el informe la omisión de contribuciones que la autoridad determine en resolución firme, u omitir denunciar incumplimientos o conductas que puedan ser delito. No se incurre si la omisión no supera el 10 % de las contribuciones recaudadas, retenidas o trasladadas, o el 15 % de las propias. Art. 91-B: suspensión del registro "por un periodo de tres años". — [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)
- [NORMA] Art. 32-A: el dictamen es optativo para personas físicas con actividad empresarial y personas morales con ingresos de más de $157,785,270.00, activo de más de $124,650,380.00 o al menos 300 trabajadores. Es obligatorio para ciertas personas morales del Título II por encima de un umbral de ingresos que no transcribí. — [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)
- [NORMA] Art. 197: "asesor fiscal" es "cualquier persona física o moral que, en el curso ordinario de su actividad realice actividades de asesoría fiscal, y sea responsable o esté involucrada en el diseño, comercialización, organización, implementación o administración de la totalidad de un esquema reportable o quien pone a disposición la totalidad de un esquema reportable para su implementación por parte de un tercero". El art. 82-A enumera sus infracciones: no revelar, revelar incompleto, no dar el número de identificación al contribuyente, no presentar la informativa con la lista de clientes asesorados, entre otras. — [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)
- [NORMA, vía secundaria] Código Civil Federal, art. 2615: "El que preste servicios profesionales, sólo es responsable, hacia las personas a quienes sirve, por negligencia, impericia o dolo, sin perjuicio de las penas que merezca en caso de delito." — [Justia, CCF, Libro Cuarto, Título Décimo, Capítulo II](https://mexico.justia.com/federales/codigos/codigo-civil-federal/libro-cuarto/parte-segunda/titulo-decimo/capitulo-ii/)

### Inferences
- **Responsabilidad del despacho cuando un CFDI de su cliente resulta falso.** Golpea al despacho. Si la operación era inexistente, el cliente responde en lo administrativo, con multas y pérdida de la deducción (sección 7) y la restricción del CSD (sección 3), y en lo penal (art. 113 Bis). El despacho que la registró sin saberlo no es responsable solidario (art. 26). Su exposición real es triple:
  - (i) la infracción del art. 89 fr. II si "colaboró" en asientos falsos;
  - (ii) la vía penal (arts. 95 fr. IX y 113 Bis) si se prueba dolo o participación;
  - (iii) la responsabilidad civil frente a su propio cliente por negligencia o impericia (CCF art. 2615): por ejemplo, haber registrado un CFDI cuyo emisor ya estaba en la lista definitiva del art. 69-B.

  Rige desde 2026, con la reforma DOF 07-11-2025. El riesgo (iii) es el más probable para un despacho pequeño, y es el que la herramienta reduce. **Sube la demanda**: una bitácora de "qué se revisó, cuándo y contra qué lista" es evidencia de diligencia.
- **La herramienta y la figura de "asesor fiscal".** La herramienta no emite veredicto de deducibilidad ni diseña esquemas, y con ese diseño queda lejos de los arts. 89 fr. I y 197. Si algún día "aconsejara" deducir, el art. 89 da la defensa de advertir por escrito que el criterio puede diferir del de la autoridad. Es inferencia: no hay criterio ni tesis sobre software. Para el proveedor, lo que está **pensado como diseño** es una protección. Si se rompe, es una amenaza.
- **Contador público inscrito.** El deber de informar incumplimientos (art. 52 fr. III) y las sanciones de los arts. 91-A/B solo pesan en dictámenes. Los umbrales del art. 32-A dejan fuera a casi todas las pymes del nicho. Es amenaza menor y focalizada, salvo para el despacho que también dictamina.

### Gaps
- No encontré tesis, criterio del SAT ni análisis de firmas, en esta sesión, que diga si el contador externo que captura y declara un CFDI falso "da efectos fiscales" en el sentido del art. 113 Bis. Es la pregunta jurídica clave para el nicho y queda sin respuesta.
- No transcribí el umbral exacto del dictamen obligatorio (art. 32-A, segundo párrafo).
- No revisé el Reglamento del CFF ni las reglas del SAT que desarrollan el deber de informar del art. 52 fr. III.

---

## 3. Fiscalización del SAT en 2025-2026: Plan Maestro, revisiones electrónicas, analítica e IA, restricción y cancelación de CSD (arts. 17-H y 17-H Bis), listas 69-B, 49 Bis y 69-B Bis, y buzón tributario

### Takeaway
La herramienta de fiscalización que más le duele a una pyme es la **restricción del CSD**, porque la deja sin poder facturar. Desde la reforma DOF 07-11-2025, el art. 17-H Bis la permite por tres causas:
- discrepancias entre lo declarado y los CFDI o los estados de cuenta (fr. VII);
- **cualquier infracción de los arts. 79, 81 y 83**, que incluyen no enviar la contabilidad electrónica y los asientos inexactos (fr. IX);
- **no revertir en 30 días naturales los efectos de CFDI declarados falsos** (fr. XIV).

Además, desde el **10-07-2026** existe una **tercera lista**, la de emisores con CFDI declarados falsos del art. 49 Bis, que el SAT publica en el DOF y que no aparece en su portal de datos abiertos. El Plan Maestro 2026 (26-01-2026) apunta a compradores y vendedores de facturas falsas y a la selección por criterios y datos. No encontré cifras oficiales de uso de IA.

### Cited Findings
**Restricción y cancelación de CSD**
- [NORMA] El art. 17-H Bis permite "restringir temporalmente" el CSD, entre otras causas, cuando la autoridad:
  - (fr. I, reformada DOF 07-11-2025) detecta la omisión de la anual o de dos o más provisionales o definitivas; en RESICO de personas físicas, tres o más pagos mensuales;
  - (fr. VII, reformada DOF 07-11-2025) detecta que lo declarado "no concuerde con los ingresos o valor de actos o actividades señalados en los comprobantes fiscales digitales por Internet, sus complementos de pago o estados de cuenta… bancarios";
  - (fr. VIII) detecta que los medios de contacto del buzón tributario "no son correctos o auténticos";
  - (fr. IX, reformada DOF 07-11-2025) detecta "la comisión de una o más de las conductas infractoras establecidas en los artículos 79, 81 y 83 de este ordenamiento… y la conducta sea realizada por el contribuyente titular";
  - (fr. XII, adicionada DOF 07-11-2025) detecta créditos firmes no pagados cuando el contribuyente facturó más de cuatro veces su monto;
  - (fr. XIII, adicionada DOF 07-11-2025) detecta CFDI sin la clave de ingreso en el tipo de comprobante, o el permiso de combustibles;
  - (**fr. XIV, adicionada DOF 07-11-2025**) detecta "que los contribuyentes que recibieron los comprobantes… a que se refiere la fracción X del artículo 49 Bis… no corrigieron su situación fiscal dentro del plazo establecido".
  - Fuente: [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)
- [NORMA] Procedimiento del art. 17-H Bis:
  - Aclaración en "un plazo no mayor a cuarenta días hábiles", con restablecimiento "al día siguiente al de la solicitud" y resolución en diez días.
  - Requerimiento de información en 5 días y prórroga única de 5 días.
  - Si no se subsana, o vencen los 40 días sin solicitud, "las autoridades fiscales procederán a dejar sin efectos los certificados".
  - La fr. V conserva la causa del receptor del art. 69-B, párrafo octavo, que no acreditó la operación ni corrigió.
  - Fuente: [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)
- [NORMA] Art. 17-J: el titular del certificado debe "establecer los medios razonables para evitar la utilización no autorizada de los datos de creación de la firma" y "será responsable de las consecuencias jurídicas" de no hacerlo. — [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)

**Procedimiento y lista del art. 49 Bis (CFDI falsos)**
- [NORMA] Art. 49 Bis (adicionado DOF 07-11-2025):
  - La visita suspende la emisión de CFDI desde la notificación (fr. I).
  - El visitado tiene 5 días hábiles de prueba (fr. V), y la autoridad 15 días hábiles para resolver (fr. VIII). El procedimiento dura como máximo 24 días hábiles (fr. IX).
  - Si el visitado no desvirtúa, los CFDI "se consideran falsos con efectos generales" y "las operaciones contenidas en los mismos no producen ni produjeron efecto fiscal alguno".
  - Fr. X: nombre y RFC "serán publicados en el Portal del Servicio de Administración Tributaria y en el Diario Oficial de la Federación dentro de los cuarenta y cinco días hábiles siguientes". Los receptores "reviertan el efecto fiscal… a través de la presentación de una declaración complementaria, para lo cual contarán con un plazo de **treinta días naturales a partir de la publicación en el Diario Oficial**". Si no lo hacen, se les restringe el CSD (art. 17-H Bis fr. XIV).
  - Fuente: [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)
- [NORMA, vía secundaria] La primera publicación en el DOF fue el **10-07-2026**: tres oficios (500-05-00-00-00-2026-21169 del 16-06-2026, -16368 del 15-06-2026 y -16393 del 12-06-2026), con tres contribuyentes. IDC subraya que la fr. X "no contempla expresamente un plazo para que los receptores acudan ante el SAT" a demostrar la materialidad, a diferencia del art. 69-B. — [IDC, 14-07-2026](https://idconline.mx/fiscal-contable/2026/07/14/primera-lista-sat-de-cfdi-falsos-receptores-deben-corregirse); coincide [El Contribuyente, 07-2026](https://www.elcontribuyente.mx/2026/07/sat-estrena-las-auditorias-expres-publica-primeros-contribuyentes-con-facturas-falsas/). Hay oficios posteriores, como el 500-05-00-00-00-2026-21471, según la ficha de búsqueda de [Siempre al Día](https://siemprealdia.co/mexico/fiscal/cfdi-falsos/). No conté el total publicado a noviembre.
- [INTERPRETACIÓN] Un contribuyente puede no estar en el listado del art. 69-B y "aun así, contar con una determinación firme por el 49-Bis": hay que vigilar ambas listas. — [Gomsa, boletín](https://www.gomsa.com/publicaciones/GO-Boletin-Importancia.Verificar.listados.SAT.pdf)

**Listas 69-B y 69-B Bis**
- [NORMA] Art. 69-B:
  - El presunto tiene 15 días para aportar pruebas y la autoridad 50 días para resolver.
  - El listado definitivo se publica en el DOF y en la página del SAT, "en ningún caso… antes de los treinta días posteriores a la notificación". Los desvirtuados se publican "trimestralmente".
  - Los receptores "contarán con treinta días siguientes al de la citada publicación para acreditar… que efectivamente adquirieron los bienes o recibieron los servicios" o corregirse.
  - Fuente: [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)
- [NORMA] **Corrección al planteamiento:** el art. 69-B Bis no es la lista de EDOS. Regula la "transmisión indebida del derecho a disminuir pérdidas fiscales" en reestructuras, escisiones, fusiones o cambios de accionistas. Es poco relevante para la pyme típica. "EDOS" es el nombre informal del receptor del art. 69-B. — [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)
- [OFICIAL SAT] El portal de datos abiertos publica en CSV el art. 69-B (listado completo, definitivos, desvirtuados, presuntos, sentencias favorables), con "Información actualizada al 31 de octubre de 2026". El art. 69-B Bis aparece actualizado al 09-10-2026 y el art. 69 (no localizados, firmes, CSD sin efectos, etc.) al 01-10-2026. **No hay un conjunto de datos de la lista del art. 49 Bis** y no se declara una frecuencia de actualización. — [SAT, Contribuyentes publicados](https://www.sat.gob.mx/minisitio/DatosAbiertos/contribuyentes_publicados.html)
- [MERCADO] Las publicaciones de definitivos del art. 69-B en el DOF son frecuentes:
  - el 09-10-2026, dos listas con 120 contribuyentes según [El Cronista](https://www.cronista.com/en/finance/confirmed-the-government-goes-after-tax-fraud-and-publishes-a-list-with-the-names-of-taxpayers-who-issued-fake-invoices/);
  - el 06-11-2026, dos listas con 92 contribuyentes según [ContadorMx](https://contadormx.com/?p=66714);
  - en junio y julio de 2026, otros oficios según la ficha de búsqueda.
  - Las cifras vienen de fichas de búsqueda y no las verifiqué en el DOF.

**Plan Maestro 2026, analítica e IA**
- [MERCADO] El SAT presentó el Plan Maestro 2026 el **26-01-2026**, con tres ejes: atención, fiscalización "clara" y combate a factureras. Persigue a compradores y vendedores de facturas falsas. A diferencia de planes anteriores, fija criterios de selección en lugar de sectores, y la meta de recaudación es de 5.8 billones de pesos. — [Expansión, 26-01-2026](https://expansion.mx/economia/2026/01/26/sat-plan-maestro-2026); [Bloomberg Línea](https://www.bloomberglinea.com/latinoamerica/mexico/sat-perseguira-a-compradores-y-vendedores-de-facturas-falsas-en-2026/); [Infobae, 26-01-2026](https://www.infobae.com/mexico/2026/01/26/sat-presenta-plan-maestro-2026-para-mejorar-atencion-y-combatir-facturas-falsas/)
- [INTERPRETACIÓN] Siempre al Día cuenta 12 criterios objetivos de selección y publica una guía de lo que el contador debe revisar en cada cliente — [Siempre al Día](https://siemprealdia.co/mexico/fiscal/plan-maestro-2026-del-sat/). Greenberg Traurig publicó una alerta, de la que solo vi la ficha — [GT Law, 01-2026](https://www.gtlaw.com/en/insights/2026/01/alerta-plan-maestro-2026). Según expertos, no habrá visitas masivas casa por casa — [Infobae, 20-06-2026](https://www.infobae.com/mexico/2026/06/20/el-sat-visitara-casas-y-negocios-en-2026-lo-que-realmente-dice-el-plan-de-fiscalizacion/).
- [MERCADO] Expansión afirma, sin citar documento del SAT, que la autoridad "ya utiliza herramientas de inteligencia artificial y modelos predictivos". Reporta 30,368 millones de pesos recaudados por multas al cierre de 2025, unas tres veces lo de 2019, también sin fuente oficial. Cita a Cynthia Peña, de ESTELA, un proveedor: las auditorías "ya no" son aleatorias, sino por patrones. — [Expansión, 17-02-2026](https://expansion.mx/economia/2026/02/17/sat-es-mas-analitico-y-menos-aleatorio-para-auditar-2026)
- [MERCADO, sin fuente oficial] Un blog de Alegra afirma que el 40 % de las cartas invitación sin respuesta se vuelve requerimiento, y que el 25 % de estos termina en auditoría electrónica — [Alegra](https://blog.alegra.com/mexico/inteligencia-artificial-en-el-sat/). Un titular de Publimetro habla de "194 millones de alertas fiscales en cinco meses" — [Publimetro, 24-06-2026](https://www.publimetro.com.mx/noticias/2026/06/24/sat-desata-miedo-194-millones-de-alertas-fiscales-en-cinco-meses/). No pude verificar ninguna de las dos cifras.
- [NORMA, vía secundaria] La cuarta modificación de la RMF 2026 (DOF 30-10-2026), en su Transitorio Trigésimo, abre un esquema de **pagos a cuenta** (regla 2.1.49, ficha 54/CFF) para quien recibió cartas invitación o requerimientos de vigilancia por diferencias, y aclara que "no limita las facultades del SAT". — [El Contribuyente, 11-2026](https://www.elcontribuyente.mx/2026/11/miscelanea-fiscal-2026-cambios-en-rfc-cfdi-contabilidad-y-adeudos/)
- [NORMA] Revisión electrónica (art. 53-B), leída en fragmentos: el contribuyente tiene 15 días para responder a la resolución provisional; la autoridad, un "plazo máximo de cuarenta días" para la resolución, y el procedimiento tiene un tope de seis meses desde la notificación. — [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)

**Buzón tributario**
- [NORMA] Art. 86-C: es infracción "no habilitar el buzón tributario, no registrar o no mantener actualizados los medios de contacto". Art. 86-D: multa de **$3,850.00 a $11,540.00**. Además, los medios de contacto incorrectos son causa de restricción del CSD (art. 17-H Bis fr. VIII). — [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)

### Inferences
| Amenaza | A quién golpea | Desde | ¿Amenaza a la herramienta o demanda? |
|---|---|---|---|
| Restricción del CSD por discrepancias entre lo declarado y los CFDI (17-H Bis VII) | Pyme (deja de facturar) y despacho (urgencia, desgaste del cliente) | Redacción vigente desde el 01-01-2026 | **Demanda**: conciliar CFDI contra lo declarado antes de presentar |
| Restricción del CSD por infracciones de los arts. 79, 81 y 83 (17-H Bis IX): errores de contabilidad o de declaraciones informativas | Pyme y despacho: un error operativo del despacho puede dejar al cliente sin facturar | Redacción reformada DOF 07-11-2025 (vigente en 2026). Qué parte es nueva no lo verifiqué | **Demanda** fuerte |
| Lista del art. 49 Bis: 30 días naturales para complementaria, sin plazo para probar materialidad, y luego restricción del CSD (17-H Bis XIV) | Pyme receptora y despacho (complementarias en 30 días) | Norma desde el 01-01-2026; primera lista el 10-07-2026 | **Demanda**: vigilar el DOF y casar RFC contra todo el histórico recibido. El SAT no la da en CSV, y es un hueco que la herramienta puede llenar |
| Definitivos del art. 69-B publicados con frecuencia | Pyme receptora | Vigente; publicaciones casi mensuales en 2026 | **Demanda**, aunque el chequeo contra el CSV ya es commodity (sección 6) |
| Selección por datos e IA (Plan Maestro 2026) | Pyme y despacho | 2026 | **Demanda**: el error deja de "pasar desapercibido" |
| Buzón tributario sin actualizar | Pyme (multa y causa de restricción) | Vigente | Neutral para la herramienta |

- El **plazo corto sin derecho a probar** del art. 49 Bis cambia el trabajo del despacho. Ante el art. 69-B se defendía la materialidad. Ante el art. 49 Bis, el camino que da la ley es revertir en 30 días naturales. Sin defensa en ese plazo, pierde valor tener el expediente de materialidad y gana valor **enterarse a tiempo**. Una alerta "este emisor salió hoy en el DOF por art. 49 Bis; afecta N CFDI de 3 clientes" es el caso de uso más defendible de la herramienta.

### Gaps
- No leí el texto oficial del Plan Maestro 2026 en sat.gob.mx o gob.mx, solo prensa.
- No encontré cifras oficiales del SAT sobre cartas invitación, revisiones electrónicas, restricciones de CSD en 2026 ni uso de IA. Las medirían el informe tributario y de gestión trimestral del SAT o una solicitud de transparencia.
- No conté cuántos oficios del art. 49 Bis se publicaron entre julio y noviembre de 2026. Habría que buscar en el DOF por "500-05-00-00-00-2026".
- No verifiqué si el SAT publica la lista del art. 49 Bis en algún portal distinto del de datos abiertos, como exige la fr. X ("Portal del Servicio de Administración Tributaria").

---

## 4. Revocación de autorizaciones de PAC (octubre-noviembre de 2026): cuántas, qué fechas, y qué pasa con los CFDI que timbraron

### Takeaway
El dato oficial es el **Comunicado No. 121 del 18-10-2026** de la Secretaría Anticorrupción y Buen Gobierno, publicado en gob.mx. Una auditoría del OIC en el SAT revisó a **7 PAC** que validan "aproximadamente el 20.53 % de la facturación nacional": **5 ya revocados y 2 en procedimiento**. Los nombres solo los da la prensa especializada. **No encontré revocaciones adicionales en noviembre de 2026.** Ninguna fuente oficial que leí dice qué pasa con los CFDI ya timbrados. La prensa sostiene que no pierden validez automáticamente, y describe una transición de 30 + 60 días naturales (regla 2.7.2.12 de la RMF 2026).

### Cited Findings
- [OFICIAL] Comunicado No. 121, 18-10-2026: el Órgano Interno de Control en el SAT auditó la supervisión de 7 proveedores que "validan aproximadamente el 20.53 % de la facturación nacional". La autoridad fiscal revocó 5 autorizaciones y sigue el procedimiento de otras 2. El comunicado no nombra a los PAC en el texto, solo en una imagen, y no dice nada sobre la validez de los CFDI ni sobre plazos para los clientes. — [gob.mx, Buen Gobierno, Comunicado 121](https://www.gob.mx/buengobierno/prensa/buen-gobierno-fortalece-el-combate-a-las-factureras-coadyuvando-para-la-revocacion-de-la-autorizacion-de-7-proveedores-de)
- [MERCADO] Nombres de los 5 revocados, según un proveedor que compite con ellos:
  - Facturadorelectronico.com (Dot Net Desarrollo de Sistemas, S.A. de C.V.)
  - DigiFact (Teledesic Broadband Networks, S.A. de C.V.)
  - FactureYa (Servicios Tecnológicos Avanzados en Facturación, S.A. de C.V.)
  - EdiFactMx (EDIFACTMX, S.A. de C.V.)
  - Comercio Digital (Sistemas de Comercio Digital, S. de R.L. de C.V.)
  - Los 2 en procedimiento no se nombran. — [ElConta](https://elconta.mx/revocan-autorizacion-a-5-pacs-vinculados-a-efos-que-hacer/)
  - EdiFactMx dice en su propio blog que su revocación "se concretó" en septiembre de 2026 — [EdiFact (parte interesada)](https://www.edifact.com.mx/blog/edifactmx-la-empresa-que-sobrevivio-al-mercado-pero-no-a-su-regulador/). Coincide en lo general [El Imparcial, 18-10-2026](https://www.elimparcial.com/mexico/2026/10/18/una-auditoria-del-sat-detecto-vinculos-con-empresas-que-simulan-operaciones-en-siete-proveedores-que-validan-una-de-cada-cinco-facturas-de-mexico-y-provoco-que-cinco-perdieran-su-autorizacion/).
- [INTERPRETACIÓN / NORMA, vía secundaria] Según IDC, la causa es la operación con EFOS, un incumplimiento de la regla 2.7.2.1 que es causal de revocación según la regla 2.7.2.12 de la RMF 2026. IDC describe la transición así: una primera etapa de "los primeros 30 días naturales posteriores a que surta efectos el oficio de revocación", en la que el PAC solo puede certificar a sus clientes actuales, y una segunda de 60 días naturales. Afirma que "las facturas previamente emitidas no pierden validez" y que "los CFDI certificados por dicho proveedor no pierden automáticamente sus efectos fiscales". — [IDC, 21-10-2026](https://idconline.mx/fiscal-contable/2026/10/21/sat-revoca-a-pac-que-pasa-con-tus-cfdi-emitidos)
- [MERCADO] Una nota de IDC del 10-11-2026 sobre "3 acciones" ante la revocación no reporta revocaciones nuevas, no nombra PAC ni cita la lista oficial — [IDC, 10-11-2026](https://idconline.mx/fiscal-contable/2026/11/10/revocacion-de-pac-por-el-sat-3-acciones-para-proteger-la-facturacion-electronica). Otras guías recomiendan consultar en el SAT la lista de PAC autorizados y las relaciones de revocados o no renovados — [ContadorMx](https://contadormx.com/pacs-revocados-sat-que-hacer/); [EDICOM](https://edicomgroup.com/es/blog/pac-psc-mexico).

### Inferences
- **A quién golpea.** A la **pyme emisora** que timbraba con esos PAC, que tuvo que migrar en semanas, y al **despacho** que le administra la facturación. Desde el 18-10-2026, más lo que IDC describe como 30 + 60 días.
- **El receptor.** No encontré norma que invalide los CFDI ya timbrados, así que el riesgo no es la validez formal. El riesgo es la **señal**: si el SAT revocó al PAC por facturar a EFOS, los CFDI recibidos de emisores que timbraban con ese PAC merecen mirarse otra vez. El XML identifica al PAC en el timbre fiscal digital: es un dato del Anexo 20 que no verifiqué en esta sesión. Para la herramienta esto es **demanda**: "CFDI recibidos timbrados por un PAC revocado, por cliente" es una bandera barata y explicable, siempre que no se presente como "CFDI inválido".
- **Una amenaza para la herramienta:** si en el futuro el SAT o un PAC dejan de responder la consulta de estado de los CFDI timbrados por un PAC revocado, o si la descarga masiva se interrumpe, la ingesta podría tener huecos. No encontré evidencia de que haya pasado.

### Gaps
- **No verifiqué la relación oficial del SAT** de PAC revocados (nombres y fechas de los oficios). No apareció en las búsquedas y no localicé su URL en sat.gob.mx. Se mediría abriendo la sección de "Proveedores de certificación" del portal del SAT o buscando los oficios en el DOF.
- No hallé el texto de la regla 2.7.2.12 de la RMF 2026 en fuente primaria. La transición de 30 + 60 días es la versión de IDC, y la descripción de la segunda etapa es ambigua.
- No sé si los 2 PAC en procedimiento ya fueron revocados a fines de noviembre de 2026.

---

## 5. Cambios 2025-2026 que encarecen el cierre mensual: nueva DIOT, complemento de pagos, nómina, cancelación, Carta Porte y plazos de contabilidad electrónica

### Takeaway
El cambio con más carga medible es la **DIOT en nueva plataforma, obligatoria desde el 01-08-2025**: según las fuentes, pasó de 25 a 54 campos, con el IVA desglosado por tasa y separado entre acreditable y no acreditable. El CFF 2026 subió el costo de los CFDI mal emitidos: hay multas por CFDI sin los complementos exigidos y por condicionar la emisión a la Constancia de Situación Fiscal. La cuarta modificación de la RMF 2026 fija plazos de balanza de cierre para el ejercicio 2026. No encontré cambios de 2026 en los complementos de pagos ni de nómina.

### Cited Findings
- [NORMA, vía secundaria / MERCADO] La plataforma nueva de la DIOT arrancó como piloto en febrero de 2025 y es obligatoria desde el 01-08-2025; después de esa fecha ya no sirve el esquema anterior. Según la ficha de búsqueda, los campos pasaron de 25 a 54, con el IVA acreditable y no acreditable por tasa en bloques separados y los formatos de carga masiva rehechos. — [EY, nuevo aplicativo DIOT](https://www.ey.com/es_mx/technical/tax/boletines-fiscales/nuevo-aplicativo-diot); [IDC, 30-07-2025](https://idconline.mx/fiscal-contable/2025/07/30/desde-el-1-de-agosto-diot-solo-en-nueva-plataforma-del-sat); [SatFácil, DIOT 2025](https://www.satfacil.com.mx/blog/diot-2025-que-cambio-formato-anterior). Una fuente comercial que no pude identificar dice que en 2026 no cambió la estructura de 54 campos y solo hubo "tres ajustes operativos".
- [NORMA] Art. 84 fr. IV inciso d): de **$450 a $670 "por cada comprobante fiscal que se emita y no cuente con los complementos"** que exijan las reglas del SAT. Aplica, por ejemplo, a pagos o Carta Porte. — [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)
- [NORMA] Art. 83 fr. IX (reformada DOF 07-11-2025): es infracción expedir CFDI con el RFC de una persona distinta del adquirente, "o bien, condicionando su emisión a la exhibición de la Cédula de Identificación Fiscal o Constancia de Situación Fiscal". Art. 84 fr. VI: de $21,420 a $122,440 la primera vez, y clausura preventiva de 3 a 15 días si hay reincidencia. — [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)
- [NORMA, vía secundaria] Cuarta modificación de la RMF 2026, regla 2.8.1.6: la balanza ajustada al cierre vence "a más tardar el 20 de abril del año siguiente" para personas morales, el 31 de mayo para las que dictaminan y "a más tardar el 22 de mayo del año siguiente" para personas físicas. El catálogo de cuentas se envía con la primera balanza o cuando cambia. Según la fuente, rige ya para el cierre de 2026. — [El Contribuyente, 11-2026](https://www.elcontribuyente.mx/2026/11/miscelanea-fiscal-2026-cambios-en-rfc-cfdi-contabilidad-y-adeudos/)
- [NORMA, vía secundaria] Ya en `regulacion.md`: cancelación sin aceptación de los CFDI de hasta $1,000 (regla 2.7.1.35 de la RMF 2026) y Carta Porte 3.1 obligatoria desde el 17-07-2024. No los repito.

### Inferences
- **DIOT de 54 campos → sube la demanda.** Golpea al despacho cada mes desde el 01-08-2025. La DIOT se arma con los CFDI recibidos y pagados, por proveedor y por tasa. Más campos significan más tiempo de conciliación por RFC al mes, y más valor para una ingesta que deje los recibidos limpios: proveedor, tasa, efectivamente pagado, complemento de pago.
- **Multas por CFDI de emisión (arts. 83 fr. IX y 84 fr. IV d) → neutral.** Golpean a la pyme como **emisora**, no como receptora. Para la herramienta, que solo mira recibidos, es neutral. Para el despacho, es carga si también factura por sus clientes.
- **Regla 2.8.1.6 → riesgo de calendario.** Fija fechas, pero no está claro si cambian el calendario anterior o lo reiteran. El riesgo para el despacho es el calendario de abril y mayo de 2027.

### Gaps
- No encontré cambios de 2025-2026 en el complemento de pagos, en el CFDI de nómina 1.2 ni en Carta Porte después de 2024. Para cerrarlo habría que revisar el Anexo 20 y las guías de llenado en sat.gob.mx.
- No leí la regla 2.8.1.6 en el DOF. Tampoco sé si los plazos son nuevos o reiterados.
- No leí el comunicado del SAT sobre la DIOT (Comunicado 42/2025, según una ficha).

---

## 6. Sustitución por herramientas gratuitas del SAT: qué da gratis el SAT que se traslapa con la herramienta

### Takeaway
El SAT ya da gratis las tres funciones de base de la herramienta:
- **bajar los CFDI** (portal y web service);
- **verificar su estado** (verificador y servicio de consulta);
- **cruzar contra las listas 69-B y 69** (CSV abierto, actualizado al 31-10-2026).

Además precarga declaraciones con datos de los CFDI, y su app Factura SAT Móvil permite consultar emitidos y recibidos. Lo que el SAT **no** da es la operación multicliente del despacho: cola por cliente, priorización, bitácora de revisión, alertas del art. 49 Bis, casar anticipos entre ejercicios. El valor de la herramienta tiene que estar ahí.

### Cited Findings
- [OFICIAL SAT] Las listas de los arts. 69-B, 69-B Bis y 69 están en CSV gratuito (sección 3) — [SAT, datos abiertos](https://www.sat.gob.mx/minisitio/DatosAbiertos/contribuyentes_publicados.html). El verificador de CFDI y la descarga masiva ya están en `regulacion.md`.
- [MERCADO] Factura SAT Móvil, lanzada en julio de 2023 y gratuita: emite CFDI de ingreso 4.0 y "permite consultar facturas emitidas y recibidas", con alertas. No sirve para nómina. — [Expansión, 28-07-2023](https://expansion.mx/finanzas-personales/2023/07/28/sat-lanza-factura-movil); [RUNA](https://runahr.com/mx/recursos/nomina/sat-factura-movil/)
- [OFICIAL SAT, vía ficha de búsqueda] La anual de personas físicas trae precarga de "pagos provisionales y entero de retenciones… los CFDI con complemento de nómina y, en su caso, CFDI de ingresos y egresos" — [SAT, Declaración Anual, beneficios y mejoras](https://www.sat.gob.mx/minisitio/DeclaracionAnual/Personas/beneficios_mejoras.html)
- [MERCADO] El simulador de la anual de personas morales (régimen general y RESICO) se habilitó el 01-12-2025, con precarga de provisionales, retenciones, PTU y CFDI emitidos — [IDC, 01-12-2025](https://idconline.mx/fiscal-contable/2025/12/01/sat-habilita-simulador-para-la-declaracion-anual-2025-de-personas-morales). Según una guía, la declaración de IVA de las personas morales del régimen general trae datos precargados de los CFDI — [Siempre al Día](https://siemprealdia.co/mexico/fiscal/aplicacion-de-la-inteligencia-artificial-en-las-declaraciones-de-iva/).
- [MERCADO] Ya en `despacho-contable-cfdi.md`: hay descarga gratuita de terceros y librerías abiertas del web service.

### Inferences
- **A quién golpea:** a la **herramienta**. La descarga, el estado y el cruce con el 69-B no se pueden cobrar como diferenciador; son base de producto.
- **La precarga del SAT crea trabajo de "revisar lo que el SAT ya cree".** Si la declaración llega precargada con los CFDI y el despacho no puede editar algunos campos, cada CFDI recibido mal clasificado, cancelado tarde o falso se vuelve una diferencia que el SAT ve (y que activa el art. 17-H Bis fr. VII). Eso **sube la demanda** de conciliar antes de presentar. Es inferencia: no encontré fuente de que la precarga mensual sea universal.
- **El riesgo de sustitución real no es el SAT.** Es el SAT más un software contable que ya integra descarga y "sugerencias" (sección 11).

### Gaps
- No encontré un anuncio de herramienta gratuita nueva del SAT en 2026 que agregue clasificación o revisión de recibidos.
- No verifiqué qué declaraciones mensuales (IVA o ISR, por régimen) vienen precargadas en 2026 según fuentes oficiales.

---

## 7. Contabilidad electrónica (CFF art. 28, Anexo 24): qué se envía en 2026, multas y qué cambió

### Takeaway
La obligación sigue: los asientos se llevan en medios electrónicos y la información contable se ingresa "de forma mensual" en la página del SAT (art. 28 fr. III y IV). Lo que se envía, según la práctica, es el catálogo y la balanza, y las pólizas cuando las piden. No enviarla cuesta de **$8,050 a $24,130**. Lo nuevo en 2026 es la **conexión con el CSD**: las infracciones de los arts. 81 y 83, que incluyen no enviar la contabilidad electrónica y los asientos inexactos, son causa de restricción del sello (art. 17-H Bis fr. IX). Usar CFDI de EFOS definitivos sin probar materialidad cuesta **del 55 % al 75 % de cada comprobante**.

### Cited Findings
- [NORMA] Art. 28 fr. III: "Los registros o asientos que integran la contabilidad se llevarán en medios electrónicos conforme lo establezcan el Reglamento de este Código y las disposiciones de carácter general". Fr. IV: "Ingresarán de forma mensual su información contable a través de la página de Internet del Servicio de Administración Tributaria". — [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)
- [NORMA] Art. 81 fr. XLI: es infracción "No ingresar la información contable a través de la página de Internet… ingresarla fuera de los plazos… o bien, no ingresarla de conformidad con las reglas… así como ingresarla con alteraciones que impidan su lectura". Art. 82 fr. XXXVIII: multa de **$8,050.00 a $24,130.00**, que también aplica a "no cumplir con los requerimientos de información o de documentación formulados por las autoridades fiscales en esta materia". — [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)
- [NORMA] Art. 83 (infracciones de contabilidad, descubiertas en ejercicio de facultades) y art. 84 (sanciones):
  - Fr. IV, "No hacer los asientos… hacerlos incompletos, inexactos, con identificación incorrecta de su objeto o fuera de los plazos": de $290 a $5,330. Si se trata de "registrar gastos inexistentes": "de un 55% a un 75% del monto de cada registro".
  - Fr. VI, no conservar la contabilidad: de $1,350 a $17,660.
  - **Fr. XVIII**, usar comprobantes de un EFOS del listado definitivo del art. 69-B sin demostrar la materialidad en plazo ni corregirse, y **fr. XIX**, usar comprobantes que la autoridad determine inexistentes en una revisión: "De un 55% a un 75% del importe de cada comprobante fiscal" (art. 84 fr. XVI).
  - Fuente: [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)
- [NORMA] Art. 17-H Bis fr. IX (reformada DOF 07-11-2025): las conductas de los arts. 79, 81 y 83 son causa de restricción del CSD (sección 3). — [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)
- [NORMA, vía secundaria] Regla 2.8.1.6 (cuarta modificación de la RMF 2026): plazos de la balanza de cierre y del catálogo (sección 5). — [El Contribuyente, 11-2026](https://www.elcontribuyente.mx/2026/11/miscelanea-fiscal-2026-cambios-en-rfc-cfdi-contabilidad-y-adeudos/)

### Inferences
- **Para el despacho, es la amenaza con más palanca.** Un error de captura (art. 83 fr. IV) o un envío tardío de la balanza (art. 81 fr. XLI) antes era una multa menor de cientos a decenas de miles de pesos. Desde 2026, **también es una causa legal para restringirle el CSD al cliente**. El error del auxiliar puede dejar a la pyme sin facturar. Golpea a la pyme y, por reputación y responsabilidad civil (CCF art. 2615), al despacho.
- **CFDI de EFOS (55-75 % por comprobante) → sube la demanda.** Es la cifra de pérdida más tangible para vender una cola: un CFDI de $100,000 de un emisor en la lista definitiva no revisado puede costar de $55,000 a $75,000 de multa, además de la deducción perdida. Es aritmética sobre los porcentajes del art. 84 fr. XVI. **Demanda directa.**

### Gaps
- No leí el Anexo 24 de la RMF 2026 ni las reglas 2.8.1.x en el texto primario. No confirmo si en 2026 cambió el formato XML del catálogo, la balanza o las pólizas.
- No encontré estadísticas del SAT sobre multas por contabilidad electrónica.

---

## 8. CINIF: cambios de NIF 2025-2026 que importan a entidades pequeñas

### Takeaway
No encontré un cambio de NIF en vigor en 2025-2026 que afecte de forma específica a las entidades pequeñas. El cambio relevante y ya emitido es la **nueva NIF B-1, "Bases para la preparación de los estados financieros"**, junto con la **NIF B-3, "Estado de resultado integral"**. Se emitieron en diciembre de 2025 y rigen **desde el 01-01-2028**, con aplicación anticipada en 2027. Es un costo de transición para el despacho, no una amenaza de 2026.

### Cited Findings
- [INTERPRETACIÓN] La nueva NIF B-1 reemplaza a la NIF B-1 "Cambios contables y correcciones de errores". Fija requisitos de estructura, presentación, compensación de partidas, periodicidad, información comparativa, negocio en marcha y revelaciones. Se publicó en "diciembre de 2025", es aplicable a los ejercicios que inicien "a partir del 1.° de enero de 2028" y se permite aplicarla anticipadamente en 2027, de manera combinada con la NIF B-3. Exigirá actualizar catálogos de cuentas, guías contabilizadoras, sistemas y capacitación. — [Veritas (revista del CCPM), NIF B-1](https://www.veritas.org.mx/Opinion/Realidades-y-contrastes/NIF-B-1-en-Mexico-que-cambia-en-la-preparacion-de-estados-financieros)
- [INTERPRETACIÓN] El plan de trabajo 2026 del CINIF incluye monitorear las NIF vigentes y posibles mejoras para 2027, entre ellas una INIF 26 sobre la NIF C-10 en contratos de energía eléctrica (ficha de búsqueda) — [Veritas, plan de trabajo del CINIF 2026](https://www.veritas.org.mx/Opinion/Las-NIF-en-corto/Plan-de-trabajo-del-CINIF-para-2026)

### Inferences
- **NIF B-1 y B-3 → costo hacia 2027-2028, demanda modesta.** Golpean al despacho que emite estados financieros. El cambio de catálogo de cuentas se cruza con el código agrupador de la contabilidad electrónica. Una herramienta que clasifica CFDI contra un catálogo tendrá que soportar la remodelación del catálogo en 2027-2028. Es un costo para la herramienta, y una oportunidad si mapea bien.
- **Poco peso en la pyme fiscalista.** La pyme típica de un despacho de 1 a 10 personas emite estados financieros sobre todo para crédito o socios. El motor real de su contabilidad es fiscal (CFF y RMF), no las NIF.

### Gaps
- No encontré en cinif.org.mx la lista de "Mejoras a las NIF 2025" y "2026" ni su efecto sobre las entidades pequeñas. No sé si existe una NIF específica para pequeñas entidades vigente en 2026.

---

## 9. IMCP: Código de Ética 2026, Norma de Desarrollo Profesional Continuo 2026 y exposición profesional del despacho

### Takeaway
El IMCP publicó en marzo de 2026 la primera edición de la NDPC 2026, con su tabla de puntuación, y modificó su reglamento (Folio 7/2025-2026). El Código de Ética 2026 ya se cubrió en `regulacion.md`. Para el despacho son obligaciones gremiales: horas de capacitación y requisitos para conservar la certificación. Su importancia legal está en que el art. 52 del CFF exige colegiación y certificación al contador público inscrito que dictamina. No pude leer las cifras de puntos porque el sitio del IMCP rechaza la descarga.

### Cited Findings
- [NORMA GREMIAL, vía secundaria] La NDPC 2026 es la "1ª edición, marzo de 2026", de la Comisión de Desarrollo Profesional Continuo — [IMCP, NDPC 2026 (PDF)](https://imcp.org.mx/wp-content/uploads/2026/03/NDPC-2026-digital.pdf). La tabla de puntuación está vigente durante 2026 — [Federación de Colegios, tabla de puntuación NDPC 2026](https://documentos.contadoresmexico.org.mx/membrecia/ndpc/doctos/tabla-puntuacion-NDPC-2026.pdf). Las modificaciones al reglamento, la tabla y los formatos de cumplimiento anual están en el [Folio 7/2025-2026](https://imcp.org.mx/wp-content/uploads/2025/12/Folio-7.-Modificaciones-al-Reglamento-de-la-Norma-de-Desarrollo-Profesional-Continuo.pdf), y hay un aviso del [Colegio de Contadores](https://www.contadoresmexico.org.mx/Aviso/Actualizacion-de-la-Norma-de-Desarrollo-Profesional-Continuo-2026-y-su-reglamento) sobre "nuevas disciplinas".
- [NORMA] El art. 52 fr. I exige al contador público inscrito registro, colegiación y certificación (ya en `regulacion.md`). Las sanciones del art. 52 y de los arts. 91-A/B están en la sección 2. — [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)
- [NORMA, vía secundaria] CCF art. 2615: responsabilidad del profesionista por "negligencia, impericia o dolo" (sección 2). — [Justia](https://mexico.justia.com/federales/codigos/codigo-civil-federal/libro-cuarto/parte-segunda/titulo-decimo/capitulo-ii/)
- [MERCADO, ficha de búsqueda] El IMCP agrupa "poco más de 23 mil contadores", frente a unos 467 mil contadores y auditores ocupados según Data México. — [Data México, contadores y auditores](https://www.economia.gob.mx/datamexico/es/profile/occupation/contadores-y-auditores); dato del IMCP según [tusbuenasnoticias](https://www.tusbuenasnoticias.com/noticias/economia/2026/05/20/60224-cuantos-contadores-existen-en-mexico)

### Inferences
- **La autorregulación gremial no amenaza a la herramienta.** Solo alcanza a una minoría colegiada: unos 23 mil de unos 467 mil, si las cifras son comparables. Sí puede ser **canal**: horas de NDPC por capacitación en revisión de CFDI. Esto es inferencia; no verifiqué qué actividades puntúan.
- **La exposición profesional real del despacho pequeño no colegiado es civil y penal (CCF 2615, CFF 89 y 95), no gremial.** Golpea al despacho. Sube la demanda de evidencia documentada de diligencia.

### Gaps
- No pude descargar la NDPC 2026 (HTTP 403). No conozco los puntos mínimos anuales ni las consecuencias de incumplir.
- No leí el texto del Código de Ética 2026 sobre tecnología o terceros.

---

## 10. Caducidad de facultades del SAT (CFF art. 67): hasta cuándo atrás se revisan los errores del despacho

### Takeaway
Por regla general, las facultades del SAT caducan a los **5 años** contados desde la anual. Son **10 años** si el contribuyente no está en el RFC, no lleva contabilidad o no la conserva, o no presentó la anual. **Cada complementaria reinicia el plazo** para los conceptos que modifica. El plazo no se interrumpe y se suspende durante las auditorías. Las complementarias que fuerzan el art. 49 Bis y el art. 69-B reabren el reloj de los conceptos tocados.

### Cited Findings
- [NORMA] Art. 67:
  - Las facultades "se extinguen en el plazo de cinco años contados a partir del día siguiente a aquél en que: I. Se presentó la declaración del ejercicio". En las contribuciones de cálculo mensual definitivo, el plazo corre desde la información de la anual de ISR.
  - "cuando se presenten declaraciones complementarias el plazo empezará a computarse a partir del día siguiente a aquél en que se presentan, por lo que hace a los conceptos modificados".
  - El plazo es "de diez años, cuando el contribuyente no haya presentado su solicitud en el Registro Federal de Contribuyentes, no lleve contabilidad o no la conserve durante el plazo que establece este Código, así como por los ejercicios en que no presente alguna declaración del ejercicio", con un tope de diez años en total si después la presenta de forma espontánea.
  - "no está sujeto a interrupción y sólo se suspenderá" por facultades de comprobación (art. 42, fracciones II, III, IV y IX), recursos o juicios, y otros supuestos.
  - Fuente: [CFF](https://www.diputados.gob.mx/LeyesBiblio/pdf/CFF.pdf)
- [NORMA] Conservación de 5 años (art. 30): ya en `regulacion.md`.

### Inferences
- **Cola de exposición de 5 a 6 años, o 10.** Hoy el despacho responde ante su cliente por el trabajo de, en la práctica, los ejercicios 2021-2025, y 2026 cuando se presente la anual. Si la contabilidad no se conservó, la ventana se va a 10 años. Golpea al despacho y a la pyme. Para la herramienta es **demanda**: archivo propio de los XML con su revisión fechada y conservación de al menos 5 años, alineada con el art. 30. La descarga masiva solo llega unos 6 años atrás.
- **Reloj reabierto por las listas.** Cada complementaria forzada por la lista del art. 49 Bis o del art. 69-B reabre el plazo para los conceptos modificados. Una pyme con varios proveedores listados acumula ejercicios "vivos". Para la herramienta, es demanda de trazabilidad.

### Gaps
- No revisé jurisprudencia sobre el cómputo del plazo en complementarias parciales.

---

## 11. Amenazas de mercado para despachos: IA de los incumbentes, auxiliares contables, presión de precio en las igualas y consolidación

### Takeaway
- **IA de los incumbentes:** CONTPAQi integró en 2026 un agente de IA (**BENI**, en CONTPAQi Anticipa, desde septiembre de 2026), agentes por WhatsApp y conciliación bancaria automática con Banorte. Es la amenaza de sustitución más directa para la herramienta, porque llega por el distribuidor que el despacho ya usa.
- **Trabajo:** los datos públicos muestran ingresos muy bajos en la ocupación, que la prensa reporta por debajo del salario mínimo de 2026, y una caída trimestral de auxiliares. No hay datos de rotación en despachos.
- **Precio:** la contabilidad como servicio (Konta) y las tarifas orientativas para RESICO ($500-800 al mes) le ponen techo a la iguala.
- **Consolidación:** no encontré evidencia.

### Cited Findings
- [MERCADO] BENI es "un agente de inteligencia artificial integrado en CONTPAQi Anticipa" que responde consultas fiscales en lenguaje natural, con texto, tablas, gráficas o indicadores. Disponible "desde septiembre de 2026", según la empresa. La plataforma Anticipa cubre conciliación, análisis fiscal y "detección de posibles riesgos". La nota lo presenta como apoyo y reconoce que sigue siendo necesario el juicio del contador. No da precio: licencias DEMO de 20 días y de compra de 60 días. — [ITSitio, 14-09-2026](https://www.itsitio.com/mx/?p=196557)
- [MERCADO] CONTPAQi anunció una estrategia de IA y nube en su 21.ª Convención de Distribuidores, que incluye agentes conversacionales vía WhatsApp y detección de discrepancias en claves de producto y en IVA. La nota declara que se redactó con asistencia de IA — [El Congresista](https://elcongresista.mx/contpaqi-nueva-estrategia-ia-nube). Conciliación bancaria automatizada con Banorte — [ITSitio](https://www.itsitio.com/mx/infraestructura/banorte-y-contpaqi-impulsan-la-digitalizacion-financiera-de-las-pymes-con-una-nueva-solucion-de-conciliacion-bancaria-automatizada/). Portal de autofacturación "Mi Factura", de marzo de 2026 — [Portal ERP](https://portalerp.com/mx/noticia/contpaqi-lanza-mi-factura-un-portal-de-autofacturacion). Ya en `despacho-contable-cfdi.md`: Optimiza y Anticipa, SatFácil (pólizas sugeridas), ContadorMx (conector MCP), Siigo y Alegra.
- [OFICIAL, ficha de búsqueda] Data México, primer trimestre de 2026: 979 mil auxiliares en Administración, Contabilidad y Finanzas, un 2.12 % menos que en el cuarto trimestre de 2025, y 403 mil auxiliares en Contabilidad, Economía, Finanzas y Agentes de Bolsa. — [Data México, auxiliares en administración, contabilidad y finanzas](https://www.economia.gob.mx/datamexico/es/profile/occupation/auxiliares-en-administracion-contabilidad-y-finanzas); [Data México, auxiliares en contabilidad, economía, finanzas y agentes de bolsa](https://www.economia.gob.mx/datamexico/es/profile/occupation/auxiliares-en-contabilidad-economia-finanzas-y-agentes-de-bolsa)
- [MERCADO, ficha de búsqueda] El ingreso promedio de un contador es de 8,868.23 pesos al mes, por debajo del salario mínimo de 2026 de 9,582.47 pesos al mes. Otra cifra de 8,120 pesos incluye a auxiliares e informales. — [Expansión, 01-04-2026](https://expansion.mx/carrera/2026/04/01/contadores-en-mexico-ganan-casi-como-el-salario-minimo-pese-a-manejar-finanzas-e-impuestos); [Xataka](https://www.xataka.com.mx/empresas-y-economia/mexico-tiene-problema-sus-contadores-responsables-finanzas-otros-ganan-apenas-encima-minimo). `despacho-contable-cfdi.md` estima que un auxiliar cuesta unos $175-190 mil al año. Las dos cifras miden cosas distintas: promedio de la ocupación contra costo patronal de un auxiliar formal.
- [MERCADO] Konta (contabilidad como servicio): desde $699 al mes; Asistido, $749 al mes + IVA; Personalizado, $1,749 al mes + IVA — [Konta, precios](https://konta.com/precios). La calculadora de un despacho da para una persona física en RESICO entre $500 y $800 al mes, como "rango orientativo" — [Praxium](https://praxiumconsultores.com/herramientas/calculadora-honorarios-contador)

### Inferences
| Amenaza | A quién golpea | Desde | ¿Amenaza a la herramienta o demanda? |
|---|---|---|---|
| IA de CONTPAQi dentro del flujo existente (BENI, Anticipa, Optimiza) | **Herramienta**: sustitución por "suficientemente bueno" en el sistema que el despacho ya paga | Septiembre de 2026 | **Amenaza alta**. El diferenciador que queda es el umbral explícito más la cola humana con bitácora, sin veredicto (ver `despacho-contable-cfdi.md`) y la vigilancia del art. 49 Bis |
| Auxiliares mal pagados y en ligera baja | **Despacho**: le cuesta retener y contratar | 2025-2026 | **Demanda**: lo que se automatiza del auxiliar es el argumento de venta. También riesgo, porque el despacho sin auxiliar no tiene quién atienda la cola |
| Iguala con techo bajo (Konta, RESICO a $500-800 al mes) | **Despacho** (margen) y **herramienta** (precio tolerable por RFC) | Vigente; se agrava con el RESICO a 5 millones en 2027 | **Amenaza de precio**: la herramienta tiene que costar una fracción pequeña de la iguala por RFC. El ancla de mercado de $12-30 por RFC al mes está en la nota previa |
| Contabilidad como servicio con IA directo a la pyme | **Despacho**, que pierde clientes pequeños | Vigente | Amenaza indirecta a la herramienta, porque se reduce su base de clientes |

### Gaps
- No encontré datos de rotación de auxiliares en despachos, ni encuestas del IMCP o de reclutadores. Los mediría una encuesta a despachos o datos de bolsas de empleo.
- No encontré lanzamientos de IA de 2025-2026 de Alegra, Siigo o Contalink posteriores a lo de la nota previa (no busqué a fondo).
- No hallé evidencia ni datos sobre la consolidación de despachos pequeños en México: compras, redes o franquicias contables.
- La cifra de "contador promedio" de Data México mezcla niveles y regímenes, y no sirve como costo de un auxiliar de despacho formal.
