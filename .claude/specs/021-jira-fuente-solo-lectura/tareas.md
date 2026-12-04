# Tareas 021 — Jira del cliente como fuente de solo lectura

> Orden por fases del plan. Cada tarea cierra con evidencia pegada en la sesión, no con una promesa. Todo se
> construye y prueba contra el **Jira simulado**, en loopback. Ningún Jira real, tampoco el de los socios, antes del
> checkpoint de la fase 8 (RNF-2). La spec no se da por terminada sin la fase del Oráculo (RF-25).

## Fase 1 — Spec, plan y tareas

- [x] **TAR-1 · Spec aprobada** por el laboratorio el 2026-11-30, con cinco dudas abiertas.
- [x] **TAR-2 · Plan y tareas aprobados** por el laboratorio el 2026-11-30, con las decisiones D-1 a D-14. D-3 se
      corrigió después de ese sí (la resta deja de ser un riesgo aceptado y pasa a ser regla del cálculo), y el
      laboratorio confirmó la corrección ese mismo día. `npm run verifica:specs`: solo falla la numeración correlativa,
      porque el 020 es de otra rama del laboratorio.

## Fase 2 — Jira simulado

- [x] **TAR-3 · Juego sintético fijado por sha256**, con los casos de la spec dentro: un equipo de 5 y otro de 2, un
      proyecto kanban, uno de mesa de servicio (no debe ofrecerse), una etiqueta con nombre de persona, una etiqueta
      y un nombre de sprint con instrucciones, un ticket reabierto, uno arrastrado dos veces, tickets sin estimación
      y estados con nombres propios. Nombres y correos inventados: ninguno describe a una persona real.
      Hecho el 2026-11-30 en `tools/plataforma/src/laboratorio/jira-juego.ts`: cinco proyectos y 37 tickets, declarados
      y materializados con las formas de la API. Hay además un proyecto visible que nadie elige (RRHH), y una etiqueta
      cuyo resto en el proyecto es de dos personas («plataforma»), para la regla de la resta. Correos en `.test`, sitio
      en `.invalid`, y el texto libre lleva una marca. Huella fijada en `pruebas/jira-simulado.ts`; contraprueba: un
      dato cambiado la pone en rojo.
- [x] **TAR-4 · Servidor simulado en `127.0.0.1`**, con las formas de la documentación de Atlassian (plan, «Lo que se
      lee de Jira»):
      - consentimiento, token y recursos accesibles;
      - `search/jql` con `nextPageToken`, y `changelog/bulkfetch` con autor en cada entrada;
      - proyectos, tableros, sprints y configuración de tablero, que da 401 «scope does not match» sin el permiso de
        admin;
      - refresh token que rota e invalida el anterior, con 10 minutos de gracia;
      - cobro de puntos con la fórmula de Atlassian.

      Interruptores para:
      - 429 con `Retry-After` y `RateLimit-Reason`;
      - 403 `invalid_grant`;
      - un permiso de escritura concedido;
      - una caída temporal.

      Hecho el 2026-11-30 en `tools/plataforma/src/laboratorio/jira-simulado.ts`, con `jira-jql.ts`. Lo que da
      `pruebas/jira-simulado.ts`:
      - 13 pruebas en verde;
      - cinco contrapruebas sobre el `dist`, cada una en rojo en su prueba: un dato del juego, la configuración sin el
        permiso de admin, un token viejo para siempre, una consulta sin acotar y escrituras sin contar.

      Lo que se supone porque la referencia no lo dice va marcado [D] en el archivo. PKCE no se simula: la guía de
      Atlassian no lo documenta.

## Fase 3 — Núcleo de cálculo

- [x] **TAR-5 · Métricas puras** (velocidad, comprometido frente a terminado, arrastre, tiempo de ciclo, backlog y
      antigüedad), cada una con su valor esperado calculado a mano sobre el juego sintético.
      Hecho el 2026-12-02 en `tools/plataforma/src/fuentes/jira/` (`lectura.ts`, `metricas.ts`), con las definiciones
      escritas en la cabecera de `metricas.ts`. `pruebas/jira-metricas.ts` lleva la cuenta a mano junto a cada valor; las
      tablas pasaron a la primera, sin copiar nada de la salida. Lo que se decidió al construir:
      - el backlog es la foto de ahora, en el mes del cálculo: con D-1 no queda histórico para una serie;
      - el mes natural se cuenta en UTC. La zona del tenant queda para la fase 5;
      - la categoría de un estado pasado no viene en el changelog, solo su id, así que el cálculo recibe el mapa aparte
        (`categoriasDelJuego()` en el juego). **De qué ruta de Jira sale en una conexión real se comprueba contra la
        referencia de Atlassian en la fase 4**, y el simulado la servirá entonces. Un estado sin categoría no cuenta como
        ninguna y se avisa.
