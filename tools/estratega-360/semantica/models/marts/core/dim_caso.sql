-- Cada caso con su calendario: el valor presente se mide al mes siguiente al corte; "hoy" es el año siguiente al
-- corte, "3a" tres años después y "fin" el último año del horizonte (los mismos años que lee el motor).
select c.caso_id, c.nombre as caso_nombre, c.ficticio, c.moneda, c.inicio, c.corte, c.fin,
       cast(c.corte + interval 1 month as date) as inicio_vp,
       year(c.corte) + 1 as anio_hoy, year(c.corte) + 3 as anio_3a, year(c.fin) as anio_fin
from {{ ref('stg_casos') }} c
