# Propuesta de CDC: las reglas del Supervisor del departamento `evolucion` (spec 022, TAR-11)

> **Firmada el 2026-12-27 por el laboratorio, con capa A.** La entrada firmada está al final de
> `.claude/gobernanza/BITACORA-CDC.md`, y vale la de allí. Este documento queda como evidencia del borrador: aquí la
> casilla y la firma siguen vacías a propósito.
>
> La firma la escribió el laboratorio con sus propios comandos. El agente no escribe «Aprobado por» ni marca la
> aprobación humana.

## Lo que se firmaría

### 2026-12-27 — estudio-dashboards: el Supervisor del departamento `evolucion` del trío gana sus nueve reglas (`tools/estudio-dashboards/reglas/evolucion.json`) — radio: herramienta (reglas nuevas de un Supervisor del trío, rama `evolucion/f2-sombra`), sin modelo, prompt, skill, ruteo ni `gates.json`

- **Cambio**: `tools/estudio-dashboards/reglas/evolucion.json`, departamento `evolucion`, versión 1, huella
  `sha256:bc148d2e9d6bc7d79bd112ebcb5fdf9b8579e5aba24defda804b517113393f0f`. Son nueve gates con runner `chequeo`; el
  código está en `tools/estudio-dashboards/src/evolucion/trio/chequeos.ts`, sobre `creaSupervisor` del trío:
  - infirmables: `esquema`, `sin_codigo` y `sin_datos_personales` (además, el código las exige aunque la config diga otra
    cosa);
  - las demás: `solo_lo_suyo`, `precondiciones`, `radio_impacto`, `sin_conflicto`, `benchmark_paquete` y `sombra_cliente`.

  El Supervisor recalcula todo de su lado. Lee la cápsula del disco y la compara con la que quedó en el libro del cliente,
  y lee el gene del paquete, el catálogo, la historia y el set de referencia. Lo que diga el Ejecutor no cuenta.
- **Motivo**: que a la persona que aprueba no le llegue una cápsula que:
  - trae código o datos personales;
  - no es la que se propuso;
  - su gene no está firmado, o no cumple sus precondiciones;
  - contradice otra activa;
  - cambia una respuesta esperada del paquete, o una vuelta que el cliente ya aplicó;
  - pasa del tope de radio del cliente sin que lo vea el laboratorio.

  Aprobar sigue siendo de una persona, sobre la huella exacta. Aprobar no es activar: eso es la fase 3, con la aprobación
  vigente (RF-15, RF-17).
- **Medido** el 2026-12-27, sobre el árbol de la rama:
  - **La suite del Estudio**: 83 pruebas, 82 en verde y 1 que se salta sin los CSV de `.datos/`. Las de la fase 2 son
    `pruebas/evolucion-sombra.ts` (8) y `pruebas/evolucion-trio.ts` (11). Con el gene firmado en una copia por un
    firmante de prueba, el trío en proceso da esto:
    - la cápsula buena pasa los nueve gates, con el radio en la evidencia;
    - la del revés cae en `benchmark_paquete` (12 respuestas del set);
    - la que cambia una vuelta aplicada por el cliente cae en `sombra_cliente`, aunque el set no la vea;
    - sobre el tope del admin, escala al laboratorio en 1 intento;
    - un tope del admin mayor que el del paquete se rechaza, y queda el del paquete;
    - un término con un nombre cae en `sin_datos_personales`, y la evidencia dice «NOMBRE», no el nombre;
    - sin detector, ese gate queda «no ejecutable» y el veredicto es rechazo;
    - una `capsula.json` distinta de la del libro cae en `esquema`;
    - un archivo de más en el workspace cae en `solo_lo_suyo`.
  - **Contrapruebas**: 13 cerrojos quitados del `dist`, uno por uno. Cada uno pone la suite en rojo.
  - **El gene del repo tal cual** (sin firma, TAR-5): el Supervisor rechaza en `esquema`.
  - **El banco de `sin_datos_personales`** (`pruebas/_banco-personales.ts`), escrito antes de correr los detectores:
    detecta los 16 personales y da 2 falsos positivos declarados.
  - **En el lienzo** (navegador, almacén aislado), una corrección real deja ver la cápsula, el veredicto, el radio y los
    tres gates que fallan.
- **Lo que esta entrada aprueba**: las nueve reglas como reglas del Supervisor del departamento `evolucion`, en el
  laboratorio: golfo_norte, datos ficticios, el trío en un solo proceso y nada que cambie la conducta del agente.
- **Lo que esta entrada NO aprueba**:
  - activar una cápsula, es decir, que el agente cambie su plan por ella: es la fase 3;
  - firmar el gene `sustituye-metrica@1`: es TAR-5, con su propia huella;
  - un motor con modelo para este departamento, que pediría su prompt, su clase de ruteo (C8) y otro CDC;
  - apagar una regla infirmable;
  - usar el departamento con un cliente real: antes va la AISIA de la historia del cliente.
- **Riesgo**:
  - `sin_datos_personales` hereda los límites de `anonimiza`, afinado para tickets de SAP. Un nombre poco común, en
    minúsculas y sin contexto pasa, y está declarado en el banco. Los nombres de lugar o de categoría con mayúscula
    («Monterrey Centro») salen como nombre y tumban la cápsula, que es el lado seguro.
  - `radio_impacto` cuenta tableros de la base del laboratorio y alertas que hoy no se leen de un almacén.
  - El libro es tamper-evident, no tamper-proof: borrar la última fila solo se nota contra un ancla que todavía no se
    guarda en ningún lado.
- **Gate aplicado**:
  - diff revisado ☑;
  - contrapruebas ☑: 13, cada una en rojo;
  - regresión ☑: capa A, `npm run regresion`, 212/212. La capa B no la corre el agente, y estas reglas no tocan ningún
    skill, prompt ni modelo;
  - `npm run verify:gobernanza` 181/181 ☑;
  - `taskset -c 0-3 npm run validate` tras el commit `e8587a50` ☑: 44/44 gates activos en verde (13 inactivos
    declarados, que no cuentan), con `prueba:tools` y la suite del Estudio en 82; árbol `c10e345e9d56`;
  - aprobación humana ☐.
- **Aprobado por**: (lo escribe el laboratorio al firmar)
