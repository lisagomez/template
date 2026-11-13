# BUSINESS_LOGIC.md — Landing pages

> **Hipótesis del 2026-11-09, firmada como hipótesis el mismo día, sin cliente real y con nada publicado.** Redactado por el agente a partir del goal
> (`docs/goals/landing-nicho.md`), su parada (`docs/goals/landing-nicho-parada.md`), el PRP-014 (editor visual, aprobado
> el 2026-11-08) y lo construido en `tools/landing-nicho`, `tools/trio` y `src/features/landing-pages`. Lo que ninguna
> fuente dice va marcado **[supuesto]** o **pendiente**. Cubre `tools/landing-nicho` y `src/features/landing-pages`. El
> trío (`tools/trio`) es una pieza genérica: hoy su único departamento es este, y no entra en este contrato.

---

## 1. Problema de Negocio

**Dolor:** el negocio necesita una página por nicho y por etapa del funnel, y hacerlas cuesta de tres formas:
- **A mano**, cada página pide diseño y texto. Con tres nichos y tres etapas ya son nueve páginas más la madre.
- **Con un generador de texto**, aparecen promesas que el negocio no puede sostener: una cifra de ejemplo, una garantía o un
  «el mejor». Publicarlas es publicidad engañosa **[supuesto: ante PROFECO]** y daña a quien las cree.
- **Con un editor tipo ClickFunnels** (observado el 2026-11-08), guardar publica al instante, y los colores sueltos, el
  código propio y los videos con rastreadores rompen la marca y la privacidad del visitante.

Hasta el PRP-014, las páginas del trío solo se podían aprobar o rechazar: corregir una frase obligaba a regenerar.

**Costo actual:** **pendiente, no medido.** Turno 25 no tiene todavía landings propias publicadas con las que comparar.

## 2. Solución

**Propuesta de valor:** un generador y editor de landings de nicho a conversión. Arma las páginas con la marca del negocio,
atadas a su lista de promesas aprobadas, para que el equipo las ajuste sin código y sin que nada de lo que prometen esté
inventado.

**Flujo principal:**
1. En el panel, la persona pide una landing: negocio, nichos, etapa del funnel y diseño. Otro agente puede pedirla por A2A.
2. El trío la genera: el Orquestador resuelve la marca y el contexto, el Ejecutor arma la especificación y el paquete
   estático, y el Supervisor lo juzga ya renderizado con 27 chequeos en un navegador real.
3. La persona la ajusta en el editor. Cambia textos libres (con el mismo filtro que el modelo), elige promesas de la lista,
   agrega, quita y ordena bloques, y elige diseño y ajustes de diseño de un catálogo cerrado. Cada cambio es una versión
   que se deshace, se compara y se recupera.
4. Pide revisión, ve los hallazgos sobre sus bloques y **aprueba la huella** exacta del paquete. Editar revoca la aprobación.
5. Con los gates humanos cerrados: **publica** ese paquete exacto en su dominio propio, y el formulario guarda el contacto
   del visitante con su consentimiento.

**Hoy (2026-11-09):** los pasos 1 y 2 corren en laboratorio, y del paso 3 existen el núcleo de edición y el almacén. La
pantalla del editor, la aprobación desde el editor, la publicación y el formulario son las fases 3 a 9 del PRP-014.

## 3. Usuario Objetivo

**Rol:** el equipo de **Turno 25**, la casa, que lanza y ajusta las landings de sus propios nichos (por ejemplo, despachos
contables). Es decisión del laboratorio (2026-11-08, «solo mi negocio») y lo que pide la doctrina de marca blanca: uso propio
antes de vender.

**Contexto:** quien edita no es técnica. Ve la página tal como se publicará y aprueba desde el panel. El negocio no escribe
código ni toca el formato interno: su marca, sus promesas con fuente, sus nichos y su funnel se declaran una vez.

**Después [supuesto]:** agencias o pymes de marca blanca, cada una como un negocio con sus miembros. Venderlo así pide
revisar este contrato: precio, canal y la AISIA de cada uno.

**Quien no es usuario y sí es parte:** el **visitante** de la página, que no firmó nada. Recibe las promesas y, con la fase 8,
deja sus datos.

## 4. Arquitectura de Datos

**Input:**
- el corpus del negocio: marca con sus reglas duras, promesas con su fuente y su respaldo, nichos, funnel y lo prohibido;
- el contexto de funnel declarado, solo en agregados (sin contexto se hace la página neutra de `descubre`);
- el pedido (nicho, etapa, diseño) y las ediciones de la persona;
- con la fase 8, lo que el visitante escribe en el formulario.

**Output:**
- la especificación declarativa de cada página, versionada;
- el paquete estático (HTML y CSS, sin JavaScript, sin terceros y con CSP), con su huella SHA-256;
- el veredicto del Supervisor, con regla y evidencia por hallazgo;
- con la fase 9, la página publicada; con la fase 8, los contactos con su consentimiento y su origen (UTM).

**Storage (Supabase, `supabase/migrations/20261109100000_lp_landings.sql`, aplicada a mano):**
- `lp_inquilino`: los negocios. Alta del operador con SQL.
- `lp_membresia`: quién del equipo es dueño o editor de qué negocio. Alta del operador con SQL.
- `lp_landing`: cada landing con su ruta, su título, su origen (`trio:<tarea>` si la generó el trío) y su versión actual.
- `lp_version`: el historial, una versión por cambio. No se reescribe ni se borra, y el autor y la hora los pone la base.
- `lp_bloque_guardado` (`supabase/migrations/20261109200000_lp_bloques.sql`, fase 4): la biblioteca de secciones de cada
  negocio, con nombre. Al insertarse en una landing se revisa entera contra esa página.
- `lp_aprobacion` (`supabase/migrations/20261109300000_lp_aprobaciones.sql`, fase 5): quién aprobó qué huella de qué
  versión, después de que el Supervisor la aprobara. Una por versión, sin reescribirse.
- Los contactos (`supabase/migrations/20261110100000_lp_contactos.sql`, fase 8, tras la firma de C3 y AISIA del
  2026-11-10): `lp_contacto` (una persona por negocio, juntando sus envíos por correo o teléfono), `lp_envio` (cada
  envío con su landing, su versión y su UTM), `lp_consentimiento` (uno por envío: versión del aviso y finalidad; no se
  edita), `lp_borrado` (la constancia de cada borrado, sin datos personales: el id del contacto, el motivo, quién y
  cuándo) y `lp_bitacora_contactos` (exportar, borrar y la retención: quién, cuándo y cuántos). Desde internet se
  escribe solo por `lp_recepcion.recibe_envio`, con el rol dedicado `lp_formulario`, que no lee ninguna tabla.
- La publicación (`supabase/migrations/20261110200000_lp_publicacion.sql`, fase 9, tras la revisión 2 del C3 y la AISIA
  de la publicación, firmadas el 2026-11-10): `lp_dominio` (cada dominio de un solo negocio; nace sin verificar y no
  recibe certificado ni páginas hasta verificarse por su TXT) y `lp_publicacion` (qué versión y qué huella salió en qué
  dominio y ruta, con las promesas confirmadas, quién, cuándo y cómo se retiró; una sola activa por ruta y nada se
  borra). Solo escribe el publicador, con el rol dedicado `lp_publicador`, después de volver a juzgar el paquete.
- Plano (spec 016, PRP-015 fase 1; `supabase/migrations/20261112100000_lp_plano_acceso.sql`): `lp_permiso` (qué puede
  cada persona en cada negocio además de ver y editar: aprobar, publicar o ver contactos), `lp_bitacora_permiso` (cada
  alta y baja de un permiso: quién, a quién, cuál y cuándo; no se borra), `lp_laboratorio` (quién es del laboratorio;
  alta del operador con SQL), `lp_revision` (cada veredicto del Supervisor con la versión y la huella que juzgó; lo
  escribe solo el revisor, con el rol dedicado `lp_revisor`) y `lp_version.agente` (una versión la hace una persona o un
  agente, nunca los dos; la llena la fase 8). **Decisiones del laboratorio del 2026-11-12:** aprobar y publicar los da
  solo el laboratorio, y los puede dar a alguien del cliente; ver contactos lo da el laboratorio o quien ya lo tiene, y
  el laboratorio lo puede tener para dar soporte solo si se lo da alguien del cliente.
- `lp_comentario` (Plano, fase 2; `supabase/migrations/20261112200000_lp_plano_comentarios.sql`): los comentarios por
  sección de una versión, que ven el laboratorio y el cliente. Su texto no se edita; lo único que cambia es el cierre,
  que hace solo una persona (la base pone quién y cuándo). Ningún comentario va a un modelo.
- `lp_ficha` (Plano, fase 3; `supabase/migrations/20261112300000_lp_plano_ficha.sql`): la ficha de la marca de cada
  negocio, con lo que su marca no usa además de lo que trae el corpus. La editan los miembros del negocio; la base pone
  quién la cambió y cuándo. El Supervisor suma las dos listas en cada revisión (el chequeo `lo_prohibido`).
- `lp_imagen` y `lp_imagen_variante` (Plano, fase 5; `supabase/migrations/20261112400000_lp_plano_imagenes.sql`): las
  fotos de cada negocio. La ficha lleva la declaración de quien la subió sobre las personas que se reconocen en ella
  (`ninguna` o `con-permiso`, **decisión del laboratorio del 2026-11-12**: se declara al subirla, y sin ella no se sube),
  quién y cuándo, que pone la base. Las variantes son WebP sin EXIF, GPS ni XMP; el original no se guarda. Nada de esto
  se cambia después: otra foto es otra imagen. Las ven y las suben los miembros del negocio.
- `lp_video` y `lp_video_archivo` (Plano, fase 7; `supabase/migrations/20261113100000_lp_plano_videos.sql`): los videos
  de cada landing que aprobó el Supervisor de video, con su guion (cada frase con los hechos que la respaldan), su
  tratamiento, su cola de entrega (título, descripción, miniatura), la composición con que se rindieron y sus archivos
  (borradores con marca, hojas de cuadros, la voz guardada, que no se vuelve a sintetizar). Lo guarda una persona del
  negocio, a su nombre, y no se cambia: otra idea es otro video. Lo único que se agrega, una vez, es la aprobación de una
  persona con el permiso `aprueba`, con los finales sin marca; con ella queda aprobado su guion (RF-85).
  Desde la fase 7b guarda también qué servicio externo usó (`externos`: la voz de ElevenLabs, la imagen generada) y, si
  llevó una, la imagen generada, para rendir el final con la misma.
- `lp_servicio_externo` y `lp_bitacora_servicio` (Plano, fase 7b; `supabase/migrations/20261113200000_lp_plano_servicios.sql`):
  qué servicio externo del video tiene encendido cada negocio (ElevenLabs, el generador de imágenes de OpenAI, HeyGen),
  con la voz o el avatar elegidos, la declaración de quien lo encendió si son de una persona real, y el tope del mes que
  fijó el laboratorio; y la bitácora de quién lo encendió, lo apagó o fijó el tope. **Decisión del laboratorio del
  2026-11-13**: lo enciende una persona del cliente con permiso de aprobar; lo apaga ella o el laboratorio. El proceso de
  medios, el único con las llaves, lo lee con su rol `lp_medios` y nada más.

En el laboratorio, lo mismo vive en archivos locales sin versionar, junto a los datos de la herramienta. Quién puede qué
vive en `.acceso.json`, con las mismas reglas que la base; mientras no tenga a nadie del laboratorio, la primera persona
con sesión puede quedarse como laboratorio (con Supabase eso no existe).

### Respaldo — qué pierde ESTE producto si arde el servidor

