# Cambios de la plataforma

## 0.8.1 — 2026-12-27 (una sola rotación del token de Jira, aunque se pida dos veces a la vez)
- **Dos renovaciones a la vez rotaban el mismo refresh token dos veces.** La actualización lleva cerrojo, pero la lista
  de proyectos no, así que podía renovar el acceso a la vez que una actualización (o que otra lista). Las dos rotaban
  el mismo token, la segunda perdía el `where sobre` de D-14 y su `null` se leía como «desconectado»: la lista
  respondía «no conectada» con Jira conectado, o la actualización salía «descartada».
- **`renuevaAcceso` comparte la promesa en vuelo** por base y tenant: quien llega durante una renovación espera la
  misma y recibe el mismo acceso, y Atlassian ve una sola rotación. El `where sobre` sigue guardando lo de antes:
  desconectar y volver a conectar a media renovación, y dos procesos a la vez.
- **Toda salida de una actualización suelta su cerrojo, en un `finally`.** Con dos procesos renovando a la vez, la que
  perdía salía «descartada» sin soltarlo, y el tenant quedaba «en curso» una hora (`CERROJO_MUERTO_MS`): soltarlo en
  cada `return` había dejado uno sin soltar. Ahora lo suelta `sueltaCerrojo` al salir, sea cual sea la salida, y solo
  si sigue siendo el de su turno. Si la base no responde, no tapa el resultado: el cerrojo caduca solo.
- La lección, para la próxima fuente con OAuth, en `.claude/rules/aprendizajes-stack.md`.
- Dos pruebas nuevas en `pruebas/jira-actualizacion.ts`: la lista durante una actualización parada en
  `/oauth/token` (antes salía «no conectada»; ahora las dos terminan y hay un solo refresco), y otro proceso que rota
  el token durante una actualización (antes el cerrojo quedaba puesto; ahora la siguiente actualiza). 231 pruebas, con lo que trajo `main` el 27/12.

## Sin versión nueva — 2026-12-27 (el conteo de la regla de tres, spec 022)
- **Migración 011 (`011_capsulas_verificadas.sql`).** La función `t25_priv.clientes_con_capsula(clave)` cuenta los
  clientes cuya última marca `capsula_verificada` para esa clave está en ok. No cuenta un tenant de baja (desde su
  fecha) ni una evidencia caducada, y devuelve un número y nada más (RF-18).
- **Las marcas son nodos del grafo de soluciones**: de solo agregar y en la misma cadena, sin contenido. La clave es
  el `sha256:` de gene|razón|entidad. Revertir o caducar se avisa con otra marca, sin editar la anterior.
- **`registraCapsulaVerificada` y `clientesConCapsula`** en `src/grafo/soluciones.ts`. Una clave con texto, un tenant
  que no existe o uno de baja se rechazan.
- **`pruebas/evolucion-regla-de-tres.ts`**: la regla de tres de la spec 022 de punta a punta. Tres clientes dummy
  activan su cápsula por el trío del Estudio, cada activación avisa a este conteo, y el departamento
  `evolucion-paquete` arma la propuesta. Vive aquí porque la plataforma ya depende del `dist` del Estudio: del otro
  lado, las dos herramientas quedaban en ciclo.

## 0.8.0 — 2026-12-15 (la metadata de los workspaces en la D1 de cada tenant)
- **El borde ya sabe de workspaces.** Hasta aquí, la metadata de los workspaces de una agencia (cuáles hay, quién
  entra a cuál, su contexto estructurado y su índice) vivía solo en el plano de control. Ahora va también en la D1 del
  tenant, la misma que el Worker ya lee por binding (RF-48): `borde/migraciones-d1/0001_workspaces.sql`, con el formato
  de `wrangler d1 migrations apply`.
- **Es una proyección de solo lectura, no la fuente.** D1 es SQLite, sin roles ni RLS: si fuera la fuente, RF-113,
  RF-114 y la bitácora de RF-115 bajarían de la base al código del Worker. `src/borde/workspaces.ts` lee de Postgres
  POR TENANT (`leeProyeccion`) y arma el SQL que la reconstruye entera (`sqlProyeccion`); la fila de `proyeccion` se
  borra primero y se escribe al final, así que una carga cortada no responde con datos a medias. Sin KV: la consulta
  es relacional y la AISIA del borde cubre D1, no KV.
- **Dos rutas nuevas en el Worker** (`borde/workspaces.mjs`): `GET /workspaces`, los asignados a la persona del token
  (RF-114), y `GET /workspace`, la metadata, el contexto y el índice del workspace del token (RF-108). Un `workspace`
  en la URL no se lee (RF-109); uno sin asignar responde igual que uno inexistente (RF-116); una D1 de otro tenant o
  sin la fila de `proyeccion` responde 503 y ningún dato. El intento de RF-116 no se anota desde el borde: la bitácora
  vive en Postgres.
- **`cli-borde-workspaces`** escribe un SQL por agencia desde el plano de control del laboratorio e imprime los
  comandos de wrangler; no llama a Cloudflare. **`borde/cloudflare/wrangler.toml`** es un ejemplo con ids en ceros y
  el prefijo `t25-medida-`, para que la guarda de la cuenta y el borrado por prefijo lo reconozcan.
- Pruebas nuevas, sin cuenta de Cloudflare ni Miniflare: `pruebas/borde-workspaces.ts` (13: migración repetible,
  volcado con comillas y saltos de línea, las restricciones de Postgres en SQLite, RF-121, las rutas y el Worker
  entero con un token ES256) y `pruebas/borde-workspaces-control.ts` (3: de PGlite a la D1, sin nada de otra agencia
  ni del tenant sin workspace). Tres sabotajes al Worker (sin la asignación, sin la guarda del tenant, el workspace
  por la URL) ponen rojas 4, 1 y 1.

## 0.7.2 — 2026-12-13 (el laboratorio arranca en una máquina fría)
- **El manejador de errores escondía el error.** `conteoDirecto` leía `r.stderr.slice(-500)` en la rama de fallo, pero
  cuando el binario NO existe `spawnSync` vuelve con `status: null` y `stderr: undefined`: la línea que debía explicar
  el fallo reventaba con un `TypeError`. Levantando el laboratorio de cero, `cli-sync alta` moría con «Cannot read
  properties of undefined (reading 'slice')» en vez de decir que faltaba el Python del lock.
- **Nuevo `src/base/proceso.ts`** con `falloProceso()`: distingue las tres ramas que deja `spawnSync` —no arrancó
  (`r.error`, ENOENT), muerto por señal, y salida en rojo con su `stderr` tolerando `undefined`—. Aplicado en
  `src/semantica/doradas.ts` (el que reventaba) y en los dos `ssh-keygen` de `src/laboratorio/llaves.ts`, que de la
  misma clase imprimían «falló: undefined» y perdían la causa. El patrón bueno ya estaba en `src/semantica/capa.ts`:
  el punto ciego venía de copiar el malo, así que ahora vive en UN sitio.
- **El alta provisiona el entorno** (`aseguraPythonDelLock`): nadie lo creaba. El README decía que lo creaba el
  preflight y no era cierto —`construyeCapa` también usaba solo `dirEntorno()`—, así que una máquina fría no arrancaba
  sola. El preflight sigue sin crearlo, a propósito: en su red el tenant monta el venv read-only. Si falta, su informe
  lo dice nombrando el binario que no arrancó.
- `pruebas/sync.ts` suma dos casos (150 en total): con el Python del lock sin crear, el mensaje nombra el binario y el
  ENOENT y no es un `TypeError`; y la contraprueba, que un proceso que sí arranca y sale en rojo sigue trayendo su
  `stderr`. Sembrando la línea vieja en el `dist`, las dos caen.

## 0.7.1 — 2026-12-06 (`vacia()` espera lo que el reloj ya mandó, para el PRP-024)
- **El trazador perdía spans al cerrar.** `vacia()` mandaba el lote pendiente y esperaba solo ese envío. Si el reloj
  (cada `loteMs`) ya se había llevado el lote y su envío seguía en vuelo, `vacia()` volvía enseguida, y quien cerraba el
  colector justo después perdía esos spans sin error (el `fetch` se traga el fallo). Ahora espera también los envíos en
  vuelo: al volver, cada span cerrado llegó al colector o falló.
- Lo cazó el p95 del PRP-024: con un comando de ~0.5 s, el reloj de 500 ms disparaba al final, y una traza en frío
  salía sin los spans del agente. Las pruebas N19 y N20, que leen el colector justo después de `vacia()`, tenían la
  misma carrera escondida.
- `pruebas/superficies.ts` suma el caso, con un colector lento que la vuelve determinista: con el código de 0.7.0 cae.
  Nada más cambia: ni el contrato (misma huella), ni la lista blanca, ni el colector.

## 0.7.0 — 2026-12-06 (el subpath `./obs`, para el PRP-024)
- **`./obs`**: el trazador OTLP sin contenido (`trazador`, `sinObs`, `leeTraceparent`, `permitido`), el colector
  (`servidorColector`, `leeSpans`, `arbol`) y el error visible (`errorVisible`, `clasificaError`, `forma`,
  `huellaError`). Growth NOVA importaba `errorVisible` del archivo interno de `dist`, que puede cambiar sin aviso; ahora
  importa este subpath. Solo depende de Node y de zod.
- Añadir un subpath es menor. Nada cambia de conducta: ni el contrato (misma huella), ni la lista blanca, ni el colector.
- `pruebas/paquete.ts` suma el caso de `./obs` (qué exporta, por el nombre del paquete). Contraprueba: sin la entrada en
  `exports`, cae.

## 0.6.0 — 2026-12-02 (spec 021, fase 8: los arreglos del revisor fresco, TAR-22)
- **B-1**: la 006 quita `jira_tocan` a `t25_superficie` y `t25_sync`, que la 001 les concedía al reaplicarse en cada
  arranque.
- **El token rotado** se guarda antes de revisar sus permisos, y solo si la credencial sigue siendo la que se leyó: no
  pisa la de una conexión nueva ni deja un `invalid_grant` falso (D-14).
- **Los puntos de Atlassian del día** se suman, no se pisan (D-13).
- **Una espera de Atlassian más larga que la que cabe en una actualización** se guarda en la fuente (`espera_hasta`), y
  nada vuelve a llamar antes (RF-34). El estado de la actualización es `en-espera`.
- **Las métricas de Jira** llevan `alertas: false`, y el Estudio no deja proponer alertas sobre ellas.
- El simulado gana el interruptor `escrituraAlRefrescar`.
- 9 pruebas nuevas (5 de la actualización, 3 del Estudio y una de los puntos sin dato), más comprobaciones en la del
  paquete. Seis sabotajes en rojo.

