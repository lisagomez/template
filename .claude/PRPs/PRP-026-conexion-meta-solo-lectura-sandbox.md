# PRP-026: Conexión de solo lectura con Meta para Growth NOVA, probada con una cuenta sandbox

> **Estado**: APROBADO el 2026-12-08, con las siete propuestas de las preguntas abiertas
> **Fecha**: 2026-12-08
> **Proyecto**: Growth NOVA (`tools/growth-nova`). No cambia `tools/glosario-meta` (sus campos y su versión de API ya
> están) y, si sale una pieza común con el cliente de Jira, una versión menor de `tools/plataforma`.
> **Decisión de origen**: el laboratorio decidió el 2026-12-08 una conexión de **solo lectura** con Meta, probada con
> **una cuenta sandbox de Meta**. Aquí se lee como una cuenta publicitaria sandbox de la Marketing API, del laboratorio,
> que no entrega anuncios ni gasta, y por eso no lleva datos de nadie. La documentación vigente de Meta no describe la
> sandbox (Gotchas): qué devuelve se mide en la fase 4, no se supone.
> **Spec**: no hay una nueva. El análisis que recibe los datos tiene su QUÉ en la spec 019 (RF-97 a RF-105, RF-123 y
> RF-129 a RF-132), y el CÓMO en los PRP-024 y PRP-025. **El QUÉ de la conexión se acuerda aquí**, como hizo el
> PRP-025 con el cerebro. Si llega a la plataforma, va como enmienda de la spec 019.
> **Relación con D-2** (AISIA de datos reales, firmada el 2026-12-12): **D-2 sigue en pie para un cliente real**: el cliente baja
> su export. La conexión queda cerrada por código a workspaces ficticios. Abrirla a un cliente es un cambio de código que
> espera a la revisión de esa AISIA («al dejar que la plataforma llame a Meta con un token»), al C3 del token del
> cliente, al contrato con `/new-app` y a su aceptación escrita. Es el mismo corte que el D-8 de la spec 021 con Jira.
> **Relación con el PRP-024 y el PRP-025**: los datos traídos entran por el mismo `cargaLote` que un export. Ninguna
> skill A2A cambia, el agente A2A sigue sin red hacia Meta (D-7) y ninguna cifra cambia.
> **CDC aplicable**: **no** (pregunta 7, decidida). No cambia modelo, skill de `.claude/skills/`, prompt,
> plantilla, `settings.json`, `.mcp.json`, permisos ni `.claude/gates.json`. Los tres comandos nuevos son del CLI del
> laboratorio (`superficies: []`), deterministas y sin modelo, como los `anuncios-*` que entraron sin CDC. **Pasa a ser
> CDC (C1)**:
> - si se agrega la regla `deny` de lectura sobre `GROWTH_NOVA_HOME/secretos` en `settings.json` (se recomienda antes
>   de guardar el token);
> - si la evidencia contra la sandbox se vuelve un gate del padrón;
> - si se instala el Ads CLI de Meta, `pp-meta-ads` o un MCP de Meta.

---

## Objetivo

Que el laboratorio traiga de la Marketing API de Meta, con un comando y sin pasar por el export manual, las consultas
de Insights que el análisis de anuncios ya declara (`consulta*` y `CAMPOS_*`), y que lo traído entre al almacén por el
mismo camino que un export, con su huella, su consulta y su versión de API. La conexión es de solo lectura por
construcción (GET a una lista cerrada de rutas), solo alcanza la cuenta declarada, nunca deja ver el token, y en este PRP
solo se abre para workspaces ficticios. Se construye contra un Meta simulado en `127.0.0.1` y se mide una vez contra la
cuenta sandbox del laboratorio.

## Por Qué

| Problema | Solución |
|---|---|
| Las consultas que pide el análisis (`consultaDeComponente`, `consultaDePruebaAB`, `consultaDeVentasMeta`, `consultaSemanalPorAnuncio`) solo están revisadas contra la documentación: nadie comprobó que la API las acepte. El glosario se hizo «sin cuenta ni token de Meta» | Un cliente que ejecuta exactamente esas consultas, y un primer contacto medido con la sandbox: Meta acepta o rechaza cada campo, desglose y nivel, sin datos de nadie |
| Con el export manual (D-2), lo que llega depende de cómo lo bajó cada persona: columnas, periodo, configuración de atribución. RF-123 lo detiene en la carga, pero el error se descubre tarde | La consulta la arma el código desde los `CAMPOS_*`, con el periodo explícito. Lo que el lector no declara no se puede pedir |
| Hoy no hay forma segura de tener un token de Meta en la máquina del laboratorio: la AISIA de datos reales lo pone como disparador de revisión y la regla de secretos prohíbe imprimirlo | Un diseño de credenciales que se prueba antes de cualquier cliente: alcance mínimo, una cuenta, `appsecret_proof`, el token fuera de argv, del entorno, de la pantalla, de las trazas y de los lotes, y desconexión con constancia |
| Si un día se abre a clientes reales, la decisión se tomaría sin evidencia de cómo se comporta la API (límites, versiones, paginación, errores) | La evidencia de la fase 4 y el simulado dejan esa revisión sobre lo medido |

**Valor de negocio**: el servicio semanal que propone el PRP-025 depende de recibir un export cada semana. Una conexión
probada es lo que permitiría, más adelante y con la AISIA revisada, quitar ese paso manual. Hoy da algo más inmediato:
las consultas del análisis validadas contra la API real sin tocar datos de un cliente.

## Qué

### Criterios de Éxito

- [ ] **Solo lectura por construcción**: el cliente solo hace GET, y solo a una lista cerrada de rutas (Insights de la
  cuenta y de un conjunto, celdas de un estudio, `/me/permissions` y `/me/adaccounts`). Cualquier otro método o ruta se
  rechaza antes de abrir conexión. Sabotajes en rojo: un POST, un DELETE, una ruta fuera de la lista y un `fields` que
  no sale de un `CAMPOS_*`.
- [ ] **Hosts cerrados**: solo `https://graph.facebook.com` y, en pruebas y laboratorio, `127.0.0.1`. No se siguen
  redirecciones, y un `paging.next` que apunta a otro host o a otra ruta se rechaza. Ninguna prueba abre una conexión
  fuera de `127.0.0.1` (contraprueba: el host real en la configuración de una prueba la pone en rojo).
- [ ] **Las consultas no se escriben a mano**: cada consulta de la lista sale de su `consulta*()` y su `fields` es su
  `CAMPOS_*`. Una prueba compara las dos fuentes. RF-123 queda cubierto también del lado de la petición: lo que el
  lector no declara no se puede pedir.
- [ ] **Versión fijada y vigilada**: toda llamada lleva `v27.0`, la misma que el glosario registra en `versionApi` para
  los campos que se piden (una prueba lo compara). Una llamada sin versión no se puede construir. La versión que
  responde Meta se registra en el lote si la respuesta la dice, y si es otra, la carga se rechaza
  (`version-servida-distinta`). Si la respuesta no la dice, el lote anota «no se puede saber».
- [ ] **Permisos exactos y una sola cuenta**: al conectar, lo concedido (`/me/permissions`) es exactamente lo declarado
  (pregunta 2) y la única cuenta que alcanza el token (`/me/adaccounts`) es la declarada. Si sobra un permiso o una
  cuenta, no conecta y dice cuántos sobran, sin nombrarlos. Contrapruebas en el simulado con un permiso de escritura de
  más y con dos cuentas.
- [ ] **Solo workspaces ficticios**: un workspace con `ficticio: false` o con `cliente.ficticio: false` no puede
  conectar ni traer, aunque esté registrado en `GROWTH_NOVA_HOME/inquilinos/` (sabotaje con un workspace real). D-2 sigue
  para los reales.
- [ ] **El token no sale**: con un canario como token en el simulado, el canario no aparece en la pantalla, el JSONL de
  trazas, ningún archivo de la base (WAL incluido), los lotes, los paquetes, el detalle de los errores, la línea de
  comando del proceso (`/proc/<pid>/cmdline`) ni su entorno. El token y el app secret se leen solo de archivos con
  permisos 600 dentro de `GROWTH_NOVA_HOME/secretos/`. Con permisos más abiertos, el CLI se niega, y nunca los acepta
  por argumento ni por variable de entorno. Al comprobarlo, en pantalla va «presente» y el largo, nada más.
- [ ] **`appsecret_proof` en cada llamada**: el simulado rechaza una llamada sin prueba o con una prueba de otro token
  (contraprueba: el cliente sin la prueba sale en rojo). En la fase 4 se mide que la sandbox, con «Require App Secret»
  activado, rechaza una llamada sin prueba.
- [ ] **El mismo camino que el export**: lo que trae `anuncios-trae` entra por `cargaLote`. Cargar esos mismos bytes con
  `anuncios-carga --insights` da la misma `huella_export`, y pedir el análisis sobre los dos lotes da la misma huella
  del resultado en las cuatro skills. Contraprueba: un byte cambiado da otra huella.
