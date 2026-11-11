# AISIA — Publicar las landings en un dominio propio

> Fecha: 2026-11-10 · Estado: **con la firma del laboratorio (2026-11-10)**; la publicación, **construida en el laboratorio** el mismo día (fase 9) · Revisión: antes de publicar en internet, al vender la marca
> blanca, al publicar un giro regulado o tras un incidente.
>
> Control **C4**, sobre la plantilla `.claude/gobernanza/plantillas/aisia.md`. PRP-014, fase 9. Hermano: la revisión 2
> del modelo de amenazas (`docs/goals/landing-nicho-c3.md`). La AISIA del editor vive en el contrato del producto
> (`src/features/landing-pages/BUSINESS_LOGIC.md`, §6) y la del formulario en `docs/goals/landing-nicho-aisia.md`: aquí
> solo lo que agrega publicar.
>
> **Decisiones del laboratorio del 2026-11-10** (antes de redactar): se prueba primero en el laboratorio; una página con
> formulario no se publica mientras el aviso no esté vigente; nada se publica con algo POR CONFIRMAR.
>
> **aprobación humana ☑** · **Aprobado por**: lisagomez

## 1. Partes afectadas

- **Quien lee la página publicada**: no firmó nada, y toma las promesas como dichas por el negocio.
- **El negocio** (hoy Turno 25): su marca habla en esa página y responde por lo que dice.
- **La persona del equipo que publica**: decide qué sale y cuándo.
- **Quien tiene un dominio parecido o ajeno**: no debe acabar con una página o un certificado que no pidió.
- **Quien no puede leer la página**: con lector de pantalla, en un teléfono viejo o con poca señal.

## 2. Daños posibles SIN atacante

| Daño | Cómo ocurre operando «bien» |
|---|---|
| **Una promesa vieja** | La página se aprobó cuando la promesa era cierta; se publica meses después y ya no lo es. |
| **La versión equivocada** | Hay dos borradores de la misma página y se publica el que no era. |
| **Algo a medias** | Sale con el precio, el logo o un texto «POR CONFIRMAR». |
| **Un formulario que no puede recibir** | La página sale con formulario antes de que el aviso esté vigente, y quien lo llena cree que lo van a contactar. |
| **Una página que nadie retira** | El negocio deja de ofrecer algo y la página sigue en línea prometiéndolo. |
| **Retirar no borra lo leído** | Se despublica, pero un buscador o un visitante ya la guardó. |
| **Una marca ficticia que parece real** | Una página de laboratorio sale en un dominio de verdad. |
| **Un dominio que no era del negocio** | Se escribe mal el dominio, o se da de alta uno que no controla. |
| **Exclusión** | La página pesa de más o no se lee con lector de pantalla. |

## 3. Severidad × probabilidad × reversibilidad

| Daño | Severidad | Probabilidad | ¿Reversible? |
|---|---|---|---|
| Promesa vieja | **Alta**: el negocio promete lo que no cumple | Media | Despublicar sí; lo ya leído **no** |
| Versión equivocada | Media | Media | Sí: volver a la anterior es inmediato |
| Algo a medias | Media: daña la confianza | Baja con el bloqueo | Sí |
| Formulario que no recibe | Alta: la persona espera un contacto | Baja con el bloqueo | Lo enviado no se recupera |
| Página que nadie retira | Media | Media | Sí, al darse cuenta |
| Retirar no borra lo leído | Media | **Cierta** | **No** |
| Marca ficticia en dominio real | Media | Baja con el bloqueo | Sí |
| Dominio ajeno | Media | Baja con la verificación | Sí |
| Exclusión | Media, e invisible | Baja: el Supervisor ya mide en Chromium | Sí |

## 4. Mitigaciones

- **Publicar es una acción de una persona, con dos pasos**: elige la landing aprobada y el dominio, y antes de confirmar
  ve las promesas de la página y confirma que siguen siendo ciertas ese día. Queda en la historia: quién, cuándo, qué
  versión y qué huella.
- **Se publica exactamente lo aprobado**: se vuelve a juzgar el paquete y la huella tiene que ser la aprobada (C3 T-18).
- **Bloqueos de lo decidido**: nada POR CONFIRMAR; nada con formulario sin aviso vigente; nada de una marca ficticia
  fuera de los dominios de prueba (C3 T-22 a T-24).
- **Una ruta, una página**: reemplazar lo publicado pide decirlo, y volver a la versión anterior es un clic con los
  mismos controles.
- **Retirar de verdad**: despublicar quita los archivos al momento y el HTML no se guarda en caché larga. Lo que un
  buscador ya copió no se controla; se dice aquí para que nadie lo prometa.
- **Dominios verificados**: un dominio no recibe certificado ni páginas hasta probar que el negocio lo controla.
- **Revisión periódica**: el panel muestra desde cuándo está publicada cada página, para que alguien la revise y la
  retire si ya no aplica. **[supuesto: cada trimestre; lo decide el negocio]**.

## 5. Decisión

**Mitigar.** La publicación se construye y se prueba en el laboratorio con estas mitigaciones como requisitos probados
(cada una con su prueba o su siembra). No se publica en internet hasta tener un servidor contratado, el dominio del
negocio apuntado a él y la declaración de una persona (`LANDINGS_PUBLICACION_REAL=1`). Se **rediseña**, y no se
acepta, cualquier flujo que publique sin que una persona lo pida, o que publique algo distinto de lo aprobado.

Firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-11-10