- [x] **TAR-6 · El mínimo de 3, por nivel y contra la resta** (D-3). Una prueba recorre cada total visible, le
      resta sus partes visibles del mismo periodo y comprueba que lo que queda tiene 0 personas o 3 o más. Sabotajes
      en rojo:
      - bajar la constante a 1;
      - agrupar por la etiqueta de una persona;
      - meter un sprint suprimido en el total de su tablero;
      - mostrar una etiqueta cuyo resto en el proyecto es de una persona.

      Hecho el 2026-12-02 en `minimo.ts`. La regla se cumple por átomos: el total de un proyecto y mes, partido por la
      combinación de etiquetas visibles de cada ticket, no deja ningún trozo de 1 o 2 personas. Cubre la resta de una
      etiqueta, la de todas y el cruce de dos (sumarlas y restar el total deja su intersección). El verificador de la
      prueba arma los grupos desde el juego, sin pasar por el cálculo. Para que la prueba pueda fallar, el juego ganó un
      sprint de dos personas entre los de cinco («Alfa 0») y las etiquetas «api» (se ve) y «movil» (sola pasaría): sin
      una etiqueta visible, ocultarlas todas también pasaba. La huella nueva está en `pruebas/jira-simulado.ts`, con su
      motivo. Sabotajes sobre el `dist`, cada uno en rojo en TAR-6 con el trozo que se despeja:
      - la constante a 1 (rojas 9 de 11);
      - etiquetas sin mirar personas («revisar-ana» despeja a 1);
      - el sprint 100 en el total del tablero;
      - sin la regla de la resta («plataforma» en octubre despeja a 2);
      - y uno más: la resta solo contra cada etiqueta, sin cruces («movil» junto a «api» despeja a 2).
- [x] **TAR-7 · Ninguna identidad en la salida**: una prueba busca en todo lo que el cálculo devuelve los nombres,
      correos e ids de cuenta del juego sintético. Sabotaje: dejar pasar el id de la persona asignada.
      Hecho el 2026-12-02. La prueba busca las 27 identidades del juego, la marca del texto libre, el dominio de los
      correos y el prefijo de los ids, en la lectura y en la salida. Las busca en todas partes: persona asignada,
      autores, comentarios y changelog. Sabotajes en rojo: el id en la lectura, y el id en la lectura y en la salida
      (87 ids en la salida con el sabotaje, 0 sin él).

      Suite de la plataforma: 89 de 89 (las 78 de antes y 11 nuevas). eslint limpio en lo nuevo, `audita:fugas` y
      `audita:secretos` limpios, y el inventario sin cambios.

## Fase 4 — Conexión

- [x] **TAR-8 · Migración 005**: la fuente por tenant y su secreto cifrado, con RLS. La tabla del secreto no se
      concede a `t25_superficie`. Prueba con una superficie que intenta leerla.
      Hecho el 2026-12-02 en `migraciones/005_fuente_jira.sql`, con tres tablas:
      - `t25.fuentes_jira`: una fila por tenant conectado, sin ningún proyecto al conectar (RF-6);
      - `t25_priv.jira_secretos`: el sobre cifrado;
      - `t25.jira_consentimientos`: solo el sha256 del `state`.

      El secreto solo lo toca un rol nuevo, `t25_fuentes`, el del trabajo de plataforma (C7, declarado en la
      migración). No es el dueño de la base: la RLS lo ata al tenant de sus claims (RF-4). Pruebas en
      `pruebas/jira-conexion.ts`:
      - leer, cambiar o borrar el secreto como `t25_superficie` o `t25_sync` da «permission denied», con tres juegos
        de roles, y el catálogo dice que no tienen ningún privilegio sobre la tabla;
      - `t25_fuentes` con los claims de un tenant no ve, no cambia ni borra la credencial de otro, ni da de alta una
        fuente ajena;
      - la fuente se ve por superficie solo en su tenant y con `datos:leer`.

      Sabotajes en rojo: el secreto concedido a la superficie, y el trabajo de plataforma sin filtro de tenant.
- [x] **TAR-9 · Consentimiento con `state` de un solo uso** (PKCE no está en la guía de Atlassian), y comprobación
      de lo concedido. Sabotajes: una vuelta con un `state` ajeno, y un consentimiento con permiso de escritura (no
      conecta, RF-3).
      Hecho el 2026-12-02 en `src/fuentes/jira/conexion.ts`.
      - El `state` tiene 256 bits, caduca a los 10 minutos y se gasta al volver.
      - La RLS lo ata al tenant y a la persona que lo empezó. Una vuelta ajena no lo encuentra: no canjea el código ni
        le gasta el `state` a su dueño.
      - Lo concedido tiene que ser exactamente lo pedido. Si sobra algo, no conecta y nombra lo que sobra; si falta
        algo, nombra lo que falta. Con permisos de más ni siquiera usa el token.
      - Ya conectado, no se empieza otro consentimiento: un sitio por tenant (duda 1).
      - Cada rechazo queda en la bitácora del tenant, con su motivo y nada de Atlassian.
      - Conectar no lee nada de los proyectos (RF-6).

      Sabotajes en rojo: el `state` sin atar a quien lo empezó, un `state` que no se gasta y los permisos de más
      aceptados. La comprobación del token de vuelta se hace en el canje; la de la lista de permisos del sitio, sin
      exigir `offline_access`, que Atlassian puede no repetir ahí. Queda para la fase 6 la ruta web de la vuelta: aquí
      la recorre la prueba con `fetch`, como lo haría el navegador.
