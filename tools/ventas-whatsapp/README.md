# @tu-scope/ventas-whatsapp (0.1.0)

Un vendedor con IA dentro del WhatsApp de una pyme: atiende, cierra el pedido, cobra con una liga y
le demuestra al dueño cuánto vendió cada anuncio. La plataforma además **vende o renta el número** y
**da de alta a la pyme con un BSP propio**. Fases 0 a 3, **en el laboratorio**: todo corre contra un
simulador fiel de Meta, sin un número real.

## Qué hace

- **Canal (fase 0)**: el webhook de la Cloud API con la firma `X-Hub-Signature-256` sobre el cuerpo
  crudo, el 200 inmediato con una **cola durable** detrás (lo que se acusó no se pierde si el proceso
  se cae) y la idempotencia por `wamid`. También calcula la ventana de 24 h, la entrada gratis de los
  anuncios Click-to-WhatsApp (hasta 7 días) y el precio de cada mensaje según las reglas del 1/oct/2026.
- **Coexistencia**: el eco del dueño que contesta desde su celular calla al agente en ese chat.
  Además ingiere el historial y pausa al negocio si se desconecta (`PARTNER_REMOVED`).
- **Agente (fase 1)**: acotado al negocio.
  - Las barreras van antes y después del modelo: inyección, temas ajenos, precio o existencias
    inventados, identidad, fuga de instrucciones y ligas ajenas.
  - El precio y las existencias salen solo del catálogo.
  - Pasa la conversación al dueño si hay una queja, un monto alto, dos fallos de comprensión, se
    agota el presupuesto o el cliente pide una persona.
  - Contesta con pocos mensajes ricos: botones, carrusel y Flows.
- **Comercio (fase 2)**:
  - catálogo desde la hoja o el CSV de la pyme;
  - carrito nativo (`order`);
  - Flows dinámicos cifrados (entrega, checkout con RFC, reservación) y uno estático (calificar lead);
  - liga del procesador de pagos, pago idempotente y conciliación.
- **Atribución (fase 3)**:
  - toma el `ctwa_clid` del primer mensaje y lo reporta como `LeadSubmitted` y `Purchase` por la
    Conversions API **una sola vez** (ledger);
  - atribuye las etiquetas orgánicas (`[QR-MESA]`…) y crea enlaces cortos y QR;
  - compara contra `automatic_events`;
  - arma el tablero de ROAS y el costo real por conversación (Meta + IA).
- **A2A**: los seis dominios usan el modelo de A2A desde el día uno. `pedidos` y `atribucion`
  pueden correr como agentes A2A reales (SDK oficial) detrás de una pasarela multi-inquilino, con
  Agent Card firmada.
- **Multi-inquilino**: cada pyme ve, gasta y atribuye solo lo suyo, y se prueba.
- **Frontera del número**, antes del agente:
  - 20 mensajes en 10 min por contacto;
  - pasados 40 contactos nuevos en una hora, los siguientes reciben una sola respuesta de cortesía, sin
    modelo y sin llegar a la bandeja; los clientes de antes siguen atendidos;
  - pasados 400 mensajes en una hora, el agente sigue con respuestas fijas y traspasos, sin modelo;
  - lista de bloqueo del dueño, que queda en la cadena de hashes.

  Los límites se ajustan por pyme y hoy son ficticios.
- **Optimización de respuestas y costos**:
  - un enrutador determinista antes del modelo: saludo, catálogo, producto, FAQ, reserva y despedida
    no gastan tokens;
  - no hay segunda llamada si la herramienta ya da la respuesta;
  - los mensajes de un turno se compactan.

  Medido en A/B sobre el mismo día con cola larga: −86 % de tokens, con la misma resolución y
  conversión.
- **Cronómetro de ventanas**: por conversación dice cuánto queda de las 24 h y de la entrada gratis,
  y qué costaría el siguiente mensaje. Avisa al dueño, una vez por ventana, cuando una conversación
  que lleva él cierra en menos de 2 h.
- **Trazabilidad con cadena de hashes** por inquilino:
  - mensajes, tareas A2A (con `tenant`, `contextId` y `taskId`) y acciones del dueño;
  - huellas HMAC y seudónimos, sin datos personales; el seudónimo y el id de conversación llevan el
    inquilino dentro, así que la misma persona no se enlaza de un negocio a otro;
  - anclaje con raíz de Merkle firmada (Ed25519) guardada aparte;
  - detecta alteraciones, borrados y reescrituras.
