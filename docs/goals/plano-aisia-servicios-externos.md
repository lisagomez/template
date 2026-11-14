# AISIA — Los servicios externos del video y los medios sintéticos

> Fecha: 2026-11-13 · Estado: **con la firma del laboratorio (2026-11-13)** y su **revisión 1, el aviso en todos los
> videos, firmada el mismo día** (al final); los servicios, **construidos en el
> laboratorio** en la fase 7b del PRP-015, **apagados** para cada negocio hasta que alguien con permiso los encienda ·
> Revisión: antes de encender un servicio para un cliente real (con la decisión 2 escrita aquí), al cambiar de modelo o
> de proveedor, al subir un tope, al dejar entrar el clip de una persona del cliente, o tras un incidente.
>
> **aprobación humana ☑** · **Aprobado por**: lisagomez
>
> Control **C4**, sobre la plantilla `.claude/gobernanza/plantillas/aisia.md`, con la **salida del perímetro de cada
> servicio**. Hermanas: la AISIA del flujo agent-first (`docs/goals/plano-aisia-agent-first.md`, firmada el 2026-11-12) y
> el C3 de los servicios externos (`docs/goals/plano-c3-servicios-externos.md`, firmado el mismo día). Lo que se les
> manda está en la bitácora de CDC («Plano: lo que el video les manda a los servicios externos», 2026-11-13).
>
> **Decisiones del laboratorio del 2026-11-13** (antes de redactar): en cámara, voz y láminas, mixto (local o, con
> permiso del cliente, HeyGen, ElevenLabs y el generador de imágenes de OpenAI); un servicio lo enciende una persona del
> cliente con permiso de aprobar, servicio por servicio; lo apaga ella o el laboratorio; el tope lo fija el laboratorio;
> Plano deja el video listo y lo sube una persona.
>
> **Qué abre la firma**: encender los servicios en el laboratorio, con clientes sintéticos y Turno 25, con llaves del
> laboratorio. **No abre** encenderlos para un cliente real: eso pide la decisión 2 cumplida y escrita aquí.

## Salida del perímetro, servicio por servicio

| Servicio | Qué sale, cada vez | A quién | Qué vuelve | Sin él |
|---|---|---|---|---|
| ElevenLabs (voz, modelo `eleven_multilingual_v2`) | el texto de **una frase del guion**, con la voz elegida | ElevenLabs Inc. (EE. UU.) | el audio de esa frase | la voz local (Piper) |
| Generador de imágenes de OpenAI (`gpt-image-1`, calidad media) | **una indicación** hecha con los hechos de la página que cita una frase y dos colores de la marca, con «sin texto, sin personas reconocibles» | OpenAI (EE. UU.) | una imagen PNG | solo las fotos del negocio (y solo se genera si el negocio no tiene) |
| HeyGen (avatar, API v2) | **la voz del video ya grabada y verificada** (el guion dicho) y el avatar elegido | HeyGen (EE. UU.) | un clip del avatar diciéndola | el video va solo con láminas |

Nunca salen datos de quienes dejaron sus datos en una página (RF-80): el agente del video no los tiene, y la puerta
detiene un correo, un teléfono o una dirección web. Nunca sale lo de otro negocio: la caché va por negocio. **No está
verificado** qué guarda cada proveedor ni si entrena con lo que recibe por su API (decisión 2).

## 1. Partes afectadas

- **Quien ve el video en redes**: no sabe si la voz o la persona en cámara son reales, ni firmó nada.
- **Una persona real cuya voz o imagen se usa** (una voz clonada, un avatar hecho de alguien del cliente).
- **El cliente**: responde por lo que su video dice y muestra, y su contenido sale a tres proveedores.
- **Quien deja sus datos en la página**: no debe llegar a ningún proveedor (RF-80).
- **El laboratorio**: paga las llaves y responde por haber encendido la salida.

## 2. Daños posibles SIN atacante

| Daño | Cómo ocurre operando «bien» |
|---|---|
| **Engañar sobre quién habla** | Un avatar o una voz sintética se presentan como alguien del negocio, y quien mira lo cree. |
| **La voz o la cara de alguien sin su permiso** | Se clona la voz o se hace un avatar de una persona que no lo autorizó para ese negocio. |
| **Una imagen que promete lo que no hay** | La imagen generada muestra un local, un equipo o un resultado que el negocio no tiene. |
| **Contenido del cliente donde el cliente no esperaba** | El guion y la voz quedan en los servidores de un tercero, que podría guardarlos o entrenar con ellos. |
| **Gasto que nadie decidió** | Encargos repetidos gastan de más. |
| **Un video peor que el local** | El servicio cae o tarda, y el video sale tarde o no sale. |

