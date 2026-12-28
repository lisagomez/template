# PRP-028: El grafo y las verticales de Hermes en producción: un VPS con Docker, Cloudflare como puerta y el respaldo en R2 con la restauración probada

> **Estado**: APROBADO por el laboratorio el 2026-12-27, con las recomendaciones de D-2 (por la puerta, de
> entrada, solo SSH) y D-6 (un `pg_dump` por vertical con su rol, medido en la fase 1; si no restaura la bitácora
> entera, un rol `grafo_respaldo` con su CDC). Las demás decisiones siguen abiertas y se piden antes de su fase.
> **Fecha**: 2026-12-27
> **Proyecto**: la parte de agentes del monorepo: el servicio `grafo/` (`TPL-grafo`) y las verticales `negocio` y
> `clientes` de Hermes (`hermes/` y el perfil `hermes` del `docker-compose.yml`). Las piezas nuevas van en
> `infra/agentes/`. No toca la app Next.js ni su despliegue (`app` + `caddy`).
> **Spec**: no hay. El QUÉ lo fijó el laboratorio el 2026-12-27 y se acuerda aquí. Lo que se despliega es el servicio
> de la spec 004 que sirvió el goal `grafo-servicio` (`docs/goals/grafo-servicio.md`), y este PRP no cambia su
> conducta.
> **CDC aplicable** (C1): **sí**, en tres puntos. Ninguno toca el modelo, un skill o un prompt, y el pin de Hermes
> (v1.0.8) no se mueve:
> 1. las altas en `.claude/gates.json`: la suite de `infra/agentes/` y el validador de la puerta;
> 2. los cambios a la definición de las verticales en el compose, que cambian su entorno de ejecución: un `.env` por
>    vertical y, si D-2 lo pide, el tablero publicado en loopback;
> 3. si D-6 elige un rol de respaldo, el cambio a la instalación del grafo, que exige volver a instalar.
>
> Cada uno va con diff, regresión, firma y su entrada en `BITACORA-CDC.md`. La entrada se redacta como propuesta fuera
> del registro y se pega al firmarse.
> **Revisiones que dispara**: la AISIA del grafo pasa a la revisión 2, porque la bitácora sale cifrada del perímetro
> (a R2) y vive en el disco de un proveedor. Hace falta además un C3 nuevo para la puerta y el respaldo.
> **Decisiones del laboratorio ya tomadas** (son la entrada; la aprobación del PRP sigue pendiente):
> - **2026-12-27**: Cloudflare como puerta (Tunnel + Access), un VPS con Docker de proveedor por decidir, y el respaldo
>   de Postgres y de los HOME de Hermes en R2 con la restauración probada (GATE 3).
> - **2026-12-26**: Hermes y el grafo no se alojan en Cloudflare, porque Containers no guarda el disco, se duerme y no
>   tiene redes entre contenedores. Solo quedan negocio y clientes. Telegram sale. Los crons no corren hasta conectar
>   Ágora, y negocio pierde la terminal.
> - **2026-12-21** (AISIA del grafo, revisión 1): cada vertical alcanza solo su puente.
> - **2026-12-17**: las verticales y el grafo corren desde este repo, con Postgres propio. La llave maestra de Postgres
>   solo aparece en la instalación.

---

## Objetivo

El grafo y las dos verticales de Hermes corren en un VPS con el `docker-compose.yml` de este repo y **sin ningún puerto
de entrada abierto**. Lo que el laboratorio tenga que alcanzar desde fuera pasa por un túnel de Cloudflare, con Access
delante de cada ruta. Cada día, la bitácora del grafo y los HOME de las dos verticales salen **cifrados** a R2, con una
llave que no vive en el VPS ni en Cloudflare. Una restauración desde R2, probada y cronometrada (GATE 3), deja
declarados por primera vez el RPO y el RTO.

## Por Qué

| Problema | Solución |
|---|---|
| Las verticales y el grafo solo corren en la máquina del laboratorio. El servidor de Hetzner donde vivían no respondía el 2026-12-26, y nadie sabe si sus HOME tenían respaldo | Un VPS con Docker, provisionado con los runbooks que ya existen, y un inventario de respaldo que deja de ser papel |
| La bitácora del grafo es de solo añadir y no se regenera. Su respaldo está declarado (`pg_dump` diario) y nadie lo ha construido, así que RPO y RTO siguen «desconocidos» | Un job de respaldo y una restauración con aserciones, probada con control negativo |
| La AISIA del grafo exige la restauración probada antes de la primera pregunta real | Este PRP la cierra. Las otras dos condiciones (qué guarda `enmascara` y el plazo de retención) siguen abiertas y quedan fuera de alcance |
| Operar un VPS obligaba a abrir el 22 o a montar túneles SSH a mano para el tablero | Un túnel saliente con Access (correo y PIN) delante de cada ruta, y 404 para todo lo demás |
| Conectar Ágora necesita saber dónde viven las verticales | El servidor queda listo; conectar Ágora sigue siendo su propio CDC |

**Valor de negocio**: los agentes dejan de depender de que la máquina del laboratorio esté encendida. La memoria que no
se puede reconstruir (la bitácora y los HOME) gana una copia fuera de sitio que se ha demostrado restaurable, y cae uno
de los tres bloqueos de la primera pregunta real al grafo. Coste recurrente esperado: el VPS (D-1) más R2, que en su
nivel gratuito cubre 10 GB al mes. Hoy la bitácora pesa kilobytes; lo que pesan los HOME está por medir.

## Qué

### Criterios de Éxito

- [ ] **Sin puertos de entrada.** Un escaneo desde fuera del VPS (TCP 1-65535) no encuentra ninguno abierto, y el
      firewall de red del proveedor no admite nada de entrada. La única excepción posible es el 22, mientras se prueba
      el SSH por Access, y solo si D-2 la admite. Aun así se cierra antes de dar por buena la fase 5.
- [ ] **Access delante de todo lo que sirve la puerta.** Sin sesión, cada hostname termina en el inicio de sesión de
      Access (`accessPuesto` de `scripts/laboratorio-alojado/candado.mjs`). Cualquier otro nombre o ruta da 404 sin
      tocar el VPS, y el despliegue termina en rojo si alguna de las dos cosas falla.
- [ ] **La configuración del túnel pasa el validador**: Access obligatorio en cada regla, solo `127.0.0.1`, 404 al
      final y sin `warp-routing`. Un sabotaje de cada una de esas reglas lo pone en rojo.
