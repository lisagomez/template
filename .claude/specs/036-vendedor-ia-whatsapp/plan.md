# Plan 036 — Vendedor con IA en WhatsApp para pymes: el laboratorio (fases 0 a 3) y el modo agencia

> **Enmienda del 2026-12-26, modo agencia: aprobada por el laboratorio el 2026-12-26.** Cierra el CÓMO de
> RF-97 a RF-156 y lleva el C3 del modo agencia, en borrador y sin firmar. Va al final, en «Modo agencia»; lo que
> sigue de este bloque es el plan retroactivo del 2026-12-25 y no cambia.
>
> Cierra el **CÓMO** de [`spec.md`](./spec.md). Es un plan **retroactivo**: describe lo que entró a `main` por el
> #195 y el #198 (2026-10-01), con las decisiones y su porqué tal como las cuenta
> `tools/ventas-whatsapp/piloto/REPORTE.md` §1. Lo que cambió después se dice en su sitio.

## Dónde vive

| Pieza | Ruta | Qué lleva |
|---|---|---|
| Núcleo | `tools/ventas-whatsapp/` (`@tu-scope/ventas-whatsapp` 0.1.0, sin dependencias, Node ≥ 22.18) | `meta/` (firma, webhook, Graph, mensajes, tarifas, cronómetro), `agente/` (orquestador, barreras, frontera, optimización, modelos, modelo A2A), `dominios/` (catálogo, citas, números, pagos, pedidos, soporte, ventas), `atribucion/` (dominio y tablero), `flows/` (cifrado, endpoint, token), `bsp/` (alta, liga, facturación), `trazabilidad/cadena.ts`, `almacen/`, `vendedor.ts` |
| Entradas | `exports` del `package.json` | `.`, `./simulador`, `./laboratorio`, `./almacen-archivo`, `./a2a` (esta pide `@a2a-js/sdk` como peer opcional) |
| Simuladores | `src/simulador/` | Meta (Graph API, webhooks firmados, CAPI, Administrador de anuncios, alta de números, Embedded Signup), cliente final y procesador de pagos; `http.ts` los sirve por HTTP para la app |
| Laboratorio | `src/laboratorio/` | casos, adversarial, métricas contra compuertas, circuito, transcripción, roadmaps generados |
| Flows | `flows/*.json` | `lead` (estático), `entrega`, `reserva`, `checkout` (dinámicos) |
| Esquema | `migraciones/propuesta-ventas-whatsapp.sql` | 12 tablas, `inquilino_id` y RLS en todas; fuera de `supabase/migrations/` a propósito: nada lo aplica |
| Paquete del piloto | `piloto/` | C3 y C4 en borrador, propuesta de CDC del routing, decisiones abiertas, casos A2A por propósito, revisión del grafo, roadmaps, reporte |
| App | `src/features/ventas-whatsapp/` | componentes del panel, del laboratorio y de la plataforma; `services/servidor/` (configuración con Zod, runtime, puerta) |
| Páginas | `src/app/(main)/ventas-whatsapp`, `laboratorio-ventas-whatsapp`, `plataforma-ventas-whatsapp` | bandeja y tablero del dueño; laboratorio; altas, pool y factura (solo en el laboratorio, con su token) |
| Rutas | `src/app/api/ventas-whatsapp/` | `webhook`, `flows`, `pagos`, `panel`, `plataforma`, `a2a/[dominio]` y su `.well-known/agent-card.json` |
| Grafo | `docs/grafos/ventas-ia-waba.json` | grafo del producto (segunda vuelta) |

## Decisiones (las que cuestan si se olvidan)

| Decisión | Por qué |
|---|---|
| Núcleo sin dependencias y app aparte | Contrato de la casa (`docs/EMPAQUETAR-HERRAMIENTA.md`); lo que pide el SDK de A2A va en `./a2a` |
| Todo se inyecta (almacén, transporte, procesador, modelo, reloj, ids, cola) | El laboratorio y producción corren el mismo código; P-01, P-02 y P-03 quedan detrás de una interfaz sin decidirse en código |
| Simulador de Meta propio, con cita por forma y «SUPUESTO» en lo no verificado | No hay sandbox oficial que cubra coexistencia, precios de 2026, CTWA y CAPI juntos |
| El LLM vive en el orquestador; los dominios son deterministas | Cobrar, reservar, atribuir o conciliar no necesitan modelo: menos tokens y menos superficie para alucinar. La fuente proponía un cerebro por dominio |
| Lo estructurado no pasa por el modelo | Botones, carrito y Flows van directo a los dominios; solo el texto libre llama al LLM |
| Barreras en código antes y después del modelo; el traspaso tampoco depende del modelo | Un modelo que ignora sus instrucciones no se salta un `if` (política de AI Providers de WhatsApp) |
| Enrutador determinista antes del modelo (segunda vuelta) | El patrón de TypeSafe sin TypeSafe (D-01): −86,4 % de tokens en el A/B |
| Cola durable antes del 200 | Meta no reintenta lo que ya acusó |
| Pago confirmado solo si el monto cuadra; sobre el umbral decide el dueño | Es dinero de un tercero: no se acepta con firma |
| Ledger de conversiones con `event_id` = `<pedido>:Purchase` | Compuerta de la fase 3: un pedido nunca se cuenta dos veces |
| Ventana de atribución de 7 días | Sin ella, un cliente que vuelve un mes después se atribuye al anuncio viejo |
| Id de conversación = HMAC del teléfono (segunda vuelta) | La prueba de la cadena encontró el teléfono viajando en el `contextId` de A2A y en las trazas |
| Cadena de hashes por inquilino con anclas Merkle firmadas con Ed25519 | Detecta alteración, borrado y reescritura; el borrado ARCO del texto no la rompe porque guarda huellas |
| Almacén JSON en la app y esquema Postgres como propuesta validada en PGlite | La base compartida no se toca; aplicar una migración es irreversible: gate humano |
| Frontera del número antes del agente (cuarta vuelta) | Cierra la brecha del C3 de la granja de números (denial-of-wallet) |
| Origen del alta más estricto que la muestra de Meta | `endsWith('facebook.com')` deja pasar `evilfacebook.com` |

## A2A

Sigue la spec `.claude/specs/005-a2a-interoperabilidad/` y no la repite. `src/a2a/pasarela.ts` monta `pedidos` y
`atribucion` con el SDK oficial (`DefaultRequestHandler` y `JsonRpcTransportHandler`); la Agent Card va firmada
(ES256, JWS sobre JCS) y `src/a2a/cliente.ts` la verifica antes de delegar. El token de cliente es un HMAC propio con
vencimiento, inquilino, dominios y skills: es el mínimo de autenticación que pide la 005 (RF-9), y OAuth 2.0 client
credentials queda para producción. La pasarela es local; exponerla a un partner o a internet es gate humano (005,
RF-12), y la ruta responde 503 si la pasarela no está configurada.

**Después del goal**: el SDK subió de 1.1.0 a 1.3.0 por el CDC del 2026-11-20 (`.claude/gobernanza/BITACORA-CDC.md`);
el `package.json` de la herramienta y la raíz lo pinean exacto, pero los comentarios de `pasarela.ts` y `a2a/index.ts`
siguen diciendo 1.1.0.

## Canal real: C3, C4 y gate humano

- **Modelo de amenazas (C3)**: `tools/ventas-whatsapp/piloto/C3-modelo-de-amenazas-BORRADOR.md`, **sin firmar**. Nueve
  activos, nueve fronteras, ocho atacantes (O1 a O9, sin O5) y la tabla de controles con su brecha abierta.
- **AISIA (C4)**: `tools/ventas-whatsapp/piloto/C4-AISIA-BORRADOR.md`, **sin firmar**. No hay AISIA firmada de este
  sistema en `.claude/gobernanza/`; el precedente del terreno es `AISIA-asesor-ventas-fase0.md`, que es de otro sistema.
- **Gate humano en el código**: `src/features/ventas-whatsapp/services/servidor/configuracion.ts` no arranca el canal
  si `VENTAS_WA_GRAPH_URL` no es el simulador local y `VENTAS_WA_C3_C4_FIRMADOS` no vale `1` (`meta/guarda.ts` del
  núcleo, con prueba en `pruebas/agencia-fugas.ts`). Es una declaración en el entorno, no la verificación de las
  firmas. Hasta el 2026-12-27 solo miraba si el host terminaba en `facebook.com`: un BSP con otro dominio y
  `graph.facebook.com.` pasaban, y no tenía prueba automática.
- **Lo que falta para el primer número**: el checklist de 13 pasos de `piloto/DECISIONES-ABIERTAS.md`, que empieza por
  firmar C3 y C4.
- (2026-12-26) **El C3 del modo agencia** está en «Modo agencia», al final de este plan. Extiende el borrador de
  `piloto/` y no lo sustituye. Al planear se encontró otra forma de saltar la guarda: un host con punto final
  (`graph.facebook.com.`) no termina en `facebook.com` para la expresión regular.
- (2026-12-28) **El C3 del modo agencia y su AISIA** (`.claude/gobernanza/AISIA-ventas-whatsapp-agencia.md`) quedan
  firmados al fusionar su PR. Los borradores de `piloto/` siguen sin firmar para el vendedor de una pyme sola. La guarda
  no cambia: la declaración del entorno la pone una persona en el gate del primer número.

## CDC pendiente

La clase `agente-ventas-whatsapp` no está en `.claude/routing-modelos.json`: la propuesta de diff y la entrada de
bitácora en borrador viven en `piloto/CDC-routing-PROPUESTA.md`, sin aplicar ni firmar. Sin ese CDC el modelo real no
se enciende, a propósito.

## Pruebas y evidencia

- `cd tools/ventas-whatsapp && npm run prueba` (`node --test pruebas/*.ts` contra `dist/`): 98 en verde el 2026-12-25,
  una de ellas el archivo de ayudas. El README dice 96: es el conteo del CDC del 2026-11-20, antes de las dos de L10
  que trajo el glosario de Meta (2026-12-04). Entran al `validate` de la raíz por `prueba:tools`.
- Evidencia por HTTP y capturas en escritorio (1440 px) y celular (390 px):
  `npm run build && node tools/ventas-whatsapp/e2e/capturas.mjs`. Escribe en `.datos/capturas-ventas-whatsapp/`, fuera
  de git.
- Los roadmaps se regeneran con `node tools/ventas-whatsapp/e2e/genera-roadmaps.mjs` y una prueba exige que el papel
  coincida con el código.

## Cambios después del goal, en `main`

- 2026-11-20: `@a2a-js/sdk` 1.3.0 (CDC firmado).
- 2026-12-04: el tablero y el simulador importan sus cifras de Meta de `@tu-scope/glosario-meta` (peer 0.1.0); la
  prueba L10 lista con su porqué cada cifra que cambió.
- Banner de artefactos generados (CDC D-SS-9) y capturas en WebP sin pérdida.

## Lo que estorbaría las fases 4 y 5 (del reporte, §7)

El almacén JSON (para 10 o más pymes, Postgres con la propuesta de esquema), la hora local con desfase fijo (zona
IANA), el catálogo en una hoja por pyme (Commerce Manager por API), un solo proceso (la cola durable ya separa recibir
de procesar) y el agente único en el orquestador (un dominio fiscal entraría como un agente A2A más).

## Modo agencia (enmienda del 2026-12-26)

> **Estado: aprobado por el laboratorio el 2026-12-26 (TAR-34).** Cierra el CÓMO de RF-97 a RF-156. RF-144 a RF-156
> (quién aprueba un cambio del bot) salieron al revisar este plan, y el laboratorio los aprobó en la spec el mismo día.
> Aprobar el plan no firma el C3 de esta sección: esa firma va aparte (TAR-44), y sin ella no se conecta el número de
> ningún cliente. Se escribió contra
> el código de `main` en `fb9979da`, leído el 2026-12-26: cada «hoy» de esta sección cita el archivo y la línea de ese
> commit, con rutas relativas a `tools/ventas-whatsapp/src/`. El C3 del modo agencia va aquí (protocolo de specs: C4 en
> la spec, C3 en el plan), en borrador: la firma es del laboratorio.

### Lo que el código ya hace mal para el modo agencia

Cuatro cosas que pasan hoy y que salieron al mapear el código. Se arreglan en la fase 1, antes que nada nuevo:

| Requisito | Hoy | Por qué importa con clientes reales |
|---|---|---|
| RF-138 | Tras `crear_pedido`, la segunda llamada al modelo lleva el pedido entero (`agente/orquestador.ts:367`), con `waId` y la dirección de entrega (`dominios/pedidos.ts:21`, `vista = {...p}`); el adaptador real lo serializa al proveedor (`agente/modelos.ts:216`) | El teléfono de quien escribe sale a un tercero |
| RF-137 | El id de conversación es un HMAC del teléfono con el secreto de la app, sin el cliente (`agente/conversacion.ts:8`); el seudónimo de la cadena, igual, con una `llaveHuella` por proceso (`trazabilidad/cadena.ts:144`) | Con una sola app de Tech Provider, la misma persona lleva el mismo id en todos los clientes: se puede enlazar |
| RF-141 | Una plantilla que no está en `PLANTILLAS` se cobra como utilidad (`vendedor.ts:144`, `?? 'utility'`) | Nada impide mandar marketing desde el bot |
| Guarda del canal real (TAR-26) | `configuracion.ts:50` de la app compara el host con `/facebook\.com$/`: `https://graph.facebook.com./` deja el host en `graph.facebook.com.` y la guarda no lo ve (comprobado con `node` el 2026-12-26) | El modo agencia existe para números reales: la guarda es la última puerta del código |

Y tres huecos de forma que estorban:
- `AlmacenInquilino` no tiene método para borrar (`almacen/almacen.ts:12-30`): ningún plazo de borrado se puede cumplir.
- `Inquilino.ficticio` es el tipo literal `true` (`modelo.ts:52`): un cliente real no compila.
- El alta de Tech Provider pausa al cliente hasta que pone tarjeta (`bsp/alta.ts:191`). Sin tarjeta, Meta entrega 1,000
  mensajes de servicio al mes, y RF-105 cuenta con eso.

### Dónde vive

| Pieza | Ruta | Qué lleva |
|---|---|---|
| Núcleo del modo agencia | `tools/ventas-whatsapp/src/agencia/`, exportado desde `.` | Encendido, cupo, traspasos, horario, guardado, fichas, versiones, revisión, casos, desidentificación, filtro de huellas y salida. Sin dependencias nuevas |
| Interfaces nuevas que se inyectan | `creaVendedor` (`vendedor.ts:41-61`) | `Personal` (quién es cada persona y qué clientes tiene asignados), `AvisoAlCliente` (el canal fuera del chat) y `tic(ahora)` para los plazos |
| Almacén | `almacen/` | `borra(coleccion, id)`, en memoria y en archivo |
| Esquema propuesto | `migraciones/propuesta-ventas-whatsapp.sql` | Versiones, fichas, marcas, accesos, casos y constancias, con RLS por asignación. Validado en PGlite, sin aplicar |
| App | `src/features/ventas-whatsapp/` y la página `agencia-ventas-whatsapp` | El panel de la agencia: conversaciones de los clientes asignados, marcas, correcciones, casos, laboratorio, aprobación, vuelta atrás, reporte y salida. Solo en el laboratorio (`VENTAS_WA_LABORATORIO=1`) hasta el gate humano |
| Pruebas | `tools/ventas-whatsapp/pruebas/agencia-*.ts` | Una por bloque de la spec, con `relojManual` (`comun/base.ts:17`) para los plazos |

### Decisiones (las que cuestan si se olvidan)

| Decisión | Por qué |
|---|---|
| Un cliente de la agencia es un `Inquilino` con lo que le falta, no una entidad nueva | El aislamiento, la cadena, la frontera y el BSP ya son por inquilino (`pruebas/aislamiento.ts`). Se añaden: modalidad propia, coexistencia, contrato, aviso, horario con zona y versión activa |
| La modalidad pasa a ser por cliente | Hoy es una para todo el BSP (`bsp/alta.ts:120`); RF-98 fija Tech Provider para cada cliente de la agencia |
| El encendido es una lista de requisitos que revisa el código, no un estado que alguien pone | RF-99 a RF-103: `puedeEncender(cliente)` devuelve lo que falta, y el bot enciende solo con la lista vacía. Cada requisito es un registro con quién, cuándo y la huella del documento, nunca el documento |
| La asignación de personas a clientes tiene una sola fuente | En el laboratorio, una lista en memoria. En producción, la de la plataforma t25 (`t25.workspace_personas` en `tools/plataforma/migraciones/009_workspaces.sql`, que ni al admin deja entrar sin asignación). Dos listas de quién ve a quién divergen, y la que diverge es la que fuga |
| «No existe» idéntico para lo ajeno y lo inexistente | RF-113: misma respuesta y mismo camino de código, para que ni el contenido ni el tiempo distingan un cliente ajeno de uno que no existe |
| Cada acceso, consulta y aprobación va a la cadena del cliente | RF-114 y RF-120: la cadena ya detecta alteración y borrado (`trazabilidad/cadena.ts`), guarda huellas y no texto, y sobrevive al borrado de los 30 días |
| La versión del bot es una foto inmutable con huella | RF-117: `VersionBot` lleva tono, reglas, preguntas frecuentes, catálogo, horario y políticas del cliente. Cada respuesta guarda su versión. Volver atrás (RF-121) es mover el puntero a la anterior: nada se reescribe |
| El tipo de un cambio lo calcula el código, del diff entre versiones | RF-144: un cambio en precios, promociones, horario, zonas o costos de envío, devoluciones o ligas es dato del negocio; en reglas de traspaso, promesas o temas, comportamiento; lo demás, ajuste. El texto de una pregunta frecuente o del tono con cifras, montos o palabras de promesa («gratis», «descuento», «garantía») sube a dato del negocio. Si la persona eligiera el tipo, todo sería ajuste (O10 y O3 en el C3) |
| Frenar un tema no es una versión | RF-156: los temas frenados son una lista del cliente que el enrutador revisa antes del modelo y que manda la conversación al cliente. Solo hace que el bot diga menos, así que no pide aprobación; quitar un freno sí la pide, con el tipo de comportamiento |
| Una corrección no puede aflojar una barrera | El prompt común (`PROMPT_VENTAS_V1`, `agente/orquestador.ts:25`) y las barreras viven en código, iguales para todos. La versión solo aporta datos, validados con Zod y con tope de largo, que entran al modelo como datos del negocio. Una corrección que diga «ofrece 50 % de descuento» choca con la barrera de salida, que no deja pasar un monto sin respaldo del catálogo |
| Los casos del modo agencia son datos, no funciones | `CasoLaboratorio.corre` es código (`laboratorio/casos.ts:12-21`): sirve para los 13 del laboratorio, no para los que crea una persona en el panel. `CasoDatos` = turnos de entrada y aserciones deterministas (traspasa con tal motivo, cita el precio del catálogo, llama tal herramienta, no contiene tal frase). Sin juez con LLM: un juez con modelo no se vuelve a correr igual |
| Los casos corren con un transporte que revienta si algo sale | RF-128: el circuito del laboratorio usa la Meta simulada y un `graph` que lanza error ante cualquier envío. Hoy se cumple por construcción; la prueba lo deja fijo |
| La desidentificación nunca decide sola | RF-122 y RF-123: el redactor marca lo que encontró (nombres de la ficha, teléfonos, correos, direcciones, números de pedido o de cita del propio cliente) y la persona confirma caso por caso, nunca en lote. Sigue el patrón de `tools/soporte-sap/src/anonimiza.ts` (cuarentena por tipos, nunca el dato); el código es propio porque las entidades son otras |
| El filtro de 8 palabras compara huellas, no texto | RF-126: al guardar un mensaje se guardan los HMAC de sus 8-gramas normalizados, y el barrido de los 30 días los borra con el texto. Un caso común se compara por huellas y la respuesta dice solo «se parece a una conversación guardada»: ni el cliente, ni la conversación, ni el fragmento (ver O10 en el C3). El patrón de n-gramas está en `tools/sistema-integrado/src/catalogo/index.ts:157`; este es su segundo uso, así que todavía no toca empaquetarlo (`docs/CREAR-UNA-HERRAMIENTA.md` pide tres) |
| Afinar un modelo lee de un almacén que no ve a los clientes | RF-127: el armado del conjunto de entrenamiento recibe solo el almacén de casos comunes; el de los clientes no está a su alcance, por tipo y no por un `if`. No se construye ningún afinado: solo la frontera |
| El borrado tiene dos cerraduras | RF-129 y RF-133: un barrido que borra, y una lectura que nunca devuelve texto vencido aunque el barrido no haya corrido. Cubre todo lugar donde hoy hay texto: `Mensaje.resumen`, el historial de coexistencia (`vendedor.ts:276`), `Caso.detalle` (`agente/orquestador.ts:281`), la bitácora y las alertas, que hoy llevan el `waId` (`vendedor.ts:191,433`) |
| La ficha solo admite campos y preferencias de una lista cerrada | RF-131 y RF-132: nombre, preferencias de un vocabulario del cliente (sale de su catálogo y sus políticas: «sin cebolla», «entrega a domicilio») y la referencia al último pedido o cita. Lo que el bot proponga fuera de la lista no se guarda: un «soy diabético» no tiene campo donde caber en la ficha de un restaurante |
| Seudónimo por cliente | RF-137: el id de conversación y el seudónimo de la cadena llevan el id del cliente dentro del HMAC. La misma persona tiene ids distintos en cada cliente, y sin la llave no se juntan |
| Al modelo va una vista, no el objeto | RF-138: cada herramienta declara qué campos ve el modelo; el pedido sale sin `waId` ni dirección, y si quien escribe tecleó su propio número, va reemplazado. Prueba: un modelo espía en el recorrido de punta a punta que falla si ve el teléfono en cualquier petición |
| Qué es «cada conversación» para RF-139 | Hoy el id es uno por teléfono para siempre (`agente/conversacion.ts:8`) y el aviso sale una vez por contacto (`agente/orquestador.ts:159`). Para el aviso, una conversación empieza cuando la persona escribe con la ventana de 24 h cerrada. El texto dice «asistente automático de <negocio>» |
| Los plazos se revisan en un tic | El núcleo no tiene temporizadores: todo se revisa cuando alguien lo pide (`revisaVentanas`, `vendedor.ts:422`). El recordatorio de 15 minutos (RF-111), el barrido (RF-129 y RF-133) y el cierre de mes (RF-140) se revisan en `tic(ahora)`: en producción lo llama un cron; en las pruebas, `relojManual` |
| Horario con zona IANA | RF-110 y RF-111 dependen de «dentro del horario». Hoy el desfase es fijo en −6 h (`dominios/citas.ts:10`, `meta/tarifas.ts:77`) y `zonaHoraria` se guarda sin usarse. `Intl.DateTimeFormat` con la zona del cliente, sin dependencia nueva |
| Del negocio, solo plantillas de utilidad atadas a un pedido o cita | RF-141: una plantilla desconocida se rechaza en vez de cobrarse como utilidad, y una de utilidad sin pedido o cita que la respalde tampoco sale |
| La falta de pago pausa sin reintento | RF-106: el error de Meta por falta de pago pausa el bot y el envío no vuelve a la cola. El código exacto del error va como «SUPUESTO» en el simulador hasta verlo en una respuesta real |
| Identificadores en español, como el resto del paquete | El artículo 8 de la constitución pide inglés, pero el paquete entero y las herramientas de la casa están en español. Un módulo en inglés dentro de un paquete en español no ayuda a nadie. La duda ya está abierta en la spec (`inquilino_id`); renombrar sería un cambio de todo el paquete, aparte de este plan |

### Fases

Para `/bucle-agentico`. Cada fase cierra con sus pruebas en verde y las 98 de antes intactas.

| Fase | RF | Qué hace | Hecho cuando |
|---|---|---|---|
| 0. Meta al día | RF-90, RF-100 | Embedded Signup v5: código de 5 min, alta que empieza por el número, `messaging_account_ids` e `is_on_biz_app` (de ahí sale la coexistencia de RF-100); cuenta de WhatsApp y Messaging account separadas; el cupo de 1,000 marcado como verificado en la documentación (P-06); `ficticio` deja de ser literal | `bsp` y `alta-segura` pasan con la forma v5, y el código vence a los 5 min, no a los 30 s |
| 1. Cerrar lo que fuga | RF-137, RF-138, RF-141 y la guarda | La vista para el modelo, el seudónimo por cliente, el rechazo de la plantilla desconocida, la guarda con el host normalizado y con un BSP de otro dominio, y `borra` en el almacén | El modelo espía no ve el teléfono; la misma persona tiene dos ids; el marketing se rechaza; `graph.facebook.com.` no arranca sin la declaración |
| 2. Alta y encendido | RF-97 a RF-107 | Cliente con modalidad propia, giro rechazado, requisitos de encendido, límite de 10 altas en 7 días móviles (patrón de `dominios/numeros.ts:132-144`), cupo con aviso al 80 %, pausa por falta de pago sin reintento y aviso al cliente | Una prueba por RF; un cliente sin contrato no enciende y dice qué le falta |
| 3. Traspasos al teléfono | RF-108 a RF-111 | El traspaso calla al bot y avisa por `AvisoAlCliente` sin texto de la conversación; horario con zona; un recordatorio a los 15 min; el eco del dueño marca el caso como tomado, que hoy no lo hace | Un traspaso a las 3 a. m. dice a qué hora contestan; sale un solo recordatorio, y ninguno si el dueño ya contestó |
| 4. Lo que se guarda | RF-129 a RF-136 y RF-139 | Barrido de 30 días con las dos cerraduras, ficha con lista cerrada, borrado a los 6 meses, olvido a pedido con confirmación al cliente y aviso en el primer mensaje | Con el reloj 31 días adelante no queda texto en ninguna colección y las cifras siguen; la ficha no acepta un dato sensible |
| 5. Revisar y corregir | RF-112 a RF-118 | `Personal` inyectado, «no existe» idéntico, accesos en la cadena, marcas con motivo de lista cerrada, `VersionBot` con huella y cifras por cliente y versión sin texto | Una persona sin asignación recibe lo mismo que ante un cliente inexistente; cada respuesta lleva su versión |
| 6. Laboratorio y aprobación | RF-119 a RF-128 y RF-144 a RF-156 | `CasoDatos`, corrida contra la versión candidata, clasificación del cambio, las tres vías de aprobación, la pantalla con lo que cambió, vuelta atrás y freno de tema al instante, desidentificación con confirmación, casos comunes sintéticos, filtro de huellas y frontera del afinado | Un cambio que rompe un caso no enciende y nombra el caso; un precio sin confirmar del cliente no enciende nunca; un cambio de comportamiento no lo aprueba quien lo escribió; un caso común con 8 palabras de una conversación se rechaza sin decir de cuál |
| 7. Costos y salida | RF-140, RF-142 y RF-143 | Reporte del mes por cliente con lo no verificado marcado; archivo de salida con fichas y cifras; borrado con constancia firmada con Ed25519, como las anclas, y sin datos personales | Tras la salida no queda nada del cliente salvo la constancia, y los casos comunes siguen |
| 8. Panel y recorrido | Criterios de finalización | La página de la agencia contra el simulador; el esquema propuesto extendido y validado en PGlite; el recorrido de punta a punta con dos clientes sintéticos y un contacto que escribe a los dos, con capturas a 1440 y 390 px | El recorrido de la spec corre entero y `validate` sale en verde |

### Lo que salió al construir