## 0.6.0 — 2026-12-02 (spec 021, fase 8: lo que cabe en la cuota de Atlassian, TAR-20)
- **`laboratorio/cli-jira-cuota.js`** y **`jira-juego-escalado.ts`**: cuánto cuesta en la cuota de Atlassian una
  actualización de un equipo, un área y una empresa sintéticos. La evidencia está en `evidencia/jira-cuota.md`.
- La primera medición, con 12 meses, no cabía. **Lo decidió el laboratorio:**
  - la ventana baja a 6 meses (D-2);
  - la búsqueda por sprint queda solo para los sprints a caballo de la ventana; quitarla del todo perdía tickets;
  - el presupuesto por tenant y día sube a 36.000 puntos (D-13).
- **Al elegir proyectos**, `jira_elegir_proyectos` y `eligeProyectos` estiman el coste con `search/approximate-count`
  (12 puntos por ticket contado). Lo que no cabe no se elige, y se dice con números. La puerta acepta el conteo como
  lectura, y el simulado lo sirve.
- Con eso caben unos 672 equipos pequeños o 48 áreas medianas al día. Una empresa grande espera a la cuota por cliente
  de Atlassian.
- 4 pruebas nuevas y cuatro sabotajes en rojo.

## 0.6.0 — 2026-12-02 (spec 021, fase 7: las métricas de Jira en el Estudio)
- **`laboratorio/paquete-jira`**: las vistas y las métricas de scrum de Jira, que el release 2.1.0 añade al paquete
  semántico (1.3.0). La base del Estudio no cambia.
  - Las vistas leen al consultar los agregados de la carpeta de Jira del tenant.
  - Ninguna dimensión es una persona.
  - Cada métrica declara su nivel (`meta.grano`), su fecha (`meta.frescura`) y su fuente (`meta.fuente`).
- **El constructor de releases** añade archivos al paquete (`semantica.archivos`) y para si alguno pisaría la base.
- **`semantica/capa.ts`** pasa a dbt y a MetricFlow la carpeta de Jira del tenant (`GN_JIRA`), con su `vacio.json`.
- **`fuentes/jira/almacen.ts`**: la carpeta lleva siempre `vacio.json`; borrar se lleva todo lo demás.
- **`laboratorio/cli-jira-estudio.js`**: el recorrido sobre un tenant con el 2.1.0 instalado: conectar, consultar por el
  runtime y el Estudio de la ranura, la fecha y su marca, y desconectar.
- Release 2.1.0 (plataforma 0.6.0 y paquete 1.3.0): preflight APLICABLE sobre `t-golfo` en un laboratorio aparte, con
  las doradas iguales y el SLO dentro.
- 3 pruebas nuevas del paquete. Siete sabotajes en rojo, contando los del Estudio.

## 0.6.0 — 2026-12-02 (spec 021, fase 6: las herramientas `jira_*`)
- **Contrato**: siete herramientas nuevas en el de la plataforma (añadir es menor), con su `tools/list`, su `--help` y sus
  skills de la Agent Card.
  - `jira_conectar`, `jira_proyectos`, `jira_elegir_proyectos`, `jira_actualizar` y `jira_desconectar`, con
    `datos:ingestar`;
  - `jira_estado` y `jira_metricas`, con `datos:leer`.

  Lo que escribe va en seco salvo `aplicar: true`. Desconectar lo hace una persona y pide `confirmadaPor`.
- **Dónde se resuelven**: en el MCP remoto y en el A2A, que tienen el plano de control. El runtime del tenant no tiene la
  credencial ni la llave. Se anuncian solo si el contrato instalado en el tenant las trae, así que llegan por release
  como cualquier otra.
- **Lo que rechazan**, con el mismo mensaje por MCP, A2A y CLI:
  - un nombre `jira_*` que no existe (crear, editar, mover, asignar, comentar o borrar un ticket) responde que la fuente
    es de solo lectura (RF-27);
  - pedir métricas por persona, o con un filtro o un orden que no es de la lista cerrada, responde que solo hay
    proyecto, tablero, sprint o etiqueta (RF-23).
- **`jira_metricas`** dice la fecha de los datos y si están desactualizados. Lo oculto va con su motivo explicado, y los
  nombres de Jira salen marcados como datos.
- **CLI `t25`**: un subcomando por herramienta del contrato de la plataforma que declara comando (`jira-estado`,
  `jira-metricas <agrupacion>`…). Valida la entrada con el mismo esquema antes de salir y llama al MCP remoto con
  `T25_TOKEN`, que no imprime.
- **Web**: `/jira/vuelta`, la vuelta del consentimiento de Atlassian, con la sesión de quien vuelve.
- **Laboratorio**: el servidor arranca el Jira simulado y pasa la fuente al MCP remoto, al A2A y a la web. Revisa la
  diaria cada 5 minutos, con un freno de cuota compartido.
- 8 pruebas nuevas en `pruebas/jira-superficies.ts`, contra las superficies que corren. Trece sabotajes sobre el
  `dist`. Doce en rojo:
  - el MCP mandando las `jira_*` al runtime;
  - el MCP y el A2A sin mirar el contrato instalado;
  - el A2A sin permiso;
  - una credencial de agente que desconecta;
  - por persona sin el mensaje de RF-23;
  - el MCP y el A2A sin el mensaje de solo lectura;
  - el CLI sin validar antes de salir;
  - las métricas de otro tenant;
  - los argumentos en un atributo `t25.*` de la traza;
  - conectar devolviendo el cliente OAuth.

  El que siguió en verde metía los argumentos en un atributo fuera de la lista blanca de la traza: lo descarta en
  origen otro control.