- **A2A por propósito**: los tokens acotan dominios y skills (una agencia solo lee el reporte de ROAS).
- **Números como línea de negocio (N-01)**, para la pyme que no trae número:
  - **venta** (la línea a nombre de la pyme, que se la lleva si se va) o **renta** (un número del
    pool, con la portabilidad dicha antes de venderlo);
  - el alta en Meta completa: código por SMS o voz, verificación, registro con PIN de dos pasos y
    nombre visible, con los límites de Meta (2 números sin verificar el negocio, 10 registros en
    72 h, número en la app de consumo);
  - **cuarentena de 90 días** antes de reasignar un número liberado, calidad del número con aviso en
    rojo, y el cobro del mes (la renta paga el pool entero).
- **BSP propio (N-02)**: da de alta a la pyme en nuestra app de Meta por Embedded Signup.
  - Ata cada alta a una **liga firmada** que vence y sirve una vez, y solo acepta el mensaje si viene de
    facebook.com (más estricto que la muestra de Meta).
  - Lee el mensaje de la ventana en la forma de Embedded Signup v5: la Messaging account (el antiguo id de
    la WABA), la cuenta de WhatsApp aparte y si el número sigue en la app de WhatsApp Business.
  - Canjea el código (vive 5 min) y guarda el token de negocio en el custodio, nunca en el inquilino, y
    solo después de que Meta acepte que la WABA es suya.
  - Suscribe la WABA, comparte la línea de crédito (Solution Partner) y registra el número. La ventana de
    Meta ya no termina sin número: si la pyme no trae uno, el del pool se le reserva antes, con su liga,
    y al volver se comprueba con Meta que escribió ese y no otro.
  - Factura el mes por pyme en las dos modalidades (Tech Provider: Meta le cobra a la pyme; Solution
    Partner: nosotros, con margen y tipo de cambio) y concilia contra la factura de Meta.
  - Al tope de crédito frena solo el marketing y deja la decisión a una persona. La baja revoca el
    acceso y le deja a la pyme su WABA y su número.
- **Modo agencia** (spec 036, construido contra el simulador; antes del primer cliente real faltan las firmas y
  lo demás que la spec pone fuera del código): una agencia opera
  los bots de sus clientes, cada uno con su portafolio, su cuenta y su número, y como Tech Provider
  aunque el BSP opere a otros como Solution Partner.
  - No da de alta giros de salud, finanzas ni alcohol, y respeta el límite de Meta de 10 altas nuevas
    en 7 días móviles: dice cuándo se libera el siguiente lugar.
  - El bot enciende solo con todo registrado: coexistencia con la app de WhatsApp Business, contrato
    de encargado, aviso de privacidad que nombra al asistente con IA, horario de atención con su zona
    y, con el modelo real, el compromiso del proveedor de no entrenar. De cada documento guarda quién,
    cuándo y su huella.
  - Sin método de pago avisa al 80 % del cupo de servicio gratis. Si Meta deja de entregar por falta
    de pago (131042), pausa el bot sin reintentar, y toda pausa le dice al cliente que conteste desde
    su teléfono.
  - El traspaso lo contesta el cliente en su app, nunca la agencia: se le avisa por fuera del chat con
    el motivo y el nombre y los 4 últimos dígitos del contacto, sin texto de la conversación. Fuera de
    su horario (con su zona horaria), quien escribe sabe a qué hora le contestan; a los 15 minutos de
    horario sin respuesta se le recuerda una vez, y ninguna si ya contestó desde la app.
  - El texto de las conversaciones se borra a los 30 días y quedan las cifras; la ficha de cada contacto
    guarda nombre, preferencias de una lista cerrada y su último pedido, y se borra a los 6 meses sin
    escribir o cuando la persona pide que la olviden. Cada conversación empieza diciendo que contesta
    el asistente automático del negocio.
  - Cada persona de la agencia ve solo a los clientes que tiene asignados (para los demás, «no existe»),
    y cada acceso queda en la cadena del cliente. Marca respuestas con un motivo de lista y propone
    correcciones, que crean una versión candidata solo en ese cliente. Cada respuesta guarda la versión
    del bot que la dio, y las cifras salen por versión, sin texto.
  - Un cambio del bot enciende solo si pasa los casos de ese cliente y los comunes, y con la aprobación
    que pide lo que toca, que calcula el código: un ajuste, cualquiera asignada; un precio u horario,
    el cliente; un cambio de comportamiento, otra persona. Volver atrás y frenar un tema son al
    instante. Un tema frenado se reconoce aunque lo pregunten con otras palabras: lleva sus formas de
    nombrarlo, y el bot revisa también lo que iba a contestar. El catálogo que sube el cliente pasa
    también por sus casos.
  - Un caso sale de una conversación sin nombres, teléfonos, correos, direcciones ni folios, y solo
    con la confirmación de una persona; se queda en su cliente. Un caso común es sintético, y si repite
    8 palabras de una conversación guardada se rechaza sin decir de cuál.
  - Al cerrar cada mes, el cliente recibe cuántos mensajes salieron en su nombre, cuántos fueron gratis
    y por qué, cuánto le cobrará Meta y los ajustes que se encendieron. Cada cifra que depende de algo
    no verificado lo dice.
  - Cuando un cliente se va, el bot calla y se le avisa; recibe un archivo con sus fichas y sus cifras,
    y al entregarlo se borra todo lo demás. Queda una constancia firmada, sin datos personales. Su
    número, su cuenta y su portafolio se quedan con él.
- **Custodio de los tokens (P-02)**: el único que abre el token de negocio de un cliente, y el que llama a
  Meta con él. Lo decidió el laboratorio el 2026-12-28: en Cloudflare, el custodio envía y el token del
  usuario de sistema vence a los 60 días.
  - La app pide envíos y altas y nunca recibe un token: del canje recibe una referencia (`custodio:p:…`) y de
    la bóveda, otra (`custodio:waba:…`). Contra Meta, la app no arranca sin custodio ni con tokens en el
    entorno.
  - Cada token va cifrado (AES-GCM) en su propio compartimento, con el nombre del compartimento como dato
    asociado: un sobre copiado a otro cliente no abre. Cada apertura queda registrada sin el token ni el
    mensaje, y la baja borra el compartimento.
  - Guarda también la llave de los seudónimos, aparte: la app pide el seudónimo de quien escribe y no puede
    recalcularlo.
  - El mismo núcleo corre en el proceso (laboratorio, contra el simulador) y en un Worker de Cloudflare con
    un Durable Object por cliente (`custodio/worker.mjs`, con su configuración en `custodio/wrangler.toml`).
  - Una **puerta de prueba** (2026-12-29), cerrada por omisión: con ella la administración siembra el token temporal
    del número de prueba de Meta, que vence a las 24 h. Abierta, no entra ningún cliente real, y con uno guardado no
    se usa. Se abre solo desplegando con `--var CUSTODIO_PUERTA_PRUEBA:1`.
- **Laboratorio de negocio**: roadmap de costos (ficticio, con presupuesto del piloto) y roadmap de
  conversaciones-plantilla. Los dos se generan del código y una prueba impide que el papel diverja.

### Qué no hace (a propósito)

- **No conecta un número real.** Sin C3 y C4 firmados (`piloto/`), la app solo habla con el
  simulador local: ni la Graph API ni un BSP con otro dominio.
- **No le pasa al proveedor de IA el teléfono de quien escribe.** Al modelo va una vista: cada
  herramienta declara qué campos ve (el pedido sale sin teléfono, dirección ni RFC), y el número que
  la persona teclee sale como «[su número]».
- **No gasta en un LLM.** El agente corre con un modelo simulado. El real (`modeloCompatibleOpenAI`)
  responde «no medido» hasta que haya llave, el CDC del routing y la firma.
- No cobra por su cuenta: un pedido sobre el umbral o un pago que no cuadra pasan al dueño.
- No hace marketing masivo ni plantillas de marketing: solo mensajes de servicio y utilidad. Una
  plantilla que no está registrada, o que no es de utilidad, o que no tiene un pedido o una cita de la
  conversación detrás, no sale.
- No es la plataforma multi-pyme de la fase 4 ni el multipaís de la fase 5. La arquitectura no las
  impide, pero no están construidas (`piloto/REPORTE.md`).
- **No guarda todavía ningún token real.** El custodio corre desde el 2026-12-29 en la cuenta de Cloudflare
  `t25-custodio` del laboratorio (cuenta 4 de `docs/CLOUDFLARE-PANEL.md`), solo para el número de prueba de
  Meta, con el que se probó el envío el 2026-12-30. Un token de cliente pide antes las cinco condiciones del
  Anexo A de la AISIA del borde.