- [x] **TAR-10 · Cifrado con la llave fuera de la base** (D-7). Sabotaje: con otra llave no se descifra.
      Hecho el 2026-12-02 en `src/fuentes/jira/cifrado.ts`: AES-256-GCM con un IV nuevo en cada cifrado. El sobre va
      atado al tenant por los datos asociados: el de un tenant, copiado en la fila de otro, no abre. La llave llega
      inyectada. La del laboratorio vive en `~/.config/t25-plataforma/llaves/secretos-jira.key`, fuera del repo, en
      0600, y con permisos más abiertos no se usa (`llaveSecretosJira`). Pruebas:
      - con otra llave no abre, aunque se le forje la huella;
      - no abre con otro tenant ni con un byte cambiado;
      - tras conectar, ninguna tabla de `t25` ni de `t25_priv` contiene el refresh token en claro.

      Sabotajes en rojo: el token guardado en claro, el cifrado con una llave fija y sin los datos asociados del
      tenant.
- [x] **TAR-11 · Solo loopback** (D-8). Sabotaje: un host de Atlassian real se rechaza antes de abrir conexión.
      Hecho el 2026-12-02 en `src/fuentes/jira/cliente.ts`. Se rechaza todo host que no sea exactamente `127.0.0.1`
      por http, al configurar las tres direcciones (auth, API y vuelta) y otra vez en cada petición. Los casos de la
      prueba:
      - `auth.atlassian.com` y `api.atlassian.com`;
      - `localhost`, `https://127.0.0.1` y `[::1]`;
      - `127.0.0.1.nip.io` y `127.0.0.1@sitio.invalid`.

      El error no repite la URL. Las redirecciones no se siguen. Además, solo lectura en la puerta (RF-26): GET, y POST
      solo al canje del token, la búsqueda y el changelog. Ocho escrituras de la API se rechazan sin salir.
      Sabotajes en rojo:
      - el loopback abierto;
      - el host mirado solo al configurar;
      - las redirecciones seguidas;
      - cualquier método permitido.

      Ninguno abrió conexión fuera: la prueba usa un `fetch` que cuenta y no sale.

      **La categoría de los estados**, que quedó pendiente en TAR-5, sale de `GET /rest/api/3/status`, con
      `read:jira-work`, que ya se pedía. Se comprobó el 2026-12-02 en el OpenAPI de Atlassian. Esa ruta da solo los estados de
      flujos activos: uno retirado de todos llega sin categoría y se avisa. `statuses/search` no sirve: exige
      `manage:jira-configuration`. El simulado sirve la ruta, y el juego cambió de huella solo por esa lista.

      Suite de la plataforma: 106 de 106 (las 89 de antes, 16 nuevas y una del simulado). eslint limpio en lo nuevo,
      y `audita:fugas` y `audita:secretos` limpios.

## Fase 5 — Actualización y desconexión

- [x] **TAR-12 · Actualización diaria y a mano**: sin solaparse, con el intervalo mínimo (D-11), a la hora propia
      del tenant y dentro de su presupuesto de puntos (D-13), esperando lo que diga `Retry-After`, conservando los
      datos ante un fallo temporal y marcando como desactualizado lo de más de 48 h. El token rotado se guarda antes
      de usarse (D-14). Sabotaje: perder el token rotado y que no desconecte en silencio.
      Hecho el 2026-12-02 en `src/fuentes/jira/actualiza.ts` y `lector.ts`, con la migración 006. Pruebas en
      `pruebas/jira-actualizacion.ts`, contra el simulado y su reloj:
      - lo que guarda una actualización es idéntico a lo que da el núcleo sobre el juego entero; los puntos que cuenta
        el conector son los que cobra el simulado, y en los agregados no hay ninguna identidad ni ningún token;
      - no se solapan; a mano hay que esperar 10 minutos desde el último intento, la diaria no; un cerrojo de más de
        una hora se da por muerto;
      - la diaria corre a la hora UTC fija de cada tenant (del sha256 de su id) y una vez al día; ninguna superficie
        puede preguntar a qué tenants les toca;
      - un 429 se espera lo que diga `Retry-After`. El de cuota global frena también a otro tenant. Más de 5 minutos
        no se esperan dentro de una actualización;
      - ante un fallo temporal, los agregados quedan intactos y la fecha es la del último acierto. El motivo queda para
        el admin, sin token, sin la dirección y sin el sitio;
      - con el presupuesto del día agotado, para y conserva, y al día siguiente cuenta desde cero;
      - más de 48 h sin acierto: desactualizada;
      - el token rotado se guarda antes de usarse: dos actualizaciones a más de 10 minutos siguen conectadas;
      - la revocación desconecta, borra todo y deja constancia, que solo ve el admin de datos.

      Lo que se decidió al construir:
      - los agregados van en la carpeta de datos del tenant (`<tenant>/fuente/jira/metricas.json`), no en el plano de
        control: un tenant que vive en su red no los saca de ella;
      - el mes se cuenta en la zona del tenant, que va en la fuente. Por defecto, `America/Mexico_City`. Lo que la
        fase 3 dejó en UTC ya no lo está;
      - si la configuración de un tablero no se puede leer, el campo de estimación queda sin dato (RF-24). No se busca
        adivinándolo en `/rest/api/3/field`, como decía el plan: un campo mal elegido daría velocidades falsas;
      - el presupuesto, 20 000 puntos por tenant y día, es provisional. TAR-20 lo mide;
      - tras un fallo, la diaria lo reintenta cada hora, no al día siguiente;
      - un token refrescado con permisos de más no se usa.
