<!-- ALTO: ARTEFACTO AUTOGENERADO por tools/glosario-meta/scripts/genera.mjs desde src/entradas: no se edita, se regenera (L11). -->

# Glosario de fórmulas de Meta

Cada entrada dice qué es la cifra (la definición de Meta, citada con su URL y fecha), cómo se calcula (la fórmula que ejecuta `@tu-scope/glosario-meta`) y cómo se agrega entre filas. Las que no son de Meta lo dicen en su clase.

## Entradas por área y clase

| Área | meta | centro-de-ayuda | derivada | negocio | no-verificada | total |
|---|---|---|---|---|---|---|
| Anuncios | 70 | 33 | 11 | 0 | 0 | 114 |
| Orgánico | 138 | 0 | 4 | 0 | 3 | 145 |
| Mensajería | 68 | 7 | 7 | 0 | 1 | 83 |
| Medición | 63 | 29 | 1 | 0 | 0 | 93 |
| Negocio | 0 | 0 | 4 | 9 | 1 | 14 |
| **total** | 339 | 69 | 27 | 9 | 5 | 449 |

Agregación: **aditiva** se suma · **razón de sumas** se recalcula con las sumas, nunca se promedia · **no aditiva deduplicada** solo la da Meta en el nivel pedido · **semiaditiva** (foto) se suma entre cuentas y se toma la última en el tiempo · **razón sin componentes** la da Meta ya calculada y no se recombina · **estimada o modelada** se usa en su nivel · **máximo** es el pico entre filas · **no aplica**: una regla. *En desarrollo* (Meta: «in development») puede cambiar de definición: no se compara contra el pasado.

## Anuncios (114)

| id | Nombre | Fórmula | Unidad | Clase | Agregación | Vigencia |
|---|---|---|---|---|---|---|
| `impressions` | Impresiones | `impressions` | impresiones (conteo) | meta | aditiva | vigente |
| `reach` | Alcance (cuentas del Centro de cuentas / Cuentas de Meta) | `reach` | cuentas únicas (personas deduplicadas) | meta | no-aditiva-deduplicada (estimada) | vigente |
| `frequency` | Frecuencia | `impressions ÷ reach` | impresiones por cuenta alcanzada (promedio) | centro-de-ayuda | no-aditiva-deduplicada (estimada) | vigente |
| `spend` | Importe gastado | `spend` | moneda de la cuenta (`account_currency`) | meta | aditiva (estimada) | vigente |
| `social_spend` | Gasto con información social | `social_spend` | moneda de la cuenta | meta | aditiva | vigente |
| `unique_impressions` | Impresiones únicas | `unique_impressions` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | vigente |
| `full_view_impressions` | Impresiones con vista completa | `full_view_impressions` | vistas completas (conteo) | meta | aditiva | vigente |
| `full_view_reach` | Alcance con vista completa | `full_view_reach` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | vigente |
| `cpm` | Costo por mil impresiones (CPM) | `spend ÷ impressions × 1000` | moneda de la cuenta por 1,000 impresiones | centro-de-ayuda | razon-de-sumas | vigente |
| `cpc` | Costo por clic (todos) | `spend ÷ clicks` | moneda de la cuenta por clic | centro-de-ayuda | razon-de-sumas | vigente |
| `cpp` | Costo por mil cuentas alcanzadas (CPP) | `spend ÷ reach × 1000` | moneda de la cuenta por 1,000 cuentas alcanzadas | centro-de-ayuda | no-aditiva-deduplicada (estimada) | vigente |
| `cost_per_inline_link_click` | Costo por clic en el enlace (CPC enlace) | `spend ÷ inline_link_clicks` | moneda de la cuenta por clic en enlace | centro-de-ayuda | razon-de-sumas | vigente |
| `cost_per_unique_click` | Costo por clic único (todos) | `spend ÷ unique_clicks` | moneda de la cuenta por cuenta que hizo clic | centro-de-ayuda | no-aditiva-deduplicada (estimada) | vigente |
| `cost_per_unique_inline_link_click` | Costo por clic único en el enlace | `spend ÷ unique_inline_link_clicks` | moneda de la cuenta por cuenta que hizo clic en el enlace | centro-de-ayuda | no-aditiva-deduplicada (estimada) | vigente |
| `cost_per_outbound_click` | Costo por clic saliente | `spend ÷ outbound_clicks` | moneda de la cuenta por clic saliente | centro-de-ayuda | razon-de-sumas | vigente |
| `cost_per_unique_outbound_click` | Costo por clic saliente único | `spend ÷ unique_outbound_clicks` | moneda de la cuenta por cuenta con clic saliente | centro-de-ayuda | no-aditiva-deduplicada (estimada) | vigente |
| `cost_per_action_type` | Costo por acción (por tipo) | `spend ÷ actions` | moneda de la cuenta por acción | derivada | razon-de-sumas | vigente |
| `cost_per_unique_action_type` | Costo por acción única (por tipo) | `spend ÷ unique_actions` | moneda de la cuenta por cuenta que hizo la acción | derivada | no-aditiva-deduplicada (estimada) | vigente |
| `cost_per_conversion` | Costo por conversión | `spend ÷ conversions` | moneda de la cuenta por conversión | derivada | razon-de-sumas | vigente |
| `cost_per_thruplay` | Costo por ThruPlay | `spend ÷ thruplays` | moneda de la cuenta por ThruPlay | centro-de-ayuda | razon-de-sumas (en desarrollo) | vigente |
| `cost_per_result` | Costo por resultado | `spend ÷ results` | moneda de la cuenta por resultado | centro-de-ayuda | razon-de-sumas (estimada) | vigente |
| `cost_per_objective_result` | Costo por resultado del objetivo | `spend ÷ objective_results` | moneda de la cuenta por resultado del objetivo | derivada | razon-de-sumas | vigente |
| `cost_per_action_result` | Costo por acción del objetivo | `spend ÷ actions_results` | moneda de la cuenta por acción | derivada | razon-de-sumas | vigente |
| `cost_per_total_action` | Costo por acción total | `spend ÷ total_actions` | moneda de la cuenta por acción | derivada | razon-de-sumas | vigente |
| `cost_per_inline_post_engagement` | Costo por interacción con la publicación | `spend ÷ inline_post_engagement` | moneda de la cuenta por interacción | derivada | razon-de-sumas | vigente |
| `cost_per_dwell` | Costo por mil permanencias (dwells) | `spend ÷ thumb_stops × 1000` | moneda de la cuenta por 1,000 dwells | derivada | razon-de-sumas | vigente |
| `clicks` | Clics (todos) | `clicks` | clics (conteo) | meta | aditiva | vigente |
| `unique_clicks` | Clics únicos (todos) | `unique_clicks` | cuentas únicas que hicieron clic | centro-de-ayuda | no-aditiva-deduplicada (estimada) | vigente |
| `inline_link_clicks` | Clics en el enlace | `inline_link_clicks` | clics en enlace (conteo) | meta | aditiva | vigente |
| `unique_inline_link_clicks` | Clics únicos en el enlace | `unique_inline_link_clicks` | cuentas únicas | centro-de-ayuda | no-aditiva-deduplicada (estimada) | vigente |
| `outbound_clicks` | Clics salientes | `outbound_clicks` | clics (conteo) | meta | aditiva | vigente |
| `unique_outbound_clicks` | Clics salientes únicos | `unique_outbound_clicks__outbound_click` | cuentas únicas | centro-de-ayuda | no-aditiva-deduplicada (estimada) | vigente |
| `ctr` | CTR (todos) | `clicks ÷ impressions × 100` | porcentaje | centro-de-ayuda | razon-de-sumas | vigente |
| `unique_ctr` | CTR único (todos) | `unique_clicks ÷ reach × 100` | porcentaje de cuentas alcanzadas | centro-de-ayuda | no-aditiva-deduplicada (estimada) | vigente |
| `inline_link_click_ctr` | CTR del enlace | `inline_link_clicks ÷ impressions × 100` | porcentaje | centro-de-ayuda | razon-de-sumas | vigente |
| `unique_link_clicks_ctr` | CTR único del enlace | `unique_inline_link_clicks ÷ reach × 100` | porcentaje de cuentas alcanzadas | centro-de-ayuda | no-aditiva-deduplicada (estimada) | vigente |
| `outbound_clicks_ctr` | CTR saliente | `outbound_clicks ÷ impressions × 100` | porcentaje | centro-de-ayuda | razon-de-sumas | vigente |
| `unique_outbound_clicks_ctr` | CTR saliente único | `unique_outbound_clicks ÷ reach × 100` | porcentaje de cuentas alcanzadas | centro-de-ayuda | no-aditiva-deduplicada (estimada) | vigente |
| `website_ctr` | CTR al sitio web | `website_ctr` | porcentaje | meta | razon-sin-componentes | vigente |
| `call_to_action_clicks` | Clics en el botón de llamada a la acción | `call_to_action_clicks` | clics (conteo) | meta | aditiva | vigente |
| `website_clicks` | Clics al sitio web | `website_clicks` | clics (conteo) | meta | aditiva | vigente |
| `app_store_clicks` | Clics a la tienda de aplicaciones | `app_store_clicks` | clics (conteo) | meta | aditiva | vigente |
| `deeplink_clicks` | Clics en enlaces profundos | `deeplink_clicks` | clics (conteo) | meta | aditiva | vigente |
| `inline_post_engagement` | Interacciones con la publicación | `inline_post_engagement` | acciones (conteo) | meta | aditiva | vigente |
| `video_play_actions` | Reproducciones de video | `video_play_actions__video_view` | reproducciones (conteo) | meta | aditiva (en desarrollo) | vigente |
| `video_p25_watched_actions` | Reproducciones de video al 25% | `video_p25_watched_actions__video_view` | reproducciones (conteo) | meta | aditiva | vigente |
| `video_p50_watched_actions` | Reproducciones de video al 50% | `video_p50_watched_actions__video_view` | reproducciones (conteo) | meta | aditiva | vigente |
| `video_p75_watched_actions` | Reproducciones de video al 75% | `video_p75_watched_actions__video_view` | reproducciones (conteo) | meta | aditiva | vigente |
| `video_p95_watched_actions` | Reproducciones de video al 95% | `video_p95_watched_actions__video_view` | reproducciones (conteo) | meta | aditiva | vigente |
| `video_p100_watched_actions` | Reproducciones de video al 100% | `video_p100_watched_actions__video_view` | reproducciones (conteo) | meta | aditiva | vigente |
| `video_thruplay_watched_actions` | ThruPlays | `thruplays` | reproducciones (conteo) | centro-de-ayuda | aditiva | vigente |
| `video_avg_time_watched_actions` | Tiempo medio de reproducción | `video_avg_time_watched_actions` | segundos (promedio) | meta | razon-sin-componentes | vigente |
| `video_30_sec_watched_actions` | Reproducciones de 30 segundos | `video_30_sec_watched_actions__video_view` | reproducciones (conteo) | meta | aditiva | vigente |
| `video_complete_watched_actions` | Vistas de 30 s o completas | `video_complete_watched_actions__video_view` | reproducciones (conteo) | meta | aditiva | vigente |
| `actions` | Acciones (por tipo) | `actions` | acciones (conteo) por action_type y ventana | meta | aditiva | vigente |
| `action_values` | Valor de conversión (por tipo) | `action_values` | moneda de la cuenta por action_type y ventana | meta | aditiva (estimada) | vigente |
| `unique_actions` | Acciones únicas (por tipo) | `unique_actions` | cuentas únicas por action_type | centro-de-ayuda | no-aditiva-deduplicada (estimada) | vigente |
| `total_actions` | Acciones totales | `total_actions` | acciones (conteo) | meta | aditiva | vigente |
| `total_unique_actions` | Cuentas con alguna acción | `total_unique_actions` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | vigente |
| `conversions` | Conversiones | `conversions` | conversiones (conteo) por tipo y ventana | meta | aditiva | vigente |
| `conversion_values` | Valores de conversión | `conversion_values` | moneda de la cuenta por tipo y ventana | meta | aditiva | vigente |
| `purchase_roas` | ROAS de compras | `purchase_value ÷ spend` | cociente (valor / gasto) | centro-de-ayuda | razon-de-sumas (estimada) | vigente |
| `website_purchase_roas` | ROAS de compras en el sitio web | `website_purchase_value ÷ spend` | cociente | centro-de-ayuda | razon-de-sumas (estimada) | vigente |
| `mobile_app_purchase_roas` | ROAS de compras en la app | `app_purchase_value ÷ spend` | cociente | centro-de-ayuda | razon-de-sumas (estimada) | vigente |
| `costo_por_compra_derivado` | Costo por compra | `spend ÷ purchases` | moneda de la cuenta por compra | centro-de-ayuda | razon-de-sumas (estimada) | vigente |
| `valor_medio_compra_derivado` | Valor medio de compra | `purchase_value ÷ purchases` | moneda de la cuenta por compra | centro-de-ayuda | razon-de-sumas (estimada) | vigente |
| `catalog_segment_actions` | Acciones del segmento de catálogo | `catalog_segment_actions` | acciones por tipo | meta | aditiva | vigente |
| `catalog_segment_value` | Valor de conversión del segmento de catálogo | `catalog_segment_value` | moneda de la cuenta | meta | aditiva | vigente |
| `catalog_segment_value_in_catalog_currency` | Valor del segmento en moneda del catálogo | `catalog_segment_value_in_catalog_currency` | moneda del catálogo | meta | aditiva | vigente |
| `catalog_segment_value_mobile_purchase_roas` | ROAS de compras en app del segmento de catálogo | `catalog_segment_value_mobile_purchase_roas` | cociente | meta | razon-sin-componentes | vigente |
| `catalog_segment_value_omni_purchase_roas` | ROAS de todas las compras del segmento de catálogo | `catalog_segment_value_omni_purchase_roas` | cociente | meta | razon-sin-componentes | vigente |
| `catalog_segment_value_website_purchase_roas` | ROAS de compras web del segmento de catálogo | `catalog_segment_value_website_purchase_roas` | cociente | meta | razon-sin-componentes | vigente |
| `actions_per_impression` | Acciones por impresión | `total_actions ÷ impressions` | acciones por impresión | meta | razon-de-sumas | vigente |
| `adjusted_offline_purchase` | Compras offline ajustadas | `adjusted_offline_purchase` | compras (conteo) | meta | aditiva | vigente |
| `converted_product_quantity` | Unidades de producto compradas | `converted_product_quantity` | unidades | meta | aditiva | vigente |
| `converted_product_value` | Valor de producto comprado | `converted_product_value` | moneda | meta | aditiva | vigente |
| `results` | Resultados | `results` | resultados (conteo) del tipo definido por el objetivo | meta | aditiva (estimada) | vigente |
| `result_rate` | Tasa de resultados | `results ÷ impressions × 100` | porcentaje | centro-de-ayuda | razon-de-sumas | vigente |
| `objective_results` | Resultados del objetivo | `objective_results` | resultados (conteo) | meta | aditiva | vigente |
| `objective_result_rate` | Tasa de resultados del objetivo | `objective_results ÷ impressions` | resultados por impresión | meta | razon-de-sumas | vigente |
| `actions_results` | Acciones del objetivo | `actions_results` | acciones (conteo) | meta | aditiva | vigente |
| `estimated_ad_recallers` | Mejora estimada del recuerdo del anuncio (personas) | `estimated_ad_recallers` | personas (incrementales, estimadas) | centro-de-ayuda | no-aditiva-deduplicada (estimada) (en desarrollo) | vigente |
| `estimated_ad_recall_rate` | Tasa de mejora estimada del recuerdo | `estimated_ad_recallers ÷ reach` | proporción de cuentas alcanzadas | centro-de-ayuda | no-aditiva-deduplicada (estimada) (en desarrollo) | vigente |
| `cost_per_estimated_ad_recallers` | Costo por mejora estimada del recuerdo (personas) | `spend ÷ estimated_ad_recallers` | moneda de la cuenta por persona incremental | derivada | no-aditiva-deduplicada (estimada) (en desarrollo) | vigente |
| `quality_ranking` | Clasificación de calidad | `Valor categórico que Meta asigna por anuncio (above_average, average, below_average_*): no se calcula, no se suma ni se promedia, ni se lleva a campaña o cuenta.` | categoría (percentil frente a anuncios competidores) | centro-de-ayuda | no-aplica | vigente |
| `engagement_rate_ranking` | Clasificación de la tasa de interacción | `Valor categórico que Meta asigna por anuncio (above_average, average, below_average_*): no se calcula, no se suma ni se promedia, ni se lleva a campaña o cuenta.` | categoría (percentil frente a anuncios competidores) | centro-de-ayuda | no-aplica | vigente |
| `conversion_rate_ranking` | Clasificación de la tasa de conversión | `Valor categórico que Meta asigna por anuncio (above_average, average, below_average_*): no se calcula, no se suma ni se promedia, ni se lleva a campaña o cuenta.` | categoría (percentil frente a anuncios competidores) | centro-de-ayuda | no-aplica | vigente |
| `card_views` | Vistas de tarjetas de catálogo | `card_views` | vistas (conteo) | meta | aditiva (en desarrollo) | vigente |
| `thumb_stops` | Permanencias (dwells) | `thumb_stops` | permanencias (conteo) | meta | aditiva | vigente |
| `dwell_rate` | Tasa de permanencia | `thumb_stops ÷ impressions` | permanencias por impresión | meta | razon-de-sumas | vigente |
| `actions_omni_purchase` | Compras (todas las fuentes) | `purchases` | acciones (conteo) por ventana | meta | aditiva (estimada) | vigente |
| `actions_offsite_conversion_fb_pixel_purchase` | Compras del píxel | `website_purchases` | acciones (conteo) por ventana | meta | aditiva (estimada) | vigente |
| `actions_onsite_conversion_purchase` | Compras en Facebook | `actions__onsite_conversion_purchase` | acciones (conteo) por ventana | meta | aditiva (estimada) | vigente |
| `actions_app_custom_event_fb_mobile_purchase` | Compras en la app | `actions__app_custom_event_fb_mobile_purchase` | acciones (conteo) por ventana | meta | aditiva (estimada) | vigente |
| `actions_omni_add_to_cart` | Añadidos al carrito (todas las fuentes) | `actions__omni_add_to_cart` | acciones (conteo) por ventana | meta | aditiva (estimada) | vigente |
| `actions_offsite_conversion_fb_pixel_add_to_cart` | Añadidos al carrito (píxel) | `actions__offsite_conversion_fb_pixel_add_to_cart` | acciones (conteo) por ventana | meta | aditiva (estimada) | vigente |
| `actions_omni_initiated_checkout` | Pagos iniciados (todas las fuentes) | `actions__omni_initiated_checkout` | acciones (conteo) por ventana | meta | aditiva (estimada) | vigente |
| `actions_offsite_conversion_fb_pixel_initiate_checkout` | Pagos iniciados (píxel) | `actions__offsite_conversion_fb_pixel_initiate_checkout` | acciones (conteo) por ventana | meta | aditiva (estimada) | vigente |
| `actions_omni_view_content` | Vistas de contenido (todas las fuentes) | `actions__omni_view_content` | acciones (conteo) por ventana | meta | aditiva (estimada) | vigente |
| `actions_offsite_conversion_fb_pixel_view_content` | Vistas de contenido (píxel) | `actions__offsite_conversion_fb_pixel_view_content` | acciones (conteo) por ventana | meta | aditiva (estimada) | vigente |
| `actions_omni_complete_registration` | Registros completados (todas las fuentes) | `actions__omni_complete_registration` | acciones (conteo) por ventana | meta | aditiva (estimada) | vigente |
| `actions_lead` | Clientes potenciales (todos) | `leads` | acciones (conteo) por ventana | meta | aditiva (estimada) | vigente |
| `actions_offsite_conversion_fb_pixel_lead` | Clientes potenciales (píxel) | `actions__offsite_conversion_fb_pixel_lead` | acciones (conteo) por ventana | meta | aditiva (estimada) | vigente |
| `actions_onsite_conversion_lead_grouped` | Clientes potenciales en Facebook | `actions__onsite_conversion_lead_grouped` | acciones (conteo) por ventana | meta | aditiva (estimada) | vigente |
| `actions_leadgen_grouped` | Clientes potenciales de Messenger y formularios instantáneos | `actions__leadgen_grouped` | acciones (conteo) por ventana | meta | aditiva (estimada) | vigente |
| `actions_offsite_conversion_custom` | Conversiones personalizadas | `actions__offsite_conversion_custom` | acciones (conteo) por ventana | meta | aditiva | vigente |
| `actions_link_click` | Clics en el enlace (acción) | `link_clicks` | acciones (conteo) por ventana | meta | aditiva | vigente |
| `actions_landing_page_view` | Vistas de la página de destino | `landing_page_views` | acciones (conteo) por ventana | meta | aditiva (estimada) | vigente |
| `actions_outbound_click` | Clics salientes (acción) | `actions__outbound_click` | acciones (conteo) por ventana | meta | aditiva | vigente |
| `actions_video_view` | Reproducciones de 3 segundos | `actions__video_view` | acciones (conteo) por ventana | meta | aditiva | vigente |
| `actions_post_engagement` | Interacciones con la publicación (acción) | `actions__post_engagement` | acciones (conteo) por ventana | meta | aditiva | vigente |
| `actions_page_engagement` | Interacciones con la página (acción) | `actions__page_engagement` | acciones (conteo) por ventana | meta | aditiva | vigente |
| `frecuencia_diaria_maxima` | Frecuencia diaria más alta (pico) | `frequency` | veces por persona (en un día) | derivada | maximo (estimada) | vigente |
| `tasa_conversion_clic` | Tasa de conversión de clics a resultados | `results ÷ inline_link_clicks` | fracción (0–1) | derivada | razon-de-sumas (estimada) | vigente |

### `impressions` · Impresiones

> The number of times your ads were on screen.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `impressions` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (impresiones (conteo)): `impressions` — derivación: Campo base contado por Meta; no se calcula. El Centro de ayuda describe cómo se cuenta: «An impression is counted as the number of times an instance of an ad is on screen for the first time.» (https://www.facebook.com/business/help/675615482516035).
- **Agregación**: aditiva. Conteo de eventos no muestreado (cita del Centro de ayuda, https://www.facebook.com/business/help/1691983057707189): se suma entre días, anuncios y campañas. Meta: «Other metrics, such as Impressions or Clicks, don't use sampling and are based on all of the data available, and not just a sample.» <https://www.facebook.com/business/help/1691983057707189>
- **Depende de**: desglose: Admite todos los desgloses genéricos; con `hourly_stats_*` sí se devuelve. · privacidad: Sin umbral documentado para impresiones.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Confundir impresiones con alcance: una misma cuenta puede generar varias impresiones. · Las impresiones de tráfico inválido detectado no se cuentan, así que pueden no cuadrar con registros del servidor de anuncios.
- **Notas**: Centro de ayuda: «Impressions aren't counted if they come from invalid traffic we detect such as from non-human sources, like a bot.» (https://www.facebook.com/business/help/675615482516035). Insights refresh every 15 minutes and do not change after 28 days of being reported (https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/best-practices.md).

### `reach` · Alcance (cuentas del Centro de cuentas / Cuentas de Meta)

> The number of Accounts Center accounts that saw your ads at least once. Reach is different from impressions, which may include multiple views of your ads by the same Accounts Center accounts. This metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `reach` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (cuentas únicas (personas deduplicadas)): `reach` — derivación: Campo base deduplicado por Meta; no se puede reconstruir desde filas. El Centro de ayuda: «This metric is calculated using sampled data.» (https://www.facebook.com/business/help/710746785663278).
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Meta deduplica por nivel (Allows for deduped metrics across child objects, such as `unique_clicks`, sorting of metrics, and async reporting. — https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md); el Centro de ayuda (https://www.facebook.com/business/help/1098122253564910) dice que el alcance de campaña no es la suma del alcance de los conjuntos. Pídelo a Meta en el nivel y periodo exactos. Que tampoco se sume entre días es inferencia (Meta solo lo escribe para niveles). Meta: «For example, because of de-duplication, campaign-level Reach may not match the sum of your ad set-level Reach, since Reach refers to unique Meta Accounts reached.» <https://www.facebook.com/business/help/1098122253564910>
- **Depende de**: desglose: Con desgloses horarios devuelve 0; con `dma` se calcula por muestreo; `frequency_value` solo se usa con `reach`. · privacidad: Con `breakdowns` y fechas de inicio de más de 13 meses se omite (desde 2025-06-10), salvo trabajos asíncronos (10 por cuenta y día).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar el alcance diario para obtener el alcance del mes: sobrecuenta las cuentas repetidas entre días. · Sumar el alcance de conjuntos para el de la campaña (el ejemplo de Meta: 2 + 2 ≠ 3). · Comparar la fila resumen con la suma de desgloses: se muestrean por separado. · Pedir reach con desglose horario: Meta devuelve 0, no nulo.
- **Notas**: Cita de muestreo: «Reach and all unique metrics are estimated metrics that may rely on sampled data. Sampling may cause differences between the sum of your breakdowns and your summary row total.» (https://www.facebook.com/business/help/1098122253564910). Horario: «Hourly breakdowns do not support unique fields, which are any fields prepended with `unique_*`, `reach` or `frequency`. `reach` and `frequency` fields will return 0 when hourly breakdowns are in use.» (https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md). Más de 13 meses: «Beginning June 10, 2025, to improve overall API performance, `reach` will no longer be returned for standard queries that apply `breakdowns` and use `start_date`s more than 13 months old. (Responses to such requests will omit `reach` and related fields, such as `frequency` and `cpp`.)» (https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/best-practices.md). DMA: «The `dma` breakdown employs a sampling methodology to compute unique metrics like reach.» (https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md). El Centro de ayuda ya dice «Meta Accounts» donde la referencia dice «Accounts Center accounts». Cómo pedirlo: `level` («Represents the level of result.») fija el nivel de deduplicación y `time_increment` el periodo (si es "all_days", «it means one result set for the whole period.»); para el alcance de un mes se pide el mes (`time_increment=monthly` o `time_range`), no se suman días. Retención: «The start date of the time range cannot be beyond 37 months from the current date» (https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md).

### `frequency` · Frecuencia

> The average number of times each person saw your ad. This metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `frequency` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (impresiones por cuenta alcanzada (promedio)): `impressions ÷ reach` — citada: «Frequency is calculated as impressions divided by reach.» <https://www.facebook.com/business/help/1546570362238584>
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Su denominador es `reach` (deduplicado y muestreado): solo vale la frecuencia que Meta da en el nivel y periodo pedidos. Recalcular con sum(impressions)/sum(reach) de filas sobreestima el denominador y subestima la frecuencia. Meta: «This metric is estimated.» <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md>
- **Depende de**: desglose: Con desgloses horarios devuelve 0. · privacidad: Se omite con `breakdowns` y fechas de más de 13 meses (igual que reach).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar la frecuencia diaria. · Recalcularla con la suma del alcance de filas (días, conjuntos o anuncios). · Leer 0 en desgloses horarios como frecuencia real.
- **Notas**: La definición es de developers (referencia de Insights); la fórmula solo la escribe el Centro de ayuda, por eso clase centro-de-ayuda. El Centro de ayuda añade: «This metric is calculated using sampled data.» (https://www.facebook.com/business/help/1546570362238584).

### `spend` · Importe gastado

> The estimated total amount of money you've spent on your campaign, ad set or ad during its schedule. This metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `spend` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta (`account_currency`)): `spend` — derivación: Campo base. Es el numerador de todas las métricas de costo: «This metric is used as the numerator for calculating all cost per action or cost per result metrics.» (https://www.facebook.com/business/help/1406571646230212).
- **Agregación**: aditiva (estimada por Meta). Es un importe monetario: se suma entre días, anuncios y campañas. Que Meta lo marque «estimated» se refiere a la latencia de proceso («If your ads are currently running, these numbers may be an approximation, since it can take up to 48 hours for ad results to be processed.», https://www.facebook.com/business/help/1406571646230212), no a deduplicación; por eso aditiva con estimada: true. Inferencia nuestra sobre el motivo del rótulo. Meta: «This metric is estimated.» <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md>
- **Depende de**: desglose: Con `pa_creator_ig_handle` se omite («Other fields, such as `spend`, cost fields, and unique fields, are not supported and are omitted from the response.»). · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Tomar el gasto de días recientes como definitivo: puede ajustarse hasta 48 h (y Meta dice que Insights no cambia tras 28 días). · Mezclar monedas de cuentas distintas sin convertir. · Compararlo con la factura: el Centro de ayuda dice que puede incluir importes aún no facturados.
- **Notas**: Centro de ayuda: «It may include amounts already invoiced as well as billable amounts that haven't been invoiced yet.» (https://www.facebook.com/business/help/1406571646230212). Los datos se reportan en la zona horaria de la cuenta: «We report ad insights data in the ad account's timezone.» (https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/best-practices.md).

### `social_spend` · Gasto con información social

> The total amount you've spent so far for your ads showed with social information. (ex: Jane Doe likes this).

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `social_spend` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta): `social_spend` — derivación: Campo base; subconjunto de `spend` según la definición.
- **Agregación**: aditiva. Importe monetario: se suma. Inferencia (Meta no escribe la regla).
- **Depende de**: desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo a `spend`: ya está contenido en él (inferencia por la definición).
- **Notas**: Uso marginal para ventas; se conserva porque la referencia lo define.

### `unique_impressions` · Impresiones únicas

> The number of Accounts Center accounts that saw your ads at least once.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `unique_impressions` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (cuentas únicas): `unique_impressions` — derivación: Campo base deduplicado; su definición es la misma que la de `reach` sin la frase «This metric is estimated.».
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta cuentas, no eventos: deduplicado por nivel. Que sea estimada sale del Centro de ayuda (todos los únicos lo son), no de la referencia. Meta: «Reach and all unique metrics are estimated metrics that may rely on sampled data. Sampling may cause differences between the sum of your breakdowns and your summary row total.» <https://www.facebook.com/business/help/1098122253564910>
- **Depende de**: desglose: Desgloses horarios no admiten campos únicos. · privacidad: Igual que reach (inferencia).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Usarlo y `reach` como métricas distintas: Meta no documenta diferencia. · Sumarlo entre días o niveles.
- **Notas**: Hueco: Meta no explica en qué difiere de `reach`.

### `full_view_impressions` · Impresiones con vista completa

> The number of Full Views on your Page's posts as a result of your ad.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `full_view_impressions` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (vistas completas (conteo)): `full_view_impressions` — derivación: Campo base de conteo.
- **Agregación**: aditiva. Conteo de eventos: se suma (inferencia).
- **Depende de**: desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Notas**: Meta no define «Full View» en la página leída.

### `full_view_reach` · Alcance con vista completa

> The number of Accounts Center accounts that performed a Full View on your Page's post as a result of your ad.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `full_view_reach` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (cuentas únicas): `full_view_reach` — derivación: Campo base deduplicado.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta cuentas (personas), no eventos: misma regla que reach. Estimada por la regla general del Centro de ayuda sobre métricas de cuentas. Meta: «Reach and all unique metrics are estimated metrics that may rely on sampled data. Sampling may cause differences between the sum of your breakdowns and your summary row total.» <https://www.facebook.com/business/help/1098122253564910>
- **Depende de**: desglose: Desgloses horarios no admiten campos únicos (inferencia: no lleva prefijo unique_). · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo entre niveles o días.

### `cpm` · Costo por mil impresiones (CPM)

> The average cost for 1,000 impressions.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `cpm` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por 1,000 impresiones): `spend ÷ impressions × 1000` — citada: «CPM measures the amount spent on an ad campaign, divided by impressions, multiplied by 1,000.» <https://www.facebook.com/business/help/753932008002620>
- **Agregación**: razon-de-sumas. Cociente de dos aditivas (spend, impressions): se recalcula con sus sumas. Inferencia desde la fórmula.
- **Depende de**: desglose: Con `pa_creator_ig_handle` se omiten los campos de costo. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar el CPM diario en vez de recalcularlo con las sumas.
- **Notas**: Definición de developers; la fórmula solo la escribe el Centro de ayuda (ejemplo literal: «if you spent $50 and got 10,000 impressions, your CPM would be $5.»).

### `cpc` · Costo por clic (todos)

> The average cost for each click (all).

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `cpc` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por clic): `spend ÷ clicks` — citada: «The metric is calculated as the total amount spent divided by clicks (all).» <https://www.facebook.com/business/help/560163334110364>
- **Agregación**: razon-de-sumas. Cociente de aditivas: recalcular con sumas.
- **Depende de**: desglose: Con `pa_creator_ig_handle` se omite. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Usar `cpc` como costo por clic en enlace: incluye todos los clics (reacciones, expandir, perfil…). Para enlace usar `cost_per_inline_link_click`. · Promediar CPC diarios.
- **Notas**: `clicks` = «Clicks (all)» (el Centro de ayuda enumera reacciones, comentarios, clics al perfil, etc.).

### `cpp` · Costo por mil cuentas alcanzadas (CPP)

> The average cost to reach 1,000 Accounts Center accounts. This metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `cpp` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por 1,000 cuentas alcanzadas): `spend ÷ reach × 1000` — citada: «The metric is calculated as the total amount spent, divided by reach, multiplied by 1,000.» <https://www.facebook.com/business/help/1461718327429941>
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Depende de `reach` (deduplicado): solo vale el CPP que Meta da en el nivel/periodo pedido; recalcularlo con la suma de alcances de filas lo subestima. Meta: «This metric is estimated.» <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md>
- **Depende de**: desglose: Se omite con `breakdowns` y fechas de más de 13 meses (cita de https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/best-practices.md). · privacidad: Igual que reach.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Recalcular CPP con sum(spend)/sum(reach) de filas. · Promediar CPP diarios.
- **Notas**: El Centro de ayuda lo titula «Cost per 1,000 Meta Accounts reached».

### `cost_per_inline_link_click` · Costo por clic en el enlace (CPC enlace)

> The average cost of each inline link click.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `cost_per_inline_link_click` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por clic en enlace): `spend ÷ inline_link_clicks` — citada: «The metric is calculated as amount spent divided by link clicks.» <https://www.facebook.com/business/help/683065845109838>
- **Agregación**: razon-de-sumas. Cociente de aditivas: recalcular con sumas.
- **Depende de**: desglose: Con `pa_creator_ig_handle` se omiten costos. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Usar el `link_click` de `actions` (ventana de atribución configurable) como denominador: `inline_link_clicks` usa ventana fija de 1 día clic.
- **Notas**: Mapeo campo ↔ columna del Administrador de anuncios: por la cita de la guía de desgloses.

### `cost_per_unique_click` · Costo por clic único (todos)

> The average cost for each unique click (all). This metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `cost_per_unique_click` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por cuenta que hizo clic): `spend ÷ unique_clicks` — citada: «The metric is calculated as amount spent divided by unique clicks (all). This metric uses sampled data.» <https://www.facebook.com/business/help/336724533157327>
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Denominador deduplicado: pedirlo a Meta en el nivel/periodo exactos. Meta: «This metric is estimated.» <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md>
- **Depende de**: desglose: Desgloses horarios no admiten campos únicos. · privacidad: Muestreado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Recalcular con la suma de `unique_clicks` de filas.

### `cost_per_unique_inline_link_click` · Costo por clic único en el enlace

> The average cost of each unique inline link click. This metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `cost_per_unique_inline_link_click` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por cuenta que hizo clic en el enlace): `spend ÷ unique_inline_link_clicks` — citada: «The metric is calculated as amount spent divided by unique clicks.» <https://www.facebook.com/business/help/1654277868148371>
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Denominador deduplicado. Meta: «This metric is estimated.» <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md>
- **Depende de**: desglose: Desgloses horarios no admiten campos únicos. · privacidad: Muestreado («This metric uses sampled data.»).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Confundirlo con `cost_per_unique_click` (clics todos): la página del Centro de ayuda tiene un título ambiguo.
- **Notas**: Ambigüedad del Centro de ayuda registrada en huecos.

### `cost_per_outbound_click` · Costo por clic saliente

> The average cost for each outbound click.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `cost_per_outbound_click` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por clic saliente): `spend ÷ outbound_clicks` — citada: «The metric is calculated as amount spent divided by outbound clicks.» <https://www.facebook.com/business/help/231556553982789>
- **Agregación**: razon-de-sumas. Cociente de aditivas.
- **Depende de**: tipo de acción: outbound_click · desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Leerlo como número: el campo es una lista (AdsActionStats).

### `cost_per_unique_outbound_click` · Costo por clic saliente único

> The average cost for each unique outbound click. This metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `cost_per_unique_outbound_click` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por cuenta con clic saliente): `spend ÷ unique_outbound_clicks` — citada: «The metric is calculated as the total amount spent divided by unique outbound clicks.» <https://www.facebook.com/business/help/1509669779057838>
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Denominador deduplicado. Meta: «This metric is estimated.» <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md>
- **Depende de**: tipo de acción: outbound_click · desglose: Desgloses horarios no admiten campos únicos. · privacidad: Muestreado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Recalcularlo desde filas.
- **Notas**: Es lista AdsActionStats.

### `cost_per_action_type` · Costo por acción (por tipo)

> The average cost of a relevant action.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `cost_per_action_type` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por acción): `spend ÷ actions` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Meta no escribe la fórmula del campo. El Centro de ayuda dice que el gasto es el numerador de todo costo por acción: «This metric is used as the numerator for calculating all cost per action or cost per result metrics.» (https://www.facebook.com/business/help/1406571646230212); y para compras: «This metric is calculated as amount spent divided by purchases, attributed to your ads.» (https://www.facebook.com/business/help/2057725494492853). Se deriva denominador = `actions` del mismo action_type y la misma ventana.
- **Agregación**: razon-de-sumas. Recalcular con sum(spend)/sum(actions[t]) en la misma ventana de atribución. Inferencia.
- **Depende de**: ventana de atribución · tipo de acción: cualquiera (lista por action_type) · desglose: Restricciones de acciones fuera de Meta con desgloses Tipo 1/Tipo 2. · privacidad: Acciones fuera de Facebook no disponibles con desgloses de edad/género salvo ventanas explícitas.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Dividir por la suma de todos los action_type: los tipos son jerárquicos. · Mezclar ventanas de atribución entre filas.
- **Notas**: Por compra ver la ficha `costo_por_compra_derivado`.

### `cost_per_unique_action_type` · Costo por acción única (por tipo)

> The average cost of each unique action. This metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `cost_per_unique_action_type` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por cuenta que hizo la acción): `spend ÷ unique_actions` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Fórmula no escrita por Meta; numerador por la cita del Centro de ayuda sobre `spend`; denominador = `unique_actions` del mismo tipo.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Denominador deduplicado por nivel: pedirlo a Meta. Meta: «This metric is estimated.» <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md>
- **Depende de**: ventana de atribución · tipo de acción: cualquiera · desglose: Desgloses horarios no admiten campos únicos. · privacidad: Muestreado.
- **Vigencia**: vigente (v27.0) — «We are removing some metrics labeled as unique, across our ads reporting surfaces, beginning on Oct. 30, 2024.» <https://www.facebook.com/business/help/1695754927158071>
- **Trampas**: Asumir que existe para compras o vistas de página de destino: Meta retiró esos «costos por único» de sus superficies de reporte el 2024-10-30.
- **Notas**: Retiro parcial: «We are removing some metrics labeled as unique, across our ads reporting surfaces, beginning on Oct. 30, 2024.» (https://www.facebook.com/business/help/1695754927158071); la lista «Unique cost metrics» incluye «Cost per unique purchase» y «Cost per unique landing page view». Meta no dice si el retiro alcanza a la API.

### `cost_per_conversion` · Costo por conversión

> Cost per conversion

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-cli/insights.md> (consultado 2026-12-04). Campo de Meta: `cost_per_conversion` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por conversión): `spend ÷ conversions` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. La referencia solo da el nombre del campo («cost_per_conversion»); la definición sale de la guía del Ads CLI. Derivado por analogía con la cita del Centro de ayuda sobre el numerador (`spend`).
- **Agregación**: razon-de-sumas. Recalcular con sumas del mismo tipo y ventana. Inferencia.
- **Depende de**: ventana de atribución · tipo de acción: lista por action_type · desglose: Igual que `actions`. · privacidad: Igual que `actions`.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Suponer que `conversions` = `actions` de conversión: Meta no documenta la diferencia.
- **Notas**: La referencia de Insights describe este campo solo con su nombre.

### `cost_per_thruplay` · Costo por ThruPlay

> The average cost for each ThruPlay. This metric is in development.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `cost_per_thruplay` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por ThruPlay): `spend ÷ thruplays` — citada: «The metric is calculated as amount spent divided by 15-second ThruPlays.» <https://www.facebook.com/business/help/1796060333844808>
- **Agregación**: razon-de-sumas (en desarrollo según Meta: no comparar contra el pasado). Cociente de aditivas (recalcular con sumas). En desarrollo: el Centro de ayuda pide no usar métricas en desarrollo para comparaciones históricas. Meta: «This metric is in development.» <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md>
- **Depende de**: tipo de acción: video_view (inferencia) · desglose: Campos `video_*` no se piden con desgloses horarios; `video_thruplay_watched_actions` no admite `dma`. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Comparar el costo por ThruPlay entre periodos largos: métrica en desarrollo.
- **Notas**: Otra cita del Centro de ayuda: «Cost per ThruPlay: The average cost for each ThruPlay. This metric is calculated as the total amount spent, divided by the number of ThruPlays.» (https://www.facebook.com/business/help/1792720544284355).

### `cost_per_result` · Costo por resultado

> The average cost per result from your ads.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `cost_per_result` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por resultado): `spend ÷ results` — citada: «The metric is calculated as amount spent divided by results.» <https://www.facebook.com/business/help/762109693832964>
- **Agregación**: razon-de-sumas (estimada por Meta). Cociente de aditivas solo si el resultado es del mismo tipo en todas las filas; entre campañas con objetivos distintos no tiene sentido sumar resultados. Meta: «In some cases where results cannot be measured directly due to partial or missing data, statistical modeling may be used to account for some results.» <https://www.facebook.com/business/help/762109693832964>
- **Depende de**: ventana de atribución · tipo de acción: el del objetivo · desglose: Igual que results. · privacidad: En iOS 14+ se calcula con resultados de SKAdNetwork.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar resultados de campañas con objetivos distintos (compras + clics) para un costo por resultado global. · Promediar costos por resultado.
- **Notas**: Centro de ayuda: «For ads delivered to devices using iOS 14+, this metric is calculated as amount spent during the selected time period divided by the number of results reported by Apple’s SKAdNetwork API during the same time period.» (https://www.facebook.com/business/help/762109693832964).

### `cost_per_objective_result` · Costo por resultado del objetivo

> The average cost per objective result from your ads. Objective results are what you're trying to get the most of in your ad campaign, based on the objective you selected.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `cost_per_objective_result` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por resultado del objetivo): `spend ÷ objective_results` — derivación: Meta no escribe la fórmula; derivada de la definición («average cost per objective result») y de la cita del Centro de ayuda sobre el numerador (`spend`).
- **Agregación**: razon-de-sumas. Recalcular con sumas del mismo tipo de resultado. Inferencia.
- **Depende de**: ventana de atribución · tipo de acción: según objetivo · desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Confundir `objective_results` con `results`: Meta no documenta en qué difieren.

### `cost_per_action_result` · Costo por acción del objetivo

> The average you paid for each action associated with your objective.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `cost_per_action_result` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por acción): `spend ÷ actions_results` — derivación: Derivada de la definición; Meta no escribe la fórmula.
- **Agregación**: razon-de-sumas. Inferencia.
- **Depende de**: ventana de atribución · tipo de acción: según objetivo · desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Tratar este campo como sinónimo de `cost_per_result`: Meta no lo afirma.
- **Notas**: Tipo AdsActionStats (no lista).

### `cost_per_total_action` · Costo por acción total

> The average cost of a relevant action.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `cost_per_total_action` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por acción): `spend ÷ total_actions` — derivación: Derivada del nombre del campo y de la cita del Centro de ayuda sobre el numerador; Meta da la misma descripción que a `cost_per_action_type`.
- **Agregación**: razon-de-sumas. Inferencia.
- **Depende de**: ventana de atribución · desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Usarlo como costo de conversión: mezcla todas las acciones de primer nivel.

### `cost_per_inline_post_engagement` · Costo por interacción con la publicación

> The average cost of each inline post engagement.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `cost_per_inline_post_engagement` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por interacción): `spend ÷ inline_post_engagement` — derivación: Derivada de la definición; Meta no escribe la fórmula.
- **Agregación**: razon-de-sumas. Inferencia.
- **Depende de**: desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)

### `cost_per_dwell` · Costo por mil permanencias (dwells)

> The average cost per 1,000 Dwells

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `cost_per_dwell` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por 1,000 dwells): `spend ÷ thumb_stops × 1000` — derivación: Derivada: la definición dice «per 1,000 Dwells» y `thumb_stops` se define como «The number of times someone dwells on your display ad.»; que `thumb_stops` sea el conteo de dwells es inferencia.
- **Agregación**: razon-de-sumas. Inferencia.
- **Depende de**: desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Notas**: El Centro de ayuda marca «3-second dwells», «5-second dwells» y «7-second dwells» como en desarrollo (https://www.facebook.com/business/help/181058782494426).

### `clicks` · Clics (todos)

> The number of clicks on your ads.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `clicks` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (clics (conteo)): `clicks` — derivación: Campo base. Centro de ayuda: «The number of clicks, taps or swipes on your ads.» (https://www.facebook.com/business/help/787506997938504).
- **Agregación**: aditiva. Conteo no muestreado: se suma. Meta: «Other metrics, such as Impressions or Clicks, don't use sampling and are based on all of the data available, and not just a sample.» <https://www.facebook.com/business/help/1691983057707189>
- **Depende de**: desglose: Admite desgloses de activos de Dynamic Creative. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Tomarlo como tráfico al sitio: incluye reacciones, comentarios, clics al perfil y expandir medios.
- **Notas**: El Centro de ayuda enumera lo que incluye «Clicks (all)» (https://www.facebook.com/business/help/787506997938504).

### `unique_clicks` · Clics únicos (todos)

> The number of Meta Accounts that performed a click (all).

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1659445627614625> (consultado 2026-12-04). Campo de Meta: `unique_clicks` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (cuentas únicas que hicieron clic): `unique_clicks` — derivación: Campo base deduplicado: «The metric counts Meta Accounts, not actions. This metric uses sampled data.» (https://www.facebook.com/business/help/1659445627614625).
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta cuentas, no acciones; Meta lo deduplica por nivel («Allows for deduped metrics across child objects, such as `unique_clicks`, sorting of metrics, and async reporting.», https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md). Meta: «This metric is estimated.» <https://www.facebook.com/business/help/1659445627614625>
- **Depende de**: desglose: Desgloses horarios no admiten `unique_*`. · privacidad: Muestreado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar clics únicos entre días o anuncios.
- **Notas**: Campo presente en la referencia v27.0 de AdReportRunInsights (https://developers.facebook.com/docs/marketing-api/reference/ad-report-run/insights/) solo con su nombre como descripción; ausente de la referencia de campos de /insights (adgroup, ad-account, ad-campaign-group, ad-campaign) v27.0. La referencia de /insights lo menciona solo en su introducción. Por eso la definición viene del Centro de ayuda.

### `inline_link_clicks` · Clics en el enlace

> The number of clicks on links to select destinations or experiences, on or off Facebook-owned properties. Inline link clicks use a fixed 1-day-click attribution window.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `inline_link_clicks` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (clics en enlace (conteo)): `inline_link_clicks` — derivación: Campo base. Es la columna «Link clicks»: «use `inline_link_clicks` for link clicks» (https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md).
- **Agregación**: aditiva. Conteo de eventos: se suma (inferencia; Meta dice que los clics no se muestrean, https://www.facebook.com/business/help/1691983057707189).
- **Depende de**: desglose: Admitido con `pa_creator_ig_handle`. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Compararlo con `actions[link_click]`: este campo usa ventana fija de 1 día clic. · Asumir que todo clic en enlace llega al sitio: ver `landing_page_view` y `outbound_clicks`.
- **Notas**: Centro de ayuda («Link clicks», https://www.facebook.com/business/help/659185130844708): «The number of clicks on links within the ad that led to advertiser-specified destinations, on or off Meta technologies.»

### `unique_inline_link_clicks` · Clics únicos en el enlace

> The number of Meta Accounts that performed a link click.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/491429337684346> (consultado 2026-12-04). Campo de Meta: `unique_inline_link_clicks` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (cuentas únicas): `unique_inline_link_clicks` — derivación: Campo base deduplicado: «The metric counts Meta Accounts, not actions. This metric uses sampled data.»
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Deduplicado por nivel. Meta: «This metric is estimated.» <https://www.facebook.com/business/help/491429337684346>
- **Depende de**: desglose: Desgloses horarios no admiten `unique_*`. · privacidad: Muestreado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo entre filas.
- **Notas**: Campo presente en la referencia v27.0 de AdReportRunInsights (https://developers.facebook.com/docs/marketing-api/reference/ad-report-run/insights/) solo con su nombre como descripción; ausente de la referencia de campos de /insights (adgroup, ad-account, ad-campaign-group, ad-campaign) v27.0. Asociar este campo a la página «Unique link clicks» del Centro de ayuda es inferencia por nombre. Meta lo nombra como métrica que sigue disponible: «You can continue to use metrics like reach and unique link clicks» (https://www.facebook.com/business/help/1695754927158071).

### `outbound_clicks` · Clics salientes

> The number of clicks on links that take Accounts Center accounts off Facebook-owned properties.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `outbound_clicks` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (clics (conteo)): `outbound_clicks` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Lista AdsActionStats con action_type `outbound_click`.
- **Agregación**: aditiva. Conteo de eventos: se suma (inferencia).
- **Depende de**: tipo de acción: outbound_click · desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con `inline_link_clicks`: un mismo clic puede contarse en ambos.
- **Notas**: Centro de ayuda: «There are often scenarios when a click is reported as both a link click and outbound click.» (https://www.facebook.com/business/help/102928543574299).

### `unique_outbound_clicks` · Clics salientes únicos

> The number of Meta Accounts that performed an outbound click.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/272487833189895> (consultado 2026-12-04). Campo de Meta: `unique_outbound_clicks` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (cuentas únicas): `unique_outbound_clicks__outbound_click` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. «The metric counts Meta Accounts, not actions. This metric uses sampled data.»
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Deduplicado. Meta: «This metric is estimated.» <https://www.facebook.com/business/help/272487833189895>
- **Depende de**: tipo de acción: outbound_click · desglose: Desgloses horarios no admiten `unique_*`. · privacidad: Muestreado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo entre filas.
- **Notas**: Campo presente en la referencia v27.0 de AdReportRunInsights (https://developers.facebook.com/docs/marketing-api/reference/ad-report-run/insights/) solo con su nombre como descripción; ausente de la referencia de campos de /insights (adgroup, ad-account, ad-campaign-group, ad-campaign) v27.0.

### `ctr` · CTR (todos)

> The percentage of times Accounts Center accounts saw your ad and performed a click (all).

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `ctr` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (porcentaje): `clicks ÷ impressions × 100` — citada: «The metric is calculated as clicks (all) divided by impressions.» <https://www.facebook.com/business/help/928745330472862>
- **Agregación**: razon-de-sumas. Cociente de aditivas: recalcular con sumas.
- **Depende de**: desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar CTR diarios. · Usarlo como CTR de enlace (incluye todos los clics).
- **Notas**: Definición de developers; fórmula del Centro de ayuda.

### `unique_ctr` · CTR único (todos)

> The percentage of Meta Accounts that saw your ad and performed a unique click (all).

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/606374679466768> (consultado 2026-12-04). Campo de Meta: `unique_ctr` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (porcentaje de cuentas alcanzadas): `unique_clicks ÷ reach × 100` — citada: «The metric is calculated as unique clicks (all) divided by reach.» <https://www.facebook.com/business/help/606374679466768>
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Numerador y denominador deduplicados: pedirlo a Meta en el nivel exacto. Meta: «This metric is estimated.» <https://www.facebook.com/business/help/606374679466768>
- **Depende de**: desglose: Desgloses horarios no admiten `unique_*`. · privacidad: Muestreado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Recalcularlo con sumas de filas.
- **Notas**: Campo presente en la referencia v27.0 de AdReportRunInsights (https://developers.facebook.com/docs/marketing-api/reference/ad-report-run/insights/) solo con su nombre como descripción; ausente de la referencia de campos de /insights (adgroup, ad-account, ad-campaign-group, ad-campaign) v27.0.

### `inline_link_click_ctr` · CTR del enlace

> The percentage of time Accounts Center accounts saw your ads and performed an inline link click.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `inline_link_click_ctr` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (porcentaje): `inline_link_clicks ÷ impressions × 100` — citada: «The metric is calculated as link clicks divided by impressions.» <https://www.facebook.com/business/help/877711998984611>
- **Agregación**: razon-de-sumas. Cociente de aditivas.
- **Depende de**: desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar CTR diarios.

### `unique_link_clicks_ctr` · CTR único del enlace

> The percentage of Meta Accounts that saw your ad and performed a link click.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1641651316083156> (consultado 2026-12-04). Campo de Meta: `unique_link_clicks_ctr` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (porcentaje de cuentas alcanzadas): `unique_inline_link_clicks ÷ reach × 100` — citada: «The metric is calculated as unique link clicks divided by reach. It counts Meta Accounts, not actions.» <https://www.facebook.com/business/help/1641651316083156>
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Deduplicado. Meta: «This metric is estimated.» <https://www.facebook.com/business/help/1641651316083156>
- **Depende de**: desglose: Desgloses horarios no admiten `unique_*`. · privacidad: Muestreado («This metric uses sampled data.»).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Recalcularlo con sumas de filas. · Confundirlo con `unique_inline_link_click_ctr` (otro campo existente sin definición).
- **Notas**: Campo presente en la referencia v27.0 de AdReportRunInsights (https://developers.facebook.com/docs/marketing-api/reference/ad-report-run/insights/) solo con su nombre como descripción; ausente de la referencia de campos de /insights (adgroup, ad-account, ad-campaign-group, ad-campaign) v27.0. Que este campo (y no `unique_inline_link_click_ctr`) sea la columna «Unique CTR (link click-through rate)» es inferencia por nombre.

### `outbound_clicks_ctr` · CTR saliente

> The percentage of times Accounts Center accounts saw your ad and performed an outbound click.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `outbound_clicks_ctr` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (porcentaje): `outbound_clicks ÷ impressions × 100` — citada: «The metric is calculated as outbound clicks divided by impressions.» <https://www.facebook.com/business/help/229718404167277>
- **Agregación**: razon-de-sumas. Cociente de aditivas.
- **Depende de**: tipo de acción: outbound_click · desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Leerlo como número: es lista AdsActionStats.

### `unique_outbound_clicks_ctr` · CTR saliente único

> The percentage of Meta Accounts that saw your ad and performed an outbound click.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1458994390807018> (consultado 2026-12-04). Campo de Meta: `unique_outbound_clicks_ctr` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (porcentaje de cuentas alcanzadas): `unique_outbound_clicks ÷ reach × 100` — citada: «The metric is calculated as unique outbound clicks divided by reach. This metric uses sampled data.» <https://www.facebook.com/business/help/1458994390807018>
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Deduplicado. Meta: «This metric is estimated.» <https://www.facebook.com/business/help/1458994390807018>
- **Depende de**: tipo de acción: outbound_click · desglose: Desgloses horarios no admiten `unique_*`. · privacidad: Muestreado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Recalcularlo con sumas de filas.
- **Notas**: Campo presente en la referencia v27.0 de AdReportRunInsights (https://developers.facebook.com/docs/marketing-api/reference/ad-report-run/insights/) solo con su nombre como descripción; ausente de la referencia de campos de /insights (adgroup, ad-account, ad-campaign-group, ad-campaign) v27.0.

### `website_ctr` · CTR al sitio web

> The percentage of times Accounts Center accounts saw your ad and performed a link click.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `website_ctr` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (porcentaje): `website_ctr` — derivación: Meta no da fórmula ni dice qué action_type trae la lista; su definición coincide casi con la de `inline_link_click_ctr`. No se inventa fórmula (ver huecos).
- **Agregación**: razon-sin-componentes. Una razón o un promedio que Meta da ya calculado sin publicar sus componentes: no se suma ni se promedia entre filas, y sin componentes no se recalcula: se pide a Meta en el nivel. (Revisión ciega 2026-12-04.)
- **Depende de**: tipo de acción: no documentado · desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Usarlo como sinónimo de `inline_link_click_ctr` sin comprobar.
- **Notas**: Lista AdsActionStats.

### `call_to_action_clicks` · Clics en el botón de llamada a la acción

> The number of times Accounts Center accounts clicked the call-to-action button on your ad.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `call_to_action_clicks` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (clics (conteo)): `call_to_action_clicks` — derivación: Campo base de conteo.
- **Agregación**: aditiva. Conteo de eventos: se suma (inferencia).
- **Depende de**: desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)

### `website_clicks` · Clics al sitio web

> The number of clicks on links to your website in your ads.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `website_clicks` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (clics (conteo)): `website_clicks` — derivación: Campo base de conteo.
- **Agregación**: aditiva. Conteo de eventos: se suma (inferencia).
- **Depende de**: desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)

### `app_store_clicks` · Clics a la tienda de aplicaciones

> The number of clicks on links to an app store in your ads.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `app_store_clicks` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (clics (conteo)): `app_store_clicks` — derivación: Campo base de conteo.
- **Agregación**: aditiva. Conteo de eventos: se suma (inferencia).
- **Depende de**: desglose: No se pide con desgloses («Do not request the following fields when specifying a breakdown:», https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md). · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Notas**: No se pide con desgloses («Do not request the following fields when specifying a breakdown:», https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md).

### `deeplink_clicks` · Clics en enlaces profundos

> The number of clicks on links to specific parts of an app.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `deeplink_clicks` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (clics (conteo)): `deeplink_clicks` — derivación: Campo base de conteo.
- **Agregación**: aditiva. Conteo de eventos: se suma (inferencia).
- **Depende de**: desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)

### `inline_post_engagement` · Interacciones con la publicación

> The total number of actions that Accounts Center accounts take involving your ads. Inline post engagements use a fixed 1-day-click attribution window.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `inline_post_engagement` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo)): `inline_post_engagement` — derivación: Campo base.
- **Agregación**: aditiva. Conteo de eventos.
- **Depende de**: desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Compararlo con `actions[post_engagement]` sin notar la ventana fija de 1 día clic.

### `video_play_actions` · Reproducciones de video

> The number of times your video starts to play. This is counted for each impression of a video, and excludes replays. This metric is in development.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `video_play_actions` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (reproducciones (conteo)): `video_play_actions__video_view` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. action_type `video_view` por el ejemplo de la guía de desgloses (inferencia para este campo).
- **Agregación**: aditiva (en desarrollo según Meta: no comparar contra el pasado). Conteo de eventos: se suma; en desarrollo, así que no sirve para comparaciones históricas. Meta: «This metric is in development.» <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md>
- **Depende de**: tipo de acción: video_view (inferencia) · desglose: `video_*` no se pide con desgloses horarios. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Comparar reproducciones entre periodos largos (métrica en desarrollo).

### `video_p25_watched_actions` · Reproducciones de video al 25%

> The number of times your video was played at 25% of its length, including plays that skipped to this point.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `video_p25_watched_actions` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (reproducciones (conteo)): `video_p25_watched_actions__video_view` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. La guía de desgloses muestra `"action_type": "video_view"` en estas listas.
- **Agregación**: aditiva. Conteo de eventos: se suma (inferencia). Meta: en anuncios carrusel «they sum the total values for the videos in your ad» (https://www.facebook.com/business/help/1792720544284355).
- **Depende de**: tipo de acción: video_view · desglose: Sin `region`; sin desgloses horarios; admitido con `pa_creator_ig_handle`. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Tasa de retención = pXX / video_play_actions es derivación propia; Meta no la publica. · Incluye reproducciones que saltaron a ese punto.
- **Notas**: Cita de región: «`video_p25_watched_actions`, `video_p50_watched_actions`, `video_p75_watched_actions`, `video_p95_watched_actions`, and `video_p100_watched_actions` do not support `region` breakdown.» (https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md).

### `video_p50_watched_actions` · Reproducciones de video al 50%

> The number of times your video was played at 50% of its length, including plays that skipped to this point.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `video_p50_watched_actions` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (reproducciones (conteo)): `video_p50_watched_actions__video_view` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. La guía de desgloses muestra `"action_type": "video_view"` en estas listas.
- **Agregación**: aditiva. Conteo de eventos: se suma (inferencia). Meta: en anuncios carrusel «they sum the total values for the videos in your ad» (https://www.facebook.com/business/help/1792720544284355).
- **Depende de**: tipo de acción: video_view · desglose: Sin `region`; sin desgloses horarios; admitido con `pa_creator_ig_handle`. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Tasa de retención = pXX / video_play_actions es derivación propia; Meta no la publica. · Incluye reproducciones que saltaron a ese punto.
- **Notas**: Cita de región: «`video_p25_watched_actions`, `video_p50_watched_actions`, `video_p75_watched_actions`, `video_p95_watched_actions`, and `video_p100_watched_actions` do not support `region` breakdown.» (https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md).

### `video_p75_watched_actions` · Reproducciones de video al 75%

> The number of times your video was played at 75% of its length, including plays that skipped to this point.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `video_p75_watched_actions` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (reproducciones (conteo)): `video_p75_watched_actions__video_view` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. La guía de desgloses muestra `"action_type": "video_view"` en estas listas.
- **Agregación**: aditiva. Conteo de eventos: se suma (inferencia). Meta: en anuncios carrusel «they sum the total values for the videos in your ad» (https://www.facebook.com/business/help/1792720544284355).
- **Depende de**: tipo de acción: video_view · desglose: Sin `region`; sin desgloses horarios; admitido con `pa_creator_ig_handle`. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Tasa de retención = pXX / video_play_actions es derivación propia; Meta no la publica. · Incluye reproducciones que saltaron a ese punto.
- **Notas**: Cita de región: «`video_p25_watched_actions`, `video_p50_watched_actions`, `video_p75_watched_actions`, `video_p95_watched_actions`, and `video_p100_watched_actions` do not support `region` breakdown.» (https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md).

### `video_p95_watched_actions` · Reproducciones de video al 95%

> The number of times your video was played at 95% of its length, including plays that skipped to this point.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `video_p95_watched_actions` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (reproducciones (conteo)): `video_p95_watched_actions__video_view` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. La guía de desgloses muestra `"action_type": "video_view"` en estas listas.
- **Agregación**: aditiva. Conteo de eventos: se suma (inferencia). Meta: en anuncios carrusel «they sum the total values for the videos in your ad» (https://www.facebook.com/business/help/1792720544284355).
- **Depende de**: tipo de acción: video_view · desglose: Sin `region`; sin desgloses horarios; admitido con `pa_creator_ig_handle`. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Tasa de retención = pXX / video_play_actions es derivación propia; Meta no la publica. · Incluye reproducciones que saltaron a ese punto.
- **Notas**: Cita de región: «`video_p25_watched_actions`, `video_p50_watched_actions`, `video_p75_watched_actions`, `video_p95_watched_actions`, and `video_p100_watched_actions` do not support `region` breakdown.» (https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md).

### `video_p100_watched_actions` · Reproducciones de video al 100%

> The number of times your video was played at 100% of its length, including plays that skipped to this point.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `video_p100_watched_actions` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (reproducciones (conteo)): `video_p100_watched_actions__video_view` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. La guía de desgloses muestra `"action_type": "video_view"` en estas listas.
- **Agregación**: aditiva. Conteo de eventos: se suma (inferencia). Meta: en anuncios carrusel «they sum the total values for the videos in your ad» (https://www.facebook.com/business/help/1792720544284355).
- **Depende de**: tipo de acción: video_view · desglose: Sin `region`; sin desgloses horarios; admitido con `pa_creator_ig_handle`. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Tasa de retención = pXX / video_play_actions es derivación propia; Meta no la publica. · Incluye reproducciones que saltaron a ese punto.
- **Notas**: Cita de región: «`video_p25_watched_actions`, `video_p50_watched_actions`, `video_p75_watched_actions`, `video_p95_watched_actions`, and `video_p100_watched_actions` do not support `region` breakdown.» (https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md). El Centro de ayuda lista «Video plays at 100%» entre las métricas en desarrollo (https://www.facebook.com/business/help/181058782494426); la referencia no lo marca.

### `video_thruplay_watched_actions` · ThruPlays

> The number of times your video was played to completion, or for at least 15 seconds.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/471190536725647> (consultado 2026-12-04). Campo de Meta: `video_thruplay_watched_actions` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (reproducciones (conteo)): `thruplays` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Regla de conteo del Centro de ayuda: «Each 15-second ThruPlay counts when your video was played for at least its set duration or, for videos shorter than that duration, after at least 97% of the video was played.»
- **Agregación**: aditiva. Conteo de eventos; excluye repeticiones («Time spent replaying the video for a single impression isn't included.»). Inferencia: se suma.
- **Depende de**: tipo de acción: video_view (inferencia) · desglose: No admite `dma` («The `dma` breakdown is not available for the `estimated_ad_recall_rate` metric or `video_thruplay_watched_actions` metric.»); sin desgloses horarios. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Asumir 15 s fijos: el Centro de ayuda habla de «set duration» (también existe ThruPlay de 6 s).
- **Notas**: Campo presente en la referencia v27.0 de AdReportRunInsights (https://developers.facebook.com/docs/marketing-api/reference/ad-report-run/insights/) solo con su nombre como descripción; ausente de la referencia de campos de /insights (adgroup, ad-account, ad-campaign-group, ad-campaign) v27.0. Lo cita la guía de desgloses.

### `video_avg_time_watched_actions` · Tiempo medio de reproducción

> The average time a video was played, including any time spent replaying the video for a single impression.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `video_avg_time_watched_actions` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (segundos (promedio)): `video_avg_time_watched_actions` — derivación: Meta no publica numerador ni denominador (existe `video_time_watched_actions`, descrito solo con su nombre). No se inventa fórmula.
- **Agregación**: razon-sin-componentes. Una razón o un promedio que Meta da ya calculado sin publicar sus componentes: no se suma ni se promedia entre filas, y sin componentes no se recalcula: se pide a Meta en el nivel. (Revisión ciega 2026-12-04.)
- **Depende de**: tipo de acción: video_view (inferencia) · desglose: «`video_avg_time_watched_actions` field cannot be requested with the region breakdown.»; sin desgloses horarios. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar promedios diarios. · Compararlo históricamente: el Centro de ayuda lo lista como «Video average play time» en desarrollo.
- **Notas**: En desarrollo según el Centro de ayuda (https://www.facebook.com/business/help/181058782494426), no según la referencia.

### `video_30_sec_watched_actions` · Reproducciones de 30 segundos

> The number of times your video played for at least 30 seconds, or for nearly its total length if it's shorter than 30 seconds. For each impression of a video, we'll count video views separately and exclude any time spent replaying the video.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `video_30_sec_watched_actions` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (reproducciones (conteo)): `video_30_sec_watched_actions__video_view` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t.
- **Agregación**: aditiva. Conteo de eventos (inferencia).
- **Depende de**: tipo de acción: video_view (inferencia) · desglose: Sin desgloses horarios. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)

### `video_complete_watched_actions` · Vistas de 30 s o completas

> This shows the number of total views of at least 30 seconds or to the end of your video, whichever occurs first.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `video_complete_watched_actions` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (reproducciones (conteo)): `video_complete_watched_actions__video_view` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t.
- **Agregación**: aditiva. Conteo de eventos (inferencia).
- **Depende de**: tipo de acción: video_view (inferencia) · desglose: Sin desgloses horarios. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Tratarlo como distinto de `video_30_sec_watched_actions`: Meta no explica la diferencia.

### `actions` · Acciones (por tipo)

> The total number of actions Accounts Center accounts took that are attributed to your ads. Actions may include engagement, clicks or conversions.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `actions` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por action_type y ventana): `actions` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Campo base: lista AdsActionStats, una entrada por action_type (desglose implícito `action_type`).
- **Agregación**: aditiva. Aditiva solo dentro de un mismo action_type y una misma ventana de atribución: Meta no devuelve métricas al agregar entre configuraciones de atribución distintas (https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md). No sumar tipos distintos: son jerárquicos. Meta: «Metrics will not be available under the following scenarios: … When there is an attempted aggregation across multiple attribution settings» <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md>
- **Depende de**: ventana de atribución · tipo de acción: cualquiera (ver fichas actions_*) · desglose: Desgloses Tipo 1 (region, dma, horarios): no devuelve acciones fuera de Meta; Tipo 2 (action_device, product_id…): web sin valor de desglose, móvil no se devuelve. · privacidad: Acciones fuera de Facebook no disponibles con desgloses de edad/género salvo ventanas explícitas: «When requested with impacted breakdowns like age, gender, etc. (this restriction only applies for off-Facebook & action types).» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar todos los action_type para un «total de acciones»: «This result may not equal `total_actions` since fields returned in `actions` are hierarchical and include detailed actions not counted.» · Sumar acciones de anuncios con configuraciones de atribución distintas. · Comparar con el Administrador de anuncios sin la misma ventana y el mismo momento de reporte.
- **Notas**: Ventanas: el parámetro `action_attribution_windows` («The `default` option means `["7d_click","1d_view"]`.», lectura GET de https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md) devuelve una clave por ventana en cada elemento AdsActionStats; `value` = «Metric value of default attribution window» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/). `action_report_time` («Determines the report time of action stats.»): con `impression` la conversión cae el día de la impresión y con `conversion` el día de la conversión. `use_unified_attribution_setting` («When this parameter is set to `true`, your ads results will be shown using unified attribution settings defined at ad set level and parameter `use_account_attribution_setting` will be ignored.»). Pero desde 2025-06-10 Meta dice que ignora ambos parámetros y reporta como el Administrador de anuncios: «Actions will be reported using `action_report_time=mixed`: on-Meta actions (e.g., Link Clicks) will use impression-based reporting time; whereas off-Meta actions (e.g., Web Purchases) will leverage conversion-based reporting time.» y «After this change, standalone `inline` attribution window data will no longer be returned.» (https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/best-practices.md). El campo `attribution_setting` dice qué ventana se usó en cada fila: no mezclar filas con valores distintos. Para ventanas >1 día: «Only conversion type metrics are eligible for setting values for attribution windows past 1 day.» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/). Acciones de mensajería (p. ej. `onsite_conversion.messaging_conversation_started_7d`) las cubre el extractor de mensajería.

### `action_values` · Valor de conversión (por tipo)

> The total value of all conversions attributed to your ads.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `action_values` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por action_type y ventana): `action_values` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Campo base (lista AdsActionStats).
- **Agregación**: aditiva (estimada por Meta). Valor monetario: se suma dentro del mismo action_type y ventana. Puede incluir modelado (cita del Centro de ayuda sobre «Purchases conversion value», https://www.facebook.com/business/help/1736088569845993). Meta: «In some cases where purchase events and the values assigned to them cannot be counted directly due to partial or missing data, statistical modeling may be used to account for some purchase events and values.» <https://www.facebook.com/business/help/1736088569845993>
- **Depende de**: ventana de atribución · tipo de acción: cualquiera; para ventas omni_purchase / offsite_conversion.fb_pixel_purchase · desglose: Igual que `actions`. · privacidad: Igual que `actions`.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar valores de tipos jerárquicos (omni_purchase incluye compras web, app y en Meta: inferencia por su rótulo «Purchases» en la sección «Grouped Action Types»). · Mezclar ventanas.
- **Notas**: Ventanas: el parámetro `action_attribution_windows` («The `default` option means `["7d_click","1d_view"]`.», lectura GET de https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md) devuelve una clave por ventana en cada elemento AdsActionStats; `value` = «Metric value of default attribution window» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/). `action_report_time` («Determines the report time of action stats.»): con `impression` la conversión cae el día de la impresión y con `conversion` el día de la conversión. `use_unified_attribution_setting` («When this parameter is set to `true`, your ads results will be shown using unified attribution settings defined at ad set level and parameter `use_account_attribution_setting` will be ignored.»). Pero desde 2025-06-10 Meta dice que ignora ambos parámetros y reporta como el Administrador de anuncios: «Actions will be reported using `action_report_time=mixed`: on-Meta actions (e.g., Link Clicks) will use impression-based reporting time; whereas off-Meta actions (e.g., Web Purchases) will leverage conversion-based reporting time.» y «After this change, standalone `inline` attribution window data will no longer be returned.» (https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/best-practices.md). El campo `attribution_setting` dice qué ventana se usó en cada fila: no mezclar filas con valores distintos.

### `unique_actions` · Acciones únicas (por tipo)

> Unique metrics refer to the number of unique Meta Accounts, rather than the number of actions taken.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1098122253564910> (consultado 2026-12-04). Campo de Meta: `unique_actions` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (cuentas únicas por action_type): `unique_actions` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Campo base deduplicado.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Unique metrics are de-duplicated metrics so you might see different numbers based on the level at which you're viewing data. (https://www.facebook.com/business/help/1098122253564910) Meta: «Reach and all unique metrics are estimated metrics that may rely on sampled data. Sampling may cause differences between the sum of your breakdowns and your summary row total.» <https://www.facebook.com/business/help/1098122253564910>
- **Depende de**: ventana de atribución · tipo de acción: cualquiera · desglose: Desgloses horarios no admiten `unique_*`; omitido con `pa_creator_ig_handle`. · privacidad: Muestreado.
- **Vigencia**: vigente (v27.0) — «We are removing some metrics labeled as unique, across our ads reporting surfaces, beginning on Oct. 30, 2024.» <https://www.facebook.com/business/help/1695754927158071>
- **Trampas**: Sumar acciones únicas entre días o anuncios. · Esperar `unique_actions[purchase]` o de vista de página de destino: Meta retiró «Unique purchases» y «Unique landing page views» de sus superficies de reporte el 2024-10-30.
- **Notas**: Campo presente en la referencia v27.0 de AdReportRunInsights (https://developers.facebook.com/docs/marketing-api/reference/ad-report-run/insights/) solo con su nombre como descripción; ausente de la referencia de campos de /insights (adgroup, ad-account, ad-campaign-group, ad-campaign) v27.0 (la referencia de /insights solo lista `total_unique_actions`). La guía de desgloses lo nombra («Other fields, such as `spend` and `unique_actions`, are omitted from the response instead of returning an error.»). Definición genérica de métricas únicas del Centro de ayuda; no hay página propia.

### `total_actions` · Acciones totales

> The total number of actions Accounts Center accounts took that are attributed to your ads. Actions may include engagement, clicks or conversions.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `total_actions` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo)): `total_actions` — citada: «The `total_actions` field represents a sum of top-level actions for an object, such as `page_engagement`, `mobile_app_install`, and `app_custom_event`.» <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md>
- **Agregación**: aditiva. Suma de acciones de primer nivel: se suma entre filas con la misma configuración de atribución (inferencia).
- **Depende de**: ventana de atribución · tipo de acción: acciones de primer nivel · desglose: Igual que `actions`. · privacidad: Igual que `actions`.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Compararlo con la suma de la lista `actions`: «This result may not equal `total_actions` since fields returned in `actions` are hierarchical and include detailed actions not counted.»

### `total_unique_actions` · Cuentas con alguna acción

> The number of Accounts Center accounts that took an action that was attributed to your ads. This metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `total_unique_actions` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (cuentas únicas): `total_unique_actions` — derivación: Campo base deduplicado.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta cuentas: deduplicado por nivel. Meta: «This metric is estimated.» <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md>
- **Depende de**: ventana de atribución · desglose: Desgloses horarios no admiten campos únicos (inferencia: el nombre no empieza por unique_). · privacidad: Muestreado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo entre filas.

### `conversions` · Conversiones

> Number of conversions

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-cli/insights.md> (consultado 2026-12-04). Campo de Meta: `conversions` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (conversiones (conteo) por tipo y ventana): `conversions` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. La referencia de Insights describe el campo solo como «conversions»; la definición sale de la guía del Ads CLI.
- **Agregación**: aditiva. Conteo por tipo y ventana: se suma dentro del mismo tipo y ventana (inferencia por analogía con `actions`).
- **Depende de**: ventana de atribución · tipo de acción: no documentado · desglose: No documentado; se asume igual que `actions`. · privacidad: No documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Suponer que coincide con `actions` de conversión.
- **Notas**: Hueco: Meta no explica qué tipos trae ni en qué difiere de `actions`.

### `conversion_values` · Valores de conversión

> conversion_values

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `conversion_values` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por tipo y ventana): `conversion_values` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Campo base; la referencia solo da su nombre.
- **Agregación**: aditiva. Valor monetario: se suma dentro del mismo tipo y ventana (inferencia).
- **Depende de**: ventana de atribución · tipo de acción: no documentado · desglose: No documentado. · privacidad: No documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Usarlo en vez de `action_values` sin saber la diferencia.
- **Notas**: Hueco: definición = nombre del campo.

### `purchase_roas` · ROAS de compras

> The total return on ad spend (ROAS) from purchases. This is based on information received from one or more of your connected Facebook Business Tools and attributed to your ads.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `purchase_roas` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (cociente (valor / gasto)): `purchase_value ÷ spend` — citada: «The metric is calculated as purchase conversion value divided by amount spent.» <https://www.facebook.com/business/help/274294333328345>
- **Agregación**: razon-de-sumas (estimada por Meta). Recalcular con sum(valor de compras)/sum(spend) en la misma ventana; nunca promediar ROAS. Estimada porque el Centro de ayuda la lista como estimada y admite modelado. Meta: «In some cases where events cannot be counted directly due to partial or missing data, statistical modeling may be used to account for some events, as well as for the values assigned to those events.» <https://www.facebook.com/business/help/274294333328345>
- **Depende de**: ventana de atribución · tipo de acción: omni_purchase (inferencia) · desglose: Igual que `actions`. · privacidad: «In some cases, such as results reported for ads delivered to devices using iOS 14+, this metric may not be calculated.»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar ROAS diarios o de campañas. · Mezclar ventanas de atribución. · Comparar con `website_purchase_roas` (solo web).
- **Notas**: Ver `roas_compra_derivado` para agregarlo. La lista devuelta es AdsActionStats; Meta no documenta qué action_type trae.

### `website_purchase_roas` · ROAS de compras en el sitio web

> The total return on ad spend (ROAS) from website purchases. This is based on the value of all conversions recorded by the Facebook pixel on your website and attributed to your ads.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `website_purchase_roas` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (cociente): `website_purchase_value ÷ spend` — citada: «The metric is calculated as website purchases conversion value divided by amount spent.» <https://www.facebook.com/business/help/1283504535023899>
- **Agregación**: razon-de-sumas (estimada por Meta). Recalcular con sumas; no promediar. Meta: «In some cases where purchase events cannot be counted directly due to partial or missing data, statistical modeling may be used to account for some events, as well as for the values assigned to those events.» <https://www.facebook.com/business/help/1283504535023899>
- **Depende de**: ventana de atribución · tipo de acción: offsite_conversion.fb_pixel_purchase (inferencia) · desglose: Igual que `actions`. · privacidad: Igual que `actions`.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar ROAS.

### `mobile_app_purchase_roas` · ROAS de compras en la app

> The total return on ad spend (ROAS) from mobile app purchases. This is based on the value that you assigned when you set up the app event.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `mobile_app_purchase_roas` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (cociente): `app_purchase_value ÷ spend` — citada: «The metric is calculated as mobile app purchases conversion value divided by amount spent.» <https://www.facebook.com/business/help/1848669175353398>
- **Agregación**: razon-de-sumas (estimada por Meta). Recalcular con sumas; no promediar. Meta: «In some cases where purchase events cannot be counted directly due to partial or missing data, statistical modeling may be used to account for some events, as well as for the values assigned to those events.» <https://www.facebook.com/business/help/1848669175353398>
- **Depende de**: ventana de atribución · tipo de acción: app_custom_event.fb_mobile_purchase (inferencia) · desglose: Igual que `actions`. · privacidad: iOS 14+: «results are reported by Apple’s SKAdNetwork API and based on the time that these results are reported to Meta.»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar ROAS. · Comparar periodos iOS 14+ (SKAdNetwork reporta en el momento en que llega el postback).

### `costo_por_compra_derivado` · Costo por compra

> The average cost of each purchase.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/2057725494492853> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por compra): `spend ÷ purchases` — citada: «This metric is calculated as amount spent divided by purchases, attributed to your ads.» <https://www.facebook.com/business/help/2057725494492853>
- **Agregación**: razon-de-sumas (estimada por Meta). Recalcular con sumas; no promediar. Meta: «In some cases where purchase events cannot be measured directly due to partial or missing data, statistical modeling may be used to account for some events.» <https://www.facebook.com/business/help/2057725494492853>
- **Depende de**: ventana de atribución · tipo de acción: omni_purchase · desglose: Igual que `actions`. · privacidad: «In some cases, such as results reported for ads delivered to devices using iOS 14+, this metric may not be calculated.»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar costos por compra diarios.
- **Notas**: Ficha sin campo propio (id descriptivo).

### `valor_medio_compra_derivado` · Valor medio de compra

> The average value of purchases, attributed to your ads.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/482313771081200> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por compra): `purchase_value ÷ purchases` — citada: «The metric is calculated by dividing the total purchases conversion value by the number of total purchases.» <https://www.facebook.com/business/help/482313771081200>
- **Agregación**: razon-de-sumas (estimada por Meta). Cociente de aditivas. Meta: «In some cases where purchase events cannot be counted directly due to partial or missing data, statistical modeling may be used to account for some events, as well as for the values assigned to those events.» <https://www.facebook.com/business/help/482313771081200>
- **Depende de**: ventana de atribución · tipo de acción: omni_purchase · desglose: Igual que `actions`. · privacidad: Igual que `actions`.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar valores medios.
- **Notas**: Columna «Average purchases conversion value»; sin campo propio en la referencia.

### `catalog_segment_actions` · Acciones del segmento de catálogo

> The number of actions performed attributed to your ads promoting your catalog segment, broken down by action type.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `catalog_segment_actions` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones por tipo): `catalog_segment_actions` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Campo base (lista AdsActionStats).
- **Agregación**: aditiva. Conteo/valor por tipo y ventana: se suma dentro del mismo tipo y ventana (inferencia).
- **Depende de**: ventana de atribución · tipo de acción: por action_type · desglose: Igual que `actions` (inferencia). · privacidad: Igual que `actions` (inferencia).
- **Vigencia**: vigente (v27.0)

### `catalog_segment_value` · Valor de conversión del segmento de catálogo

> The total value of all conversions from your catalog segment attributed to your ads.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `catalog_segment_value` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta): `catalog_segment_value` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Campo base (lista AdsActionStats).
- **Agregación**: aditiva. Conteo/valor por tipo y ventana: se suma dentro del mismo tipo y ventana (inferencia).
- **Depende de**: ventana de atribución · tipo de acción: por action_type · desglose: Igual que `actions` (inferencia). · privacidad: Igual que `actions` (inferencia).
- **Vigencia**: vigente (v27.0)

### `catalog_segment_value_in_catalog_currency` · Valor del segmento en moneda del catálogo

> The total value of all conversions from your catalog segment attributed to your ads, in the same currency as the catalog.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `catalog_segment_value_in_catalog_currency` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda del catálogo): `catalog_segment_value_in_catalog_currency` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Campo base (lista AdsActionStats).
- **Agregación**: aditiva. Conteo/valor por tipo y ventana: se suma dentro del mismo tipo y ventana (inferencia).
- **Depende de**: ventana de atribución · tipo de acción: por action_type · desglose: Igual que `actions` (inferencia). · privacidad: Igual que `actions` (inferencia).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Mezclar la moneda del catálogo con la de la cuenta.

### `catalog_segment_value_mobile_purchase_roas` · ROAS de compras en app del segmento de catálogo

> The total return on ad spend (ROAS) from mobile app purchases for your catalog segment.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `catalog_segment_value_mobile_purchase_roas` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (cociente): `catalog_segment_value_mobile_purchase_roas` — derivación: Meta no escribe la fórmula ni el denominador (¿gasto total o atribuible al segmento?). No se inventa (ver huecos).
- **Agregación**: razon-sin-componentes. Una razón o un promedio que Meta da ya calculado sin publicar sus componentes: no se suma ni se promedia entre filas, y sin componentes no se recalcula: se pide a Meta en el nivel. (Revisión ciega 2026-12-04.)
- **Depende de**: ventana de atribución · tipo de acción: no documentado · desglose: No documentado. · privacidad: No documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar ROAS.
- **Notas**: Lista AdsActionStats.

### `catalog_segment_value_omni_purchase_roas` · ROAS de todas las compras del segmento de catálogo

> The total return on ad spend (ROAS) from all purchases for your catalog segment.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `catalog_segment_value_omni_purchase_roas` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (cociente): `catalog_segment_value_omni_purchase_roas` — derivación: Meta no escribe la fórmula ni el denominador (¿gasto total o atribuible al segmento?). No se inventa (ver huecos).
- **Agregación**: razon-sin-componentes. Una razón o un promedio que Meta da ya calculado sin publicar sus componentes: no se suma ni se promedia entre filas, y sin componentes no se recalcula: se pide a Meta en el nivel. (Revisión ciega 2026-12-04.)
- **Depende de**: ventana de atribución · tipo de acción: no documentado · desglose: No documentado. · privacidad: No documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar ROAS.
- **Notas**: Lista AdsActionStats.

### `catalog_segment_value_website_purchase_roas` · ROAS de compras web del segmento de catálogo

> The total return on ad spend (ROAS) from website purchases for your catalog segment.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `catalog_segment_value_website_purchase_roas` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (cociente): `catalog_segment_value_website_purchase_roas` — derivación: Meta no escribe la fórmula ni el denominador (¿gasto total o atribuible al segmento?). No se inventa (ver huecos).
- **Agregación**: razon-sin-componentes. Una razón o un promedio que Meta da ya calculado sin publicar sus componentes: no se suma ni se promedia entre filas, y sin componentes no se recalcula: se pide a Meta en el nivel. (Revisión ciega 2026-12-04.)
- **Depende de**: ventana de atribución · tipo de acción: no documentado · desglose: No documentado. · privacidad: No documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar ROAS.
- **Notas**: Lista AdsActionStats.

### `actions_per_impression` · Acciones por impresión

> Total number of actions divided by the number of impessions.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `actions_per_impression` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones por impresión): `total_actions ÷ impressions` — citada: «Total number of actions divided by the number of impessions.» <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md>
- **Agregación**: razon-de-sumas. Cociente de aditivas.
- **Depende de**: ventana de atribución · desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediarlo.
- **Notas**: La errata «impessions» es de Meta (cita literal).

### `adjusted_offline_purchase` · Compras offline ajustadas

> The number of purchase events that occurred offline and are attributed to your ads, after adjusting attribution settings and based on information received from your offline event set.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `adjusted_offline_purchase` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (compras (conteo)): `adjusted_offline_purchase` — derivación: Campo base.
- **Agregación**: aditiva. Conteo de eventos (inferencia).
- **Depende de**: ventana de atribución · desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)

### `converted_product_quantity` · Unidades de producto compradas

> The number of products purchased which are recorded by your merchant partner's pixel or app SDK for a given product ID and driven by your ads. Has to be used together with converted product ID breakdown.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `converted_product_quantity` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (unidades): `converted_product_quantity` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Campo base (lista AdsActionStats).
- **Agregación**: aditiva. Conteo/valor: se suma por producto (inferencia).
- **Depende de**: ventana de atribución · tipo de acción: no documentado · desglose: Exige el desglose de ID de producto convertido (`action_converted_product_id`, «Under limited availability for Collaborative Ads.»). · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Notas**: Anuncios colaborativos.

### `converted_product_value` · Valor de producto comprado

> The value of purchases recorded by your merchant partner's pixel or app SDK for a given product ID and driven by your ads. Has to be used together with converted product ID breakdown.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `converted_product_value` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda): `converted_product_value` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Campo base (lista AdsActionStats).
- **Agregación**: aditiva. Conteo/valor: se suma por producto (inferencia).
- **Depende de**: ventana de atribución · tipo de acción: no documentado · desglose: Exige el desglose de ID de producto convertido (`action_converted_product_id`, «Under limited availability for Collaborative Ads.»). · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Notas**: Anuncios colaborativos.

### `results` · Resultados

> The number of times your ad achieved an outcome, based on the objective and settings you selected.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `results` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (resultados (conteo) del tipo definido por el objetivo): `results` — derivación: Campo base (list<AdsInsightsResult>). Centro de ayuda: «This metric counts the number of results you received based on your selected objective and ad settings.» (https://www.facebook.com/business/help/611432918970668).
- **Agregación**: aditiva (estimada por Meta). Se suma solo entre filas con el mismo tipo de resultado y la misma atribución; entre objetivos distintos no es la misma unidad. Estimada: el Centro de ayuda la lista como estimada. Meta: «In some cases where results cannot be measured directly due to partial or missing data, statistical modeling may be used for some results.» <https://www.facebook.com/business/help/611432918970668>
- **Depende de**: ventana de atribución · tipo de acción: el del objetivo · desglose: Sin restricciones documentadas. · privacidad: iOS 14+ vía SKAdNetwork.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar resultados de campañas con objetivos distintos. · Suponer la ventana por defecto de la API: el Centro de ayuda dice otra (ver notas).
- **Notas**: Centro de ayuda: «Meta uses a default attribution setting of 7-day click, 1-day view and 1-day engagement conversion.» (https://www.facebook.com/business/help/611432918970668), distinto del default de la API. La estructura AdsInsightsResult no tiene página de referencia (hueco).

### `result_rate` · Tasa de resultados

> The percentage of results you received out of all the views of your ads.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `result_rate` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (porcentaje): `results ÷ impressions × 100` — citada: «This metric is calculated as results divided by impressions.» <https://www.facebook.com/business/help/856603834384968>
- **Agregación**: razon-de-sumas. Cociente de aditivas (mismo tipo de resultado).
- **Depende de**: ventana de atribución · tipo de acción: el del objetivo · desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediarla.

### `objective_results` · Resultados del objetivo

> The number of responses you wanted to achieve from your ad campaign, based on your selected objective. For example, if you selected promote your Page as your campaign objective, this metric shows the number of Page likes that happened as a result of your ads. Also known as results.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `objective_results` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (resultados (conteo)): `objective_results` — derivación: Campo base (list<AdsInsightsResult>).
- **Agregación**: aditiva. Se suma dentro del mismo tipo de resultado (inferencia).
- **Depende de**: ventana de atribución · tipo de acción: según objetivo · desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar objetivos distintos.
- **Notas**: Solo la referencia de anuncio añade «Also known as results.»; las de cuenta, campaña y conjunto no.

### `objective_result_rate` · Tasa de resultados del objetivo

> The number of objective results you received divided by the number of impressions.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `objective_result_rate` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (resultados por impresión): `objective_results ÷ impressions` — citada: «The number of objective results you received divided by the number of impressions.» <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md>
- **Agregación**: razon-de-sumas. Cociente de aditivas.
- **Depende de**: ventana de atribución · tipo de acción: según objetivo · desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediarla.
- **Notas**: Meta no dice si se expresa en porcentaje.

### `actions_results` · Acciones del objetivo

> The number of actions as a result of your ad. The results you see here are based on your objective.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `actions_results` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo)): `actions_results` — derivación: Campo base (AdsActionStats, no lista).
- **Agregación**: aditiva. Inferencia.
- **Depende de**: ventana de atribución · tipo de acción: según objetivo · desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Suponerlo igual a `results`.
- **Notas**: Meta no explica la diferencia entre `results`, `objective_results` y `actions_results` (hueco).

### `estimated_ad_recallers` · Mejora estimada del recuerdo del anuncio (personas)

> The ad recall lift metric estimates how many people would remember seeing your ad if asked within two days

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1029827880390718> (consultado 2026-12-04). Campo de Meta: `estimated_ad_recallers` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (personas (incrementales, estimadas)): `estimated_ad_recallers` — derivación: Modelado por Meta: «We use machine learning to project the results of a full ad recall survey from our data for this approximate metric.» (https://www.facebook.com/business/help/1029827880390718).
- **Agregación**: no-aditiva-deduplicada (estimada por Meta) (en desarrollo según Meta: no comparar contra el pasado). Personas estimadas y modeladas: no se suman entre filas; Meta recomienda comparar solo campañas simultáneas. Meta: «Ad recall lift is labeled as an ‘estimated’ and ‘in development’ metric.» <https://www.facebook.com/business/help/1029827880390718>
- **Depende de**: desglose: Sin restricciones documentadas para este campo (el `dma` no aplica a la tasa). · privacidad: Solo para la meta de rendimiento de mejora del recuerdo en el objetivo de reconocimiento.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo entre campañas o días. · Compararlo entre periodos o segmentaciones distintas.
- **Notas**: Campo presente en la referencia v27.0 de AdReportRunInsights (https://developers.facebook.com/docs/marketing-api/reference/ad-report-run/insights/) solo con su nombre como descripción; ausente de la referencia de campos de /insights (adgroup, ad-account, ad-campaign-group, ad-campaign) v27.0. También existen `estimated_ad_recallers_lower_bound` y `_upper_bound` (solo nombre). Meta: «we recommend that you should only compare this metric across campaigns running simultaneously.»

### `estimated_ad_recall_rate` · Tasa de mejora estimada del recuerdo

> Ad recall lift rate is the estimated incremental number of people who recall your ad divided by the number of people your ad reached.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1029827880390718> (consultado 2026-12-04). Campo de Meta: `estimated_ad_recall_rate` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (proporción de cuentas alcanzadas): `estimated_ad_recallers ÷ reach` — citada: «Ad recall lift rate is the estimated incremental number of people who recall your ad divided by the number of people your ad reached.» <https://www.facebook.com/business/help/1029827880390718>
- **Agregación**: no-aditiva-deduplicada (estimada por Meta) (en desarrollo según Meta: no comparar contra el pasado). Cociente de dos cantidades de personas (modelada y muestreada): solo vale la que da Meta. Meta: «Ad recall lift is labeled as an ‘estimated’ and ‘in development’ metric.» <https://www.facebook.com/business/help/1029827880390718>
- **Depende de**: desglose: No admite `dma` («The `dma` breakdown is not available for the `estimated_ad_recall_rate` metric or `video_thruplay_watched_actions` metric.»). · privacidad: Igual que reach.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Recalcularla desde filas. · Compararla entre periodos.
- **Notas**: Campo presente en la referencia v27.0 de AdReportRunInsights (https://developers.facebook.com/docs/marketing-api/reference/ad-report-run/insights/) solo con su nombre como descripción; ausente de la referencia de campos de /insights (adgroup, ad-account, ad-campaign-group, ad-campaign) v27.0.

### `cost_per_estimated_ad_recallers` · Costo por mejora estimada del recuerdo (personas)

> Cost per ad recall lift is the average cost per incremental person we estimate will recall seeing your ad if asked.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1029827880390718> (consultado 2026-12-04). Campo de Meta: `cost_per_estimated_ad_recallers` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta por persona incremental): `spend ÷ estimated_ad_recallers` — derivación: La página de la métrica escribe «The metric is calculated as total amount spent divided by ad recall lift rate.» (https://www.facebook.com/business/help/156247174759614), pero su propia definición («average cost per incremental person») exige dividir por personas, no por una tasa. Se deriva spend / estimated_ad_recallers y se registra la contradicción en huecos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta) (en desarrollo según Meta: no comparar contra el pasado). Denominador modelado y deduplicado: solo vale el que da Meta. Meta: «This metric is estimated and in development.» <https://www.facebook.com/business/help/156247174759614>
- **Depende de**: desglose: Sin restricciones documentadas. · privacidad: Solo objetivos de reconocimiento e interacción («This metric is only available for assets in the awareness and engagement objectives.»).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Usar la fórmula literal del Centro de ayuda (dividir por la tasa). · Recalcularlo desde filas.
- **Notas**: Campo presente en la referencia v27.0 de AdReportRunInsights (https://developers.facebook.com/docs/marketing-api/reference/ad-report-run/insights/) solo con su nombre como descripción; ausente de la referencia de campos de /insights (adgroup, ad-account, ad-campaign-group, ad-campaign) v27.0.

### `quality_ranking` · Clasificación de calidad

> Quality ranking explains how your ad's perceived quality compared to ads competing for the same audience.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/303639570334185> (consultado 2026-12-04). Campo de Meta: `quality_ranking` · Marketing API · Insights · niveles: ad.

- **Regla**: Valor categórico que Meta asigna por anuncio (above_average, average, below_average_*): no se calcula, no se suma ni se promedia, ni se lleva a campaña o cuenta.
- **Agregación**: no-aplica. Diagnóstico modelado por anuncio y categórico: no se suma, no se promedia ni se lleva a campaña o cuenta. Estimada: el Centro de ayuda la lista como estimada (https://www.facebook.com/business/help/181058782494426). Meta: «To ensure ad relevance diagnostics are accurate, ad relevance diagnostics aren't available for ads with fewer than 500 impressions.» <https://www.facebook.com/business/help/403110480493160>
- **Depende de**: desglose: Sin desgloses documentados. · privacidad: Menos de 500 impresiones: no disponible. «Quality ranking isn't available for dynamic creative. This metric is only available for the last 35 days.»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar o convertir la categoría a número sin una regla propia declarada. · Pedirla para periodos de más de 35 días. · Usarla como insumo de subasta: «Ad relevance diagnostics aren't inputs into the ad auction.»
- **Notas**: Campo presente en la referencia v27.0 de AdReportRunInsights (https://developers.facebook.com/docs/marketing-api/reference/ad-report-run/insights/) solo con su nombre como descripción; ausente de la referencia de campos de /insights (adgroup, ad-account, ad-campaign-group, ad-campaign) v27.0. Nivel anuncio por inferencia (el Centro de ayuda los describe por anuncio). Reemplazan a `relevance_score` («Ad relevance diagnostics replaced ad relevance score.», https://www.facebook.com/business/help/403110480493160).

### `engagement_rate_ranking` · Clasificación de la tasa de interacción

> Engagement rate ranking explains how your ad's expected engagement rate compared to ads competing for the same audience. The expected engagement rate calculates the likelihood that a person will click, react to, comment on, share or expand an ad.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/2351270371824148> (consultado 2026-12-04). Campo de Meta: `engagement_rate_ranking` · Marketing API · Insights · niveles: ad.

- **Regla**: Valor categórico que Meta asigna por anuncio (above_average, average, below_average_*): no se calcula, no se suma ni se promedia, ni se lleva a campaña o cuenta.
- **Agregación**: no-aplica. Diagnóstico modelado por anuncio y categórico: no se suma, no se promedia ni se lleva a campaña o cuenta. Estimada: el Centro de ayuda la lista como estimada (https://www.facebook.com/business/help/181058782494426). Meta: «To ensure ad relevance diagnostics are accurate, ad relevance diagnostics aren't available for ads with fewer than 500 impressions.» <https://www.facebook.com/business/help/403110480493160>
- **Depende de**: desglose: Sin desgloses documentados. · privacidad: Menos de 500 impresiones: no disponible. «Engagement rate ranking isn't available for dynamic creative or the following optimization goals: ad recall lift, impressions, reach, custom conversions or value. This metric is only available for the last 35 days.»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar o convertir la categoría a número sin una regla propia declarada. · Pedirla para periodos de más de 35 días. · Usarla como insumo de subasta: «Ad relevance diagnostics aren't inputs into the ad auction.»
- **Notas**: Campo presente en la referencia v27.0 de AdReportRunInsights (https://developers.facebook.com/docs/marketing-api/reference/ad-report-run/insights/) solo con su nombre como descripción; ausente de la referencia de campos de /insights (adgroup, ad-account, ad-campaign-group, ad-campaign) v27.0. Nivel anuncio por inferencia (el Centro de ayuda los describe por anuncio). Reemplazan a `relevance_score` («Ad relevance diagnostics replaced ad relevance score.», https://www.facebook.com/business/help/403110480493160).

### `conversion_rate_ranking` · Clasificación de la tasa de conversión

> Conversion rate ranking explains how your ad's expected conversion rate compared to ads with the same optimization goal competing for the same audience. The expected conversion rate calculates the likelihood that a person who viewed your ad will complete your optimization goal.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/617529305373441> (consultado 2026-12-04). Campo de Meta: `conversion_rate_ranking` · Marketing API · Insights · niveles: ad.

- **Regla**: Valor categórico que Meta asigna por anuncio (above_average, average, below_average_*): no se calcula, no se suma ni se promedia, ni se lleva a campaña o cuenta.
- **Agregación**: no-aplica. Diagnóstico modelado por anuncio y categórico: no se suma, no se promedia ni se lleva a campaña o cuenta. Estimada: el Centro de ayuda la lista como estimada (https://www.facebook.com/business/help/181058782494426). Meta: «To ensure ad relevance diagnostics are accurate, ad relevance diagnostics aren't available for ads with fewer than 500 impressions.» <https://www.facebook.com/business/help/403110480493160>
- **Depende de**: desglose: Sin desgloses documentados. · privacidad: Menos de 500 impresiones: no disponible. «Conversion rate ranking isn't available for dynamic creative or the following optimization goals: ad recall lift, impressions, reach, custom conversions or value. This metric is only available for the last 35 days.»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar o convertir la categoría a número sin una regla propia declarada. · Pedirla para periodos de más de 35 días. · Usarla como insumo de subasta: «Ad relevance diagnostics aren't inputs into the ad auction.»
- **Notas**: Campo presente en la referencia v27.0 de AdReportRunInsights (https://developers.facebook.com/docs/marketing-api/reference/ad-report-run/insights/) solo con su nombre como descripción; ausente de la referencia de campos de /insights (adgroup, ad-account, ad-campaign-group, ad-campaign) v27.0. Nivel anuncio por inferencia (el Centro de ayuda los describe por anuncio). Reemplazan a `relevance_score` («Ad relevance diagnostics replaced ad relevance score.», https://www.facebook.com/business/help/403110480493160).

### `card_views` · Vistas de tarjetas de catálogo

> The number of times Accounts Center accounts viewed a product from your catalog in an ad. If you're using a carousel format, Accounts Center accounts may view multiple products in a single ad. Counts are updated daily, views for today are not included. This metric is currently in beta, and is only available for ads connected to a product catalog. This metric is in development.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `card_views` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (vistas (conteo)): `card_views` — derivación: Campo base.
- **Agregación**: aditiva (en desarrollo según Meta: no comparar contra el pasado). Conteo de eventos; en desarrollo y en beta (no usar para comparaciones históricas). Meta: «This metric is in development.» <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md>
- **Depende de**: desglose: Sin restricciones documentadas. · privacidad: Solo anuncios con catálogo; excluye el día en curso.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Leer el día en curso: no se incluye.

### `thumb_stops` · Permanencias (dwells)

> The number of times someone dwells on your display ad.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `thumb_stops` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (permanencias (conteo)): `thumb_stops` — derivación: Campo base.
- **Agregación**: aditiva. Conteo (inferencia).
- **Depende de**: desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)

### `dwell_rate` · Tasa de permanencia

> The number of times someone dwells on your display ad divided by the total number of impressions

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `dwell_rate` · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (permanencias por impresión): `thumb_stops ÷ impressions` — citada: «The number of times someone dwells on your display ad divided by the total number of impressions» <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md>
- **Agregación**: razon-de-sumas. Cociente de aditivas.
- **Depende de**: desglose: Sin restricciones documentadas. · privacidad: Sin umbral documentado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediarla.

### `actions_omni_purchase` · Compras (todas las fuentes)

> omni_purchase : Purchases

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `purchases` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[omni_purchase]`; costo: `cost_per_action_type[omni_purchase]`.
- **Agregación**: aditiva (estimada por Meta). Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene. Estimada: el Centro de ayuda lista la métrica equivalente entre las estimadas (https://www.facebook.com/business/help/181058782494426); asociar el action_type a esa columna es inferencia por rótulo. Meta: «Estimated metrics are derived through statistical sampling or modeling, not a straight count.» <https://www.facebook.com/business/help/181058782494426>
- **Depende de**: ventana de atribución · tipo de acción: omni_purchase · desglose: Acción fuera de Meta (o agrupado que la incluye; inferencia): con desgloses Tipo 1 (region, dma, horarios) no se devuelve; con Tipo 2 (action_device, action_destination, action_target_id, product_id, carrusel, canvas) la web llega sin valor de desglose y la móvil no llega. · privacidad: No disponible con edad/género salvo ventanas explícitas: «When requested with impacted breakdowns like age, gender, etc. (this restriction only applies for off-Facebook & action types).» y «Metrics will be available if querying with action_attribution_windows=1d_click,7d_click,1d_view,incrementality (not including the default window).» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/). Agrupado («Grouped Action Types»): no sumarlo con offsite_conversion.fb_pixel_purchase ni onsite_conversion.purchase (inferencia por la jerarquía).

### `actions_offsite_conversion_fb_pixel_purchase` · Compras del píxel

> offsite_conversion.fb_pixel_purchase : Purchases

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `website_purchases` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[offsite_conversion.fb_pixel_purchase]`; costo: `cost_per_action_type[offsite_conversion.fb_pixel_purchase]`.
- **Agregación**: aditiva (estimada por Meta). Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene. Estimada: el Centro de ayuda lista la métrica equivalente entre las estimadas (https://www.facebook.com/business/help/181058782494426); asociar el action_type a esa columna es inferencia por rótulo. Meta: «Estimated metrics are derived through statistical sampling or modeling, not a straight count.» <https://www.facebook.com/business/help/181058782494426>
- **Depende de**: ventana de atribución · tipo de acción: offsite_conversion.fb_pixel_purchase · desglose: Acción fuera de Meta (o agrupado que la incluye; inferencia): con desgloses Tipo 1 (region, dma, horarios) no se devuelve; con Tipo 2 (action_device, action_destination, action_target_id, product_id, carrusel, canvas) la web llega sin valor de desglose y la móvil no llega. · privacidad: No disponible con edad/género salvo ventanas explícitas: «When requested with impacted breakdowns like age, gender, etc. (this restriction only applies for off-Facebook & action types).» y «Metrics will be available if querying with action_attribution_windows=1d_click,7d_click,1d_view,incrementality (not including the default window).» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/). Rótulo idéntico al de omni_purchase («Purchases»): no confundirlos.

### `actions_onsite_conversion_purchase` · Compras en Facebook

> onsite_conversion.purchase : On-Facebook Purchases

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `actions__onsite_conversion_purchase` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[onsite_conversion.purchase]`; costo: `cost_per_action_type[onsite_conversion.purchase]`.
- **Agregación**: aditiva (estimada por Meta). Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene. Estimada: el Centro de ayuda lista la métrica equivalente entre las estimadas (https://www.facebook.com/business/help/181058782494426); asociar el action_type a esa columna es inferencia por rótulo. Meta: «Estimated metrics are derived through statistical sampling or modeling, not a straight count.» <https://www.facebook.com/business/help/181058782494426>
- **Depende de**: ventana de atribución · tipo de acción: onsite_conversion.purchase · desglose: Tipo en Meta (inferencia por su nombre): los desgloses Tipo 1/2 siguen disponibles («The breakdowns listed above will still be supported for on-Meta metrics such as impressions and link clicks.»). · privacidad: La restricción de edad/género de AdsActionStats es solo para acciones fuera de Facebook; este tipo ocurre en Meta (inferencia).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).

### `actions_app_custom_event_fb_mobile_purchase` · Compras en la app

> app_custom_event.fb_mobile_purchase : Mobile App Purchases

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `actions__app_custom_event_fb_mobile_purchase` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[app_custom_event.fb_mobile_purchase]`; costo: `cost_per_action_type[app_custom_event.fb_mobile_purchase]`.
- **Agregación**: aditiva (estimada por Meta). Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene. Estimada: el Centro de ayuda lista la métrica equivalente entre las estimadas (https://www.facebook.com/business/help/181058782494426); asociar el action_type a esa columna es inferencia por rótulo. Meta: «Estimated metrics are derived through statistical sampling or modeling, not a straight count.» <https://www.facebook.com/business/help/181058782494426>
- **Depende de**: ventana de atribución · tipo de acción: app_custom_event.fb_mobile_purchase · desglose: Acción fuera de Meta (o agrupado que la incluye; inferencia): con desgloses Tipo 1 (region, dma, horarios) no se devuelve; con Tipo 2 (action_device, action_destination, action_target_id, product_id, carrusel, canvas) la web llega sin valor de desglose y la móvil no llega. · privacidad: No disponible con edad/género salvo ventanas explícitas: «When requested with impacted breakdowns like age, gender, etc. (this restriction only applies for off-Facebook & action types).» y «Metrics will be available if querying with action_attribution_windows=1d_click,7d_click,1d_view,incrementality (not including the default window).» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).

### `actions_omni_add_to_cart` · Añadidos al carrito (todas las fuentes)

> omni_add_to_cart : Adds to Cart

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `actions__omni_add_to_cart` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[omni_add_to_cart]`; costo: `cost_per_action_type[omni_add_to_cart]`.
- **Agregación**: aditiva (estimada por Meta). Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene. Estimada: el Centro de ayuda lista la métrica equivalente entre las estimadas (https://www.facebook.com/business/help/181058782494426); asociar el action_type a esa columna es inferencia por rótulo. Meta: «Estimated metrics are derived through statistical sampling or modeling, not a straight count.» <https://www.facebook.com/business/help/181058782494426>
- **Depende de**: ventana de atribución · tipo de acción: omni_add_to_cart · desglose: Acción fuera de Meta (o agrupado que la incluye; inferencia): con desgloses Tipo 1 (region, dma, horarios) no se devuelve; con Tipo 2 (action_device, action_destination, action_target_id, product_id, carrusel, canvas) la web llega sin valor de desglose y la móvil no llega. · privacidad: No disponible con edad/género salvo ventanas explícitas: «When requested with impacted breakdowns like age, gender, etc. (this restriction only applies for off-Facebook & action types).» y «Metrics will be available if querying with action_attribution_windows=1d_click,7d_click,1d_view,incrementality (not including the default window).» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/). Agrupado.

### `actions_offsite_conversion_fb_pixel_add_to_cart` · Añadidos al carrito (píxel)

> offsite_conversion.fb_pixel_add_to_cart : Adds To Cart

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `actions__offsite_conversion_fb_pixel_add_to_cart` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[offsite_conversion.fb_pixel_add_to_cart]`; costo: `cost_per_action_type[offsite_conversion.fb_pixel_add_to_cart]`.
- **Agregación**: aditiva (estimada por Meta). Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene. Estimada: el Centro de ayuda lista la métrica equivalente entre las estimadas (https://www.facebook.com/business/help/181058782494426); asociar el action_type a esa columna es inferencia por rótulo. Meta: «Estimated metrics are derived through statistical sampling or modeling, not a straight count.» <https://www.facebook.com/business/help/181058782494426>
- **Depende de**: ventana de atribución · tipo de acción: offsite_conversion.fb_pixel_add_to_cart · desglose: Acción fuera de Meta (o agrupado que la incluye; inferencia): con desgloses Tipo 1 (region, dma, horarios) no se devuelve; con Tipo 2 (action_device, action_destination, action_target_id, product_id, carrusel, canvas) la web llega sin valor de desglose y la móvil no llega. · privacidad: No disponible con edad/género salvo ventanas explícitas: «When requested with impacted breakdowns like age, gender, etc. (this restriction only applies for off-Facebook & action types).» y «Metrics will be available if querying with action_attribution_windows=1d_click,7d_click,1d_view,incrementality (not including the default window).» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).

### `actions_omni_initiated_checkout` · Pagos iniciados (todas las fuentes)

> omni_initiated_checkout : Checkouts Initiated

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `actions__omni_initiated_checkout` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[omni_initiated_checkout]`; costo: `cost_per_action_type[omni_initiated_checkout]`.
- **Agregación**: aditiva (estimada por Meta). Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene. Estimada: el Centro de ayuda lista la métrica equivalente entre las estimadas (https://www.facebook.com/business/help/181058782494426); asociar el action_type a esa columna es inferencia por rótulo. Meta: «Estimated metrics are derived through statistical sampling or modeling, not a straight count.» <https://www.facebook.com/business/help/181058782494426>
- **Depende de**: ventana de atribución · tipo de acción: omni_initiated_checkout · desglose: Acción fuera de Meta (o agrupado que la incluye; inferencia): con desgloses Tipo 1 (region, dma, horarios) no se devuelve; con Tipo 2 (action_device, action_destination, action_target_id, product_id, carrusel, canvas) la web llega sin valor de desglose y la móvil no llega. · privacidad: No disponible con edad/género salvo ventanas explícitas: «When requested with impacted breakdowns like age, gender, etc. (this restriction only applies for off-Facebook & action types).» y «Metrics will be available if querying with action_attribution_windows=1d_click,7d_click,1d_view,incrementality (not including the default window).» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/). Agrupado.

### `actions_offsite_conversion_fb_pixel_initiate_checkout` · Pagos iniciados (píxel)

> offsite_conversion.fb_pixel_initiate_checkout : Initiates Checkout

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `actions__offsite_conversion_fb_pixel_initiate_checkout` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[offsite_conversion.fb_pixel_initiate_checkout]`; costo: `cost_per_action_type[offsite_conversion.fb_pixel_initiate_checkout]`.
- **Agregación**: aditiva (estimada por Meta). Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene. Estimada: el Centro de ayuda lista la métrica equivalente entre las estimadas (https://www.facebook.com/business/help/181058782494426); asociar el action_type a esa columna es inferencia por rótulo. Meta: «Estimated metrics are derived through statistical sampling or modeling, not a straight count.» <https://www.facebook.com/business/help/181058782494426>
- **Depende de**: ventana de atribución · tipo de acción: offsite_conversion.fb_pixel_initiate_checkout · desglose: Acción fuera de Meta (o agrupado que la incluye; inferencia): con desgloses Tipo 1 (region, dma, horarios) no se devuelve; con Tipo 2 (action_device, action_destination, action_target_id, product_id, carrusel, canvas) la web llega sin valor de desglose y la móvil no llega. · privacidad: No disponible con edad/género salvo ventanas explícitas: «When requested with impacted breakdowns like age, gender, etc. (this restriction only applies for off-Facebook & action types).» y «Metrics will be available if querying with action_attribution_windows=1d_click,7d_click,1d_view,incrementality (not including the default window).» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).

### `actions_omni_view_content` · Vistas de contenido (todas las fuentes)

> omni_view_content : Content Views

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `actions__omni_view_content` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[omni_view_content]`; costo: `cost_per_action_type[omni_view_content]`.
- **Agregación**: aditiva (estimada por Meta). Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene. Estimada: el Centro de ayuda lista la métrica equivalente entre las estimadas (https://www.facebook.com/business/help/181058782494426); asociar el action_type a esa columna es inferencia por rótulo. Meta: «Estimated metrics are derived through statistical sampling or modeling, not a straight count.» <https://www.facebook.com/business/help/181058782494426>
- **Depende de**: ventana de atribución · tipo de acción: omni_view_content · desglose: Acción fuera de Meta (o agrupado que la incluye; inferencia): con desgloses Tipo 1 (region, dma, horarios) no se devuelve; con Tipo 2 (action_device, action_destination, action_target_id, product_id, carrusel, canvas) la web llega sin valor de desglose y la móvil no llega. · privacidad: No disponible con edad/género salvo ventanas explícitas: «When requested with impacted breakdowns like age, gender, etc. (this restriction only applies for off-Facebook & action types).» y «Metrics will be available if querying with action_attribution_windows=1d_click,7d_click,1d_view,incrementality (not including the default window).» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/). Agrupado.

### `actions_offsite_conversion_fb_pixel_view_content` · Vistas de contenido (píxel)

> offsite_conversion.fb_pixel_view_content : Views Content

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `actions__offsite_conversion_fb_pixel_view_content` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[offsite_conversion.fb_pixel_view_content]`; costo: `cost_per_action_type[offsite_conversion.fb_pixel_view_content]`.
- **Agregación**: aditiva (estimada por Meta). Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene. Estimada: el Centro de ayuda lista la métrica equivalente entre las estimadas (https://www.facebook.com/business/help/181058782494426); asociar el action_type a esa columna es inferencia por rótulo. Meta: «Estimated metrics are derived through statistical sampling or modeling, not a straight count.» <https://www.facebook.com/business/help/181058782494426>
- **Depende de**: ventana de atribución · tipo de acción: offsite_conversion.fb_pixel_view_content · desglose: Acción fuera de Meta (o agrupado que la incluye; inferencia): con desgloses Tipo 1 (region, dma, horarios) no se devuelve; con Tipo 2 (action_device, action_destination, action_target_id, product_id, carrusel, canvas) la web llega sin valor de desglose y la móvil no llega. · privacidad: No disponible con edad/género salvo ventanas explícitas: «When requested with impacted breakdowns like age, gender, etc. (this restriction only applies for off-Facebook & action types).» y «Metrics will be available if querying with action_attribution_windows=1d_click,7d_click,1d_view,incrementality (not including the default window).» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).

### `actions_omni_complete_registration` · Registros completados (todas las fuentes)

> omni_complete_registration : Registrations Completed

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `actions__omni_complete_registration` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[omni_complete_registration]`; costo: `cost_per_action_type[omni_complete_registration]`.
- **Agregación**: aditiva (estimada por Meta). Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene. Estimada: el Centro de ayuda lista la métrica equivalente entre las estimadas (https://www.facebook.com/business/help/181058782494426); asociar el action_type a esa columna es inferencia por rótulo. Meta: «Estimated metrics are derived through statistical sampling or modeling, not a straight count.» <https://www.facebook.com/business/help/181058782494426>
- **Depende de**: ventana de atribución · tipo de acción: omni_complete_registration · desglose: Acción fuera de Meta (o agrupado que la incluye; inferencia): con desgloses Tipo 1 (region, dma, horarios) no se devuelve; con Tipo 2 (action_device, action_destination, action_target_id, product_id, carrusel, canvas) la web llega sin valor de desglose y la móvil no llega. · privacidad: No disponible con edad/género salvo ventanas explícitas: «When requested with impacted breakdowns like age, gender, etc. (this restriction only applies for off-Facebook & action types).» y «Metrics will be available if querying with action_attribution_windows=1d_click,7d_click,1d_view,incrementality (not including the default window).» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/). Agrupado.

### `actions_lead` · Clientes potenciales (todos)

> lead : All offsite leads plus all On-Facebook leads

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `leads` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[lead]`; costo: `cost_per_action_type[lead]`.
- **Agregación**: aditiva (estimada por Meta). Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene. Estimada: el Centro de ayuda lista la métrica equivalente entre las estimadas (https://www.facebook.com/business/help/181058782494426); asociar el action_type a esa columna es inferencia por rótulo. Meta: «Estimated metrics are derived through statistical sampling or modeling, not a straight count.» <https://www.facebook.com/business/help/181058782494426>
- **Depende de**: ventana de atribución · tipo de acción: lead · desglose: Acción fuera de Meta (o agrupado que la incluye; inferencia): con desgloses Tipo 1 (region, dma, horarios) no se devuelve; con Tipo 2 (action_device, action_destination, action_target_id, product_id, carrusel, canvas) la web llega sin valor de desglose y la móvil no llega. · privacidad: No disponible con edad/género salvo ventanas explícitas: «When requested with impacted breakdowns like age, gender, etc. (this restriction only applies for off-Facebook & action types).» y «Metrics will be available if querying with action_attribution_windows=1d_click,7d_click,1d_view,incrementality (not including the default window).» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/). Agrupado: incluye offsite_conversion.fb_pixel_lead y onsite_conversion.lead_grouped (por su rótulo).

### `actions_offsite_conversion_fb_pixel_lead` · Clientes potenciales (píxel)

> offsite_conversion.fb_pixel_lead : Leads

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `actions__offsite_conversion_fb_pixel_lead` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[offsite_conversion.fb_pixel_lead]`; costo: `cost_per_action_type[offsite_conversion.fb_pixel_lead]`.
- **Agregación**: aditiva (estimada por Meta). Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene. Estimada: el Centro de ayuda lista la métrica equivalente entre las estimadas (https://www.facebook.com/business/help/181058782494426); asociar el action_type a esa columna es inferencia por rótulo. Meta: «Estimated metrics are derived through statistical sampling or modeling, not a straight count.» <https://www.facebook.com/business/help/181058782494426>
- **Depende de**: ventana de atribución · tipo de acción: offsite_conversion.fb_pixel_lead · desglose: Acción fuera de Meta (o agrupado que la incluye; inferencia): con desgloses Tipo 1 (region, dma, horarios) no se devuelve; con Tipo 2 (action_device, action_destination, action_target_id, product_id, carrusel, canvas) la web llega sin valor de desglose y la móvil no llega. · privacidad: No disponible con edad/género salvo ventanas explícitas: «When requested with impacted breakdowns like age, gender, etc. (this restriction only applies for off-Facebook & action types).» y «Metrics will be available if querying with action_attribution_windows=1d_click,7d_click,1d_view,incrementality (not including the default window).» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).

### `actions_onsite_conversion_lead_grouped` · Clientes potenciales en Facebook

> onsite_conversion.lead_grouped : All On-Facebook Leads

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `actions__onsite_conversion_lead_grouped` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[onsite_conversion.lead_grouped]`; costo: `cost_per_action_type[onsite_conversion.lead_grouped]`.
- **Agregación**: aditiva (estimada por Meta). Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene. Estimada: el Centro de ayuda lista la métrica equivalente entre las estimadas (https://www.facebook.com/business/help/181058782494426); asociar el action_type a esa columna es inferencia por rótulo. Meta: «Estimated metrics are derived through statistical sampling or modeling, not a straight count.» <https://www.facebook.com/business/help/181058782494426>
- **Depende de**: ventana de atribución · tipo de acción: onsite_conversion.lead_grouped · desglose: Tipo en Meta (inferencia por su nombre): los desgloses Tipo 1/2 siguen disponibles («The breakdowns listed above will still be supported for on-Meta metrics such as impressions and link clicks.»). · privacidad: La restricción de edad/género de AdsActionStats es solo para acciones fuera de Facebook; este tipo ocurre en Meta (inferencia).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/). Agrupado.

### `actions_leadgen_grouped` · Clientes potenciales de Messenger y formularios instantáneos

> leadgen_grouped : On-Facebook leads coming from Messenger and Instant Forms

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `actions__leadgen_grouped` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[leadgen_grouped]`; costo: `cost_per_action_type[leadgen_grouped]`.
- **Agregación**: aditiva (estimada por Meta). Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene. Estimada: el Centro de ayuda lista la métrica equivalente entre las estimadas (https://www.facebook.com/business/help/181058782494426); asociar el action_type a esa columna es inferencia por rótulo. Meta: «Estimated metrics are derived through statistical sampling or modeling, not a straight count.» <https://www.facebook.com/business/help/181058782494426>
- **Depende de**: ventana de atribución · tipo de acción: leadgen_grouped · desglose: Tipo en Meta (inferencia por su nombre): los desgloses Tipo 1/2 siguen disponibles («The breakdowns listed above will still be supported for on-Meta metrics such as impressions and link clicks.»). · privacidad: La restricción de edad/género de AdsActionStats es solo para acciones fuera de Facebook; este tipo ocurre en Meta (inferencia).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/). Agrupado.

### `actions_offsite_conversion_custom` · Conversiones personalizadas

> offsite_conversion.custom.<custom_conv_id> : Custom Conversions defined by the advertiser

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `actions__offsite_conversion_custom` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[offsite_conversion.custom]`; costo: `cost_per_action_type[offsite_conversion.custom]`.
- **Agregación**: aditiva. Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene.
- **Depende de**: ventana de atribución · tipo de acción: offsite_conversion.custom · desglose: Acción fuera de Meta (o agrupado que la incluye; inferencia): con desgloses Tipo 1 (region, dma, horarios) no se devuelve; con Tipo 2 (action_device, action_destination, action_target_id, product_id, carrusel, canvas) la web llega sin valor de desglose y la móvil no llega. · privacidad: No disponible con edad/género salvo ventanas explícitas: «When requested with impacted breakdowns like age, gender, etc. (this restriction only applies for off-Facebook & action types).» y «Metrics will be available if querying with action_attribution_windows=1d_click,7d_click,1d_view,incrementality (not including the default window).» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/). El action_type real lleva el id: offsite_conversion.custom.<id>.

### `actions_link_click` · Clics en el enlace (acción)

> link_click : Link Clicks

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `link_clicks` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[link_click]`; costo: `cost_per_action_type[link_click]`.
- **Agregación**: aditiva. Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene.
- **Depende de**: ventana de atribución · tipo de acción: link_click · desglose: Tipo en Meta (inferencia por su nombre): los desgloses Tipo 1/2 siguen disponibles («The breakdowns listed above will still be supported for on-Meta metrics such as impressions and link clicks.»). · privacidad: La restricción de edad/género de AdsActionStats es solo para acciones fuera de Facebook; este tipo ocurre en Meta (inferencia).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/). Distinto de `inline_link_clicks` (ventana fija 1 día clic).

### `actions_landing_page_view` · Vistas de la página de destino

> landing_page_view : Landing Page Views

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `landing_page_views` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[landing_page_view]`; costo: `cost_per_action_type[landing_page_view]`.
- **Agregación**: aditiva (estimada por Meta). Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene. Estimada: el Centro de ayuda lista la métrica equivalente entre las estimadas (https://www.facebook.com/business/help/181058782494426); asociar el action_type a esa columna es inferencia por rótulo. Meta: «Estimated metrics are derived through statistical sampling or modeling, not a straight count.» <https://www.facebook.com/business/help/181058782494426>
- **Depende de**: ventana de atribución · tipo de acción: landing_page_view · desglose: Acción fuera de Meta (o agrupado que la incluye; inferencia): con desgloses Tipo 1 (region, dma, horarios) no se devuelve; con Tipo 2 (action_device, action_destination, action_target_id, product_id, carrusel, canvas) la web llega sin valor de desglose y la móvil no llega. · privacidad: No disponible con edad/género salvo ventanas explícitas: «When requested with impacted breakdowns like age, gender, etc. (this restriction only applies for off-Facebook & action types).» y «Metrics will be available if querying with action_attribution_windows=1d_click,7d_click,1d_view,incrementality (not including the default window).» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/). Centro de ayuda: «Landing page views show the number of times a person clicked on a link that successfully loaded your website, mobile app or your shop on Facebook or Instagram.» (https://www.facebook.com/business/help/172641445757289).

### `actions_outbound_click` · Clics salientes (acción)

> outbound_click : Outbound Clicks

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `actions__outbound_click` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[outbound_click]`; costo: `cost_per_action_type[outbound_click]`.
- **Agregación**: aditiva. Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene.
- **Depende de**: ventana de atribución · tipo de acción: outbound_click · desglose: Tipo en Meta (inferencia por su nombre): los desgloses Tipo 1/2 siguen disponibles («The breakdowns listed above will still be supported for on-Meta metrics such as impressions and link clicks.»). · privacidad: La restricción de edad/género de AdsActionStats es solo para acciones fuera de Facebook; este tipo ocurre en Meta (inferencia).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/).

### `actions_video_view` · Reproducciones de 3 segundos

> video_view : 3-Second Video Views

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `actions__video_view` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[video_view]`; costo: `cost_per_action_type[video_view]`.
- **Agregación**: aditiva. Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene.
- **Depende de**: ventana de atribución · tipo de acción: video_view · desglose: Tipo en Meta (inferencia por su nombre): los desgloses Tipo 1/2 siguen disponibles («The breakdowns listed above will still be supported for on-Meta metrics such as impressions and link clicks.»). · privacidad: La restricción de edad/género de AdsActionStats es solo para acciones fuera de Facebook; este tipo ocurre en Meta (inferencia).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/). En las listas de video (`video_p25_watched_actions`…) aparece el mismo action_type con otro significado (el del campo).

### `actions_post_engagement` · Interacciones con la publicación (acción)

> post_engagement : Post Engagement

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `actions__post_engagement` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[post_engagement]`; costo: `cost_per_action_type[post_engagement]`.
- **Agregación**: aditiva. Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene.
- **Depende de**: ventana de atribución · tipo de acción: post_engagement · desglose: Tipo en Meta (inferencia por su nombre): los desgloses Tipo 1/2 siguen disponibles («The breakdowns listed above will still be supported for on-Meta metrics such as impressions and link clicks.»). · privacidad: La restricción de edad/género de AdsActionStats es solo para acciones fuera de Facebook; este tipo ocurre en Meta (inferencia).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/). «In this example, `post_engagement` is a sum of `link_click`, `comment`, `like`, and `post_reaction`, where `post_reaction` is the count of all reactions, including likes.» (https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md).

### `actions_page_engagement` · Interacciones con la página (acción)

> page_engagement : Page Engagement

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (acciones (conteo) por ventana): `actions__page_engagement` — derivación: Notación: X[t] = campo `value` (ventana por defecto) del elemento de la lista X (AdsActionStats) cuyo action_type = t. Para el valor monetario: `action_values[page_engagement]`; costo: `cost_per_action_type[page_engagement]`.
- **Agregación**: aditiva. Se suma dentro del mismo action_type y ventana; nunca con tipos que lo contienen o que contiene.
- **Depende de**: ventana de atribución · tipo de acción: page_engagement · desglose: Tipo en Meta (inferencia por su nombre): los desgloses Tipo 1/2 siguen disponibles («The breakdowns listed above will still be supported for on-Meta metrics such as impressions and link clicks.»). · privacidad: La restricción de edad/género de AdsActionStats es solo para acciones fuera de Facebook; este tipo ocurre en Meta (inferencia).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con su tipo agrupado o sus subtipos (doble conteo). · Mezclar ventanas de atribución.
- **Notas**: Prefijos: «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel .» (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/). Agrupado de primer nivel (contiene post_engagement).

### `frecuencia_diaria_maxima` · Frecuencia diaria más alta (pico)

> The average number of times each person saw your ad. This metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights (time_increment=1) · niveles: account, campaign, adset, ad.

- **Fórmula** (veces por persona (en un día)): `frequency` — derivación: El máximo, entre las filas diarias, de la `frequency` que Meta da para cada día. Dice que un día la misma gente vio el anuncio más de N veces en promedio; NO es la frecuencia del periodo, que Meta deduplica sobre el alcance del rango pedido y puede quedar por debajo o por encima de este pico.
- **Agregación**: maximo (estimada por Meta). Es un pico: se toma el valor más alto entre días; no se suma ni se promedia, y no sustituye a la frecuencia del periodo (pídela a Meta para el rango).
- **Depende de**: desglose: una fila por día (time_increment=1)
- **Vigencia**: vigente (v27.0)
- **Trampas**: llamarla «la frecuencia» de la campaña: el periodo puede tener otra · compararla con un umbral pensado para la frecuencia del periodo sin decirlo
- **Notas**: Existe porque pymes-marketing la calculaba con Math.max y la llamaba frecuencia (uso-actual): el glosario le pone su nombre.

### `tasa_conversion_clic` · Tasa de conversión de clics a resultados

> The number of times your ad achieved an outcome, based on the objective and settings you selected.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · niveles: account, campaign, adset, ad.

- **Fórmula** (fracción (0–1)): `results ÷ inline_link_clicks` — derivación: Resultados (`results`) entre clics en el enlace (`inline_link_clicks`), los dos campos de Meta citados en sus entradas. Meta no publica esta razón como campo: es la fracción de clics que terminan en el resultado del objetivo.
- **Agregación**: razon-de-sumas (estimada por Meta). Razón de dos aditivas: se recalcula con sus sumas, nunca se promedia; solo entre filas con el mismo tipo de resultado.
- **Depende de**: ventana de atribución · tipo de acción: el del objetivo
- **Vigencia**: vigente (v27.0)
- **Trampas**: tomar los resultados vacíos como cero (baja la tasa sin que nadie lo diga) · dividir entre cero clics y reportar 0 %
- **Notas**: Existe porque pymes-marketing la calculaba en línea (uso-actual).

## Orgánico (145)

| id | Nombre | Fórmula | Unidad | Clase | Agregación | Vigencia |
|---|---|---|---|---|---|---|
| `page_media_view` | Visualizaciones del contenido de la Página (views) | `page_media_view` | conteo | meta | aditiva | vigente |
| `page_total_media_view_unique` | Espectadores únicos del contenido de la Página (viewers) | `page_total_media_view_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | vigente |
| `page_post_engagements` | Interacciones con las publicaciones de la Página | `page_post_engagements` | conteo | meta | aditiva | vigente |
| `page_total_actions` | Clics en información de contacto y botón de llamada a la acción | `page_total_actions` | conteo | meta | aditiva | vigente |
| `page_views_total` | Visitas al perfil de la Página | `page_views_total` | conteo | meta | aditiva | vigente |
| `page_follows` | Seguidores de la Página (foto) | `page_follows` | cuentas (foto acumulada) | meta | semiaditiva | vigente |
| `page_daily_unfollows_unique` | Cuentas que dejaron de seguir la Página | `page_daily_unfollows_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | vigente |
| `page_fan_adds_by_paid_non_paid_unique` | Cuentas que dieron me gusta a la Página por primera vez (pagado / no pagado) | `page_fan_adds_by_paid_non_paid_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | vigente |
| `page_lifetime_engaged_followers_unique` | Seguidores comprometidos con el video (14 días) | `page_lifetime_engaged_followers_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | vigente |
| `page_video_views` | Reproducciones de 3 segundos de los videos de la Página | `page_video_views` | conteo | meta | aditiva | vigente |
| `page_video_views_paid` | Reproducciones de 3 s de videos promocionados | `page_video_views_paid` | conteo | meta | aditiva | vigente |
| `page_video_views_organic` | Reproducciones de 3 s orgánicas | `page_video_views_organic` | conteo | meta | aditiva | vigente |
| `page_video_complete_views_30s` | Reproducciones de 30 s de los videos de la Página | `page_video_complete_views_30s` | conteo | meta | aditiva | vigente |
| `page_video_view_time` | Tiempo total de reproducción de video de la Página | `page_video_view_time` | milisegundos | meta | aditiva | vigente |
| `post_media_view` | Visualizaciones de la publicación (views) | `post_media_view` | conteo | meta | aditiva | vigente |
| `post_total_media_view_unique` | Espectadores únicos de la publicación (viewers) | `post_total_media_view_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | vigente |
| `post_clicks` | Clics en la publicación (sin generar historia) | `post_clicks` | conteo | meta | aditiva | vigente |
| `post_clicks_by_type` | Clics en la publicación por tipo de consumo | `post_clicks_by_type` | conteo | meta | aditiva | vigente |
| `post_reactions_like_total` | Reacciones 'Me gusta (incluye 'care')' de la publicación | `post_reactions_like_total` | conteo | meta | aditiva | vigente |
| `post_reactions_love_total` | Reacciones 'Me encanta' de la publicación | `post_reactions_love_total` | conteo | meta | aditiva | vigente |
| `post_reactions_wow_total` | Reacciones 'Me asombra' de la publicación | `post_reactions_wow_total` | conteo | meta | aditiva | vigente |
| `post_reactions_haha_total` | Reacciones 'Me divierte' de la publicación | `post_reactions_haha_total` | conteo | meta | aditiva | vigente |
| `post_reactions_sorry_total` | Reacciones 'Me entristece' de la publicación | `post_reactions_sorry_total` | conteo | meta | aditiva | vigente |
| `post_reactions_anger_total` | Reacciones 'Me enoja' de la publicación | `post_reactions_anger_total` | conteo | meta | aditiva | vigente |
| `post_reactions_by_type_total` | Reacciones de la publicación por tipo | `post_reactions_by_type_total` | conteo | meta | aditiva | vigente |
| `post_video_views` | Reproducciones de 3 s del video de la publicación | `post_video_views` | conteo | meta | aditiva | vigente |
| `post_video_views_organic` | Reproducciones de 3 s orgánicas del video | `post_video_views_organic` | conteo | meta | aditiva | vigente |
| `post_video_views_paid` | Reproducciones de 3 s pagadas del video | `post_video_views_paid` | conteo | meta | aditiva | vigente |
| `post_video_view_time` | Tiempo total de reproducción del video | `post_video_view_time` | milisegundos | meta | aditiva | vigente |
| `post_video_avg_time_watched` | Tiempo medio de reproducción del video | `post_video_avg_time_watched` | milisegundos | meta | razon-sin-componentes | vigente |
| `post_video_complete_views_organic` | Reproducciones completas (≥97 %) orgánicas del video | `post_video_complete_views_organic` | conteo | meta | aditiva | vigente |
| `post_video_views_15s` | Reproducciones de 15 s del video | `post_video_views_15s` | conteo | meta | aditiva | vigente |
| `post_video_views_60s_excludes_shorter` | Reproducciones de 60 s del video (solo videos ≥60 s) | `post_video_views_60s_excludes_shorter` | conteo | meta | aditiva | vigente |
| `page_impressions` | Impresiones de la Página (retirada) | `page_impressions` | conteo | meta | aditiva | retirada → `page_media_view` |
| `page_impressions_unique` | Alcance de la Página (retirada) | `page_impressions_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | retirada → `page_total_media_view_unique` |
| `page_impressions_paid` | Impresiones pagadas de la Página (retirada) | `page_impressions_paid` | conteo | meta | aditiva | retirada → `page_media_view` |
| `page_impressions_paid_unique` | Alcance pagado de la Página (retirada) | `page_impressions_paid_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | retirada |
| `page_impressions_viral` | Impresiones virales de la Página (retirada) | `page_impressions_viral` | conteo | meta | aditiva | retirada |
| `page_impressions_viral_unique` | Alcance viral de la Página (retirada) | `page_impressions_viral_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) (en desarrollo) | retirada |
| `page_impressions_nonviral` | Impresiones no virales de la Página (retirada) | `page_impressions_nonviral` | conteo | meta | aditiva | retirada |
| `page_impressions_nonviral_unique` | Alcance no viral de la Página (retirada) | `page_impressions_nonviral_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) (en desarrollo) | retirada |
| `page_posts_impressions` | Impresiones de las publicaciones de la Página (retirada) | `page_posts_impressions` | conteo | meta | aditiva | retirada |
| `page_posts_impressions_unique` | Alcance de las publicaciones de la Página (retirada) | `page_posts_impressions_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | retirada |
| `page_posts_impressions_paid` | Impresiones pagadas de las publicaciones (retirada) | `page_posts_impressions_paid` | conteo | meta | aditiva | retirada |
| `page_posts_impressions_paid_unique` | Alcance pagado de las publicaciones (retirada) | `page_posts_impressions_paid_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | retirada |
| `page_posts_impressions_organic_unique` | Alcance orgánico de las publicaciones (retirada) | `page_posts_impressions_organic_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | retirada |
| `page_posts_served_impressions_organic_unique` | Personas a las que se sirvieron publicaciones (orgánico) (retirada) | `page_posts_served_impressions_organic_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | retirada |
| `page_posts_impressions_viral` | Impresiones virales de las publicaciones (retirada) | `page_posts_impressions_viral` | conteo | meta | aditiva | retirada |
| `page_posts_impressions_viral_unique` | Alcance viral de las publicaciones (retirada) | `page_posts_impressions_viral_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | retirada |
| `page_posts_impressions_nonviral` | Impresiones no virales de las publicaciones (retirada) | `page_posts_impressions_nonviral` | conteo | meta | aditiva | retirada |
| `page_posts_impressions_nonviral_unique` | Alcance no viral de las publicaciones (retirada) | `page_posts_impressions_nonviral_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | retirada |
| `page_video_views_unique` | Espectadores únicos de 3 s de los videos de la Página (retirada) | `page_video_views_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | retirada |
| `post_impressions` | Impresiones de la publicación (retirada) | `post_impressions` | conteo | meta | aditiva | retirada → `post_media_view` |
| `post_impressions_unique` | Alcance de la publicación (retirada) | `post_impressions_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | retirada → `post_total_media_view_unique` |
| `post_impressions_paid` | Impresiones pagadas de la publicación (retirada) | `post_impressions_paid` | conteo | meta | aditiva | retirada → `post_media_view` |
| `post_impressions_paid_unique` | Alcance pagado de la publicación (retirada) | `post_impressions_paid_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | retirada |
| `post_impressions_fan` | Impresiones entre seguidores (retirada) | `post_impressions_fan` | conteo | meta | aditiva | retirada → `post_media_view` |
| `post_impressions_fan_unique` | Alcance entre seguidores (retirada) | `post_impressions_fan_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | retirada |
| `post_impressions_organic` | Impresiones orgánicas de la publicación (retirada) | `post_impressions_organic` | conteo | meta | aditiva | retirada → `post_media_view` |
| `post_impressions_organic_unique` | Alcance orgánico de la publicación (retirada) | `post_impressions_organic_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | retirada |
| `post_impressions_viral` | Impresiones virales de la publicación (retirada) | `post_impressions_viral` | conteo | meta | aditiva (en desarrollo) | retirada |
| `post_impressions_viral_unique` | Alcance viral de la publicación (retirada) | `post_impressions_viral_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) (en desarrollo) | retirada |
| `post_impressions_nonviral` | Impresiones no virales de la publicación (retirada) | `post_impressions_nonviral` | conteo | meta | aditiva (en desarrollo) | retirada |
| `post_impressions_nonviral_unique` | Alcance no viral de la publicación (retirada) | `post_impressions_nonviral_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) (en desarrollo) | retirada |
| `post_video_views_unique` | Espectadores únicos de 3 s del video (retirada) | `post_video_views_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | retirada |
| `post_video_views_organic_unique` | Espectadores únicos de 3 s orgánicos (retirada) | `post_video_views_organic_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | retirada |
| `post_video_views_paid_unique` | Espectadores únicos de 3 s pagados (retirada) | `post_video_views_paid_unique` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | retirada |
| `page_fans` | Personas que dan me gusta a la Página (foto, retirada) | `page_fans` | personas | meta | semiaditiva | retirada → `page_follows` |
| `page_fans_city` | Fans por ciudad (retirada) | `page_fans_city` | personas | meta | semiaditiva | retirada |
| `page_fans_country` | Fans por país (retirada) | `page_fans_country` | personas | meta | semiaditiva | retirada |
| `page_fan_adds` | Nuevos me gusta de la Página (retirada) | `page_fan_adds` | personas | meta | aditiva | retirada |
| `page_fan_adds_unique` | Personas nuevas con me gusta (retirada) | `page_fan_adds_unique` | personas | meta | no-aditiva-deduplicada (estimada) | retirada |
| `page_fan_removes` | Ya no me gusta (retirada) | `page_fan_removes` | personas | meta | aditiva | retirada |
| `page_fan_removes_unique` | Personas que quitaron el me gusta (retirada) | `page_fan_removes_unique` | personas | meta | no-aditiva-deduplicada (estimada) | retirada |
| `page_actions_post_reactions_like_total` | Reacciones 'like' en publicaciones de la Página (estado dudoso) | `page_actions_post_reactions_like_total` | conteo | meta | aditiva | deprecada |
| `page_actions_post_reactions_love_total` | Reacciones 'love' en publicaciones de la Página (estado dudoso) | `page_actions_post_reactions_love_total` | conteo | meta | aditiva | deprecada |
| `page_actions_post_reactions_wow_total` | Reacciones 'wow' en publicaciones de la Página (estado dudoso) | `page_actions_post_reactions_wow_total` | conteo | meta | aditiva | deprecada |
| `page_actions_post_reactions_haha_total` | Reacciones 'haha' en publicaciones de la Página (estado dudoso) | `page_actions_post_reactions_haha_total` | conteo | meta | aditiva | deprecada |
| `page_actions_post_reactions_sorry_total` | Reacciones 'sorry' en publicaciones de la Página (estado dudoso) | `page_actions_post_reactions_sorry_total` | conteo | meta | aditiva | deprecada |
| `page_actions_post_reactions_anger_total` | Reacciones 'anger' en publicaciones de la Página (estado dudoso) | `page_actions_post_reactions_anger_total` | conteo | meta | aditiva | deprecada |
| `page_actions_post_reactions_total` | Reacciones en publicaciones de la Página por tipo (estado dudoso) | `page_actions_post_reactions_total` | conteo | meta | aditiva | deprecada |
| `post_activity_by_action_type` | Historias creadas sobre la publicación por tipo de acción (estado dudoso) | `post_activity_by_action_type` | conteo | meta | aditiva | deprecada |
| `post_activity_by_action_type_unique` | Personas que crearon historias sobre la publicación (estado dudoso) | `post_activity_by_action_type_unique` | personas | meta | no-aditiva-deduplicada (estimada) | deprecada |
| `ig_user_accounts_engaged` | Cuentas que interactuaron | `accounts_engaged` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | vigente |
| `ig_user_comments` | Comentarios (cuenta) | `comments` | conteo | meta | aditiva (en desarrollo) | vigente |
| `ig_user_engaged_audience_demographics` | Demografía de la audiencia que interactuó | `engaged_audience_demographics` | cuentas por segmento | meta | no-aditiva-deduplicada | vigente |
| `ig_user_follows_and_unfollows` | Seguimientos y dejadas de seguir | `follows_and_unfollows` | conteo | meta | aditiva | vigente |
| `ig_user_follower_demographics` | Demografía de los seguidores (foto) | `follower_demographics` | seguidores por segmento | meta | semiaditiva | vigente |
| `ig_user_likes` | Me gusta (cuenta) | `likes` | conteo | meta | aditiva | vigente |
| `ig_user_profile_links_taps` | Toques en los botones de contacto del perfil | `profile_links_taps` | conteo | meta | aditiva | vigente |
| `ig_user_reach` | Alcance de la cuenta (cuentas únicas) | `reach` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | vigente |
| `ig_user_replies` | Respuestas a historias (cuenta) | `replies` | conteo | meta | aditiva | vigente |
| `ig_user_reposts` | Republicaciones (cuenta) | `reposts` | conteo | meta | aditiva | vigente |
| `ig_user_saves` | Guardados (cuenta) | `saves` | conteo | meta | aditiva | vigente |
| `ig_user_shares` | Compartidos (cuenta) | `shares` | conteo | meta | aditiva | vigente |
| `ig_user_total_interactions` | Interacciones totales (cuenta) | `total_interactions` | conteo | meta | aditiva | vigente |
| `ig_user_views` | Visualizaciones (cuenta) | `views` | conteo | meta | aditiva (en desarrollo) | vigente |
| `ig_user_impressions` | Impresiones de la cuenta (retirada) | `impressions` | conteo | meta | aditiva | retirada → `ig_user_views` |
| `ig_user_profile_views` | Visitas al perfil (cuenta, retirada) | `profile_views` | conteo | meta | aditiva | retirada |
| `ig_user_website_clicks` | Clics en el sitio web del perfil (retirada) | `website_clicks` | conteo | no-verificada | aditiva | retirada |
| `ig_user_followers_count` | Seguidores de la cuenta de Instagram (foto) | `followers_count` | cuentas (foto) | meta | semiaditiva | vigente |
| `ig_media_comments` | Comentarios (media) | `comments` | conteo | meta | aditiva | vigente |
| `ig_media_crossposted_views` | Visualizaciones IG+Facebook del reel | `crossposted_views` | conteo | meta | aditiva | vigente |
| `ig_media_facebook_views` | Visualizaciones en Facebook de la media | `facebook_views` | conteo | meta | aditiva | vigente |
| `ig_media_follows` | Seguimientos atribuidos a la media | `follows` | conteo | meta | aditiva | vigente |
| `ig_media_ig_reels_avg_watch_time` | Tiempo medio de reproducción del reel | `ig_reels_avg_watch_time` | tiempo (unidad no indicada por Meta) | meta | razon-sin-componentes | vigente |
| `ig_media_ig_reels_video_view_total_time` | Tiempo total de reproducción del reel | `ig_reels_video_view_total_time` | tiempo (unidad no indicada por Meta) | meta | aditiva (en desarrollo) | vigente |
| `ig_media_likes` | Me gusta (media) | `likes` | conteo | meta | aditiva | vigente |
| `ig_media_link_clicks` | Toques en enlaces de la historia | `link_clicks` | conteo | meta | aditiva | vigente |
| `ig_media_navigation` | Navegación en la historia | `navigation` | conteo | meta | aditiva | vigente |
| `ig_media_profile_activity` | Acciones en el perfil tras la media | `profile_activity` | conteo | meta | aditiva | vigente |
| `ig_media_profile_visits` | Visitas al perfil desde la media | `profile_visits` | conteo | meta | aditiva | vigente |
| `ig_media_reach` | Alcance de la media | `reach` | cuentas únicas | meta | no-aditiva-deduplicada (estimada) | vigente |
| `ig_media_reels_skip_rate` | Tasa de salto del reel (primeros 3 s) | `reels_skip_rate` | porcentaje | meta | estimada-modelada (estimada) (en desarrollo) | vigente |
| `ig_media_replies` | Respuestas a la historia | `replies` | conteo | meta | aditiva | vigente |
| `ig_media_reposts` | Republicaciones de la media | `reposts` | conteo | meta | aditiva | vigente |
| `ig_media_saved` | Guardados de la media | `saved` | conteo | meta | aditiva | vigente |
| `ig_media_shares` | Compartidos de la media | `shares` | conteo | meta | aditiva | vigente |
| `ig_media_total_interactions` | Interacciones totales de la media | `total_interactions` | conteo | meta | aditiva (en desarrollo) | vigente |
| `ig_media_views` | Visualizaciones de la media (Instagram) | `views` | conteo | meta | aditiva (en desarrollo) | vigente |
| `ig_media_total_comments` | Comentarios totales (todas las superficies) | `total_comments` | conteo | meta | aditiva | vigente |
| `ig_media_total_likes` | Me gusta totales (todas las superficies) | `total_likes` | conteo | meta | aditiva | vigente |
| `ig_media_total_views` | Visualizaciones totales (todas las superficies) | `total_views` | conteo | meta | aditiva | vigente |
| `ig_media_impressions` | Impresiones de la media (retirada para media desde el 2-jul-2024) | `impressions` | conteo | meta | aditiva | retirada → `ig_media_views` |
| `ig_media_plays` | Reproducciones del reel (retirada) | `plays` | conteo | no-verificada | aditiva | retirada → `ig_media_views` |
| `ig_media_video_views` | Reproducciones de video (retirada) | `video_views` | conteo | no-verificada | aditiva | retirada |
| `ig_media_engagement` | Engagement de la media (retirada) | `engagement` | conteo | meta | aditiva | retirada → `ig_media_total_interactions` |
| `threads_media_views` | Visualizaciones de la publicación (Threads) | `views` | conteo | meta | aditiva (en desarrollo) | vigente |
| `threads_media_likes` | Me gusta de la publicación (Threads) | `likes` | conteo | meta | aditiva | vigente |
| `threads_media_replies` | Respuestas de la publicación (Threads) | `replies` | conteo | meta | aditiva | vigente |
| `threads_media_reposts` | Republicaciones (Threads) | `reposts` | conteo | meta | aditiva | vigente |
| `threads_media_quotes` | Citas (Threads) | `quotes` | conteo | meta | aditiva | vigente |
| `threads_media_shares` | Compartidos (Threads) | `shares` | conteo | meta | aditiva (en desarrollo) | vigente |
| `threads_user_views` | Visitas al perfil de Threads | `views` | conteo | meta | aditiva | vigente |
| `threads_user_likes` | Me gusta en las publicaciones (Threads, usuario) | `likes` | conteo | meta | aditiva | vigente |
| `threads_user_replies` | Respuestas (Threads, usuario) | `replies` | conteo | meta | aditiva | vigente |
| `threads_user_reposts` | Republicaciones (Threads, usuario) | `reposts` | conteo | meta | aditiva | vigente |
| `threads_user_quotes` | Citas (Threads, usuario) | `quotes` | conteo | meta | aditiva | vigente |
| `threads_user_clicks` | Clics en enlaces compartidos (Threads) | `clicks` | conteo | meta | aditiva | vigente |
| `threads_user_followers_count` | Seguidores en Threads (foto) | `followers_count` | cuentas (foto) | meta | semiaditiva | vigente |
| `threads_user_follower_demographics` | Demografía de seguidores (Threads) | `follower_demographics` | seguidores por segmento | meta | semiaditiva | vigente |
| `seguidores_netos_pagina_fb` | Seguidores netos de la Página en un periodo | `page_follows_fin - page_follows_inicio` | conteo | derivada | aditiva | vigente |
| `tasa_interaccion_ig_media_por_alcance_derivada` | Tasa de interacción por alcance (media de Instagram) | `total_interactions ÷ reach × 100` | porcentaje | derivada | no-aditiva-deduplicada (estimada) (en desarrollo) | vigente |
| `tasa_interaccion_ig_cuenta_por_alcance_derivada` | Tasa de interacción por alcance (cuenta de Instagram, rango) | `total_interactions ÷ reach × 100` | porcentaje | derivada | no-aditiva-deduplicada (estimada) | vigente |
| `tasa_interaccion_pagina_fb_derivada` | Tasa de interacción de la Página por espectadores únicos | `page_post_engagements ÷ page_total_media_view_unique × 100` | porcentaje | derivada | no-aditiva-deduplicada (estimada) | vigente |

### `page_media_view` · Visualizaciones del contenido de la Página (views)

> The number of times your content was played or displayed. Content includes videos, posts, stories and ads.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_media_view` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_media_view` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day.
- **Depende de**: desglose: is_from_ads, is_from_followers · privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas · empalmar la serie con page_impressions (retirada el 15-nov-2025) como si fuera la misma métrica: para fotos, texto e historias views cuenta repeticiones y puede salir más alta · usar is_from_ads como 'pagado vs orgánico' sin decirlo: Meta lo recomienda como sustituto 'substantially similar', no idéntico · confundirla con page_views_total (visitas al perfil de la Página)
- **Notas**: Reemplazo nombrado por Meta de page_impressions y, con el desglose is_from_ads, de page_impressions_paid (a nivel publicación el equivalente es post_media_view). El blog del 15-ago-2025 dice que impressions 'will be replaced by the `views` metric'. Tipo de dato: el valor por día es un entero; con breakdown se devuelve por valor de is_from_ads / is_from_followers.

### `page_total_media_view_unique` · Espectadores únicos del contenido de la Página (viewers)

> The number of total unique media viewers for FB page

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_total_media_view_unique` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (cuentas únicas): `page_total_media_view_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «Metrics generated with the _unique suffix are approximate and may not be 100% accurate.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días · tratarla como el mismo número que page_impressions_unique (alcance): Meta la propone como reemplazo, no dice que sean iguales · sumar entre Páginas para un 'alcance total' de varias Páginas
- **Notas**: Es la métrica 'Viewers' que Meta presenta como reemplazo del alcance: el blog de v25.0 dice 'Viewers metric is intended to replace the legacy reach metric' y lista GET {page-id}/insights/page_total_media_view_unique. Reemplazo nombrado de page_impressions_unique y de page_video_views_unique.

### `page_post_engagements` · Interacciones con las publicaciones de la Página

> The number of times people have engaged with your posts through reactions, comments, shares and more.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_post_engagements` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_post_engagements` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas · olvidar que la referencia dice 'Interactions on Reels are not included.': no cuadra con las interacciones que se ven en Meta Business Suite · las reacciones 'like' incluyen 'care' (nota de Meta en la sección Page Engagement)
- **Notas**: El Centro de ayuda (Insights on your Facebook Page) define 'Engagement: The number of reactions, comments, shares and clicks on your posts.'; la API dice 'reactions, comments, shares and more'. No hay desglose por tipo en la API vigente.

### `page_total_actions` · Clics en información de contacto y botón de llamada a la acción

> The number of clicks on your Page's contact info and call-to-action button.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_total_actions` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_total_actions` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas

### `page_views_total` · Visitas al perfil de la Página

> The number of times a Page's profile has been viewed by logged in and logged out people.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_views_total` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_views_total` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas · confundir 'Page views' (visitas al perfil) con 'views' del contenido (page_media_view)
- **Notas**: El Centro de ayuda lo confirma: 'Page views are the number of times a Page's profile has been viewed by people, including people who are logged into Facebook and those who aren't.' (facebook.com/help/274400362581037).

### `page_follows` · Seguidores de la Página (foto)

> The number of followers of your Facebook Page or profile. This is calculated as the number of follows minus the number of unfollows over the lifetime of your Facebook Page or profile.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_follows` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (cuentas (foto acumulada)): `page_follows` — citada: «This is calculated as the number of follows minus the number of unfollows over the lifetime of your Facebook Page or profile.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Agregación**: semiaditiva. FOTO: es el total acumulado de por vida (follows − unfollows) al cierre de cada día. No se suma en el tiempo: para un periodo se toma el último valor. Entre Páginas la suma cuenta dos veces a quien sigue varias.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar los valores diarios de page_follows · promediar la foto diaria como 'seguidores del mes' · empalmar con page_fans (me gusta de la Página), retirada el 15-nov-2025: Meta la nombra como alternativa, pero seguir y dar me gusta no son lo mismo
- **Notas**: Reemplazo nombrado de page_fans ('page_fans (Alternative: page_follows)'). Para el crecimiento neto de un periodo ver la ficha seguidores_netos_pagina_fb.

### `page_daily_unfollows_unique` · Cuentas que dejaron de seguir la Página

> The number of Meta Accounts that unfollowed your Page in the selected time period. This metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_daily_unfollows_unique` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (cuentas únicas): `page_daily_unfollows_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta cuentas únicas y Meta la marca como estimada. Los valores week y days_28 son ventanas móviles. Sumar los diarios es aproximado (una cuenta puede dejar de seguir, volver a seguir y dejar de nuevo); preferir el valor de Meta para la ventana. Meta: «This metric is estimated.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días · sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas
- **Notas**: Su par de altas (page_daily_follows / page_daily_follows_unique) aparece en la referencia con descripción literal 'Not defined': no se ficha (ver huecos).

### `page_fan_adds_by_paid_non_paid_unique` · Cuentas que dieron me gusta a la Página por primera vez (pagado / no pagado)

> The number of Accounts Center accounts that liked your Page for the first time, broken down based on whether the Page like was attributed to paid or organic content. This metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_fan_adds_by_paid_non_paid_unique` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (cuentas únicas): `page_fan_adds_by_paid_non_paid_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuentas únicas y estimadas; desglose pagado/orgánico. No recalcular desde filas: usar el valor de Meta por día. Meta: «This metric is estimated.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días · sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas
- **Notas**: Métrica de 'me gusta' (fans). Las demás métricas de fans se retiraron el 15-nov-2025 y esta no aparece en esa lista, pero la referencia v27 la sigue listando: tratar con cautela.

### `page_lifetime_engaged_followers_unique` · Seguidores comprometidos con el video (14 días)

> Someone who follows your Page and who has, in the past 14 days, watched one or more of your live or previously recorded videos for at least 1 minute and/or interacted with your video content at least once, via a comment, share, reaction or like.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_lifetime_engaged_followers_unique` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (cuentas únicas): `page_lifetime_engaged_followers_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta personas únicas (sufijo _unique) en una ventana de 14 días: no se suma ni se recalcula. Meta: «Metrics generated with the _unique suffix are approximate and may not be 100% accurate.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: la referencia no le asigna period: no asumir day · la descripción define a la persona contada, no el periodo de la cifra
- **Notas**: La referencia deja vacía la columna 'Values for period'.

### `page_video_views` · Reproducciones de 3 segundos de los videos de la Página

> The number of times your Page's videos played for at least 3 seconds, or for nearly their total length if they're shorter than 3 seconds. During a single instance of a video playing, we'll exclude any time spent replaying the video.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_video_views` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_video_views` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas
- **Notas**: Centro de ayuda: '3-second video views' con la misma definición. Sigue vigente tras la retirada de los 'viewers' de 3 s (page_video_views_unique).

### `page_video_views_paid` · Reproducciones de 3 s de videos promocionados

> The number of times your Page's promoted videos played for at least 3 seconds, or for nearly their total length if they're shorter than 3 seconds. For each impression of a video, we'll count video views separately and exclude any time spent replaying the video.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_video_views_paid` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_video_views_paid` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas

### `page_video_views_organic` · Reproducciones de 3 s orgánicas

> The number of times your Page's videos played for at least 3 seconds, or for nearly their total length if they're shorter than 3 seconds, by organic reach. During a single instance of a video playing, we'll exclude any time spent replaying the video.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_video_views_organic` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_video_views_organic` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas

### `page_video_complete_views_30s` · Reproducciones de 30 s de los videos de la Página

> The number of times your Page's videos played for at least 30 seconds, or for nearly their total length if they're shorter than 30 seconds. During a single instance of a video playing, we'll exclude any time spent replaying the video.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_video_complete_views_30s` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_video_complete_views_30s` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas

### `page_video_view_time` · Tiempo total de reproducción de video de la Página

> The total time, in milliseconds, people viewed your Page's video.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_video_view_time` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (milisegundos): `page_video_view_time` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas

### `post_media_view` · Visualizaciones de la publicación (views)

> The number of times your content was played or displayed. Content includes videos, posts, stories and ads.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_media_view` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_media_view` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas.
- **Depende de**: desglose: is_from_ads, is_from_followers · privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · empalmar con post_impressions (retirada el 15-nov-2025) como si fuera la misma serie
- **Notas**: Reemplazo nombrado de post_impressions; con desglose is_from_ads sustituye a post_impressions_paid y post_impressions_organic, y con is_from_followers a post_impressions_fan.

### `post_total_media_view_unique` · Espectadores únicos de la publicación (viewers)

> The number of total unique media viewers for FB post

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_total_media_view_unique` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (cuentas únicas): `post_total_media_view_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuentas únicas de por vida de la publicación: no se suman entre publicaciones (una persona que vio dos posts cuenta dos veces) ni se derivan del alcance de la Página. Meta: «Metrics generated with the _unique suffix are approximate and may not be 100% accurate.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar los viewers de las publicaciones para obtener los de la Página · tratarla como idéntica a post_impressions_unique
- **Notas**: Reemplazo nombrado de post_impressions_unique y de post_video_views_unique (blog v25.0).

### `post_clicks` · Clics en la publicación (sin generar historia)

> The number of times people clicked on anywhere in your posts without generating a story.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_clicks` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_clicks` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas

### `post_clicks_by_type` · Clics en la publicación por tipo de consumo

> The number of times people clicked on anywhere in your posts without generating a story, by consumption type.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_clicks_by_type` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_clicks_by_type` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas.
- **Depende de**: desglose: tipo de consumo (claves del objeto devuelto) · privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · sumar todas las claves y compararlo con post_clicks sin verificar que cuadren

### `post_reactions_like_total` · Reacciones 'Me gusta (incluye 'care')' de la publicación

> Total "like" reactions of a post.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_reactions_like_total` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_reactions_like_total` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · la cuenta 'like' incluye 'care' (nota de Meta)

### `post_reactions_love_total` · Reacciones 'Me encanta' de la publicación

> Total "love" reactions of a post.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_reactions_love_total` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_reactions_love_total` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas

### `post_reactions_wow_total` · Reacciones 'Me asombra' de la publicación

> Total "wow" reactions of a post.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_reactions_wow_total` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_reactions_wow_total` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas

### `post_reactions_haha_total` · Reacciones 'Me divierte' de la publicación

> Total "haha" reactions of a post.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_reactions_haha_total` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_reactions_haha_total` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas

### `post_reactions_sorry_total` · Reacciones 'Me entristece' de la publicación

> Total "sad" reactions of a post.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_reactions_sorry_total` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_reactions_sorry_total` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas

### `post_reactions_anger_total` · Reacciones 'Me enoja' de la publicación

> Total "anger" reactions of a post.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_reactions_anger_total` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_reactions_anger_total` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas

### `post_reactions_by_type_total` · Reacciones de la publicación por tipo

> Total post reactions by type.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_reactions_by_type_total` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_reactions_by_type_total` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas.
- **Depende de**: desglose: tipo de reacción (claves del objeto devuelto) · privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas

### `post_video_views` · Reproducciones de 3 s del video de la publicación

> The number of times your videos played for at least 3 seconds, or for nearly their total length if they're shorter than 3 seconds. During a single instance of a video playing, we'll exclude any time spent replaying the video. This includes live views.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_video_views` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_video_views` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas. Con period=day el valor es del día y se suma entre días.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · incluye vistas en directo ('This includes live views.')

### `post_video_views_organic` · Reproducciones de 3 s orgánicas del video

> The number of times your videos played for at least 3 seconds, or for nearly their total length if they're shorter than 3 seconds, by organic reach. During a single instance of a video playing, we'll exclude any time spent replaying the video.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_video_views_organic` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_video_views_organic` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas. Con period=day se suma entre días.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas

### `post_video_views_paid` · Reproducciones de 3 s pagadas del video

> The number of times your promoted videos played for at least 3 seconds, or for nearly their total length if they're shorter than 3 seconds. For each impression of a video, we'll count video views separately and exclude any time spent replaying the video.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_video_views_paid` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_video_views_paid` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas. Con period=day se suma entre días.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas

### `post_video_view_time` · Tiempo total de reproducción del video

> The total time, in milliseconds, your videos played, including videos played for less than 3 seconds and replays. Returns 0 for reshared videos.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_video_view_time` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (milisegundos): `post_video_view_time` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas. Con period=day se suma entre días.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · devuelve 0 en videos compartidos de otra Página ('Returns 0 for reshared videos.')

### `post_video_avg_time_watched` · Tiempo medio de reproducción del video

> The average time, in milliseconds, people viewed your videos. Only available for videos created after August 25th 2016. Returns 0 for reshared videos.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_video_avg_time_watched` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (milisegundos): `post_video_avg_time_watched` — derivación: Meta la da ya calculada y no publica su denominador en la referencia. El Centro de ayuda define para reels 'Average watch time … This equals watch time divided by the number of initial views.', pero el número de vistas iniciales no se expone como métrica de la API, así que no se puede recalcular.
- **Agregación**: razon-sin-componentes. Una razón o un promedio que Meta da ya calculado sin publicar sus componentes: no se suma ni se promedia entre filas, y sin componentes no se recalcula: se pide a Meta en el nivel. (Revisión ciega 2026-12-04.)
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: promediar los promedios de varios videos · devuelve 0 en videos compartidos · solo existe para videos creados después del 25-ago-2016

### `post_video_complete_views_organic` · Reproducciones completas (≥97 %) orgánicas del video

> The number of times your videos played from the beginning to 97%, or more, of its length, by organic reach. During a single instance of a video playing, we'll exclude any time spent replaying the video. Returns 0 for reshared videos.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_video_complete_views_organic` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_video_complete_views_organic` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas

### `post_video_views_15s` · Reproducciones de 15 s del video

> The number of times your videos played for at least 15 seconds, or for nearly their total length if they're shorter than 15 seconds. During a single instance of a video playing, we'll exclude any time spent replaying the video.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_video_views_15s` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_video_views_15s` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas

### `post_video_views_60s_excludes_shorter` · Reproducciones de 60 s del video (solo videos ≥60 s)

> The number of times your videos played for at least 60 seconds. This metric is counted only for videos that are 60 seconds or longer. During a single instance of a video playing, we'll exclude any time spent replaying the video.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_video_views_60s_excludes_shorter` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_video_views_60s_excludes_shorter` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas. Con period=day se suma entre días.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas

### `page_impressions` · Impresiones de la Página (retirada)

> The number of times any content from your Page or about your Page entered a person's screen. This includes posts, stories, ads, as well other content or information on your Page.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_impressions` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_impressions` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day. (Aplica solo a datos históricos extraídos antes de la retirada.)
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde 2025-11-15 (todas las versiones); reemplazo `page_media_view` — «On November 15, 2025, the following Facebook Page Insights metrics were deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics. … page_impressions* (Alternative: page_media_view)» <https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics.md>
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas · unir la serie vieja (impressions) con la nueva (media_view) en una sola columna sin marcar el corte del 15-nov-2025
- **Notas**: Comparabilidad: Meta no dice en developers.facebook.com que views e impressions sean comparables ni que no lo sean. El blog de creadores de Meta (14-nov-2024) dice: 'For Stories, photo or text posts, Views will replace Impressions. For these non-video formats, Views are calculated as the number of times they appear on a person’s screen, including repeat views.' y 'This means you may notice your Views are higher than your previous impression counts.' Para el desglose pagado/orgánico, el blog de v25.0 recomienda page_media_view/post_media_view como métricas 'which provide substantially similar insights'.

### `page_impressions_unique` · Alcance de la Página (retirada)

> Deprecated above Graph API v25: The number of people who had any content from your Page or about your Page enter their screen. This includes posts, check-ins, ads, social information from people who interact with your Page and more. This metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_impressions_unique` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (cuentas únicas): `page_impressions_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «This metric is estimated.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25'; reemplazo `page_total_media_view_unique` — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. … page_impressions_unique (use page_total_media_view_unique to get total unique views on a page's media, and page_media_view to get breakdowns between paid and organic reach on a page's media)» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días · la referencia avisa: 'Total page reach may not always be exactly equal to the sum of paid and non-paid unique values.'
- **Notas**: El blog de v25.0 la agrupa en 'Post/Page Reach' y recomienda page_total_media_view_unique. Fechas contradictorias en Meta: la página de métricas deprecadas dice 'By June 15, 2025', la guía de Page Insights dice 'By June 15, 2026', el blog de v25 dice 'In June 2026' y el changelog de v25 dice al lanzarse v26.0 (29-jul-2026). La v27 confirma que el alcance de video se retiró 'with Graph API v26.0'. Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `page_impressions_paid` · Impresiones pagadas de la Página (retirada)

> The number of times any post or story content from your Page or about your Page entered a person's screen through paid distribution such as an ad.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_impressions_paid` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_impressions_paid` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day. (Aplica solo a datos históricos extraídos antes de la retirada.)
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde 2025-11-15 (todas las versiones); reemplazo `page_media_view` — «On November 15, 2025, the following Facebook Page Insights metrics were deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics. … page_impressions_paid* (Alternative: page_media_view with is_from_ads breakdown)» <https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics.md>
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas · unir la serie vieja (impressions) con la nueva (media_view) en una sola columna sin marcar el corte del 15-nov-2025
- **Notas**: Reemplazo: page_media_view con desglose is_from_ads. Comparabilidad: Meta no dice en developers.facebook.com que views e impressions sean comparables ni que no lo sean. El blog de creadores de Meta (14-nov-2024) dice: 'For Stories, photo or text posts, Views will replace Impressions. For these non-video formats, Views are calculated as the number of times they appear on a person’s screen, including repeat views.' y 'This means you may notice your Views are higher than your previous impression counts.' Para el desglose pagado/orgánico, el blog de v25.0 recomienda page_media_view/post_media_view como métricas 'which provide substantially similar insights'.

### `page_impressions_paid_unique` · Alcance pagado de la Página (retirada)

> The number of Accounts Center accounts that saw your ads at least once. Reach is different from impressions, which may include multiple views of your ads by the same Accounts Center accounts. This metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_impressions_paid_unique` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (cuentas únicas): `page_impressions_paid_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «This metric is estimated.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … page_impressions_paid_unique» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta. Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `page_impressions_viral` · Impresiones virales de la Página (retirada)

> The number of times any content from your Page or about your Page entered a person's screen with social information attached. Social information displays when a person's friend interacted with you Page or post. This includes when someone's friend likes or follows your Page, engages with a post, shares a photo of your Page and checks into your Page.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_impressions_viral` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_impressions_viral` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day. (Aplica solo a datos históricos extraídos antes de la retirada.)
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde 2025-11-15 (todas las versiones) — «On November 15, 2025, the following Facebook Page Insights metrics were deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics. … page_impressions_viral» <https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics.md>
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta.

### `page_impressions_viral_unique` · Alcance viral de la Página (retirada)

> This metric counts reach from the organic or paid distribution of your Facebook Page and Page content when they were shown with social information attached. Social information will be shown on Feed after someone has interacted with your Page, post or story. Reach is only counted once if it occurs from both organic and paid distribution. This metric is estimated. This metric is estimated and in development.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_impressions_viral_unique` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (cuentas únicas): `page_impressions_viral_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta) (en desarrollo según Meta: no comparar contra el pasado). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «This metric is estimated.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … page_impressions_viral_unique» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta. Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `page_impressions_nonviral` · Impresiones no virales de la Página (retirada)

> The number of times any content from your Page entered a person's screen. This does not include content created about your Page with social information attached. Social information displays when a person's friend interacted with you Page or post. This includes when someone's friend likes or follows your Page, engages with a post, shares a photo of your Page and checks into your Page.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_impressions_nonviral` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_impressions_nonviral` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day. (Aplica solo a datos históricos extraídos antes de la retirada.)
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde 2025-11-15 (todas las versiones) — «On November 15, 2025, the following Facebook Page Insights metrics were deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics. … page_impressions_nonviral» <https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics.md>
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta.

### `page_impressions_nonviral_unique` · Alcance no viral de la Página (retirada)

> This metric counts reach from the organic or paid distribution of your Facebook Page and Page content, excluding when they were shown with social information attached. Social information will be shown on Feed after someone has interacted with your Page, post or story. Reach is only counted once if it occurs from both organic and paid distribution. This metric is estimated. This metric is estimated and in development.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_impressions_nonviral_unique` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (cuentas únicas): `page_impressions_nonviral_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta) (en desarrollo según Meta: no comparar contra el pasado). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «This metric is estimated.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … page_impressions_nonviral_unique» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta. Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `page_posts_impressions` · Impresiones de las publicaciones de la Página (retirada)

> The number of times your Page's posts entered a person's screen. Posts include statuses, photos, links, videos and more.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_posts_impressions` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_posts_impressions` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day. (Aplica solo a datos históricos extraídos antes de la retirada.)
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … page_posts_impressions» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta. Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `page_posts_impressions_unique` · Alcance de las publicaciones de la Página (retirada)

> The number of people who had any of your Page's posts enter their screen. Posts include statuses, photos, links, videos and more.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_posts_impressions_unique` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (cuentas únicas): `page_posts_impressions_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «Metrics generated with the _unique suffix are approximate and may not be 100% accurate.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … page_posts_impressions_unique» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta. Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `page_posts_impressions_paid` · Impresiones pagadas de las publicaciones (retirada)

> The number of times your Facebook Page and Page content was on screen, attributed to your ads.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_posts_impressions_paid` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_posts_impressions_paid` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day. (Aplica solo a datos históricos extraídos antes de la retirada.)
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … page_posts_impressions_paid» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta. Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `page_posts_impressions_paid_unique` · Alcance pagado de las publicaciones (retirada)

> The number of Accounts Center accounts that saw any posts from your Page at least once, attributed to your ads.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_posts_impressions_paid_unique` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (cuentas únicas): `page_posts_impressions_paid_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «Metrics generated with the _unique suffix are approximate and may not be 100% accurate.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … page_posts_impressions_paid_unique» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta. Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `page_posts_impressions_organic_unique` · Alcance orgánico de las publicaciones (retirada)

> The number of people who had any of your Page's posts enter their screen through unpaid distribution.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_posts_impressions_organic_unique` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (cuentas únicas): `page_posts_impressions_organic_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «Metrics generated with the _unique suffix are approximate and may not be 100% accurate.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … page_posts_impressions_organic_unique» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta. Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `page_posts_served_impressions_organic_unique` · Personas a las que se sirvieron publicaciones (orgánico) (retirada)

> The number of people who were served your Page's posts in their Feed whether it entered their screen or not. Posts include statuses, photos, links, videos and more.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_posts_served_impressions_organic_unique` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (cuentas únicas): `page_posts_served_impressions_organic_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «Metrics generated with the _unique suffix are approximate and may not be 100% accurate.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … page_posts_served_impressions_organic_unique» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta. Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `page_posts_impressions_viral` · Impresiones virales de las publicaciones (retirada)

> The number of times your Page's posts entered a person's screen with social information attached. Social information displays when a person's friend interacted with you Page or post. This includes when someone's friend likes or follows your Page, engages with a post, shares a photo of your Page and checks into your Page.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_posts_impressions_viral` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_posts_impressions_viral` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day. (Aplica solo a datos históricos extraídos antes de la retirada.)
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … page_posts_impressions_viral» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta. Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `page_posts_impressions_viral_unique` · Alcance viral de las publicaciones (retirada)

> The number of people who had any of your Page's posts enter their screen with social information attached. As a form of organic distribution, social information displays when a person's friend interacted with you Page or post. This includes when someone's friend likes or follows your Page, engages with a post, shares a photo of your Page and checks into your Page.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_posts_impressions_viral_unique` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (cuentas únicas): `page_posts_impressions_viral_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «Metrics generated with the _unique suffix are approximate and may not be 100% accurate.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … page_posts_impressions_viral_unique» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta. Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `page_posts_impressions_nonviral` · Impresiones no virales de las publicaciones (retirada)

> The number of times your Page's posts entered a person's screen. This does not include content created about your Page with social information attached. Social information displays when a person's friend interacted with you Page or post. This includes when someone's friend likes or follows your Page, engages with a post, shares a photo of your Page and checks into your Page.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_posts_impressions_nonviral` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_posts_impressions_nonviral` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day. (Aplica solo a datos históricos extraídos antes de la retirada.)
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … page_posts_impressions_nonviral» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta. Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `page_posts_impressions_nonviral_unique` · Alcance no viral de las publicaciones (retirada)

> The number of people who had any posts by your Page enter their screen. This does not include content created about your Page with social information attached. As a form of organic distribution, social information displays when a person's friend interacted with you Page or post. This includes when someone's friend likes or follows your Page, engages with a post, shares a photo of your Page and checks into your Page.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_posts_impressions_nonviral_unique` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (cuentas únicas): `page_posts_impressions_nonviral_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «Metrics generated with the _unique suffix are approximate and may not be 100% accurate.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … page_posts_impressions_nonviral_unique» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta. Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `page_video_views_unique` · Espectadores únicos de 3 s de los videos de la Página (retirada)

> Deprecated above Graph API v25: The number of people who viewed your Page's videos for at least 3 seconds, or for nearly their total length if they're shorter than 3 seconds. During a single instance of a video playing, we'll exclude any time spent replaying the video.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_video_views_unique` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (cuentas únicas): `page_video_views_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «Metrics generated with the _unique suffix are approximate and may not be 100% accurate.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … page_video_views_unique» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días
- **Notas**: El blog de v25.0 ('3-second Viewers Metrics Deprecation') recomienda 'GET {page-id}/insights/page_total_media_view_unique' en su lugar. No son equivalentes: la vieja contaba personas con ≥3 s de video; la nueva, espectadores únicos de todo el contenido. Meta no nombra reemplazo en la cita: sin reemplazo nombrado (revisión ciega 2026-12-04). Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `post_impressions` · Impresiones de la publicación (retirada)

> Deprecated above Graph API v25: The number of times your Page's post entered a person's screen. Posts include statuses, photos, links, videos and more.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_impressions` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_impressions` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas. (Aplica solo a datos históricos extraídos antes de la retirada.)
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde 2025-11-15 (todas las versiones); reemplazo `post_media_view` — «On November 15, 2025, the following Facebook Page Insights metrics were deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics. … post_impressions* (Alternative: post_media_view)» <https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics.md>
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · unir la serie vieja (impressions) con la nueva (media_view) en una sola columna sin marcar el corte del 15-nov-2025
- **Notas**: Comparabilidad: Meta no dice en developers.facebook.com que views e impressions sean comparables ni que no lo sean. El blog de creadores de Meta (14-nov-2024) dice: 'For Stories, photo or text posts, Views will replace Impressions. For these non-video formats, Views are calculated as the number of times they appear on a person’s screen, including repeat views.' y 'This means you may notice your Views are higher than your previous impression counts.' Para el desglose pagado/orgánico, el blog de v25.0 recomienda page_media_view/post_media_view como métricas 'which provide substantially similar insights'.

### `post_impressions_unique` · Alcance de la publicación (retirada)

> Deprecated above Graph API v25: The number of people who had your Page's post enter their screen. Posts include statuses, photos, links, videos and more. This metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_impressions_unique` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (cuentas únicas): `post_impressions_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «This metric is estimated.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25'; reemplazo `post_total_media_view_unique` — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. … post_impressions_unique (use post_total_media_view_unique to get total unique views on a page post media, and post_media_view to get breakdowns between paid and organic reach on a page post's media)» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `post_impressions_paid` · Impresiones pagadas de la publicación (retirada)

> The number of times your Page content was on screen, attributed to your ads.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_impressions_paid` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_impressions_paid` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas. (Aplica solo a datos históricos extraídos antes de la retirada.)
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde 2025-11-15 (todas las versiones); reemplazo `post_media_view` — «On November 15, 2025, the following Facebook Page Insights metrics were deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics. … post_impressions_paid* (Alternative: post_media_view with is_from_ads breakdown)» <https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics.md>
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · unir la serie vieja (impressions) con la nueva (media_view) en una sola columna sin marcar el corte del 15-nov-2025
- **Notas**: Reemplazo: post_media_view con desglose is_from_ads. Comparabilidad: Meta no dice en developers.facebook.com que views e impressions sean comparables ni que no lo sean. El blog de creadores de Meta (14-nov-2024) dice: 'For Stories, photo or text posts, Views will replace Impressions. For these non-video formats, Views are calculated as the number of times they appear on a person’s screen, including repeat views.' y 'This means you may notice your Views are higher than your previous impression counts.' Para el desglose pagado/orgánico, el blog de v25.0 recomienda page_media_view/post_media_view como métricas 'which provide substantially similar insights'.

### `post_impressions_paid_unique` · Alcance pagado de la publicación (retirada)

> The number of Accounts Center accounts that saw your post at least once, attributed to your ads. This metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_impressions_paid_unique` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (cuentas únicas): `post_impressions_paid_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «This metric is estimated.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … post_impressions_paid_unique» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta. Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `post_impressions_fan` · Impresiones entre seguidores (retirada)

> The number of times your Page content was on screen for accounts that followed or liked your Page.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_impressions_fan` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_impressions_fan` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas. (Aplica solo a datos históricos extraídos antes de la retirada.)
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde 2025-11-15 (todas las versiones); reemplazo `post_media_view` — «On November 15, 2025, the following Facebook Page Insights metrics were deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics. … post_impressions_fan* (Alternative: post_media_view with is_from_followers breakdown)» <https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics.md>
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · unir la serie vieja (impressions) con la nueva (media_view) en una sola columna sin marcar el corte del 15-nov-2025
- **Notas**: Reemplazo: post_media_view con desglose is_from_followers. Comparabilidad: Meta no dice en developers.facebook.com que views e impressions sean comparables ni que no lo sean. El blog de creadores de Meta (14-nov-2024) dice: 'For Stories, photo or text posts, Views will replace Impressions. For these non-video formats, Views are calculated as the number of times they appear on a person’s screen, including repeat views.' y 'This means you may notice your Views are higher than your previous impression counts.' Para el desglose pagado/orgánico, el blog de v25.0 recomienda page_media_view/post_media_view como métricas 'which provide substantially similar insights'.

### `post_impressions_fan_unique` · Alcance entre seguidores (retirada)

> Deprecated above Graph API v25: The number of Meta Accounts that followed or liked your Page. This metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_impressions_fan_unique` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (cuentas únicas): `post_impressions_fan_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «This metric is estimated.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … post_impressions_fan_unique» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta. Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `post_impressions_organic` · Impresiones orgánicas de la publicación (retirada)

> The number of times your Page content was on screen through organic distribution.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_impressions_organic` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_impressions_organic` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas. (Aplica solo a datos históricos extraídos antes de la retirada.)
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde 2025-11-15 (todas las versiones); reemplazo `post_media_view` — «On November 15, 2025, the following Facebook Page Insights metrics were deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics. … post_impressions_organic* (Alternative: post_media_view with is_from_ads breakdown)» <https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics.md>
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · unir la serie vieja (impressions) con la nueva (media_view) en una sola columna sin marcar el corte del 15-nov-2025
- **Notas**: Reemplazo: post_media_view con desglose is_from_ads (el valor no-anuncio). Comparabilidad: Meta no dice en developers.facebook.com que views e impressions sean comparables ni que no lo sean. El blog de creadores de Meta (14-nov-2024) dice: 'For Stories, photo or text posts, Views will replace Impressions. For these non-video formats, Views are calculated as the number of times they appear on a person’s screen, including repeat views.' y 'This means you may notice your Views are higher than your previous impression counts.' Para el desglose pagado/orgánico, el blog de v25.0 recomienda page_media_view/post_media_view como métricas 'which provide substantially similar insights'.

### `post_impressions_organic_unique` · Alcance orgánico de la publicación (retirada)

> Deprecated above Graph API v25: This metric counts reach from the organic distribution of your Facebook content, including posts, stories and ads. Reach from shares is counted towards organic content only. This includes cases where your content is shared as a story or repost. This metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_impressions_organic_unique` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (cuentas únicas): `post_impressions_organic_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «This metric is estimated.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … post_impressions_organic_unique» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta. Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `post_impressions_viral` · Impresiones virales de la publicación (retirada)

> The number of times your Page content was on screen with social information attached. Social information is shown on Feed after someone interacts with your Page, post or story. This metric is in development.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_impressions_viral` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_impressions_viral` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva (en desarrollo según Meta: no comparar contra el pasado). Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas. (Aplica solo a datos históricos extraídos antes de la retirada.)
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde 2025-11-15 (todas las versiones) — «On November 15, 2025, the following Facebook Page Insights metrics were deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics. … post_impressions_viral» <https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics.md>
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta.

### `post_impressions_viral_unique` · Alcance viral de la publicación (retirada)

> This metric counts reach when your Facebook content was shared as a repost or story. Reach from shares only counts towards organic distribution. This metric is estimated and in development.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_impressions_viral_unique` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (cuentas únicas): `post_impressions_viral_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta) (en desarrollo según Meta: no comparar contra el pasado). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «This metric is estimated.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … post_impressions_viral_unique» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta. Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `post_impressions_nonviral` · Impresiones no virales de la publicación (retirada)

> The number of times your Page content was on screen, excluding when your content was shown with social information attached. Social information is shown on Feed after someone interacts with your Page, post or story. This metric is in development.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_impressions_nonviral` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_impressions_nonviral` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva (en desarrollo según Meta: no comparar contra el pasado). Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas. (Aplica solo a datos históricos extraídos antes de la retirada.)
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde 2025-11-15 (todas las versiones) — «On November 15, 2025, the following Facebook Page Insights metrics were deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics. … post_impressions_nonviral» <https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics.md>
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta.

### `post_impressions_nonviral_unique` · Alcance no viral de la publicación (retirada)

> Deprecated above Graph API v25: This metric counts reach from the organic or paid distribution of your Page content, excluding when your content was shown with social information attached. Social information is shown on Feed after someone interacts with your Page, post or story. Reach is only counted once if it occurs from both organic and paid distribution. This metric is estimated and in development.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_impressions_nonviral_unique` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (cuentas únicas): `post_impressions_nonviral_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta) (en desarrollo según Meta: no comparar contra el pasado). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «This metric is estimated.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … post_impressions_nonviral_unique» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días · no hay reemplazo nombrado por Meta: la serie se corta; no inventar continuidad
- **Notas**: La referencia v27 todavía la lista; la llamada devuelve error de métrica inválida según el changelog. Sin reemplazo nombrado por Meta. Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `post_video_views_unique` · Espectadores únicos de 3 s del video (retirada)

> Deprecated above Graph API v25: The number of people who viewed your videos for at least 3 seconds, or for nearly their total length if they're shorter than 3 seconds. During a single instance of a video playing, we'll exclude any time spent replaying the video.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_video_views_unique` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (cuentas únicas): `post_video_views_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «Metrics generated with the _unique suffix are approximate and may not be 100% accurate.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … post_video_views_unique» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días
- **Notas**: El blog de v25.0 recomienda post_total_media_view_unique en su lugar. No equivalentes (3 s vs. cualquier visualización). Meta no nombra reemplazo en la cita: sin reemplazo nombrado (revisión ciega 2026-12-04). Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `post_video_views_organic_unique` · Espectadores únicos de 3 s orgánicos (retirada)

> The number of people who viewed your videos for at least 3 seconds, or for nearly their total length if they're shorter than 3 seconds, by organic reach. During a single instance of a video playing, we'll exclude any time spent replaying the video.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_video_views_organic_unique` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (cuentas únicas): `post_video_views_organic_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «Metrics generated with the _unique suffix are approximate and may not be 100% accurate.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … post_video_views_organic_unique» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días
- **Notas**: Para el desglose pagado/orgánico de los viewers de 3 s, el blog de v25.0 recomienda post_media_view, 'which provide substantially similar insights'. Ojo: post_media_view cuenta veces, no personas. Meta no nombra reemplazo en la cita: sin reemplazo nombrado (revisión ciega 2026-12-04). Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `post_video_views_paid_unique` · Espectadores únicos de 3 s pagados (retirada)

> The number of people who viewed your promoted videos for at least 3 seconds, or for nearly their total length if they're shorter than 3 seconds. For each impression of a video, we'll count video views separately and exclude any time spent replaying the video.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_video_views_paid_unique` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (cuentas únicas): `post_video_views_paid_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «Metrics generated with the _unique suffix are approximate and may not be 100% accurate.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde v26.0 (2026-07-29, todas las versiones); la referencia v27 dice 'Deprecated above Graph API v25' — «When v26.0 is released later this year, page reach, page post reach, video impressions, and story impressions metrics listed below will be deprecated. Once deprecated, these metrics will return an error if requested using any API version. Alternative metrics are listed in parenthesis. If a metric has no alternative, data that the metric would normally return will no longer be available upon deprecation. … post_video_views_paid_unique» <https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md>
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días
- **Notas**: Igual que post_video_views_organic_unique: el sustituto que propone Meta cuenta veces, no personas. Meta no nombra reemplazo en la cita: sin reemplazo nombrado (revisión ciega 2026-12-04). Fechas en conflicto entre páginas de Meta: la de métricas deprecadas dice «By June 15, 2025»; el changelog v25 dice «when v26.0 is released» (lanzamiento 2026-07-29). Se toma v26.0 y se declara el conflicto.

### `page_fans` · Personas que dan me gusta a la Página (foto, retirada)

> The total number of people who have liked your Page.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_fans` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (personas): `page_fans` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: semiaditiva. FOTO acumulada de personas con me gusta al cierre del día: no se suma en el tiempo; se toma el último valor.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde 2025-11-15 (todas las versiones); reemplazo `page_follows` — «On November 15, 2025, the following Facebook Page Insights metrics were deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics. … page_fans (Alternative: page_follows)» <https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics.md>
- **Trampas**: sumar la foto diaria
- **Notas**: El blog del 15-ago-2025: 'with the migration of all Facebook Pages to the new Pages experience, the Page Insights tab for classic Pages has been fully deprecated as of November 1, 2023. As part of this deprecation, we are deprecating the `page fans` metrics.' La referencia v27 todavía la lista.

### `page_fans_city` · Fans por ciudad (retirada)

> Aggregated Facebook location data, sorted by city, about the people who like your Page.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_fans_city` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (personas): `page_fans_city` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: semiaditiva. FOTO acumulada de personas con me gusta al cierre del día: no se suma en el tiempo; se toma el último valor.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde 2025-11-15 (todas las versiones) — «On November 15, 2025, the following Facebook Page Insights metrics were deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics. … Page_fans_city (Alternative: page_follows_city)» <https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics.md>
- **Trampas**: sumar la foto diaria
- **Notas**: Meta nombra page_follows_city como alternativa, pero page_follows_city no aparece en la referencia v27 y el changelog del 14-dic-2023 la listaba entre las que se deprecarían el 14-mar-2024: alternativa sin ficha (ver huecos). Meta nombra «page_follows_city» como alternativa, pero no figura en la referencia v27 ni en el glosario: sin reemplazo vigente.

### `page_fans_country` · Fans por país (retirada)

> The number of people, aggregated per country, that like your Page. Only the 45 countries with the most people that like your Page are included.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_fans_country` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (personas): `page_fans_country` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: semiaditiva. FOTO acumulada de personas con me gusta al cierre del día: no se suma en el tiempo; se toma el último valor.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde 2025-11-15 (todas las versiones) — «On November 15, 2025, the following Facebook Page Insights metrics were deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics. … Page_fans_country (Alternative: page_follows_country)» <https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics.md>
- **Trampas**: sumar la foto diaria
- **Notas**: Igual que page_fans_city: page_follows_country no está en la referencia v27 y el changelog de dic-2023 la daba por deprecar. Además la vieja solo incluía 'the 45 countries with the most people that like your Page'. Meta nombra «page_follows_country» como alternativa, pero no figura en la referencia v27 ni en el glosario: sin reemplazo vigente.

### `page_fan_adds` · Nuevos me gusta de la Página (retirada)

> The number of new people who have liked your Page.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_fan_adds` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (personas): `page_fan_adds` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day. (Solo datos históricos.)
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde 2025-11-15 (todas las versiones) — «On November 15, 2025, the following Facebook Page Insights metrics were deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics. … Page_fan_adds» <https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics.md>
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas · no hay reemplazo nombrado: la serie se corta
- **Notas**: El blog del 15-ago-2025: 'with the migration of all Facebook Pages to the new Pages experience, the Page Insights tab for classic Pages has been fully deprecated as of November 1, 2023. As part of this deprecation, we are deprecating the `page fans` metrics.' La referencia v27 todavía la lista. Sin reemplazo nombrado por Meta.

### `page_fan_adds_unique` · Personas nuevas con me gusta (retirada)

> The number of new people who have liked your Page. This metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_fan_adds_unique` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (personas): `page_fan_adds_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «This metric is estimated.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde 2025-11-15 (todas las versiones) — «On November 15, 2025, the following Facebook Page Insights metrics were deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics. … Page_fan_adds_unique» <https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics.md>
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas · no hay reemplazo nombrado: la serie se corta
- **Notas**: El blog del 15-ago-2025: 'with the migration of all Facebook Pages to the new Pages experience, the Page Insights tab for classic Pages has been fully deprecated as of November 1, 2023. As part of this deprecation, we are deprecating the `page fans` metrics.' La referencia v27 todavía la lista. Sin reemplazo nombrado por Meta.

### `page_fan_removes` · Ya no me gusta (retirada)

> Unlikes of your Page.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_fan_removes` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (personas): `page_fan_removes` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day. (Solo datos históricos.)
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde 2025-11-15 (todas las versiones) — «On November 15, 2025, the following Facebook Page Insights metrics were deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics. … Page_fan_removes» <https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics.md>
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas · no hay reemplazo nombrado: la serie se corta
- **Notas**: El blog del 15-ago-2025: 'with the migration of all Facebook Pages to the new Pages experience, the Page Insights tab for classic Pages has been fully deprecated as of November 1, 2023. As part of this deprecation, we are deprecating the `page fans` metrics.' La referencia v27 todavía la lista. Sin reemplazo nombrado por Meta.

### `page_fan_removes_unique` · Personas que quitaron el me gusta (retirada)

> Unlikes of your Page.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_fan_removes_unique` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (personas): `page_fan_removes_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «Metrics generated with the _unique suffix are approximate and may not be 100% accurate.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: retirada (v27.0) desde 2025-11-15 (todas las versiones) — «On November 15, 2025, the following Facebook Page Insights metrics were deprecated for all API versions. The API will return an invalid metric error when calling any of these metrics. … page_fan_removes_unique*» <https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics.md>
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas · no hay reemplazo nombrado: la serie se corta
- **Notas**: El blog del 15-ago-2025: 'with the migration of all Facebook Pages to the new Pages experience, the Page Insights tab for classic Pages has been fully deprecated as of November 1, 2023. As part of this deprecation, we are deprecating the `page fans` metrics.' La referencia v27 todavía la lista. Sin reemplazo nombrado por Meta.

### `page_actions_post_reactions_like_total` · Reacciones 'like' en publicaciones de la Página (estado dudoso)

> Daily total post "like" reactions of a page.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_actions_post_reactions_like_total` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_actions_post_reactions_like_total` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: deprecada (v27.0) desde 2024-03-14 según el changelog de Pages (dudoso: la referencia v27 la sigue listando) — «On March 14, 2024, a number of the Page Insights metrics will be deprecated for all API versions. The API will return an invalid metric error  when calling any of these metrics. … page_actions_post_reactions_like_total» <https://developers.facebook.com/documentation/pages-api/changelog.md>
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas · dar por buena la serie sin comprobar que la API la devuelve
- **Notas**: Contradicción interna de Meta: el changelog de Pages (14-dic-2023) la lista entre las que se deprecaban el 14-mar-2024; la página 'Deprecated Facebook Page Insights Metrics' NO la incluye en su lista del 14-mar-2024; y la referencia v27 la sigue documentando con sus periodos y sin aviso. No se pudo verificar con una llamada real (prohibido). Para reacciones usar las de publicación (post_reactions_*_total), que nadie da por retiradas. Sin reemplazo nombrado por Meta.

### `page_actions_post_reactions_love_total` · Reacciones 'love' en publicaciones de la Página (estado dudoso)

> Daily total post "love" reactions of a page.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_actions_post_reactions_love_total` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_actions_post_reactions_love_total` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: deprecada (v27.0) desde 2024-03-14 según el changelog de Pages (dudoso: la referencia v27 la sigue listando) — «On March 14, 2024, a number of the Page Insights metrics will be deprecated for all API versions. The API will return an invalid metric error  when calling any of these metrics. … page_actions_post_reactions_love_total» <https://developers.facebook.com/documentation/pages-api/changelog.md>
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas · dar por buena la serie sin comprobar que la API la devuelve
- **Notas**: Contradicción interna de Meta: el changelog de Pages (14-dic-2023) la lista entre las que se deprecaban el 14-mar-2024; la página 'Deprecated Facebook Page Insights Metrics' NO la incluye en su lista del 14-mar-2024; y la referencia v27 la sigue documentando con sus periodos y sin aviso. No se pudo verificar con una llamada real (prohibido). Para reacciones usar las de publicación (post_reactions_*_total), que nadie da por retiradas. Sin reemplazo nombrado por Meta.

### `page_actions_post_reactions_wow_total` · Reacciones 'wow' en publicaciones de la Página (estado dudoso)

> Daily total post "wow" reactions of a page.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_actions_post_reactions_wow_total` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_actions_post_reactions_wow_total` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: deprecada (v27.0) desde 2024-03-14 según el changelog de Pages (dudoso: la referencia v27 la sigue listando) — «On March 14, 2024, a number of the Page Insights metrics will be deprecated for all API versions. The API will return an invalid metric error  when calling any of these metrics. … page_actions_post_reactions_wow_total» <https://developers.facebook.com/documentation/pages-api/changelog.md>
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas · dar por buena la serie sin comprobar que la API la devuelve
- **Notas**: Contradicción interna de Meta: el changelog de Pages (14-dic-2023) la lista entre las que se deprecaban el 14-mar-2024; la página 'Deprecated Facebook Page Insights Metrics' NO la incluye en su lista del 14-mar-2024; y la referencia v27 la sigue documentando con sus periodos y sin aviso. No se pudo verificar con una llamada real (prohibido). Para reacciones usar las de publicación (post_reactions_*_total), que nadie da por retiradas. Sin reemplazo nombrado por Meta.

### `page_actions_post_reactions_haha_total` · Reacciones 'haha' en publicaciones de la Página (estado dudoso)

> Daily total post "haha" reactions of a page.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_actions_post_reactions_haha_total` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_actions_post_reactions_haha_total` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: deprecada (v27.0) desde 2024-03-14 según el changelog de Pages (dudoso: la referencia v27 la sigue listando) — «On March 14, 2024, a number of the Page Insights metrics will be deprecated for all API versions. The API will return an invalid metric error  when calling any of these metrics. … page_actions_post_reactions_haha_total» <https://developers.facebook.com/documentation/pages-api/changelog.md>
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas · dar por buena la serie sin comprobar que la API la devuelve
- **Notas**: Contradicción interna de Meta: el changelog de Pages (14-dic-2023) la lista entre las que se deprecaban el 14-mar-2024; la página 'Deprecated Facebook Page Insights Metrics' NO la incluye en su lista del 14-mar-2024; y la referencia v27 la sigue documentando con sus periodos y sin aviso. No se pudo verificar con una llamada real (prohibido). Para reacciones usar las de publicación (post_reactions_*_total), que nadie da por retiradas. Sin reemplazo nombrado por Meta.

### `page_actions_post_reactions_sorry_total` · Reacciones 'sorry' en publicaciones de la Página (estado dudoso)

> Daily total post "sorry" reactions of a page.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_actions_post_reactions_sorry_total` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_actions_post_reactions_sorry_total` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: deprecada (v27.0) desde 2024-03-14 según el changelog de Pages (dudoso: la referencia v27 la sigue listando) — «On March 14, 2024, a number of the Page Insights metrics will be deprecated for all API versions. The API will return an invalid metric error  when calling any of these metrics. … page_actions_post_reactions_sorry_total» <https://developers.facebook.com/documentation/pages-api/changelog.md>
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas · dar por buena la serie sin comprobar que la API la devuelve
- **Notas**: Contradicción interna de Meta: el changelog de Pages (14-dic-2023) la lista entre las que se deprecaban el 14-mar-2024; la página 'Deprecated Facebook Page Insights Metrics' NO la incluye en su lista del 14-mar-2024; y la referencia v27 la sigue documentando con sus periodos y sin aviso. No se pudo verificar con una llamada real (prohibido). Para reacciones usar las de publicación (post_reactions_*_total), que nadie da por retiradas. Sin reemplazo nombrado por Meta.

### `page_actions_post_reactions_anger_total` · Reacciones 'anger' en publicaciones de la Página (estado dudoso)

> Daily total post "anger" reactions of a page.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_actions_post_reactions_anger_total` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_actions_post_reactions_anger_total` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day.
- **Depende de**: privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: deprecada (v27.0) desde 2024-03-14 según el changelog de Pages (dudoso: la referencia v27 la sigue listando) — «On March 14, 2024, a number of the Page Insights metrics will be deprecated for all API versions. The API will return an invalid metric error  when calling any of these metrics. … page_actions_post_reactions_anger_total» <https://developers.facebook.com/documentation/pages-api/changelog.md>
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas · dar por buena la serie sin comprobar que la API la devuelve
- **Notas**: Contradicción interna de Meta: el changelog de Pages (14-dic-2023) la lista entre las que se deprecaban el 14-mar-2024; la página 'Deprecated Facebook Page Insights Metrics' NO la incluye en su lista del 14-mar-2024; y la referencia v27 la sigue documentando con sus periodos y sin aviso. No se pudo verificar con una llamada real (prohibido). Para reacciones usar las de publicación (post_reactions_*_total), que nadie da por retiradas. Sin reemplazo nombrado por Meta.

### `page_actions_post_reactions_total` · Reacciones en publicaciones de la Página por tipo (estado dudoso)

> Daily total post reactions of a page by type.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `page_actions_post_reactions_total` · Graph API · Page Insights (/{page-id}/insights) · niveles: page.

- **Fórmula** (conteo): `page_actions_post_reactions_total` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): es un conteo de veces/eventos, así que los valores con period=day se suman entre días y entre Páginas. Los valores week y days_28 son ventanas móviles que terminan en cada end_time (el ejemplo de la guía devuelve un valor week y days_28 por cada día consecutivo): no se suman entre sí ni con los diarios; para un rango usar la suma de los day.
- **Depende de**: desglose: tipo de reacción · privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: deprecada (v27.0) desde 2024-03-14 según el changelog de Pages (dudoso) — «On March 14, 2024, a number of the Page Insights metrics will be deprecated for all API versions. The API will return an invalid metric error  when calling any of these metrics. … page_actions_post_reactions_total» <https://developers.facebook.com/documentation/pages-api/changelog.md>
- **Trampas**: sumar los valores week o days_28 de días consecutivos: son ventanas móviles solapadas
- **Notas**: Contradicción interna de Meta: el changelog de Pages (14-dic-2023) la lista entre las que se deprecaban el 14-mar-2024; la página 'Deprecated Facebook Page Insights Metrics' NO la incluye en su lista del 14-mar-2024; y la referencia v27 la sigue documentando con sus periodos y sin aviso. No se pudo verificar con una llamada real (prohibido). Para reacciones usar las de publicación (post_reactions_*_total), que nadie da por retiradas. Sin reemplazo nombrado por Meta.

### `post_activity_by_action_type` · Historias creadas sobre la publicación por tipo de acción (estado dudoso)

> The number of stories created about your Page post, by action type.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_activity_by_action_type` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (conteo): `post_activity_by_action_type` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos de por vida de cada publicación (period=lifetime). Entre publicaciones se suma. En el tiempo NO: cada lectura es el acumulado a la fecha; el incremento de un día es la diferencia entre dos lecturas.
- **Depende de**: desglose: tipo de acción · privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: deprecada (v27.0) desde 2024-03-14 según el changelog de Pages (dudoso) — «On March 14, 2024, a number of the Page Insights metrics will be deprecated for all API versions. The API will return an invalid metric error  when calling any of these metrics. … post_activity_by_action_type» <https://developers.facebook.com/documentation/pages-api/changelog.md>
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas
- **Notas**: Contradicción interna de Meta: el changelog de Pages (14-dic-2023) la lista entre las que se deprecaban el 14-mar-2024; la página 'Deprecated Facebook Page Insights Metrics' NO la incluye en su lista del 14-mar-2024; y la referencia v27 la sigue documentando con sus periodos y sin aviso. No se pudo verificar con una llamada real (prohibido). Para reacciones usar las de publicación (post_reactions_*_total o post_clicks), que nadie da por retiradas. Sin reemplazo nombrado por Meta.

### `post_activity_by_action_type_unique` · Personas que crearon historias sobre la publicación (estado dudoso)

> The number of people who created a story about your Page post, by action type.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: `post_activity_by_action_type_unique` · Graph API · Page Insights de publicación (/{page-post-id}/insights) · niveles: page_post.

- **Fórmula** (personas): `post_activity_by_action_type_unique` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuenta personas/cuentas únicas en la ventana pedida: el valor de una semana o de 28 días no es la suma de los días, y la suma entre Páginas o publicaciones cuenta dos veces a quien vio ambas. Solo vale el valor que Meta devuelve para la ventana exacta (day, week o days_28). Meta: «Metrics generated with the _unique suffix are approximate and may not be 100% accurate.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Depende de**: desglose: tipo de acción · privacidad: Page Insights data is only available on Pages with 100 or more likes.
- **Vigencia**: deprecada (v27.0) desde 2024-03-14 según el changelog de Pages (dudoso) — «On March 14, 2024, a number of the Page Insights metrics will be deprecated for all API versions. The API will return an invalid metric error  when calling any of these metrics. … post_activity_by_action_type_unique» <https://developers.facebook.com/documentation/pages-api/changelog.md>
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas
- **Notas**: Contradicción interna de Meta: el changelog de Pages (14-dic-2023) la lista entre las que se deprecaban el 14-mar-2024; la página 'Deprecated Facebook Page Insights Metrics' NO la incluye en su lista del 14-mar-2024; y la referencia v27 la sigue documentando con sus periodos y sin aviso. No se pudo verificar con una llamada real (prohibido). Para reacciones usar las de publicación (post_reactions_*_total o post_clicks), que nadie da por retiradas. Sin reemplazo nombrado por Meta.

### `ig_user_accounts_engaged` · Cuentas que interactuaron

> The number of accounts that have interacted with your content, including in ads. Content includes posts, stories, reels, videos and live videos. Interactions can include actions such as likes, saves, comments, shares or replies. This metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights.md> (consultado 2026-12-04). Campo de Meta: `accounts_engaged` · Instagram Platform · Insights de cuenta (/<IG_ID>/insights) · niveles: ig_user.

- **Fórmula** (cuentas únicas): `accounts_engaged` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuentas únicas del rango pedido: el total de un mes no es la suma de los días. Pedir total_value con since/until del rango exacto. Meta: «This metric is estimated.» <https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights.md>
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar los valores diarios para obtener el del mes · incluye anuncios ('including in ads') · leer los últimos 2 días como definitivos: 'Data used to calculate metrics may be delayed up to 48 hours.' · tratar un conjunto vacío como 0: 'the API will return an empty data set instead of 0'

### `ig_user_comments` · Comentarios (cuenta)

> The number of comments on your posts, reels, videos and live videos. This metric is in development.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights.md> (consultado 2026-12-04). Campo de Meta: `comments` · Instagram Platform · Insights de cuenta (/<IG_ID>/insights) · niveles: ig_user.

- **Fórmula** (conteo): `comments` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva (en desarrollo según Meta: no comparar contra el pasado). Conteo (o tiempo acumulado) que se suma entre días que no se solapan. Meta la marca «in development»: puede cambiar de definición; no se compara contra el pasado. No es una métrica estimada ni modelada. (Revisión ciega 2026-12-04: «en desarrollo» no es «estimada».)
- **Depende de**: desglose: media_product_type
- **Vigencia**: vigente (v27.0)
- **Trampas**: leer los últimos 2 días como definitivos: 'Data used to calculate metrics may be delayed up to 48 hours.' · tratar un conjunto vacío como 0: 'the API will return an empty data set instead of 0'

### `ig_user_engaged_audience_demographics` · Demografía de la audiencia que interactuó

> The demographic characteristics of the engaged audience, including countries, cities and gender distribution. this_month returns the data in the last 30 days and this_week returns data in the last 7 days.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights.md> (consultado 2026-12-04). Campo de Meta: `engaged_audience_demographics` · Instagram Platform · Insights de cuenta (/<IG_ID>/insights) · niveles: ig_user.

- **Fórmula** (cuentas por segmento): `engaged_audience_demographics` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada. Distribución de cuentas únicas por segmento en un timeframe fijo: no se suma entre timeframes ni da el total de cuentas (solo top 45 y solo cuentas con datos demográficos).
- **Depende de**: desglose: age, city, country, gender; timeframe this_month o this_week (los demás dejaron de admitirse desde v20.0) · privacidad: Not returned if the IG User has less than 100 engagements during the timeframe.
- **Vigencia**: vigente (v27.0)
- **Trampas**: usar since/until: 'Does not support since or until.' · sumar segmentos y compararlo con el total: 'Demographic metrics only return the top 45 performers.' · leer los últimos 2 días como definitivos: 'Data used to calculate metrics may be delayed up to 48 hours.' · tratar un conjunto vacío como 0: 'the API will return an empty data set instead of 0'

### `ig_user_follows_and_unfollows` · Seguimientos y dejadas de seguir

> The number of accounts that followed you and the number of accounts that unfollowed you or left Instagram in the selected time period.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights.md> (consultado 2026-12-04). Campo de Meta: `follows_and_unfollows` · Instagram Platform · Insights de cuenta (/<IG_ID>/insights) · niveles: ig_user.

- **Fórmula** (conteo): `follows_and_unfollows` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteos de altas y bajas del periodo; se suman entre días que no se solapan. Meta habla de 'number of accounts', así que una cuenta que sigue, deja y vuelve a seguir puede contar distinto según el rango: preferir el total_value del rango.
- **Depende de**: desglose: follow_type · privacidad: Not returned if the IG User has less than 100 followers.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Meta no documenta cómo los valores de follow_type (FOLLOWER, NON_FOLLOWER, UNKNOWN) separan altas de bajas: no asumir el reparto · leer los últimos 2 días como definitivos: 'Data used to calculate metrics may be delayed up to 48 hours.' · tratar un conjunto vacío como 0: 'the API will return an empty data set instead of 0'

### `ig_user_follower_demographics` · Demografía de los seguidores (foto)

> The demographic characteristics of followers, including countries, cities and gender distribution.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights.md> (consultado 2026-12-04). Campo de Meta: `follower_demographics` · Instagram Platform · Insights de cuenta (/<IG_ID>/insights) · niveles: ig_user.

- **Fórmula** (seguidores por segmento): `follower_demographics` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: semiaditiva. FOTO de distribución de seguidores: no se suma en el tiempo. La suma de segmentos puede quedar por debajo del total ('Summing demographic metric values may result in a value less than the follower count').
- **Depende de**: desglose: age, city, country, gender; timeframe · privacidad: Not returned if the IG User has less than 100 followers.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar segmentos para obtener seguidores · usar since/until · leer los últimos 2 días como definitivos: 'Data used to calculate metrics may be delayed up to 48 hours.' · tratar un conjunto vacío como 0: 'the API will return an empty data set instead of 0'

### `ig_user_likes` · Me gusta (cuenta)

> The number of likes on your posts, reels, and videos.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights.md> (consultado 2026-12-04). Campo de Meta: `likes` · Instagram Platform · Insights de cuenta (/<IG_ID>/insights) · niveles: ig_user.

- **Fórmula** (conteo): `likes` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): con metric_type=total_value el valor es el total del rango since/until ('For data.total_value.value, sum of requested metric values.'); es un conteo de eventos, así que los totales de días o rangos que no se solapan se suman. Si no se pasan since/until, la API mira 24 horas.
- **Depende de**: desglose: media_product_type
- **Vigencia**: vigente (v27.0)
- **Trampas**: leer los últimos 2 días como definitivos: 'Data used to calculate metrics may be delayed up to 48 hours.' · tratar un conjunto vacío como 0: 'the API will return an empty data set instead of 0'

### `ig_user_profile_links_taps` · Toques en los botones de contacto del perfil

> The number of taps on your business address, call button, email button and text button.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights.md> (consultado 2026-12-04). Campo de Meta: `profile_links_taps` · Instagram Platform · Insights de cuenta (/<IG_ID>/insights) · niveles: ig_user.

- **Fórmula** (conteo): `profile_links_taps` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): con metric_type=total_value el valor es el total del rango since/until ('For data.total_value.value, sum of requested metric values.'); es un conteo de eventos, así que los totales de días o rangos que no se solapan se suman. Si no se pasan since/until, la API mira 24 horas.
- **Depende de**: desglose: contact_button_type
- **Vigencia**: vigente (v27.0)
- **Trampas**: leer los últimos 2 días como definitivos: 'Data used to calculate metrics may be delayed up to 48 hours.' · tratar un conjunto vacío como 0: 'the API will return an empty data set instead of 0'
- **Notas**: Es lo más cercano vigente a las métricas retiradas email_contacts, get_direction_clicks, text_message_clicks y phone_call_clicks, pero Meta no la nombra como reemplazo.

### `ig_user_reach` · Alcance de la cuenta (cuentas únicas)

> The number of unique accounts that have seen your content, at least once, including in ads. Content includes posts, stories, reels, videos and live videos. Reach is different from impressions, which may include multiple views of your content by the same accounts. This metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights.md> (consultado 2026-12-04). Campo de Meta: `reach` · Instagram Platform · Insights de cuenta (/<IG_ID>/insights) · niveles: ig_user.

- **Fórmula** (cuentas únicas): `reach` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuentas únicas: el alcance de un rango no es la suma del time_series diario. Pedir metric_type=total_value con since/until del rango. Meta: «This metric is estimated.» <https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights.md>
- **Depende de**: desglose: media_product_type, follow_type (solo con total_value)
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar el alcance/únicos diarios para obtener el semanal o el de 28 días · sumar el reach de cada media para obtener el de la cuenta · incluye anuncios ('including in ads') · leer los últimos 2 días como definitivos: 'Data used to calculate metrics may be delayed up to 48 hours.' · tratar un conjunto vacío como 0: 'the API will return an empty data set instead of 0'
- **Notas**: El Centro de ayuda describe en la app una cifra 'Viewers' casi igual ('The number of unique accounts that have seen your content on screen at least once…') y la marca 'estimated and in-development'; Meta no escribe que sea la misma cifra que reach de la API.

### `ig_user_replies` · Respuestas a historias (cuenta)

> The number of replies you received from your story, including text replies and quick reaction replies.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights.md> (consultado 2026-12-04). Campo de Meta: `replies` · Instagram Platform · Insights de cuenta (/<IG_ID>/insights) · niveles: ig_user.

- **Fórmula** (conteo): `replies` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): con metric_type=total_value el valor es el total del rango since/until ('For data.total_value.value, sum of requested metric values.'); es un conteo de eventos, así que los totales de días o rangos que no se solapan se suman. Si no se pasan since/until, la API mira 24 horas.
- **Vigencia**: vigente (v27.0)
- **Trampas**: las respuestas de usuarios de Europa y Japón no se cuentan en las métricas de historia (nota de media insights) · leer los últimos 2 días como definitivos: 'Data used to calculate metrics may be delayed up to 48 hours.' · tratar un conjunto vacío como 0: 'the API will return an empty data set instead of 0'

### `ig_user_reposts` · Republicaciones (cuenta)

> The number of reposts of your posts, stories, reels, and videos.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights.md> (consultado 2026-12-04). Campo de Meta: `reposts` · Instagram Platform · Insights de cuenta (/<IG_ID>/insights) · niveles: ig_user.

- **Fórmula** (conteo): `reposts` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): con metric_type=total_value el valor es el total del rango since/until ('For data.total_value.value, sum of requested metric values.'); es un conteo de eventos, así que los totales de días o rangos que no se solapan se suman. Si no se pasan since/until, la API mira 24 horas.
- **Vigencia**: vigente (v27.0)
- **Trampas**: leer los últimos 2 días como definitivos: 'Data used to calculate metrics may be delayed up to 48 hours.' · tratar un conjunto vacío como 0: 'the API will return an empty data set instead of 0'
- **Notas**: Disponible desde el 3-dic-2025 (changelog de Instagram).

### `ig_user_saves` · Guardados (cuenta)

> The number of saves of your posts, reels, and videos.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights.md> (consultado 2026-12-04). Campo de Meta: `saves` · Instagram Platform · Insights de cuenta (/<IG_ID>/insights) · niveles: ig_user.

- **Fórmula** (conteo): `saves` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): con metric_type=total_value el valor es el total del rango since/until ('For data.total_value.value, sum of requested metric values.'); es un conteo de eventos, así que los totales de días o rangos que no se solapan se suman. Si no se pasan since/until, la API mira 24 horas.
- **Depende de**: desglose: media_product_type
- **Vigencia**: vigente (v27.0)
- **Trampas**: en media el campo se llama saved, en cuenta saves · leer los últimos 2 días como definitivos: 'Data used to calculate metrics may be delayed up to 48 hours.' · tratar un conjunto vacío como 0: 'the API will return an empty data set instead of 0'

### `ig_user_shares` · Compartidos (cuenta)

> The number of shares of your posts, stories, reels, videos and live videos.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights.md> (consultado 2026-12-04). Campo de Meta: `shares` · Instagram Platform · Insights de cuenta (/<IG_ID>/insights) · niveles: ig_user.

- **Fórmula** (conteo): `shares` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): con metric_type=total_value el valor es el total del rango since/until ('For data.total_value.value, sum of requested metric values.'); es un conteo de eventos, así que los totales de días o rangos que no se solapan se suman. Si no se pasan since/until, la API mira 24 horas.
- **Depende de**: desglose: media_product_type
- **Vigencia**: vigente (v27.0)
- **Trampas**: leer los últimos 2 días como definitivos: 'Data used to calculate metrics may be delayed up to 48 hours.' · tratar un conjunto vacío como 0: 'the API will return an empty data set instead of 0'

### `ig_user_total_interactions` · Interacciones totales (cuenta)

> The total number of post interactions, story interactions, reels interactions, video interactions and live video interactions, including any interactions on boosted content.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights.md> (consultado 2026-12-04). Campo de Meta: `total_interactions` · Instagram Platform · Insights de cuenta (/<IG_ID>/insights) · niveles: ig_user.

- **Fórmula** (conteo): `total_interactions` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): con metric_type=total_value el valor es el total del rango since/until ('For data.total_value.value, sum of requested metric values.'); es un conteo de eventos, así que los totales de días o rangos que no se solapan se suman. Si no se pasan since/until, la API mira 24 horas.
- **Depende de**: desglose: media_product_type
- **Vigencia**: vigente (v27.0)
- **Trampas**: comparar con la suma de total_interactions de cada media: en media se cuentan solo interacciones orgánicas, aquí se incluye el contenido promocionado · leer los últimos 2 días como definitivos: 'Data used to calculate metrics may be delayed up to 48 hours.' · tratar un conjunto vacío como 0: 'the API will return an empty data set instead of 0'

### `ig_user_views` · Visualizaciones (cuenta)

> The number of times your content was played or displayed. Content includes reels, posts, stories. This metric is in development.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights.md> (consultado 2026-12-04). Campo de Meta: `views` · Instagram Platform · Insights de cuenta (/<IG_ID>/insights) · niveles: ig_user.

- **Fórmula** (conteo): `views` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva (en desarrollo según Meta: no comparar contra el pasado). Conteo (o tiempo acumulado) que se suma entre días que no se solapan. Meta la marca «in development»: puede cambiar de definición; no se compara contra el pasado. No es una métrica estimada ni modelada. (Revisión ciega 2026-12-04: «en desarrollo» no es «estimada».)
- **Depende de**: desglose: follower_type, media_product_type
- **Vigencia**: vigente (v27.0)
- **Trampas**: el aviso de la página la anuncia con desglose 'follower_type', pero la lista de breakdowns del mismo endpoint dice 'follow_type': probar ambos · empalmar con impressions (retirada el 21-abr-2025) como una sola serie · leer los últimos 2 días como definitivos: 'Data used to calculate metrics may be delayed up to 48 hours.' · tratar un conjunto vacío como 0: 'the API will return an empty data set instead of 0'
- **Notas**: Introducida el 21-ene-2025 (v22.0) a la vez que se deprecó impressions. Solo admite metric_type total_value.

### `ig_user_impressions` · Impresiones de la cuenta (retirada)

> The number of times your posts, stories, reels, videos and live videos were on screen, including in ads.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights.md> (consultado 2026-12-04). Campo de Meta: `impressions` · Instagram Platform · Insights de cuenta (/<IG_ID>/insights) · niveles: ig_user.

- **Fórmula** (conteo): `impressions` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia (Meta no escribe la regla): con metric_type=total_value el valor es el total del rango since/until ('For data.total_value.value, sum of requested metric values.'); es un conteo de eventos, así que los totales de días o rangos que no se solapan se suman. Si no se pasan since/until, la API mira 24 horas. (Solo datos históricos.)
- **Vigencia**: retirada (v27.0) desde v22.0 (2025-01-21); todas las versiones 2025-04-21; reemplazo `ig_user_views` — «The following metrics have been deprecated for v22.0 and will be deprecated for all versions on April 21, 2025: … impressions … Introducing the new views metric with total_value metric type and with breakdowns for follower_type and media_product_type.» <https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights.md>
- **Trampas**: unir la serie vieja (impressions) con la nueva (views) en una sola columna sin marcar el corte del 21-abr-2025
- **Notas**: Meta anuncia views en el mismo aviso que retira impressions, pero en Instagram no escribe 'replace'; la correspondencia impressions→views es la que sugiere ese aviso. No hay declaración de comparabilidad para Instagram en developers.facebook.com.

### `ig_user_profile_views` · Visitas al perfil (cuenta, retirada)

> Total number of users who have viewed the Business Account's profile within the specified period

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/insights.md> (consultado 2026-12-04). Campo de Meta: `profile_views` · Instagram Platform · Insights de cuenta (/<IG_ID>/insights) · niveles: ig_user.

- **Fórmula** (conteo): `profile_views` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Solo datos históricos. Inferencia: conteo diario de time_series.
- **Vigencia**: retirada (v27.0) desde v21.0 (2024-10-02); todas las versiones 2025-01-08 — «The email_contacts, get_direction_clicks, profile_views, text_message_clicks, website_clicks, and phone_call_clicks time series metrics will no longer be supported.» <https://developers.facebook.com/documentation/instagram-platform/changelog.md>
- **Trampas**: la guía de insights de Instagram aún la usa en su ejemplo: no es prueba de que siga viva · a nivel media existe profile_visits, pero Meta no la nombra reemplazo
- **Notas**: La definición citada sale de la respuesta de ejemplo de la guía de insights (no de la tabla de métricas, donde ya no figura). La descripción dice 'number of users' aunque el periodo sea day: no asumir únicos. Sin reemplazo nombrado por Meta.

### `ig_user_website_clicks` · Clics en el sitio web del perfil (retirada)

> The email_contacts, get_direction_clicks, profile_views, text_message_clicks, website_clicks, and phone_call_clicks time series metrics will no longer be supported.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/changelog.md> (consultado 2026-12-04). Campo de Meta: `website_clicks` · Instagram Platform · Insights de cuenta (/<IG_ID>/insights) · niveles: ig_user.

- **Fórmula** (conteo): `website_clicks` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Solo datos históricos. Inferencia: conteo diario de time_series; Meta ya no publica su definición.
- **Vigencia**: retirada (v27.0) desde v21.0 (2024-10-02); todas las versiones 2025-01-08 — «The email_contacts, get_direction_clicks, profile_views, text_message_clicks, website_clicks, and phone_call_clicks time series metrics will no longer be supported.» <https://developers.facebook.com/documentation/instagram-platform/changelog.md>
- **Trampas**: no hay reemplazo nombrado; profile_links_taps no incluye el enlace del sitio web según su definición
- **Notas**: Ninguna página vigente de Meta la define: clase no-verificada solo por la definición; su retirada sí está en el changelog. Sin reemplazo nombrado por Meta.

### `ig_user_followers_count` · Seguidores de la cuenta de Instagram (foto)

> Total number of Instagram users following the user.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user.md> (consultado 2026-12-04). Campo de Meta: `followers_count` · Instagram Platform · nodo IG User (campo) · niveles: ig_user.

- **Fórmula** (cuentas (foto)): `followers_count` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: semiaditiva. FOTO: es el total en el momento de la lectura; no tiene histórico en este campo. No se suma en el tiempo; guardar lecturas periódicas para tener serie.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas · esperar histórico: el campo solo da el valor actual
- **Notas**: Es un campo del nodo, no una métrica de /insights. Útil como denominador de tasas por seguidor.

### `ig_media_comments` · Comentarios (media)

> Number of comments on the media object.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `comments` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `comments` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de por vida de cada media ('Period is automatically set to lifetime'). Entre medias se suma; en el tiempo es acumulado (restar lecturas, no sumarlas).
- **Depende de**: desglose: tipos de media: FEED, REELS
- **Vigencia**: vigente (v27.0)
- **Trampas**: contar con ella interacciones de anuncios: 'Metrics such as comments, likes, views, and total_interactions report organic interaction metrics only; interactions on ads containing a media object are not counted.' · sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'

### `ig_media_crossposted_views` · Visualizaciones IG+Facebook del reel

> Total number of times the video IG Media was played, aggregated across Instagram and Facebook. Throws if the media is not shared to Facebook

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `crossposted_views` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `crossposted_views` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de por vida de cada media ('Period is automatically set to lifetime'). Entre medias se suma; en el tiempo es acumulado (restar lecturas, no sumarlas).
- **Depende de**: desglose: tipos de media: REELS
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumarla con views o facebook_views: ya las agrega · da error si el reel no se compartió a Facebook · sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'

### `ig_media_facebook_views` · Visualizaciones en Facebook de la media

> Total number of times IG Media has been played on Facebook. Throws if the media is not shared to Facebook. For REELS, this can be either plays from crossposted or cross recommended from Instagram to Facebook

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `facebook_views` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `facebook_views` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de por vida de cada media ('Period is automatically set to lifetime'). Entre medias se suma; en el tiempo es acumulado (restar lecturas, no sumarlas).
- **Depende de**: desglose: tipos de media: FEED, REELS, STORY · privacidad: Story media metrics with values less than 5 return an error code 10 with the message (#10) Not enough viewers for the media to show insights.
- **Vigencia**: vigente (v27.0)
- **Trampas**: da error si la media no se compartió a Facebook · sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'
- **Notas**: Ampliada el 22-abr-2026 a Feed, Reels e Historias.

### `ig_media_follows` · Seguimientos atribuidos a la media

> The number of Instagram users following your app user's Instagram professional account.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `follows` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `follows` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia, no confirmable: a nivel media se interpreta como seguimientos obtenidos desde esa media y se sumaría entre medias; la definición literal de Meta describe en cambio el total de seguidores de la cuenta.
- **Depende de**: desglose: tipos de media: FEED, STORY · privacidad: Story media metrics with values less than 5 return an error code 10 with the message (#10) Not enough viewers for the media to show insights.
- **Vigencia**: vigente (v27.0)
- **Trampas**: la definición de Meta parece la de una foto de seguidores, no la de seguidores ganados por la publicación: verificar con datos antes de sumar · sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'

### `ig_media_ig_reels_avg_watch_time` · Tiempo medio de reproducción del reel

> The average amount of time spent playing the reel.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `ig_reels_avg_watch_time` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (tiempo (unidad no indicada por Meta)): `ig_reels_avg_watch_time` — derivación: Meta la entrega calculada y no publica numerador ni denominador. Para Facebook, el Centro de ayuda dice 'This equals watch time divided by the number of initial views.'; en Instagram el número de vistas iniciales no se expone, así que no se puede recalcular.
- **Agregación**: razon-sin-componentes. Una razón o un promedio que Meta da ya calculado sin publicar sus componentes: no se suma ni se promedia entre filas, y sin componentes no se recalcula: se pide a Meta en el nivel. (Revisión ciega 2026-12-04.)
- **Depende de**: desglose: tipos de media: REELS
- **Vigencia**: vigente (v27.0)
- **Trampas**: promediar promedios de varios reels · Meta no indica la unidad (ms o s) · sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'

### `ig_media_ig_reels_video_view_total_time` · Tiempo total de reproducción del reel

> The total amount of time the reel was played, including any time spent replaying the reel. Metric in development.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `ig_reels_video_view_total_time` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (tiempo (unidad no indicada por Meta)): `ig_reels_video_view_total_time` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva (en desarrollo según Meta: no comparar contra el pasado). Conteo (o tiempo acumulado) que se suma entre días que no se solapan. Meta la marca «in development»: puede cambiar de definición; no se compara contra el pasado. No es una métrica estimada ni modelada. (Revisión ciega 2026-12-04: «en desarrollo» no es «estimada».)
- **Depende de**: desglose: tipos de media: REELS
- **Vigencia**: vigente (v27.0)
- **Trampas**: Meta no indica la unidad · sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'

### `ig_media_likes` · Me gusta (media)

> Number of likes on the media object.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `likes` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `likes` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de por vida de cada media ('Period is automatically set to lifetime'). Entre medias se suma; en el tiempo es acumulado (restar lecturas, no sumarlas).
- **Depende de**: desglose: tipos de media: FEED, REELS
- **Vigencia**: vigente (v27.0)
- **Trampas**: contar con ella interacciones de anuncios: 'Metrics such as comments, likes, views, and total_interactions report organic interaction metrics only; interactions on ads containing a media object are not counted.' · sumarla con total_likes: total_likes ya incluye estos · sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'

### `ig_media_link_clicks` · Toques en enlaces de la historia

> The number of taps on links in your story.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `link_clicks` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `link_clicks` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de por vida de cada media ('Period is automatically set to lifetime'). Entre medias se suma; en el tiempo es acumulado (restar lecturas, no sumarlas).
- **Depende de**: desglose: tipos de media: STORY · privacidad: Story media metrics with values less than 5 return an error code 10 with the message (#10) Not enough viewers for the media to show insights.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'
- **Notas**: Nueva desde el 22-jun-2026; solo con Instagram API with Facebook Login (changelog).

### `ig_media_navigation` · Navegación en la historia

> This is the total number of actions taken from your story. These are made up of metrics like exited, forward, back and next story.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `navigation` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `navigation` — citada: «Adding all of these action types will give you the total navigation insights.» <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md>
- **Agregación**: aditiva. Inferencia: conteo de por vida de cada media ('Period is automatically set to lifetime'). Entre medias se suma; en el tiempo es acumulado (restar lecturas, no sumarlas).
- **Depende de**: desglose: story_navigation_action_type (SWIPE_FORWARD, TAP_BACK, TAP_EXIT, TAP_FORWARD); tipos de media: STORY · privacidad: Story media metrics with values less than 5 return an error code 10 with the message (#10) Not enough viewers for the media to show insights.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'
- **Notas**: Sustituye en la práctica a TAPS_FORWARD, TAPS_BACK y EXITS (retiradas el 11-dic-2023), aunque Meta no lo escribe como reemplazo.

### `ig_media_profile_activity` · Acciones en el perfil tras la media

> The number of actions people take when they visit your profile after engaging with your post.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `profile_activity` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `profile_activity` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de por vida de cada media ('Period is automatically set to lifetime'). Entre medias se suma; en el tiempo es acumulado (restar lecturas, no sumarlas).
- **Depende de**: desglose: action_type (BIO_LINK_CLICKED, CALL, DIRECTION, EMAIL, OTHER, TEXT); tipos de media: FEED, STORY · privacidad: Story media metrics with values less than 5 return an error code 10 with the message (#10) Not enough viewers for the media to show insights.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'

### `ig_media_profile_visits` · Visitas al perfil desde la media

> The number of times your profile was visited.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `profile_visits` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `profile_visits` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de por vida de cada media ('Period is automatically set to lifetime'). Entre medias se suma; en el tiempo es acumulado (restar lecturas, no sumarlas).
- **Depende de**: desglose: tipos de media: FEED, STORY · privacidad: Story media metrics with values less than 5 return an error code 10 with the message (#10) Not enough viewers for the media to show insights.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar las profile_visits de todas las medias como 'visitas al perfil de la cuenta': solo cuenta las que vienen de cada media · sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'

### `ig_media_reach` · Alcance de la media

> Number of unique Instagram users that have seen the reel at least once. Reach is different from impressions, which can include multiple views of a reel by the same account. Metric is estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `reach` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (cuentas únicas): `reach` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Cuentas únicas por media: sumar medias cuenta dos veces a quien vio varias; no da el alcance de la cuenta. Meta: «Metric is estimated.» <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md>
- **Depende de**: desglose: tipos de media: FEED, REELS, STORY · privacidad: Story media metrics with values less than 5 return an error code 10 with the message (#10) Not enough viewers for the media to show insights.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar el reach de las medias para el alcance de la cuenta · sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'
- **Notas**: La definición dice 'the reel' pero aplica también a FEED y STORY según la tabla. El Centro de ayuda describe en la app 'Viewers' con una definición casi igual; Meta no dice que sean la misma cifra.

### `ig_media_reels_skip_rate` · Tasa de salto del reel (primeros 3 s)

> The percentage of views from people who skipped during the first 3 seconds of the reel. This is calculcated as the number of views that skipped the reel during the first 3 seconds divided by the number of intial views. An intial view is when the reel starts to play for the first time in a reel session. Metric is estimated and in development.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `reels_skip_rate` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (porcentaje): `reels_skip_rate` — citada: «This is calculcated as the number of views that skipped the reel during the first 3 seconds divided by the number of intial views.» <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md>
- **Agregación**: estimada-modelada (estimada por Meta) (en desarrollo según Meta: no comparar contra el pasado). Razón cuyos componentes (vistas que saltaron, vistas iniciales) no expone la API y que Meta estima: no se recalcula ni se promedia entre reels. Meta: «Metric is estimated and in development.» <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md>
- **Depende de**: desglose: tipos de media: REELS
- **Vigencia**: vigente (v27.0)
- **Trampas**: promediar la tasa de varios reels · sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'
- **Notas**: Disponible desde el 3-dic-2025. Las erratas 'calculcated' e 'intial' son de Meta.

### `ig_media_replies` · Respuestas a la historia

> Total number of replies (IG Comments) on the story IG Media object. Value does not include replies made by users in some regions. These regions include: Europe starting December 1, 2020 and Japan starting April 14, 2021. If the Story was created by a user in one of these regions, returns a value of 0.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `replies` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `replies` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de por vida de cada media ('Period is automatically set to lifetime'). Entre medias se suma; en el tiempo es acumulado (restar lecturas, no sumarlas).
- **Depende de**: desglose: tipos de media: STORY · privacidad: Story media metrics with values less than 5 return an error code 10 with the message (#10) Not enough viewers for the media to show insights.
- **Vigencia**: vigente (v27.0)
- **Trampas**: leer un 0 como 'sin respuestas' en historias creadas en Europa o Japón · sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'

### `ig_media_reposts` · Republicaciones de la media

> The number of reposts on the IG media minus the number of deleted reposts.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `reposts` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `reposts` — citada: «The number of reposts on the IG media minus the number of deleted reposts.» <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md>
- **Agregación**: aditiva. Inferencia: conteo de por vida de cada media ('Period is automatically set to lifetime'). Entre medias se suma; en el tiempo es acumulado (restar lecturas, no sumarlas).
- **Depende de**: desglose: tipos de media: FEED, REELS, STORY · privacidad: Story media metrics with values less than 5 return an error code 10 with the message (#10) Not enough viewers for the media to show insights.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'

### `ig_media_saved` · Guardados de la media

> Number of time your app user's Instagram media was saved by an Instagram user.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `saved` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `saved` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de por vida de cada media ('Period is automatically set to lifetime'). Entre medias se suma; en el tiempo es acumulado (restar lecturas, no sumarlas).
- **Depende de**: desglose: tipos de media: FEED, REELS
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'

### `ig_media_shares` · Compartidos de la media

> Number of shares of the reel.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `shares` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `shares` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de por vida de cada media ('Period is automatically set to lifetime'). Entre medias se suma; en el tiempo es acumulado (restar lecturas, no sumarlas).
- **Depende de**: desglose: tipos de media: FEED, REELS, STORY · privacidad: Story media metrics with values less than 5 return an error code 10 with the message (#10) Not enough viewers for the media to show insights.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'
- **Notas**: La definición dice 'the reel' aunque la tabla la da para FEED, REELS y STORY.

### `ig_media_total_interactions` · Interacciones totales de la media

> Number of likes, saves, comments, and shares on the reel, minus the number of unlikes, unsaves, and deleted comments. Metric in development.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `total_interactions` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `total_interactions` — citada: «Number of likes, saves, comments, and shares on the reel, minus the number of unlikes, unsaves, and deleted comments.» <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md>
- **Agregación**: aditiva (en desarrollo según Meta: no comparar contra el pasado). Conteo (o tiempo acumulado) que se suma entre días que no se solapan. Meta la marca «in development»: puede cambiar de definición; no se compara contra el pasado. No es una métrica estimada ni modelada. (Revisión ciega 2026-12-04: «en desarrollo» no es «estimada».)
- **Depende de**: desglose: tipos de media: FEED, REELS, STORY · privacidad: Story media metrics with values less than 5 return an error code 10 with the message (#10) Not enough viewers for the media to show insights.
- **Vigencia**: vigente (v27.0)
- **Trampas**: contar con ella interacciones de anuncios: 'Metrics such as comments, likes, views, and total_interactions report organic interaction metrics only; interactions on ads containing a media object are not counted.' · recalcularla como likes + saved + comments + shares y esperar que cuadre (no incluye reposts ni replies según la definición) · compararla con engagement (retirada), que solo sumaba likes y comentarios · sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'

### `ig_media_views` · Visualizaciones de la media (Instagram)

> Total number of times IG Media has been played on Instagram. Metric in development.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `views` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `views` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva (en desarrollo según Meta: no comparar contra el pasado). Conteo (o tiempo acumulado) que se suma entre días que no se solapan. Meta la marca «in development»: puede cambiar de definición; no se compara contra el pasado. No es una métrica estimada ni modelada. (Revisión ciega 2026-12-04: «en desarrollo» no es «estimada».)
- **Depende de**: desglose: tipos de media: FEED, REELS, STORY · privacidad: Story media metrics with values less than 5 return an error code 10 with the message (#10) Not enough viewers for the media to show insights.
- **Vigencia**: vigente (v27.0)
- **Trampas**: contar con ella interacciones de anuncios: 'Metrics such as comments, likes, views, and total_interactions report organic interaction metrics only; interactions on ads containing a media object are not counted.' · sumarla con facebook_views sin pasar por crossposted_views · sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'
- **Notas**: Reemplaza en la práctica a impressions (retirada para media creada desde el 2-jul-2024), plays y video_views.

### `ig_media_total_comments` · Comentarios totales (todas las superficies)

> Total number of comments on the media across all surfaces, including comments on associated promoted/boosted/ad media. Available for Instagram API with Facebook Login only.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `total_comments` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `total_comments` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de por vida de cada media ('Period is automatically set to lifetime'). Entre medias se suma; en el tiempo es acumulado (restar lecturas, no sumarlas).
- **Depende de**: desglose: tipos de media: FEED, REELS
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar comments + total_comments (doble conteo) · sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'
- **Notas**: Disponible desde el 22-abr-2026.

### `ig_media_total_likes` · Me gusta totales (todas las superficies)

> Total number of likes on the media across all surfaces, including likes on associated promoted/boosted/ad media. Available for Instagram API with Facebook Login only.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `total_likes` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `total_likes` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de por vida de cada media ('Period is automatically set to lifetime'). Entre medias se suma; en el tiempo es acumulado (restar lecturas, no sumarlas).
- **Depende de**: desglose: tipos de media: FEED, REELS
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar likes + total_likes (doble conteo) · sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'
- **Notas**: Disponible desde el 22-abr-2026.

### `ig_media_total_views` · Visualizaciones totales (todas las superficies)

> Total number of times the media has been seen across all surfaces, including views from promoted/boosted/ad media and Facebook. Available for Instagram API with Facebook Login only.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `total_views` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `total_views` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de por vida de cada media ('Period is automatically set to lifetime'). Entre medias se suma; en el tiempo es acumulado (restar lecturas, no sumarlas).
- **Depende de**: desglose: tipos de media: FEED, REELS, STORY · privacidad: Story media metrics with values less than 5 return an error code 10 with the message (#10) Not enough viewers for the media to show insights.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar views + total_views (doble conteo) · el changelog del 22-abr-2026 la describe como 'video media only' y la referencia la da también para FEED y STORY · sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · pedirla para una media dentro de un álbum: 'Insights data is not available for any media within an Instagram Media album.'

### `ig_media_impressions` · Impresiones de la media (retirada para media desde el 2-jul-2024)

> Total number of times your app user's Instagram Media object has been seen.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: `impressions` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `impressions` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de por vida de cada media ('Period is automatically set to lifetime'). Entre medias se suma; en el tiempo es acumulado (restar lecturas, no sumarlas).
- **Depende de**: desglose: FEED, STORY
- **Vigencia**: retirada (v27.0) desde v22.0 (2025-01-21); todas las versiones 2025-04-21, para media creada el 2-jul-2024 o después; reemplazo `ig_media_views` — «API requests with the impressions metric will continue to return data for media created on or before July 1, 2024 for v21.0 and older. API requests made after April 21, 2025 for media created on or after July 2, 2024 will return an error.» <https://developers.facebook.com/documentation/instagram-platform/changelog.md>
- **Trampas**: mezclar en una serie impressions (media vieja) y views (media nueva) · sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas
- **Notas**: La referencia de media dice 'For media created after July 2, 2024, this metric is deprecated. For media created before July 2, 2024, this metric will still be available.' El changelog la deja viva solo hasta v21.0 para media del 1-jul-2024 o antes. views se presentó en la misma entrada; Meta no escribe 'replace' para Instagram.

### `ig_media_plays` · Reproducciones del reel (retirada)

> Applies to v22.0+. Will apply to all versions April 21, 2025. … plays on media insights

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/changelog.md> (consultado 2026-12-04). Campo de Meta: `plays` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `plays` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Solo datos históricos; conteo de por vida por media.
- **Vigencia**: retirada (v27.0) desde v22.0 (2025-01-21); todas las versiones 2025-04-21; reemplazo `ig_media_views` — «Applies to v22.0+. Will apply to all versions April 21, 2025. … plays on media insights» <https://developers.facebook.com/documentation/instagram-platform/changelog.md>
- **Trampas**: empalmar plays y views sin marcar el corte
- **Notas**: Ninguna página vigente de developers.facebook.com conserva su definición. El reemplazo por views es inferencia: Meta la retira en la misma entrada que introduce views; el blog de creadores dice para Facebook 'On reels and videos, Plays will now be called Views. How Views are calculated will not change'.

### `ig_media_video_views` · Reproducciones de video (retirada)

> The video media metric video_views will no longer be supported.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/changelog.md> (consultado 2026-12-04). Campo de Meta: `video_views` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `video_views` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Solo datos históricos; conteo de por vida por media.
- **Vigencia**: retirada (v27.0) desde v21.0 (2024-10-02); todas las versiones 2025-01-08 — «The video media metric video_views will no longer be supported.» <https://developers.facebook.com/documentation/instagram-platform/changelog.md>
- **Trampas**: no hay reemplazo nombrado; views es el sustituto de facto, no declarado
- **Notas**: Sin definición vigente en developers.facebook.com. Sin reemplazo nombrado por Meta.

### `ig_media_engagement` · Engagement de la media (retirada)

> Total number of likes and comments on the media object

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/insights.md> (consultado 2026-12-04). Campo de Meta: `engagement` · Instagram Platform · Insights de media (/<IG_MEDIA_ID>/insights) · niveles: ig_media.

- **Fórmula** (conteo): `engagement` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Solo datos históricos; conteo de por vida por media.
- **Vigencia**: retirada (v27.0) desde v18.0 (2023-09-12); todas las versiones 2023-12-11; reemplazo `ig_media_total_interactions` — «total_interactions, which is listed as an alternative for some of the deprecated metrics, is currently only available using version 18.0 and does not work with older versions.» <https://developers.facebook.com/documentation/instagram-platform/changelog.md>
- **Trampas**: comparar engagement (likes + comentarios) con total_interactions (incluye guardados y compartidos): no son la misma suma
- **Notas**: La definición sale de la respuesta de ejemplo de la guía de insights de Instagram, que todavía la usa. Meta dice que total_interactions es 'alternative' para 'some of the deprecated metrics' sin decir cuáles.

### `threads_media_views` · Visualizaciones de la publicación (Threads)

> The number of times your post was played or displayed.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/threads/insights.md> (consultado 2026-12-04). Campo de Meta: `views` · Threads API · Insights de media (/{threads-media-id}/insights) · niveles: threads_media.

- **Fórmula** (conteo): `views` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva (en desarrollo según Meta: no comparar contra el pasado). Conteo (o tiempo acumulado) que se suma entre días que no se solapan. Meta la marca «in development»: puede cambiar de definición; no se compara contra el pasado. No es una métrica estimada ni modelada. (Revisión ciega 2026-12-04: «en desarrollo» no es «estimada».)
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · las publicaciones REPOST_FACADE devuelven un array vacío · no capta métricas de respuestas anidadas ('Returned metrics do not capture nested replies' metrics.')

### `threads_media_likes` · Me gusta de la publicación (Threads)

> The number of likes on the post.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/threads/insights.md> (consultado 2026-12-04). Campo de Meta: `likes` · Threads API · Insights de media (/{threads-media-id}/insights) · niveles: threads_media.

- **Fórmula** (conteo): `likes` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de por vida por publicación (la respuesta trae period lifetime). Entre publicaciones se suma; en el tiempo es acumulado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · las publicaciones REPOST_FACADE devuelven un array vacío · no capta métricas de respuestas anidadas ('Returned metrics do not capture nested replies' metrics.')

### `threads_media_replies` · Respuestas de la publicación (Threads)

> The number of replies on the post. Note: When the requested media is a root post, this number includes total replies. If the media is itself a reply, this number includes only direct replies.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/threads/insights.md> (consultado 2026-12-04). Campo de Meta: `replies` · Threads API · Insights de media (/{threads-media-id}/insights) · niveles: threads_media.

- **Fórmula** (conteo): `replies` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de por vida por publicación (la respuesta trae period lifetime). Entre publicaciones se suma; en el tiempo es acumulado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar las replies de una publicación raíz y de sus respuestas: la raíz ya incluye el total · sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · las publicaciones REPOST_FACADE devuelven un array vacío · no capta métricas de respuestas anidadas ('Returned metrics do not capture nested replies' metrics.')

### `threads_media_reposts` · Republicaciones (Threads)

> The number of times the post was reposted.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/threads/insights.md> (consultado 2026-12-04). Campo de Meta: `reposts` · Threads API · Insights de media (/{threads-media-id}/insights) · niveles: threads_media.

- **Fórmula** (conteo): `reposts` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de por vida por publicación (la respuesta trae period lifetime). Entre publicaciones se suma; en el tiempo es acumulado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · las publicaciones REPOST_FACADE devuelven un array vacío · no capta métricas de respuestas anidadas ('Returned metrics do not capture nested replies' metrics.')

### `threads_media_quotes` · Citas (Threads)

> The number of times the post was quoted.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/threads/insights.md> (consultado 2026-12-04). Campo de Meta: `quotes` · Threads API · Insights de media (/{threads-media-id}/insights) · niveles: threads_media.

- **Fórmula** (conteo): `quotes` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de por vida por publicación (la respuesta trae period lifetime). Entre publicaciones se suma; en el tiempo es acumulado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · las publicaciones REPOST_FACADE devuelven un array vacío · no capta métricas de respuestas anidadas ('Returned metrics do not capture nested replies' metrics.')

### `threads_media_shares` · Compartidos (Threads)

> The number of shares of your Threads posts.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/threads/insights.md> (consultado 2026-12-04). Campo de Meta: `shares` · Threads API · Insights de media (/{threads-media-id}/insights) · niveles: threads_media.

- **Fórmula** (conteo): `shares` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva (en desarrollo según Meta: no comparar contra el pasado). Conteo (o tiempo acumulado) que se suma entre días que no se solapan. Meta la marca «in development»: puede cambiar de definición; no se compara contra el pasado. No es una métrica estimada ni modelada. (Revisión ciega 2026-12-04: «en desarrollo» no es «estimada».)
- **Vigencia**: vigente (v27.0)
- **Trampas**: sumar lecturas diarias de una métrica lifetime: es un acumulado, se restan lecturas · las publicaciones REPOST_FACADE devuelven un array vacío · no capta métricas de respuestas anidadas ('Returned metrics do not capture nested replies' metrics.')
- **Notas**: Añadida el 28-oct-2024.

### `threads_user_views` · Visitas al perfil de Threads

> The number of times your profile was viewed.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/threads/insights.md> (consultado 2026-12-04). Campo de Meta: `views` · Threads API · Insights de usuario (/{threads-user-id}/threads_insights) · niveles: threads_user.

- **Fórmula** (conteo): `views` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: serie diaria de un conteo de veces; los valores diarios se suman.
- **Vigencia**: vigente (v27.0)
- **Trampas**: compararla con views de las publicaciones: a nivel usuario views son VISITAS AL PERFIL, no visualizaciones de contenido · pedir datos anteriores al 13-abr-2024 (timestamp 1712991600): se rechazan

### `threads_user_likes` · Me gusta en las publicaciones (Threads, usuario)

> The number of likes on your posts.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/threads/insights.md> (consultado 2026-12-04). Campo de Meta: `likes` · Threads API · Insights de usuario (/{threads-user-id}/threads_insights) · niveles: threads_user.

- **Fórmula** (conteo): `likes` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos del rango since/until (por defecto 'yesterday through today'); totales de rangos que no se solapan se suman.
- **Vigencia**: vigente (v27.0)
- **Trampas**: pedir datos anteriores al 13-abr-2024 (timestamp 1712991600): se rechazan

### `threads_user_replies` · Respuestas (Threads, usuario)

> The number of replies on your posts. Note: This number includes only top-level replies.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/threads/insights.md> (consultado 2026-12-04). Campo de Meta: `replies` · Threads API · Insights de usuario (/{threads-user-id}/threads_insights) · niveles: threads_user.

- **Fórmula** (conteo): `replies` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos del rango since/until (por defecto 'yesterday through today'); totales de rangos que no se solapan se suman.
- **Vigencia**: vigente (v27.0)
- **Trampas**: compararla con la suma de replies por publicación raíz (esas incluyen respuestas a respuestas) · pedir datos anteriores al 13-abr-2024 (timestamp 1712991600): se rechazan

### `threads_user_reposts` · Republicaciones (Threads, usuario)

> The number of times your posts were reposted.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/threads/insights.md> (consultado 2026-12-04). Campo de Meta: `reposts` · Threads API · Insights de usuario (/{threads-user-id}/threads_insights) · niveles: threads_user.

- **Fórmula** (conteo): `reposts` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos del rango since/until (por defecto 'yesterday through today'); totales de rangos que no se solapan se suman.
- **Vigencia**: vigente (v27.0)
- **Trampas**: pedir datos anteriores al 13-abr-2024 (timestamp 1712991600): se rechazan

### `threads_user_quotes` · Citas (Threads, usuario)

> The number of times your posts were quoted.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/threads/insights.md> (consultado 2026-12-04). Campo de Meta: `quotes` · Threads API · Insights de usuario (/{threads-user-id}/threads_insights) · niveles: threads_user.

- **Fórmula** (conteo): `quotes` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo de eventos del rango since/until (por defecto 'yesterday through today'); totales de rangos que no se solapan se suman.
- **Vigencia**: vigente (v27.0)
- **Trampas**: pedir datos anteriores al 13-abr-2024 (timestamp 1712991600): se rechazan

### `threads_user_clicks` · Clics en enlaces compartidos (Threads)

> The number of times people clicked on URLs you shared.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/threads/insights.md> (consultado 2026-12-04). Campo de Meta: `clicks` · Threads API · Insights de usuario (/{threads-user-id}/threads_insights) · niveles: threads_user.

- **Fórmula** (conteo): `clicks` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: aditiva. Inferencia: conteo por URL; se suma entre URLs y entre rangos que no se solapan.
- **Depende de**: desglose: link_url (un valor por URL)
- **Vigencia**: vigente (v27.0)
- **Trampas**: pedir datos anteriores al 13-abr-2024 (timestamp 1712991600): se rechazan
- **Notas**: Añadida el 2-jul-2025. La respuesta trae link_total_values con un valor por link_url.

### `threads_user_followers_count` · Seguidores en Threads (foto)

> Your total number of followers on Threads.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/threads/insights.md> (consultado 2026-12-04). Campo de Meta: `followers_count` · Threads API · Insights de usuario (/{threads-user-id}/threads_insights) · niveles: threads_user.

- **Fórmula** (cuentas (foto)): `followers_count` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: semiaditiva. FOTO: total actual; 'This metric does not support the since and until parameters.' No se suma en el tiempo; guardar lecturas para tener serie.
- **Vigencia**: vigente (v27.0)
- **Trampas**: intentar una serie con since/until · pedir datos anteriores al 13-abr-2024 (timestamp 1712991600): se rechazan

### `threads_user_follower_demographics` · Demografía de seguidores (Threads)

> The demographic characteristics of followers, including countries, cities, and gender distribution.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/threads/insights.md> (consultado 2026-12-04). Campo de Meta: `follower_demographics` · Threads API · Insights de usuario (/{threads-user-id}/threads_insights) · niveles: threads_user.

- **Fórmula** (seguidores por segmento): `follower_demographics` — derivación: Métrica primitiva: el valor lo calcula y entrega Meta; no hay fórmula que reconstruir desde otros campos.
- **Agregación**: semiaditiva. FOTO de distribución; no admite since/until; no se suma en el tiempo.
- **Depende de**: desglose: un solo breakdown: country, city, age o gender · privacidad: A Threads profile must have at least 100 followers to fetch this metric.
- **Vigencia**: vigente (v27.0)
- **Trampas**: pedir dos breakdowns a la vez · pedir datos anteriores al 13-abr-2024 (timestamp 1712991600): se rechazan

### `seguidores_netos_pagina_fb` · Seguidores netos de la Página en un periodo

> Net followers: The number of new followers minus the number of unfollows during this period.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/144825579583746> (consultado 2026-12-04). Campo de Meta: `page_follows` · Graph API · Page Insights (derivada de page_follows) · niveles: page.

- **Fórmula** (conteo): `page_follows_fin - page_follows_inicio` — derivación: page_follows es el total acumulado al cierre de cada día (una foto): los netos del periodo son la última lectura menos la del día previo al inicio. Coincide con «nuevos − dejaron de seguir» del Centro de ayuda solo si page_follows es el acumulado de por vida. (Revisión ciega 2026-12-04.)
- **Agregación**: aditiva. Inferencia: por ser diferencia de fotos, los netos de periodos contiguos que no se solapan se suman (la suma telescópica da la diferencia total).
- **Depende de**: privacidad: You must have at least 100 followers who are not also friends to learn more about your audience.
- **Vigencia**: vigente (v27.0)
- **Trampas**: calcularla sumando page_follows · usar page_daily_follows: su definición en la API es 'Not defined'

### `tasa_interaccion_ig_media_por_alcance_derivada` · Tasa de interacción por alcance (media de Instagram)

> Number of likes, saves, comments, and shares on the reel, minus the number of unlikes, unsaves, and deleted comments. Metric in development.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md> (consultado 2026-12-04). Campo de Meta: ninguno · Instagram Platform · Insights de media (derivada) · niveles: ig_media.

- **Fórmula** (porcentaje): `total_interactions ÷ reach × 100` — derivación: Meta NO define una tasa de interacción en ninguna página consultada (referencias de Instagram, Centro de ayuda 'About Instagram insights'). Se deriva de dos campos citados de /<IG_MEDIA_ID>/insights: total_interactions ('Number of likes, saves, comments, and shares on the reel, minus the number of unlikes, unsaves, and deleted comments.') y reach ('Number of unique Instagram users that have seen the reel at least once.'). Elegir reach (y no followers_count ni views) como denominador es decisión del glosario.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta) (en desarrollo según Meta: no comparar contra el pasado). El alcance de cada media cuenta personas únicas: sumarlo entre medias duplica personas. La tasa vale por media; para varias, pídela a nivel de cuenta. (Revisión ciega 2026-12-04.) Meta: «Metric is estimated.» <https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media/insights.md>
- **Vigencia**: vigente (v27.0)
- **Trampas**: promediar la tasa de cada post · usar el reach de la cuenta como denominador de la suma de interacciones de medias · mezclar total_interactions orgánico de media con reach que incluye anuncios
- **Notas**: Fórmula de negocio sobre campos de Meta; no presentarla como 'la tasa de interacción de Meta'.

### `tasa_interaccion_ig_cuenta_por_alcance_derivada` · Tasa de interacción por alcance (cuenta de Instagram, rango)

> The total number of post interactions, story interactions, reels interactions, video interactions and live video interactions, including any interactions on boosted content.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights.md> (consultado 2026-12-04). Campo de Meta: ninguno · Instagram Platform · Insights de cuenta (derivada) · niveles: ig_user.

- **Fórmula** (porcentaje): `total_interactions ÷ reach × 100` — derivación: Meta no define la tasa. Se deriva de total_interactions ('The total number of post interactions, story interactions, reels interactions, video interactions and live video interactions, including any interactions on boosted content.') y reach ('The number of unique accounts that have seen your content, at least once, including in ads.') de /<IG_ID>/insights, ambos pedidos con metric_type=total_value para el mismo rango.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). El denominador son cuentas únicas del rango: la tasa de un mes no se obtiene de las tasas ni de los reach diarios; hay que pedir a Meta el reach del rango exacto. Meta: «This metric is estimated.» <https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights.md>
- **Vigencia**: vigente (v27.0)
- **Trampas**: dividir la suma de interacciones diarias entre la suma de reach diarios · comparar meses con distinta retención: 'User Metrics data is stored for up to 90 days.'

### `tasa_interaccion_pagina_fb_derivada` · Tasa de interacción de la Página por espectadores únicos

> The number of times people have engaged with your posts through reactions, comments, shares and more.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US> (consultado 2026-12-04). Campo de Meta: ninguno · Graph API · Page Insights (derivada) · niveles: page.

- **Fórmula** (porcentaje): `page_post_engagements ÷ page_total_media_view_unique × 100` — derivación: Meta no define la tasa. Se deriva de page_post_engagements ('The number of times people have engaged with your posts through reactions, comments, shares and more.') y page_total_media_view_unique ('The number of total unique media viewers for FB page'), ambos de la referencia v27 con el mismo period (day, week o days_28).
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). El denominador es de únicos: solo se calcula con ambos valores para la misma ventana que entrega Meta (p. ej. days_28 con days_28); no se suman días ni se promedian tasas. Meta: «Metrics generated with the _unique suffix are approximate and may not be 100% accurate.» <https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US>
- **Vigencia**: vigente (v27.0)
- **Trampas**: el numerador excluye Reels ('Interactions on Reels are not included.') y el denominador no: la tasa sale sesgada a la baja en Páginas con muchos reels · empalmar con la tasa histórica calculada sobre page_impressions_unique

## Mensajería (83)

| id | Nombre | Fórmula | Unidad | Clase | Agregación | Vigencia |
|---|---|---|---|---|---|---|
| `tarifa_mercado_categoria` | Tarifa por mensaje según mercado del destinatario y categoría | `tarifa(mercado(codigo_pais_destinatario), categoria) — con mercado = país nombrado en la tarjeta, o su región «Rest of …», o «Other»; categoria ∈ {marketing, utility, authentication, authentication-international, service, Meta Business Agent}` | moneda de la cuenta de mensajería por mensaje entregado (USD, MXN u otra de las 16) | meta | no-aplica | vigente |
| `costo_mensaje` | Costo de un mensaje de WhatsApp (regla condicional) | `costo = 0 si no se entregó; si categoria == meta_business_agent: tokens_facturables × 2.00/1e6 USD (también dentro de FEP); si no, 0 si el mensaje está en FEP abierta; 0 si categoria == service y (n_servicio_entregados_mes_numero ≤ 1000 o la cuenta es PAID_EXEMPT); 0 si es utility dentro de CSW y fecha < 2026-10-01; en otro caso tarifa(mercado, categoria, nivel_de_volumen) — en grupos, × participantes a los que se entregó` | moneda de la cuenta de mensajería por mensaje | derivada | no-aplica | vigente |
| `ventana_atencion_cliente` | Ventana de atención al cliente (24 h) | `csw_abierta(t) = t < max(ts de mensajes y llamadas ENTRANTES del usuario) + 24 h` | booleano por par negocio–usuario e instante | meta | no-aplica | vigente |
| `ventana_entrada_gratuita` | Ventana de punto de entrada gratuito (FEP, anuncios que hacen clic a WhatsApp) | `fep_abierta(t) = existe respuesta del negocio r a un mensaje de anuncio CTWA, enviada con la CSW abierta, y r ≤ t ≤ fin_fep, con fin_fep ≤ r + 7 días (fin exacto: conversation.expiration_timestamp del webhook «sent»); en FEP: costo 0 para marketing, utility, authentication y service` | booleano por par negocio–usuario e instante | meta | no-aplica | vigente |
| `cupo_servicio_gratuito_mensual` | Cupo mensual de 1,000 mensajes de servicio gratis por número | `gratis_servicio(m) = (rango de m entre los mensajes de servicio ENTREGADOS por ese número en el mes de facturación) ≤ 1000; mes = mes calendario en la zona horaria de la cuenta de mensajería` | mensajes de servicio entregados por número y mes | meta | no-aplica | vigente |
| `niveles_volumen_utilidad_autenticacion` | Niveles de volumen (tarifa escalonada de utility y authentication) | `costo_mes(mercado, cat) = Σ_niveles tarifa_nivel × mensajes_cobrados_en_el_nivel; el nivel se determina con el acumulado mensual del PORTAFOLIO (todas sus cuentas) para ese mercado–categoría` | moneda de la cuenta por mes, mercado y categoría | meta | no-aplica | vigente |
| `tarifa_autenticacion_internacional` | Tarifa de autenticación internacional | `si categoria == authentication y el negocio es elegible y t ≥ start_time(país) y el país del usuario tiene tarifa auth-intl y no es la ubicación principal del negocio: tarifa = auth_intl(mercado); si no, tarifa authentication` | moneda de la cuenta por mensaje de autenticación entregado | meta | no-aplica | vigente |
| `costo_mensaje_meta_business_agent` | Costo de un mensaje de Meta Business Agent (por tokens) | `(tokens_entrada + tokens_salida) × 2 ÷ 1000000` | USD (o moneda de la cuenta de Business Agent con FX diario) por mensaje entregado | meta | aditiva | vigente |
| `costo_mensaje_grupo` | Costo de un mensaje a un grupo de WhatsApp | `costo_grupo(m) = Σ_participantes_entregados tarifa(mercado(participante), categoria(m)) si m es facturable; 0 si no` | moneda de la cuenta por mensaje × participantes entregados | meta | no-aplica | vigente |
| `precio_maximo_marketing` | Precio máximo por entrega de mensaje de marketing (MM API) | `precio_max_por_entrega = bid_amount × multiplicador_pais × per_message_bid_multiplier / 1000 (en la unidad mínima de la moneda); costo_real ≤ precio_max_por_entrega` | unidad mínima de la moneda de la cuenta por 1,000 entregas (bid_amount) | meta | no-aplica | vigente |
| `pricing_type` | Tipo de precio del mensaje (webhook) | `facturable(m) = pricing.type == "regular" (deduplicado por statuses[].id)` | enum: regular \| free_customer_service \| free_entry_point \| free_group_customer_service | meta | no-aplica | vigente |
| `pricing_category` | Categoría de precio aplicada (webhook) | `tarifa aplicada = tarifa(mercado, pricing.category)` | enum: authentication \| authentication-international \| marketing \| marketing_lite \| marketing_lite_dynamic \| utility \| service \| referral_conversion \| group_marketing \| group_utility \| group_service | meta | no-aplica | vigente |
| `pricing_subtype` | Subtipo de precio: por qué un servicio es gratis | `motivo_gratis(m) = pricing.subtype ∈ {free_tier, paid_exempt}` | enum: free_tier \| paid_exempt | meta | no-aplica | vigente |
| `pricing_model` | Modelo de precio (webhook) | `modelo = pricing.pricing_model` | enum: PMP \| CBP | meta | no-aplica | vigente |
| `pricing_billable` | Facturable (booleano del webhook) | `pricing.billable — usar en su lugar pricing.type == "regular" junto con pricing.category` | booleano | meta | no-aplica | en-retiro → `pricing_type` |
| `pricing_cost_amount` | Costo estimado del mensaje en el webhook (solo precio máximo) | `cost_amount` | unidad base de la moneda (pricing.cost.currency) | meta | aditiva (estimada) | vigente |
| `analytics_sent` | Mensajes enviados (analytics) | `sent` | mensajes | meta | aditiva | vigente |
| `analytics_delivered` | Mensajes entregados (analytics) | `delivered` | mensajes | meta | aditiva | vigente |
| `conversation_analytics_conversation` | Conversaciones (analítica por conversación, deprecada) | `conversation` | conversaciones de 24 h (modelo CBP) | meta | aditiva | retirada |
| `conversation_analytics_cost` | Costo aproximado por conversación (deprecado) | `cost` | moneda de la cuenta de mensajería | meta | aditiva (estimada) | retirada → `pricing_analytics_cost` |
| `pricing_analytics_volume` | Mensajes entregados por categoría y tipo de precio | `volume` | mensajes entregados | meta | aditiva | vigente |
| `pricing_analytics_cost` | Costo aproximado de los mensajes entregados | `cost` | moneda de la cuenta de mensajería | meta | aditiva (estimada) | vigente |
| `mensajes_para_siguiente_nivel` | Mensajes que faltan para el siguiente nivel de volumen | `UPPER(tier) − volume (tier = "LOWER:UPPER"; si UPPER == "MAX" no hay siguiente nivel)` | mensajes | meta | no-aplica (estimada) | vigente |
| `template_analytics_sent` | Plantillas enviadas | `sent` | mensajes de plantilla | meta | aditiva | vigente |
| `template_analytics_delivered` | Plantillas entregadas | `delivered` | mensajes de plantilla | meta | aditiva | vigente |
| `template_analytics_read` | Plantillas leídas | `read` | mensajes leídos | meta | aditiva | vigente |
| `template_analytics_clicked_url_button` | Clics en botón URL de la plantilla | `clicked_url_button` | clics | meta | aditiva | vigente |
| `template_analytics_clicked_unique_url_button` | Clics únicos en botón URL | `clicked_unique_url_button` | cuentas de WhatsApp distintas | meta | no-aditiva-deduplicada | vigente |
| `template_analytics_clicked_quick_reply_button` | Clics en botones de respuesta rápida | `clicked_quick_reply_button` | clics | meta | aditiva | vigente |
| `template_analytics_amount_spent` | Gasto de la plantilla | `amount_spent` | moneda de la cuenta (unidades estándar) | meta | aditiva | vigente |
| `template_analytics_cost_per_delivered` | Costo por plantilla entregada | `amount_spent ÷ delivered` | moneda de la cuenta por mensaje entregado | meta | razon-de-sumas | vigente |
| `template_analytics_cost_per_url_button_click` | Costo por clic en botón URL | `amount_spent ÷ clicked_url_button` | moneda de la cuenta por clic | meta | razon-de-sumas | vigente |
| `template_analytics_amount_spent_publish_rate` | Gasto a tarifa publicada (MM API) | `amount_spent_publish_rate` | moneda de la cuenta | meta | aditiva | vigente |
| `template_analytics_amount_spent_max_price` | Gasto con precio máximo (MM API) | `amount_spent_max_price` | moneda de la cuenta | meta | aditiva | vigente |
| `group_analytics_sent` | Mensajes enviados al grupo | `sent` | mensajes | meta | aditiva | vigente |
| `group_analytics_delivered` | Entregas a participantes del grupo | `delivered` | entregas (mensaje × participante) | meta | aditiva | vigente |
| `group_analytics_read` | Lecturas de participantes del grupo | `read` | lecturas (mensaje × participante) | meta | aditiva | vigente |
| `group_analytics_participants_joined` | Ingresos de participantes al grupo | `joined` | veces | meta | aditiva | vigente |
| `group_analytics_participants_left` | Salidas de participantes del grupo | `left` | veces | meta | aditiva | vigente |
| `call_analytics_count` | Llamadas | `count` | llamadas | meta | aditiva | vigente |
| `call_analytics_cost` | Costo de llamadas | `cost` | moneda de la cuenta | meta | aditiva | vigente |
| `call_analytics_average_duration` | Duración media de llamada | `average_duration` | duración media (unidad no declarada por Meta) | no-verificada | razon-sin-componentes | vigente |
| `mba_billable_messages` | Mensajes facturables de Meta Business Agent | `billable_messages` | mensajes | meta | aditiva | vigente |
| `mba_billable_tokens` | Tokens facturables de Meta Business Agent | `billable_tokens` | tokens (entrada + salida, sin caché) | meta | aditiva | vigente |
| `mba_cost` | Cargos de Meta Business Agent | `cost` | moneda de la cuenta de Business Agent | meta | aditiva | vigente |
| `messaging_conversation_started_7d` | Conversaciones de mensajería iniciadas | `messaging_conversations_started` | conversaciones iniciadas | centro-de-ayuda | aditiva | vigente |
| `cost_per_messaging_conversation_started` | Costo por conversación de mensajería iniciada | `spend ÷ messaging_conversations_started` | moneda de la cuenta publicitaria por conversación iniciada | centro-de-ayuda | razon-de-sumas | vigente |
| `messaging_first_reply` | Nuevos contactos de mensajería | `actions__onsite_conversion_messaging_first_reply` | cuentas que escriben por primera vez | centro-de-ayuda | no-aditiva-deduplicada (en desarrollo) | vigente |
| `cost_per_new_messaging_contact` | Costo por nuevo contacto de mensajería | `spend ÷ messaging_first_reply` | moneda de la cuenta publicitaria por contacto | centro-de-ayuda | no-aditiva-deduplicada (en desarrollo) | vigente |
| `total_messaging_connection` | Conexiones de mensajería | `actions__onsite_conversion_total_messaging_connection` | personas | centro-de-ayuda | no-aditiva-deduplicada | vigente |
| `messaging_block` | Bloqueos de mensajería | `actions__onsite_conversion_messaging_block` | veces | centro-de-ayuda | aditiva | vigente |
| `onsite_purchase_messaging` | Compras en Meta (incluye compras en mensajería) | `actions__onsite_conversion_purchase` | compras | centro-de-ayuda | aditiva | vigente |
| `marketing_messages_delivered` | Mensajes de marketing entregados (Insights) | `marketing_messages_delivered` | mensajes | meta | aditiva (estimada) | vigente |
| `marketing_messages_delivery_rate` | Tasa de entrega de mensajes de marketing | `marketing_messages_delivered ÷ marketing_messages_sent` | razón (Meta no dice si en % o fracción) | meta | razon-de-sumas | vigente |
| `marketing_messages_read_rate` | Tasa de lectura de mensajes de marketing | `marketing_messages_read ÷ marketing_messages_delivered × 100` | porcentaje (los ejemplos lo muestran en %) | meta | razon-de-sumas | vigente |
| `marketing_messages_read_rate_benchmark` | Referencia de tasa de lectura (percentil 75 de pares) | `marketing_messages_read_rate_benchmark` | porcentaje | meta | no-aditiva-deduplicada (estimada) | vigente |
| `marketing_messages_click_rate_benchmark` | Referencia de tasa de clics (percentil 75 de pares) | `marketing_messages_click_rate_benchmark` | porcentaje | meta | no-aditiva-deduplicada (estimada) | vigente |
| `marketing_messages_link_btn_click` | Clics en enlaces de mensajes de marketing | `marketing_messages_link_btn_click` | clics | meta | aditiva | vigente |
| `marketing_messages_link_btn_click_rate` | Tasa de clics de mensajes de marketing | `marketing_messages_link_btn_click ÷ marketing_messages_delivered × 100` | porcentaje | meta | razon-de-sumas | vigente |
| `marketing_messages_spend` | Gasto en mensajes de marketing | `marketing_messages_spend` | moneda de la cuenta publicitaria | meta | aditiva | vigente |
| `marketing_messages_cost_per_delivered` | Costo por mensaje de marketing entregado | `marketing_messages_spend ÷ marketing_messages_delivered` | moneda por mensaje entregado | meta | razon-de-sumas | vigente |
| `marketing_messages_cost_per_link_btn_click` | Costo por clic en mensaje de marketing | `marketing_messages_spend ÷ marketing_messages_link_btn_click` | moneda por clic | meta | razon-de-sumas | vigente |
| `messages_delivered` | Mensajes de marketing entregados (campo nuevo) | `messages_delivered` | mensajes | meta | aditiva | vigente |
| `messages_delivered_ctr` | CTR de mensajes entregados | `messages_delivered_ctr` | porcentaje | meta | razon-sin-componentes | vigente |
| `read_rate` | Tasa de lectura de mensajes de marketing (campo nuevo) | `read_rate` | porcentaje | meta | razon-sin-componentes | vigente |
| `cost_per_message_delivered` | Costo por mensaje entregado (campo nuevo) | `spend ÷ messages_delivered` | moneda por mensaje | meta | razon-de-sumas | vigente |
| `page_messages_new_conversations_unique` | Conversaciones nuevas (Messenger) | `page_messages_new_conversations_unique` | conversaciones | meta | no-aditiva-deduplicada | vigente |
| `page_messages_blocked_conversations_unique` | Conversaciones bloqueadas (Messenger) | `page_messages_blocked_conversations_unique` | conversaciones | meta | no-aditiva-deduplicada | vigente |
| `page_messages_reported_conversations_unique` | Conversaciones reportadas (Messenger) | `page_messages_reported_conversations_unique` | conversaciones | meta | no-aditiva-deduplicada | vigente |
| `page_messages_total_messaging_connections` | Conexiones de mensajería de la página | `page_messages_total_messaging_connections` | personas | meta | no-aditiva-deduplicada | vigente |
| `page_messages_sent` | Mensajes de marketing enviados (Messenger) | `page_messages_sent` | mensajes | meta | aditiva (en desarrollo) | vigente |
| `page_messages_read_ratio` | Proporción de mensajes de marketing leídos (Messenger) | `page_messages_read_ratio` | proporción | meta | razon-sin-componentes (en desarrollo) | vigente |
| `page_messages_engagement` | Interacciones con mensajes de marketing (Messenger) | `page_messages_engagement` | toques | meta | aditiva (en desarrollo) | vigente |
| `page_messages_order_count` | Pedidos creados en mensajería | `page_messages_order_count` | pedidos | meta | aditiva (en desarrollo) | vigente |
| `page_messages_paid_order_earnings` | Ingresos aproximados de pedidos por mensajería | `page_messages_paid_order_earnings` | moneda (aproximada) | meta | estimada-modelada (estimada) (en desarrollo) | vigente |
| `page_messages_with_business_outcomes` | Conexiones con al menos un pedido | `page_messages_with_business_outcomes` | conexiones (personas) | meta | no-aditiva-deduplicada (en desarrollo) | vigente |
| `recurring_notifications_tokens` | Suscripciones netas a mensajes de marketing | `recurring_notifications_tokens` | suscripciones netas (por tema) | meta | aditiva (en desarrollo) | vigente |
| `costo_meta_por_conversacion` | Costo Meta de mensajería por conversación | `costo_meta ÷ conversaciones` | moneda por conversación | derivada | razon-de-sumas | vigente |
| `mensajes_por_conversacion` | Mensajes del negocio por conversación | `mensajes_salientes ÷ conversaciones` | mensajes por conversación | derivada | razon-de-sumas | vigente |
| `tasa_entrega_whatsapp` | Tasa de entrega de WhatsApp | `delivered ÷ sent` | proporción | derivada | razon-de-sumas | vigente |
| `tasa_lectura_plantilla` | Tasa de lectura de una plantilla | `read ÷ delivered × 100` | porcentaje | derivada | razon-de-sumas | vigente |
| `ctr_boton_url_plantilla` | Tasa de clic en botón URL de una plantilla | `clicked_url_button ÷ delivered × 100` | porcentaje | derivada | razon-de-sumas | vigente |
| `costo_promedio_mensaje_whatsapp` | Costo promedio por mensaje entregado | `cost ÷ volume` | moneda por mensaje entregado | derivada | razon-de-sumas (estimada) | vigente |

### `tarifa_mercado_categoria` · Tarifa por mensaje según mercado del destinatario y categoría

> Effective July 1, 2025 – Meta charges on a per-message basis, aligned to industry standards. Meta charges by category–market, and only for messages from businesses to users.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Platform · Pricing (regla de cobro) · niveles: mensaje, mercado, categoria.

- **Regla**: tarifa(mercado(codigo_pais_destinatario), categoria) — con mercado = país nombrado en la tarjeta, o su región «Rest of …», o «Other»; categoria ∈ {marketing, utility, authentication, authentication-international, service, Meta Business Agent}
- **Agregación**: no-aplica. Es un precio unitario, no un conteo: entre filas no se suma ni se promedia; el precio medio efectivo se recalcula como Σcosto / Σmensajes facturables. Inferencia: la tarifa es un parámetro de la tarjeta.
- **Depende de**: desglose: mercado (código de país del DESTINATARIO), categoría, moneda de la cuenta, mes (tarjeta vigente)
- **Vigencia**: vigente
- **Trampas**: Usar el país del NEGOCIO o de la cuenta en lugar del código de país del DESTINATARIO. · Usar una tarifa «OTRO» genérica: cada país cae en su mercado nombrado, en su región «Rest of …» o en «Other», y las tres tienen tarifas distintas. · Aplicar la tarjeta del trimestre equivocado: las tarifas solo cambian el 1 de enero, abril, julio u octubre, a las 12 am de la zona horaria de la cuenta de mensajería. · Mezclar monedas: la tarjeta en MXN no es la de USD convertida al día; son tarjetas publicadas aparte.
- **Notas**: Tarjeta USD vigente desde el 1/oct/2026 (xlsx enlazado como «USD list rates» en la página; bajado hoy): Mexico marketing 0.0397, utility 0.0085, authentication 0.0085, service 0.0085, auth-intl n/a; North America 0.025/0.0034/0.0034/0.0034; Rest of Latin America 0.074/0.0113/0.0113/0.0113; Other 0.0604/0.0077/0.0077/0.0077; Meta Business Agent «$2.00 USD / 1 M (million) tokens» en todas. Tarjeta MXN (existe desde el 1/ene/2026): Mexico 0.7298 / 0.1565 / 0.1565 / 0.1565 MXN. México (MX, +52) es mercado nombrado. Hay tarjetas futuras «effective January 1, 2027» (Colombia sube utility/auth/service; la de USD baja India e Indonesia); México no aparece en esa lista de cambios. Los enlaces a las tarjetas son URLs firmadas de fbcdn que caducan: se cita la página. Página sin versión: las páginas de precios y analítica de WhatsApp y de Meta Business Agent no llevan versión de la Graph API; se verificó el 2026-12-04.

### `costo_mensaje` · Costo de un mensaje de WhatsApp (regla condicional)

> Meta charges for messages from businesses to WhatsApp users only, and only when the message is delivered (vs. sent). Meta charges based on the category of the message…

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/non-template-messages> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Platform · Pricing (regla de cobro) · niveles: mensaje.

- **Regla**: costo = 0 si no se entregó; si categoria == meta_business_agent: tokens_facturables × 2.00/1e6 USD (también dentro de FEP); si no, 0 si el mensaje está en FEP abierta; 0 si categoria == service y (n_servicio_entregados_mes_numero ≤ 1000 o la cuenta es PAID_EXEMPT); 0 si es utility dentro de CSW y fecha < 2026-10-01; en otro caso tarifa(mercado, categoria, nivel_de_volumen) — en grupos, × participantes a los que se entregó
- **Agregación**: no-aplica. El costo de cada mensaje se suma entre mensajes, días y números; pero el precio de un mensaje de utility o authentication depende de cuántos lleva el portafolio en el mes (niveles), así que no se recalcula mensaje a mensaje con la tarifa de lista: el total sale de pricing_analytics o de la factura (cita de https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing) Meta: «Volume tiers will be determined solely by Meta — All insights data is approximate due to small variations in data processing. Undue reliance should not be placed on insights data.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing>
- **Depende de**: desglose: número de teléfono del negocio, cuenta de mensajería, mercado, categoría, tipo de precio, mes
- **Vigencia**: vigente
- **Trampas**: Cobrar lo ENVIADO: Meta solo cobra lo entregado. · Cobrar los mensajes del usuario al negocio: no se cobran. · Suponer que FEP vuelve gratis todo: los mensajes de Meta Business Agent se cobran también en FEP. · Seguir tratando la utilidad dentro de la ventana de 24 h como gratis después del 1/oct/2026. · Aplicar el nivel de volumen a mensajes de servicio: el servicio no tiene niveles. · Contar dos veces un mensaje porque trae pricing en el webhook «sent» y otra vez en «delivered»/«read». · Sin método de pago, los de servicio después del cupo no se entregan (y por tanto no cuestan): no es ahorro, es mensaje perdido.
- **Notas**: Regla calculable mensaje a mensaje para ESTIMAR; el costo oficial es el de la factura y, como aproximación, pricing_analytics.cost. La política para «AI Providers» (servicio cobrado en mercados concretos desde el 16/feb/2026) es un régimen aparte y no se modela aquí. La factura manda: Meta escribe «Keep using the invoice as the source of truth for final charges.» (https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/pricing/max-price-billing-sku). Página sin versión: las páginas de precios y analítica de WhatsApp y de Meta Business Agent no llevan versión de la Graph API; se verificó el 2026-12-04.

### `ventana_atencion_cliente` · Ventana de atención al cliente (24 h)

> When a WhatsApp user messages you or calls you, a 24-hour timer called a customer service window starts. If the user messages or calls you again before the timer expires, the timer resets to 24 hours.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Platform · Pricing (regla de cobro) · niveles: par negocio–usuario.

- **Regla**: csw_abierta(t) = t < max(ts de mensajes y llamadas ENTRANTES del usuario) + 24 h
- **Agregación**: no-aplica. No es una cantidad sino un estado por par negocio–usuario: no se suma entre filas; se evalúa por par e instante. Se usa este valor por falta de «no aplica» en el esquema
- **Depende de**: desglose: par (número del negocio, usuario)
- **Vigencia**: vigente
- **Trampas**: Abrir o renovar la ventana con mensajes del NEGOCIO: solo la abren mensajes o llamadas del usuario. · Olvidar las llamadas: una llamada del usuario (aunque no se conteste) o que el usuario acepte una llamada del negocio también abre o renueva la ventana. · En grupos la ventana es del grupo entero: cualquier participante que escriba la abre para todos.
- **Notas**: Fuera de la ventana, un mensaje que no es plantilla falla con el error 131047 («More than 24 hours have passed since the recipient last replied to the sender number.», página de códigos de error). La ventana decide QUÉ se puede enviar; desde el 1/oct/2026 ya no decide si la utilidad es gratis. Página sin versión: las páginas de precios y analítica de WhatsApp y de Meta Business Agent no llevan versión de la Graph API; se verificó el 2026-12-04.

### `ventana_entrada_gratuita` · Ventana de punto de entrada gratuito (FEP, anuncios que hacen clic a WhatsApp)

> If a WhatsApp user messages you via an ad that clicks to WhatsApp (CTWA) using a device running our Android or iOS app (since our desktop and web apps are not supported):

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Platform · Pricing (regla de cobro) · niveles: par negocio–usuario.

- **Regla**: fep_abierta(t) = existe respuesta del negocio r a un mensaje de anuncio CTWA, enviada con la CSW abierta, y r ≤ t ≤ fin_fep, con fin_fep ≤ r + 7 días (fin exacto: conversation.expiration_timestamp del webhook «sent»); en FEP: costo 0 para marketing, utility, authentication y service
- **Agregación**: no-aplica. Estado por par negocio–usuario, no una cantidad (se usa este valor por falta de «no aplica»). Meta lo escribe así: «a free entry point window is tracked for the business and WhatsApp user pair, not for an individual Messaging account»
- **Depende de**: desglose: par (número del negocio, usuario); compartida entre cuentas de mensajería del mismo número
- **Vigencia**: vigente
- **Trampas**: Fijar 72 h: eso es de la tarificación por conversación (deprecada). Hoy Meta escribe «may remain open for up to 7 days». · Detectar el anuncio por ctwa_clid: en anuncios de Estados de WhatsApp ese campo no viene; el mensaje sigue trayendo referral (inferencia: solo se omite ctwa_clid). · Contar como FEP un clic desde WhatsApp Web o escritorio: no aplica. · Creer que solo puede usarla la cuenta que pagó el anuncio: la comparten todas las cuentas del número. · Tratar como gratis un mensaje de Meta Business Agent dentro de FEP.
- **Notas**: Meta solo da el tope («up to 7 days»), no cuándo se cierra antes: el fin real se lee en conversation.expiration_timestamp del webhook «sent» (v24+ solo trae conversation dentro de FEP; inferencia: ese timestamp es el fin de la ventana). En pricing el tipo es free_entry_point; en pricing_analytics, REFERRAL_CONVERSION / FREE_ENTRY_POINT. La respuesta que abre la FEP ya es gratis y la FEP corre desde ESA respuesta (no desde el clic). Página sin versión: las páginas de precios y analítica de WhatsApp y de Meta Business Agent no llevan versión de la Graph API; se verificó el 2026-12-04.

### `cupo_servicio_gratuito_mensual` · Cupo mensual de 1,000 mensajes de servicio gratis por número

> Each business phone number has one free tier of 1,000 delivered service messages per month. Meta charges as of the 1,001st service message per month, after the free tier has been used.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Platform · Pricing (regla de cobro) · niveles: número de teléfono del negocio, mes.

- **Regla**: gratis_servicio(m) = (rango de m entre los mensajes de servicio ENTREGADOS por ese número en el mes de facturación) ≤ 1000; mes = mes calendario en la zona horaria de la cuenta de mensajería
- **Agregación**: no-aplica. El cupo se consume con el conteo ACUMULADO del mes por número: se recalcula desde la suma de entregados del mes (no por día ni por cuenta). Inferencia de la regla citada
- **Depende de**: desglose: número de teléfono del negocio; mes en zona horaria de la cuenta
- **Vigencia**: vigente desde 2026-10-01 — «This only applies to service messages, as of 12am by Messaging account timezone on October 1, 2026.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing>
- **Trampas**: Contarlo por cuenta de mensajería o por portafolio: es por NÚMERO de teléfono. · Acumular lo no usado: no se arrastra al mes siguiente. · Cortar el mes en UTC: se reinicia a las 12 am de la zona horaria de la cuenta de mensajería. · Contar enviados: el cupo es de mensajes de servicio ENTREGADOS.
- **Notas**: Ya está en la página de Meta (el 30/09 solo lo decían proveedores). En el webhook, un mensaje de servicio dentro del cupo llega con type free_customer_service y subtype free_tier. Hueco: Meta no dice si los de servicio entregados dentro de una FEP consumen cupo. Página sin versión: las páginas de precios y analítica de WhatsApp y de Meta Business Agent no llevan versión de la Graph API; se verificó el 2026-12-04.

### `niveles_volumen_utilidad_autenticacion` · Niveles de volumen (tarifa escalonada de utility y authentication)

> Businesses can unlock lower utility and authentication rates based on the number of messages they send in a month, by market–category.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Platform · Pricing (regla de cobro) · niveles: portafolio de negocio, mercado, categoría, mes.

- **Regla**: costo_mes(mercado, cat) = Σ_niveles tarifa_nivel × mensajes_cobrados_en_el_nivel; el nivel se determina con el acumulado mensual del PORTAFOLIO (todas sus cuentas) para ese mercado–categoría
- **Agregación**: no-aplica. El nivel sale del acumulado mensual del portafolio por mercado–categoría: se recalcula desde sumas; no se puede calcular con los datos de una sola cuenta Meta: «Volume tiers will be determined solely by Meta — All insights data is approximate due to small variations in data processing. Undue reliance should not be placed on insights data.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing>
- **Depende de**: desglose: portafolio, mercado, categoría (utility / authentication / authentication-international), mes
- **Vigencia**: vigente
- **Trampas**: Aplicar la tarifa del nuevo nivel a TODO el mes: solo aplica a los mensajes dentro de ese nivel. · Calcular el nivel con una sola cuenta de mensajería: se acumula a nivel portafolio. · Contar los gratis (FEP) para el nivel: solo cuentan los cobrados. · Aplicar niveles a marketing o service: no tienen.
- **Notas**: México (USD, desde 1/oct/2026): utility lista 0.0085 hasta 1,000,000/mes y luego 0.0081, 0.0077, 0.0072, 0.0068, 0.0064; authentication lista hasta 250,000/mes (tabla «USD volume tiers» de la página). El webhook account_update VOLUME_BASED_PRICING_TIER_UPDATE avisa del cambio de nivel; pricing_analytics da el detalle con la dimensión TIER. Página sin versión: las páginas de precios y analítica de WhatsApp y de Meta Business Agent no llevan versión de la Graph API; se verificó el 2026-12-04.

### `tarifa_autenticacion_internacional` · Tarifa de autenticación internacional

> Specific markets have an authentication-international rate.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Platform · Pricing (regla de cobro) · niveles: mensaje, mercado.

- **Regla**: si categoria == authentication y el negocio es elegible y t ≥ start_time(país) y el país del usuario tiene tarifa auth-intl y no es la ubicación principal del negocio: tarifa = auth_intl(mercado); si no, tarifa authentication
- **Agregación**: no-aplica. Precio unitario condicionado a la elegibilidad del negocio; el costo agregado se recalcula con sumas (inferencia)
- **Depende de**: desglose: mercado, elegibilidad del negocio, start_time por país
- **Vigencia**: vigente
- **Trampas**: Suponer que no aplica a mercados nuevos: desde el 1/oct/2026 hay 18 mercados con tarifa auth-intl. · Olvidar que la elegibilidad es permanente.
- **Notas**: México no tiene tarifa auth-intl en la tarjeta USD vigente (n/a). En webhook la categoría es authentication-international; en pricing_analytics, AUTHENTICATION_INTERNATIONAL. Página sin versión: las páginas de precios y analítica de WhatsApp y de Meta Business Agent no llevan versión de la Graph API; se verificó el 2026-12-04.

### `costo_mensaje_meta_business_agent` · Costo de un mensaje de Meta Business Agent (por tokens)

> Per message, based on one per-token charge that encompasses AI agent processing (token consumption) and message delivery. Meta only charges for input and output tokens and does not charge for cache tokens.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Platform · Pricing (regla de cobro) · niveles: mensaje.

- **Fórmula** (USD (o moneda de la cuenta de Business Agent con FX diario) por mensaje entregado): `(tokens_entrada + tokens_salida) × 2 ÷ 1000000` — citada: «One global rate of $2.00 USD per 1 million (M) tokens.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing>
- **Agregación**: aditiva. Costo por mensaje: se suma. No tiene niveles de volumen ni mensajes gratis (cita: «Volume tiers: Do not apply.» y «Free messages: Do not apply.» en la misma página)
- **Depende de**: desglose: canal (whatsapp, instagram), sender_id, hora/día/mes
- **Vigencia**: vigente desde 2026-08-01 — «Effective August 1, 2026 - Meta will charge on a per-token basis for Meta Business Agent messages.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/non-template-messages>
- **Trampas**: Usar el «~4–5 cents» de los ejemplos como tarifa: es una estimación de Meta; el cobro es por token. · Tratarlo como gratis en FEP o dentro del cupo de servicio: ninguna de las dos exenciones aplica.
- **Notas**: Quinta categoría desde el 1/jul/2026 (cobro desde el 1/ago/2026). Los datos de uso salen del Business Agent Usage Insights API (fichas mba_*). Página sin versión: las páginas de precios y analítica de WhatsApp y de Meta Business Agent no llevan versión de la Graph API; se verificó el 2026-12-04.

### `costo_mensaje_grupo` · Costo de un mensaje a un grupo de WhatsApp

> …you are charged each time a billable message is delivered to someone in the group.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/pricing> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Platform · Pricing (regla de cobro) · niveles: mensaje, participante.

- **Regla**: costo_grupo(m) = Σ_participantes_entregados tarifa(mercado(participante), categoria(m)) si m es facturable; 0 si no
- **Agregación**: no-aplica. Se suma por participante entregado
- **Depende de**: desglose: participante, mercado
- **Vigencia**: vigente
- **Trampas**: Cobrar una vez por mensaje de grupo: se cobra por cada participante que lo recibió. · Usar el país del grupo: la tarifa es la del código de país de cada participante.
- **Notas**: Categorías de webhook propias: group_marketing, group_utility, group_service; type free_group_customer_service para los gratis. Página sin versión: las páginas de precios y analítica de WhatsApp y de Meta Business Agent no llevan versión de la Graph API; se verificó el 2026-12-04.

### `precio_maximo_marketing` · Precio máximo por entrega de mensaje de marketing (MM API)

> …when a max price is set, Meta will charge that max price or lower for delivery

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/pricing> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp · Marketing Messages API (max price) · niveles: plantilla, mensaje, país.

- **Regla**: precio_max_por_entrega = bid_amount × multiplicador_pais × per_message_bid_multiplier / 1000 (en la unidad mínima de la moneda); costo_real ≤ precio_max_por_entrega
- **Agregación**: no-aplica. Tope unitario, no un costo: no se suma; el costo real sale de pricing.cost.amount o de pricing_analytics (MARKETING_LITE_DYNAMIC)
- **Depende de**: desglose: plantilla, país del destinatario, mensaje
- **Vigencia**: vigente
- **Trampas**: Leer bid_amount como precio por mensaje: es por 1,000 entregas y en centavos/paise. · Confundirlo con un presupuesto: es un tope por entrega.
- **Notas**: Beta abierta desde el 1/oct/2026; GA tentativa Q2 2027. Desde el 1/nov/2026 el tráfico con precio máximo tiene SKU propio (MARKETING_LITE_DYNAMIC / marketing_lite_dynamic / amount_spent_max_price). Página sin versión: las páginas de precios y analítica de WhatsApp y de Meta Business Agent no llevan versión de la Graph API; se verificó el 2026-12-04.

### `pricing_type` · Tipo de precio del mensaje (webhook)

> regular — Indicates the message is billable.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/status> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Cloud API · Webhook messages (status) · objeto pricing · niveles: mensaje.

- **Regla**: facturable(m) = pricing.type == "regular" (deduplicado por statuses[].id)
- **Agregación**: no-aplica. Contar mensajes por tipo es aditivo SOLO tras deduplicar por id de mensaje: el objeto pricing viene en el webhook «sent» y en «delivered» o «read»
- **Depende de**: desglose: id de mensaje, categoría
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar pricing de los webhooks sent + delivered + read: el mismo mensaje se cuenta 2 veces. · Leer free_customer_service con la semántica vieja: hasta el 30/sep/2026 era utilidad o servicio en ventana; desde el 1/oct/2026 es servicio gratis (cupo o exento), con subtype que dice por qué. · Esperar el webhook «delivered»: si el mensaje se lee al llegar, Meta manda solo «read».
- **Notas**: Valores: regular (facturable; desde 1/oct/2026 incluye utilidad en ventana y servicio fuera del cupo), free_customer_service, free_entry_point, free_group_customer_service.

### `pricing_category` · Categoría de precio aplicada (webhook)

> Pricing category (rate) applied if billable.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/status> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Cloud API · Webhook messages (status) · objeto pricing · niveles: mensaje.

- **Regla**: tarifa aplicada = tarifa(mercado, pricing.category)
- **Agregación**: no-aplica. Dimensión de conteo: contar mensajes por categoría es aditivo tras deduplicar por id de mensaje
- **Depende de**: desglose: id de mensaje
- **Vigencia**: vigente (v27.0)
- **Trampas**: Escribir authentication_international con guion bajo: en pricing.category es authentication-international (con guion), en conversation.origin.type es authentication_international. · Tomar la categoría de la PLANTILLA como la cobrada: la cobrada es la del webhook (Meta puede recategorizar plantillas).
- **Notas**: La página no lista una categoría de webhook para Meta Business Agent (hueco). marketing_lite_dynamic existe desde el 1/nov/2026 (precio máximo).

### `pricing_subtype` · Subtipo de precio: por qué un servicio es gratis

> Pricing subtype. Only included for free service messages, to indicate why the message is free.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/status> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Cloud API · Webhook messages (status) · objeto pricing · niveles: mensaje.

- **Regla**: motivo_gratis(m) = pricing.subtype ∈ {free_tier, paid_exempt}
- **Agregación**: no-aplica. Conteo de mensajes por subtipo: aditivo tras deduplicar por id
- **Depende de**: desglose: id de mensaje
- **Vigencia**: vigente (v27.0) desde 2026-10-01
- **Trampas**: Leer free_tier como elegibilidad de gobierno/ONG: solo paid_exempt indica elegibilidad.
- **Notas**: Ejemplo de Meta para el cupo: {"billable": false, "pricing_model": "PMP", "type": "free_customer_service", "category": "service", "subtype": "free_tier"}.

### `pricing_model` · Modelo de precio (webhook)

> PMP — Indicates per-message pricing applies.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/status> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Cloud API · Webhook messages (status) · objeto pricing · niveles: mensaje.

- **Regla**: modelo = pricing.pricing_model
- **Agregación**: no-aplica. Dimensión; contar por modelo es aditivo tras deduplicar por id
- **Depende de**: desglose: id de mensaje
- **Vigencia**: vigente (v27.0)
- **Trampas**: Mezclar históricos CBP (por conversación) con PMP (por mensaje) en una misma serie de costo.
- **Notas**: CBP solo en webhooks anteriores al 1/jul/2025.

### `pricing_billable` · Facturable (booleano del webhook)

> Indicates if the message is billable (true) or not (false).

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/status> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Cloud API · Webhook messages (status) · objeto pricing · niveles: mensaje.

- **Regla**: pricing.billable — usar en su lugar pricing.type == "regular" junto con pricing.category
- **Agregación**: no-aplica. Conteo de facturables: aditivo tras deduplicar por id
- **Depende de**: desglose: id de mensaje
- **Vigencia**: en-retiro (v27.0) desde anunciado sin fecha (consultado 2026-12-04); reemplazo `pricing_type` — «The billable property will be deprecated in a future versioned release. Use pricing.type and pricing.category together to determine whether a message is billable and, if so, its billing rate.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/status>
- **Trampas**: Construir lógica nueva sobre billable: Meta anunció su retiro (sin fecha ni versión).
- **Notas**: Retiro anunciado sin versión: se marca en-retiro con desde = null.

### `pricing_cost_amount` · Costo estimado del mensaje en el webhook (solo precio máximo)

> Cost of the delivered or read message. Appears on delivered and read events. The unit is the currency base unit (dollar for USD, rupee for INR), consistent with the analytics API cost field.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/pricing> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Cloud API · Webhook messages (status) · objeto pricing (solo con precio máximo) · niveles: mensaje.

- **Fórmula** (unidad base de la moneda (pricing.cost.currency)): `cost_amount`
- **Agregación**: aditiva (estimada por Meta). Se suma por mensaje, pero solo una vez por id: aparece en delivered Y en read Meta: «The price reported in the delivered/read webhook may differ from the final charge on your invoice due to small variations in data processing (same as Analytics API). Your billing invoice is the source of truth for final pricing.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/pricing>
- **Depende de**: desglose: id de mensaje
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar el cost del webhook delivered y el del read del mismo mensaje. · Esperar cost en todos los mensajes: solo viene con precio máximo habilitado.
- **Notas**: Aproximado: la factura manda.

### `analytics_sent` · Mensajes enviados (analytics)

> The analytics field provides the number and type of messages sent and delivered by the phone numbers associated with a specific Messaging account…

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Analytics (GET /<WABA_ID>?fields=analytics) · niveles: cuenta de mensajería (WABA), número de teléfono, país.

- **Fórmula** (mensajes): `sent`
- **Agregación**: aditiva. Conteo por intervalo (granularity HALF_HOUR, DAY o MONTH): se suma entre intervalos, números y países (inferencia: los data_points son intervalos disjuntos start–end)
- **Depende de**: desglose: phone_numbers, country_codes, product_types (0 plantilla, 2 no plantilla, 100 entrantes)
- **Vigencia**: vigente (v27.0)
- **Trampas**: No filtrar product_types: Meta no dice si sin filtro se mezclan los ENTRANTES (product_type 100) con los salientes. · Pedir más de 1 año atrás: desde el 1/dic/2025 la ventana de consulta es de 1 año. · Usar DAILY/MONTHLY: en analytics la granularidad es DAY/MONTH (en pricing_analytics es DAILY/MONTHLY). · Números que ya no están en la cuenta desaparecen del histórico.
- **Notas**: Meta no define «sent» más allá de la frase citada; los ejemplos muestran sent y delivered por día.

### `analytics_delivered` · Mensajes entregados (analytics)

> The analytics field provides the number and type of messages sent and delivered by the phone numbers associated with a specific Messaging account…

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Analytics (GET /<WABA_ID>?fields=analytics) · niveles: cuenta de mensajería (WABA), número de teléfono, país.

- **Fórmula** (mensajes): `delivered`
- **Agregación**: aditiva. Conteo por intervalo: se suma (inferencia, como analytics_sent)
- **Depende de**: desglose: phone_numbers, country_codes, product_types
- **Vigencia**: vigente (v27.0)
- **Trampas**: Usarlo como base de costo sin separar categorías: para costo usar pricing_analytics.volume.
- **Notas**: Base de la tasa de entrega derivada (tasa_entrega_whatsapp).

### `conversation_analytics_conversation` · Conversaciones (analítica por conversación, deprecada)

> CONVERSATION: Includes the count of conversations for that time range.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Analytics (fields=conversation_analytics) · niveles: cuenta de mensajería (WABA), número de teléfono, país.

- **Fórmula** (conversaciones de 24 h (modelo CBP)): `conversation`
- **Agregación**: aditiva. Conteo por intervalo; solo tiene sentido para el periodo CBP (hasta el 30/jun/2025)
- **Depende de**: desglose: CONVERSATION_CATEGORY, CONVERSATION_DIRECTION, CONVERSATION_TYPE, COUNTRY, PHONE
- **Vigencia**: retirada (v27.0) desde 2026-11-01 — «Deprecated — The conversation_analytics field will no longer be available beginning November 1, 2026. Conversation-based pricing was deprecated on June 30, 2025.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics>
- **Trampas**: Usar «conversación» de Meta como unidad del negocio hoy: Meta dejó de cobrar por conversación el 1/jul/2025; la conversación del tablero es una unidad propia.
- **Notas**: Consultado el 4/dic/2026: la página dice que no está disponible desde el 1/nov/2026, por eso «retirada». Meta no nombra reemplazo en la cita: sin reemplazo nombrado (revisión ciega 2026-12-04). pricing_analytics cuenta mensajes, no conversaciones: no hay reemplazo para el conteo de conversaciones.

### `conversation_analytics_cost` · Costo aproximado por conversación (deprecado)

> COST: Includes approximate charges for that time range, in the Messaging account's currency.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Analytics (fields=conversation_analytics) · niveles: cuenta de mensajería (WABA), número de teléfono, país.

- **Fórmula** (moneda de la cuenta de mensajería): `cost`
- **Agregación**: aditiva (estimada por Meta). Costo por intervalo: se suma; aproximado frente a la factura Meta: «Analytics data is approximate and may differ from what's shown on invoices due to small variations in data processing.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics>
- **Depende de**: desglose: como conversation_analytics_conversation · privacidad: no se devuelve si la cuenta usa la línea de crédito de un Solution Partner
- **Vigencia**: retirada (v27.0) desde 2026-11-01; reemplazo `pricing_analytics_cost` — «Deprecated — The conversation_analytics field will no longer be available beginning November 1, 2026.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics>
- **Trampas**: Seguir consultándolo: desde el 1/nov/2026 ya no está disponible.
- **Notas**: Reemplazo: pricing_analytics (cost y volume por mensaje).

### `pricing_analytics_volume` · Mensajes entregados por categoría y tipo de precio

> VOLUME: Includes the number of messages delivered for that time range.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Analytics (fields=pricing_analytics) · niveles: cuenta de mensajería (WABA), número de teléfono, país.

- **Fórmula** (mensajes entregados): `volume`
- **Agregación**: aditiva. Conteo de entregados por intervalo y combinación de dimensiones: se suma entre intervalos y filas (inferencia; los data_points son celdas disjuntas)
- **Depende de**: desglose: COUNTRY, PHONE, PRICING_CATEGORY, PRICING_TYPE, TIER; granularity DAILY, HALF_HOUR o MONTHLY
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar filas con y sin la dimensión TIER del mismo periodo: duplica. · Leer SERVICE con la semántica vieja: hasta el 30/sep/2026 SERVICE incluía utilidad gratis en ventana; desde el 1/oct/2026 son los 1:1 no plantilla. · Olvidar REFERRAL_CONVERSION (FEP) y MARKETING_LITE_DYNAMIC (precio máximo, desde 1/nov/2026).
- **Notas**: Categorías: AUTHENTICATION, AUTHENTICATION_INTERNATIONAL, MARKETING, MARKETING_LITE, MARKETING_LITE_DYNAMIC, SERVICE, UTILITY, REFERRAL_CONVERSION. Tipos: REGULAR, FREE_CUSTOMER_SERVICE, FREE_ENTRY_POINT. Es el reemplazo de conversation_analytics.

### `pricing_analytics_cost` · Costo aproximado de los mensajes entregados

> COST: Approximate charges for messages delivered in that time range, in your Messaging account's currency.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Analytics (fields=pricing_analytics) · niveles: cuenta de mensajería (WABA), número de teléfono, país.

- **Fórmula** (moneda de la cuenta de mensajería): `cost`
- **Agregación**: aditiva (estimada por Meta). Costo por intervalo y celda: se suma; Meta lo declara aproximado (la factura manda) Meta: «Volume tiers will be determined solely by Meta. All insights data is approximate due to small variations in data processing. Undue reliance should not be placed on insights data.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics>
- **Depende de**: desglose: COUNTRY, PHONE, PRICING_CATEGORY, PRICING_TYPE, TIER · privacidad: no se devuelve si la cuenta comparte la línea de crédito de un Solution Partner
- **Vigencia**: vigente (v27.0)
- **Trampas**: Tratarlo como factura: es aproximado. · Esperar COST con BSP de línea de crédito compartida: no viene; el costo lo da el partner.
- **Notas**: Base oficial (aproximada) del costo Meta de mensajería; con ella se recalculan costos promedio (costo_promedio_mensaje_whatsapp).

### `mensajes_para_siguiente_nivel` · Mensajes que faltan para el siguiente nivel de volumen

> The tier property value represents a concatenation of the lower and upper bounds for the tier specific to the market–category pair (country and pricing_category) that that data point represents.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Analytics (fields=pricing_analytics) · niveles: cuenta de mensajería, país, categoría, mes.

- **Regla**: UPPER(tier) − volume (tier = "LOWER:UPPER"; si UPPER == "MAX" no hay siguiente nivel)
- **Agregación**: no-aplica (estimada por Meta). Se recalcula con el volumen ACUMULADO del mes (granularity MONTHLY o suma del mes); con datos diarios la resta de Meta da un resultado falso. Inferencia a partir de que los niveles se reinician cada mes Meta: «Volume tiers will be determined solely by Meta. All insights data is approximate due to small variations in data processing. Undue reliance should not be placed on insights data.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics>
- **Depende de**: desglose: dimensions = TIER, PRICING_CATEGORY, COUNTRY
- **Vigencia**: vigente (v27.0)
- **Trampas**: Restar el volume de un día: el nivel es mensual. · Calcularlo con una sola cuenta de mensajería: el nivel se acumula en todo el portafolio, y pricing_analytics es por cuenta.
- **Notas**: Aproximado: Meta advierte que los niveles los determina solo Meta.

### `template_analytics_sent` · Plantillas enviadas

> Template analytics describe the number of times a template has been sent, delivered, and read, and the number of times URL buttons or Quick Reply buttons in the template have been clicked.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Template analytics (/<WABA_ID>/template_analytics y template_group_analytics) · niveles: plantilla, grupo de plantillas.

- **Fórmula** (mensajes de plantilla): `sent`
- **Agregación**: aditiva. Conteo diario por plantilla: se suma entre días y plantillas
- **Depende de**: desglose: template_ids (máx. 10), product_type (CLOUD_API / MARKETING_MESSAGES_LITE_API), use_waba_timezone · privacidad: Plantillas: no soportado para cuentas o números de la UE o Japón
- **Vigencia**: vigente (v27.0)
- **Trampas**: Omitir product_type: sin él solo vuelve Cloud API, no los enviados por MM API. · Mezclar días UTC con días en la zona de la cuenta (use_waba_timezone).
- **Notas**: Ventana de consulta: 90 días. Requiere confirmar template analytics (is_enabled_for_insights=true), que no se puede desactivar.

### `template_analytics_delivered` · Plantillas entregadas

> Template analytics describe the number of times a template has been sent, delivered, and read…

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Template analytics (/<WABA_ID>/template_analytics y template_group_analytics) · niveles: plantilla, grupo de plantillas.

- **Fórmula** (mensajes de plantilla): `delivered`
- **Agregación**: aditiva. Conteo diario: se suma
- **Depende de**: desglose: template_ids, product_type · privacidad: Plantillas: no soportado para cuentas o números de la UE o Japón
- **Vigencia**: vigente (v27.0)
- **Trampas**: Usar los entregados del día como denominador de los leídos del mismo día (ver tasa derivada).

### `template_analytics_read` · Plantillas leídas

> Template analytics describe the number of times a template has been sent, delivered, and read…

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Template analytics (/<WABA_ID>/template_analytics y template_group_analytics) · niveles: plantilla, grupo de plantillas.

- **Fórmula** (mensajes leídos): `read`
- **Agregación**: aditiva. Conteo de eventos por día del evento: se suma entre días, pero un día puede traer lecturas de mensajes entregados días antes (cita de https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/optimization-features/view-analytics) Meta: «Each day counts the events that happened on that day, so a message delivered on one day can add reads and clicks on later days.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/optimization-features/view-analytics>
- **Depende de**: desglose: template_ids, product_type · privacidad: Plantillas: no soportado para cuentas o números de la UE o Japón
- **Vigencia**: vigente (v27.0)
- **Trampas**: Leer después de 7 días: las lecturas se reinician a cero y dejan de actualizarse. · Comparar con «read» de un usuario con confirmaciones de lectura apagadas: no se capta.
- **Notas**: La frase de conteo por día del evento está en la página de plantillas optimizadas; Meta no dice lo contrario para las demás.

### `template_analytics_clicked_url_button` · Clics en botón URL de la plantilla

> url_button — The total number of clicks on the url button.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Template analytics (/<WABA_ID>/template_analytics y template_group_analytics) · niveles: plantilla, grupo de plantillas.

- **Fórmula** (clics): `clicked_url_button`
- **Agregación**: aditiva. Total de clics por día: se suma
- **Depende de**: desglose: button_content (texto del botón) · privacidad: Plantillas: no soportado para cuentas o números de la UE o Japón
- **Vigencia**: vigente (v27.0)
- **Trampas**: Esperar clics en plantillas de autenticación: solo MARKETING o UTILITY. · Clics después de 7 días del envío: no se registran. · Plantilla con cta_url_link_tracking_opted_out = true: no devuelve clicked.

### `template_analytics_clicked_unique_url_button` · Clics únicos en botón URL

> unique_url_button — Unique clicks track the number of distinct WhatsApp accounts that have clicked on a button.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Template analytics (/<WABA_ID>/template_analytics y template_group_analytics) · niveles: plantilla, grupo de plantillas.

- **Fórmula** (cuentas de WhatsApp distintas): `clicked_unique_url_button`
- **Agregación**: no-aditiva-deduplicada. Cuentas distintas: sumar días o plantillas cuenta dos veces a quien hizo clic en varios días. Meta no da el único de un rango más largo que el día (hueco)
- **Depende de**: desglose: button_content · privacidad: Plantillas: no soportado para cuentas o números de la UE o Japón
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar los únicos diarios para un mes.

### `template_analytics_clicked_quick_reply_button` · Clics en botones de respuesta rápida

> Button clicks, broken down by button type and button text: URL button clicks (url_button), unique URL button clicks (unique_url_button), and quick reply button clicks (quick_reply_button).

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/optimization-features/view-analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Template analytics (/<WABA_ID>/template_analytics y template_group_analytics) · niveles: plantilla, grupo de plantillas.

- **Fórmula** (clics): `clicked_quick_reply_button`
- **Agregación**: aditiva. Conteo de clics: se suma
- **Depende de**: desglose: button_content · privacidad: Plantillas: no soportado para cuentas o números de la UE o Japón
- **Vigencia**: vigente (v27.0)
- **Trampas**: Meterlos en el costo por clic: cost_per_url_button_click los excluye.
- **Notas**: La definición del tipo quick_reply_button está en la página de plantillas optimizadas; en la de Analytics solo aparece en el ejemplo.

### `template_analytics_amount_spent` · Gasto de la plantilla

> amount_spent — Total amount spent on conversations opened within the start and end timeframe as a result of sending the template.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Template analytics (/<WABA_ID>/template_analytics y template_group_analytics) · niveles: plantilla, grupo de plantillas.

- **Fórmula** (moneda de la cuenta (unidades estándar)): `amount_spent`
- **Agregación**: aditiva. Gasto: se suma; el último día puede venir incompleto (cita de https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/optimization-features/view-analytics) Meta: «Spend can be recorded later than the engagement counts, so the most recent day may show deliveries before it shows spend.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/optimization-features/view-analytics>
- **Depende de**: desglose: template_ids, product_type · privacidad: no se devuelve con línea de crédito de un Solution Partner
- **Vigencia**: vigente (v27.0)
- **Trampas**: Tomar al pie de la letra «conversations opened»: es texto heredado de la tarificación por conversación; hoy se cobra por mensaje. · En plantillas optimizadas el gasto viene en UN dato para todo el rango, no por día.
- **Notas**: Desde el 1/nov/2026 se desglosa en amount_spent_publish_rate y amount_spent_max_price.

### `template_analytics_cost_per_delivered` · Costo por plantilla entregada

> cost_per_delivered — The amount_spent value divided by the number of times the template was delivered within the start and end timeframe.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Template analytics (/<WABA_ID>/template_analytics y template_group_analytics) · niveles: plantilla, grupo de plantillas.

- **Fórmula** (moneda de la cuenta por mensaje entregado): `amount_spent ÷ delivered` — citada: «The amount_spent value divided by the number of times the template was delivered within the start and end timeframe.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics>
- **Agregación**: razon-de-sumas. Se recalcula Σamount_spent / Σdelivered; nunca se promedian los valores diarios (cita de https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/optimization-features/view-analytics) Meta: «To estimate cost per delivered message, divide amount_spent by the sum of delivered across all daily data points in the response.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/optimization-features/view-analytics>
- **Depende de**: desglose: template_ids · privacidad: Plantillas: no soportado para cuentas o números de la UE o Japón
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar el costo por entregado diario.
- **Notas**: En plantillas optimizadas Meta no lo devuelve y dice cómo estimarlo (cita de agregación).

### `template_analytics_cost_per_url_button_click` · Costo por clic en botón URL

> cost_per_url_button_click — The amount_spent value divided by the number of times the template's URL button was clicked, within the start and end timeframe. Quick reply button clicks are not included.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Template analytics (/<WABA_ID>/template_analytics y template_group_analytics) · niveles: plantilla, grupo de plantillas.

- **Fórmula** (moneda de la cuenta por clic): `amount_spent ÷ clicked_url_button` — citada: «The amount_spent value divided by the number of times the template's URL button was clicked, within the start and end timeframe.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics>
- **Agregación**: razon-de-sumas. Se recalcula Σamount_spent / Σclics url_button (cita de https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/optimization-features/view-analytics) Meta: «To estimate cost per URL button click, divide it by the sum of url_button clicks.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/optimization-features/view-analytics>
- **Depende de**: desglose: template_ids · privacidad: Plantillas: no soportado para cuentas o números de la UE o Japón
- **Vigencia**: vigente (v27.0)
- **Trampas**: Usar unique_url_button o quick_reply_button en el denominador. · Esperar el objeto si la plantilla no tiene botón URL: se omite.

### `template_analytics_amount_spent_publish_rate` · Gasto a tarifa publicada (MM API)

> Amount spent on published-rate traffic.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/pricing/max-price-billing-sku> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Template analytics (/<WABA_ID>/template_analytics y template_group_analytics) · niveles: plantilla, grupo de plantillas.

- **Fórmula** (moneda de la cuenta): `amount_spent_publish_rate`
- **Agregación**: aditiva. Gasto: se suma; amount_spent = publish_rate + max_price (cita en la página)
- **Depende de**: desglose: product_type = MARKETING_MESSAGES_LITE_API
- **Vigencia**: vigente (v27.0) desde 2026-11-01
- **Trampas**: Sumarlo además de amount_spent: amount_spent ya es el total.

### `template_analytics_amount_spent_max_price` · Gasto con precio máximo (MM API)

> Amount spent on max price traffic.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/pricing/max-price-billing-sku> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Template analytics (/<WABA_ID>/template_analytics y template_group_analytics) · niveles: plantilla, grupo de plantillas.

- **Fórmula** (moneda de la cuenta): `amount_spent_max_price`
- **Agregación**: aditiva. Gasto: se suma
- **Depende de**: desglose: product_type = MARKETING_MESSAGES_LITE_API
- **Vigencia**: vigente (v27.0) desde 2026-11-01
- **Trampas**: Sumarlo además de amount_spent.
- **Notas**: En la factura de diciembre de 2026 (uso de noviembre) parte del tráfico de precio máximo puede aparecer aún como List.

### `group_analytics_sent` · Mensajes enviados al grupo

> SENT — Number of messages sent by the business to the group.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Group analytics (/<WABA_ID>/group_analytics) · niveles: grupo.

- **Fórmula** (mensajes): `sent`
- **Agregación**: aditiva. Conteo diario: se suma
- **Depende de**: desglose: group_ids (1 por consulta); 90 días
- **Vigencia**: vigente (v27.0)
- **Trampas**: Compararlo con delivered: delivered cuenta entregas por PARTICIPANTE y suele ser mayor.

### `group_analytics_delivered` · Entregas a participantes del grupo

> DELIVERED — Number of times a message was delivered to a participant in the group.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Group analytics (/<WABA_ID>/group_analytics) · niveles: grupo.

- **Fórmula** (entregas (mensaje × participante)): `delivered`
- **Agregación**: aditiva. Conteo de entregas por día: se suma
- **Depende de**: desglose: group_ids
- **Vigencia**: vigente (v27.0)
- **Trampas**: Leerlo como mensajes: es mensajes × participantes (y es la base del cobro en grupos).

### `group_analytics_read` · Lecturas de participantes del grupo

> READ — Number of times a message was read by a participant in the group.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Group analytics (/<WABA_ID>/group_analytics) · niveles: grupo.

- **Fórmula** (lecturas (mensaje × participante)): `read`
- **Agregación**: aditiva. Conteo por día: se suma
- **Depende de**: desglose: group_ids
- **Vigencia**: vigente (v27.0)

### `group_analytics_participants_joined` · Ingresos de participantes al grupo

> PARTICIPANTS_JOINED — Number of times a participant joined the group.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Group analytics (/<WABA_ID>/group_analytics) · niveles: grupo.

- **Fórmula** (veces): `joined`
- **Agregación**: aditiva. Conteo de eventos: se suma
- **Depende de**: desglose: group_ids
- **Vigencia**: vigente (v27.0)
- **Trampas**: Leerlo como personas: son veces (alguien que entra dos veces cuenta 2).
- **Notas**: La métrica se pide como PARTICIPANTS_JOINED y la respuesta trae el campo joined.

### `group_analytics_participants_left` · Salidas de participantes del grupo

> PARTICIPANTS_LEFT — Number of times a participant left the group.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Group analytics (/<WABA_ID>/group_analytics) · niveles: grupo.

- **Fórmula** (veces): `left`
- **Agregación**: aditiva. Conteo de eventos: se suma
- **Depende de**: desglose: group_ids
- **Vigencia**: vigente (v27.0)
- **Trampas**: Leerlo como personas.
- **Notas**: Respuesta: campo left.

### `call_analytics_count` · Llamadas

> The call_analytics field provides the number and type of calls made and received by the phone numbers associated with a specific Messaging account.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Call analytics (fields=call_analytics) · niveles: cuenta de mensajería (WABA), número de teléfono, país.

- **Fórmula** (llamadas): `count`
- **Agregación**: aditiva. Conteo por intervalo: se suma
- **Depende de**: desglose: phone, direction (USER_INITIATED / BUSINESS_INITIATED), country
- **Vigencia**: vigente (v27.0)
- **Notas**: Meta no define COUNT más allá de la frase citada.

### `call_analytics_cost` · Costo de llamadas

> The call_analytics field provides the number and type of calls made and received by the phone numbers associated with a specific Messaging account.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · WhatsApp Business Management API · Call analytics (fields=call_analytics) · niveles: cuenta de mensajería (WABA), número de teléfono, país.

- **Fórmula** (moneda de la cuenta): `cost`
- **Agregación**: aditiva. Costo por intervalo: se suma
- **Depende de**: desglose: phone, direction, country
- **Vigencia**: vigente (v27.0)
- **Trampas**: Esperar costo en llamadas iniciadas por el usuario: son gratis.
- **Notas**: Una llamada que cruza de nivel se cobra entera a la tarifa del nivel más alto (más barata).

### `call_analytics_average_duration` · Duración media de llamada

> The call_analytics field provides the number and type of calls made and received by the phone numbers associated with a specific Messaging account.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: `average_duration` · WhatsApp Business Management API · Call analytics (fields=call_analytics) · niveles: cuenta de mensajería (WABA), número de teléfono, país.

- **Fórmula** (duración media (unidad no declarada por Meta)): `average_duration` — derivación: Meta no define AVERAGE_DURATION ni su unidad; para agregar se pondera por count (inferencia: promedio por llamada del intervalo)
- **Agregación**: razon-sin-componentes. Una razón o un promedio que Meta da ya calculado sin publicar sus componentes: no se suma ni se promedia entre filas, y sin componentes no se recalcula: se pide a Meta en el nivel. (Revisión ciega 2026-12-04.)
- **Depende de**: desglose: phone, direction, country
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar los promedios diarios.
- **Notas**: Unidad y definición no publicadas (hueco). La página solo muestra `average_duration` en un JSON de ejemplo, sin definirla: no verificada. Recombinar con Σ(average_duration × count) ÷ Σ count es inferencia.

### `mba_billable_messages` · Mensajes facturables de Meta Business Agent

> Number of billable messages in this bucket.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/meta-business-agent/reference/insights/business-agent-usage-insights> (consultado 2026-12-04). Campo de Meta: ninguno · Meta Business Agent · Business Agent Usage Insights (/{entity_id}/business_agent_insights) · niveles: cuenta de Business Agent, canal, sender_id.

- **Fórmula** (mensajes): `billable_messages`
- **Agregación**: aditiva. Conteo por bucket de facturación (HOUR, DAY, MONTH en la zona horaria de la cuenta): se suma
- **Depende de**: desglose: channel (whatsapp, instagram), sender_id
- **Vigencia**: vigente
- **Trampas**: Días de 23 o 25 h en cambio de horario: los buckets siguen la zona horaria de la cuenta.
- **Notas**: API con versión de cabecera X-API-Version 3.0.0, fuera de la Graph API. Página sin versión: las páginas de precios y analítica de WhatsApp y de Meta Business Agent no llevan versión de la Graph API; se verificó el 2026-12-04.

### `mba_billable_tokens` · Tokens facturables de Meta Business Agent

> Number of billable tokens in this bucket.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/meta-business-agent/reference/insights/business-agent-usage-insights> (consultado 2026-12-04). Campo de Meta: ninguno · Meta Business Agent · Business Agent Usage Insights (/{entity_id}/business_agent_insights) · niveles: cuenta de Business Agent, canal, sender_id.

- **Fórmula** (tokens (entrada + salida, sin caché)): `billable_tokens`
- **Agregación**: aditiva. Conteo por bucket: se suma
- **Depende de**: desglose: channel, sender_id
- **Vigencia**: vigente
- **Notas**: Página sin versión: las páginas de precios y analítica de WhatsApp y de Meta Business Agent no llevan versión de la Graph API; se verificó el 2026-12-04.

### `mba_cost` · Cargos de Meta Business Agent

> Charges for the usage in this bucket, in your Meta Business Agent account's currency.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/meta-business-agent/reference/insights/business-agent-usage-insights> (consultado 2026-12-04). Campo de Meta: ninguno · Meta Business Agent · Business Agent Usage Insights (/{entity_id}/business_agent_insights) · niveles: cuenta de Business Agent, canal, sender_id.

- **Fórmula** (moneda de la cuenta de Business Agent): `cost`
- **Agregación**: aditiva. Cargos por bucket: se suman; solo trae lo ya registrado por facturación Meta: «Usage not recorded by billing and estimated costs are not returned.» <https://developers.facebook.com/documentation/meta-business-agent/reference/insights/business-agent-usage-insights>
- **Depende de**: desglose: channel, sender_id
- **Vigencia**: vigente
- **Trampas**: Leer un array vacío como costo cero: significa que no hay registros de facturación para el filtro.
- **Notas**: Cubre también Instagram (channel = instagram). Página sin versión: las páginas de precios y analítica de WhatsApp y de Meta Business Agent no llevan versión de la Graph API; se verificó el 2026-12-04.

### `messaging_conversation_started_7d` · Conversaciones de mensajería iniciadas

> The number of times a messaging conversation was started with your business after at least 7 days of inactivity, attributed to your ads. This doesn’t include messaging conversations started from ads delivered to or from Europe or Japan.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/2038363993156008> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights (actions / cost_per_action_type) · niveles: account, campaign, adset, ad.

- **Fórmula** (conversaciones iniciadas): `messaging_conversations_started` — derivación: Conteo de Meta; la regla de cálculo es la del Centro de ayuda («This metric counts accounts that messaged your business for the first time or after at least 7 days of inactivity, attributed to your ads.»)
- **Agregación**: aditiva. Conteo de inicios de conversación de un action_type y una ventana de atribución: se suma entre días, anuncios y campañas (inferencia: cada inicio es un evento; uno nuevo exige 7 días de inactividad)
- **Depende de**: ventana de atribución · tipo de acción: onsite_conversion.messaging_conversation_started_7d · desglose: action_breakdowns (action_type, action_destination…); breakdowns de anuncio · privacidad: excluye anuncios entregados a o desde Europa o Japón; las cuentas de esas regiones pueden dejar de registrar métricas de mensajería
- **Vigencia**: vigente (v27.0)
- **Trampas**: Leerlo como personas únicas: la definición dice «number of times» (aunque el cálculo diga «counts accounts»): una misma cuenta puede iniciar otra tras 7 días. · Compararlo con conversaciones de WhatsApp de la API de la plataforma: en WhatsApp solo cuenta las que vienen de clic en el anuncio y no tiene relación con la tarificación por mensaje. · Cambiar la ventana de atribución entre periodos (action_attribution_windows).
- **Notas**: developers solo da la etiqueta («Messaging Conversations Started»); la definición está en el Centro de ayuda. Es el «resultado» de las campañas de mensajes con optimization_goal CONVERSATIONS.

### `cost_per_messaging_conversation_started` · Costo por conversación de mensajería iniciada

> Cost per messaging conversation started: The average cost for each messaging conversation started.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/200322347047101> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights (actions / cost_per_action_type) · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta publicitaria por conversación iniciada): `spend ÷ messaging_conversations_started` — citada: «This metric is calculated as the total amount spent divided by the number of messaging conversations started.» <https://www.facebook.com/business/help/200322347047101>
- **Agregación**: razon-de-sumas. Se recalcula Σspend / Σconversaciones iniciadas; nunca se promedia el costo diario
- **Depende de**: ventana de atribución · tipo de acción: onsite_conversion.messaging_conversation_started_7d · desglose: como el numerador · privacidad: excluye anuncios entregados a o desde Europa o Japón; las cuentas de esas regiones pueden dejar de registrar métricas de mensajería
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar costos por conversación de varios anuncios. · Mezclarlo con el costo Meta de MENSAJERÍA (tarifa de WhatsApp por mensaje): este es gasto publicitario.
- **Notas**: spend es estimado según la referencia de Insights («This metric is estimated.»).

### `messaging_first_reply` · Nuevos contactos de mensajería

> The number of accounts that messaged your business for the first time, attributed to your ads. This doesn’t include new messaging contacts on WhatsApp, or from ads delivered to or from Europe or Japan.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/200955703676800> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights (actions / cost_per_action_type) · niveles: account, campaign, adset, ad.

- **Fórmula** (cuentas que escriben por primera vez): `actions__onsite_conversion_messaging_first_reply`
- **Agregación**: no-aditiva-deduplicada (en desarrollo según Meta: no comparar contra el pasado). Cuenta cuentas (personas) que escriben por primera vez: sin regla de Meta para sumarlas entre filas, se pide en el nivel. No es estimada (no figura en la lista de métricas estimadas del Centro de ayuda). (Revisión ciega 2026-12-04.)
- **Depende de**: ventana de atribución · tipo de acción: onsite_conversion.messaging_first_reply · privacidad: excluye anuncios entregados a o desde Europa o Japón; las cuentas de esas regiones pueden dejar de registrar métricas de mensajería
- **Vigencia**: vigente (v27.0)
- **Trampas**: Usarlo para WhatsApp: el Centro de ayuda lo excluye. · Usarlo para comparar periodos históricos: está en desarrollo. · Confundir nombres: la API lo etiqueta «New Messaging Conversations»; el Centro de ayuda lo llama «New messaging contacts» y, en otro artículo, «New messaging connections». Inferencia: Meta no publica la correspondencia entre el action_type de la API y la columna del Centro de ayuda; se empareja por nombre.
- **Notas**: Desde el 30/oct/2024 es uno de los cuatro action_type que siguen saliendo en unique_actions y cost_per_unique_action_type (OCC 2024, escrito como onsite_conversion_messaging_first_reply).

### `cost_per_new_messaging_contact` · Costo por nuevo contacto de mensajería

> The average cost for each new messaging contact. This doesn’t include new messaging contacts from ads delivered to or from Europe or Japan.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1003979519710721> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights (actions / cost_per_action_type) · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta publicitaria por contacto): `spend ÷ messaging_first_reply` — citada: «The metric is calculated as amount spent divided by new messaging contacts.» <https://www.facebook.com/business/help/1003979519710721>
- **Agregación**: no-aditiva-deduplicada (en desarrollo según Meta: no comparar contra el pasado). Cuenta cuentas (personas) que escriben por primera vez: sin regla de Meta para sumarlas entre filas, se pide en el nivel. No es estimada (no figura en la lista de métricas estimadas del Centro de ayuda). (Revisión ciega 2026-12-04.)
- **Depende de**: ventana de atribución · tipo de acción: onsite_conversion.messaging_first_reply · privacidad: excluye anuncios entregados a o desde Europa o Japón; las cuentas de esas regiones pueden dejar de registrar métricas de mensajería
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediarla. · Inferencia: Meta no publica la correspondencia entre el action_type de la API y la columna del Centro de ayuda; se empareja por nombre.

### `total_messaging_connection` · Conexiones de mensajería

> Messaging connections: The number of people your Page can send messages to.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/200322347047101> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights (actions / cost_per_action_type) · niveles: account, campaign, adset, ad.

- **Fórmula** (personas): `actions__onsite_conversion_total_messaging_connection`
- **Agregación**: no-aditiva-deduplicada. Cuenta personas («number of people»): no se suma entre días ni anuncios; pedirla al nivel y rango que se necesita (Meta la conserva en unique_actions)
- **Depende de**: ventana de atribución · tipo de acción: onsite_conversion.total_messaging_connection · privacidad: excluye anuncios entregados a o desde Europa o Japón; las cuentas de esas regiones pueden dejar de registrar métricas de mensajería
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar días o anuncios. · Inferencia: Meta no publica la correspondencia entre el action_type de la API y la columna del Centro de ayuda; se empareja por nombre.
- **Notas**: En la API solo aparece por nombre en el OCC 2024 (lista de unique_actions que se conservan); la etiqueta no está en la referencia de ads-action-stats.

### `messaging_block` · Bloqueos de mensajería

> The number of times your Facebook Page or Instagram professional account was blocked, attributed to your ads.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/137885479949032> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights (actions / cost_per_action_type) · niveles: account, campaign, adset, ad.

- **Fórmula** (veces): `actions__onsite_conversion_messaging_block` — derivación: Regla del Centro de ayuda: «The metric counts the number of times people blocked messages from your business on messaging apps (such as Facebook Messenger), attributed to your ads.»
- **Agregación**: aditiva. Cuenta veces, no personas: se suma entre días y anuncios (inferencia de «number of times»)
- **Depende de**: ventana de atribución · tipo de acción: onsite_conversion.messaging_block · privacidad: excluye anuncios entregados a o desde Europa o Japón; las cuentas de esas regiones pueden dejar de registrar métricas de mensajería
- **Vigencia**: vigente (v27.0)
- **Trampas**: Atribuirlo solo a la primera exposición: incluye bloqueos tras una conversación ya iniciada. · Inferencia: Meta no publica la correspondencia entre el action_type de la API y la columna del Centro de ayuda; se empareja por nombre.
- **Notas**: Base de la tasa de bloqueo (Meta tiene un artículo «Troubleshoot your Messenger block rate», no leído).

### `onsite_purchase_messaging` · Compras en Meta (incluye compras en mensajería)

> Meta purchases: The number of purchases made within a Facebook product (such as Pages or Messenger) and attributed to your ads.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/200322347047101> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights (actions / cost_per_action_type) · niveles: account, campaign, adset, ad.

- **Fórmula** (compras): `actions__onsite_conversion_purchase`
- **Agregación**: aditiva. Conteo de eventos de compra de un action_type y ventana: se suma
- **Depende de**: ventana de atribución · tipo de acción: onsite_conversion.purchase · privacidad: excluye anuncios entregados a o desde Europa o Japón; las cuentas de esas regiones pueden dejar de registrar métricas de mensajería
- **Vigencia**: vigente (v27.0)
- **Trampas**: Buscar un action_type «messaging_purchase»: no aparece en developers ni en el Centro de ayuda leídos. · Contar compras de WhatsApp sin CAPI para Business Messaging: Meta no las ve si el negocio no las reporta (con ctwa_clid, o datos con hash y solo 7 días). · Enviar eventos duplicados: Meta no deduplica en CAPI para Business Messaging.
- **Notas**: Es lo más cercano en Meta a «compras por mensajería». El Centro de ayuda dice que suele reflejarse tras «Mark as paid» en Meta Business Suite o eventos de mensajería compartidos por una herramienta de Meta.

### `marketing_messages_delivered` · Mensajes de marketing entregados (Insights)

> The number of messages your business sent to customers that were delivered. Some messages may not be delivered, such as when a customer's device is out of service. This metric doesn’t include messages delivered to Europe and Japan.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account/insights> (consultado 2026-12-04). Campo de Meta: `marketing_messages_delivered` · Marketing API · Insights (campos de marketing messages) · niveles: account, campaign, adset, ad.

- **Fórmula** (mensajes): `marketing_messages_delivered`
- **Agregación**: aditiva (estimada por Meta). Conteo: se suma; a veces estimado Meta: «In some cases, this metric may be estimated and may differ from what’s shown on your invoice due to small variations in data processing.» <https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account/insights>
- **Depende de**: desglose: publisher_platform = whatsapp, platform_position = whatsapp_marketing_messages · privacidad: excluye entregas a Europa y Japón
- **Vigencia**: vigente (v27.0)
- **Trampas**: Compararlo con analytics.delivered de WhatsApp sin quitar Europa y Japón.
- **Notas**: Mismo campo en Marketing Messages de Messenger (página measure-performance).

### `marketing_messages_delivery_rate` · Tasa de entrega de mensajes de marketing

> The number of messages delivered divided by the number of messages sent.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account/insights> (consultado 2026-12-04). Campo de Meta: `marketing_messages_delivery_rate` · Marketing API · Insights (campos de marketing messages) · niveles: account, campaign, adset, ad.

- **Fórmula** (razón (Meta no dice si en % o fracción)): `marketing_messages_delivered ÷ marketing_messages_sent` — citada: «The number of messages delivered divided by the number of messages sent.» <https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account/insights>
- **Agregación**: razon-de-sumas. Razón: Σdelivered / Σsent
- **Depende de**: privacidad: excluye mensajes enviados a Europa y Japón
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar tasas. · marketing_messages_sent no está definido en la referencia de Insights (hueco).
- **Notas**: En el ejemplo de Messenger vale "0" con 2755 entregados: no fiarse sin recalcular.

### `marketing_messages_read_rate` · Tasa de lectura de mensajes de marketing

> The number of messages read divided by the number of messages delivered. Some message reads may not be captured, such as when a customer has turned off read receipts. This metric doesn't include messages sent to Europe and Japan.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/messenger-platform/marketing-messages-on-messenger/measure-performance> (consultado 2026-12-04). Campo de Meta: `marketing_messages_read_rate` · Marketing API · Insights (campos de marketing messages) · niveles: account, campaign, adset, ad.

- **Fórmula** (porcentaje (los ejemplos lo muestran en %)): `marketing_messages_read ÷ marketing_messages_delivered × 100` — citada: «The number of messages read divided by the number of messages delivered.» <https://developers.facebook.com/documentation/business-messaging/messenger-platform/marketing-messages-on-messenger/measure-performance>
- **Agregación**: razon-de-sumas. Razón: Σread / Σdelivered
- **Vigencia**: vigente (v27.0)
- **Trampas**: Creer que no puede pasar de 100: el ejemplo oficial de WhatsApp muestra 481.818182 (lecturas de mensajes entregados fuera del rango). · Comparar con el benchmark sin la misma ventana de 30 días.
- **Notas**: La definición está en la página de Marketing Messages de Messenger; el campo no aparece en la referencia de Insights leída hoy. El ×100 es inferencia del valor de ejemplo de Meta (79.419238); la definición dice «divided by» sin porcentaje. delivery_rate se deja como proporción porque su página no da ejemplo.

### `marketing_messages_read_rate_benchmark` · Referencia de tasa de lectura (percentil 75 de pares)

> We calculate this metric as the 75th percentile of read rates across similar businesses, representing the percentage of messages read out of total messages delivered.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account/insights> (consultado 2026-12-04). Campo de Meta: `marketing_messages_read_rate_benchmark` · Marketing API · Insights (campos de marketing messages) · niveles: account, campaign, adset, ad.

- **Fórmula** (porcentaje): `marketing_messages_read_rate_benchmark`
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Percentil de una población externa: no se suma ni se recalcula desde filas propias (cita de https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/view-metrics) Meta: «Benchmarks are calculated daily, with a delay of up to 2 days.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/view-metrics>
- **Depende de**: desglose: país o región del negocio, industria, categoría de plantilla
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediarlo o sumarlo. · Leerlo como dato propio: es de pares.

### `marketing_messages_click_rate_benchmark` · Referencia de tasa de clics (percentil 75 de pares)

> Click Rate Benchmark: WhatsApp calculates this metric as the 75th percentile of click rates across similar businesses, representing the percentage of link clicks out of total messages delivered.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/view-metrics> (consultado 2026-12-04). Campo de Meta: `marketing_messages_click_rate_benchmark` · Marketing API · Insights (campos de marketing messages) · niveles: account, campaign, adset, ad.

- **Fórmula** (porcentaje): `marketing_messages_click_rate_benchmark`
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Percentil de pares: no se agrega Meta: «Benchmarks are calculated daily, with a delay of up to 2 days.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/view-metrics>
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediarlo.
- **Notas**: No aparece en la referencia de Insights leída hoy; solo en la guía de métricas de MM API.

### `marketing_messages_link_btn_click` · Clics en enlaces de mensajes de marketing

> The number of clicks or taps within the marketing message that led to advertiser-specified destinations, on or off Meta technologies. This metric doesn't include messages sent to Europe, Argentina, Turkey, South Korea and Japan.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/messenger-platform/marketing-messages-on-messenger/measure-performance> (consultado 2026-12-04). Campo de Meta: `marketing_messages_link_btn_click` · Marketing API · Insights (campos de marketing messages) · niveles: account, campaign, adset, ad.

- **Fórmula** (clics): `marketing_messages_link_btn_click`
- **Agregación**: aditiva. Conteo de clics: se suma
- **Depende de**: privacidad: excluye Europa, Argentina, Turquía, Corea del Sur y Japón
- **Vigencia**: vigente (v27.0)
- **Trampas**: Compararlo con template_analytics url_button: distinta cobertura geográfica.

### `marketing_messages_link_btn_click_rate` · Tasa de clics de mensajes de marketing

> The percentage of delivered messages that received a link click out of the total number of messages delivered. This metric doesn't include messages sent to Europe, Argentina, Turkey, South Korea and Japan.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/messenger-platform/marketing-messages-on-messenger/measure-performance> (consultado 2026-12-04). Campo de Meta: `marketing_messages_link_btn_click_rate` · Marketing API · Insights (campos de marketing messages) · niveles: account, campaign, adset, ad.

- **Fórmula** (porcentaje): `marketing_messages_link_btn_click ÷ marketing_messages_delivered × 100` — derivación: Meta lo define como porcentaje de entregados con clic; el numerador «received a link click» sugiere mensajes con al menos un clic, pero el campo expuesto cuenta clics (hueco: puede pasar de 100, el ejemplo oficial da 107.272727)
- **Agregación**: razon-de-sumas. Razón: recalcular desde sumas
- **Depende de**: privacidad: excluye Europa, Argentina, Turquía, Corea del Sur y Japón
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediarla. · Suponer que no pasa de 100.

### `marketing_messages_spend` · Gasto en mensajes de marketing

> The total amount of money you've spent on your campaign, set or message during its schedule.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/messenger-platform/marketing-messages-on-messenger/measure-performance> (consultado 2026-12-04). Campo de Meta: `marketing_messages_spend` · Marketing API · Insights (campos de marketing messages) · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda de la cuenta publicitaria): `marketing_messages_spend`
- **Agregación**: aditiva. Gasto: se suma
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con spend de anuncios como si fuera publicidad: es costo de mensajes entregados.
- **Notas**: Messenger: campaña de mensajes (MESSAGE_CAMPAIGN_ID). WhatsApp: cuenta publicitaria de solo lectura que Meta crea por cuenta de mensajería.

### `marketing_messages_cost_per_delivered` · Costo por mensaje de marketing entregado

> The average cost per message delivered.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/messenger-platform/marketing-messages-on-messenger/measure-performance> (consultado 2026-12-04). Campo de Meta: `marketing_messages_cost_per_delivered` · Marketing API · Insights (campos de marketing messages) · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda por mensaje entregado): `marketing_messages_spend ÷ marketing_messages_delivered` — derivación: «average cost per message delivered» = gasto / entregados, con los dos campos citados en la misma página
- **Agregación**: razon-de-sumas. Razón: Σspend / Σdelivered
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediarlo.

### `marketing_messages_cost_per_link_btn_click` · Costo por clic en mensaje de marketing

> The average cost for each message link click. This metric doesn't include messages sent to Europe, Argentina, Turkey, South Korea and Japan.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/messenger-platform/marketing-messages-on-messenger/measure-performance> (consultado 2026-12-04). Campo de Meta: `marketing_messages_cost_per_link_btn_click` · Marketing API · Insights (campos de marketing messages) · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda por clic): `marketing_messages_spend ÷ marketing_messages_link_btn_click` — derivación: «average cost for each message link click» = gasto / clics
- **Agregación**: razon-de-sumas. Razón: Σspend / Σclics
- **Depende de**: privacidad: excluye Europa, Argentina, Turquía, Corea del Sur y Japón
- **Vigencia**: vigente (v27.0)
- **Trampas**: El numerador (spend) sí incluye esas regiones y el denominador no: el cociente propio sale sesgado (inferencia).

### `messages_delivered` · Mensajes de marketing entregados (campo nuevo)

> The number of marketing messages your business sent to customers that were delivered. Some marketing messages may not be delivered, such as when a customer's device is out of service.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account/insights> (consultado 2026-12-04). Campo de Meta: `messages_delivered` · Marketing API · Insights (campos de marketing messages) · niveles: account, campaign, adset, ad.

- **Fórmula** (mensajes): `messages_delivered`
- **Agregación**: aditiva. Conteo: se suma
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumarlo con marketing_messages_delivered: son dos campos para lo mismo.
- **Notas**: Uno de los cuatro campos que la guía de Marketing Messages de la Marketing API recomienda hoy.

### `messages_delivered_ctr` · CTR de mensajes entregados

> The percentage of marketing messages that received a link click out of the total number of marketing messages that were delivered.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account/insights> (consultado 2026-12-04). Campo de Meta: `messages_delivered_ctr` · Marketing API · Insights (campos de marketing messages) · niveles: account, campaign, adset, ad.

- **Fórmula** (porcentaje): `messages_delivered_ctr` — derivación: Meta no expone el numerador («marketing messages that received a link click») como campo; no se puede recalcular exactamente desde filas (hueco)
- **Agregación**: razon-sin-componentes. Una razón o un promedio que Meta da ya calculado sin publicar sus componentes: no se suma ni se promedia entre filas, y sin componentes no se recalcula: se pide a Meta en el nivel. (Revisión ciega 2026-12-04.)
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediarla.

### `read_rate` · Tasa de lectura de mensajes de marketing (campo nuevo)

> The percentage of marketing messages that were read out of the total number of marketing messages that were delivered.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account/insights> (consultado 2026-12-04). Campo de Meta: `read_rate` · Marketing API · Insights (campos de marketing messages) · niveles: account, campaign, adset, ad.

- **Fórmula** (porcentaje): `read_rate` — derivación: El numerador (leídos) no está como campo en la referencia leída; pedir la tasa al nivel deseado
- **Agregación**: razon-sin-componentes. Una razón o un promedio que Meta da ya calculado sin publicar sus componentes: no se suma ni se promedia entre filas, y sin componentes no se recalcula: se pide a Meta en el nivel. (Revisión ciega 2026-12-04.)
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediarla.

### `cost_per_message_delivered` · Costo por mensaje entregado (campo nuevo)

> The average cost per message delivered.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account/insights> (consultado 2026-12-04). Campo de Meta: `cost_per_message_delivered` · Marketing API · Insights (campos de marketing messages) · niveles: account, campaign, adset, ad.

- **Fórmula** (moneda por mensaje): `spend ÷ messages_delivered` — derivación: «average cost per message delivered» = gasto / entregados
- **Agregación**: razon-de-sumas. Razón: Σgasto / Σentregados
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediarlo.

### `page_messages_new_conversations_unique` · Conversaciones nuevas (Messenger)

> The number of messaging conversations on Messenger that began with people who had never messaged with your business before.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/messenger-platform/analytics/messaging-insights> (consultado 2026-12-04). Campo de Meta: `page_messages_new_conversations_unique` · Messenger Platform · Messaging Insights API (GET /<PAGE_ID>/insights) · niveles: página de Facebook (y cuenta de Instagram vinculada).

- **Fórmula** (conversaciones): `page_messages_new_conversations_unique`
- **Agregación**: no-aditiva-deduplicada. Métrica «_unique» con period total_over_range: el total de un rango se pide a Meta, no se suman días (inferencia por el sufijo y por el ejemplo de Meta que pide total_over_range para el total) Meta: «The aggregation provided within the since/until or date_preset range. The total_over_range value gives a single value for the metric over the given date range.» <https://developers.facebook.com/documentation/business-messaging/messenger-platform/analytics/messaging-insights>
- **Depende de**: desglose: period: day, week, month, days_28, total_over_range
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar valores diarios para un mes.

### `page_messages_blocked_conversations_unique` · Conversaciones bloqueadas (Messenger)

> The number of conversations with the Page that have been blocked.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/messenger-platform/analytics/messaging-insights> (consultado 2026-12-04). Campo de Meta: `page_messages_blocked_conversations_unique` · Messenger Platform · Messaging Insights API (GET /<PAGE_ID>/insights) · niveles: página de Facebook (y cuenta de Instagram vinculada).

- **Fórmula** (conversaciones): `page_messages_blocked_conversations_unique`
- **Agregación**: no-aditiva-deduplicada. «_unique»: pedir total_over_range (inferencia) Meta: «The aggregation provided within the since/until or date_preset range. The total_over_range value gives a single value for the metric over the given date range.» <https://developers.facebook.com/documentation/business-messaging/messenger-platform/analytics/messaging-insights>
- **Depende de**: desglose: period
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar días.

### `page_messages_reported_conversations_unique` · Conversaciones reportadas (Messenger)

> The number of conversations from your Page that have been reported by people for reasons such as spam, or containing inappropriate content.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/messenger-platform/analytics/messaging-insights> (consultado 2026-12-04). Campo de Meta: `page_messages_reported_conversations_unique` · Messenger Platform · Messaging Insights API (GET /<PAGE_ID>/insights) · niveles: página de Facebook (y cuenta de Instagram vinculada).

- **Fórmula** (conversaciones): `page_messages_reported_conversations_unique`
- **Agregación**: no-aditiva-deduplicada. «_unique»: pedir total_over_range (inferencia) Meta: «The aggregation provided within the since/until or date_preset range. The total_over_range value gives a single value for the metric over the given date range.» <https://developers.facebook.com/documentation/business-messaging/messenger-platform/analytics/messaging-insights>
- **Depende de**: desglose: period
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar días.

### `page_messages_total_messaging_connections` · Conexiones de mensajería de la página

> The number of people your business can send messages to.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/messenger-platform/analytics/messaging-insights> (consultado 2026-12-04). Campo de Meta: `page_messages_total_messaging_connections` · Messenger Platform · Messaging Insights API (GET /<PAGE_ID>/insights) · niveles: página de Facebook (y cuenta de Instagram vinculada).

- **Fórmula** (personas): `page_messages_total_messaging_connections`
- **Agregación**: no-aditiva-deduplicada. Saldo de personas (acumulado desde octubre de 2016): no se suma entre días; se toma el último valor
- **Depende de**: desglose: period
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar días: es un saldo. · Leerlo como alcanzables hoy: hay límites de envío y ventanas.
- **Notas**: Solo incluye conexiones desde octubre de 2016.

### `page_messages_sent` · Mensajes de marketing enviados (Messenger)

> The number of marketing messages your business Page sent to customers.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/messenger-platform/analytics/messaging-insights> (consultado 2026-12-04). Campo de Meta: `page_messages_sent` · Messenger Platform · Messaging Insights API (GET /<PAGE_ID>/insights) · niveles: página de Facebook (y cuenta de Instagram vinculada).

- **Fórmula** (mensajes): `page_messages_sent`
- **Agregación**: aditiva (en desarrollo según Meta: no comparar contra el pasado). Conteo (o tiempo acumulado) que se suma entre días que no se solapan. Meta la marca «in development»: puede cambiar de definición; no se compara contra el pasado. No es una métrica estimada ni modelada. (Revisión ciega 2026-12-04: «en desarrollo» no es «estimada».)
- **Depende de**: desglose: campaign_id, message_type, messaging_channel, recurring_notifications_topic
- **Vigencia**: vigente (v27.0)
- **Trampas**: Usarlo para comparación histórica: en desarrollo.

### `page_messages_read_ratio` · Proporción de mensajes de marketing leídos (Messenger)

> The number of marketing messages read divided by the number of marketing messages sent by your Page.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/messenger-platform/analytics/messaging-insights> (consultado 2026-12-04). Campo de Meta: `page_messages_read_ratio` · Messenger Platform · Messaging Insights API (GET /<PAGE_ID>/insights) · niveles: página de Facebook (y cuenta de Instagram vinculada).

- **Fórmula** (proporción): `page_messages_read_ratio` — citada: «The number of marketing messages read divided by the number of marketing messages sent by your Page.» <https://developers.facebook.com/documentation/business-messaging/messenger-platform/analytics/messaging-insights>
- **Agregación**: razon-sin-componentes (en desarrollo según Meta: no comparar contra el pasado). Una razón o un promedio que Meta da ya calculado sin publicar sus componentes: no se suma ni se promedia entre filas, y sin componentes no se recalcula: se pide a Meta en el nivel. (Revisión ciega 2026-12-04.)
- **Depende de**: desglose: campaign_id, message_type, messaging_channel, recurring_notifications_topic
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar proporciones diarias. · Las confirmaciones de lectura apagadas no se captan.

### `page_messages_engagement` · Interacciones con mensajes de marketing (Messenger)

> The number of times customers interacted with marketing messages sent by your business Page by tapping on a call-to-action button.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/messenger-platform/analytics/messaging-insights> (consultado 2026-12-04). Campo de Meta: `page_messages_engagement` · Messenger Platform · Messaging Insights API (GET /<PAGE_ID>/insights) · niveles: página de Facebook (y cuenta de Instagram vinculada).

- **Fórmula** (toques): `page_messages_engagement`
- **Agregación**: aditiva (en desarrollo según Meta: no comparar contra el pasado). Conteo (o tiempo acumulado) que se suma entre días que no se solapan. Meta la marca «in development»: puede cambiar de definición; no se compara contra el pasado. No es una métrica estimada ni modelada. (Revisión ciega 2026-12-04: «en desarrollo» no es «estimada».)
- **Depende de**: desglose: campaign_id, engagement_source, message_type, messaging_channel, recurring_notifications_topic
- **Vigencia**: vigente (v27.0)

### `page_messages_order_count` · Pedidos creados en mensajería

> The number of times you created an order in messaging conversations or in third-party apps or websites used to manage messaging conversations.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/messenger-platform/analytics/messaging-insights> (consultado 2026-12-04). Campo de Meta: `page_messages_order_count` · Messenger Platform · Messaging Insights API (GET /<PAGE_ID>/insights) · niveles: página de Facebook (y cuenta de Instagram vinculada).

- **Fórmula** (pedidos): `page_messages_order_count`
- **Agregación**: aditiva (en desarrollo según Meta: no comparar contra el pasado). Conteo (o tiempo acumulado) que se suma entre días que no se solapan. Meta la marca «in development»: puede cambiar de definición; no se compara contra el pasado. No es una métrica estimada ni modelada. (Revisión ciega 2026-12-04: «en desarrollo» no es «estimada».)
- **Depende de**: desglose: period
- **Vigencia**: vigente (v27.0)

### `page_messages_paid_order_earnings` · Ingresos aproximados de pedidos por mensajería

> The approximate amount of money you have earned from orders created through messaging conversations or through third-party apps or websites used to manage messaging conversations. Final earnings may differ due to currency conversions.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/messenger-platform/analytics/messaging-insights> (consultado 2026-12-04). Campo de Meta: `page_messages_paid_order_earnings` · Messenger Platform · Messaging Insights API (GET /<PAGE_ID>/insights) · niveles: página de Facebook (y cuenta de Instagram vinculada).

- **Fórmula** (moneda (aproximada)): `page_messages_paid_order_earnings`
- **Agregación**: estimada-modelada (estimada por Meta) (en desarrollo según Meta: no comparar contra el pasado). Aproximada y en desarrollo Meta: «This metric is in development.» <https://developers.facebook.com/documentation/business-messaging/messenger-platform/analytics/messaging-insights>
- **Depende de**: desglose: period
- **Vigencia**: vigente (v27.0)
- **Trampas**: Tratarlo como ingreso contable.

### `page_messages_with_business_outcomes` · Conexiones con al menos un pedido

> The number of messaging connections with at least one order created.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/messenger-platform/analytics/messaging-insights> (consultado 2026-12-04). Campo de Meta: `page_messages_with_business_outcomes` · Messenger Platform · Messaging Insights API (GET /<PAGE_ID>/insights) · niveles: página de Facebook (y cuenta de Instagram vinculada).

- **Fórmula** (conexiones (personas)): `page_messages_with_business_outcomes`
- **Agregación**: no-aditiva-deduplicada (en desarrollo según Meta: no comparar contra el pasado). Cuenta conexiones (personas) y está en desarrollo: no se suma entre días Meta: «This metric is in development.» <https://developers.facebook.com/documentation/business-messaging/messenger-platform/analytics/messaging-insights>
- **Depende de**: desglose: period
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar días.

### `recurring_notifications_tokens` · Suscripciones netas a mensajes de marketing

> The number of times an account has subscribed to receive marketing messages from your business. If an account has subscribed to multiple topics, it will be counted again for each topic.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/messenger-platform/analytics/messaging-insights> (consultado 2026-12-04). Campo de Meta: `recurring_notifications_tokens` · Messenger Platform · Messaging Insights API (GET /<PAGE_ID>/insights) · niveles: página de Facebook (y cuenta de Instagram vinculada).

- **Fórmula** (suscripciones netas (por tema)): `recurring_notifications_tokens` — citada: «How it's calculated: This metric counts the number of times accounts agreed to receive recurring messages minus the number of times accounts unsubscribed.» <https://developers.facebook.com/documentation/business-messaging/messenger-platform/analytics/messaging-insights>
- **Agregación**: aditiva (en desarrollo según Meta: no comparar contra el pasado). Conteo (o tiempo acumulado) que se suma entre días que no se solapan. Meta la marca «in development»: puede cambiar de definición; no se compara contra el pasado. No es una métrica estimada ni modelada. (Revisión ciega 2026-12-04: «en desarrollo» no es «estimada».)
- **Depende de**: desglose: messaging_channel, recurring_notifications_frequency, recurring_notifications_topic
- **Vigencia**: vigente (v27.0)
- **Trampas**: Leerlo como personas: una cuenta cuenta una vez por tema.

### `costo_meta_por_conversacion` · Costo Meta de mensajería por conversación

> COST: Approximate charges for messages delivered in that time range, in your Messaging account's currency.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · derivada (WhatsApp pricing + conversaciones del negocio) · niveles: conversación del negocio, canal, periodo.

- **Fórmula** (moneda por conversación): `costo_meta ÷ conversaciones` — derivación: 1) Numerador: costo Meta de los mensajes entregados del periodo, de pricing_analytics.cost (aproximado, cita de definición) o Σ costo_mensaje por mensaje con pricing del webhook + tarjeta (estimación). 2) Denominador: conversaciones del NEGOCIO (unidad propia del tablero), porque Meta ya no cobra ni cuenta conversaciones: «This document describes conversation-based pricing, which was replaced by per-message pricing on July 1, 2025.» 3) Razón de sumas sobre el mismo periodo y canal.
- **Agregación**: razon-de-sumas. Se recalcula con Σcosto / Σconversaciones; nunca se promedian costos por conversación de canales o días
- **Depende de**: desglose: canal de origen (anuncio CTWA, orgánico, directo), número, mes
- **Vigencia**: vigente (v27.0)
- **Trampas**: Usar «conversation» de Meta: desde el 1/jul/2025 no existe como unidad de cobro y conversation_analytics se retiró el 1/nov/2026. · Contar como cero el costo de mensajes cuyo pricing no llegó: es dato faltante, no gratis. · Mezclar costo de mensajería (Meta WhatsApp) con gasto publicitario (spend) o con costo de IA. · Una conversación que empieza un mes y sigue el siguiente reparte su costo en dos meses.
- **Notas**: Lo usa el tablero de ventas-whatsapp (porConversacion.metaMicros = Σ costoMicros de mensajes / conversaciones). Con la regla vigente el costo por conversación depende de: cuántas caen en FEP, si el número ya gastó su cupo de 1,000 de servicio y si hubo plantillas de utilidad o marketing.

### `mensajes_por_conversacion` · Mensajes del negocio por conversación

> The analytics field provides the number and type of messages sent and delivered by the phone numbers associated with a specific Messaging account…

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · derivada (mensajes salientes / conversaciones del negocio) · niveles: conversación del negocio, canal, periodo.

- **Fórmula** (mensajes por conversación): `mensajes_salientes ÷ conversaciones` — derivación: Numerador: mensajes del negocio al usuario (los únicos que Meta cobra; analytics.sent con product_types 0 y 2, o el registro propio). Denominador: conversaciones del negocio. Razón de sumas.
- **Agregación**: razon-de-sumas. Se recalcula con sumas; no se promedian promedios
- **Depende de**: desglose: canal, categoría (plantilla / no plantilla)
- **Vigencia**: vigente (v27.0)
- **Trampas**: Contar también los mensajes ENTRANTES (product_type 100): no cuestan y distorsionan el costo. · Contar enviados no entregados si el uso es estimar costo: se cobra lo entregado.
- **Notas**: El repo lo calcula con mensajes salientes / conversaciones (supuesto de laboratorio 2.72).

### `tasa_entrega_whatsapp` · Tasa de entrega de WhatsApp

> The analytics field provides the number and type of messages sent and delivered by the phone numbers associated with a specific Messaging account…

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · derivada (analytics) · niveles: cuenta de mensajería, número, país.

- **Fórmula** (proporción): `delivered ÷ sent` — derivación: Ambos campos vienen en el mismo data_point de analytics; Meta no publica la razón para Cloud API (sí para marketing messages: marketing_messages_delivery_rate = entregados / enviados).
- **Agregación**: razon-de-sumas. Razón de sumas
- **Depende de**: desglose: phone_numbers, country_codes, product_types
- **Vigencia**: vigente (v27.0)
- **Trampas**: Mezclar entrantes (product_type 100) en el denominador.

### `tasa_lectura_plantilla` · Tasa de lectura de una plantilla

> Template analytics describe the number of times a template has been sent, delivered, and read…

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · derivada (template_analytics) · niveles: plantilla.

- **Fórmula** (porcentaje): `read ÷ delivered × 100` — derivación: Meta define la tasa de lectura (al describir su benchmark) como «percentage of messages read out of total messages delivered»; template_analytics da read y delivered por día.
- **Agregación**: razon-de-sumas. Razón de sumas sobre un rango; por día puede pasar de 100 porque las lecturas se cuentan el día en que ocurren (cita de https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/optimization-features/view-analytics) Meta: «Each day counts the events that happened on that day, so a message delivered on one day can add reads and clicks on later days.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/optimization-features/view-analytics>
- **Vigencia**: vigente (v27.0)
- **Trampas**: Calcularla por día y promediarla. · Rangos que terminan hoy: lecturas aún por llegar (y nunca después de 7 días del envío).

### `ctr_boton_url_plantilla` · Tasa de clic en botón URL de una plantilla

> url_button — The total number of clicks on the url button.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · derivada (template_analytics) · niveles: plantilla.

- **Fórmula** (porcentaje): `clicked_url_button ÷ delivered × 100` — derivación: Meta define la tasa de clic (al describir su benchmark) como «percentage of link clicks out of total messages delivered»; numerador y denominador vienen de template_analytics.
- **Agregación**: razon-de-sumas. Razón de sumas
- **Vigencia**: vigente (v27.0)
- **Trampas**: Usar unique_url_button sumado por días en el numerador. · Incluir plantillas de autenticación (no tienen clics).

### `costo_promedio_mensaje_whatsapp` · Costo promedio por mensaje entregado

> COST: Approximate charges for messages delivered in that time range, in your Messaging account's currency.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics> (consultado 2026-12-04). Campo de Meta: ninguno · derivada (pricing_analytics) · niveles: cuenta de mensajería, país, categoría, tipo de precio.

- **Fórmula** (moneda por mensaje entregado): `cost ÷ volume` — derivación: Los dos campos vienen en el mismo data_point (definiciones citadas: COST y VOLUME). Con pricing_type = REGULAR da el precio efectivo pagado (reflejando niveles de volumen); con todos los tipos da el costo medio incluyendo gratis.
- **Agregación**: razon-de-sumas (estimada por Meta). Razón de sumas; aproximada porque cost lo es (cita de https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics) Meta: «All insights data is approximate due to small variations in data processing.» <https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics>
- **Vigencia**: vigente (v27.0)
- **Trampas**: Mezclar categorías: marketing y utility tienen tarifas muy distintas. · Esperar COST con línea de crédito de un Solution Partner: no viene.
- **Notas**: Sirve para contrastar la tarjeta de tarifas con lo que Meta reporta.

## Medición (93)

| id | Nombre | Fórmula | Unidad | Clase | Agregación | Vigencia |
|---|---|---|---|---|---|---|
| `action_attribution_windows` | Ventanas de atribución de la consulta (parámetro) | `Es un parámetro, no una métrica: fija la ventana con la que se cuentan las acciones. Las cifras que devuelve son aditivas solo dentro de una misma ventana (ver regla_no_mezclar_configuraciones_atribucion). Fuente de agregacion_cita: https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md (también en AdsActionStats).` |  | meta | no-aplica | vigente |
| `ventana_1d_click` | Ventana 1 día tras clic | `Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas.` | acciones (o valor, en action_values) atribuidas en esa ventana | meta | no-aplica | vigente |
| `ventana_7d_click` | Ventana 7 días tras clic | `Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas.` | acciones (o valor, en action_values) atribuidas en esa ventana | meta | no-aplica | vigente |
| `ventana_1d_view` | Ventana 1 día tras impresión (vista) | `Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas.` | acciones (o valor, en action_values) atribuidas en esa ventana | meta | no-aplica | vigente |
| `ventana_7d_view` | Ventana 7 días tras impresión (vista) | `Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas.` | acciones (o valor, en action_values) atribuidas en esa ventana | meta | no-aplica | retirada → `ventana_1d_view` |
| `ventana_28d_view` | Ventana 28 días tras impresión (vista) | `Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas.` | acciones (o valor, en action_values) atribuidas en esa ventana | meta | no-aplica | retirada → `ventana_1d_view` |
| `ventana_28d_click` | Ventana 28 días tras clic | `Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas.` |  | meta | no-aplica | vigente |
| `ventana_1d_ev` | Ventana 1 día tras visualización comprometida (engaged view) | `Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas.` |  | meta | no-aplica | vigente |
| `ventana_inline` | Acciones en el propio anuncio (inline / on-ad) | `Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas.` |  | meta | no-aplica | retirada → `ventana_1d_click` |
| `ventana_incrementality` | Atribución incremental (conversiones que Meta modela como causadas por el anuncio) | `Es un modelo de ML (cita del Centro de ayuda, https://www.facebook.com/business/help/2366718460372682). Se suma dentro de la misma ventana como cualquier conteo, pero es una estimación.` |  | meta | no-aplica (estimada) | vigente |
| `ventana_dda` | Atribución basada en datos (data-driven) | `Inferencia: la propia definición dice que la ventana la calcula un modelo; Meta no publica el modelo ni la etiqueta como métrica estimada.` |  | meta | no-aplica (estimada) | vigente |
| `ventanas_skan` | Ventanas de SKAdNetwork (Apple) | `Conteos de postbacks: se suman dentro de la misma ventana SKAN y el mismo postback; nunca con ventanas de Meta (fuente distinta: la API de Apple). Fuente de agregacion_cita: https://www.facebook.com/business/help/181058782494426` |  | centro-de-ayuda | no-aplica | vigente |
| `conteo_first_vs_all_conversions` | Conteo de conversiones: primera vs todas | `Se suma dentro del mismo modo de conteo y la misma ventana. first_conversion ≤ all_conversions por definición.` |  | meta | no-aplica | vigente |
| `regla_no_mezclar_configuraciones_atribucion` | Regla: cifras con ventanas o modelos de atribución distintos no se suman ni se comparan | `Meta se niega a devolver la métrica cuando la agregación cruza configuraciones de atribución; por tanto el analista tampoco debe sumarlas a mano. Agrupar siempre por `attribution_setting` (y por ventana pedida) antes de sumar.` |  | meta | no-aplica | vigente |
| `attribution_spec` | Ventana de atribución para OPTIMIZAR (conjunto de anuncios) | `Es configuración, no métrica: define qué conversiones optimiza el conjunto y, desde jun-2025, también cuáles reporta la API (ver use_unified_attribution_setting).` |  | meta | no-aplica | vigente |
| `use_unified_attribution_setting` | Usar la configuración de atribución unificada del conjunto de anuncios | `Parámetro: no se agrega. Desde el 10-jun-2025 la API lo ignora y siempre responde como Ads Manager (configuración por conjunto de anuncios).` |  | meta | no-aplica | deprecada |
| `action_report_time` | Momento al que se imputa la acción (impresión, conversión o mixto) | `Parámetro. Con `mixed` (hoy forzado) las acciones on-Meta caen en el día de la impresión y las off-Meta en el día de la conversión: los totales por día no son comparables con extracciones hechas con `impression`.` |  | meta | no-aplica | deprecada |
| `maduracion_datos_insights` | Regla: los datos de Insights cambian durante 28 días | `Las métricas siguen siendo aditivas, pero las filas de los últimos 28 días no son definitivas: hay que re-extraerlas antes de cerrar un total.` |  | meta | no-aplica | vigente |
| `deduplicacion_event_id` | Deduplicación Pixel + CAPI por event_id y event_name | `evento duplicado ⇔ mismo pixel_id ∧ eventID(Pixel) = event_id(CAPI) ∧ event(Pixel) = event_name(CAPI) ∧ llegada ≤ 48 h desde el primero` | regla (ventana de 48 horas) | meta | no-aplica | vigente |
| `deduplicacion_fbp_external_id` | Deduplicación alternativa por fbp o external_id | `duplicado ⇔ evento de navegador primero ∧ mismo event_name ∧ mismo fbp y/o external_id ∧ servidor llega ≤ 48 h después` | regla (48 horas, solo navegador→servidor) | meta | no-aplica | vigente |
| `deduplicacion_eventos_offline` | Deduplicación de eventos offline (tienda física) | `clave = (dataset_id, event_time, event_name, item_number, order_id) ; si no hay order_id → (… , parámetros de cliente) ; ventana máx. 7 días` | regla (ventana máxima 7 días) | meta | no-aplica | vigente |
| `deduplicacion_instalaciones_app` | Deduplicación de instalaciones de app (90 días) | `Conteo de instalaciones ya deduplicado por Meta.` | regla (90 días) | meta | no-aplica | vigente |
| `event_time` | Antigüedad máxima de event_time aceptada | `Regla de ingesta: eventos fuera de plazo no entran y no aparecen en ningún conteo.` | días (7) | meta | no-aplica | vigente |
| `event_match_quality` | Calidad de coincidencia de eventos (EMQ) | `composite_score` | puntuación 0–10 por event_name | meta | no-aditiva-deduplicada | vigente |
| `acr` | Conversiones adicionales reportadas (ACR) | `acr` | porcentaje (acr.percentage) | meta | estimada-modelada (estimada) | vigente |
| `event_potential_aly_acr_increase` | ACR potencial por evento (Pixel sin CAPI) | `event_potential_aly_acr_increase` | porcentaje (potential_aly_acr_increase.percentage) | meta | estimada-modelada (estimada) | vigente |
| `match_key_potential_aly_acr_increase` | ACR potencial por clave de coincidencia | `potential_aly_acr_increase` | porcentaje (potential_aly_acr_increase.percentage) | meta | estimada-modelada (estimada) | vigente |
| `event_coverage_potential_aly_acr_increase` | ACR potencial por cobertura de eventos | `potential_aly_acr_increase` | porcentaje (potential_aly_acr_increase.percentage) | meta | estimada-modelada (estimada) | vigente |
| `event_coverage` | Cobertura de eventos (Pixel cubierto por CAPI) | `percentage` | porcentaje | meta | no-aditiva-deduplicada | vigente |
| `dedupe_key_feedback` | Retroalimentación de claves de deduplicación | `dedupe_key_feedback` | porcentaje por clave (event_id, fbp, external_id…) | meta | no-aditiva-deduplicada | vigente |
| `tasa_eventos_deduplicados` | Tasa de eventos deduplicados (Events Manager) | `Solo visible en Events Manager, calculada por Meta; no se recalcula.` | porcentaje por fuente (navegador/servidor) | meta | no-aplica | vigente |
| `overlap_claves_dedup` | Solapamiento de claves de deduplicación (Overlap) | `eventos_con_clave_k_recibidos_por_ambas_fuentes / min(eventos_navegador, eventos_servidor) * 100` | porcentaje por clave | meta | no-aplica | vigente |
| `data_freshness` | Frescura de los datos | `upload_frequency` | categoría (upload_frequency, p. ej. real_time) | meta | no-aditiva-deduplicada | vigente |
| `pct_delayed_over_2h` | Porcentaje de eventos CAPI que llegan con más de 2 horas de retraso | `events_delayed_over_2h ÷ total_events × 100` | porcentaje, últimos 7 días | meta | razon-de-sumas | vigente |
| `pct_delayed_over_24h` | Porcentaje de eventos CAPI que llegan con más de 24 horas de retraso | `events_delayed_over_24h ÷ total_events × 100` | porcentaje, últimos 7 días | meta | razon-de-sumas | vigente |
| `value_diagnostics_issue_rate` | Tasa de eventos con value/currency ausente o inválido | `issue_count ÷ event_count` | proporción por issue_type | meta | razon-de-sumas | vigente |
| `event_spend` | Gasto asociado a un evento | `amount` | moneda de la cuenta (currency_code) | meta | aditiva | vigente |
| `dataset_quality_offline_composite` | Puntuación compuesta de calidad de datos offline | `composite` | puntuación 0–10, últimos 28 días | meta | no-aditiva-deduplicada | vigente |
| `publish_success_rate` | Tasa de éxito de publicación del Gateway | `publishSuccessRate` | float (escala no documentada) | meta | no-aditiva-deduplicada | vigente |
| `purchase_value_currency` | Regla: Purchase exige value y currency | `El value de cada compra es el sumando de action_values; si falta, la compra cuenta en actions pero su valor no llega al ROAS (ver value_diagnostics_issue_rate).` | regla | meta | no-aplica | vigente |
| `value` | Valor del evento (base del valor de conversión) | `value` | moneda del evento (currency) | meta | aditiva | vigente |
| `evento_purchase` | Evento estándar Purchase | `Conteo de un action_type: aditivo dentro de la misma ventana y el mismo action_type.` | eventos (acciones) | meta | no-aplica | vigente |
| `evento_lead` | Evento estándar Lead | `Conteo de un action_type: aditivo dentro de la misma ventana y el mismo action_type.` | eventos (acciones) | meta | no-aplica | vigente |
| `evento_initiate_checkout` | Evento estándar InitiateCheckout | `Conteo de un action_type: aditivo dentro de la misma ventana y el mismo action_type.` | eventos (acciones) | meta | no-aplica | vigente |
| `evento_add_to_cart` | Evento estándar AddToCart | `Conteo de un action_type: aditivo dentro de la misma ventana y el mismo action_type.` | eventos (acciones) | meta | no-aplica | vigente |
| `ccco_conteo_conversiones` | Regla: en CCCO se cuentan las conversiones web y de app | `Web y app se suman como eventos optimizados; un mismo usuario puede aportar dos conversiones.` |  | meta | no-aplica | vigente |
| `custom_conversions_limites` | Regla: límites de las conversiones personalizadas en Insights | `Los conteos de offsite_conversion.custom.<id> son aditivos; no hay versión única.` |  | meta | no-aplica | vigente |
| `conteo_eventos_vs_atribuidos` | Regla: los eventos recibidos (Events Manager) no son las conversiones atribuidas (Ads Manager/API) | `Ambos son conteos, pero de universos distintos: no se restan ni se dividen para sacar 'tasa de atribución' sin advertirlo.` |  | centro-de-ayuda | no-aplica | vigente |
| `conversions_test` | Conversiones del grupo de prueba | `conversions_test` | conversiones | centro-de-ayuda | aditiva | vigente |
| `conversions_control_scaled` | Conversiones del control escaladas y calibradas | `conversions_control_scaled` | conversiones (estimadas) | centro-de-ayuda | estimada-modelada (estimada) | vigente |
| `conversions_control_raw_scaled` | Conversiones del control escaladas (sin calibrar) | `conversions_control_raw_scaled` | conversiones (estimadas) | centro-de-ayuda | estimada-modelada (estimada) | vigente |
| `conversions_exposed` | Conversiones de cuentas alcanzadas por los anuncios | `conversions_exposed` | conversiones | centro-de-ayuda | aditiva | vigente |
| `conversions_baseline` | Conversiones de base (alcanzados, si no se hubieran entregado los anuncios) | `conversions_baseline` | conversiones (estimadas) | centro-de-ayuda | estimada-modelada (estimada) | vigente |
| `conversions_incremental` | Conversiones incrementales (lift de conversiones) | `conversions_incremental` | conversiones (estimadas) | centro-de-ayuda | estimada-modelada (estimada) | vigente |
| `conversions_incremental_bounds` | Intervalo creíble del 90 % de las conversiones incrementales | `Resultado de un experimento por celda; no se suma entre celdas, objetivos ni estudios (son poblaciones y estimaciones distintas).` | conversiones (estimadas) | centro-de-ayuda | no-aplica (estimada) | vigente |
| `conversions_incremental_share` | Proporción incremental de las conversiones de alcanzados | `conversions_incremental ÷ conversions_exposed` | proporción | centro-de-ayuda | estimada-modelada (estimada) | vigente |
| `conversions_CPiC` | Costo por conversión incremental | `spend ÷ conversions_incremental` | moneda (USD según el glosario) por conversión incremental | centro-de-ayuda | estimada-modelada (estimada) | vigente |
| `conversions_confidence` | Confianza de que el lift sea mayor que cero | `conversions_confidence` | probabilidad 0–1 | centro-de-ayuda | estimada-modelada (estimada) | vigente |
| `conversions_multicell_confidence` | Confianza multicelda (mejor costo por conversión incremental) | `conversions_multicell_confidence` | probabilidad 0–1 | centro-de-ayuda | estimada-modelada (estimada) | vigente |
| `conversions_raw_pValue` | p-valor frecuentista de conversiones | `conversions_raw_pValue` | probabilidad 0–1 | centro-de-ayuda | estimada-modelada (estimada) | vigente |
| `sales_test` | Ventas del grupo de prueba | `sales_test` | USD | centro-de-ayuda | aditiva | vigente |
| `sales_incremental` | Ventas incrementales (lift de ventas) | `sales_incremental` | USD (estimado) | centro-de-ayuda | estimada-modelada (estimada) | vigente |
| `sales_ROAS` | ROAS incremental | `sales_incremental ÷ spend` | USD de venta incremental por USD gastado | centro-de-ayuda | estimada-modelada (estimada) | vigente |
| `sales_incremental_share` | Proporción incremental de ventas | `sales_incremental ÷ sales_exposed` | proporción | centro-de-ayuda | estimada-modelada (estimada) | vigente |
| `sales_confidence` | Confianza de que las ventas incrementales sean mayores que cero | `sales_confidence` | probabilidad 0–1 | centro-de-ayuda | estimada-modelada (estimada) | vigente |
| `population_reached` | Cuentas del grupo de prueba alcanzadas | `population_reached` | cuentas Meta (estimado) | centro-de-ayuda | no-aditiva-deduplicada (estimada) | vigente |
| `lift_buyers_metricas` | Métricas de compradores (buyers) en Lift | `Resultado de un experimento por celda; no se suma entre celdas, objetivos ni estudios (son poblaciones y estimaciones distintas).` |  | meta | no-aplica (estimada) | retirada |
| `lift_proporcion_control_celda` | Proporción de control dentro de una celda (estudios multicelda) | `Parámetro de diseño del estudio, no una métrica: proporción de control de una celda = control_percentage ÷ (treatment_percentage + control_percentage), inferida del ejemplo numérico de Meta (no de una frase de fórmula).` | proporción de la celda | derivada | no-aplica | vigente |
| `regla_evaluacion_split_test` | Regla: cómo comparar celdas de una prueba A/B | `Se comparan métricas de eficiencia (CPA, costo por resultado) recalculadas por celda con sus sumas; los volúmenes solo tras escalar por tamaño.` |  | meta | no-aplica | vigente |
| `prueba_ab_reparto` | Regla: en una prueba A/B cada persona ve una sola versión | `Meta divide el público en segmentos que no se traslapan y muestra cada versión a uno: la diferencia entre celdas es causal dentro de la prueba.` |  | centro-de-ayuda | no-aplica | vigente |
| `prueba_ab_sin_traslape` | Regla: la API divide el público sin traslape entre celdas | `Las celdas de un estudio SPLIT_TEST no comparten personas: la API divide el público.` |  | meta | no-aplica | vigente |
| `prueba_ab_una_variable` | Regla: una sola variable por prueba A/B | `Entre celdas cambia una sola variable (creatividad, público, ubicación…); con dos, la diferencia no se atribuye a ninguna.` |  | meta | no-aplica | vigente |
| `prueba_ab_ganador` | Regla: el ganador de una prueba A/B es el de menor costo por resultado | `Se gana por costo por resultado, no por volumen de resultados.` |  | centro-de-ayuda | no-aplica | vigente |
| `prueba_ab_simulacion` | Regla: la confianza de una prueba A/B sale de simular resultados | `La confianza es la proporción de simulaciones en que gana la celda: una probabilidad de ser la mejor, no un valor p.` |  | centro-de-ayuda | no-aplica | vigente |
| `prueba_ab_umbral_confianza` | Regla: Meta declara ganador desde 65 % de confianza | `Una celda gana si su confianza es de 65 % o más.` |  | centro-de-ayuda | no-aplica | vigente |
| `prueba_ab_duracion_minima` | Regla: una prueba A/B dura al menos 7 días | `Con menos de 7 días el resultado es menos fiable, y se avisa.` |  | centro-de-ayuda | no-aplica | vigente |
| `prueba_ab_informal` | Regla: una prueba informal no es una prueba A/B | `Comparar campañas o anuncios sin el estudio de Meta (públicos traslapados, presupuestos distintos) no da un resultado fiable.` |  | centro-de-ayuda | no-aplica | vigente |
| `regla_atribucion_por_conjunto` | Regla: cada conjunto tiene su configuración de atribución | `La configuración de atribución es del conjunto; la de la campaña o la cuenta se calcula con la de sus conjuntos. Se pide por conjunto (attribution_setting) para no sumar configuraciones distintas.` |  | meta | no-aplica | vigente |
| `regla_conversiones_personalizadas_salud` | Regla: Meta bloquea las conversiones personalizadas que sugieren una condición de salud | `Desde el 2025-09-02, una conversión personalizada que sugiere una condición de salud se marca y no se puede usar para correr campañas. Una clínica mide con eventos estándar (lead, mensaje) y no nombra una conversión personalizada por un padecimiento o un tratamiento.` |  | meta | no-aplica | vigente |
| `confidence_by_ad_object_id` | Confianza por anuncio en pruebas creativas | `confidence_by_ad_object_id` | valor de confianza por ad_id (escala no documentada) | meta | estimada-modelada | vigente |
| `breakdown_mmm` | Exportación para Marketing Mix Modeling | `impressions y spend son aditivos entre filas del CSV (no son métricas de personas). spend es estimado según Meta.` | impressions (conteo) y spend (moneda de la cuenta) por adset × día × geo × plataforma | meta | no-aplica (estimada) | vigente |
| `total_postbacks` | Postbacks de SKAdNetwork | `total_postbacks` | postbacks | meta | aditiva | vigente |
| `total_postbacks_detailed` | Postbacks de SKAdNetwork detallados (SKAN 3) | `total_postbacks_detailed` | postbacks (list<AdsActionStats>) | meta | aditiva | vigente |
| `total_postbacks_detailed_v4` | Postbacks de SKAdNetwork 4.0 | `total_postbacks_detailed_v4` | postbacks (list<AdsActionStats>) | meta | aditiva | vigente |
| `is_conversion_id_modeled` | Indicador de conversion_bits modelados | `Las filas con 1 son modeladas por Meta; se pueden sumar con las de 0 para el total, pero hay que reportar qué parte es modelada.` | desglose 0/1 | meta | no-aplica (estimada) | vigente |
| `coarse_conversion_value` | Valor de conversión grueso (SKAN 4) | `Desglose de postbacks: los conteos por low/medium/high suman al total de postbacks con valor grueso; no es convertible a valor monetario.` | desglose: low \| medium \| high | meta | no-aplica | vigente |
| `postback_sequence_index` | Número de postback SKAN 4 | `Se suma dentro de un mismo índice de postback; no entre índices para contar instalaciones (inferencia).` | desglose 0/1/2 | meta | no-aplica | vigente |
| `fidelity_type` | Tipo de fidelidad SKAN (StoreKit/clic vs vista) | `Separa postbacks atribuidos por vista (0) y por StoreKit/web (1); se suman ambos para el total SKAN.` | desglose 0/1 | meta | no-aplica | vigente |
| `modelado_estadistico_conversiones` | Regla: conversiones con modelado estadístico | `Parte de las conversiones reportadas puede ser modelada; los totales siguen sumándose pero son estimaciones.` |  | centro-de-ayuda | no-aplica (estimada) | vigente |
| `aem_atribucion_ios` | Regla: atribución AEM para iOS 14.5+ | `Con privacidad diferencial y modelado, las cifras AEM son estimaciones agregadas; se suman dentro de la misma ventana pero no son conteos exactos.` |  | centro-de-ayuda | no-aplica (estimada) | vigente |
| `regla_aem_vs_skan` | Regla: AEM y SKAdNetwork no se suman ni se igualan | `Cada método es aditivo por sí solo; entre métodos ni se suman ni se restan.` |  | centro-de-ayuda | no-aplica | vigente |
| `breakdowns_estimados` | Regla: los valores por desglose son estimados | `La suma de los desgloses puede no coincidir con el total sin desglose; el total se pide aparte, no se reconstruye sumando desgloses de métricas estimadas.` |  | meta | no-aplica (estimada) | vigente |
| `restriccion_breakdowns_off_meta` | Regla: desgloses no disponibles para acciones fuera de Meta | `Con desgloses Tipo 2 la cifra web llega sin valor de desglose: no se puede repartir ni sumar por esa dimensión.` |  | meta | no-aplica | vigente |

### `action_attribution_windows` · Ventanas de atribución de la consulta (parámetro)

> The attribution window determines the window (e.g. 7d) and engagement type (e.g click) that’s used as a filter to report actions.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `action_attribution_windows` · Marketing API · Insights (parámetro) · niveles: account, campaign, adset, ad.

- **Regla**: Es un parámetro, no una métrica: fija la ventana con la que se cuentan las acciones. Las cifras que devuelve son aditivas solo dentro de una misma ventana (ver regla_no_mezclar_configuraciones_atribucion). Fuente de agregacion_cita: https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md (también en AdsActionStats).
- **Agregación**: no-aplica. Es un parámetro, no una métrica: fija la ventana con la que se cuentan las acciones. Las cifras que devuelve son aditivas solo dentro de una misma ventana (ver regla_no_mezclar_configuraciones_atribucion). Fuente de agregacion_cita: https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md (también en AdsActionStats). Meta: «When there is an attempted aggregation across multiple attribution settings» <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md>
- **Depende de**: ventana de atribución · desglose: Cada ventana pedida devuelve su propia clave dentro de cada AdsActionStats (1d_click, 7d_click, 1d_view…); la clave `value` es la ventana por defecto.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Suponer que `default` sigue siendo 7d_click+1d_view: desde el 10-jun-2025 la API imita la configuración del conjunto de anuncios (ver use_unified_attribution_setting). · Sumar la clave `value` de una fila con la clave `7d_click` de otra. · Pedir 7d_view o 28d_view: desde el 12-ene-2026 no devuelven datos.
- **Notas**: Enum vigente en la referencia v27.0: 1d_view, 7d_view, 28d_view, 1d_click, 7d_click, 28d_click, 1d_ev, dda, default, 7d_view_first_conversion, 28d_view_first_conversion, 7d_view_all_conversions, 28d_view_all_conversions, skan_view, skan_click, skan_click_second_postback, skan_view_second_postback, skan_click_third_postback, skan_view_third_postback, incrementality, custom, 1d_sequenced, 7d_sequenced, 28d_sequenced. La referencia dice literalmente: «The `default` option means `["7d_click","1d_view"]`.» En AdsActionStats (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/) la clave `value` es «Metric value of default attribution window». El índice no tiene página propia de ventanas de atribución: tracking-specs (lo más cercano según el spec) NO las menciona; la definición vive en la referencia de Insights, en AdsActionStats y en el Centro de ayuda.

### `ventana_1d_click` · Ventana 1 día tras clic

> Metric value of attribution window "1 day after clicking the ad"

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · AdsActionStats · niveles: account, campaign, adset, ad.

- **Regla**: Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas.
- **Agregación**: no-aplica. Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas. Meta: «When there is an attempted aggregation across multiple attribution settings» <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/>
- **Depende de**: ventana de atribución · tipo de acción: cualquier action_type de actions/action_values · desglose: clave dentro de AdsActionStats
- **Vigencia**: vigente (v27.0)
- **Trampas**: Desde el 10-jun-2025 las acciones en el anuncio (inline) se incluyen dentro de 1d_click o 1d_view: no sumar `inline` aparte. · Comparar o sumar cifras de ventanas distintas.
- **Notas**: Disponible como configuración estándar (clic 1 o 7 días) según el Centro de ayuda (https://www.facebook.com/business/help/460276478298895): «Click-through: Counts events that occurred within 1-day or 7-day after a link click on your ad.» Leída en la referencia /docs renderizada con navegador (la variante .md de ads-action-stats devuelve un cascarón).

### `ventana_7d_click` · Ventana 7 días tras clic

> Metric value of attribution window "7 days after clicking the ad"

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · AdsActionStats · niveles: account, campaign, adset, ad.

- **Regla**: Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas.
- **Agregación**: no-aplica. Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas. Meta: «When there is an attempted aggregation across multiple attribution settings» <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/>
- **Depende de**: ventana de atribución · tipo de acción: cualquier action_type de actions/action_values · desglose: clave dentro de AdsActionStats
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar 1d_click + 7d_click creyendo que son tramos disjuntos: 7d_click ya contiene las conversiones del primer día (inferencia de la definición «7 days after clicking the ad»). · Comparar o sumar cifras de ventanas distintas.
- **Notas**: Parte del `default` documentado (7d_click + 1d_view). Ventana acumulativa: incluye lo que ocurre en el día 1. Leída en la referencia /docs renderizada con navegador (la variante .md de ads-action-stats devuelve un cascarón).

### `ventana_1d_view` · Ventana 1 día tras impresión (vista)

> Metric value of attribution window "1 day after viewing the ad"

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · AdsActionStats · niveles: account, campaign, adset, ad.

- **Regla**: Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas.
- **Agregación**: no-aplica. Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas. Meta: «When there is an attempted aggregation across multiple attribution settings» <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/>
- **Depende de**: ventana de atribución · tipo de acción: cualquier action_type de actions/action_values · desglose: clave dentro de AdsActionStats
- **Vigencia**: vigente (v27.0)
- **Trampas**: En campañas de app iOS 14+ con atribución de Meta, 1-day view no está soportado para comparar (Centro de ayuda, Compare attribution settings). · Comparar o sumar cifras de ventanas distintas.
- **Notas**: Única ventana de vista que sigue disponible: «View-through: Counts events that occurred within 1-day after an impression of your ad.» (https://www.facebook.com/business/help/460276478298895). Leída en la referencia /docs renderizada con navegador (la variante .md de ads-action-stats devuelve un cascarón).

### `ventana_7d_view` · Ventana 7 días tras impresión (vista)

> Metric value of attribution window "7 days after viewing the ad"

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · AdsActionStats · niveles: account, campaign, adset, ad.

- **Regla**: Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas.
- **Agregación**: no-aplica. Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas. Meta: «When there is an attempted aggregation across multiple attribution settings» <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/>
- **Depende de**: ventana de atribución · tipo de acción: cualquier action_type de actions/action_values · desglose: clave dentro de AdsActionStats
- **Vigencia**: retirada (v27.0) desde 2026-01-12; reemplazo `ventana_1d_view` — «Applies to all versions on January 12, 2026. … Data for 7-day view-through (`action_attribution_windows=7d_view`) and 28-day view-through (`action_attribution_windows=28d_view`) attribution windows will no longer be available and will return no data» <https://developers.facebook.com/documentation/ads-commerce/marketing-api/out-of-cycle-changes/occ-2025.md>
- **Trampas**: La API sigue aceptando el valor en el enum, pero desde el 12-ene-2026 devuelve vacío: un cero o ausencia NO significa cero conversiones. · Series históricas que mezclan 7d_view anterior a 2026 con 1d_view posterior. · Comparar o sumar cifras de ventanas distintas.
- **Notas**: Retirada por cambio fuera de ciclo anunciado el 13-oct-2025; aplica a todas las versiones. Única ventana de vista restante: 1d_view. Leída en la referencia /docs renderizada con navegador (la variante .md de ads-action-stats devuelve un cascarón).

### `ventana_28d_view` · Ventana 28 días tras impresión (vista)

> Metric value of attribution window "28 days after viewing the ad"

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · AdsActionStats · niveles: account, campaign, adset, ad.

- **Regla**: Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas.
- **Agregación**: no-aplica. Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas. Meta: «When there is an attempted aggregation across multiple attribution settings» <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/>
- **Depende de**: ventana de atribución · tipo de acción: cualquier action_type de actions/action_values · desglose: clave dentro de AdsActionStats
- **Vigencia**: retirada (v27.0) desde 2026-01-12; reemplazo `ventana_1d_view` — «Applies to all versions on January 12, 2026. … Data for 7-day view-through (`action_attribution_windows=7d_view`) and 28-day view-through (`action_attribution_windows=28d_view`) attribution windows will no longer be available and will return no data» <https://developers.facebook.com/documentation/ads-commerce/marketing-api/out-of-cycle-changes/occ-2025.md>
- **Trampas**: Igual que 7d_view: el enum la acepta pero no hay datos desde el 12-ene-2026. · Comparar o sumar cifras de ventanas distintas.
- **Notas**: Retirada en el mismo cambio que 7d_view (anunciado el 13-oct-2025, efectivo el 12-ene-2026). También quedan sin datos 7d_view_*/28d_view_* first/all conversions (inferencia: son la misma ventana). Leída en la referencia /docs renderizada con navegador (la variante .md de ads-action-stats devuelve un cascarón).

### `ventana_28d_click` · Ventana 28 días tras clic

> Metric value of attribution window "28 days after clicking the ad"

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · AdsActionStats · niveles: account, campaign, adset, ad.

- **Regla**: Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas.
- **Agregación**: no-aplica. Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas. Meta: «When there is an attempted aggregation across multiple attribution settings» <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/>
- **Depende de**: ventana de atribución · tipo de acción: cualquier action_type · desglose: clave dentro de AdsActionStats
- **Vigencia**: vigente (v27.0) — «You can compare your ads’ reported conversions over different attribution settings, including 1-day view, 1-day click, 7-day click and 28-day click except for a few exceptions below.» <https://www.facebook.com/business/help/654970342692714>
- **Trampas**: Si la campaña lleva menos de 28 días, 28d_click es un dato parcial: «Note: If your campaign hasn’t been live for at least 28 days, the 28-day click attribution view will only provide partial reporting, covering the then current length of the campaign.» (Centro de ayuda). · 28d_click ya no es configuración estándar de conjunto de anuncios web (el Centro de ayuda solo lista clic 1 o 7 días): existe para COMPARAR y para instalaciones de app. · Comparar 28d_click con 7d_click como si fueran la misma métrica.
- **Notas**: No se encontró en ningún changelog (Marketing API v18–v27, OCC 2023–2026, Graph API v9–v27) la retirada de 28d_click: sigue en el enum y en AdsActionStats. El Centro de ayuda la mantiene en la herramienta de comparación y para instalaciones: «Meta currently supports 1-day click, 7-day click and 28-day click for install events, and 1-day click or 7-day click for app event optimization and value optimization campaigns.» (https://www.facebook.com/business/help/3499572073626051). Los changelogs v10–v17 de Marketing API no se pudieron leer (cascarón/404), así que la historia 2021 de 28d_click queda sin cita.

### `ventana_1d_ev` · Ventana 1 día tras visualización comprometida (engaged view)

> Metric value of attribution window "1 day after having an engaged view on the ad"

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · AdsActionStats · niveles: account, campaign, adset, ad.

- **Regla**: Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas.
- **Agregación**: no-aplica. Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas. Meta: «When there is an attempted aggregation across multiple attribution settings» <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/>
- **Depende de**: ventana de atribución · tipo de acción: cualquier action_type · desglose: clave dentro de AdsActionStats
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar 1d_ev con 1d_click/1d_view sin saber si Meta los deduplica entre tipos de interacción (no documentado).
- **Notas**: En el conjunto de anuncios corresponde a `attribution_spec.event_type=ENGAGED_VIDEO_VIEW`. El Centro de ayuda (https://www.facebook.com/business/help/460276478298895) describe «Engage-through» (clics que no son de enlace y reproducciones de 5 s); no dice explícitamente que sea la misma clave 1d_ev.

### `ventana_inline` · Acciones en el propio anuncio (inline / on-ad)

> Metric value of attribution window that can occurs on the ad itself

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: `inline` · Marketing API · Insights · AdsActionStats · niveles: account, campaign, adset, ad.

- **Regla**: Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas.
- **Agregación**: no-aplica. Conteo de acciones de un tipo y una ventana: se suma entre días, anuncios y campañas SOLO si todas las filas usan la misma ventana y el mismo action_type. Meta no da la cifra cuando se intenta agregar entre configuraciones de atribución distintas. Meta: «When there is an attempted aggregation across multiple attribution settings» <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/>
- **Depende de**: ventana de atribución · desglose: clave dentro de AdsActionStats
- **Vigencia**: retirada (v27.0) desde 2025-06-10; reemplazo `ventana_1d_click` — «After this change, standalone `inline` attribution window data will no longer be returned.» <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/best-practices.md>
- **Trampas**: Sumar `inline` a 1d_click/1d_view: desde el 10-jun-2025 las acciones on-ad ya van dentro de esas ventanas («inline/on-ad actions will be included in `1d_click` or `1d_view` attribution window data»).
- **Notas**: AdsActionStats todavía lista la clave `inline`; la guía de buenas prácticas de Insights dice que ya no se devuelve por separado.

### `ventana_incrementality` · Atribución incremental (conversiones que Meta modela como causadas por el anuncio)

> Metric value of attribution window "Incremental Attribution"

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: `incrementality` · Marketing API · Insights · AdsActionStats · niveles: account, campaign, adset, ad.

- **Regla**: Es un modelo de ML (cita del Centro de ayuda, https://www.facebook.com/business/help/2366718460372682). Se suma dentro de la misma ventana como cualquier conteo, pero es una estimación.
- **Agregación**: no-aplica (estimada por Meta). Es un modelo de ML (cita del Centro de ayuda, https://www.facebook.com/business/help/2366718460372682). Se suma dentro de la misma ventana como cualquier conteo, pero es una estimación. Meta: «Incremental attribution is an attribution model that optimizes ad delivery for incremental conversions. It uses machine learning models that predict whether a conversion is caused by an ad.» <https://www.facebook.com/business/help/2366718460372682>
- **Depende de**: ventana de atribución · desglose: clave dentro de AdsActionStats (también incrementality_first_conversion / incrementality_all_conversions)
- **Vigencia**: vigente (v27.0)
- **Trampas**: Comparar resultados incrementales con resultados estándar: «We recommend comparing within the same attribution models rather than across different attribution models, like comparing incremental attribution to standard attribution.» (https://www.facebook.com/business/help/1271619100603114). · Pedir fechas anteriores al 1-abr-2025: «Note: Results in this column are not available for date ranges before April 1, 2025.» (https://www.facebook.com/business/help/1271619100603114). · Leer incremental/estándar como tasa de incrementalidad sin advertir que son modelos de conteo distintos.
- **Notas**: Ejemplo de Meta (https://www.facebook.com/business/help/1271619100603114): «For example, if a campaign has 100 total conversions with 70 conversions that Meta considers incremental, the Results column will show 70 under Incremental attribution and will show 100 for your standard attribution model.» En el conjunto de anuncios: `is_incremental_attribution_enabled`. Meta no publica el modelo.

### `ventana_dda` · Atribución basada en datos (data-driven)

> Metric value of attribution window which is powered by data driven model

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: `dda` · Marketing API · Insights · AdsActionStats · niveles: account, campaign, adset, ad.

- **Regla**: Inferencia: la propia definición dice que la ventana la calcula un modelo; Meta no publica el modelo ni la etiqueta como métrica estimada.
- **Agregación**: no-aplica (estimada por Meta). Inferencia: la propia definición dice que la ventana la calcula un modelo; Meta no publica el modelo ni la etiqueta como métrica estimada.
- **Depende de**: ventana de atribución · desglose: clave dentro de AdsActionStats; campos asociados dda_results, dda_countby_convs, cost_per_dda_countby_convs (sin descripción en la referencia)
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar dda con cualquier ventana estándar.
- **Notas**: La referencia de Insights lista `dda_countby_convs`, `dda_results` y `cost_per_dda_countby_convs` con descripción igual a su nombre: sin definición utilizable.

### `ventanas_skan` · Ventanas de SKAdNetwork (Apple)

> For iOS 14 and above app install campaigns using SKAdNetwork, the attribution setting for these campaigns is reported using "From Apple’s SKAdNetwork."

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/460276478298895> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights (parámetro) · niveles: account, campaign, adset, ad.

- **Regla**: Conteos de postbacks: se suman dentro de la misma ventana SKAN y el mismo postback; nunca con ventanas de Meta (fuente distinta: la API de Apple). Fuente de agregacion_cita: https://www.facebook.com/business/help/181058782494426
- **Agregación**: no-aplica. Conteos de postbacks: se suman dentro de la misma ventana SKAN y el mismo postback; nunca con ventanas de Meta (fuente distinta: la API de Apple). Fuente de agregacion_cita: https://www.facebook.com/business/help/181058782494426 Meta: «Please use caution when comparing metrics reported to Facebook by a third-party API with other metrics that Facebook measures and reports on directly.» <https://www.facebook.com/business/help/181058782494426>
- **Depende de**: ventana de atribución · desglose: postback_sequence_index, fidelity_type · privacidad: SKAN aplica umbrales de privacidad de Apple (ver coarse_conversion_value)
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar SKAN (Apple) con 1d_click/7d_click (Meta/AEM) para la misma campaña: son dos métodos de atribución distintos. · Retraso: «SKAdNetwork reporting has delays of at least 24 hours» (https://www.facebook.com/business/help/1356268495231843).
- **Notas**: Los valores skan_* aparecen en el enum de action_attribution_windows de la referencia v27.0 sin definición propia en developers.facebook.com.

### `conteo_first_vs_all_conversions` · Conteo de conversiones: primera vs todas

> Metric value of attribution window "7 days after clicking the ad". First conversion counts only the first conversion that happens after someone views or clicks your ad.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights · AdsActionStats · niveles: account, campaign, adset, ad.

- **Regla**: Se suma dentro del mismo modo de conteo y la misma ventana. first_conversion ≤ all_conversions por definición.
- **Agregación**: no-aplica. Se suma dentro del mismo modo de conteo y la misma ventana. first_conversion ≤ all_conversions por definición. Meta: «When there is an attempted aggregation across multiple attribution settings» <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/>
- **Depende de**: ventana de atribución · desglose: sufijo de la clave en AdsActionStats
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar una cifra *_first_conversion con otra *_all_conversions. · Comparar el conteo 'All' de Meta con un CRM que cuenta clientes únicos.
- **Notas**: La misma página define el otro modo: «All conversions counts every conversion that happens after someone views or clicks your ad.»

### `regla_no_mezclar_configuraciones_atribucion` · Regla: cifras con ventanas o modelos de atribución distintos no se suman ni se comparan

> Metrics will not be available under the following scenarios:

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md> (consultado 2026-12-04). Campo de Meta: `attribution_setting` · Marketing API · Insights (regla) · niveles: account, campaign, adset, ad.

- **Regla**: Meta se niega a devolver la métrica cuando la agregación cruza configuraciones de atribución; por tanto el analista tampoco debe sumarlas a mano. Agrupar siempre por `attribution_setting` (y por ventana pedida) antes de sumar.
- **Agregación**: no-aplica. Meta se niega a devolver la métrica cuando la agregación cruza configuraciones de atribución; por tanto el analista tampoco debe sumarlas a mano. Agrupar siempre por `attribution_setting` (y por ventana pedida) antes de sumar. Meta: «When there is an attempted aggregation across multiple attribution settings» <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md>
- **Depende de**: ventana de atribución · desglose: attribution_setting por conjunto de anuncios
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar conversiones de dos conjuntos de anuncios con attribution_setting distinto (p. ej. 7d_click+1d_view vs 1d_click) para dar un total de cuenta. · Comparar el CPA o el ROAS de dos campañas con modelos distintos (estándar vs incremental). · Comparar periodos antes/después de un cambio de ventana (p. ej. 7d_view retirada el 12-ene-2026).
- **Notas**: Dos frases literales de Meta respaldan la regla: (1) Breakdowns y AdsActionStats: «When there is an attempted aggregation across multiple attribution settings» (la métrica no está disponible); excepción: «Metrics will be available if querying with `action_attribution_windows=1d_click,7d_click,1d_view,incrementality` (not including the default window).» (2) Centro de ayuda https://www.facebook.com/business/help/460276478298895 : «Note: Results cannot be compared in the Campaign Overview table across ad sets with different attribution models. Each attribution model uses different counting mechanisms, and comparing across different attribution models will lead to inaccurate conclusions.» Definición del campo `attribution_setting` (https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md): «The default attribution window to be used when attribution result is calculated. Each ad set has its own attribution setting value. The attribution setting for campaign or account is calculated based on existing ad sets.»

### `attribution_spec` · Ventana de atribución para OPTIMIZAR (conjunto de anuncios)

> This is different from the attribution window you use for ads reporting. With `attribution_spec`, select a combination of click-through or view-through windows of 1 day or 7 days.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-campaign-group.md> (consultado 2026-12-04). Campo de Meta: `attribution_spec` · Marketing API · Ad Set · niveles: adset.

- **Regla**: Es configuración, no métrica: define qué conversiones optimiza el conjunto y, desde jun-2025, también cuáles reporta la API (ver use_unified_attribution_setting).
- **Agregación**: no-aplica. Es configuración, no métrica: define qué conversiones optimiza el conjunto y, desde jun-2025, también cuáles reporta la API (ver use_unified_attribution_setting).
- **Depende de**: ventana de atribución
- **Vigencia**: vigente (v27.0)
- **Trampas**: Confundir la ventana de optimización (attribution_spec) con la de reporte (action_attribution_windows). · Esperar 7d_view u otras: «For all other `optimization_goal` and `objective` combinations, you can only use 1-day click for `attribution_spec`.»
- **Notas**: Combinaciones permitidas (tabla de la referencia de campaña): CONVERSIONS/PRODUCT_CATALOG_SALES + OFFSITE_CONVERSIONS: 1-day click, 7-day click, 1-day click and 1-day view, 7-day click and 1-day view; APP_INSTALLS/LINK_CLICKS + OFFSITE_CONVERSIONS: 1-day o 7-day click; APP_INSTALLS + APP_INSTALLS: 1-day click (+1-day engaged-view y/o 1-day view); CONVERSIONS + INCREMENTAL_OFFSITE_CONVERSIONS: Null click, Null view. Formato en el ad set: event_type {CLICK_THROUGH, VIEW_THROUGH, ENGAGED_VIDEO_VIEW}, window_days, weight.

### `use_unified_attribution_setting` · Usar la configuración de atribución unificada del conjunto de anuncios

> When this parameter is set to `true`, your ads results will be shown using unified attribution settings defined at ad set level and parameter `use_account_attribution_setting` will be ignored.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `use_unified_attribution_setting` · Marketing API · Insights (parámetro) · niveles: account, campaign, adset, ad.

- **Regla**: Parámetro: no se agrega. Desde el 10-jun-2025 la API lo ignora y siempre responde como Ads Manager (configuración por conjunto de anuncios).
- **Agregación**: no-aplica. Parámetro: no se agrega. Desde el 10-jun-2025 la API lo ignora y siempre responde como Ads Manager (configuración por conjunto de anuncios).
- **Depende de**: ventana de atribución
- **Vigencia**: deprecada (v27.0) desde 2025-06-10 — «On June 10, 2025, Ads Insights API behavior will change in two ways: … To reduce discrepancies with Meta Ads Manager, `use_unified_attribution_setting` and `action_report_time` parameters will be disregarded, and API responses will mimic Meta Ads Manager settings.» <https://developers.facebook.com/documentation/ads-commerce/marketing-api/out-of-cycle-changes/occ-2025.md>
- **Trampas**: Seguir pasando use_unified_attribution_setting=false (o use_account_attribution_setting=true) esperando otro resultado. · Comparar extracciones anteriores al 10-jun-2025 hechas sin este parámetro con extracciones posteriores.
- **Notas**: Contradicción en la misma página de buenas prácticas: tras el aviso de que se ignora, sigue diciendo «If you would like to observe the same behavior as in Ads Manager, set the `use_unified_attribution_setting` field to `true`.» Detalle del cambio: «Attributed `value`s will be based on ad set level attribution settings (similar to `use_unified_attribution_setting=true`)…» (https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/best-practices.md). El aviso no menciona `use_account_attribution_setting`; su efecto actual no está documentado. Sin reemplazo nombrado por Meta.

### `action_report_time` · Momento al que se imputa la acción (impresión, conversión o mixto)

> Determines the report time of action stats.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `action_report_time` · Marketing API · Insights (parámetro) · niveles: account, campaign, adset, ad.

- **Regla**: Parámetro. Con `mixed` (hoy forzado) las acciones on-Meta caen en el día de la impresión y las off-Meta en el día de la conversión: los totales por día no son comparables con extracciones hechas con `impression`.
- **Agregación**: no-aplica. Parámetro. Con `mixed` (hoy forzado) las acciones on-Meta caen en el día de la impresión y las off-Meta en el día de la conversión: los totales por día no son comparables con extracciones hechas con `impression`.
- **Depende de**: ventana de atribución
- **Vigencia**: deprecada (v27.0) desde 2025-06-10 — «Actions will be reported using `action_report_time=mixed`: on-Meta actions (e.g., Link Clicks) will use impression-based reporting time; whereas off-Meta actions (e.g., Web Purchases) will leverage conversion-based reporting time.» <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/best-practices.md>
- **Trampas**: Dividir compras (fechadas por conversión) entre gasto o impresiones (fechados por impresión) del mismo día y leerlo como tasa del día. · Mezclar series históricas extraídas con action_report_time=impression con las actuales (mixed).
- **Notas**: Ejemplo literal de la referencia: «When you query the API with `action_report_time=conversion`, you see a conversion on Jan 2nd.» El enum incluye `lifetime`, sin definición en la página. Sin reemplazo nombrado por Meta.

### `maduracion_datos_insights` · Regla: los datos de Insights cambian durante 28 días

> Insights refresh every 15 minutes and do not change after 28 days of being reported

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/best-practices.md> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights (regla) · niveles: account, campaign, adset, ad.

- **Regla**: Las métricas siguen siendo aditivas, pero las filas de los últimos 28 días no son definitivas: hay que re-extraerlas antes de cerrar un total.
- **Agregación**: no-aplica. Las métricas siguen siendo aditivas, pero las filas de los últimos 28 días no son definitivas: hay que re-extraerlas antes de cerrar un total.
- **Depende de**: ventana de atribución
- **Vigencia**: vigente (v27.0)
- **Trampas**: Congelar en un almacén los últimos 28 días y no volver a pedirlos. · Comparar la semana en curso (inmadura) con una semana cerrada.
- **Notas**: Encaja con la ventana más larga (28d_click) y con conversiones que llegan con retraso (event_time de CAPI hasta 7 días; offline hasta 62 días).

### `deduplicacion_event_id` · Deduplicación Pixel + CAPI por event_id y event_name

> We determine if events are identical based on their **ID** and **name**.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/conversions-api/deduplicate-pixel-and-server-events.md> (consultado 2026-12-04). Campo de Meta: ninguno · Conversions API + Meta Pixel · niveles: dataset.

- **Regla**: evento duplicado ⇔ mismo pixel_id ∧ eventID(Pixel) = event_id(CAPI) ∧ event(Pixel) = event_name(CAPI) ∧ llegada ≤ 48 h desde el primero
- **Agregación**: no-aplica. Los conteos que Meta devuelve ya están deduplicados; el analista no debe volver a sumar navegador + servidor. Meta: «events are only deduplicated if they are received within 48 hours of when we receive the first event with a given `event_id`» <https://developers.facebook.com/documentation/ads-commerce/conversions-api/deduplicate-pixel-and-server-events.md>
- **Depende de**: tipo de acción: eventos web y de app enviados por dos vías
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar eventos de Pixel y de CAPI de Events Manager como si fueran compras distintas. · Reenviar un evento más de 48 h después del primero: ya no se deduplica y cuenta doble. · Usar un event_id no único (p. ej. constante): «Inaccurate event IDs may cause your conversion to be wrongly deduplicated» (https://developers.facebook.com/documentation/ads-commerce/conversions-api/app-events.md). · Esperar que se dedupliquen dos eventos del MISMO origen (dos de servidor): no ocurre.
- **Notas**: Qué evento gana: «If server and browser events do not differ meaningfully in their content, we generally prefer the event that is received first.» y en la página de parámetros: «If a server and browser/app event arrive at approximately the same time (that is, within 5 minutes of each other), we favor the browser/app event.» (https://developers.facebook.com/documentation/ads-commerce/conversions-api/parameters/server-event.md). Para app, la misma lógica event_id+event_name aplica entre CAPI y SDK/App Events API.

### `deduplicacion_fbp_external_id` · Deduplicación alternativa por fbp o external_id

> Generally, it only works for deduplicating events sent first from the browser and then through the server.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/conversions-api/deduplicate-pixel-and-server-events.md> (consultado 2026-12-04). Campo de Meta: ninguno · Conversions API + Meta Pixel · niveles: dataset.

- **Regla**: duplicado ⇔ evento de navegador primero ∧ mismo event_name ∧ mismo fbp y/o external_id ∧ servidor llega ≤ 48 h después
- **Agregación**: no-aplica. Igual que deduplicacion_event_id: el conteo de Meta ya viene deduplicado.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Asumir que deduplica si el servidor llega antes que el navegador: no. · «Does not deduplicate events when only using one event source, that is browser-only or server-only.»

### `deduplicacion_eventos_offline` · Deduplicación de eventos offline (tienda física)

> offline events can be deduplicated against other offline events only

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/conversions-api/offline-events.md> (consultado 2026-12-04). Campo de Meta: ninguno · Conversions API · eventos offline · niveles: dataset.

- **Regla**: clave = (dataset_id, event_time, event_name, item_number, order_id) ; si no hay order_id → (… , parámetros de cliente) ; ventana máx. 7 días
- **Agregación**: no-aplica. Conteo ya deduplicado por Meta dentro de 7 días. Meta: «The maximum deduplication window is 7 days.» <https://developers.facebook.com/documentation/ads-commerce/conversions-api/offline-events.md>
- **Depende de**: tipo de acción: eventos con action_source=physical_store
- **Vigencia**: vigente (v27.0)
- **Trampas**: Esperar que una compra offline se deduplique contra la misma compra web: no ocurre. · Re-subir un lote más de 7 días después: los duplicados ya no se detectan.

### `deduplicacion_instalaciones_app` · Deduplicación de instalaciones de app (90 días)

> For app install events, there is already a deduplication mechanism that makes sure only one install is attributed in the last 90-day window. Meta keeps the first event and drops the later ones regardless of the action source they are from.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/conversions-api/app-events.md> (consultado 2026-12-04). Campo de Meta: ninguno · Conversions API · eventos de app · niveles: dataset.

- **Regla**: Conteo de instalaciones ya deduplicado por Meta.
- **Agregación**: no-aplica. Conteo de instalaciones ya deduplicado por Meta.
- **Depende de**: tipo de acción: mobile_app_install
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar instalaciones del MMP y de Meta para el mismo usuario en 90 días.

### `event_time` · Antigüedad máxima de event_time aceptada

> The `event_time` can be up to 7 days before you send an event to Facebook. If any `event_time` in `data` is greater than 7 days in the past, we return an error for the entire request and process no events.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/conversions-api/parameters/server-event.md> (consultado 2026-12-04). Campo de Meta: `event_time` · Conversions API · niveles: dataset.

- **Regla**: Regla de ingesta: eventos fuera de plazo no entran y no aparecen en ningún conteo.
- **Agregación**: no-aplica. Regla de ingesta: eventos fuera de plazo no entran y no aparecen en ningún conteo.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Un solo evento con más de 7 días tumba la petición entera: «process no events». · Comparar el total de un CRM con Meta sin descontar lo rechazado por antigüedad.
- **Notas**: Contradicción aparente en la guía offline: repite el límite de 7 días y a la vez dice «For offline and physical store events with `physical_store` as `action_source`, you should upload transactions within 62 days of the conversion.» (https://developers.facebook.com/documentation/ads-commerce/conversions-api/offline-events.md). event_time se envía en segundos Unix y en GMT.

### `event_match_quality` · Calidad de coincidencia de eventos (EMQ)

> Event match quality (EMQ) is a score (out of 10) that indicates how effective the customer information sent from your server may be at matching event instances to a Meta account.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api.md> (consultado 2026-12-04). Campo de Meta: `event_match_quality.composite_score` · Dataset Quality API · niveles: dataset, event_name.

- **Fórmula** (puntuación 0–10 por event_name): `composite_score` — derivación: Meta describe los insumos pero no la fórmula: «Event match quality is calculated by looking at which customer information parameters are received from your server using a Conversions API integration, the quality of the information received and the percent of event instances that are matched to a Meta account.» Hueco: ponderaciones no publicadas.
- **Agregación**: no-aditiva-deduplicada. Puntuación que solo Meta calcula por evento; no se suma ni se promedia entre eventos o datasets (no hay componentes para recalcularla). Se usa la categoría no-aditiva por esa razón, no porque cuente personas.
- **Depende de**: tipo de acción: eventos web enviados por CAPI
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar EMQ de varios eventos o datasets como 'EMQ de la cuenta'. · Buscar EMQ de app, offline o leads: «EMQ is currently available only for web events.»
- **Notas**: Discrepancia de ventana: la página de developers dice «Event match quality is calculated in real time»; el Centro de ayuda (https://www.facebook.com/business/help/765081237991954) dice «The last 48 hours of data are used to calculate scores». Umbral recomendado (https://developers.facebook.com/documentation/ads-commerce/conversions-api/verifying-setup.md): «Where possible, we typically recommend that you aim for an Event Match Quality score of 6.0 or higher.» El desglose por clave (`match_key_feedback.identifier`, `coverage.percentage`) aparece solo en ejemplos; su página de nodo (/docs/marketing-api/reference/ads-pixel-capiemq) no se pudo leer.

### `acr` · Conversiones adicionales reportadas (ACR)

> Additional Conversions Reported (ACR) is a metric that helps you understand how much your business benefits from using the Conversions API alongside the Meta Pixel.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api.md> (consultado 2026-12-04). Campo de Meta: `acr` · Dataset Quality API · niveles: dataset, event_name.

- **Fórmula** (porcentaje (acr.percentage)): `acr` — derivación: Meta no da la fórmula. El Centro de ayuda (https://www.facebook.com/business/help/453888373437795) lista los insumos: «Conversions from the last 7 days.» y conversiones atribuibles a conjuntos conectados a CAPI o al Pixel. Hueco.
- **Agregación**: estimada-modelada (estimada por Meta). Meta la describe como estimación; ventana móvil de 7 días; no se suma entre eventos. Meta: «Additional Conversions Reported (ACR) for Conversions API Event is a metric that estimates how many conversions (for example, purchases, or link clicks) are measured as a result of an advertiser's Conversions API setup.» <https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api.md>
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar el ACR de la cuenta: «The additional conversions reported metric measures conversions that happen across all ad sets that are connected to the pixel or Conversions API, not just the ad sets that you created from your ad account.» (https://www.facebook.com/business/help/400970175546156). · Leer el ACR como incrementalidad causal (no es un experimento).
- **Notas**: Antes se llamaba «additional attributed conversions» (https://www.facebook.com/business/help/453888373437795).

### `event_potential_aly_acr_increase` · ACR potencial por evento (Pixel sin CAPI)

> Additional Conversions Reported (ACR) for Conversions API Event is a metric that estimates how many conversions (for example, purchases, or link clicks) are measured as a result of an advertiser's Conversions API setup.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api.md> (consultado 2026-12-04). Campo de Meta: `event_potential_aly_acr_increase` · Dataset Quality API · niveles: dataset, event_name.

- **Fórmula** (porcentaje (potential_aly_acr_increase.percentage)): `event_potential_aly_acr_increase` — derivación: Meta no publica la fórmula del potencial. Hueco.
- **Agregación**: estimada-modelada (estimada por Meta). Potencial hipotético estimado por Meta; no es una cifra observada ni sumable. Meta: «Additional Conversions Reported (ACR) for Conversions API Event is a metric that estimates how many conversions (for example, purchases, or link clicks) are measured as a result of an advertiser's Conversions API setup.» <https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api.md>
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar potenciales de varias claves o eventos: se solapan (inferencia; Meta no dice que sean disjuntos).
- **Notas**: Caso de uso literal: «For Meta Pixels not connected to the Conversions API, extract the additional conversions reported metric to estimate the impact a Conversions API integration may have.»

### `match_key_potential_aly_acr_increase` · ACR potencial por clave de coincidencia

> Additional Conversions Reported (ACR) is a metric that estimates how many conversions (for example, purchases, or link clicks) are measured as a result of an advertiser's Conversions API setup.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api.md> (consultado 2026-12-04). Campo de Meta: `event_match_quality.match_key_feedback.potential_aly_acr_increase` · Dataset Quality API · niveles: dataset, event_name.

- **Fórmula** (porcentaje (potential_aly_acr_increase.percentage)): `potential_aly_acr_increase` — derivación: Meta no publica la fórmula del potencial. Hueco.
- **Agregación**: estimada-modelada (estimada por Meta). Potencial hipotético estimado por Meta; no es una cifra observada ni sumable. Meta: «Additional Conversions Reported (ACR) is a metric that estimates how many conversions (for example, purchases, or link clicks) are measured as a result of an advertiser's Conversions API setup.» <https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api.md>
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar potenciales de varias claves o eventos: se solapan (inferencia; Meta no dice que sean disjuntos).
- **Notas**: Caso de uso literal: «For events connected to the Conversions API that have an EMQ score, monitor the uplift in additional conversions which the Conversions API is able to add when sending more and/or higher quality match keys.»

### `event_coverage_potential_aly_acr_increase` · ACR potencial por cobertura de eventos

> For event coverage, you can see the potential improvement in additional conversions reported if the event coverage and deduplication both meet the best practices.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api.md> (consultado 2026-12-04). Campo de Meta: `event_coverage.potential_aly_acr_increase` · Dataset Quality API · niveles: dataset, event_name.

- **Fórmula** (porcentaje (potential_aly_acr_increase.percentage)): `potential_aly_acr_increase` — derivación: Meta no publica la fórmula del potencial. Hueco.
- **Agregación**: estimada-modelada (estimada por Meta). Potencial hipotético estimado por Meta; no es una cifra observada ni sumable.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar potenciales de varias claves o eventos: se solapan (inferencia; Meta no dice que sean disjuntos).
- **Notas**: Caso de uso literal: «For events connected to the Conversions API that have event coverage below 75% threshold, monitor the uplift in additional conversions which the Conversions API is able to add when covering more events (increasing server versus browser ratio).»

### `event_coverage` · Cobertura de eventos (Pixel cubierto por CAPI)

> Event coverage is the 7-day average percent of Pixel events that are covered by the Conversions API, and share deduplication keys with events from the Conversions API.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api.md> (consultado 2026-12-04). Campo de Meta: `event_coverage.percentage` · Dataset Quality API · niveles: dataset, event_name.

- **Fórmula** (porcentaje): `percentage` — derivación: Derivada de la definición literal (porcentaje medio de 7 días de eventos del Pixel cubiertos por CAPI con clave de deduplicación compartida). Meta no expone numerador ni denominador. OJO: el ejemplo de Meta la calcula por TIPOS de evento («if an advertiser has three events, ViewContent, AddToCart, and Purchase, but only Purchase is sent by server, the event coverage will be 33%»), no por instancias.
- **Agregación**: no-aditiva-deduplicada. Porcentaje que solo Meta calcula (sin componentes expuestos); no se promedia entre eventos. Inferencia.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar coberturas de varios eventos. · Confundir cobertura (CAPI vs Pixel) con tasa de deduplicación.
- **Notas**: Umbral de Meta: el caso de uso de ACR habla de «event coverage below 75% threshold». Campos: percentage, goal_percentage, description.

### `dedupe_key_feedback` · Retroalimentación de claves de deduplicación

> The deduplication key feedback shows the percentages of events from the Pixel and the Conversions API that were received with each deduplication key.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api.md> (consultado 2026-12-04). Campo de Meta: `dedupe_key_feedback` · Dataset Quality API · niveles: dataset, event_name, dedupe_key.

- **Fórmula** (porcentaje por clave (event_id, fbp, external_id…)): `dedupe_key_feedback` — derivación: Sin fórmula publicada. Subcampos: browser_events_with_dedupe_key, server_events_with_dedupe_key, overall_browser_coverage_from_dedupe_key (cada uno con percentage y description).
- **Agregación**: no-aditiva-deduplicada. Porcentajes por clave que solo Meta calcula; las claves se solapan (un evento puede llevar varias), no se suman.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar porcentajes de varias claves para un 'total de deduplicación'.
- **Notas**: El campo se llama `dedup_key_feedback` en la tabla de campos y `dedupe_key_feedback` en los ejemplos de la misma página.

### `tasa_eventos_deduplicados` · Tasa de eventos deduplicados (Events Manager)

> Rate of Events Deduplicated**: This is the percentage of events that have been deduplicated from each event source.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/conversions-api/verifying-setup.md> (consultado 2026-12-04). Campo de Meta: ninguno · Events Manager (UI) · niveles: dataset, event_name.

- **Regla**: Solo visible en Events Manager, calculada por Meta; no se recalcula.
- **Agregación**: no-aplica. Solo visible en Events Manager, calculada por Meta; no se recalcula.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Leer una tasa alta como error: «Higher percentages are better».

### `overlap_claves_dedup` · Solapamiento de claves de deduplicación (Overlap)

> Overlap is the percentage of events with a given dedupe key  received from both sources (as a percentage of the source with the fewest events received).

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/conversions-api/verifying-setup.md> (consultado 2026-12-04). Campo de Meta: ninguno · Events Manager (UI) · niveles: dataset, event_name, dedupe_key.

- **Regla**: eventos_con_clave_k_recibidos_por_ambas_fuentes / min(eventos_navegador, eventos_servidor) * 100
- **Agregación**: no-aplica. Es un cociente; si se tuvieran los componentes se recalcularía con sumas (el denominador es el mínimo de las dos fuentes, no la suma). Inferencia.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Usar como denominador el total de eventos en vez de la fuente con menos eventos.

### `data_freshness` · Frescura de los datos

> Data freshness indicates the delay between the time the event occurred and when Meta received it.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api.md> (consultado 2026-12-04). Campo de Meta: `data_freshness.upload_frequency` · Dataset Quality API · niveles: dataset, event_name.

- **Fórmula** (categoría (upload_frequency, p. ej. real_time)): `upload_frequency` — derivación: Sin fórmula: dato que Meta entrega directamente, parámetro o regla; no hay cálculo que reproducir.
- **Agregación**: no-aditiva-deduplicada. Categoría por evento, no numérica: no se agrega.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Tomar upload_frequency como medida de retraso: para porcentajes de retraso usar event_delay.
- **Notas**: Los valores posibles de upload_frequency no están listados en la página; el caso de uso menciona «real_time».

### `pct_delayed_over_2h` · Porcentaje de eventos CAPI que llegan con más de 2 horas de retraso

> Events that arrived more than 2 hours after they occurred, including those that arrived more than 24 hours after

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api.md> (consultado 2026-12-04). Campo de Meta: `event_delay.pct_delayed_over_2h` · Dataset Quality API · niveles: dataset, event_name.

- **Fórmula** (porcentaje, últimos 7 días): `events_delayed_over_2h ÷ total_events × 100` — citada: «`events_delayed_over_2h` as a percentage of `total_events`, computed server-side» <https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api.md>
- **Agregación**: razon-de-sumas. Meta expone numerador (events_delayed_over_*) y denominador (total_events): entre eventos o datasets se recalcula con sumas, nunca se promedian porcentajes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar events_delayed_over_2h + events_delayed_over_24h: el de 2 h YA incluye al de 24 h. · Ignorar el efecto en atribución: «Events that arrive more than a few hours late lose attribution windows».
- **Notas**: Medido sobre los últimos 7 días. Se omite el campo si no hay datos de retraso o falta total_events. Añadido en septiembre de 2026.

### `pct_delayed_over_24h` · Porcentaje de eventos CAPI que llegan con más de 24 horas de retraso

> Events that arrived more than 24 hours after they occurred

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api.md> (consultado 2026-12-04). Campo de Meta: `event_delay.pct_delayed_over_24h` · Dataset Quality API · niveles: dataset, event_name.

- **Fórmula** (porcentaje, últimos 7 días): `events_delayed_over_24h ÷ total_events × 100` — citada: «`events_delayed_over_24h` as a percentage of `total_events`, computed server-side» <https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api.md>
- **Agregación**: razon-de-sumas. Meta expone numerador (events_delayed_over_*) y denominador (total_events): entre eventos o datasets se recalcula con sumas, nunca se promedian porcentajes.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar events_delayed_over_2h + events_delayed_over_24h: el de 2 h YA incluye al de 24 h. · Ignorar el efecto en atribución: «Events that arrive more than a few hours late lose attribution windows».
- **Notas**: Medido sobre los últimos 7 días. Se omite el campo si no hay datos de retraso o falta total_events. Añadido en septiembre de 2026.

### `value_diagnostics_issue_rate` · Tasa de eventos con value/currency ausente o inválido

> Value diagnostics report events whose `value` or `currency` parameter is missing or invalid.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api.md> (consultado 2026-12-04). Campo de Meta: `value_diagnostics.issue_rate` · Dataset Quality API · niveles: dataset, event_name, issue_type.

- **Fórmula** (proporción por issue_type): `issue_count ÷ event_count` — citada: «`issue_count / event_count`, computed server-side. Omitted when there are no events in the window to divide by — an omitted rate means "not computed", not zero» <https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api.md>
- **Agregación**: razon-de-sumas. Componentes expuestos (issue_count, event_count): se recalcula con sumas por issue_type; no se suman tasas de issue_type distintos (un evento puede tener los dos problemas).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Tratar un issue_rate omitido como 0. · Confiar en el conteo de compras: «These events still arrive, but Meta cannot use them for value optimization or ROAS-based bidding, so the loss is silent».
- **Notas**: Una fila por issue_type (p. ej. MISSING_OR_INVALID_VALUE). Afecta directamente a action_values y ROAS. Añadido en septiembre de 2026.

### `event_spend` · Gasto asociado a un evento

> Total ad spend associated with the event, aggregated across all ad sets optimizing for or targeting this event.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api.md> (consultado 2026-12-04). Campo de Meta: `event_spend.amount` · Dataset Quality API · niveles: dataset, event_name.

- **Fórmula** (moneda de la cuenta (currency_code)): `amount` — derivación: Sin fórmula: dato que Meta entrega directamente, parámetro o regla; no hay cálculo que reproducir.
- **Agregación**: aditiva. Suma del gasto de los conjuntos que usan el evento. Se suma entre conjuntos para un evento; NO entre eventos (inferencia: un conjunto puede optimizar con un evento y segmentar con otro y aparecería en ambos).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar event_spend de todos los eventos para obtener el gasto del dataset (doble conteo). · Suponer un periodo: la página no lo dice; spend_amount de event_ad_sets es «Current spend for this ad set in the ad account's currency».
- **Notas**: Requiere ads_read o ads_management para devolver datos de gasto. Añadido en abril de 2026.

### `dataset_quality_offline_composite` · Puntuación compuesta de calidad de datos offline

> To calculate the data quality score, we consider factors such as data freshness, frequency and attribution over the last 28 days. These factors, each weighted differently, combine to give a score out of 10.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api/offline-events.md> (consultado 2026-12-04). Campo de Meta: `offline.composite` · Dataset Quality API · eventos offline · niveles: dataset, event_name.

- **Fórmula** (puntuación 0–10, últimos 28 días): `composite` — derivación: Ponderaciones no publicadas. Hueco.
- **Agregación**: no-aditiva-deduplicada. Puntuación calculada por Meta por evento; no se suma ni promedia.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Comparar con EMQ web: escalas parecidas (0–10) pero insumos distintos.
- **Notas**: Umbral: «A composite score of 8.5 or higher allows the access to use of omnichannel ads». Subpuntuaciones match_key, frequency (0–10) y freshness. API en beta.

### `publish_success_rate` · Tasa de éxito de publicación del Gateway

> Success rate of publishing events

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/gateway-products/gateway-control-plane-api/objects.md> (consultado 2026-12-04). Campo de Meta: `outgoing.publishSuccessRate` · Conversions API Gateway / Signals Gateway · Control Plane API · niveles: gateway_account, pixel.

- **Fórmula** (float (escala no documentada)): `publishSuccessRate` — derivación: Meta no da la fórmula; los objetos exponen receivedCount («Total events received») y publishedCount («Total events published») por evento, pero no dice que la tasa sea su cociente. Hueco.
- **Agregación**: no-aditiva-deduplicada. Sin fórmula publicada no se puede recalcular; se toma tal cual por ventana (timeWindow, por defecto 60 minutos).
- **Vigencia**: vigente (v27.0)
- **Trampas**: Recalcularla como publishedCount/receivedCount y presentarla como la de Meta.

### `purchase_value_currency` · Regla: Purchase exige value y currency

> Required: ** `currency` and `value`

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/meta-pixel/reference.md> (consultado 2026-12-04). Campo de Meta: ninguno · Meta Pixel · Conversions API · App Events · niveles: dataset.

- **Regla**: El value de cada compra es el sumando de action_values; si falta, la compra cuenta en actions pero su valor no llega al ROAS (ver value_diagnostics_issue_rate).
- **Agregación**: no-aplica. El value de cada compra es el sumando de action_values; si falta, la compra cuenta en actions pero su valor no llega al ROAS (ver value_diagnostics_issue_rate). Meta: «Required for purchase events or any events that utilize value optimization.» <https://developers.facebook.com/documentation/ads-commerce/conversions-api/parameters/custom-data.md>
- **Depende de**: tipo de acción: offsite_conversion.fb_pixel_purchase / app_custom_event.fb_mobile_purchase / omni_purchase
- **Vigencia**: vigente (v27.0)
- **Trampas**: Calcular ROAS con compras sin value: el numerador queda corto en silencio. · Mezclar monedas: currency debe ser ISO 4217 de tres letras.
- **Notas**: En CAPI (custom_data): currency «Required for purchase events.» y value «A numeric value associated with the event. This must represent a monetary amount.» (https://developers.facebook.com/documentation/ads-commerce/conversions-api/parameters/custom-data.md). En App Events (https://developers.facebook.com/documentation/app-events/reference.md) el valor va en valueToSum («Price of Purchase») con CURRENCY. Hueco: Meta no documenta qué hace con una Purchase sin value en action_values (¿0, descarte del valor?).

### `value` · Valor del evento (base del valor de conversión)

> The value of a user performing this event to the business.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/meta-pixel/reference.md> (consultado 2026-12-04). Campo de Meta: ninguno · Meta Pixel · Conversions API · App Events · niveles: dataset.

- **Fórmula** (moneda del evento (currency)): `value` — citada: «Numeric value of individual event to be summed in reporting.» <https://developers.facebook.com/documentation/ads-commerce/conversions-api/parameters/custom-data.md>
- **Agregación**: aditiva. Valores monetarios: suman dentro de la misma moneda, action_type y ventana. Meta: «Numeric value of individual event to be summed in reporting.» <https://developers.facebook.com/documentation/ads-commerce/conversions-api/parameters/custom-data.md>
- **Depende de**: ventana de atribución
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar values de eventos distintos (AddToCart + Purchase) como ingresos. · Olvidar que AddToCart/InitiateCheckout también llevan value (precio en carrito), no ingreso.
- **Notas**: net_revenue («The margin value of a conversion event.») y predicted_ltv existen como parámetros aparte; no son value.

### `evento_purchase` · Evento estándar Purchase

> When a purchase is made or checkout flow is completed.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/meta-pixel/reference.md> (consultado 2026-12-04). Campo de Meta: `Purchase` · Meta Pixel (evento estándar) → Insights actions · niveles: account, campaign, adset, ad.

- **Regla**: Conteo de un action_type: aditivo dentro de la misma ventana y el mismo action_type.
- **Agregación**: no-aplica. Conteo de un action_type: aditivo dentro de la misma ventana y el mismo action_type. Meta: «When there is an attempted aggregation across multiple attribution settings» <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/>
- **Depende de**: ventana de atribución · tipo de acción: Pixel: offsite_conversion.fb_pixel_purchase; App: app_custom_event.fb_mobile_purchase; agrupado: omni_purchase
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar el action_type de Pixel con el omni_* correspondiente (omni ya agrupa canales). · Sumar acciones de este evento con otra ventana de atribución.
- **Notas**: Parámetros: currency y value obligatorios. Mapeo de action_type tomado de AdsActionStats (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/): «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel.»

### `evento_lead` · Evento estándar Lead

> When a sign up is completed.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/meta-pixel/reference.md> (consultado 2026-12-04). Campo de Meta: `Lead` · Meta Pixel (evento estándar) → Insights actions · niveles: account, campaign, adset, ad.

- **Regla**: Conteo de un action_type: aditivo dentro de la misma ventana y el mismo action_type.
- **Agregación**: no-aplica. Conteo de un action_type: aditivo dentro de la misma ventana y el mismo action_type. Meta: «When there is an attempted aggregation across multiple attribution settings» <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/>
- **Depende de**: ventana de atribución · tipo de acción: Pixel: offsite_conversion.fb_pixel_lead; App: n/d; agrupado: lead (agrupado)
- **Vigencia**: vigente (v27.0)
- **Trampas**: Usar `lead` (agrupado) como leads web: «lead: All offsite leads plus all On-Facebook leads». Para el Pixel solo: offsite_conversion.fb_pixel_lead. · Sumar el action_type de Pixel con el omni_* correspondiente (omni ya agrupa canales). · Sumar acciones de este evento con otra ventana de atribución.
- **Notas**: Parámetros: currency y value opcionales. Mapeo de action_type tomado de AdsActionStats (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/): «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel.»

### `evento_initiate_checkout` · Evento estándar InitiateCheckout

> When a person enters the checkout flow prior to completing the checkout flow.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/meta-pixel/reference.md> (consultado 2026-12-04). Campo de Meta: `InitiateCheckout` · Meta Pixel (evento estándar) → Insights actions · niveles: account, campaign, adset, ad.

- **Regla**: Conteo de un action_type: aditivo dentro de la misma ventana y el mismo action_type.
- **Agregación**: no-aplica. Conteo de un action_type: aditivo dentro de la misma ventana y el mismo action_type. Meta: «When there is an attempted aggregation across multiple attribution settings» <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/>
- **Depende de**: ventana de atribución · tipo de acción: Pixel: offsite_conversion.fb_pixel_initiate_checkout; App: app_custom_event.fb_mobile_initiated_checkout; agrupado: omni_initiated_checkout
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar el action_type de Pixel con el omni_* correspondiente (omni ya agrupa canales). · Sumar acciones de este evento con otra ventana de atribución.
- **Notas**: Parámetros: opcionales (content_ids, contents, currency, num_items, value). Mapeo de action_type tomado de AdsActionStats (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/): «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel.»

### `evento_add_to_cart` · Evento estándar AddToCart

> When a product is added to the shopping cart.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/meta-pixel/reference.md> (consultado 2026-12-04). Campo de Meta: `AddToCart` · Meta Pixel (evento estándar) → Insights actions · niveles: account, campaign, adset, ad.

- **Regla**: Conteo de un action_type: aditivo dentro de la misma ventana y el mismo action_type.
- **Agregación**: no-aplica. Conteo de un action_type: aditivo dentro de la misma ventana y el mismo action_type. Meta: «When there is an attempted aggregation across multiple attribution settings» <https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/>
- **Depende de**: ventana de atribución · tipo de acción: Pixel: offsite_conversion.fb_pixel_add_to_cart; App: app_custom_event.fb_mobile_add_to_cart; agrupado: omni_add_to_cart
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar el action_type de Pixel con el omni_* correspondiente (omni ya agrupa canales). · Sumar acciones de este evento con otra ventana de atribución.
- **Notas**: Parámetros: opcionales; contents obligatorio para Advantage+ catalog ads. Mapeo de action_type tomado de AdsActionStats (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/): «Actions prepended by app_custom_event come from mobile app events and actions prepended by offsite_conversion come from the Facebook Pixel.»

### `ccco_conteo_conversiones` · Regla: en CCCO se cuentan las conversiones web y de app

> If an impression leads to a website conversion or an in-app conversion, or both, the product counts all the conversions as optimized events.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/ccco.md> (consultado 2026-12-04). Campo de Meta: `omnichannel_object` · Marketing API · Cross-Channel Conversion Optimization · niveles: adset.

- **Regla**: Web y app se suman como eventos optimizados; un mismo usuario puede aportar dos conversiones.
- **Agregación**: no-aplica. Web y app se suman como eventos optimizados; un mismo usuario puede aportar dos conversiones.
- **Depende de**: tipo de acción: omni_* (PURCHASE, LEAD, ADD_TO_CART, INITIATED_CHECKOUT…)
- **Vigencia**: vigente (v27.0)
- **Trampas**: Interpretar omni_purchase de una campaña CCCO como número de compradores: una impresión que lleva a compra web y en app cuenta dos.
- **Notas**: Solo objetivo CONVERSIONS, optimización OFFSITE_CONVERSIONS y facturación IMPRESSIONS; excluye Audience Network y Messenger.

### `custom_conversions_limites` · Regla: límites de las conversiones personalizadas en Insights

> The maximum number of custom conversions per ad account is 100.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/meta-pixel/implementation/conversion-tracking.md> (consultado 2026-12-04). Campo de Meta: `customconversions` · Meta Pixel · Custom Conversions · niveles: account.

- **Regla**: Los conteos de offsite_conversion.custom.<id> son aditivos; no hay versión única.
- **Agregación**: no-aplica. Los conteos de offsite_conversion.custom.<id> son aditivos; no hay versión única. Meta: «Getting unique action counts are not supported.» <https://developers.facebook.com/documentation/meta-pixel/implementation/conversion-tracking.md>
- **Depende de**: tipo de acción: offsite_conversion.custom.<custom_conv_id>
- **Vigencia**: vigente (v27.0)
- **Trampas**: Pedir unique_actions o desglose product_id para una conversión personalizada. · Comparar el conteo de una conversión personalizada con el del evento estándar en Events Manager (la personalizada descuenta descartes).
- **Notas**: Desde el 2-sep-2025 Meta marca conversiones personalizadas que sugieran salud o finanzas (`is_unavailable=true`) y no se pueden usar en campañas nuevas.

### `conteo_eventos_vs_atribuidos` · Regla: los eventos recibidos (Events Manager) no son las conversiones atribuidas (Ads Manager/API)

> Events Manager shows most events that have been received, while Ads Manager and Ads Reporting show attributed events that have been received.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/337196340694086> (consultado 2026-12-04). Campo de Meta: ninguno · Events Manager vs Ads Manager (regla) · niveles: dataset, account.

- **Regla**: Ambos son conteos, pero de universos distintos: no se restan ni se dividen para sacar 'tasa de atribución' sin advertirlo.
- **Agregación**: no-aplica. Ambos son conteos, pero de universos distintos: no se restan ni se dividen para sacar 'tasa de atribución' sin advertirlo.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Calcular '% de ventas atribuidas a Meta' = conversiones atribuidas / eventos recibidos y presentarlo como métrica de Meta.

### `conversions_test` · Conversiones del grupo de prueba

> The number of conversion events, such as purchases, from the test group in the test cell.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1092662031214127> (consultado 2026-12-04). Campo de Meta: `conversions_test` · Marketing API · Ad Study (Conversion Lift) · objective.results · niveles: study, objective, cell.

- **Fórmula** (conversiones): `conversions_test` — derivación: Sin fórmula: dato que Meta entrega directamente, parámetro o regla; no hay cálculo que reproducir.
- **Agregación**: aditiva. Conteo observado (Meta no lo marca como estimado). Es aditivo entre celdas (poblaciones disjuntas) solo para totales descriptivos; el lift se analiza por celda y no se suma entre objetivos de un mismo estudio (un evento puede contar en varios objetivos; inferencia).
- **Depende de**: desglose: cell_id (obligatorio para resultados por celda); age, gender, country (solo estudios previos al 13-jul-2021, country solo con cell_id) · privacidad: «the combination of breakdowns must have at least 100 conversions from test and control groups combined for results to display»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Compararlo con conversions_control sin escalar por tamaño de población. · Sumar resultados de varias celdas o estudios.
- **Notas**: Nombre del campo tal como sale en el ejemplo de respuesta de la guía de Lift (https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies.md).

### `conversions_control_scaled` · Conversiones del control escaladas y calibradas

> The number of conversion events (such as purchases) from the control group adjusted by the ratio of the test population size to the control population size and calibrated to ensure greater accuracy.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1092662031214127> (consultado 2026-12-04). Campo de Meta: `conversions_control_scaled` · Marketing API · Ad Study (Conversion Lift) · objective.results · niveles: study, objective, cell.

- **Fórmula** (conversiones (estimadas)): `conversions_control_scaled` — derivación: La calibración no está publicada: no se puede recalcular. Hueco.
- **Agregación**: estimada-modelada (estimada por Meta). Resultado de un experimento por celda; no se suma entre celdas, objetivos ni estudios (son poblaciones y estimaciones distintas). Meta: «This metric is estimated.» <https://www.facebook.com/business/help/1092662031214127>
- **Depende de**: desglose: cell_id (obligatorio para resultados por celda); age, gender, country (solo estudios previos al 13-jul-2021, country solo con cell_id) · privacidad: «the combination of breakdowns must have at least 100 conversions from test and control groups combined for results to display»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar resultados de varias celdas o estudios.
- **Notas**: Nombre del campo tal como sale en el ejemplo de respuesta de la guía de Lift (https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies.md).

### `conversions_control_raw_scaled` · Conversiones del control escaladas (sin calibrar)

> The number of conversion events from the control group adjusted by the ratio of the test population size to the control population size.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1092662031214127> (consultado 2026-12-04). Campo de Meta: `conversions_control_raw_scaled` · Marketing API · Ad Study (Conversion Lift) · objective.results · niveles: study, objective, cell.

- **Fórmula** (conversiones (estimadas)): `conversions_control_raw_scaled` — derivación: Campo que Meta devuelve ya calculado; la resta o el escalado entre otros campos no los escribe la página: no se usan como fórmula. (Revisión ciega 2026-12-04.)
- **Agregación**: estimada-modelada (estimada por Meta). Resultado de un experimento por celda; no se suma entre celdas, objetivos ni estudios (son poblaciones y estimaciones distintas). Meta: «This metric is estimated.» <https://www.facebook.com/business/help/1092662031214127>
- **Depende de**: desglose: cell_id (obligatorio para resultados por celda); age, gender, country (solo estudios previos al 13-jul-2021, country solo con cell_id) · privacidad: «the combination of breakdowns must have at least 100 conversions from test and control groups combined for results to display»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar resultados de varias celdas o estudios.
- **Notas**: Nombre del campo tal como sale en el ejemplo de respuesta de la guía de Lift (https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies.md). Renombrado en v11.0: `conversions.scaled` → `conversions_control_raw_scaled`.

### `conversions_exposed` · Conversiones de cuentas alcanzadas por los anuncios

> The number of conversion events from Meta accounts reached by ads in the test cell.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1092662031214127> (consultado 2026-12-04). Campo de Meta: `conversions_exposed` · Marketing API · Ad Study (Conversion Lift) · objective.results · niveles: study, objective, cell.

- **Fórmula** (conversiones): `conversions_exposed` — derivación: Sin fórmula: dato que Meta entrega directamente, parámetro o regla; no hay cálculo que reproducir.
- **Agregación**: aditiva. Conteo observado (Meta no lo marca como estimado). Es aditivo entre celdas (poblaciones disjuntas) solo para totales descriptivos; el lift se analiza por celda y no se suma entre objetivos de un mismo estudio (un evento puede contar en varios objetivos; inferencia).
- **Depende de**: desglose: cell_id (obligatorio para resultados por celda); age, gender, country (solo estudios previos al 13-jul-2021, country solo con cell_id) · privacidad: «the combination of breakdowns must have at least 100 conversions from test and control groups combined for results to display»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar resultados de varias celdas o estudios.
- **Notas**: Nombre del campo tal como sale en el ejemplo de respuesta de la guía de Lift (https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies.md). Renombrado en v11.0: `conversions.reached` → `conversions_exposed`.

### `conversions_baseline` · Conversiones de base (alcanzados, si no se hubieran entregado los anuncios)

> The number of conversion events among Meta accounts reached by ads in the test cell if those ads had not been delivered.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1092662031214127> (consultado 2026-12-04). Campo de Meta: `conversions_baseline` · Marketing API · Ad Study (Conversion Lift) · objective.results · niveles: study, objective, cell.

- **Fórmula** (conversiones (estimadas)): `conversions_baseline` — derivación: Campo que Meta devuelve. La relación «expuestas − incrementales» no la escribe Meta: no se usa como fórmula. (Revisión ciega 2026-12-04.)
- **Agregación**: estimada-modelada (estimada por Meta). Resultado de un experimento por celda; no se suma entre celdas, objetivos ni estudios (son poblaciones y estimaciones distintas). Meta: «This metric is estimated.» <https://www.facebook.com/business/help/1092662031214127>
- **Depende de**: desglose: cell_id (obligatorio para resultados por celda); age, gender, country (solo estudios previos al 13-jul-2021, country solo con cell_id) · privacidad: «the combination of breakdowns must have at least 100 conversions from test and control groups combined for results to display»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar resultados de varias celdas o estudios.
- **Notas**: Nombre del campo tal como sale en el ejemplo de respuesta de la guía de Lift (https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies.md). Tres nombres para lo mismo: `conversions_baseline` (glosario del Centro de ayuda), `conversions_not_exposed` (changelog v11.0) y `conversions_notExposed` (ejemplo de respuesta).

### `conversions_incremental` · Conversiones incrementales (lift de conversiones)

> The estimated number of incremental conversions that occurred as a result of your ads in this test.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1092662031214127> (consultado 2026-12-04). Campo de Meta: `conversions_incremental` · Marketing API · Ad Study (Conversion Lift) · objective.results · niveles: study, objective, cell.

- **Fórmula** (conversiones (estimadas)): `conversions_incremental` — derivación: Campo que Meta devuelve ya calculado; la resta o el escalado entre otros campos no los escribe la página: no se usan como fórmula. (Revisión ciega 2026-12-04.)
- **Agregación**: estimada-modelada (estimada por Meta). Resultado de un experimento por celda; no se suma entre celdas, objetivos ni estudios (son poblaciones y estimaciones distintas). Meta: «This metric is estimated.» <https://www.facebook.com/business/help/1092662031214127>
- **Depende de**: desglose: cell_id (obligatorio para resultados por celda); age, gender, country (solo estudios previos al 13-jul-2021, country solo con cell_id) · privacidad: «the combination of breakdowns must have at least 100 conversions from test and control groups combined for results to display»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Ignorar el intervalo: «Due to statistical variation, there is a range of possible values for this metric.» · Leer un valor negativo como pérdida causada por el anuncio sin mirar la confianza. · Sumar resultados de varias celdas o estudios.
- **Notas**: Nombre del campo tal como sale en el ejemplo de respuesta de la guía de Lift (https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies.md).

### `conversions_incremental_bounds` · Intervalo creíble del 90 % de las conversiones incrementales

> The lower bound of the 90% credible interval for the conversions_incremental metric.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1092662031214127> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Ad Study (Conversion Lift) · objective.results · niveles: study, objective, cell.

- **Regla**: Resultado de un experimento por celda; no se suma entre celdas, objetivos ni estudios (son poblaciones y estimaciones distintas).
- **Agregación**: no-aplica (estimada por Meta). Resultado de un experimento por celda; no se suma entre celdas, objetivos ni estudios (son poblaciones y estimaciones distintas). Meta: «This metric is estimated.» <https://www.facebook.com/business/help/1092662031214127>
- **Depende de**: desglose: cell_id (obligatorio para resultados por celda); age, gender, country (solo estudios previos al 13-jul-2021, country solo con cell_id) · privacidad: «the combination of breakdowns must have at least 100 conversions from test and control groups combined for results to display»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar resultados de varias celdas o estudios.
- **Notas**: Nombre del campo tal como sale en el ejemplo de respuesta de la guía de Lift (https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies.md). Upper: «The upper bound of the 90% credible interval for the conversions_incremental metric.»

### `conversions_incremental_share` · Proporción incremental de las conversiones de alcanzados

> The incrementality share measures the percentage of conversions from Meta accounts reached by ads that were incremental (i.e., generated by Meta ads).

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1092662031214127> (consultado 2026-12-04). Campo de Meta: `conversions_incremental_share` · Marketing API · Ad Study (Conversion Lift) · objective.results · niveles: study, objective, cell.

- **Fórmula** (proporción): `conversions_incremental ÷ conversions_exposed` — citada: «This metric is calculated by dividing the value of the conversions_incremental metric by the value of the conversions_exposed metric.» <https://www.facebook.com/business/help/1092662031214127>
- **Agregación**: estimada-modelada (estimada por Meta). Resultado de un experimento por celda; no se suma entre celdas, objetivos ni estudios (son poblaciones y estimaciones distintas). Meta: «This metric is estimated.» <https://www.facebook.com/business/help/1092662031214127>
- **Depende de**: desglose: cell_id (obligatorio para resultados por celda); age, gender, country (solo estudios previos al 13-jul-2021, country solo con cell_id) · privacidad: «the combination of breakdowns must have at least 100 conversions from test and control groups combined for results to display»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Promediar shares de celdas. · Sumar resultados de varias celdas o estudios.
- **Notas**: Nombre del campo tal como sale en el ejemplo de respuesta de la guía de Lift (https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies.md). Comprobado con el ejemplo: −162.916 / 86961.04 = −0.00187344.

### `conversions_CPiC` · Costo por conversión incremental

> The cost per incremental conversion is the average cost of each additional conversion generated by your test ads.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1092662031214127> (consultado 2026-12-04). Campo de Meta: `conversions_CPiC` · Marketing API · Ad Study (Conversion Lift) · objective.results · niveles: study, objective, cell.

- **Fórmula** (moneda (USD según el glosario) por conversión incremental): `spend ÷ conversions_incremental` — citada: «This metric is calculated by dividing the amount spent on ads in this test by the estimated number of incremental conversions, or conversion lift.» <https://www.facebook.com/business/help/1092662031214127>
- **Agregación**: estimada-modelada (estimada por Meta). Resultado de un experimento por celda; no se suma entre celdas, objetivos ni estudios (son poblaciones y estimaciones distintas). Meta: «This metric is estimated.» <https://www.facebook.com/business/help/1092662031214127>
- **Depende de**: desglose: cell_id (obligatorio para resultados por celda); age, gender, country (solo estudios previos al 13-jul-2021, country solo con cell_id) · privacidad: «the combination of breakdowns must have at least 100 conversions from test and control groups combined for results to display»
- **Vigencia**: vigente (v27.0)
- **Trampas**: CPiC negativo cuando conversions_incremental < 0 (el ejemplo de Meta devuelve −159.95): no es un costo bajo, es lift negativo. · Comparar CPiC con CPA atribuido. · Sumar resultados de varias celdas o estudios.
- **Notas**: Nombre del campo tal como sale en el ejemplo de respuesta de la guía de Lift (https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies.md). Comprobado: 26059 / −162.916 = −159.953. Renombrado: v11.0 añadió `conversions_CPiC`.

### `conversions_confidence` · Confianza de que el lift sea mayor que cero

> The probability that ads in this test cell generate incremental conversions greater than zero.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1092662031214127> (consultado 2026-12-04). Campo de Meta: `conversions_confidence` · Marketing API · Ad Study (Conversion Lift) · objective.results · niveles: study, objective, cell.

- **Fórmula** (probabilidad 0–1): `conversions_confidence` — derivación: Probabilidad bayesiana; Meta no publica el modelo ni el prior. Hueco.
- **Agregación**: estimada-modelada (estimada por Meta). Resultado de un experimento por celda; no se suma entre celdas, objetivos ni estudios (son poblaciones y estimaciones distintas). Meta: «This metric is estimated.» <https://www.facebook.com/business/help/1092662031214127>
- **Depende de**: desglose: cell_id (obligatorio para resultados por celda); age, gender, country (solo estudios previos al 13-jul-2021, country solo con cell_id) · privacidad: «the combination of breakdowns must have at least 100 conversions from test and control groups combined for results to display»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar resultados de varias celdas o estudios.
- **Notas**: Nombre del campo tal como sale en el ejemplo de respuesta de la guía de Lift (https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies.md). La referencia de Ad Study (https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-study.md) expone `confidence_level` «Confidence level used in power calculation and final report». En v11.0 `informativeSingleCellBayesianConfidence` pasó a `conversions_confidence`.

### `conversions_multicell_confidence` · Confianza multicelda (mejor costo por conversión incremental)

> The probability that ads in this test cell produce a better cost per incremental conversion than other cells.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1092662031214127> (consultado 2026-12-04). Campo de Meta: `conversions_multicell_confidence` · Marketing API · Ad Study (Conversion Lift) · objective.results · niveles: study, objective, cell.

- **Fórmula** (probabilidad 0–1): `conversions_multicell_confidence` — derivación: Método no publicado. conversions_multicell_rank ordena las celdas por esta probabilidad. Hueco.
- **Agregación**: estimada-modelada (estimada por Meta). Resultado de un experimento por celda; no se suma entre celdas, objetivos ni estudios (son poblaciones y estimaciones distintas). Meta: «This metric is estimated.» <https://www.facebook.com/business/help/1092662031214127>
- **Depende de**: desglose: cell_id (obligatorio para resultados por celda); age, gender, country (solo estudios previos al 13-jul-2021, country solo con cell_id) · privacidad: «the combination of breakdowns must have at least 100 conversions from test and control groups combined for results to display»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar resultados de varias celdas o estudios.
- **Notas**: Nombre del campo tal como sale en el ejemplo de respuesta de la guía de Lift (https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies.md). Rank: «The ranking of ads in this cell relative to all other cells based on their probability of achieving a better cost per incremental conversion.» Es null en estudios de una celda (ejemplo).

### `conversions_raw_pValue` · p-valor frecuentista de conversiones

> The frequentist probability of observing this difference or a more extreme one between the raw conversion rate of the test population and the control population if the treatment had no impact.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1092662031214127> (consultado 2026-12-04). Campo de Meta: `conversions_raw_pValue` · Marketing API · Ad Study (Conversion Lift) · objective.results · niveles: study, objective, cell.

- **Fórmula** (probabilidad 0–1): `conversions_raw_pValue` — derivación: Prueba estadística no especificada. Hueco.
- **Agregación**: estimada-modelada (estimada por Meta). Resultado de un experimento por celda; no se suma entre celdas, objetivos ni estudios (son poblaciones y estimaciones distintas). Meta: «This metric is estimated.» <https://www.facebook.com/business/help/1092662031214127>
- **Depende de**: desglose: cell_id (obligatorio para resultados por celda); age, gender, country (solo estudios previos al 13-jul-2021, country solo con cell_id) · privacidad: «the combination of breakdowns must have at least 100 conversions from test and control groups combined for results to display»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Mezclar el p-valor frecuentista con la confianza bayesiana (conversions_confidence): miden cosas distintas. · Sumar resultados de varias celdas o estudios.
- **Notas**: Nombre del campo tal como sale en el ejemplo de respuesta de la guía de Lift (https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies.md).

### `sales_test` · Ventas del grupo de prueba

> The value in US dollars (USD) of conversion events, such as purchases, from the test group in the test cell.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1092662031214127> (consultado 2026-12-04). Campo de Meta: `sales_test` · Marketing API · Ad Study (Conversion Lift) · objective.results · niveles: study, objective, cell.

- **Fórmula** (USD): `sales_test` — derivación: Sin fórmula: dato que Meta entrega directamente, parámetro o regla; no hay cálculo que reproducir.
- **Agregación**: aditiva. Conteo observado (Meta no lo marca como estimado). Es aditivo entre celdas (poblaciones disjuntas) solo para totales descriptivos; el lift se analiza por celda y no se suma entre objetivos de un mismo estudio (un evento puede contar en varios objetivos; inferencia).
- **Depende de**: desglose: cell_id (obligatorio para resultados por celda); age, gender, country (solo estudios previos al 13-jul-2021, country solo con cell_id) · privacidad: «the combination of breakdowns must have at least 100 conversions from test and control groups combined for results to display»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Asumir la moneda de la cuenta: el glosario dice USD. · Sumar resultados de varias celdas o estudios.
- **Notas**: Nombre del campo tal como sale en el ejemplo de respuesta de la guía de Lift (https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies.md).

### `sales_incremental` · Ventas incrementales (lift de ventas)

> The estimated amount of incremental sales, or the conversion value associated with conversion events that occurred as a result of your ads in this test.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1092662031214127> (consultado 2026-12-04). Campo de Meta: `sales_incremental` · Marketing API · Ad Study (Conversion Lift) · objective.results · niveles: study, objective, cell.

- **Fórmula** (USD (estimado)): `sales_incremental` — derivación: Campo que Meta devuelve ya calculado; la resta o el escalado entre otros campos no los escribe la página: no se usan como fórmula. (Revisión ciega 2026-12-04.)
- **Agregación**: estimada-modelada (estimada por Meta). Resultado de un experimento por celda; no se suma entre celdas, objetivos ni estudios (son poblaciones y estimaciones distintas). Meta: «This metric is estimated.» <https://www.facebook.com/business/help/1092662031214127>
- **Depende de**: desglose: cell_id (obligatorio para resultados por celda); age, gender, country (solo estudios previos al 13-jul-2021, country solo con cell_id) · privacidad: «the combination of breakdowns must have at least 100 conversions from test and control groups combined for results to display»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar resultados de varias celdas o estudios.
- **Notas**: Nombre del campo tal como sale en el ejemplo de respuesta de la guía de Lift (https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies.md).

### `sales_ROAS` · ROAS incremental

> The return or average sales value for each dollar spent on your ads in this test.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1092662031214127> (consultado 2026-12-04). Campo de Meta: `sales_ROAS` · Marketing API · Ad Study (Conversion Lift) · objective.results · niveles: study, objective, cell.

- **Fórmula** (USD de venta incremental por USD gastado): `sales_incremental ÷ spend` — citada: «This metric is calculated by dividing the estimated amount of incremental sales, or sales lift, by the amount spent on your ads in this test.» <https://www.facebook.com/business/help/1092662031214127>
- **Agregación**: estimada-modelada (estimada por Meta). Resultado de un experimento por celda; no se suma entre celdas, objetivos ni estudios (son poblaciones y estimaciones distintas). Meta: «This metric is estimated.» <https://www.facebook.com/business/help/1092662031214127>
- **Depende de**: desglose: cell_id (obligatorio para resultados por celda); age, gender, country (solo estudios previos al 13-jul-2021, country solo con cell_id) · privacidad: «the combination of breakdowns must have at least 100 conversions from test and control groups combined for results to display»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Compararlo con purchase_roas (atribuido): uno es causal, el otro de atribución. · Promediar sales_ROAS de celdas. · Sumar resultados de varias celdas o estudios.
- **Notas**: Nombre del campo tal como sale en el ejemplo de respuesta de la guía de Lift (https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies.md). Renombrado en v11.0: `IncrementalROAS` → `sales_ROAS`.

### `sales_incremental_share` · Proporción incremental de ventas

> To calculate the sales incrementality share, divide the value of the sales_incremental metric by the value of the sales_exposed metric.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1092662031214127> (consultado 2026-12-04). Campo de Meta: `sales_incremental_share` · Marketing API · Ad Study (Conversion Lift) · objective.results · niveles: study, objective, cell.

- **Fórmula** (proporción): `sales_incremental ÷ sales_exposed` — citada: «To calculate the sales incrementality share, divide the value of the sales_incremental metric by the value of the sales_exposed metric.» <https://www.facebook.com/business/help/1092662031214127>
- **Agregación**: estimada-modelada (estimada por Meta). Resultado de un experimento por celda; no se suma entre celdas, objetivos ni estudios (son poblaciones y estimaciones distintas). Meta: «This metric is estimated.» <https://www.facebook.com/business/help/1092662031214127>
- **Depende de**: desglose: cell_id (obligatorio para resultados por celda); age, gender, country (solo estudios previos al 13-jul-2021, country solo con cell_id) · privacidad: «the combination of breakdowns must have at least 100 conversions from test and control groups combined for results to display»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar resultados de varias celdas o estudios.
- **Notas**: Nombre del campo tal como sale en el ejemplo de respuesta de la guía de Lift (https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies.md).

### `sales_confidence` · Confianza de que las ventas incrementales sean mayores que cero

> The probability that ads in this test cell generate incremental sales greater than zero.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1092662031214127> (consultado 2026-12-04). Campo de Meta: `sales_confidence` · Marketing API · Ad Study (Conversion Lift) · objective.results · niveles: study, objective, cell.

- **Fórmula** (probabilidad 0–1): `sales_confidence` — derivación: Método no publicado. Hueco.
- **Agregación**: estimada-modelada (estimada por Meta). Resultado de un experimento por celda; no se suma entre celdas, objetivos ni estudios (son poblaciones y estimaciones distintas). Meta: «This metric is estimated.» <https://www.facebook.com/business/help/1092662031214127>
- **Depende de**: desglose: cell_id (obligatorio para resultados por celda); age, gender, country (solo estudios previos al 13-jul-2021, country solo con cell_id) · privacidad: «the combination of breakdowns must have at least 100 conversions from test and control groups combined for results to display»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar resultados de varias celdas o estudios.
- **Notas**: Nombre del campo tal como sale en el ejemplo de respuesta de la guía de Lift (https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies.md).

### `population_reached` · Cuentas del grupo de prueba alcanzadas

> The number of Meta accounts in the test group reached by one or more ads in the test cell.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1092662031214127> (consultado 2026-12-04). Campo de Meta: `population_reached` · Marketing API · Ad Study (Conversion Lift) · objective.results · niveles: study, objective, cell.

- **Fórmula** (cuentas Meta (estimado)): `population_reached` — derivación: Sin fórmula: dato que Meta entrega directamente, parámetro o regla; no hay cálculo que reproducir.
- **Agregación**: no-aditiva-deduplicada (estimada por Meta). Resultado de un experimento por celda; no se suma entre celdas, objetivos ni estudios (son poblaciones y estimaciones distintas). Meta: «This metric is estimated.» <https://www.facebook.com/business/help/1092662031214127>
- **Depende de**: desglose: cell_id (obligatorio para resultados por celda); age, gender, country (solo estudios previos al 13-jul-2021, country solo con cell_id) · privacidad: «the combination of breakdowns must have at least 100 conversions from test and control groups combined for results to display»
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar entre celdas o desgloses (personas únicas). · Sumar resultados de varias celdas o estudios.
- **Notas**: Nombre del campo tal como sale en el ejemplo de respuesta de la guía de Lift (https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies.md). population_test: «The number of Meta accounts in the test group in the test cell.»; population_control: «The number of Meta accounts in the control group in the test cell.»

### `lift_buyers_metricas` · Métricas de compradores (buyers) en Lift

> All "buyers" metrics will show up for studies started before the cut-off date 7/13/2021.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies.md> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Ad Study (Conversion Lift) · objective.results · niveles: study, objective, cell.

- **Regla**: Resultado de un experimento por celda; no se suma entre celdas, objetivos ni estudios (son poblaciones y estimaciones distintas).
- **Agregación**: no-aplica (estimada por Meta). Resultado de un experimento por celda; no se suma entre celdas, objetivos ni estudios (son poblaciones y estimaciones distintas).
- **Vigencia**: retirada (v27.0) desde 2021-07-13 — «Studies started after 7/13 will not have "buyers" metrics and breakdown by gender, age, and country.» <https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies.md>
- **Trampas**: Buscar buyers_CPiB o buyers_incremental en estudios posteriores al 13-jul-2021.
- **Notas**: El ejemplo de la guía aún los muestra (buyers_test − buyers_control_scaled = buyers_incremental, comprobado numéricamente). El glosario del Centro de ayuda ya no los define. Meta no nombra reemplazo en la cita: sin reemplazo nombrado (revisión ciega 2026-12-04).

### `lift_proporcion_control_celda` · Proporción de control dentro de una celda (estudios multicelda)

> `control_percentage` determines the holdout for each test group respective to the total population.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies.md> (consultado 2026-12-04). Campo de Meta: `control_percentage` · Marketing API · Ad Study (cells) · niveles: study, cell.

- **Regla**: Parámetro de diseño del estudio, no una métrica: proporción de control de una celda = control_percentage ÷ (treatment_percentage + control_percentage), inferida del ejemplo numérico de Meta (no de una frase de fórmula).
- **Agregación**: no-aplica. Proporción de configuración; se recalcula con los porcentajes de la celda, no se promedia.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Leer control_percentage como el % de control DENTRO de la celda: es sobre la población total.
- **Notas**: «Treatment plus control percentages must equal 100.» en estudios de una celda; en multicelda «The sum of treatment and control percentages across test groups normally should equal 100.»

### `regla_evaluacion_split_test` · Regla: cómo comparar celdas de una prueba A/B

> Avoid evaluating tests with uneven test group sizes, or significantly different audience sizes.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/split-testing.md> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Ad Study (SPLIT_TEST) · niveles: study, cell.

- **Regla**: Se comparan métricas de eficiencia (CPA, costo por resultado) recalculadas por celda con sus sumas; los volúmenes solo tras escalar por tamaño.
- **Agregación**: no-aplica. Se comparan métricas de eficiencia (CPA, costo por resultado) recalculadas por celda con sus sumas; los volúmenes solo tras escalar por tamaño. Meta: «When you test for volume metrics, such as number of conversions, you should scale results and audience sizes so both test sizes are comparable.» <https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/split-testing.md>
- **Vigencia**: vigente (v27.0)
- **Trampas**: Comparar conversiones absolutas entre celdas de distinto tamaño o presupuesto. · Cambiar más de una variable por prueba: «Select only one variable per test.» · Usar ventanas de atribución distintas por celda: Meta pide acordar el modelo de atribución antes de empezar.
- **Notas**: «For example, to test the conversions objective, the ad set that achieves the **lowest cost-per-action (CPA) performs the best**.» Límites: 100 estudios concurrentes, 150 celdas, 100 entidades por celda.

### `prueba_ab_reparto` · Regla: en una prueba A/B cada persona ve una sola versión

> Each version is shown to a segment of your audience, ensuring nobody sees both, then the test determines which version performs best.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1738164643098669> (consultado 2026-12-05). Campo de Meta: ninguno · Marketing API · Ad Study (SPLIT_TEST) · niveles: study, cell.

- **Regla**: Meta divide el público en segmentos que no se traslapan y muestra cada versión a uno: la diferencia entre celdas es causal dentro de la prueba.
- **Agregación**: no-aplica. Meta divide el público en segmentos que no se traslapan y muestra cada versión a uno: la diferencia entre celdas es causal dentro de la prueba.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Leer como causal una comparación entre anuncios fuera de una prueba A/B: ahí Meta reparte cada anuncio a quien predice que responderá.
- **Notas**: Entró el 2026-12-05 desde las citas de los análisis de anuncios de growth-nova (PRP-024), que antes vivían como copia en su código.

### `prueba_ab_sin_traslape` · Regla: la API divide el público sin traslape entre celdas

> The API automates audience division, ensures no overlap between groups and helps you to test different variables.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/split-testing.md> (consultado 2026-12-05). Campo de Meta: ninguno · Marketing API · Ad Study (SPLIT_TEST) · niveles: study, cell.

- **Regla**: Las celdas de un estudio SPLIT_TEST no comparten personas: la API divide el público.
- **Agregación**: no-aplica. Las celdas de un estudio SPLIT_TEST no comparten personas: la API divide el público.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Armar la prueba a mano con conjuntos que comparten público: eso es una prueba informal.
- **Notas**: Entró el 2026-12-05 desde las citas de los análisis de anuncios de growth-nova (PRP-024), que antes vivían como copia en su código.

### `prueba_ab_una_variable` · Regla: una sola variable por prueba A/B

> Select only one variable per test.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/split-testing.md> (consultado 2026-12-05). Campo de Meta: ninguno · Marketing API · Ad Study (SPLIT_TEST) · niveles: study, cell.

- **Regla**: Entre celdas cambia una sola variable (creatividad, público, ubicación…); con dos, la diferencia no se atribuye a ninguna.
- **Agregación**: no-aplica. Entre celdas cambia una sola variable (creatividad, público, ubicación…); con dos, la diferencia no se atribuye a ninguna.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Cambiar el texto y la imagen a la vez y atribuir el resultado a uno de los dos.
- **Notas**: Entró el 2026-12-05 desde las citas de los análisis de anuncios de growth-nova (PRP-024), que antes vivían como copia en su código.

### `prueba_ab_ganador` · Regla: el ganador de una prueba A/B es el de menor costo por resultado

> The winning campaign is determined by comparing the cost per result of each campaign

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/166313650471318> (consultado 2026-12-05). Campo de Meta: ninguno · Marketing API · Ad Study (SPLIT_TEST) · niveles: study, cell.

- **Regla**: Se gana por costo por resultado, no por volumen de resultados.
- **Agregación**: no-aplica. Se gana por costo por resultado, no por volumen de resultados.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Declarar ganadora a la celda con más conversiones cuando cada una cuesta más.
- **Notas**: Entró el 2026-12-05 desde las citas de los análisis de anuncios de growth-nova (PRP-024), que antes vivían como copia en su código.

### `prueba_ab_simulacion` · Regla: la confianza de una prueba A/B sale de simular resultados

> Based on the activity observed during the test, Meta simulates possible outcomes tens of thousands of times to determine how often winning outcomes would have won.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/166313650471318> (consultado 2026-12-05). Campo de Meta: ninguno · Marketing API · Ad Study (SPLIT_TEST) · niveles: study, cell.

- **Regla**: La confianza es la proporción de simulaciones en que gana la celda: una probabilidad de ser la mejor, no un valor p.
- **Agregación**: no-aplica. La confianza es la proporción de simulaciones en que gana la celda: una probabilidad de ser la mejor, no un valor p.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Leer la confianza como un valor p o como el tamaño de la diferencia.
- **Notas**: Entró el 2026-12-05 desde las citas de los análisis de anuncios de growth-nova (PRP-024), que antes vivían como copia en su código.

### `prueba_ab_umbral_confianza` · Regla: Meta declara ganador desde 65 % de confianza

> For A/B tests, a 65 percent or higher confidence percentage represents a winning result.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/239549606692303> (consultado 2026-12-05). Campo de Meta: ninguno · Marketing API · Ad Study (SPLIT_TEST) · niveles: study, cell.

- **Regla**: Una celda gana si su confianza es de 65 % o más.
- **Agregación**: no-aplica. Una celda gana si su confianza es de 65 % o más.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Parar la prueba en cuanto una celda cruza 65 %: mirando muchas veces, alguna lo cruza por azar.
- **Notas**: Entró el 2026-12-05 desde las citas de los análisis de anuncios de growth-nova (PRP-024), que antes vivían como copia en su código.

### `prueba_ab_duracion_minima` · Regla: una prueba A/B dura al menos 7 días

> For the most reliable results, run tests for at least 7 days.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/290009911394576> (consultado 2026-12-05). Campo de Meta: ninguno · Marketing API · Ad Study (SPLIT_TEST) · niveles: study, cell.

- **Regla**: Con menos de 7 días el resultado es menos fiable, y se avisa.
- **Agregación**: no-aplica. Con menos de 7 días el resultado es menos fiable, y se avisa.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Leer como definitiva una prueba de pocos días: cada día de la semana pesa distinto.
- **Notas**: Entró el 2026-12-05 desde las citas de los análisis de anuncios de growth-nova (PRP-024), que antes vivían como copia en su código.

### `prueba_ab_informal` · Regla: una prueba informal no es una prueba A/B

> Informal testing can lead to inefficient ad delivery and unreliable test results.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1738164643098669> (consultado 2026-12-05). Campo de Meta: ninguno · Marketing API · Ad Study (SPLIT_TEST) · niveles: study, cell.

- **Regla**: Comparar campañas o anuncios sin el estudio de Meta (públicos traslapados, presupuestos distintos) no da un resultado fiable.
- **Agregación**: no-aplica. Comparar campañas o anuncios sin el estudio de Meta (públicos traslapados, presupuestos distintos) no da un resultado fiable.
- **Vigencia**: vigente (v27.0)
- **Trampas**: Comparar dos campañas que corren a la vez con públicos que se traslapan.
- **Notas**: Entró el 2026-12-05 desde las citas de los análisis de anuncios de growth-nova (PRP-024), que antes vivían como copia en su código.

### `regla_atribucion_por_conjunto` · Regla: cada conjunto tiene su configuración de atribución

> Each ad set has its own attribution setting value. The attribution setting for campaign or account is calculated based on existing ad sets.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-05). Campo de Meta: ninguno · Marketing API · Insights (regla) · niveles: account, campaign, adset, ad.

- **Regla**: La configuración de atribución es del conjunto; la de la campaña o la cuenta se calcula con la de sus conjuntos. Se pide por conjunto (attribution_setting) para no sumar configuraciones distintas.
- **Agregación**: no-aplica. La configuración de atribución es del conjunto; la de la campaña o la cuenta se calcula con la de sus conjuntos. Se pide por conjunto (attribution_setting) para no sumar configuraciones distintas.
- **Depende de**: ventana de atribución
- **Vigencia**: vigente (v27.0)
- **Trampas**: Leer la atribución de una campaña como una sola cuando sus conjuntos usan ventanas distintas.
- **Notas**: Entró el 2026-12-05 desde las citas de los análisis de anuncios de growth-nova (PRP-024), que antes vivían como copia en su código.

### `regla_conversiones_personalizadas_salud` · Regla: Meta bloquea las conversiones personalizadas que sugieren una condición de salud

> Beginning September 2, 2025, we will start to roll out more proactive restrictions on custom conversions … any custom conversion suggesting specific health conditions (e.g., "arthritis", "diabetes") … will be flagged and prevented from being used to run ad campaigns.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/custom-conversion/> (consultado 2026-12-06). Campo de Meta: ninguno · Marketing API · Custom Conversions (regla) · niveles: account.

- **Regla**: Desde el 2025-09-02, una conversión personalizada que sugiere una condición de salud se marca y no se puede usar para correr campañas. Una clínica mide con eventos estándar (lead, mensaje) y no nombra una conversión personalizada por un padecimiento o un tratamiento.
- **Agregación**: no-aplica. Es una regla de uso de las conversiones personalizadas, no una cifra que se agregue.
- **Vigencia**: vigente (v27.0) desde 2025-09-02
- **Trampas**: Nombrar una conversión personalizada por un tratamiento o un padecimiento: Meta la marca y la campaña que la usa ya no se puede crear. · Leer esta regla como si limitara los eventos estándar (lead, schedule): la página no lo dice. · Suponer que vale o no vale en México: la página no dice dónde aplica.
- **Notas**: Entró el 2026-12-06 desde el PRP-025 (cerebro para clínicas dentales). La página dice lo mismo de los públicos personalizados y similares (guía de Customer File Custom Audiences). Ninguna de las páginas revisadas dice si las restricciones aplican en México ni limita los eventos estándar de los anunciantes de salud: eso queda desconocido.

### `confidence_by_ad_object_id` · Confianza por anuncio en pruebas creativas

> `confidence_by_ad_object_id`: Confidence values keyed by ad ID.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/split-testing.md> (consultado 2026-12-04). Campo de Meta: `results.confidence_by_ad_object_id` · Marketing API · Ad Study (SPLIT_TEST_V2, Creative Test) · niveles: study, ad.

- **Fórmula** (valor de confianza por ad_id (escala no documentada)): `confidence_by_ad_object_id` — derivación: Meta no explica cómo calcula la confianza. Hueco.
- **Agregación**: estimada-modelada. Inferencia: una confianza estadística de una prueba A/B («`confidence_by_ad_object_id`: Confidence values keyed by ad ID.») es el resultado del modelo de la prueba por anuncio; no se suma ni se recombina. Meta no escribe la regla. (Revisión ciega 2026-12-04.)
- **Vigencia**: vigente (v27.0)
- **Trampas**: Usar winner_ad_object_id o winner_confidence en pruebas creativas: «`winner_confidence`: Always `null` for Creative Tests.»
- **Notas**: Resultado autoritativo: «`high_performer_ids`: Ad IDs identified as high performers. This is the authoritative outcome for Creative Tests.» Celdas 2–7 en la guía; la referencia de Ad Study (https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-study.md) dice «2-5 cell creative test» (discrepancia).

### `breakdown_mmm` · Exportación para Marketing Mix Modeling

> Marketing mix modeling data is available only on the ad set level (equivalent to the `level=adset` parameter). Currently, the supported metrics for marketing mix modeling data are `impressions` and `spend`.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/marketing-mix-modeling.md> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights (export MMM) · niveles: adset.

- **Regla**: impressions y spend son aditivos entre filas del CSV (no son métricas de personas). spend es estimado según Meta.
- **Agregación**: no-aplica (estimada por Meta). impressions y spend son aditivos entre filas del CSV (no son métricas de personas). spend es estimado según Meta. Meta: «The `spend` metric is estimated.» <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/marketing-mix-modeling.md>
- **Depende de**: desglose: Columnas: account_id, campaign_id, adset_id, date_start, date_stop, impressions, spend, country, region, dma, device_platform, platform_position, publisher_platform, creative_media_type
- **Vigencia**: vigente (v27.0)
- **Trampas**: Combinar breakdowns=mmm con otros breakdowns o action_breakdowns: «It is not supported in combination with other `breakdowns` or `action_breakdowns`.» · Esperar conversiones en el export MMM: solo impresiones y gasto. · Pedirlo sin export_format=csv: devuelve error; y desde el 12-ene-2026 solo en trabajos asíncronos. · Sumar por cuenta comercial directamente: hay que iterar cuentas (owned/client_ad_accounts).
- **Notas**: OCC 2025 (https://developers.facebook.com/documentation/ads-commerce/marketing-api/out-of-cycle-changes/occ-2025.md): «MMM breakdowns (i.e., `breakdowns=mmm`) will be limited to asynchronous jobs.» time_increment solo 1 (diario) o all_time. Filtros permitidos limitados (campaign.id, adset.id, country, region, dma, device_platform, publisher_platform, platform_position…).

### `total_postbacks` · Postbacks de SKAdNetwork

> Contains fields associated with SKAN postbacks.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ad-report-run/insights/> (consultado 2026-12-04). Campo de Meta: `total_postbacks` · Marketing API · Insights (SKAdNetwork) · niveles: account, campaign, adset, ad.

- **Fórmula** (postbacks): `total_postbacks` — derivación: Sin fórmula: dato que Meta entrega directamente, parámetro o regla; no hay cálculo que reproducir.
- **Agregación**: aditiva. Conteo de postbacks de Apple: aditivo dentro de la misma versión SKAN; no se suma con métricas de Meta. Fuente de agregacion_cita: https://www.facebook.com/business/help/181058782494426 Meta: «Please use caution when comparing metrics reported to Facebook by a third-party API with other metrics that Facebook measures and reports on directly.» <https://www.facebook.com/business/help/181058782494426>
- **Depende de**: desglose: app_id, skan_conversion_id («only supported by the `total_postbacks` field», https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md) · privacidad: umbrales de privacidad de Apple
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar con installs de AEM (atribución de Meta) para la misma campaña.
- **Notas**: Definición tomada de la referencia /docs de Ad Report Run Insights (HTML), la única página leída que lista los campos total_postbacks*. La cita de agregación es del Centro de ayuda 181058782494426.

### `total_postbacks_detailed` · Postbacks de SKAdNetwork detallados (SKAN 3)

> Contains fields associated with SKAN postbacks.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ad-report-run/insights/> (consultado 2026-12-04). Campo de Meta: `total_postbacks_detailed` · Marketing API · Insights (SKAdNetwork) · niveles: account, campaign, adset, ad.

- **Fórmula** (postbacks (list<AdsActionStats>)): `total_postbacks_detailed` — derivación: Sin fórmula: dato que Meta entrega directamente, parámetro o regla; no hay cálculo que reproducir.
- **Agregación**: aditiva. Aditivo, pero ya contiene conversiones SKAN 4.0 reenviadas como 3.0: no sumarlo con total_postbacks_detailed_v4. Meta: «Ensure these conversions are accounted for if SKAN 4.0 conversions are also being ingested from total_postback_detailed_v4 as well» <https://developers.facebook.com/docs/marketing-api/reference/ad-report-run/insights/>
- **Depende de**: desglose: is_conversion_id_modeled, skan_campaign_id · privacidad: conversion_bits pueden ser modelados
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar total_postbacks_detailed + total_postbacks_detailed_v4 (doble conteo de SKAN 4).

### `total_postbacks_detailed_v4` · Postbacks de SKAdNetwork 4.0

> Contains fields associated with SKAN 4.0 postbacks.

Fuente: Meta for Developers, <https://developers.facebook.com/docs/marketing-api/reference/ad-report-run/insights/> (consultado 2026-12-04). Campo de Meta: `total_postbacks_detailed_v4` · Marketing API · Insights (SKAdNetwork) · niveles: account, campaign, adset, ad.

- **Fórmula** (postbacks (list<AdsActionStats>)): `total_postbacks_detailed_v4` — derivación: Sin fórmula: dato que Meta entrega directamente, parámetro o regla; no hay cálculo que reproducir.
- **Agregación**: aditiva. Aditivo dentro de v4 y del mismo postback_sequence_index; ver trampa de doble conteo con total_postbacks_detailed. Meta: «Note: SKAN 4.0 conversions are currently being sent as SKAN 3.0 conversions via total_postback_detailed .» <https://developers.facebook.com/docs/marketing-api/reference/ad-report-run/insights/>
- **Depende de**: desglose: coarse_conversion_value, fidelity_type, hsid, postback_sequence_index, redownload (solo soportados por este campo) · privacidad: coarse_conversion_value cuando no se alcanza el umbral de privacidad
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar los tres postbacks (postback_sequence_index 0,1,2) como si fueran instalaciones distintas (inferencia: son postbacks sucesivos de la misma conversión de instalación). · Doble conteo con total_postbacks_detailed.

### `is_conversion_id_modeled` · Indicador de conversion_bits modelados

> A boolean flag that indicates whether the `conversion_bits` are modeled.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md> (consultado 2026-12-04). Campo de Meta: `is_conversion_id_modeled` · Marketing API · Insights (desglose SKAN) · niveles: account, campaign, adset, ad.

- **Regla**: Las filas con 1 son modeladas por Meta; se pueden sumar con las de 0 para el total, pero hay que reportar qué parte es modelada.
- **Agregación**: no-aplica (estimada por Meta). Las filas con 1 son modeladas por Meta; se pueden sumar con las de 0 para el total, pero hay que reportar qué parte es modelada. Meta: «A `0` indicates `conversion_bits` aren't modeled, and a `1` indicates that `conversion_bits` are modeled.» <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md>
- **Depende de**: desglose: solo con total_postbacks_detailed · privacidad: el modelado suple datos ausentes por privacidad
- **Vigencia**: vigente (v27.0)
- **Trampas**: Presentar el total sin separar la parte modelada (is_conversion_id_modeled=1).

### `coarse_conversion_value` · Valor de conversión grueso (SKAN 4)

> Allows advertisers and ad networks to receive directional post-install quality insights when the volume of campaign conversions isn't high enough to meet the privacy threshold needed to unlock the standard conversion value.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `coarse_conversion_value` · Marketing API · Insights (desglose SKAN 4) · niveles: account, campaign, adset, ad.

- **Regla**: Desglose de postbacks: los conteos por low/medium/high suman al total de postbacks con valor grueso; no es convertible a valor monetario.
- **Agregación**: no-aplica. Desglose de postbacks: los conteos por low/medium/high suman al total de postbacks con valor grueso; no es convertible a valor monetario.
- **Depende de**: desglose: solo con total_postbacks_detailed_v4 · privacidad: aparece cuando no se alcanza el umbral de privacidad de Apple
- **Vigencia**: vigente (v27.0)
- **Trampas**: Convertir low/medium/high en ingresos. · Comparar campañas con distinto volumen: una puede tener valor fino y otra solo grueso por el umbral.

### `postback_sequence_index` · Número de postback SKAN 4

> Sequence of postbacks received from SkAdNetwork API version 4.0. Possible values of this breakdown are `0` (first postback), `1` (second postback) and `2` (third postback).

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `postback_sequence_index` · Marketing API · Insights (desglose SKAN 4) · niveles: account, campaign, adset, ad.

- **Regla**: Se suma dentro de un mismo índice de postback; no entre índices para contar instalaciones (inferencia).
- **Agregación**: no-aplica. Se suma dentro de un mismo índice de postback; no entre índices para contar instalaciones (inferencia).
- **Depende de**: desglose: solo con total_postbacks_detailed_v4; ventanas skan_*_second_postback / skan_*_third_postback
- **Vigencia**: vigente (v27.0)
- **Trampas**: Sumar los tres índices como instalaciones.

### `fidelity_type` · Tipo de fidelidad SKAN (StoreKit/clic vs vista)

> Use a fidelity-type value of `1` for StoreKit-rendered ads and attributable web ads, and `0` for view-through ads.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md> (consultado 2026-12-04). Campo de Meta: `fidelity_type` · Marketing API · Insights (desglose SKAN 4) · niveles: account, campaign, adset, ad.

- **Regla**: Separa postbacks atribuidos por vista (0) y por StoreKit/web (1); se suman ambos para el total SKAN.
- **Agregación**: no-aplica. Separa postbacks atribuidos por vista (0) y por StoreKit/web (1); se suman ambos para el total SKAN.
- **Depende de**: desglose: solo con total_postbacks_detailed_v4
- **Vigencia**: vigente (v27.0)
- **Trampas**: Comparar fidelity_type=0 (vista SKAN) con 1d_view de Meta.

### `modelado_estadistico_conversiones` · Regla: conversiones con modelado estadístico

> To provide a more complete view of your performance, we may use statistical modeling where conversion data may be missing or partial, likely due to industry or regulatory changes.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1329822420714248> (consultado 2026-12-04). Campo de Meta: ninguno · Ads Manager / Insights (regla) · niveles: account, campaign, adset, ad.

- **Regla**: Parte de las conversiones reportadas puede ser modelada; los totales siguen sumándose pero son estimaciones.
- **Agregación**: no-aplica (estimada por Meta). Parte de las conversiones reportadas puede ser modelada; los totales siguen sumándose pero son estimaciones. Meta: «In cases where statistical modeling is not used, results may not include all conversions.» <https://www.facebook.com/business/help/1329822420714248>
- **Depende de**: privacidad: modelado por datos parciales o ausentes (cambios de industria o regulatorios)
- **Vigencia**: vigente (v27.0)
- **Trampas**: Tratar el total de conversiones como conteo exacto auditable contra un CRM. · Comparar periodos con y sin modelado.
- **Notas**: El Centro de ayuda sobre métricas estimadas aclara: «Modeled metrics don't include attributed conversions (such as online purchases attributed to an ad), where we can count and measure events. In cases where we can't measure conversions directly due to partial or missing data, we may also use statistical modeling to account for some conversions.» (https://www.facebook.com/business/help/181058782494426). La API no expone una bandera de 'modelado' para conversiones web; solo is_conversion_id_modeled para SKAN.

### `aem_atribucion_ios` · Regla: atribución AEM para iOS 14.5+

> Meta currently supports 1-day click, 7-day click and 28-day click for install events, and 1-day click or 7-day click for app event optimization and value optimization campaigns.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/3499572073626051> (consultado 2026-12-04). Campo de Meta: ninguno · Aggregated Event Measurement (regla) · niveles: account, campaign, adset, ad.

- **Regla**: Con privacidad diferencial y modelado, las cifras AEM son estimaciones agregadas; se suman dentro de la misma ventana pero no son conteos exactos.
- **Agregación**: no-aplica (estimada por Meta). Con privacidad diferencial y modelado, las cifras AEM son estimaciones agregadas; se suman dentro de la misma ventana pero no son conteos exactos. Meta: «This processing still includes privacy protective measures like removing identifiers, adding differential privacy, and aggregating the data across users before delivering or measuring ads.» <https://www.facebook.com/business/help/3499572073626051>
- **Depende de**: ventana de atribución · desglose: solo 8 desgloses: age, gender, age and gender, country, impression device, platform, platform and device, placement · privacidad: privacidad diferencial + agregación entre usuarios
- **Vigencia**: vigente (v27.0)
- **Trampas**: Pedir 1d_view para eventos post-instalación de AEM. · Sumar AEM con SKAN para la misma campaña.
- **Notas**: «Statistical modeling: To provide a more complete view of results, statistical modeling may be used where event reporting may not be complete due to partial or missing data.»

### `regla_aem_vs_skan` · Regla: AEM y SKAdNetwork no se suman ni se igualan

> You will likely see reporting differences between the two methods when viewing them in the Meta Ads Manager reporting table using the compare attribution settings tool.

Fuente: Centro de ayuda para empresas de Meta, <https://www.facebook.com/business/help/1356268495231843> (consultado 2026-12-04). Campo de Meta: ninguno · Aggregated Event Measurement vs SKAdNetwork (regla) · niveles: account, campaign, adset, ad.

- **Regla**: Cada método es aditivo por sí solo; entre métodos ni se suman ni se restan.
- **Agregación**: no-aplica. Cada método es aditivo por sí solo; entre métodos ni se suman ni se restan. Meta: «Reporting delays: Meta’s attribution method provides near real-time reporting, while SKAdNetwork reporting has delays of at least 24 hours.» <https://www.facebook.com/business/help/1356268495231843>
- **Depende de**: ventana de atribución
- **Vigencia**: vigente (v27.0)
- **Trampas**: Comparar justo tras lanzar o pausar la campaña: «Allow a few days for the data to become stable before making comparisons.» · Ventanas distintas: SKAN atribuye instalaciones hasta 30 días tras el clic; AEM 1/7/28 días clic.
- **Notas**: «SKAdNetwork attribution occurs when someone clicks an ad that sends them to an app product page and installs the app within 30 days.»

### `breakdowns_estimados` · Regla: los valores por desglose son estimados

> Insights breakdown values are estimated.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights (regla) · niveles: account, campaign, adset, ad.

- **Regla**: La suma de los desgloses puede no coincidir con el total sin desglose; el total se pide aparte, no se reconstruye sumando desgloses de métricas estimadas.
- **Agregación**: no-aplica (estimada por Meta). La suma de los desgloses puede no coincidir con el total sin desglose; el total se pide aparte, no se reconstruye sumando desgloses de métricas estimadas. Meta: «Insights breakdown values are estimated.» <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md>
- **Depende de**: desglose: cualquier breakdowns=
- **Vigencia**: vigente (v27.0)
- **Trampas**: Exigir que Σ desgloses = total y 'corregir' la diferencia. · El desglose dma usa muestreo para métricas únicas («could be scaled up to a power of 2»).
- **Notas**: Definición general de estimadas (https://www.facebook.com/business/help/181058782494426): «Estimated metrics are derived through statistical sampling or modeling, not a straight count.»

### `restriccion_breakdowns_off_meta` · Regla: desgloses no disponibles para acciones fuera de Meta

> The Insights API will not return unsupported off-Meta metrics (for example, an actions metric with Type 1 breakdowns).

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights (regla de privacidad) · niveles: account, campaign, adset, ad.

- **Regla**: Con desgloses Tipo 2 la cifra web llega sin valor de desglose: no se puede repartir ni sumar por esa dimensión.
- **Agregación**: no-aplica. Con desgloses Tipo 2 la cifra web llega sin valor de desglose: no se puede repartir ni sumar por esa dimensión. Meta: «Off-Meta web metrics will continue to be returned from the API, however will not contain the breakdown value.» <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md>
- **Depende de**: desglose: Tipo 1: region, dma, hourly_stats_aggregated_by_audience_time_zone, hourly_stats_aggregated_by_advertiser_time_zone. Tipo 2: action_device, action_destination, action_target_id, product_id, action_carousel_card_id/name, action_canvas_component_name · privacidad: restricción de privacidad sobre acciones off-Meta desde el 27-abr-2021
- **Vigencia**: vigente (v27.0)
- **Trampas**: Interpretar la ausencia de compras por región como cero compras. · Mezclar datos anteriores al 27-abr-2021 (con desglose) y posteriores (sin él).
- **Notas**: «The changes will also not impact historical data prior to April 27, 2021; breakdowns for historical data will continue to be available.» Las métricas móviles con desgloses Tipo 2 ya no se devuelven.

## Negocio (14)

| id | Nombre | Fórmula | Unidad | Clase | Agregación | Vigencia |
|---|---|---|---|---|---|---|
| `contribution_margin` | Margen de contribución total (en dinero) | `ingresos - costos_variables` | moneda del negocio | negocio | aditiva | vigente |
| `contribution_margin_ratio` | Razón de margen de contribución (% del precio) | `(ingresos - costos_variables) ÷ ingresos` | proporción (0–1) o %, sobre el precio de venta | negocio | razon-de-sumas | vigente |
| `percentage_margin` | Margen porcentual sobre el precio (y su diferencia con el markup) | `(precio_unitario - costo_unitario) ÷ precio_unitario` | proporción (0–1); ×100 para porcentaje | negocio | razon-de-sumas | vigente |
| `break_even_roas` | ROAS de equilibrio (break-even ROAS) | `ingresos ÷ (ingresos - costos_variables)` | veces (ingreso por unidad de gasto de anuncios) | derivada | razon-de-sumas | vigente |
| `customer_acquisition_cost` | Costo de adquisición de cliente (CAC, completo) | `costo_ventas_y_marketing ÷ clientes_nuevos` | moneda por cliente nuevo | negocio | razon-de-sumas | vigente |
| `paid_cac` | CAC de anuncios (gasto en anuncios ÷ clientes nuevos) | `spend ÷ clientes_nuevos` | moneda de la cuenta por cliente nuevo | derivada | razon-de-sumas | vigente |
| `average_order_value` | Ticket promedio (AOV, valor promedio del pedido) | `ingresos ÷ pedidos` | moneda por pedido | negocio | razon-de-sumas | vigente |
| `cac_payback_period` | Periodo de recuperación del CAC (payback) | `cac ÷ margen_mensual_por_cliente` | meses | derivada | razon-de-sumas | vigente |
| `customer_lifetime_value` | Valor de vida del cliente (CLV / LTV, modelo simple de MASB) | `margen_por_periodo × (tasa_retencion ÷ (1 + tasa_descuento - tasa_retencion))` | moneda por cliente (valor presente) | negocio | estimada-modelada (estimada) | vigente |
| `marketing_efficiency_ratio` | MER (razón de eficiencia de marketing, «ROAS combinado») | `ingresos_totales ÷ gasto_total_marketing` | veces (ingreso por unidad de gasto de marketing) | no-verificada | razon-de-sumas | vigente |
| `conversation_to_sale_rate` | Tasa de conversión de conversaciones a ventas | `ventas ÷ conversaciones` | proporción (0–1) o % | derivada | razon-de-sumas | vigente |
| `cost_per_sale` | Costo por venta (costo por pedido) | `spend ÷ ventas` | moneda de la cuenta por venta | negocio | razon-de-sumas | vigente |
| `marketing_roi` | ROI de marketing (MROI / ROMI) | `(ingresos_incrementales × margen_contribucion - gasto_marketing) ÷ gasto_marketing` | proporción (0–1); ×100 para porcentaje, como lo escribe MASB | negocio | razon-de-sumas | vigente |
| `roas_ventas_atribuibles` | ROAS según MASB (ventas atribuibles ÷ costo de anuncios) | `ventas_atribuibles ÷ spend` | veces (MASB lo rotula «%» pero la fórmula no multiplica por 100) | negocio | razon-de-sumas | vigente |

### `contribution_margin` · Margen de contribución total (en dinero)

> This “big picture” is gained by calculating total contribution margin—the total amount by which total sales exceed total variable costs.

Fuente: fuente, <https://openstax.org/books/principles-managerial-accounting/pages/3-1-explain-contribution-margin-and-calculate-contribution-margin-per-unit-contribution-margin-ratio-and-total-contribution-margin> (consultado 2026-12-04). Campo de Meta: ninguno · negocio (contabilidad / ERP del negocio; no viene de Meta) · niveles: negocio, linea_de_producto, pedido.

- **Fórmula** (moneda del negocio): `ingresos - costos_variables` — citada: «total contribution margin—the total amount by which total sales exceed total variable costs» <https://openstax.org/books/principles-managerial-accounting/pages/3-1-explain-contribution-margin-and-calculate-contribution-margin-per-unit-contribution-margin-ratio-and-total-contribution-margin>
- **Agregación**: aditiva. Inferencia: es una diferencia de dos montos aditivos (ventas y costos variables), así que se suma entre días, productos y canales si la moneda es la misma.
- **Depende de**: desglose: por producto o pedido; exige los costos variables del negocio (costo del producto, envío, comisiones de pasarela, devoluciones)
- **Vigencia**: vigente
- **Trampas**: meter costos fijos (sueldos, renta, software) en los variables: la fuente separa ambos · restar el gasto de anuncios dentro de los costos variables y después usar este margen para el ROAS de equilibrio: el gasto se descuenta dos veces · confundir con margen bruto (precio menos costo de la mercancía): omite envío, comisiones y devoluciones y sobrestima el margen · sumar montos en monedas distintas
- **Notas**: Base de break_even_roas, marketing_roi, customer_lifetime_value y cac_payback_period. MASB no tiene entrada «contribution margin» (buscado en el sitemap y con la búsqueda del sitio el 2026-12-04); se usa el libro abierto de contabilidad administrativa de OpenStax (Rice University).

### `contribution_margin_ratio` · Razón de margen de contribución (% del precio)

> The contribution margin ratio is the percentage of a unit’s selling price that exceeds total unit variable costs.

Fuente: fuente, <https://openstax.org/books/principles-managerial-accounting/pages/3-1-explain-contribution-margin-and-calculate-contribution-margin-per-unit-contribution-margin-ratio-and-total-contribution-margin> (consultado 2026-12-04). Campo de Meta: ninguno · negocio (contabilidad / ERP del negocio; no viene de Meta) · niveles: negocio, linea_de_producto, pedido.

- **Fórmula** (proporción (0–1) o %, sobre el precio de venta): `(ingresos - costos_variables) ÷ ingresos` — citada: «contribution margin is expressed as a percentage of sales price» <https://openstax.org/books/principles-managerial-accounting/pages/3-1-explain-contribution-margin-and-calculate-contribution-margin-per-unit-contribution-margin-ratio-and-total-contribution-margin>
- **Agregación**: razon-de-sumas. Inferencia: es una razón; al juntar productos o días se recalcula como suma(margen de contribución) ÷ suma(ingresos), que pondera por ventas. Promediar las razones de cada producto da otro número.
- **Depende de**: desglose: por producto; la mezcla de ventas cambia la razón agregada
- **Vigencia**: vigente
- **Trampas**: promediar las razones de cada producto o día sin ponderar por ventas · expresarla sobre el costo (markup) en vez de sobre el precio: ver percentage_margin · usarla para el ROAS de equilibrio de una campaña cuya mezcla de productos difiere de la del negocio
- **Notas**: Es la entrada `contribution_margin_ratio` de break_even_roas.

### `percentage_margin` · Margen porcentual sobre el precio (y su diferencia con el markup)

> Margin (on sales) is the difference between selling price and cost. This difference is typically expressed either as a percentage of selling price or on a per-unit basis.

Fuente: fuente, <https://marketing-dictionary.org/m/margin/> (consultado 2026-12-04). Campo de Meta: ninguno · negocio (precios y costos del negocio) · niveles: negocio, producto.

- **Fórmula** (proporción (0–1); ×100 para porcentaje): `(precio_unitario - costo_unitario) ÷ precio_unitario` — citada: «Percentage margin (%) = 100 x Unit margin ($) ÷ Selling price per unit ($)» <https://marketing-dictionary.org/m/margin/>
- **Agregación**: razon-de-sumas. Inferencia: al juntar productos se recalcula como suma(precio − costo) ÷ suma(precio) sobre las unidades vendidas.
- **Depende de**: desglose: por producto
- **Vigencia**: vigente
- **Trampas**: Although some use the terms “margin” and “markup” interchangeably, this is not appropriate. (MASB, Markup) · markup del 50 % sobre costo no es margen del 50 %: a 50% markup on a variable cost of $10 would be $5, yielding a retail price of $15. By contrast, the margin on this item would be $5/$15, or 33.3% (MASB, Markup); con ese producto el ROAS de equilibrio es 3.0, no 2.0 · «cost» queda abierto en la definición de MASB: si es solo el costo de la mercancía da margen bruto, no de contribución
- **Notas**: Ficha de apoyo para la trampa del ROAS de equilibrio (margen sobre precio contra markup sobre costo). Markup: https://marketing-dictionary.org/m/markup/

### `break_even_roas` · ROAS de equilibrio (break-even ROAS)

> Marketing Return on Investment (MROI) or Return on Marketing Investment (ROMI) is the contribution to profit attributable to marketing (net of marketing spending), divided by the marketing invested.

Fuente: fuente, <https://marketing-dictionary.org/m/marketing-return-on-investment/> (consultado 2026-12-04). Campo de Meta: ninguno · negocio; se compara contra el ROAS de Meta o el del negocio · niveles: negocio, campaign, adset, ad.

- **Fórmula** (veces (ingreso por unidad de gasto de anuncios)): `ingresos ÷ (ingresos - costos_variables)` — derivación: ROAS de equilibrio = 1 ÷ razón de margen de contribución = ingresos ÷ (ingresos − costos variables). Sale de igualar a cero el MROI de MASB (ingresos incrementales × margen − gasto = 0 ⇒ ingresos ÷ gasto = 1 ÷ margen). La página citada define el MROI, no el punto de equilibrio. (Revisión ciega 2026-12-04.)
- **Agregación**: razon-de-sumas. Inferencia: equivale a suma(ingresos) ÷ suma(margen de contribución) del alcance que se evalúa (producto, campaña, negocio); se recalcula con esas sumas y nunca se promedia entre productos.
- **Depende de**: ventana de atribución · desglose: la mezcla de productos de la campaña determina el margen que aplica
- **Vigencia**: vigente
- **Trampas**: usar markup sobre costo en vez de margen sobre precio: con markup del 50 % (margen 33.3 %) el equilibrio es 3.0, no 2.0 · usar margen bruto en vez de margen de contribución (olvida envío, comisiones, devoluciones): el equilibrio sale bajo y se aprueban campañas que pierden · incluir el gasto de anuncios dentro de los costos variables del margen: doble descuento · compararlo con un ROAS atribuido por Meta (ventana y modelo de Meta) como si fuera incremental: MASB advierte que incluir ventas no atribuibles «over-estimating the advertising’s contribution» · promediar el ROAS de equilibrio de varios productos sin ponderar por ingresos
- **Notas**: ROAS objetivo con utilidad (extensión, inferencia): 1 ÷ (contribution_margin_ratio − utilidad_objetivo_%), análogo a la meta de ventas con utilidad de MASB (https://marketing-dictionary.org/p/profit-based-sales-targets/). La ventana de atribución importa del lado del ROAS observado, no del umbral.

### `customer_acquisition_cost` · Costo de adquisición de cliente (CAC, completo)

> Closely related to this KPI is customer acquisition cost (CAC)—in other words, the total cost of acquiring those customers, which is calculated by adding up the cost of sales and marketing efforts and then divided by the number of new customers acquired during a specific period.

Fuente: fuente, <https://openstax.org/books/principles-marketing/pages/2-4-marketing-plan-progress-using-metrics> (consultado 2026-12-04). Campo de Meta: ninguno · negocio (gasto de ventas y marketing + CRM) · niveles: negocio, canal.

- **Fórmula** (moneda por cliente nuevo): `costo_ventas_y_marketing ÷ clientes_nuevos` — citada: «calculated by adding up the cost of sales and marketing efforts and then divided by the number of new customers acquired during a specific period» <https://openstax.org/books/principles-marketing/pages/2-4-marketing-plan-progress-using-metrics>
- **Agregación**: razon-de-sumas. Inferencia: suma(costo) ÷ suma(clientes nuevos) del mismo periodo. Sumar clientes nuevos entre meses es válido solo si «nuevo» = primera compra en la historia (cada cliente cuenta una vez); entre canales exige una sola atribución por cliente.
- **Depende de**: desglose: clientes nuevos deduplicados por cliente (CRM), no compras
- **Vigencia**: vigente
- **Trampas**: contar compradores recurrentes como clientes nuevos · usar compras atribuidas por Meta (`actions` de compra) como clientes nuevos: son eventos, no personas nuevas · desfase: el gasto de un mes adquiere clientes el mes siguiente; con periodos cortos el CAC oscila · promediar los CAC mensuales en vez de recalcular con las sumas · compararlo con el CAC de anuncios (paid_cac): este incluye ventas y todo el marketing
- **Notas**: MASB no tiene entrada de CAC (buscado 2026-12-04). OpenStax Principles of Marketing, 2.4.

### `paid_cac` · CAC de anuncios (gasto en anuncios ÷ clientes nuevos)

> Cost per acquisition (CPA) is also known as cost per action or cost per conversion. It relates to the aggregate or cumulative cost of acquiring a customer. CPA can be measured by channel or campaign. The conversion could be a sale, a form completion, or a click.

Fuente: fuente, <https://openstax.org/books/principles-marketing/pages/16-3-metrics-used-to-evaluate-the-success-of-online-marketing> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights (spend) + CRM del negocio (clientes nuevos) · niveles: account, campaign.

- **Fórmula** (moneda de la cuenta por cliente nuevo): `spend ÷ clientes_nuevos` — derivación: Gasto en anuncios ÷ clientes nuevos: el costo de adquisición (OpenStax) restringido al gasto pagado. La página no escribe esa restricción. (Revisión ciega 2026-12-04.)
- **Agregación**: razon-de-sumas. Inferencia: suma(spend) ÷ suma(clientes nuevos), mismo periodo y mismo alcance (si es por campaña, los clientes deben estar atribuidos a esa campaña con una regla única).
- **Depende de**: ventana de atribución · desglose: si el denominador se atribuye a campañas, depende de la regla de atribución del negocio
- **Vigencia**: vigente
- **Trampas**: Meta marca `spend` como estimado («The estimated total amount of money you've spent on your campaign, ad set or ad during its schedule. This metric is estimated.», https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights): para cifras financieras conciliar con lo facturado · dividir el gasto de Meta entre TODOS los clientes nuevos (incluidos orgánicos y de otros canales) subestima el costo · usar conversiones (cualquier acción) en el denominador: eso es CPA, no CAC · compararlo con el CAC completo: siempre sale menor porque omite ventas y el resto del marketing
- **Notas**: Ninguna fuente académica nombra esta variante; se declara como derivación.

### `average_order_value` · Ticket promedio (AOV, valor promedio del pedido)

> Average order value is the average revenue you made per order attributed to your ads.

Fuente: fuente, <https://developers.google.com/google-ads/api/fields/v26/metrics> (consultado 2026-12-04). Campo de Meta: ninguno · negocio (tienda / POS); referencia de definición: Google Ads API v26 · niveles: negocio, canal, campaign.

- **Fórmula** (moneda por pedido): `ingresos ÷ pedidos` — citada: «Average order value is the total revenue from your orders divided by the total number of orders.» <https://developers.google.com/google-ads/api/fields/v26/metrics>
- **Agregación**: razon-de-sumas. Inferencia respaldada por el ejemplo de AWS: «The daily averages were each correct. Averaging them was the mistake.» (https://aws.amazon.com/blogs/big-data/define-metrics-once-and-keep-them-correct-with-the-dbt-semantic-layer-on-amazon-redshift/). Se recalcula suma(ingresos) ÷ suma(pedidos).
- **Depende de**: desglose: la definición de Google es solo para pedidos atribuidos a anuncios; la del negocio usa todos los pedidos
- **Vigencia**: vigente
- **Trampas**: promediar el ticket diario o por campaña en vez de recalcular con sumas · mezclar ingresos brutos y netos (descuentos, impuestos, envío, devoluciones): fijar una sola definición de `ingresos` · confundir con precio promedio por unidad de MASB: «Average Price per Unit ($) = Revenue ($) ÷ Units Sold» (https://marketing-dictionary.org/a/average-price-per-unit/): divide entre unidades, no entre pedidos · usar el AOV atribuido por la plataforma como ticket del negocio
- **Notas**: MASB no tiene entrada «average order value»; la fuente que escribe la fórmula es la referencia de métricas de Google Ads API (documentación de plataforma, no blog). Discrepancia: MASB define promedio por unidad, Google por pedido.

### `cac_payback_period` · Periodo de recuperación del CAC (payback)

> Payback is a simple calculation of the length of time taken to return the initial investment.

Fuente: fuente, <https://marketing-dictionary.org/p/payback/> (consultado 2026-12-04). Campo de Meta: ninguno · negocio (CAC + margen de contribución por cohorte) · niveles: negocio, cohorte.

- **Fórmula** (meses): `cac ÷ margen_mensual_por_cliente` — citada: «Payback (#) = Time (usually in years) required to generate the undiscounted cash flow to recover the initial investment» <https://marketing-dictionary.org/p/payback/> — derivación: CAC ÷ margen de contribución mensual por cliente: el periodo de recuperación de MASB («tiempo para recuperar la inversión») aplicado al CAC, en meses. La página no escribe esta forma. (Revisión ciega 2026-12-04.)
- **Agregación**: razon-de-sumas. Inferencia: por cohorte equivale a gasto_adquisición_cohorte ÷ margen_mensual_cohorte (los clientes se cancelan); entre cohortes se recalcula con esas sumas, no se promedian los paybacks.
- **Depende de**: desglose: por cohorte de mes de adquisición
- **Vigencia**: vigente
- **Trampas**: usar ingresos en vez de margen de contribución: el payback sale artificialmente corto · suponer margen constante e ignorar el abandono de clientes · MASB lo expresa «usually in years»; aquí va en meses: no mezclar unidades · promediar paybacks de cohortes de distinta edad
- **Notas**: Si el margen mensual es proyectado (no observado), la cifra es un pronóstico: declararlo.

### `customer_lifetime_value` · Valor de vida del cliente (CLV / LTV, modelo simple de MASB)

> Customer lifetime value (CLV): The present value of the future cash flows attributed to the customer relationship.

Fuente: fuente, <https://marketing-dictionary.org/c/customer-lifetime-value/> (consultado 2026-12-04). Campo de Meta: ninguno · negocio (modelo sobre margen, retención y tasa de descuento) · niveles: negocio, segmento, cohorte.

- **Fórmula** (moneda por cliente (valor presente)): `margen_por_periodo × (tasa_retencion ÷ (1 + tasa_descuento - tasa_retencion))` — citada: «Customer lifetime value ($) = Margin ($) X (Retention rate (%) ÷ [1 + Discount rate (%) – Retention rate (%)])» <https://marketing-dictionary.org/c/customer-lifetime-value/>
- **Agregación**: estimada-modelada (estimada por Meta). Es un modelo por cliente con supuestos (retención y descuento constantes): no se recombina entre filas. El valor de la cartera es la suma de los CLV calculados cliente por cliente. (Revisión ciega 2026-12-04.) Meta: «Customer equity is simply the total combined CLVs for all of a company’s customers.» <https://marketing-dictionary.org/c/customer-lifetime-value/>
- **Depende de**: desglose: por segmento o cohorte; los tres parámetros deben estar en el mismo periodo (mes con mes, año con año)
- **Vigencia**: vigente
- **Trampas**: usar ingresos en vez de margen de contribución · mezclar periodos: retención mensual con tasa de descuento anual · aplicar la fórmula con la retención promedio de segmentos distintos (no linealidad) · el modelo cobra el primer margen al final del primer periodo: no incluye el margen de la compra inicial; si se quiere, se suma aparte · LTV:CAC con la fórmula de OpenStax (ya neta del CAC) resta el CAC dos veces
- **Notas**: DISCREPANCIA de fuentes: OpenStax Principles of Marketing 2.4 da «Customer Lifetime Value=(Annual Profit per Customer×Average Number of Years Retained) -Customer Acquisition Cost» (https://openstax.org/books/principles-marketing/pages/2-4-marketing-plan-progress-using-metrics): sin descuento y NETO del CAC. MASB no resta el CAC: «It is an upper limit on what the firm would be willing to pay to acquire the customer relationship». El glosario adopta MASB y nombra la de OpenStax como variante.

### `marketing_efficiency_ratio` · MER (razón de eficiencia de marketing, «ROAS combinado»)

> The marketing efficiency ratio is a simple indicator that compares total revenue to total marketing spend.

Fuente: fuente, <https://www.practicalecommerce.com/one-metric-for-total-marketing-payoff> (consultado 2026-12-04). Campo de Meta: ninguno · negocio (ingresos totales + gasto total de marketing) · niveles: negocio.

- **Fórmula** (veces (ingreso por unidad de gasto de marketing)): `ingresos_totales ÷ gasto_total_marketing` — citada: «MER = Total Revenue ÷ Total Marketing Spend» <https://www.practicalecommerce.com/one-metric-for-total-marketing-payoff>
- **Agregación**: razon-de-sumas. Inferencia: suma(ingresos totales) ÷ suma(gasto total de marketing) del mismo periodo; no se promedian MER mensuales.
- **Depende de**: desglose: solo a nivel negocio o línea; no tiene sentido por campaña
- **Vigencia**: vigente
- **Trampas**: el alcance del gasto no está fijado: AdExchanger documenta que unas marcas usan solo medios pagados y otras todo el marketing («Other brands, said the same agency buyer as before, count all marketing costs, including fees paid to agencies, the salaries of the marketing team») https://www.adexchanger.com/adexplainer/why-you-should-know-and-use-the-marketing-efficiency-ratio-metric/ · la misma nota de AdExchanger escribe la razón al revés en otro párrafo («Some brands consider the entire paid media budget as part of the MER equation, this divided by the company or product’s total revenue.»): fijar el orden ingresos ÷ gasto · llamarlo ROAS: incluye ventas orgánicas y recurrentes; MASB advierte que meter ventas no atribuibles en el ROAS «over-estimating the advertising’s contribution» (https://marketing-dictionary.org/r/return-on-ad-spend/) · omitir costos (agencia, comisiones, herramientas) infla la razón
- **Notas**: BANDERA: no hay definición de MASB, OpenStax ni de un organismo; las dos fuentes son prensa del sector (Practical Ecommerce, 2026-06-18; AdExchanger, 2025-07-29), no blogs de proveedor. Denominador anclado a MASB: «Marketing spending is an organization’s total expenditure on marketing activities.» (https://marketing-dictionary.org/m/marketing-spending/).

### `conversation_to_sale_rate` · Tasa de conversión de conversaciones a ventas

> A conversion is a desired action taken after exposure. Often, perhaps ideally, a conversion is a sale.

Fuente: fuente, <https://marketing-dictionary.org/c/conversion/> (consultado 2026-12-04). Campo de Meta: ninguno · conversaciones: área mensajería (Meta); ventas: CRM del negocio · niveles: negocio, campaign, canal.

- **Fórmula** (proporción (0–1) o %): `ventas ÷ conversaciones` — derivación: Ventas ÷ conversaciones iniciadas: la conversión (MASB: una acción deseada, a menudo una venta) medida sobre conversaciones de mensajería. La página no escribe el cociente. (Revisión ciega 2026-12-04.)
- **Agregación**: razon-de-sumas. Inferencia: suma(ventas ligadas) ÷ suma(conversaciones) de la MISMA cohorte de conversaciones; no se promedian tasas diarias.
- **Depende de**: ventana de atribución · tipo de acción: conversaciones iniciadas (ficha del área mensajería; si sale de Meta hereda su ventana de atribución) · desglose: por cohorte de fecha de conversación
- **Vigencia**: vigente
- **Trampas**: dividir ventas del periodo entre conversaciones del periodo: las ventas de diciembre pueden venir de conversaciones de noviembre; medir por cohorte · dividir TODAS las ventas entre las conversaciones cuando no hay llave que las ligue · una persona abre varias conversaciones; una conversación puede dar varias ventas: decidir si se cuentan personas o eventos y no mezclar · las conversaciones atribuidas a anuncios por Meta no incluyen las orgánicas
- **Notas**: La venta viene del registro del negocio (CRM/POS), no de Meta.

### `cost_per_sale` · Costo por venta (costo por pedido)

> Cost per order, also called cost per purchase, is the cost to generate an order – the cost of Internet advertising divided by the number of orders placed.

Fuente: fuente, <https://marketing-dictionary.org/c/cost-per-order/> (consultado 2026-12-04). Campo de Meta: ninguno · Marketing API · Insights (spend) + registro de ventas del negocio · niveles: account, campaign, adset.

- **Fórmula** (moneda de la cuenta por venta): `spend ÷ ventas` — citada: «Cost per order ($) = Advertising cost ($) ÷ Orders placed (#)» <https://marketing-dictionary.org/c/cost-per-order/>
- **Agregación**: razon-de-sumas. Inferencia: suma(spend) ÷ suma(ventas) del mismo alcance y periodo.
- **Depende de**: ventana de atribución · desglose: las ventas deben estar ligadas al mismo alcance (campaña) que el gasto
- **Vigencia**: vigente
- **Trampas**: The precise form of this cost depends on the industry and is complicated by product returns and multiple sales channels. (MASB) · no es el `cost_per_action_type` de compra de Meta: ese usa compras atribuidas por Meta con su ventana · dividir entre todas las ventas (incluidas orgánicas) lo subestima · promediar costos por venta diarios
- **Notas**: `spend` de Meta es estimado (ver paid_cac).

### `marketing_roi` · ROI de marketing (MROI / ROMI)

> Marketing Return on Investment (MROI) or Return on Marketing Investment (ROMI) is the contribution to profit attributable to marketing (net of marketing spending), divided by the marketing invested.

Fuente: fuente, <https://marketing-dictionary.org/m/marketing-return-on-investment/> (consultado 2026-12-04). Campo de Meta: ninguno · negocio (ventas incrementales, margen de contribución y gasto) · niveles: negocio, campaign, canal.

- **Fórmula** (proporción (0–1); ×100 para porcentaje, como lo escribe MASB): `(ingresos_incrementales × margen_contribucion - gasto_marketing) ÷ gasto_marketing` — citada: «MROI (%) = 100 x [{Incremental revenue attributable to marketing ($) x Contribution margin (%) – Marketing spending ($)} ÷ Marketing spending ($)]» <https://marketing-dictionary.org/m/marketing-return-on-investment/>
- **Agregación**: razon-de-sumas. Inferencia: (suma(contribución incremental) − suma(gasto)) ÷ suma(gasto); con varios productos, la contribución se suma producto a producto, no se aplica un margen promedio.
- **Depende de**: ventana de atribución · desglose: los ingresos deben ser incrementales (MASB, Incrementality)
- **Vigencia**: vigente
- **Trampas**: confundirlo con ROAS: el ROAS usa ventas (no margen) y no resta el gasto; con ventas incrementales y solo gasto en anuncios, MROI = ROAS × contribution_margin_ratio − 1 · tomar «ROAS − 1» como ROI: ignora el margen · usar ventas atribuidas por la plataforma como incrementales; MASB define la incrementalidad: «Incrementality is calculated by subtracting out a base level from an exposed level.» (https://marketing-dictionary.org/i/incrementality/) · usar el ROI financiero general: «Return on investment (%) = Net profit ($) ÷ Investment ($) x 100» (https://marketing-dictionary.org/r/return-on-investment/); MASB aclara que MROI «is not like the other return on investment metrics because marketing is not the same kind of investment»
- **Notas**: MROI = 0 es el punto de equilibrio que da break_even_roas.

### `roas_ventas_atribuibles` · ROAS según MASB (ventas atribuibles ÷ costo de anuncios)

> Return on Ad Spend (ROAS) is a marketing metric that compares the sales generated by advertising to the corresponding advertising costs.

Fuente: fuente, <https://marketing-dictionary.org/r/return-on-ad-spend/> (consultado 2026-12-04). Campo de Meta: ninguno · negocio (ventas atribuibles registradas por el negocio + gasto en anuncios) · niveles: negocio, campaign, canal.

- **Fórmula** (veces (MASB lo rotula «%» pero la fórmula no multiplica por 100)): `ventas_atribuibles ÷ spend` — citada: «Return on Ad Spend (%) = Sales Attributable to Ads ($) / Cost of Ads ($)» <https://marketing-dictionary.org/r/return-on-ad-spend/>
- **Agregación**: razon-de-sumas. Inferencia: suma(ventas atribuibles) ÷ suma(costo de anuncios); el ejemplo de AWS sobre ticket promedio aplica igual a cualquier razón.
- **Depende de**: ventana de atribución · desglose: la regla de atribución de las ventas fija el resultado
- **Vigencia**: vigente
- **Trampas**: Depending on needs, the sales attributed to the ads can be specified in terms of incremental or marketing exposed sales. Likewise, the costs can be limited to the direct ad creation and media placement costs or can include other costs: fijar ambas definiciones antes de comparar · Specifically, sales not attributable to the advertising were being included in the calculation, over-estimating the advertising’s contribution. · mezclar este ROAS (ventas del negocio) con el `purchase_roas` de Meta (valor atribuido por Meta con su ventana) · promediar ROAS diarios o por campaña
- **Notas**: La diferencia con marketing_roi está en esa ficha. El ROAS calculado con campos de Meta pertenece al área anuncios.

## Dimensiones por componente del anuncio (11)

No son cifras: son los ejes por los que Meta desglosa las métricas de arriba por título, texto, imagen, video, botón, URL, formato o tarjeta de carrusel. `revisaConsulta` dice antes de pedirla si una consulta choca con la página de desgloses de Meta. Comparar componentes es correlacional: Meta reparte cada uno a quien predice que responderá.

| Desglose | Componente | Métricas que Meta admite | Se combina | No disponible en |
|---|---|---|---|---|
| `title_asset` | Título | `impressions`, `clicks`, `spend`, `reach`, `actions`, `action_values` | no: se pide sola | — |
| `body_asset` | Texto principal | `impressions`, `clicks`, `spend`, `reach`, `actions`, `action_values` | no: se pide sola | — |
| `description_asset` | Descripción | `impressions`, `clicks`, `spend`, `reach`, `actions`, `action_values` | no: se pide sola | — |
| `image_asset` | Imagen | `impressions`, `clicks`, `spend`, `reach`, `actions`, `action_values` | no: se pide sola | account |
| `video_asset` | Video | `impressions`, `clicks`, `spend`, `reach`, `actions`, `action_values` | no: se pide sola | account |
| `call_to_action_asset` | Botón de llamada a la acción | `impressions`, `clicks`, `spend`, `reach`, `actions`, `action_values` | no: se pide sola | — |
| `link_url_asset` | URL de destino | `impressions`, `clicks`, `spend`, `reach`, `actions`, `action_values` | no: se pide sola | — |
| `ad_format_asset` | Formato | `impressions`, `clicks`, `spend`, `reach`, `actions`, `action_values` | no: se pide sola | — |
| `creative_automation_asset_id` | Imagen o video entregado | sin límite publicado | no: se pide sola | — |
| `action_carousel_card_id` | Tarjeta de carrusel (ID) | sin límite publicado | sí (tabla de Meta) | — |
| `action_carousel_card_name` | Tarjeta de carrusel (título) | sin límite publicado | sí (tabla de Meta) | — |

### `title_asset` · Título

> The ID of the title asset involved in impression, click, or action.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md> (consultado 2026-12-04).

- **Métricas**: impressions, clicks, spend, reach, actions, action_values — «All Dynamic Creative asset breakdowns only support a limited set of metrics:»
- **Combinaciones**: no aparece en la tabla de combinaciones de Meta — «Due to storage constraints, only some permutations of breakdowns are available.»
- **Notas**: Solo para anuncios con creativo dinámico (varios componentes que Meta combina). No aparece en la tabla de combinaciones de Meta: se pide sola, un componente por consulta (inferencia de esa ausencia, no una frase de Meta). Meta reparte cada componente a quien predice que responderá: comparar componentes es correlacional, no causal.

### `body_asset` · Texto principal

> The ID of the body asset involved in impression, click, or action.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md> (consultado 2026-12-04).

- **Métricas**: impressions, clicks, spend, reach, actions, action_values — «All Dynamic Creative asset breakdowns only support a limited set of metrics:»
- **Combinaciones**: no aparece en la tabla de combinaciones de Meta — «Due to storage constraints, only some permutations of breakdowns are available.»
- **Notas**: Solo para anuncios con creativo dinámico (varios componentes que Meta combina). No aparece en la tabla de combinaciones de Meta: se pide sola, un componente por consulta (inferencia de esa ausencia, no una frase de Meta). Meta reparte cada componente a quien predice que responderá: comparar componentes es correlacional, no causal.

### `description_asset` · Descripción

> The ID of the description asset involved in impression, click, or action.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md> (consultado 2026-12-04).

- **Métricas**: impressions, clicks, spend, reach, actions, action_values — «All Dynamic Creative asset breakdowns only support a limited set of metrics:»
- **Combinaciones**: no aparece en la tabla de combinaciones de Meta — «Due to storage constraints, only some permutations of breakdowns are available.»
- **Notas**: Solo para anuncios con creativo dinámico (varios componentes que Meta combina). No aparece en la tabla de combinaciones de Meta: se pide sola, un componente por consulta (inferencia de esa ausencia, no una frase de Meta). Meta reparte cada componente a quien predice que responderá: comparar componentes es correlacional, no causal.

### `image_asset` · Imagen

> The ID of the image asset involved in impression, click, or action.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md> (consultado 2026-12-04).

- **Métricas**: impressions, clicks, spend, reach, actions, action_values — «All Dynamic Creative asset breakdowns only support a limited set of metrics:»
- **Combinaciones**: no aparece en la tabla de combinaciones de Meta — «Due to storage constraints, only some permutations of breakdowns are available.»
- **No disponible en**: account — «By design, `image_asset` and `video_asset` breakdowns are not available at the ad account level for assets used in Dynamic Creative.»
- **Notas**: Solo para anuncios con creativo dinámico (varios componentes que Meta combina). No aparece en la tabla de combinaciones de Meta: se pide sola, un componente por consulta (inferencia de esa ausencia, no una frase de Meta). Meta reparte cada componente a quien predice que responderá: comparar componentes es correlacional, no causal.

### `video_asset` · Video

> The ID of the video asset involved in impression, click, or action.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md> (consultado 2026-12-04).

- **Métricas**: impressions, clicks, spend, reach, actions, action_values — «All Dynamic Creative asset breakdowns only support a limited set of metrics:»
- **Combinaciones**: no aparece en la tabla de combinaciones de Meta — «Due to storage constraints, only some permutations of breakdowns are available.»
- **No disponible en**: account — «By design, `image_asset` and `video_asset` breakdowns are not available at the ad account level for assets used in Dynamic Creative.»
- **Notas**: Solo para anuncios con creativo dinámico (varios componentes que Meta combina). No aparece en la tabla de combinaciones de Meta: se pide sola, un componente por consulta (inferencia de esa ausencia, no una frase de Meta). Meta reparte cada componente a quien predice que responderá: comparar componentes es correlacional, no causal.

### `call_to_action_asset` · Botón de llamada a la acción

> The ID of the call to action asset involved in impression, click, or action.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md> (consultado 2026-12-04).

- **Métricas**: impressions, clicks, spend, reach, actions, action_values — «All Dynamic Creative asset breakdowns only support a limited set of metrics:»
- **Combinaciones**: no aparece en la tabla de combinaciones de Meta — «Due to storage constraints, only some permutations of breakdowns are available.»
- **Notas**: Solo para anuncios con creativo dinámico (varios componentes que Meta combina). No aparece en la tabla de combinaciones de Meta: se pide sola, un componente por consulta (inferencia de esa ausencia, no una frase de Meta). Meta reparte cada componente a quien predice que responderá: comparar componentes es correlacional, no causal.

### `link_url_asset` · URL de destino

> The ID of the URL asset involved in impression, click, or action.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md> (consultado 2026-12-04).

- **Métricas**: impressions, clicks, spend, reach, actions, action_values — «All Dynamic Creative asset breakdowns only support a limited set of metrics:»
- **Combinaciones**: no aparece en la tabla de combinaciones de Meta — «Due to storage constraints, only some permutations of breakdowns are available.»
- **Notas**: Solo para anuncios con creativo dinámico (varios componentes que Meta combina). No aparece en la tabla de combinaciones de Meta: se pide sola, un componente por consulta (inferencia de esa ausencia, no una frase de Meta). Meta reparte cada componente a quien predice que responderá: comparar componentes es correlacional, no causal.

### `ad_format_asset` · Formato

> The ID of the ad format asset involved in impression, click, or action.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md> (consultado 2026-12-04).

- **Métricas**: impressions, clicks, spend, reach, actions, action_values — «All Dynamic Creative asset breakdowns only support a limited set of metrics:»
- **Combinaciones**: no aparece en la tabla de combinaciones de Meta — «Due to storage constraints, only some permutations of breakdowns are available.»
- **Notas**: Solo para anuncios con creativo dinámico (varios componentes que Meta combina). No aparece en la tabla de combinaciones de Meta: se pide sola, un componente por consulta (inferencia de esa ausencia, no una frase de Meta). Meta reparte cada componente a quien predice que responderá: comparar componentes es correlacional, no causal.

### `creative_automation_asset_id` · Imagen o video entregado

> The ID of the media asset used in your ad. Use this breakdown to group results by the image or video that was delivered.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md> (consultado 2026-12-04).

- **Combinaciones**: no aparece en la tabla de combinaciones de Meta — «Due to storage constraints, only some permutations of breakdowns are available.»
- **Notas**: Agrupa por el medio que se mostró, también fuera del creativo dinámico. Meta no publica un límite de métricas para él; tampoco aparece en la tabla de combinaciones: se pide sola (inferencia).

### `action_carousel_card_id` · Tarjeta de carrusel (ID)

> The ID of the specific carousel card that people engaged with when they saw your ad.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md> (consultado 2026-12-04).

- **Combinaciones**: aparece en la tabla de combinaciones de Meta — «Due to storage constraints, only some permutations of breakdowns are available.»
- **Notas**: Cuenta la tarjeta con la que la gente interactuó, no la que vio. Se combina con edad, género, país o dispositivo de impresión según la tabla de combinaciones de Meta.

### `action_carousel_card_name` · Tarjeta de carrusel (título)

> The specific carousel card that people engaged with when they saw your ad. The cards are identified by their headlines.

Fuente: Meta for Developers, <https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md> (consultado 2026-12-04).

- **Combinaciones**: aparece en la tabla de combinaciones de Meta — «Due to storage constraints, only some permutations of breakdowns are available.»
- **Notas**: Igual que `action_carousel_card_id`, identificada por el título de la tarjeta.

## Descartes (76)

Lo que se leyó y no entró, con su motivo (la fusión no tira nada en silencio).

| Ficha | Motivo |
|---|---|
| `anuncios:descarte:account_id, account_name, ad_id, ad_name, adset_id, adset_name, campaign_id, campaign_name` | Identificadores y nombres de objetos: no son métricas; sirven de clave de unión. (https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md) |
| `anuncios:descarte:adset_end, adset_start, campaign_end, campaign_start, created_time, date_start, date_stop, updated_time` | Fechas del periodo o de la programación: no son métricas. date_start/date_stop delimitan cada fila según time_range/time_increment. (https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md) |
| `anuncios:descarte:account_currency, anchor_event_attribution_setting, buying_type, multi_event_conversion_attribution_setting, objective, optimization_goal` | Atributos de configuración (moneda, objetivo, tipo de compra, meta de optimización, ajustes de atribución multi-evento): no son métricas; son dimensiones para segmentar o para interpretar las fichas (p. ej. `account_currency` es la unidad de todo costo; `buying_type` «is currently only visible at the campaign level.»). (https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md) |
| `anuncios:descarte:attribution_setting` | Dimensión, no métrica. Meta: «The default attribution window to be used when attribution result is calculated. Each ad set has its own attribution setting value. The attribution setting for campaign or account is calculated based on existing ad sets.» Úsala para no mezclar filas con atribuciones distintas (Meta no devuelve métricas al agregar entre configuraciones distintas). (https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md) |
| `anuncios:descarte:cost_per_message_delivered, marketing_messages_delivered, marketing_messages_delivery_rate, marketing_messages_read_rate_benchmark, messages_delivered, messages_delivered_ctr, read_rate` | Métricas de mensajes de marketing: las cubre el extractor de mensajería. (`messages_delivered`, `messages_delivered_ctr`, `read_rate` y `cost_per_message_delivered` solo aparecen en las referencias de cuenta, campaña y conjunto, no en la de anuncio.) (https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account/insights.md) |
| `anuncios:descarte:today_spend` | Instantánea del gasto desde la medianoche del día en curso («This metric is estimated.»): sirve para vigilar el presupuesto diario, no para análisis histórico; para eso, `spend` con `time_increment=1`. (https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md) |
| `anuncios:descarte:deduping_1st_source_ratio, deduping_2nd_source_ratio, deduping_3rd_source_ratio, deduping_ratio` | Diagnósticos de solapamiento de subasta (tasa de eliminación por solapamiento de audiencias): son tasas de un conjunto de anuncios sin componentes publicados; no se agregan ni sirven para fórmulas de ventas. (https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md) |
| `anuncios:descarte:newsfeed_avg_position, newsfeed_clicks, newsfeed_impressions` | Métricas de la ubicación News Feed: no se pueden pedir con desgloses («Do not request the following fields when specifying a breakdown:», https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md); para ubicaciones usar `publisher_platform`/`platform_position`. Se descartan por estar limitadas a un desglose fijo heredado (inferencia). (https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md) |
| `anuncios:descarte:canvas_avg_view_percent, canvas_avg_view_time` | Promedios de Instant Experience sin numerador ni denominador publicados: no se pueden re-agregar; fuera del análisis de ventas. (https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md) |
| `anuncios:descarte:video_play_curve_actions, video_play_retention_0_to_15s_actions, video_play_retention_20_to_60s_actions, video_play_retention_graph_actions` | Histogramas (list<AdsHistogramStats>): no son métricas escalares y el tipo AdsHistogramStats no tiene página de referencia (404 en /documentation y en /docs). `video_play_curve_actions` sí se describe (porcentaje de reproducciones que llegan a cada segundo) pero no hay regla de agregación publicada. (https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md) |
| `anuncios:descarte:comparison_node, creative_diversity_data, creative_diversity_label, creative_diversity_score, creative_fatigue_summary, creative_fatigued_ads, dda_results` | Objetos de diagnóstico o de comparación (diversidad y fatiga creativa, nodo de comparación de periodos, resultados DDA): estructuras sin definición métrica publicada. (https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md) |
| `anuncios:descarte:ad_format_asset, body_asset, coarse_conversion_value, comscore_market, country, creative_automation_asset_id, creative_relaxation_asset_type, description_asset, device_platform, dma, fidelity_type, frequency_value, gen_ai_asset_type, hourly_stats_aggregated_by_advertiser_time_zone, hourly_stats_aggregated_by_audience_time_zone, hsid, image_asset, impression_device, is_auto_advance, media_asset, platform_position, postback_sequence_index, product_brand, product_brand_breakdown, product_category, product_category_breakdown, product_content_id, product_custom_label_0, product_custom_label_0_breakdown, product_custom_label_1, product_custom_label_1_breakdown, product_custom_label_2, product_custom_label_2_breakdown, product_custom_label_3, product_custom_label_3_breakdown, product_custom_label_4, product_custom_label_4_breakdown, product_custom_number_0, product_custom_number_1, product_custom_number_2, product_custom_number_3, product_custom_number_4, product_group_content_id, product_group_content_id_breakdown, product_group_retailer_id, product_id, product_name, product_retailer_id, product_set_id_breakdown, product_vendor_id, product_vendor_id_breakdown, product_views, promoted_product_set_result, publisher_platform, redownload, reels_trending_topic, rta_ugc_topic, rule_asset, rule_set_id, rule_set_name, skan_version, title_asset, user_segment_key, video_asset, zip` | Valores de desglose devueltos como campo (país, región, plataforma, posición, dispositivo, activos creativos, producto, SKAdNetwork…): son dimensiones, no métricas. Los de SKAdNetwork (coarse_conversion_value, fidelity_type, hsid, postback_sequence_index, redownload) «is only supported by the `total_postbacks_detailed_v4` field». (https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md) |
| `anuncios:descarte:activity_recency, ad_click_actions, ad_impression_actions, anchor_events_performance_indicator, attention_events_per_impression, attention_events_unq_per_reach, auction_bid, auction_competitiveness, auction_max_competitor_bid, cancel_subscription_actions, conditional_time_spent_ms_over_10s_actions, conditional_time_spent_ms_over_15s_actions, conditional_time_spent_ms_over_2s_actions, conditional_time_spent_ms_over_3s_actions, conditional_time_spent_ms_over_6s_actions, configurable_attribution_action, configurable_attribution_actionvalue, configurable_audience_overlap_reach, configurable_reachbyfrequency_action, configurable_reachbyfrequency_converters_count, configurable_reachbyfrequency_impressions_cost, configurable_reachbyfrequency_impressions_count, configurable_reachbyfrequency_reach, contact_actions, contact_value, converted_product_app_custom_event_fb_mobile_purchase, converted_product_app_custom_event_fb_mobile_purchase_value, converted_product_offline_purchase, converted_product_offline_purchase_value, converted_product_omni_purchase, converted_product_omni_purchase_values, converted_product_website_pixel_purchase, converted_product_website_pixel_purchase_value, converted_promoted_product_app_custom_event_fb_mobile_purchase, converted_promoted_product_app_custom_event_fb_mobile_purchase_value, converted_promoted_product_offline_purchase, converted_promoted_product_offline_purchase_value, converted_promoted_product_omni_purchase, converted_promoted_product_omni_purchase_values, converted_promoted_product_quantity, converted_promoted_product_value, converted_promoted_product_website_pixel_purchase, converted_promoted_product_website_pixel_purchase_value, cost_per_15_sec_video_view, cost_per_2_sec_continuous_video_view, cost_per_ad_click, cost_per_completed_video_view, cost_per_contact, cost_per_customize_product, cost_per_dda_countby_convs, cost_per_donate, cost_per_dwell_3_sec, cost_per_dwell_5_sec, cost_per_dwell_7_sec, cost_per_find_location, cost_per_one_thousand_ad_impression, cost_per_schedule, cost_per_start_trial, cost_per_submit_application, cost_per_subscribe, cost_per_unique_conversion, customize_product_actions, customize_product_value, dda_countby_convs, donate_actions, donate_value, dwell_3_sec, dwell_5_sec, dwell_7_sec, find_location_actions, find_location_value, flexible_format_asset_type, impressions_auto_refresh, impressions_gross, instagram_upcoming_event_reminders_set, instant_experience_clicks_to_open, instant_experience_clicks_to_start, instant_experience_outbound_clicks, interactive_component_tap, landing_page_view_per_link_click, opportunity_score_l4, performance_indicator, private_attribution_conversions, purchase_per_landing_page_view, qualifying_question_qualify_answer_rate, recurring_subscription_payment_actions, result_values_performance_indicator, schedule_actions, schedule_value, shops_assisted_purchases, start_trial_actions, start_trial_value, submit_application_actions, submit_application_value, subscribe_actions, subscribe_value, total_action_value, total_card_view, video_6_sec_watched_actions, video_completed_view_or_15s_passed_actions, video_continuous_2_sec_watched_actions, video_time_watched_actions, wish_bid` | Métricas que la referencia v27.0 describe solo con su propio nombre (sin definición ni fórmula): no se pueden fichar sin inventar. Incluye las de suscripción, donación, citas, prueba, contacto, ubicación, personalización, producto convertido (salvo cantidad y valor), dwell 3/5/7 s, video 6 s/2 s continuos/15 s, subasta (auction_*), atención, tiempo condicional, DDA y configurables. (https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md) |
| `anuncios:descarte:unique_inline_link_click_ctr` | Existe en la referencia v27.0 de AdReportRunInsights solo con su nombre; no está en la referencia de /insights. No se puede saber si es la columna «Unique CTR (link click-through rate)» o si lo es `unique_link_clicks_ctr` (fichada). Se descarta para no duplicar ni inventar. (https://developers.facebook.com/docs/marketing-api/reference/ad-report-run/insights/) |
| `anuncios:descarte:relevance_score` | Retirada: la guía de desgloses la lista entre los campos que no se piden con desglose y el Centro de ayuda dice «Ad relevance diagnostics replaced ad relevance score.» (https://www.facebook.com/business/help/403110480493160). Reemplazo: quality_ranking, engagement_rate_ranking, conversion_rate_ranking. (https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md) |
| `anuncios:descarte:estimated_ad_recallers_lower_bound, estimated_ad_recallers_upper_bound, estimated_ad_recall_rate_lower_bound, estimated_ad_recall_rate_upper_bound` | Cotas del intervalo de las métricas de recuerdo: en la referencia de AdReportRunInsights solo con su nombre; Meta no documenta el nivel de confianza. (https://developers.facebook.com/docs/marketing-api/reference/ad-report-run/insights/) |
| `anuncios:descarte:actions[action_type=onsite_conversion.messaging_*] (p. ej. onsite_conversion.messaging_conversation_started_7d, messaging_first_reply, messaging_block, messaging_user_subscribed)` | Tipos de acción de mensajería: los cubre el extractor de mensajería (figuran en la lista de AdsActionStats). (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/) |
| `anuncios:descarte:use_account_attribution_setting, use_unified_attribution_setting, action_report_time, action_attribution_windows, level, time_increment, action_breakdowns (parámetros)` | Parámetros de consulta, no métricas: su efecto se documenta en `dependencias` y `notas` de las fichas (ver huecos sobre el default de ventanas y el aviso de que se ignoran desde 2025-06-10). (https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md) |
| `organico:descarte:page_daily_follows, page_daily_follows_unique` | La referencia v27 las lista con descripción literal 'Not defined': no se ficha sin inventar qué cuentan. (https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US) |
| `organico:descarte:page_tab_views_login_top, page_tab_views_login_top_unique, page_tab_views_logout_top` | Siguen en la referencia v27 pero el changelog de Pages las da por deprecadas el 16-sep-2024; vistas de pestañas de la Página clásica, sin uso analítico hoy. (https://developers.facebook.com/documentation/pages-api/changelog.md) |
| `organico:descarte:page_video_views_10s* y post_video_views_10s* (todas las variantes)` | 'Deprecated above Graph API v18', sin reemplazo. (https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US) |
| `organico:descarte:variantes de video de detalle: page_video_views_autoplayed, page_video_views_click_to_play, page_video_views_by_uploaded_hosted, page_video_views_by_paid_non_paid, page_video_repeat_views, page_video_complete_views_30s_{paid,organic,autoplayed,click_to_play,unique,repeat_views}, page_uploaded_*, post_video_complete_views_30s_*, post_video_complete_views_paid(_unique), post_video_complete_views_organic_unique, post_video_views_autoplayed, post_video_views_clicked_to_play, post_video_views_sound_on, post_video_view_time_organic, post_video_view_time_by_*, post_video_views_by_distribution_type, post_video_views_live, post_video_social_actions_count_unique, post_video_live_current_viewers, post_video_15s_to_60s_excludes_shorter_views_rate, post_video_views_by_live_status, post_video_length` | Cortes finos (autoplay, sonido, región, directo, longitud) de las métricas de video ya fichadas; se definen igual que su métrica madre con un filtro. Se fichan si el glosario los pide. (https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US) |
| `organico:descarte:post_video_retention_graph, post_video_retention_graph_clicked_to_play, post_video_retention_graph_autoplayed` | Curva de 40 intervalos en porcentaje: no es un escalar agregable. (https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US) |
| `organico:descarte:page_daily_video_ad_break_*, post_video_ad_break_*, creator_monetization_qualified_views, content_monetization_earnings, monetization_approximate_earnings` | Ingresos de monetización de creador (estimaciones de pago), fuera del análisis de rendimiento orgánico. (https://developers.facebook.com/docs/graph-api/reference/insights?locale=en_US) |
| `organico:descarte:métricas retiradas el 14-mar-2024 y el 16-sep-2024 (page_engaged_users, page_consumptions*, page_positive_feedback*, page_negative_feedback*, page_views, page_views_unique, page_views_logged_in_*, post_engaged_users, post_clicks_unique, post_negative_feedback*, page_fans_online*, page_impressions_by_*, page_posts_impressions_organic, etc.)` | Retiradas en 2024 sin reemplazo nombrado; ya no devuelven datos. Solo sirven para leer extracciones históricas. (https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics.md) |
| `organico:descarte:post_impressions_fan_paid, post_impressions_fan_paid_unique` | Retiradas el 14-mar-2024. (https://developers.facebook.com/documentation/pages-api/platforminsights/page/deprecated-metrics.md) |
| `organico:descarte:Video Insights API: total_video_impressions*, total_video_views_*_unique, post_impressions_unique (video), total_video_consumption_rate` | Endpoint /{video-id}/video_insights, fuera de Page Insights; retiradas con v26.0 y, total_video_consumption_rate, desde principios de nov-2026 ('There is no direct replacement', changelog v27). (https://developers.facebook.com/documentation/development/graph-api/changelog/version25.0.md) |
| `organico:descarte:IG: email_contacts, get_direction_clicks, text_message_clicks, phone_call_clicks` | Retiradas el 8-ene-2025 (v21.0+); sin definición vigente. profile_links_taps con contact_button_type cubre lo mismo de facto, sin declaración de Meta. (https://developers.facebook.com/documentation/instagram-platform/changelog.md) |
| `organico:descarte:IG: clips_replays_count, ig_reels_aggregated_all_plays_count` | Retiradas el 21-abr-2025 (v22.0+); sin definición vigente. (https://developers.facebook.com/documentation/instagram-platform/changelog.md) |
| `organico:descarte:IG: online_followers` | Solo aparece en Limitaciones ('only available for the last 30 days'); no está en la tabla de métricas ni tiene definición. (https://developers.facebook.com/documentation/instagram-platform/api-reference/instagram-user/insights.md) |
| `organico:descarte:IG: AUDIENCE_GENDER_AGE, AUDIENCE_LOCALE, AUDIENCE_COUNTRY, AUDIENCE_CITY, CAROUSEL_ALBUM_*, TAPS_FORWARD, TAPS_BACK, EXITS` | Retiradas el 11-dic-2023. La demografía pasó a follower_demographics / engaged_audience_demographics y la navegación de historias a navigation con story_navigation_action_type (sustitución de facto; Meta solo dice 'see documentation'). (https://developers.facebook.com/documentation/instagram-platform/changelog.md) |
| `organico:descarte:IG: reached_audience_demographics` | Mencionada en el changelog de mayo-2024 pero ausente de la tabla vigente de métricas de cuenta. (https://developers.facebook.com/documentation/instagram-platform/changelog.md) |
| `organico:descarte:IG Media (campos del nodo): like_count, comments_count, total_like_count, total_comments_count, total_views_count, reposts_count, saved_count, shares_count` | Campos del nodo que duplican las métricas de insights fichadas (likes, comments, total_*); útiles para Business Discovery, no para insights propios. (https://developers.facebook.com/documentation/instagram-platform/reference/instagram-media.md) |
| `organico:descarte:Threads MCP server · Insights` | Página de una herramienta MCP que envuelve las mismas métricas; no es referencia de métricas. (https://developers.facebook.com/documentation/threads/mcp-server/insights.md) |
| `organico:ig_user_follower_count` | Meta la nombra solo en «Limitaciones» de los insights de cuenta, sin definición en la tabla de métricas ni aviso de retiro: no hay qué citar. Para la foto de seguidores está `ig_user_followers_count` (campo del nodo, citado). |
| `mensajeria:descarte:webhook pricing (referencia propia)` | El índice la lista pero hoy responde «No se pudo encontrar la página». El objeto pricing se fichó desde la referencia del webhook de estado. (https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/pricing.md) |
| `mensajeria:descarte:Instagram Messaging (sección completa)` | No publica métricas propias. Las de Instagram salen por la Messaging Insights API de la página vinculada (breakdown messaging_channel) y por Business Agent Usage Insights (channel = instagram). Su página de Marketing Messages da 404. (https://developers.facebook.com/documentation/business-messaging/instagram-messaging/overview.md) |
| `mensajeria:descarte:Messenger Platform fuera de Messaging Insights` | Las demás páginas (envío, plantillas, webhooks, App Events, call_metrics) no definen métricas de negocio. Page Insights del panel de mensajes = Messaging Insights API (fichada). (https://developers.facebook.com/documentation/business-messaging/messenger-platform/analytics.md) |
| `mensajeria:descarte:onsite_conversion.messaging_conversation_replied_7d` | Meta solo lo nombra (lista de action_type retirados de unique_actions). Sin definición en developers ni en el Centro de ayuda; un blog no basta. (https://developers.facebook.com/documentation/ads-commerce/marketing-api/out-of-cycle-changes/occ-2024) |
| `mensajeria:descarte:messaging_purchase` | No aparece en developers ni en el Centro de ayuda leídos; lo más cercano es onsite_conversion.purchase («Meta purchases»), fichado como onsite_purchase_messaging. (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/) |
| `mensajeria:descarte:onsite_conversion.messaging_user_subscribed` | Solo la etiqueta «Messaging Subscriptions»; sin definición. Fuera del alcance pedido. (https://developers.facebook.com/docs/marketing-api/reference/ads-action-stats/) |
| `mensajeria:descarte:Messaging replies / Cost per messaging reply` | Métrica antigua de Ads Manager; el artículo redirige a «Cost per Messaging Reply» y no tiene action_type en la referencia actual. (https://www.facebook.com/business/help/1803093376646651) |
| `mensajeria:descarte:marketing_messages_sent, marketing_messages_read` | Listados en la guía de MM API sin definición, y ausentes de la referencia de Insights. Quedan como componentes de las tasas, sin ficha. (https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/view-metrics) |
| `mensajeria:descarte:conversiones de MM API (template_analytics APP_*/WEBSITE_*, marketing_messages_website_*, marketing_messages_app_*, offsite_conversion.*)` | Son conversiones con píxel o CAPI: pertenecen a medición o anuncios. Además Meta anunció retirar su consulta desde Ads Insights API en Q1 2026. (https://developers.facebook.com/documentation/business-messaging/whatsapp/marketing-messages/view-metrics) |
| `mensajeria:descarte:template_group_analytics` | Mismas métricas y fórmulas que template_analytics a nivel grupo de plantillas: se indica en el nivel de esas fichas, sin ficha aparte. (https://developers.facebook.com/documentation/business-messaging/whatsapp/analytics) |
| `mensajeria:descarte:Calling API: tarjeta por minuto y niveles` | Precio de llamadas, no de mensajes. Se ficharon solo call_analytics (count, cost, average_duration) y el efecto de las llamadas sobre la CSW. (https://developers.facebook.com/documentation/business-messaging/whatsapp/calling/pricing) |
| `mensajeria:descarte:Política de precios para AI Providers` | Régimen excepcional para proveedores de asistentes de IA generales en mercados concretos; no aplica al laboratorio. Queda mencionado en costo_mensaje. (https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/ai-providers) |
| `mensajeria:descarte:Tarificación por conversación (CBP)` | Deprecada desde el 1/jul/2025; sirve solo para leer históricos. Su «72 hours» es la fuente del error de la FEP en tarifas.ts. (https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/conversation-based-pricing) |
| `mensajeria:descarte:Estimaciones de costo de Meta Business Agent por interacción (~16–20 ¢, ~40–50 ¢)` | Son ejemplos ilustrativos; la regla es la tarifa por token. (https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing) |
| `mensajeria:descarte:messaging limits, template quality, pacing` | Límites operativos y calidad, no fórmulas de costo ni de rendimiento. No se bajaron. (https://developers.facebook.com/documentation/business-messaging/whatsapp/messaging-limits.md) |
| `mensajeria:descarte:WhatsApp Flow Metric Data Point API` | El índice la lista pero hoy responde «No se pudo encontrar la página». (https://developers.facebook.com/documentation/business-messaging/whatsapp/reference/whatsapp-business-account/whatsapp-flow-metric-data-point-api.md) |
| `mensajeria:descarte:Guías de creación CTWA/CTM/CTI/multidestino` | Solo creación de campañas (optimization_goal CONVERSATIONS); no definen métricas. (https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/messaging-ads/click-to-whatsapp) |
| `medicion:descarte:tracking_specs / conversion_specs` | Configuración de qué acciones se rastrean por objetivo; no define ventanas ni fórmulas. Confirmado: no es la página de ventanas de atribución. (https://developers.facebook.com/documentation/ads-commerce/marketing-api/tracking-specs.md) |
| `medicion:descarte:deduping_ratio, deduping_1st_source_ratio, deduping_2nd_source_ratio, deduping_3rd_source_ratio` | Pese al nombre, es tasa de retirada de subastas por solapamiento de audiencias («auction removal rate»), no deduplicación de eventos. Pertenece al área anuncios. (https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account/insights.md) |
| `medicion:descarte:dda_results, dda_countby_convs, cost_per_dda_countby_convs` | La referencia solo repite el nombre como descripción; sin definición utilizable (se cubre la ventana dda en ventana_dda). (https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md) |
| `medicion:descarte:private_attribution_conversions, configurable_attribution_action, configurable_attribution_actionvalue, anchor_event_attribution_setting, multi_event_conversion_attribution_setting` | Descripción igual al nombre del campo; nada que citar. (https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md) |
| `medicion:descarte:hsid, redownload, skan_campaign_id, skan_conversion_id, skan_version` | Dimensiones descriptivas de postbacks SKAN sin regla de cálculo propia; se mencionan como desgloses en las fichas total_postbacks*. (https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md) |
| `medicion:descarte:AdsPixelStats (/{pixel}/stats), integration_quality, setup_quality, da_checks, ads_signal_diagnostic_issues, event_last_fired_time` | Diagnóstico operativo (disparos por hora, últimos 7 días; chequeos de catálogo); no son métricas de análisis de resultados y los nodos de respuesta no están documentados en .md. (https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ads-pixel/stats.md) |
| `medicion:descarte:campaign_attribution_options` | Solo parámetros del edge; no define las opciones devueltas. (https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account/campaign_attribution_options.md) |
| `medicion:descarte:measurement_reports (mmm_report_v2, partner_lift_study_report, third_party_mta_report), third_party_partner_lift_requests` | Edges sin campos de métricas documentados. (https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/business/measurement_reports.md) |
| `medicion:descarte:continuous_lift_config, instances, viewers, related_ad_accounts (Ad Study)` | Edges de configuración; sin resultados. (https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-study/continuous_lift_config.md) |
| `medicion:descarte:Aggregated Event Measurement (guía SDK)` | Solo implementación (deep links, AppDelegate); las reglas de reporte AEM se tomaron del Centro de ayuda. (https://developers.facebook.com/documentation/app-events/guides/aggregated-event-measurement.md) |
| `medicion:descarte:Signals Gateway / Conversions API Gateway (setup, hosting, DNS, pipelines, telemetry)` | Infraestructura; la única métrica útil (publishSuccessRate) va en su ficha. telemetry.md está casi vacía. (https://developers.facebook.com/documentation/ads-commerce/gateway-products.md) |
| `medicion:descarte:Herramientas MCP de A/B y Lift, Signals and datasets` | Lista de herramientas sin definiciones de métricas. (https://developers.facebook.com/documentation/ads-commerce/ads-ai-connectors/ads-mcp-server/ads-mcp-server-tools-abtests-and-conversion-lift-studies.md) |
| `medicion:descarte:lift_estimate (recommendation)` | Estimación de recomendaciones de rendimiento, no medición de un estudio Lift; área anuncios. (https://developers.facebook.com/documentation/ads-commerce/marketing-api/out-of-cycle-changes/occ-2026.md) |
| `medicion:descarte:unique_actions / cost_per_unique_action_type (deprecación 2024), retención de 13 y 6 meses, reach >13 meses` | Reglas de métricas únicas y retención de Insights: corresponden al área anuncios. (https://developers.facebook.com/documentation/ads-commerce/marketing-api/out-of-cycle-changes/occ-2025.md) |
| `medicion:descarte:Troubleshoot reasons why ad metrics may not add up` | Trata alcance y métricas únicas (no aditivas): área anuncios. (https://www.facebook.com/business/help/1098122253564910) |
| `medicion:descarte:Feature Settings API` | Solo habilita desgloses; ninguna métrica de medición. (https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/feature-settings.md) |
| `medicion:descarte:iOS 14 error codes` | Códigos de error de creación de campañas; sin métricas. (https://developers.facebook.com/documentation/ads-commerce/marketing-api/error-reference/ios-14-error-codes.md) |
| `medicion:descarte:Mobile App Measurement API` | Listada en el índice pero sin contenido legible (cascarón .md, render vacío, /docs 404). (https://developers.facebook.com/documentation/ads-commerce/marketing-api/mobile-measurement) |
| `medicion:descarte:Audience Network, App Ads` | Índices de producto; no publican métricas de medición propias. (https://developers.facebook.com/documentation/audience-network.md) |
| `negocio:descarte:return_on_investment (ROI financiero)` | no es métrica de marketing; queda como contraste dentro de marketing_roi (https://marketing-dictionary.org/r/return-on-investment/) |
| `negocio:descarte:gross_margin (margen bruto)` | se documenta como trampa (no sustituye al margen de contribución en el ROAS de equilibrio); sin ficha propia (https://marketing-dictionary.org/m/margin/) |
| `negocio:descarte:ltv_cac_ratio` | no pedida; con la CLV de OpenStax (neta de CAC) la razón resta el CAC dos veces: se deja en trampas de customer_lifetime_value (https://openstax.org/books/principles-marketing/pages/2-4-marketing-plan-progress-using-metrics) |
| `negocio:descarte:iroas` | MASB dice que bien calculados ROAS e iROAS son idénticos: «when calculated correctly, ROAS and iROAS are identical metrics»; se cubre en roas_ventas_atribuibles (https://marketing-dictionary.org/r/return-on-ad-spend/) |
| `negocio:descarte:mer (fórmula inversa, gasto ÷ ingresos)` | una búsqueda la atribuye a un blog de proveedor; la página dio 403 y no se pudo verificar (https://www.triplewhale.com/blog/marketing-efficiency-ratio.md) |

