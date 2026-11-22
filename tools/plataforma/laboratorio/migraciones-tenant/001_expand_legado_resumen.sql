-- expand · t25_legado_resumen: el resumen mensual que usaba la versión vieja del reporte. Se crea vacío y se
-- retira en un release posterior (003, contract) cuando nadie lo lea: nunca en el mismo release.
create table if not exists t25_legado_resumen (mes text primary key, total real not null);
