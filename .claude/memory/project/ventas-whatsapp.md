# WhatsApp: vendedor IA y modo agencia

**Al día al:** 2026-12-30

> **25/12, el modo agencia:** el laboratorio quiere operar WhatsApp Business por API **como agencia** que maneja los
> WhatsApp de sus clientes. El diagnóstico de ese día:
> - Las piezas existen, pero para el modelo vendedor/BSP.
> - Falta elegir la ruta con Meta: Tech Provider, Reseller o un BSP de terceros.
> - La plataforma t25 (workspaces por cliente) y esta herramienta no se conocen.
> - No hay bandeja multicliente ni plantillas o campañas.
> - Persistencia en JSON, la bóveda en memoria (P-02) y el LLM real sin medir.
> - C3 y C4 hay que rehacerlos para el modelo agencia, y falta un contrato de encargado con cada cliente: el daño a
>   sus contactos no lo firma nadie (límite de C5).
> - El negocio lo decide el laboratorio: qué vende la agencia, el precio, el primer cliente y el KPI.
>
> **Lo hecho el 25/12:**
> - turno25.com, verificado como dominio del portafolio Turno25.
> - La verificación del negocio, enviada como persona física. **Meta la aprobó** (vista el 28/12; la fecha el 25/12).
> - Lo aprendido (constancia del SAT, dos pasos primero en la cuenta propia, la etiqueta que no se borra), en
>   `piloto/ALTA-EN-META.md` §1 bis.
> - Los interruptores de «Data sharing», apagados (C4).
> - El pie y la etiqueta del sitio entraron con el #473, fusionado el 26/12.
>
> **26/12:** la rama `ventas-whatsapp/fep-7-dias` esperó del 13/12 sin PR (nadie corrió `~/pr-fep.sh`). Ese día se
> le mezcló `main`, se le sumó lo del 25/12 y entró a `main` por el #474. La spec del modo agencia se aprobó ese
> mismo día: ver el final de esta nota.

> 13/12: la entrada gratis por anuncio pasó de 72 h al tope de 7 días (rama `ventas-whatsapp/fep-7-dias`; el
> simulador usa el tope entero y leer `conversation.expiration_timestamp` en el canal real sigue pendiente). La
> lista del alta en Meta, verificada contra la documentación oficial, está en `piloto/ALTA-EN-META.md`, con cinco
> cambios de Meta que el código aún no recoge: el código de Embedded Signup vive 5 min (no 30 s), el flujo v5
> empieza por el número y separa la cuenta de WhatsApp de la Messaging account, Access Verification se retiró, el
> cupo de 1,000 ya está en la página oficial (P-06) y el crédito en MXN se contradice entre páginas. Ese día se
> recomendó no abrir WhatsApp, CRM ni Muse (API de Muse Spark sin confirmar) sin pyme piloto: el nicho elegido el
> 29/11 es la evidencia fiscal por despachos; la puerta sería un despacho que pida recibir documentos por WhatsApp.

> Vendedor con IA en WhatsApp para pymes — goal fases 0-3 CONSTRUIDO el 2026-09-30 en la rama ventas_ia_waba (worktree), mergeado en #195 (01/10); líneas N-01 números y N-02 BSP propio; qué quedó pendiente para el piloto
>
> Su línea del índice decía: mergeado en #195 y #198 (01/10; frontera, alta segura, plataforma); fases 0–3 contra simulador de Meta; sin LLM real; D-02 revertida → N-01 números; N-02 BSP propio; pendientes en tools/ventas-whatsapp/piloto/

**2026-09-30:** goal compilado (`docs/goals/ventas-ia-waba.md`, fuente `docs/INVESTIGACION-ventas-ia-whatsapp.md`) y
CONSTRUIDO en la misma sesión, en el worktree `.claude/worktrees/ventas_ia_waba` (rama `ventas_ia_waba`). **Mergeado a main en el PR #195** (2026-10-01, `e40b665`; validate 28/28 sobre el mismo árbol, ya con el #196). Fila
pendiente en el índice del portafolio (blueprint).

Qué hay: `tools/ventas-whatsapp` (núcleo sin dependencias + simulador de Meta + laboratorio + `./a2a` con el SDK),
`src/features/ventas-whatsapp` (panel `/ventas-whatsapp`, `/laboratorio-ventas-whatsapp`, rutas `/api/ventas-whatsapp/*`),
63 pruebas en la herramienta, e2e por HTTP con capturas (`node tools/ventas-whatsapp/e2e/capturas.mjs`), y el paquete
del piloto en `tools/ventas-whatsapp/piloto/` (borradores C3 y C4 SIN firmar, propuesta de CDC del routing, decisiones
abiertas P-01..P-08, REPORTE).