- [ ] **El lote dice de dónde vino**: origen (`export` o `meta`), la conexión, la huella de la consulta canónica, la
  versión pedida y la servida, y el periodo explícito. El registro de entregas lleva el origen, y `verifica` re-ejecuta
  sobre los bytes del lote, nunca contra Meta de hoy.
- [ ] **El agente A2A no tiene la conexión**: ni `a2a/`, ni `anuncios/`, ni `cerebro/`, ni `creativos/` importan
  `meta/` (prueba de estructura con contraprueba), y el rol del agente no puede leer `gn_conexiones` (sabotaje).
- [ ] **Aislamiento**: la conexión del workspace A no carga en el workspace B de la misma agencia, por el CLI ni en la
  base (dos sabotajes).
- [ ] **Desconectar con constancia**: `anuncios-desconecta` borra el archivo del token, marca la conexión y deja una
  constancia con conteos, sin contenido. Después, `anuncios-trae` responde «no conectado». En pantalla recuerda que
  revocar el token en Meta lo hace una persona. Borrar el archivo a mano detiene todo el siguiente `trae` (el interruptor
  de apagado, probado).
- [ ] **Límites de Meta**: el cliente lee los encabezados de uso (`x-fb-ads-insights-throttle` y los de uso de la app y
  de la cuenta) y los códigos de límite documentados. Espera, con un tope de reintentos, y distingue un token inválido o
  revocado de un fallo temporal. Pruebas en el simulado: un bloqueo de 300 s no se convierte en un bucle, y un token
  revocado termina en «reconectar», nunca en un reintento.
- [ ] **Trazas sin contenido**: un span por página dentro de la lista cerrada de claves, con 0 descartados. Ninguno
  lleva la URL, el token, el id de la cuenta en claro ni un nombre de campaña (contraprueba en rojo).
- [ ] **La sandbox, medida**: `evidencia/sandbox-meta.json` dice, por cada consulta declarada, el estado HTTP, el código
  de error de Meta si lo hay, el número de filas, los nombres de los campos devueltos, la versión servida y el uso de
  límites. También dice si los permisos y la cuenta pasaron, si la llamada sin prueba se rechazó, la fecha y la versión.
  No lleva ni un valor ni el id de la cuenta. El README dice qué valida la sandbox y qué no.
- [ ] Sin dependencias nuevas: `fetch` nativo, sin el SDK de Meta. `npm run validate` completo tras el commit, y el
  revisor fresco (RNF-7) re-ejecuta pruebas y sabotajes de cero.

### Comportamiento Esperado (happy path, con la sandbox)

0. **El laboratorio, en el panel de Meta** (gate humano: el agente prepara y revisa, no pulsa). Crea la app de tipo
   Business y activa «Require App Secret». Crea la cuenta sandbox y el usuario del sistema con acceso solo a esa cuenta,
   y genera el token con el permiso que decida la pregunta 2. Guarda el token y el app secret en una terminal aparte, con
   `read -rsp`, en `GROWTH_NOVA_HOME/secretos/`. Nada de eso pasa por el chat.
1. `anuncios-conecta --inquilino sandbox-meta --cuenta <act_id> --persona <id>` muestra en seco lo que comprobaría:
   workspace ficticio, permisos de los archivos, versión, permisos concedidos y cuentas alcanzadas. Con `--aplicar
   --confirmada-por` lo comprueba contra Meta y anota la conexión con la huella del token. En pantalla: estado, id de la
   conexión y «permisos: exactos · cuentas: 1».
2. `anuncios-trae --inquilino sandbox-meta --tipo semanas --desde <lunes> --hasta <domingo> --accion <t> --plazo-dias
   <n> --persona <id>` arma la consulta declarada con el periodo explícito y la pide página por página. Quita `paging`
   (lleva el token) antes de guardar nada y carga los bytes con `cargaLote` (origen `meta`). En pantalla: estado, huella
   del lote y huella del export. Ni cifras ni nombres.
3. `anuncios-pide`, `anuncios-propuestas`, `anuncios-verifica`, `anuncios-borra` y los demás siguen como en los PRP-024
   y PRP-025, sin saber de dónde vino el lote.
4. `anuncios-desconecta --inquilino sandbox-meta --aplicar --confirmada-por <id>` borra el token y deja la constancia. El
   laboratorio revoca el token del usuario del sistema en el panel de Meta.

Con el simulado, los mismos comandos aceptan `--meta http://127.0.0.1:<puerto>`, solo en loopback, y el lazo del cerebro
corre seis semanas traídas del simulado de punta a punta.

### Fuera de alcance

- **Cualquier cuenta que no sea la sandbox del laboratorio**, y en particular la de un cliente real. D-2 sigue, y
  abrirlo es un cambio de código con la revisión de la AISIA, el C3 del token del cliente (de quién es, qué alcanza,
  dónde vive, quién lo revoca), el contrato y la aceptación escrita.
- **Escribir en Meta** de cualquier forma: crear, pausar, editar o borrar campañas, conjuntos, anuncios, creativos o
  audiencias. Tampoco los Insights asíncronos, porque crear un *report run* es un POST, ni el píxel, CAPI, el orgánico
  de Páginas o Instagram, ni WhatsApp.
- **Sembrar la sandbox** con campañas: pide un token con `ads_management`, y lo haría una persona fuera de esta
  herramienta si el laboratorio lo decide (pregunta 4).
- **Traer de forma programada** (cron o carga diaria): cada lote lo trae una persona con un comando.
- **Una superficie A2A o MCP para traer**: los comandos viven solo en el CLI del laboratorio, y la plataforma sigue en
  la fase 17 del PRP-020.
- **El login de Facebook para clientes** (Facebook Login for Business): es el camino de un cliente real, no el de la
  sandbox.
- **El SDK de Meta, el Ads CLI oficial, `pp-meta-ads` o un MCP de Meta** (ver «CLI primero»).
- **Medir que lo traído coincide con el export del Administrador de anuncios con datos**: la sandbox no tiene datos que
  comparar. Queda como condición de la revisión de D-2.
- La regla `deny` de `settings.json`: es un CDC aparte.

---

## Contexto

### Referencias

- **La decisión del laboratorio del 2026-12-08** (cabecera) y D-2 y D-7 de
  `.claude/gobernanza/AISIA-growth-nova-anuncios.md` (firmada el 2026-12-12). Sus disparadores de revisión «al
  dejar que la plataforma llame a Meta con un token» y «al darle al modelo el token» se respetan: ni el agente A2A ni un
  modelo reciben el token.
- `.claude/gobernanza/AISIA-growth-nova.md` (firmada el 2026-11-29): laboratorio con sintéticos. La sandbox no trae
  datos de nadie, y la frontera nueva, la llamada saliente con un token, se cubre en el C3 de este PRP.
- `.claude/PRPs/PRP-024-growth-nova-anuncios-a2a.md` y `PRP-025-cerebro-anuncios-clinicas-dentales.md`: almacén con
  RLS en dos niveles, `cargaLote`, RF-123, registro de entregas, borrado verificado, trazas con lista cerrada y CLI sin
  cifras en pantalla. Sus Gotchas y Aprendizajes aplican tal cual.
- `.claude/specs/021-jira-fuente-solo-lectura/` y `tools/plataforma/src/fuentes/jira/`: el precedente de una fuente
  externa de solo lectura. `cliente.ts` (fetch inyectado, sin SDK, sin redirecciones, GET a rutas cerradas, distingue
  revocación de fallo temporal), `conexion.ts` (lo concedido tiene que ser lo pedido, RF-3), `desconecta.ts`
  (constancia con conteos), `cifrado.ts` (el sobre AES-256-GCM) y el Jira simulado del plan, con su D-8 («solo
  loopback, en el código»).
- `tools/growth-nova/src/creativos/` (`consultaDeComponente`, `consultaDePruebaAB`, `consultaDeVentasMeta` y sus
  `CAMPOS_*`), `src/cerebro/semanas.ts` (`consultaSemanalPorAnuncio`, `CAMPOS_SEMANA_DE_ANUNCIO`),
  `src/anuncios/lotes.ts` (`cargaLote`, `LoteRechazado`), `src/anuncios/hogar.ts`, `src/anuncios/trazas.ts`
  (`CLAVES_ANUNCIOS`), `src/marca/inquilinos.ts` (`ficticio`) y `pruebas/estructura.ts` (L1, L2 y la regla de entry
  points).