- [x] **TAR-13 · Proyectos**: ninguno entra sin elegirlo, un proyecto nuevo no entra solo, quitar uno borra lo suyo,
      y solo se ofrecen los de Jira Software.
      Hecho el 2026-12-02 en `src/fuentes/jira/proyectos.ts`. Recién conectado, una actualización no busca nada. Solo se
      ofrecen ALFA, BETA, GAMMA y RRHH: la mesa de servicio no aparece y no se acepta. Las búsquedas nombran solo los
      proyectos elegidos (RRHH, visible, no se lee nunca). Quitar un proyecto borra sus grupos en el acto, también si
      una actualización está leyendo en ese momento, y volver a añadirlo lo trae otra vez. Por superficie solo se toca
      la columna de proyectos, y con `datos:ingestar`. RF-35 también: un ticket borrado en Jira deja de pesar en la
      siguiente actualización.
- [x] **TAR-14 · Desconexión**: borrado en el acto y constancia con conteos; la revocación desconecta; el borrado gana
      a una actualización en curso. Sabotaje: después de desconectar, buscar el token, los agregados y la carpeta de
      datos del tenant, y que no quede nada.
      Hecho el 2026-12-02 en `src/fuentes/jira/desconecta.ts`. La constancia (credenciales, proyectos, archivos y
      grupos) se entrega en el acto, queda en `t25.jira_constancias`, que es append-only, y en la bitácora, solo con
      conteos. Tras desconectar, ninguna tabla de `t25` ni de `t25_priv` contiene los tokens, el sobre, el sitio ni las
      claves de los proyectos, y la carpeta de Jira del tenant ya no existe (*desde la fase 7 conserva solo
      `vacio.json`, sin datos, que la capa semántica necesita: ver TAR-18*). El borrado gana a una actualización
      parada en dos puntos: leyendo, y antes de guardar el token rotado. En los dos, la actualización no escribe nada
      y el token nuevo no resucita la credencial.

      Sabotajes de la fase, quince sobre el `dist` y la migración, cada uno en rojo:
      - el token rotado sin guardar (10 pruebas en rojo, entre ellas las dos del borrado que gana);
      - los agregados escritos antes de mirar si la fuente sigue conectada;
      - sin cerrojo, y sin el intervalo de la actualización a mano;
      - el 429 sin esperar, y sin presupuesto de puntos;
      - un fallo temporal que borra los datos, y la revocación tratada como fallo temporal;
      - desconectar dejando los agregados, o la credencial;
      - quitar un proyecto sin borrar lo suyo, leer todos los proyectos visibles y ofrecer la mesa de servicio;
      - nada sale desactualizado;
      - `jira_tocan` abierta a cualquiera.

      Dos salieron primero en verde, y en los dos el fallo era de la prueba:
      - el 429 solo se probaba con la razón de cuota global, donde el freno compartido espera igual. Ahora se prueba
        también un 429 de ráfaga, que se espera sin frenar a los demás;
      - la prueba de las 48 h importaba la constante del propio código y se movía con él. Ahora lleva las 48 h de
        RF-33 escritas a mano.

      La primera tanda se colgó con el token sin guardar: la actualización terminaba como revocada sin llegar a la
      pausa de la prueba. Ahora la prueba falla en vez de esperar, y los sabotajes corren con tope de tiempo.

      Queda para la fase 6 el reloj que llama a la diaria cada hora en el servidor del laboratorio, con las
      herramientas `jira_*`. Aquí la prueba la llama directamente.

      Suite de la plataforma: 123 de 123 (las 106 de antes, 16 de la actualización y una de la zona). eslint limpio
      en lo nuevo, `audita:fugas` y `audita:secretos` limpios, y la 006 se aplica dos veces sin error.

## Fase 6 — Contrato

- [x] **TAR-15 · Las siete herramientas `jira_*`** en el contrato de la plataforma (D-9), con la prueba de contrato
      en verde para MCP, CLI y Agent Card. El rol `agente` no puede conectar ni desconectar.
      Hecho el 2026-12-02. Las siete van en `src/contratos/plataforma.ts` (la plataforma pasa a 0.6.0: añadir es menor)
      y se resuelven en `src/fuentes/jira/herramientas.ts`. Lo que se decidió al construir:
      - **Dónde corren**: en el MCP remoto y el A2A, que tienen el plano de control. El runtime del tenant no tiene la
        credencial ni la llave;
      - **Cuándo se anuncian**: solo si el contrato instalado en el tenant las trae. Llegan por release, con su
        preflight, como cualquier otra herramienta. En el laboratorio aparecerán cuando los tenants instalen un release
        con la plataforma 0.6.0 (fase 7);
      - **Lo que escribe va en seco** salvo `aplicar: true`, como dice la convención del contrato. Desconectar lo hace
        una persona y pide `confirmadaPor`;
      - **El CLI `t25`** gana un subcomando por cada herramienta de la plataforma con comando. Valida con el mismo
        esquema antes de salir y llama al MCP remoto con `T25_TOKEN`;
      - **La web** gana `/jira/vuelta`, la vuelta del consentimiento, que quedó pendiente en TAR-9;
      - **El laboratorio** arranca el Jira simulado y revisa la diaria cada 5 minutos, con el freno de cuota compartido.
        Era lo pendiente de TAR-12.

      Pruebas en `pruebas/jira-superficies.ts`, contra las superficies que corren, con un runtime de mentira que anuncia
      el contrato instalado:
      - el `tools/list` del MCP remoto es el del contrato, sin divergencias;
      - el `--help` del CLI es el que genera el contrato, y cada subcomando existe;
      - la Agent Card servida trae las siete skills con su efecto y su permiso;
      - un tenant cuyo contrato instalado no las trae no las ve ni las usa, por MCP ni por A2A;
      - el rol `agente` no ve ni llama a las cinco de `datos:ingestar`, por MCP, A2A y CLI. Una credencial de agente con
        `datos:ingestar` tampoco desconecta;
      - el recorrido entero por el MCP remoto y la web, en seco antes de cada escritura. La vuelta del consentimiento
        en la sesión de otra persona del mismo tenant no conecta.
- [x] **TAR-16 · Rechazo por persona y solo lectura** (RF-23, RF-27), por MCP, CLI y A2A.
      Hecho el 2026-12-02 en `src/fuentes/jira/reglas.ts`, que comparten las tres superficies:
      - cinco formas de pedir por persona (otra agrupación, un campo `persona`, un orden, un filtro) dan el mensaje de
        RF-23 por MCP y A2A, y tres por el CLI, que las rechaza sin salir;
      - seis nombres de escritura (crear, editar, mover, asignar, comentar y borrar un ticket) dan el mensaje de solo
        lectura por las tres, y el simulado no recibe ningún intento de escribir.
- [x] **TAR-17 · Aislamiento y trazas**: un tenant no lee el Jira de otro por ninguna superficie (RF-39), y ni el
      token ni un valor de Jira aparecen en spans, logs ni el reporte al laboratorio (RF-5, RF-40).
      Hecho el 2026-12-02.
      - **RF-39**: con dos tenants conectados a proyectos distintos, cada uno ve solo el suyo por MCP, A2A y CLI. Pedir el
        proyecto del otro da cero filas, y el tenant no se acepta como argumento.
      - **RF-5 y RF-40**: tras un recorrido entero por el MCP remoto, el A2A y la web, con un colector OTLP, se buscan en
        las trazas, la bitácora y las constancias:
        - los tokens, el sobre y el secreto del cliente OAuth;
        - el sitio y las claves y nombres de los proyectos;
        - los nombres de los sprints, las etiquetas y las claves de los tickets;
        - las identidades y la marca del texto libre.

        No aparece ninguno. Tampoco la credencial en ninguna respuesta que no es de métricas. Dos etiquetas del juego
        quedan fuera de la búsqueda porque son también palabras de la plataforma: «plataforma» y «api».
      - **Los registros**: el servidor del laboratorio solo escribe ids de tenant y estados.
      - **El reporte al laboratorio**: lo arma el agente de sync solo con conteos, la huella del informe y nombres de
        pasos, así que por construcción no lleva valores de Jira. **La fase 7 tiene que mantenerlo**: cuando las métricas
        de Jira entren en las consultas doradas, sus ids no pueden ser valores de Jira.

      Sabotajes de la fase, trece sobre el `dist`. Doce en rojo:
      - el MCP mandando las `jira_*` al runtime (5 pruebas en rojo);
      - el MCP y el A2A sin mirar el contrato instalado;
      - el A2A sin permiso;
      - una credencial de agente que desconecta;
      - por persona sin el mensaje de RF-23;
      - el MCP y el A2A sin el mensaje de solo lectura;
      - el CLI sin validar antes de salir;
      - las métricas de otro tenant;
      - los argumentos en un atributo `t25.*` de la traza;
      - conectar devolviendo el cliente OAuth.

      El que siguió en verde metía los argumentos en un atributo fuera de la lista blanca de la traza, que lo descarta
      en origen: lo paró otro control. Por eso se repitió con un atributo `t25.*`, que la lista deja pasar, y ese sí
      dio rojo.

      La primera tanda de esta prueba se colgó: llamaba al CLI con `spawnSync`, que bloqueaba el proceso donde vive el
      MCP remoto al que el CLI llamaba. Ahora el CLI corre sin bloquear y con tope de tiempo.

      Suite de la plataforma: 131 de 131 (las 123 de antes y 8 nuevas). eslint limpio en lo nuevo. Limpios también
      `audita:fugas`, `audita:secretos` y `verifica:generados`.

## Fase 7 — Estudio