> No hay respaldo implícito. **Lo que no esté en esta tabla ni en la del servidor (§4 del
> [índice de la raíz](../../../BUSINESS_LOGIC.md)), no se respalda.** El inventario completo, la
> regla para decidir criticidad y los gates de verificación están en
> **[`docs/FASE0-INFRAESTRUCTURA.md`](../../../docs/FASE0-INFRAESTRUCTURA.md) §9**. Esta tabla se firma con este contrato.

Regla de criticidad, en una pregunta: **¿se puede reconstruir?**
Sin pérdida → no se respalda · Con trabajo → respaldo normal · **No** → respaldo inmutable.

| Activo del producto | ¿Reconstruible? | Criticidad | Destino |
|---|---|---|---|
| `lp_landing` y `lp_version` (las landings y su historial) | **No.** La versión 1 la rehace el trío, pero las ediciones de una persona y quién hizo qué no se regeneran | **Crítica** | La fila «Supabase (tablas del proyecto)» del servidor: PITR del proveedor + dump lógico mensual |
| `lp_inquilino` y `lp_membresia` | Sí, con trabajo: el operador vuelve a dar de alta negocios y miembros | Media | La misma fila de Supabase |
| `lp_aprobacion` (quién aprobó qué huella; fila agregada el 2026-11-09, antes de construir la fase 5) | **No.** Es constancia de una decisión de una persona: la huella se recalcula, quién la aprobó y cuándo no | **Crítica** | La fila «Supabase (tablas del proyecto)» del servidor |
| `lp_bloque_guardado` (la biblioteca del negocio; fila agregada el 2026-11-09, antes de construir la fase 4) | Sí, con trabajo: cada sección sigue dentro de las landings que la usan, pero la biblioteca y sus nombres se rehacen a mano | Media | La misma fila de Supabase |
| `lp_contacto`, `lp_envio` y `lp_consentimiento` (los contactos y su constancia; filas agregadas el 2026-11-10, antes de construir la fase 8) | **No.** Lo que dejó una persona y lo que aceptó no se regeneran | **Crítica**, respaldo inmutable | La fila «Supabase (tablas del proyecto)» del servidor. **Retención firmada** (AISIA del 2026-11-10): el contacto se borra solo 12 meses después de su último envío (`lp_privado.purga_contactos`, que agenda una persona); a petición se responde en 20 días hábiles y se borra en 15; las copias caducan en 365 días como máximo y, al restaurar una, se vuelven a aplicar los borrados de la copia más reciente (`lp_privado.reaplica_borrados`); **fuera** del archivo legal de 7 años |
| `lp_publicacion` (qué se publicó, dónde, quién y con qué promesas confirmadas; fila agregada el 2026-11-10, antes de construir la fase 9) | **No.** Es constancia de una decisión de una persona | **Crítica** | La fila «Supabase (tablas del proyecto)» del servidor |
| `lp_dominio` (los dominios de cada negocio y su verificación; fila agregada el 2026-11-10) | Sí, con trabajo: se vuelven a dar de alta y a verificar por su TXT | Media | La misma fila de Supabase |
| Archivos publicados (la foto de cada dominio) y certificados | Sí: la foto se rehace de las versiones publicadas y su huella; Caddy vuelve a emitir los certificados | — | **No se respalda** |
| `lp_borrado` y `lp_bitacora_contactos` (constancias sin datos personales; fila agregada el 2026-11-10) | **No.** Son la prueba de que se borró y de quién exportó | **Crítica** | La misma fila de Supabase. Sí entran al archivo legal: no llevan datos personales |
| `lp_bitacora_permiso` (quién dio o quitó qué permiso; fila agregada el 2026-11-12, con la fase 1 de Plano) | **No.** Es la constancia de quién abrió el acceso a datos personales y a publicar | **Crítica** | La fila «Supabase (tablas del proyecto)» del servidor. Sin datos personales: entra al archivo legal |
| `lp_permiso` y `lp_laboratorio` (fila agregada el 2026-11-12) | Sí, con trabajo: el laboratorio vuelve a dar los permisos, guiado por la bitácora | Media | La misma fila de Supabase |
| `lp_revision` (el veredicto del Supervisor de cada versión con su huella; fila agregada el 2026-11-12) | **No del todo.** El render es determinista, pero las reglas cambian: el veredicto con que se aprobó una huella es constancia, y la base exige uno aprobado para aprobar | **Crítica** | La fila «Supabase (tablas del proyecto)» del servidor |
| `lp_comentario` (los comentarios por sección y quién los cerró; fila agregada el 2026-11-12, con la fase 2 de Plano) | **No.** Lo que escribió una persona no se regenera | **Crítica** | La fila «Supabase (tablas del proyecto)» del servidor |
| `lp_ficha` (lo que la marca de un negocio no usa, además del corpus; fila agregada el 2026-11-12, con la fase 3 de Plano) | Sí, con trabajo: el negocio vuelve a escribir su lista | Media | La misma fila de Supabase |
| `lp_imagen` y `lp_imagen_variante` (las fotos de cada negocio y la declaración de quien las subió; fila agregada el 2026-11-12, con la fase 5 de Plano) | **No del todo.** El negocio puede volver a subir sus fotos, pero la declaración sobre quien sale en ellas, con quién la hizo y cuándo, es constancia | **Crítica** | La fila «Supabase (tablas del proyecto)» del servidor. Pueden llevar la cara de alguien: no entran al archivo legal |
| `lp_video` y `lp_video_archivo` (los videos de cada landing, su guion y quién los aprobó; fila agregada el 2026-11-13, con la fase 7 de Plano) | **No del todo.** El video se puede pedir otra vez, pero la voz no sale idéntica y la aprobación de una persona, con su guion, es constancia de lo que se dijo en nombre del negocio | **Crítica** | La fila «Supabase (tablas del proyecto)» del servidor. Pesan: unos 2 MB por video con sus finales |
| `lp_servicio_externo` y `lp_bitacora_servicio` (qué servicio externo encendió cada negocio, quién y su tope; fila agregada el 2026-11-13, con la fase 7b de Plano) | **No.** Quién permitió mandar el contenido de su negocio a un tercero, y cuándo, es constancia | **Crítica** | La fila «Supabase (tablas del proyecto)» del servidor |
| Bitácora y caché del proceso de medios (`<datos>/medios/`: cada pedido a un servicio externo con su costo, y lo que devolvió por su huella) | **No del todo.** Lo guardado se puede volver a pedir, pero cuesta y no sale idéntico; la bitácora del gasto no se rehace | Media | Hoy en la máquina del laboratorio; antes de un cliente real, en el servidor con su respaldo |
| Corpus del negocio (marca, promesas, nichos, funnel) | Sí: está en git | Baja | git |
| Paquetes renderizados | Sí: el render es determinista y la misma especificación da la misma huella | — | **No se respalda**: se rehace de la versión |
| Almacén, volumen y gasto del laboratorio | Sí: páginas ficticias y de Turno 25 que se regeneran | — | **No se respalda**: es laboratorio y no vive en el servidor |
| Permisos, revisiones, comentarios y fotos del laboratorio (`.acceso.json`, `revisiones.jsonl`, `comentarios.json`, `.ficha.json` y `.imagenes/`, archivos locales) | Sí: personas, páginas y fotos de prueba | — | **No se respalda**: es laboratorio |
| Contactos del laboratorio (archivo local) | No hace falta: son contactos de PRUEBA con correos `.invalid` | — | **No se respalda**. La retención de 12 meses corre igual |

