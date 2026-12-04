-- Una fila por anuncio y día, con la forma de Insights (level=ad, time_increment=1). Datos sintéticos.
select
    fila_id,
    cast(date_start as date) as fecha,
    campaign_id,
    adset_id,
    ad_id,
    ad_name,
    attribution_setting,
    cast(spend as double) as spend,
    cast(impressions as bigint) as impressions,
    cast(reach as bigint) as reach,
    cast(clicks as bigint) as clicks,
    cast(inline_link_clicks as bigint) as inline_link_clicks,
    cast(outbound_clicks as bigint) as outbound_clicks,
    cast(landing_page_views as bigint) as landing_page_views,
    cast(purchases as bigint) as purchases,
    cast(purchase_value as double) as purchase_value,
    cast(leads as bigint) as leads,
    cast(messaging_conversations_started as bigint) as messaging_conversations_started,
    cast(thruplays as bigint) as thruplays,
    result_type,
    cast(results as bigint) as results
from {{ ref('insights_anuncio_dia') }}