- [x] **TAR-18 · Métricas de scrum en una versión nueva del paquete semántico**, sin dimensión de persona y sin
      sumar un nivel desde otro. Release con preflight sobre los tenants del laboratorio.
      Hecho el 2026-12-02. El paquete semántico 1.3.0 lo arma el release 2.1.0: el proyecto base del Estudio más
      `tools/plataforma/laboratorio/paquete-jira`, que el constructor solo AÑADE (si un archivo pisara la base, para).
      La base del Estudio no cambia. El paquete trae:
      - siete vistas: sprints, tableros, tiempo de ciclo y backlog por proyecto y por etiqueta, y la fecha de los
        datos;
      - 18 métricas, sin ninguna dimensión, entidad ni columna de persona. Ni siquiera lee cuántas personas tenía cada
        grupo.

      Lo que se decidió al construir:
      - **Las vistas leen los agregados al consultar**, de la carpeta de Jira del tenant, sin copiar nada: la diaria se
        ve sin reconstruir la capa. Como DuckDB no acepta un patrón sin archivos, la carpeta lleva siempre `vacio.json`
        (`{}`). Sin Jira, la capa construye y sale sin filas; desconectar borra los datos y deja solo el vacío;
      - **No sumar un nivel desde otro**: cada métrica declara su nivel en `meta.grano`, y el Estudio rechaza la
        consulta que no agrupa por él y no la suma en el cliente. Es una regla nueva del Estudio, genérica;
      - **La caché del Estudio no guarda lo de una fuente viva** (`meta.fuente`). El recorrido encontró que una cifra
        de Jira guardada sobrevivía a la siguiente actualización y a desconectar.

      Comprobado:
      - con dbt y MetricFlow sobre el juego sintético, cada cifra por nivel coincide con las hechas a mano en TAR-5;
      - `pruebas/jira-paquete.ts`: nada de persona, cada métrica con su nivel existente y su fecha, y los archivos del
        release solo añaden;
      - `tools/estudio-dashboards/pruebas/grano-y-frescura.ts`: la regla del nivel, la fecha y la caché.

      **El release, con preflight**, corrido en un laboratorio aparte (`T25_LAB=~/.t25-lab-021`) para no publicar en
      el del laboratorio un release de esta rama. Lleva una copia de su registro y las llaves de releases, que solo se
      leen para firmar:
      - `t-golfo` se dio de alta e instaló el 2.0.0 copiado, con su aprobación;
      - el 2.1.0 se construyó y firmó, y OpenSSH valida la firma;
      - su preflight sobre `t-golfo` dio APLICABLE: dbt 75 de 75, MetricFlow validado, las 18 métricas agregadas sin
        quitar ni cambiar ninguna, el contrato de la plataforma menor (0.5.0 → 0.6.0, con las siete `jira_*`), la
        regresión de conducta 5 de 5 y las seis doradas iguales;
      - aprobado y aplicado, dentro del SLO (0 % de error, p95 de 26 ms, 527 MB).

      Después, `cli-jira-estudio.js` sobre la ranura instalada dio once de once:
      - el contrato trae las siete herramientas;
      - conectar, elegir y actualizar el Jira simulado;
      - `consultar_metricas` por sprint da 25, 8 y 12, y el sprint de dos personas sale sin cifra;
      - sin agrupar por sprint, la consulta se rechaza;
      - la fecha de los datos está al día, y desactualizada a las 49 h;
      - al desconectar, sin filas, sin error y sin fecha.

      La primera vuelta de ese recorrido dio diez de once. De ahí salió el arreglo de la caché, y la segunda, desde un
      laboratorio aparte nuevo, salió en verde.
- [x] **TAR-19 · Fecha y marca de desactualizado** junto a cada métrica en el Estudio (RF-30, RF-33).
      Hecho el 2026-12-02 en `tools/estudio-dashboards/src/resolver.ts` y en la tarjeta de la app
      (`src/features/estudio-dashboards/components/componente.tsx`). Una métrica con `meta.frescura` lleva junto a su
      componente la fecha de sus datos, de la métrica `jira_actualizada`. Pasadas sus horas (48), la marca de
      desactualizada; sin datos, lo dice. Comprobado en la prueba del Estudio y en el recorrido sobre la ranura
      instalada.

      Sabotajes de la fase, siete, cada uno en rojo:
      - sin la regla del nivel;
      - una métrica con nivel sumable en el cliente;
      - nada desactualizado;
      - lo de una fuente viva en caché;
      - una dimensión de persona en el paquete;
      - una métrica sin nivel;
      - borrar llevándose también el vacío (4 pruebas en rojo).

      Al pasar el typecheck de la raíz, que también revisa las pruebas de `tools/`, apareció un error de tipos en
      `pruebas/jira-superficies.ts`, de la fase 6. Está arreglado: el `validate` de la fase 8 lo habría parado.

      Suites: la plataforma 134 de 134; el Estudio 48 de 50, con las dos de la capa real saltadas como antes. eslint
      y el typecheck de la raíz, limpios. Limpios también `audita:fugas`, `audita:secretos` y `verifica:generados`.

## Fase 8 — Cierre

