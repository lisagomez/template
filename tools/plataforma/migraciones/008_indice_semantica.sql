-- Expand, enmienda de la spec 019 (RF-66): qué aplicaciones consumen el PAQUETE SEMÁNTICO.
--
-- Por qué: un release puede dejar la versión de una aplicación igual y aun así cambiar lo que esa aplicación responde,
-- porque la capa semántica va versionada aparte. Sin este dato, el informe decía «no toca ninguna aplicación» de un
-- release que estrenaba una métrica del Estudio — cierto por versión, engañoso para quien aprueba.
--
-- Quién la consume se LEE del código, no se supone: `abreRuntime` monta `abrePuerto(estudio, semantica, …)` y se lo da
-- a `estudio.consultor(...)`; el Oráculo va contra su propio almacén SQLite (`oraculoDb`). Por eso el Estudio la usa y
-- el Oráculo no. Es una declaración por aplicación: si mañana otra la consume, se declara aquí y en `indice-lab.ts`.
alter table t25.aplicaciones add column if not exists usa_semantica boolean not null default false;
