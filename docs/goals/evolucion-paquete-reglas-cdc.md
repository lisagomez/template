# Propuesta de CDC: las reglas del Supervisor del departamento `evolucion-paquete` (spec 022, TAR-21)

> **Firmada el 2026-12-27 por el laboratorio, con capa A.** La entrada firmada está al final de
> `.claude/gobernanza/BITACORA-CDC.md`, y vale la de allí. Este documento queda como evidencia del borrador: aquí la
> casilla y la firma siguen vacías a propósito.
>
> La firma la escribió el laboratorio con sus propios comandos. El agente no escribe «Aprobado por» ni marca la
> aprobación humana.

## Lo que se firmaría

### 2026-12-27 — estudio-dashboards: el Supervisor del departamento `evolucion-paquete` del trío gana sus seis reglas, las de la regla de tres (`tools/estudio-dashboards/reglas/evolucion-paquete.json`) — radio: herramienta (reglas nuevas de un Supervisor del trío y la migración 011 de la plataforma, rama `evolucion/f5-regla-de-tres`), sin modelo, prompt, skill, ruteo ni `gates.json`

- **Cambio**: `tools/estudio-dashboards/reglas/evolucion-paquete.json`, departamento `evolucion-paquete`, versión 1, huella
  `sha256:b27d542a3c0b20dc693fd52b6e3ba199b22762759221d8690e47655f482fdcf3`. Son seis gates con runner `chequeo`; el
  código está en `tools/estudio-dashboards/src/evolucion/trio/paquete-chequeos.ts`, sobre `creaSupervisor` del trío:
  - infirmables: `esquema`, `sin_codigo` y `sin_datos_personales` (además, el código las exige aunque la config diga otra
    cosa);
  - las demás: `solo_lo_suyo`, `tres_clientes` y `benchmark_paquete`.

  El Supervisor recalcula de su lado. Vuelve a pedirles la evidencia a las capas y exige que la propuesta sea la que
  arman ahora; vuelve a leer el conteo central de la plataforma. Lo que diga el Ejecutor no cuenta.

  Va con lo que estas reglas juzgan:
  - la migración `tools/plataforma/migraciones/011_capsulas_verificadas.sql`: el conteo de solo un número, sin tenants
    de baja ni evidencias caducadas;
  - el departamento y su motor determinista (`trio/paquete.ts`);
  - la evidencia anonimizada en la capa (`nucleo/paquete.ts`);
  - el aviso del activador al conteo central (`trio/activa.ts`).
- **Motivo**: RF-8. Cuando tres clientes distintos tienen verificada una cápsula equivalente, se le propone al
  laboratorio subirla a gene del paquete, con la evidencia de cada uno anonimizada. Estas reglas deciden qué propuesta
  le llega. No debe llegar una que:
  - trae código;
  - trae datos personales de los usuarios de un cliente;
  - no es la que dan las capas;
  - no reúne tres clientes en la evidencia y en el conteo central;
  - cambia una respuesta esperada del set del paquete.

  Aprobar sigue siendo de una persona, sobre la huella exacta. Aprobar no es aplicar: con la aprobación vigente, la
  declaración entra a `genes/paquete/` sin firma, por PR, y se aplica cuando el laboratorio la firme.
