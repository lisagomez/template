# Glosario de fórmulas de Meta — Reporte del goal

> Goal `docs/goals/glosario-meta.md` (grafo `docs/goals/glosario-meta-grafo.json`), cerrado el 2026-12-04 en el worktree
> `.claude/worktrees/glosario-meta`, rama `glosario/meta-formulas`, sin push, PR ni publish, sin token ni llamadas a
> Meta. Lo que existe: `tools/glosario-meta` (439 entradas citadas, ejecutables y con su regla de agregación), la capa
> MetricFlow de anuncios de Meta sobre datos sintéticos que el Estudio consulta sin tocar su núcleo, y pymes-marketing y
> ventas-whatsapp importando sus cifras de Meta en vez de calcularlas. Los 11 lazos del grafo están en verde, cada uno
> con su contraprueba en rojo.

## 1. El glosario por área y por clase

| Área | meta | centro-de-ayuda | derivada | negocio | no-verificada | total |
|---|---|---|---|---|---|---|
| Anuncios | 70 | 33 | 11 | 0 | 0 | 114 |
| Orgánico | 138 | 0 | 4 | 0 | 3 | 145 |
| Mensajería | 68 | 7 | 7 | 0 | 1 | 83 |
| Medición | 59 | 23 | 1 | 0 | 0 | 83 |
| Negocio | 0 | 0 | 4 | 9 | 1 | 14 |
| **total** | 335 | 63 | 27 | 9 | 5 | 439 |

Por regla de agregación (374 métricas ejecutables y 65 reglas de cálculo, como las ventanas de atribución, la
deduplicación, las tarifas o la ventana de atención de 24 h):

| Área | aditiva | razon-de-sumas | razon-sin-componentes | no-aditiva-deduplicada | semiaditiva | estimada-modelada | maximo | no-aplica | métricas | reglas |
|---|---|---|---|---|---|---|---|---|---|---|
| anuncios | 59 | 26 | 5 | 20 | 0 | 0 | 1 | 3 | 111 | 3 |
| organico | 99 | 0 | 2 | 35 | 8 | 1 | 0 | 0 | 145 | 0 |
| mensajeria | 37 | 15 | 4 | 11 | 0 | 1 | 0 | 15 | 68 | 15 |
| medicion | 8 | 3 | 0 | 7 | 0 | 18 | 0 | 47 | 36 | 47 |
| negocio | 1 | 12 | 0 | 0 | 0 | 1 | 0 | 0 | 14 | 0 |

119 entradas las marca Meta como estimadas, 30 como «in development» (campo aparte: no es lo mismo) y 66 no están
vigentes, con su fecha, su reemplazo o «sin reemplazo» declarado, y la cita que lo dice. Las 605 citas (definición,
fórmula, agregación y vigencia) se comprobaron LITERALES en sus 111 páginas volviendo a bajarlas
(`fuentes/citas.json`, 0 sin encontrar).

## 2. Decisiones (forma, ubicación y por qué)

1. **Dónde vive: `tools/glosario-meta`, un paquete propio sin dependencias.** Hay reúso real (tres consumidores y dos
   fórmulas ya duplicadas). Los consumidores lo importan por la ruta relativa a `dist/` y lo declaran como
   `peerDependency`, el precedente de plataforma con el Estudio; `prepara:gate` construye el glosario antes que ellos
   porque lee los imports de `dist/` del código.
2. **Una sola expresión por fórmula, tres salidas.** Cada entrada lleva su fórmula como un árbol pequeño (variables,
   números, + − × ÷) del que salen la función que se ejecuta (`agrega`, `calcula`, `valor`), la métrica derivada de
   MetricFlow (con `nullif` en cada divisor) y el texto para personas. No hay una fórmula en el código y otra en el YAML.
3. **Lo que se copió de las referencias de primer nivel.**
   - MetricFlow y dbt: una razón se compila como numerador y denominador sumados por separado. MetricFlow solo protege
     la división en las métricas `ratio`; las `derived` la insertan tal cual, por eso el generador escribe `nullif` explícito.
   - Funnel, Supermetrics y Fivetran: el alcance y la frecuencia solo se guardan en la granularidad en que Meta los dio.
     Fivetran los suma en su paquete de dbt: es el ejemplo de lo que no hay que hacer.
   - Meta: las tres etiquetas (estimada, en desarrollo, de terceros) van como campos, no como regla de agregación.
4. **Ocho reglas de agregación.**
   - `aditiva`, `razon-de-sumas`, `no-aditiva-deduplicada`, `semiaditiva` (fotos como seguidores) y `estimada-modelada`;
   - `maximo`, para el pico diario de frecuencia, que pymes ya calculaba y llamaba «frecuencia»;
   - `razon-sin-componentes`, que nació de la revisión ciega: una razón o un promedio que Meta da hecho sin publicar sus
     componentes no se suma, no se promedia y no se recalcula;
   - `no-aplica`, para las reglas.

   Encima de todas: `null` no es cero (la suma de lo que hay, con `completa: false` y cuántas filas faltaron), dividir
   entre cero da `null`, y los tipos de resultado o las ventanas de atribución distintos no se mezclan.
5. **Con una sola fila manda la cifra que Meta ya calculó** (`campoMeta`), salvo que ese campo sea un insumo de la
   fórmula. Esa excepción salió de un error que destapó L10 (ver §8).
6. **La capa solo expone lo que MetricFlow puede agregar sin mentir.** Entran 22 métricas: aditivas y razones sobre las
   columnas sintéticas. Quedan fuera, con su motivo en la cabeza del YAML, el alcance, la frecuencia, los únicos y el
   costo por resultado genérico, que mezcla tipos entre campañas. En su lugar están el costo por compra y el costo por
   conversación iniciada.
7. **El lienzo sirve la capa de Meta con `ESTUDIO_CAPA=meta`.** El interruptor vive en el runtime del app
   (`src/features/estudio-dashboards/services/servidor/runtime.ts`), no en el núcleo: el mismo puerto y otro proyecto
   dbt, sin señales de growth ni agente, con su propio almacén de versiones y su contexto en la cabecera.
8. **Los generados no llevan el banner del padrón.** Registrarlos en `gates.json` es un CDC: los vigila la prueba L11 y
   la propuesta está en `docs/goals/glosario-meta-cdc-propuesta.md`. *(2026-12-13: ya lo llevan y están registrados;
   ver §11.)*
9. **Las fichas de los extractores van al repo en forma ligera** (ids, clase, agregación, URL, descartes, huecos y
   páginas leídas), que es la evidencia de L3. El contenido completo vive en las entradas. La fusión se hizo una vez:
   desde entonces `src/entradas/*.ts` es la fuente y las correcciones van ahí.

## 3. Hallazgos que corrigen el spec o el repo

- **La referencia de campos de Insights sí se lee sin navegador.** Tiene variante `.md` listada en el índice de
  referencia (`/documentation/ads-commerce/graph-api/reference/adgroup/insights.md`, 78 KB). Las de cuenta, campaña y
  conjunto viven bajo `marketing-api/reference/…`; bajo `graph-api/reference/…` dan «No se pudo encontrar la página».
  Quien sí pide navegador es el Centro de ayuda: es un cascarón JS y esconde texto en acordeones.
- **Meta responde 400 a un User-Agent que no empieza por «Mozilla/5.0».**
- **Retiros con fecha:**
  - ventanas `7d_view` y `28d_view` (2026-01-12), `inline` (2025-06-10);
  - `use_unified_attribution_setting` y `action_report_time` (2025-06-10);
  - `conversation_analytics` (2026-11-01);
  - las impresiones de orgánico, que pasaron a «views» (2025-11-15 y v26.0).

  Meta da cuatro fechas distintas para el retiro del alcance de Facebook: el glosario toma v26.0 y declara el conflicto.
- **`tarifas.ts` de ventas-whatsapp quedó atrás.** La ventana gratuita por anuncio es «up to 7 days», no 72 h; el cupo de
  1,000 mensajes de servicio ya está en la página de Meta; y las tarifas de México coinciden con la tarjeta oficial.
  Cambiarlo es conducta del piloto: va como decisión del laboratorio, no se tocó.
- **Error previo de pymes-marketing, ajeno a las fórmulas.** Con una exportación de una fila por periodo, «lleva 39 días
  gastando sin un solo resultado» aparece en campañas con resultados, porque toma la fecha de inicio como el día del
  resultado. No se corrigió en silencio: queda declarado aquí.

## 4. El enlace, sección por sección (L1)

210 secciones del índice de `/docs` (50 destinos) y de los 23 `llms.txt`; 39 cubiertas (alguna de sus
páginas la citó una entrada o la leyó un extractor: se calculó cruzando URLs) y el resto descartadas con su motivo.

