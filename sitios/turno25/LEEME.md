# turno25.com

La landing pública de Turno 25: un sitio estático servido por un Worker de Cloudflare (`turno25-web`) en la cuenta de
la marca. Inventario: `TPL-landing-turno25`. Cuenta, dominios, correo y seguridad: `docs/CLOUDFLARE.md` §5.

## Una plantilla, un mensaje por página

El diseño vive una sola vez en `plantilla/index.html`. Cada página es un archivo de `mensajes/` que solo trae texto:
título y descripción para buscadores, el hero (etiqueta, titular, texto y los dos botones), el titular de «Impacto» y
el cierre. `genera.mjs` arma `public/`.

El titular se escribe con dos marcas: `*así*` va en naranja (una vez, obligatoria) y `_así_` en gris (opcional), por
ejemplo `Recupera la *hora 25*: cotiza en _minutos_, no en días`.

**Secciones opcionales**: `proceso` (un ejemplo ilustrativo en tres pasos, `plantilla/proceso.html`) aparece después
del hero solo en las páginas cuyo mensaje lo trae; la genérica no lo lleva. Cada página lleva **una de dos**: `impacto`
(las cuatro cifras de la genérica, `plantilla/impacto.html`) u `oferta` (tres tarjetas propias, las condiciones del
piloto y un botón, `plantilla/oferta.html`). Una sección nueva es un fragmento en
`plantilla/`, su hueco `{{seccion.<nombre>}}` en `plantilla/index.html` y su esquema en `genera.mjs`.

**El fondo del hero** se elige con `"fondo"`: `circuito` (el de la genérica, predeterminado) o `cpq` (el del
laboratorio con Turnito al centro, `plantilla/fondo-cpq.html` + `public/assets/js/fondo-cpq.js`). La CSP no admite
scripts en línea: el del fondo va en archivo, y una prueba falla si alguna página trae uno en línea.

| Página | Mensaje | Ruta |
|---|---|---|
| Genérica | `mensajes/generica.json` | `/` |
| CPQ Cotizador | `mensajes/cotizador.json` | `/cotizador/` |

**Agregar un nicho**: copiar `mensajes/cotizador.json` a `mensajes/<nicho>.json`, cambiar `ruta` y los textos, y dejar
`"publicar": false` mientras el laboratorio lo revisa. `node genera.mjs --vista <carpeta>` arma todo, borradores
incluidos, para verlo en local. Cuando se apruebe: `"publicar": true`, `node genera.mjs` y commit. Un cambio de diseño
va en la plantilla y llega a todas las páginas.

## El candado

`genera.mjs` se niega a generar si un mensaje no cumple el esquema, si un hueco queda sin llenar o un texto no tiene
hueco, si aparece una cifra que no está en `mensajes/aprobado.json` (también en un borrador), o si una página publicada
lleva algo por confirmar: un «POR CONFIRMAR» o un marcador `{{…}}`. Un borrador sí puede llevarlos: se arma en la
vista y `genera.mjs` los lista. Revisa la página ya
armada, plantilla incluida, y también la descripción. Una cifra de resultado (horas ahorradas, porcentajes, antes y
después) no entra hasta medirse con un cliente real, y cada cifra nueva la aprueba el laboratorio. Las pruebas de
cada sabotaje: `node --test sitios/turno25/genera.prueba.mjs`.

## Desplegar

`bash sitios/turno25/despliega.sh` (`--dry-run` para revisar sin subir). Antes de subir comprueba que `public/` sea
exactamente lo generado y que esta carpeta no tenga cambios sin commit. Después verifica en vivo la portada, las
redirecciones y cada ruta publicada.