## Sin versión nueva — 2026-12-02 (spec 021, fase 5: actualización, proyectos y desconexión)
- **`migraciones/006_jira_actualizacion.sql`** (expand):
  - la fuente gana estado de control, nunca un valor de Jira: zona, hora fija de la diaria, cerrojo, último intento,
    último acierto, último fallo y los puntos de Atlassian gastados en el día;
  - `t25.jira_constancias`, append-only, solo con conteos;
  - `t25_priv.jira_tocan`, que solo puede ejecutar el trabajo de plataforma.
- **`fuentes/jira/lector.ts`**: lee de la API solo los proyectos elegidos, con la cuota contada con la fórmula de
  Atlassian. Ante un 429 espera lo que diga `Retry-After`, y un 429 de cuota global frena a todos los tenants. El autor
  del changelog se descarta al leer.
- **`fuentes/jira/actualiza.ts`**: la actualización a mano y la diaria.
  - Sin solaparse, con 10 minutos entre las de a mano, y la diaria a la hora fija de cada tenant.
  - El token rotado se guarda antes de usarse.
  - Escribe solo si su turno sigue ahí: el borrado gana.
  - Ante un fallo conserva los datos y deja el motivo.
  - `estadoJira`: la antigüedad y la marca de desactualizado (más de 48 h).
- **`fuentes/jira/proyectos.ts`**: elegir solo proyectos de Jira Software; quitar uno borra lo suyo en el acto.
- **`fuentes/jira/desconecta.ts`**: desconectar o una revocación borran todo y dejan una constancia con conteos.
- **`fuentes/jira/almacen.ts`**: los agregados van en la carpeta de datos del tenant, `fuente/jira/metricas.json`.
- **El mes se cuenta en la zona del tenant** (por defecto `America/Mexico_City`): `calculaMetricas` la recibe en la
  lectura.
- 16 pruebas nuevas en `pruebas/jira-actualizacion.ts` y una de la zona en las métricas. Quince sabotajes sobre el
  `dist` y la migración, cada uno en rojo:
  - el token rotado sin guardar;
  - los agregados escritos antes de mirar si la fuente sigue conectada;
  - sin cerrojo, y sin el intervalo de la actualización a mano;
  - el 429 sin esperar, y sin presupuesto de puntos;
  - un fallo temporal que borra los datos, y la revocación tratada como fallo temporal;
  - desconectar dejando los agregados, o la credencial;
  - quitar un proyecto sin borrar lo suyo, leer todos los proyectos visibles y ofrecer la mesa de servicio;
  - nada sale desactualizado;
  - cualquiera puede preguntar a qué tenants les toca la diaria.

  Dos de ellos salieron primero en verde, por fallos de la prueba:
  - el 429 solo se probaba con la razón de cuota global, donde el freno compartido espera igual;
  - la prueba de las 48 h importaba la constante del propio código.

  Una tercera prueba se colgaba con el token sin guardar: la actualización terminaba sin llegar a su pausa. Ahora
  falla en vez de esperar.
- No sube la versión: nada lo consume todavía.

## Sin versión nueva — 2026-12-02 (spec 021, fase 4: la conexión)
- **`migraciones/005_fuente_jira.sql`** (expand):
  - `t25.fuentes_jira`, una fila por tenant conectado, que llega sin ningún proyecto elegido;
  - `t25_priv.jira_secretos`, el refresh token cifrado;
  - `t25.jira_consentimientos`, solo el sha256 de cada `state`.

  Entra un rol nuevo, `t25_fuentes`, para el trabajo de plataforma que conecta y actualiza (C7). No es el dueño de
  la base: la RLS lo ata al tenant de sus claims. La tabla del secreto no se concede a `t25_superficie` ni a
  `t25_sync`.
- **`fuentes/jira/cliente.ts`**: la única puerta hacia Jira, con `fetch` nativo inyectado.
  - Solo `127.0.0.1`: se mira al configurar y otra vez en cada petición, y no sigue redirecciones.
  - Solo lectura: GET, y POST solo al canje del token, la búsqueda y el changelog.
- **`fuentes/jira/conexion.ts`**: el consentimiento OAuth.
  - El `state` es de un solo uso y va atado al tenant y a la persona que lo empezó.
  - Lo concedido tiene que ser exactamente lo pedido; si sobra o falta algo, no conecta y lo nombra.
  - El refresh token se guarda cifrado con el rol del trabajo de plataforma, nunca con el de la superficie.
  - Conectar no lee nada de los proyectos.
- **`fuentes/jira/cifrado.ts`**: AES-256-GCM, con el sobre atado al tenant por los datos asociados. La llave llega
  inyectada; la del laboratorio vive en `~/.config/t25-plataforma/llaves/secretos-jira.key` (0600), y con permisos
  más abiertos no se usa.
- **De dónde sale la categoría de un estado pasado**: de `GET /rest/api/3/status`, con `read:jira-work`, que ya se pedía
  (comprobado en el OpenAPI de Atlassian). El simulado la sirve, y el juego cambia de huella solo por esa lista: los
  tickets no cambian.