| # | Sección del índice | Estado | Área(s) o motivo |
|---|---|---|---|
| 1 | `docs:/devpolicy` | descartada | Política, términos, privacidad o licencia: no publica métricas. |
| 2 | `docs:/docs/graph-api` | cubierta | organico (1 pág.) |
| 3 | `docs:/docs/graph-api/webhooks` | descartada | Transporte de eventos (webhooks): no define métricas; el `pricing` del webhook de estado de WhatsApp está cubierto en mensajería. |
| 4 | `docs:/docs/license` | descartada | Política, términos, privacidad o licencia: no publica métricas. |
| 5 | `docs:/docs/privacy` | descartada | Política, términos, privacidad o licencia: no publica métricas. |
| 6 | `docs:admin-center` | descartada | Administración, portabilidad de datos o descubrimiento de creadores: no publica métricas del análisis de una cuenta propia. |
| 7 | `docs:ads-commerce/catalog` | descartada | Catálogo y Commerce Platform: inventario, pedidos y reportes financieros de la tienda (pagos, transacciones, impuestos), no métricas de análisis; las ventas atribuidas a anuncios se miden en Insights. |
| 8 | `docs:ads-commerce/ccco` | cubierta | medicion (1 pág.) |
| 9 | `docs:ads-commerce/commerce-platform` | descartada | Catálogo y Commerce Platform: inventario, pedidos y reportes financieros de la tienda (pagos, transacciones, impuestos), no métricas de análisis; las ventas atribuidas a anuncios se miden en Insights. |
| 10 | `docs:ads-commerce/conversions-api` | cubierta | medicion, mensajeria (13 pág.) |
| 11 | `docs:ads-commerce/gateway-products/conversions-api-gateway` | descartada | Infraestructura del Conversions API Gateway / Signals Gateway (hospedaje, control): no define métricas de análisis. |
| 12 | `docs:ads-commerce/gateway-products/signals-gateway` | descartada | Infraestructura del Conversions API Gateway / Signals Gateway (hospedaje, control): no define métricas de análisis. |
| 13 | `docs:ads-commerce/marketing-api` | cubierta | anuncios, medicion, mensajeria (30 pág.) |
| 14 | `docs:ads-commerce/marketing-api/auto-ads` | descartada | Formato de anuncio (automotriz): sus métricas son las de Insights (cubiertas). |
| 15 | `docs:android` | descartada | SDK de cliente: no publica métricas; los eventos de app que envía se miden en App Events y Conversions API (cubiertos en medición). |
| 16 | `docs:app-ads` | cubierta | medicion (1 pág.) |
| 17 | `docs:app-events` | cubierta | medicion (1 pág.) |
| 18 | `docs:applinks` | descartada | Compartir, plugins, enlaces de app o juegos: no publican métricas de análisis de anuncios, orgánico ni mensajería. |
| 19 | `docs:audience-network` | descartada | Índice de Audience Network o App Ads sin métricas propias legibles (leído por el extractor de medición). |
| 20 | `docs:business-messaging/instagram-messaging` | cubierta | mensajeria (2 pág.) |
| 21 | `docs:business-messaging/messenger-platform` | cubierta | mensajeria (3 pág.) |
| 22 | `docs:business-messaging/whatsapp/flows` | descartada | WhatsApp Flows: la página de métricas de Flows responde «No se pudo encontrar la página» (registrado por el extractor de mensajería). |
| 23 | `docs:business-messaging/whatsapp/overview` | cubierta | mensajeria (24 pág.) |
| 24 | `docs:business-sdk` | descartada | SDK de cliente: no publica métricas; los eventos de app que envía se miden en App Events y Conversions API (cubiertos en medición). |
| 25 | `docs:data-portability` | descartada | Administración, portabilidad de datos o descubrimiento de creadores: no publica métricas del análisis de una cuenta propia. |
| 26 | `docs:development` | cubierta | medicion, mensajeria, organico (8 pág.) |
| 27 | `docs:facebook-login` | descartada | Autenticación (Facebook Login): no publica métricas. |
| 28 | `docs:facebook-login/ios/limited-login` | descartada | Autenticación (Facebook Login): no publica métricas. |
| 29 | `docs:facebook-login/login-connect` | descartada | Autenticación (Facebook Login): no publica métricas. |
| 30 | `docs:fb-creator-discovery` | descartada | Administración, portabilidad de datos o descubrimiento de creadores: no publica métricas del análisis de una cuenta propia. |
| 31 | `docs:games` | descartada | Compartir, plugins, enlaces de app o juegos: no publican métricas de análisis de anuncios, orgánico ni mensajería. |
| 32 | `docs:instagram-platform` | cubierta | organico (6 pág.) |
| 33 | `docs:ios` | descartada | SDK de cliente: no publica métricas; los eventos de app que envía se miden en App Events y Conversions API (cubiertos en medición). |
| 34 | `docs:javascript` | descartada | SDK de cliente: no publica métricas; los eventos de app que envía se miden en App Events y Conversions API (cubiertos en medición). |
| 35 | `docs:live-video-api` | descartada | La guía de Live Video API no publica métricas (2,655 caracteres leídos el 2026-12-04, sin insights). |
| 36 | `docs:mcp` | descartada | Servidor MCP de Meta: superficie de herramientas, no define métricas (las de anuncios que expone son las de Insights, cubiertas). |
| 37 | `docs:meta-business-agent/overview` | cubierta | mensajeria (1 pág.) |
| 38 | `docs:meta-pixel` | cubierta | medicion (3 pág.) |
| 39 | `docs:pages-api` | cubierta | organico (3 pág.) |
| 40 | `docs:plugins` | descartada | Compartir, plugins, enlaces de app o juegos: no publican métricas de análisis de anuncios, orgánico ni mensajería. |
| 41 | `docs:rest-api/overview` | descartada | Índice o portada de la documentación: puerta a las secciones, sin métricas propias. |
| 42 | `docs:sharing` | descartada | Compartir, plugins, enlaces de app o juegos: no publican métricas de análisis de anuncios, orgánico ni mensajería. |
| 43 | `docs:threads` | cubierta | organico (3 pág.) |
| 44 | `docs:unity` | descartada | SDK de cliente: no publica métricas; los eventos de app que envía se miden en App Events y Conversions API (cubiertos en medición). |
| 45 | `docs:video-api/page-stories-api` | descartada | La guía de Stories enlaza «Stories Insights Reference» (/docs/graph-api/reference/stories/insights), que responde 404 con navegador el 2026-12-04: no hay métricas legibles. |
| 46 | `docs:/terms` | descartada | Política, términos, privacidad o licencia: no publica métricas. |
| 47 | `docs:https://dev.meta.ai` | descartada | Modelos de IA de Meta (otro producto): no publica métricas de anuncios ni de páginas. |
| 48 | `docs:https://dev.meta.ai/docs` | descartada | Modelos de IA de Meta (otro producto): no publica métricas de anuncios ni de páginas. |
| 49 | `docs:https://github.com/facebookarchive/php-graph-sdk/tree/master/docs` | descartada | SDK de cliente: no publica métricas; los eventos de app que envía se miden en App Events y Conversions API (cubiertos en medición). |
| 50 | `docs:https://www.wit.ai` | descartada | Modelos de IA de Meta (otro producto): no publica métricas de anuncios ni de páginas. |
| 51 | `llms:business-messaging/whatsapp/llms.txt#Account assets` | descartada | Guía operativa de WhatsApp (configuración, envío, soporte): sus páginas no publican métricas; los precios, las ventanas y la analítica están cubiertos en mensajería. |
| 52 | `llms:business-messaging/whatsapp/llms.txt#Ads that click to WhatsApp` | descartada | Guía de anuncios que abren WhatsApp (configurarlos): sus métricas son acciones de Insights (conversaciones iniciadas, costo por conversación), cubiertas en mensajería con su cita del Centro de ayuda; la ventana gratuita (FEP) se cita de la página de precios. |
| 53 | `llms:business-messaging/whatsapp/llms.txt#Analytics` | cubierta | mensajeria (1 pág.) |
| 54 | `llms:business-messaging/whatsapp/llms.txt#Authentication messages` | descartada | Guía operativa de WhatsApp (configuración, envío, soporte): sus páginas no publican métricas; los precios, las ventanas y la analítica están cubiertos en mensajería. |
| 55 | `llms:business-messaging/whatsapp/llms.txt#Calling` | cubierta | mensajeria (1 pág.) |
| 56 | `llms:business-messaging/whatsapp/llms.txt#Catalogs` | descartada | Catálogo y Commerce Platform: inventario, pedidos y reportes financieros de la tienda (pagos, transacciones, impuestos), no métricas de análisis; las ventas atribuidas a anuncios se miden en Insights. |
| 57 | `llms:business-messaging/whatsapp/llms.txt#Conversation Routing` | descartada | Guía operativa de WhatsApp (configuración, envío, soporte): sus páginas no publican métricas; los precios, las ventanas y la analítica están cubiertos en mensajería. |
| 58 | `llms:business-messaging/whatsapp/llms.txt#Data, Privacy, &amp; Policy` | descartada | Política, términos, privacidad o licencia: no publica métricas. |
| 59 | `llms:business-messaging/whatsapp/llms.txt#Direct Send messages` | cubierta | mensajeria (1 pág.) |
| 60 | `llms:business-messaging/whatsapp/llms.txt#Get started` | descartada | Guía operativa de WhatsApp (configuración, envío, soporte): sus páginas no publican métricas; los precios, las ventanas y la analítica están cubiertos en mensajería. |
| 61 | `llms:business-messaging/whatsapp/llms.txt#Groups` | cubierta | mensajeria (1 pág.) |
| 62 | `llms:business-messaging/whatsapp/llms.txt#In-App Signup` | descartada | Guía operativa de WhatsApp (configuración, envío, soporte): sus páginas no publican métricas; los precios, las ventanas y la analítica están cubiertos en mensajería. |
| 63 | `llms:business-messaging/whatsapp/llms.txt#Marketing messages` | cubierta | mensajeria (6 pág.) |
| 64 | `llms:business-messaging/whatsapp/llms.txt#Messaging features` | descartada | Guía operativa de WhatsApp (configuración, envío, soporte): sus páginas no publican métricas; los precios, las ventanas y la analítica están cubiertos en mensajería. |
| 65 | `llms:business-messaging/whatsapp/llms.txt#Overview` | cubierta | mensajeria (6 pág.) |
| 66 | `llms:business-messaging/whatsapp/llms.txt#Partners` | descartada | Guía operativa de WhatsApp (configuración, envío, soporte): sus páginas no publican métricas; los precios, las ventanas y la analítica están cubiertos en mensajería. |
| 67 | `llms:business-messaging/whatsapp/llms.txt#Payments` | descartada | Guía operativa de WhatsApp (configuración, envío, soporte): sus páginas no publican métricas; los precios, las ventanas y la analítica están cubiertos en mensajería. |
| 68 | `llms:business-messaging/whatsapp/llms.txt#Service messages` | cubierta | mensajeria (1 pág.) |
| 69 | `llms:business-messaging/whatsapp/llms.txt#Support` | descartada | Guía operativa de WhatsApp (configuración, envío, soporte): sus páginas no publican métricas; los precios, las ventanas y la analítica están cubiertos en mensajería. |
| 70 | `llms:business-messaging/whatsapp/llms.txt#Template fundamentals` | descartada | Guía operativa de WhatsApp (configuración, envío, soporte): sus páginas no publican métricas; los precios, las ventanas y la analítica están cubiertos en mensajería. |
| 71 | `llms:business-messaging/whatsapp/llms.txt#Utility messages` | descartada | Guía operativa de WhatsApp (configuración, envío, soporte): sus páginas no publican métricas; los precios, las ventanas y la analítica están cubiertos en mensajería. |
| 72 | `llms:business-messaging/whatsapp/llms.txt#Webhooks` | cubierta | mensajeria (3 pág.) |
| 73 | `llms:business-messaging/whatsapp/llms.txt#WhatsApp Business Platform` | descartada | Guía operativa de WhatsApp (configuración, envío, soporte): sus páginas no publican métricas; los precios, las ventanas y la analítica están cubiertos en mensajería. |
| 74 | `llms:business-messaging/whatsapp/reference/llms.txt#Application` | descartada | Endpoint operativo de WhatsApp (cuenta, número, medios, perfil, grupos, historial): no publica métricas; la analítica de la cuenta (analytics, pricing_analytics, template_analytics) está cubierta. |
| 75 | `llms:business-messaging/whatsapp/reference/llms.txt#Business` | descartada | Endpoint operativo de WhatsApp (cuenta, número, medios, perfil, grupos, historial): no publica métricas; la analítica de la cuenta (analytics, pricing_analytics, template_analytics) está cubierta. |
| 76 | `llms:business-messaging/whatsapp/reference/llms.txt#Groups` | descartada | Endpoint operativo de WhatsApp (cuenta, número, medios, perfil, grupos, historial): no publica métricas; la analítica de la cuenta (analytics, pricing_analytics, template_analytics) está cubierta. |
| 77 | `llms:business-messaging/whatsapp/reference/llms.txt#Media` | descartada | Endpoint operativo de WhatsApp (cuenta, número, medios, perfil, grupos, historial): no publica métricas; la analítica de la cuenta (analytics, pricing_analytics, template_analytics) está cubierta. |
| 78 | `llms:business-messaging/whatsapp/reference/llms.txt#Message History` | descartada | Endpoint operativo de WhatsApp (cuenta, número, medios, perfil, grupos, historial): no publica métricas; la analítica de la cuenta (analytics, pricing_analytics, template_analytics) está cubierta. |
| 79 | `llms:business-messaging/whatsapp/reference/llms.txt#User` | descartada | Endpoint operativo de WhatsApp (cuenta, número, medios, perfil, grupos, historial): no publica métricas; la analítica de la cuenta (analytics, pricing_analytics, template_analytics) está cubierta. |
| 80 | `llms:business-messaging/whatsapp/reference/llms.txt#Webhooks` | descartada | Transporte de eventos (webhooks): no define métricas; el `pricing` del webhook de estado de WhatsApp está cubierto en mensajería. |
| 81 | `llms:business-messaging/whatsapp/reference/llms.txt#WhatsApp Account Number` | descartada | Endpoint operativo de WhatsApp (cuenta, número, medios, perfil, grupos, historial): no publica métricas; la analítica de la cuenta (analytics, pricing_analytics, template_analytics) está cubierta. |
| 82 | `llms:business-messaging/whatsapp/reference/llms.txt#WhatsApp Business Account` | cubierta | mensajeria (2 pág.) |
| 83 | `llms:business-messaging/whatsapp/reference/llms.txt#WhatsApp Business Account Migration Intent` | descartada | Endpoint operativo de WhatsApp (cuenta, número, medios, perfil, grupos, historial): no publica métricas; la analítica de la cuenta (analytics, pricing_analytics, template_analytics) está cubierta. |
| 84 | `llms:business-messaging/whatsapp/reference/llms.txt#WhatsApp Business Bot` | descartada | Endpoint operativo de WhatsApp (cuenta, número, medios, perfil, grupos, historial): no publica métricas; la analítica de la cuenta (analytics, pricing_analytics, template_analytics) está cubierta. |
| 85 | `llms:business-messaging/whatsapp/reference/llms.txt#WhatsApp Business Phone Number` | descartada | Endpoint operativo de WhatsApp (cuenta, número, medios, perfil, grupos, historial): no publica métricas; la analítica de la cuenta (analytics, pricing_analytics, template_analytics) está cubierta. |
| 86 | `llms:business-messaging/whatsapp/reference/llms.txt#WhatsApp Business Pre Verified Phone Number` | descartada | Endpoint operativo de WhatsApp (cuenta, número, medios, perfil, grupos, historial): no publica métricas; la analítica de la cuenta (analytics, pricing_analytics, template_analytics) está cubierta. |
| 87 | `llms:business-messaging/whatsapp/reference/llms.txt#WhatsApp Business Profile` | descartada | Endpoint operativo de WhatsApp (cuenta, número, medios, perfil, grupos, historial): no publica métricas; la analítica de la cuenta (analytics, pricing_analytics, template_analytics) está cubierta. |
| 88 | `llms:business-messaging/whatsapp/reference/llms.txt#WhatsApp Business Solution` | descartada | Endpoint operativo de WhatsApp (cuenta, número, medios, perfil, grupos, historial): no publica métricas; la analítica de la cuenta (analytics, pricing_analytics, template_analytics) está cubierta. |
| 89 | `llms:business-messaging/instagram-messaging/llms.txt#*` | cubierta | mensajeria (2 pág.) |
| 90 | `llms:business-messaging/messenger-platform/llms.txt#*` | cubierta | mensajeria (3 pág.) |
| 91 | `llms:business-messaging/messenger-platform/reference/llms.txt#Add a label to a thread for a Messenger page` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 92 | `llms:business-messaging/messenger-platform/reference/llms.txt#Business messaging feature status` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 93 | `llms:business-messaging/messenger-platform/reference/llms.txt#Conversation routing: Extend thread control API` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 94 | `llms:business-messaging/messenger-platform/reference/llms.txt#Conversation routing: Pass thread control API` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 95 | `llms:business-messaging/messenger-platform/reference/llms.txt#Conversation routing: Release thread control API` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 96 | `llms:business-messaging/messenger-platform/reference/llms.txt#Conversation routing: Request thread control API` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 97 | `llms:business-messaging/messenger-platform/reference/llms.txt#Conversation routing: Take thread control API` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 98 | `llms:business-messaging/messenger-platform/reference/llms.txt#Manage custom labels for a Messenger user` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 99 | `llms:business-messaging/messenger-platform/reference/llms.txt#Manage custom labels for a page` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 100 | `llms:business-messaging/messenger-platform/reference/llms.txt#Manage custom user settings for a Messenger page` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 101 | `llms:business-messaging/messenger-platform/reference/llms.txt#Messenger Message Attachments` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 102 | `llms:business-messaging/messenger-platform/reference/llms.txt#Messenger Message Reactions` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 103 | `llms:business-messaging/messenger-platform/reference/llms.txt#Messenger Message Shares` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 104 | `llms:business-messaging/messenger-platform/reference/llms.txt#Messenger Page Conversations` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 105 | `llms:business-messaging/messenger-platform/reference/llms.txt#Messenger Platform Message Attachments Upload API` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 106 | `llms:business-messaging/messenger-platform/reference/llms.txt#Messenger Platform Send API` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 107 | `llms:business-messaging/messenger-platform/reference/llms.txt#Messenger/IGv2 Page Moderate Conversations` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 108 | `llms:business-messaging/messenger-platform/reference/llms.txt#Page Calls` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 109 | `llms:business-messaging/messenger-platform/reference/llms.txt#Page Messaging Feature Review` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 110 | `llms:business-messaging/messenger-platform/reference/llms.txt#Page Messenger Call Permissions` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 111 | `llms:business-messaging/messenger-platform/reference/llms.txt#Page Messenger Call Settings` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 112 | `llms:business-messaging/messenger-platform/reference/llms.txt#Page Messenger Profile` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 113 | `llms:business-messaging/messenger-platform/reference/llms.txt#Page Status API` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 114 | `llms:business-messaging/messenger-platform/reference/llms.txt#Page Thread Owner` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 115 | `llms:business-messaging/messenger-platform/reference/llms.txt#Retrieve Messenger conversations for a user` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 116 | `llms:business-messaging/messenger-platform/reference/llms.txt#Retrieve Messenger threads for a user` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 117 | `llms:business-messaging/messenger-platform/reference/llms.txt#Retrieve a Messenger bot persona` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 118 | `llms:business-messaging/messenger-platform/reference/llms.txt#Retrieve a thread label for a Messenger page` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 119 | `llms:business-messaging/messenger-platform/reference/llms.txt#Retrieve personas for a Messenger page` | descartada | Endpoint operativo de Messenger (envío, etiquetas, control del hilo, llamadas, perfil): no publica métricas; la Messaging Insights API está cubierta en mensajería. |
| 120 | `llms:business-messaging/whatsapp/flows/llms.txt#*` | descartada | WhatsApp Flows: la página de métricas de Flows responde «No se pudo encontrar la página» (registrado por el extractor de mensajería). |
| 121 | `llms:business-messaging/whatsapp/flows/reference/api-for-whatsapp-flows/llms.txt#API for WhatsApp Flows` | descartada | WhatsApp Flows: la página de métricas de Flows responde «No se pudo encontrar la página» (registrado por el extractor de mensajería). |
| 122 | `llms:pages-api/llms.txt#*` | cubierta | organico (3 pág.) |
| 123 | `llms:instagram-platform/llms.txt#*` | cubierta | organico (6 pág.) |
| 124 | `llms:sharing/llms.txt#*` | descartada | Compartir, plugins, enlaces de app o juegos: no publican métricas de análisis de anuncios, orgánico ni mensajería. |
| 125 | `llms:plugins/llms.txt#*` | descartada | Compartir, plugins, enlaces de app o juegos: no publican métricas de análisis de anuncios, orgánico ni mensajería. |
| 126 | `llms:ads-commerce/llms.txt#Ads AI Connectors` | cubierta | anuncios (1 pág.) |
| 127 | `llms:ads-commerce/llms.txt#Affiliate Partnerships` | descartada | Programa de afiliados (API para plataformas socias): no es el análisis de la cuenta del anunciante. |
| 128 | `llms:ads-commerce/llms.txt#Catalog` | descartada | Catálogo y Commerce Platform: inventario, pedidos y reportes financieros de la tienda (pagos, transacciones, impuestos), no métricas de análisis; las ventas atribuidas a anuncios se miden en Insights. |
| 129 | `llms:ads-commerce/llms.txt#Commerce Platform` | descartada | Catálogo y Commerce Platform: inventario, pedidos y reportes financieros de la tienda (pagos, transacciones, impuestos), no métricas de análisis; las ventas atribuidas a anuncios se miden en Insights. |
| 130 | `llms:ads-commerce/llms.txt#Conversions API` | cubierta | medicion, mensajeria (13 pág.) |
| 131 | `llms:ads-commerce/llms.txt#Conversions API Gateway and Signals Gateway` | cubierta | medicion (1 pág.) |
| 132 | `llms:ads-commerce/llms.txt#Marketing API` | cubierta | anuncios, medicion, mensajeria (19 pág.) |
| 133 | `llms:ads-commerce/llms.txt#Overview` | descartada | Índice o portada de la documentación: puerta a las secciones, sin métricas propias. |
| 134 | `llms:ads-commerce/marketing-api/reference/llms.txt#Ad` | cubierta | anuncios, medicion, mensajeria, negocio (1 pág.) |
| 135 | `llms:ads-commerce/marketing-api/reference/llms.txt#Ad Account` | cubierta | anuncios, medicion, mensajeria (2 pág.) |
| 136 | `llms:ads-commerce/marketing-api/reference/llms.txt#Ad Account User` | descartada | Objeto de configuración o de cuenta de la Marketing API: no publica métricas (las de los anuncios viven en las aristas /insights, cubiertas). |
| 137 | `llms:ads-commerce/marketing-api/reference/llms.txt#Ad Activity` | descartada | Objeto de configuración o de cuenta de la Marketing API: no publica métricas (las de los anuncios viven en las aristas /insights, cubiertas). |
| 138 | `llms:ads-commerce/marketing-api/reference/llms.txt#Ad Campaign` | cubierta | anuncios, medicion (2 pág.) |
| 139 | `llms:ads-commerce/marketing-api/reference/llms.txt#Ad Creative` | descartada | Objeto de configuración o de cuenta de la Marketing API: no publica métricas (las de los anuncios viven en las aristas /insights, cubiertas). |
| 140 | `llms:ads-commerce/marketing-api/reference/llms.txt#Ad Image` | descartada | Objeto de configuración o de cuenta de la Marketing API: no publica métricas (las de los anuncios viven en las aristas /insights, cubiertas). |
| 141 | `llms:ads-commerce/marketing-api/reference/llms.txt#Ad Labels` | descartada | Objeto de configuración o de cuenta de la Marketing API: no publica métricas (las de los anuncios viven en las aristas /insights, cubiertas). |
| 142 | `llms:ads-commerce/marketing-api/reference/llms.txt#Ad Preview Plugin` | descartada | Objeto de configuración o de cuenta de la Marketing API: no publica métricas (las de los anuncios viven en las aristas /insights, cubiertas). |
| 143 | `llms:ads-commerce/marketing-api/reference/llms.txt#Ad Previews` | descartada | Objeto de configuración o de cuenta de la Marketing API: no publica métricas (las de los anuncios viven en las aristas /insights, cubiertas). |
| 144 | `llms:ads-commerce/marketing-api/reference/llms.txt#Ad Promoted Object` | descartada | Objeto de configuración o de cuenta de la Marketing API: no publica métricas (las de los anuncios viven en las aristas /insights, cubiertas). |
| 145 | `llms:ads-commerce/marketing-api/reference/llms.txt#Ad Set` | cubierta | anuncios, medicion (2 pág.) |
| 146 | `llms:ads-commerce/marketing-api/reference/llms.txt#Ad Study` | descartada | Ad Study: el objeto que configura estudios de lift y pruebas A/B (celdas, objetivos); sus resultados (conversions_*, sales_*, confianza) se citan del glosario de Lift del Centro de ayuda, cubierto en medición. |
| 147 | `llms:ads-commerce/marketing-api/reference/llms.txt#Ads Pixel` | descartada | Ads Pixel: endpoints operativos del píxel (configuración, estadísticas de recepción); los eventos estándar, el valor y la deduplicación están cubiertos en medición (Meta Pixel y Conversions API). |
| 148 | `llms:ads-commerce/marketing-api/reference/llms.txt#Business` | descartada | Objeto de configuración o de cuenta de la Marketing API: no publica métricas (las de los anuncios viven en las aristas /insights, cubiertas). |
| 149 | `llms:ads-commerce/marketing-api/reference/llms.txt#Business Role Request` | descartada | Objeto de configuración o de cuenta de la Marketing API: no publica métricas (las de los anuncios viven en las aristas /insights, cubiertas). |
| 150 | `llms:ads-commerce/marketing-api/reference/llms.txt#Business User` | descartada | Objeto de configuración o de cuenta de la Marketing API: no publica métricas (las de los anuncios viven en las aristas /insights, cubiertas). |
| 151 | `llms:ads-commerce/marketing-api/reference/llms.txt#Catalog Suggestions for Showing Products` | descartada | Catálogo y Commerce Platform: inventario, pedidos y reportes financieros de la tienda (pagos, transacciones, impuestos), no métricas de análisis; las ventas atribuidas a anuncios se miden en Insights. |
| 152 | `llms:ads-commerce/marketing-api/reference/llms.txt#Currencies` | descartada | Objeto de configuración o de cuenta de la Marketing API: no publica métricas (las de los anuncios viven en las aristas /insights, cubiertas). |
| 153 | `llms:ads-commerce/marketing-api/reference/llms.txt#Custom Audience Targeting` | descartada | Objeto de configuración o de cuenta de la Marketing API: no publica métricas (las de los anuncios viven en las aristas /insights, cubiertas). |
| 154 | `llms:ads-commerce/marketing-api/reference/llms.txt#High Demand Period` | descartada | Objeto de configuración o de cuenta de la Marketing API: no publica métricas (las de los anuncios viven en las aristas /insights, cubiertas). |
| 155 | `llms:ads-commerce/marketing-api/reference/llms.txt#Image Crop` | descartada | Objeto de configuración o de cuenta de la Marketing API: no publica métricas (las de los anuncios viven en las aristas /insights, cubiertas). |
| 156 | `llms:ads-commerce/marketing-api/reference/llms.txt#Integrity Appeals API` | descartada | Objeto de configuración o de cuenta de la Marketing API: no publica métricas (las de los anuncios viven en las aristas /insights, cubiertas). |
| 157 | `llms:ads-commerce/marketing-api/reference/llms.txt#Product Catalog` | descartada | Catálogo y Commerce Platform: inventario, pedidos y reportes financieros de la tienda (pagos, transacciones, impuestos), no métricas de análisis; las ventas atribuidas a anuncios se miden en Insights. |
| 158 | `llms:ads-commerce/marketing-api/reference/llms.txt#Reach and Frequency Prediction` | descartada | Predicciones para comprar alcance y frecuencia (reservas): estimaciones previas, no resultados de una campaña. |
| 159 | `llms:ads-commerce/marketing-api/reference/llms.txt#System User` | descartada | Objeto de configuración o de cuenta de la Marketing API: no publica métricas (las de los anuncios viven en las aristas /insights, cubiertas). |
| 160 | `llms:facebook-login/llms.txt#Android` | descartada | Autenticación (Facebook Login): no publica métricas. |
| 161 | `llms:facebook-login/llms.txt#Best Practices` | descartada | Autenticación (Facebook Login): no publica métricas. |
| 162 | `llms:facebook-login/llms.txt#Create an app` | descartada | Autenticación (Facebook Login): no publica métricas. |
| 163 | `llms:facebook-login/llms.txt#Facebook Login` | descartada | Autenticación (Facebook Login): no publica métricas. |
| 164 | `llms:facebook-login/llms.txt#Facebook Login for Business` | descartada | Autenticación (Facebook Login): no publica métricas. |
| 165 | `llms:facebook-login/llms.txt#For Devices` | descartada | Autenticación (Facebook Login): no publica métricas. |
| 166 | `llms:facebook-login/llms.txt#Login Connect with Messenger` | descartada | Autenticación (Facebook Login): no publica métricas. |
| 167 | `llms:facebook-login/llms.txt#Managed Meta Accounts &amp; Third-party Integrations` | descartada | Autenticación (Facebook Login): no publica métricas. |
| 168 | `llms:facebook-login/llms.txt#Manually Build a Login Flow` | descartada | Autenticación (Facebook Login): no publica métricas. |
| 169 | `llms:facebook-login/llms.txt#Map Users Across Apps and Pages` | descartada | Autenticación (Facebook Login): no publica métricas. |
| 170 | `llms:facebook-login/llms.txt#Overview` | descartada | Autenticación (Facebook Login): no publica métricas. |
| 171 | `llms:facebook-login/llms.txt#Re-Authentication` | descartada | Autenticación (Facebook Login): no publica métricas. |
| 172 | `llms:facebook-login/llms.txt#Test Login Flow` | descartada | Autenticación (Facebook Login): no publica métricas. |
| 173 | `llms:facebook-login/llms.txt#User Experience Design` | descartada | Autenticación (Facebook Login): no publica métricas. |
| 174 | `llms:facebook-login/llms.txt#Web` | descartada | Autenticación (Facebook Login): no publica métricas. |
| 175 | `llms:facebook-login/llms.txt#iOS` | descartada | Autenticación (Facebook Login): no publica métricas. |
| 176 | `llms:development/llms.txt#App Dashboard` | descartada | Desarrollo de apps (registro, permisos, publicación, soporte): no publica métricas. |
| 177 | `llms:development/llms.txt#Build and Test` | descartada | Desarrollo de apps (registro, permisos, publicación, soporte): no publica métricas. |
| 178 | `llms:development/llms.txt#Create an App` | descartada | Desarrollo de apps (registro, permisos, publicación, soporte): no publica métricas. |
| 179 | `llms:development/llms.txt#Features Reference` | descartada | Desarrollo de apps (registro, permisos, publicación, soporte): no publica métricas. |
| 180 | `llms:development/llms.txt#Graph API Changelog` | cubierta | mensajeria, organico (7 pág.) |
| 181 | `llms:development/llms.txt#Maintaining Data Access` | descartada | Desarrollo de apps (registro, permisos, publicación, soporte): no publica métricas. |
| 182 | `llms:development/llms.txt#Meta App Development` | descartada | Desarrollo de apps (registro, permisos, publicación, soporte): no publica métricas. |
| 183 | `llms:development/llms.txt#Permissions` | descartada | Desarrollo de apps (registro, permisos, publicación, soporte): no publica métricas. |
| 184 | `llms:development/llms.txt#Register` | descartada | Desarrollo de apps (registro, permisos, publicación, soporte): no publica métricas. |
| 185 | `llms:development/llms.txt#Release` | descartada | Desarrollo de apps (registro, permisos, publicación, soporte): no publica métricas. |
| 186 | `llms:development/llms.txt#Support` | descartada | Desarrollo de apps (registro, permisos, publicación, soporte): no publica métricas. |
| 187 | `llms:development/llms.txt#Terms and Policies` | descartada | Política, términos, privacidad o licencia: no publica métricas. |
| 188 | `llms:development/llms.txt#Transfer Ownership` | descartada | Desarrollo de apps (registro, permisos, publicación, soporte): no publica métricas. |
| 189 | `llms:development/llms.txt#Trust Center` | descartada | Desarrollo de apps (registro, permisos, publicación, soporte): no publica métricas. |
| 190 | `llms:development/llms.txt#Use Case Customization` | descartada | Desarrollo de apps (registro, permisos, publicación, soporte): no publica métricas. |
| 191 | `llms:mcp/llms.txt#*` | descartada | Servidor MCP de Meta: superficie de herramientas, no define métricas (las de anuncios que expone son las de Insights, cubiertas). |
| 192 | `llms:meta-business-agent/llms.txt#API reference` | descartada | Meta Business Agent (configurar el agente, conocimiento, conectores): no publica métricas; su uso y su costo están cubiertos en mensajería (sección Insights). |
| 193 | `llms:meta-business-agent/llms.txt#About` | descartada | Meta Business Agent (configurar el agente, conocimiento, conectores): no publica métricas; su uso y su costo están cubiertos en mensajería (sección Insights). |
| 194 | `llms:meta-business-agent/llms.txt#Add a capability` | descartada | Meta Business Agent (configurar el agente, conocimiento, conectores): no publica métricas; su uso y su costo están cubiertos en mensajería (sección Insights). |
| 195 | `llms:meta-business-agent/llms.txt#Agent configuration` | descartada | Meta Business Agent (configurar el agente, conocimiento, conectores): no publica métricas; su uso y su costo están cubiertos en mensajería (sección Insights). |
| 196 | `llms:meta-business-agent/llms.txt#Build an agent` | descartada | Meta Business Agent (configurar el agente, conocimiento, conectores): no publica métricas; su uso y su costo están cubiertos en mensajería (sección Insights). |
| 197 | `llms:meta-business-agent/llms.txt#Connectors` | descartada | Meta Business Agent (configurar el agente, conocimiento, conectores): no publica métricas; su uso y su costo están cubiertos en mensajería (sección Insights). |
| 198 | `llms:meta-business-agent/llms.txt#Evaluation and events` | descartada | Meta Business Agent (configurar el agente, conocimiento, conectores): no publica métricas; su uso y su costo están cubiertos en mensajería (sección Insights). |
| 199 | `llms:meta-business-agent/llms.txt#Get started` | descartada | Meta Business Agent (configurar el agente, conocimiento, conectores): no publica métricas; su uso y su costo están cubiertos en mensajería (sección Insights). |
| 200 | `llms:meta-business-agent/llms.txt#How-to guides` | descartada | Meta Business Agent (configurar el agente, conocimiento, conectores): no publica métricas; su uso y su costo están cubiertos en mensajería (sección Insights). |
| 201 | `llms:meta-business-agent/llms.txt#Insights` | cubierta | mensajeria (1 pág.) |
| 202 | `llms:meta-business-agent/llms.txt#Instructions` | descartada | Meta Business Agent (configurar el agente, conocimiento, conectores): no publica métricas; su uso y su costo están cubiertos en mensajería (sección Insights). |
| 203 | `llms:meta-business-agent/llms.txt#Knowledge` | descartada | Meta Business Agent (configurar el agente, conocimiento, conectores): no publica métricas; su uso y su costo están cubiertos en mensajería (sección Insights). |
| 204 | `llms:meta-business-agent/llms.txt#Support` | descartada | Meta Business Agent (configurar el agente, conocimiento, conectores): no publica métricas; su uso y su costo están cubiertos en mensajería (sección Insights). |
| 205 | `llms:threads/llms.txt#*` | cubierta | organico (3 pág.) |
| 206 | `llms:android/llms.txt#*` | descartada | SDK de cliente: no publica métricas; los eventos de app que envía se miden en App Events y Conversions API (cubiertos en medición). |
| 207 | `llms:ios/llms.txt#*` | descartada | SDK de cliente: no publica métricas; los eventos de app que envía se miden en App Events y Conversions API (cubiertos en medición). |
| 208 | `llms:javascript/llms.txt#*` | descartada | SDK de cliente: no publica métricas; los eventos de app que envía se miden en App Events y Conversions API (cubiertos en medición). |
| 209 | `llms:unity/llms.txt#*` | descartada | SDK de cliente: no publica métricas; los eventos de app que envía se miden en App Events y Conversions API (cubiertos en medición). |
| 210 | `llms:business-sdk/llms.txt#*` | descartada | SDK de cliente: no publica métricas; los eventos de app que envía se miden en App Events y Conversions API (cubiertos en medición). |

