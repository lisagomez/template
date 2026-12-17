# Propuesta de CDC: el pin del grafo

Propuesta sin firmar. Es la entrada tal como va en `~/propuesta-cdc.md`; al firmarla se anexa a `BITACORA-CDC.md` y se borra este archivo.

### 2026-12-16 — grafo: el pin pasa a `@tu-scope/conocimiento@0.4.0`, con 19 dominios — radio: el conocimiento que sirve el servicio del grafo (`grafo/servicio/seed`), rama `grafo/servicio-python`; sin modelo, prompt, skill, ruteo ni `gates.json`

- **Cambio**:
  1. `grafo/servicio/seed/paquete/PIN.json`: de `0.2.0` a `0.4.0`. Entran dos dominios, `mx-guion-documental` y
     `sap-soporte`; los 17 de antes siguen. El recorte pasa de `sha256:73023d9638ea…` a `sha256:cfce5b5c0b0d…`, y las
     reglas de 99 a 104. Lo hizo `actualiza_paquete.py`, que mide y regenera; no firma.
  2. `grafo/servicio/seed/reglas.json` y `02-seed.sql`, regenerados del pin con `desde_paquete.py`: lo generado es lo
     que da el pin, y editarlo a mano pone rojo `desde_paquete --check`.
  3. `grafo/servicio/seed/paquete/DIFERENCIAS.json`: lo que cambia al subir, medido.
- **Por qué**: decisión del laboratorio del 2026-12-16, «las dos cosas»: el código y el seed completo de Hermes, y
  servir los 19 dominios de la fuente única en 0.4.0. La regla del pin que trae Hermes (`gate-pin-grafo.sh`) exige una
  entrada firmada en esta bitácora para subirlo: es esta.
- **Qué cambia en lo que responde el grafo** (`DIFERENCIAS.json`: `evaluador.py` sobre el seed anterior y el nuevo, 865
  casos): 784 idénticos. Los 81 que cambian son todos de las dos dimensiones nuevas (75 de `estilo-guion` y 6 de
  `soporte_sap`), que antes caían en «sin regla»; de ellos, 4 cambian de estado: de sin veredicto a `bloquea`
  (`estilo-guion`). Ninguno de los 17 dominios de antes cambia.
- **Evidencia** (2026-12-16, `docs/goals/grafo-servicio-evidencia/`):
  - paridad con el motor TS sobre el pin: 1305 casos, 1305 idénticos y 0 diferencias sin declarar, en las 7
    dimensiones; frente al motor de Hermes en `e122f54`, solo lo declarado; los 4 sabotajes del motor salen en rojo
    (`f12-guardas-y-paridad.log`);
  - el seed regenerado da idéntico, y sus contrapruebas (editarlo a mano, alterar el recorte, un veredicto ajeno a su
    dimensión) salen en rojo (`f3-pin.log`);
  - `validate` en verde, 43/43, sobre la rama.
- **Lo que no entra**: los gates que proponía el borrador (registrar los generados en `verifica:generados`,
  `prueba:grafo` en `validate`, el job del pin en el CI). Cambian el padrón y van en un CDC aparte.
- **Gate aplicado**:
  diff visible ☐
  regresión ☐ (capa A en el `validate`; para el conocimiento, la paridad)
  aprobación humana ☐
  pineo ☑ (versión exacta registrada, nada `latest`)
- **Aprobado por**: pendiente
