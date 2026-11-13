# Propuesta de CDC: lo que el video les manda a los servicios externos, y dos reglas del Supervisor (fase 7b)

> Redactada por el agente el 2026-11-13, en la fase 7b del PRP-015 (Plano), rama `landing/plano-spec`. Va **fuera** de
> la bitácora: al firmar, el laboratorio la pasa a `.claude/gobernanza/BITACORA-CDC.md` con su firma y este archivo se
> borra. El agente que hizo el cambio no corre la capa B.
>
> Radio: herramientas (`tools/plano-video/src/externos/` y `estaciones/externos.ts`, el proceso de medios y el servicio
> de la galería en `tools/landing-nicho`), el juego de reglas del Supervisor de video (versión 2, de 10 a 12 reglas), una
> indicación nueva que sale a un modelo de terceros, y tres modelos de terceros fijados en `externos.json`.

## Cambio

1. **La puerta de los servicios externos** (`src/externos/puerta.ts`), en el proceso de medios, el único con las
   llaves: encendido para ese negocio → tamiz de lo que sale (`sale.ts`: ni correo, ni 8 dígitos seguidos, ni dirección
   web) → caché por huella y por negocio → tope del mes → llamada → bitácora sin contenido ni llave.
2. **Lo que sale a cada servicio**, armado en código:
   - a ElevenLabs, el texto de una frase del guion (`{ text, model_id, voice_settings }`), toma por toma;
   - a OpenAI, **una indicación nueva** (`indicacionDeImagen`): «Fotografía para el video de <marca>, un negocio real.
     Lo que la imagen tiene que evocar, dicho por su página: «<hechos que cita la frase>». Luz natural y colores que
     acompañen a <acento> y <fondo>. Sin texto, sin letras, sin números, sin logotipos y sin personas reconocibles;
     nada que prometa un resultado.» Solo si el negocio no tiene fotos;
   - a HeyGen, la voz del video ya grabada y verificada, y el avatar elegido.
3. **Lo que vuelve se verifica**: la voz con el transcriptor local, como la local (si no dice el guion tras sus tomas,
   todo el video con la local); la imagen y el avatar, por su huella.
4. **Dos reglas nuevas del Supervisor de video**, las dos infirmables (`reglas/video.json` versión 2, 12 reglas):

   | Regla | Qué juzga |
   |---|---|
   | `video_imagenes` | cada imagen es una foto del negocio (su huella está en el expediente) o la que generó un servicio que el negocio encendió, confirmada con el proceso de medios y rehecha a WebP por su lado |
   | `video_avatar` | el avatar, si va, es el que devolvió HeyGen para este negocio, confirmado con el proceso de medios, y va mudo |

   El expediente de quien reparte suma las huellas de las fotos del negocio.
5. **Tres modelos de terceros fijados** en `tools/plano-video/externos.json`: `eleven_multilingual_v2` (PCM a 24 kHz),
   `gpt-image-1` en calidad media, y la API v2 de HeyGen; con sus precios **declarados, no medidos**, y los topes de la
   configuración (5, 5 y 10 USD al mes por negocio).

## Por qué

RF-79 a RF-83 y RF-86 a RF-89 (decididos el 2026-11-13): con el permiso de cada cliente, la voz, la imagen o el avatar
pueden venir de un servicio externo; sale solo el guion o la indicación; lo que vuelve se guarda por huella; tope por
cliente. El Supervisor tiene que poder juzgar lo que antes no existía: una imagen que no es del negocio y un video
dentro del video.

## Demostrado (2026-11-13, en el worktree; ninguna llamada a un servicio real)

- `tools/plano-video`, 47 de 47: la puerta contra un proveedor simulado con testigo (apagado no sale nada; solo el texto
  de la frase; caché por negocio; tamiz; tope y aviso; HeyGen no baja de un dominio ajeno; un fallo no deja ver la
  llave), seis siembras sobre la puerta; el agente con voz externa, con su vuelta a la local; la imagen generada con su
  regla y sus siembras; el avatar: compilación, revisión del proyecto y su regla con cinco siembras.
- `evidencia/avatar-navegador.ts`, 11 de 11, y `evidencia/trio-externos-navegador.ts`, 7 de 7: el trío de verdad con
  los tres servicios simulados en la máquina; el Supervisor aprueba con las doce reglas; a «ElevenLabs» salen solo
  frases del guion; a «OpenAI», una indicación sin datos personales; una sola pista; el mismo encargo otra vez no llama
  a ningún servicio.
- `tools/landing-nicho`, 302 de 302: quién enciende, apaga y fija el tope (archivo, galería y base con siete siembras);
  el proceso de medios arranca con las llaves que se le dan y nada más.

## Lo que cuesta o queda abierto

- **Ningún adaptador se ha probado contra el servicio real**: las formas de pedido y respuesta salen de su
  documentación pública y del adaptador del dictado (ElevenLabs). La primera llamada real es la prueba; si la forma no
  coincide, falla cerrado y el video va con lo local.
- **La indicación de la imagen no se ha probado con el modelo**: puede no obedecer «sin texto» o «sin personas
  reconocibles». La ve una persona antes de aprobar.
- **El Supervisor no ve qué muestra la imagen ni el avatar**: solo que son los que se pidieron y sus destellos.
- **Un clip de alguien del cliente** (subido por el negocio, sin HeyGen) queda fuera de esta fase: pide su propio C3 de
  subida de video.

## Salida del perímetro (C4)

**Sí**, servicio por servicio: en la propuesta de AISIA de los servicios externos (esta misma carpeta).

## Lo que decide el laboratorio al firmar

1. **Las dos reglas nuevas, infirmables.** *Recomendación: tal cual.*
2. **La indicación de la imagen.** *Recomendación: tal cual; se ajusta con lo que muestren las primeras imágenes reales,
   revisando este CDC.*
3. **El tamiz de lo que sale.** *Recomendación: tal cual, aunque detenga el teléfono del propio negocio (entonces esa
   estación va con lo local).*
4. **Los modelos fijados y sus precios declarados.** *Recomendación: aceptarlos para el laboratorio y medir el costo
   real con las primeras llamadas.*

## Gate aplicado

- diff revisado ☐ (en el chat, en palabras, antes de pedir la firma);
- regresión ☐: las suites de `tools/plano-video` y `tools/landing-nicho`, y `npm run validate` completo;
- capa B: la indicación sale a un modelo de terceros; no la corre el agente. «Capa A basta» con los servicios apagados
  hasta encenderlos en el laboratorio, o la corre el laboratorio con las primeras imágenes;
- aprobación humana ☐.

Firmada por: ____________  Rol: ____________  Fecha: ____________
