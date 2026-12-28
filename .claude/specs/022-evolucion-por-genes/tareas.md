# Tareas 022 — Evolución por genes y cápsulas

> Aprobadas el 2026-12-26 junto con el plan. Cada tarea dice cuándo está hecha. Una casilla se marca solo con la
> evidencia a la vista: la prueba en verde, el commit o la entrada firmada. Las rutas sin prefijo son de
> `tools/estudio-dashboards/`.

## Fase 0 — Spec, plan y dudas (sin código)

- [x] **TAR-1 · Spec aprobada** por el laboratorio, con sus dudas abiertas cerradas o declaradas. Las cuatro primeras
      se cerraron el 2026-12-26; quedan tres declaradas (mínimo de historia, tope del paquete, credencial de quien
      aprueba). Hecho cuando: la cabecera dice «aprobada» con fecha. → Aprobada el 2026-12-26 («si»).
- [x] **TAR-2 · Plan y tareas** aprobados. Hecho cuando: la cabecera de `plan.md` dice «aprobado» con fecha. → Aprobados
      el 2026-12-26 («si»).

## Fase 1 — Formatos y su verificador

- [x] **TAR-3 · Esquemas del gene, la cápsula y el evento** (RF-1, RF-14, RF-20), en `src/evolucion/nucleo/`, sin
      importar nada del Estudio. Hecho cuando: las siembras se rechazan (código dentro, operación desconocida, código de
      razón libre, estrategia `innovate`, parámetro sin declarar) y sus controles pasan. → `pruebas/evolucion-formatos.ts`
      en verde el 2026-12-26: 9 siembras del gene y 10 de la cápsula, cada una por su motivo. Contrapruebas sobre el
      `dist`: quitar el filtro de SQL, el cerrojo de RF-23, la comprobación de la firma o romper el export `./evolucion`
      pone la suite en rojo.
- [x] **TAR-4 · Clave de equivalencia** (RF-19). Hecho cuando: misma clave para dos clientes con el mismo gene, código y
      entidad; distinta si cambia cualquiera de los tres; el término del cliente no la mueve. → La misma suite, en verde
      el 2026-12-26.
- [x] **TAR-5 · El gene `sustituye-metrica@1`** y la prueba que carga todos los genes de `genes/`. Hecho cuando: la
      prueba corre en `npm run prueba:tools -- estudio-dashboards` y el laboratorio firmó el gene. → El laboratorio lo
      firmó el 2026-12-27 con su propio comando, sobre la huella
      `sha256:52ffba46a866d106eab5ce253e2bc52cec38a2689739acab4f2da4dd129cf023`, la misma desde la fase 1. `huella:gene` dice
      «vigente». Con el gene del repo tal cual, el Supervisor aprueba la cápsula buena; a
      una copia sin firma la rechaza en `esquema`.

## Fase 2 — La cápsula pasa o no pasa (criterio 2 de la spec)

- [x] **TAR-6 · Historia de golfo_norte**: una corrida del set de referencia v3 que guarde las vueltas (instrucción, plan
      y si salió bien). Hecho cuando: existe y su costo está anotado (la última corrida comparable costó US$0.044).
      → 2026-12-27: **30 vueltas, no 100**. Solo la partición de desarrollo: la retenida (70) se mide a ciegas y guardar
      sus planes la quemaba. El benchmark del paquete sí cubre las 100, porque lee lo esperado del set y no llama al
      modelo. `mide.mjs --solo desarrollo --vueltas`, nivel voz (`anthropic/claude-haiku-5.5-20261007`): 30/30 bien,
      **US$0.0130**, libro de gasto en US$1.6668 de 2. `laboratorio/historia.mjs` la pasa al libro de la capa del
      laboratorio (`laboratorio/capa/local/golfo_norte/evolucion/historia.jsonl`), encadenada.