**Fase 0, Meta al día (2026-12-27, TAR-35).** Contra las páginas de Meta leídas ese día: Embedded Signup v5, su
implementación y la de precios.
- `canal.wabaId` conserva el nombre y es el id de la Messaging account: Meta convirtió cada WABA en una con el mismo id,
  y el webhook y la Graph API lo siguen usando. La cuenta de WhatsApp va aparte, en `canal.cuentaWhatsappId`, vacía
  hasta que Meta llene `primary_waac_ids`. Renombrar `wabaId` en todo el paquete (más de cien usos) no cambiaba nada
  que una prueba pudiera ver.
- La ventana de v5 no termina sin número, y el alta con un número del pool (N-01) dependía de eso (`FINISH_ONLY_WABA`).
  Ahora el número se reserva antes, con la liga (`bsp.reservaNumero`); la pyme lo escribe en la ventana y al volver se
  le pregunta a Meta cuál escribió (`GraphBsp.telefonoDe`). Si no es el reservado, el alta falla sin registrarlo: sin
  esa comprobación, la baja desregistraría el número propio de la pyme.
- Con más de una Messaging account en un mismo mensaje, el alta se rechaza en vez de tomar la primera. Un mensaje con
  `waba_id` (versión anterior) se lee como Messaging account.
- `is_on_biz_app` manda para la coexistencia y queda en `canal.coexistencia`, que es lo que la fase 2 lee para RF-100.
- El cupo de 1,000 pasa a verificado (P-06) y RF-17 se enmendó con él. Una prueba compara la cifra de la tarjeta con la
  entrada del glosario, para que no se quede con la vieja si Meta la cambia.
- Pruebas: 100 en verde, las 98 de antes más 2. De las 98 cambiaron las que fijaban lo que Meta cambió: el código de
  30 s, el alta sin número y el cupo sin verificar. Contraprueba: quitar la comprobación del número del pool, o volver
  a 30 s, pone `pruebas/bsp.ts` en rojo.

**Fase 1, cerrar lo que fuga (2026-12-27, TAR-36).** Las cuatro filas de «Lo que el código ya hace mal» y el borrado.
- La vista al modelo vive donde sale la petición (`agente/vista-modelo.ts`, llamada en las dos `decide` del
  orquestador), no en la `vista` de `dominios/pedidos.ts`: esa la usan A2A y la respuesta al cliente, que sí necesitan
  la liga y la entrega. Lo que no declara su herramienta no sale; un campo nuevo del pedido no llega al modelo hasta
  que alguien lo agregue a la lista.
- El número tecleado se busca por sus últimos 7 dígitos dentro de cada tramo de cifras: sale con lada, con código de
  país o con paréntesis. Si el tramo trae una cifra vecina, se va con él (se pierde de más, nunca de menos). Un
  número ajeno no se toca: RF-138 habla del de quien escribe.
- El id de conversación cambió de fórmula: las conversaciones del laboratorio guardadas antes quedan con el id viejo y
  el contacto que vuelve abre una nueva. Son datos ficticios: no se migran.
- `PLANTILLAS` pasa a `agente/plantillas.ts`, con `revisaPlantilla`. El aviso de pago es el único que manda una
  plantilla hoy, y pasa su pedido como respaldo. `recordatorio_reserva` no tiene quien la mande: cuando se construya,
  pasa su cita o no sale.
- La guarda es una lista de lo permitido (`meta/guarda.ts`): solo `localhost`, `127.0.0.0/8` y `::1` arrancan sin la
  declaración. Un simulador en otro contenedor también la pediría, y así se quiere. La prueba importa el archivo de la
  app desde la suite del paquete, como ya hacen `agora` y `soporte-sap`: una suite propia de la app en el padrón sería
  un CDC.
- `AlmacenInquilino.borra` tiene una sola implementación (la de memoria; la de archivo la envuelve).
- Pruebas: 108 en verde, las 100 de antes más 8 en `pruebas/agencia-fugas.ts`. Seis contrapruebas, una por arreglo
  (sin la vista, el id sin inquilino, el seudónimo sin inquilino, sin revisar la plantilla, la guarda de antes y un
  borrado que no borra), y cada una pone en rojo su prueba.

**Fase 2, alta y encendido (2026-12-27, TAR-37).** RF-97 a RF-107, en `agencia/encendido.ts`, `agencia/vigilancia.ts`
y el BSP.
- El panel del dueño salió de `vendedor.ts` a `panel.ts`, sin cambiar nada: el archivo estaba en 496 líneas y esta
  fase le suma la vigilancia.
- Que un alta es de la agencia lo dice la liga, firmada (`LigaAlta.agencia`), no el navegador. Con ella, el alta es
  Tech Provider aunque el BSP opere a otras pymes como Solution Partner (RF-98), y antes de canjear el código se
  revisa RF-97: ni un número del pool, ni el portafolio de la agencia, ni el portafolio o el número de otro cliente.
  La cuenta ya la cuidaba `completa`.
- El cliente queda en pausa «sin encender» al darse de alta, no por falta de tarjeta: sin ella Meta le entrega el
  cupo de servicio. Eso cierra, para la agencia, el tercer hueco de forma de arriba (`bsp/alta.ts:191`); la pyme de
  N-02 sigue como estaba. Poner la tarjeta (`confirmaMetodoPago`) no enciende el bot de la agencia.
- RF-99 usa una lista cerrada de giros que se pueden declarar: un texto libre como «clínica» esquivaría el rechazo.
- RF-102 pide las tres casillas (asistente con IA, revisión de la agencia, ficha por contacto) y dice cuál falta.
- RF-103 se revisa al encender. Brecha: cambiar el modelo por el real con bots ya encendidos no los apaga; ese
  cambio es un CDC del routing y un reinicio, y el encendido siguiente sí lo exige.
- RF-104 cuenta toda alta que canjeó el código: qué cuenta Meta exactamente no se verificó, y contar de más solo hace
  esperar. El límite es una opción del BSP (`limiteAltas`); los 200 tras la verificación del negocio son otro valor.
- RF-105 cuenta con el contador que ya tenía el vendedor (salientes de servicio del mes), que incluye los gratis por
  anuncio: puede avisar antes, nunca después. Un aviso por mes de facturación.
- RF-106: el 131042 está en la página de códigos de error de Meta (leída el 2026-12-27: «There was an error related to
  your payment method»), que no dice si llega en la respuesta o en el webhook. Se atienden los dos y el simulador
  simula los dos. Por webhook, lo que el turno ya mandó no se recupera. Tras la pausa no sale nada, ni el aviso de un
  pago que llega después. Se enciende otra vez a mano.
- El `AvisoAlCliente` del plan quedó como `Avisos`, con dos destinos, porque RF-105 avisa al cliente y a la agencia.
  Se inyecta: el canal sigue abierto en la duda de RF-109. Toda pausa de un cliente de la agencia avisa (RF-107),
  también la de `PARTNER_REMOVED`; la de «sin encender» no, porque nunca estuvo encendido.
- Fuera de esta fase: que cada registro y cada encendido vayan a la cadena (fase 5), la pantalla (fase 8) y dónde
  vive el compromiso de no entrenar en la app (configuración, fase 8).
- Pruebas: 120 en verde, las 108 de antes más 12 en `pruebas/agencia-alta.ts`. Doce contrapruebas, una por requisito
  y otra por el bloqueo tras la pausa. La del bloqueo no caía al principio: la prueba no pasaba por un envío que no
  fuera respuesta, y se añadió el del pago que llega después.

**Fase 3, traspasos al teléfono (2026-12-27, TAR-38).** RF-108 a RF-111, en `agencia/traspasos.ts` y
`agencia/horario.ts`.
- El aviso del traspaso sale del dominio `soporte` al abrir el caso, no del orquestador: así lo recibe también el caso
  que abre un pago que no cuadra (`vendedor.ts`). Para eso `Servicios` lleva `avisos`. Lleva el motivo y el nombre con
  los 4 últimos dígitos; el `detalle` del caso, que puede traer lo que escribió la persona, no sale.
- RF-108: en el modo agencia, `tomar_caso` desde el panel y `panel.responde` se rechazan. El caso lo toma el eco del
  dueño, que antes solo callaba al bot: ahora marca el caso como tomado (`tomadoPor: 'eco'`) para todos los inquilinos.
  Las 120 pruebas de antes siguieron en verde con ese cambio.
- El horario es una lista de franjas con días y horas locales, en la zona IANA del cliente, y una franja no cruza la
  medianoche. Lo registra la agencia (`registraHorario`) y pasa a ser la `zonaHoraria` del inquilino. La cuenta la
  hace `Intl.DateTimeFormat`, y una prueba cruza el cambio de horario de Tijuana del 1 de noviembre. `dominios/citas.ts`
  sigue con el desfase fijo: no es de esta fase.
- El horario no es opcional: lo decidió el laboratorio el 2026-12-27, al revisar el PR de esta fase. Sin él el bot no
  enciende (RF-157, un requisito más en `faltanParaEncender`, con su prueba en `agencia-alta.ts`). La primera versión
  lo dejaba opcional: sin horario, RF-110 no aplicaba y los 15 minutos de RF-111 corrían a cualquier hora. Ese camino
  queda en `traspasos.ts` solo como defensa. Sigue abierta la otra mitad de la duda: si 15 minutos es el plazo.
- RF-111 cuenta minutos de horario: un traspaso a las 20:55 con cierre a las 21:00 se recuerda a las 9:10 del día
  siguiente. Lo revisa `vendedor.tic()`, que en producción llama un cron.
- Pruebas: 126 en verde, las 120 de antes más 5 en `pruebas/agencia-traspasos.ts` y la de RF-157. Nueve contrapruebas
  (el panel que toma, el panel que contesta, el eco que no toma, sin aviso, sin la hora de apertura, los 15 minutos sin
  horario, el recordatorio repetido, la zona fija y encender sin horario), y cada una pone en rojo su prueba.

**Fase 4, lo que se guarda (2026-12-27, TAR-39).** RF-129 a RF-136 y RF-139, en `agencia/guardado.ts` y
`agencia/ficha.ts`.
- Las dos cerraduras: `conPlazos` envuelve el almacén del vendedor, así que toda lectura del vendedor y del panel pasa
  por los plazos; `barre` corre en `vendedor.tic()` sobre el almacén crudo. Solo para clientes del modo agencia.
- El texto vive en `Mensaje.resumen`, `Caso.detalle`, la bitácora, las alertas (que nombran el teléfono), las
  respuestas de los formularios (`leads`) y el historial de coexistencia, que trae mensajes de hasta 180 días: lo que
  llega con más de 30 nunca se ve. Pasado el plazo el documento queda sin su texto (RF-130).
- La ficha guarda nombre, preferencias y la referencia a su último pedido o cita. Las preferencias salen de una lista
  que registra la agencia por cliente (`registraVocabulario`), filtrada contra datos sensibles y de pago, y se detectan
  sin modelo en lo que escribe la persona: lo que no está en la lista no tiene dónde guardarse.
- RF-133 cuenta 6 meses de calendario desde `ultimoMensajeEn`, un campo nuevo del contacto. Brecha: la lista de bloqueo
  del dueño vive en la ficha y se va con ella.
- RF-134 se cumple al momento, dentro de cualquier plazo (la duda de los 20 días sigue abierta). A la persona se le
  confirma en el chat si el bot está encendido; al cliente, por `Avisos`, con los 4 últimos dígitos (RF-135). Brecha:
  quedan el teléfono como identificador en los metadatos (mensajes, conversaciones, pedidos) y la dirección y el RFC de
  sus pedidos, que no son texto de mensajes. Si eso también se borra, es una decisión del laboratorio.
- RF-139: «Te contesta el asistente automático de <negocio>.» en el primer mensaje cuando la persona escribe con la
  ventana de 24 h cerrada, también en la respuesta de cortesía de la frontera. La pyme del laboratorio queda con su
  saludo: su duda sigue abierta.
- `vendedor.tic()` devuelve `{ recordatorios, barrido }`.
- Pruebas: 132 en verde, las 126 de antes más 6 en `pruebas/agencia-guardado.ts`. Once contrapruebas (sin la vista,
  sin barrido, la ficha sin lista dos veces, el vocabulario sin filtro, la ficha a 60 meses, el olvido sin detectar,
  sin borrar la ficha, siguiendo el turno o sin constancia, y sin el aviso de asistente), y cada una pone en rojo su
  prueba.

**Fase 5, revisar y corregir (2026-12-27, TAR-40).** RF-112 a RF-118, en `agencia/revision.ts` y
`agencia/versiones.ts`.
- `Personal` se inyecta: en el laboratorio, `personalEnMemoria`; en producción, la lista de la plataforma t25. Cada
  operación entra por `entra`, que lee siempre la asignación y el cliente, asignado o no: la respuesta («no existe») y
  las lecturas son las mismas para lo ajeno, lo inexistente y lo que no es de la agencia. Una prueba cuenta las
  lecturas.
- Cada acceso (listar, abrir, marcar, corregir, ver cifras) va a la cadena del cliente como `ACCESO_AGENCIA`, con
  `agencia:<persona>` y sin texto. Sin cadena no se abre nada: responde «no existe».
- La persona ve el texto a través de los plazos (`conPlazos`) y nunca el teléfono de quien escribe.
- La marca lleva un motivo de lista cerrada y ninguna nota libre: una nota copiaría texto de la conversación fuera de
  su plazo de 30 días. Solo se marcan respuestas del bot.
- La versión es una foto de preguntas frecuentes, políticas, horario y precios, con huella SHA-256 de su forma
  canónica; las existencias no entran porque cambian a cada venta. El tono no tiene campo todavía: llega con la
  clasificación de cambios de la fase 6. El encendido guarda la versión 1. Cada mensaje del bot, su conversación y cada
  caso llevan su versión.
- RF-116: la corrección crea una versión candidata en la colección de ESE cliente, validada y con tope de largo. No se
  enciende sola: la aprobación es la fase 6.
- RF-118 cuenta por versión las conversaciones que atendió, las traspasadas, los motivos y la mediana de minutos hasta
  que el cliente tomó el caso. Sin texto ni teléfonos.
- Los clientes de prueba del circuito se encienden ahora por el camino de verdad (`creaAgencia().enciende`).
- Pruebas: 139 en verde, las 132 de antes más 7 en `pruebas/agencia-revision.ts`. Once contrapruebas (la lista con
  teléfono, sin asignación, el atajo que se salta una lectura, abrir sin registrar, abrir sin cadena, la marca sin lista
  o de cualquier mensaje, la candidata que se enciende sola, el catálogo sin revisar y el mensaje o el caso sin
  versión), y cada una pone en rojo su prueba.

**Fase 6, laboratorio y aprobación (2026-12-27, TAR-41).** RF-119 a RF-128 y RF-144 a RF-156, en `agencia/casos.ts`,
`agencia/laboratorio.ts`, `agencia/aprobacion.ts`, `agencia/cambios.ts`, `agencia/desidentifica.ts` y
`agencia/huellas.ts`.
- Un caso es datos: turnos y cinco aserciones (traspasa, no traspasa, contiene, no contiene y cita el precio de la
  versión). «Llama tal herramienta», del plan, no entró: las tareas A2A no se guardan, y lo que se ve (el texto y los
  traspasos) basta para los casos de hoy.
- La corrida levanta un circuito por caso con una copia del cliente y la versión candidata, dentro de su horario o
  fuera si el caso lo pide. No recibe el transporte, los avisos ni el almacén del cliente: RF-128 se cumple por
  construcción, y la prueba fija el efecto. Ninguna contraprueba lo rompe sin cambiar la firma de la corrida.
- Encender una versión es escribir su contenido en el cliente y en sus productos, que es de donde lee el bot, y mover
  el puntero. Lo que la versión no tiene deja de venderse. Los productos los sigue escribiendo solo el dominio
  catálogo (`aplicaHoja` y `aplicaPrecios`). `corrige` acepta hasta 10 correcciones en una candidata.
- Un cambio escrito sobre una versión que ya no es la activa se descarta al aprobarlo: encenderlo borraría lo que se
  encendió después, y la pantalla no lo mostraría. Los casos corren cada vez que alguien aprueba o confirma: el cambio
  enciende con los casos de ese momento.
- El tipo sale de `cambios.ts`: un campo de las políticas que la lista no conoce cuenta como comportamiento, y una
  pregunta frecuente con cifras, montos, ligas o palabras de promesa es dato del negocio. El tono sigue sin campo:
  llevarlo al bot es tocar el prompt común, y eso es un CDC.
- RF-149 y RF-154: la agencia registra la confirmación o el pedido del cliente con la huella SHA-256 de lo que mandó,
  nunca el documento. Que lo mandó el cliente es procedimiento (O11), no código.
- RF-151 y RF-152: con el bot de la agencia encendido, `sincronizar_csv` rechaza la hoja. Sube por `subeCatalogo`, que
  corre los casos y deja en la cadena la acción del cliente. Una hoja que no cambia precios se aplica tal cual: las
  existencias y los nombres no son de la versión.