Decisiones del laboratorio: fases 0–3 en laboratorio; SIN LLM real (modelo simulado + adversarial; el real queda «no medido»).
Segunda vuelta (mismo día): optimización con enrutador determinista (−86 % tokens en A/B con cola larga), cronómetro de
ventanas, cadena de hashes por inquilino con anclas Ed25519, A2A por propósito (tokens con skills), roadmaps de costos
(ficticio) y de conversaciones-plantilla generados del código, grafo del producto en `docs/grafos/ventas-ia-waba.json`.
DESCARTADO por el laboratorio: TypeSafe (D-01). La gestión de teléfonos (D-02) se descartó y **el mismo día se
revirtió**: es la línea de negocio **N-01** (venta a nombre de la pyme o renta del pool, cuarentena de 90 días que NO
se firma). Tercera vuelta, a pedido del laboratorio: **BSP propio (N-02)** — Tech Provider para el piloto, Solution
Partner en la escala (P-10); `src/bsp/` con Embedded Signup (código de 30 s), bóveda, factura por modalidad,
conciliación y tope de crédito que solo frena marketing. Hallazgo: la línea de crédito de Meta NO admite MXN (riesgo
cambiario nuestro). P-09 proveedor de números (registro de líneas con identidad del titular, reforma 2025: sin
verificar). 87 pruebas en la herramienta.

**Why:** ERP D-27 / regla 10 (cliente real para fabricar el pack) y AGENTS.md (canal de chat real exige C3 + C4 + gate).
**Cuarta vuelta (2026-10-01, mergeada en el PR #198, `bafebe2`; la copia de trabajo ya se borró):** frontera del
número (contención de contactos nuevos y modo protegido sin modelo, límites ficticios 40/400 por hora; lista de
bloqueo), alta segura (liga firmada de un uso, origen estricto: la muestra de Meta con `endsWith('facebook.com')`
deja pasar evilfacebook.com; token a la bóveda solo tras suscribir), altas y pool en archivo, y la página
`/plataforma-ventas-whatsapp` (token propio, solo laboratorio). Hallazgo: el arnés adversarial era una granja.
**How to apply:** para seguir: firmar C3/C4, ser Tech Provider (revisión de la app de Meta), elegir proveedor de números (P-09), CDC de `agente-ventas-whatsapp` en routing y corrida real del arnés de 200,
P-02 vault, P-03 procesador, calibrar los límites de la frontera con el piloto. Hallazgo de la casa sin arreglar: `prueba-tools.mjs`
cuenta «0 pruebas» porque busca `ℹ pass` y `node --test` sin TTY emite TAP; el veredicto sí sale del exit code
(demostrado con una siembra). Relacionado: [template-es-para-herramientas-reusables](../project/herramientas-empaquetadas.md), [validate-en-worktree](../feedback/validate-en-worktree.md).

**Contrato de WhatsApp: PENDIENTE por decisión del laboratorio (14/10).** Para cuando se retome con `/new-app`: el material está en `docs/goals/ventas-ia-waba.md`, la investigación y `tools/ventas-whatsapp/piloto/`; solo faltan 5 decisiones del laboratorio: costo actual (ventas perdidas por no contestar), KPI (conversión chat→pago o primera respuesta sin humano, meta tras medir), pyme piloto (P-08), cobro (vendedor, N-01 números, N-02 margen BSP; tarifa oficial MXN P-05; crédito de Meta sin MXN) y retención (P-07, define el respaldo). Conectar un número real exige además firmar C3 y C4 (paso 1 de 13 del checklist).

**2026-10-14:** el conteo TAP de `prueba-tools.mjs` quedó arreglado en el PR #265 (lee `ℹ pass` y `# pass`, suma, y sin resumen dice «sin conteo»). Ojo: `npm run prueba:tools` suelto con `dist/` desfasados da rojo de entorno; `npm run prepara:gate` antes.

**2026-12-26, la spec del modo agencia:** la 036 se enmendó con el modo agencia (RF-97 a RF-143; RF-15, RF-81 y
RF-90 corregidos por los cambios de Meta), y el laboratorio la aprobó el mismo día. Lo decidido:
- Un bot con IA por cliente, como Tech Provider: cada cliente le paga a Meta con su tarjeta.
- Los traspasos los contesta el cliente en su teléfono; la agencia no atiende chats.
- Sin giros regulados.
- El texto se guarda 30 días; la ficha por contacto se borra a los 6 meses sin escribir.
- Entre clientes, y para afinar un modelo, solo casos sintéticos: el texto real no sale de su cliente (límite de
  C5, no se firma).
Sus dudas abiertas, entre ellas el canal del aviso de traspaso, quién aprueba un cambio del bot, el cobro de la
agencia, el primer cliente y el KPI, están al final de la spec. Lo siguiente es el plan (C3 va ahí).

**2026-12-26, el plan del modo agencia (aprobado ese día, TAR-34):** va al final de `plan.md` de la 036, en nueve
fases, con el C3 del modo agencia en borrador y las tareas TAR-34 a TAR-47. Al mapear el código salieron cuatro
cosas que ya pasan, y la fase 1 las cierra antes que nada nuevo:
- el teléfono de quien escribe llega al proveedor de IA dentro del pedido;
- el seudónimo de una persona es el mismo en todos los clientes;
- una plantilla desconocida se cobra como utilidad, así que nada frena el marketing;
- la guarda del canal real se salta con `graph.facebook.com.`.
Atacante nuevo en el C3: O10, la persona de la agencia, que puede usar el filtro de 8 palabras como oráculo.
Al revisar el plan, el laboratorio decidió quién aprueba un cambio del bot (segunda enmienda de la spec, RF-144 a
RF-156): lo decide el tipo de cambio, que calcula el código. Los ajustes los aprueba la agencia; los datos del negocio,
el cliente (si él lo pidió, su pedido cuenta); el comportamiento, otra persona de la agencia. Volver atrás y frenar
un tema son inmediatos. El plan entró a `main` por el #476 y el laboratorio lo aprobó entero (TAR-34); el C3 sigue
sin firmar (TAR-44). Ese día aprobó también la parte retroactiva de la spec, RF-1 a RF-96, con sus dudas abiertas
(TAR-24). Lo siguiente es construirlo por fases con `/bucle-agentico`, empezando por la 0 y la 1.

**2026-12-27, fase 0 del modo agencia (TAR-35), en la rama `ventas-whatsapp/agencia-fase0`:** el alta lee la forma
de Embedded Signup v5 y el código vive 5 min. `canal.wabaId` sigue con ese nombre y es la Messaging account; la cuenta
de WhatsApp va en `canal.cuentaWhatsappId` y la coexistencia en `canal.coexistencia` (RF-100 la leerá en la fase 2).
Como Meta ya no termina el alta sin número, el número del pool se reserva antes con la liga (`bsp.reservaNumero`) y
al volver se comprueba con Meta (`telefonoDe`). El cupo de 1,000 quedó verificado (P-06) y RF-17 enmendado.
`ficticio` es booleano. Paquete: 100 de 100. PR #483.

**2026-12-27, fase 1 (TAR-36), rama `ventas-whatsapp/agencia-fase1` apilada sobre la 0:** al modelo va una vista
(`agente/vista-modelo.ts`: campos por herramienta y el número de quien escribe como «[su número]»); el id de
conversación y el seudónimo de la cadena llevan el inquilino; solo salen plantillas de utilidad con su pedido o cita
(`agente/plantillas.ts`); la guarda del canal deja arrancar sin C3/C4 solo al simulador local (`meta/guarda.ts`); el
almacén borra. Paquete: 108 de 108, con seis contrapruebas. PR #485.

**2026-12-27, fase 2 (TAR-37), rama `ventas-whatsapp/agencia-fase2`:** la liga firmada dice si el alta es de la
agencia; entonces es Tech Provider y antes del canje se revisa RF-97 (portafolio y número propios, nada del pool).
`agencia/encendido.ts`: giros en lista cerrada (RF-99), requisitos con constancia de quién, cuándo y huella, y el bot
enciende solo sin faltantes. `agencia/vigilancia.ts`: aviso al 80 % del cupo, pausa sin reintento con el 131042
(verificado en la página de errores de Meta; llega por respuesta o webhook) y aviso de cada pausa, por `Avisos`
inyectado. El panel del dueño salió a `panel.ts`. Paquete: 120 de 120. PR #486.

**2026-12-27, fase 3 (TAR-38), rama `ventas-whatsapp/agencia-fase3` apilada sobre la 2:** el traspaso lo contesta el
cliente en su app (el panel ni lo toma ni contesta); `soporte` avisa por `Avisos` al abrir el caso, con motivo,
nombre y 4 dígitos; el eco del dueño marca el caso como tomado. `agencia/horario.ts`: franjas en la zona IANA del
cliente con `Intl`; fuera de horario se dice a qué hora contestan; `vendedor.tic()` recuerda una vez a los 15 min de
horario. El laboratorio decidió que el horario no es opcional: RF-157, sin él no enciende. Paquete: 126 de 126.
PR #489; RF-157 en el #492.

**2026-12-27, fase 4 (TAR-39), rama `ventas-whatsapp/agencia-fase4` apilada sobre el #492:** dos cerraduras del
borrado, `conPlazos` (toda lectura del vendedor) y `barre` en `vendedor.tic()`; texto a 30 días, ficha a 6 meses
desde `ultimoMensajeEn`. Ficha con preferencias de una lista cerrada por cliente (`registraVocabulario`, filtrada
contra datos sensibles). El olvido se cumple al momento y avisa al cliente. Aviso de asistente al empezar cada
conversación. Paquete: 132 de 132. PR #495.

**2026-12-27, fase 5 (TAR-40), rama `ventas-whatsapp/agencia-fase5` apilada sobre la 4:** `agencia/revision.ts` con
`Personal` inyectado y una sola entrada (`entra`) que lee siempre asignación y cliente: lo ajeno responde «no existe»
igual que lo inexistente. Cada acceso va a la cadena (`ACCESO_AGENCIA`); sin cadena no se abre. Marcas con motivo de
lista, sin nota. `agencia/versiones.ts`: versión inmutable con huella; el encendido guarda la v1 y cada mensaje, caso y
conversación lleva su versión; la corrección crea una candidata. Paquete: 139 de 139. PR #499.

**2026-12-27, fase 6 (TAR-41), rama `ventas-whatsapp/agencia-fase6` apilada sobre la 5:** `agencia/casos.ts` (casos
como datos y su corrida en un circuito propio, sin envíos), `cambios.ts` (el tipo del diff), `aprobacion.ts` (las tres
vías, vuelta atrás, freno, catálogo del cliente), `laboratorio.ts` y `desidentifica.ts` (casos de una conversación,
confirmados uno por uno), `huellas.ts` (filtro de 8 palabras por HMAC y frontera del afinado). Encender escribe la
versión en el cliente y sus productos. El freno reconoce el tema con otras palabras (`agente/temas.ts`: formas y
raíces a la entrada; a la salida, lo que el bot iba a mandar). Que el modelo sepa de los temas frenados toca su
prompt: `ventas-v2`, sumado al CDC del routing, que espera la corrida real. Paquete: 168 de 168, 44 contrapruebas. La
fase entró por el #505; el freno con otras palabras, por el #509.

**2026-12-28, fase 7 (TAR-42), rama `ventas-whatsapp/agencia-fase7`:** `agencia/informe.ts`: el `tic` cierra cada mes de
facturación con un informe por cliente (lo que salió, gratis por cupo, anuncio o ventana, con costo, y los ajustes del
mes), y marca lo no verificado; cada envío guarda su tipo de precio y si usó cupo. `agencia/salida.ts`: baja (calla al
bot, baja del BSP, aviso al cliente, no vuelve a encender), archivo con huella y entrega de esa huella, que borra el
cliente entero (`borraInquilino`) y deja una constancia firmada sin datos. Paquete: 179 de 179, 32 contrapruebas. PR
#511.

**2026-12-28, fase 8 (TAR-43), rama `ventas-whatsapp/agencia-fase8`, la última del plan:** `agencia/modo.ts`
(`creaModoAgencia`, sin firma no borra), el recorrido de la spec (`pruebas/agencia-recorrido.ts`), la cobertura de
RF-97 a RF-157 por títulos (`agencia-cobertura.ts`) y nueve tablas del modo agencia en la propuesta de esquema (la
asignación sale de `t25.workspace_personas`), en PGlite. La página `/agencia-ventas-whatsapp` (solo laboratorio,
`VENTAS_WA_AGENCIA_TOKENS`) con capturas a 1440 y 390 px. Paquete: 196 de 196, 15 contrapruebas. Entró por el #512.
Queda lo de fuera del código: respaldos (TAR-46), revisión de accesos (TAR-47), P-02 y el CDC del routing con `ventas-v2`.

**2026-12-28, firmas del modo agencia (rama `gobernanza/firma-c3-c4-agencia`, apilada sobre la fase 8):** el C3 del
modo agencia (plan de la spec) y su AISIA (`.claude/gobernanza/AISIA-ventas-whatsapp-agencia.md`), firmados al fusionar
el PR, con el CDC que extiende la firma por fusión a C3 y C4. La AISIA no autoriza conectar ningún cliente real: pone
ocho condiciones antes del gate del primer número. Los borradores de `piloto/` siguen sin firmar. El laboratorio
fusionó el #513 el 28/12: los tres quedaron firmados. La condición 1 va a medias: la verificación de Meta, aprobada;
la revisión de la app, pendiente.

**2026-12-28, el custodio de los tokens (P-02, TAR-29), rama `ventas-whatsapp/custodio`:** de la propuesta del doc
«Propuesta de la bóveda de tokens» (Claude Docs), el laboratorio eligió Cloudflare, que el custodio envíe y token de
sistema de 60 días. Construido contra el simulador: `src/custodio/` (cifrado por compartimento, referencias en vez de
tokens, registro de aperturas, `recierra`, seudónimo con llave propia), `custodio/worker.mjs` (un Durable Object por
cliente), `meta/bsp-http.ts` y la app por el custodio, con `guardaCustodio`. Paquete: 215 de 215, 28 contrapruebas.
Falta desplegarlo; el Worker no se corrió en Miniflare ni en la cuenta. Entró por el #515, sobre el #514 (la nota de
que Meta aprobó la verificación). La revisión de la AISIA del borde es su Anexo A y entró por el #516: **el laboratorio
fusionó los tres el 29/12 y el anexo quedó firmado**. Autoriza desplegarlo y probarlo con el número de prueba; un token real pide 5 condiciones más
(cuenta con dos pasos, límite de peticiones, llaves respaldadas fuera de Cloudflare, Cloudflare como subencargado en el
contrato y el aviso, y una corrida de punta a punta).