- 16 pruebas nuevas y una en el simulado. Doce sabotajes, cada uno en rojo:
  - el secreto concedido a la superficie;
  - el trabajo de plataforma sin filtro de tenant;
  - el `state` sin atar a quien lo empezó, y uno que no se gasta;
  - los permisos de más aceptados;
  - el token en claro, el cifrado con una llave fija y sin los datos asociados del tenant;
  - el loopback abierto, mirado solo al configurar, las redirecciones seguidas, y cualquier método permitido.
- No sube la versión: nada lo consume todavía.

## Sin versión nueva — 2026-12-02 (spec 021, fase 3: el núcleo de cálculo)
- **`fuentes/jira/`**, funciones puras, sin red, sin base y sin reloj:
  - `lectura.ts`: de cada ticket solo lo que usa el cálculo, leído con zod. La persona asignada queda como un ordinal
    que solo sirve para contar y no sale de la llamada.
  - `metricas.ts`: comprometido, terminado (la velocidad) y arrastre por sprint cerrado; el total de cada tablero con
    sus sprints visibles («3 de 4»); tiempo de ciclo por mes; y backlog ahora, con tamaño y antigüedad. Sin estimación,
    los puntos salen `null` y los no estimados se cuentan aparte.
  - `minimo.ts`: el mínimo de 3 personas como constante, por nivel y contra la resta. Una etiqueta se ve solo si el
    total de su proyecto y mes, partido por las etiquetas visibles, no deja ningún trozo de 1 o 2 personas.
- **El juego sintético cambia de huella**, para la regla de la resta: un sprint de dos personas entre los de cinco
  («Alfa 0», con ALFA-23 y ALFA-24), y las etiquetas «api» (se ve) y «movil» (sola pasaría; junto a «api», no).
  Exporta además `categoriasDelJuego()`, porque el changelog de Jira solo trae el id de cada estado.
- 11 pruebas nuevas con los valores hechos a mano, y siete sabotajes en rojo sobre el `dist`:
  - el mínimo bajado a 1;
  - etiquetas publicadas sin mirar personas;
  - un sprint oculto metido en el total de su tablero;
  - sin la regla de la resta;
  - la resta solo contra cada etiqueta, sin cruces;
  - el id de la persona asignada en la lectura;
  - y en la salida.
- No sube la versión: nada lo consume todavía.

## Sin versión nueva — 2026-11-30 (spec 021, fase 2: el Jira simulado)
- **`laboratorio/jira-juego.ts`**: el Jira sintético de la spec 021, fijado por su huella canónica en
  `pruebas/jira-simulado.ts`. Son cinco proyectos y 37 tickets, con los casos límite de la spec:
  - un equipo de dos y un kanban;
  - una mesa de servicio que no debe ofrecerse, y un proyecto visible que nadie elige;
  - arrastre doble, un ticket reabierto y tickets sin estimar;
  - una etiqueta con nombre de persona, y una etiqueta y un sprint con instrucciones dentro.

  Personas y sitio inventados (`.test`, `.invalid`). El texto libre lleva una marca para probar que no se copia.
- **`laboratorio/jira-simulado.ts`**: Jira Cloud simulado, solo en 127.0.0.1, con las formas de la referencia de
  Atlassian comprobada el 2026-11-30:
  - OAuth 3LO con rotación del refresh token;
  - `search/jql` con `nextPageToken` y `changelog/bulkfetch`;
  - proyectos, campos, tableros, sprints y configuración de tablero;
  - cada ruta exige sus permisos.

  Cobra puntos con la fórmula documentada, registra lo que se lee, cuenta los intentos de escribir y trae
  interruptores: 429, 503, revocación, escritura concedida y permisos quitados. `laboratorio/jira-jql.ts` es el
  subconjunto de JQL que entiende.
- 13 pruebas nuevas, y cinco contrapruebas en rojo sobre el `dist`:
  - un dato del juego cambiado;
  - la configuración sin el permiso de admin;
  - un token viejo que vale para siempre;
  - una consulta sin acotar;
  - escrituras sin contar.
- No sube la versión: es laboratorio, y ningún consumidor cambia.

## Sin versión nueva — 2026-11-28 (PRP-020, fase 14: RF-49 listo para la cuenta real)
- **`cli-borde-real` compara RF-49**: las cinco preguntas del simulacro de salida, en D1 de la cuenta real y en SQLite
  en Node, desde la misma ranura, y cuenta cuántas tienen resultados (dos listas vacías iguales no prueban nada). Sin
  medir todavía: el token de la medición se revocó antes de correrlo.
- **`consultaFts` y `titulosLocales`** (`./borde`): la normalización del Worker y la respuesta fuera del borde, una sola
  vez. `cli-baja-y-salida` usa las mismas; las cinco preguntas viven en `PREGUNTAS_SALIDA` (`laboratorio/tenants.ts`).
- Una prueba nueva (`pruebas/borde-real.ts`): la normalización de `./borde` es la de `borde/worker.mjs` en entradas
  difíciles, y `titulosLocales` responde con la consulta del Worker. Dos contrapruebas en rojo sobre el `dist`. 65/65 con
  las de la 0.5.2.
- No sube la versión: dos funciones nuevas en `./borde`; ningún consumidor cambia de comportamiento.