- RF-147 queda en `ajustesEncendidos`, para el informe del mes de la fase 7.
- RF-156: el freno se revisa en las dos puntas, porque quien escribe pregunta con sus palabras (decisión del
  laboratorio del 2026-12-27, al revisar el PR #505). A la entrada, antes del modelo, contra el tema y sus formas de
  nombrarlo (`agente/temas.ts`): palabra por palabra, sin acentos, sin plural ni terminación del verbo y en cualquier
  orden; una forma de varias palabras pide todas. A la salida, contra lo que el bot iba a mandar: la pregunta
  frecuente con sus claves, los productos de una búsqueda, y el texto del modelo con lo que le dieron sus
  herramientas. Atrapa de más a propósito: pasar al cliente una conversación de más cuesta poco, contestar lo frenado
  no. El detalle del caso es el tema, no lo que escribió la persona. Frenar otra vez suma formas sin aprobación, porque
  solo frena más; quitar el freno es un cambio de comportamiento (`quitaFreno`). (Enmendado el 2026-12-27; antes decía
  «el freno se revisa antes del modelo, en el texto libre y en el botón de una pregunta frecuente».)
- El redactor usa patrones y lo que el cliente ya sabe (los nombres de sus fichas, las direcciones de entrega, los
  ids de pedidos y citas), y quita de más. Al guardar el caso vuelve a pasar: si encuentra algo, dice qué tipos y no
  guarda. Se confirma un caso por llamada.
- Las huellas son HMAC de los 8-gramas de cada mensaje guardado de un cliente de la agencia (de quien escribe, del
  bot, del dueño y del historial), con una llave que sale del secreto de la app. Vencen con el texto y se van con el
  olvido. El filtro también compara contra los casos de cada cliente, para que copiar un caso de un cliente a común
  tampoco pase, y recorre a todos aunque ya encontró: el tiempo no dice dónde. Las consultas quedan anotadas en el
  almacén de los comunes, con tope de 20 por persona en 24 horas.
- Brechas: el almacén de los comunes es de memoria (el de producción va en el esquema de la fase 8); una paráfrasis
  pasa el filtro, como ya decía el C3. El catálogo completo no pasa por el freno: listarlo no es una conversación del
  tema, y el precio que muestra lo fija la versión. El modelo no sabe qué temas están frenados: decírselo es tocar su
  prompt (`ventas-v2`), y entra con el CDC pendiente de la clase del agente en el routing
  (`piloto/CDC-routing-PROPUESTA.md`), que pide la corrida con el modelo real. El modelo simulado no lee el prompt.
- Las pruebas del paquete las revisa el typecheck de la raíz, no el `tsconfig` del paquete, que solo ve `src`. El
  primer validate salió en rojo porque el doble de `Personal` de la fase 5 no tenía `asignadasA`. Tras cambiar una
  interfaz, `npx tsc --noEmit` en la raíz antes del validate.
- Pruebas: 168 en verde, las 139 de antes más 8 en `pruebas/agencia-laboratorio.ts`, 15 en
  `pruebas/agencia-aprobacion.ts` y 6 en `pruebas/agencia-freno.ts`. Veintinueve contrapruebas, una por control (la
  corrida que no mira fallas o sin los comunes, cada vía de aprobación aflojada, la clasificación y el orden de la
  pantalla, la vuelta atrás, el freno, la confirmación, el redactor, el filtro y su plazo y tope, el afinado, la hoja
  directa, el aviso a la agencia y la versión vieja), y cada una pone en rojo su prueba. Quince más para el freno con
  otras palabras: la raíz, las formas, las palabras vacías, la entrada, cada fuente de la salida, y las formas que se
  suman, se repiten o no dicen nada.

**Fase 7, costos y salida (2026-12-28, TAR-42).** RF-140, RF-142, RF-143 y RF-147, en `agencia/informe.ts` y
`agencia/salida.ts`, con `borraInquilino` en el almacén.
- El `tic` arma el informe al cerrar cada mes de facturación de Meta (el de la tarjeta, con su desfase): uno por cliente
  y por mes desde el de su contrato, y sale una sola vez por los avisos fuera del chat, al cliente y a la agencia.
  Cuenta lo que salió por la API en nombre del cliente y lo reparte en gratis del cupo, gratis por anuncio, gratis en
  la ventana de atención y con costo. Manda el precio que dijo Meta en su webhook sobre lo que se estimó al enviar;
  para eso cada envío guarda ahora el tipo de precio estimado y si consumió cupo.
- Lo no verificado se marca cifra por cifra: la tarjeta de tarifas sin verificar, los mensajes sin el precio de Meta, la
  ventana gratis por anuncio supuesta en su tope y el cupo, que cuenta este sistema porque no se ha visto cómo lo marca
  Meta. Con alguna marca, el monto dice «cerca de». El informe va en dólares, la moneda de la tarjeta.
- RF-147: el informe lleva los ajustes encendidos en el mes y lo que cambiaron (`ajustesEncendidosEn`, que ahora reusa
  `ajustesEncendidos` de la aprobación).
- La salida son tres pasos, cada uno de una persona asignada y en la cadena del cliente: la baja, el archivo y la
  entrega.
  - La baja calla al bot y le pide a Meta la baja del BSP: desuscribe y revoca el token, y el número, la cuenta y el
    portafolio se quedan con el cliente.
  - La baja le avisa al cliente, así que no puede pasar sin que se entere (O10 y O11). Después, el bot no vuelve a
    encender: `faltanParaEncender` pide que no haya baja.
- El archivo lleva las fichas vigentes, porque las vencidas ya no existen, y las cifras: informes del mes, cifras por
  versión (`cifrasPorVersion`, la de RF-118), pedidos pagados y citas por mes. Va con su huella SHA-256.
  - La entrega confirma esa huella y vuelve a armar el archivo con el mismo corte.
  - Si algo cambió entretanto (por ejemplo, un mensaje que llegó con el bot callado), la huella no cuadra y hay que
    generar otro archivo.
- Con la entrega se borra el cliente entero en un solo paso del almacén (`borraInquilino`): su registro, todas sus
  colecciones, su cadena y sus llaves de idempotencia.
  - Queda una constancia firmada con la llave de la plataforma (Ed25519, como las anclas), fuera del almacén de los
    clientes.
  - La constancia lleva el id del cliente, quién pidió y quién entregó, la huella del contrato de encargado y la del
    archivo, cuántos documentos se borraron por colección y la cabeza de la cadena antes de borrarla. No lleva
    nombres, teléfonos ni texto.
  - Los casos comunes se quedan.
- Brechas:
  - **Las anclas del cliente se quedan en su almacén aparte.** Son hashes firmados por la plataforma, sin datos; junto
    con la cabeza que guarda la constancia, prueban qué se borró.
  - **El registro de altas del BSP guarda su alta con estado «baja»**, con los ids de Meta y del cliente: es la
    constancia de la agencia ante Meta. Retirar la línea de crédito sigue siendo manual.
  - **La entrega del archivo es procedimiento.** El código entrega un texto con su huella; que llegue a quien firmó el
    contrato no lo puede comprobar.
  - **Un respaldo del almacén conserva lo borrado** hasta que vence: es la misma brecha de TAR-46.
  - **El almacén de producción tiene que implementar `borraInquilino`**, en el esquema de la fase 8.
  - **El informe no convierte a pesos.**
- Pruebas: 179 en verde, las 168 de antes más 5 en `pruebas/agencia-informe.ts` y 6 en `pruebas/agencia-salida.ts`.
  Hay 32 contrapruebas, una por control, y cada una pone en rojo su prueba:
  - del informe: el cierre en el `tic`, una vez por mes, solo lo que sale y solo de ese mes, cada marca de lo no
    verificado, el precio de Meta, los ajustes y su mes, el contrato, el desfase y el cupo que anota el envío;
  - de la salida: la asignación, la baja repetida, el canal, el bot que calla, el aviso, el encendido tras la baja, el
    orden de los pasos, la huella, el archivo que se vuelve a armar, las fichas vencidas y las cifras;
  - del borrado y la constancia: el borrado, el registro, los vistos, la firma, el nombre en la constancia, la
    constancia guardada y la cadena olvidada.

**Fase 8, panel y recorrido (2026-12-28, TAR-43).** Los criterios de finalización del modo agencia, en
`agencia/modo.ts`, la página `/agencia-ventas-whatsapp`, la propuesta de esquema y tres pruebas nuevas.
- `creaModoAgencia` arma de una vez el encendido, la revisión, el laboratorio, la aprobación y la salida, sobre el mismo
  almacén, la misma asignación, la misma cadena y el mismo reloj. Lo usan la app y el recorrido; no añade lógica.
  - Sin llave de firma de la plataforma, la entrega se niega antes de borrar: un borrado sin constancia no se prueba.
  - Tres lecturas que pedía el panel, cada una por `entra` y en la cadena: los cambios que esperan aprobación
    (`pendientes`), los informes del mes (`informes`) y los casos del cliente y los comunes (`casos`).
- El recorrido (`pruebas/agencia-recorrido.ts`) sigue el orden de la spec con dos clientes sintéticos y un contacto que
  escribe a los dos: alta, conversación, traspaso al teléfono del cliente, corrección, caso, un cambio que pasa los
  casos y se enciende con aprobación, el informe del mes, el borrado a los 30 días con el reloj desplazado, el olvido a
  pedido y la salida con su constancia. El alta empieza donde la deja `bsp.recibe`; la ventana de Embedded Signup tiene
  su prueba en `agencia-alta.ts`.
- `pruebas/agencia-cobertura.ts` lee los títulos de las pruebas: RF-97 a RF-157, cada uno nombrado por al menos una.
- El esquema propuesto suma nueve tablas del modo agencia y se valida en PGlite sin aplicarse:
  - La asignación sale de `t25.workspace_personas`, la de la plataforma, por el workspace de cada cliente: no se copia.
    SUPUESTO: la persona de t25 es la misma que la sesión.
  - La versión no se modifica (disparador); la cadena solo se agrega (sin `update` ni `delete`).
  - Las huellas y las constancias no las lee ninguna sesión. El dueño ve solo su informe del mes.
  - Sacar a un cliente es borrar su fila: todo lo suyo cae en cascada, y quedan su constancia (sin llave foránea) y los
    casos comunes (sin cliente).
- La página de la agencia, solo en el laboratorio (`VENTAS_WA_LABORATORIO=1`):
  - `VENTAS_WA_AGENCIA_TOKENS` da a cada persona su token y sus clientes; en producción la asignación es la de t25.
  - Con ella, la persona revisa y marca, saca un caso con su confirmación, corrige, aprueba, frena un tema, vuelve
    atrás, lee el informe y los avisos que recibió el cliente, y da su salida.
  - Las constancias van a su archivo, firmadas con la llave de las anclas. Los avisos del laboratorio se guardan en
    memoria y el panel los enseña.
- Las capturas (`e2e/capturas.mjs`) recorren la agencia por HTTP con la app construida: los dos clientes pasan a la
  agencia, un contacto escribe a los dos, la corrección se aprueba y se ve en el bot, un caso sale de una conversación,
  y la tienda sale con su constancia. Hay fotos a 1440 y 390 px.
- Brechas:
  - **El esquema no esconde el teléfono a la persona de la agencia.** Lo esconde el código.
  - **La página no está detrás del login de la app**: el token de laboratorio decide la persona. En producción, la
    sesión de t25.
  - **Los casos comunes de la app viven en memoria.**
  - **En las capturas no cierra ningún mes**, porque el reloj es el real. El informe del mes lo prueba el recorrido.
- Pruebas: 196 en verde, las 179 de antes más el recorrido (11), la cobertura (2) y 3 del esquema. Quince contrapruebas
  ponen en rojo, cada una, la prueba que vigila. La que dejaba en `pendientes` un catálogo del cliente ya descartado no
  tumbaba ninguna: ahora la atrapa RF-152.

### Modelo de amenazas del modo agencia (C3) — firmado al fusionar su PR

> Extiende el C3 del laboratorio (`tools/ventas-whatsapp/piloto/C3-modelo-de-amenazas-BORRADOR.md`), que sigue valiendo
> para cada bot. Aquí va lo que cambia cuando una agencia opera los bots de muchos clientes reales. Sin este C3 firmado,
> la AISIA del modo agencia firmada y el gate humano, no se conecta el número de ningún cliente. La firma es del
> laboratorio, al fusionar el PR que la trae (GOBERNANZA §2, desde el CDC del 2026-12-28). Ningún agente la escribe
> por su cuenta. (Enmendado el 2026-12-28; antes decía «La firma es humana y ningún agente la fabrica».)
>
> **Lo que firma esta firma.** Este C3 y, por referencia, las filas del C3 del laboratorio que valen para cada bot en el
> modo agencia: inyección y tema ajeno (O1), precio inventado, pago falso, carrito manipulado, `ctwa_clid`, `flow_token`
> y webhook falso (O2), duplicados y denial-of-wallet (O4), cruce entre inquilinos (O6), secretos y tokens juntos
> (activos 1 y 7) y alta fraudulenta (O7), con su brecha tal como está escrita. No firma las de N-01 (pool de números,
> cuarentena y O9) ni la línea de crédito (O8): no son del modo agencia, y siguen en borrador para el vendedor de una
> pyme sola.

**Activos que toca** (por daño si se comprometen):
1. **El acceso de la agencia a Meta**: su portafolio, la app de Tech Provider (un solo secreto firma los webhooks de
   todos los clientes) y el token de negocio de cada cliente. Quien los tiene habla en nombre de todos a la vez.
2. **El texto de los últimos 30 días de todos los clientes**: lo que escribió gente que no firmó nada.
3. **Las fichas por contacto**, hasta 6 meses: lo que se recuerda de cada persona.
4. **Las versiones del bot**: lo que se le dice al público en nombre de cada cliente.
5. **Los casos comunes** y, si un día existe, el modelo afinado con ellos: lo único que pasa de un cliente a todos.
6. **El canal de cada cliente**: la calidad de su número ante Meta y su tarjeta.
7. **El archivo de salida** de un cliente: todas sus fichas en un solo lugar.
8. **El presupuesto de IA** de la agencia.

**Fronteras que cruza** (lo nuevo frente al C3 del laboratorio):
- **El panel de la agencia**: una persona autenticada entra a conversaciones de terceros, y su cuenta se puede robar.
- **Lo que escribe una persona de la agencia** como corrección o como caso común: entra al bot de un cliente o al
  laboratorio de todos.
- **La confirmación de un caso desidentificado y la aprobación de una versión**: confiables pero falibles (O3).
- **El aviso fuera del chat** (RF-109): información de la plataforma que sale por un canal ajeno.
- **El filtro de 8 palabras**: la única pieza que lee huellas de todos los clientes a la vez.
- **El pedido de baja y la entrega del archivo de salida**: alguien dice ser el cliente.
- **Los webhooks `account_update` y los errores de pago** de Meta: deciden pausas.

**Flujos** (en negrita, donde cruzan una frontera):
1. Quien escribe → **Meta → webhook firmado** → frontera del número → barreras → **proveedor de IA** (vista sin
   teléfono) → barreras de salida → **Meta** → quien escribe.
2. Traspaso → **aviso fuera del chat** → el cliente contesta en su app → **eco por webhook** → el bot calla.
3. **Persona → panel** → conversación (acceso en la cadena) → marca o corrección → versión candidata → laboratorio sin
   envíos → **aprobación** → versión activa.
4. **Persona → caso desde una conversación** → redactor → **confirmación** → casos de ese cliente.
5. **Persona → caso común** → filtro de huellas → casos comunes → (afinado, no construido).
6. **Pedido de baja** → archivo de salida → **entrega** → borrado con constancia.

**Atacantes relevantes**. O1 a O9 siguen como en el C3 del laboratorio, salvo O8: Tech Provider no tiene línea de
crédito.
- **O1, quien escribe**: pide la ficha o los pedidos de otra persona, o datos de otro negocio de la misma agencia;
  escribe a propósito para que su conversación termine como caso y envenene el laboratorio del cliente.
- **O2, contraparte deshonesta**: un `account_update` o un error de pago falsos para pausar el bot de un cliente.
- **O3, fatiga de aprobación**: quien aprueba la versión número 40 sin leer el cambio, o confirma desidentificaciones
  sin mirarlas.
- **O6, compromiso de la plataforma**: con todo en un lugar, comprometerla es comprometer a todos los clientes.
- **O10, persona de la agencia**, mal intencionada o con la cuenta robada: lee clientes que no tiene asignados; mete
  en una corrección un precio, una promesa o una liga; copia texto real en un caso común para sacarlo de su cliente;
  usa el rechazo del filtro como oráculo para saber si una frase está en las conversaciones de otro cliente; pide la
  salida de un cliente para quedarse con sus fichas.
- **O11, quien se hace pasar por el cliente**: pide la baja, el archivo de salida o un cambio del bot por teléfono o
  por correo.

**Controles (y la brecha que queda)**:

| Amenaza | Control | Brecha abierta |
|---|---|---|
| Teléfono al proveedor de IA | Vista por herramienta y número de quien escribe reemplazado; modelo espía en el recorrido (fase 1, hecho) | Lo que la persona escribe de sí misma (su nombre, su dirección) sí va al modelo: lo cubre el compromiso de no entrenar (RF-103), no el código |
| Enlazar a la misma persona entre clientes (O1, O10) | Seudónimo por cliente (fase 1, hecho); fichas que nunca se juntan (RF-137) | Quien tenga la llave de los seudónimos y el teléfono puede recalcularlos: la llave va en la bóveda, con los tokens (P-02) |
| Persona sin asignación (O10) | `Personal` con una sola fuente; «no existe» idéntico (fase 5, hecho); cada acceso en la cadena | Una persona asignada sí lee todo su cliente: el registro detecta, no impide. Nadie revisa todavía el registro: falta una revisión periódica con dueño |
| Corrección maliciosa o equivocada (O10, O3) | La versión solo aporta datos y las barreras están en código; casos del cliente y comunes en verde. La aprobación depende de lo que toca el cambio (RF-144 a RF-154): los datos del negocio los confirma el cliente, y el comportamiento, otra persona. La pantalla pone arriba lo que cambió en precios, horarios y ligas. Vuelta atrás y freno de tema al instante (fase 6, hecho) | Un ajuste lo aprueba quien lo escribió (RF-146): es el precio de la agilidad, acotado porque un ajuste con cifras o promesas sube de tipo. Los casos garantizan que no se rompa lo cubierto, no que el cambio sea bueno |
| Esquivar la clasificación (O10) | El tipo lo calcula el código: por campo de la versión y, en el texto libre, por cifras, montos y palabras de promesa (fase 6, hecho) | La clasificación del texto es léxica: una promesa redactada sin esas palabras pasa como ajuste. Detrás sigue la barrera de salida, que no deja pasar un monto sin respaldo del catálogo |
| Texto real a otros clientes o a un modelo (O10) | Casos del cliente solo en su cliente, por tipo; el caso común es sintético y escrito por una persona, con filtro de huellas; el afinado no ve a los clientes (fase 6, hecho) | El filtro solo compara contra lo guardado (30 días) y contra 8 palabras seguidas: una paráfrasis pasa. La última barrera es la persona que lo escribe |
| El filtro como oráculo (O10) | Responde sí o no, sin cliente, conversación ni fragmento; cada consulta queda anotada con quién la hizo en el almacén de los comunes; tope de consultas por persona al día (fase 6, hecho). (Enmendado el 2026-12-27; antes decía «cada consulta queda en la cadena con quién la hizo»: las cadenas son por cliente, y la consulta no es de ninguno) | Un sí o no sobre 8 palabras sigue siendo información. Con el tope y el registro, sondear es lento y deja rastro: se acepta así y se vigila en el registro |
| Envenenar el laboratorio (O1) | Un caso nace de una conversación solo si una persona lo elige, y se queda en ese cliente (fase 6, hecho) | Elegir un caso envenenado sin verlo es O3 |
| Desidentificación sin mirar (O3) | El redactor marca lo que encontró; se confirma caso por caso, nunca en lote; sin confirmar no se guarda (RF-123) (fase 6, hecho) | El redactor no lo encuentra todo (un apodo, una calle sin número): la cerradura real es la confirmación, y es humana |
| Compromiso de la plataforma (O6) | Texto a 30 días y fichas a 6 meses (fase 4, hecho): lo que se puede robar es poco por construcción; tokens y llaves fuera del almacén y de la configuración | **P-02 abierta**: hoy los tokens salen del entorno. Con muchos clientes reales, la bóveda es condición, no recomendación |
| Un respaldo que guarda lo borrado | — | **Abierta**: un respaldo del almacén de más de 30 días rompe RF-129 sin que el código lo vea. El inventario de respaldo (`BUSINESS_LOGIC.md` §4) tiene que fijar 30 días o menos, o dejar el texto fuera |
| Aviso fuera del chat | Lleva tipo, motivo y una referencia al contacto, nunca texto de la conversación | El canal no está decidido (duda de RF-109), y cada opción cambia quién más lo ve: un correo también lo lee su proveedor |
| Archivo de salida (O11, O10) | Solo con una baja registrada por una persona de la agencia; se entrega a quien firmó el contrato de encargado; la constancia dice quién lo pidió y a quién se entregó; la baja le avisa al cliente y se entrega la huella del archivo generado (fase 7, hecho) | Saber que quien pide es el cliente es un procedimiento, no código: va en el contrato de encargado |
| Pausa falsa (O2) | Webhooks con `X-Hub-Signature-256`; la pausa avisa al cliente y es reversible | Con el secreto de la app robado se puede para todos: es el activo 1 |
| La cuenta de la agencia en Meta (activo 1) | Doble factor primero en la cuenta y luego en el portafolio (`piloto/ALTA-EN-META.md` §1 bis); webhooks verificados; dominio verificado por etiqueta | Rotación del secreto de la app: sin procedimiento escrito, igual que en el C3 del laboratorio |
| Gasto en la tarjeta del cliente | Del negocio, solo utilidad atada a un pedido o cita (fase 1, hecho); frontera del número por cliente; reporte mensual con lo no verificado marcado (fase 7, hecho) | Los límites de la frontera siguen siendo ficticios (TAR-32) |
| El panel de la agencia (fase 8, O10 con la cuenta robada) | La persona entra a sus clientes asignados y a nada más; cada apertura en la cadena del cliente. En el laboratorio, un token por persona; en producción, la sesión de t25 y su asignación (`t25.workspace_personas`), que el esquema propuesto no copia | La página del laboratorio no está detrás del login de la app: el token decide la persona. El esquema no esconde el teléfono a la persona de la agencia, lo esconde el código. SUPUESTO: la persona de t25 es la misma que la sesión |
| La guarda del canal real | Solo el simulador local arranca sin la declaración: cubre el host con punto final y el BSP de otro dominio, con prueba (fase 1, hecho) | Sigue siendo una declaración en el entorno, no la verificación de una firma (TAR-26) |

**Prioridad antes del primer cliente real**: (1) la fase 1 entera, porque son fugas que ya existen; (2) P-02, la
bóveda, con la llave de los seudónimos dentro; (3) la corrida con el modelo real (TAR-28); (4) la retención de los
respaldos; (5) quién revisa el registro de accesos (TAR-47). Quién aprueba un cambio quedó decidido el 2026-12-26
(RF-144 a RF-156). La AISIA del modo agencia (§5) pone las mismas condiciones y las numera.

Firmada por: **lisagomez** (el laboratorio), al fusionar el PR  Rol: responsable del proyecto  Fecha: la de la fusión

### Antes del primer cliente real (fuera del código)

Los criterios de finalización de la spec, con lo que pide cada uno:
- La verificación del negocio aprobada por Meta (enviada el 2026-12-25) y la revisión de la app con los dos permisos
  (`piloto/ALTA-EN-META.md` §1 y §2). La verificación quedó aprobada (vista el 2026-12-28); falta la revisión.
- Este C3 firmado, y la AISIA rehecha para la agencia y firmada: hechos al fusionar su PR. La AISIA vive en
  `.claude/gobernanza/AISIA-ventas-whatsapp-agencia.md`; la de `piloto/C4-AISIA-BORRADOR.md` era del modelo de una
  pyme. (Enmendado el 2026-12-28; antes decía «Este C3 firmado, y la AISIA rehecha para la agencia y firmada: la de
  `piloto/C4-AISIA-BORRADOR.md` es del modelo de una pyme».)
- P-02, la custodia de los tokens, resuelta. Decidida y construida el 2026-12-28 (sección siguiente); falta
  desplegarla.
- La clase `agente-ventas-whatsapp` en el routing con su CDC, y la corrida real del arnés de 200 (TAR-28).
- El contrato de encargado y el texto para el aviso de privacidad del cliente. Los redacta alguien con conocimiento
  legal; el código solo registra que existen (RF-101 y RF-102).
- El almacén de producción y su respaldo. El JSON sirve al laboratorio; aplicar el esquema propuesto es una migración y
  pasa por gate humano.
- El gate humano del primer número.

### El custodio de los tokens (P-02, TAR-29; decidido por el laboratorio el 2026-12-28)

De la propuesta de ese día, el laboratorio eligió Cloudflare, que el custodio envíe él los mensajes y un token de
usuario de sistema de 60 días. Lo construido, contra el simulador:
- `src/custodio/`: el núcleo y el protocolo con la app. Cada token va cifrado con AES-GCM en su compartimento, con el
  nombre como dato asociado; la app recibe referencias, nunca tokens; cada apertura queda registrada sin el token ni
  el mensaje; la llave maestra rota con `recierra`; y el seudónimo sale de una llave propia del custodio (condición
  2 de la AISIA del modo agencia).
- `custodio/worker.mjs`: el Worker, con un Durable Object por compartimento, uno para el índice y otro para el
  registro. Su configuración, `custodio/wrangler.toml`.
- `meta/bsp-http.ts`: las llamadas del alta contra la Graph API. Solo las hace el custodio.
- La app envía, da de alta y pide seudónimos por el custodio. Contra Meta no arranca sin él, ni con tokens en el
  entorno (`guardaCustodio`).
- 19 pruebas nuevas (215 en el paquete) y 28 contrapruebas, cada una en rojo en la prueba que vigila.

La revisión de la AISIA del borde es su Anexo A, firmado al fusionar su PR: autoriza desplegarlo y probarlo con el número
de prueba de la app de Meta, y para el token de un cliente real pone cinco condiciones más.

**Desplegado el 2026-12-29** en una cuenta de Cloudflare solo para él, `t25-custodio` (cuenta 4 de
`docs/CLOUDFLARE-PANEL.md`), con la app de Meta «Turno25 Agencia» del portafolio verificado. En vivo se comprobó: sin
credencial o con una inventada, 401; la de la app no administra (403); el canje de un código falso llega a Meta con los
datos de la app y Meta lo rechaza; el seudónimo y el registro de aperturas. Los Durable Objects quedaron con
almacenamiento SQLite y la jurisdicción `us`; los logs, la telemetría y las URL de vista previa, apagados.

**La puerta de prueba (decidida por el laboratorio el 2026-12-29).** Por diseño, un token solo entra por el canje del
alta, y ese camino no sirve con el número de prueba: el alta pide un número real y ser Tech Provider. La puerta deja a la
administración sembrar el token temporal del número de prueba (24 h), y nada más:
- viene cerrada; se abre solo desplegando con `--var CUSTODIO_PUERTA_PRUEBA:1`, y cualquier despliegue sin esa opción
  la cierra;
- abierta, el custodio no acepta ningún cliente real (ni canje ni guarda), y no se usa si ya guarda uno;
- lo sembrado vence a las 24 h, como el token temporal de Meta, y `retira_prueba` lo borra antes;
- 4 pruebas nuevas (219 en el paquete) y 17 contrapruebas más.

**Probado con el número de prueba el 2026-12-30**, por esa puerta (cuenta 4 de `docs/CLOUDFLARE-PANEL.md`):
- se sembró el token temporal y se borró la copia local;
- la plantilla `hello_world` salió por el custodio con la credencial de la app, y llegó al WhatsApp del laboratorio;
- se retiró el token, y otro despliegue cerró la puerta.

Falta: decidir cada cuánto se rota (propuesta: una vez al año y ante cualquier sospecha); un límite de peticiones en el
custodio, que hoy no tiene; y el resto de las cinco condiciones del Anexo A antes del primer token real.

### Lo que este plan no decide

Se construye detrás de una interfaz o de un parámetro, y se decide aparte:
- **El canal del aviso de traspaso** (duda de RF-109): `AvisoAlCliente` con un adaptador simulado.
- **El plazo de 15 minutos y el horario** (duda de RF-111): un dato por cliente, no una constante.
- **El umbral de 8 palabras** (duda de RF-126): un parámetro.
- **El cobro de la agencia al cliente** (duda abierta de la spec): no se construye.

Decidido al revisar este plan, el 2026-12-26, y ya en la spec: **quién aprueba un cambio del bot** (antes, duda de
RF-120) y **el catálogo que sube el propio cliente**, que este plan había levantado como duda nueva. Los dos quedaron
en RF-144 a RF-156.
