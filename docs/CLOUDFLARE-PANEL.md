# Cloudflare: lo que está configurado en el panel

> Al **2026-11-29**. Esta guía recorre lo que se hizo **dentro de la plataforma de Cloudflare**, menú por menú, en cada
> cuenta. Sale de lo que registra el repo (`docs/MESA-DEL-EXPERTO.md`, `scripts/laboratorio-alojado/`,
> `tools/plataforma/`). Si alguien cambió algo directamente en el panel después, el repo no lo sabe.
> No lleva ids ni secretos. La única dirección real es la pública de la marca, `turno25.com`, y los correos de la
> marca se nombran solo por su buzón (`soporte@`, `atencion@`).
> **Al 2026-12-20** se sumó la cuenta 3, la de `turno25.com`. Sale del informe de la sesión que desplegó la landing, no
> del repo: el sitio vive fuera de él.
> **Al 2026-12-29** se sumó la cuenta 4, `t25-custodio`, solo para el custodio de los tokens de WhatsApp (P-02). La
> recorrió el laboratorio en el panel con el agente viendo capturas, y el despliegue lo hizo el agente con el token de
> esa cuenta.

## Resumen: qué hay en cada cuenta

| | Cuenta «Default account» (la mesa del experto) | Cuenta «t25-plataforma» (el borde) | Cuenta de `turno25.com` (la landing) | Cuenta «t25-custodio» (el custodio) |
|---|---|---|---|---|
| Plan | **Workers Paid** (US$5/mes) | Gratuito | **Free Website** en la zona. El plan de Workers no está verificado | Gratuito |
| Workers | `soporte-sap-laboratorio`, con su contenedor y su Durable Object | Nada: se creó, se midió y se borró el 2026-11-28 | `turno25-web` (archivos estáticos) | `custodio-ventas-whatsapp`, con su Durable Object (SQLite, jurisdicción `us`) |
| R2 | Activado (nivel gratuito) · bucket `mesa-del-experto` (jurisdicción US) | Sin activar (pide tarjeta) | No | No |
| D1 | No | Ninguna tras la medición del 2026-11-28. **El 2026-12-20 se vieron tres `t25-medida-*`**, sin revisar | No | No |
| Zero Trust | Equipo propio, plan **Free**, con Access delante del Worker | No | No | No, a propósito: Access cortaría las llamadas de la app |
| Tokens | Un token de R2 (solo ese bucket) y dos tokens de servicio de Access | Ninguno: el de 7 días se revocó. Hay una sesión OAuth de wrangler en `~/.wrangler` | Ningún token: una sesión OAuth de wrangler aislada, sin D1 | Ninguno: el de 7 días (solo esta cuenta y Workers Scripts: Edit) se revocó el 2026-12-30, al terminar la prueba |
| Dominio / DNS | No: se sirve en `*.workers.dev` | No | **Sí**: zona `turno25.com`, con Email Routing y Web Analytics | No: se sirve en `*.workers.dev`, con un subdominio neutro |

Las dos primeras cuentas no tienen zona DNS, dominio propio, túnel ni reglas de WAF. La tercera sí tiene zona y
dominio, pero tampoco tiene túnel ni reglas de WAF propias. El túnel del cerebro personal solo existe como archivo de
ejemplo: ver «Lo que no está en el panel».

---

## Cuenta 1: la mesa del experto

El orden es el mismo en que se armó. Lo marcado **(panel)** se hace en el navegador y lo marcado **(terminal)** con
wrangler.

### 1. Plan y R2 (panel)

1. **Workers Paid**: en `https://dash.cloudflare.com/?to=/:account/workers/plans`. Lo activo se comprueba en
   **Billing → Subscriptions**.
2. **R2 Object Storage**: activarlo. Con el nivel gratuito basta.

Workers Paid es el único pago, y Containers lo necesita.

### 2. El subdominio de Workers (panel)

**Workers & Pages → Account details → Subdomain.** Cloudflare lo genera a partir del correo de la cuenta. Se cambia
**antes** del primer despliegue para que el experto no vea ese correo en la URL.

### 3. El equipo de Zero Trust (panel)

1. Entrar a `https://one.dash.cloudflare.com/`.
2. **Settings → Team domain → Edit**: se le pone un nombre propio, por ejemplo `laboratorio-sap`, porque el que crea
   Cloudflare es al azar. Es la dirección que ve el experto al entrar: `<equipo>.cloudflareaccess.com`.
3. Plan: **Free** (gratis para menos de 50 personas).
4. La lista de recomendaciones de Zero Trust (dispositivos, DNS, túnel) **no se configuró**: no hace falta.

El nombre del equipo se guarda fuera del repo, en `~/.soporte-sap-mesa.env` (modo 600), como `ACCESS_EQUIPO`.

### 4. El bucket de R2 (terminal)

```
npx wrangler@4.143.1 r2 bucket create mesa-del-experto -J us
```

En el panel aparece en **R2** con jurisdicción **US**. Guarda los casos del experto durante 180 días. La retención la
aplica la mesa (`MESA_RETENCION_DIAS`), no una regla de ciclo de vida del bucket.

### 5. El token de R2 (panel)

**R2 → Manage API tokens → Create Account API token**:

- Permiso: **Object Read & Write**.
- Alcance: **solo el bucket `mesa-del-experto`**.

Del resultado salen tres secretos del Worker: `MESA_S3_LLAVE` (Access Key ID) y `MESA_S3_SECRETO` (Secret Access Key).
El tercero, `MESA_S3_ENDPOINT`, es la URL «S3 API» que aparece en **Settings** del bucket, la que lleva `.us.`.

### 6. El Worker y el contenedor (terminal)

**No se crean en el panel.** Los crea `bash scripts/laboratorio-alojado/despliega.sh`:

1. construye la imagen;
2. la sube al registro de Cloudflare (`registry.cloudflare.com/<cuenta>/soporte-sap-laboratorio:<commit>`);
3. despliega el Worker `soporte-sap-laboratorio`.

Antes hay que hacer `npx wrangler@4.143.1 login --browser=false` una vez.

En el panel queda así:

- **Workers & Pages → `soporte-sap-laboratorio`**, servido en `soporte-sap-laboratorio.<subdominio>.workers.dev`.
- Las **URLs de vista previa, apagadas** (`preview_urls: false`).
- **Observability apagado**: el Worker no guarda registros de las peticiones.
- Un **contenedor** `basic` (1/4 de vCPU, 1 GiB, 4 GB de disco), **máximo 1 instancia**, fijado a la región
  **ENAM** (este de Norteamérica). Se duerme a los 30 minutos sin uso.
- Un **Durable Object** `Laboratorio`, que es el que dirige las peticiones al contenedor.

> El primer despliegue **termina en rojo a propósito**: Access todavía no está puesto, y el guion lo detecta.

### 7. Access delante del Worker (panel)

**Workers & Pages → `soporte-sap-laboratorio` → Domains** (en algunas vistas, **Settings → Domains & Routes**). En la
fila **Production**: **Enable Access → Protect this Worker behind Access**.

| Ajuste | Valor | Por qué |
|---|---|---|
| **Scope** | **All traffic** | Viene marcado «Previews only», y eso deja sin puerta la dirección del experto |
| **Política inicial** | **Cloudflare account** (solo el dueño de la cuenta) | **Nunca «Email domain»**: con Gmail deja pasar a cualquier cuenta de Gmail |
| **Duración de la sesión** | **24 horas** | |

Con eso se crea una **aplicación de Access**. Su **AUD** está en **Zero Trust → Access controls → Applications → la
aplicación del Worker**, y va como secreto `ACCESS_AUD`. No es confidencial, porque Access lo manda en una cabecera,
pero el Worker lo necesita.

### 8. Los tokens de servicio, para las pruebas automáticas (panel)

**Zero Trust → Access controls → Service credentials → Service Tokens.** Hay dos:

| Token | Rol en la mesa |
|---|---|
| `experto-de-prueba` | experto |
| `laboratorio-de-prueba` | laboratorio |

Se crearon con la **duración más corta** que ofrecía el panel. **El secreto se muestra una sola vez**: se guardó en
`~/.soporte-sap-mesa.env` con `read -rsp` (`CF_ACCESS_EXPERTO_ID`, `CF_ACCESS_EXPERTO_SECRETO`,
`CF_ACCESS_LABORATORIO_ID`, `CF_ACCESS_LABORATORIO_SECRETO`).

> Cuando caduquen, el recorrido automático deja de entrar: hay que crearlos de nuevo y volver a poner `MESA_TOKENS`.

### 9. Las políticas de Access (panel)

**Zero Trust → Access controls → Policies.** Las tres que se añaden al Worker:

| Política | Acción | Include | Regla de oro |
|---|---|---|---|
| (la del paso 7) | Allow | Cloudflare account | Solo el dueño de la cuenta |
| `mesa-pruebas` | **Service Auth** | **Service Token** → `experto-de-prueba` y `laboratorio-de-prueba` | **Nunca «Any Access Service Token»** |
| `mesa-personas` | **Allow** | **Emails** → el correo del experto y el del laboratorio | **Nunca «Emails ending in»**. Se crea al invitar al experto |

`mesa-pruebas` se añade en la pestaña **Access** del Worker. `mesa-personas` se añade en **Domains → «An Access policy
applies to this URL» → Manage**. Las dos son reutilizables: lo que se cambie en ellas después llega solo al Worker.

### 10. El proveedor de identidad (panel)

**Zero Trust → Integrations → Identity providers → One-time PIN.** Hay que añadirlo a mano, porque el panel solo lo da
por defecto cuando no hay ningún proveedor, y la entrada «Cloudflare» del dueño ya cuenta como uno. El experto entra
con su correo y un código: no tiene contraseña.

### 11. Los secretos del Worker (terminal)

Se ponen desde `scripts/laboratorio-alojado/` con `npx wrangler@4.143.1 secret put <NOMBRE>`, que no muestra el valor.
En el panel aparecen **cifrados y sin valor** en la configuración del Worker (Variables and Secrets).

| Secreto | De dónde sale |
|---|---|
| `ACCESS_AUD` | Paso 7 |
| `MESA_LABORATORIO` | El correo con el que el laboratorio entra a Access, exacto y sin comillas |
| `MESA_EXPERTOS` | Los correos de los expertos, separados por comas. Va al invitar, no antes |
| `MESA_TOKENS` | `<Client ID experto>=experto,<Client ID laboratorio>=laboratorio`, armado desde el archivo local sin que pase por pantalla |
| `MESA_S3_ENDPOINT`, `MESA_S3_LLAVE`, `MESA_S3_SECRETO` | Paso 5 |

> **Después de cada `secret put` hay que redesplegar** (`despliega.sh` otra vez). Un contenedor encendido no ve los
> secretos nuevos.

Las variables **no secretas** van en `wrangler.jsonc`, no en el panel: `ACCESS_EQUIPO`, `MESA_ALMACEN=s3`,
`MESA_S3_BUCKET=mesa-del-experto`, `MESA_S3_REGION=auto` y `MESA_RETENCION_DIAS=180`.

### 12. Comprobar que está bien puesto

- **Sin sesión, la URL no abre.** `despliega.sh` lo comprueba al final, y se puede repetir con
  `node scripts/laboratorio-alojado/candado.mjs access <url>`.
- **Con sesión, «Not Found» en texto plano**: Access dejó pasar, pero el correo no está en `MESA_LABORATORIO` ni en
  `MESA_EXPERTOS`. En `<url>/cdn-cgi/access/get-identity` se ve con qué correo se entró; hay que reemplazar el secreto
  con ese correo exacto y redesplegar.
