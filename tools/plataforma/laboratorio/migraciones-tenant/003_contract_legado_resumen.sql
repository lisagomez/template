-- contract · t25_legado_resumen: se retira la tabla que 001 dejó de transición. Solo es válido si 001 se aplicó en un
-- release ANTERIOR (lo comprueba el preflight): expand y contract del mismo objeto en un release rompen a los lectores.
drop table if exists t25_legado_resumen;