- **No da de alta pymes reales ni comparte crédito real**: el BSP y la línea de números corren
  contra el simulador. Falta ser Tech Provider y elegir proveedor de números (`piloto/`, P-09 y P-10).
- No reasigna un número liberado antes de su cuarentena, aunque sobre presupuesto: los clientes del
  dueño anterior siguen escribiendo a ese número.
- No corta el servicio de una pyme al llegar al tope de crédito: frena el marketing y avisa.
- No usa TypeSafe (descartado, D-01): del producto solo se tomó el patrón del enrutador con umbrales
  en código.

## Casos de uso

- **El laboratorio decide si el vendedor está listo para una pyme piloto**: abre
  `/laboratorio-ventas-whatsapp`. Ahí ve cada caso con su estado (pasa o no medido), las compuertas
  de las fases 0 a 3 con la naturaleza de cada cifra y una conversación de punta a punta por pyme
  con sus costos.
- **El dueño de la pyme atiende lo que el agente le pasó**: en `/ventas-whatsapp` ve la bandeja,
  toma la conversación, contesta y la devuelve al agente. También ve cuánto vendió cada campaña y
  cada QR.
- **Un cliente llega por un anuncio de tacos un martes en la noche**:
  1. recibe el menú en un carrusel;
  2. arma su carrito y llena la dirección en un Flow;
  3. paga con la liga;
  4. el dueño ve la venta atribuida a su campaña, y Meta recibe un solo `Purchase`.
- **Una taquería sin número de WhatsApp Business**: entra por Embedded Signup sin número, la
  plataforma le asigna uno del pool, lo verifica y lo registra, y ese mismo día recibe pedidos. Si
  un año después se va, el número entra a cuarentena (renta) o se lo lleva (venta).
- **El laboratorio cierra el mes como BSP**: factura a cada pyme la cuota, lo que cobró Meta con su
  margen (Solution Partner) y sus números, y ve qué WABA no cuadra con la factura de Meta.
- **Cambiar de BSP o de procesador**: el transporte (`ClienteGraph`), el alta (`GraphBsp`) y el cobro
  (`ConectorPagos`) se inyectan. Con el BSP propio o con uno ajeno (Kapso), se cambia el adaptador y
  no la app.

## Requerimientos de infraestructura

- **Runtime**: Node ≥ 22.18 (las pruebas corren `.ts` sin cargador). El núcleo no tiene dependencias
  npm. La entrada `./a2a` pide `@a2a-js/sdk` 1.1.0 como peer opcional.
- **Dependencias del sistema**: ninguna. Playwright y Chromium solo para `e2e/capturas.mjs`.
- **CPU, GPU y memoria**: sin GPU.
  - Procesamiento propio por mensaje: p95 2.3 ms y máximo 48 ms, medido en el laboratorio (WSL2) sin
    el modelo real ni la red de Meta.
  - Acuse del webhook por HTTP: p95 6.2 ms.
  - Memoria: no medido.
- **Servicios externos**:
  - la Graph API de Meta (Cloud API, Conversions API, Embedded Signup y, como Solution Partner, la
    línea de crédito);
  - un proveedor de números (SIM o virtuales mexicanos) con un buzón donde llegue el código;
  - un procesador de pagos con ligas y webhook firmado;
  - un proveedor de LLM;
  - Cloudflare para el custodio: Workers y Durable Objects (de 0 a 5 USD al mes), en la jurisdicción de
    Estados Unidos.

  En el laboratorio, todos son simuladores locales.