## 5. Los 11 lazos

| Lazo | Estado | Prueba | Contraprueba en rojo |
|---|---|---|---|
| L1 el enlace entero, no una muestra | verde | `pruebas/l1-enlace.ts` | siembra: una sección sin fila y una cubierta sin citas caen |
| L2 cita o no entra | verde | `pruebas/l2-cita.ts + scripts/verifica-citas.mjs` | siembra: cita retocada, blog atribuido a Meta y derivada sin derivación caen |
| L3 fusión sin pérdidas | verde | `pruebas/l3-fusion.ts` | siembra: quitar una entrada y un descarte sin motivo caen |
| L4 vigencia | verde | `pruebas/l4-vigencia.ts` | siembra: deprecada sin reemplazo ni cita, y entrada sin versión, caen |
| L5 sin red real | verde | `pruebas/l5-sin-red.ts` | siembra: un módulo con fetch a graph.facebook.com y access_token se detecta |
| L6 anti auto-sello | verde | `pruebas/l6-revision.ts` | siembra: una discrepancia abierta, una corrección deshecha y un revisor del mismo modelo caen |
| L7 agregar bien | verde | `pruebas/l7-dorados.ts` | contraprueba: la cuenta de cada trampa, corrida sobre los mismos casos, no da el esperado |
| L8 la capa cuadra | verde | `pruebas/l8-capa.ts + scripts/capa.mjs` | contraprueba: scripts/contraprueba-capa.mjs (CTR sin ×100 y ROAS promediado) cae con 7 discrepancias |
| L9 una sola fuente | verde | `pruebas/l9-una-fuente.ts + scripts/detector.mjs` | siembra: un ROAS en línea en una copia del tablero se detecta |
| L10 sin cambio silencioso | verde | `tools/pymes-marketing/pruebas/glosario.ts + tools/ventas-whatsapp/pruebas/glosario.ts + fuentes/cambios.json` | contraprueba: un cambio sin listar y uno listado que no ocurrió caen |
| L11 generado = fuente | verde | `pruebas/l11-generado.ts + scripts/genera.mjs --comprueba` | siembra: una copia editada a mano no es lo que genera el glosario |