**Antes de construirse, no después:**
- **Contactos, envíos y consentimientos (fase 8).** Ya en la tabla de arriba. No se reconstruyen, y el consentimiento es
  constancia: Crítica, con respaldo inmutable. Un contacto borrado a petición sigue en los respaldos hasta que caducan.
  **Retención firmada el 2026-11-10** con la AISIA del formulario (`docs/goals/landing-nicho-aisia.md`):
  - el contacto y sus envíos se borran 12 meses después del último envío;
  - a petición, se responde en 20 días hábiles y se borra en 15;
  - las copias caducan en 365 días como máximo, y la lista de borrados se vuelve a aplicar al restaurar;
  - los contactos quedan fuera del archivo legal de 7 años.

  La misma retención va en el aviso de privacidad (`docs/goals/landing-nicho-aviso-privacidad.md`). En el manifiesto del
  producto entra cuando el producto tenga uno, antes del primer contacto real.
- **Dominios propios y publicaciones (fase 9).** Ya en la tabla de arriba.

**RPO / RTO:** los del servidor, en el §4 del índice de la raíz: desconocidos hasta cerrar GATE 3.

## 5. KPI de Éxito

**Métrica principal del editor** (criterio del PRP-014, aprobado el 2026-11-08): una persona sin conocimientos técnicos
ajusta una landing de Turno 25 (texto, orden de bloques, diseño) y la deja aprobada **en menos de 10 minutos**. **No medido
todavía:** la fase 10 cerró la validación automática el 2026-11-10 y deja esta medición al laboratorio, con una persona.

