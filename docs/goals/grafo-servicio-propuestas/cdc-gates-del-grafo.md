# Propuesta de CDC: los gates del grafo

Propuesta sin firmar. Es la entrada tal como va en `~/propuesta-cdc.md`. Al firmarla se anexa a `BITACORA-CDC.md` y, en el mismo commit, se aplica `cdc-gates-del-grafo.patch`; después se borran este archivo y el parche.

### 2026-12-17 — padrón: `prueba:grafo` en `validate`, `prueba:grafo:pg` inactivo declarado, y el seed del grafo en el registro de generados — radio: padrón de gates (`.claude/gates.json`: dos gates nuevos y un artefacto en `generados`; el workflow del CI, que se genera de él), `package.json`, `README.md` y los generadores del seed del grafo, rama `grafo/servicio-python`; sin modelo, prompt, skill ni ruteo

- **Cambio** (el parche `docs/goals/grafo-servicio-propuestas/cdc-gates-del-grafo.patch`, que se aplica al anexar esta
  entrada):
  1. `prueba:grafo` (`bash grafo/scripts/valida.sh --sin-docker`), activo en `validate`: ruff, mypy estricto, la vara
     de tamaño, las suites del servicio que no necesitan Postgres (incluidas las de secretos), A2A, la puerta, el
     puente, el seed regenerado idéntico al pin y la paridad con el motor TS;
  2. `prueba:grafo:pg` (`valida.sh` completo, con Postgres real en Docker), declarado inactivo con su motivo y su
     falta, como `erp:prueba`;
  3. el artefacto `grafo-seed` en `generados`: `reglas.json` y `02-seed.sql` llevan el banner «ALTO: ARTEFACTO
     AUTOGENERADO» (en `_meta._ALTO` y en un comentario) y los compara `prueba:grafo`. Para eso, `gen_seed_sql.py` gana
     `--comprueba`, que regenera el SQL y lo compara byte a byte. Ni una regla, ni el pin, ni el recorte cambian: solo
     el banner, y las huellas de `CONGELADO.sha256` reescritas por la herramienta del pin;
  4. `README.md` nombra `prueba:grafo`; `.github/workflows/gates.yml` se regenera del padrón.
- **Por qué**: decisiones del laboratorio del 2026-12-17: la parte sin Postgres en `validate` y la otra inactiva, como
  `erp:prueba` y `agora:pg`, para que el validate funcione en cualquier máquina; y los generados del pin, registrados.
  Es también el gate que pide el cierre del incidente de las claves de prueba (`INCIDENTES.md`, 2026-12-16):
  `test_secretos.py` corre dentro de `prueba:grafo`.
- **Evidencia** (2026-12-17, `docs/goals/grafo-servicio-evidencia/f15-gates-del-grafo.log`, con el parche aplicado):
  - `prueba:grafo`: exit 0 en 22 s, con 196 pruebas sin Postgres, 26, 12 y 12 en las otras suites, el seed y la
    paridad en verde, y la parte con Postgres declarada no medida; `prueba:grafo:pg`: exit 0 en 28 s, con 224 pruebas;
  - contrapruebas: `02-seed.sql` editado a mano hace caer `gen_seed_sql --comprueba`; `reglas.json` editado a mano
    hace caer `desde_paquete --check`;
  - `verifica:gates` 12/12, `verifica:generados` 81 comprobaciones y 8 siembras en verde, y `audita:secretos` limpio;
    `verify:gobernanza` con un solo rojo, el esperado: 6b-ter, hasta anexar esta entrada. Simulado en memoria:
    `gatesSinCdc` da vacío con una entrada firmada que nombra los dos gates.
- **Lo que cuesta o queda abierto**: unos 22 s más en cada `validate`. `prueba:grafo` necesita uv, Python 3.12 y Node,
  y el CI de GitHub no tiene uv: allí saldría rojo hasta instalarlo (el CI informa, no bloquea). La parte con Postgres
  solo se mide a mano.
- **Al firmar**: se anexa esta entrada y, en el mismo commit, se aplica el parche (`git apply`). El `validate` de ese
  commit es el verde que cuenta.
- **Gate aplicado**:
  diff visible ☐ (el parche: 10 archivos, 55 líneas más y 5 menos)
  regresión ☐ (capa A en el `validate`; para el padrón, `verifica:gates` y `verifica:generados`)
  aprobación humana ☐
- **Aprobado por**: pendiente