- [ ] **Las redes del grafo no cambian con la mudanza.** En el VPS se repite la medición de
      `docs/goals/grafo-servicio-evidencia/f19-ruta-solo-puente.log`: cada vertical resuelve solo su puente, desde
      `interna` no se resuelve el grafo, los servicios del grafo publican 0 puertos y `cloudflared` no está en ninguna
      red del grafo.
- [ ] **El grafo responde en producción.** `/health` da la identidad del pin, y la corrida
      `grafo/scripts/corrida-modelo-real.sh --ensayo` pasa en el VPS para cada vertical. La corrida con modelo real la
      decide y la paga el laboratorio.
- [ ] **Respaldo diario cifrado.** En R2 hay un objeto por día con la bitácora de cada vertical, los dos HOME y un
      manifiesto: filas y última evaluación por vertical, huella de cada archivo, identidad del conocimiento y commit
      desplegado. El nombre del objeto solo lleva la fecha. Con otra llave no se descifra (probado).
- [ ] **El job falla si la bitácora encoge.** Es de solo añadir: si una vertical tiene menos filas que en el manifiesto
      anterior, el respaldo sale en rojo y no sube nada. Así se caza un volumen cambiado por debajo, que de otro modo
      se respaldaría vacío y en verde.
- [ ] **El VPS no puede borrar su respaldo.** Con el token del VPS, borrar o sobrescribir un objeto dentro del bloqueo
      falla. Es el GATE 1 de `docs/FASE0-INFRAESTRUCTURA.md` §9.7, llevado a R2.
- [ ] **GATE 3 cerrado.** Una restauración desde R2 en el entorno de D-7, cronometrada, pasa tres aserciones:
      1. las filas de cada vertical son las del manifiesto, con sus huellas;
      2. una evaluación de cada bitácora restaurada se reproduce (`POST /evaluaciones/{id}/reproduccion`) con el mismo
         veredicto, sobre el conocimiento regenerado del pin;
      3. los HOME restaurados traen `SOUL.md`, `AGENTS.md`, `MEMORY.md` y `config.yaml`, y los tres primeros son los
         del commit desplegado.

      Con un archivo corrupto, con la llave equivocada o con una fila de menos, sale en rojo.
- [ ] **RPO y RTO medidos y declarados**, con la fecha del ensayo, en `BUSINESS_LOGIC.md` §4, en FASE0 §9.1 y en la
      AISIA del grafo. Ni un número antes del ensayo.
- [ ] **Un vigilante sin LLM y fuera del VPS** avisa por el canal de D-8 si el respaldo más nuevo de R2 tiene más de
      30 horas. Se prueba con una marca vieja, y avisa.
- [ ] **Ninguna pregunta real** entra al grafo ni a las verticales hasta la revisión de la AISIA que lo autorice.
      Producción corre con datos sintéticos.
- [ ] `npm run validate` en verde, con los gates nuevos dados de alta y su CDC firmado.

### Comportamiento Esperado

1. **Nada escucha hacia fuera.** El VPS no tiene puertos de entrada. `cloudflared` abre conexiones salientes hacia
   Cloudflare, y esa es la única vía de entrada.
2. **El laboratorio entra por Access.** Abre el hostname de operación, Access le pide correo y PIN, y solo entonces el
   túnel lo lleva a `127.0.0.1` del VPS. Para SSH, `cloudflared access ssh` hace de `ProxyCommand` y el servidor sigue
   exigiendo su llave SSH: son dos puertas, no una. Cualquier otro nombre del túnel da 404.
3. **Los agentes corren como en la máquina del laboratorio.** El compose levanta por nombre los servicios de los perfiles
   `grafo` y `hermes`. Cada vertical ve solo su puente y sale a internet solo por `web`, hacia su proveedor de modelo.
   Sin Ágora no tienen canal ni crons, y el operador las corre desde `cli`.
4. **Respaldo cada madrugada.** A las 04:17, hora del VPS, un job de host corre como root y sin LLM:
   - saca un `pg_dump` consistente de la bitácora y una copia en frío de cada HOME;
   - escribe el manifiesto y comprueba que ninguna bitácora encogió;
   - empaqueta, comprime y cifra con la llave **pública** del laboratorio;
   - deja la copia siete días en el disco del VPS (N0) y sube la misma a R2 (`rclone` por S3, sin código de
     proveedor);
   - marca el éxito.
5. **El vigilante, fuera del VPS**, mira cada mañana la fecha del objeto más nuevo en R2. Si pasa de 30 horas, avisa.
6. **El ensayo de restauración**, trimestral, sigue estos pasos:
   - el laboratorio baja la copia con un token de solo lectura y la descifra con su llave privada;
   - instala un grafo limpio, restaura la bitácora, regenera el conocimiento desde el pin y levanta el servicio;
   - corre las tres aserciones y anota el tiempo.

   Ese tiempo es el RTO, y la edad de la copia restaurada es el RPO.

### Fuera de alcance

- **Ágora.** Conectar las verticales, encender sus crons o darles cualquier canal: su propio CDC, con C3 y C4.
- **Superficies del grafo.** Publicar `grafo-gate` o exponer un puente o el A2A fuera de su red. La AISIA del grafo no
  lo autoriza, y este PRP no lo pide.
- **La primera pregunta real**: qué guarda `enmascara` y el plazo de retención de la bitácora (AISIA del grafo §4).
- **Otros CDC de Hermes**: el extractor en clientes, el trío y adoptar `v1.1.x`.
- **La app Next.js** y su despliegue (`app` + `caddy`). Este VPS es el servidor de agentes de FASE0 §0, separado de la
  app.
- **Automatizar la creación** del VPS, del bucket, del túnel o de las políticas de Access. Cuestan dinero o abren
  superficie, y los hace una persona en la consola (`docs/DEPLOY-HETZNER.md` §1).

---

## Contexto

### Referencias

- `grafo/GRAFO.md`: cómo se levanta el grafo («Levantarlo»), sus redes («Cómo llamarlo») y la tabla de
  infraestructura, que dice «en el servidor de producción: no medido».
- `.claude/gobernanza/AISIA-grafo.md`: revisión 1, su C3 en §2 bis, y lo que pide antes de la primera pregunta real.
- `docs/FASE0-INFRAESTRUCTURA.md`:
  - §0: servidor aparte para los agentes;
  - §1: el gotcha de Docker y UFW;
  - §9.1: el inventario;
  - §9.5: el job;
  - §9.7: GATE 1 y GATE 3;
  - §9.8: el vigilante;
  - §9.9: lo que no va a un respaldo en línea.
