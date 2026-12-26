# Cloudflare en el template: cómo está configurado

> Resumen al **2026-11-29**, armado desde el repo. **Al 2026-12-20** se sumó la tercera cuenta, la de `turno25.com`
> (§5), con lo que reportó la sesión que desplegó la landing. Este archivo no manda: cada sección dice cuál es su fuente.
> Aquí no hay secretos ni ids de cuenta. La única dirección real es la pública de la marca, `turno25.com`.

## De un vistazo

Cloudflare se usa de cinco maneras, cada una con su propio alcance y su propia firma. Todas viven en el repo; la landing
entró el 2026-12-21, con su historia, en `sitios/turno25`:

| Uso | Estado | Servicios de Cloudflare | Dónde vive |
|---|---|---|---|
| **Mesa del experto** (Soporte SAP) | Desplegada y probada de punta a punta el 2026-10-21. Es el único uso que se quedó en Cloudflare (si sigue arriba hoy, el repo no lo dice) | Workers, Containers, Durable Objects, R2, Access (Zero Trust) | `scripts/laboratorio-alojado/` · guía: `docs/MESA-DEL-EXPERTO.md` |
| **Borde de la plataforma t25** | Emulado en local con Miniflare. Se midió **una vez** en una cuenta real el 2026-11-28 y se borró todo | Worker, D1 por tenant, Durable Object por tenant, R2 (este, solo en emulación) | `tools/plataforma/borde/` y `tools/plataforma/src/laboratorio/` |
| **Puerta del cerebro personal** | Solo configuración de ejemplo, validada sin conexión: nunca se ha conectado a Cloudflare | Tunnel (`cloudflared`) + Access | `infra/cerebro-personal/cloudflared/` · guía: `docs/CEREBRO-PERSONAL.md` |
| **Modo `cloudflare` del Oráculo** | El código existe, pero **no está autorizado**: ninguna AISIA lo cubre | D1 (por API REST) + R2 | `tools/oraculo-empresarial/src/almacen/cloudflare-d1-r2.ts` |
| **Landing de Turno 25** (`turno25.com`) | **En vivo**, con datos reales: la agenda ya recibe citas. Verificada en vivo el 2026-12-20 | Worker de archivos estáticos con dominios propios, zona DNS, Email Routing, Web Analytics | `sitios/turno25/` (activo `TPL-landing-turno25`) · aquí, §5 |

Hay dos propuestas sin construir: la copia N0 cifrada del Reel en R2 (`.claude/goals/reel-pymes/propuesta-respaldo-r2.md`)
y el «Cloudflare propio del cliente» (BYOC) del Oráculo (`tools/oraculo-empresarial/PLAN-FUTURO-SAAS-Y-ENCRIPTACION.md`).

**La vitrina de Vercel no usa Cloudflare.** Su túnel recomendado es Tailscale Funnel, y `cloudflared` quedó como
alternativa descartada porque cambia de URL en cada arranque (`docs/goals/soporte-sap-vitrina.md`).

## Las cuentas

| Cuenta | Para qué | Plan | Notas |
|---|---|---|---|
| «Default account» | La mesa del experto | **Workers Paid** (US$5/mes), R2 activado (nivel gratuito), Zero Trust **Free** | Es el único pago. El guion del borde se niega a crear recursos aquí |
| «t25-plataforma» | Medir el borde de la plataforma | Gratuito | R2 sin activar (pide tarjeta). Token de 7 días, ya revocado y sin copia en la máquina. La cuenta quedó vacía el 2026-11-28. **Observado el 2026-12-20, sin revisar**: hay tres D1 `t25-medida-*` y una sesión OAuth de wrangler en `~/.wrangler` con esta cuenta. Ni se tocaron ni se sabe todavía de qué corrida son |
| La de `turno25.com` | La landing pública de Turno 25 y el correo de la marca | **Free Website** (la zona). El plan de Workers no está verificado | Es la única con zona DNS. Tiene su propia sesión de wrangler, aislada de las otras dos. Detalle en §5 |

---

## 1. La mesa del experto (Soporte SAP)

Fuentes: `docs/MESA-DEL-EXPERTO.md` (el paso a paso completo), `scripts/laboratorio-alojado/`, revisión 11 de
`.claude/gobernanza/AISIA-soporte-sap.md` y el C3 en `.claude/PRPs/PRP-008-soporte-sap.md`.

### Arquitectura

```
navegador del experto
   │  Cloudflare Access: correo + PIN de un solo uso, solo los correos de la política
   │  manda Cf-Access-Jwt-Assertion (JWT RS256 del equipo)
   ▼
Worker «soporte-sap-laboratorio»  (entrada.mjs + puerta.ts)
   │  verifica OTRA VEZ el JWT (firma, emisor, audiencia, vigencia) y el rol
   │  solo deja pasar las rutas de la mesa; quita cookies y credenciales de Access
   │  rechaza multipart (no se suben archivos) y cuerpos de más de 64 KB
   ▼
Contenedor (Dockerfile, región ENAM, instancia «basic», máximo 1)
   │  vuelve a verificar el JWT: si la puerta fallara, él tampoco abre
   │  laboratorio sintético en memoria + OCR con Tesseract
   ▼
R2 «mesa-del-experto» (jurisdicción us): casos, pasos y retroalimentación filtrados, 180 días
```

Lo que se sube es el **laboratorio sintético**, no el producto. La imagen se construye con `LABORATORIO_ALOJADO=1`, y
con eso solo sirve la mesa: cualquier otra página redirige a ella y cualquier otra API da 404
(`reglasDelAlojado` en `next.config.ts`).

### `wrangler.jsonc` (lo importante)

- `name: soporte-sap-laboratorio`, `workers_dev: true`, `preview_urls: false`.
- Un contenedor `Laboratorio` con `instance_type: basic`, `max_instances: 1` y `constraints.regions: ["ENAM"]`.
  Containers no tiene jurisdicción «us», así que la región puede incluir Canadá, y queda declarado.
- Un Durable Object `LABORATORIO` (clase SQLite, migración `v1`) que apunta al contenedor.
- `vars` (no secretas): `ACCESS_EQUIPO` (la rellena el guion), `MESA_ALMACEN=s3`, `MESA_S3_BUCKET=mesa-del-experto`,
  `MESA_S3_REGION=auto` y `MESA_RETENCION_DIAS=180`.
- `observability.enabled: false`: el texto del experto no llega a los logs de Cloudflare.
- El contenedor se duerme a los 30 minutos sin uso (`sleepAfter = '30m'` en `entrada.mjs`) y solo recibe las
  variables de la lista `PASAN`.

### Secretos del Worker

Todos se ponen con `npx wrangler@4.143.1 secret put <NOMBRE>`, que no muestra el valor. Ninguno vive en el repo.

| Secreto | Qué es |
|---|---|
| `ACCESS_AUD` | El AUD de la aplicación de Access del Worker |
| `MESA_LABORATORIO` | El correo del laboratorio, el mismo con el que entra a Access |
| `MESA_EXPERTOS` | Los correos de los expertos invitados, separados por comas |
| `MESA_TOKENS` | Los Client ID de los dos tokens de servicio, con su rol (`<id>=experto,<id>=laboratorio`) |
| `MESA_S3_ENDPOINT`, `MESA_S3_LLAVE`, `MESA_S3_SECRETO` | El token de R2: **Object Read & Write**, solo para `mesa-del-experto`. El endpoint lleva `.us.` |

Fuera del repo, en `~/.soporte-sap-mesa.env` (modo 600): `ACCESS_EQUIPO` y los ID y secretos de los tokens de
servicio, guardados con `read -rsp`.

### Access (Zero Trust)

- **Equipo** con nombre propio (Settings → Team domain), plan Free.
- La aplicación protege el Worker con **Scope: All traffic**. El valor por defecto, «Previews only», deja sin puerta
  la dirección del experto.