- **El recorrido completo** (lo corre Claude, con los tokens de servicio): `MESA_IDENTIDAD=servicio node
  --env-file=$HOME/.soporte-sap-mesa.env src/features/soporte-sap/mesa/pruebas/recorrido-mesa.mjs <url> <capturas>`.
  Una corrida por cada vez que el contenedor despierta.

### Quitar acceso o apagar

- **Quitar a un experto**: sacarlo de `mesa-personas` y de `MESA_EXPERTOS`. Lo que ya escribió se queda en R2 hasta que
  venza o se borre.
- **Apagar**: desactivar Access o borrar el Worker
  (`npx wrangler@4.143.1 --cwd scripts/laboratorio-alojado delete`). El bucket sigue hasta que se borre.

---

## Cuenta 2: «t25-plataforma» (la medición del borde)

Hoy está **vacía y sin token**. Esto es lo que se hizo para la medición del 2026-11-28, y lo que habría que repetir
para medir otra vez.

### En el panel

1. **Cuenta nueva** llamada «t25-plataforma», en **plan gratuito**. Se separó a propósito: el guion **se niega a crear
   nada** en una cuenta que tenga recursos sin el prefijo `t25-medida-`, como la de la mesa.
2. **Abrir Workers & Pages una vez**, para que Cloudflare asigne el subdominio `workers.dev`. Sin él, el guion se
   detiene.
3. **R2 sin activar**: pide tarjeta, y no se dio. Por eso R2 no se midió en la cuenta real.
4. **Un token de API** de esa cuenta:
   - alcance: **solo esta cuenta**, porque el guion falla si el token alcanza más de una;
   - **caducidad de 7 días**;
   - se guardó con `read -rsp` en `~/.config/t25-plataforma/cloudflare/token` (modo 600) y **se revocó al terminar**.

   El repo **no registra la lista exacta de permisos del token**. Por lo que hace el guion, necesita poder:

   | Lo que hace el guion | Permiso de Cloudflare (inferido) |
   |---|---|
   | Subir y borrar el Worker con su Durable Object, y leer el subdominio | Workers Scripts: Edit |
   | Crear, cargar, consultar y borrar las D1 | D1: Edit |
   | Leer la analítica de Workers y de D1 (GraphQL) | Account Analytics: Read |
   | Crear y borrar el bucket, si R2 estuviera activo | Workers R2 Storage: Edit |

   **No tenía permiso sobre KV**, y por eso `wrangler delete` fallaba: el Worker se borra por la API.

### Lo que el guion crea y borra (no se toca a mano)

`node dist/laboratorio/cli-borde-real.js`, desde `tools/plataforma`. Antes hay que correr `npm ci` en `borde/`. Crea:

- tres D1 `t25-medida-t-golfo`, `t25-medida-t-centro` y `t25-medida-t-norte`, con **jurisdicción US**;
- el Worker `t25-medida-borde`, con su Durable Object por tenant, y con **observability y logpush apagados**;
- el bucket `t25-medida-artefactos`, solo si R2 está activo.

Al terminar **borra todo**, también si falla a medias. Si una corrida se corta, `--borra` limpia. Solo borra lo que tiene
el prefijo `t25-medida-` y está anotado. El 2026-11-28 la cuenta quedó vacía según el propio Cloudflare.

### Lo que la firma permite aquí

Según `.claude/gobernanza/AISIA-borde-cloudflare.md`, firmada el 2026-11-28:

- **solo tenants sintéticos**;
- **no** se autoriza activar R2 ni un plan de pago sin medirlos antes;
- **no** se autoriza dar el token a un cliente, a un CLI o a un MCP;
- **no** se autoriza cargar datos reales.

Cualquiera de esos cambios exige otra revisión de la AISIA.

### Observado el 2026-12-20 (sin revisar)

La sesión que desplegó la landing vio en esta cuenta **tres D1 `t25-medida-*`** y una **sesión OAuth de wrangler** en
`~/.wrangler` que apunta a ella. Las dos cosas contradicen el «quedó vacía y sin token» de arriba. No se tocó nada. Falta
saber de qué corrida son y decidir si se borran con `--borra`.