- `docs/DEPLOY-HETZNER.md`: hardening, swap y Docker en cualquier VPS. «El perfil del producto»: `RESPALDO_S3_*` y
  `rclone` sin remoto con nombre.
- `scripts/despliegue/perfil.mjs`: ya comprueba https, los días de bloqueo y el tope de bloqueo frente a la retención
  prometida.
- `docs/CLOUDFLARE.md`: cuentas, reglas de Access que ya mordieron, jurisdicción `us` y `wrangler@4.143.1`. Y
  `docs/CLOUDFLARE-PANEL.md`.
- `infra/cerebro-personal/cloudflared/`: `config.yml` (túnel nombrado de ejemplo) y `valida-access.mjs`, el validador
  sin conexión que exige Access en cada regla. Lo prueba `infra/cerebro-personal/prueba.mjs` (f), con `cloudflared`
  2026.10.0 fijado por digest.
- `scripts/laboratorio-alojado/candado.mjs`: `accessPuesto`, que comprueba en vivo que sin sesión no se abre nada.
- `.claude/goals/reel-pymes/propuesta-respaldo-r2.md`: el precedente firmado el 2026-11-21 (copia cifrada con `age`,
  llave privada en custodia del laboratorio, nombres que solo dicen la fecha, R2 `us`). Dice además que **R2 no tiene un
  permiso de «escribir sin borrar»**.
- `docker-compose.yml`: los perfiles `grafo` y `hermes`, las redes `internal: true` y el volumen `grafo_pg`.
- `hermes/verticales/ORIGEN.md` y los fragmentos `hermes/config.*.yaml`: lo que lleva cada HOME.
- `docs/goals/hermes-v1-propuestas/inventario-herramientas.md`: las decisiones del 2026-12-26.
- `.hermes-baseline.json`: la v1.0.8 fijada por digest. El tablero es un servicio s6 (`HERMES_DASHBOARD=1`, puerto
  9119) y, fuera de loopback, exige usuario y contraseña u OAuth.
- `BUSINESS_LOGIC.md` (raíz) §4: el inventario de respaldo. Tiene la bitácora y **no tiene los HOME de Hermes**.

### CLI primero (orden de `AGENTS.md`)

- **VPS**: los CLI impresos `hcloud` y `digitalocean` se retiraron el 2026-11-20. Crear el servidor es un cobro y no se
  automatiza.
- **Túnel**: `cloudflared` fijado por digest (la versión del precedente, 2026.10.0, o la que fije la fase 2 con su
  motivo). Access y el bucket los configura una persona en el panel.
- **R2**: `rclone` por protocolo S3 con las variables `RESPALDO_S3_*`, que `configura:deploy` ya mide; `age` para
  cifrar. Son los binarios que FASE0 §9.4 ya instala en el host. **Ninguna dependencia npm nueva.**
- **Vigilante**: `wrangler@4.143.1` solo si D-8 elige un Worker.
- **Ningún modelo** en ninguna pieza de este PRP, así que no lleva clase de routing (C8).

### Decisiones de arquitectura (propuestas)

| # | Decisión | Por qué |
|---|---|---|
| A1 | `cloudflared` corre **en el host** (contenedor con `network_mode: host`, fijado por digest y con `--no-autoupdate`) y sus reglas solo apuntan a `127.0.0.1` | Ninguna red interna del grafo gana un miembro (unir un contenedor a una de ellas es una decisión con su C3) y el validador sirve tal cual. Se reusa desde su sitio o se mueve a uno compartido; no se copia |
| A2 | De entrada, la puerta solo sirve el **SSH del operador** (D-2) | El tablero de v1.0.8 no se ha medido. Si deja editar la config o las instrucciones, es una puerta lateral al C1 y no se publica sin antes cerrarla |
| A3 | El respaldo es un **job de host** como root, sin LLM, que sube **un archivo cifrado por día**. Sin borg | Borg necesita un servidor SSH al otro lado y su `prune` choca con el bloqueo (FASE0 §9.2). A este tamaño, un archivo diario completo es lo simple. El precedente es el reel |
| A4 | La inmutabilidad sale del **bloqueo del bucket**, no de los permisos, y va con un ciclo de vida que borra después | R2 no tiene «escribir sin borrar». Con un bloqueo corto, un retiro de datos llega a las copias en un plazo conocido (FASE0 §9.9) |
| A5 | La puerta y el respaldo van en **cuentas de Cloudflare distintas** (D-3) | Si una cuenta se compromete o la suspenden, no se pierden juntas la entrada y la copia fuera de sitio |
| A6 | La llave privada `age` la custodia el laboratorio (gestor de contraseñas y copia impresa). El VPS solo tiene la pública | El host puede cifrar pero no descifrar, y Cloudflare guarda bytes que no puede leer |
| A7 | La restauración prueba **contenido**: reproduce evaluaciones | Es la aserción 3 de FASE0 §9.7, la que el template deja a cada proyecto. Sin ella, GATE 3 es teatro |
| A8 | **Un `.env` por vertical**, y cada uno con su llave del proveedor de modelo con tope de crédito | Hoy las dos leen `${HERMES_ENV:-/opt/hermes/.env}`, y FASE0 §2 separa las credenciales por radio de daño |
| A9 | El nombre del proyecto de compose queda **fijo** en el VPS | Sin `name:`, el volumen es `<carpeta>_grafo_pg`, y renombrar la carpeta crea uno vacío. El criterio «la bitácora no encoge» lo caza |
| A10 | El código llega al VPS por **checkout disperso** de un commit firmado (D-9) | Las imágenes del grafo se construyen allí desde sus locks con hashes, como en `DEPLOY-HETZNER.md`, sin registro nuevo que custodiar |

### Arquitectura propuesta

```
laboratorio (navegador, o ssh con cloudflared access ssh)
   │  Cloudflare Access: correo + PIN, solo los correos de la política (cuenta A)
   ▼
Cloudflare (termina el TLS)  ◄── túnel saliente; el VPS no abre nada de entrada
   │
VPS (proveedor de D-1; firewall de red: nada de entrada)
 ├─ cloudflared (host, digest fijo, --no-autoupdate) ─► 127.0.0.1:22  [y los tableros en loopback si D-2]
 ├─ docker compose (proyecto con nombre fijo; servicios por nombre)
 │    hermes-negocio ─grafo-negocio─ puente-grafo-negocio ─núcleo─ grafo-a2a-negocio ─┐
 │    hermes (clientes) ─grafo-clientes─ puente-grafo-clientes ─núcleo─ grafo-a2a-clientes ─┤
 │                                                                     grafo ─grafo-db─ Postgres (grafo_pg)
 │    las dos verticales ─web─► proveedor de modelo (una llave con tope por vertical)
 └─ respaldo (cron 04:17, root, sin LLM)
      pg_dump (D-6) + HOME en frío + manifiesto ─► tar | zstd | age (llave pública)
        ├─► /var/backups/agentes: 7 días (N0)
        └─► rclone S3 ─► R2 (cuenta B, jurisdicción us, bloqueo de D-5 días, ciclo de vida)
                              ▲ solo lectura
   vigilante (D-8, fuera del VPS) ─┘    ensayo GATE 3 (D-7): baja, descifra con la llave del laboratorio,
                                        instala un grafo limpio, restaura, regenera del pin, aserciones, RTO
```

Archivos nuevos (propuesta; los nombres se cierran en cada fase):

```
infra/agentes/
├── README.md                  qué hace, casos de uso e infraestructura (skill /readme)
├── cloudflared/config.yml     ejemplo con hostnames de ejemplo; los reales los pone el laboratorio en el VPS
├── respaldo/respalda.sh       el job diario
├── respaldo/restaura.sh       el ensayo de GATE 3 con sus tres aserciones
├── vigilante/                 según D-8
└── prueba.mjs                 todo en local con Docker: respaldo → restauración → aserciones, y cada sabotaje
```

Documentos que cambian al cerrar: FASE0 (§8 entrada por Access, §9 el destino R2 de este despliegue), `GRAFO.md`
(producción medida), `docs/CLOUDFLARE.md` (un uso nuevo) y `BUSINESS_LOGIC.md` §4. Esta última lleva la firma del
laboratorio, porque el índice está firmado.

### Modelo de datos

Ninguna tabla nueva. El manifiesto es un JSON dentro del archivo cifrado (otra copia, también cifrada, queda junto a la
N0). Lleva:
- fecha, commit desplegado e identidad del conocimiento cargado (`/health`);
- por vertical: filas de la bitácora, último `id` y fecha de la última evaluación;
- sha256 de cada archivo empaquetado;
- versiones de `pg_dump`, `age` y `rclone`.

Si D-6 elige un rol de respaldo (opción b), la instalación del grafo gana `grafo_respaldo`: login, solo `SELECT` sobre
`bitacora.evaluaciones` y `BYPASSRLS`, concedido una vez por el superusuario. Ese cambio va con su CDC y con la
revisión de la AISIA del grafo.

Inventario: en `BUSINESS_LOGIC.md` §4 y en FASE0 §9.1, la fila de la bitácora cambia de destino (de «borg» a R2) y
entran dos filas nuevas: «HOME de Hermes ×2» (crítica) y «`.env` del servidor de agentes» (crítica, solo dentro del
archivo cifrado). RPO y RTO, solo tras el ensayo.

### Lo que hay que medir antes de fiarse (el repo no lo sabe)

| Qué | Por qué importa | Fase |
|---|---|---|
| Qué hay en un HOME de v1.0.8 y cuánto pesa | Si trae bases SQLite (sesiones, estado), copiarlas en caliente da un respaldo que restaura y luego se corrompe (FASE0 §9.5, gotcha 2) | 1 |
| Que `pg_dump` con la bitácora bajo `FORCE ROW LEVEL SECURITY` saca todas las filas por la vía de D-6, y que la restauración las devuelve sin tocar el disparador de solo añadir | Si no, el respaldo sale parcial o la restauración choca con el disparador | 1 |
| El bloqueo de R2: que rechaza el **borrado y la sobrescritura** con un token Object Read & Write, cómo aplica por prefijo y cómo convive con el ciclo de vida | El GATE 1 en R2 depende de esto. Si no se mide, la inmutabilidad es una creencia | 4 |
| La RAM real de Hermes v1.0.8 en el VPS (el límite es 1,5 GB por vertical) | El tamaño de D-1 sale de aquí y de lo ya medido del grafo (43 + 33 MiB en reposo) | 5 |
| Qué deja cambiar el tablero de v1.0.8 | Decide si D-2 puede incluirlo | 2 |
| SSH por Access desde la WSL2 del laboratorio | Es la vía de operación. Si falla, queda la consola del proveedor | 4 |

---

## Gobernanza

> El C3 y la revisión 2 de la AISIA del grafo se redactan como propuestas fuera del registro (lección del 2026-09-20) y
> los firma el laboratorio en la fase 3, **antes** de provisionar nada real.

### Modelo de amenazas (control C3): ¿quién nos ataca?

**Activos que toca**, ordenados por el daño si se comprometen:
1. la cuenta de Cloudflare de la puerta, porque quien la controla cambia la política de Access y abre la puerta;
2. el token del conector del túnel: quien lo tiene levanta otro conector y recibe el tráfico de quien ya pasó Access;
3. el `.env` de cada vertical (llave del proveedor de modelo) y el del grafo (claves de los roles y tokens de vertical);
4. la llave privada `age`: si se pierde, no hay respaldo, y si se filtra junto con una copia, se lee todo;
5. el token de R2 del VPS (escribe, y dentro del bloqueo no borra) y el de solo lectura del ensayo y del vigilante;
6. la bitácora de cada vertical y los HOME: memoria, instrucciones y configuración;
7. la llave SSH del operador.

**Fronteras que cruza**:
- internet → borde de Cloudflare (Access) → túnel → `127.0.0.1` del VPS. Lo que entra es un navegador o una sesión SSH,
  y no es de confianza hasta pasar Access y, detrás, la propia autenticación del servicio;
- VPS → R2: sale, cifrado;
- VPS → proveedor de modelo: sale, ya existía;
- el proveedor del VPS, que tiene el disco en claro;
- Cloudflare, que termina el TLS de lo que pasa por la puerta;
- dependencias: las imágenes de `cloudflared`, Postgres y Hermes, y los binarios `rclone` y `age`.

**Atacantes relevantes**:
- **O4** (bots y externos): barren puertos y hostnames. Sin puertos y con Access delante no llegan al VPS.
  Denial-of-wallet: si D-2 publica un tablero que conversa, alguien con sesión gasta modelo, y por eso cada vertical
  lleva su llave con tope de crédito (A8).
- **O5** (cadena de suministro): `cloudflared` se actualiza solo si se instala como servicio, y las imágenes podrían ir
  sin digest. Hermes descarga plugins sin pin al crear un HOME si no lleva `security.allow_lazy_installs: false`.
- **O6** (compromiso de un servicio): con un VPS tomado se leen todos los `.env`, se borran la N0 y la base, y se dejan
  de subir copias. Con la cuenta de Cloudflare tomada se abre la puerta.
- **O3** (fatiga): el PIN de Access se aprueba sin mirar, y un correo de phishing pide «el código».
- **O1** (inyección de requerimientos): solo si D-2 publica un tablero que conversa. Las verticales no tienen terminal
  ni navegador (herramientas mínimas, CDC del 2026-12-27).

**Controles**:

| Objetivo del atacante | Control | Cómo se prueba |
|---|---|---|
| Entrar al VPS por un puerto | Ninguno abierto: firewall de red del proveedor (Docker se salta UFW, FASE0 §1) y servicios solo en loopback | Escaneo externo (fase 5) |
| Pasar la puerta sin ser el laboratorio | Access en cada regla, con las políticas de `docs/CLOUDFLARE.md`: «Allow · Emails» con correos exactos, nunca «Email domain», «Emails ending in» ni «Any Access Service Token»; *Scope: All traffic*; One-time PIN; sesión corta. Detrás, la llave SSH o la contraseña del tablero | `valida-access.mjs` con sabotajes (fase 2) y `accessPuesto` en el despliegue (fase 4) |
| Alcanzar el grafo desde la puerta | `cloudflared` en el host, fuera de las redes del grafo, que son `internal: true` y no publican ni en loopback | Repetir `f19` en el VPS (fase 5) |
| Abrir la puerta tomando la cuenta | 2FA con llave física en las cuentas A y B, comprobado antes de la fase 4 (`docs/CLOUDFLARE.md` lo da por no verificado en la cuenta de la landing); puerta y respaldo en cuentas distintas (A5) | Captura del panel en la evidencia |
| Borrar el respaldo desde el VPS | Bloqueo del bucket (A4); token limitado a ese bucket | Borrar y sobrescribir con el token del VPS falla (fase 4) |
| Leer el respaldo | `age` hacia una pública; la privada nunca en el VPS ni en Cloudflare (A6) | Descifrar con otra llave falla (fase 1) |
| Dejar de respaldar sin que se note | Vigilante sin LLM fuera del VPS (D-8) y la regla de que la bitácora no encoge | Marca vieja → avisa (fase 6) |
| Meter código por la cadena de suministro | Digest en cada imagen, `--no-autoupdate`, versiones fijas de `rclone` y `age` en el manifiesto, `allow_lazy_installs: false` en los HOME | Revisión estática en la suite (fase 2) |

**Brechas que quedan abiertas a propósito**:
- **Cloudflare ve en claro lo que pasa por la puerta.** Con solo SSH, ve un flujo cifrado; con un tablero, ve las
  conversaciones.
- **El proveedor del VPS ve el disco en claro** (bitácora y HOME). Hoy son datos sintéticos; con datos reales, eso entra
  en la revisión de la AISIA.
- **Un VPS tomado puede subir copias envenenadas.** El manifiesto se genera en el mismo host, así que no lo prueba. Lo
  único que lo acota es la regla de que la bitácora no encoge.
- **Si Cloudflare cae, se pierde la vía de operación**: queda la consola del proveedor como vía de emergencia, y por
  eso D-1 la exige.

### Evaluación de impacto / AISIA (control C4): ¿a quién dañamos sin atacante?

- **Partes afectadas**:
  - el laboratorio, con sus datos propios (negocio);
  - los clientes de la vertical clientes y los terceros que aparezcan en sus datos, a través de la memoria y las sesiones
    del HOME de clientes y de su bitácora;
  - quien recibe un veredicto;
  - dos encargados nuevos: el proveedor del VPS y Cloudflare (R2, en jurisdicción `us`).
- **Daño posible con el sistema operando bien**:
  1. **Un bloqueo que impide cumplir un retiro.** Lo bloqueado no se borra, ni a petición de un titular. Mitigación: el
     bloqueo nunca pasa el plazo de borrado prometido. `scripts/despliegue/perfil.mjs` ya lo compara con
     `retencion.bloqueoMaximoDias`, y la N0 local caduca a los 7 días.
  2. **Transferencia fuera de México.** R2 no tiene jurisdicción México (solo `eu`, `fedramp` y `us`), y la región del
     VPS es D-1. Con datos sintéticos no hay titular. Antes de datos reales, revisión legal (LFPDPPP), como en el reel.
  3. **Un servidor huérfano.** Si el de Hetzner sigue encendido con HOME reales, hay datos sin custodia en una máquina
     que nadie opera (D-4).
  4. **Creer que hay respaldo.** Copias en verde que nadie ha restaurado. Por eso el GATE 3 es criterio de éxito, con
     control negativo, y RPO/RTO no se escriben antes.
  5. **Perder la llave privada**: todas las copias se vuelven ruido. Se mitiga con dos lugares de custodia y un ensayo
     trimestral que la usa.
  6. **Restaurar devuelve lo ya retirado.** Hoy no hay retiros (la bitácora es de solo añadir y los datos son
     sintéticos). Cuando los haya, la restauración tendrá que volver a aplicarlos (FASE0 §9.9).
- **Reversibilidad**:
  - Un despliegue mal hecho se deshace apagando el VPS.
  - Una copia subida se borra al vencer el bloqueo.
  - Lo que Cloudflare o el proveedor vieron en claro no se deshace. Por eso hoy solo hay datos sintéticos.
- **Decisión propuesta**: **mitigar, con datos sintéticos**. Se despliega, se respalda y se prueba la restauración.
  Ninguna pregunta real hasta la revisión de la AISIA del grafo que decida `enmascara` y la retención. Un cliente real en
  `clientes` o `soporte_sap` toca el límite de C5: el daño a terceros no se firma, se rediseña.

> Esta feature no bloquea, no cobra ni rechaza a nadie, así que no lleva vía de apelación propia. La de los veredictos
> sigue en la AISIA del grafo.

---

## Blueprint (Assembly Line)

> Solo fases. Las subtareas se generan al entrar a cada una con `/bucle-agentico`: mapear el contexto real, generar
> subtareas y ejecutar.