- **Políticas**:
  - «Cloudflare account»: solo la cuenta del laboratorio. **Nunca «Email domain»**, porque con Gmail deja pasar a
    cualquier cuenta de Gmail.
  - `mesa-pruebas` (**Service Auth**): los tokens de servicio `experto-de-prueba` y `laboratorio-de-prueba`, que usa el
    recorrido automático. **Nunca «Any Access Service Token».**
  - `mesa-personas` (**Allow**, Emails): el correo del experto y el del laboratorio. **Nunca «Emails ending in».**
- **Sesión de 24 horas.** El proveedor de identidad es **One-time PIN**, así que el experto no tiene contraseña.

### Cómo se despliega

Solo por `bash scripts/laboratorio-alojado/despliega.sh`, en una terminal aparte (no con `!`). El guion:

1. Exige que todo esté en un commit: sube un commit, no un árbol sucio.
2. Corre el **candado estático** (`candado.mjs estatico`): base pineada por digest, sin `.env*`, un solo contenedor,
   región fijada, sin SSH, sin secretos en `vars` y sin URLs de vista previa.
3. Construye la imagen **aquí**, con la etiqueta del commit (nunca `latest`), y el candado la revisa por dentro.
4. La sube al registro de Cloudflare (`wrangler containers push`) y al salir hace `docker logout`, porque la
   credencial queda sin cifrar en `~/.docker/config.json`.
5. Genera una config desplegada que apunta a esa imagen, la revisa y la borra al salir.
6. Despliega y comprueba que **sin sesión de Access la mesa no abre** (`candado.mjs access <url>`). Si abre, termina en
   rojo.

Lleva `WRANGLER_SEND_METRICS=false`, para que wrangler no mande telemetría. Tras un `secret put` hay que
**redesplegar**: un contenedor encendido no ve los secretos nuevos.

### Coste (medido el 2026-10-20)

| Pieza | Plan | Cuánto |
|---|---|---|
| Containers + Workers | Workers Paid | US$5 al mes con lo incluido. Unas 30 h despierta al mes caben en lo incluido |
| La instancia | `basic` (1/4 de vCPU, 1 GiB, 4 GB) | Pico de 130 MiB. Un caso con OCR tarda 2,5–3,1 s |
| R2 | Gratuito | La mesa guarda kilobytes |
| Access | Zero Trust Free | Gratis para menos de 50 personas |

### Apagar

Sin sesiones, el contenedor se duerme solo y no cobra memoria. Para cerrar del todo, se desactiva Access o se borra el
Worker (`npx wrangler@4.143.1 --cwd scripts/laboratorio-alojado delete`). R2 se queda hasta que se borre el bucket.

### Brechas declaradas

- **Cloudflare ve el tráfico**, porque termina el TLS.
- **El contenedor tiene salida a internet.** Cerrarla pide interceptar el TLS con la CA de Cloudflare, y no se dio por
  buena sin probarla. Queda como brecha en el C3.
- **Un `wrangler deploy` a mano se salta el candado.**
- La región ENAM puede incluir Canadá.

---

## 2. El borde de la plataforma t25

Fuentes: `.claude/gobernanza/AISIA-borde-cloudflare.md` (firmada el 2026-11-28, con el C3 en su §2 bis), la fase 14 de
`.claude/PRPs/PRP-020-plataforma-t25.md` y `tools/plataforma/evidencia/borde-cuenta-real.md`.

### El diseño (`tools/plataforma/borde/worker.mjs`)

- **El tenant sale del token**, nunca del cuerpo ni de la URL: un JWT ES256 del IdP (que hoy es sintético), verificado
  con WebCrypto contra el JWKS, con emisor, audiencia y vigencia.
- **Una D1 por tenant**, leída **por binding** (`DB_T_GOLFO`, `DB_T_CENTRO`…) y nunca por la API REST de administración.
  Cada D1 lleva el Oráculo del tenant: documentos, reglas e índice FTS5 sin acentos.
- **Un Durable Object por tenant** (`Coordinador`), nombrado por el tenant del token. Lleva la cuota.
- **R2 `ARTEFACTOS`** con el prefijo del tenant.
- Es un **adaptador**: el núcleo de la plataforma no importa nada de Cloudflare.

### En local (emulado)

`tools/plataforma/src/borde/index.ts` levanta el Worker en **Miniflare**, el que trae wrangler 4.143.1 (pineado en
`tools/plataforma/borde/package.json`), con la **telemetría apagada**, que en Miniflare viene encendida por defecto. No
hay cuenta ni token: nada sale de la máquina.

### En la cuenta real (`cli-borde-real`)

- El token se guarda en `~/.config/t25-plataforma/cloudflare/token` (modo 600, fuera del repo) y **no se imprime
  nunca**: todo lo que sale pasa por `enmascara`.
- El guion **se niega** si el token alcanza más de una cuenta o si la cuenta tiene recursos sin el prefijo
  `t25-medida-`. Así no puede tocar la cuenta de la mesa.
- Crea las tres D1 con `--jurisdiction us`, sube el Worker con `observability` y `logpush` apagados, mide y **borra
  todo** al terminar, aunque falle a medias. `--borra` solo limpia. Únicamente borra lo que anotó antes de crearlo
  (`creados.json`).
- **Lo que se midió el 2026-11-28**, con el Worker atendido en DFW y la D1 servida en WNAM:
  - `preguntar`: p50 de 158–172 ms. Casi todo es red, porque el SQL en D1 tarda 0,6–1,9 ms y lee 11 filas.
  - Aislamiento: ninguna fuga entre bases (0 · 0), un token alterado da 401 y cada tenant tiene su propio Durable
    Object.
  - CPU: p99 de 3,5 ms, cuando el plan gratuito corta a 10 ms.

### Qué autoriza la firma, y qué no

- **Autoriza**: Cloudflare como borde **solo con tenants sintéticos**, en una cuenta del laboratorio sin recursos
  ajenos, por binding, con la telemetría apagada y con el token revocado al terminar cada medición.
- **No autoriza**: datos reales (de un cliente o del laboratorio), R2 ni un plan de pago sin medirlos antes, ni darle
  un token de cuenta a un cliente, a un CLI o a un MCP.
- **Residencia**: lo que no puede salir de México va en el modo «en su red». Cloudflare no ofrece jurisdicción México.
- **Para un cliente**, la AISIA se revisa antes de cargar nada (TAR-27). Hace falta, como mínimo: contrato con la
  jurisdicción `us` y los 30 días de Time Travel de D1, aviso de privacidad, revisión legal de la LFPDPPP, un IdP real,
  R2 y el coste medidos, y un límite de gasto.
- **Sin validar**: RF-49 en la cuenta real (las mismas respuestas en D1 y en SQLite), R2, el coste en dinero y los
  límites de un plan de pago.

Lo que mordió en la cuenta real, y ya está resuelto en el código: `wrangler delete` borra el script y luego falla al
listar los KV (el token no tiene ese permiso), un Worker borrado aparece en la analítica como `__unknown__`, y la
analítica de Workers muestrea (contó 405 de 410).

---

## 3. La puerta del cerebro personal (Arbrain)

Fuente: `docs/CEREBRO-PERSONAL.md`, sección «Superficies». **Es solo configuración: no se ha corrido `tunnel login` ni
`tunnel create`, y no hay credenciales.**

`infra/cerebro-personal/cloudflared/config.yml` describe un **túnel nombrado** de ejemplo (`cerebro-vps-ejemplo`):

- una sola regla: `cerebro.example.com` → `http://127.0.0.1:4310` (la web de Arbrain del VPS), con
  `originRequest.access.required: true`, `teamName` y `audTag`;
- la última regla es `http_status:404`: lo que no casa con nada no llega a ningún lado;
- sin `warp-routing`: el túnel no abre la red privada.

`cloudflared tunnel ingress validate` no comprueba que cada regla exija Access, así que `valida-access.mjs` lo hace por
su cuenta y se pone en rojo si una regla no lo exige. La prueba (`prueba.mjs`, punto f) corre `cloudflared` 2026.10.0,
pineado por digest, sin red.

