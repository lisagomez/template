# Propuesta: el repo sigue público (C5) y `verifica:privado` pasa a inactivo (CDC)

> Propuesta, no entrada de registro: una entrada sin firma dentro de `REGISTRO-RIESGO.md` o de `BITACORA-CDC.md` tumba `verify:gobernanza` (6b). Al firmar, cada entrada se anexa a su registro y este archivo se borra.

## Para `REGISTRO-RIESGO.md` (C5)

### 2026-12-27 — repo `lisagomez/template` · visibilidad — sigue público, con el ERP a la vista

- **Decisión**: el repo sigue público.
  - Deja sin efecto la decisión del 2026-11-27 de dejarlo privado (memoria del proyecto, nota `herramientas-empaquetadas`) y la premisa «monorepo privado» del PRP-004.
  - `verifica:privado` sale de `predeploy` y pasa a inactivo, con su motivo, por el CDC del mismo día.
  - El hook pre-push sigue activo y frena lo que toque `erp/`.
- **Riesgo aceptado**:
  - cualquiera puede leer y clonar, sin dejar rastro, todo lo versionado y su historia completa:
    - el ERP (`erp/`), que es lo defendible según ERP-MAESTRO §1.7: reglas auditadas, packs, maestros y UUID de la casa;
    - las herramientas;
    - la gobernanza, incluidos este registro y la bitácora;
    - el release `evidencia-2026-11`, con 342 imágenes;
  - lo publicado no se recupera: volver a privado más adelante no borra un clon;
  - no consta desde cuándo volvió a ser público; el 2026-11-27 era privado. El 2026-12-27 tenía 0 forks, 0 estrellas y 0 watchers, pero un clon no deja rastro;
  - el correo personal del laboratorio aparece en 22 sitios de la historia;
  - **fuera de esta firma** (límite de C5): los datos personales de clientes o de cualquier tercero. Si aparecen en el repo, en su historia o en un release, se retiran y se abre un incidente (C6); ninguna firma los autoriza. No se revisaron las 342 imágenes del release, ni nombres, direcciones o teléfonos en la historia.
- **Mitigaciones vigentes**:
  - los secretos no viven en el repo. `audita:secretos` revisa en cada `validate` la historia alcanzable. Los de Growth NOVA viven en `~/.growth-nova-lab/secretos/`, fuera del repo, y los permisos del agente no le dejan leerlos;
  - los datos reales quedan fuera por `.gitignore`: el corpus del extractor, `.datos/` y las semillas de la clínica. Además, `prueba-trayectorias` rechaza RFC, CURP y correos en las trayectorias versionadas;
  - el 2026-12-27 se buscaron RFC, CURP y correos en los 13.916 blobs de toda la historia, y teléfonos en `main`. Solo salieron:
    - datos de prueba sintéticos (`PEPJ800101AB1`, `juan.perez@aceros.mx`, …);
    - el RFC del SAT y el de un PAC;
    - un buzón genérico de empresa, en una spec ya borrada;
    - el correo público del autor de una especificación OpenAPI;
    - números de cita del glosario de Meta;
  - el hook pre-push frena todo push que toque `erp/` mientras el repo sea público. Solo está instalado en esta máquina (`core.hooksPath` = `scripts/hooks`);
  - a cambio, el CI corre gratis en runners de 4 núcleos, y la regla de rama en `main` (PR y `veredicto` obligatorios) se puede hacer cumplir.
- **Firmado por** (nombre y rol): pendiente
- **Vigencia / próxima revisión**: lo que llegue primero de estas tres:
  - el primer cliente real que deje datos o código suyo en el repo;
  - que el ERP tenga que cambiar, porque el hook lo frena;
  - el 2027-03-31.

## Para `BITACORA-CDC.md` (C1)

### 2026-12-27 — `verifica:privado` pasa a inactivo porque el repo sigue público por decisión firmada — radio: manifiesto de gates (`.claude/gates.json`, perfil `predeploy`); sin modelo, skill, prompt ni `validate`

- **Cambio**:
  1. `verifica:privado` pasa a `activo: false` y `perfiles: []`, con `motivo` y `falta`:
     - el `motivo` es la decisión del 2026-12-27 en REGISTRO-RIESGO;
     - lo que `falta` es volver a privado o sacar `erp/`, y entonces vuelve a `predeploy`;
     - su `_nota` describe cómo corre cuando está activo;
  2. el perfil `predeploy` deja de nombrarlo en `siempre`; ahí queda solo `configura:deploy`;
  3. `.github/workflows/gates.yml` se regeneró con `proyecta:gates --ci github`: tiene una línea más en la lista de inactivos;
  4. en `README.md`, la línea de `verifica:privado` dice que está inactivo en predeploy y que sigue en el hook.
  - El script y el hook pre-push no cambian: un push que toque `erp/` se sigue frenando.
- **Por qué**:
  - el laboratorio decidió el 2026-12-27 que el repo siga público (entrada C5 del mismo día);
  - con el repo público, el gate da rojo siempre. Activo, frenaría todo deploy por una decisión ya firmada, y la salida tentadora sería saltárselo a mano, que es justo lo que el padrón existe para impedir.
- **Evidencia** (2026-12-27):
  - `gh repo view` dice que es público, y `node scripts/verifica-privado.mjs` sale con 1 («lisagomez/template es PUBLICO»);
  - la primera versión del cambio solo tocaba el gate, y `verifica:gates` la rechazó porque el perfil `predeploy` lo seguía nombrando en `siempre`. Corregido eso, `verifica:gates` da 12/12;
  - `verify:gobernanza` da 181/181, incluida la 6b-ter: el gate sigue nombrado en una entrada firmada;
  - `npm run regresion` (capa A) da 212/212 sobre `0b1d14ab` más este cambio.
- **Lo que queda abierto** (esta entrada NO lo aprueba):
  - el hook pre-push solo está instalado en esta máquina: desde otro clon se puede empujar `erp/` sin freno;
  - la regla de rama en `main` va aparte;
  - la capa B la decide el laboratorio.
- **Gate aplicado**: diff visible ☑ · regresión ☑ (capa A; la capa B la decide el laboratorio) · aprobación humana ☐
- **Aprobado por**: pendiente
