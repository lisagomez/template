# Soporte SAP: vista del experto, goal compilado

**Al día al:** 2026-11-16

> 20/10: goal compilado de la mesa de pruebas del experto SAP (worktree soporte-experto, rama soporte/vista-experto); el experto ingresa SUS casos; laboratorio alojado en Cloudflare (Access + Worker + Containers), no en local
>
> Su línea del índice decía: 20/10: worktree soporte-experto (mergeado en #279; desde el 25/10 en main sin rama, para desplegar); el experto ingresa SUS casos; laboratorio alojado en Cloudflare (Access + Worker + Containers); configura:deploy intacto; revisión 11 de la AISIA FIRMADA el 22/10 (`59f7f6f`); MERGEADA en #279 el 25/10; el worktree se queda para redesplegar; redesplegada con la conversación el 27/10 (`0591f5c124ea`); recorrido alojado 26/26 y 0 errores de consola (#290 y #292, 31/10); falta invitar al experto y decidir el simulador

El 2026-10-20 se compiló con `/goal-compiler` el goal de la **vista del experto** de Soporte SAP: spec en
`docs/goals/soporte-sap-experto.md` del worktree `.claude/worktrees/soporte-experto` (rama `soporte/vista-experto`, desde
`417bc57`, sin commit todavía). Ya tiene `npm ci`, `prepara:gate` y `.vercel/project.json` copiado de `soporte-vitrina`
(solo ids, sin `.env*`).

Decisiones del laboratorio de ese día:
- **El experto ingresa sus propios casos de uso** para validar la interacción con el agente.
- **El laboratorio deja de vivir en local.** El laboratorio propuso Cloudflare y se analizó. Lo recomendado y escrito
  en el spec: Access (identidad por correo con PIN; el JWT `Cf-Access-Jwt-Assertion` neutraliza las identidades
  elegibles) + Worker + Containers (GA desde el 13/04/2026; Workers Paid de US$5 al mes; disco efímero; ubicación con
  `jurisdiction = "us"`; Cloudflare ve el contenido).
- **Descartados**: el Hetzner de Hermes y el ERP (mismo root que producción); AWS EC2 (servidor que administrar, y habría
  que abrir la guarda de compose).

El laboratorio es **una imagen Docker portable**: reusa las guardas del `Dockerfile` de la app y la base OCR del
extractor (bookworm-slim por digest, Tesseract spa/eng), y se prueba con `docker run` en local ANTES de pagar.
Cloudflare solo pone la puerta (Worker, Access, almacén). `configura:deploy` NO se toca. Su fila `c3-ruta-deploy` se corrió el 20/10: verde sin sabotaje y roja con él. La vía
nueva lleva su propio candado en el script de deploy.

Por defecto, que el laboratorio puede cambiar: sin subidas propias y sin modelo. La revisión 11 de la AISIA y una nota
del C3 se firman ANTES de que el experto entre. El pago, con el costo medido delante.

**Why:** lo que sube es el laboratorio sintético, no el producto (este espera la AISIA §5); los dos motivos de la guarda
(identidad elegible y estado en memoria) se neutralizan, no se esquivan.

**How to apply:** si se retoma, empezar por la sección «EL LABORATORIO ALOJADO» del spec. El bloque `/goal` (2412
caracteres) quedó en el scratchpad de la sesión del 20/10. Patrón y gates como en [soporte-sap-vitrina-vercel](../project/soporte-sap-vitrina.md);
firmas según [firma-cdc-la-escribe-el-laboratorio](../feedback/firmar-un-cdc.md); push y PR según [push-y-pr-van-con-bang](../feedback/push-y-pr-van-con-bang.md).

**Estado al 20/10 (goal en curso, rama `soporte/vista-experto`, hasta `d52905e`, sin push):** la mesa construida y probada
en local. `docker run` de la imagen del commit: recorrido 10/10 y tras reinicio 1/1, 0 errores de consola, OCR dentro,
pico de 121–130 MiB, 824 MB (203 MB comprimida); instancia `basic` medida con `--cpus 0.25 --memory 1g` (OCR en 2,5–3,1 s).
Hay 23 filas nuevas en la matriz (16 probadas, verdes y rojas con su sabotaje; 7 brechas); la matriz entera dio 1 rojo
(`c3-ruta-declarada`: la ruta nueva va en `RUTAS_FUERA_DEL_BRIDGE` de `scripts/prueba-a2a.ts`), ya arreglado. El
validate con `--sigue` da 31 de 32: el rojo, `audita:secretos`, viene de la rama `estudio/dashboards` de otra sesión (hex
de 64 sin el prefijo `sha256:`), y la auditoría mira todos los objetos del repo. Esperando al laboratorio: el sí al pago,
la firma de la revisión 11 (`docs/goals/soporte-sap-AISIA-revision-mesa.md`, que se mueve con `git mv` a gobernanza) y la
configuración de Cloudflare (`docs/MESA-DEL-EXPERTO.md`). `~/mesa-wt` es un enlace al worktree, para los `!` cortos.
Hallazgos: wrangler con `image: ./Dockerfile` exige buildx (aquí no está), así que el guion sube con `containers push`;
`allowedHosts` no está documentado para HTTPS, así que la salida del contenedor quedó abierta y declarada; Containers no
ofrece la jurisdicción `us` (solo ENAM).

**21/10:** el laboratorio dio el sí al pago (Workers Paid) y entró a wrangler (OAuth, con `containers (write)`).
La lista de buckets de R2 respondió 10042, «enable R2 through the Dashboard»: R2 se activa en el panel antes de crear
el bucket. El token OAuth de wrangler no lee suscripciones (10000): que Workers Paid está activo lo dice el panel, no la API.
Mismo día: equipo de Zero Trust `laboratorio-sap` (en `~/.soporte-sap-mesa.env`, 600), bucket `mesa-del-experto` creado
con `-J us`, subdominio workers.dev cambiado a `laboratoriosap`. Primer despliegue del laboratorio (imagen `902d77670823`)
en `https://soporte-sap-laboratorio.laboratoriosap.workers.dev`: sin Access y sin secretos responde 404 en todo
(falla cerrada); el candado `access` en rojo, lo esperado. `containers push` dejaba la credencial del registro sin
cifrar en `~/.docker/config.json`: quitada, y el guion ahora hace `docker logout` al salir (`a0173c3`). El despliegue
corre en terminal aparte con `| tee ~/mesa-despliegue.log`, no con `!`. Falta: Access (paso 6), secretos, tokens, firma.
Access puesto en el Worker (scope All traffic, 24 h, políticas «Cloudflare account members» Allow + `mesa-pruebas` Service
Auth con los dos tokens); secretos `ACCESS_AUD`, `MESA_LABORATORIO`, `MESA_TOKENS`. Con los tokens: experto 200 en la
mesa y 404 en `/laboratorio`; laboratorio 200 en las dos; arranque en frío 3,8 s. El experto NO va en la política ni en
`MESA_EXPERTOS` hasta firmar la revisión 11. **Ojo al probar con Python:** Cloudflare responde 403 «error code: 1010»
(control de bots) a `Python-urllib`; parece un rechazo de Access y no lo es: probar con curl o el navegador. Los
comandos largos se parten al copiarlos del chat a la terminal: un guion de una línea (`bash ~/x.sh`) evita el error.
Secretos de R2 puestos; un contenedor encendido no ve secretos nuevos (503 «no tiene dónde guardar» hasta redesplegar).
Segundo despliegue (`a0173c3`) en verde. Primer recorrido alojado: 8/10. La retro por paso se perdía bajo el veredicto
(leer-cambiar-escribir sin fila; en disco daba 500): arreglado con una fila por caso en `mesa.ts` + prueba (`42b2b61`,
22/22). Los 3 errores de consola («script resource is behind a redirect») son de la prueba: Playwright no pone las
cabeceras del token en la descarga de `sw.js`. Tras desplegar, la primera petición dio 500 «container is not running».
**Cierre del 21/10 (rama hasta `e7539c5`, sin push):** tercer despliegue (`42b2b618c8f0`): recorrido alojado 10/10,
tras dormir 1/1 (arranque `2b7749f9`→`4ac46955`), matriz 311/311 (las 23 filas de la mesa ya en el documento), guía y
goal al día, `~/pr.md` con lo de Cloudflare. El validate en segundo plano lo mató Claude Code por memoria: falta correrlo
en primer plano. Faltan: firma de la revisión 11, invitar al experto (`mesa-personas` + `MESA_EXPERTOS` + redesplegar),
push y PR con `!`.

**22/10:** el laboratorio firmó la revisión 11 (la escribió con fecha 12/10, copiada de la revisión 10; se le señaló y la
corrigió a 22/10 con un `sed` por `!`) y la movió con `git mv` (deja `MM`: el `git mv` lleva la versión del índice, la
firma queda sin preparar; hay que `git add`). Commit `59f7f6f`, gobernanza 171/171. Faltan: invitar al experto, validate
en primer plano, push y PR.
**22/10, después:** `mesa-personas` (Allow, solo el correo del laboratorio por ahora) agregada al Worker junto a las otras
dos. El laboratorio hará de experto por lo pronto: con su correo (ya en `MESA_LABORATORIO`) usa la misma mesa y ve solo
SUS casos (los 7 de prueba son de los tokens), así que no hacen falta `MESA_EXPERTOS` ni redesplegar. Un correo en las
dos listas cuenta como laboratorio. Para el experto real: su correo en `mesa-personas` + `MESA_EXPERTOS` + redesplegar.
**22/10, la mesa abre en el navegador del laboratorio:** el primer intento con correo (One-time PIN, añadido a mano en
Integrations → Identity providers) dio «Not Found» de la puerta: `MESA_LABORATORIO` no tenía el correo con el que entró.
Se reemplazó, se redesplegó (imagen `59f7f6f5036e`, arranque `d4d3de56`) y abrió. Guía y goal al día en `d632e0f`.
El laboratorio prueba como experto; cuando tenga casos, leer su vista y resumir.
**25/10:** merge de `main` (#275-#278) en la rama (`0dc3507`; solo chocó INVENTARIO.md, regenerado). Validate 33/33 en
contenedor (árbol `85be61e03a10`, 939 s). PR listo en `~/pr-mesa.md` + `~/pr-mesa.sh`; falta el push y el PR con `!`.
**25/10: mergeado en #279** (`2561575`, CI 33/33). El worktree `soporte-experto` se queda: es desde donde se redespliega la
mesa (`.wrangler/`, `.vercel/`, `~/mesa-wt`); falta invitar al experto real.

**27/10: desplegada con la conversación** (revisión 14, parte 1): worktree `soporte-experto` en `0591f5c` (detached),
imagen `0591f5c124ea`, Worker versión `6cc51594`; lo corrí yo porque el laboratorio pegó el comando literal en el chat.
Antes, en local: `mesa-sin-salida.mjs` sobre esa imagen, 26/26 + conversación 12/12, nada sale. **Tras desplegar, el
primer recorrido alojado le pega al contenedor VIEJO** (casos con `laboratorio` = versión anterior) y se cae al enseñar
(el caso deja de estar vivo con el relevo): esperar ~5 min y comprobar la versión en los casos (lista sin textos con el
token del laboratorio, `?vista=laboratorio`). Recorrido alojado 25/26: el paso 14 («Corregidos» ≥ 1) NO puede pasar con
los tokens de prueba, porque el mapa excluye `por.prueba` (desde el 22/10; arreglo pendiente en el recorrido). Los
errores de consola «script resource is behind a redirect» son de la prueba (sw.js sin cabeceras del token).
Conversación alojada 7/7 con un script de un solo uso en el scratchpad (el recorrido de la conversación solo admite
identidad local): un caso con forma de correo pregunta «¿Lo hago?» y se rechaza con 400 al decir «Sí», no antes.

**31/10, el arreglo del recorrido MERGEADO en #290 (`4eb42ac`):** el paso 14 con los tokens de prueba ahora busca
«De prueba, aparte» en el nodo del experto (desplegado), y MIRO y la nota 3797111 se buscan con «Todos» y se reabren con
«Cambiar». Alojado 26/26 (29/10, contenedor dormido). El recorrido alojado se corre **una vez por contenedor despierto**
(el simulador guarda el periodo abierto en memoria); está en `docs/MESA-DEL-EXPERTO.md`. Pendientes: bloquear `sw.js`
en el modo `servicio` (los 9 errores de consola, otro PR), y que el laboratorio decida si un experto real puede compartir
el estado del simulador o si cada caso necesita el suyo. Rama borrada aquí y en GitHub.

**31/10, `sw.js` cerrado en #292 (`2181fcc`):** en el modo `servicio` el recorrido bloquea el service worker
(`serviceWorkers: 'block'`; en local se sigue registrando). Alojado, contenedor dormido: 26/26, **0 errores de consola,
salida 0**. Solo cambió la prueba: no hubo que redesplegar. Pendientes de la mesa, los dos del laboratorio: invitar al
experto real (su correo en `mesa-personas` + `MESA_EXPERTOS` + redesplegar) y decidir si el estado del simulador se
comparte o va uno por caso.

**15/11, dos fallos que vio el laboratorio en la mesa alojada, arreglados y redesplegados (#308, `062e1b5`):** el
explorador de la capa enlazaba «Soporte SAP» a `/soporte-sap` (el enchufe declara las pantallas del laboratorio local, y
la puerta solo sirve `/mesa/soporte-sap`): «Not Found». La capa acepta un `alcance` y la mesa lo fija por rol (al experto
tampoco se le ofrece «Laboratorio»). Y «Nuevo caso» no limpiaba el compositor. **Lección:** lo que un enchufe declara no
existe en cada despliegue; los pasos 27-29 del recorrido lo vigilan. Desplegada: imagen `062e1b59d906`, Worker
`4a0be8d5`; alojado 29/29 y 0 errores de consola; `mesa-sin-salida` en verde. El recorrido de la conversación pedía «5
casos» (solo pasaba tras `recorrido-mesa` en el mismo almacén): ahora cuenta los suyos (#310). **Adjuntos** (CSV,
.xlsx, PDF): leídos en el navegador y solo lo técnico (transacción, mensaje, objeto). La revisión 15 de la AISIA, con su
C3, la **firmó el laboratorio el 15/11**; mergeados en #309 (`4f1c433`) y desplegados (imagen `4f1c433ced6f`, Worker
`81fd5c51`). En línea solo se comprobó el texto nuevo del kit (3/3): **el recorrido alojado de 31 pasos, con el adjunto,
no se corrió** (el laboratorio pidió terminar); es lo primero al retomar. Conectar al SAP de un cliente: no, D6;
reabrirlo es PRP + AISIA. Los números de SAP Note no salen de un adjunto: el filtro trata siete cifras como dato personal.