### Fase 1: Respaldo y restauración, en local y sin nube
**Objetivo**: el job de respaldo y el ensayo de restauración funcionan contra el compose de este repo con datos
sintéticos. El destino es S3 por `rclone`, probado contra un destino local. La vía de D-6 queda medida, y queda medido
qué hay en un HOME de v1.0.8.
**Validación**: `infra/agentes/prueba.mjs` en verde, con las tres aserciones. Cada sabotaje en rojo: archivo corrupto,
llave equivocada, fila de menos, HOME sin `SOUL.md` y bitácora que encoge. El RTO local se anota como medición de
laboratorio, no como RTO de producción.

### Fase 2: La puerta, sin conexión
**Objetivo**:
- `infra/agentes/cloudflared/config.yml` con solo reglas a `127.0.0.1`, Access obligatorio y 404 al final;
- el servicio `cloudflared` fijado por digest con `--no-autoupdate`;
- el validador reusado, no copiado;
- un `.env` por vertical en el compose;
- el tablero en loopback, solo si D-2 lo admite tras medir qué deja cambiar.

**Validación**: el validador en verde y cada sabotaje en rojo. `docker compose config` muestra 0 puertos publicados
fuera de loopback. Las redes del grafo, sin miembros nuevos (comparadas con el compose de `main`).

### Fase 3: Gobernanza firmada
**Objetivo**: el laboratorio firma, a partir de las propuestas fuera del registro:
- el C3 de la puerta y del respaldo;
- la revisión 2 de la AISIA del grafo;
- las entradas de CDC (los gates nuevos, el compose de las verticales y, si D-6 lo pide, la instalación del grafo);
- las filas nuevas del inventario.

Si se va a operar antes de cerrar el GATE 3, también una entrada en `REGISTRO-RIESGO.md` (C5).
**Validación**: `npm run verify:gobernanza` en verde con las firmas. Ningún «pendiente» dentro de un registro.

### Fase 4: Provisionar (gate humano: cobra y abre superficie)
**Objetivo**: el laboratorio, en las consolas, crea:
- el VPS de D-1, endurecido según `DEPLOY-HETZNER.md` §1 a §4, con swap y un firewall de red sin entrada;
- el bucket de R2 en la cuenta B, con jurisdicción `us`, el bloqueo de D-5, el ciclo de vida y dos tokens (el de
  escritura del VPS y el de solo lectura, que queda fuera del VPS);
- el túnel y la aplicación de Access en la cuenta A;
- el 2FA comprobado en las dos cuentas.

El agente prepara cada paso con su comando de verificación y no toca ninguna consola.
**Validación**:
- `configura:deploy` mide la máquina y `RESPALDO_S3_*`;
- `accessPuesto` confirma en cada hostname que sin sesión no se abre nada, y un nombre no declarado da 404;
- borrar y sobrescribir con el token del VPS falla;
- SSH por Access funciona desde la máquina del laboratorio;
- la consola del proveedor, probada como vía de emergencia.

### Fase 5: Desplegar el grafo y las verticales
**Objetivo**:
- checkout disperso del commit firmado (D-9);
- `grafo-instala` una sola vez, y después la clave del superusuario sale del `.env` del VPS;
- `grafo-migra` y los servicios por nombre;
- los HOME armados desde `hermes/verticales/` y los fragmentos de config, o traídos del servidor anterior si D-4 lo
  decide.

Las verticales arrancan sin canal ni crons.
**Validación**:
- `/health` con la identidad del pin;
- `f19` repetida en el VPS, igual que en local;
- escaneo externo sin puertos (el 22 ya cerrado);
- `corrida-modelo-real.sh --ensayo` por vertical;
- `free -h` con swap;
- un reinicio del VPS, tras el que todo vuelve solo;
- la RAM medida, anotada en `GRAFO.md` y en el tamaño de D-1.

### Fase 6: Respaldo en producción y GATE 3
**Objetivo**: el job queda en el cron a las 04:17 (zona horaria fijada) y sube su primera copia a R2. El vigilante de
D-8 queda instalado. El ensayo de D-7 se corre con la llave del laboratorio.
**Validación**:
- la primera copia está en R2 con su manifiesto;
- el vigilante avisa con una marca vieja;
- el ensayo pasa las tres aserciones, y su control negativo sale en rojo;
- RTO y RPO medidos y escritos, con fecha, en el inventario y en la AISIA del grafo.

### Fase 7: Validación final
**Objetivo**: el sistema completo, medido de punta a punta y documentado.
**Validación**:
- [ ] `npm run validate` pasa, con los gates nuevos dados de alta.
- [ ] La puerta, comprobada en vivo con `accessPuesto` (aquí no hay interfaz que capturar con Playwright).
- [ ] Todos los criterios de éxito marcados, cada uno con su evidencia en `docs/goals/` o en `infra/agentes/`.
- [ ] Al día: FASE0, `GRAFO.md`, `docs/CLOUDFLARE.md`, `BUSINESS_LOGIC.md` §4 (firmado) y la memoria del proyecto.
- [ ] El README de `infra/agentes/`, revisado con `/readme`.

---

## Decisiones abiertas para el laboratorio