- **Medido** el 2026-12-27, sobre el árbol de la rama:
  - **La prueba de la fase**, `tools/plataforma/pruebas/evolucion-regla-de-tres.ts` (6), va de punta a punta. Vive en
    la plataforma, que ya depende del Estudio. Tres clientes dummy activan la cápsula por el trío de la evolución, y cada
    activación avisa al conteo real de la plataforma en PGlite. Con eso:
    - la propuesta pasa los seis gates, con tres seudónimos distintos y una aplicación por término;
    - ni el nombre que dijo una persona ni quiénes son los clientes salen en la propuesta;
    - con una capa que no anonimiza, no hay propuesta, y tampoco con una sin sal para el seudónimo;
    - con dos clientes, o con un tercero que revirtió, no se cumple;
    - una evidencia alterada cae en `esquema`; un nombre en un término, en `sin_datos_personales`, y la evidencia dice
      «NOMBRE», no el nombre;
    - dos evidencias del mismo cliente, o un conteo central que bajó, caen en `tres_clientes`;
    - una aplicación al revés cae en `benchmark_paquete` (12 respuestas del set);
    - sin detector, `sin_datos_personales` queda «no ejecutable»;
    - con el gene sin firma cae `esquema`;
    - sin la aprobación vigente, la propuesta no entra a `genes/paquete/`, y un byte cambiado la revoca;
    - lo que entra es la declaración con cuántos clientes la verificaron, sin sus evidencias.
  - **Las suites enteras**: la del Estudio sigue en 100 pruebas (99 en verde y 1 que se salta sin los CSV de `.datos/`);
    la de la plataforma da 229, todas en verde.
  - **La migración 011** (`tools/plataforma/pruebas/capsulas-verificadas.ts`, 2): cuenta clientes por su última marca.
    No cuentan un tenant de baja ni una evidencia caducada. Como superficie, la función da un número y el grafo enseña
    solo lo del tenant.
  - **Contrapruebas**: 24 cerrojos quitados del `dist` del Estudio y 3 de la migración, uno por uno. Cada uno pone su
    suite en rojo.
- **Lo que esta entrada aprueba**: las seis reglas como reglas del Supervisor del departamento `evolucion-paquete`, en
  el laboratorio: clientes dummy, datos ficticios, el trío en un solo proceso y el plano de control en PGlite.
- **Lo que esta entrada NO aprueba**:
  - aplicar una declaración del paquete a los clientes: lleva la firma del laboratorio sobre cada una, y el lienzo
    todavía no las lee;
  - aplicar la migración 011 en una base real: va aparte;
  - un motor con modelo para este departamento;
  - apagar una regla infirmable;
  - usar la regla de tres con clientes reales: antes van la AISIA de la historia del cliente y la de la evidencia que
    sale de su capa.
- **Riesgo**:
  - **La evidencia no lleva la instrucción de la persona.** Se midió que `anonimiza` deja pasar un dato de salud
    («paciente con diagnóstico de diabetes» sale como `entra`). Ese dato sería de un tercero que no firmó: no es
    firmable (límite de C5), así que se rediseñó para no sacarlo de la capa.
  - El término sí sale, pasado por el anonimizador de la capa. Antes ya pasó `sin_datos_personales` en el Supervisor
    de `evolucion`, que hereda los límites del banco de la fase 2.
  - El seudónimo distingue clientes por clave con una sal secreta de cada capa: con la lista de clientes no se
    recalcula. Quien tenga la sal de una capa sí puede reconocer a ese cliente; la sal no sale de la capa.
  - A `genes/paquete/`, que va al repo, entra la declaración sin evidencias. Las evidencias se quedan en el workspace
    del trío del laboratorio, que en el laboratorio vive en un temporal.
  - El conteo central confía en lo que avisan las capas: una capa que mienta sobre su ok cuenta. La evidencia que
    pide el departamento es la segunda mitad del cerrojo.
- **Gate aplicado**:
  - diff revisado ☑;
  - contrapruebas ☑: 27, cada una en rojo;
  - regresión ☑: capa A, `npm run regresion`, 212/212. La capa B no la corre el agente, y estas reglas no tocan
    ningún skill, prompt ni modelo;
  - `npm run verify:gobernanza` 181/181 ☑;
  - `taskset -c 0-3 npm run validate` tras el commit `ad3ccf6a` ☑: 44/44 gates activos en verde (13 inactivos
    declarados, que no cuentan), con `prueba:tools` en 99 del Estudio y 229 de la plataforma; árbol `6b7d968380e5`;
  - aprobación humana ☐.
- **Aprobado por**: (lo escribe el laboratorio al firmar)
