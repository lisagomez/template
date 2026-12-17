# Propuesta de CDC: los gates del grafo (sin redactar todavía)

Salen del borrador del CDC del pin, que ahora solo firma lo aplicado, y del cierre del incidente de las claves de prueba.
Cambian el padrón (`.claude/gates.json`) y el CI. Cada uno hay que aplicarlo y medirlo antes de redactar la entrada.

1. **Registrar los generados** del pin (`grafo/servicio/seed/reglas.json` y `02-seed.sql`) en `verifica:generados`, con su
   comando (`desde_paquete.py --check`).
2. **`prueba:grafo` en `validate`**: `bash grafo/scripts/valida.sh --sin-docker` (pruebas sin Postgres, lint, tipos, tamaño,
   seed y paridad). Necesita `uv`, Python 3.12 y Node. La parte con Postgres necesita Docker, como `erp:prueba`: candidata a
   inactivo declarado. Incluiría `test_secretos.py`, el gate que pide el cierre del incidente.
3. **El job del pin en el CI**: `grafo/scripts/gate-pin-grafo.sh`, que exige una entrada firmada en la bitácora cuando cambia
   el pin.

Decisión del laboratorio: cuáles entran, y si el punto 2 entra activo o como inactivo declarado.