| # | Qué decidir | Recomendación | Antes de |
|---|---|---|---|
| D-1 | **Proveedor, región y tamaño del VPS** | Por requisitos, no por marca. Al menos 2 vCPU, 4 GB de RAM y 40 GB de disco, más 2 GB de swap (FASE0 §0), hasta medir la RAM de v1.0.8. Con consola de emergencia y firewall de red fuera de la VM. La región la decide dónde pueden vivir los datos cuando sean reales: si tienen que quedarse en México, un proveedor con región en México (disponibilidad y precio por verificar al elegir). Las instantáneas del proveedor no cuentan como respaldo: son del mismo proveedor | fase 4 |
| D-2 | **Qué pasa por la puerta** (decidida el 2026-12-27: la recomendación) | De entrada, solo SSH. Los tableros, después de medir qué deja cambiar el de v1.0.8: si edita la config o las instrucciones, no se publican. Nada del grafo, nunca en este PRP | fase 2 |
| D-3 | **Cuentas y dominio de Cloudflare** | La puerta en una cuenta con zona propia y su equipo de Zero Trust (cuenta A); el bucket en otra (cuenta B; la «Default account» ya tiene R2 activo). Un subdominio de operación que no comparta cuenta con la landing pública, si se puede. 2FA comprobado en las dos | fase 4 |
| D-4 | **El servidor de Hetzner anterior** (decidida el 2026-12-28: el laboratorio ya no paga Hetzner) | Lo que se decidió: no se trae nada de allí; los HOME se arman desde `hermes/verticales/`. La llave de la API de Hetzner de la máquina del laboratorio responde 401 («token inválido», medido el 2026-12-28), así que no se pudo ver si el servidor y su disco siguen existiendo: el daño 3 de la AISIA queda en manos de Hetzner, sin acceso nuestro. Lo que proponía el PRP: Confirmar en la consola si existe. Si existe: pausar sus crons (`hermes/pausa-crons.sh`) y decidir si se traen sus HOME (recomendado no: se copiaron a mano y nunca se compararon con el repo; se parte de `hermes/verticales/`). Después, borrarlo a propósito, con sus volúmenes. Si tenía datos de clientes, es el daño 3 de la AISIA | fase 5 |
| D-5 | **Bloqueo y retención en R2** | Una copia diaria, bloqueo de 7 días y ciclo de vida que la borra a los 30, mientras los datos sean sintéticos. Al llegar datos reales, el bloqueo no pasa el plazo de borrado prometido | fase 4 |
| D-6 | **Quién lee la bitácora entera para respaldarla, sin la llave maestra** (decidida el 2026-12-27: la recomendación) | (a) Un `pg_dump --enable-row-security` por vertical, cada uno con el rol de su vertical: no da privilegio nuevo, pero hay que medir que las dos mitades restauran la bitácora entera. (b) Un rol `grafo_respaldo` con `BYPASSRLS`, creado en la instalación (CDC y revisión de la AISIA). (c) `docker exec` como superusuario por el socket local: contradice la decisión del 2026-12-17. Recomendado: (a), medido en la fase 1; si no restaura completo, (b) | fase 1 |
| D-7 | **Dónde se ensaya la restauración** | En la máquina del laboratorio, para que la llave privada no salga de su custodia. Ese RTO cuenta restaurar, no levantar un VPS nuevo. Una vez, opcional y con su coste: un ensayo completo en un VPS desechable, para tener el RTO de desastre | fase 6 |
| D-8 | **Canal del vigilante** (sin LLM, fuera del VPS) | Un Worker con cron y el bucket por binding, en la cuenta B, que avisa por correo si el objeto más nuevo pasa de 30 h. Funciona si esa cuenta puede mandar correo (Email Routing en una zona suya; por verificar). Si no: un servicio de latido externo al que el job avisa al terminar (un tercero más, que solo ve la hora) o un cron en la máquina del laboratorio (solo avisa si está encendida) | fase 6 |
| D-9 | **Cómo llega el código al VPS** | Un checkout disperso (`docker-compose.yml`, `grafo/`, `hermes/`, `infra/agentes/`) de un commit firmado, con una llave de despliegue de solo lectura. Las imágenes se construyen allí. La otra vía, imágenes en un registro privado, añade una credencial y un sitio que custodiar | fase 5 |

---

## 🧠 Aprendizajes (Self-Annealing / Neural Network)

> Esta sección CRECE con cada error encontrado durante la implementación.

### 2026-12-27: el manifiesto se anotaba su propia huella (fase 1)
- **Error**: `respalda.sh` escribía el manifiesto con `> $STAGING/manifiesto.json` y, dentro, recorría `$STAGING/*` para
  sacar las huellas. La redirección crea el archivo vacío antes de que corra el bucle: el manifiesto llevaba la huella de
  sí mismo vacío, y el ensayo daba «una huella no coincide» en todo archivo bueno.
- **Fix**: se escribe fuera de la carpeta y se mueve al final. Lo cazó la prueba en su primera corrida.
- **Aplicar en**: todo índice de huellas que vive en la carpeta que resume.

### 2026-12-27: dos sabotajes que no saboteaban (fase 2)
- **Error**: «Access no obligatorio» cambiaba el primer `required: true` del archivo, que está en un comentario: la
  regla seguía intacta y el sabotaje «pasaba». Y `docker compose config` no enseña `env_file`: funde su contenido en
  `environment` y omite el que no existe, así que comparar rutas daba siempre vacío.
- **Fix**: el reemplazo apunta a la línea de YAML con su sangría, y el `.env` por vertical se prueba con una marca
  distinta en cada archivo.
- **Aplicar en**: todo sabotaje por reemplazo de texto: comprobar que cambió lo que se quería, no solo que cambió algo.

### 2026-12-27: COPY FROM no entra en una tabla con RLS (D-6)
- **Error que se evitó**: Postgres no admite `COPY FROM` en una tabla con RLS para un rol sujeto a ella. Un volcado
  normal no se habría podido restaurar con el rol de la vertical.
- **Fix**: `pg_dump --data-only --column-inserts --enable-row-security` con el rol de cada vertical, y la restauración
  con ese mismo rol: la RLS y el disparador de solo añadir quedan como en producción. Medido: 3 + 2 = 5, la bitácora
  entera.

### 2026-12-27: la revisión del #502 cazó lo que las pruebas no veían (fases 1 y 2)
- **Error**: cinco fallos con todo en verde. (1) `cloudflared` en un contenedor escucha sus métricas en
  `0.0.0.0:20241`; con la red del host, el VPS «sin puertos» abría uno en cada interfaz, y el gate solo miraba
  `ports:`. (2) El inventario firmado decía que los `.env` iban en el archivo cifrado y `respalda.sh` no los metía.
  (3) La última evaluación se leía después del volcado, con las verticales escribiendo: un respaldo bueno podía dar
  rojo en el ensayo. (4) «El archivo va cifrado» buscaba texto en claro en algo que pasa por gzip antes de age: no
  podía fallar. (5) El sabotaje del comodín caía porque el YAML no se leía, no por la regla del comodín.
- **Fix**: `--metrics 127.0.0.1:20241` con su comprobación; los tres `.env` dentro, con su comprobación y un sabotaje;
  la última se lee antes del volcado y el ensayo pide que esté; la cabecera de age y que no sea un gzip; los sabotajes
  tienen que caer por una regla. Además: `ps` que falla tumba el respaldo, el HOME montado tiene que ser el
  configurado, `git` con `safe.directory`, `RESPALDO_DIAS_LOCAL` validado, `HERMES_ENV` va primero y el gate de redes
  mira todos los perfiles. Cada comprobación nueva, con su contraprueba en rojo.
