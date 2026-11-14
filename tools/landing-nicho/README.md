# @tu-scope/landing-nicho

Páginas de nicho a conversión para marca blanca: una agencia, un socio o una pyme las pide y recibe páginas con su marca, que
le hablan a un nicho concreto en su etapa del funnel, y donde nada de lo que se promete está inventado.

## Qué hace

- **Resuelve la marca.** Usa la confirmada, pide el «sí» de la que falta confirmar, o pregunta en palabras llanas: una liga,
  una frase o un archivo. Una regla dura gana sobre todo ajuste automático, y lo que choca se reporta.
- **Lee el contexto de funnel.** Un adaptador por fuente, solo agregados, y ausente no es cero. Sin contexto hace la página
  neutra de `descubre` y dice qué le faltó.
- **Propone el mapa de nichos.** Una madre y una página por nicho, y quien pide lo corrige con una frase.
- **Ata el copy a una lista.** Un modelo real escribe la situación del nicho, preguntas y transiciones. Las promesas salen
  textuales de la lista aprobada.
- **Cambia la anatomía por etapa.** `descubre` nombra la situación y enseña casos, `compara` resuelve preguntas y dice en qué
  punto está cada cosa, y `decide` deja una oferta y una acción.
- **Renderiza un paquete estático.** Sin JavaScript, sin terceros, con CSP. Misma especificación, misma huella.
- **Viste la página con uno de cuatro diseños.** Mosaico, portada, video al lado y video al centro cambian la composición y los
  colores de la marca, nunca el texto, y pasan las mismas reglas. Los de video reservan el espacio y lo dejan POR CONFIRMAR.
- **Le da al Supervisor 27 chequeos** sobre el paquete ya renderizado, medido en un navegador real. Cada uno con su siembra.
- **Deja editar una página sin regenerarla** (`./editor`, PRP-014). Cada cambio es un parche validado: texto libre que pasa el
  mismo filtro que el redactor, promesas que se eligen de la lista y no se escriben, bloques que se agregan, quitan y ordenan
  (la primera pantalla y el cierre no se mueven), figuras, diseño y ajustes de diseño por bloque (fondo, espacio, alineación,
  tamaño del titular, columnas) de un catálogo cerrado que el render pinta con la marca. Cada parche es una versión: se
  deshace, se rehace, se vuelve a otra y se comparan dos.
- **Guarda las landings y su historial** (`./almacen`, PRP-014). Mismo contrato en archivo (el laboratorio) y en Supabase
  (tablas `lp_*`, RLS por membresía al negocio, sin `service_role`). La versión nueva es la última + 1: guardar encima de
  otra pestaña se rechaza. Ninguna versión se reescribe ni se borra, y en Supabase el autor y la hora los pone la base. Cada
  página terminada del panel entra al almacén con lo que generó el trío como versión 1.
- **Dice quién puede qué** (Plano, spec 016 fase 1). Ser miembro de un negocio deja ver y editar; aprobar, publicar y ver
  contactos son permisos por persona y negocio (`accesos(negocio)`), con su bitácora. Cada veredicto del Supervisor se
  guarda con su versión y su huella (`revisiones(negocio)`): un reinicio no lo pierde. La app firma para la galería quién
  es la persona (`./sesion`, un minuto, atado al método y la ruta) y la galería responde 401 sin firma, 404 a lo de otro
  negocio y 403 sin el permiso.
- **Historial, comparación y comentarios** (Plano, fase 2). El historial entero, con el veredicto del Supervisor y la
  aprobación de cada versión; dos versiones comparadas con los nombres de las secciones y los campos (`comparaVersiones`);
  si dos personas guardan sobre la misma versión, la segunda recibe qué cambió la primera (409 con `cambios`) y la revisa
  antes de seguir. Comentarios por sección de una versión (`comentarios(negocio)`), que cierra solo una persona.
- **Agent-first** (Plano, fase 4). El brief (`pedidoDeBrief`, sin modelo) trae los nichos, así que el trío genera sin
  preguntar; sin marca confirmada o sin margen de gasto del negocio (`topeGastoUsd`) no se pide nada y se dice qué falta;
  lo que el brief trae sin fuente queda POR CONFIRMAR. Un agente no aprueba ni publica, su versión lo dice (`agente`), y
  cada versión guardada pasa sola por el Supervisor (`revisaSola`).
- **La marca completa** (Plano, fase 3). `legibilidad(marca)`: qué fondos dejan leer el texto (4,5:1); el editor solo
  ofrece esos y el parche rechaza los demás, venga de una persona o de un agente. Una escala de espacios propia
  (`marca.espacios`, opcional: sin ella la hoja sale igual). Y lo que la marca no usa: el chequeo `lo_prohibido` busca la
  lista del corpus más la de la ficha del negocio (`ficha(negocio)`, que edita una persona) en todo texto de la página.
- **Tiene pantalla de edición** en el panel (`/landing-pages/editor/<negocio>/<landing>`, «Editar» en cada card). La página
  real se ve en un marco sin scripts, dibujada a su ancho de escritorio o de celular y escalada. Un clic elige la sección,
  se arrastra para reordenar y se agrega de la biblioteca. Cada cambio se guarda solo como versión, con deshacer y rehacer,
  y otra pestaña que guardó encima detiene el editor en vez de pisarla.
- **Compone secciones libres** (fase 4): filas de una a tres columnas con titular, texto, lista, promesa de la lista, imagen
  del catálogo, el botón principal y espacio. Cada tamaño, tono y alto es un valor de su catálogo que se pinta con la marca.
  El botón es la acción principal del negocio, sin texto ni destino propios.
- **Guarda secciones en la biblioteca del negocio** y las reusa en otra landing. Al insertarse, cada texto y cada promesa se
  revisan contra la página de destino y la procedencia se rehace; una promesa que ese nicho no tiene no entra.
- **Revisa y aprueba desde el editor** (fase 5). El mismo Supervisor del trío (las mismas reglas, los 27 chequeos y el
  navegador real) juzga el paquete exacto de la versión actual. Cada hallazgo queda señalado en su sección, y lo que falta
  confirmar se ve aparte. Se aprueba la huella de la versión revisada; editar la deja revocada. Aprobar no publica.
- **Reescribe una sección con IA** (fase 6). Le pide al trío, por el camino de siempre, una página del mismo nicho, etapa y
  diseño, y toma de ella solo los textos libres de esa sección. Las promesas siguen siendo las de la lista. Cada texto pasa
  el filtro del editor, y la persona ve antes y después, lo descartado y lo que costó antes de aceptar. La llave del modelo
  sigue solo en el Ejecutor, con sus topes de gasto.
- **Crea desde una plantilla y duplica** (fase 7), sin el trío y sin gasto. La plantilla es la anatomía de la etapa con la
  misma receta del generador (las secciones, su orden y las promesas de la lista), el diseño elegido y cada texto libre
  POR CONFIRMAR; se abre en el editor. Duplicar copia la versión actual de otra landing del mismo negocio, sin su
  aprobación. Las dos se listan en el panel con su origen. Con textos POR CONFIRMAR no se aprueba, aunque el Supervisor la
  apruebe: no tiene un chequeo para eso.
- **Recibe el formulario y guarda los contactos** (fase 8, tras la firma de C3 y AISIA del 2026-11-10), solo en el
  laboratorio y con contactos de prueba. El render pone en todo formulario la casilla del aviso (sin marcar y obligatoria)
  y un campo trampa contra bots; el teléfono puede ser opcional. Cada landing aprobada se abre en su **vista de
  laboratorio** (`http://<negocio>--<landing>.localhost:4780/`), que hace de dominio sin publicar nada: ahí el formulario
  envía a `/formulario` y el aviso vive en `/aviso-de-privacidad/`. La recepción (`servicios/contactos.ts`) lee el envío
  con tope de 4 KB, 5 envíos por IP por hora (la IP no se guarda), 200 por landing al día, solo los campos de la página y
  la versión aprobada; no repite lo escrito ni lo registra. En el panel, «Contactos» lista, exporta una hoja CSV que no
  ejecuta fórmulas (y queda en la bitácora) y borra a petición dejando una constancia sin datos personales. La retención
  de 12 meses corre sola. El subpath `./contactos` trae el puerto, el adaptador de archivo y los de la base: la recepción
  con el rol dedicado `lp_formulario`, que solo se construye con `LANDINGS_CAPTURA_REAL=1`, y el panel con la sesión.
  Ninguno usa `service_role`.
- **Publica en un dominio propio, en el laboratorio** (fase 9, tras la revisión 2 del C3 y la AISIA de la publicación,
  firmadas el 2026-11-10). Una persona pide publicar una versión aprobada en un dominio verificado del negocio y confirma
  las promesas de la página; la galería (`servicios/publicacion.ts`) revisa lo que no deja publicar (`src/publicacion/
  reglas.ts`: dominio de otro o sin verificar, la dirección que declara la página, nada POR CONFIRMAR, nada con
  formulario sin aviso vigente, marca ficticia solo en `.test` o `.localhost`, ruta ocupada sin decir que se reemplaza),
  vuelve a juzgar el paquete exacto con el Supervisor real y exige la huella aprobada. Entonces arma la **foto** del
  dominio (cada página en su ruta, `robots.txt` y `sitemap.xml` del dominio) y cambia el enlace `actual` de un golpe.
  Despublicar y volver a una versión anterior arman otra foto. Caddy (`caddy/Caddyfile.laboratorio`) sirve las fotos con
  TLS bajo demanda que pregunta a `/caddy/permitido`: un dominio no registrado o sin verificar no recibe certificado. Un
  dominio de prueba lo verifica una persona; uno real, su registro TXT. El subpath `./publicacion` trae el puerto, las
  reglas, el armado del sitio, el adaptador de archivo y el de la base (rol dedicado `lp_publicador`, que solo se
  construye con `LANDINGS_PUBLICACION_REAL=1`).
- **Se prueba primero en el laboratorio** (Plano, spec 016 fase 9, RF-68; la regla del laboratorio del 2026-11-10). Antes
  de publicar en cualquier dominio, una persona del laboratorio abre la versión aprobada en su vista de laboratorio y deja
  constancia (`POST /api/publicacion/<negocio>/<landing>/prueba`), atada a esa versión y a su huella aprobada, que la
  galería recalcula del render que sirve la vista. Sin ella, `reglas.ts` no deja publicar y, en la base,
  `lp_exige_publicable` tampoco (`20261114200000_lp_plano_prueba.sql`). Una versión nueva se prueba otra vez. Probar no
  pide el permiso de publicar; publicar, sí (RF-5). Evidencia: `evidencia/publica-probada-caddy.ts` (lo que se sirve
  por HTTPS es, byte por byte, lo que se probó).
- **Pone fotos del negocio** (Plano, spec 016 fase 5), en la primera pantalla en lugar del mosaico (salvo en los diseños
  de video) o como elemento de una sección libre. Quien sube la foto, una persona miembro del negocio, declara si se
  reconoce a alguien y, si es así, que tiene su permiso; sin eso no se sube (decisión del laboratorio del 2026-11-12). El
  subpath `./imagenes` decide con los bytes (solo JPEG, PNG y WebP; un SVG o un HTML disfrazado no pasan) y, con `sharp`
  inyectado, saca variantes WebP de 480 a 1280 px sin EXIF, GPS ni XMP; el original no se guarda. El editor pone la
  variante más ancha que cabe en los 200 KB de la página o dice cuánto excede, y propone el texto alternativo desde la
  sección, POR CONFIRMAR hasta que una persona lo escribe o lo confirma. La galería sube, lista y sirve en
  `/api/imagenes/<negocio>` (`servicios/imagenes.ts`), y el lienzo, la revisión, los contactos y la publicación rinden con
  los bytes del almacén (`servicios/recursos.ts`).

### Qué no hace

- No publica en internet: en el laboratorio publica en un Caddy local con certificados de prueba. Internet espera un
  servidor contratado, el dominio del negocio apuntado a él y que una persona lo declare (`LANDINGS_PUBLICACION_REAL=1`).
  Una página con formulario espera además el aviso vigente.
- No capta personas reales: eso espera el aviso de privacidad revisado por un abogado, una página publicada y una persona
  que lo declare (`LANDINGS_CAPTURA_REAL=1`).
- No mide conversión: sin visitantes reales la conversión es desconocida.
- No escribe etapas de un funnel: las lee.
- No inventa logo, dominio, liga ni aviso de privacidad: queda POR CONFIRMAR.
- No incrusta videos de YouTube ni de otra plataforma: cargan rastreadores y la regla `sin_rastreadores` es infirmable. Cómo
  entra el video del negocio (archivo propio en el paquete o liga que sale de la página) está sin decidir.
- No sabe si una frase libre es una promesa: caza léxico. Lo que se cuele lo ve la persona que aprueba.
- El editor no toca lo que es dato del negocio: nombre, nichos, precio, acción principal, formulario y aviso se cambian en el
  inquilino. Tampoco admite colores, tamaños ni fuentes sueltos, ni código: solo valores del catálogo.

## Casos de uso

- **El vendedor de una pyme pide una landing por A2A**: manda el objetivo, y el inquilino sale de su token.
- **Una agencia da de alta un cliente**: declara su marca, sus claims y su funnel en un archivo de `corpus/`, sin código.
- **Una campaña de intención**: la página de `decide` va sin índice ni salidas de más, y fuera del sitemap.
- **Un negocio sin marca definida**: dice «verde bosque y crema», ve la vista previa y dice que sí.
- **Una persona corrige una página generada**: cambia un titular, quita un bloque o la pasa a fondo oscuro, sin regenerar y
  sin poder colar una promesa que no esté en la lista.

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18` (`engines`).
- **Dependencias del sistema**: `zod`. Usa `tools/trio`, `tools/pymes-marketing`, `tools/grafo-conocimiento` y
  `tools/conocimiento` por ruta relativa a su `dist`. Empaquetarla pide volverlas peers.
- **CPU, GPU y memoria**: no medido. Una corrida de la matriz cabe en esta máquina; ver `docs/goals/landing-nicho-parada.md`.
- **Navegador**: Chromium de Playwright, para el Supervisor. Sin navegador los gates que miden quedan `no_ejecutable` y nada se
  aprueba.
- **Servicios externos**: OpenRouter para el copy, con la clase `redaccion-de-marketing`. Sin llave, plantillas.
- **Variables de entorno**: `OPENROUTER_API_KEY`, solo en el proceso del Ejecutor. `LANDING_DATOS`, `LANDING_REDACTOR` y
  `LANDING_SITIOS_PERMITIDOS`.
- **Almacenamiento**: `.datos/` local, sin versionar: volumen de paquetes, PGlite del Orquestador, expediente, libro de gasto
  y `landings/` (el almacén del editor en el laboratorio). Fuera del laboratorio, las tablas `lp_*` de
  `supabase/migrations/20261109100000_lp_landings.sql`, que se aplica a mano. Las altas de negocios y miembros son SQL del
  operador.
- **Salida del perímetro (C4)**: al modelo llega marca, nicho, etapa, promesas y ranuras. Nada de terceros. Ese proveedor recibe
  esos textos: es decisión de flujo de datos, no de precio.

## Estado

> **Estado: el editor de landings, completo en el laboratorio (PRP-014, 10 fases, 2026-11-10).** La corrida 1 del goal
> `landing-nicho` sigue en espera del veredicto del laboratorio (2026-11-05). Solo marcas ficticias y Turno 25, y nada publicado
> en internet: el formulario no capta personas reales hasta que el aviso de privacidad esté vigente, la página esté publicada
> y una persona declare `LANDINGS_CAPTURA_REAL=1`; la publicación sale solo a dominios de prueba hasta tener servidor, dominio
> y `LANDINGS_PUBLICACION_REAL=1`. Las reglas, el prompt y el modelo son superficie de CDC: el de los dos chequeos del
> formulario se firmó el 2026-11-10, y el resto sigue en borrador para la corrida 2.

## Uso

```bash
node servicios/laboratorio.ts   # levanta los tres procesos y sirve la galería en local; con --modelo, el Ejecutor gasta
node evidencia/matriz.ts        # corre la matriz con modelo real; --plantillas no gasta
```

Con la galería arriba, el panel de la app (`/landing-pages`) lista las páginas y pide nuevas: `servicios/panel.ts` conversa con el
Orquestador, porque los secretos del trío nacen en ese proceso. Ahí el texto sale de plantillas y no gasta, y el diseño se elige en una galería con una página real de cada uno. Aprobar sigue
en la galería.

Dar de alta un cliente es un archivo en `corpus/`: su marca, sus claims con fuente, sus nichos y su funnel. Un perfil de funnel
nuevo es un archivo en `datos/perfiles/`, y cada etapa cae en exactamente una de las ocho canónicas.

Lo que no se puede apagar con firma está marcado `infirmable` en `reglas/landing.json` y además lo exige el código: claims,
prueba, patrones oscuros y datos del visitante dañarían a quien no firmó.

Editar (`@tu-scope/landing-nicho/editor`): `aplicaParche(spec, { inquilino, autor }, parche)` devuelve la especificación nueva o
el motivo del rechazo; `edita`, `deshaz`, `rehaz` y `vuelveA` llevan el historial, y `ranurasDe(spec)` lista lo editable. El
lienzo es `renderiza(spec, recursos, { marcas: true })`: el mismo paquete con `data-bloque`, que nunca se aprueba ni se publica.

Guardar (`@tu-scope/landing-nicho/almacen`): `almacenArchivo(carpeta)` en el laboratorio, o `almacenSupabase({ rpc: (f, a) =>
supabase.rpc(f, a) })` con el cliente de la sesión del usuario. `crea` registra una landing con su versión 1 (el mismo `origen`
devuelve la misma), y `versiones(negocio)` es el historial que usa el editor.

La pantalla del editor habla con la galería (`servicios/editor.ts`): `GET` y `POST /api/landings/<negocio>/<landing>` abren
la landing y guardan un cambio (`{ base, accion }`, con 409 si `base` ya no es la última), y `…/lienzo/<archivo>` sirve la
página con marcas, su hoja y sus fuentes desde el render en memoria. Lo puro (`vistaEditor`, `guarda`) vive en `./editor`. En
el laboratorio el autor es la persona que firmó la app (`x-plano-persona`, con la llave `LANDING_GALERIA_LLAVE` o, sin
ella, la que la galería crea al arrancar en `.datos/llave-galeria`); con Supabase, además, la base decide con su sesión.
Las personas de un negocio y sus permisos: `GET` y `POST /api/acceso/<negocio>`; quién soy: `GET /api/acceso`.

## Pruebas

```bash
npm run prueba:tools -- landing-nicho
```

Las siembras con navegador real están en `evidencia/siembras-navegador.ts`: no van en `prueba:tools` porque piden Chromium.
Los ajustes de diseño del editor se miden igual en `evidencia/ajustes-navegador.ts` (5 páginas × 4 diseños × ajustes extremos y
compactos; 40 de 40 aprobadas el 2026-11-09).
Quién puede qué se prueba en `pruebas/acceso.ts` (archivo, firma y la galería entera) y `pruebas/acceso-base.ts` (todas las
migraciones `lp_` en PGlite, dos clientes sintéticos con cada rol y nueve siembras sobre la migración), con el mismo
escenario para los dos almacenes (`pruebas/_acceso.ts`). La revisión que sobrevive al reinicio, en `pruebas/revision.ts`. Historial, comparación, conflicto de dos personas y
comentarios en la galería, en `pruebas/historial.ts`; los comentarios en la base, con cuatro siembras, en
`pruebas/comentarios-base.ts`. La marca, en `pruebas/marca.ts` (fondos, escala y variantes de `lo_prohibido`) y
`pruebas/ficha.ts` (la ficha en archivo y en la base, y el Supervisor que caza lo que se le agrega). Que el chequeo nuevo no
cambie el veredicto de las páginas ya hechas: `node evidencia/lo-prohibido-paginas.ts <volumen>`. El brief, los topes,
el agente que no aprueba, la cola del Supervisor y la siembra de un visitante que no llega al modelo, en `pruebas/brief.ts`.
Las fotos, en `pruebas/imagenes.ts` (sin GPS y bien orientadas, lo disfrazado fuera, el alternativo, el peso y el
Supervisor), `pruebas/imagenes-galeria.ts` (subir con la declaración, otro negocio, el lienzo y el agente) y
`pruebas/imagenes-base.ts` (la migración en PGlite, con seis siembras). Con Chromium, `evidencia/imagenes-navegador.ts`:
20 de 20 páginas con fotos aprobadas el 2026-11-12, sin metadatos en sus imágenes.
El almacén se prueba en `pruebas/almacen.ts`: el mismo contrato en archivo y en Supabase, y el RLS actuando como cada rol en un
Postgres efímero (PGlite) con la migración aplicada dos veces. Las rutas del editor, en `pruebas/editor-laboratorio.ts`, con
un servidor HTTP en proceso. El recorrido completo en Chromium, con la app y la galería encendidas, está en
`evidencia/editor-navegador.ts` (22 de 22 el 2026-11-09, con la sección libre y la biblioteca). Edita copias de prueba, no
las páginas del trío. La sección libre y la biblioteca se prueban en `pruebas/libre.ts`, con siembras juzgadas por el
Supervisor. En `evidencia/libre-navegador.ts` una sección libre con todos sus elementos se mide con Chromium en 5 páginas,
4 diseños y fondo claro u oscuro: 40 de 40 aprobadas el 2026-11-09. La revisión y la aprobación, en `pruebas/revision.ts`:
una siembra por familia de chequeo queda en rojo y señalada en su sección, y el ciclo revisar → aprobar → editar. El
recorrido del editor llegó a 27 de 27 con esos pasos. La reescritura con IA, en `pruebas/reescritura.ts`: la propuesta, la
promesa inventada que se descarta y no entra ni al aceptarla, y la conversación con un Orquestador de prueba (acotar el
mapa, esperar la página, leer el gasto con una llamada sin costo). El recorrido llega a 30 de 30 con plantillas, y otra vez
con el modelo real el 2026-11-09: una llamada, US$0.0083 en el libro de gasto.
Las plantillas, en `pruebas/plantillas.ts`: cada etapa y diseño de cada negocio da la anatomía del trío con los textos POR
CONFIRMAR; el Supervisor la juzga entera y, escrita por el editor, la aprueba; duplicar copia igual y sin aprobación; y las
rutas. `evidencia/plantillas-navegador.ts` lo recorre en Chromium (17 de 17 el 2026-11-09) y borra lo que crea.
El formulario, en `pruebas/formulario.ts`: la página de Turno 25 con la casilla sin marcar, la trampa y el teléfono
opcional, aprobada por el Supervisor; la lectura del envío (cada rechazo sin repetir lo escrito), el UTM, el límite por
IP, la hoja CSV, el adaptador de archivo (juntar repetidos, tope diario, borrar con constancia, retención) y la vista de
laboratorio por HTTP real; y que no hay `service_role` en la recepción. La base, en `pruebas/contactos-base.ts`, sobre
PGlite actuando como cada rol: `lp_formulario` solo recibe y no lee nada, otro negocio no ve ni borra, los
consentimientos y las constancias no se editan, la purga a los 12 meses y el gate de la captura real.
`evidencia/formulario-navegador.ts` lo recorre en Chromium con el Supervisor real (18 de 18 el 2026-11-10) y borra la
landing que crea; los contactos de prueba los borra desde «Contactos».
La publicación, en `pruebas/publicacion.ts`: cada motivo por el que no se publica, el sitio de un dominio (rutas, robots,
sitemap, nada fuera de su carpeta, la foto que se cambia de un golpe y guarda tres), el registro de dominios y
publicaciones, la galería por HTTP real (publicar, servir byte por byte, responder a Caddy, despublicar, verificar por
TXT) y que Turno 25 no se publica sin gastar un juicio. La base, en `pruebas/publicacion-base.ts`, actuando como cada
rol. `evidencia/publicacion-caddy.ts` lo recorre con un Caddy real en Docker y certificados de prueba (17 de 17 el
2026-11-10): HTTPS con lo aprobado byte por byte, sin certificado para un dominio ajeno o sin verificar, Host distinto del
certificado rechazado, reemplazar, volver a la versión 1 y despublicar.
`evidencia/recorrido-final.ts` es la validación de punta a punta del PRP-014 (12 de 12 el 2026-11-10): el trío genera la
madre de Nogal y Sal, una persona la edita, el Supervisor la revisa, se aprueba, se publica desde el editor, Caddy la
sirve por HTTPS byte por byte y se despublica; Turno 25 no se publica, y su formulario recibe un contacto en la vista de
laboratorio que «Contactos» muestra y borra. Pide la app, la galería recién encendida, Chromium y Docker.
`evidencia/plano-de-punta-a-punta.ts` es la validación final de Plano (PRP-015, fase 10; 65 de 65 el 2026-11-14), en
Chromium con sesiones de verdad: tres personas sintéticas crean su cuenta en la app; la primera se queda como laboratorio
y da de alta a las otras con sus permisos. En Nogal y Sal, brief → borradores «Por aprobar» → video → ajustar →
comparar → comentar → revisar → aprobar → la prueba del laboratorio → publicar en `nogal-y-sal.test`, y Caddy sirve por
HTTPS byte por byte lo probado. En Faro Textil, un agente por MCP y por el CLI hace lo mismo hasta pedir la revisión;
aprobar, publicar y dejar la prueba con su credencial dan 403 y quedan en la bitácora; aprobado y probado por personas,
no se publica: lleva formulario y el aviso no está vigente. Otro agente ajusta una página de Nogal y Sal que sí se
publica. En Turno 25 sale el video en 9:16 y 16:9 con la marca de borrador, y la página aprobada y probada no se
publica (dirección canónica por confirmar y formulario sin aviso vigente). Pide la Supabase LOCAL del laboratorio
(`laboratorio/supabase`, proyecto `plano-lab`, puertos 5463x, solo la auth: `npx -y supabase@2.118.0 start --workdir
tools/landing-nicho/laboratorio`, con la salida a `/dev/null` porque imprime llaves), la app construida con
`NEXT_PUBLIC_SUPABASE_URL` y la llave anónima de ese proyecto, Docker con `caddy:2-alpine`, Chromium y la voz local del
video. Las cuentas sintéticas quedan en esa Supabase (se vacía con `db reset`).