- `tools/glosario-meta`: `vigencia.versionApi` de las entradas (`v27.0`).
- `.claude/memory/feedback/pasar-secretos-sin-chat.md`: el método `read -rsp` en terminal aparte.
- Documentación de Meta, consultada el 2026-12-08:
  - versiones: la vigente es v27.0, la anterior se mantiene «at least 90 days», y una llamada a una versión retirada
    se sube sola a la siguiente
    (<https://developers.facebook.com/documentation/ads-commerce/marketing-api/overview/versioning.md>);
  - niveles de acceso: «Calls on ANY access level are against production data», y el nivel por omisión es «Heavily
    rate-limited per ad account. For development only»
    (<https://developers.facebook.com/docs/marketing-api/get-started/authorization/>);
  - límites del nivel de desarrollo: puntuación máxima 60, una lectura vale 1 y el bloqueo dura 300 s; Insights, 600
    por hora más 400 por anuncio activo
    (<https://developers.facebook.com/docs/marketing-api/overview/rate-limiting>);
  - `ads_read` lee Insights de las cuentas propias o concedidas
    (<https://developers.facebook.com/docs/permissions/reference/ads_read>);
  - los Insights se refrescan cada 15 minutos, y el encabezado `x-fb-ads-insights-throttle`
    (<https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/best-practices.md>);
  - `appsecret_proof`: «an attacker will not be able to use stolen access tokens without access to your app secret»
    (<https://developers.facebook.com/docs/graph-api/securing-requests>);
  - la sandbox: `/docs/marketing-api/sandbox-mode/` da 404 y el índice de la documentación no la nombra. La única
    descripción encontrada es de 2016: la cuenta no entrega ni gasta, y los Insights simulados estaban «planeados»
    (<https://developers.facebook.com/ads/blog/post/v2/2016/10/19/sandbox-ad-accounts/>). Leída el 2026-12-12, la
    nota de 2023 que la reactivó: Insights no soportados, solo por la API, «Conectar con el negocio» para el token de
    un usuario del sistema
    (<https://developers.facebook.com/blog/post/2023/06/21/marketing-api-sandbox-capability-now-re-enabled/>).

### CLI primero (orden de resolución de `AGENTS.md`)

1. **¿Hay CLI en `.claude/imprenta/manifiesto.json`?** No: no hay entrada de Meta.
2. **¿Existe publicado?** Hay dos, y ninguno sirve aquí:
   - **El Ads CLI de Meta** (`meta-ads`, documentado en «Ads AI Connectors»). Pide un token de usuario del sistema con
     `ads_management` y `business_management`, entre otros, y crea, edita y borra objetos. No es de solo lectura.
   - **`pp-meta-ads`** de la librería de la imprenta (`cli-skills/pp-meta-ads`, Apache-2.0, sin grado, como toda la
     librería). Es de solo lectura (`ads_read`), pero choca con cuatro invariantes del PRP-024:
     - lee el token de `META_ACCESS_TOKEN`, que heredan los procesos hijos y que `env` imprime;
     - imprime cifras y nombres a la salida estándar, que entra al contexto del agente (D-1 y O1);
     - guarda una copia en SQLite local, fuera de la RLS y del borrado con constancia (D-3);
     - trae un destino `webhook:<url>` y sus propios análisis de cansancio, que duplicarían el cerebro con otras
       definiciones (L1).
3. **¿Imprimir uno?** No: la tarea es del producto, no del agente, y no apareció antes.
4. **Se resuelve en código**, como el cliente de Jira de la plataforma: un cliente mínimo con `fetch` nativo que solo
   ejecuta las consultas que los lectores ya declaran. Instalar cualquiera de los dos CLI sería un CDC aparte.

### Qué se reutiliza, qué falta

| Pieza | De dónde | Cómo |
|---|---|---|
| Las consultas y sus campos | `creativos/*` y `cerebro/semanas.ts` (`consulta*`, `CAMPOS_*`) | tal cual: la lista cerrada se deriva de ellas, no se copia |
| La carga del lote | `anuncios/lotes.ts` (`cargaLote`) | los bytes de Meta entran como un export, con los mismos lectores y el mismo RF-123 |
| Almacén, roles y RLS en dos niveles | `pglite/` y `enInquilino` del trío | una tabla nueva con el mismo mecanismo |
| El hogar fuera del repo | `anuncios/hogar.ts` | más `secretos/`, con 700 y 600 |
| Trazas y errores | `anuncios/trazas.ts`, `./obs` y `errorVisible` de la plataforma | claves nuevas dentro de la lista cerrada |
| El patrón de una fuente de solo lectura | `plataforma/src/fuentes/jira/` | se sigue, no se importa: sus rutas y su OAuth son de Atlassian. Si en la fase 1 sale una pieza común (rechazo de host, sin redirecciones), se extrae a la plataforma con versión menor y entra en las `PIEZAS` de L1 |
| Datos con verdad plantada | `sinteticos/` (creativos, ventas, clínica) | el simulado los sirve con la forma de la Graph API, solo en `laboratorio/` y en pruebas (L2) |
| Huellas | `comun/huella.ts` y la huella de bytes de `lotes.ts` | tal cual |
| Falta | — | `src/meta/`, el simulado, tres comandos, la tabla de conexiones, las columnas de origen y la evidencia de la sandbox |

### Decisiones de arquitectura

- **Una sola puerta hacia Meta, `src/meta/`**, con `fetch` inyectado y sin SDK. Solo la importa `laboratorio/`. El
  agente A2A, el núcleo del análisis y el cerebro no la ven, así que el token nunca entra a su proceso.
- **La lista de consultas se deriva**: `meta/consultas.ts` construye cada petición desde `consulta*()` y sus
  `CAMPOS_*`, con el periodo explícito (`time_range`) y sin parámetros de atribución que el lector no declare. Si
  mañana el lector pide una columna nueva, la consulta la pide sola, y nadie puede pedir lo que el lector rechazaría.
- **Lo traído no se distingue de un export**: los bytes que se guardan son las páginas tal como llegaron, sin `paging`.
  `filasDe` ya acepta una lista de páginas. La huella del export es la de esos bytes. El origen, la consulta y la
  versión van en columnas del lote, no dentro de los bytes.
- **El token no se guarda en la base**: vive en un archivo 600 de `GROWTH_NOVA_HOME/secretos/<agencia>/<espacio>/`
  (pregunta 3), y la base guarda solo su huella. Así una conexión dice «este token» sin contenerlo, y borrar el archivo
  es el interruptor de apagado. El app secret es uno por app y vive en `secretos/` aparte.
- **Solo ficticios, en el código**: `conecta` y `trae` exigen `ficticio: true` y `cliente.ficticio: true`. No es
  configuración: abrirlo es un cambio de este código (como el D-8 de Jira).
- **El workspace de la sandbox**: uno ficticio nuevo, `sandbox-meta`, en `datos/inquilinos/` (pregunta 5). El id de la
  cuenta sandbox no va al repo: vive en la conexión, dentro de la base.
- **Escrituras del laboratorio en seco**: `conecta` y `desconecta` van en seco salvo `--aplicar --confirmada-por`, como
  `aprueba` y `borra`. `trae` escribe un lote, como `carga`.
- **Los comandos viven en `laboratorio/meta-cli.ts`**: `anuncios-cli.ts` va en 326 líneas, y el tope es 500.

### Arquitectura propuesta

```
tools/growth-nova/
├── src/meta/                          # la única puerta hacia Meta; sin SDK, con fetch inyectado
│   ├── consultas.ts   # la lista cerrada, derivada de consulta*() y CAMPOS_*; periodo explícito
│   ├── cliente.ts     # GET, hosts, versión fijada, appsecret_proof, páginas sin `paging`, límites, errores sin datos
│   ├── permisos.ts    # lo concedido == lo declarado; la cuenta alcanzada == la declarada
│   └── secretos.ts    # token y app secret desde archivos 600; nunca argv ni entorno
├── src/pglite/almacen.ts               # + gn_conexiones; + origen del lote
├── src/laboratorio/meta-cli.ts         # anuncios-conecta | anuncios-trae | anuncios-desconecta
├── src/laboratorio/meta-simulado.ts    # Graph API en 127.0.0.1: sintéticos, permisos, cuentas, páginas, límites, errores
├── src/contrato.ts                     # + 3 comandos (superficies: [])
├── datos/inquilinos/sandbox-meta.json  # workspace ficticio de la sandbox
├── migraciones/propuesta-anuncios.sql  # + gn_conexiones; + columnas de origen en gn_lotes
├── evidencia/sandbox-meta.ts           # el primer contacto, medido, sin valores
└── pruebas/meta-*.ts
```

### Modelo de datos (propuesta, sin aplicar; se cierra al entrar a la fase 2)

> Vive en la misma base PGlite de `GROWTH_NOVA_HOME`, que no se respalda (decisión del 2026-12-06). El token no se
> respalda nunca: si se pierde la máquina, se genera otro y se revoca el anterior.

```sql
create table if not exists gn_conexiones (
  agencia text not null, espacio text not null,
  conexion text not null,                 -- id opaco
  cuenta text not null,                   -- act_<id>: identificador, no secreto; nunca en el repo ni en una traza
  permisos text[] not null,               -- los concedidos, iguales a los declarados al conectar
  huella_token text not null,             -- sha256 del token: dice «este token» sin guardarlo
  version_api text not null,              -- 'v27.0'
  conectada_en timestamptz not null, conectada_por text not null,
  desconectada_en timestamptz,
  motivo_desconexion text check (motivo_desconexion in ('peticion', 'token-invalido', 'revocada')),
  primary key (agencia, espacio, conexion)
);

alter table gn_lotes add column if not exists origen text not null default 'export'
  check (origen in ('export', 'meta'));
alter table gn_lotes add column if not exists conexion text;            -- solo con origen 'meta'
alter table gn_lotes add column if not exists huella_consulta text;     -- la consulta canónica, con su periodo
alter table gn_lotes add column if not exists version_api text;         -- la pedida
alter table gn_lotes add column if not exists version_servida text;     -- la que dijo Meta; null = no se puede saber

-- RLS habilitada y FORZADA en gn_conexiones, con la misma política de dos niveles (app.agencia y app.espacio).
-- growth_nova_carga: select e insert en gn_conexiones; update solo de (desconectada_en, motivo_desconexion).
-- growth_nova_analisis (el agente A2A): NINGÚN permiso sobre gn_conexiones.
-- Un disparador: una conexión desconectada no se reconecta; se crea otra.
-- La constancia de desconexión va en gn_constancias (motivo 'desconexion'), con conteos y sin contenido.
```

---

## Gobernanza

### Modelo de amenazas (control C3), ¿quién nos ataca?

- **Activos que toca**, por daño:
  - el token del usuario del sistema y el app secret: alcanzan lo que el usuario del sistema tenga asignado, y su
    caducidad está por verificar;
  - la app y la cuenta de negocio del laboratorio en Meta (una app restringida por uso indebido detiene todo);
  - la integridad de los lotes: que lo que el análisis lee sea lo que Meta respondió;
  - lo traído, que en la sandbox no lleva datos de nadie.
- **Fronteras que cruza**:
  - **la respuesta de `graph.facebook.com`**: forma no confiable. Pasa por zod, los lectores y RF-123, y los nombres
    son texto;
  - **`paging.next`**: una URL que viene de fuera. Se validan su host y su ruta, y se quita de lo que se guarda;
  - **los archivos de `secretos/`**: los escribe una persona;
  - **la terminal del laboratorio**, que lee un modelo con cuenta del laboratorio (D-1);
  - **el simulado**, solo en pruebas y laboratorio.
- **Atacante relevante**:
  - **O1**: inyección por el nombre de una campaña o por el mensaje de error de Meta. No se imprime ni uno ni otro: en
    pantalla solo el código, y el detalle a la carpeta del workspace.
  - **O2**: una respuesta alterada. TLS hacia un host fijo, sin redirecciones, y la huella de los bytes junto a la
    consulta, la versión y la fecha. Es más fuerte que el export manual, pero Meta no firma sus respuestas.
  - **O3**: el sello de goma al conectar. El seco muestra permisos y cuentas, y conectar un workspace real no existe
    como opción.
  - **O4**: agotar los límites de la app. Espera con tope y sin bucles. Leer no cuesta dinero.
  - **O5**: dependencias. No entra ninguna (SDK y CLIs rechazados). La versión de la API va fijada, aunque Meta la sube
    sola cuando la retira (Gotchas).
  - **O6**: un token comprometido. Un solo permiso (o los que la sandbox exija), una sola cuenta, `appsecret_proof`
    obligatorio, desconexión y revocación. El agente A2A no lo tiene.
- **Controles**: los criterios de solo lectura, hosts, consultas derivadas, permisos exactos, solo ficticios, token
  que no sale, `appsecret_proof`, aislamiento y trazas, cada uno con su sabotaje en rojo.
- **Brechas que quedan abiertas a propósito**:
  - **El mismo usuario del sistema operativo lee `secretos/`**, y eso incluye al agente del laboratorio con su Bash. Lo
    cierra la regla `deny` de `settings.json`, un CDC aparte que se recomienda antes de guardar el token.
  - **El app secret vive en la misma máquina que el token**: `appsecret_proof` protege de un token que se fuga solo
    (un log, una captura), no de la máquina comprometida.
  - **Si el token del usuario del sistema no caduca**, su revocación depende de una persona. Medido en la fase 4: el
    panel deja elegir la caducidad al generarlo, y el laboratorio eligió 60 días (vence el 2027-02-10, según el
    depurador de tokens). La desconexión recuerda en pantalla que revocarlo antes lo hace una persona.
  - **Meta puede servir otra versión** al retirar la fijada. Se registra y se rechaza si la respuesta lo dice; si no lo
    dice, queda «no se puede saber».

### Evaluación de impacto / AISIA (control C4), ¿a quién dañamos sin atacante?

> Con la sandbox no entra ningún dato de un tercero. Construir y medir cabe en la AISIA firmada del 2026-11-29 más este
> C3. Usarlo con un cliente real **no**: espera la revisión de la AISIA de datos reales, que la fase 5 deja propuesta,
> sin firmar.

- **Partes afectadas**:
  - el laboratorio, con su app y su cuenta de negocio en Meta;
  - los clientes futuros: una conexión que existe invita a usarla con ellos, y D-2 se decidió justamente para que el
    laboratorio no maneje su token;
  - las agencias de marca blanca, si un día la conexión se abre;
  - Meta como tercero, cuyas condiciones de plataforma rigen el uso de lo que se lee.
- **Daño posible con el sistema operando bien**:
  - **«Conectado a Meta» se lee como «probado con datos reales».** La sandbox no entrega ni gasta: valida forma de las
    consultas, permisos, versión, errores y límites, no volumen ni cifras. El README y la evidencia lo dicen con esas
    palabras.
  - **Lo traído no es lo que bajaría el cliente**: columnas, atribución unificada o no, zona horaria de la cuenta, y
    cifras que Meta rehace después (refresco cada 15 minutos, conversiones que llegan tarde). El lote guarda cuándo y
    con qué consulta se trajo, y `verifica` reproduce sobre esos bytes. La equivalencia con el export queda como
    condición de la revisión de D-2.
  - **La tentación de probar con la cuenta de un cliente.** El código la rechaza y no hay bandera que la abra.
  - **Una semana mal cortada**: `time_increment=7` cuenta desde el inicio del periodo (por verificar). El CLI exige
    lunes a domingo en la zona de la cuenta, y si no cuadra, el lector rechaza en vez de leer mal.
- **Reversibilidad**: todo es lectura. Un lote traído se borra con constancia como cualquier otro, y desconectar borra
  el token. Revocarlo en Meta lo hace una persona. No hay terceros con datos dentro, así que no hace falta una vía de
  apelación de terceros. La del laboratorio es desconectar y revocar.
- **Decisión**: **mitigar**, solo para workspaces ficticios y la sandbox del laboratorio.

---

## Blueprint (Assembly Line)

> Solo fases. Las subtareas se generan al entrar a cada una con `/bucle-agentico` (mapear contexto real → generar
> subtareas → ejecutar). Al empezar: `npm --prefix tools/growth-nova run prueba` en verde (193 al 2026-12-08) y
> `npx tsc --noEmit` en la raíz, para partir de una base conocida.

### Fase 1: La puerta hacia Meta, sin red
**Estado**: hecha el 2026-12-08, en la rama `growth-nova/prp-026-meta`.
- `src/meta/consultas.ts`: la versión (`v27.0`), el host, la lista cerrada de rutas, parámetros y `fields`, y
  `peticionesDe` / `insightsDeConjunto`, derivadas de `consulta*()` y `CAMPOS_*`, con el periodo explícito (lunes a
  domingo con semanas). `huellaDeConsulta` no lleva el id de la cuenta.
- `src/meta/cliente.ts`: `urlDe` y `pide` (GET, lista cerrada, token en la cabecera, `appsecret_proof`, sin seguir
  redirecciones), `trae` (página por página con el cursor, nunca con la URL de Meta; páginas sin `paging`; tope de
  páginas y cursor repetido; versión servida y uso sin ids), límites (uno más largo que la espera máxima no se espera),
  token inválido sin reintento, y errores con estado y códigos, sin el mensaje de Meta. `permisosConcedidos` y
  `cuentasAlcanzadas` leen; compararlos con lo declarado es de la fase 2.
- `src/laboratorio/meta-simulado.ts`: la Graph API en `127.0.0.1` con la clínica sintética y 13 casos malos.
- `pruebas/meta-cliente.ts` (13) y la regla de estructura: solo `laboratorio/meta-cli.ts` y `meta-simulado.ts` importan
  `meta/`, con seis contrapruebas (el agente A2A entre ellas).
- 11 sabotajes del cliente, uno por regla, en rojo (ver Aprendizajes).
**Objetivo**: `src/meta/` (consultas derivadas, cliente de solo lectura, versión fijada, `appsecret_proof`, páginas
sin `paging`, límites y errores sin datos) y el Meta simulado en `127.0.0.1`, que sirve los sintéticos con la forma de
la Graph API y sus casos malos (campo de más, permiso de más, dos cuentas, página hacia otro host, redirección,
bloqueo por límite, token revocado, versión servida distinta y cuenta vacía).
**Validación**: cada sabotaje de los criterios de solo lectura, hosts, consultas derivadas y versión sale en rojo. La
lista de consultas coincide con `consulta*()` y `CAMPOS_*`. Ninguna prueba sale de `127.0.0.1`. L1 y la regla de que solo
`laboratorio/` importa `meta/`, con su contraprueba.

### Fase 2: Conectar y desconectar un workspace ficticio
**Estado**: hecha el 2026-12-08, en la rama `growth-nova/prp-026-meta-conexion`.
- `gn_conexiones` en la migración: RLS forzada en dos niveles, una sola vigente por workspace, el rol del laboratorio
  anota y desconecta (sin DELETE) y el agente no tiene ningún permiso. Un disparador impide tocar una desconectada.
  **Cambio frente al modelo de datos**: la constancia de la desconexión vive en la misma fila (cuándo, quién, quién
  confirmó, motivo y si el archivo del token estaba), no en `gn_constancias`, que es por lote.
- `src/pglite/conexiones.ts` (`AlmacenDeConexiones`), y `BaseAbierta.conexiones`.
- `src/meta/secretos.ts`: el secreto de la app en `secretos/meta-app.secreto` y el token en
  `secretos/<agencia>/<espacio>/meta.token`. Un archivo que no es regular, un enlace, de otro usuario, con permisos más
  abiertos que 600 (o una carpeta que 700) o sin forma de secreto no se lee. En pantalla, presencia y largo. El seco dice
  el comando `read -rsp` para guardarlo.
- `src/meta/permisos.ts`: `ads_read` y, solo para la sandbox, `ads_management` (pregunta 2; se quitó en la fase 5,
  H10). Lo concedido tiene que ser exactamente lo declarado, y la cuenta alcanzada, una sola y la declarada; la pantalla
  da conteos, sin nombres.
- `src/laboratorio/meta-cli.ts`: `anuncios-conecta` y `anuncios-desconecta`, en seco salvo `--aplicar
  --confirmada-por`. El seco no llama a Meta. Un argumento que traiga un secreto se rechaza. `credencialesVigentes`
  (para `trae`) exige la conexión vigente, el archivo del token y que su huella sea la de la conexión.
- El workspace `sandbox-meta`, ficticio, en Agencia Lumbre (pregunta 5). Los dos comandos, en el contrato
  (`superficies: []`).
- `pruebas/meta-conexion.ts` (11). «El token no llega a argv ni a environ» se prueba por construcción: ni `meta/` ni
  `meta-cli.ts` leen el entorno, lanzan procesos o leen `process.argv` (con su contraprueba).
- 15 sabotajes, en rojo.
**Objetivo**: `secretos/` con permisos verificados, `gn_conexiones` con su RLS y sus roles, el workspace
`sandbox-meta`, y `anuncios-conecta` y `anuncios-desconecta` en seco salvo confirmación, con permisos exactos, una sola
cuenta y constancia.
**Validación**: un workspace real no conecta. Un permiso o una cuenta de más no conectan. El canario del token no sale
por ningún lado (pantalla, trazas, base con WAL, detalle de errores, `cmdline`, entorno). El agente no lee
`gn_conexiones`. La conexión de A no sirve en B. Borrar el archivo detiene el siguiente `trae`.

### Fase 3: Traer un lote por el mismo camino que el export
**Estado**: hecha el 2026-12-08, en la rama `growth-nova/prp-026-meta-trae`.
- `anuncios-trae` (`traeDeMeta` en `meta-cli.ts`): la conexión vigente con su token, las consultas declaradas con el
  periodo explícito y, en la prueba A/B, las celdas y después los Insights de cada conjunto. `bytesDe` es la única forma
  de serializar lo traído: páginas sin `paging`, y `{celdas, insights}` en la prueba A/B. La carga es la misma
  función que la de `anuncios-carga` (`carga` con `traido`): mismos lectores, RF-102, RF-123 y huella de los bytes.
- **El origen va en el lote** (`gn_lotes`: origen, conexión, huella de la consulta, versión pedida y servida, y periodo;
  sin permiso de UPDATE). La entrega llega a él por su lote: **cambio frente al PRP**, que pedía el origen en el registro
  de entregas; duplicarlo ahí no agregaba nada. `anuncios-verifica` lo muestra por cada lote de la entrega, sin la cuenta.
- Una versión servida distinta detiene la carga (`version-servida-distinta`, un código nuevo de `LoteRechazado`).
- Una traza por llamada a Meta (`fetchConTraza`): `GET meta <clase de ruta>`, con método, estado, `t25.meta.version` y
  `t25.meta.uso` (dos claves nuevas de la lista cerrada). Nunca la URL.
- El simulado sirve todos los sintéticos (clínica, ventas, títulos y prueba A/B), cada uno en su periodo, y el caso de
  atribución mezclada.
- **Un arreglo en el lector**: `celdasDe` no aceptaba una lista de páginas (los Insights sí); ver Aprendizajes.
- `pruebas/meta-trae.ts` (8): las cuatro skills con la misma huella del export y del resultado, traídas o cargadas, con
  la contraprueba de un byte; el origen; RF-102, RF-123 y la versión; lo que no llega a Meta (sin conexión, sin el
  archivo del token, un workspace real, un periodo que no es de lunes a domingo); los límites; las trazas; las celdas
  paginadas, y el lazo de seis semanas traídas.
- 7 sabotajes, en rojo.
**Objetivo**: `anuncios-trae` para los tipos del análisis y del cerebro, con el periodo explícito y las semanas de lunes
a domingo, el origen, la consulta y la versión en el lote y en el registro de entregas, y los spans en la lista cerrada.
**Validación**: los mismos bytes cargados como export dan la misma huella del export y del resultado. RF-102, RF-123 y
la versión servida distinta detienen la carga. El lazo del cerebro corre seis semanas traídas del simulado. Las trazas
no llevan URL, token, cuenta ni nombres. Los límites no se convierten en bucle.

### Fase 4: Primer contacto con la sandbox, medido
**Estado**: hecha el 2026-12-12. Preparada el 2026-12-08 (#433). El 2026-12-12 el laboratorio hizo los pasos 2 a 5 en
el panel (la ruta medida, en Gotchas). El primer `--aplicar` no conectó porque Meta le agrega `public_profile` a todo
token (Aprendizajes); con la excepción en `main` (#435), `anuncios-conecta --aplicar --confirmada-por` conectó:
permisos exactos, una cuenta, `v27.0`. `evidencia/sandbox-meta.json` (8 llamadas, sin valores ni ids):
- **Permisos y cuenta**: exactos (`ads_read`, con `public_profile` aparte), y el token alcanza solo la sandbox.
- **Sin `appsecret_proof`**: rechazada, 400 con código 100, como suponía el simulado.
- **Token en `Authorization: Bearer`**: aceptado. **Versión servida**: `v27.0`, en `facebook-api-version`.
- **Consultas**: `semanas`, `clinica`, `conciliacion` y `componentes` aceptadas (200, una página, 0 filas). Meta no
  rechazó ningún campo, desglose ni nivel, pero sin filas no se ven los nombres de los campos devueltos. `prueba_ab`
  no se midió: la sandbox no tiene un estudio A/B que leer.
- **Uso**: en Insights llegan `x-fb-ads-insights-throttle` (0,01 a 0,02 % de la app) y `x-business-use-case-usage`, y no
  `x-app-usage`. El simulado mandaba lo contrario: se corrigió con su prueba y su contraprueba (Aprendizajes).
- **Caducidad del token**: 2027-02-10, los 60 días que eligió el laboratorio en el panel, confirmados con el depurador
  de tokens (anotada con `--caducidad`).
- **Sin medir, y por qué**: si `paging.next` lleva el token (`/me/permissions` con `limit=1` no paginó y los Insights
  vienen vacíos), el subcódigo de un token revocado (revocarlo mata el único) y el corte de `time_increment=7` (sin
  filas no se ve).
- `evidencia/sandbox-meta.ts` (`mideSandbox`): con el workspace conectado, mide permisos y cuenta, el rechazo sin
  `appsecret_proof` (con su código), el token en la cabecera, si `paging.next` lleva el token y, por cada consulta
  declarada, «aceptada» o el código con que Meta la rechaza, filas, páginas, nombres de campos, versión y uso. La
  prueba A/B se mide solo con `--estudio`. La caducidad del token no se mide (`/debug_token` pide el token de la app,
  fuera de la lista cerrada): se anota a mano con `--caducidad`, de lo que dice el panel.
- `pruebas/meta-evidencia.ts` (2), contra el simulado: mide lo que debe y no lleva valores, ids, token ni URL; un rechazo
  de Meta se anota con su código sin detener lo demás.
- El CDC de la regla `deny` (`GROWTH_NOVA_HOME` en `~/.growth-nova-lab`, decidido el 2026-12-08): el diff aplicado en
  esta rama y medido, **firmado por el laboratorio el 2026-12-09** (capa A basta). Vive en `BITACORA-CDC.md`, entrada
  del 2026-12-08 «`.claude/settings.json`: los agentes no leen ni editan…».
- **Los pasos del laboratorio, en orden** (el agente prepara y revisa; no pulsa nada en Meta):
  1. Firmar el CDC de la regla `deny` (hecho el 2026-12-09) y llevarlo a `main`; poner la carpeta principal al día y abrir una sesión nueva, que repite la prueba de `Read` negada sobre un
     archivo sin secreto. El token se guarda (paso 5) solo después.
  2. En el panel de desarrolladores de Meta: una app de tipo Business, con «Require App Secret» activado en la
     configuración avanzada de la app.
  3. La cuenta publicitaria sandbox de esa app. La documentación vigente ya no describe dónde se crea (Gotchas): si el
     panel no la ofrece, se dice y la fase 4 queda en el simulado (pregunta 4).
  4. En la configuración del negocio: un usuario del sistema con acceso solo a la cuenta sandbox, y su token para la app
     con `ads_read` (o lo que la sandbox exija, pregunta 2), anotando la caducidad que muestre el panel.
  5. El token y el secreto de la app, cada uno con el comando `read -rsp` que imprime `anuncios-conecta` en seco, en una
     terminal aparte. Nada pasa por el chat.
  6. El agente corre `anuncios-conecta` en seco, y con `--aplicar --confirmada-por` lo que el laboratorio confirme;
     después, `evidencia/sandbox-meta.ts`.
**Objetivo**: con los pasos del laboratorio en el panel de Meta hechos (comportamiento esperado, paso 0),
`evidencia/sandbox-meta.ts` corre cada consulta declarada contra la sandbox, con pocas llamadas, y registra lo que
Meta hace de verdad. Lo que la sandbox muestre distinto del simulado se lleva al simulado con su cita, y lo que no se
pueda validar se declara.
**Validación**: `evidencia/sandbox-meta.json` sin valores ni ids. Permisos exactos y una cuenta comprobados contra Meta.
La llamada sin `appsecret_proof` rechazada. Medidos la versión servida (o «no se puede saber»), la caducidad del token y
si `paging.next` lleva el token. Para cada consulta, «aceptada» o el código con el que Meta la rechaza. Una consulta
rechazada se corrige en su `consulta*()` y su lector, con su prueba, nunca en `meta/` aparte.

### Fase 5: Validación final
**Estado**: hecha el 2026-12-12. Entró con el #437, y H10 en la rama `growth-nova/prp-026-h10`.
- README de growth-nova: qué hace la conexión y qué no, qué valida la sandbox y qué no, los tres comandos, las pruebas y
  el cambio.
- `productos/growth-nova.json`: Meta en `terceros` con lo que recibe de la sandbox y con D-2 para un cliente real, y
  una línea más en `fuera`.
- La propuesta de AISIA, firmada el 2026-12-13 como anexo A de `.claude/gobernanza/AISIA-growth-nova-anuncios.md`. Se suma a la
  de datos reales, mantiene D-2 por omisión y deja seis decisiones (DM-1 a DM-6). Una salió de leer el código: los
  permisos y la cuenta se comprueban al conectar y no en cada `trae` (DM-4).
- **Revisor fresco (RNF-7)**, en un worktree aparte, sin red fuera de 127.0.0.1. La suite: 231/231 al empezar y al
  terminar. De 67 sabotajes, 61 en rojo y **6 en verde**. Cerrados, cada uno con su prueba y su contraprueba en rojo:
  - **H1 (confirmado)**: el token iba a cualquier puerto de 127.0.0.1 que dijera `--meta` (Aprendizajes). Ahora
    `gn_conexiones.host`, y el token va solo ahí.
  - **S18**: sin la cabecera de versión, el lote dice «no se puede saber» (caso `sin-version` del simulado).
  - **S50 y S51**: el tope de reintentos, con un 500 que no se repone y con la red caída: exactamente 3 llamadas.
  - **S59**: toda tabla `gn_*` lleva RLS y FORCE RLS.
  - **S63**: la regla de estructura sigue el cierre transitivo de los imports (el agente que importa `meta-cli.ts`
    también se ve).
  - **S65**: el patrón del entorno ve `process['env']` y un import de `node:process`.
  - **H8**: el canario del token y del secreto, de punta a punta por `trae`, `pide` y `verifica`.
  - **H9**: `conecta` y `trae` solo abren inquilinos del registro del repo. Uno de la carpeta del laboratorio que se diga
    ficticio no basta: esa bandera no la revisa nadie.
  - **H14**: la versión que dice Meta se valida; lo que no es una versión queda «no-reconocida» y detiene la carga.
  - **H10, decidido por el laboratorio el 2026-12-12**: `ads_management` ya no se declara. La pregunta 2 lo aceptó solo
    si la sandbox lo exigía, y la fase 4 midió que no. Declararlo da código 2 sin llamar a Meta, el contrato tampoco lo
    admite, y un token que lo traiga concedido no conecta (sobra 1). La conexión de la sandbox se hizo con `ads_read`
    solo y sigue vigente.
- **Abiertos, con su porqué**:
  - **H11, la constancia de desconexión no lleva conteos** (cuántos lotes se trajeron con la conexión): vive en la
    misma fila desde la fase 2 (cambio declarado). Va con DM-6.
  - **H12, la cuenta solo se mira al conectar**, las rutas de un conjunto o de un estudio no se atan a la cuenta, y `urlDe`
    valida los nombres de los parámetros, no sus valores: van con DM-4, antes de abrir a un cliente.
  - **H13, una paginación de `/me/...` con el id del usuario ya resuelto** da `PaginaFuera` (falla cerrado). Con más de
    25 permisos o cuentas, `conecta` no terminaría. No está medido (Gotchas).
**Objetivo**: sistema funcionando de punta a punta y documentado.
**Validación**:
- [x] `npm --prefix tools/growth-nova run prueba` y `npm run prueba:tools -- growth-nova` en verde, y `npx tsc --noEmit`
  en la raíz;
- [x] `npm run validate` completo tras el commit, incluidos `verifica:productos` y `verifica:inventario`;
- [x] README de growth-nova (qué hace y qué no, qué valida la sandbox y qué no, cómo se conecta y se desconecta) al día;
- [x] `productos/growth-nova.json`: Meta en `terceros` dice lo que recibe con la sandbox (las consultas de un token del
  laboratorio sobre una cuenta sin datos de nadie) y que con un cliente real sigue D-2;
- [x] una propuesta, sin firmar y fuera del registro, para la AISIA de datos reales: D-2 con la conexión construida y
  cerrada a ficticios, la evidencia de la fase 4 y las condiciones para abrirla;
- [x] revisor fresco (RNF-7): re-ejecuta pruebas y sabotajes de cero, y sus hallazgos se cierran con prueba y
  contraprueba;
- [ ] criterios de éxito cumplidos, y `project/growth-nova.md` al día.

---

## Preguntas abiertas para el laboratorio

> **Decididas por el laboratorio el 2026-12-08**: las siete, tal como las propone este PRP. La regla `deny` de la
> pregunta 7 sigue siendo un CDC aparte, que el laboratorio firma antes de guardar el token (fase 4).

1. **¿De quién es el token?** Propuesta: un usuario del sistema del Business del laboratorio, con acceso solo a la
   cuenta sandbox. Un token de usuario alcanza todas las cuentas de esa persona, y la conexión lo rechazaría en cuanto
   vea más de una.
2. **¿Y si la sandbox exige `ads_management`?** (la descripción de 2016 genera su token con ese permiso). Propuesta:
   aceptarlo solo para la sandbox, porque no entrega ni gasta. La conexión declara los permisos que la sandbox exige, la
   lectura sigue cerrada por código (GET y rutas cerradas), y una conexión de cliente real exigiría `ads_read` exacto. Si
   el laboratorio prefiere `ads_read` estricto y la sandbox no lo admite, la fase 4 queda en el simulado y lo dice.
   **Cerrada el 2026-12-12**: la sandbox no lo exige (fase 4), y el laboratorio lo quitó de lo declarable (H10).
3. **¿Dónde vive el token?** Propuesta: un archivo 600 en `GROWTH_NOVA_HOME/secretos/`, y en la base solo su huella.
   Alternativa: el sobre AES-256-GCM de la plataforma, extraído con versión menor. Protege si alguien copia la base, no
   del mismo usuario del sistema operativo.
4. **Si la sandbox no devuelve Insights**, que es lo esperable, ¿basta con validar forma, permisos, versión, errores y
   límites, y que los datos sigan en el simulado? Propuesta: sí. Sembrarla pide `ads_management` y una persona fuera de
   esta herramienta. Usar una cuenta real del laboratorio con gasto serían datos reales propios: otra decisión.
5. **¿En qué agencia vive el workspace de la sandbox?** Propuesta: `sandbox-meta`, ficticio, en Agencia Lumbre. Así la
   prueba de aislamiento tiene un vecino de la misma agencia, Tostadora Bruma, que no está conectado. En Turno 25, la
   casa, la regla de solo ficticios lo rechazaría si la casa no está marcada como ficticia.
6. **¿La evidencia contra la sandbox es un gate?** Propuesta: no. Necesita red y token, y el CI no los tiene. Se corre a
   mano, con fecha, y otra vez al cambiar de versión de la API. Volverla gate sería un CDC del padrón.
7. **¿El alcance de red nuevo del CLI del laboratorio cuenta como CDC?** Propuesta: no, porque no es un CLI impreso ni
   instalado ni configuración del agente. La regla `deny` sobre `secretos/` sí es CDC, y se recomienda firmarla antes de
   guardar el token.

---

## 🧠 Aprendizajes (Self-Annealing / Neural Network)

> Esta sección CRECE con cada error encontrado durante la implementación.

### 2026-12-08: la regla `deny` no protegía a la sesión que la escribió
- **Error**: con el diff aplicado en el `settings.json` del worktree, el `Read` de la sesión que lo aplicó siguió leyendo
  el archivo de prueba de `secretos/`. Esa sesión se abrió antes y en la carpeta principal. Guardar el token ahí, con la
  firma puesta, habría dejado la regla firmada y sin efecto donde más importaba.
- **Fix**: medir la regla en sesiones `claude -p` nuevas en el worktree, con los ajustes del proyecto y sin ellos
  (`--setting-sources`), y exigir en el CDC el orden: entrada en `main`, carpeta principal al día, sesión nueva con la
  prueba repetida, y recién entonces el token.
- **Aplicar en**: todo CDC de `settings.json`: medirlo en una sesión que de verdad cargue el archivo, y decir cuáles no.

- **Y se midió** (2026-12-09, con la regla ya en `main` y la carpeta principal al día): una sesión nueva no leyó dentro
  de `secretos/` y sí fuera; la contraprueba sin los ajustes del proyecto leyó los dos; y la sesión que trajo `main`
  también quedó protegida. La de antes no lo estaba porque la regla vivía en otra carpeta, no porque los ajustes no se
  recarguen.

### 2026-12-08: el hueco declarado de Bash era más angosto de lo que decía la propuesta
- **Error**: la propuesta decía que un `cat` o un `node -e` desde Bash seguían leyendo la carpeta, sin medirlo. Medido
  con Claude Code 2.1.327, el `cat` con la ruta escrita sale negado; el `node -e` que arma la ruta, no.
- **Fix**: la propuesta dice lo medido, con su contraprueba sin los ajustes del proyecto.
- **Aplicar en**: también lo que una propuesta declara que NO cierra se mide: un hueco mal descrito orienta mal el
  CDC que lo cerraría.

### 2026-12-08: `tsc | head; echo $?` medía a `head`
- **Error**: el `tsc --noEmit` de la raíz se corrió con su salida por `head`, y el código que se leyó fue el de `head`
  (0). En la fase 3 había un error (una bandera `s` de expresión regular en una prueba) y se leyó «limpio». En las
  fases 1 y 2 no hubo daño: el `validate` corre el mismo typecheck y salió en verde.
- **Fix**: la salida a un archivo y el código del propio `tsc`. Esa misma prueba usa `[\s\S]` en lugar de la bandera.
- **Aplicar en**: todo código de salida que se lea después de una tubería: el de la tubería es el del último comando.

### 2026-12-08: el lector de celdas no aceptaba una respuesta paginada
- **Error**: lo traído de la prueba A/B se rechazaba (`export-invalido`). `celdasDe` leía una página o una lista de
  celdas, y lo que llega de Meta es una lista de páginas. Los Insights ya pasaban por `filasDe`, que sí las acepta.
- **Fix**: `celdasDe` lee una lista de páginas como una sola. Lo cazó la prueba de «los mismos bytes, traídos o
  cargados»; una celda en una sola página da lo mismo que antes (prueba propia y sabotaje).
- **Aplicar en**: todo lector de una respuesta de Meta: aceptar la forma paginada, no solo la de un export bajado a mano.

### 2026-12-08: el título de una prueba prometía un caso que no corría
- **Error**: «sin conexión, sin el archivo del token o en un workspace real…» no probaba ningún workspace real. El
  sabotaje de quitar la regla habría quedado en verde.
- **Fix**: la prueba escribe un workspace real con su token y exige `SOLO_FICTICIOS_META`; el sabotaje sale en rojo.
- **Aplicar en**: al cerrar una prueba, leer su título contra sus aserciones.

### 2026-12-08: la hora pegada a una fecha volvió a tumbar `verify:gobernanza`
- **Error**: `Date.parse` con una hora ISO pegada al periodo, en `meta/consultas.ts`. El verificador la leyó como
  identificador de caso y el `validate` quedó en rojo. Estaba en los Gotchas de este PRP y en la memoria.
- **Fix**: `Date.parse(f)` con la fecha sola, que se lee en UTC.
- **Aplicar en**: antes de cada commit, además del `tsc`, `git diff --cached | grep -nE '\bT[0-9]{1,2}\b'`: lo que ese
  grep encuentra, el verificador también.

### 2026-12-08: el simulado borraba lo que la prueba tenía que ver
- **Error**: de 11 sabotajes del cliente, uno quedó en verde: poner el token en la URL. La prueba buscaba el token en
  las llamadas que anota el simulado, y el simulado quitaba `access_token` antes de anotarlas (para no guardarlo).
- **Fix**: la prueba mira las URLs que salen, con un `fetch` espía, y el simulado anota `tokenEnUrl` sin guardar el
  valor. Con eso, el sabotaje sale en rojo.
- **Aplicar en**: toda prueba de «no sale»: mirar en el punto por donde saldría, no en un registro que ya filtró.

### 2026-12-12: Meta agrega `public_profile` a todo token, y «exactamente lo declarado» nunca conectaba
- **Error**: el primer `anuncios-conecta --aplicar` contra la sandbox dio «permisos: sobran 1 · cuentas: 1». El
  depurador de tokens de Meta, con el token de usuario del sistema generado con solo `ads_read` marcado, dio
  `ads_read, public_profile`, tipo «System User». El panel no ofrece `public_profile` en la lista ni deja quitarlo, y el
  simulado no lo concedía: la regla de permisos exactos estaba probada contra un Meta que no existe.
- **Fix**: `IMPLICITOS_DE_META = ['public_profile']` en `meta/permisos.ts`, aprobado por el laboratorio el 2026-12-12:
  no cuenta de más ni sustituye a `ads_read`; cualquier otro de más sigue sin conectar (prueba con cuatro permisos). El
  simulado lo concede siempre, como Meta. Sabotaje: sin la excepción, 8 de 26 pruebas de Meta en rojo.
- **Aplicar en**: todo simulado de un tercero: lo que el tercero agrega sin pedirlo también se simula, o la regla más
  estricta pasa en verde contra algo que no existe.

### 2026-12-12: el comando para guardar un secreto no corría al pegarlo, y apuntaba a `/secretos`
- **Error**: pegado desde el chat a otra terminal, el comando de una línea se partió después del `>` (el 2026-12-09 y
  otra vez el 2026-12-12): error de sintaxis, nada guardado, nada filtrado. Y `comoGuardar` usaba `$GROWTH_NOVA_HOME`,
  que en esa otra terminal no está definida: la ruta habría quedado en `/secretos`.
- **Fix**: `comoGuardar` en dos pasos y líneas de 72 caracteres o menos, con `read` cerrando el paso 1 (un `read`
  seguido de más líneas pegadas se come la siguiente como si fuera el secreto) y la ruta como `"$HOME/…"`. La prueba
  del seco mide las tres cosas.
- **Aplicar en**: todo comando que una persona copia del chat: corto, sin variables que solo existen aquí, y lo
  interactivo al final de lo que se pega.

### 2026-12-12: el simulado mandaba la cabecera de uso que Meta no manda
- **Error**: el simulado respondía con `x-fb-ads-insights-throttle` y `x-app-usage` en todo 200. La sandbox, a un
  usuario del sistema y en Insights, mandó `x-fb-ads-insights-throttle` y `x-business-use-case-usage`, y no
  `x-app-usage`. El cliente lee las cuatro y solo espera ante un error, así que no hubo daño: las pruebas del uso
  pasaban contra una mezcla de cabeceras que Meta no manda.
- **Fix**: en Insights, el simulado manda las dos que mandó Meta. Fuera de Insights no se midieron, y no manda
  ninguna. La prueba de `trae` exige el uso del negocio y `app: null`; con el simulado de antes sale en rojo (1 de 13).
- **Aplicar en**: lo que un simulado no pudo leer en la documentación se mide en el primer contacto, y la prueba fija
  lo medido.

### 2026-12-12: el token iba a cualquier puerto de 127.0.0.1 que dijera `--meta`
- **Error**: el revisor fresco conectó contra un host y trajo con `--meta http://127.0.0.1:<otro>`: el proceso que
  escuchaba ahí recibió el token en claro y su `appsecret_proof`, un par que sirve tal cual contra Meta. Era otra forma
  de saltarse la regla `deny` sin leer el archivo, y no estaba declarada. El lote además entraba como «de Meta».
  Ninguna prueba lo veía: todas conectaban contra un simulado y traían de otro, que era justo el agujero.
- **Fix**: `gn_conexiones.host` guarda contra qué se conectó, y `credencialesVigentes` no lee el token si el host es
  otro. Una conexión sin host (la de la sandbox, anotada antes de la columna) es de Meta. Las pruebas que cambiaban de
  simulado ahora cambian el caso en el mismo (`cambia`). Prueba de punta a punta con dos simulados: el otro no recibe
  ni una llamada; sin la comprobación, en rojo.
- **Aplicar en**: toda credencial con un destino: el destino se guarda con ella y se exige al usarla, y una prueba que
  cambia de destino a mitad de camino es una señal, no una comodidad.

---

## Gotchas

- [x] **La sandbox no está en la documentación vigente** (404 el 2026-12-08). Lo publicado es de 2016 y una nota de
  2023 («Marketing API sandbox capability now re-enabled»): no entrega, no gasta, una por app, solo por la API (no por
  el Administrador de anuncios) y **la API de Insights no está soportada**. Lo esperable son Insights vacíos o
  rechazados. **Medido el 2026-12-12**: vacíos, no rechazados. Las cuatro consultas de Insights responden 200 con 0
  filas.
- [x] **Dónde se hace, medido en el panel el 2026-12-12** (el agente guió con capturas; el laboratorio pulsó):
  - La app: tipo Business, caso de uso «Create & manage ads with Marketing API», vinculada a un portafolio aparte. «Require
    app secret» y «Allow API Access to app settings» (apagado) están en App settings → Advanced → Security.
  - La sandbox: Use cases → Create & manage ads → Customize → **Tools** → «Sandbox Ad Account Management» → «New
    Sandbox Ad Account». En el nivel de desarrollo, una sola.
  - **Agregarla al portafolio por su id falla** («You don't have access to this ad account»). Se le da al usuario del
    sistema con el icono del **maletín** de esa fila («Connecting sandbox ad account to your business»), que solo
    ofrece usuarios del sistema ya creados. Después no aparece en sus activos asignados, pero el token la alcanza.
  - El usuario del sistema: rol Employee. Sin un rol en la app, el asistente del token dice «No permissions available»:
    se le asigna la app con acceso parcial, nunca «Manage app».
  - **La trampa**: en esa misma pantalla de Tools, «Get Access Token» genera un token de la persona, no del usuario del
    sistema, y avisa que revoca los permisos ya concedidos. El token se genera en la configuración del negocio →
    System users → Generate token.
  - «Revoke tokens» anula **todos** los tokens del usuario del sistema, no uno.
- [ ] **«Calls on ANY access level are against production data»**: la API no separa la sandbox de lo demás. Lo que
  separa es que el token solo alcance esa cuenta, y eso se comprueba con `/me/adaccounts` al conectar.
- [ ] **Un token de usuario con `ads_read` lee todas las cuentas donde esa persona tiene un rol**, no solo la sandbox.
- [ ] **`paging.next` es una URL completa y, en el ejemplo de paginación de la Graph API, lleva el token en la
  consulta.** Se quita `paging` antes de calcular huellas o guardar, nunca se registra una URL, y se sigue solo si el
  host y la ruta son los de la petición. La fase 4 no pudo confirmarlo: `/me/permissions` con `limit=1` no paginó y los
  Insights de la sandbox vienen vacíos. Sigue abierto, aunque el cliente nunca pide esa URL: pide la página siguiente
  con el cursor.
- [ ] **El token en argv sale en `/proc/<pid>/cmdline` y en `ps`**, y en el entorno lo heredan los hijos y `env` lo
  imprime: solo archivo.
- [x] **Fijar la versión no basta**: al retirarla, Meta sube la llamada sola a la siguiente. Se registra la servida si
  la respuesta la dice. Medido el 2026-12-12: la dice, en `facebook-api-version` (`v27.0`).
- [ ] **Sin `time_range`, Meta usa un periodo por omisión.** `trae` exige `--desde` y `--hasta`, y con
  `time_increment=7` el inicio tiene que ser lunes en la zona horaria de la cuenta (por verificar: la sandbox, sin
  filas, no lo deja ver).
- [ ] **Límites del nivel de desarrollo**: puntuación máxima 60 con bloqueo de 300 s, e Insights 600 por hora. La
  evidencia de la fase 4 hizo 8 llamadas (Insights al 0,02 % de la app como máximo), y ninguna prueba toca la red.
- [ ] **`verifica` no vuelve a llamar a Meta**: re-ejecuta sobre los bytes del lote. Meta rehace sus cifras después
  (refresco cada 15 minutos, conversiones tardías), y dos `trae` del mismo periodo pueden dar lotes distintos.
- [ ] **El Ads CLI oficial pide `ads_management` y `business_management`**, y `pp-meta-ads` imprime a la salida
  estándar y guarda SQLite local (CLI primero).
- [ ] **De la memoria del proyecto**: un módulo que se llame `prueba-*.ts` lo toma `verifica:gates` por prueba huérfana,
  y una hora ISO pegada a una fecha en el código la lee `verify:gobernanza` como id de caso. Las fechas `AAAA-MM-DD` se
  leen con `Date.parse`.
- [x] **Por medir en la fase 4** (el simulado sigue lo documentado o lo más común). Medido el 2026-12-12:
  - sin `appsecret_proof`, 400 con código 100, como se suponía (el cliente lo lee como «consulta»);
  - el token en `Authorization: Bearer`, aceptado (el cliente nunca lo pone en la URL);
  - la cabecera `facebook-api-version`, presente.

  Queda sin medir el subcódigo de un token revocado: revocarlo anularía el único token de la sandbox.
- [ ] **Antes de cada commit**, `npx tsc --noEmit` en la raíz: revisa `pruebas/`, que el `tsc` de la herramienta no ve.
- [ ] **`/me/permissions` y `/me/adaccounts` paginan con el id del usuario ya resuelto** (leído por el revisor fresco,
  sin medir): `paging.next` apunta a `/<id>/...`, no a `/me/...`, y `trae` lo rechaza como otra ruta. Falla cerrado:
  con más de 25 permisos o cuentas, `conecta` no termina. Con la sandbox (dos permisos, una cuenta) no pasa.
- [x] **Los informes asíncronos de Insights no entran** (decidido por el laboratorio el 2026-12-13). Son un POST a
  `/<objeto>/insights` que crea un `AdReportRun`, y la conexión es solo GET (anexo A de la AISIA). Meta dice «Try sync
  calls first and then use async calls in cases where sync calls timeout», sin umbral («There is no explicit limit»).
  Si `ads_read` basta para el POST no está documentado. Un informe tarda hasta una hora, su id vence a los 30 días, y la
  atribución por omisión que documenta el POST no es la del GET. En su lugar, el cliente reconoce «demasiado para una
  llamada» (100/1504018 y 2/1504038, tiempo agotado; 100/1487534, demasiados datos), no lo reintenta y pide un periodo
  más corto. Un lote cubre un solo periodo: unir tramos en un lote, todavía no. Se revisa si aparece con un cliente real.

## Anti-Patrones

- NO crear nuevos patrones si los existentes funcionan (el de la fuente Jira, `cargaLote`, la lista cerrada de trazas)
- NO ignorar errores de TypeScript
- NO hardcodear valores: la versión, los hosts y las rutas son constantes con su prueba
- NO omitir validación Zod en lo que responde Meta
- NO usar `service_role` en superficies de negocio (control C7: tiene BYPASSRLS)
- NO editar un skill o cambiar de modelo sin CDC (control C1)
- NO aceptar el token por argumento, por variable de entorno ni por el chat
- NO escribir una consulta a mano en `meta/`: sale de `consulta*()` y `CAMPOS_*`
- NO dar al agente A2A ni a un modelo acceso a la conexión
- NO abrir la conexión a un workspace real con una bandera: es un cambio de código con su AISIA

---

*PRP aprobado el 2026-12-08.*
