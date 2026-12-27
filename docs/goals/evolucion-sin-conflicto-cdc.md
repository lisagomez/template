# Propuesta de CDC: `sin_conflicto` ve las dos formas de contradecirse (spec 022, reglas `evolucion` v2)

> **Firmada el 2026-12-27 por el laboratorio, con capa A.** La entrada firmada está al final de
> `.claude/gobernanza/BITACORA-CDC.md`, y vale la de allí. Este documento queda como evidencia del borrador: aquí la
> casilla y la firma siguen vacías a propósito.
>
> La firma la escribió el laboratorio con sus propios comandos. El agente no escribe «Aprobado por» ni marca la
> aprobación humana.

## Lo que se firmaría

### 2026-12-27 — estudio-dashboards: `sin_conflicto` escala también la cápsula que sale de la misma métrica que una activa hacia otra (`tools/estudio-dashboards/reglas/evolucion.json` v2) — radio: herramienta (una regla del Supervisor del departamento `evolucion` del trío, rama `evolucion/sin-conflicto`), sin modelo, prompt, skill, ruteo ni `gates.json`

- **Cambio**: `tools/estudio-dashboards/reglas/evolucion.json` pasa de la versión 1 (huella
  `sha256:bc148d2e9d6bc7d79bd112ebcb5fdf9b8579e5aba24defda804b517113393f0f`, firmada el 2026-12-27) a la versión 2 (huella
  `sha256:5bbad59a7d96553c7f69785926c72e36b30f8ed739d9f6e77a8c3ed411438b69`). Cambian dos líneas: la versión y la
  descripción de `sin_conflicto`. Las nueve reglas, sus runners, las infirmables y los tiempos siguen iguales.

  El código está en `tools/estudio-dashboards/src/evolucion/trio/chequeos.ts`. `sin_conflicto` usa ahora
  `contradiccion` de `src/evolucion/estudio/capa.ts`, la misma función que ya usan el activador y la capa vigente desde
  la fase 3. Escala a una persona en las dos formas:
  - en sentido contrario, a→b contra b→a, que es lo que ya miraba;
  - desde la misma métrica hacia otra, a→b contra a→c, que es lo nuevo.

  La evidencia dice cuál de las dos es.
- **Motivo**: lo pidió el laboratorio el 2026-12-27 («que el supervisor tambien las vea»). Con la versión 1, una cápsula
  que saca la misma métrica de una activa hacia otra distinta pasaba los nueve gates y llegaba a la persona como
  aprobable. Después el activador la frenaba con «contradice la cápsula activa». Así, la persona aprobaba algo que no
  se podía activar. Ahora la ve el Supervisor, antes de pedirle nada a la persona, y decide una persona.
- **Medido** el 2026-12-27, sobre el árbol de la rama:
  - **La suite del Estudio**: 95 pruebas, 94 en verde y 1 que se salta sin los CSV de `.datos/`. La prueba nueva, en
    `pruebas/evolucion-activa.ts`, activa la cápsula `ventas_brutas→ventas_netas` y propone dos más:
    - `ventas_brutas→ventas_clientes` (misma métrica de origen): queda escalada, y la evidencia dice «desde la misma
      métrica hacia otra». Sin cápsula activa, el Supervisor la aprueba;
    - `ventas_netas→ventas_brutas` con el término «lo vendido» (sentido contrario): queda escalada, y `sin_conflicto` es
      el único gate que falla. Hasta hoy ese caso no tenía prueba;
    - la huella de las reglas v2 viaja en el veredicto.
  - **Contrapruebas** sobre el `dist`, cada una en rojo:
    - volver a la regla de la versión 1, que solo veía el sentido contrario;
    - quitar el chequeo;
    - quitar la segunda forma de `contradiccion`.
  - Las 11 pruebas del trío de la fase 2 y las 10 de la fase 3 siguen en verde.
- **Lo que esta entrada aprueba**: la versión 2 de las reglas del Supervisor del departamento `evolucion`, en el
  laboratorio. Es el mismo alcance que la versión 1: golfo_norte, datos ficticios y el trío en un solo proceso.
- **Lo que esta entrada NO aprueba**:
  - cambiar cualquier otra regla, o apagar una infirmable;
  - que el Supervisor resuelva el conflicto solo: escala, y decide una persona;
  - usar el departamento con un cliente real: antes va la AISIA de la historia del cliente.
- **Riesgo**: más cápsulas van a una persona en lugar de llegar aprobables. Es el lado seguro: la persona ve el
  conflicto antes de aprobar, no después. `contradiccion` solo compara sustituciones de métrica (`de` y `a`). Un gene
  con otra operación no se compara y no escala, como en la versión 1.
- **Gate aplicado**:
  - diff revisado ☑;
  - contrapruebas ☑: 3, cada una en rojo;
  - regresión ☑: capa A, `npm run regresion`, 212/212. La capa B no la corre el agente, y esta regla no toca ningún
    skill, prompt ni modelo;
  - `npm run verify:gobernanza` 181/181 ☑;
  - `taskset -c 0-3 npm run validate` tras el commit `8683e807` ☑: 44/44 gates activos en verde (13 inactivos
    declarados, que no cuentan), con `prueba:tools` y la suite del Estudio en 94; árbol `a5d7852da7cb`;
  - aprobación humana ☐.
- **Aprobado por**: (lo escribe el laboratorio al firmar)
