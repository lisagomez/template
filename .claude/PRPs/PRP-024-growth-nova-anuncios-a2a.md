# PRP-024: El análisis de anuncios de Growth NOVA como skills A2A de solo lectura, por inquilino, en loopback

> **Estado**: APROBADO por el laboratorio el 2026-12-05, con estas respuestas a sus preguntas: (1) anotar la entrega
> cuenta como solo lectura; (2) se respaldan solo `gn_entregas` y `gn_constancias`, que no tienen contenido (el
> 2026-12-06 lo cambió: la base no se respalda; ver Modelo de datos); (3) los
> tamaños sintéticos propuestos; (4) `./obs` se exporta desde la plataforma. Al aprobarlo pidió el glosario de términos
> de Meta alineado con la medición (RF-129 a RF-132 de la spec 019), que entra en las fases 2 y 3.
> **Fecha**: 2026-12-05
> **Proyecto**: Growth NOVA (`tools/growth-nova`), con un cambio sin conducta nueva en `tools/trio` y, si se decide,
> otro en `tools/plataforma`
> **Spec**: no hay una nueva. El QUÉ del análisis está cerrado en la spec 019, enmienda del 2026-12-04 (RF-97 a
> RF-105, `.claude/specs/019-plataforma-t25/spec.md`), y el QUÉ de cómo se expone está en las decisiones D-6 y D-7 de
> la AISIA de datos reales (`.claude/gobernanza/AISIA-growth-nova-anuncios.md`, **firmada el 2026-12-12**). Este
> PRP cierra el CÓMO y no re-litiga ninguno de los dos.
> **CDC aplicable**: **no**. No cambia modelo, skill de `.claude/skills/`, prompt, plantilla, `settings.json`,
> `.mcp.json` ni `.claude/gates.json`. Las tres skills nuevas son entradas del contrato, deterministas y sin modelo,
> como las cuatro que ya tiene Growth NOVA, que entraron sin CDC. **Pasa a ser CDC (C1)** si el paquete que sale
> lleva instrucciones dirigidas a un modelo (AISIA §4), si se agrega la regla de `settings.json` que se recomienda en
> el C3, o si la medición del p95 se vuelve un gate de `gates.json`.
> **Relación con el PRP-020, fase 17**: no la desbloquea ni la sustituye. La fase 17 lleva el análisis a la plataforma
> (índice por tenant, ajustes, conversación) y sigue bloqueada. Aquí el análisis queda en el agente A2A propio de
> Growth NOVA, en `127.0.0.1`, como pide D-7. Cuando llegue la fase 17, estas skills ya son parte del contrato único
> con el que Growth NOVA entra al índice (RF-1).
> **Dos niveles (2026-12-05, a pedido del laboratorio)**: cada dato se guarda con su agencia y su workspace (el cliente
> de esa agencia), para que B2B2C con workspaces no obligue a migrar datos reales después. En este PRP, «inquilino» es
> el workspace: el que nombra el token. Operar varios workspaces con datos reales, la vista de cartera de la agencia,
> los roles por workspace, el acceso del cliente y el cobro se definen en una enmienda de la spec 019, no aquí.

---

## Objetivo

Que el agente A2A de Growth NOVA corra, en `127.0.0.1` y sin modelo, los tres análisis de anuncios (componentes,
prueba A/B y conciliación de ventas con ROAS de equilibrio) como skills de solo lectura. Cada workspace (el cliente
de una agencia de marca blanca) lee solo sus lotes, guardados con RLS forzada en dos niveles: agencia y workspace. Cada resultado entregado queda en un registro con las huellas
de lo que lo produjo, y `verifica` lo reproduce. Las trazas no llevan contenido, y la latencia de punta a punta está
medida.

## Por Qué

| Problema | Solución |
|----------|----------|
| D-7 decidió que el análisis lo corre el agente A2A, y esas skills no existen. Hoy el análisis solo corre con `dist/creativos/cli.js`, que imprime las cifras en la terminal con `console.table` | Tres skills del contrato, de solo lectura, en el agente A2A en loopback. El CLI del laboratorio pide y guarda el paquete sin imprimir cifras |
| Dos filas del C3 de la AISIA de datos reales dicen «por demostrar»: que un inquilino no lea el análisis de otro y que quien llama reciba solo agregados | Pruebas con sabotaje que las demuestran, para que el laboratorio firme sobre evidencia y no sobre la promesa |
| El agente A2A guarda todo en memoria (`AlmacenMemoria`). Con un cliente real, sus datos no tienen dónde vivir aislados ni cómo borrarse con constancia (AISIA §4, D-3) | Un almacén PGlite fuera del repo, con RLS forzada por inquilino y el mecanismo de `AlmacenPglite` del trío, y un borrado que se verifica buscando un canario |
| Si el cliente decide gasto con una cifra, hoy nadie puede decir qué export, qué margen y qué código la produjeron (apelación de la AISIA) | Un registro de entregas que solo se agrega: huellas del export, del registro, del margen, del código, versión y semilla → huella del resultado. `verifica` re-ejecuta y compara |
| Sin trazas ni medición, la latencia sería una cifra inventada (RNF-5) y no se sabría qué etapa pesa | Las trazas OTLP sin contenido de la plataforma, y el p95 medido de punta a punta y por etapa |

**Valor de negocio**: es una de las cuatro condiciones que la AISIA de datos reales pone antes del primer cliente
(«las skills A2A del análisis de anuncios construidas y probadas»). Las otras tres no son de código: la firma con
D-3 a D-5, el contrato con `/new-app` y la aceptación escrita del cliente. Una cifra con la que un cliente mueve su
gasto queda reproducible y defendible.

## Qué

> El comportamiento del análisis es el de RF-97 a RF-105, que ya cumplen `analizaComponentes`, `analizaPruebaAB` y
> `concilia` (#405, #406, #409). Este PRP no cambia ninguna cifra: las lleva por A2A con aislamiento, registro,
> trazas y medición.

### Criterios de Éxito

- [x] **Contrato**: `growth-nova.anuncios_componentes`, `growth-nova.anuncios_prueba_ab` y
  `growth-nova.anuncios_conciliacion` salen de `CONTRATO_GROWTH_NOVA` con `efecto: 'lee'` y aparecen en la Agent
  Card firmada (generada, no escrita a mano: la prueba de contrato tipo L15 lo vigila). Su entrada es solo la
  referencia al lote, validada con `z.strictObject`.
- [x] **Mismo resultado por A2A que directo**: para cada skill, la huella del artefacto A2A es igual a la de llamar
  `analiza*`/`concilia` directamente con el mismo lote. RF-97 a RF-105 siguen en verde a través del agente.
- [x] **Aislamiento en dos niveles (cierra una celda «por demostrar» del C3)**: el token del workspace A no lee un
  lote, una entrega ni una tarea de B (respuesta igual a «no existe»), por A2A y en la base, **también cuando A y B son
  de la misma agencia**, que es el caso peligroso: una agencia suele atender a competidores. Sabotajes en rojo: sin
  `app.agencia` o sin `app.espacio` la conexión no ve nada, y una fila con el workspace correcto y otra agencia, o al
  revés, la rechaza la RLS.
- [x] **Solo agregados (cierra la otra celda)**: se planta un canario en cada fila del export (nombre de campaña,
  gasto con céntimos únicos) y en el registro. El canario no aparece en ningún artefacto, traza, salida del CLI ni
  mensaje de error. Cada salida pasa por un esquema estricto antes de salir: lo que no está en el esquema no sale.
- [x] **Glosario de la entrega, alineado con la medición (RF-129 a RF-132)**:
  - cada campo de los esquemas de salida apunta a una entrada de `tools/glosario-meta` por su id (`purchase_roas`,
    `cost_per_result`, `break_even_roas`, `marketing_efficiency_ratio`, `action_report_time`, las ventanas, la regla
    de no mezclar configuraciones…), o se declara propio del análisis con su fórmula (la probabilidad de ser la
    mejor, la pérdida esperada, la contribución por cada mil);
  - el paquete lleva el glosario de los términos que usa, sacado de la entrada y no copiado: definición, cita
    literal, URL, fecha de consulta, versión de la API, clase (`meta`, `centro-de-ayuda`, `derivada`, `negocio`) y
    trampas;
  - `CITAS_*` de los tres análisis sale del glosario, no de copias, y una prueba lo vigila;
  - lo que Meta se atribuye se rotula «atribuido», y una prueba busca «incremental» en toda salida sin estudio con
    grupo de control y la exige ausente;
  - la huella del glosario va en el registro de entregas, porque una definición que cambia cambia la entrega.
- [x] **Un inquilino real abre solo el análisis**: con `ficticio: false`, la entrevista, los casos de uso, la
  estrategia y la siguiente decisión responden «no existe» aunque el token las traiga (sabotaje: el token las trae).
- [x] **Registro de entregas**: cada entrega deja las huellas del export y del registro (de los bytes tal como
  llegaron), la del margen (con llave), la versión, la huella del código, la versión de Node, la semilla y las
  muestras, y la huella del resultado. `verifica` re-ejecuta y coincide. Contrapruebas: otra semilla, otro margen o
  un byte cambiado en el código del kernel dan «no coincide». El rol del agente no puede editar ni borrar el registro.
- [x] **Borrado con constancia**: tras `borra --aplicar`, el canario del lote no aparece en ningún archivo de la base,
  WAL incluido. Queda una constancia con huellas y conteos, sin contenido, y la skill sobre ese lote responde «no
  existe».
- [x] **Trazas sin contenido**: cada pedido deja una traza con el árbol CLI → `invoke_agent` → `execute_tool` → lee
  lote → analiza → anota entrega. Las claves de atributo están dentro de una lista cerrada y hay 0 descartados.
  Contraprueba: un atributo con contenido pone la prueba en rojo.
- [x] **p95 medido**: p50, p95, máximo y n (n ≥ 40 por skill, sintéticos del tamaño declarado), de punta a punta
  desde el cliente y por etapa desde las trazas. Se mide aparte el arranque en frío y la memoria residente máxima, y
  todo va con máquina, fecha, versiones y método del percentil, en `tools/growth-nova/evidencia/` y en el README. No
  se inventa un umbral: lo fija el laboratorio al ver la cifra.
- [x] Nada escucha fuera de `127.0.0.1` (agente y colector), y `GROWTH_NOVA_HOME` dentro del repo se rechaza.
- [x] `npm run validate` completo tras el commit, y el revisor fresco (RNF-7) re-ejecuta pruebas y sabotajes de cero.

### Comportamiento Esperado (happy path)

1. El cliente baja su export de Meta con su acceso (D-2) y arma su registro de ventas con tres columnas. Da su margen
   por escrito, con la base en que lo calcula (D-4).
2. El laboratorio corre `growth-nova anuncios carga --inquilino <id> --tipo conciliacion --insights meta.json
   --registro ventas.json --accion <action_type> --margen 0.4 --base sin-iva --plazo-dias <D-3>`. El CLI valida con
   los lectores que ya existen (`leeVentasMeta`, `leeRegistro`, `leeComponentes`, `leePruebaAB`), y una mezcla de
   configuraciones de atribución se detiene aquí (RF-102). Guarda el lote bajo RLS e imprime solo la huella del lote
   y la de cada archivo, que el cliente puede comparar con `sha256sum`.
3. `growth-nova anuncios pide --inquilino <id> --skill conciliacion --lote <huella>` levanta el agente A2A en
   `127.0.0.1` con llaves efímeras. Pide con un token del inquilino que abre solo las tres skills. El agente lee el
   lote del inquilino del token y corre el kernel con la semilla y el margen del lote. Valida la salida contra el
   esquema de agregados, anota la entrega y responde.
4. El CLI escribe el paquete (cifras agregadas, veredicto, alcance y citas de Meta) en la carpeta del inquilino,
   fuera del repo. En pantalla solo imprime el estado, la entrega, la huella del resultado y la ruta, nunca una cifra.
5. El laboratorio entrega el paquete y el cliente lo consulta en el modelo que elija, con su cuenta (D-1).
6. Apelación: si el cliente manda otro export, se carga como lote nuevo con entrega nueva. Si pide borrar, `borra`
   lo hace con constancia. `verifica <entrega>` dice si la huella del resultado se reproduce.

### Fuera de alcance

- La entrevista, el Estratega 360, el expediente o los casos de uso con datos reales (la AISIA los deja fuera).
- Salir de `127.0.0.1`: pide IdP real, tareas persistidas del SDK y alta en el registro de la plataforma, además de
  gate humano y C3 de esa superficie (AISIA firmada, §2 bis).
- Llamar a Meta, usar un token de Meta o cablear un modelo de lenguaje.
- Mover el Orquestador del trío a PGlite: las skills del análisis responden en el acto y no lo usan.
- El índice, los ajustes y la conversación de la plataforma (PRP-020, fase 17).
- Un segundo cliente (revisión de la AISIA).
- Lo que hace de los dos niveles un producto B2B2C: un token o un rol que lea varios workspaces de una agencia (la
  vista de cartera), los roles por workspace, el acceso del cliente de la agencia y el cobro por workspace. Van en
  la enmienda de la spec 019.
- La regla `deny` de `settings.json` que se recomienda en el C3: es un CDC aparte.

---

## Contexto

### Referencias

- `.claude/gobernanza/AISIA-growth-nova-anuncios.md` (firmada el 2026-12-12): alcance, §2 bis (las dos celdas «por
  demostrar»), §4 (borrado, solo agregados, modo manual) y §5 (D-1 a D-7).
- `.claude/gobernanza/AISIA-growth-nova.md` (firmada el 2026-11-29): construir con sintéticos en loopback cabe en
  ella. Las condiciones para salir de loopback están en su §2 bis.
- `.claude/specs/019-plataforma-t25/spec.md`: RF-97 a RF-105 y RNF-5 a RNF-7 (medido o «por medir», cada control con
  su sabotaje, revisión independiente).
- `productos/growth-nova.json`: el contrato sigue pendiente (`/new-app`). `respaldo.inventario` está en `null`, el
  canal `a2a-local` nombra cuatro skills, la propuesta no menciona el análisis de anuncios y `terceros` está vacío,
  aunque `productos/CONCEPTO.md` §3 pone a Meta como ejemplo de tercero. Los cuatro se actualizan aquí. El análisis
  entra como **módulo de Growth NOVA**, no como producto aparte: lo compra la misma agencia, con la misma marca y el
  mismo dueño (`TPL-growth-nova`), y en el índice de la plataforma se enciende por workspace sin la entrevista.
- `tools/growth-nova/src/creativos/` (`componentes.ts`, `estudio-ab.ts`, `conciliacion.ts`): lectores, análisis,
  `ALCANCE_*`, `ADVERTENCIA_CORRELACIONAL` y `CITAS_*`.
- `tools/growth-nova/src/a2a/manejador.ts`, `src/laboratorio/a2a-local.ts` y `src/contrato.ts`: el manejador, el
  agente local con llaves efímeras y el contrato del que salen la Agent Card, el `tools/list` y el `--help`.
- `tools/growth-nova/src/marca/inquilinos.ts`: registro por inquilino. Un id que no está registrado es error.
- `tools/trio/src/pglite/index.ts` y `tools/trio/migraciones/propuesta-trio.sql`: `AlmacenPglite`, RLS forzada, rol
  sin bypass ni DELETE, `app.inquilino` por transacción. Las pruebas de sabotaje están en `tools/trio/pruebas/pglite.ts`.
- `tools/trio/src/a2a/servicio.ts`: el inquilino sale del token, la skill tiene que venir en el token, lo ajeno
  responde igual que lo que no existe, no hay `ListTasks`, y el `TaskStore` del SDK vive en memoria.
- `tools/plataforma/src/obs/traza.ts` y `colector.ts` (trazador OTLP sin dependencias, lista blanca en la fuente y en
  el colector) y `src/obs/errores.ts` (`errorVisible`, `forma`: el error como código y traza, sin datos).
- `tools/plataforma/src/fuentes/jira/desconecta.ts`: el patrón de borrar con constancia (conteos, sin contenido).
- `tools/growth-nova/pruebas/estructura.ts`: L1 (nada se reimplementa, lista `PIEZAS`) y L2 (el núcleo no importa
  `sinteticos/`).

### Qué se reutiliza, qué falta

| Pieza | De dónde | Cómo |
|---|---|---|
| Lectores y análisis (RF-97 a RF-105) | `growth-nova/src/creativos/` | tal cual, sin cambiar una cifra |
| Servicio A2A, tokens y Agent Card firmada | `trio/src/a2a/` | tal cual, vía `levantaA2A` |
| Aislamiento por inquilino en Postgres | `AlmacenPglite` del trío | se **extrae** su `en()` privado como helper exportado de `trio/./pglite` (por ejemplo `enInquilino(db, ajustes, rol, fn)`, que fija `app.inquilino` para el trío, y `app.agencia` y
`app.espacio` para el análisis). `AlmacenPglite` lo usa sin cambiar su conducta, y sus seis pruebas lo vigilan. El almacén del análisis lo usa con su propio rol |
| Trazas y colector | `plataforma/src/obs/` | `trazador` y `servidorColector` tal cual, con una lista cerrada de claves propia encima |
| Error visible sin datos | `plataforma/src/obs/errores.ts` | `errorVisible` para lo que imprime el CLI |
| Definiciones de Meta y de negocio | `tools/glosario-meta` (`entrada`, `GLOSARIO`; 439 entradas con cita, clase, vigencia y trampas) | tal cual: el glosario de la entrega se arma con `entrada(id)`, nunca con texto copiado |
| Huellas | `growth-nova/src/comun/huella.ts` | `huella` para resultados. Para archivos, sha256 de los bytes |
| Sintéticos con verdad plantada | `growth-nova/src/sinteticos/` (`creativos`, `estudio-ab`, `ventas`) | solo en pruebas y medición, nunca en el camino del inquilino real (L2) |
| Falta | — | migración y almacén del análisis, manejador de las tres skills, esquemas de salida, registro de entregas, CLI del laboratorio, medición |

`AlmacenPglite` implementa `AlmacenTrio` (tareas, eventos, aprobaciones y solicitudes del Orquestador), que no tiene
la forma de un lote ni de una entrega. Por eso se reusa su **mecanismo** y no su interfaz. La lista `PIEZAS` de L1
suma el helper del trío, `trazador`, `servidorColector` y `errorVisible`, así que la reutilización queda vigilada por
una prueba y no por una promesa.

### Decisiones de arquitectura

- **Una base PGlite del laboratorio** en `GROWTH_NOVA_HOME/base/` (fuera del repo, permisos 700), con RLS forzada por
  inquilino. Si `GROWTH_NOVA_HOME` resuelve dentro del repo, el CLI se niega a arrancar.
- **Dos niveles, agencia y workspace, desde el primer día.** Las tres tablas llevan `agencia` y `espacio`, y la RLS
  forzada exige los dos (`app.agencia` y `app.espacio`). El token del trío no cambia: su `tenant` nombra el workspace
  con un id opaco, y el registro de inquilinos dice a qué agencia pertenece. Los dos valores los fija el almacén a
  partir del token, nunca de la petición. `esquemaInquilinoGrowth` suma el id de la agencia; el nombre y la marca
  siguen siendo los de la agencia (marca blanca) y `cliente` es el de ese workspace. Ninguna política ni rol lee por
  agencia sola en este PRP.
- **Dos roles sin bypass y sin DELETE.** `growth_nova_analisis` es el agente: lee lotes no borrados y agrega
  entregas. `growth_nova_carga` es el CLI del laboratorio: carga lotes, vacía su contenido al borrar y deja
  constancia. El agente no puede escribir un lote, y nadie puede editar una entrega.
- **Se lee al cargar, no al pedir.** El lote guarda lo que devuelven los lectores, junto con sus parámetros de lectura
  (acción, dimensión, celda de control, `ausenteEsCero`), el margen y su base. La skill solo recibe la referencia al
  lote. Así RF-102 y RF-104 fallan en la carga, con su código, y nadie puede probar márgenes o lecturas al pedir hasta
  que salga el veredicto que quiere.
- **Semilla y muestras fijas por versión del contrato**, no como entrada de la skill, por la misma razón. El registro
  las anota.
- **Solo agregados por construcción.** Cada skill tiene un esquema zod estricto de salida (por componente, por celda,
  por día de la evolución, por semana, y el total), más `alcance`, `advertencia` y citas. El manejador valida antes de
  responder y, si algo no cuadra, responde `fallida`, nunca con la salida a medias.
- **El agente de `pide` anuncia solo las tres skills** (un subconjunto generado del contrato), y además el manejador
  rechaza cualquier otra skill para un inquilino con `ficticio: false`. Son dos capas.
- **El registro de inquilinos reales vive en `GROWTH_NOVA_HOME/inquilinos/`** y se valida con
  `esquemaInquilinoGrowth` (D-6). Un id repetido entre el repo y la carpeta es error, y un workspace que aparece con dos
  agencias, también. El id es opaco y no se deriva
  del nombre del cliente, porque viaja en trazas y en el registro.
- **El CLI no imprime cifras ni nombres.** Lo que imprime el CLI entra al contexto del agente del laboratorio, y ese
  agente es un modelo con cuenta del laboratorio, que D-1 deja fuera. También sería una vía de inyección por el
  nombre de una campaña (C3). En pantalla van huellas, estados y rutas. Un error se muestra como `errorVisible`
  (código y traza) y el mensaje completo va a la carpeta del inquilino.
- **Huellas.** Export y registro: sha256 de los bytes tal como llegaron, que el cliente comprueba con `sha256sum`.
  Margen: HMAC con una llave al azar del lote, que se destruye al borrarlo. Código: sha256 de los módulos compilados
  que calculan (`dist/creativos/`, `dist/bayes/` y lo que importan de `glosario-meta`), porque la versión no cambia
  cuando cambia el código (ver Gotchas). Resultado: `huella` del artefacto canónico.
- **Trazas en el mismo proceso.** `pide` levanta el agente y un colector en `127.0.0.1` con secreto efímero y JSONL en
  `GROWTH_NOVA_HOME/trazas/`. El `traceparent` entra por un `fetch` propio que se le pasa a `creaClienteA2A`, y la
  frontera HTTP de `levantaA2A` lo lee con `obs.span(…, { padre })`.

### Arquitectura propuesta

```
tools/growth-nova/
├── migraciones/propuesta-anuncios.sql   # PROPUESTA SIN APLICAR: tablas, roles, RLS forzada; idempotente
├── src/anuncios/                         # núcleo, sin PGlite ni SDK
│   ├── lotes.ts       # carga: lectores existentes, huellas de bytes, llave del lote, plazo (D-3)
│   ├── salida.ts      # esquemas estrictos de lo que sale (solo agregados)
│   ├── entrega.ts     # huella del código y del resultado; re-ejecución para `verifica`
│   └── trazas.ts      # lista cerrada de claves; spans sobre el trazador de la plataforma
├── src/pglite/almacen.ts   # AlmacenDeAnuncios sobre el helper del trío (entry point ./pglite, peer opcional)
├── src/a2a/anuncios.ts     # manejador de las tres skills (entry point ./a2a)
├── src/contrato.ts         # + 3 skills A2A, + comandos del CLI (superficies: [])
├── src/cli.ts              # + anuncios carga | pide | verifica | borra (sin cifras en pantalla)
├── src/laboratorio/a2a-local.ts   # + almacén, + span en la frontera HTTP, + subconjunto de skills
├── evidencia/p95-anuncios.ts      # n pedidos de punta a punta sobre sintéticos
└── pruebas/anuncios-*.ts          # aislamiento, agregados, inquilino real, registro, borrado, trazas
tools/trio/src/pglite/index.ts      # exporta el helper (misma conducta; versión menor y su CAMBIOS)
tools/plataforma/package.json       # solo si se decide: export ./obs (versión menor)
```

`package.json` de growth-nova: `@electric-sql/pglite` **0.5.8** como peer opcional, la misma versión exacta que el
trío y la raíz, y un entry point `./pglite`. `estructura.ts` suma una regla: PGlite solo en `./pglite`, el SDK de A2A
solo en `./a2a` y `./laboratorio`.

### Modelo de datos (propuesta, sin aplicar; se cierra al entrar a la fase 1)

> Vive en PGlite, fuera del repo. **Pregunta 2**: el 2026-12-05 el laboratorio decidió respaldar solo `gn_entregas` y
> `gn_constancias`, que no tienen contenido del cliente, y no `gn_lotes`, porque un respaldo sobreviviría al borrado de
> D-3. **El 2026-12-06 lo cambió: la base no se respalda.** Si se pierde la máquina se pierden los lotes y el registro
> de entregas; el cliente conserva su export y su constancia por escrito. Así lo declara `productos/growth-nova.json`
> (`respaldo.procedimiento`). RPO y RTO siguen «desconocidos» hasta GATE 3.

```sql
create table if not exists gn_lotes (
  agencia text not null, espacio text not null,  -- los dos niveles; ids opacos
  lote text not null,                    -- id del lote: no se deriva del margen en claro
  tipo text not null check (tipo in ('componentes','prueba_ab','conciliacion')),
  lectura jsonb not null,                -- acción, dimensión, control, ausente_es_cero: parámetros, no datos
  filas jsonb,                           -- lo que devuelve el lector; null tras borrar
  registro jsonb,                        -- {desde, hasta, ventas[{fecha,total,pedidos}]}; null tras borrar
  margen text, base_margen text,         -- D-4, como texto exacto; null tras borrar
  llave bytea,                           -- 32 bytes al azar para el HMAC del margen; se destruye al borrar
  huella_export text not null, huella_registro text, huella_margen text,
  cargado_en timestamptz not null, cargado_por text not null,
  vence_en timestamptz not null,         -- D-3: sin valor por omisión
  borrado_en timestamptz,
  primary key (agencia, espacio, lote)
);

create table if not exists gn_entregas (  -- solo se agrega
  n bigint generated always as identity primary key,
  agencia text not null, espacio text not null, entrega text not null, skill text not null, lote text not null,
  huella_export text not null, huella_registro text, huella_margen text,
  version text not null, huella_codigo text not null, huella_glosario text not null, node text not null,
  semilla integer not null, muestras integer not null,
  huella_resultado text not null, cuando timestamptz not null
);

create table if not exists gn_constancias (  -- conteos y huellas, sin contenido
  n bigint generated always as identity primary key,
  agencia text not null, espacio text not null, lote text not null,
  motivo text not null check (motivo in ('plazo','peticion')),
  huella_export text not null, huella_registro text, filas integer not null,
  persona text not null, en timestamptz not null
);

-- RLS habilitada y FORZADA en las tres; política: agencia = current_setting('app.agencia', true)
--   and espacio = current_setting('app.espacio', true). Ninguna política lee por agencia sola.
-- growth_nova_analisis: select en gn_lotes (borrado_en is null), insert en gn_entregas. Nada más.
-- growth_nova_carga: select e insert en gn_lotes; update solo de (filas, registro, margen, base_margen, llave,
--   borrado_en); insert en gn_constancias; select en gn_entregas. Ningún rol tiene DELETE ni TRUNCATE.
```

---

## Gobernanza

### Modelo de amenazas (control C3), ¿quién nos ataca?

- **Activos que toca**, por daño: el export, el registro de ventas y el margen del cliente (confidenciales), que
  viven en la base; los paquetes en la carpeta del inquilino; el registro de entregas y las constancias; la llave de
  cada lote; el secreto HMAC de los tokens y el del colector (efímeros, nunca impresos ni guardados).
- **Fronteras que cruza**:
  - el export y el registro que entrega el cliente (no confiables: un nombre de campaña puede traer una
    instrucción; se validan con los lectores y `z.strictObject`);
  - la petición A2A (el inquilino sale del token, la entrada se valida con zod);
  - **la terminal del laboratorio**, que lee un modelo con cuenta del laboratorio. D-1 la deja fuera para las
    cifras;
  - el colector de trazas.
- **Atacante relevante**:
  - **O1**: inyección por el nombre de una campaña o de un anuncio. Ningún modelo lee los datos del lado del
    laboratorio, porque el CLI no imprime nombres ni cifras.
  - **O2**: un export alterado por quien lo baja. La huella de los bytes prueba qué archivo se usó, no que Meta lo
    haya emitido.
  - **O3**: elegir la semilla o el margen que da el veredicto deseado. Ninguno de los dos es entrada de la skill, y
    cada entrega queda registrada.
  - **O5**: dependencias. PGlite 0.5.8 y `@a2a-js/sdk` 1.3.0 van pineados, los mismos que ya usa el monorepo.
  - **O6**: un servicio comprometido. El rol del agente no tiene bypass, ni DELETE, ni escritura sobre lotes.
- **Controles**: los criterios de aislamiento, solo agregados, inquilino real, registro, borrado y trazas, cada uno
  con su sabotaje en rojo (RNF-6). El agente y el colector escuchan solo en `127.0.0.1`.
- **Brechas que quedan abiertas a propósito**:
  - **La RLS protege de un error, no de código que corre en el proceso**: ese código puede fijar cualquier
    `app.inquilino`. El techo es el rol.
  - **La autenticidad del export no se verifica**, porque Meta no firma sus exportaciones.
  - **Nada técnico impide que el agente del laboratorio abra la carpeta del inquilino**, ni que alguien corra
    `dist/creativos/cli.js`, que sí imprime cifras, sobre un archivo real. Lo cerraría una regla `deny` de lectura
    sobre `GROWTH_NOVA_HOME` en `settings.json`, que es un CDC aparte y se recomienda antes del primer cliente.
  - **Todo vive en una máquina**: comprometerla expone a todos los inquilinos que tenga.

### Evaluación de impacto / AISIA (control C4), ¿a quién dañamos sin atacante?

> Construir y probar con sintéticos en loopback cabe en la AISIA firmada del 2026-11-29. **Usarlo con el cliente
> real no**: espera la AISIA de datos reales firmada, con D-3 a D-5, el contrato con `/new-app` y la aceptación
> escrita del cliente. Este PRP no firma nada. Su evidencia puede llenar la columna «Demostrado» de esa AISIA como
> propuesta, y la firma es del laboratorio.

- **Partes afectadas**: el cliente, que decide gasto con estas cifras; la agencia, que responde por ellas; los
  compradores del cliente, que no firman y cuyos datos no entran (el lector acepta solo fecha, total y pedidos,
  RF-104); y el laboratorio, que opera.
- **Daño posible con el sistema operando bien**:
  - «Verificado» se lee como «correcto». `verifica` prueba que la cifra se reproduce con esas entradas, no que el
    export esté completo ni que la atribución sea causa. Por eso el paquete sigue llevando `ALCANCE_*` y la
    advertencia de correlación.
  - El dato sigue en disco después del plazo porque «borrar» en Postgres no borra bytes. Lo mitiga la prueba del
    canario sobre toda la base.
  - El p95 medido con sintéticos no vale para un export más grande. La cifra va con el tamaño medido y se vuelve a
    medir con el tamaño real, registrando solo tiempos.
  - Un cambio del kernel sin cambio de versión deja una entrega que ya no se reproduce. Lo mitiga la huella del
    código y la versión de Node.
- **Reversibilidad**: el análisis no ejecuta nada (modo manual). Una entrega equivocada se corrige con un lote nuevo.
  Lo que no se revierte es una cifra que salió a quien no debía: por eso solo salen agregados y el CLI no imprime
  nada. Vía de apelación: rehacer con otro export, borrar antes del plazo con constancia, y `verifica`.
- **Decisión**: **mitigar**, dentro del alcance de la AISIA de datos reales y de este PRP.

---

## Blueprint (Assembly Line)

> Solo fases. Las subtareas se generan al entrar a cada una con `/bucle-agentico` (mapear contexto real → generar
> subtareas → ejecutar). Al empezar: `npm --prefix tools/growth-nova run prueba` y `npm run prueba:tools -- trio` en
> verde, para partir de una base conocida.

### Fase 1: Almacén por inquilino con RLS
**Estado**: hecha el 2026-12-05, rama `growth-nova/anuncios-a2a`. `pruebas/anuncios-almacen.ts`, 12 pruebas con sus
sabotajes, más la guarda de `./pglite` en `estructura.ts`: Growth NOVA 70/70 y el trío 143/143.
**Objetivo**: la migración propuesta, el helper extraído del trío, `AlmacenDeAnuncios` con sus dos roles, la carga
de lotes con los lectores existentes y las huellas de bytes, el registro de inquilinos reales fuera del repo, y el
rechazo de un `GROWTH_NOVA_HOME` dentro del repo.
**Validación**:
- la migración se aplica dos veces y las tres tablas llevan RLS forzada;
- los sabotajes del trío repetidos sobre las tablas nuevas salen en rojo: sin inquilino no se ve nada, una fila
  ajena se rechaza, nadie borra, el agente no escribe lotes y nadie edita una entrega;
- dos workspaces de la misma agencia, con canarios distintos: ninguno ve el del otro, y una fila con la agencia o el
  workspace cambiados se rechaza;
- la suite del trío sigue en verde con el helper extraído;
- RF-102 y RF-104 fallan en la carga.

### Fase 2: Las tres skills A2A de solo lectura
**Estado (2026-12-05)**: hecha. Las 9 citas que faltaban entraron al glosario por el #413, y `CITAS_*` sale de sus
entradas con `citaDelGlosario`; cada cita de la salida dice de qué entrada viene. `pruebas/anuncios-a2a.ts`,
10 pruebas: Growth NOVA 80/80, con la L15 del contrato en verde y el contrato en 0.2.0.
**Objetivo**: las skills en el contrato, el manejador sobre el almacén, los esquemas estrictos de salida con su
glosario de la entrega, las citas de los análisis sacadas del glosario, el agente de `pide` con el subconjunto de
skills, y el rechazo de cualquier otra skill para un inquilino real.
**Validación**:
- cada campo de salida tiene su id del glosario o su fórmula propia, y una salida con un campo sin ninguno de los dos
  sale en rojo;
- `CITAS_*` es la cita de su entrada del glosario y está verificada literal en `fuentes/citas.json` (contraprueba:
  una cita retocada no está en el registro);
- «incremental» no aparece en ninguna salida de las tres skills;
- la Agent Card sale del contrato (prueba tipo L15);
- la huella A2A es igual a la directa en las tres skills;
- el aislamiento entre inquilinos se cumple por A2A;
- el canario no sale en ningún artefacto;
- un inquilino real no abre la entrevista aunque su token la traiga;
- L2 extendido: el camino del inquilino real no importa `sinteticos/`.

### Fase 3: Registro de entregas con huellas
**Estado (2026-12-05)**: hecha en la rama `growth-nova/anuncios-registro`, sobre la de las fases 1 y 2 (#414).
`src/anuncios/entrega.ts` anota cada respuesta antes de que salga (sin anotación, la respuesta es `fallida`), con la
huella de los `.js` compilados de `bayes`, `creativos`, `anuncios` y el glosario de Meta, y la versión de Node como
aviso. El agente recibe un segundo artefacto, `entrega`, con su id y la huella del resultado.
`AlmacenDeAnuncios.verifica` re-ejecuta con la llave del lote. `pruebas/anuncios-registro.ts`, 7 pruebas: Growth NOVA
87/87.
**Objetivo**: cada entrega anotada desde el agente con su tupla de huellas, la huella del código, y `verifica`, que
re-ejecuta desde el lote y compara.
**Validación**:
- re-ejecutar coincide;
- otra semilla, otro margen o un byte cambiado en `dist/bayes` dan «no coincide»;
- el registro solo crece;
- la huella del margen no se encuentra recorriendo los márgenes de 0.001 a 1 sin la llave del lote.

### Fase 4: CLI del laboratorio y borrado con constancia
**Estado (2026-12-05)**: hecha en la rama `growth-nova/anuncios-cli`, sobre la de la fase 3. Los comandos son
`anuncios-carga`, `-pide`, `-verifica` y `-borra`, en `dist/laboratorio/anuncios-cli.js`. Viven en el laboratorio
porque `pide` levanta el A2A, y el núcleo no importa el laboratorio. El CLI principal los anuncia por el contrato y
remite a ese archivo.
- La base se abre con un candado (`base.lock`, con el pid).
- El lote se guarda como texto sin comprimir.
- `borra` vacía el lote, corre `VACUUM FULL` y tres `pg_switch_wal()` con su CHECKPOINT, y busca los testigos del lote
  en cada archivo de la base.

`pruebas/anuncios-cli.ts`, 6 pruebas, y L15 ve ahora un comando anunciado que falta: Growth NOVA 94/94.

**RF-123 en el export de Meta**, decidido por el laboratorio el 2026-12-05. Lo declarado es también lo único permitido:
- cada fila del export trae solo los campos de su consulta (`CAMPOS_COMPONENTES` más el desglose, `CAMPOS_PRUEBA_AB`,
  `CAMPOS_CELDAS`, `CAMPOS_VENTAS_META`), los que lee su lector y el `id` que Meta agrega;
- un campo fuera de esa lista rechaza el export entero con `campo-no-declarado`, y su nombre va al detalle, no a la
  pantalla;
- Meta devuelve los campos que se le piden, así que un export bajado con la consulta indicada pasa. Si el análisis
  necesita una columna nueva, se declara en el lector, con su prueba y, si sale como cifra, con su término del glosario.

Growth NOVA 95/95.
**Objetivo**: `carga`, `pide`, `verifica` y `borra` (en seco salvo `--aplicar --confirmada-por`, como `aprueba`), sin
cifras ni nombres en pantalla, con los errores como `errorVisible`, y el borrado con constancia, vaciado y
verificación del canario.
**Validación**:
- la salida de los cuatro comandos sobre datos con canario no contiene el canario ni una cifra del lote;
- tras `borra`, el canario no está en ningún archivo de la base, WAL incluido. Si queda, se rediseña antes de pasar
  de fase: una base por inquilino que se borra entera;
- la constancia lleva solo huellas y conteos;
- L15: el CLI implementa todo lo que el contrato anuncia.

### Fase 5: Trazas OpenTelemetry sin contenido
**Objetivo**: los spans de la frontera HTTP, de la herramienta, de la base y del kernel sobre el trazador de la
plataforma, el `traceparent` desde el cliente, el colector en `127.0.0.1`, y la lista cerrada de claves.
**Validación**:
- el árbol de una traza tiene los seis niveles con su padre, porque la propagación a través del SDK se comprueba y
  no se supone;
- las claves están dentro de la lista y hay 0 descartados;
- el canario no aparece en el JSONL;
- la contraprueba con un atributo `t25.*` con contenido sale en rojo.

**Estado (2026-12-06)**: hecha en la rama `growth-nova/anuncios-trazas`.
- **Plataforma 0.7.0** exporta `./obs` (pregunta 4, por el export). El CLI ya no importa el archivo interno de `dist`.
- **La lista cerrada** vive en `src/anuncios/trazas.ts` (`CLAVES_ANUNCIOS`, `acotado`): lo de fuera se tira antes del
  trazador y se cuenta. Los nombres de los spans son fijos (`SPANS_ANUNCIOS`).
- **El colector y los dos trazadores** están en `src/laboratorio/trazas-locales.ts`: el colector escucha en
  `127.0.0.1`, con un secreto efímero, y escribe en `GROWTH_NOVA_HOME/trazas/anuncios.jsonl`. El del CLI y el del
  agente son trazadores distintos.
- **Cada comando del CLI** abre su raíz. En `pide`, el `traceparent` viaja por el `fetch` que recibe el cliente A2A, y
  la frontera HTTP de `levantaA2A` lo lee. El código de un error lleva el id de esa traza, y la raíz guarda
  `t25.descartados`.
- **«Seis niveles»** se leyó como seis spans, cada uno con su padre: el comando, `invoke_agent` y `execute_tool`, y
  debajo de este, hermanos, leer el lote, analizar y anotar. Son cuatro de profundidad. La Agent Card deja un séptimo
  span, que también cuelga del comando.

`pruebas/anuncios-trazas.ts`, 4 pruebas. Cinco sabotajes en rojo: sin `traceparent`, contenido en un span, sin lista
cerrada, sin el span de la herramienta y un trazador para los dos. Contraprueba de `./obs`: sin su entrada en `exports`
cae `pruebas/paquete.ts` de la plataforma.

### Fase 6: p95 de punta a punta, medido
**Objetivo**: `evidencia/p95-anuncios.ts` corre n ≥ 40 pedidos por skill, después de un calentamiento declarado, con
sintéticos de tamaño declarado (pregunta 3). Mide desde el cliente hasta la vista completada, el desglose por etapa
desde las trazas, el arranque en frío aparte y la memoria residente máxima.
**Validación**:
- la evidencia trae p50, p95, máximo y n por skill y por etapa, más máquina, Node, PGlite, fecha, tamaños, huella del
  código y método del percentil;
- el p95 del cliente es mayor o igual que el de `invoke_agent` (consistencia);
- el README («Requerimientos de infraestructura») lleva la cifra con su fecha y deja de decir «Memoria: no medido».

**Estado (2026-12-06)**: hecha en la rama `growth-nova/anuncios-p95`.
- **Tamaños** (pregunta 3, decidida por el laboratorio el 2026-12-06: la propuesta): `evidencia/tamanos.ts` replica
  los generadores de `sinteticos/` con otras semillas y otros ids hasta 30 anuncios × 5 títulos × 90 días, 3 celdas ×
  14 días y 20 conjuntos × 90 días. Los generadores de las pruebas no se tocan.
- **En caliente** (cifras de antes del agrupado lineal de la fase 7, que bajó componentes a 48 ms): un proceso con la
  base abierta y el agente arriba, 5 pedidos por skill de calentamiento y 40 que cuentan, en turnos. p95 desde el
  cliente: 90 ms en componentes, 124 ms en la prueba A/B y 13 ms en la conciliación;
  el análisis se lleva 75, 116 y 5 ms. En cada pedido, el cliente tarda más que `invoke_agent`, y un pedido sin su
  árbol completo tumba la corrida.
- **En frío**: `anuncios-pide` en un proceso nuevo, 10 por skill: p95 (el máximo, con n = 10) de 835, 854 y 786 ms, y
  memoria residente máxima de 395 a 420 MB. Crear la base, la primera vez, cuesta 2.3 s y 806 MB; con la base creada,
  cargar el lote de componentes, 0.8 s y 446 MB (una sola medición de cada una).
- **La evidencia** (`evidencia/p95-anuncios.json`) lleva p50, p95, máximo y n por skill y por etapa, máquina, Node,
  PGlite, el SDK, fecha, tamaños, huella del código y método del percentil. La cifra está en el README; no hay umbral.
- **Plataforma 0.7.1**: medir destapó que `vacia()` perdía los spans que el reloj ya tenía en vuelo (Aprendizajes).

`pruebas/p95.ts`, 3 pruebas (el percentil, el desglose que se niega a leer un árbol roto y los tamaños aceptados por el
lector de cada lote). Seis sabotajes en rojo: percentil de piso, sin revisar el padre, etapas repetidas aceptadas,
títulos de más, un solo anuncio y conjuntos repetidos. En la plataforma, la prueba nueva de `vacia()` cae con 0.7.0.

### Fase 7: Validación final
**Objetivo**: sistema funcionando de punta a punta y documentado.
**Validación**:
- [x] `npm --prefix tools/growth-nova run prueba` y `npm run prueba:tools -- trio growth-nova` en verde;
- [x] `npm run validate` completo tras el commit, incluidos `verifica:productos` y `verifica:inventario`;
- [x] README de growth-nova (qué hace, qué no hace, uso, cambios) e `INDICE.md` de las propuestas, al día;
- [x] `productos/growth-nova.json` al día, y `npm run verifica:productos` en verde:
  - la propuesta nombra el análisis de anuncios como módulo;
  - el canal `a2a-local` nombra las tres skills nuevas;
  - el respaldo dice lo que se decidió en la pregunta 2;
  - `terceros` declara a Meta como fuente del export que baja el cliente con su acceso (D-2): `recibe` dice «nada
    del laboratorio», `datosPersonales: false`, su `decision` es la D-2, y su costo va con
    `naturaleza: 'supuesto'` (el vocabulario que acepta `verifica:productos`), una nota de que no le cuesta nada al
    laboratorio y la AISIA de datos reales como `fuente`;
- [x] una propuesta (sin firmar) de cómo queda la columna «Demostrado» del §2 bis de la AISIA de datos reales, con
  la ruta de cada prueba;
- [x] revisor fresco (RNF-7): re-ejecuta pruebas y sabotajes de cero, y sus hallazgos se cierran con prueba y
  contraprueba;
- [x] criterios de éxito cumplidos, y la memoria del proyecto (`project/growth-nova.md`) al día.

**Estado (2026-12-06)**: hecha en la rama `growth-nova/anuncios-cierre`.
- **Lo que pidió el laboratorio en esta fase**: el agrupado lineal del kernel (componentes, de 90 a 48 ms de p95 con el
  agente arriba; la salida, idéntica), `anuncios-prorroga` y `anuncios-vencidos` con el aviso en cada comando, y no
  respaldar la base (pregunta 2).
- **Lo que cazó la validación**: el borrado decía «NO verificado» en falso ~1 de cada 20 veces con varios lotes
  (Aprendizajes), y la corrección de los 884 MB que no entró en el #418.
- **Revisor fresco** (RNF-7, sobre `492f1ecf`, en su propio worktree): 107/107 y 147/147 de cero; de 30 sabotajes
  suyos, 11 dejaban todo en verde. Cada hallazgo se cerró con prueba y contraprueba:
  - la etiqueta (título o celda) sale a propósito y solo bajo `etiqueta`; el manejador valida (S20), y las semanas
    también son estrictas (S29);
  - `GROWTH_NOVA_HOME` dentro de cualquier repo git se rechaza;
  - un lote borrado no vuelve, y la prórroga mira sus fechas (S07) y el vencimiento;
  - la prueba del borrado busca con una función propia (S13), y 0 testigos es «NO verificable»;
  - 127.0.0.1 se lee del socket (S18, S19);
  - el detalle de un error no sale en pantalla, tampoco antes de saber el workspace (S32);
  - el L02 cubre el camino del inquilino real y ve el import suelto (S28);
  - la huella del código cubre todo lo que el análisis importa para calcular (S21);
  - el colector de la plataforma tiene su prueba (P2), y RF-132 recorre la salida entera;
  - el borrado se lleva los paquetes del lote;
  - el build de Growth NOVA compila sus dependencias en orden (`extractor-documental`, `sala-a2a` y
    `estudio-dashboards` antes de la plataforma);
  - los documentos dicen lo mismo sobre el respaldo.
- Sus dos sospechas sin probar quedan en Gotchas.

---

## Preguntas abiertas para el laboratorio

1. **¿Anotar la entrega desde la skill sigue siendo «solo lectura»?** La AISIA pide revisión «al sumarle una skill
   que escriba». Propuesta: sí, porque la anotación no toca un dato del cliente y el rol solo puede agregar, como una
   bitácora. Si el laboratorio lo lee como escritura, la anota el CLI y la skill queda pura, a cambio de que una
   llamada que no pase por el CLI no quede registrada.
2. **Respaldo** (decidido el 2026-12-05: respaldar `gn_entregas` y `gn_constancias`; cambiado el 2026-12-06: no
   respaldar la base): propuesta, no respaldar la base, porque un respaldo sobreviviría al borrado de D-3. Se pierde el
   registro de entregas si se pierde la máquina. La alternativa es respaldar solo `gn_entregas` y `gn_constancias`,
   que no tienen contenido. En cualquier caso, RPO y RTO siguen «desconocidos» (GATE 3).
3. **Tamaños sintéticos del p95** (decidido el 2026-12-05 al aprobar, y confirmado el 2026-12-06: la propuesta). Propuesta: componentes, 30 anuncios × 5 títulos × 90 días; prueba A/B, 3 celdas ×
   14 días; conciliación, 20 conjuntos × 90 días. Se vuelve a medir con el tamaño del export real, registrando solo
   tiempos.
4. **Trazas** (decidido: el export, plataforma 0.7.0 en la fase 5): exportar `./obs` desde la plataforma (versión menor, con su CAMBIOS) o importar el archivo interno de
   su `dist`, como growth-nova ya hace con otras piezas. Propuesta: el export, porque un archivo interno puede
   cambiar sin aviso.
5. **D-3 sigue abierta**: el CLI exige `--plazo-dias` al cargar y no tiene valor por omisión, así que la cifra la pone
   el laboratorio al firmar.

---

## 🧠 Aprendizajes (Self-Annealing / Neural Network)

> Esta sección CRECE con cada error encontrado durante la implementación.

### 2026-12-05: una validación antes de la promesa lanza en síncrono
- **Error**: `enInquilino` validaba el rol y los ajustes y después devolvía `db.transaction(...)`. Un nombre inválido
  lanzaba antes de que hubiera promesa, y `assert.rejects` no lo veía: la prueba cayó con el error suelto.
- **Fix**: la función es `async`, así que toda validación sale como rechazo.
- **Aplicar en**: toda función que devuelve una promesa y valida antes de crearla.

### 2026-12-05: la versión del trío no se sube por un export nuevo
- **Error**: el PRP pedía subir el trío a una versión menor por exportar `enInquilino`. El inventario lleva la versión
  dentro del nombre del activo (`TPL-trio … (0.1.0)`), y el PRP-019 ya tiene planeado el paso a 0.2.0 en otra rama.
- **Fix**: el trío queda en 0.1.0 con el export anotado en su README. Growth NOVA lo importa por ruta relativa al
  `dist`, como las demás piezas, así que la versión no decide nada.
- **Aplicar en**: antes de subir la versión de una herramienta, buscar dónde la repite el inventario y quién más la
  tiene planeada.

### 2026-12-05: el servicio A2A del trío escribe en el log el mensaje de lo que se le escapa
- **Error**: si `atiende` lanza, el puente del trío hace `console.error` con el mensaje. El mensaje de un lector
  puede traer fechas o nombres del cliente (`leeRegistro` dice «p. ej. <fecha>»).
- **Fix**: `manejadorAnuncios` atrapa todo y responde `fallida` con un motivo genérico; la prueba lo fuerza con un
  lote incompleto.
- **Aplicar en**: todo manejador A2A que toque datos de un cliente.

### 2026-12-05: el CTR del análisis no está en la unidad de Meta, y casi todo es estimado
- **Error**: el glosario define el CTR en porcentaje (`clicks ÷ impressions × 100`); el análisis da la media y el
  intervalo de una Beta, entre 0 y 1. El costo por conversión y el ROAS de los componentes son posteriores del
  kernel, no la cifra que Meta devuelve.
- **Fix**: cada término de la entrega lleva `calculo` (`observado`, `estimado`, `modelo`, `regla`) y una nota cuando
  la unidad difiere. El MER va como propio: el del glosario (clase `no-verificada`) divide entre todo el gasto de
  marketing, y aquí solo entre el de Meta.
- **Aplicar en**: todo lo que se rotule con una entrada del glosario: alinear también la unidad y cómo se obtuvo.

### 2026-12-05: 9 de las 12 citas de Meta de los análisis no estaban en el glosario
- **Error**: `CITAS_PRUEBA_AB` (8) y `CITAS_CONCILIACION` (4) se verificaron el 2026-12-04 con el lector del glosario,
  pero no quedaron en él: solo `fecha`, `ventana` y `noMezclar` coincidían con una cita guardada en una entrada
  (en `vigencia`, `definicion` y `agregacionCita`). Tampoco había entrada para `porConjunto`: `attribution_setting`
  está en los descartes. Un primer conteo dijo 10; eran 9.
- **Fix**: el laboratorio eligió agregarlas (#413): 8 reglas `prueba_ab_*` y `regla_atribucion_por_conjunto` en
  `src/entradas/medicion.ts`, verificadas con `scripts/verifica-citas.mjs` contra las páginas públicas de Meta (sin
  token): 628 citas en 115 páginas, ninguna sin encontrar. `CITAS_*` sale de ellas con `citaDelGlosario`.
- **Aplicar en**: una cita «verificada con el lector» que no entra al glosario es otra copia: se agrega o se declara.

### 2026-12-05: con un hueco que no es cero, la semilla y el margen no mueven la conciliación
- **Error**: la contraprueba «otra semilla da no coincide» salió verde al revés en la conciliación. El lote sintético no
  marcaba `ausenteEsCero`, así que los días sin compra quedan sin medir y `rentabilidad` sale `null`: sin muestras del
  ROAS, ni la semilla ni el margen tocan la salida. Las pruebas de la fase 2 comparaban por A2A una conciliación sin
  rentabilidad.
- **Fix**: las pruebas cargan la conciliación con la compra medida todo el periodo y exigen que la rentabilidad no sea
  `null`. Una prueba aparte deja escrito el otro caso: ahí otro margen pasa sin la llave y solo la huella del margen
  recalculada con la llave del lote lo ve. Por eso `verifica` corre con el rol de carga, que lee la llave.
- **Aplicar en**: toda contraprueba de reproducibilidad: comprobar primero que el parámetro llega a la salida.

### 2026-12-05: la búsqueda del canario era ciega, y vaciar no saca el lote del WAL
- **Error**: medido en PGlite 0.5.8, con una espiga antes de escribir `borra`:
  - recién insertado, el canario no aparecía en ningún archivo: Postgres comprime los valores grandes (TOAST);
  - sin comprimir, tras vaciar, `VACUUM FULL` y CHECKPOINT seguía en el WAL, aun con la base cerrada;
  - en `jsonb` los números se guardan en binario, así que un monto canario nunca se vería.
- **Fix**:
  - `filas` y `registro` pasan a texto con `storage external`;
  - `borra` corre tres `pg_switch_wal()` con su CHECKPOINT;
  - la prueba exige ver el canario antes de borrar y no verlo después.
  - Si una versión de PGlite recicla el segmento en vez de borrarlo, la prueba sale en rojo y toca la base por workspace.
- **Aplicar en**: todo borrado que se verifique buscando bytes: primero probar que la búsqueda ve lo que busca.

### 2026-12-05: un testigo del lote estaba en `postgresql.conf`
- **Error**: el primer `borra` de un lote de componentes dio «1 hallado». Era el número `15000`, una cifra de
  impresiones que también es un valor de la configuración.
- **Fix**: antes de vaciar se descartan los testigos que ya aparecen fuera de los archivos del contenido. Esos archivos
  son el WAL, y la tabla de lotes y su TOAST según `pg_relation_filepath`. También se descartan los que otro lote vivo
  tiene.
- **Aplicar en**: toda verificación por presencia: un testigo vale si solo puede estar ahí por el dato que se borra.

### 2026-12-05: el L15 no veía un comando anunciado que faltaba
- **Error**: `ejecutaCli` leía la cola antes de mirar el comando, y con `--inquilino sin-cola` respondía «sin cola»
  para cualquier comando. La contraprueba del L15 salía roja por la skill escrita a mano, no por el CLI.
- **Fix**: el comando se reconoce antes de leer la cola. Una prueba aparte exige que la parte del CLI, sola, vea
  `casos` y `anuncios-exporta`.
- **Aplicar en**: un lazo con varias comprobaciones: cada una con su contraprueba, o la más ruidosa tapa a las demás.

### 2026-12-05: un canario con una «T» y un dígito tumbó la gobernanza (reincidencia)
- **Error**: el canario de la prueba del CLI terminaba en una «T» seguida de un dígito, y `verify:gobernanza` lo leyó
  como identificador de caso. La memoria de Growth NOVA ya lo advertía, por una hora ISO, el 04/12.
- **Fix**: el canario se llama `CANARIO-BORRA-QX`. Antes del validate corren `node scripts/verifica-gobernanza.mjs` y
  el `tsc --noEmit` de la raíz, que tardan segundos.
- **Aplicar en**: todo identificador inventado en pruebas: letras sin el patrón de un caso.

### 2026-12-05: un PRP nuevo mueve la vista del inventario
- **Error**: el primer `validate` del #412 dio rojo en `verifica:inventario`: un PRP suma una unidad a
  `TPL-especificaciones` y `inventario/INVENTARIO.md` quedó con la cuenta vieja.
- **Fix**: `npm run inventario:vista` y su commit.
- **Aplicar en**: todo archivo nuevo que caiga en un activo del inventario (PRP, spec, goal, herramienta).

---

### 2026-12-06: un trazador compartido une al agente con el CLI aunque el `traceparent` no viaje
- **Error**: con un solo trazador para el CLI y el agente, en el mismo proceso, el árbol salía entero sin la cabecera.
  El servidor HTTP del agente se crea dentro del span del comando, y el contexto asíncrono de Node pasa de la conexión
  a cada petición. Una prueba del árbol con ese montaje habría quedado verde con la propagación rota.
- **Fix**: dos trazadores, cada uno con su `AsyncLocalStorage`, así que la cabecera es el único enlace. La prueba lo
  enseña en las tres variantes: dos con cabecera (entero), dos sin ella (el agente, huérfano) y uno compartido sin
  ella (entero, la mentira).
- **Aplicar en**: toda prueba de propagación de trazas entre un cliente y un servidor del mismo proceso.

### 2026-12-06: el contexto sí cruza el SDK de A2A
- **Comprobado**: `execute_tool`, que se crea dentro del ejecutor del SDK, cuelga de `invoke_agent`, el span de la
  frontera HTTP. El SDK llama al ejecutor en la misma cadena asíncrona de la petición (`@a2a-js/sdk` 1.3.0).
- **Aplicar en**: si se sube el SDK, la prueba del árbol lo vuelve a comprobar.

### 2026-12-06: `vacia()` volvía con el lote del reloj en vuelo, y el cierre lo perdía
- **Error**: la primera corrida completa del p95 cayó: una traza en frío traía su raíz y ninguno de los spans del
  agente. El trazador de la plataforma manda su lote cada 500 ms, y `vacia()` esperaba solo el envío que hacía ella.
  Un comando de ~0.5 s, como `pide` con 13,500 filas, hacía que el reloj se llevara el lote al final; `vacia()` volvía
  con él en vuelo, el CLI cerraba el colector y los spans se perdían sin error. Las pruebas de la fase 5, con lotes
  chicos, terminaban antes de que el reloj disparara.
- **Fix**: plataforma 0.7.1. `vacia()` espera también los envíos en vuelo. La prueba nueva usa un colector lento que
  vuelve la carrera determinista y cae con 0.7.0. El desglose por etapa se niega a leer un árbol incompleto, así que
  la medición no podía dar una cifra con el hueco.
- **Aplicar en**: todo vaciado antes de un cierre: esperar lo que ya salió, no solo lo que queda en la cola.

### 2026-12-06: los 884 MB eran crear la base, no cargar el lote
- **Error**: la primera versión de la evidencia atribuía 884 MB a cargar el lote de componentes. Era la primera carga
  en un `GROWTH_NOVA_HOME` nuevo, y la que crea la base (el initdb de PGlite): crearla sola llega a ~800 MB, y abrir una
  ya creada, a ~350 MB. Lo destapó el perfil por pasos de un pedido en frío.
- **Fix**: la evidencia crea la base con un primer comando medido aparte (`creaLaBase`) y carga los lotes sobre ella.
- **Aplicar en**: toda medición de una carga: separar lo que se paga una vez (crear la base, el JIT) de lo que paga
  cada lote.

### 2026-12-06: agrupar copiando la lista era cuadrático, y se llevaba el 60 % del análisis
- **Medido**: con el perfil de CPU del análisis de componentes, `estimaGrupos` agrupaba con
  `grupos.set(k, [...(grupos.get(k) ?? []), f])`. Con 13,500 filas en 5 grupos se llevaba 40 de los 65 ms; con 60,000
  filas en un grupo, 20 s. `leeVentasMeta` hacía lo mismo por fecha.
- **Fix**: agregar a la lista. La huella de la salida de los tres análisis, a tamaño completo, sale idéntica antes y
  después. La prueba de `creativos.ts` agrupa 60,000 filas en menos de 1 s y cae con el código anterior.
- **Aplicar en**: todo `Map` de listas: `[...lista, x]` dentro de un bucle es cuadrático aunque se lea inocente.

### 2026-12-06: el plazo cuenta desde la carga, y la AISIA lo pedía desde la entrega
- **Hallado**: la recomendación de D-3 dice «30 días después de entregar el análisis», y `preparaLote` calcula el
  vencimiento desde la carga. Ninguna prueba lo veía: las dos cosas son coherentes por separado.
- **Fix**: no se cambió el código, porque D-3 sigue abierta. La AISIA lo dice junto a D-3, con las dos salidas: cargar
  con el margen hasta la entrega o prorrogar al entregar, o cambiar el CLI si se firma desde la entrega.
- **Aplicar en**: todo plazo que fije una decisión: probar desde cuándo cuenta, no solo cuánto dura.

### 2026-12-06: un PR se fusionó antes de que llegara su corrección
- **Error**: la corrección de los 884 MB (crear la base, no cargar el lote) se subió a la rama del #418 después de que
  el laboratorio lo fusionara. En `main` quedó la cifra equivocada y la descripción del PR prometía la corrección.
- **Fix**: la corrección entró como primer commit de la fase 7, y la descripción del #418 dice que no está en su merge.
- **Aplicar en**: antes de subir un arreglo a un PR ya avisado, mirar `gh pr view --json state`; si se fusionó, el
  arreglo va en una rama nueva desde `main`.

### 2026-12-06: el borrado decía «NO verificado» en falso, ~1 de cada 20 veces con varios lotes
- **Error**: la prueba del aviso cayó una vez en `prueba:tools` y pasó en las demás corridas: un testigo del lote
  borrado seguía en la base. Los testigos son textos de 8 caracteres o más y números de 5 cifras o más, y se
  descartaban solo los que estaban en el contenido de otro lote vivo. Las columnas que quedan en la tabla (el id, las
  huellas hex, la persona, también las del propio lote y las de los lotes ya borrados) no se miraban, y una huella de
  64 caracteres trae por azar un número de cinco cifras del lote con una probabilidad que no es despreciable. Una fila
  reciente de otra tabla podía estar solo en el WAL al elegir los testigos.
- **Fix**: el lote descarta como testigo lo que queda de él tras vaciarlo; el de otra fila se busca en todas sus
  columnas de texto, viva o borrada; y un CHECKPOINT antes de elegir manda lo reciente a sus archivos. La prueba nueva
  planta la coincidencia en `--persona` (la del propio lote y la de otro) y cae siempre con el código anterior.
- **Aplicar en**: toda verificación por búsqueda de bytes: un falso «encontrado» es tan malo como uno ciego, porque
  enseña a ignorar la alarma.

### 2026-12-06: pregunté dos cosas que el laboratorio ya había decidido
- **Error**: las preguntas 2 y 3 se contestaron al aprobar el PRP (en el «Estado» de arriba), pero la sección de
  preguntas abiertas no lo decía, y en las fases 6 y 7 se las volví a hacer. La 3 salió igual. La 2 salió al revés,
  porque la pregunta repetida recomendaba no respaldar nada. El laboratorio confirmó la de hoy.
- **Fix**: cada pregunta dice ahora cuándo se decidió y, si cambió, el cambio.
- **Aplicar en**: al aprobar un PRP con respuestas, marcarlas en la sección de preguntas en el mismo commit; y antes
  de preguntar, buscar la respuesta en el «Estado» del PRP.

### 2026-12-06: generar 13,500 filas sintéticas tarda segundos
- **Medido**: el sorteador de los generadores saca una binomial como suma de uniformes. Con ~15,000 impresiones por
  fila, las 13,500 filas de componentes tardan 7.7 s; el lector, 75 ms.
- **Fix**: la prueba de los tamaños fija el tamaño declarado y prueba el replicado con 2 anuncios × 5 títulos × 3 días.
  Las 13,500 filas las genera solo la evidencia.
- **Aplicar en**: toda prueba que use los generadores de `sinteticos/` a escala.

## Gotchas

- [ ] **Una huella de un valor con poca entropía no oculta nada.** `sha256` del margen se invierte probando mil
  valores, y combinarlo con la huella del export no ayuda si esa huella también está en el registro. Por eso el
  margen va con HMAC y la llave del lote, que se destruye al borrar.
- [x] **La versión no identifica el código.** El README registra cambios del kernel del 2026-12-04 «sin versión
  nueva». Por eso la huella del código compilado y la versión de Node van en cada entrega: un `Math.exp` distinto en
  otro V8 basta para cambiar la huella del resultado.
- [x] **El margen se guarda como texto exacto.** Un número que vuelve de la base con otro redondeo rompe `verifica`
  (la plataforma ya lee `numeric` como texto: `parsers: { 1700 }`).
- [x] **Lo que imprime el CLI lo lee el modelo del laboratorio.** Los mensajes de los lectores llevan datos:
  `leeRegistro` dice «p. ej. <fecha>» de una venta fuera del periodo. En pantalla va solo `errorVisible`, y el
  mensaje completo, a la carpeta del inquilino.
- [x] **Borrar en Postgres no borra bytes** (MVCC y WAL). Vaciar, `VACUUM FULL`, `CHECKPOINT` y buscar el canario en
  cada archivo del `dataDir`. El borrado de Jira de la plataforma no lo hace: no copiarlo sin esto.
- [x] **PGlite admite un solo proceso por `dataDir`.** Hace falta un candado (archivo creado con exclusión) antes de
  abrirlo, para que `carga` y `pide` no corran a la vez sobre la misma base. Está en `abreBase` (`base.lock`), con su
  prueba en `anuncios-cli.ts` («un solo proceso abre la base»).
- [x] **La lista blanca de la plataforma deja pasar `^t25\.`**: cualquier atributo `t25.*`, también con contenido.
  Por eso hay una lista cerrada de claves propia y la prueba del canario.
- [x] **Hay que comprobar que `AsyncLocalStorage` cruza el SDK.** Los spans hijos se crean dentro del ejecutor del
  SDK, y si el contexto no llega quedan huérfanos sin error: lo comprueba el árbol de la traza.
- [x] **El kernel ocupa el event loop.** Mientras analiza, el agente no atiende otra petición. Con un solo llamador en
  loopback alcanza; pasar a `worker_threads` solo si el p95 medido lo pide. Medido el 2026-12-06: el análisis ocupa
  hasta 116 ms por pedido (p95, prueba A/B). Si eso pide `worker_threads` lo decide el laboratorio con la cifra.
- [ ] **El `TaskStore` del SDK vive en memoria**: tras reiniciar, `vista` de una entrega responde «no existe». El
  registro sí la tiene.
- [x] **El percentil va con su método.** Hay cuatro implementaciones en `tools/` con métodos distintos. Con n = 40 y
  rango más cercano, el p95 es el valor 38; se escribe junto a la cifra. `evidencia/medida.ts` lo hace así, y su prueba
  fija el valor 38 frente al método de piso, que da el 39.
- [x] **Las citas de los análisis son copias del glosario.** `CITAS_CONCILIACION` dice «las mismas citas del
  glosario, verificadas el 2026-12-04»: hoy coinciden, pero nada impide que una cambie y la otra no. Por eso salen del
  glosario. Y no todo lo que entrega el análisis es de Meta: el MER y el ROAS de equilibrio tienen entrada de clase
  `negocio`, y la probabilidad de ser la mejor y la pérdida esperada son del modelo. Rotularlas «de Meta» rompería
  «solo Meta es fuente de una definición de Meta».
- [x] **El caso peligroso son dos workspaces de la misma agencia, no dos agencias.** Una agencia suele atender a
  competidores, y una política que filtre solo por agencia pasaría todas las pruebas entre agencias distintas. Por eso
  la prueba planta dos workspaces de la misma agencia.
- [ ] **El id del inquilino viaja en trazas y en el registro**: tiene que ser opaco (D-6), no derivado del nombre del
  cliente.
- [ ] **El candado de la base puede tener una carrera** (sospecha del revisor fresco, sin probar): dos procesos que
  encuentran a la vez el candado de uno muerto podrían borrar uno el candado recién tomado por el otro
  (`pglite/base.ts`). Con un solo laboratorio que corre un comando a la vez no muerde; con un servicio, sí.
- [ ] **Un testigo que ya está fuera de los archivos del contenido se descarta** (sospecha del revisor fresco, sin
  probar): si el contenido del lote quedara también en otro archivo de la base (por ejemplo, `pg_statistic`), esa copia
  no se buscaría.

## Anti-Patrones

- NO reimplementar lectores, análisis, servicio A2A, trazador ni el mecanismo de RLS: se importan (L1 lo vigila).
- NO aceptar semilla, margen ni parámetros de lectura como entrada de la skill.
- NO tomar la agencia ni el workspace de la petición, ni escribir una política que filtre solo por agencia.
- NO imprimir una cifra o un nombre del cliente en la terminal, ni abrir su carpeta desde el agente del laboratorio.
- NO usar un rol con BYPASSRLS ni conceder DELETE (C7): borrar es vaciar con constancia.
- NO declarar un p95 sin n, máquina, tamaño y método; NO inventar un umbral (RNF-5).
- NO usar `sinteticos/` en el camino del inquilino real (L2).
- NO escuchar fuera de `127.0.0.1`, ni agregar una skill que escriba, sin la revisión de la AISIA.
- NO meter instrucciones para un modelo en el paquete sin CDC (C1).

---

*PRP aprobado el 2026-12-05 y construido del 2026-12-05 al 2026-12-06: fases 1 y 2 en el #414, 3 y 4 en el #416, la 5 en el #417, la 6 en el #418 y la 7 en el PR que trae esta línea. La AISIA de datos reales, con D-3 a D-5, la firmó el laboratorio el 2026-12-12.*