- **Aplicar en**: todo gate de «cero puertos» (mirar lo que escucha el proceso, no solo lo que publica compose); toda
  fila de inventario (comprobar que el script la respalda de verdad); y toda prueba de cifrado o sabotaje (que pueda
  fallar, y por la razón que dice).

---

## Gotchas

- [ ] **Las redes del grafo son `internal: true`**: Docker no publica puertos en ellas, ni en loopback. Es lo que se
      quiere. La puerta no llega al grafo, y `cloudflared` nunca se une a una de esas redes (A1).
- [ ] **`cloudflared tunnel ingress validate` no comprueba que cada regla exija Access**: para eso está
      `valida-access.mjs`, que va en el camino del despliegue y no solo en la documentación.
- [ ] **`cloudflared` instalado como servicio se actualiza solo.** Va con digest fijo y `--no-autoupdate`; un
      conector que cambia de versión por su cuenta es cadena de suministro sin CDC.
- [ ] **Las trampas de Access ya conocidas** (`docs/CLOUDFLARE.md`): *Scope: All traffic* (el valor por defecto deja
      rutas sin puerta), y nunca «Email domain» (con Gmail deja pasar a cualquiera), «Emails ending in» ni «Any Access
      Service Token».
- [ ] **Docker se salta UFW**: el firewall que cuenta es el de red del proveedor, y los servicios se publican solo en
      `127.0.0.1` (FASE0 §1).
- [ ] **`--profile grafo up` sin nombres arranca también `app` y `caddy`, que publican el 80 y el 443.** Los servicios
      van siempre por nombre (`grafo/GRAFO.md`). La instalación lleva los dos perfiles (`grafo` y `grafo-instala`).
- [ ] **La llave maestra solo en la instalación**: después de `grafo-instala`, `GRAFO_PG_ADMIN_CLAVE` sale del `.env`
      del VPS.
- [ ] **El volumen `grafo_pg` nunca se borra**, y su nombre depende del nombre del proyecto de compose (A9).
- [ ] **La bitácora tiene `FORCE ROW LEVEL SECURITY` y un disparador de solo añadir.** `pg_dump` sin la vía de D-6
      falla o sale parcial, y al restaurar hay que instalar primero (roles, políticas y disparador) y cargar después
      solo los datos. Se mide en la fase 1.
- [ ] **Nunca se copia una base en caliente.** Postgres va por `pg_dump`, y si el HOME de v1.0.8 trae SQLite, va con
      `.backup` o con el contenedor parado.
- [ ] **R2 no tiene «escribir sin borrar»**: la inmutabilidad sale solo del bloqueo del bucket. Se mide que rechaza el
      borrado **y** la sobrescritura, porque sobrescribir con basura también destruye la copia.
- [ ] **Un bloqueo más largo que el plazo de borrado incumple un retiro**, y no hay firma que lo arregle si el dato es
      de un tercero (límite de C5). `perfil.mjs` lo compara con `retencion.bloqueoMaximoDias`.
- [ ] **Las dos verticales comparten hoy `${HERMES_ENV:-/opt/hermes/.env}`.** En producción, un archivo por vertical
      (A8).
- [ ] **La vertical clientes se llama `hermes` en el compose** y está en `interna` junto a `puente-hermes` (el
      extractor). Sin el CDC del extractor, su `config.yaml` de producción no nombra ese servidor MCP.
- [ ] **`security.allow_lazy_installs: false` vive en la rama `hermes/sin-plugins-remotos`, sin fusionar al
      2026-12-27.** Sin ella, cada HOME nuevo baja los plugins por defecto del catálogo de Nous, sin pin. Se fusiona
      antes de crear los HOME de producción.
- [ ] **Al fundir los fragmentos en el `config.yaml` del asistente**, si ya trae `platform_toolsets:`, `agent:` o
      `tools:`, el fragmento va dentro: con una clave repetida, Hermes descarta el archivo entero.
- [ ] **El tablero de v1.0.8 fuera de loopback exige usuario y contraseña u OAuth.** Dentro del contenedor escucha en
      `0.0.0.0` para que Docker lo publique, así que la contraseña es obligatoria aunque Access vaya delante. Son dos
      tableros, dos puertos de loopback.
- [ ] **Los servidores en la nube vienen en UTC**: sin `timedatectl`, «04:17» no es la hora que se cree.
- [ ] **El RTO del ensayo en la máquina del laboratorio no es el de reconstruir un VPS** (D-7). Se declara cuál se
      midió.
- [ ] **Ningún valor de un `.env` en pantalla**: se pasan con `read -rsp` en una terminal aparte, y lo que se pega como
      evidencia se revisa antes (aprendizaje del 2026-12-16).
- [ ] **Cada comando que este PRP deje en un runbook se ejecuta antes de documentarse** (lección del 2026-08-25:
      documentado y nunca ejecutado es una afirmación, no una capacidad).

## Anti-Patrones

- NO abrir un puerto «solo para probar»: lo que no pasa por la puerta no se alcanza.
- NO unir `cloudflared` ni ningún contenedor nuevo a las redes del grafo sin su C3.
- NO usar `latest` ni tags sin digest para `cloudflared`, Postgres o Hermes. Mover el de Hermes es un CDC.
- NO subir nada a R2 sin cifrar, ni dejar la llave privada en el VPS o en Cloudflare.
- NO declarar RPO o RTO antes del ensayo del GATE 3. Un GATE 3 con solo las dos primeras aserciones es teatro.
- NO borg contra un bucket con bloqueo: su `prune` choca con el bloqueo y el coste crece sin techo.
- NO publicar `grafo-gate`, un puente o el A2A desde este PRP.
- NO usar la llave maestra de Postgres fuera de la instalación.
- NO tratar las instantáneas del proveedor como respaldo: son del mismo proveedor que el disco.
- NO crear el VPS, el bucket o el túnel desde un script: es gate humano.
- NO crear tablas sin RLS ni usar `service_role` (C7). Aquí no hay Supabase, y el equivalente es la llave maestra.
- NO cambiar un skill, un prompt o el modelo de las verticales dentro de este PRP (C1): sus instrucciones se despliegan
  tal como están en el commit firmado.

---

*PRP aprobado el 2026-12-27. Fases 1 y 2 construidas y probadas en local; la 3, firmada por el laboratorio el mismo día. D-4, decidida el 2026-12-28. Las fases 4 a 7 esperan las demás.*
