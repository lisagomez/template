-- AVISO (no rompe): los hallazgos del motor ya reportados que esta corrida sigue reproduciendo, con cuántas filas.
-- Mientras haya alguno, el build termina con WARN: el descuadre es del motor y está anotado en hallazgos_motor.csv.
{{ config(severity = 'warn') }}
{{ hallazgos_cubiertos() }}