**2026-12-29, desplegado.** En una cuenta de Cloudflare solo para él, `t25-custodio` (la cuarta; cuenta 4 de
`docs/CLOUDFLARE-PANEL.md`), con la app de Meta «Turno25 Agencia» del portafolio Turno25 (el verificado; App ID y
secreto cargados, Meta aceptó el par). El token de la cuenta es de 7 días (vence el 2027-01-05): revocarlo al terminar.
Las llaves son de prueba: antes del primer token real, otras, respaldadas. Comprobado en vivo: 401 y 403, el canje
llega a Meta, seudónimo y registro. La URL y el id de la cuenta no van al repo, que es público. Para probar con el
número de prueba, el laboratorio eligió (opción A) una **puerta de prueba** (#518, fusionado el 29/12):
la administración siembra el token temporal de 24 h; abierta, no entra ningún cliente real, y con uno guardado no se
usa; se abre solo con `--var CUSTODIO_PUERTA_PRUEBA:1`. Paquete: 219 de 219; 45 contrapruebas (28 + 17).

**2026-12-30, probado con el número de prueba.** Desplegado desde `main` con la puerta abierta. El laboratorio agregó su
WhatsApp como destinatario y guardó el token temporal con `~/guarda-token-prueba-meta.sh`. Se sembró, se borró la copia
local y salió `hello_world` por el custodio con la credencial de la app: **llegó**. Después se retiró el token y se
desplegó sin la opción: puerta cerrada, sin compartimentos. Los dos ids se identifican con una consulta de solo lectura
a Meta, no por el orden en que llegan. El laboratorio revocó el token de Cloudflare (inválido en la API, copia local
borrada): otro despliegue pide uno nuevo. Queda: rotación, límite de peticiones y las cinco condiciones antes del
primer token real.

**2026-12-30, la revisión de la app enviada.** Para ser Tech Provider (la ruta del 26/12), el laboratorio envió la
revisión de «Turno25 Agencia» con `whatsapp_business_messaging`, `whatsapp_business_management` y `public_profile`
(este lo puso Meta por Facebook Login for Business; no se borra). El panel dijo «la mayoría en 20 días». Lo enviado
(textos, videos y respuestas) está en `piloto/ALTA-EN-META.md`, sección 2 bis. En manejo de datos se declaró solo
Cloudflare: **antes de encender el modelo real o de alojar la app, se actualiza esa respuesta en Meta**. No hay
política escrita para solicitudes de autoridades («None of the above»); escribirla quedó ofrecido. Incidente del día en
`INCIDENTES.md`: el token temporal de API Setup quedó legible en fotogramas que abrí. El laboratorio quitó la
integración comercial (revocado); el aprendizaje y el caso son CDC pendientes. Al revisar una grabación: primero en
pequeño, tapar, y luego mirar la copia.
