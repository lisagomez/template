# Propuesta de riesgo aceptado (C5): el job de migración lleva la clave del superusuario

### 2026-12-16 — grafo: `grafo-migra` con `GRAFO_PG_ADMIN` (superusuario del Postgres propio)

- **Decisión que se pide**: aceptar que el job de un disparo `grafo-migra` reciba la clave del superusuario del
  Postgres del grafo, o rediseñar.
- **Por qué la necesita**: crea los roles (`grafo_migrador`, `grafo_servicio`, `grafo_negocio`, `grafo_clientes`,
  `grafo_bitacora`) y aplica `01-bitacora.sql` como `grafo_bitacora`, el dueño sin login de la bitácora. Solo el
  superusuario puede ponerse ese rol.
- **Riesgo**: quien lea el entorno de ese contenedor mientras corre tiene el superusuario, que puede desactivar el
  disparador de la bitácora. Es el único camino que queda para reescribirla (lo señaló el revisor fresco, hallazgo 11).
- **Mitigaciones hechas**: el job corre una vez y termina (`restart: "no"`); solo está en la red `grafo-db`, sin
  puertos; el servicio no tiene esa clave; ningún rol con login es dueño de la bitácora.
- **Alternativa de rediseño**: crear los roles a mano una vez al instalar (el laboratorio con `psql`), y dejar al job
  solo con la clave de `grafo_migrador` para sembrar el conocimiento. Cuesta un paso manual por instalación.
- **Y una nota**: `alter role … password '…'` viaja como sentencia; si `log_statement` estuviera activo, la clave
  quedaría en el log de Postgres (hallazgo 22). La imagen oficial no lo activa.
- **Firmado por**:
