# Alta en Meta: lista de pasos para el laboratorio

> Verificada el 2026-12-13 contra la documentación oficial de Meta. Cada paso lleva su fuente (tabla al final, con la
> fecha que muestra cada página). Lo que Meta no confirma va marcado **NO VERIFICADO**, y lo que es razonamiento
> nuestro, **[inferencia]**. Las páginas de Meta cambian: antes de cada paso, abrir su fuente. La sección 1 bis es
> otra cosa: lo que pasó al verificar Turno 25 el 2026-12-25.

## Para qué es y qué NO abre

- **Para qué**: empezar lo que tarda semanas (verificación del negocio y App Review) sin cliente y sin datos de nadie.
  La misma verificación sirve para el vendedor por WhatsApp (paso 6 del checklist de `DECISIONES-ABIERTAS.md`) y
  para la conexión de solo lectura de Growth NOVA (PRP-026).
- **Qué NO abre**: ningún número real. El canal del vendedor sigue cerrado hasta firmar C3 y C4 (paso 1 del
  checklist; la app no arranca el canal sin `VENTAS_WA_C3_C4_FIRMADOS=1`). Los videos de App Review se graban con el
  panel de Meta (cURL desde API Setup) hacia teléfonos del propio laboratorio, no con nuestra app.
- **Tokens**: el de API Setup es temporal y basta para App Review. **No crear el token permanente de usuario del
  sistema hasta resolver P-02** (dónde vive). Ningún token va al chat, a un `.env` compartido ni a esta memoria.

## 0. Antes de empezar (decide el laboratorio)

1. **Un solo portafolio de negocio** para las dos apps: la verificación es del portafolio, no de la app
   [inferencia, de BV-DEV y HC-BV].
2. **Dominio propio con HTTPS** y, de preferencia, un correo de ese dominio; si no, verificar el dominio por DNS o
   meta tag [HC-BV, HC-DOCS].
3. **Política de privacidad y términos de servicio publicados** en HTTPS: la app los pide para pasar a modo Live
   [BS, TP].
4. **Dos apps en el mismo portafolio**: una de WhatsApp (Tech Provider) y otra de Marketing API (Growth NOVA). Meta
   no dice si conviene una o dos (**NO VERIFICADO**); sí dice que un caso de uso no se puede quitar y que subir el
   acceso de un permiso compartido puede traer revisiones nuevas [APP, MK-UC]. Separarlas evita mezclar las dos
   revisiones [inferencia].

## 1. Verificación del negocio (hasta 14 días hábiles)

1. Meta Business Suite → **Security Center** → **Start verification**. Hace falta control total del portafolio
   [HC-BV].
2. Razón social, domicilio, teléfono y sitio web **idénticos** a los de la entidad legal; el sitio debe cargar por
   HTTPS [HC-BV].
3. Si Meta no encuentra el negocio («My business isn't listed»), pide documentos [HC-BV].
4. Confirmar el vínculo por correo, teléfono, SMS, WhatsApp o dominio (DNS o meta tag) [HC-BV].
5. Documentos que Meta acepta (lista general, no por país; vigentes, emitidos por la autoridad, en español sirve,
   tapando los datos personales que no hacen falta) [HC-DOCS]. Equivalencias en México, **NO VERIFICADO**
   [inferencia]:
   - certificado de constitución → **acta constitutiva**;
   - documento fiscal oficial (no uno presentado por el propio negocio) → **constancia de situación fiscal** del SAT;
   - estado de cuenta bancario del negocio → **estado de cuenta empresarial**;
   - factura de servicios (solo domicilio y teléfono, a nombre de la razón social) → **CFE o Telmex**.
6. **No editar los datos del negocio después**: obliga a verificar otra vez [HC-BV].
7. Sin verificación no hay acceso avanzado a ningún permiso ni App Review de Tech Provider [TP, HC-ABV, ACL].

## 1 bis. Lo que pasó al verificar Turno 25 (2026-12-25)

Experiencia propia, no documentación de Meta. Cada punto dice si se **[observó]** o es **[inferencia]**.

**Estado:** verificación enviada el 2026-12-25; Meta estimó unos 2 días. **Resultado: verificado.** El laboratorio lo
vio el 2026-12-28 en Business Suite → Configuración → Centro de seguridad, con el caso de uso «App requires access to
permissions on Meta for Developers». Meta lo fecha el 25/12, «Originally verified on Dec 25, 2026» [observó]. Lo que
sigue es la sección 2, la revisión de la app.

Antes de enviar:

1. **Persona física: no hay acta constitutiva.** El documento principal es la **constancia de situación fiscal** del
   SAT, reciente y con el régimen de actividad empresarial. El nombre legal del portafolio es el de la persona, letra
   por letra como en la constancia, y la marca va en **«Alternative business name»** (aquí, «Turno 25»). Meta lo
   aceptó así: verificado el 2026-12-25 [observó].
2. **Revisar de quién es el portafolio antes de renombrarlo.** El que se iba a convertir en Turno25 resultó ser otro,
   con otro nombre y otra página. El portafolio cuelga de la cuenta de quien firma, con control total [observó].
3. **El sitio dice lo mismo que Meta.** El nombre legal, el domicilio (con la colonia, en la segunda línea de la
   dirección) y el teléfono quedaron en el pie de turno25.com (#473), para que Meta los compare [observó].
4. **El teléfono del negocio no es el número de WhatsApp.** Es un dato de contacto que Meta compara con el sitio y los
   documentos, y por el que puede mandar un código; en el pie queda público. Conviene uno que aparezca en un recibo a
   nombre de la persona con el mismo domicilio (la línea fija del paquete de internet suele traerlo). Un número
   virtual es la opción más débil: no tiene recibo [inferencia].

En el portafolio:

5. **La autenticación en dos pasos va primero en la cuenta propia y después en el portafolio.** Al poner la del
   portafolio en «Everyone» sin tenerla activa en la cuenta de la administradora, el portafolio quedó en solo lectura:
   todos los botones grises y «Error performing query» al editar. Se destrabó activándola en Centro de cuentas →
   Contraseña y seguridad, y cerrando y abriendo sesión. La recomendación de exigirla fue del agente, sin revisar antes
   la cuenta [observó].
6. **El navegador aislado de WSL pidió un passkey que no se podía usar.** La sesión de Meta la abre el laboratorio en
   su propio navegador; el agente no recibe credenciales y trabaja con capturas [observó].
7. **Muchos cambios el mismo día o una VPN encendida** pueden frenar la edición; no insistir, esperar [inferencia].
8. **Dominio por etiqueta meta.** La etiqueta se publicó en turno25.com, se comprobó en vivo (también con el agente
   de usuario del rastreador de Meta, `facebookexternalhit`) y después el laboratorio pulsó Verify. Vive en la
   plantilla del sitio con un aviso de no borrarla: si un despliegue la quita, Meta puede dar el dominio por no
   verificado [observó]. Un registro TXT en el DNS no depende de los despliegues [inferencia; HC-BV admite los dos].
9. **Con el dominio verificado, el vínculo se confirma por dominio**, sin esperar código [observó].
10. **Los interruptores de «Data sharing» se dejaron apagados.** Encenderlos manda a Meta eventos de los mensajes de
    los clientes de las pymes: es una decisión sobre datos de terceros, de C4 [decisión del laboratorio].

## 2. App de WhatsApp como Tech Provider (App Review: ~24 h según Meta; el panel, «la mayoría en 20 días»)

1. Crear la app con el caso de uso **«Connect with customers through WhatsApp»**, tipo Business, conectada al
   portafolio [GS, TP, RES, UC-WA]. Desde octubre de 2026 nace como «Direct Integrator» y pasa a Tech Provider por
   los permisos avanzados que pida [BLOG-AV].
2. Ícono, categoría, propósito, política de privacidad y términos [BS, TP].
3. Use cases → Customize → WhatsApp → **Tech Provider onboarding** [TP].
4. Paso 1 del panel: la verificación del negocio de la sección 1 [TP].
5. Paso 2: **App Review** de `whatsapp_business_messaging` y `whatsapp_business_management` con acceso avanzado
   [TP, AR-WA]:
   - un video por permiso (no capturas) con su descripción: un mensaje enviado y recibido en WhatsApp, y la
     creación de una plantilla. Vale el cURL del panel API Setup hacia un número de prueba y WhatsApp Manager para la
     plantilla [TP, AR-WA];
   - `whatsapp_business_manage_events` solo si se usará la Marketing Messages API con Conversions API [AR-WA];
   - presentarlo como **atención y ventas del negocio**, nunca como asistente general (sección 6);
   - límites: 3 solicitudes en curso; 15 cada 30 días por desarrollador y 30 por portafolio [AR]; un borrador no se
     revisa [AR-WA].
6. **Access Verification ya no existe**: retirada por completo el 2026-10-09 [BLOG-AV, AV, CL]. La página de
   Embedded Signup todavía la cita: es texto viejo [ES].
7. Elegir «Onboard without a partner» [TP].
8. Términos: el Embedded Signup Builder exige los «Tech Provider terms» aceptados [ES]. Que el registro de números
   falle hasta aceptarlos lo dice la página del reseller; para Tech Provider, **NO VERIFICADO** [RES].
9. Webhooks antes de operar, con `account_update` suscrito [TP, ES-IMP].

**Tech Provider o «Solution Partner»** [PART, RES, TPU]: el Tech Provider no tiene línea de crédito (Meta le cobra a
cada pyme). Lo que era Solution Partner hoy se llama **«Technology Partner with the Reseller add-on»**: comparte su
línea de crédito y responde por todo el gasto. El paso intermedio, **Tech Partner**, pide 2,500 mensajes diarios
promedio, 10 cuentas activas, calidad y el curso Blueprint, y se tramita en Partnership Home.

## 2 bis. La revisión que se envió (2026-12-30)

El laboratorio la envió el 2026-12-30 desde **Use cases → Customize → Tech Provider onboarding → paso 2**, con la
verificación ya aprobada. Al enviar, el panel dijo «Review in progress» y que **la mayoría se revisan en 20 días**
[observó]; la página de Meta dice ~24 h en promedio [AR-WA].

**Lo que pidió el formulario, en orden** [observó]:
1. **Allowed usage**, por permiso: una línea de «Business Description», el texto, el video, las llamadas de prueba
   («Completed»: contaron el envío y dos consultas de solo lectura del mismo día, hechos con el token temporal) y la
   casilla de uso permitido. Meta ofrece un texto suyo hecho con IA («Use This»): no se usó, porque prometía lo que la
   app no hace. **`public_profile`** entró solo en la lista (la app tiene Facebook Login for Business, con el que
   entra cada cliente al alta incrustada) y pidió únicamente la casilla. No se borra.
2. **Data handling**, con las respuestas de la tabla de abajo.
3. **Reviewer instructions**: pide antes una plataforma. Se agregó **Website** (`https://turno25.com/`) en App settings →
   Basic. Las preguntas: instrucciones para el revisor (que confirmen el uso de las APIs de Meta y de Facebook Login),
   «¿Facebook Login integrado?» (**No**, todavía no hay alta incrustada) y códigos de acceso (opcional: «Not
   applicable»).

**Data handling, lo declarado.** Se responde lo que existe hoy:

| Pregunta | Respuesta |
|---|---|
| Procesadores con acceso a los datos de Meta | Sí: **Cloudflare, Inc.** (el custodio), categoría «IT solutions and services, including cloud storage and processing», en **Estados Unidos** (donde guarda y descifra) y **México** (donde suele entrar cada petición a su red) |
| Responsable de los datos | el nombre legal de la verificación del negocio, con «(Turno25)», en **México** |
| Datos entregados a autoridades por seguridad nacional en 12 meses | No |
| Políticas ante solicitudes de autoridades | «None of the above»: no hay ninguna escrita |

**Antes de encender el modelo de IA real o de alojar la app con otro proveedor, se actualiza esta respuesta en Meta**:
el texto de los mensajes llegará a ese proveedor. Y si se escribe una política para solicitudes de autoridades
(revisar la legalidad, impugnar, entregar lo mínimo, documentar), también se actualiza.

**Los videos**, uno por permiso:
- **`whatsapp_business_messaging`**: API Setup a un lado y WhatsApp Web al otro, con «Send message» y la llegada del
  mensaje. **Al generar el token, Meta lo escribe dentro del cURL del panel**: se tapa antes de subir el video (se subió
  una copia con esa franja en gris y sin audio). Que la grabación no tome la lista de chats ni las barras del navegador.
- **`whatsapp_business_management`**: la creación de una plantilla de utilidad en WhatsApp Manager, en la cuenta de
  prueba. La primera copia, muy comprimida, se veía borrosa al moverse y la palomita no se marcó; con una copia de
  calidad (sin audio, ~6 MB por 5 minutos) se marcó.

Los textos que se enviaron:

`whatsapp_business_messaging`:

```text
Turno 25 is a marketing agency in Mexico. Small businesses that hire us (for example dental clinics, beauty salons and local shops) connect their own WhatsApp Business number to our app with Embedded Signup. Our app then uses whatsapp_business_messaging on that client's number to:

1. Receive the messages their customers send and reply with an AI assistant restricted to that business: its services, prices, opening hours, location, booking an appointment or taking an order. It does not answer general questions unrelated to the business.
2. Hand the conversation to the business owner when the customer asks for a person or the assistant is not sure. The owner keeps replying from the WhatsApp Business app on the same number (coexistence).
3. Send approved utility templates the customer is expecting, such as an appointment confirmation or reminder, and mark incoming messages as read.

Clients do not call the API themselves. They connect their number once with Embedded Signup, Turno 25 configures the assistant with their business information, and they review conversations and take over chats from their phone. Messages are only sent from the client's own number, on the client's behalf, and each client pays Meta for its messages with its own payment method.

The video shows a message sent with the API Setup cURL from the test number to a test recipient, and the message arriving in the WhatsApp client.
```

`whatsapp_business_management`:

```text
We use whatsapp_business_management only on the WhatsApp Business Accounts that our clients share with us through Embedded Signup, to:

1. Subscribe our app to the client's WhatsApp Business Account webhooks, so we receive their customers' messages and account updates, and unsubscribe it when the client leaves our service.
2. Register the client's phone number for the Cloud API.
3. Create and submit for approval the message templates the client needs (for example, an appointment confirmation) and check their review status.

We do not access assets a client has not shared with us. Each client's access token is stored encrypted in a dedicated vault, separate from the application, and is never shown to the app or to our staff.

The video shows a utility template being created and submitted for approval in WhatsApp Manager.
```

Instrucciones para el revisor:

```text
There is no login or user interface for reviewers yet: Turno 25 Agencia is a backend integration for our agency's clients, so no test credentials are needed.

Meta APIs used: the WhatsApp Cloud API (whatsapp_business_messaging) to send and receive messages on our clients' own numbers, and the WhatsApp Business Management API (whatsapp_business_management) to subscribe webhooks, register phone numbers and manage message templates.

Facebook Login: not integrated yet. After Tech Provider approval we will add Embedded Signup (Facebook Login for Business) on turno25.com so clients can connect their own WhatsApp Business Accounts; public_profile is only the default permission of that login. We do not request email, user_friends or any other user data.

How to verify: the two screen recordings show each permission in use: (1) whatsapp_business_messaging: a message sent with the API Setup cURL from our test number to a test recipient and received in WhatsApp Web; (2) whatsapp_business_management: a utility message template created and submitted for review in WhatsApp Manager.
```

## 3. Embedded Signup (se configura antes; se usa con la primera pyme)

1. Prerrequisitos: ser Tech Provider, webhook `account_update` y certificado SSL válido [ES-IMP].
2. Facebook Login for Business → Settings → Client OAuth settings: Client OAuth login, Web OAuth login, Enforce
   HTTPS, Embedded Browser OAuth Login, Strict Mode y Login with the JavaScript SDK [ES-IMP].
3. Todos los dominios (también los de desarrollo, solo HTTPS) en **Allowed domains** y **Valid OAuth redirect URIs**;
   si falta uno, no vuelven los datos [ES-IMP].
4. Configurations → crear desde la plantilla de WhatsApp Embedded Signup, pedir solo los activos necesarios y
   guardar el **configuration ID** (`config_id` reemplaza a `scope`) [ES-IMP, FLB].
5. SDK de JavaScript con `FB.init` en v27.0 [ES-IMP]. **Versión de Embedded Signup: v5** (2026-10-20); v2 y v3 se
   retiraron el 2026-10-15 [ES-VER].
6. **El código de intercambio vive 5 minutos** (en septiembre eran 30 s) y solo llega si la pyme pulsa Finish
   [ES-IMP, WB-IMP]. Se sigue canjeando al recibirlo, servidor a servidor [inferencia].
7. Servidor a servidor: token de negocio (`GET /oauth/access_token`) → `subscribed_apps` sobre la Messaging account
   → `register` del número con PIN de 6 dígitos → pedir a la pyme su método de pago [ES-TP]. El número se registra
   en los 14 días siguientes o se repite el flujo [RES].
8. El flujo ya empieza por el número: sin un número verificable la pyme no termina el alta [AME-ONB, ES-VER].
9. Límite: **10 cuentas de WhatsApp nuevas en 7 días móviles**; 200 con verificación y App Review [ES].

## 4. Método de pago (lo pone la pyme)

1. Desde el 2026-10-01, sin método de pago Meta entrega los primeros **1,000 mensajes de servicio del mes** por
   número (el cupo gratis) y **ninguno más** [PRC, NT].
2. Con Tech Provider, la pyme lo registra en su Messaging account: WhatsApp Manager → Overview → Add payment method.
   Solo Visa o Mastercard; México admite tarjeta [ES-TP, HC-CARD, HC-CTRY].
3. La facturación vive en la Messaging account y el flujo crea una por socio: la pyme que ya paga en otra cuenta pone
   la tarjeta otra vez [ES, AME-ONB; inferencia].
4. **Línea de crédito en MXN: NO VERIFICADO, Meta se contradice**: una página la lista en MXN [HC-CL], otra dice que
   siempre va en USD [CUR] y la API no acepta MXN [CRL]. Preguntarlo a Direct Support antes de P-10. La moneda MXN de
   la Messaging account sí existe desde el 2026-01-01 y no se cambia después de elegirla [PRC, CUR].

## 5. Número de prueba y sandbox

1. Al empezar con la Cloud API, Meta crea una cuenta, una Messaging account y un **número de prueba** que envía
   plantillas sin método de pago [ABOUT, GS]. Cuántos destinatarios admite: **NO VERIFICADO** (el «hasta 5» es de la
   versión anterior de la página). El panel API Setup dice que el número de prueba envía gratis **90 días** [observó,
   2026-12-30].
2. La **cuenta sandbox** de Embedded Signup (Quickstart → Partner Tools): 90 días, una a la vez, hasta 5
   destinatarios [ES, CALL-SB]. Una página dice que es solo para Tech Partners [CALL-SB] y otra no lo restringe [ES]:
   que un Tech Provider la pueda reclamar, **NO VERIFICADO**.

## 6. Política de AI Providers

Desde el 2026-01-15, los asistentes de IA de propósito general no pueden usar la plataforma cuando esa es su función
principal, y **México no está entre los países donde se permite** [TERMS §4.7, AIP]. El vendedor ya está acotado al
negocio (barreras y la compuerta de 0/200 fuera de dominio). Cómo lo clasificaría Meta: **NO VERIFICADO**.

## 7. Marketing API para Growth NOVA (PRP-026)

1. Para leer una cuenta publicitaria **propia** basta el acceso **estándar** a `ads_read`, automático en apps Business
   y solo para usuarios con rol en la app; el avanzado (cuentas ajenas) exige verificación y App Review [MK-AUTH,
   ACL, HC-ABV].
2. Desde el 2026-05-04 el nivel se llama **Marketing API Access Tier**: Limited (por omisión, solo desarrollo) y Full
   (tras App Review y 500 llamadas en 15 días con menos de 15 % de error) [MK-AUTH, MK-CL].
3. Meta avisa: «Calls on ANY access level are against production data» [MK-AUTH].
4. **La cuenta publicitaria sandbox sí está descrita** (el PRP-026 dice lo contrario en sus Gotchas): Quickstart →
   «Create Sandbox Ad Account»; no pide método de pago, no publica anuncios y sus reportes traen datos simulados. La
   página es del 2025-09-09 [MK-UC], y otra de buenas prácticas remite a un blog de 2016 que la limita más [MK-BP].

## 8. Lo que el código asumía y Meta cambió

La fase 0 del modo agencia (spec 036, TAR-35) puso al día el código el 2026-12-27: lo marcado «al día» ya no
asume lo viejo. Lo demás sigue pendiente.

| Dónde | Qué asumía | Qué dice Meta hoy |
|---|---|---|
| `src/bsp/alta.ts`, `VIDA_CODIGO_SIGNUP_MS` | el código vive 30 s | 5 minutos [ES-IMP]. **Al día** |
| `src/bsp/alta.ts`, `MONEDAS_CREDITO` | sin MXN | contradictorio (sección 4) |
| `src/bsp/alta.ts` y `liga.ts`, `FINISH_ONLY_WABA` y `waba_id` | alta sin número; la respuesta trae `waba_id` | el flujo empieza por el número; v5 responde `messaging_account_ids`, `primary_waac_ids` e `is_on_biz_app` [ES-V5, AME-ONB]. **Al día**: el número del pool se reserva antes de la ventana |
| modelo de cuentas | una WABA | WhatsApp account (el número) + Messaging account (plantillas, cobro, webhooks); obligatorio en el primer semestre de 2028 [AME]. **Al día**: `canal.wabaId` es la Messaging account y `canal.cuentaWhatsappId`, la otra |
| `src/meta/tarifas.ts`, cupo de 1,000 | `verificado: false` (solo lo publicaban proveedores) | está en la página oficial de precios: P-06 se puede cerrar del lado de la documentación [PRC]. **Al día** |
| `DECISIONES-ABIERTAS.md`, P-10 | «Solution Partner» | «Technology Partner with the Reseller add-on» [RES] |
| `src/meta/graph.ts`, `VERSION_GRAPH` | `v24.0` | el cURL de API Setup ya usa `v25.0` [observó, 2026-12-30]; la v24 respondió ese día. Pendiente |

La ventana gratis por anuncio (72 h → hasta 7 días) se corrigió en el mismo commit que esta lista.

## Fuentes

| Clave | URL | Fecha que muestra |
|---|---|---|
| TP | https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/get-started-for-tech-providers | 2026-08-20 |
| PART | https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/overview | 2026-05-21 |
| RES | https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/get-started-for-solution-partners | 2026-11-11 |
| TPU | https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/upgrade-to-tech-partner | 2026-11-11 |
| AR-WA | https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/app-review | 2026-06-16 |
| AR | https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review | 2026-11-20 |
| UC-WA | https://developers.facebook.com/documentation/development/create-an-app/whatsapp-use-case | 2026-04-16 |
| BS | https://developers.facebook.com/documentation/development/create-an-app/app-dashboard/basic-settings | 2023-10-18 |
| AV | https://developers.facebook.com/documentation/development/release/access-verification | 2026-10-23 |
| BLOG-AV | https://developers.facebook.com/blog/post/2026/10/09/retiring-access-verification-for-tech-provider-apps/ | 2026-10-09 |
| CL | https://developers.facebook.com/documentation/business-messaging/whatsapp/changelog | 2026-10-08 |
| BV-DEV | https://developers.facebook.com/documentation/development/release/business-verification | 2023-07-07 |
| HC-BV | https://www.facebook.com/business/help/2058515294227817 | sin fecha |
| HC-ABV | https://www.facebook.com/business/help/1095661473946872 | sin fecha |
| HC-DOCS | https://www.facebook.com/business/help/159334372093366 | sin fecha |
| ES | https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/overview | 2026-12-11 |
| ES-IMP | https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/implementation | 2026-10-27 |
| ES-TP | https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-customers-as-a-tech-provider | 2026-08-05 |
| ES-VER | https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/versions | 2026-10-29 |
| ES-V5 | https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/version-5 | 2026-10-27 |
| FLB | https://developers.facebook.com/documentation/facebook-login/facebook-login-for-business | 2026-11-19 |
| AME | https://developers.facebook.com/documentation/business-messaging/whatsapp/account-model-evolution | 2026-12-10 |
| AME-ONB | https://developers.facebook.com/documentation/business-messaging/whatsapp/account-model-evolution/onboarding | 2026-10-27 |
| PRC | https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing | 2026-12-11 |
| NT | https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/non-template-messages | 2026-09-28 |
| AIP | https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/ai-providers | 2026-10-15 |
| CUR | https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/change-billing-currency | 2026-11-26 |
| CRL | https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/share-and-revoke-credit-lines | 2026-05-21 |
| HC-CARD | https://www.facebook.com/business/help/488291839463771 | sin fecha |
| HC-CTRY | https://www.facebook.com/business/help/419761233006366 | sin fecha |
| HC-CL | https://www.facebook.com/business/help/403716511507786 | sin fecha |
| GS | https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started | 2026-12-11 |
| ABOUT | https://developers.facebook.com/documentation/business-messaging/whatsapp/about-the-platform | 2026-12-11 |
| CALL-SB | https://developers.facebook.com/documentation/business-messaging/whatsapp/calling/sandbox | 2026-10-28 |
| MK-AUTH | https://developers.facebook.com/documentation/ads-commerce/marketing-api/get-started/authorization | 2026-05-05 |
| MK-CL | https://developers.facebook.com/documentation/ads-commerce/marketing-api/marketing-api-changelog | 2026-05-21 |
| MK-UC | https://developers.facebook.com/documentation/development/create-an-app/marketing-api-use-cases | 2025-09-09 |
| MK-BP | https://developers.facebook.com/documentation/ads-commerce/marketing-api/best-practices | 2026-10-26 |
| APP | https://developers.facebook.com/documentation/development/create-an-app | 2025-09-16 |
| ACL | https://developers.facebook.com/docs/graph-api/overview/access-levels/ | sin fecha |
| TERMS | https://www.facebook.com/legal/Meta-Terms-for-WhatsApp-Business-Platform | 2026-09-23 |
| WB-IMP | http://web.archive.org/web/20260909135816/https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/implementation/ | copia del 2026-09-09 |