- [x] **TAR-7 · Libro de la capa** (RF-2, RF-3, RF-13): eventos encadenados con dos fechas, uno por cliente. Hecho cuando:
      editar o borrar un evento rompe la verificación, y nada se escribe fuera del directorio del cliente. →
      `pruebas/evolucion-sombra.ts` en verde el 2026-12-27. Editar el actor, borrar la de en medio o reordenar rompen la
      cadena, y con la cadena rota no se agrega nada. Borrar la ÚLTIMA solo se nota contra un ancla guardada fuera
      (tamper-evident, como la cadena de Soporte SAP). Nada sale de `<raiz>/<región>/<cliente>/evolucion/`, y una cápsula
      de otro cliente no entra.
- [x] **TAR-8 · Acción `corregir` en la app**, con el selector de código de razón (RF-2, RF-14). Hecho cuando: una
      corrección de `ventas_brutas` a `ventas_netas` en golfo_norte deja la cápsula candidata y abre la solicitud en el
      trío. → `pruebas/evolucion-trio.ts` en verde el 2026-12-27: sale la cápsula `sustituye-metrica@1` con el término
      «ventas» tomado de la instrucción, y la solicitud queda en revisión con una tarea. Una corrección que no cambiaría
      su propia vuelta, porque la persona nombró la métrica, no sale. En el lienzo (navegador, almacén aislado, 2
      instrucciones, US$0.0013) la corrección enseña la cápsula, el veredicto y el radio.
- [x] **TAR-9 · Departamento, motor y chequeos** con `reglas/evolucion.json` (RF-4 a RF-7, RF-21, RF-22). Hecho cuando:
      la cápsula buena sale aprobada por el Supervisor con el radio en su evidencia; una que cambia una respuesta
      esperada del set sale rechazada; una sobre el tope escala sin otro intento; un tope del admin mayor que el del
      paquete se rechaza. → La misma suite, en verde el 2026-12-27, con el gene firmado en una COPIA por un firmante de
      prueba. La buena pasa los 9 gates («métricas 1, tableros 0, procesos 0, vueltas 1; tope 1/5/3/30»). La del revés cae
      en el benchmark (12 respuestas). La que cambia una vuelta que el cliente aplicó cae en la sombra aunque el set no
      la vea. Con el tope del admin en 0 vueltas escala al laboratorio en 1 intento, y un tope del admin de 50 tableros se
      rechaza y queda el del paquete. Con el gene del repo tal cual (sin firma), el Supervisor rechaza. Contrapruebas sobre
      el `dist`: 13 cerrojos quitados, uno por uno, y cada uno pone la suite en rojo.
- [x] **TAR-10 · Banco de `sin_datos_personales`** para términos de tablero, escrito antes de correr los detectores.
      Hecho cuando: el banco y su resultado están en las pruebas, con lo que pasa sin detectarse declarado. →
      `pruebas/_banco-personales.ts` (30 textos) contra `anonimiza` de Soporte SAP, el 2026-12-27. Detecta los 16
      personales. Da dos falsos positivos declarados: «Monterrey Centro» y «Lácteos y Frescos» salen como NOMBRE, y la
      cápsula se rechaza, que es el lado seguro. Una entrada agregada después de la primera corrida pasa sin detectarse,
      también declarada: un nombre poco común, en minúsculas y sin contexto. La evidencia nombra el tipo, nunca el dato;
      sin detector, el gate no se ejecuta y es rechazo.
- [x] **TAR-11 · CDC de `reglas/evolucion.json`**, propuesta fuera de la bitácora. Hecho cuando: el laboratorio la firmó
      y la entrada está en `BITACORA-CDC.md`. → El laboratorio la firmó el 2026-12-27, con capa A. Marcó la casilla y
      escribió la firma en la propuesta con sus propios comandos, y la anexó a la bitácora; la entrada anexada es idéntica
      a la firmada (`cmp`). El borrador queda en `docs/goals/evolucion-reglas-cdc.md`.

