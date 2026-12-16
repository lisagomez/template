# Propuesta de CDC: el pin del grafo y los gates de lo generado

### 2026-12-16 — grafo: pin @tu-scope/conocimiento@0.4.0 (19 dominios) y gates del seed — radio: conocimiento servido

- **Cambio** (rama `grafo/servicio-python`):
  - `grafo/servicio/seed/paquete/PIN.json` pasa de `@tu-scope/conocimiento@0.2.0` (17 dominios, `sha256:73023d…`) a
    `@tu-scope/conocimiento@0.4.0` con los **19** dominios nombrados uno por uno (`sha256:cfce5b5c0b0d…`, 104 reglas).
    Lo hizo `actualiza_paquete.py`, que mide y regenera; no firma;
  - **propuestos, sin aplicar**: (a) registrar `grafo/servicio/seed/reglas.json` y `02-seed.sql` en
    `verifica:generados` (generados del pin, con su comando); (b) un gate `prueba:grafo` en el perfil `validate` que
    corra `bash grafo/scripts/valida.sh --sin-docker` (pruebas, lint, tipos y paridad, sin Postgres); (c) el job del
    pin: `grafo/scripts/gate-pin-grafo.sh` en el CI, que exige una entrada firmada en esta bitácora cuando cambia el pin.
- **Motivo**: decisión del laboratorio del 2026-12-16, «las dos cosas»: el código y el seed completo de Hermes, y servir
  los 19 dominios en 0.4.0. Por la propia regla del pin de Hermes, subirlo exige una entrada firmada: esta.
- **Qué cambia en lo que responde el grafo** (`paquete/DIFERENCIAS.json`, medido): 865 casos; los **784 de los 17
  dominios de Hermes, idénticos**; 81 casos nuevos de `estilo-guion` (75) y `soporte_sap` (6), que antes caían en
  «sin regla». Frente al motor de Hermes en `e122f54`, 784/784 idénticos (`f4-paridad.log`).
- **Qué pone rojo**: editar `reglas.json` o `02-seed.sql` a mano (`desde_paquete --check`, `test_congelado`); un
  recorte que no tiene la huella del PIN; un veredicto fuera del vocabulario de su dimensión; un `_bajas`.
- **Gate aplicado**: diff visible ☐ · regresión ☐ (`valida.sh` en verde, pegado en el reporte) · aprobación humana ☐ ·
  pineo ☑ (versión registrada exacta, nada `latest`).
- **Aprobado por**:
