# Propuesta de CDC: un trinquete de cobertura de `src/` en el padrón

> **Borrador para firma del laboratorio.** Cambia `.claude/gates.json` (un gate nuevo en `validate`), así que es un
> CDC del padrón (C1). La entrada de abajo NO está en `.claude/gobernanza/BITACORA-CDC.md`: al firmarla se pega allí
> con la firma y este documento se queda como evidencia o se borra.
>
> **Firmado el 2026-11-28, después del merge.** El gate entró en `main` con #379 antes de la firma. La entrada firmada
> está en la bitácora («`verifica:cobertura`: trinquete de cobertura de `src/` en `validate`, firmado después del
> merge»), medida de nuevo sobre `1c6623c3`. Este borrador queda como evidencia; sus cifras de validate son las del
> clon superficial de la rama.

## Por qué

El repo tiene unas 490 suites y 41 gates activos, pero nadie medía cuánto de la app cubren. Medido el 2026-11-28 sobre
`main` (`dbbaf047`): las 12 suites de `src/features/*/pruebas` cargan **65 de 734 archivos** de `src/` (8,86 %), y
**24 de 34 módulos** no tienen ninguna prueba (entre ellos `auth`, `dashboard`, `agora-*`, `banco`, `buzon-cfdi`,
`estudio-dashboards`, `landing-pages` y `ventas-whatsapp`). Lo que sí se carga se ejecuta al 90,36 % de las líneas:
esa cifra sola se leería como «90 % de cobertura» y no lo es, por eso el gate la pone al lado de la primera.

## Lo que cambia

1. `scripts/verifica-cobertura.mjs`: corre las suites de `src/features/*/pruebas/*.ts` (el mismo glob que ya corren los
   gates `prueba:*`) con `--experimental-test-coverage` y lcov a un temporal, y mide tres cifras. Un archivo que
   ninguna prueba carga no sale en el lcov de Node: aquí cuenta como no cargado, nunca como ausente.
2. `scripts/lib/cobertura.mjs` (lógica pura) y `scripts/prueba-cobertura.mjs` (10 pruebas, cuatro de ellas siembras de
   los rojos que promete el gate).
3. `.claude/cobertura.json`: la línea base, con tolerancia de 1 pp.
4. `.claude/gates.json`: el gate `verifica:cobertura` en `validate`, con `entradas` para el selector.
   `.github/workflows/gates.yml` se regeneró con `proyecta:gates` (la cabecera pasa a 42 gates activos).
5. `README.md` declara el paso (la 3d-bis de `verify:gobernanza` lo exige).

## Cómo decide

- **Rojo** si `archivos_pct` o `lineas_en_cargados_pct` bajan más de `tolerancia_pp`, si un módulo de
  `modulos_con_prueba` pierde su prueba o si falla una suite.
- **Aviso, nunca rojo**, si una cifra sube más que la tolerancia: la línea base se puede subir, y subirla es un diff
  de `.claude/cobertura.json` (`npm run verifica:cobertura -- --propone` da las cifras).
- **`no_ejecutable`** (exit 2) si Node no deja lcov.

## Riesgo

Un módulo nuevo sin pruebas en `src/` baja `archivos_pct`. Con 734 archivos, 1 pp son unos 7 archivos: una feature
mediana sin pruebas pone el gate en rojo. Es lo que se busca (la cobertura no baja sin verse), pero obliga a escribir
al menos una suite o a bajar la línea base en el diff, a la vista.

## Entrada propuesta para la bitácora

```markdown
### 2026-11-28 — `verifica:cobertura`: trinquete de cobertura de `src/` en `validate` — radio: sistema

- **Cambio**: gate nuevo `verifica:cobertura` en el perfil `validate` (`scripts/verifica-cobertura.mjs`,
  `scripts/lib/cobertura.mjs`, `scripts/prueba-cobertura.mjs`) contra la línea base `.claude/cobertura.json`;
  workflow regenerado (42 gates activos). Rama `ci/cobertura-linea-base`.
- **Motivo**: nadie medía cuánto de la app cubren las pruebas. 65 de 734 archivos de `src/` cargados por alguna suite
  y 24 de 34 módulos sin prueba.
- **Medido**: línea base 8,86 % de archivos, 90,36 % de líneas en lo cargado, 10 módulos con prueba; el gate tarda
  ~3 s en local.
- **Lo que esta entrada NO aprueba**: exigir un mínimo de cobertura para integrar, ni bajar la línea base o subir la
  tolerancia sin otro CDC.
- **Riesgo**: una feature nueva sin pruebas pone el gate en rojo; se resuelve con una suite o bajando la línea base a
  la vista en el diff.
- **Gate aplicado**:
  - diff revisado ☐;
  - `npm run verifica:gates` ☑ (25 pruebas del runner, el selector y el workflow);
  - contrapruebas ☑: la línea base de archivos a 20 % y un módulo sin prueba en `modulos_con_prueba`, los dos en rojo;
  - regresión ☑ (capa A: `npm run regresion` 199/199; capa B: no aplica, no cambia la conducta del agente);
  - `npm run verify:gobernanza` 179/179 ☑;
  - `taskset -c 0-3 npm run validate -- --sigue` tras el commit (`0316624`), en un clon superficial sin
    `ssh-keygen` ni espacios de nombres: 40 pasaron (`verifica:cobertura` entre ellos), 12 inactivos declarados, 2
    rojos ajenos al cambio y del entorno: `prueba:analista` (el commit analizado no está en un clon `--depth`) y
    `prueba:tools` (`tools/capa` sin `ssh-keygen`, `tools/plano-video` sin `unshare`, `tools/plataforma` y
    `tools/landing-nicho`). La corrida del PR en GitHub, con historia completa, es la que vale;
  - la corrida del PR en GitHub la mira el laboratorio antes del merge (`gh pr checks`);
  - aprobación humana ☐.
- **Aprobado por**: (firma del laboratorio)
```