**Métrica de negocio:** la conversión por nicho × etapa. Es **desconocida**: sin visitantes reales no hay conversión que
medir. Medirla es la corrida 2 del goal, que espera el veredicto del laboratorio sobre la parada. **Meta: se fija después de
medir**, no antes.

Ya medido en laboratorio, con marcas ficticias y Turno 25:
- **Corrida 1 (2026-11-05):** 31 páginas aprobadas por el Supervisor. Desde entonces una persona aprobó en el laboratorio
  una sola página, de una marca ficticia. Ninguna de Turno 25 tiene aprobación de una persona, y ninguna se publicó.
- **27 chequeos**, cada uno con su siembra que lo pone en rojo.
- **Editor y almacén (2026-11-09):** 170 de 170 pruebas, y 40 de 40 páginas aprobadas en un navegador real con los ajustes
  de diseño más extremos y más compactos.

## 6. Gobernanza (controles C4 y C7)

> Se llena SIEMPRE, aunque el proyecto sea chico. Plantilla completa en
> `.claude/gobernanza/plantillas/aisia.md`. La pregunta que responde esta sección no es
> *¿quién nos ataca?* sino **¿a quién dañamos si el sistema opera bien y se equivoca?**
> Esta AISIA cubre lo construido. El formulario y la publicación llevan la suya, más el modelo de amenazas (C3) formal, que
> se redactan y firman en las fases 8 y 9 del PRP-014. **Firmados por el laboratorio el 2026-11-10** (lisagomez), con las
> recomendaciones del agente tal cual:
> - el modelo de amenazas: `docs/goals/landing-nicho-c3.md` (editor, formulario y, anticipada, la publicación);
> - la AISIA del formulario: `docs/goals/landing-nicho-aisia.md`;
> - el aviso de privacidad: `docs/goals/landing-nicho-aviso-privacidad.md`, aprobado **como borrador**: no es vigente
>   hasta que lo revise un abogado con los datos reales del responsable.
>
> La firma abrió construir y probar el formulario en el laboratorio, no captar personas reales: eso espera el aviso
> vigente, una página publicada (fase 9) y que una persona declare `LANDINGS_CAPTURA_REAL=1`.
>
> **Plano** (PRP-015), los borradores que hace un agente sin preguntas, lleva la suya: `docs/goals/plano-aisia-agent-first.md`,
> **firmada por el laboratorio el 2026-11-12** (lisagomez), decisión «Mitigar». No cubre el video, las imágenes con
> personas ni los agentes de fuera: cada uno, su evaluación. La subida de fotos lleva su C3: `docs/goals/plano-c3-subida.md`,
> **firmado el 2026-11-12** (lisagomez) con tres decisiones que se construyen antes de que suba fotos una persona de un
> cliente real: decodificar en un proceso sin red ni secretos, retirar una foto y topes de subida. El render local de
> los videos lleva el suyo: `docs/goals/plano-c3-render.md`, **firmado el 2026-11-13** (lisagomez): sin red ni llaves,
> solo el comando `render` de HyperFrames, 180 s por video y, antes de composiciones de un cliente real, un espacio de
> archivos propio para el render.