**Para encenderla de verdad falta**: dominio, `cloudflared tunnel create`, DNS, la aplicación de Access con su política
(correo y PIN), el `audTag` real y, antes que todo eso, una revisión del C3. La versión firmada el 2026-10-26 solo cubre
los contenedores.

---

## 4. El modo `cloudflare` del Oráculo

`cloudflare-d1-r2.ts` sincroniza la SQLite local del Oráculo con una D1 por la **API REST**, con un token de cuenta.
Usa estas variables: `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_D1_DATABASE_ID` y, opcional,
`CLOUDFLARE_R2_BUCKET`. La herramienta MCP es `oraculo_sincronizar_cloudflare`.

**No está autorizado.** La AISIA del Oráculo excluye el modo `cloudflare`, y la del borde lo repite. Con datos reales
subiría nómina, contratos y RFC de terceros, y un token de cuenta en multitenant equivale a `service_role` (C7). Hasta
tener su C4 y su AISIA, solo se usa con datos sintéticos.

---

## 5. La landing de Turno 25 (`turno25.com`)

Fuentes: el informe de la sesión que la desplegó (2026-12-20) y los archivos del sitio en `sitios/turno25/`:
`wrangler.jsonc`, `worker.js` y `despliega.sh`. Hasta el 2026-12-21 vivía fuera del repo, en `~/sitios/turno25`, con git
propio y sin remoto; entró con su historia (subtree). En el inventario es `TPL-landing-turno25`. El contenido salió de
un zip externo entregado el 2026-12-19: **no** salió del editor de landings (`tools/landing-nicho`) ni lo juzgó su
Supervisor.

### Lo que hay

- **Worker `turno25-web`**, solo de archivos estáticos (`./public`), con `run_worker_first`. Cuatro páginas: inicio,
  `/cotizador/` (el nicho CPQ Cotizador, en vivo desde el 2026-12-21), `/privacidad/` (aviso integral v1.2) y
  `/terminos/` (v1.1). Inicio y `/cotizador/` salen de `plantilla/` + `mensajes/` con `genera.mjs`. Sin servidor de
  aplicación, sin base de datos y sin secretos.
- **Dominios propios** `turno25.com` y `www.turno25.com` (`custom_domain: true`). El propio Worker redirige con 301
  `http://` y `www` a `https://turno25.com`, solo en esos dos dominios, para que `wrangler dev` siga funcionando.
- `workers_dev: false`, `preview_urls: false` y `observability` apagado.
- **Cabeceras**: CSP estricta (`script-src 'self'` más el script de Web Analytics), HSTS, `nosniff`,
  `X-Frame-Options: DENY`, COOP y `Permissions-Policy`. Los archivos internos dan 404. Certificado de Google Trust
  Services, vigente hasta el 2027-02-18.
- **Web Analytics** de Cloudflare, sin cookies. El aviso v1.2 lo declara.
- **Email Routing**: `soporte@` y `atencion@` se reenvían al Gmail del laboratorio. Verificado en el Activity log.
- **La agenda** es una página de citas de Google Calendar de la cuenta dedicada `atencion@turno25.com`: Cloudflare no
  la aloja, el sitio solo enlaza a ella. Turnito, el asistente guiado del sitio, no usa IA ni guarda nada.

### Cómo se despliega

Solo con `bash sitios/turno25/despliega.sh`. El guion:

1. Usa una **sesión de wrangler aislada** en `~/.config/turno25-web` (OAuth, archivo en modo 600). La de `~/.wrangler`,
   que apunta a la cuenta de la plataforma, no se toca. **La caché de la cuenta también va aparte**
   (`WRANGLER_CACHE_DIR`, en `~/.config/turno25-web/cache`): sin ella, wrangler busca la cuenta en el `node_modules` más
   cercano, que dentro del monorepo es el de la raíz y guarda la de la plataforma. El 2026-12-21, el primer intento
   apuntó a esa cuenta y lo frenó un error de autenticación, sin subir nada.