- **Variables de entorno**: el núcleo no lee ninguna. La app lee `VENTAS_WA_APP_SECRET`,
  `VENTAS_WA_VERIFY_TOKEN`, `VENTAS_WA_FLOW_SECRET`, `VENTAS_WA_FLOWS_LLAVE`, `VENTAS_WA_GRAPH_URL`,
  `VENTAS_WA_TOKENS` (solo contra el simulador), `VENTAS_WA_CUSTODIO_URL`, `VENTAS_WA_CUSTODIO_CREDENCIAL`,
  `VENTAS_WA_PAGOS_URL`, `VENTAS_WA_PAGOS_SECRETO`, `VENTAS_WA_PANEL_TOKENS`,
  `VENTAS_WA_DOMINIOS_LIGA`, `VENTAS_WA_LABORATORIO`, `VENTAS_WA_C3_C4_FIRMADOS`,
  `VENTAS_WA_A2A_LLAVE`, `VENTAS_WA_A2A_SECRETO`, `VENTAS_WA_TRAZA_LLAVE`, `VENTAS_WA_ANCLA_LLAVE` y
  `VENTAS_WA_DATOS`. El Worker del custodio lee sus secretos (`CUSTODIO_LLAVES`, `CUSTODIO_LLAVE_SEUDONIMOS`,
  `CUSTODIO_CREDENCIAL_APP`, `CUSTODIO_CREDENCIAL_ADMIN`, `META_APP_ID`, `META_APP_SECRET` y, si se usa,
  `META_TOKEN_SISTEMA` con `META_TOKEN_SISTEMA_VENCE`): la lista con su forma está en `custodio/worker.mjs`.
  `CUSTODIO_PUERTA_PRUEBA` abre la puerta de prueba: se pasa solo al desplegar para la prueba (`--var`), nunca
  en `wrangler.toml`.
- **Almacenamiento**: el almacén se inyecta. Hay uno en memoria (pruebas) y otro en un archivo JSON
  con una cola en carpeta (la app, en `.datos/ventas-whatsapp/`, fuera de git). El esquema para
  Postgres/Supabase con RLS es una **propuesta validada en efímero y no aplicada**
  (`migraciones/`).
- **Salida del perímetro (C4)**: en el laboratorio, nada sale. En el piloto saldrían:
  - a Meta: mensajes, catálogo y eventos de conversión con `ctwa_clid`, sin datos personales en el
    evento;
  - al procesador: monto y referencia;
  - con el BSP propio, nada nuevo sale: el token de negocio entra (al custodio) y el cobro de Meta
    llega en su factura;
  - al custodio en Cloudflare: los tokens, cifrados, y de paso hacia Meta el texto de cada envío con el
    teléfono de destino, que no se guarda. Pide revisar la AISIA del borde, que hoy cubre solo datos de
    prueba;
  - al proveedor de LLM, el texto del cliente. Esto es una decisión abierta (P-04): seudonimizar
    antes y firmar la AISIA.

## Uso

```ts
import { creaVendedor, clienteGraphMultiInquilino, conectorPagosHttp, modeloSimulado } from '@tu-scope/ventas-whatsapp';
import { almacenArchivo, colaEnArchivo } from '@tu-scope/ventas-whatsapp/almacen-archivo';

const vendedor = creaVendedor({ almacen, graph, pagos, modelo: modeloSimulado(), secretos, llavePrivadaFlows, dominiosLiga, colaDurable });
vendedor.webhook.recibe(cuerpoCrudo, firma); // → { status: 200 } en microsegundos; el agente trabaja detrás
```

La app de este repo lo monta en `src/features/ventas-whatsapp` (rutas bajo `/api/ventas-whatsapp`).
El laboratorio en proceso (`creaCircuito`, `correAdversarial`, `mideLaboratorio`, `transcribe`)
está en `./laboratorio`, y los simuladores de Meta (con el alta de números y Embedded Signup) y del
procesador en `./simulador`.

```ts
import { creaBsp, creaGestorNumeros, bovedaEnMemoria, leeEventoSignup } from '@tu-scope/ventas-whatsapp';

const numeros = creaGestorNumeros({ pool, meta: registroDeMeta, buzon, reloj, pin });
const bsp = creaBsp({ graph: graphBsp, boveda, almacen, reloj, modalidad: 'tech_provider', pin, numeros });
await bsp.completa({ inquilinoId, code, recibidoEn, evento: leeEventoSignup(mensaje)!, perfil, telefonoVisible });
```

### Rotar llaves y credenciales del custodio

Cada cuánto lo decide el laboratorio; la propuesta es una vez al año y ante cualquier sospecha.

1. **La llave maestra.** Se agrega la versión nueva como `activa` en `CUSTODIO_LLAVES`, sin quitar la vieja, y
   se despliega. Con la credencial de administración se llama `recierra`, que vuelve a cerrar cada sobre con la
   nueva. Si responde `sinAbrir: []`, se quita la vieja y se despliega otra vez.