## 0.5.2 — 2026-11-28 (lo que destapó montar un laboratorio aparte en `~/code/t25`)
- **Las notas de un release no nombran otra versión que la que lleva.** El 1.0.0 construido en un laboratorio nuevo
  decía «Oráculo 1.6.0 y Estudio 0.1.0» en el informe que lee el admin antes de aprobar, y llevaba el Oráculo 2.0.0:
  las notas las escribe una persona y las versiones las pone el código de `tools/` al construir. Ahora el constructor se
  niega, antes de escribir nada, si las notas nombran un producto con una versión distinta (`revisaNotas`). Las del
  1.0.0 ya no nombran versiones. Los de 1.6.0, 1.7.0, 1.8.0, 1.9.0 y 2.0.0 nombran la de la plataforma de su día y, con
  el código de hoy, no se reconstruyen en un laboratorio nuevo: es lo correcto, porque su texto contaría otro release.
  Los demás sí. Los publicados no cambian.
- **El F2 ataca la base de t-centro del laboratorio que corre.** El `ATTACH` apuntaba a una ruta fija de `~/.t25-lab`
  (versión 1.5.0): desde otro laboratorio atacaba una base ajena o inexistente, y la fila podía salir verde sin haber
  probado nada. Ahora la ruta sale de la versión aplicada de t-centro, y una fila previa exige que esa base exista.
- **Los recorridos no pisan la evidencia versionada.** F3, §9, baja y salida, borde y borde real escribían siempre en
  `tools/plataforma/evidencia/`. Con `T25_LAB` propio escriben en `<lab>/evidencia` (`DIR_EVIDENCIA`); sin él, como antes.
- **Los sabotajes vivos leen las credenciales del laboratorio vivo** (`T25_LAB_VIVO`, por defecto `T25_LAB` o
  `~/.t25-lab`), no de `~/.t25-lab` a ruta fija.
- Pruebas nuevas en `pruebas/release.ts` (las notas) y `pruebas/laboratorio.ts` (dónde cae la evidencia y que ningún
  recorrido vuelva a fijar la ruta de un laboratorio), cada una con su contraprueba. 64/64 con las seis del borde
  real que llegaron de `main`. La revisión de rutas fijas también cubre su `cli-borde-real`, que escribía en la
  evidencia del repo.

## Sin versión nueva — 2026-11-28 (PRP-020, fase 14: el borde medido en una cuenta real de Cloudflare)
- **`cli-borde-real`** crea en una cuenta REAL las tres D1 (jurisdicción `us`), el Worker en workers.dev con su Durable
  Object, mide (latencia por tenant, fuga entre bases, token alterado, FTS5 sin acentos, filas leídas y CPU) y lo borra
  todo. Solo con tenants sintéticos. Evidencia: `evidencia/borde-cuenta-real.md`. `--borra` limpia lo que quedó de una
  corrida cortada; `--analitica <desde> <enviadas>` solo lee y completa la evidencia de una corrida ya hecha.
- **Las guardas** (`cloudflare-cuenta.ts`): el token se lee de `~/.config/t25-plataforma/cloudflare/token` (0600) y
  nunca se imprime; tiene que alcanzar UNA cuenta, y si esa cuenta tiene un Worker o una D1 sin el prefijo
  `t25-medida-`, no se crea nada (la cuenta de la mesa del experto no pasa). Se borra solo lo anotado y con el prefijo.
  Lo que sale a pantalla o a la evidencia pasa por `enmascara` (token, ids, correos, subdominio, carpeta personal).
- **`sqlCarga`** (`./borde`): el mismo volcado que `cargaD1`, como archivo SQL para una D1 remota (`d1 execute
  --remote --file`), sin abrir un endpoint de carga en el Worker. El Worker fija su Durable Object a
  `COORD_JURISDICCION` si viene; en la emulación no viene y nada cambia.
- **`cli-borde`** (el emulado) lee cada tenant de su celda (`dirDe`): t-norte se movió de celda y fallaba.
- No sube la versión: es laboratorio y una función nueva en `./borde`; ningún consumidor cambia de comportamiento.
- Seis pruebas nuevas (`pruebas/borde-real.ts`), sin red, cada una con su contraprueba en rojo. 61/61.

## 0.5.1 — 2026-11-25 (lo que encontró el revisor fresco en 0.4.5 y 0.5.0)
- **Una aprobación se aplica una vez, también con dos peticiones a la vez.** El frente A2A aplicaba dos veces una
  solución con una sola aprobación si el agente volvía dos veces a la vez sobre la tarea: la tarea sigue en
  input-required hasta que la primera termina. Ahora la aplicación en curso se toma antes del primer `await` y la
  segunda petición espera su resultado; al terminar, el plan pendiente se borra. Prueba nueva, `pruebas/a2a.ts`.
- **El guarda de saltos no se esquiva.** Compara con cada release publicado desde el que un tenant puede llegar (los
  anteriores, desde `minimoInstalado`), no solo con el que apunta el canal: el 2.0.0 se comparó con el 1.9.0 rechazado y
  no probó nada. Vive también en `publicaCanal`, el único punto que mueve punteros, así que construir sin canal y
  promover después ya no lo salta. Falla cerrado si no puede leer un contrato (antes lo daba por vacío), y el defecto
  sembrado solo deja pasar el Oráculo, que es lo que toca.