---

## Cuenta 3: la de `turno25.com` (la landing)

Es una cuenta aparte, la única con zona DNS. No es la de la mesa ni la de la plataforma. El código del sitio vive
en `sitios/turno25/` desde el 2026-12-21. Lo técnico está en `docs/CLOUDFLARE.md` §5.

### En el panel

1. **La zona `turno25.com`**, activa en el plan **Free Website**.
2. **Email Routing**: `soporte@` y `atencion@` se reenvían al Gmail del laboratorio. Se comprueba en el **Activity
   log** de Email Routing.
3. **Web Analytics** activa. No usa cookies, y el aviso de privacidad v1.2 lo declara.
4. **SSL/TLS**: el certificado lo emite Google Trust Services, vigente hasta el 2027-02-18.
5. **Workers & Pages → `turno25-web`**, con los dominios propios `turno25.com` y `www.turno25.com`. `workers.dev`, las
   URLs de vista previa y Observability están apagados. **No se crea en el panel**: lo crea `despliega.sh` (paso
   siguiente).

### En la terminal

`bash sitios/turno25/despliega.sh`. Su función `wr` corre wrangler con `HOME` apuntando a
`~/.config/turno25-web`, y así la sesión de esta cuenta no se mezcla con la de `~/.wrangler`. Si la sesión caduca, se
renueva con ese mismo `HOME`. El paso exacto no está escrito en ningún lado: se escribe la primera vez que se haga. El
guion despliega el último commit de su carpeta (se niega si esa carpeta tiene cambios sin commit o un «POR CONFIRMAR»)
y comprueba en vivo el 200, la CSP y las redirecciones 301.

### Qué no hay

- Ni D1, ni R2, ni Access, ni tokens de API. La sesión de wrangler no tiene permiso de D1.
- El **CRM del PRP-027** (`crm.turno25.com`, D1 + Access) iría aquí. Pide un token o una sesión nueva con D1, y Access
  con una política «Allow · Emails» con exactamente `atencion@` y One-time PIN. Nada de eso existe todavía.

### Pendiente

- Verificar el plan de Workers de la cuenta y que tenga 2FA.

---

## Cuenta 4: «t25-custodio» (el custodio de los tokens de WhatsApp)

Una cuenta solo para el custodio (P-02): quien pueda subir programas a una cuenta puede subir uno que lea sus secretos,
y así ningún permiso de las otras tres llega a él (Anexo A de `.claude/gobernanza/AISIA-borde-cloudflare.md`). El
Anexo A autoriza tenerlo aquí y probarlo con el número de prueba de Meta; el token de un cliente real pide sus cinco
condiciones.

### En el panel (lo hizo el laboratorio el 2026-12-29)

1. **Cuenta nueva** «t25-custodio», en **plan gratuito**, desde la lista de cuentas del mismo usuario, que ya tenía la
   autenticación en dos pasos (condición 1 del Anexo A).
2. **Workers & Pages → Account details → Subdomain**: cambiado antes del primer despliegue a uno neutro. El que
   Cloudflare propone sale del correo de la cuenta.
3. **Zero Trust sin configurar**, a propósito: el custodio se protege con sus credenciales, y Access delante cortaría
   las llamadas de la app.
4. **Un token de API**, en My Profile → API Tokens → Custom token:
   - permiso: **Account · Workers Scripts · Edit**, y ningún otro (alcanza para subir el Worker, su Durable Object y
     sus secretos, y para leer el subdominio);
   - alcance: **Include → t25-custodio**, solo esta cuenta;
   - **caduca a los 7 días** (el 2027-01-05); filtrado de IP, ninguno;
   - se guardó con `bash ~/guarda-token-custodio.sh` (un `read -rsp`) en `~/.config/t25-custodio/cloudflare/token`,
     modo 600, y **se revocó al terminar la prueba** (2026-12-30): la API lo da por inválido y la copia local se borró.

### En la terminal (lo hizo el agente)