## Fase 3 — Activar y que se note (lo que la vuelve funcional)

- [x] **TAR-12 · Activador** (RF-15, RF-17). Hecho cuando: con la aprobación vigente la cápsula entra como versión n+1;
      con un byte cambiado después de aprobar no entra y lo dice. → `pruebas/evolucion-activa.ts` en verde el 2026-12-27.
      Sin aprobación no entra. Con ella entra como la versión 1, con `aprobacion` y `activacion` en el libro y quien
      aprobó leído de la traza del trío. Un espacio agregado a `capsula.json` después de aprobar la deja «revocada»: no
      entra y dice «RF-17: la cápsula cambió después de aprobarla». La activación vuelve a mirar: un nombre en lugar de
      seudónimo, otra cápsula que la que vio la persona, otro libro u otro cliente, `harden` con un gene de mejora y una
      cápsula que contradice otra activa no entran.
- [x] **TAR-13 · `ajustaPlan` en el Estudio** y su uso desde la app. Hecho cuando: con el modelo simulado, la misma
      instrucción en golfo_norte sale con `ventas_netas` a la primera; sin el gancho, el Estudio da lo mismo que hoy
      (sus pruebas siguen en verde). → La misma suite, el 2026-12-27, con un modelo doble que siempre entiende «ventas»
      como brutas. Con la cápsula activa sale `ventas_netas` con una sola llamada al modelo, y el título y el texto dicen
      «Ventas netas». Sin gancho, y con la capa vacía, sale lo mismo que antes. Si el plan ajustado no valida, queda el
      del modelo y la vuelta lo dice, sin otra llamada. Las 13 pruebas del agente siguen en verde. La app pasa la capa
      vigente en cada instrucción de golfo_norte.
- [x] **TAR-14 · Revertir** (RF-16). Hecho cuando: revertir escribe la versión n+2, la instrucción vuelve a salir como
      antes y ningún evento anterior se borró. → La misma suite, el 2026-12-27. La activación es la versión 1 y revertir
      escribe la 2. Los tres eventos de antes siguen idénticos y la cadena verifica. La instrucción sale igual que antes
      de activar, en plan y en texto, y la versión 1 se sigue leyendo del libro. Una cápsula revertida no vuelve con la
      misma aprobación: se propone otra vez.
- [x] **TAR-15 · Gene contra cápsula** (caso límite). Hecho cuando: con un gene del paquete que contradice una cápsula
      vigente, gana la del cliente y el conflicto queda en el libro. → La misma suite, el 2026-12-27, con un gene del
      paquete `ventas_netas→ventas_brutas` contra la cápsula `ventas_brutas→ventas_netas`. Sin la cápsula, el gene se
      aplica (control). Con ella, el gene no se le aplica a golfo_norte y la cápsula sí, y el libro asienta un evento
      `conflicto` con «gana» la cápsula. Leer la capa otra vez no lo duplica.
      Contrapruebas de la fase sobre el `dist`: 19 cerrojos quitados, uno por uno, y cada uno pone la suite en rojo.
      **En el lienzo** (navegador, almacén aislado, 5 llamadas al modelo de voz, US$0.00389, gasto autorizado por el
      laboratorio), el ciclo entero:
      - el modelo ya entiende «ventas» como ventas netas, y con «facturación» responde sin métrica: el recorrido usó «lo
        vendido», que en golfo_norte quiere decir ventas brutas;
      - la corrección pasó los 9 gates (radio 1/2/0/1) y «Aprobar y activar» la dejó en la versión 1;
      - la misma instrucción salió con ventas brutas a la primera, con la nota de la capa;
      - «Revertir» dejó la versión 2 y la instrucción volvió a ventas netas, sin nota;
      - el libro quedó con propuesta, aprobación, activación y reversión, y la cadena verifica.

      El navegador cazó un error que las pruebas no veían: la app exigía el prefijo `sha256:` en la huella del trío, y
      el trío no lo pone. Ahora la app valida con `RE_HUELLA_TRIO` y `RE_TAREA_TRIO`, que la suite compara con lo que
      devuelve el trío.