- **`saltoCubre` no cuenta una bajada de versión como salto**: `2.0.0 → 1.7.0` daba «menor». Lo usa también el preflight.
- **`cifrasDorada` elige el formato una vez por par y con la cifra redondeada**: 999.99999 se pintaba «1000.0000», sin
  separador, al lado de un «1,000». Las dos cifras salen ahora con los mismos dígitos significativos.
- Un release que falla a media escritura no deja su carpeta en el registro (bloqueaba su número), y `def` exige su misma
  versión. El sabotaje L3 exige que el rechazo sea en el paso `artefacto`.
- Segunda pasada del revisor: un release sembrado de contrato ya no sirve de base para el producto que rompe (lo dice su
  procedencia firmada). Tomado como base, el 1.4.0 (Oráculo 1.7.0) impedía promover cualquiera de 1.5.0 a 1.9.0, por
  ejemplo el 1.8.0 a LTS. Sobre una copia del registro real: el 1.8.0 a LTS y el 2.0.0 pasan; el 1.9.0 y el 1.4.0 se
  niegan. El defecto sembrado solo omite el Oráculo cuando de verdad trae `contratoRoto`.
- Si un paso corre en el runtime pero su respuesta no se puede leer, o falla una verificación, la aplicación queda en el
  grafo como interrumpida, verificada en falso y sin el texto de la excepción; el agente recibe el error t25 de siempre.
  Solo una caída del proceso deja un paso sin rastro, como dice la entrada firmada del riesgo 4.
- Cada arreglo, con su prueba y su contraprueba. La medida del riesgo 4 suma el caso de dos peticiones a la vez y
  comprobaciones que la ponen en rojo. 55/55; sabotajes 30/30 con el laboratorio apagado.

## 0.5.0 — 2026-11-25 (PRP-020, fase 11: el release que el preflight rechazó)
- **El constructor no mueve un canal a un release que declara menos cambio de contrato del que trae.** Antes de
  escribir nada en el registro, compara el contrato de cada producto con el que el canal sirve hoy (lo lee del tgz de
  ese release) con `clasifica` y `saltoCubre`, las mismas funciones que el preflight. Si el salto no lo cubre, se niega
  y dice qué cambió. El 1.9.0 se publicó declarando como parche un cambio mayor, y el preflight lo rechazó en los tres
  tenants de la pool. Como un release publicado ya no se rehace, el error quedó fijo en el registro. Un defecto de
  contrato sembrado (`defecto: 'contrato'`, el 1.4.0) sigue pasando a propósito: ese lo tiene que parar el preflight.
- La versión sube a 0.5.0 porque, frente a la 0.4.0 que tienen instalada los tenants, el contrato de la plataforma
  cambia de forma mayor (el efecto de `agente_tablero`). En 0.x, el menor es el mayor (semver §4). El catálogo suma el
  release 2.0.0 (Oráculo 2.0.0 y plataforma 0.5.0), y el contrato del Oráculo pasa a 2.0.0 con la misma huella.
- `construyeRelease` acepta `def`, una variante declarada fuera del catálogo. Prueba nueva en `pruebas/release.ts`:
  el cambio mayor declarado como parche no deja nada en el registro, el declarado como mayor sí se publica, y el
  1.4.0 sembrado pasa. Contraprueba: sin el guarda, la prueba cae («Missing expected exception»).

## 0.4.5 — 2026-11-24 (PRP-020, fase 9: N21 y el subpath `./superficies`)
- **N21** (riesgo 16): `cifrasDorada` conserva el separador de miles cuando sube la precisión para separar dos doradas de
  1000 o más que el redondeo pintaba iguales. Antes, «1,234,567.89» contra «1,234,567.89» pasaba a «1234567.891» contra
  «1234567.8912». Ahora sale «1,234,567.891» contra «1,234,567.8912». Debajo de 1000 no cambia nada.
- **`./superficies`**: el subpath apuntaba a `dist/superficies/index.js`, que no existía porque no había
  `src/superficies/index.ts`. Ahora existe y da los cuatro servidores (IdP, MCP remoto, A2A y web), con `metadatosIdp`,
  `metadatosRecurso` y `tarjeta`. Los ayudantes HTTP y el plan de solución del grafo siguen siendo internos.
- Prueba nueva, `pruebas/paquete.ts`: importa cada entrada de `exports` por el nombre del paquete (el camino de un
  consumidor) y comprueba que esté su `.d.ts`. Otro caso en `pruebas/sync.ts` para N21. Contraprueba: sin el `index`,
  caen 2 de las 6 de `paquete.ts`; sin el arreglo de N21, cae su caso. Las pruebas pasan de 41 a 48.
- El contrato del Oráculo (`src/contratos/oraculo.ts`) pasa a 1.6.1, el número que corrige el riesgo 17. La huella
  no cambia (`f5914226f5aa`): solo cambian el número y la ayuda del archivo generado. El catálogo del laboratorio
  suma el release 1.9.0 (fase 11 del PRP-020).
- La prueba «un artefacto cambiado en el registro no pasa» y el sabotaje L3 del tgz leen el nombre del artefacto del
  manifiesto. Tenían escrito `oraculo-1.6.0.tgz`: con el Oráculo en 1.6.1, el byte iba a un archivo nuevo y el
  artefacto de verdad quedaba intacto. La prueba cayó y así se vio. Si el archivo no existe, ahora lo dicen.

## 0.4.4 — 2026-11-24 (las notas N19, N20 y N22 del revisor fresco)
- **N19**: ninguna superficie devuelve el texto de una excepción. Si el ejecutor A2A lanza (el runtime caído, una
  respuesta que no es JSON), la tarea ya no dice `Agent execution error: <mensaje>`: `execute` no lanza nunca y el estado
  lleva el error t25 (`t25-<área>-<n> · traza <id>`), con su código y su huella en el span. La web, ante una cookie mal
  codificada, da «fallo interno» y no «fallo: URI malformed»; el IdP, un 500 sin `detalle`.
- **N20**: la Agent Card (antes `0.3.0`), el `serverInfo` del MCP remoto (antes `0.2.0`) y el `scope` de las trazas OTLP
  (antes `0.2.0`, el tercero, que el revisor no nombró) salen de `VERSION_PLATAFORMA`.
- **N22**: `mueveTenant` cambia la celda en el plano y escribe la bitácora en UNA transacción: si la bitácora falla, el
  tenant no queda en la celda nueva sin rastro de quién lo movió, y la copia se deshace.
- Pruebas nuevas (`pruebas/superficies.ts`, y un caso más en `pruebas/control.ts`) contra los servidores reales en
  puertos efímeros; cada una cae con su arreglo quitado (contraprueba, archivo por archivo).

## 0.4.3 — 2026-11-22 (CDC del padrón: el contrato generado entra al registro `generados`)
- El archivo de contrato generado lleva su banner en `_ALTO`, la clave del registro `generados` de `.claude/gates.json`
  (D-SS-9), y no en `_generado`: con la clave propia, `verifica:generados` no lo veía ni como artefacto ni como
  huérfano. El `tools/list` y la huella del contrato no cambian (la huella no incluye el banner).

## 0.4.2 — 2026-11-21 (al repetir los simulacros de §9 para el cierre)
- `mueveTenant` ya no borra NUNCA el destino: su primer paso era `rmSync(destino)`, así que con origen = destino
  (repetir el simulacro con el tenant ya movido) borraba el tenant antes de copiarlo. Ahora, si el destino existe, no se
  mueve; las rutas se comparan REALES (un padre enlazado o un origen que es un enlace ya no lo engañan, revisor M6); un
  destino ocupado por otro tenant no se toca; y si algo falla —también a media copia, o con una celda de origen que no es
  la suya— se deshace solo la copia nueva. Prueba con los casos del revisor y su contraprueba (`ENOENT`: tenant borrado).

## 0.4.1 — 2026-11-21 (segunda y tercera comprobación del revisor)
- Ningún manejador HTTP tumba el proceso (`aguanta`): en el laboratorio el IdP, el MCP, el A2A y la web comparten
  proceso, y un cuerpo `null` en `/sala/decide` los apagaba a los cuatro. JSON válido que no es objeto → 400.
- Un JWT con cabecera o claims que no son objeto es mal formado (401), no un 500.
- El A2A no devuelve el texto interno de una excepción (el SDK lo metía en el resultado): «fallo interno».
- La congelación también falla cerrada ante un `celda-vista.json` del formato anterior (sin `desde`) que decía
  congelada. Para salir de ahí, la plataforma publica un estado congelado nuevo y, después, el verde (README).
- El informe de preflight escribe una dorada DISTINTA con la precisión que haga visible la diferencia (pintaba
  «10.4541 | 10.4541 | ✗ DISTINTA»: el redondeo escondía 10.454084 contra 10.454098).
- Sabotajes 38 → 43: cuerpo `null` en la sala y en el MCP, el ataque original del dueño de tarea (exige «not found»),
  JWT con cabecera `null` y parte `null` en A2A.

## 0.4.0 — 2026-11-21 (revisor fresco del goal plataforma-t25)
- **A2A**: el permiso de cada herramienta se comprueba en el frente (antes el runtime confiaba en la superficie: un
  agente o un auditor llamaban a `oraculo_sql`, y `oraculo_confirmar_freno` era alcanzable). Una destructiva no la
  llama un agente: pide `aplicar_solucion` y espera a una persona. `agente_tablero` deja de ser skill A2A (solo MCP,
  donde vive su presupuesto): quitar una skill es un cambio mayor para un cliente A2A, de ahí 0.4.0.
- **A2A**: el dueño de cada tarea se exige en el almacén del SDK (con `task_id` un tenant tomaba la tarea de otro).
- El colector exige su secreto y responde 400 a un cuerpo inválido (antes, sembrar incidentes o tumbar el proceso).
- La congelación por error budget falla cerrada si el estado firmado de la celda, ya visto, desaparece.
- Los códigos de error se escriben `t25-…` (la gobernanza prohíbe «T» + dos dígitos en el árbol).

## 0.3.0 — 2026-11-21 (goal plataforma-t25)
- Operaciones de mantenimiento del runtime (lista cerrada) para los runbooks del grafo de soluciones.
- `aplicar_solucion`, solo A2A: el contrato declara `superficies`, así que el `tools/list` del MCP no cambia.

## 0.2.0 — 2026-11-21
- `agente_tablero` en el contrato de la plataforma, con el modelo pineado del release y presupuesto fail-closed.

## 0.1.0 — 2026-11-21
- Contrato único, plano de control, releases firmados, agente de sync con preflight en sombra y rollback por SLO,
  runtime por ranura, MCP por stdio, red del tenant (F1).