2. **La credencial de la app.** La nueva va en `CUSTODIO_CREDENCIAL_APP_SIGUIENTE` y se despliega: mientras
   tanto valen las dos. Se cambia `VENTAS_WA_CUSTODIO_CREDENCIAL` en la app, la nueva pasa a
   `CUSTODIO_CREDENCIAL_APP` y se quita la siguiente.
3. **La llave de los seudónimos.** Rotarla cambia todos los seudónimos: la cadena vieja se queda con los de
   antes. Solo ante un incidente.
4. **El token del usuario de sistema.** Vence a los 60 días, y `estado` avisa una semana antes. Se genera uno
   nuevo en Business Suite y se actualizan `META_TOKEN_SISTEMA` y `META_TOKEN_SISTEMA_VENCE`.
5. **El token de negocio de un cliente.** Meta no documenta que venza ni cómo revocar uno solo. Si se filtra,
   se da de baja al cliente y se le da un alta nueva. Revocar todos los tokens del usuario de sistema corta a
   todos los clientes a la vez.

## Pruebas

`npm run prueba` corre 219 pruebas en unos 25 s. También entran en el `validate` de la raíz por
`prueba:tools`. Cubren:

- canal, ventanas y costo;
- agente, con 200 conversaciones adversariales;
- traspaso;
- comercio;
- Flows;
- atribución;
- A2A;
- aislamiento;
- coexistencia;
- robustez;
- esquema en PGlite;
- el laboratorio;
- optimización A/B;
- cronómetro;
- trazabilidad;
- roadmaps;
- números (alta, límites de Meta, cuarentena, cobro);
- BSP (Embedded Signup, crédito, baja, factura y conciliación);
- alta segura (liga, origen, WABA ajena, persistencia);
- frontera del número (granja, ráfaga, bloqueo);
- custodio de los tokens (P-02): un alta, un envío y una baja sin que la app vea un token, por el proceso, por
  HTTP y por el Worker con Durable Objects de prueba; el sobre que no abre en otro compartimento, con otra
  llave o alterado; el registro de aperturas sin token ni mensaje; la rotación de la llave maestra y de la
  credencial; el seudónimo con la llave del custodio; el token de sistema de 60 días; la guarda que no
  deja arrancar contra Meta sin custodio o con tokens en el entorno; y la puerta de prueba (cerrada por
  omisión, solo la administración siembra, ningún cliente real mientras está abierta, 24 h);
- modo agencia: lo que fugaba (modelo espía, seudónimo por cliente, plantillas, guarda del canal), el
  alta y encendido (una prueba por requisito, de RF-97 a RF-107, y RF-157: sin horario no enciende) y
  los traspasos al teléfono del cliente (RF-108 a RF-111, con el horario en su zona) y lo que se guarda
  (RF-129 a RF-136 y RF-139: borrado a 30 días, ficha, olvido y aviso de asistente), la revisión
  (RF-112 a RF-118: asignación, cadena de accesos, marcas, versiones y cifras por versión) y el
  laboratorio con su aprobación (RF-119 a RF-128 y RF-144 a RF-156: casos, desidentificación, filtro
  de 8 palabras, tipos de cambio, quién aprueba, vuelta atrás y freno de tema, también dicho con
  otras palabras), el informe del mes (RF-140 y RF-147), la salida del cliente (RF-142 y RF-143:
  baja, archivo, borrado y constancia firmada), el recorrido de punta a punta de la spec con dos
  clientes y un contacto que escribe a los dos, y la cobertura: cada RF de RF-97 a RF-157 nombrado
  por una prueba. El esquema propuesto, con las tablas del modo agencia, se valida en PGlite.

La evidencia por HTTP con la app construida y las capturas salen de
`npm run build && node tools/ventas-whatsapp/e2e/capturas.mjs`.

## Del documento fuente

`docs/INVESTIGACION-ventas-ia-whatsapp.md` (la investigación del laboratorio) y el spec del goal,
`docs/goals/ventas-ia-waba.md`. Lo que falta para el piloto está en `piloto/`:
- los borradores de C3 y C4;
- la propuesta de CDC del routing;
- las decisiones abiertas y las descartadas;
- los casos de A2A por propósito;
- la revisión del grafo;
- los roadmaps de costos y de conversaciones;
- el reporte.

El grafo del producto está en `docs/grafos/ventas-ia-waba.json`, y los roadmaps se regeneran con
`node tools/ventas-whatsapp/e2e/genera-roadmaps.mjs`.
