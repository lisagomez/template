# Propuesta de modelo de amenazas (C3) — El proceso de medios y los servicios externos del video (fase 7b)

> Redactada por el agente el 2026-11-13, en la fase 7b del PRP-015, rama `landing/plano-spec`. Control **C3**, sobre
> `.claude/gobernanza/plantillas/modelo-amenazas.md`. Al firmar, el laboratorio la pasa a
> `docs/goals/plano-c3-servicios-externos.md` y este archivo se borra. Hermanos: el C3 de la subida
> (`docs/goals/plano-c3-subida.md`) y el del render (`docs/goals/plano-c3-render.md`, con su revisión 2 propuesta aquí
> mismo). La AISIA de los mismos servicios cubre el daño sin atacante.
>
> **Qué abre la firma**: levantar el proceso de medios en el laboratorio (`--medios`) con llaves del laboratorio.

**Activos que toca** (por daño): las llaves de ElevenLabs, OpenAI y HeyGen; el contenido de cada negocio que sale (el
guion, la voz, una indicación); el dinero del laboratorio; los datos de los visitantes, que no deben salir; la máquina,
que decodifica lo que vuelve.

**Fronteras que cruza** (entrada NO confiable): las respuestas de tres proveedores (audio, PNG, MP4 y una dirección de
descarga que escribe HeyGen); lo que la galería le pide al proceso de medios; el texto de la página, que entra a la
indicación de la imagen.

**Cómo está hecho**: un proceso aparte (`tools/landing-nicho/servicios/medios.ts`), el **único** que recibe las tres
llaves, solo en 127.0.0.1 y con un secreto de 32 bytes que le da quien lo levanta. La galería y el trío del video no
tienen ninguna llave: le piden por HTTP. Antes de cada llamada, su puerta mira: encendido para ese negocio → tamiz →
caché por huella → tope del mes → llamada → bitácora (sin contenido ni llave).

## Amenazas y controles (construidos y probados en la fase 7b)

| # | Amenaza | Control | Brecha que queda |
|---|---|---|---|
| S-1 | **Las llaves se filtran** | Solo el proceso de medios las recibe, por entorno, con un entorno mínimo (PATH, HOME, sus datos, su puerto, su secreto). Nunca se imprimen; la bitácora no lleva llave ni contenido; el cuerpo de una respuesta fallida no se lee (puede reflejar la llave). Probado con un proveedor que devuelve la llave en el error | Quien ya es el usuario de la máquina las puede leer del `.env.local`, como hoy |
| S-2 | **Alguien en la máquina gasta con las llaves** (la galería comprometida, otro proceso local) | Secreto compartido con comparación de tiempo constante; solo 127.0.0.1; solo pedidos de negocios con el servicio encendido; tope por negocio y mes, con lo estimado contando cuando el servicio no dice el costo | Con el secreto, se puede gastar hasta el tope de cada negocio encendido |
| S-3 | **Lo de un negocio le llega a otro** | Caché por negocio en su carpeta; el pedido lleva el negocio y la puerta lo valida. Probado: la misma frase de dos negocios son dos llamadas | — |
| S-4 | **Los datos de un visitante salen** | El agente no los tiene (su material es la versión, la marca y el brief); la puerta detiene correo, teléfono (8 dígitos o más) o dirección web. Probado con testigo de red | Un dato personal sin esas formas (un nombre) pasaría el tamiz; no está en el material del agente |
| S-5 | **HeyGen manda a bajar de otro lado** (SSRF, exfiltración) | Solo `https` y los dominios de HeyGen de `externos.json`; sin seguir redirecciones; sin la llave en la descarga. Probado: un dominio ajeno ni se intenta | Si HeyGen cambia de dominio de descarga, falla cerrado hasta corregir la lista |
| S-6 | **Lo que vuelve está hecho para atacar** (un PNG o un MP4 malicioso) | Topes de tamaño; firma de cada formato (RIFF/WAVE, PNG, `ftyp`); la imagen se convierte y el avatar se mide con FFmpeg sin red y con sus procesos propios (`unshare`); el avatar lo decodifica el navegador del render, sin red | FFmpeg corre como el usuario de la máquina: lo cierra del todo el espacio de archivos propio (decisión 2 del C3 del render) |
| S-7 | **El texto de la página dirige la imagen** (inyección en la indicación) | La indicación se arma en código: la página entra entre comillas como «lo que tiene que evocar», con las reglas fijas al final; la página la aprobó una persona; la imagen la ve una persona antes de aprobar | El generador puede no obedecer; el Supervisor no ve qué muestra la imagen (solo sus destellos) |
| S-8 | **Encender sin permiso** (editar el registro) | En Supabase, disparador y RLS (siete siembras); en archivo, `.externos.json` con permisos 0600 y la misma regla en código. El proceso de medios solo lee, con su rol `lp_medios` sin acceso a tablas | En el laboratorio, el usuario de la máquina puede editar el archivo |
| S-9 | **Un servicio caído o lento** | Plazos por llamada (60 s; 120 s la imagen; 15 min HeyGen), y al fallar, lo local y se dice | — |

## Lo que decide el laboratorio al firmar

1. **Levantar el proceso de medios en el laboratorio**, solo con `--medios` y nunca por defecto. *Recomendación: sí.*
2. **El registro y la bitácora en archivo.** Hoy el proceso de medios lee `.externos.json` y anota su gasto en
   `<datos>/medios/`. *Recomendación: así en el laboratorio; antes de un cliente real, que lea de la base con su rol
   `lp_medios` y que la bitácora del gasto viva en el servidor con su respaldo.*
3. **Sin confirmación por llamada.** *Recomendación: el tope es la guarda; cada video lo aprueba una persona.*

Firmada por: ____________  Rol: ____________  Fecha: ____________