2. Se niega a desplegar si queda algún «POR CONFIRMAR» en `public/` o si hay cambios sin commit **en `sitios/turno25`**
   (el resto del monorepo puede tener trabajo de otras sesiones).
3. Despliega con `wrangler@4.143.1` pineado y `WRANGLER_SEND_METRICS=false`, etiquetado con el último commit que
   tocó la carpeta.
4. Comprueba en vivo, resolviendo por DNS público (DoH), que la portada da 200 con CSP, que las tres variantes
   redirigen con 301 y que cada ruta publicada por `genera.mjs` da 200.

`./despliega.sh --dry-run` compila y revisa sin subir nada. La sesión OAuth tiene permisos de lectura de cuenta,
usuario y zona, y además workers, workers_scripts, workers_routes y ssl_certs. **No tiene D1.**

### Gobernanza

- **El aviso de privacidad v1.2 ya lo revisó un abogado**, según informó el laboratorio el 2026-12-20. Era la
  condición de la AISIA del 2026-11-10 (`docs/goals/landing-nicho-aisia.md`) antes del primer contacto real. El repo
  no guarda la fecha de la revisión ni el número de versión que se revisó.
- El despliegue no abrió ningún CDC ni entrada en la bitácora.
- El CRM que propone el PRP-027 (`crm.turno25.com`) iría en esta misma cuenta, con D1 y Access. Eso pide un token o una
  sesión nueva con D1, y otra versión del aviso que nombre ese almacén (gate A del PRP).

---

## Reglas que se repiten en todos

- **wrangler pineado a 4.143.1**, en `scripts/laboratorio-alojado/package.json`, en `tools/plataforma/borde/` y en el
  `despliega.sh` de la landing, y siempre invocado como `npx wrangler@4.143.1`. Subir de versión es motivo de revisión de la AISIA del borde.
- **Telemetría apagada**: `WRANGLER_SEND_METRICS=false`, `observability` apagado en los Workers y `telemetry` apagado
  en Miniflare.
- **Jurisdicción `us`** para R2, D1 y Durable Objects. Containers solo admite región, así que va en ENAM.
- **Secretos**: nunca en el repo ni en `vars`. Se ponen con `wrangler secret put` o con `read -rsp` y se guardan en
  archivos 600 fuera del repo. Lo que sale a pantalla se enmascara. El `.gitignore` excluye `.wrangler`, `.dev.vars*` y
  `scripts/laboratorio-alojado/node_modules`.
- **Access en todo lo que se expone.** Se verifica en el borde y otra vez detrás, y el despliegue falla si sin sesión
  abre algo.
- **Lo que se crea, se borra**: el borde anota cada recurso con prefijo y lo limpia, y el contenedor de la mesa se duerme solo.
- **Gobernanza**: la revisión 11 de la AISIA de Soporte SAP (la mesa) y la AISIA del borde (la plataforma), cada una con
  su C3. Cualquier dato no sintético, un plan de pago, otra jurisdicción, R2 en la plataforma o un token en manos de
  terceros exige otra revisión.

## Lo que sigue abierto

- **Mesa**: cerrar la salida a internet del contenedor (la brecha del C3).
- **Borde**: RF-49 en la cuenta real, R2, el coste en dinero y el plan de pago. Para un cliente, otra revisión de la
  AISIA y un IdP real.
- **Cerebro personal**: el túnel real, con su C3 revisado.
- **Oráculo**: el modo `cloudflare` sigue sin AISIA ni C4.
- **Reel**: la copia N0 cifrada en R2 está propuesta, pero no construida ni firmada. Va con la fase 16.
- **Landing**: falta verificar el plan de Workers de su cuenta y el 2FA. El respaldo del código ya lo da el repo.
- **Cuenta de la plataforma**: explicar las tres D1 `t25-medida-*` que siguen ahí y la sesión de wrangler en
  `~/.wrangler`, y decidir si se borran.
