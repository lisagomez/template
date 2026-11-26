-- Expand: el sync reporta también «anillo_congelado» (error budget agotado, §9.5).
alter table t25.estado_release drop constraint if exists estado_release_estado_check;
alter table t25.estado_release add constraint estado_release_estado_check check (estado in ('instalado', 'preflight_rechazado', 'aplicado', 'revertido', 'esperando_aprobacion', 'firma_rechazada', 'anillo_congelado'));