## Fase 4 — Estrategia y recurrencia

- [x] **TAR-16 · `harden` y `balanced`** (RF-9, RF-10, RF-20). Hecho cuando: en `harden` una cápsula que no es de
      reparación no crea tarea; un cliente sin estrategia se trata como `balanced`. → `pruebas/evolucion-estrategia.ts`
      en verde el 2026-12-27, con una copia del gene de categoría mejora. En `harden` no crea tarea y queda registrada
      con «RF-9»; la de reparación sí la crea (control). Sin estrategia declarada es `balanced` y la de mejora crea su
      tarea. Una estrategia que no es de las dos, como `innovate`, se rechaza con «RF-20» y no anota nada: antes
      tumbaba la solicitud con un error. La estrategia la declara el cliente en su capa (`estrategia.json`); sin
      archivo es `balanced`, y un archivo ilegible no se adivina. El trío la lee al proponer y el activador al activar.
- [x] **TAR-17 · Recurrencia a una persona** (RF-11, criterio 4 de la spec). Hecho cuando: el mismo código sobre la misma
      entidad, después de activar la cápsula que lo atendía, deja la solicitud en pregunta a una persona y no crea otra
      cápsula. → La misma suite, el 2026-12-27. La solicitud queda en `recurrencia` con la pregunta y sin tareas. El libro
      solo gana una escalada sobre la cápsula activa, que cita a la candidata. La candidata no entra como cápsula, la
      capa sigue en su versión y la misma corrección no escala dos veces. Las recurrencias cuentan para el tope del día.
- [x] **TAR-18 · Sin gene, no activable** (RF-23). Hecho cuando: una corrección `filtro_equivocado` queda registrada como
      no activable y la capa no cambia. → La misma suite, el 2026-12-27, con una cápsula activa. La corrección queda
      como propuesta y rechazo con «RF-23», sin tarea. La capa conserva su versión y sus cápsulas activas, y el plan
      sale igual que antes.
      Contrapruebas de la fase sobre el `dist`: 9 cerrojos quitados, uno por uno, y cada uno pone la suite en rojo.
      En el lienzo, sin llave del modelo y sin gasto, la capa enseña la estrategia declarada: `harden`, «inválida», y
      sin panel en `balanced` sin cápsulas.

## Fase 5 — La regla de tres (criterio 3 de la spec)

- [x] **TAR-19 · Migración 011 de la plataforma**: `capsula_verificada` y la función de solo conteos (RF-18). Hecho
      cuando: en el PGlite del laboratorio la función da el número de clientes y nada más, un cliente de baja no cuenta y
      una evidencia caducada tampoco. → `tools/plataforma/pruebas/capsulas-verificadas.ts` en verde el 2026-12-27, con
      los cinco tenants sintéticos:
      - cuenta clientes distintos por su última marca: revertir la saca y volver a verificar la regresa;
      - como superficie de un tenant, la función da una fila con una columna y el grafo enseña solo sus marcas;
      - un tenant de baja no cuenta desde su fecha, y una baja programada cuenta hasta ella;
      - una evidencia caducada no cuenta, y la que caduca mañana todavía sí;
      - las marcas entran a la cadena del grafo, y una clave con texto, un tenant inexistente o uno de baja se rechazan.

      Contrapruebas sobre la migración: quitar la baja, quitar la caducidad o contar todas las marcas en vez de la
      última ponen la suite en rojo.
- [x] **TAR-20 · Departamento `evolucion-paquete`** y su juego de reglas (RF-8). Hecho cuando: tres clientes dummy con la
      misma clave producen un gene propuesto con tres evidencias anonimizadas en la capa; con una capa que no anonimiza,
      no hay propuesta. → `tools/plataforma/pruebas/evolucion-regla-de-tres.ts` en verde el 2026-12-27, de punta a punta
      (vive en la plataforma, que ya depende del Estudio: del otro lado quedaban en ciclo). Tres clientes dummy
      activan la cápsula por el trío de la evolución, y cada activación avisa al conteo real de la plataforma en PGlite.
      El Supervisor de `evolucion-paquete` aprueba la propuesta en sus 6 gates. La propuesta trae:
      - tres seudónimos distintos;
      - ni el nombre que dijo una persona ni quiénes son los clientes;
      - una aplicación por término (con «ventas» y «lo vendido», dos).

      Si una capa no anonimiza, no hay propuesta («RF-8 y C4»). Con dos clientes, o con un tercero que revirtió, no se
      cumple. Sin la aprobación vigente, la propuesta no entra a `genes/paquete/`, y un byte cambiado la revoca. La
      instrucción de la persona no viaja en la evidencia: minimizar (ver `plan.md`). El seudónimo lleva la sal secreta de
      la capa, y a `genes/paquete/` entra la declaración sin las evidencias. Contrapruebas sobre el `dist`: 24 cerrojos
      quitados, uno por uno, y cada uno pone la suite en rojo.
- [x] **TAR-21 · CDC de `reglas/evolucion-paquete.json`**. Hecho cuando: firmado y en la bitácora. → El laboratorio la
      firmó el 2026-12-27, con capa A. Marcó la casilla y escribió la firma en la propuesta con sus propios comandos, y la
      anexó a la bitácora; la entrada anexada es idéntica a la firmada (`cmp`), y la bitácora queda con 89 de 89 entradas
      firmadas. El borrador queda en `docs/goals/evolucion-paquete-reglas-cdc.md`.

## Fase 6 — Hermes

- [x] **TAR-22 · Propuesta por A2A** de una vertical simulada (RF-12). Hecho cuando: pasa por las mismas reglas que una
      corrección, y la prueba no encuentra ninguna escritura hacia la vertical. → `pruebas/evolucion-hermes.ts` (5), en
      verde el 2026-12-27. La vertical es un cliente A2A real contra la puerta `trio/hermes.ts`, en 127.0.0.1, y verifica
      la Agent Card firmada antes de delegar. Lo que comprueba:
      - **las mismas reglas:** seis cápsulas salen igual por la puerta que por el camino de la app (rechazo de entrada,
        estado, gates y libro);
      - **lo que la vertical no hace:** no aprueba, ni con una credencial emitida de más; no responde la pregunta de
        RF-11; no propone en nombre de una persona, de otro cliente ni a otro departamento, y no ve lo ajeno;
      - **su tope:** 2 al día, y la persona sigue pudiendo proponer;
      - **quién aprueba:** una persona aprueba, activa y revierte lo que propuso la vertical;
      - **ninguna escritura hacia la vertical:** su casa (`HOME` y `HERMES_HOME` en un temporal) queda igual archivo
        por archivo, no hay conexiones de salida, y el código no tiene ruta hacia ella.

      Contrapruebas sobre el `dist`: 10 cerrojos quitados, uno por uno, y cada uno pone la suite en rojo.

## Cierre

- [x] **TAR-23 · `validate` completo** en la rama, después del último commit. Hecho cuando: su salida está en el PR.
      → Corrido el 2026-12-27 sobre el último commit de `evolucion/f6-hermes`; su salida está en la descripción del PR de
      la fase 6.
- [x] **TAR-24 · La spec al día** en el mismo PR: estado en la cabecera, notas fechadas y lo que cambió. Hecho cuando: el
      PR la incluye. → La cabecera de `spec.md` dice «construida en el laboratorio», con lo que no está hecho; hay una
      nota fechada en sus criterios de finalización, y `plan.md` cierra con lo que cambió al construir la fase 6.