- wrangler 4.143.1 con `HOME` en `~/.config/t25-custodio/wrangler`, como la función `wr` de la landing, y el token y
  el id de la cuenta por entorno. Desde `tools/ventas-whatsapp`, con el paquete construido:
  `wrangler deploy -c custodio/wrangler.toml` (pesa 29 KiB y no usa APIs de Node).
- Los secretos, con `wrangler secret bulk` desde una tubería, sin pasar por la pantalla:
  - las llaves y las credenciales las generó un guion; las llaves son **de prueba** y antes del primer token real se
    cambian por otras, respaldadas donde decida el laboratorio;
  - `META_APP_ID` y `META_APP_SECRET` son los de la app «Turno25 Agencia» (portafolio Turno25, el verificado). El
    secreto lo guardó el laboratorio con `bash ~/guarda-secreto-meta.sh` en `~/.config/t25-custodio/meta/`.
- Las credenciales de la app y de administración, y las llaves de prueba, quedaron en `~/.config/t25-custodio/`, modo 600.

### Comprobado en vivo el 2026-12-29

- El Durable Object `Custodia` quedó con almacenamiento SQLite; logpush, observabilidad y URL de vista previa, apagados.
- Sin secretos respondía 503 sin mostrar valores; con ellos, 401 sin credencial o con una inventada, 403 a la app
  pidiendo administración y 404 a una operación que no existe.
- El canje de un código falso llegó a Meta con los datos de la app, y Meta lo rechazó; el seudónimo y el registro de
  aperturas funcionan.

### La prueba con el número de prueba (2026-12-30)

Con el PR de la puerta fusionado (#518), por la puerta de prueba y en este orden:

1. **El agente** desplegó desde `main` con `--var CUSTODIO_PUERTA_PRUEBA:1`. El custodio respondió con la puerta
   abierta y sin compartimentos, y la credencial de la app no pudo sembrar (403).
2. **El laboratorio**, en la app → WhatsApp → API Setup: agregó su propio WhatsApp como destinatario de prueba, pasó
   los dos ids públicos y guardó el token temporal con `bash ~/guarda-token-prueba-meta.sh` (un `read -rsp`).
3. **El agente** preguntó a Meta, con una consulta de solo lectura, cuál id era el número y cuál la cuenta de
   WhatsApp. Sembró el token con `siembra_prueba` (credencial de administración) y **borró la copia local**.
4. **El envío**: la plantilla `hello_world`, con la credencial de la app y por el custodio, desde el número de prueba
   al WhatsApp del laboratorio. Meta lo aceptó y **el laboratorio confirmó que llegó**. La app nunca vio el token.
5. **El cierre**:
   - `retira_prueba` borró el token, y el envío siguiente se negó por no tener compartimento;
   - otro despliegue, sin la opción, cerró la puerta, y `siembra_prueba` responde «cerrada»;
   - el registro de aperturas quedó con seis entradas: dos seudónimos, la siembra, los dos envíos y el retiro.

El número del laboratorio no se escribe aquí.

Al terminar, el laboratorio revocó el token de API; la API de Cloudflare lo da por inválido, y su copia local se borró.
Para cambiar las llaves antes del primer cliente real se crea otro igual, con los mismos pasos.

---

## Lo que no está en el panel

- **El túnel del cerebro personal**: solo existe `infra/cerebro-personal/cloudflared/config.yml` de ejemplo. No se
  corrió `cloudflared tunnel login` ni `tunnel create`, no hay dominio, ni DNS, ni aplicación de Access para él.
  Encenderlo pide antes revisar el C3 (`docs/CEREBRO-PERSONAL.md`, «Qué cambia en la realidad»).
- **El modo `cloudflare` del Oráculo** (D1 por API REST con un token de cuenta): no tiene recursos ni token en ninguna
  cuenta, y no está autorizado.
- **La copia N0 del Reel en R2**: propuesta sin construir ni firmar.
- **La vitrina de Vercel**: no pasa por Cloudflare. Su túnel es Tailscale Funnel.