- [x] **TAR-20 · Llamadas y puntos de Atlassian por tenant y día**, medidos contra el simulado (RNF-3), y cuántos
      tenants de cada tamaño caben en la cuota de partida (D-13). Si no caben, se para y lo decide el laboratorio:
      la alternativa choca con RF-35.
      **Medido el 2026-12-02; NO CABEN: parado, lo decide el laboratorio.** Lo midió
      `node dist/laboratorio/cli-jira-cuota.js` con el mismo código de la diaria, sobre tres juegos sintéticos de un
      año de historia (`jira-juego-escalado.ts`): un equipo, un área y una empresa. Los tamaños son supuestos. La
      evidencia está en `tools/plataforma/evidencia/jira-cuota.md`, y el conector cuenta exactamente lo que cobra el
      simulado. Puntos de UNA actualización:

      | Variante | Pequeño (300 tickets) | Mediano (4.500) | Grande (30.000) |
      |---|---|---|---|
      | Tal como está: 12 meses, D-1 | 4.380 | 64.757 | 430.754 |
      | (a) sin la búsqueda repetida por sprint | 3.538 | 51.559 | 342.497 |
      | (a) y ventana de 6 meses | 2.174 | 29.941 | 196.229 |
      | (b) ventana de 3 meses | 1.587 | 22.369 | 146.846 |
      | (a) y (b) | 1.364 | 18.881 | 123.527 |

      La cuota de partida es de 65.000 puntos por hora para TODA la app, y el presupuesto provisional es de 20.000 por
      tenant y día. Lo que sale:
      - el pequeño cabe de sobra: 336 tenants al día tal como está;
      - el mediano no cabe en el presupuesto de su día: 24 al día, y solo con la diaria, sin nada a mano;
      - una sola actualización del grande no cabe en una hora entera de la cuota, con ninguna variante.

      En qué se van los puntos:
      - el changelog es el 62 %: cada cambio cuesta 3, el objeto y su autor;
      - las búsquedas son el 38 %, y la tercera (por sprint) repite casi todo lo que traen las otras dos.

      Las variantes (a) y (b) se midieron sobre una copia del `dist`; el código del repo no cambió.

      **La decisión del laboratorio, el 2026-12-02: recortar a 6 meses.** Hecho:
      - **D-2.** La ventana pasa de 12 a 6 meses.
      - **La búsqueda por sprint** queda solo para los sprints a caballo de la ventana. Quitarla del todo, como en (a),
        perdía tickets: sin ella, la diaria sobre un juego de un año da cifras distintas del núcleo, comprobado.
      - **D-13.** El presupuesto queda en **36.000**. La opción proponía 32.000 para que el mediano cupiera, pero con la
        búsqueda acotada el mediano gasta 31.744 y la estimación lo habría rechazado. Lo que se decidió fue que quepa;
        el número es una constante, si el laboratorio prefiere otro.
      - **Al elegir proyectos se estima el coste** con `search/approximate-count`, comprobado en el OpenAPI de
        Atlassian: pide `read:jira-work`, que ya se pedía, y la JQL acotada. Son 12 puntos por ticket contado, medidos
        entre 11,8 y 12,2. Lo que no cabe no se elige, y se dice con números. El simulado sirve el conteo y la puerta lo
        deja pasar como lectura.

      Medido con el código final (`evidencia/jira-cuota.md`):

      | Tamaño | Puntos por actualización | Estimación al elegir | Caben al día |
      |---|---|---|---|
      | Pequeño | 2.275 | 2.244 | 672 |
      | Mediano | 31.744 | 32.124 | 48 |
      | Grande | 208.189 | 212.028 | ninguno: no se deja elegir; espera a la cuota por cliente de Atlassian |

      Pruebas nuevas:
      - la ventana de 6 meses, con la cifra escrita en la prueba;
      - el conteo del simulado;
      - la estimación al elegir;
      - la búsqueda acotada, que da lo mismo que el núcleo sobre un juego de un año.

      Sabotajes en rojo:
      - la búsqueda por sprint sin acotar;
      - sin búsqueda por sprint;
      - la estimación sin aplicar;
      - la ventana otra vez de 12 meses.
