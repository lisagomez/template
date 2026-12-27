# Editor de landings (PRP-014): en qué quedamos

**Al día al:** 2026-11-14

**Añadido:** 2026-11-10 · **Estado:** las 10 fases cerradas en el laboratorio, en la rama `landing/editor-visual`
(sobre `landing/trio-nicho`). Las dos están en `main` desde el PR #300 (merge `c02a210`, 2026-11-11). **Plano**
(PRP-015, las 10 fases, rama `landing/plano-spec`) va a `main` por el PR #305, del 2026-11-14. El plan es
`.claude/PRPs/PRP-014-editor-visual-landings.md` y el contrato, `src/features/landing-pages/BUSINESS_LOGIC.md`; aquí
vive lo que el código no dice.

## Lo que decidió el laboratorio

- **Una sola base con el generador** de landings del goal `landing-nicho` (2026-11-08): el editor abre lo que hace el
  trío y lo que se crea desde plantilla, y lo juzga el mismo Supervisor.
- **Firmados por lisagomez el 2026-11-10:** el C3 (con su revisión 2, la publicación), la AISIA del formulario, la de la
  publicación y el CDC de dos chequeos del Supervisor (capa A basta). El aviso de privacidad se aprobó **solo como
  borrador**: aprobar el texto no lo hace vigente.
- **Plano (PRP-015), firmado por lisagomez el 2026-11-12:** el CDC del chequeo `lo_prohibido` (capa A basta) y la AISIA
  del flujo agent-first (`docs/goals/plano-aisia-agent-first.md`, «Mitigar»); y el C3 de la subida de fotos
  (`docs/goals/plano-c3-subida.md`), con tres cosas a construir antes de que suba fotos alguien de un cliente real:
  decodificar aparte sin red ni secretos, retirar una foto y topes (30 por persona por hora, 300 por negocio). El permiso
  de quien sale en una foto se declara al subirla (RF-70). El 2026-11-13 firmó el C3 del render de videos
  (`docs/goals/plano-c3-render.md`): solo `render` de HyperFrames, 180 s por video y, antes de composiciones de un
  cliente real, el render en un espacio de archivos propio. Ese día decidió también: el video dura a lo más 30 s (RF-71)
  y, por la tarde, que lleva la voz de su guion (RF-72) y se hace en las ocho estaciones del flujo de Levy (RF-73 a
  RF-85); en cámara, láminas y voz, mixto: local o, con permiso del cliente, HeyGen, el generador de imágenes de OpenAI
  y ElevenLabs (fase 7b, con C4 y AISIA); Plano deja el video listo y una persona lo sube. El peso máximo sigue abierto.
- **Fase 7 de Plano construida y firmada el 2026-11-13:** el video sale en la máquina por el trío (quien reparte,
  un agente por video, Supervisor de video con 10 reglas; 12 desde la 7b) con la voz Piper local verificada por el transcriptor Parakeet.
  En la galería no hay modelo (no tiene la llave): guion de plantilla y crítico por reglas; los prompts de guionista y
  crítico quedan inactivos hasta su proceso con llave y su capa B (así lo firmó el laboratorio, con el CDC del video y
  la revisión 1 del C3 del render). Antes de un cliente real: confirmar la licencia de la voz Piper. El release de sherpa-onnx reemplazó el archivo del transcriptor el 2026-11-07: la huella que fija el dictado
  ya no baja (se re-fijó en plano-video; el dictado sigue con la vieja). Decidido el 2026-11-12: el permiso de
  publicar puede tenerlo alguien del cliente y solo lo da el laboratorio; el laboratorio ve contactos solo si se lo da
  alguien del cliente que lo tiene. Sigue apagada la escala de espacios de Turno 25: el laboratorio no ha contestado.
- **Fase 7b de Plano construida y firmada el 2026-11-13:** servicios externos del video (ElevenLabs, imágenes de
  OpenAI, avatar de HeyGen), apagados por negocio. Decidido ese día (RF-86 a RF-89): los enciende una persona del
  cliente con permiso de aprobar (el laboratorio no), los apaga ella o el laboratorio, el tope lo fija el laboratorio
  (5, 5 y 10 USD al mes; subirlo es C5). Las llaves las tiene solo el proceso de medios (`--medios`); la galería no.
  Supervisor de video con 12 reglas (`video_imagenes`, `video_avatar`). Firmados con las recomendaciones tal cual: la
  AISIA de los servicios externos, el C3 del proceso de medios, la revisión 2 del C3 del render y el CDC de lo que se
  les manda. Aviso de contenido sintético construido en **todos** los videos (revisión 1 de la AISIA: la voz local
  también es sintética): la descripción para subirlo lo dice al final y «Para subirlo» recuerda la declaración de la
  red. CDC firmado el 2026-11-14: en `video_voz_dice_el_guion`, un número dicho con una palabra cuenta como su cifra (los de varias palabras fallan cerrado). **Ningún adaptador probado contra el servicio real**: la primera llamada real
  necesita llaves del laboratorio. **Antes de encender uno para un cliente real**: escribir en la AISIA la retención de
  cada proveedor y que no entrena con la API (decisión 2), y que el proceso de medios lea de la base con `lp_medios`
  (decisión 2 del C3). El clip subido por el negocio quedó fuera (pide su C3 de subida de video).
- **Fase 8 de Plano construida y firmada el 2026-11-14:** agentes por MCP y por el CLI `plano` (`tools/plano-mcp`),
  sobre las mismas rutas de la app con `Authorization: Bearer plano_ag_…`. Decidido ese día: la credencial la da **solo
  el laboratorio**, para un negocio; la revoca él o alguien del cliente con `aprueba`; el cliente ve la bitácora. La
  galería limita al agente a su negocio y a una lista cerrada (`servicios/entrada-agente.ts`) y anota todo. Evidencia con
  la app de verdad 28/28. Firmados con las recomendaciones tal cual: el C3 de la entrada de agentes y el CDC de la
  superficie MCP. **Antes de dar una credencial para un cliente real**: que venzan a los 90 días, tope de 600 peticiones
  por hora por credencial y la bitácora en la base. **Desde ya**: Plano solo se conecta a agentes sin terminal ni
  ejecución de código en la misma sesión (Hermes: perfil aparte, nunca el canal de Telegram). Visto: los negocios
  sintéticos no traen archivos de fuente y su video se escala.
- **Fase 9 de Plano construida el 2026-11-14:** antes de publicar en cualquier dominio, una persona del laboratorio
  abre la versión aprobada en su vista de laboratorio y deja constancia («La probé en el laboratorio»), atada a la versión
  y a su huella aprobada (RF-68, la regla del 2026-11-10). Sin ella no se publica (reglas de la galería y
  `lp_exige_publicable` en la base). Una versión nueva se prueba otra vez. Evidencia con Caddy real 21/21. Las
  evidencias del PRP-014 (`publicacion-caddy.ts`, `recorrido-final.ts`) ya no corren desde la fase 1. Sigue la fase 10.
- **Fase 10 de Plano (validación final) el 2026-11-14:** `evidencia/plano-de-punta-a-punta.ts`, 65/65 en Chromium con
  sesiones de verdad. Para eso, una Supabase LOCAL propia, `plano-lab` (`tools/landing-nicho/laboratorio/supabase`,
  puertos 5463x, solo auth; la app se construye con su URL y su llave anónima; `supabase start` a `/dev/null`). Las 13
  migraciones `lp_` entran dos veces en su Postgres. Solo Nogal y Sal se publica de punta a punta (Sonrisa Norte es de
  salud; Faro Textil y Turno 25 llevan formulario sin aviso vigente). Abierto para decidir: el editor pide revisar otra
  vez lo que el Supervisor del trío ya aprobó; un brief con parte de los nichos sale rechazado (`seo_completo`). Los
  10 minutos con una persona los mide el laboratorio. `validate` por partes en verde sobre `0485148` (37/37 y 3 011
  pruebas), en primer plano: en segundo plano el sistema lo cortó por la swap llena.
- **Tres reglas de publicación (2026-11-10):** se prueba primero en el laboratorio; una página con formulario no se
  publica mientras el aviso no esté vigente; nada se publica con algo POR CONFIRMAR.
- Editar, aprobar o publicar una landing es **este editor**. El ruteo de `AGENTS.md` («necesito una landing» →
  `website-3d`) no lo menciona, y cambiarlo es un CDC.

## Pendientes (al 2026-11-10)

**Los da o los decide el laboratorio**, en este orden de dependencia:

1. **Los 10 minutos.** Que una persona sin conocimientos técnicos ajuste y apruebe una landing de Turno 25 en menos de
   10 minutos: el único de los 8 criterios del PRP sin cumplir. Lo prueba el laboratorio con la app encendida.
2. **El aviso de privacidad.** Revisión de un abogado (confirma los artículos marcados ⚖) y los datos que solo da Turno 25:
   razón social, domicilio y correo de privacidad. Con eso el aviso pasa a vigente (`privacidad.vigente`). Sin él, ninguna
   página de Turno 25 con formulario se publica.
3. **Internet.** Servidor contratado; el dominio de Turno 25 apuntado y verificado por su TXT; la firma de las filas de
   rutas públicas (`docs/REVISION-rutas-publicas.md`); autorizar que las migraciones `lp_*` se apliquen a la base real
   (ninguna lo está), y una persona declara `LANDINGS_PUBLICACION_REAL=1`.
4. **Captar personas reales.** Con 2 y 3 cumplidos y la página publicada, una persona declara `LANDINGS_CAPTURA_REAL=1`.
5. **La parada de la corrida 1** del goal (`docs/goals/landing-nicho-parada.md`): con «sigue», la corrida 2 mide la
   conversión por nicho y etapa, hoy desconocida, y el costo actual, sin medir.
6. **El dominio del panel**, pendiente en el contrato.

**Los hace el agente cuando se los pidan:**

- Limpiar restos del laboratorio: un pedido viejo del trío esperando el «sí» del mapa, páginas extra de Nogal y Sal
  hechas por el trío y el dominio sin verificar `pendiente.nogal-y-sal.test`.
- Si se quiere que «necesito una landing» lleve a este editor: redactar el CDC del ruteo de `AGENTS.md`.

## Trío y landings de nicho: corrida 1 en la parada

> **2026-12-26:** el laboratorio dejó pendiente terminar de construir el trío (software, despliegue, el de Hermes OS);
> el detalle vive en [servicio-del-grafo](servicio-del-grafo.md), porque la vertical negocio depende de él.

> Venía de la memoria automática (al día al 2026-11-07). Su línea del índice decía: 05/11: tools/trio y tools/landing-nicho construidos, 31/31 páginas, US$0.63; rama landing/trio-nicho sin empujar; espera el sigue, ajusta o para en docs/goals/landing-nicho-parada.md; datos en .datos del worktree; el filtro caza léxico, no promesas; validate reproducido 36/36 el 06/11; vista /landing-pages en el panel el 06/11 (commit bc100ed, sin push; no es el «sigue»); 07/11 cuatro diseños con espacio de video POR CONFIRMAR, sin commit; abierta: cómo entra el video

El 2026-11-05 el laboratorio pidió plantillas de landing autogeneradas por «el A2A de marca blanca» y, al preguntarle cuál, respondió:
**construir el trío de hermes-os-a2a en este repo y adaptar las etapas del funnel.** Spec: `docs/goals/landing-nicho.md` (grafo y casa al lado).

**Corrida 1 terminada el 05/11 y detenida en la parada (fase 7).** Worktree `.claude/worktrees/landing-nicho`, rama `landing/trio-nicho`, SIN push ni PR
(eso lo hace el laboratorio). Nota para decidir: `docs/goals/landing-nicho-parada.md`. Evidencia: `docs/goals/landing-nicho-evidencia.md`. Triaje: `-triaje.md`.

- `tools/trio`: contrato en paridad con `contrato.py` (66 casos, 64 transiciones), tres procesos por A2A, PGlite con RLS forzada. 142 pruebas.
- `tools/landing-nicho`: 8 etapas, 3 perfiles, 27 chequeos con 53 siembras, redactor por `redaccion-de-marketing`. 125 pruebas.
- Matriz final: 31/31 aprobadas por el Supervisor, ninguna por una persona. La de Nogal y Sal sin contexto consta como concretada a nombre de «el laboratorio»: la registré yo para probar la revocación, no es suya. Gasto total US$0.6289 de US$3, igual al centavo que el delta de la llave de OpenRouter.
- Paquetes, capturas y PGlite viven en `tools/landing-nicho/.datos/`, sin versionar: `main` no las trae; si se borra el worktree `.claude/worktrees/landing-nicho`, se pierden y hay que regenerar (~US$0.27).
- Galería: `node tools/landing-nicho/servicios/laboratorio.ts 4780` desde el worktree, en `http://127.0.0.1:4780/`. No gasta. Pararla con SIGTERM: con SIGKILL los tres hijos quedan huérfanos.

**Lo aprendido que no está en el código:** el filtro de lo libre caza léxico, no promesas. En la primera matriz el Supervisor aprobó tres frases falsas («ya opera en almacén», «listo para
usarse», «Sabes qué hay en cada nivel…») que encontré leyendo. En la final los 5 rechazos fueron falsos positivos: lo que contiene al modelo es el prompt, no el filtro. «Sin compromiso» sigue en
5 páginas, a decisión del laboratorio. Decisión abierta también: dejar o quitar el «Estado: probado en laboratorio» visible en las páginas.

**Decisiones del laboratorio del 05/11:** trío aquí (CRM y verticales se quedan), etapas adaptadas, mecánica de Pinterest sin su marca, dos corridas, Turno 25 primer cliente, copy con modelo real.
10 promesas y 3 nichos de la casa aprobados tal cual. Sigue habiendo dos tríos hasta que se decida reconciliarlos.

**Verificación aparte del 05/11, desde la sesión que la lanzó** (`claude --bg --effort xhigh --permission-mode auto`, id `37a9d4b9`):
- Confirmado: gasto US$0.628878 contra OpenRouter, `casa.json` igual a la aprobada, Hermes sin cambios, cero cifras prohibidas, cruces o
  rastreadores en las 31 páginas, «sin compromiso» en 5.
- **Validate NO reproducido:** el 36/36 es de la sesión. El mío con `taskset -c 0-5` cayó en `tools/dictado` (1 de 169) y cortó con 6 gates
  sin correr; aislada pasó 169/169 tres veces (dos en la rama, una en `main`) y la rama no la toca. El segundo validate lo mató el sistema
  por memoria, y también a la galería (puerto 4780). Se relanzan solo si el laboratorio lo pide. `prueba:tools` no dice qué prueba cayó.
- **Validate reproducido el 06/11:** a pedido del laboratorio, `taskset -c 0-3 npm run validate -- --sigue` sobre `427ebac`, árbol limpio: 36/36,
  12 inactivos, 12 min, `tools/dictado` 169/169, 2,767 pruebas de tools; memoria disponible mínima 7.4 GB y la galería no cayó. El rojo de
  dictado del 05/11 no se repitió ni quedó identificado: `scripts/prueba-tools.mjs` filtra por `✖`, y bajo spawnSync la salida es TAP (`not ok`).

**Vista en el panel, 06/11 (a pedido del laboratorio, con su imagen de referencia; NO es el «sigue»):** `/landing-pages` y `/landing-pages/nueva` en la capa del
laboratorio, segundo en el menú. Commit `bc100ed` en la rama (06/11, a pedido del laboratorio; sin push). Validate 36/36 sobre esos cambios (árbol sin commit, nuevos con `git add -N` y vuelto atrás). La app no le
habla al trío directo, porque sus secretos nacen al arrancar: pasa por `servicios/panel.ts` en la galería (4780). Texto de plantillas, no gasta; aprobar sigue en la galería; el panel
«Espera tu clic» de la capa NO lo ve (eso es corrida 2). Para mirarla: galería + `npm run dev -- --port 3011`, y entrar por `localhost`: por `127.0.0.1` Next dev bloquea sus scripts y la
vista se queda en «Cargando». Pedidos del panel en `.datos/salida/pedidos-del-panel.json`. Ruta de servidor nueva = declararla en `scripts/prueba-a2a.ts`, o `prueba:a2a` cae.

**Categorías y cards, 06/11:** la lista son cards con captura real. Categorías pedidas por el laboratorio, con esos nombres y en ese orden: Opt-in, Thank you, Sales, Order, OTO (Upsell / Downsell),
Order Confirmation, My funnels. Se clasifica por lo que hace la página (`tipoDeHtml`): con formulario, Opt-in (Faro Textil, 10); sin él, Sales (21); My funnels, todas. Las otras cuatro quedan en 0: la herramienta no las
genera, y la vista lo dice. Order y OTO tocan dinero y `sin_patrones_oscuros` es infirmable. En el alta se piden etapas, no esos tipos. La imagen de referencia parecía un selector de plantillas: decisión abierta.

**Diseños y espacio de video, 07/11 (a pedido del laboratorio, con una galería tipo ClickFunnels de referencia; NO es el «sigue»):** cuatro diseños,
`mosaico` (el de siempre, pulido), `portada`, `video-lateral` y `video-central`, en `render/disenos.ts`. Cambian composición y color, nunca texto; el diseño viaja
pedido → tarea → expediente y `pagina_pedida` lo compara. El video queda como espacio «Video: POR CONFIRMAR» + pendiente: no es enlace ni reproductor.
**Decisión abierta del laboratorio: cómo entra el video.** YouTube/Vimeo incrustado choca con `sin_rastreadores` (infirmable) y `sin_inyeccion`; archivo propio
en el paquete pide `media-src` en la CSP y revisar `presupuesto_de_peso` (200 KB), y eso es CDC; liga que sale de la página no rompe reglas pero saca al visitante.
Los brillos van de fondo a superficie porque el medidor lee `background-color`, no el degradado. 10 páginas de ejemplo aprobadas por el Supervisor (9 por API, 1 desde la app).
**Letra de botones, 07/11 (decisión del laboratorio):** gris claro cálido `#D9D6D0` solo en botones oscuros (`textoDeBoton`: si pasa AA sobre el acento
y ninguna regla dura fija `sobreAcento`). Turno 25 sigue en tinta: en su naranja ningún gris visible llega a 4.5:1 (el más claro, casi negro, da 4.45:1)
y su regla lo pide. Sonrisa Norte sigue en blanco (el gris da 4.44:1). Lo que se le ofreció y no eligió: letra más grande y gruesa.

**Why:** si vuelve el tema se parte de la nota de la parada y no se recompila nada.

**How to apply:** leer primero la «Respuesta del laboratorio» al final de la nota. Sin «sigue» no se toca segundo departamento, medición ni laboratorio. CDC del prompt, las reglas y el modelo, C3 y C4
siguen sin firmar: son borradores de la corrida 2. Relacionado: [template-es-para-herramientas-reusables](../project/herramientas-empaquetadas.md), [erp-marca-blanca-y-lector](../project/erp-en-el-monorepo.md), [firma-cdc-la-escribe-el-laboratorio](../feedback/firmar-un-cdc.md), [validate-completo-antes-del-pr](../feedback/validate-completo-antes-del-pr.md).