Los nodos del grafo:

| Nodo | Estado | Artefacto |
|---|---|---|
| enlace | existe | (entrada del grafo) |
| ayuda-meta | existe | (entrada del grafo) |
| piezas | existe | (entrada del grafo) |
| mapa-fuentes | existe | tools/glosario-meta/fuentes/indice.json + fuentes/mapa.json |
| fichas-anuncios | existe | tools/glosario-meta/fichas/anuncios.json (113 fichas) |
| fichas-organico | existe | tools/glosario-meta/fichas/organico.json (146) |
| fichas-mensajeria | existe | tools/glosario-meta/fichas/mensajeria.json (83) |
| fichas-medicion | existe | tools/glosario-meta/fichas/medicion.json (84) |
| uso-actual | existe | tools/glosario-meta/fuentes/uso-actual.json (24 fórmulas, archivo:línea en 274e8efc) |
| glosario | existe | tools/glosario-meta/src (439 entradas + 76 descartes) |
| revision-ciega | existe | tools/glosario-meta/fuentes/revision-ciega.json (claude-sonnet-5-5, 52 discrepancias resueltas) |
| casos-dorados | existe | tools/glosario-meta/dorados/*.json (23 casos, 7 trampas) |
| capa-meta | existe | tools/glosario-meta/capa (dbt + MetricFlow, 22 métricas, datos sintéticos) |
| consumidores | existe | pymes-marketing y ventas-whatsapp importan tools/glosario-meta/dist |
| glosario-legible | existe | tools/glosario-meta/GLOSARIO.md + el Estudio (describir_metrica, lienzo con ESTUDIO_CAPA=meta) |
| reporte | existe | docs/goals/glosario-meta-reporte.md |

## 6. Revisión ciega (L6)

Revisor: **claude-sonnet-5-5** (los extractores fueron claude-opus-5-5). Vio solo una vista del glosario sin notas, trampas,
derivaciones ni razones, y las URLs. Revisó las 85 métricas compuestas, las 38 derivadas, de negocio y no verificadas,
las 66 no vigentes y las 286 primitivas. No encontró ninguna cita inventada. Señaló 52 discrepancias, todas resueltas:

| # | Entrada | Tipo · gravedad | Resolución | Cómo |
|---|---|---|---|---|
| 1 | `conversions_baseline` | formula · alta | **corregida** | El campo de Meta es conversions_baseline; la resta no la escribe Meta: la fórmula pasa a ser el campo que Meta devuelve. |
| 2 | `conversions_incremental` | clase · media | **corregida** | Se quita la resta: la fórmula es el campo conversions_incremental que Meta devuelve. |
| 3 | `sales_incremental` | clase · media | **corregida** | Igual: la fórmula es el campo sales_incremental. |
| 4 | `conversions_control_raw_scaled` | formula · media | **corregida** | La fórmula es el campo conversions_control_raw_scaled que Meta devuelve; el escalado no se reconstruye. |
| 5 | `seguidores_netos_pagina_fb` | formula · media | **corregida** | Clase derivada, con la derivación y la condición (page_follows acumulado de por vida). |
| 6 | `call_analytics_average_duration` | clase · alta | **bajada** | No verificada: la página no define average_duration. Fórmula = el campo; razón sin componentes (no se suma). |
| 7 | `break_even_roas` | cita · alta | **corregida** | Clase derivada (1 ÷ margen de contribución), con la derivación desde el MROI de MASB. |
| 8 | `conversation_to_sale_rate` | cita · media | **corregida** | Clase derivada. |
| 9 | `cac_payback_period` | formula · baja | **corregida** | Clase derivada. |
| 10 | `paid_cac` | cita · baja | **corregida** | Clase derivada. |
| 11 | `percentage_margin` | unidad · baja | **corregida** | Unidad: proporción (0–1), ×100 para porcentaje. |
| 12 | `marketing_roi` | unidad · baja | **corregida** | Unidad: proporción; ×100 para porcentaje como MASB. |
| 13 | `customer_lifetime_value` | agregacion · baja | **corregida** | Es un modelo por cliente con supuestos: estimada-modelada; la cartera es la suma de los CLV uno por uno. |
| 14 | `tasa_interaccion_ig_media_por_alcance_derivada` | agregacion · media | **corregida** | No aditiva: el alcance de cada media cuenta personas únicas. |
| 15 | `tasa_lectura_plantilla` | cita · media | **corregida** | La definición pasa a ser la de template_analytics (read), no el benchmark. |
| 16 | `ctr_boton_url_plantilla` | cita · media | **corregida** | La definición pasa a ser la de template_analytics (url_button), no el benchmark. |
| 17 | `costo_meta_por_conversacion` | vigencia · media | **rechazada** | El denominador NO viene de conversation_analytics: son las conversaciones propias del negocio (negocio:conversaciones) y el costo es el `pricing.cost` de cada mensaje entregado, vigente. Se cita la definición vigente del costo por mensaje. |
| 18 | `mensajes_por_conversacion` | vigencia · media | **rechazada** | Igual: los mensajes salientes y las conversaciones son datos propios del negocio, no de conversation_analytics. |
| 19 | `conversation_analytics_conversation` | vigencia · baja | **corregida** | Sin reemplazo para el conteo de conversaciones (pricing_analytics cuenta mensajes). |
| 20 | `quality_ranking` | agregacion · baja | **corregida** | estimada = false: la lista de métricas estimadas del Centro de ayuda (181058782494426, con acordeones abiertos) no la incluye. |
| 21 | `engagement_rate_ranking` | agregacion · baja | **corregida** | estimada = false (misma comprobación). |
| 22 | `conversion_rate_ranking` | agregacion · baja | **corregida** | estimada = false (misma comprobación). |
| 23 | `messaging_first_reply` | agregacion · baja | **corregida** | estimada = false; cuenta cuentas: no aditiva. |
| 24 | `page_messages_sent` | agregacion · media | **corregida** | «En desarrollo» se registra aparte (enDesarrollo); conteo aditivo; no estimada. |
| 25 | `page_messages_read_ratio` | agregacion · media | **corregida** | No estimada; razón que Meta da sin componentes. |
| 26 | `page_messages_engagement` | agregacion · media | **corregida** | En desarrollo, conteo aditivo, no estimada. |
| 27 | `page_messages_order_count` | agregacion · media | **corregida** | En desarrollo, conteo aditivo, no estimada. |
| 28 | `page_messages_with_business_outcomes` | agregacion · media | **corregida** | No estimada; conexiones (personas): no aditiva. |
| 29 | `recurring_notifications_tokens` | agregacion · media | **corregida** | En desarrollo, neto aditivo, no estimada. |
| 30 | `ig_user_comments` | agregacion · media | **corregida** | En desarrollo; conteo aditivo. |
| 31 | `ig_user_views` | agregacion · media | **corregida** | En desarrollo; conteo aditivo. |
| 32 | `ig_media_ig_reels_video_view_total_time` | agregacion · media | **corregida** | En desarrollo; tiempo acumulado aditivo. |
| 33 | `ig_media_total_interactions` | agregacion · media | **corregida** | En desarrollo; conteo aditivo. |
| 34 | `ig_media_views` | agregacion · media | **corregida** | En desarrollo; conteo aditivo. |
| 35 | `threads_media_views` | agregacion · media | **corregida** | En desarrollo; conteo aditivo. |
| 36 | `threads_media_shares` | agregacion · media | **corregida** | En desarrollo; conteo aditivo. |
| 37 | `confidence_by_ad_object_id` | agregacion · baja | **corregida** | Se declara como inferencia en agregacionPorque, citando la definición («Confidence values keyed by ad ID.»): una confianza de una prueba es salida de su modelo. |
| 38 | `website_ctr` | agregacion · media | **corregida** | No es deduplicación: es una razón que Meta da sin componentes (clase nueva razon-sin-componentes). Sin componentes no se puede hacer razón de sumas: no se suma ni se promedia. |
| 39 | `catalog_segment_value_mobile_purchase_roas` | agregacion · media | **corregida** | razon-sin-componentes (el ROAS de segmento no publica su numerador ni su denominador). |
| 40 | `catalog_segment_value_omni_purchase_roas` | agregacion · media | **corregida** | razon-sin-componentes. |
| 41 | `catalog_segment_value_website_purchase_roas` | agregacion · media | **corregida** | razon-sin-componentes. |
| 42 | `video_avg_time_watched_actions` | agregacion · baja | **corregida** | razon-sin-componentes; y post_video_avg_time_watched e ig_media_ig_reels_avg_watch_time también (eran promedios marcados razón de sumas con un solo campo: el motor los habría sumado). |
| 43 | `lift_proporcion_control_celda` | agregacion · baja | **corregida** | Pasa a regla (parámetro de diseño), clase derivada, inferida del ejemplo. |
| 44 | `marketing_messages_read_rate` | unidad · baja | **corregida** | Se documenta en notas que el ×100 es inferencia del ejemplo de Meta. |
| 45 | `page_video_views_unique` | vigencia · media | **corregida** | Sin reemplazo nombrado. |
| 46 | `post_video_views_unique` | vigencia · media | **corregida** | Sin reemplazo nombrado. |
| 47 | `post_video_views_organic_unique` | vigencia · media | **corregida** | Sin reemplazo nombrado. |
| 48 | `post_video_views_paid_unique` | vigencia · media | **corregida** | Sin reemplazo nombrado. |
| 49 | `page_impressions_unique` | vigencia · media | **corregida** | Se declaran las fechas en conflicto entre páginas de Meta (June 15, 2025 contra v26.0) en las notas de toda la familia. |
| 50 | `page_fans_city` | vigencia · baja | **rechazada** | Meta nombra page_follows_city como alternativa, pero no figura en la referencia v27 de Page Insights (ni en el glosario); el extractor registró que el changelog de dic-2023 ya la daba por deprecada. Se deja sin reemplazo vigente y se nombra la alternativa en las notas. |
| 51 | `page_fans_country` | vigencia · baja | **rechazada** | Igual que page_fans_city, con page_follows_country. |
| 52 | `lift_buyers_metricas` | vigencia · baja | **corregida** | Sin reemplazo nombrado. |

## 7. Casos dorados (L7)

23 casos con la forma documentada de Insights (6 con filas crudas: números como cadenas y acciones como listas). Los
esperados los calculó otro agente con fracciones exactas, sin el código del glosario. La prueba corre además la cuenta
mala de cada trampa sobre los mismos casos y exige que NO dé el esperado.

| # | Trampa | Entrada | Esperado (calculado aparte) | Cuenta ingenua | Glosario |
|---|---|---|---|---|---|
| 1 | alcance sumado | `reach` | None (no es aditiva) | 29605 | = esperado |
| 2 | alcance sumado | `frequency` | None (no es aditiva) | 1.525136 | = esperado |
| 3 | alcance sumado | `unique_clicks` | None (no es aditiva) | 2660 | = esperado |
| 4 | alcance sumado | `cpp` | None (no es aditiva) | 14.76102 | = esperado |
| 5 | promedio de razones | `ctr` | 1 | 1.5 | = esperado |
| 6 | promedio de razones | `purchase_roas` | 2.4 | 4.5 | = esperado |
| 7 | promedio de razones | `cost_per_result` | 10 | 16 | = esperado |
| 8 | null como cero | `purchase_roas` | None (sin dato de purchase_value) | 0 | = esperado |
| 9 | null como cero | `impressions` | 16100 (no se tomaron como cero) · incompleta | {"valor": 16100, "completa": true} | = esperado |
| 10 | null como cero | `cost_per_result` | None (sin dato de results) | 0 | = esperado |
| 11 | mezcla de tipos | `results` | None (mezcla tipos) | 352 | = esperado |
| 12 | mezcla de tipos | `cost_per_result` | None (mezcla tipos) | 2.5 | = esperado |
| 13 | mezcla de ventanas | `purchase_roas` | None (mezcla ventanas) | 3 | = esperado |
| 14 | división entre cero | `cpc` | None (división entre cero) | 0 | = esperado |
| 15 | división entre cero | `cost_per_result` | None (división entre cero) | 0 | = esperado |
| 16 | foto sumada en el tiempo | `page_follows` | 23680 | 70970 | = esperado |
| 17 | foto sumada en el tiempo | `ig_user_followers_count` | 20502 | 81798 | = esperado |
| 18 | alcance sumado | `reach` (cruda) | None (no es aditiva) | 28040 | = esperado |
| 19 | promedio de razones | `cpm` (cruda) | 6.5 | 15 | = esperado |
| 20 | promedio de razones | `cost_per_action_type` (cruda) | 5.625 | 13.333333 | = esperado |
| 21 | null como cero | `cost_per_action_type` (cruda) | None (sin dato) | 0 | = esperado |
| 22 | null como cero | `actions` (cruda) | 11 (no se tomaron como cero) · incompleta | {"valor": 11, "completa": true} | = esperado |
| 23 | mezcla de ventanas | `actions` (cruda) | None (mezcla ventanas) | 14 | = esperado |

## 8. Consumidores (L9 y L10)

- **Búsqueda:** el detector (`scripts/detector.mjs`) recorre `tools/pymes-marketing/src` y `tools/ventas-whatsapp/src`
  y da 0 hallazgos. Los 4 archivos que antes calculaban importan el glosario. Antes del cambio encontraba 16 líneas, que
  son el uso actual de `fuentes/uso-actual.json` con su `archivo:línea` en 274e8efc.
- **Suites:** pymes-marketing 52/52 y ventas-whatsapp 98/98, incluida su prueba L10. El panel del dueño muestra «—»
  donde antes mostraba 0.
- **Lo que cambió, con su porqué** (`fuentes/cambios.json`; la prueba exige que cada diferencia contra la foto de antes
  esté aquí y que nada sobre):

| Consumidor | Cifra o veredicto | Antes → después | ¿Cambia el veredicto? | Por qué |
|---|---|---|---|---|
| pymes-marketing | `.diario.campanas[*].frecuencia` | el máximo de las frecuencias diarias, llamado «frecuencia» → null cuando la exportación trae una fila por día | no | Meta define la frecuencia como impresiones ÷ alcance y deduplica el alcance en el nivel y el periodo pedidos («This metric is estimated»; Centro de ayuda 1546570362238584). Con filas por día la frecuencia del periodo no se puede calcular ni con el máximo ni con la suma: solo la da Meta. El máximo sigue disponible con su nombre verdadero en `frecuenciaDiariaMaxima`. |
| pymes-marketing | `.*.campanas[*].frecuenciaDiariaMaxima` | no existía → el pico de la frecuencia diaria (glosario `frecuencia_diaria_maxima`); null si hay una sola fila | no | Es la cifra que pymes ya calculaba con Math.max, ahora con su nombre (pico de un día, no frecuencia del periodo). El diagnóstico de fatiga la usa solo si Meta no dio la del periodo. |
| pymes-marketing | `.diario.campanas[F - Fatiga].porque` | «frecuencia 3.5: la misma gente ya lo vio más de 3 veces» → «un día la frecuencia llegó a 3.5: ese día la misma gente lo vio más de 3 veces» | no | El VEREDICTO no cambia (sigue «vigilar» con el mismo umbral). Cambia la frase: con filas por día lo que se sabe es que un día la frecuencia pasó de 3, no que la frecuencia de la campaña lo haga; decir lo segundo atribuía a Meta una cifra que Meta no dio. |
| pymes-marketing | `.diario.campanas[D - Mezcla].resultados` | 40 (suma de mensajes y clientes potenciales) → null | no | Meta cuenta los resultados «based on the objective and settings you selected»: dos tipos de resultado no son la misma unidad y el glosario no los suma (null + motivo «mezcla tipos»). El veredicto y su porqué ya decían «mezcla resultados de distinto tipo: no se suman» y siguen igual; ahora la cifra dice lo mismo que el veredicto. |
| pymes-marketing | `.diario.campanas[D - Mezcla].costoPorResultado` | 8000 (gasto ÷ resultados de dos tipos) → null | no | El costo por resultado es gasto ÷ resultados (Centro de ayuda 762109693832964) de UN tipo de resultado; con tipos mezclados no existe. |
| pymes-marketing | `.diario.campanas[D - Mezcla].costoReciente` | 8000 → null | no | Lo mismo que el costo por resultado, sobre los últimos 30 días. |
| ventas-whatsapp | `.vacio.porConversacion.metaMicros` | 0 → null | no | Sin conversaciones el costo de Meta por conversación no es cero: no existe (÷0 = null, regla del glosario y de la contabilidad de la casa: un hueco no se suma ni se muestra como cero). El panel del dueño muestra «—». |
| ventas-whatsapp | `.vacio.porConversacion.mensajesPorConversacion` | 0 → null | no | Igual que el costo por conversación: sin conversaciones no hay promedio por conversación (÷0 = null). El panel del dueño muestra «—». |

Ningún veredicto de los fixtures cambia; cambian cifras que antes mentían (una frecuencia que no era la del periodo,
resultados de tipos distintos sumados, un 0 donde no había división posible) y una frase.

**L10 cazó un error del propio glosario antes de que llegara a nadie.** Las fichas de negocio traían
`campo_meta: "spend"`, que es un insumo de la fórmula y no la cifra de Meta. Con una sola fila el motor devolvía el
gasto como costo por venta: 15000 → 30000, y hasta en una campaña sin ventas. Se corrigió en el motor (un insumo no
cuenta como la cifra de Meta) y en los datos (negocio sin `campoMeta`), y quedó una prueba de regresión en
`pruebas/formulas.ts`.

## 9. El Estudio sobre la capa de Meta

- **CLI sin agente** (`estudio-dashboards … --config tools/glosario-meta/capa/estudio.config.json`):
  - `describir_metrica` de `cpm` y de `purchase_roas` devuelve la fórmula de la capa, la clase, la definición de Meta
    con su URL de developers y la fórmula citada del Centro de ayuda;
  - `consultar_metricas` por campaña iguala el conteo directo en gasto, CPM y ROAS de compra en las 4 campañas, con el
    SQL compilado como procedencia.
- **Capturas** (`docs/goals/glosario-meta-capturas/`):
  - el tablero sobre la capa sintética (gasto 204,916 · CPM 70.0 · CTR del enlace 1.57 · ROAS de compras 1.29, las
    mismas cifras que el conteo directo);
  - la procedencia con la definición de Meta, su fuente y su regla;
  - el desglose de CPM y de ROAS por campaña.

## 10. Lo que podría estar mal o incompleto

Resuelto o declarado, uno por uno:

1. **La escala de los «percentage» de Meta** (CTR y tasas) no está documentada. El ×100 es inferencia por la palabra y
   por los ejemplos. Declarado en las entradas.
2. **`purchase_roas` se mapea a `omni_purchase`** por el rótulo de AdsActionStats: es inferencia, declarada en su
   derivación.
3. **Una acción ausente de la lista de Insights se lee como sin dato, no como cero.** Meta no lo documenta. Es la
   opción conservadora: no esconde huecos, aunque marca más resultados como incompletos.
4. **Que el alcance no se sume entre periodos** lo escribe Meta solo para los niveles (campaña contra conjunto). Entre
   días es inferencia de la deduplicación. La regla es la misma, declarada en la entrada.
5. **No existe un campo `result_type`** para identificar el tipo de resultado dentro de `results`. La mezcla se detecta
   con la columna de tipo que da la exportación o el consumidor.
6. **65 reglas** (tarifas, ventanas, deduplicación) están citadas y enunciadas, pero no son funciones. La que cobra cada
   mensaje sigue en `tarifas.ts`.
7. **Lo que Meta da sin definición o en conflicto:**
   - 9 métricas de reacciones de página: el changelog las da por deprecadas y la referencia v27 las sigue listando; se
     marcaron «dudoso».
   - `ig_user_follower_count`, descartada: Meta la nombra solo en «Limitaciones».
   - La referencia «Stories Insights», que responde 404.
8. **La capa es de datos sintéticos.** Cuadra contra el conteo directo, pero no se probó con una exportación real.
9. **Las páginas del Centro de ayuda cambian.** Las citas valen al 2026-12-04; `verifica-citas.mjs` se vuelve a correr
   antes de confiar en ellas.
10. **El lienzo con `ESTUDIO_CAPA=meta`** conserva textos de ayuda y sugerencias de Golfo Norte. Es cosmético y está
    declarado.
11. **Los datos del glosario pesan ~900 KB de fuente.** Los componentes de cliente del app no lo importan (gracias a
    `sideEffects: false`), pero un import nuevo desde el navegador lo arrastraría entero.
12. **La fusión se hizo con un script del scratchpad**, hoy fuera del repo. Desde entonces la fuente son los módulos de
    `src/entradas` y sus correcciones; la trazabilidad la dan `fichas/`, `fuentes/uso-actual.json` y L3.

## 11. Propuestas de CDC sin firmar

> **Al día al 2026-12-13:** el laboratorio firmó las tres, que entraron a `.claude/gobernanza/BITACORA-CDC.md` como tres
> entradas de esa fecha, y la propuesta se borró. Al extender L9 salió un CTR en línea en el tablero del cerebro de
> growth-nova, que ahora sale del glosario; los otros cinco hallazgos quedan en `fuentes/l9-excepciones.json` con su
> motivo. Las dos decisiones que no son CDC siguen abiertas.

Lo que decía el reporte el 2026-12-04, en `docs/goals/glosario-meta-cdc-propuesta.md`, fuera del registro:

1. Registrar los dos generados en `gates.json` (`generados`) con el banner del padrón.
2. Una rama del árbol de decisión de `AGENTS.md` hacia el glosario.
3. Extender L9 a todo `tools/` y `src/features/`.

Como decisiones del laboratorio (no CDC): la tarjeta de tarifas de WhatsApp y el empaquetado de los consumidores.

## 12. Post-mortem: cada fricción, a un nodo, una arista o un lazo

- **arista `a-anuncios` (Playwright para la referencia):** no hizo falta. La variante `.md` está en el índice de
  referencia. Regla para el próximo goal: buscar primero el `llms.txt` de referencia del área.
- **lazo L2 (cita literal):** la primera verificación dio 61 «no está» que no eran citas falsas. Había dos causas:
  - la normalización: entidades antes que etiquetas, cursivas de markdown, la raya y la puntuación;
  - las URLs mal asignadas en la fusión: la cita de agregación quedaba con la URL de la definición.

  Quedó como `scripts/verifica-citas.mjs` (que también abre los acordeones del Centro de ayuda) y un resolvedor de URLs
  en la fusión. **Intocable:** volver a bajar la página para dar una cita por buena, no confiar en el extractor.
- **lazo L6 (revisión ciega):**
  - El revisor de otro modelo encontró lo que tres pasadas propias no vieron: «in development» tratado como «estimada»,
    y promedios marcados razón de sumas con un solo campo, que el motor habría sumado.
  - De ahí salió la clase `razon-sin-componentes` y el campo `enDesarrollo`.
  - **Intocable:** el revisor no ve las notas del extractor.
- **lazo L10 (sin cambio silencioso):** comparar contra la salida de ANTES, generada con el código de `HEAD`, cazó un
  error del motor, el insumo tomado como cifra de Meta, que las suites de los consumidores no veían. **Intocable:** la
  foto «antes» se genera con el código viejo, no a mano.
- **lazo L1 (el enlace entero):** al leer la tabla final, no solo contar filas, apareció que la primera asignación de
  motivos buscaba subcadenas en toda la clave: «ios» casaba con «anunc**ios**» (la licencia salía como SDK) y la regla
  genérica de la Marketing API se llevaba secciones de WhatsApp, Messenger y Business Agent. Todas seguían descartadas
  con razón (no publican métricas), pero con el motivo de otra. Se corrigió despachando primero por el índice y después
  por el nombre con palabras completas. **Intocable:** una tabla de cobertura se lee fila por fila antes de darla por buena.
- **lazo L8 (la capa cuadra):** chocó con el lienzo abierto, porque DuckDB admite un solo escritor. La prueba construye
  en una base temporal.
- **lazo L7 (casos dorados):** la contraprueba propia tenía un error (borraba la columna que era la variable). Una
  contraprueba también se depura.
- **red de seguridad:** no se disparó. No hubo tres rojos seguidos por la misma causa, y cada tanda de turnos cerró al
  menos un lazo.
