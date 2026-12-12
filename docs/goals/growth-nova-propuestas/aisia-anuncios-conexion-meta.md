# AISIA — revisión de la de datos reales: traer de Meta con un token, en lugar del export (D-2)

> Fecha: 2026-12-12 (PRP-026, fase 5) · Estado: **propuesta, SIN FIRMAR**. La firma es del laboratorio; ningún agente
> la pone.
>
> La AISIA de datos reales (`aisia-anuncios-datos-reales.md`, aquí al lado, también sin firmar) pide esta revisión
> «al dejar que la plataforma llame a Meta con un token». **Esta revisión no la reemplaza: se suma.** Sin la de datos
> reales firmada, esta no habilita nada. Al firmarse, entra como anexo de la AISIA de datos reales firmada
> (`.claude/gobernanza/AISIA-growth-nova-anuncios.md`) y este borrador se borra.
>
> **Firmarla no abre la conexión.** El código la cierra a workspaces ficticios, sin bandera que la abra. Abrirla a un
> cliente es un cambio de código posterior, con las condiciones del §6.
>
> Revisión:
> - al conectar un segundo cliente;
> - al pedir un permiso distinto de `ads_read`, o al subir la app de nivel de acceso en Meta;
> - al cambiar de versión de la API (y otra vez la evidencia contra la sandbox);
> - al dejar que el agente A2A, el cerebro o un modelo usen la conexión;
> - al programar `anuncios-trae` para que corra sin una persona;
> - al guardar el token en otro lugar que un archivo 600 de `GROWTH_NOVA_HOME/secretos/`;
> - tras un incidente, en particular un token filtrado.
>
> Evidencia de lo que ya hace el código (en `main`, PR #430 a #436):
> - `tools/growth-nova/src/meta/`, `src/laboratorio/meta-cli.ts` y el simulado `src/laboratorio/meta-simulado.ts`;
> - sus pruebas `tools/growth-nova/pruebas/meta-*.ts` y la regla de estructura de `pruebas/estructura.ts`;
> - la medición contra la sandbox del laboratorio, `tools/growth-nova/evidencia/sandbox-meta.json` (2026-12-12);
> - la regla `deny` sobre la carpeta de secretos, CDC firmado el 2026-12-09 (`BITACORA-CDC.md`).

## Qué cambia frente a D-2

Hoy (D-2, decidida el 2026-12-05) el cliente baja su export con su propio acceso, y el laboratorio no maneja ningún
token. Con la conexión, el laboratorio trae las mismas consultas con un token que alcanza la cuenta del cliente.

- **Lo que gana**: la consulta la arma el código desde los `CAMPOS_*`, con el periodo explícito. Lo que el lector no
  declara no se puede pedir (RF-123 también del lado de la petición). Y desaparece el paso manual de cada semana.
- **Lo que cuesta**: el laboratorio pasa a custodiar una credencial del cliente, y lo traído deja de ser lo que el
  cliente vio y bajó.

**Propuesta: D-2 sigue siendo lo normal.** La conexión es una opción para un cliente que la pida por escrito, solo
con las condiciones del §6.

## Alcance

- **Cubre**, sumado al alcance de la AISIA de datos reales:
  - traer las consultas que el análisis ya declara para **un** cliente, inquilino de marca blanca (D-6), con un token
    que alcanza solo su cuenta publicitaria y solo con `ads_read`;
  - hacerlo por el CLI del laboratorio, en su máquina, cada vez a mano;
  - cargar lo traído por el mismo camino que un export, con su plazo (D-3), su borrado verificado y su origen en el
    lote.
- **No cubre y no autoriza**:
  - escribir en Meta: ni `ads_management` ni ningún otro permiso de escritura, que la conexión rechaza;
  - que el agente A2A, el cerebro o un modelo usen la conexión (D-7: el agente sigue sin red hacia Meta);
  - un token que alcance más de una cuenta;
  - traer sin una persona que lo corra (un cron o un servicio);
  - un cliente cuyo acuerdo escrito (D-5) no nombre la conexión.

## 1. Partes afectadas (además de las de la AISIA de datos reales)

- **El cliente**, como dueño de la cuenta publicitaria y de la credencial o del acceso que entrega.
- **Las personas que trabajan en el Business del cliente**: el usuario del sistema actúa a nombre de ese Business.
- **Meta**, cuyas condiciones de plataforma rigen la app del laboratorio y el uso de lo leído.
- **El laboratorio**, que pasa a custodiar una credencial ajena.

Los compradores del cliente no entran por aquí: Insights entrega cifras agregadas por campaña, conjunto, anuncio y día,
sin datos de una persona. Los nombres de campañas y anuncios son texto del cliente y se tratan como en la AISIA de
datos reales.

## 2. Daños posibles SIN atacante

- **«Traído» se lee como «lo mismo que el export».** Pueden diferir las columnas, la atribución, la zona horaria de
  la cuenta y las cifras que Meta rehace después (refresco, conversiones tardías). La equivalencia con el export del
  Administrador de anuncios **no está medida**: la sandbox respondió sin filas el 2026-12-12.
- **El token dura más que el acuerdo.** El panel deja elegir la caducidad al generarlo. El de la sandbox caduca a los
  60 días porque así se eligió, no porque Meta lo imponga.
- **El token alcanza después más de lo que alcanzaba al conectar.** La comprobación de permisos exactos y de una sola
  cuenta corre al conectar (`anuncios-conecta`), no en cada `anuncios-trae`. Si el cliente le da al usuario del
  sistema otra cuenta, el código sigue pidiendo solo la declarada, pero el token custodiado ya alcanza más.
- **El tope de llamadas.** El nivel de desarrollo de la API limita las llamadas (Gotchas del PRP-026). Una cuenta con
  volumen puede pedir otro nivel de acceso, y eso es una relación nueva con Meta (por verificar en la documentación
  vigente antes de firmar).

## 2 bis. Con atacante: el C3 de esta revisión

**Activos**: el token del cliente, el secreto de la app con que se firma cada llamada y lo traído.

Cada celda de «Demostrado» nombra la prueba en `tools/growth-nova/pruebas/`, con su contraprueba o sabotaje en rojo.

| Amenaza | Control | Demostrado |
|---|---|---|
| El token aparece en pantalla, en una traza, en la base, en un error, en un lote, en argv o en el entorno | solo se lee de un archivo 600 propio; la base guarda su huella; en pantalla, presencia y largo | `meta-conexion.ts`: «el canario del token no sale…», «el secreto solo se lee de un archivo 600 propio…», «ni meta/ ni el CLI de Meta tocan el entorno…»; `meta-trae.ts`: «una traza por llamada a Meta, sin URL, token, cuenta ni nombres» |
| Un agente de Claude Code lee el archivo del token | regla `deny` de `Read` y `Edit` sobre la carpeta de secretos; un `cat` con la ruta escrita también sale negado | medido en sesiones nuevas (PRP-026, Aprendizajes del 2026-12-08 y del 2026-12-09). **Hueco declarado**: un `node -e` que arma la ruta pasa |
| Otro proceso del mismo usuario del sistema operativo lee el archivo | ninguno: los permisos 600 no separan procesos del mismo usuario | **no**: brecha declarada (DM-5) |
| Un token filtrado se usa desde otra máquina | «Require App Secret»: Meta rechaza la llamada sin `appsecret_proof` | `meta-cliente.ts`: «appsecret_proof en cada llamada…»; **medido contra Meta**: 400 con código 100 (`evidencia/sandbox-meta.json`). No protege si se lleva también el secreto de la app |
| La conexión escribe en Meta | solo GET a una lista cerrada de rutas; los permisos concedidos tienen que ser exactamente los declarados | `meta-cliente.ts`: «solo lectura y lista cerrada…» (sabotajes POST, DELETE, ruta fuera y `fields` fuera); `meta-conexion.ts`: «un permiso o una cuenta de más no conectan…», «H10: ads_management ya no se declara…» y la excepción con nombre de `public_profile` |
| El token alcanza otra cuenta | `/me/adaccounts` al conectar: exactamente una, la declarada | `meta-conexion.ts` (caso de dos cuentas); medido contra Meta: una. Solo al conectar (§2) |
| El token se manda a otro host, por ejemplo con `--meta` hacia un proceso que escucha en otro puerto de 127.0.0.1 | la conexión guarda su host, y el token va solo ahí; una conexión sin host es de Meta | `meta-trae.ts`: «anuncios-trae no manda el token a otro host…» (el otro simulado no recibe ninguna llamada); `meta-conexion.ts`: «el token va solo al host contra el que se conectó…»; `meta-evidencia.ts`. Lo encontró el revisor fresco de la fase 5 |
| El token sale por la URL de la página siguiente | el token va en la cabecera; la página siguiente se pide con el cursor, nunca con la URL de Meta; otro host, otra ruta o una redirección se rechazan | `meta-cliente.ts`: «trae página por página…» y «la página siguiente hacia otro host u otra ruta no se pide…» |
| Lo traído para un cliente aparece en otro workspace | la conexión es por workspace, con RLS forzada en dos niveles | `meta-conexion.ts`: «la conexión de un workspace no sirve en otro de la misma agencia» (dos sabotajes de la política) |
| El agente A2A o un modelo usan la conexión | solo el CLI del laboratorio y el simulado importan `meta/`; el rol del agente no lee `gn_conexiones` | `estructura.ts`: «la conexión con Meta solo entra por el CLI del laboratorio y el simulado…»; `meta-conexion.ts`: «el agente no lee gn_conexiones…» |
| Un workspace real se conecta por descuido | solo conectan y traen los inquilinos ficticios del registro del repo, que entran por un PR. Uno de la carpeta del laboratorio que se diga ficticio no basta (revisor fresco, hallazgo 9) | `meta-conexion.ts`: «un workspace real no conecta, aunque esté registrado; uno de la carpeta que se diga ficticio tampoco…»; `meta-trae.ts`: «sin conexión, sin el archivo del token o en un workspace real, no se llama a Meta…» |
| Un token revocado o vencido se reintenta hasta bloquear la app | un token inválido no se reintenta y pide reconectar; un límite largo no se espera | `meta-cliente.ts`: «límites…»; `meta-trae.ts`: «un límite largo no se espera…». El subcódigo real de un token revocado **no está medido** |
| Apagar ya | borrar el archivo del token detiene el siguiente `anuncios-trae`; `anuncios-desconecta` deja constancia | `meta-conexion.ts`: «el interruptor de apagado…» y «desconectar borra el token y deja la constancia…» |

## 3. Severidad × probabilidad × reversibilidad

| Daño | Severidad | Probabilidad, con los controles | Reversibilidad |
|---|---|---|---|
| Se filtra el token de un cliente | alta: da lectura de su cuenta | baja: archivo 600, regla `deny`, `appsecret_proof`, canario | parcial: el cliente lo revoca, pero lo leído ya salió |
| Lo traído se toma por el export y cambia una decisión | media | media mientras no se mida la equivalencia | sí: se vuelve a analizar con el export |
| El token sigue vivo después del acuerdo | media | media: depende de que alguien desconecte y revoque | sí: revocarlo |
| El token alcanza otra cuenta después de conectar | alta | baja: depende de un cambio en el Business del cliente | sí, si se ve: hoy no se vuelve a mirar (DM-4) |

## 4. Mitigaciones

Las del §2 bis, ya construidas, más las que pide cada decisión del §5 antes de abrir.

## 5. Decisiones que toma el laboratorio al firmar

- **DM-1 · De quién es el token.** Dos formas; la documentación vigente de Meta se verifica antes de elegir.
  - (a) Un usuario del sistema y una app **en el Business del cliente**. El laboratorio custodiaría el token y el
    secreto de una app ajena. El código hoy lee un solo secreto de app por `GROWTH_NOVA_HOME`: sería un cambio.
  - (b) El cliente da acceso a su cuenta al **Business del laboratorio**, con un usuario del sistema por cliente
    para mantener «una sola cuenta». Puede pedir otro nivel de acceso de la app ante Meta (por verificar).

  **Recomendación: (b).** El cliente revoca desde su propio Business sin depender del laboratorio, y el laboratorio
  no custodia el secreto de una app ajena.
- **DM-2 · Caducidad.** 60 días como máximo, nunca «sin caducidad». Renovarlo lo hace una persona con el cliente, y
  la fecha va al acuerdo.
- **DM-3 · Equivalencia con el export.** Con el primer cliente, traer y pedir también su export del mismo periodo, y
  comparar el resultado del análisis sobre los dos lotes. Una diferencia se explica (cifras que Meta rehízo,
  atribución) antes de dejar de pedir el export.
- **DM-4 · Volver a comprobar en cada `trae`.** Recomendación: sí. Son dos llamadas más (`/me/permissions` y
  `/me/adaccounts`), y un permiso o una cuenta de más detienen la carga como al conectar. Es un cambio de código con su
  prueba, antes de abrir.
- **DM-5 · El mismo usuario del sistema operativo.** Recomendación: correr `anuncios-trae` con un usuario del sistema
  operativo aparte, dueño de `secretos/`, para que la sesión del agente no pueda leer el token ni con `node -e`. La
  alternativa es declararlo en el acuerdo con el cliente. El daño cae sobre el cliente, que firma ese acuerdo; sobre
  terceros que no firmaron no cae nada, porque Insights no trae datos de personas.
- **DM-6 · Qué dice el acuerdo (D-5).** Que el laboratorio custodia una credencial o un acceso, dónde y por cuánto,
  qué lee (las consultas declaradas, solo lectura), cómo la revoca el cliente y que el laboratorio desconecta al
  terminar.

## 6. Decisión propuesta

**Mantener D-2 por omisión, y mitigar** la conexión para un cliente solo cuando se cumpla todo esto:

- la AISIA de datos reales, firmada (con D-3 a D-5);
- DM-1 a DM-6, decididas;
- el C3 de arriba, con su columna «Demostrado» aceptada;
- el acuerdo escrito del cliente que nombre la conexión;
- el cambio de código que abra solo ese inquilino, con una prueba de que los demás reales siguen cerrados.

Hasta entonces, la conexión sirve solo a workspaces ficticios y a la sandbox del laboratorio.

Firmada por: ____________  Rol: ____________  Fecha: ____________
