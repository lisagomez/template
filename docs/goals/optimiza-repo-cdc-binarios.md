# Propuesta de CDC — la evidencia sale del árbol y un freno vigila lo que entra al pack

> **Firmada el 2026-11-26** por el laboratorio (capa A basta). La entrada firmada vive al final de
> `.claude/gobernanza/BITACORA-CDC.md` y es la que vale: al firmarla se puso al día con lo de ese día (358/358, el repo
> público, la fusión antes de la firma). La de abajo es el borrador del 2026-11-24. Este documento se queda como
> evidencia en vez de borrarse, porque lo citan las notas de `verifica:evidencia` y `revisa:binarios`.

## Lo que cambia y por qué

El 89,5 % de lo que los últimos 300 PR metieron al pack en binarios es evidencia de goals (capturas de
`docs/goals/` y `.claude/goals/`), y un tercio (36,3 MiB) fueron versiones intermedias recapturadas dentro de la
rama que nunca llegaron a `main` (`npm run linea-base`). Nada frenaba ninguna de las dos cosas.

1. **`evidencia.manifest.json`** (nuevo, generado por `npm run evidencia`): ata por sha256, bytes y blob de git los
   358 binarios de evidencia (64,6 MiB, 335 assets distintos: 355 de `d199b790` y 3 que entraron con `main` al día)
   a los assets del release `evidencia-2026-11` del
   **mismo repo privado**, la decisión del laboratorio del 2026-11-20. Esos archivos salen del índice: siguen en
   la historia (que no se reescribe), en el release y en cualquier clon tras `npm run evidencia -- trae`.
2. **Gate `verifica:evidencia`** (alta en `.claude/gates.json`, perfil `validate`): forma del manifiesto,
   perímetro (solo `release-github` de este repo, sin ninguna clave que pueda apuntar a otro sitio), sha256 de lo
   versionado y de lo restaurado, que lo de fuera quede ignorado, que **toda** evidencia binaria del índice esté en
   el manifiesto o declarada `en_arbol` (la que entra por un merge de `main`, versionada antes del `.gitignore`, no
   se queda en silencio) y que ningún Markdown enlace una imagen de la evidencia que no exista. 16 siembras que
   corren en cada pasada.
3. **Gate `revisa:binarios`** (alta, perfil `validate`): rojo si la rama mete al pack un binario de más de 300 KiB
   o más de 1 MiB en total, contando **todos** los blobs de `HEAD ^base` (también las versiones intermedias) y lo
   que hay sin commitear, salvo lo exento por el manifiesto con el mismo sha256. 7 siembras.
4. `.gitignore`: las extensiones binarias de las dos carpetas de evidencia. `README.md`: los dos gates nuevos.
5. `.github/workflows/gates.yml` regenerado (la cabecera cuenta 41 gates).

## Medido

| | Antes (`d199b790`) | Después (esta rama) |
|---|---|---|
| Árbol (medido con `npm run linea-base -- --ref`) | 4 637 archivos, 111,4 MiB | 4 294 archivos, 47,3 MiB (−64,1 MiB, −58 %) |
| Restauración en clon limpio | — | **desde el release real** (subido el 2026-11-24, 332 assets + `SHA256SUMS`): `sha256sum -c` 332 OK, nombre = sha256 en los 332, y `trae --fuente <release bajado>` en un clon limpio de GitHub 355/355; contra el árbol de `main`, 355 iguales y 0 distintos. Antes: 355/355 desde la historia y desde los assets preparados |
| Calibración del freno (300 PR) | — | 19 en rojo sin exención; con el manifiesto, 10 (3,3 %): 4 por versiones intermedias de evidencia (lo que el freno viene a parar) y 6 por binarios de `public/`, `.claude/specs/` y `tools/` que tendrían que declararse con `evidencia -- permite` |
| Pack | 122,4 MiB | igual: la historia no se reescribe; lo que cambia es lo que crece desde aquí |

## Riesgo

- **Qué control podría dejar de disparar:** ninguno. Ningún gate, prueba ni script lee bytes de imagen de esas dos
  carpetas (inventario del 2026-11-24 sobre `scripts/`, `tools/` y `src/`); las 146 menciones en Markdown son prosa,
  no enlaces, y la única sintaxis de imagen está dentro de un bloque de código.
- **`trae` por defecto** baja el release y, si falla, restaura desde la historia (todo clon completo la tiene; uno
  parcial la trae bajo demanda con credenciales). **`trae --fuente release`** no tiene respaldo: es la prueba del
  almacén, y sin release sale en rojo (antes caía a git y daba 355/355 igual: medido con el release inalcanzable).
- **Lo que entre a `main` antes de fusionar** (capturas nuevas versionadas sin `.gitignore`) pone el gate en rojo
  en el PR: `npm run evidencia -- manifiesta`, `saca`, `prepara` y subir sus assets. Pasó con los 3 de `estratega-360`.
- **Una captura nueva registrada y no subida** solo existe en el disco de quien la tomó. `registra` lo dice al
  registrarla; el paso de subida es del laboratorio.
- **El freno puede pedir una declaración legítima** (un asset de `public/` de más de 300 KiB): se resuelve con
  `npm run evidencia -- permite <ruta> "<motivo>"`, y el motivo queda en el diff.
- **Salida del perímetro (C4):** ninguna. La evidencia ya está en este repo privado; el release es del mismo repo.

## Entrada propuesta para la bitácora

### AAAA-MM-DD — la evidencia de goals sale del árbol al release del mismo repo, y `verifica:evidencia` y `revisa:binarios` entran al padrón — radio: sistema

- **Cambio**: alta de los gates `verifica:evidencia` y `revisa:binarios` en `.claude/gates.json` (perfil
  `validate`), `evidencia.manifest.json` con los 358 binarios de evidencia fuera del índice (64,6 MiB, release
  `evidencia-2026-11` de este repo privado) y el workflow regenerado. Rama `optimiza/binarios`; propuesta en
  `docs/goals/optimiza-repo-cdc-binarios.md` (se borra al pegar esta entrada).
- **Motivo**: el 89,5 % del crecimiento binario del pack en los últimos 300 PR es evidencia y un tercio son
  versiones intermedias; sin freno, cada recaptura queda en la historia para siempre.
- **Medido**: árbol 111,4 → 47,3 MiB; restauración 355/355 por sha256 desde el release real en clon limpio; calibración 19 → 10 de 300 PR
  en rojo con el manifiesto.
- **Gate aplicado** (la casilla vacía es del laboratorio): diff revisado ☑ · `npm run verifica:gates` ☑ ·
  `npm run verify:gobernanza` ☑ · regresión capa A ☑ · `taskset -c 0-3 npm run validate` tras el commit ☑ ·
  restauración desde el release en clon limpio ☑ · capa B: no aplica, no cambia la conducta del agente · aprobación humana ☐
- **Aprobado por**:
