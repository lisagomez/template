# turno25.com

La landing pública de Turno 25: una página genérica y una por nicho, con el mismo diseño y su propio mensaje.
Inventario: `TPL-landing-turno25`.

## Qué hace

- Presenta a Turno 25 y su oferta en `turno25.com`: diagnóstico de 30 min y piloto de 30 días sin costo, con la
  medición de horas antes y después.
- Le habla a cada nicho con su propia página: hoy, CPQ Cotizador para talleres y pymes industriales en `/cotizador/`.
- Lleva a agendar el diagnóstico en la agenda de Google Calendar de `atencion@turno25.com`, o a escribir por correo.
  Turnito, el asistente guiado de la esquina, responde con textos fijos.
- Arma cada página desde una sola plantilla de diseño y un archivo de mensaje, y se niega a publicar una cifra que no
  esté aprobada o algo que falte confirmar.

### Qué no hace

- No tiene formulario ni base de datos: no guarda nada de quien la visita y no pone cookies.
- No usa IA: Turnito no conversa, solo ofrece opciones fijas.
- No publica cifras de resultado (horas ahorradas, porcentajes, antes y después) que no se hayan medido con un
  cliente real.
- No sale del editor de landings de la fábrica (`tools/landing-nicho`) ni pasa por su Supervisor: es un sitio
  estático aparte, que llegó en un paquete externo el 2026-12-19.

## Casos de uso

- **La dueña o el gerente de una pyme industrial o de distribución**, cuando busca a quién encargarle un proceso que
  hoy se captura a mano: entiende qué construye Turno 25, ve procesos de ejemplo y agenda el diagnóstico.
- **Un taller que cotiza a mano**, cuando le piden precio por WhatsApp, PDF o Excel: llega a `/cotizador/`, que habla
  de su caso (la manguera sin diámetro), y pide el diagnóstico sin costo.
- **El laboratorio**, cuando quiere hablarle a un nicho nuevo: copia un mensaje, lo deja en borrador, lo revisa en la
  vista y lo publica sin tocar el diseño.

## Requerimientos de infraestructura

- **Runtime**: Cloudflare Workers sirve el sitio (`compatibility_date` 2026-10-01 en `wrangler.jsonc`). Para generar
  y desplegar, Node `>=26.13`, el `engines.node` del monorepo.
- **Dependencias del sistema**: `wrangler` 4.143.1, pineado en `despliega.sh` y llamado con `npx`; `zod` del
  monorepo, para `genera.mjs`; GSAP 3.13.0 y ScrollTrigger, copiados en `public/assets/js/`.
- **CPU, GPU y memoria**: no medido.
- **Servicios externos**: Cloudflare, en la cuenta de la marca (el Worker `turno25-web`, los dominios propios, Web
  Analytics y Email Routing); Google Calendar (la agenda, enlazada desde el sitio); Google Fonts (las fuentes).
- **Variables de entorno**: ninguna en el sitio. `despliega.sh` fija `WRANGLER_SEND_METRICS` y corre wrangler con
  `HOME` apuntando a la sesión de esa cuenta, guardada fuera del repo.
- **Almacenamiento**: nada del lado del servidor; los archivos viven en los assets del Worker. El navegador tampoco
  guarda nada.
- **Salida del perímetro (C4)**: el sitio no recibe datos personales, porque la cita la toma Google Calendar. De quien
  visita salen la petición a Cloudflare, que sirve el sitio y cuenta visitas sin cookies; su IP a Google Fonts, al
  cargar las fuentes; y, solo si abre la agenda, lo que escriba en Google Calendar. El aviso de privacidad
  (`/privacidad/`, v1.2) lo declara, y lo revisó un abogado según el laboratorio (2026-12-20).

## Una plantilla, un mensaje por página

El diseño vive una sola vez en `plantilla/index.html`. Cada página es un archivo de `mensajes/` que solo trae texto:
título y descripción para buscadores, el hero (etiqueta, titular, texto y los dos botones), las secciones y el
cierre. `genera.mjs` arma `public/`.

**El recorrido** («Cómo trabajamos», cinco tarjetas con scroll horizontal) lo trae toda página: `recorrido` lleva el
titular, el texto y exactamente cinco pasos, cada uno con `titulo`, `texto` y `entregable`. El número del paso, el ícono y
la palabra «Entregable:» son de la plantilla.

| Página | Mensaje | Ruta |
|---|---|---|
| Genérica | `mensajes/generica.json` | `/` |
| CPQ Cotizador | `mensajes/cotizador.json` | `/cotizador/` |

**Agregar un nicho**: copiar `mensajes/cotizador.json` a `mensajes/<nicho>.json`, cambiar `ruta` y los textos, y
dejar `"publicar": false` mientras el laboratorio lo revisa. `node genera.mjs --vista <carpeta>` arma todo,
borradores incluidos, para verlo en local. Cuando se apruebe: `"publicar": true`, `node genera.mjs` y commit. Un
cambio de diseño va en la plantilla y llega a todas las páginas.

El titular se escribe con dos marcas: `*así*` va en naranja (una vez, obligatoria) y `_así_` en gris (opcional), por
ejemplo `Recupera la *hora 25*: cotiza en _minutos_, no en días`.

**Secciones opcionales**: `proceso` (un ejemplo ilustrativo en tres pasos, `plantilla/proceso.html`) aparece después
de la oferta solo en las páginas cuyo mensaje lo trae; la genérica no lo lleva. Cada página lleva **una de dos**:
`impacto` (las cuatro cifras de la genérica, `plantilla/impacto.html`) u `oferta` (tres tarjetas propias, las
condiciones del piloto y un botón, `plantilla/oferta.html`). Una sección nueva es un fragmento en `plantilla/`, su
hueco `{{seccion.<nombre>}}` en `plantilla/index.html` y su esquema en `genera.mjs`.

**El fondo del hero** se elige con `"fondo"`: `circuito` (el de la genérica, predeterminado) o `cpq` (el del
laboratorio con Turnito al centro, `plantilla/fondo-cpq.html` + `public/assets/js/fondo-cpq.js`). La CSP no admite
scripts en línea: el del fondo va en archivo, y una prueba falla si alguna página trae uno en línea.

## El candado

`genera.mjs` se niega a generar si un mensaje no cumple el esquema, si un hueco queda sin llenar o un texto no tiene
hueco, si aparece una cifra que no está en `mensajes/aprobado.json` (también en un borrador), o si una página
publicada lleva algo por confirmar: un «POR CONFIRMAR» o un marcador `{{…}}`. Un borrador sí puede llevarlos: se arma
en la vista y `genera.mjs` los lista. Revisa la página ya armada, plantilla incluida, y también la descripción. Una
cifra de resultado no entra hasta medirse con un cliente real, y cada cifra nueva la aprueba el laboratorio.

## Pruebas

`node --test sitios/turno25/genera.prueba.mjs`: una prueba por sabotaje (una cifra sin aprobar en el mensaje, en la
plantilla o en la descripción; un pendiente en una página publicada; HTML en un texto; un script en línea; un id
repetido; una sección incompleta).

## Desplegar

`bash sitios/turno25/despliega.sh` (`--dry-run` para revisar sin subir). Antes de subir comprueba que `public/` sea
exactamente lo generado y que esta carpeta no tenga cambios sin commit. Después verifica en vivo la portada, las
redirecciones y cada ruta publicada. La cuenta, los dominios, el correo y la seguridad están en `docs/CLOUDFLARE.md`
§5.