| Punto | Respuesta |
|---|---|
| **Datos personales que toca** | **Hoy:** las cuentas del equipo, que vienen de la base común de la app, y su id como autor de cada versión. El corpus no lleva datos de terceros. **Con la fase 8:** nombre, correo, teléfono y empresa del visitante que llena el formulario, su consentimiento y el UTM de la URL de llegada. No lleva id de visitante persistente ni rastreadores. |
| **Partes afectadas** | El **visitante**, que no firmó nada; el negocio cuya marca habla; el equipo que edita y aprueba. |
| **Daño con el sistema operando bien** | **1. Una promesa que el negocio no puede sostener.** Las promesas salen textuales de la lista aprobada y no se escriben a mano. El texto libre, del modelo o de una persona, pasa un filtro léxico que caza cifras, garantías, comparativos y lo que la marca no usa. **Caza léxico, no significado:** lo que se cuele lo ve la persona que aprueba. **2. Una promesa vieja.** «Construido, probado en laboratorio» puede dejar de ser cierto: antes de publicar se revisa cada promesa contra el estado de ese día. **3. Un patrón oscuro** (urgencia falsa, casilla premarcada): lo rechazan chequeos infirmables, igual en lo editado a mano. **4. Aprobar sin mirar.** La aprobación es por huella y editar la revoca, pero el riesgo de fondo, la fatiga de aprobación, lo sigue cargando la persona. **5. Lo POR CONFIRMAR publicado** (logo, liga, video): queda marcado y a la vista de quien aprueba, pero hoy el Supervisor aprueba una página con pendientes. Solo rechaza un formulario sin aviso de privacidad declarado. Si se publica con pendientes es **pendiente** de decidir en la fase 9, y el aviso tiene que ser real antes del primer contacto (fase 8). **6. Un giro regulado** (salud, finanzas u otro sensible, declarado por negocio): sin regla, en conflicto o en duda, el chequeo no da veredicto y escala a una persona, y eso no se cierra desde el editor. |
| **Riesgos que ninguna firma autoriza** (límite de C5) | Se **rediseñan**, no se aceptan. Las reglas marcadas infirmables también las exige el código: claims sin fuente, prueba inventada, patrones oscuros, datos del visitante y rastreadores de terceros (`sin_rastreadores`). Tampoco existe publicar al guardar, ni un interruptor para saltarse un chequeo «porque lo editó una persona». Los videos de YouTube u otra plataforma no se incrustan: cargan rastreadores. |
| **Salida del perímetro** | Al modelo (OpenRouter, clase `redaccion-de-marketing`) llegan la marca, el nicho, la etapa, las promesas y las ranuras que debe llenar. Nada de terceros: los contactos de la fase 8 nunca van al modelo. Los comentarios de Plano tampoco. Ese proveedor recibe esos textos: es decisión de flujo de datos, no de precio. |
| **Acciones irreversibles** | **Publicar** en un dominio (fase 9, gate humano): despublicar retira la página, pero lo que un visitante ya leyó no se retira. **Guardar un envío del formulario** (fase 8, tras firma). **Emitir un certificado** para un dominio: solo para dominios registrados. Aprobar no publica, y nada de esto existe todavía. |
| **Vía de apelación humana** | Volver a cualquier versión y despublicar. Editar revoca la aprobación. Con la fase 8, el visitante pide que se borre su contacto y revoca su consentimiento por la vía que dice el aviso de privacidad. El negocio corrige su lista de promesas, y una página con una promesa que ya no está en la lista se rechaza en la siguiente revisión. |
| **Aislamiento de datos** | RLS por membresía al negocio en toda tabla `lp_*`, sin ninguna política para `anon` y sin `service_role` en ninguna superficie (C7). Los ayudantes de pertenencia viven en un esquema privado que la API no expone, y la base pone el autor y rechaza la página de otro negocio. Lo prueba un Postgres efímero actuando como cada rol. El formulario público (fase 8) escribirá con un rol dedicado sin bypass de RLS, y las páginas publicadas son archivos estáticos que no leen la base. El laboratorio solo atiende en 127.0.0.1 y rechaza otro origen. **Desde el 2026-11-12 (Plano):** ser miembro deja ver y editar; ver los contactos, aprobar y publicar piden cada uno su permiso por negocio, también en la base, y la galería solo atiende a la persona que la app firmó con su sesión. |