- [x] **TAR-21 · `npm run validate` completo** tras el commit, y el CI.
      **`validate` hecho el 2026-12-02** sobre `eebd3cff`, con `npm ci` real en el worktree y `taskset -c 0-3`, con
      `--sigue` para no pararse en el primer rojo. Resultado:
      - 42 gates en verde, entre ellos typecheck, lint, build, gobernanza, regresión, `prueba:tools`,
        `verifica:inventario`, `audita:fugas` y `audita:secretos`;
      - 12 inactivos declarados con su motivo, que no cuentan como pasados;
      - **un rojo: `verifica:specs`**, solo por la numeración correlativa. Falta la 020, que está en otra rama del
        laboratorio. Desaparece cuando la 020 entre a `main` y esta rama la traiga.

      Repetido sobre `01666d4f`, ya con los arreglos del revisor: el mismo resultado, 42 en verde, 12 inactivos y solo
      ese rojo.

      **CI hecho el 2026-12-02** sobre `6b3b8cf4`, corrida 47021061381. El CI solo se dispara con un PR contra `main`
      o a mano: la rama se subió y se lanzó con `workflow_dispatch`. Resultado:
      - los cuatro trabajos de `tools` en verde;
      - `resto`, 41 en verde y 12 inactivos; `prueba:tools` cuenta en los trabajos de `tools`;
      - el mismo único rojo, `verifica:specs`, por la numeración.

      **Antes del PR, el 2026-12-03:**
      - se fusionó `main` (`274e8efc`, ya con la 020, #398);
      - el único conflicto era la vista autogenerada `inventario/INVENTARIO.md`, y se regeneró con `inventario:vista`;
      - `npm ci` y `validate` sobre la fusión (`1ca7e784`), con `taskset -c 0-3`: **en verde, 43 de 43 gates activos**,
        con 12 inactivos declarados;
      - `verifica:specs` da 190 de 190.
- [x] **TAR-22 · Revisor fresco**, que no construyó: re-ejecuta las pruebas y los sabotajes de cero.
      Hecho el 2026-12-02 por un agente que no construyó, en un worktree aparte fijado en `eebd3cff`, sin las
      conclusiones del constructor. Resultado:
      - re-ejecutó las suites: la plataforma 138 de 138 y el Estudio 48 de 50, con 2 saltadas;
      - hizo 20 sabotajes propios;
      - **veredicto: «con bloqueantes», uno.**

      **B-1, bloqueante.** `jira_tocan` quedaba abierta a las superficies desde el segundo arranque del laboratorio. La
      001 concede todas las funciones de `t25_priv` a las superficies y al sync, y `migra()` la reaplica en cada
      arranque, ya con la función dentro. La prueba solo miraba una base recién creada. **Arreglado:** la 006 se la
      quita a los dos roles después de la 001. Prueba nueva: reaplicar las migraciones no la abre.

      **No bloqueantes, todos reproducidos por el revisor:**
      - **Desconectar y volver a conectar mientras se refresca el token pisaba la credencial nueva con el token rotado
        de la vieja.** Arreglado: el token rotado se guarda solo si la credencial sigue siendo la que se leyó.
      - **Los puntos del día se escribían como total, y dos operaciones a la vez se perdían una a la otra.** Arreglado:
        se suman.
      - **Un refresco con un permiso de más descartaba el token rotado**, y a los 10 minutos un `invalid_grant` falso
        borraba todo. Arreglado: se guarda antes de revisar los permisos. El simulado gana el interruptor
        `escrituraAlRefrescar`.
      - **RF-34 solo recordaba la espera de un 429 de cuota global.** Arreglado: una espera más larga que la que cabe
        en una actualización se guarda en la fuente (`espera_hasta`, en la 006), y nada llama antes de esa hora. La
        actualización devuelve `en-espera`, y `jira_estado` dice hasta cuándo.
      - **Se podían proponer alertas de rendimiento sobre métricas de Jira**, que la spec deja fuera. Arreglado: las
        métricas de Jira llevan `alertas: false`, y el Estudio no deja proponer alertas sobre una métrica así.
      - **Cuatro sabotajes del revisor siguieron en verde por falta de prueba.** El código estaba bien en los cuatro;
        ahora cada uno tiene su prueba:
        - un nivel de dos dimensiones;
        - la caché con una consulta mixta;
        - la macro de dbt que podría leer fuera de la carpeta del tenant;
        - los puntos sin dato cuando ningún ticket del grupo está estimado.
      - **Dos límites del diseño y RF-32**, que no se arreglan en el código: los decide el laboratorio. Están en la AISIA,
        en «Decisiones pendientes»:
        - restar dos actualizaciones seguidas despeja el valor de un ticket;
        - el mínimo de 3 cuenta personas por grupo, no por medida;
        - RF-32 se cumple solo de forma pasiva.

        RF-25, el Oráculo, sigue pendiente, como estaba declarado.

      Cada arreglo tiene su prueba, que primero se vio en rojo y después en verde. Deshacer cada uno sobre el `dist` o la
      migración devuelve su prueba al rojo, seis de seis. El de la credencial se hizo con `or true`, para que la
      consulta siga siendo válida. Suites: la plataforma 144 de 144 y el Estudio 51 de 53, con las 2 de la capa real
      saltadas. No hubo segunda vuelta del revisor sobre los arreglos.
- [x] **TAR-23 · AISIA de esta fuente**, redactada como propuesta con `.claude/gobernanza/plantillas/aisia.md`.
      Redactada el 2026-12-02 en `aisia-propuesta.md`, junto a esta spec y fuera del registro, **sin firmar**. Cuando el
      laboratorio la firme pasa a `.claude/gobernanza/AISIA-jira-fuente.md` y el borrador se borra. Recoge diez daños
      sin atacante: medir a una persona, que se rediseñó porque no es firmable, el límite del umbral, la cuota que deja
      fuera, los datos personales en tránsito y lo que queda en los respaldos, entre otros. Propone mitigar, solo contra
      el Jira simulado, con seis condiciones antes de un Jira real.
      Al repasarla contra el código, una mitigación prometía algo que no estaba: que la plataforma recomienda al
      conectar una cuenta de Atlassian dedicada. Ahora lo dicen `jira_conectar` y la página de vuelta, y la prueba de
      las superficies lo comprueba.
- [ ] **TAR-24 · Checkpoint humano**: ningún Jira real hasta que el laboratorio firme la AISIA y se cumpla lo que la
      019 exige para salir de loopback.

## Fase pendiente — Oráculo

Se planea cuando el laboratorio cierre la duda 3 de la spec. Cubre RF-25: el Oráculo lee los mismos agregados y dice
la fecha de sus datos.