## 3. Severidad × probabilidad × reversibilidad

| Daño | Severidad | Probabilidad | ¿Reversible? |
|---|---|---|---|
| Engañar sobre quién habla | Media | Media sin aviso; baja con él | Sí, quitando el video; la impresión de quien lo vio, no |
| Voz o cara sin permiso | **Alta** | Baja: hace falta declararlo al encender | **No**: el video circula |
| Imagen que promete lo que no hay | Media | Baja | Sí, antes de aprobar |
| Contenido en un tercero | Media | Cierta mientras esté encendido | **No**: ya salió |
| Gasto | Baja | Baja con tope | Sí |
| Peor que el local | Baja | Media | Sí: vuelve a lo local |

## 4. Mitigaciones (construidas y probadas en la fase 7b)

- **Apagado por defecto**, encendido por una persona del cliente con permiso de aprobar (no el laboratorio, no un
  agente), con bitácora; lo apaga ella o el laboratorio. En la base, con disparador y RLS, y siete siembras.
- **Antes de encender, la pantalla dice qué sale y a quién**, y que nunca salen datos de los visitantes.
- **Persona real**: si la voz o el avatar son de alguien, quien enciende declara que tiene su permiso para los videos de
  ese negocio (RF-81), como con las fotos; sin la declaración no se enciende.
- **Lo que sale**: solo frases del guion, la indicación o la voz ya verificada; un correo, un teléfono o una dirección
  web no salen (tamiz en la puerta, con testigo de red).
- **Lo que vuelve se verifica**: la voz se transcribe en la máquina y se regraba o vuelve a la local si no dice el guion;
  la imagen y el avatar los confirma el Supervisor con el proceso de medios; todo pasa por el detector de destellos; el
  avatar va mudo (el único sonido es la voz verificada).
- **Una persona aprueba** cada video viéndolo, con su guion y con lo que usó de cada servicio a la vista («La voz es de
  ElevenLabs (sintética)», «Lleva un avatar de HeyGen»).
- **Tope por negocio y servicio**, que fija el laboratorio y no pasa del de la configuración (5, 5 y 10 USD al mes);
  aviso al 80 %; al tope, lo local y se dice. Lo guardado por huella no se vuelve a pagar.

## 5. Lo que decidió el laboratorio al firmar (las cinco recomendaciones del agente, tal cual)

1. **Avisar que es sintético.** Cuando un video lleva voz de ElevenLabs o un avatar, su descripción lo dice («La voz de
   este video se generó con IA», o «La voz y el presentador de este video se generaron con IA» si lleva avatar), y
   «Para subirlo» le recuerda a la persona marcar la declaración de contenido generado con IA de la red. En pantalla, no.
   **Construido el mismo día**: la línea va al final de la descripción y nunca se corta (se recorta el resto); probado en
   la suite del video y de punta a punta con los tres servicios simulados. Cierra la duda abierta de la spec.
2. **Qué guarda cada proveedor.** Firmado para el laboratorio. **Antes de encender uno para un cliente real**, se
   confirma y se escribe aquí su retención y que no entrena con lo que recibe por la API.
3. **Personas reales**: solo con la declaración de su permiso al encender (RF-81).
4. **Imágenes generadas**: solo sin fotos del negocio, sin personas reconocibles, y la ve una persona antes de aprobar.
5. **Los topes**: 5, 5 y 10 USD al mes por negocio; subirlos es una decisión de riesgo firmada (C5).

## Decisión

Mitigar: encender en el laboratorio con estas mitigaciones; para un cliente real, la decisión 2 cumplida.

Firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-11-13

## Revisión 1 (2026-11-13): el aviso va en todos los videos

Al construir la decisión 1, el agente vio que su recomendación dejaba fuera dos cosas: **la voz local también la genera
una IA** (Piper), así que un video con la voz local no avisaba nada aunque su voz fuera tan sintética como la de
ElevenLabs; y **la imagen generada** no se nombraba. El laboratorio decidió ampliar el aviso:

- **todo video** termina su descripción diciendo qué se generó con IA: «La voz de este video se generó con IA», y con
  avatar o imagen generada, «La voz, el presentador y una imagen de este video se generaron con IA» (solo lo que lleve);
- «Para subirlo» recuerda en todos los videos marcar la declaración de contenido generado con IA de la red;
- en pantalla, no.

La línea nunca se corta (se recorta el resto). Probado en la suite del video y de punta a punta: con la voz local, la
descripción dice «La voz de este video se generó con IA»; con los tres servicios simulados, «La voz, el presentador y una
imagen de este video se generaron con IA».

Firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-11-13