## 7. Especificación Técnica (Para el Agente)

### Tipo de proyecto
**Tipo:** aplicación: el panel del template, desplegado en el VPS de Hetzner con Caddy (`docs/DEPLOY-HETZNER.md`).
- **Dominio del panel:** **pendiente**.
- **Dominios de las landings:** los del negocio, en la fase 9.
- **Registro:** este contrato. En `project_settings` cuando se configure el despliegue.

### Features (Feature-First)
- **`tools/landing-nicho`**: el núcleo, sin React, Next ni Supabase. Incluye:
  - contratos, resolutor de marca, lector de contexto, redactor atado a promesas, generador nicho × etapa, render
    determinista y los 27 chequeos;
  - `./editor`: parches, ajustes de diseño y versiones;
  - `./almacen`: puerto, adaptador de archivo y adaptador Supabase por RPC.
- **`src/features/landing-pages`** + `/landing-pages`: la lista por negocio, el alta que conversa con el Orquestador y, desde
  la fase 3, el editor.
- **`tools/trio`**: Orquestador, Ejecutor y Supervisor por A2A, como pieza genérica.

### Stack confirmado
- Next.js 16 + React 19 + TypeScript + Tailwind 3.4.
- Supabase (Auth + Database), con la sesión del usuario y la llave anónima.
- Zod en toda frontera.
- Playwright: el Supervisor mide en Chromium, y sin navegador nada se aprueba.
- **Cobro en línea:** no cobra. Es uso propio **[supuesto: hasta vender la marca blanca]**.

### Próximos pasos
1. [x] Núcleo de edición (PRP-014 fase 1, 2026-11-09)
2. [x] Almacén de landings con RLS (fase 2, 2026-11-09)
3. [x] Editor visual, sección libre, revisión y aprobación, IA desde el editor y plantillas (fases 3 a 7, 2026-11-09)
4. [x] Formulario y contactos en el laboratorio (fase 8, 2026-11-10): C3, AISIA, aviso (como borrador), retención y el
   CDC de dos chequeos del Supervisor, firmados. La captura real espera el aviso vigente y la fase 9
5. [x] Publicación y dominio propio en el laboratorio (fase 9): revisión 2 del C3 y AISIA de la publicación firmadas el 2026-11-10 y
   construida en el laboratorio (Caddy local, certificados de prueba). Internet espera servidor, dominio y autorización
6. [ ] Validación final (fase 10): la automática pasó el 2026-11-10 (`validate` 36/36 y el recorrido de punta a punta,
   12 de 12). Falta que una persona sin conocimientos técnicos mida el KPI del editor: ajustar y aprobar en menos de 10 minutos
7. [ ] Veredicto del laboratorio sobre la parada de la corrida 1. Con «sigue», la corrida 2 mide conversión

---

**Firma:** lisagomez (responsable del proyecto), como hipótesis · Fecha: 2026-11-09. Firmó tal cual, con los puntos
**[supuesto]** y **pendiente** abiertos. El de publicar con «POR CONFIRMAR» lo decidió el laboratorio el 2026-11-10: **no** se publica nada con algo por confirmar.
