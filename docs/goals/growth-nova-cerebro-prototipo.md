# El cerebro analítico de anuncios: el prototipo

> **Qué es**: «Prototipo: cerebro analítico de anuncios para clínicas dentales», un artefacto de claude.ai hecho por
> otra persona (https://claude.ai/artifact/QvXGJrmtoEj5NTL2ZGhT97). El laboratorio lo compartió el 2026-12-06 con
> cinco capturas, porque esta sesión no podía abrir el artefacto. Lo que sigue sale de esas capturas. La pestaña
> «Fuentes» del prototipo, con su código, no se vio.
> **Datos**: el prototipo dice que todo es sintético, generado con un programa y una semilla fija.
> **Para qué está aquí**: es la referencia visual y de producto del PRP-025
> (`.claude/PRPs/PRP-025-cerebro-anuncios-clinicas-dentales.md`). Las imágenes van al almacén de evidencia
> (`evidencia.manifest.json`): mientras el laboratorio no las suba al release, solo existen en esta máquina.

## Lo que muestra, sección por sección

**Encabezado.** «Une lo que pasa en Meta con lo que pasa en el consultorio y lo convierte en decisiones de cada
semana». En 4 semanas, cada paciente nuevo costó $540 en anuncios y regresó $12.94 en tratamientos por cada peso.
«Esta semana hay 3 cambios listos para aprobar.»

![Decisiones de la semana](growth-nova-cerebro-prototipo/1-decisiones.png)

**1 · Lo que hay que hacer.** Tarjetas en orden de impacto, con un semáforo:
- **verde** («Actuar»): el modelo ya está seguro;
- **ámbar** («Vigilar»): hay una tendencia;
- **gris** («Esperar»): faltan datos.

| Semáforo | Campaña | Propuesta | Evidencia | Seguridad | Efecto |
|---|---|---|---|---|---|
| Actuar | Todas | Recordatorio automático por WhatsApp 24 h antes de cada cita | de 317 citas llegaron 209 (66 %); meta 75 % | 100.0 % | +29 pacientes al mes (estimado) |
| Actuar | Implantes | Pausar el anuncio A y pasar su presupuesto al B | B, $104 por cita; A, $158 | 97.9 % | +24 citas al mes con el mismo gasto (estimado) |
| Actuar | Limpieza y revisión | Pausar el anuncio B y pasar su presupuesto al A | A, $100 por cita; B, $155 | 97.9 % | +21 citas al mes con el mismo gasto (estimado) |
| Vigilar | Limpieza y revisión | Renovar la imagen o el texto del anuncio A | 4.0 vistas por persona y semana; clics −24 % | 100.0 % | — |
| Esperar | Ortodoncia | Dejar los dos anuncios dos semanas más | $248 contra $214 por cita | 75.9 % | — |
| Esperar | Blanqueamiento | Dejar los dos anuncios dos semanas más | $150 contra $128 por cita | 72.5 % | — |

![Cómo va el consultorio y el embudo](growth-nova-cerebro-prototipo/2-consultorio-y-embudo.png)

**2 · Cómo va el consultorio.** Cuatro números de las últimas 4 semanas, contra las 4 anteriores:

| Número | Valor | Cambio |
|---|---|---|
| Costo por cita agendada | $152 | +2.0 % |
| Pacientes que sí llegan a su cita | 66 % | −0.7 pts |
| Costo por paciente nuevo en tratamiento | $540 | +32.4 % |
| Ingreso en tratamientos por cada $1 en anuncios | $12.94 | +0.6 % |

**3 · Dónde se pierden los pacientes.** El embudo, del clic al sillón: 8,130 hicieron clic; 839 escribieron o
llenaron el formulario (10 %); 317 agendaron (38 %); 209 llegaron (66 %); 89 iniciaron tratamiento (43 %). La nota:
«Esa fuga no la arregla un mejor anuncio sino el seguimiento: un recordatorio automático, confirmar por WhatsApp o
pedir un anticipo».

![Campañas y atribución](growth-nova-cerebro-prototipo/3-campanas-y-atribucion.png)

**4 · Qué tratamiento atrae pacientes más baratos y más rentables** (últimas 4 semanas):

| Campaña | Canal | Gasto | Citas | Costo por cita | Llegaron | Pacientes nuevos | Costo por paciente | Ingreso por $1 |
|---|---|---|---|---|---|---|---|---|
| Limpieza y revisión | WhatsApp | $11,703 | 96 | $122 | 55 % | 44 | $266 | $2.92 |
| Ortodoncia | Formulario | $16,306 | 71 | $230 | 63 % | 9 | $1,812 | $13.11 |
| Implantes | WhatsApp | $12,066 | 92 | $131 | 72 % | 17 | $710 | $25.37 |
| Blanqueamiento | Formulario | $8,009 | 58 | $138 | 78 % | 19 | $422 | $8.54 |

**5 · ¿Los pacientes llegaron por el anuncio?** Lo que Meta se atribuye contra lo que dicen en recepción, semana a
semana, del 13 de septiembre al 22 de noviembre. De cada 100 pacientes que Meta cuenta como suyos, 72 dicen en
recepción que llegaron por el anuncio.

![Cansancio y mensaje del lunes](growth-nova-cerebro-prototipo/4-cansancio-y-mensaje.png)

**6 · Cansancio** (limpieza y revisión). Los clics por cada 100 personas del anuncio A bajan de ~2.0 a ~1.4, y las
veces que cada persona lo vio en la semana suben de ~1.6 a ~4.3. El anuncio B sigue estable.

**7 · Lo que recibe el doctor.** El mismo análisis, como mensaje de WhatsApp cada lunes a las 8:00. Trae 317 citas, 89
pacientes nuevos, $540 por paciente y las cuatro recomendaciones. Cierra con «Responda «Sí» para aprobar los cambios de
presupuesto».

![Cómo funciona por dentro](growth-nova-cerebro-prototipo/5-como-funciona.png)

**8 · Cómo funciona por dentro.** Cinco pasos:

| Paso | Qué hace | Con qué |
|---|---|---|
| Conectar | Meta por anuncio; WhatsApp y formularios; la agenda; la pregunta de recepción | Meta Marketing API, WhatsApp Business API, exports o API de la agenda |
| Unir y limpiar | carga diaria; une cada conversación con su cita por teléfono y fecha; anonimiza antes de analizar; alerta si una fuente deja de llegar | Python, base propia, tareas programadas |
| Analizar | qué anuncio conviene, cuál se cansa, dónde se pierden pacientes, cada cifra con su margen de error | modelos bayesianos, 4,000 simulaciones por decisión |
| Interpretar con IA | un agente traduce a acciones, responde preguntas y propone cambios; «nunca toca el presupuesto sin aprobación» | modelo de lenguaje con herramientas y reglas |
| Entregar | tablero para la agencia, mensaje semanal al dentista, alerta inmediata si un anuncio pierde dinero | web, WhatsApp, correo |

**El método, según el propio prototipo:**
- **Qué anuncio conviene**: citas por cada $1,000, con un modelo Gamma-Poisson y 4,000 simulaciones. Se actúa si el
  error esperado de elegir al favorito es menor al 2 % de su rendimiento y el otro cuesta al menos 15 % más por cita.
- **Cansancio**: clics de las primeras 4 semanas contra las últimas 4, con un modelo Beta-Binomial. Se marca con
  90 % o más de probabilidad de que bajaran y con 3.5 vistas o más por persona y semana.
- **Asistencia**: contra una meta del 75 %. El beneficio supone que con recordatorios se llega a esa meta.
- **Proyecciones**: mover presupuesto supone que rinde igual con más dinero, así que la cifra es un techo optimista.
- **Atribución**: la pregunta en recepción es una aproximación; lo riguroso es una prueba con grupo de control.

## Revisión: lo que no cuadra

Las sumas cuadran: el gasto ($48,084), las citas (317) y los pacientes nuevos (89) de la tabla 4 dan los cuatro
números de la sección 2 y el embudo de la sección 3. Lo que no cuadra:

1. **Dos propuestas se contradicen.** En limpieza y revisión, una tarjeta verde manda el presupuesto del B al anuncio A,
   y la ámbar dice que el A está cansado. Más dinero al A sube su frecuencia y acelera el cansancio. Las propuestas se
   calculan cada una por su lado y nadie las cruza.
2. **«Seguridad del modelo: 100.0 %».** Con 4,000 simulaciones lo más que se puede decir es «más de 99.9 %». Además,
   en el recordatorio, esa cifra es la de que la asistencia está bajo la meta, no la de que el recordatorio la suba.
   Los +29 pacientes suponen que se llega al 75 %, y la tarjeta los rotula «estimado».
3. **«+24 citas» y «+21 citas» son techos.** El método lo dice («techo optimista»), pero las tarjetas dicen
   «estimado». Lo honesto en la tarjeta es «hasta».
4. **«Hicieron clic: 8,130 personas».** Son clics, no personas: una persona puede hacer varios. Personas son los clics
   únicos (`unique_inline_link_clicks` en el glosario).
5. **«4.0 veces en promedio por semana».** La gráfica termina en ~4.3, así que el 4.0 parece el promedio de las últimas
   cuatro frecuencias semanales. El glosario marca eso como trampa (`frequency`): la frecuencia de un periodo se le
   pide a Meta para ese periodo, no se promedia.
6. **Ingreso no es ganancia.** «Ingreso por $1» es ingreso, no margen. Con la contribución de cada tratamiento (D-4
   de la AISIA de datos reales), limpieza ($2.92) puede no pagarse. Y la nota de la sección 4 pone a ortodoncia como
   ejemplo de la más rentable, cuando en su propia tabla la más rentable es implantes ($25.37 contra $13.11).
7. **Un «Sí» aprueba todo.** El mensaje del lunes aprueba de una vez los cambios de presupuesto de dos campañas, por un
   canal donde no se sabe quién contesta.
8. **Los conectores chocan con lo que ya decidió el laboratorio:**
   - leer Meta por API choca con D-2: el cliente baja el export;
   - unir conversaciones con citas por teléfono trata datos personales de pacientes de un servicio de salud antes de
     anonimizarlos (LFPDPPP: datos sensibles);
   - un agente con modelo que interpreta choca con D-7: el análisis va sin modelo, y la narración la hace el modelo
     del cliente (D-1);
   - el mensaje y la alerta por WhatsApp son un canal de chat externo (C3 y C4), y el canal de WhatsApp de la clínica
     lo cerró el laboratorio el 2026-10-20.

Cómo toma el PRP-025 cada punto: su sección «Lo que trae el prototipo y cómo lo toma este PRP».
