# AISIA — Formulario y contactos de las landings

> Fecha: 2026-11-09 · Estado: **con la firma del laboratorio (2026-11-10)**; el formulario, **construido en el laboratorio** el mismo día (fase 8) · Revisión: antes del primer contacto real, al agregar una
> finalidad (boletín, publicidad), al mandar correos a los contactos, al vender la marca blanca o tras un incidente.
>
> Control **C4**, sobre la plantilla `.claude/gobernanza/plantillas/aisia.md`. PRP-014, fase 8. Hermano: el modelo de
> amenazas (`docs/goals/landing-nicho-c3.md`). La AISIA del editor y del modelo vive en el contrato del producto
> (`src/features/landing-pages/BUSINESS_LOGIC.md`, §6): aquí solo lo que agrega el formulario.
>
> **aprobación humana ☑** · **Aprobado por**: lisagomez

## 1. Partes afectadas

- **Quien llena el formulario** (el visitante): deja su nombre, su correo y, si el negocio lo pide, su teléfono y su
  empresa. No firmó nada con nadie y es quien carga el daño.
- **La persona cuyo correo escribe otra**: nunca visitó la página y aun así queda en una lista.
- **El negocio** (hoy Turno 25): es el responsable legal de esos datos ante la ley y ante quien los dejó.
- **Las personas del equipo** que ven, exportan y borran contactos.
- **Quien no puede usar el formulario**: con lector de pantalla, sin teléfono, sin correo o sin leer bien en español.
- **El laboratorio**: opera el sistema y responde por él.

## 2. Daños posibles SIN atacante

| Daño | Cómo ocurre operando «bien» |
|---|---|
| **Datos guardados de más** | Nadie borra: el contacto de hace tres años sigue ahí sin que sirva para nada. |
| **Uso fuera de la finalidad** | Alguien del equipo exporta la lista y la sube a una herramienta de correos de publicidad. El sistema hizo exactamente lo que se le pidió. |
| **Un consentimiento que no se entiende** | El aviso está en lenguaje legal, o la casilla dice algo distinto a lo que pasa después. |
| **Un consentimiento sin constancia** | No se puede mostrar qué aceptó la persona ni con qué versión del aviso. |
| **Un contacto que nadie pidió** | Alguien escribió el correo de otra persona, y el negocio le escribe. |
| **Un borrado que no llega a todas partes** | La persona pide que la borren: sale de la base, pero sigue en las copias de respaldo, o en la hoja que alguien exportó la semana pasada. |
| **La hoja exportada circula** | Se manda por correo, se queda en una carpeta compartida o en una computadora personal, fuera de todo control. |
| **Un envío que se pierde** | La base falla y la persona cree que la van a contactar. Nadie lo hace. |
| **Un envío repetido** | La persona pulsa dos veces y queda dos veces. |
| **Exclusión por diseño** | Campos sin etiqueta para un lector de pantalla, un teléfono obligatorio para quien no quiere darlo, el formulario solo en español. |
| **Un aviso POR CONFIRMAR publicado** | La página sale con el formulario y el enlace del aviso apunta a nada. |

## 3. Severidad × probabilidad × reversibilidad

| Daño | Severidad | Probabilidad | ¿Reversible? |
|---|---|---|---|
| Datos guardados de más | Media | **Alta** sin borrado automático | Sí, borrando |
| Uso fuera de la finalidad | **Alta**: rompe la confianza y la ley | Media | **No**: el correo ya salió |
| Consentimiento que no se entiende | Media | Media | Sí, con aviso nuevo y nuevo consentimiento |
| Consentimiento sin constancia | Media-alta: no se puede demostrar | Baja con constancia por diseño | No, hacia atrás |
| Contacto que nadie pidió | Baja-media | Baja-media | Sí, borrando |
| Borrado que no llega a las copias | Media | **Cierta** mientras dure la copia | Sí, al caducar la copia |
| Hoja exportada que circula | **Alta** | Media | **No** |
| Envío que se pierde | Media para el negocio, baja para la persona | Baja | Sí, si se avisa del error |
| Envío repetido | Baja | Media | Sí |
| Exclusión | Media, e invisible | Media | Sí |
| Aviso POR CONFIRMAR publicado | Alta: captura sin aviso | Baja con los dos gates | Sí, despublicando; lo capturado no |

## 4. Mitigaciones

- **Una sola finalidad, la que la persona pidió**: que el negocio la contacte para lo que dice el botón (Turno 25:
  agendar su diagnóstico). Sin boletín, sin publicidad y sin pasar los datos a nadie. Agregar una finalidad pide revisar
  esta AISIA y el aviso.
- **Casilla sin marcar** junto al botón, con una frase corta de lo que pasa y el enlace al aviso. Sin ella, el envío no se
  acepta. El chequeo de patrones oscuros ya rechaza una casilla premarcada.
- **Constancia de cada consentimiento**: versión del aviso, finalidad, página, versión de la página y hora. Se agrega, no
  se edita.
- **Retención declarada, y aplicada sola**:
  - el contacto y sus envíos se borran **12 meses después del último envío**;
  - **a petición**: se responde en 20 días hábiles o menos y se borra en 15;
  - **las copias de respaldo** caducan en 365 días como máximo (el archivo mensual dura 12 meses) y, si se restaura una,
    la lista de borrados se vuelve a aplicar: no resucita a nadie;
  - los contactos **no entran** al archivo legal de 7 años.
- **Exportar con aviso**: la pantalla de exportación recuerda la finalidad y que la hoja también cuenta para el borrado.
  Cada exportación queda en la bitácora. La ley no se cumple por software: la persona del equipo que exporta responde.
- **Sin pérdida silenciosa**: si el envío no se guardó, la página de respuesta lo dice y da otra vía de contacto (la del
  aviso). Un doble envío en minutos se junta en el mismo contacto.
- **Accesible por construcción**: cada campo con su etiqueta visible y su `autocomplete`; funciona sin JavaScript; solo
  los campos que el negocio declara (el chequeo `campos_minimos` ya existe), y el teléfono opcional si el negocio no lo
  necesita para su finalidad.
- **Dos gates antes del primer contacto real**: esta firma y el aviso revisado por un abogado, con los datos reales del
  responsable. Mientras tanto, la ruta pública responde 503 y la página no lleva formulario.
- **Lo que se le dice a la persona**: el aviso simplificado junto al botón; el integral a un clic; y cómo pedir el borrado,
  en el aviso y en el primer mensaje que reciba.

## 5. Decisión

**Mitigar.** El formulario se construye en el laboratorio con estas mitigaciones como requisitos probados (cada una con su
prueba o su siembra), y no capta a nadie real hasta tener el aviso revisado y una página publicada. Se **rediseña**, y
no se acepta, cualquier flujo que use los contactos para algo distinto de lo que la persona pidió.

**Lo que se decidió al firmar** (las tres recomendaciones del agente, aceptadas tal cual):
1. **Turno 25 capta con formulario.** Hoy sus páginas llevan a una liga de agenda que no existe (POR CONFIRMAR). Con
   formulario, los campos serían nombre, correo y empresa, con el teléfono opcional.
2. **Una sola finalidad**: contactarte para agendar tu diagnóstico.
3. **Los plazos de retención** de la sección 4: 12 meses, 20 + 15 días hábiles y 365 días de copias.

Firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-11-10
