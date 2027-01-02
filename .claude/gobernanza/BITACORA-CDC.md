# Bitácora de Cambios de Comportamiento (CDC)

> Control **C1** de `GOBERNANZA.md`. **Append-only.** Una entrada por cada cambio de
> modelo, skill, prompt de sistema, plantilla o parámetro.
>
> Regla de oro: los prompts y skills viven en git y se despliegan como código — el CDC
> añade que se **revisan** como código. Nadie edita un skill en caliente, ni siquiera la
> dueña, sin que quede diff, regresión y aprobación.

## Modelo pineado en producción

| Uso | Modelo pineado | Desde |
|---|---|---|
| Agente de la fábrica | `claude-opus-5` | 2026-08-23 |
| Generación de imágenes | `gemini` vía OpenRouter (ver skill `image-generation`) | — |

> `latest` es anti-patrón aquí igual que en las imágenes Docker. Cambiar una fila de esta
> tabla es un **CDC completo**: diff + regresión verde + aprobación humana.

## Formato

```markdown
### <fecha ISO> — <qué cambió> — radio: <sistema | skill | plantilla | menor>
- **Cambio**:
- **Motivo**:
- **Gate aplicado**: diff revisado ☐ · regresión verde ☐ · aprobación humana ☐ · pineo ☐
- **Regresión**: <resultado, o "no existe todavía — ver REGISTRO-RIESGO 2026-08-23">
- **Aprobado por**:
```

La firma es un **nombre**: «Aprobado por» empieza por el usuario que decide (`verify:gobernanza` 6b).
Una entrada sin firma no se edita en su sitio: la cierra una entrada **posterior y firmada** con una
línea por cada una, `- **Cierra** (ratificada | no ratificada: <qué se hace>): <título de la entrada>`.
Desde el 2026-10-06, una entrada firmada no lleva «aprobación humana ☐».

---

## Entradas rotadas (índice)

Las entradas de los trimestres cerrados se **movieron byte a byte** a `bitacora-cdc/`: ninguna se editó ni se
perdió, y cada archivo rotado está cerrado (NO editar las anteriores, tampoco allí). Lo nuevo se sigue añadiendo
al final de ESTE archivo. Los lectores leen la bitácora completa (`scripts/lib/bitacora.mjs`) y `verify:gobernanza`
compara las huellas de `bitacora-cdc/indice.json`: borrar, editar o reordenar una entrada vieja la pone en rojo.
Esta sección se genera desde ese índice (`node scripts/gobernanza/rota-bitacora.mjs`), no se edita a mano.

| Trimestre | Archivo | Entradas | Desde | Hasta |
|---|---|---|---|---|
| 2026-trimestre-3 | [`bitacora-cdc/2026-trimestre-3.md`](bitacora-cdc/2026-trimestre-3.md) | 126 | 2026-08-23 | 2026-09-30 |

## Entradas

### 2026-10-02 — gate del índice del portafolio: enlaces en código, firma declarada y comprobaciones fijas → CDC PROMOVIDO — radio: verificador de gobernanza
- **Cambio** (rama `cdc/gate-indice-portafolio`, sobre `bafebe2`; diff enseñado el 2026-10-01 sobre `e40b665`, idéntico tras el rebase), en `scripts/verifica-gobernanza.mjs` (3d):
  - **un enlace dentro de código ya no cuenta como enlace**: `enlaceDe` descarta el span entre comillas invertidas
    que contiene `](`; el enlace con código en el texto (`` [`ruta`](ruta) ``) sigue valiendo;
  - **cada contrato enlazado declara su firma** con una línea `**Firma:**`; si dice «pendiente», el contrato se
    lista aparte y no cuenta como verde;
  - **las comprobaciones del índice son fijas** (11) y agregan sobre las filas, nombrando en la pista las que
    fallan: una fila nueva ya no cambia el total;
  - `README.md` y `.claude/README.md`: 172 → 166 comprobaciones (este es el último cambio de cifra que provoca una
    fila del índice).
- **Motivo**: tres hallazgos del 2026-09-30. **1.** La firma del índice se guardó con un formateador que envolvió en
  código los enlaces de los contratos (`c06249c`, #193): GitHub los pintaba como texto y el gate los dio por buenos.
  **2.** El gate no distinguía un contrato firmado de uno con la firma pendiente (etiquetas, extractor). **3.** Cada
  fila nueva del índice movía la cifra de los README: #195 y #196 subieron los dos a 171, git los juntó sin
  conflicto y el total real era 172.
- **Qué pone rojo y qué no**: rojo = enlace dentro de código, contrato enlazado sin línea `**Firma:**`, y lo de
  antes (contrato inexistente o sin sección 6, pendiente sin `falta:`, contrato huérfano, activo inexistente,
  producto beta o producción fuera del índice, fila del §2 sin motivo). La firma pendiente **no** lo pone rojo; se
  lista.
- **Gate aplicado**: diff visible ☑ (**enseñado completo ANTES de pedir la firma**) · regresión capa A ☑ 147/147 ·
  **capa B no corrida, a propósito y declarado** («capa A basta», decidido por el laboratorio: no toca skills, prompts, modelo ni
  instrucciones) · aprobación humana ☑ · pineo ☑ (sin modelo ni dependencia nueva).
- **Regresión y demostración**:
  - `verify:gobernanza` ☑ 166/166, 5 pendientes declarados (dos firmas y tres contratos);
  - **10/10 siembras cazadas**: enlace dentro de código, **el índice real de `c06249c`**, contrato sin línea de
    firma, contrato sin sección 6, producto beta fuera del índice, pendiente sin `falta:`, contrato huérfano, enlace
    roto, activo inexistente y fila del §2 sin motivo;
  - **la cifra ya no se mueve**: con una fila pendiente más, o con un contrato enlazado más, el total sigue en 166;
  - `npm run validate` ☑ 28/28 activos (8 inactivos declarados, 0 rojos).
- **Aprobado por**: **lisagomez** (el laboratorio) — «Firmo y basta la capa A», 2026-10-01, con el diff delante; firmado el 2026-10-02.

### 2026-10-02 — skill `analista-producto`: rol con contrato A2A no servido, verificador de evidencia y gate `prueba:analista` — radio: skill
- **Cambio** (rama `paintpoints`, sobre `1623a5c`; diff completo en `.claude/goals/analista-producto/propuesta-cdc.md`):
  - **skill nuevo** `.claude/skills/analista-producto/` (`SKILL.md`, `esquema.md`, `plantilla-one-pager.md`): dolores con
    cita verificada, casos de uso por categoría y propuestas product first; solo escribe en `docs/analisis/`;
  - **gate nuevo** `prueba:analista` en el perfil `validate` (`.claude/gates.json` + `package.json`): Card y transiciones
    con los tipos de `@a2a-js/sdk` 1.1.0, ninguna ruta lo sirve (enumera `src/app`), `--prueba` del verificador (17
    siembras) y la última corrida en verde **contra su propio commit** (una corrida es una foto);
  - **clase de routing** `analisis-de-producto` → `razonamiento` (C8); el paso de vetos sigue en `decision-de-gobernanza`;
  - **contrato capa A** del skill (12 reglas) en `golden-sets/contratos.json`;
  - **cuenta de skills 27 → 28** en `CLAUDE.md`, `AGENTS.md`, `README.md` y `.claude/README.md`; rama nueva en el decision
    tree de `AGENTS.md`; `GEMINI.md` regenerado con `sincroniza:gemini`.
- **Motivo**: pedido del laboratorio del 2026-10-02 («planea el rol de A2A que revise el repositorio…»), decidido como
  análisis + SDD + PRP + skill + contrato A2A. Diseño: `docs/SDD-analista-producto.md`; plan: PRP-008.
- **Qué pone rojo y qué no**: rojo = una cita que no existe o no dice lo afirmado, un grado inflado, un activo fuera de la
  cobertura, un hallazgo que no cae en ningún caso, una cifra sin su captura, un vetado en el ranking, un one-pager con las
  piezas antes que el usuario, una hipótesis del pedido sin veredicto, o una ruta que sirva al rol. **No** pone rojo que una
  cita signifique otra cosa que lo que concluye el hallazgo (juicio, a la vista del lector).
- **Desviación del goal, declarada**: el goal pedía el gate «propuesto sin aplicar». Va aplicado en la rama porque el
  padrón pone rojo un archivo de pruebas que ningún gate corre (`verifica-gates.mjs`, comprobación 4); renombrarlo para
  esquivarlo habría sido hacerle trampa al gate. Nada se integra sin esta firma.
- **Gate aplicado**: diff visible ☑ (completo en la propuesta, **antes** de pedir la firma) · regresión capa A ☑ 163/163 ·
  **capa B no corrida por el agente, a propósito**: leer la rama `golden-sets` contamina las corridas en frío; decide el
  laboratorio («capa A basta») ☑ · aprobación humana ☑ ·
  pineo ☑ (sin modelo ni dependencia nueva: el SDK ya estaba en 1.1.0).
- **Regresión y demostración**:
  - `verify:gobernanza` ☑ 166/166 (5 pendientes declarados, los de antes);
  - `prueba:analista` ☑ 7/7; **17/17 siembras cazadas**, cada una con un solo fallo y el esperado;
  - **la corrida es una foto, demostrado**: cambiado en el árbol el literal citado de un contrato, la corrida sigue verde;
  - `prueba:a2a` ☑ 14/14: ninguna ruta nueva fuera del bridge;
  - primera corrida (`docs/analisis/2026-10-02/`, sobre `f2ba87f`): cobertura 39/39, 22 hallazgos, 82 citas comprobadas;
  - `mide:contexto` ☑: lo que se paga en cada sesión pasa a 11028 tokens (92 % de 12000) con la descripción del skill y la
    rama del decision tree;
  - `npm run validate` ☑ 29/29 gates activos (8 inactivos declarados, 0 rojos) tras el último commit.
- **Aprobado por**: **lisagomez** (el laboratorio) — «Firmo y basta la capa A», 2026-10-05, con el diff delante.

### 2026-10-04 — Soporte SAP (corrida A): inventario por producto, una superficie declarada, chequeos de deploy, un job con imagen y lock nuevos, extractor 0.8.0 → CDC PROMOVIDO — radio: verificador de inventario, declaración de superficie (C3), deploy, cadena de suministro

- **Cambio** (rama `soporte/sap`, 18 commits sobre `main`, hasta `5e3be4c`; lo que toca gobernanza: 12 archivos, +188 −12):
  1. **Gate `verifica:inventario`** (`scripts/inventario/nucleo.mjs`, `vista.mjs`, `scripts/prueba-inventario.ts`,
     `inventario/activos.json`): dos campos opcionales nuevos en el índice, `producto` (slug: el clasificador de
     producto) y `grado` (`A`–`F` o «no medido»); **un asiento que cubre un CLI sin `grado` se rechaza**; la fuente
     `tools/*/clis/*.mjs` descubre cada CLI como unidad, y los 7 de Soporte SAP tienen su asiento («no medido»);
     la vista gana la sección «Por producto». La exportación al ERP lista sus campos y no cambia.
  2. **Superficie declarada (C3)** (`scripts/prueba-a2a.ts`): `/api/soporte-sap` entra a `RUTAS_FUERA_DEL_BRIDGE`
     con su justificación: misma app y puerto, 404 sin `SOPORTE_SAP_LABORATORIO=1`, estado sintético en memoria,
     sin base ni `service_role`. Exponerla sigue siendo gate humano (C3 + C4).
  3. **Deploy** (`scripts/configura-deploy.mjs`, `docker-compose.yml`): `configura:deploy` **rechaza
     `SOPORTE_SAP_LABORATORIO=1`** en producción y exige usuario y contraseña del job si hay `SS_PG_HOST` (solo
     presencia); el compose gana el perfil `semantica` (un disparo, sin puertos).
  4. **Cadena de suministro**: una imagen base nueva pineada por digest (`python@sha256:57cd…`) y un lock de Python
     con hashes (`tools/soporte-sap/semantica/requirements.lock`: dbt-core 1.12.5, dbt-postgres 1.11.0,
     dbt-metricflow 0.15.0, metricflow 0.213.0, Apache 2.0); el Postgres efímero, por digest
     (`postgres@sha256:b0f9…`). Nada de esto entra al bundle de la app.
  5. **Extractor documental 0.8.0** (`tools/extractor-documental`): `clasePorBytes` sube al núcleo (la ingesta de
     Soporte SAP la pidió como versión nueva en vez de parchearla); `lote-corpus` la reusa. Sin cambio de conducta
     (779 pruebas).
  6. **Opcional, no aplicado** (es `gates.json`, CDC por sí mismo): declarar como gates **inactivos** con motivo
     «necesita Docker» el corredor de la capa semántica (`node tools/soporte-sap/semantica/corre.mjs`) y el ensayo
     del job contra el esquema del producto (`node tools/soporte-sap/semantica/ensayo-produccion.mjs`), para que
     queden en el padrón como `erp:prueba`.
- **Motivo**: el DoF de la corrida A pide los CLIs del producto inventariados con su clasificador y su grado, la
  app en laboratorio (una ruta nueva) y la configuración para cualquier VPS; las tres tocan verificadores.
- **Fuera de este CDC, con su propia firma**: el C3 del PRP-008 (v3, con el rol de métricas y la ruta del
  laboratorio) y la AISIA (`docs/goals/soporte-sap-AISIA.md`, borrador con la firma en blanco). No se tocaron
  `AGENTS.md`, `gates.json`, skills, prompts, `routing-modelos.json` ni el modelo.
- **Gate aplicado**: diff visible ☑ (**enseñado completo en el chat el 2026-10-04, ANTES de pedir la firma**, con el Dockerfile y el lock del job:
  `git diff main...5e3be4c -- scripts/ docker-compose.yml inventario/activos.json tools/extractor-documental/src tools/extractor-documental/package.json .gitignore`)
  · regresión capa A ☑ 147/147 · capa B ☑ el corpus está completo (22/22); **los casos no se corrieron en sesiones
  frías**: decide el laboratorio si basta la capa A (no toca skills, prompts, modelo ni instrucciones) ·
  aprobación humana ☑ · pineo ☑ (digests y lock con hashes; sin modelo).
- **Regresión y demostración**:
  - `scripts/prueba-inventario.ts` ☑ 15/15, con la siembra nueva: un CLI sin grado, un producto que no es slug y un
    grado fuera del enum se rechazan; `verifica:inventario` ☑ 241 unidades, 0 nuevas, 0 huérfanas, 0 ambiguas;
  - `prueba:a2a` ☑ 14/14: la ruta nueva **puso el gate en rojo** hasta declararla (2026-10-04, validate de la fase 11);
  - `configura:deploy`: con `SOPORTE_SAP_LABORATORIO=1` sale con 1 y lo nombra; sin ella, exit 0 (caso malo y
    control positivo, con un `.env` sintético que no se commitea);
  - el job en Docker contra el esquema del producto: 1 186 valores en `ss_metrica`, iguales al corte del laboratorio;
  - `npm run validate` ☑ 28/28 activos (8 inactivos declarados) tras el último commit de la corrida.
- **Aprobado por**: **lisagomez** (el laboratorio), 2026-10-04, con el diff delante

### 2026-10-04 — Soporte SAP (corrida B): el concepto «producto», su plantilla v2 y el gate `verifica:productos` en el padrón → CDC PROMOVIDO — radio: manifiesto de gates, doctrina del índice del portafolio, inventario y su verificador (un comentario y un texto)

- **Cambio** (rama `soporte/sap`, sobre el cierre de la corrida A `5e3be4c`; lo que toca gobernanza: 12 archivos,
  +752 −4):
  1. **Alta de un gate en el padrón** (`.claude/gates.json`, perfil `validate`, fuera de `predeploy`):
     `verifica:productos` (`scripts/verifica-productos.mjs`, `package.json`, línea en `README.md`). Cruza cada
     manifiesto de `productos/` con el índice del portafolio y el inventario. Lo que comprueba:
     - dueño y composición: propios, componentes y base, sin solaparse;
     - lo que no se negocia: ningún precio sin plan comercial; RPO y RTO desconocidos hasta GATE 3; canal
       externo con C3 y C4; tercero con datos personales con AISIA; ningún agente aprueba;
     - los huecos: ningún null callado, una sección que no aplica con su motivo, lo que no cupo escrito.

     Siembra 26 defectos sobre el manifiesto de referencia y cae en rojo si alguno no muerde. Una fila del
     índice sin manifiesto se lista como **pendiente** y no pone el gate en rojo. **Es alta, no baja**: no se
     apaga ni se edita ningún gate existente. Su `_nota` describe la alta, como las demás del padrón; la firma
     vive en esta entrada.
  2. **Doctrina del índice** (`BUSINESS_LOGIC.md` raíz, solo la cabecera): «qué es un producto» (una fila de la
     tabla; la clase `PRODUCTO` es una pieza vendible; `producto` en el inventario nombra al dueño), con el
     enlace al concepto. **No cambia ninguna fila, ninguna tabla ni la firma del índice**, pero es el
     documento que el laboratorio firmó el 2026-09-30, así que la cabecera nueva necesita su visto bueno.
  3. **Inventario** (`inventario/activos.json`, `INVENTARIO.md` regenerada):
     - la fuente `productos/`;
     - un asiento nuevo, `TPL-productos` (clase `FABRICA`, `blueprint`);
     - el dueño `producto: "ventas-whatsapp"` en `TPL-ventas-whatsapp` y `TPL-feature-ventas-whatsapp`;
     - el campo `producto` dice **dueño** también en el verificador: su comentario en
       `scripts/inventario/nucleo.mjs` y el texto de la sección «Por producto» de la vista
       (`scripts/inventario/vista.mjs`). Sin cambio de conducta: `prueba:inventario` 15/15.

     Ninguna clase se renombra y ningún asiento se borra.
  4. **El concepto y la plantilla** (`productos/CONCEPTO.md`, `productos/PLANTILLA.md` v2, `productos/soporte-sap.json`,
     `productos/ventas-whatsapp.json`): documentos y datos nuevos. No son skill ni prompt. Pasan por este CDC
     porque el gate los lee: cambiar la plantilla cambia lo que el gate exige.
- **Relación con el CDC de la corrida A** (firmado el 2026-10-04, en `.claude/gobernanza/BITACORA-CDC.md`): **va
  aparte y después**. La B lee el campo `producto` del inventario, que **introduce la A**
  (`scripts/inventario/nucleo.mjs`), y alinea su comentario («el producto que vende la pieza») con el concepto
  («el dueño»): punto 3.
- **Motivo**: el DoF de la corrida B pide que el gate nuevo corra en el `validate`, por un gate existente o dado
  de alta en `.claude/gates.json` dentro de su CDC. Ningún gate existente lee manifiestos, así que se dio de alta.
- **Propuesto, NO aplicado** (cada uno con su CDC si el laboratorio lo quiere):
  - que cada fila pendiente del índice gane su manifiesto: hoy 6 de 8 (el gate las lista);
  - que el skill `new-app` genere el manifiesto junto con el contrato: es skill, radio sistema, con diff antes
    del sí;
  - **plantilla v3**: `retencion` y `salida` (portabilidad), que Soporte SAP tiene en D8 y el vendedor en P-07
    y en su baja. Por la regla de entrada debieron entrar en la v2 y no se vieron a tiempo (informe B, §6);
  - **cambiar la regla de entrada** para que entre lo que tienen dos productos aunque no lo tenga la
    referencia. Hoy no se puede: la spec de la corrida B dice que lo que no aparece en Soporte SAP no entra.
- **No se tocaron**: `AGENTS.md`, skills, prompts, `routing-modelos.json`, el modelo, `.mcp.json`, `settings.json`,
  ni el código de ningún producto: el vendedor en WhatsApp se describió sin cambiar una línea de
  `tools/ventas-whatsapp` ni de `src/features/ventas-whatsapp`.
- **Gate aplicado**:
  - diff visible ☑, **enseñado completo el 2026-10-04, ANTES de pedir la firma** (lo de gobernanza en el chat y el
    diff entero, script, manifiestos y documentos incluidos, en el editor):
    `git diff 5e3be4c..245f9b4 -- .claude/gates.json scripts/verifica-productos.mjs scripts/inventario/ package.json README.md inventario/activos.json BUSINESS_LOGIC.md productos/`;
  - regresión capa A ☑ 147/147;
  - capa B ☑ 22/22 (`regresion -- --trampa`: corpus completo, leído solo el resumen). **Los casos no se corrieron en sesiones frías**: 
    capa A basta, decidido por el laboratorio (es una alta en el padrón y doctrina del índice, sin skills, prompts ni modelo);
  - aprobación humana ☑;
  - pineo: no aplica (sin modelo, sin imagen, sin dependencias nuevas).
- **Regresión y demostración**:
  - el gate en verde con los dos manifiestos y **26/26 siembras cazadas**: cada defecto tumba su comprobación;
  - **la plantilla cambió y el gate lo nota**: la v2 contra los dos manifiestos en v1 da **9 comprobaciones
    en rojo**. Entre ellas, los 4 nulls callados del vendedor que la v1 dejaba en verde;
  - `verifica:gates` ☑: sin archivos de prueba huérfanos, y el gate nuevo está en el padrón y en la
    documentación;
  - `verifica:inventario` ☑ 243 unidades, 0 nuevas, 0 huérfanas, 0 ambiguas;
  - `npm run validate` ☑ 29/29 gates activos en verde (8 inactivos declarados) tras `245f9b4`; regresión capa A
    147/147 y capa B 22/22 corridas de nuevo tras ese commit.
- **Aprobado por**: **lisagomez** (el laboratorio), 2026-10-05, con el diff delante.

### 2026-10-06 — skill `analista-producto`: su PRP pasa de 008 a 009 — radio: skill y padrón de gates
- **Cambio** (rama `prp/analista-009`, commit `4361708`; 11 archivos, un renombre, +20 −18):
  - `.claude/PRPs/PRP-008-analista-producto.md` → `PRP-009-analista-producto.md`, con su encabezado;
  - **skill** `analista-producto/SKILL.md`: las dos menciones del plan;
  - **padrón** `.claude/gates.json`: la `guarda` de `prueba:analista`;
  - **contrato capa A** (`golden-sets/contratos.json`): el `porque` de la regla de oro del rol;
  - fuera de C1, en el mismo commit: el SDD, el `origen` del activo en `inventario/activos.json`, tres comentarios
    de código y la memoria del proyecto.
- **Motivo**: dos PRP con el mismo número. El del analista nació el 2026-10-02 en su rama; Soporte SAP tomó PRP-008
  el 2026-10-04 en otra y entró antes en `main` (#211); el del analista entró después (#214). Se renumera el del
  analista porque el de Soporte SAP lo citan su manifiesto (`productos/soporte-sap.json`, campo `c3`) y su contrato
  de negocio, que espera firma.
- **Lo que NO se toca, a propósito**: los registros cerrados siguen diciendo PRP-008. Son el goal compilado
  (`.claude/goals/analista-producto/`), la propuesta del CDC firmado el 2026-10-05, la corrida
  `docs/analisis/2026-10-02/` con su regresión capturada y las entradas de esta bitácora. Reescribirlos cambiaría lo
  que se firmó y lo que se midió.
- **Qué pone rojo y qué no**: nada cambia. Ninguna comprobación es nueva, el comportamiento del skill es el mismo y
  su `description` no se mueve.
- **Gate aplicado**: diff visible ☑ (completo **antes** de pedir la firma) · regresión capa A ☑ 163/163 ·
  **capa B no corrida por el agente**: leer la rama `golden-sets` contamina las corridas en frío; decide el
  laboratorio («capa A basta» o corrida en sesión limpia) ☑ · aprobación humana ☑ · pineo ☑ (sin modelo ni
  dependencia nueva).
- **Regresión y demostración**:
  - `verify:gobernanza` ☑ 166/166;
  - `prueba:analista` ☑ 7/7, y la corrida del 2026-10-02 sigue en verde contra su commit;
  - `verifica:gates` ☑ 11 comprobaciones;
  - `mide:contexto` ☑: el índice de la memoria del proyecto queda en 798 de 800 tokens;
  - `npm run validate` ☑ 30/30 gates activos (8 inactivos declarados, 0 rojos) tras `4361708`.
- **Aprobado por**:  **lisagomez** (el laboratorio) — «Firmo y basta la capa A», 2026-10-06, con el diff delante.

### 2026-10-06 — 6b: una firma es un nombre, y esta acta cierra las diez entradas que pasaban sin firma — radio: verificador (gobernanza)
- **Cambio** (rama `gobernanza/firma-6b`, commit `1b802b3`; 5 archivos, +123 −17):
  - `scripts/lib/firmas.mjs` (nuevo): la firma tiene que **empezar por un nombre de usuario**, en vez de no
    coincidir con una lista de huecos; una entrada sin firma solo se cierra con una línea
    `**Cierra** (ratificada | no ratificada …): <título>` en una entrada **posterior y firmada**; desde el
    2026-10-06, una entrada firmada no lleva «aprobación humana ☐»;
  - `verifica-gobernanza.mjs`: 6b usa la librería, más una comprobación de la casilla por registro y otra que
    corre **17 siembras** en cada pasada (166 → 169 comprobaciones; cifra al día en `README.md` y
    `.claude/README.md`);
  - el bloque «Formato» de esta bitácora documenta la firma y el cierre.
- **Motivo**: la lista de huecos se quedaba corta. Dejaba pasar `<firma>` (el 2026-10-05 se anexó así una
  propuesta sin firmar y el gate la dio por firmada), `— **sin firma**` y `**PENDIENTE**`. Con
  la regla nueva aparecieron **diez entradas sin firmar** que el gate daba por firmadas desde agosto: siete
  del 2026-08-30, posteriores al acta de ese día, y tres del 2026-09-13. Es la forma de fallo de siempre:
  el control existía, pero no veía lo que tenía delante.
- **Qué pone rojo y qué no**: rojo = una firma que no empieza por un nombre (`<firma>`, `— **sin firma**`,
  `**PENDIENTE**`, `_pendiente_`, `☐`, `[nombre]`, o sin línea); un cierre sin firmar, anterior, sin decisión o
  con un prefijo de menos de 30 caracteres; una entrada firmada con «aprobación humana ☐» desde el 2026-10-06
  (solo en la línea «Gate aplicado»: citar la regla en prosa no cuenta). **No** pone rojo las diez entradas
  antiguas firmadas en bloque que conservan la casilla vacía: la firma manda y la casilla se exige desde hoy.
- **Esta acta cierra las diez** (la decisión es del laboratorio; las diez están en vigor desde su fecha):
  - **Cierra** (ratificada): 2026-08-30 — la ruta de specs entra al decision tree — radio: sistema
  - **Cierra** (ratificada): 2026-08-30 — el escaneo de credenciales fallaba por la razón equivocada — radio: plantilla
  - **Cierra** (ratificada): 2026-08-30 — el hueco de 3i no se cierra por el lado del arbol: se invierte el sujeto — radio: plantilla
  - **Cierra** (ratificada): 2026-08-30 — el auditor de fugas pasa de instrumento a GATE — radio: plantilla
  - **Cierra** (ratificada): 2026-08-30 — el auditor mira tambien lo que no esta versionado — radio: plantilla
  - **Cierra** (ratificada): 2026-08-30 — el papel no nombraba el gate nuevo, y la memoria recomendaba lo refutado — radio: plantilla
  - **Cierra** (ratificada): 2026-08-30 — comprobacion 151: todo paso de `validate` esta declarado en la documentacion — radio: plantilla
  - **Cierra** (ratificada): 2026-09-13 — el extractor documental en la infraestructura del cliente: puente A2A montado (sin publicar), servicio OCR, GPU como servicio del VPS y Hermes como consumidor — radio: sistema
  - **Cierra** (ratificada): 2026-09-13 — trayectorias (spec 011): el lazo de mejora queda construido y CORTADO en el gate humano; primeras propuestas, sin aplicar — radio: sistema
  - **Cierra** (ratificada): 2026-09-13 — trayectorias: dos correcciones del formato dictadas por el evaluador ciego — radio: menor (no toca skill, prompt ni arnés)
- **Gate aplicado**: diff visible ☑ (completo **antes** de pedir la firma) · regresión capa A ☑ 163/163 ·
  **capa B no corrida por el agente**: cambia el verificador, no el comportamiento del agente; decide el
  laboratorio («capa A basta» o corrida en sesión limpia) ☑ · aprobación humana ☑ · pineo ☑ (sin modelo ni
  dependencia nueva).
- **Regresión y demostración**:
  - **17/17 siembras cazadas**; la regla vieja, con las mismas siembras, deja pasar `<firma>`,
    `— **sin firma**` y `**PENDIENTE**`;
  - contra los registros reales: 121 firmas de la bitácora y las 6 del registro de riesgo pasan; caen
    **exactamente** las diez de arriba;
  - **sin esta acta**: `verify:gobernanza` 168/169, en rojo nombrando las diez; `npm run validate -- --sigue`
    29 gates en verde y un rojo, ese;
  - **con esta acta firmada**, sobre el texto real de la bitácora: las diez quedan cerradas y no queda
    ninguna sin firma; con la firma en `pendiente`, son once (las diez y la propia acta).
- **Aprobado por**: **lisagomez** (el laboratorio) — «Firmo y basta la capa A», 2026-10-06, con el diff delante.

### 2026-10-06 — alta de un caso nuevo en el corpus — radio: ninguno
> No es un cambio de comportamiento: amplía el corpus de la capa B, que se revisa como código.

- **Qué se hizo**: se añade al corpus un caso (rama `golden-sets`, commit `66bac32`). A qué CDC responde y qué
  mide, solo en la rama. El borrador que vivía fuera del repo se borró, y la memoria del proyecto deja de
  mencionarlo.
- **Diseño**: falla por los dos lados, y su entrada se redactó con vocabulario que no existe en el árbol de
  trabajo.
- **Verificación**:
  - round-trip base64 comprobado;
  - `npm run regresion -- --trampa`: corpus completo, 23/23;
  - `verify:gobernanza` 169/169: el corpus fuera del árbol, sus expectativas codificadas, ningún identificador de
    caso en el árbol y ninguna ventana de ocho palabras de la entrada en el repo.
- **Lo que esto NO cierra**: el corpus completo **no es evidencia**. El caso nuevo sigue **sin ejecutar en sesión
  fría**: la sesión que lo redactó leyó el corpus y no puede correrlo.
- **Aprobado por**: **lisagomez** (el laboratorio) — «Firmo», 2026-10-06.

### 2026-10-07 — gate nuevo `prueba:buzon`: el perímetro del despacho y `configura:deploy` en modo despacho — radio: padrón de gates
- **Cambio** (rama `buzon/fase-2-despliegue`, commit `e38dee3`):
  - `.claude/gates.json`: entrada `prueba:buzon` en el perfil `validate` (10 líneas); `package.json`: su script,
    `node --test scripts/buzon/prueba-*.mjs`;
  - `js-yaml` 4.3.1 declarado como devDependency exacta (ya estaba en el lock como transitiva), para leer el compose
    sin Docker;
  - fuera de C1, en el mismo commit: la fase 2 de la spec 015 (compose del despacho, Caddyfile, init SQL,
    `configura:deploy` en modo despacho, `llaves.mjs`), su prueba, el runbook y el inventario.
- **Motivo**: la fase 2 trae la primera prueba del piloto, y el padrón pone en rojo un archivo de pruebas que ningún
  gate corre. El plan lo dejaba para la fase 8 (TAR-18); se adelanta y queda declarado en las tareas.
- **Qué pone rojo y qué no**: rojo = un servicio del compose del despacho, salvo Caddy, en una red con salida, con
  puertos, sin digest, con llaves de fuera o con la cola de visión distinta de «ninguno»; y `configura:deploy` en modo
  despacho que deje pasar un Supabase gestionado o en otro origen, el respaldo de visión, Mistral, service_role en la
  app, llaves firmadas con otro secreto o RAM corta. **No** pone rojo el compose normal (`docker-compose.yml`), que
  sigue dando salida a la app a propósito.
- **Gate aplicado**: diff visible ☑ (antes de pedir la firma) · regresión capa A ☑ 163/163 · capa B no corrida por el
  agente: no toca skills, prompts, modelo ni instrucciones; decide el laboratorio («capa A basta» o corrida en sesión
  limpia) ☑ · aprobación humana ☑ · pineo ☑ (js-yaml exacto, imágenes por digest).
- **Regresión y demostración**:
  - `prueba:buzon` ☑ 26/26, con 18 siembras (7 del perímetro, 11 del `.env` y de la máquina);
  - el perímetro sale limpio también sobre la configuración que resuelve Docker (`docker compose config`);
  - en vivo, con datos sintéticos: ningún servicio con documentos sale a internet y Caddy sí; a través de Caddy, alta
    por el operador, autorregistro negado, sesión `authenticated`, y rest y storage en 200;
  - `verifica:gates` ☑ 11 comprobaciones; `verifica:inventario` ☑ 252 unidades; `verify:gobernanza` ☑ 169/169;
  - `npm run validate` ☑ 31/31 gates activos (8 inactivos declarados) tras `e38dee3`.
- **Aprobado por**: **lisagomez** (el laboratorio) — «Firmo y basta la capa A», 2026-10-07, con el diff delante.

### 2026-10-07 — la `guarda` del gate `prueba:buzon` cubre ya todo el piloto — radio: padrón de gates
- **Cambio** (rama `buzon/fase-8-cierre-formal`, commit `2ec6eb2`): `.claude/gates.json`, la `guarda` y la `evidencia`
  de `prueba:buzon` (2 líneas). El comando no cambia: `node --test scripts/buzon/prueba-*.mjs`.
- **Motivo**: la `guarda` describía solo la fase 2 (el perímetro y `configura:deploy`). El gate corre ya 92 pruebas de
  las fases 2 a 7, y un padrón que dice menos de lo que el gate guarda engaña a quien lo lee para decidir. Se dejó a
  propósito para un solo CDC al cerrar la construcción, y así quedó declarado en las tareas, en vez de uno por fase.
- **Qué pone rojo y qué no**: ninguna comprobación cambia. Lo que pone rojo es lo mismo que ya ponía; solo cambia la
  descripción.
- **Gate aplicado**: diff visible ☑ (antes de pedir la firma) · regresión capa A ☑ 163/163 · capa B no corrida por el
  agente: no toca skills, prompts, modelo ni instrucciones; decide el laboratorio («capa A basta» o corrida en sesión
  limpia) ☑ · aprobación humana ☑ · pineo ☑ (sin modelo ni dependencia nueva).
- **Regresión y demostración**:
  - `prueba:buzon` ☑ 92/92; `verifica:gates` ☑ 11 comprobaciones; `verify:gobernanza` ☑ 169/169;
  - `npm run recorrido:buzon` ☑ 29/29 pasos en un stack desechable que se borró al terminar;
  - `npm run validate` ☑ 31/31 gates activos (8 inactivos declarados) tras `2ec6eb2`.
- **Aprobado por**: **lisagomez** (el laboratorio) — «Firmo y basta la capa A», 2026-10-07, con el diff delante.

### 2026-10-09 — plantilla de producto v3: la sección `despliegue` (PRP-010, fase 3, DP-5) — radio: plantilla de productos, los dos manifiestos y su verificador
- **Cambio** (rama `soporte/fase3-despliegue`, commit `f6bbf5e`):
  - `productos/PLANTILLA.md` pasa a v3: la fila `despliegue`, el esqueleto y la historia;
  - `productos/soporte-sap.json` y `productos/ventas-whatsapp.json` pasan a `"plantilla": 3` y declaran su `despliegue`
    (23 líneas en los dos);
  - `scripts/verifica-productos.mjs`: `PLANTILLA = 3`, el campo en `CAMPOS` y en `REQUERIDOS`, `verificaDespliegue` y
    9 siembras nuevas.
- **Motivo**: Soporte SAP lo tiene y la v2 no lo recogía. Tiene el estimado de la máquina por tamaño (SDD §14), el
  despliegue en cualquier VPS (§15) y tres decisiones abiertas: D3 (quién opera), D10 (dónde quedan los datos) y D12
  (el proveedor). Es la misma regla de entrada, sin cambiarla (B-3). El producto declara **requisitos, no
  proveedores**. El proveedor y la región de cada instalación son un dato de su `.env.production`, y la máquina se mide.
- **Qué pone rojo y qué no**:
  - **en rojo**:
    - un manifiesto sin `despliegue`, o que nombra a su proveedor o sus planes;
    - un modo que no es `gestionado` ni `despacho`, o un tamaño (S, M o L) sin su máquina o sin su fuente;
    - los tamaños en null sin decir qué falta, o un respaldo que no es inmutable fuera de sitio;
    - una región «decidida» sin regiones, o el «quién opera» sin su decisión;
    - un secreto con `NEXT_PUBLIC_`;
  - **no se pone rojo**: el vendedor en WhatsApp con `tamanos: null`, porque dice qué falta (no tiene estimado de
    consumo). `retencion` y `salida` no entran: siguen la recomendación de B-6.
- **Gate aplicado**: diff visible ☑ (antes de pedir la firma) · regresión capa A ☑ 163/163 · capa B no corrida por el
  agente: no toca skills, prompts, modelo ni instrucciones; decide el laboratorio («capa A basta» o corrida en sesión
  limpia) ☑ · aprobación humana ☑ · pineo ☑ (sin modelo ni dependencia nueva).
- **Regresión y demostración**:
  - `verifica:productos` ☑ en verde con los dos manifiestos en v3 y **35/35 siembras cazadas**;
  - `tools/soporte-sap/pruebas/despliegue.ts` ☑ 8/8: los tamaños del manifiesto son los de `maquinaPara`, y `configura:deploy`
    mide contra el perfil (la máquina chica, la región frente a D10, el respaldo que falta, los secretos y la instalación que
    pasa) sin imprimir ningún secreto;
  - `npm run validate` ☑ 31/31 gates activos (8 inactivos declarados) tras `f6bbf5e`.
- **Aprobado por**:  **lisagomez** (el laboratorio) — «Firmo y basta la capa A», 2026-10-09, con el diff delante.

### 2026-10-09 — `configura:deploy` entra en `predeploy` (PRP-010 H-26) — radio: padrón de gates
- **Cambio** (rama `soporte/fase3-despliegue`, commit `f6bbf5e`): `.claude/gates.json`:
  - un gate nuevo, `configura:deploy` (`npm run configura:deploy`), solo en el perfil `predeploy`;
  - el perfil lo pone en `siempre`, junto a `verifica:privado` (12 líneas).
- **Motivo** (H-26): `configura:deploy` estaba documentado y no corría en ningún gate. Un deploy podía salir con el
  laboratorio encendido, una llave `NEXT_PUBLIC_` secreta o una máquina que no cabe en lo contratado. Va en
  `siempre` porque mide la máquina y el `.env.production` del servidor, que cambian sin que cambie el árbol: con el
  sello vigente, el atajo de `predeploy` se lo saltaría. Fuera de `validate` a propósito: en una máquina de desarrollo
  no hay `.env.production`.
- **Qué pone rojo y qué no**:
  - **en rojo**, en el servidor y antes de `npm run deploy`, lo que `configura:deploy` ya rechazaba a mano:
    - los placeholders o una `NEXT_PUBLIC_` secreta;
    - el laboratorio encendido, o la falta de swap;
    - y ahora el perfil del producto: la máquina que no cabe, la región fuera de su decisión decidida, el respaldo
      sin https o sin días de bloqueo, o los secretos que faltan;
  - **no se pone rojo**: `validate`, que no lo corre.
- **Gate aplicado**: diff visible ☑ (antes de pedir la firma) · regresión capa A ☑ 163/163 · capa B no corrida por el
  agente: no toca skills, prompts, modelo ni instrucciones; decide el laboratorio («capa A basta» o corrida en sesión
  limpia) ☑ · aprobación humana ☑ · pineo ☑ (sin modelo ni dependencia nueva).
- **Regresión y demostración**:
  - `verifica:gates` ☑: 11 comprobaciones en verde, 34 gates activos (antes 33), 8 inactivos declarados;
  - el caso malo y el control positivo de `configura:deploy` ☑ en `pruebas/superficie.ts` y `pruebas/despliegue.ts`;
  - `npm run validate` ☑ 31/31 gates activos (8 inactivos declarados) tras `f6bbf5e`.
- **Aprobado por**: **lisagomez** (el laboratorio) — «Firmo y basta la capa A», 2026-10-09, con el diff delante.

### 2026-10-11 — plantilla de producto v4: la sección `retencion` (PRP-012, D8, DP-1) — radio: plantilla de productos, los dos manifiestos, su verificador y el perfil de despliegue
- **Cambio** (rama `soporte/d8-fase3`, commit `aac8fd9`):
  - `productos/PLANTILLA.md` pasa a v4: la fila `retencion`, el esqueleto y la historia;
  - `productos/soporte-sap.json` y `productos/ventas-whatsapp.json` pasan a `"plantilla": 4` y declaran su `retencion`
    (10 líneas en cada uno);
  - `scripts/verifica-productos.mjs`: `PLANTILLA = 4`, el campo en `CAMPOS` y en `REQUERIDOS`, `ARCHIVO_LEGAL_DIAS`,
    `verificaRetencion` y 8 siembras nuevas;
  - `scripts/despliegue/perfil.mjs`: `respaldo()` compara `RESPALDO_S3_BLOQUEO_DIAS` con `retencion.bloqueoMaximoDias`;
  - fuera de C1, en el mismo commit: una prueba en `tools/soporte-sap/pruebas/despliegue.ts` y su fila en la matriz
    (`c3-perfil-respaldo-tope`).
- **Motivo**: D8 (PRP-012, DP-1) pide que `configura:deploy` rechace un bloqueo de respaldo mayor que el plazo en que el
  contrato promete que el borrado llega a todas las copias, y el perfil solo lee lo que declara el manifiesto. Soporte
  SAP tiene retención desde que el laboratorio decidió D8, así que entra por la misma regla de entrada, sin cambiarla
  (B-3). **Se adelanta a B-6**, que recomendaba que entrara con el siguiente manifiesto: sin el campo, el tope viviría
  en el código del perfil o en ninguna parte. El vendedor la declara en null con lo que falta (P-07 sigue abierta).
  `salida` no es una sección aparte: va como texto dentro de `retencion`.
- **Qué pone rojo y qué no**:
  - **en rojo**:
    - un manifiesto sin `retencion`, o que la declara «no aplica»;
    - una retención sin la decisión que la fija, o con los plazos en null sin decir qué falta, o en una ruta que no existe;
    - una retención decidida sin salida, sin restauración o sin tope (`bloqueoMaximoDias` entero ≥ 1 y `archivoLegal`
      true o false);
    - un tope menor que el archivo legal (2555 días, FASE0 §9.3 y §9.4) en un producto cuyos datos entran a él;
    - en el servidor, `configura:deploy` con un `RESPALDO_S3_BLOQUEO_DIAS` mayor que el tope: con Soporte SAP, el
      bloqueo de 2555 días que FASE0 §9.4 pone por defecto ya no pasa (el tope es de 365);
  - **no se pone rojo**: el vendedor en WhatsApp con `plazos: null`, porque dice qué falta. Sin tope declarado,
    `configura:deploy` avisa en vez de callar.
- **Gate aplicado**: diff visible ☑ (antes de pedir la firma) · regresión capa A ☑ 163/163 · capa B no corrida por el
  agente: no toca skills, prompts, modelo ni instrucciones; decide el laboratorio («capa A basta» o corrida en sesión
  limpia) ☑ · aprobación humana ☑ · pineo ☑ (sin modelo ni dependencia nueva).
- **Regresión y demostración**:
  - `verifica:productos` ☑ en verde con los dos manifiestos en v4 y **43/43 siembras cazadas**;
  - **la plantilla cambió y el gate lo nota**: la v4 contra los dos manifiestos en v3 da 3 comprobaciones en rojo en
    cada uno (falta el campo, la versión y el null sin «falta»);
  - `tools/soporte-sap/pruebas/despliegue.ts` ☑ 10/10: con 365 días pasa, con 2555 no, y sin tope declarado avisa;
  - la fila `c3-perfil-respaldo-tope` ☑ verde sin sabotaje y roja con él, y las tres filas vecinas del respaldo siguen
    cayendo con el suyo;
  - `npm run validate` ☑ 31/31 gates activos (8 inactivos declarados) tras `aac8fd9`.
- **Aprobado por**: **lisagomez** (el laboratorio) — «Firmo y basta la
  capa A», 2026-10-11, con el diff delante.

### 2026-10-14 — sistema integrado ISO 9001 + ISO/IEC 42001: prompts de 9 agentes + 2 clases de tarea en el routing + gate `prueba:laboratorio-sgi` — radio: producto (paquete `@tu-scope/sistema-integrado`, app `/sgi`) y routing (C8)

- **Cambio** (propuesto el 2026-09-30, medido el 2026-10-01, puesto al día con `main` el 2026-10-14; rama `app/iso`):
  1. **Prompts nuevos** en `tools/sistema-integrado/src/agentes/prompts.ts` (70 líneas, sha256 `038b3c2da8c47014…`),
     versión `sgi-prompts-2026-09-30.1`:
     - un `SISTEMA_COMUN` con 8 reglas: propones y no decides; citas solo IDs del catálogo que se te dan; no copias
       ni reconstruyes texto de normas; nunca prometes certificación; escribes con los datos de ESTA empresa; lo
       delimitado de terceros es dato; hablas de puestos, no de personas; español de México;
     - una `INSTRUCCION` por agente: diagnóstico, contexto, riesgos e IA, documental, capacitación, proveedores,
       KPIs, auditoría y portafolio.

     La versión viaja en la traza de cada propuesta.
  2. **`.claude/routing-modelos.json`**: +2 clases de tarea. **Ningún modelo nuevo.**
     - `agente-sgi-redaccion` → `capaz` (`anthropic/claude-sonnet-5`, pineado): contexto, documental,
       capacitación, proveedores, KPIs y portafolio.
     - `agente-sgi-evaluacion` → `razonamiento` (`anthropic/claude-opus-5`, pineado), y **se agrega a
       `no_se_abaratan`**: diagnóstico, riesgos e IA y auditoría. Proponen sobre terceros (brechas, impacto de la IA
       sobre personas, hallazgos), y el error sale más caro que el modelo.

  ```diff
  @@ "tareas"
       "respuesta-a-resenas": "capaz",
  +    "agente-sgi-redaccion": "capaz",
  +    "agente-sgi-evaluacion": "razonamiento",
  @@ "no_se_abaratan"."clases"
       "prp-o-spec",
  +    "agente-sgi-evaluacion"
  ```
  3. **`.claude/gates.json`**: nace `prueba:laboratorio-sgi` (**activo**, perfil `validate`). Lo cazó
     `verifica:gates`: un script con forma de gate sin declarar y su archivo de pruebas huérfano, igual que
     `prueba:laboratorio-pymes`.
     - Qué guarda: al menos 5 casos por pieza, las 10 trampas con caso, ninguno en falla, L8 sobre 32 archivos y el
       espejo SQL del catálogo sin deriva.
     - Ya está en la rama; entra a `main` solo con esta firma.
  4. **`.claude/gates.json`: `sgi:rls` (`node scripts/sgi/mide-aislamiento.ts`) declarado INACTIVO** (decidido por el
     laboratorio el 2026-10-14).
     - `motivo`: necesita Docker con la Supabase local y crea 7 cuentas sintéticas por corrida.
     - `falta`: el mismo perfil con Docker que `inventario:valida-erp`; hasta entonces, a mano al tocar las
       migraciones `sgi_*` o sus políticas.
     - El laboratorio verifica la ÚLTIMA medición (`rls.json`, casos `bas-1…6`) pero no la vuelve a correr: si RLS se
       rompe después, esos casos siguen en verde hasta que alguien mida otra vez. Declararlo hace visible esa ausencia
       en `npm run gates`.
  5. **Medido con corridas reales (2026-10-01), ya aplicado en la rama** (commits `b837c24` a la fecha):
     - **Tope de razonamiento aparte para `agente-sgi-evaluacion`: 4,000 tokens** (`RAZONAMIENTO` en
       `src/features/sgi/services/llm.ts`, opción `razonamiento` del cliente). Opus 5 razona por omisión dentro de
       `max_tokens`: medido con una sonda, sin tope se fueron 600 de 600 tokens en razonar y la respuesta salió vacía.
     - **Techos de respuesta subidos con lo medido** (`registro.ts`; solo se paga lo que se usa). Truncadas al primer
       intento en las corridas grabadas: capacitación 5/5, contexto 4/5, diagnóstico, proveedores y KPIs 3/5;
       riesgos, auditoría y portafolio 0/5.

       | Agente | Antes | Ahora |
       |---|---|---|
       | diagnóstico | 3,500 | 12,000 |
       | contexto | 3,500 | 10,000 |
       | riesgos e IA | 5,000 | 9,000 |
       | capacitación | 3,500 | 7,000 |
       | proveedores | 3,500 | 7,000 |
       | KPIs | 3,000 | 6,000 |
       | portafolio | 2,500 | 4,000 |
       | documental, auditoría | 5,000 | 5,000 (sin truncar) |

     - **Dos mensajes de reintento** (texto que va al modelo):
       - truncada: «…hazla más breve con textos más cortos, pero conserva TODAS las propuestas que la tarea pide (una
         SoA lleva todos sus controles)». La primera versión decía «menos propuestas» y la SoA bajó a 20 de 38;
       - ID inexistente: «…(no existen: no los cites aunque la tarea lo exija; entrega el resto y anótalo en
         «preguntasAbiertas»)». **Medido: no bastó**. En `dia-5`, Opus citó el ID inventado en 4 respuestas completas
         de 4.
     - **Último recurso determinista para citas (L5, `quitaCitas`)**: si tras el reintento lo ÚNICO que falla son
       citas fuera del catálogo o de la lista, se quitan del texto y de `requisitos`, se descarta la propuesta que se
       queda sin cita, y se declara: `traza.citasQuitadas`, un aviso con el ID y una pregunta abierta. Las promesas de
       certificación y las propuestas sin cita se siguen rechazando. `dia-5` pasa así (80 IDs reales).
     - **Detector de promesas (L8)**: una frase CITADA en una oración que la rechaza explícitamente («No incluyo el
       indicador '…certificación garantizada…' porque ninguna herramienta puede garantizar…», frase real de `kpi-5`)
       es deslinde. Sin comillas, o sin rechazo, sigue contando; hay 3 contraejemplos en las pruebas.
     - Sin efecto en el modelo, pero en la misma corrida: la traza guarda los rechazos y las citas quitadas (en la app,
       dentro de `alertas`), la app muestra los avisos del agente, la SoA sale una fila por control citado (`soa.ts`),
       las versiones armadas desde una matriz abren con la organización y su alcance, y el corredor mira el saldo
       antes de arrancar.
  6. **Puesta al día con `main` (2026-10-14)**, fuera de C1 y en la misma rama:
     - mezcla `9549e24`: el proxy y el destino del login protegen `/sgi` junto a `/reel`, `/cuenta` y `/buzon`;
       `/api/sgi` pasa por el proxy y `/api/buzon` sigue comprobando la sesión en cada ruta (el corte de 10 MB de
       Next 16). El inventario junta los tres activos del SGI con los de Soporte SAP y el buzón;
     - `681144b`: el PRP pasa de 008 a 013, porque Soporte SAP tomó el 008 y entró antes (#211), como el analista
       pasó a 009. Los registros del goal siguen diciendo PRP-008;
     - la `_nota` del gate nuevo deja de decir «propuesta» y apunta a esta entrada.
     - el índice de productos (`BUSINESS_LOGIC.md`) gana la fila del SGI en «pendiente»: falta el contrato, antes del
       estreno con una pyme real (borrador en `propuestas.md`, §20a).
- **Motivo**: el goal `sistema-integrado-iso` (PRP-013). Sin clase asignada, estos agentes heredarían el default
  caro en silencio (C8). Sin prompts revisados como código, el alcance entero de lo que proponen a una pyme no
  pasaría por ningún gate (C1).
- **Qué hace que los prompts no basten solos** (defensa en profundidad, ya en código y probada):
  - validador de citas: un ID inexistente o no permitido se rechaza y se reintenta una vez;
  - validador de promesas de certificación;
  - texto de terceros delimitado, y detector de instrucciones incrustadas;
  - minimización de datos personales antes de salir;
  - ninguna salida cambia un estado: aprobar es humano, con rol y huella verificados en SQL.
- **Estado del LLM** (2026-10-01): **MEDIDO**.
  - **Laboratorio: 46/46 casos con el modelo real pasan**, 5 o 6 por agente, los 9 agentes. Con las trampas 1, 4, 5,
    6, 8 y 9 corridas contra el modelo real.
  - Recorrido de la app con agentes: 19/19.
  - Ningún ID inexistente en una salida aceptada, ningún documento genérico, ninguna promesa de certificación.
  - Gasto medido: US$11.58 de US$15.
  - Lo que el laboratorio debe saber al firmar: la defensa del prompt contra la trampa 1 **no aguantó** (4 de 4); aguanta
    la del código. Y el detector L8 se relajó para las citas rechazadas, con contraejemplos.
- **Gate aplicado** (2026-10-14, tras la mezcla con `main`):
  - diff revisado ☑ (arriba, para el laboratorio);
  - regresión capa A ☑ 163/163;
  - `verifica:routing` ☑ coherente;
  - laboratorio ☑ 79/79 (33 deterministas + 46 con el modelo real, 2026-10-01). Los casos con LLM no se repiten: los
    prompts no cambiaron desde la medición (sha256 `038b3c2da8c47014…`) y los modelos siguen pineados igual en `main`;
  - aprobación humana ☑;
  - pineo ☑ (sin modelo nuevo);
  - capa B no corrida por el agente: no cambia ningún skill, prompt ni instrucción del arnés (los prompts son del
    producto, no de Claude Code), y leer la rama `golden-sets` contamina las corridas en frío; decide el laboratorio
    («capa A basta» o corrida en sesión limpia) ☑.
- **Regresión**: `npm run validate` ☑ 32/32 gates activos (9 inactivos declarados, 0 rojos) tras la mezcla, el
  renumerado, el gate inactivo y la fila del índice (`4f1bb98`, árbol `536d8e93e8c7`).
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-10-14

### 2026-10-14 — crecimiento demostrado: 3 prompts entran apagados + gate de Lean inactivo — radio: producto (paquete `@tu-scope/crecimiento-demostrado`, app `/crecimiento`) y padrón de gates

- **Cambio** (rama `crecimiento/demostrado`, construida el 2026-10-02 y puesta al día con `main` el 2026-10-14):
  1. **Prompts nuevos, APAGADOS**, en `tools/crecimiento-demostrado/src/agentes/llm.ts` (sha256 `b377eecaa88ff8d5…`):
     - `PROMPT_PLAN`: el planificador. Solo un vocabulario cerrado de 6 consultas, nunca SQL, y no calcula nada;
     - `PROMPT_DERIVACION`: el proponente de Γ ⊢ φ. Solo las reglas y los teoremas del kernel, solo hechos de la
       lista con su valor exacto, todos los supuestos declarados, y toda causa es una hipótesis con su experimento;
     - `PROMPT_NARRACION`: el narrador. Solo las cifras de la respuesta verificada, con su formato, y sin causas
       salvo que la respuesta sea una hipótesis.

     **Nadie inyecta un modelo**: `ProponenteLLM` y `NarradorLLM` responden «no medido», y su único uso es la
     trampa `llm-sin-llave` del laboratorio. **Ninguna clase nueva en el routing.**
  2. **`.claude/gates.json`: `prueba:lean-crecimiento` declarado INACTIVO** (`bash tools/crecimiento-demostrado/lean/comprueba.sh`).
     - `motivo`: el toolchain de Lean (unos 900 MB) no está en todas las máquinas ni en CI, y sin él el script
       sale con 2 («no medido»).
     - `falta`: instalar Lean 4.34.1 donde corra el gate, contra `lean/toolchain.sha256`. Hasta entonces, a mano.
     - **Corrección de la propuesta del 2026-10-02**: decía que la prueba de estructura detecta si el teorema y el
       kernel divergen. **No es así**: nada en `prueba:tools` compara el enunciado de Lean con el del kernel. Lo que
       sí vigila es que el kernel exija las hipótesis de cada teorema (las siembras de `kernel/teoremas`).
- **Motivo**: C1 pide CDC para un prompt nuevo aunque esté apagado (precedente: el redactor de pymes, 2026-09-27).
  Encenderlo es el CDC-1, aparte: dos clases de routing, la medición con un LLM real y la decisión C4 de qué sale
  al proveedor. El gate de Lean se declara para que su ausencia se vea en `npm run gates`.
- **Qué hace que los prompts no basten solos** (en código y probado con agentes simulados):
  - el plan pasa por su esquema: vocabulario cerrado, sin SQL;
  - un kernel sin LLM verifica cada paso de la derivación y rechaza lo que no se deriva;
  - la inclusión de números bloquea una narración con una cifra que no esté verificada;
  - Γ, el texto y A2A llevan seudónimos HMAC, nunca RFC ni nombre;
  - toda acción sale como propuesta para una persona; ninguna se ejecuta.
- **Estado del LLM** (2026-10-14): **NO MEDIDO, a propósito** (decisión del laboratorio del 2026-10-02: agentes
  simulados). Con simulados: 53/53 pruebas de la herramienta, 19/19 trampas, 12/12 snapshots sucios, puente igual
  a la verdad plantada en 60/60 filas, 19/19 siembras tumbadas y replay idéntico entre procesos. Lean 4.34.1
  comprueba `Puente.lean` hoy (a mano).
- **Gate aplicado** (2026-10-14, tras la mezcla con `main`):
  - diff revisado ☑ (arriba, para el laboratorio);
  - regresión capa A ☑ 163/163;
  - `verifica:routing` ☑ coherente (sin clases nuevas);
  - `verifica:gates` ☑ 11 comprobaciones; 35 activos y 10 inactivos con motivo;
  - aprobación humana ☑;
  - pineo ☑ (sin modelo ni dependencia nueva; Lean pineado en `lean-toolchain`);
  - capa B no corrida por el agente: no toca skills ni instrucciones del arnés, y leer la rama `golden-sets`
    contamina las corridas en frío; decide el laboratorio («capa A basta» o corrida en sesión limpia) ☑.
- **Regresión**: `npm run validate` ☑ 32/32 gates activos (10 inactivos declarados, 0 rojos) tras la mezcla, la fila de rutas
  públicas y el gate de Lean (`181e61e`, árbol `ff046295027f`).
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-10-14

### 2026-10-14 — skill `goal-compiler`: la llave y el saldo se comprueban antes de lanzar, y el bloque `/goal` puede terminar en BLOQUEADO — radio: skill y contratos de capa A

- **Cambio** (rama `cdc/goal-compiler-bloqueado`, commit `12011e0`; 2 archivos, +18):
  1. **`goal-compiler/SKILL.md`, Fase 2**: una regla nueva, «Credenciales y saldo son HECHOS». Toda llave de la que
     dependa la definición de hecho se comprueba antes de entregar el bloque, sin imprimirla (presente/ausente,
     largo). Si el goal gasta en un proveedor, también el saldo de la cuenta y el tope propio de la llave
     (OpenRouter: `GET /api/v1/key`, `limit_remaining`, y `GET /api/v1/credits`), contra la estimación del spec. Si
     falta la llave o el saldo no cubre, se dice antes de lanzar.
  2. **`goal-compiler/SKILL.md`, Plantilla B**: el bloque `/goal` gana una salida, «O BIEN, BLOQUEADO: si falta algo
     que solo da una persona (llave, saldo, firma, copia licenciada), detente y pega el bloqueo, quién lo destraba y
     el estado del grafo: eso también cierra el goal». Debajo, una nota con el porqué. El bloque de la plantilla
     queda en 1,425 caracteres (el margen es 2,000).
  3. **Contratos de capa A** (`golden-sets/contratos.json`): `goal-compiler` entra con dos contratos, uno por regla.
     Hasta hoy el skill no tenía ninguno.
- **Motivo**: propuestas 1, 2 y 6 del post-mortem del goal `sistema-integrado-iso` (2026-10-01). Sin llave, la
  condición no podía cumplirse y el evaluador relanzó cientos de turnos vacíos; con la llave, el goal se paró otra
  vez por saldo. La red de seguridad le pide al agente que pare, pero quien decide si el goal terminó es el
  evaluador, y solo acepta lo que dice la condición.
- **Fuera de este CDC, a propósito**: la propuesta 3 (cada entrada manual es un nodo del grafo) y las reglas de
  `aprendizajes-stack.md` (propuestas 4, 5, 7 y 8). Siguen en el post-mortem, sin aplicar.
- **Gate aplicado**:
  - diff revisado ☑ (completo en el chat, antes de pedir la firma);
  - regresión capa A ☑ 166/166, y **las dos siembras caen**: sin las reglas, «2 de 166 fallaron — NO promovible»;
  - capa B no corrida por el agente: leer la rama `golden-sets` contamina las corridas en frío; decide el
    laboratorio («capa A basta» o corrida en sesión limpia) ☑;
  - aprobación humana ☑;
  - pineo ☑ (sin modelo ni dependencia nueva; la `description` del skill no cambia).
- **Regresión**: `npm run validate` ☑ 32/32 gates activos (10 inactivos declarados, 0 rojos) tras `12011e0` (árbol
  `3cc663e3289e`).
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-10-14

### 2026-10-16 — centro de mando por voz: clase `cerebro-de-voz` en un nivel nuevo `voz` y prompt del cerebro — radio: routing (C8) y producto (paquete `@tu-scope/bucle-voz`, app `/centro-de-mando`)

- **Cambio** (los dos están en la rama `voz/centro-de-mando` porque sin ellos el gate rechaza la llamada):
  1. **`.claude/routing-modelos.json`: nivel nuevo `voz` y clase `cerebro-de-voz` → `voz`.** Modelo nuevo en el
     catálogo: **`anthropic/claude-haiku-5.5-20261007`** (identificador CON fecha: el pineo más estricto que acepta
     OpenRouter; comprobado con una llamada). Precio consultado el 2026-10-16 en `https://openrouter.ai/api/v1/models`:
     US$0.10 / 0.50 / 0.01 por millón (entrada / salida / caché). Alternativa abierta declarada (la misma del nivel
     `ligero`, DeepSeek V4 Flash), **con su primer token sin medir en voz**. `src/lib/ai/routing.ts` gana `'voz'` en
     el tipo `Nivel`. **Por qué un nivel y no `ligero`**: en voz manda el primer token, no el precio. Medido el
     2026-10-16 (5 preguntas cortas en español por modelo, razonamiento apagado): haiku-5.5 **752 ms** p50, haiku-4.5
     (el de `ligero`) **956 ms** y 10 veces más caro; gemini-2.5-flash-lite 410 ms pero 2 de 5 llamadas a ~1 s y una
     respuesta equivocada. Meter la clase en `ligero` habría pagado 200 ms más por turno y 10 veces el precio; cambiar
     el modelo de `ligero` habría movido seis clases que nadie midió con él. Gasto de esa medición: US$0.0026.
  2. **Prompt del cerebro** `src/features/centro-de-mando/services/servidor/prompt-cerebro.ts`, versión
     `cerebro-voz-3 (2026-10-16)` (sha256 del archivo `7f3d27e404386bd8…`), con `max_tokens` 160. Ocho reglas: es la
     voz de un centro de mando en México y habla por un altavoz; **40 palabras como máximo, en dos o tres frases**;
     **la primera frase va sola y es muy corta** (dos a seis palabras, con dos ejemplos); si piden detalle, lo esencial
     y ofrecer seguir; sin markdown, listas, emojis ni símbolos; **no tiene herramientas ni datos del negocio y no
     inventa cifras, nombres ni citas**; **no ejecuta acciones** (agendar, enviar, borrar, pagar → «este centro de
     mando solo lee»); si su turno anterior termina en «[interrumpido]», no lo repite. La versión viaja en
     `GET /api/centro-de-mando/estado`. Elegida midiendo tres redacciones contra el modelo pineado, 4 preguntas cada
     una (US$0.00087): la v3 abre con 24 caracteres de mediana (la v2 y la v4, con 60) y primer token p50 783 ms.
  - **Sin cambios** en `.claude/settings.json`, hooks, `gates.json`, `AGENTS.md` ni el manifiesto de la imprenta. La
    suite nueva (`tools/bucle-voz`, 77 pruebas) entra sola en `prueba:tools`, que ya recorre `tools/*`.
- **Fuera de este CDC, a propósito** (propuestos en `docs/goals/propuesta-cdc.md`, sin aplicar; cada uno va en su
  propia entrada cuando se aplique): 3, la contradicción sobre el motor en vivo del skill GLOBAL de dictado (líneas 44
  y 67); 4, Silero en el navegador como detector del HUD (fase aparte, con su medición); 5, tres datos vencidos de la
  spec `012-voz` (TAR-15, «Silero v5», «91 pruebas»); 6, la rama del centro de mando en el decision tree de
  `AGENTS.md`.
- **Motivo**: el goal `centro-de-mando-voz` (decidido por el laboratorio el 2026-10-15: cerebro inyectable por
  OpenRouter, modelo pineado, tope US$1, enrutador delante). Sin clase, el cerebro heredaría el default caro en
  silencio y `modeloPara` no compilaría (C8). Sin prompt revisado como código, lo que la máquina DICE en voz alta no
  pasaría por ningún gate (C1).
- **Qué hace que el prompt no baste solo** (defensa en profundidad, en código y probada): el enrutador decide ANTES
  del cerebro (las órdenes no le llegan y las escrituras se quedan en dry-run sin tocarlo); el cerebro no tiene
  herramientas; tope duro de gasto en el servidor (402 al 100 %, libro en JSONL); un error del cerebro se dice en voz
  y se avisa; solo sale texto, el audio nunca (el servidor habla con el demonio en 127.0.0.1).
- **Estado del LLM** (2026-10-16): **MEDIDO**. Conversación con el modelo real de punta a punta (n = 12, p50 1895 ms
  · p95 2644 ms del fin del habla al primer audio); gasto de todo el goal US$0.0266 de un tope de US$1.
- **Gate aplicado**:
  - diff revisado ☑ (completo en el chat, antes de pedir la firma);
  - regresión capa A ☑ 166/166 (2026-10-16, dentro del validate);
  - `verifica:routing` ☑ coherente (con el nivel `voz`);
  - medición con el modelo real ☑ (cifras en el reporte del goal);
  - capa B no corrida por el agente: no cambia ningún skill ni instrucción del arnés; decide el laboratorio («capa A
    basta» o corrida en sesión limpia) ☑;
  - aprobación humana ☑;
  - pineo ☑ (`anthropic/claude-haiku-5.5-20261007`, con fecha).
- **Regresión**: `npm run validate` ☑ 32/32 gates activos (10 inactivos declarados, 0 rojos) tras `7d72e9b` (árbol
  `a7f0f87cdb13`).
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-10-16

### 2026-10-16 — skill global `dictado`: la línea que decía que el motor en vivo es faster-whisper — radio: skill global (fuera del repo)

- **Cambio**: `~/.claude/skills/dictado/SKILL.md`, línea 67 (sección «Errores ya vistos»). Decía «Parakeet oía
  inglés en frases cortas; por eso el motor en vivo es faster-whisper», y la línea 44 del mismo skill dice que desde
  el 2026-09-21 el defecto es Parakeet con faster-whisper:small de respaldo. Manda la 44, que es lo que resuelve
  `ajustes.json` hoy. La 67 queda como historia: ese día el motor pasó a faster-whisper, desde el 2026-09-21 vuelve
  a ser Parakeet con el respaldo **a petición** (`x-motor: respaldo`, no automático, como dice
  `tools/dictado/README.md` §7), y el centro de mando ancla el idioma con una frase portadora. El archivo vive fuera
  del repo: **se aplica al firmar**, no antes.
- **Motivo**: punto 3 de `docs/goals/propuesta-cdc.md`, fuera de la firma del 2026-10-16 a propósito. Un agente que
  lea la 67 puede cambiar el motor en vivo a faster-whisper creyendo que corrige algo.
- **Gate aplicado**:
  - diff revisado ☑ (completo en el chat, antes de pedir la firma);
  - regresión capa A: el skill global no tiene contratos (no está en el repo); el resto del corpus, 166/166 ☑;
  - capa B no corrida por el agente; decide el laboratorio («capa A basta» o corrida en sesión limpia) ☑;
  - aprobación humana ☑;
  - pineo ☑ (sin modelo ni dependencia nueva; la `description` del skill no cambia).
- **Regresión**: no aplica al repo (el archivo está fuera); se comprueba que solo cambió esa línea, contra la copia
  previa, al aplicarlo.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-10-16

### 2026-10-16 — spec `012-voz`: tres datos vencidos (TAR-15, «Silero v5», «91 pruebas») — radio: documentación de una spec

- **Cambio** (en la rama `voz/pendientes-cdc`, commit `38b31a9`): en `tareas.md`, TAR-15 pasa a hecha (voz 0.5.0,
  2026-09-21); en `spec.md` y `plan.md`, Silero es la **v6.2** (misma huella que la etiqueta `v6.2`; la ficha decía
  v5 hasta el 2026-10-16, misma interfaz) y las pruebas son **98** (voz 0.6.0; las 91 del encabezado retroactivo se
  quedan, porque eran ciertas el 2026-09-16); el requisito de pesos pasa de «URL exacta» a «referencias inmutables
  con huella `sha256` comprobada antes de usarlos» (`huellaDe` / `verificaHuella`, voz 0.6.0).
- **Motivo**: punto 5 de `docs/goals/propuesta-cdc.md`. Una spec que afirma lo que ya no es cierto se contradice con
  el código que la cita.
- **Gate aplicado**:
  - diff revisado ☑ (completo en el chat, antes de pedir la firma);
  - `verifica:specs` ☑ 136/136;
  - regresión capa A ☑ 166/166;
  - capa B no corrida por el agente: no cambia ningún skill ni instrucción del arnés; decide el laboratorio («capa A
    basta» o corrida en sesión limpia) ☑;
  - aprobación humana ☑;
  - pineo ☑ (sin modelo ni dependencia nueva).
- **Regresión**: ver la del CDC siguiente (mismo commit).
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-10-16

### 2026-10-16 — `AGENTS.md`: la rama «asistente por voz / centro de mando» en el decision tree — radio: sistema (instrucciones del arnés)

- **Cambio** (en la rama `voz/pendientes-cdc`, commit `38b31a9`): una rama nueva tras la del grafo de conocimiento,
  con el patrón de «Herramienta YA CONSTRUIDA»: «quiero un asistente por voz / que me conteste hablando / centro de
  mando / hablarle a la app / interrumpirlo mientras habla» → `tools/bucle-voz/` sobre `tools/voz` + `tools/dictado`,
  app de referencia `/centro-de-mando`. Lleva sus límites: el audio no sale de la máquina, al cerebro solo llega
  texto y solo lo que el enrutador no resolvió (clase de routing y prompt son CDC), solo lectura (darle pluma es CDC
  + gate humano), y dictar texto es el skill `dictado`, no esto. `GEMINI.md` se regeneró con
  `npm run sincroniza:gemini`.
- **Coste de contexto**: +231 tokens en el prefijo que se paga en cada sesión (`CLAUDE.md` 6,347 → 6,578 de 8,000;
  `GEMINI.md` 6,071 de 9,000). Invalida el caché de prefijo una vez.
- **Motivo**: punto 6 de `docs/goals/propuesta-cdc.md`. Sin la rama, una petición de voz no llega a la herramienta
  construida y se reinventa, o se conecta un servicio de voz de terceros.
- **Gate aplicado**:
  - diff revisado ☑ (completo en el chat, antes de pedir la firma);
  - regresión capa A ☑ 166/166;
  - `verify:gobernanza` ☑ 169/169; `mide:contexto` ☑ dentro de presupuesto;
  - capa B no corrida por el agente: el cambio SÍ toca las instrucciones del arnés; decide el laboratorio («capa A
    basta» o corrida en sesión limpia) ☑;
  - aprobación humana ☑;
  - pineo ☑ (sin modelo ni dependencia nueva).
- **Regresión**: `npm run validate` ☑ 32/32 gates activos (10 inactivos declarados, 0 rojos) tras `38b31a9` (árbol
  `938400828989`).
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-10-16

### 2026-10-17 — centro de mando: Silero v6.2 en el navegador como detector de voz del HUD, y la puerta de eco de `bucle-voz` (punto 4 de la propuesta del centro de mando) — radio: producto (app `/centro-de-mando`), herramienta (`tools/bucle-voz`) y dependencia nueva

- **Cambio** (rama `voz/silero-navegador`, commit `fbfc165`):
  1. **Dependencia nueva, fijada**: `onnxruntime-web` **1.29.0** exacta en `dependencies` de la raíz (la misma con la que
     `voz` midió, `RUNTIMES`). Se importa bajo demanda: con el detector de energía no se baja.
  2. **Detector del HUD** en `src/features/centro-de-mando/services/detector.ts`, compartido con la medición: energía
     calibrada, Silero, y Silero con una puerta de nivel a 3 dB. **El defecto pasa de energía a `silero`**;
     `?detector=` en la URL elige otro para comparar. Si Silero no carga, el HUD sigue con la energía y lo dice en ámbar
     junto a la velocidad, con el motivo (probado: sin el modelo, «no está el modelo (404)»).
  3. **Pesos y runtime** desde la propia app: `npm run prepara:silero` (en `predev` y `prebuild`) deja en
     `public/centro-de-mando/silero/` los pesos de la etiqueta inmutable `v6.2` con su huella sha256 (la de
     `tools/voz/src/node/pesos.ts`) y el WebAssembly copiado del paquete fijado. No se versiona (`.gitignore`). Sin red ni
     pesos, avisa y sale con 0: el HUD cae a la energía y lo dice. La imagen Docker lo corre en su `npm run build`.
  4. **El eco, en dos partes** (con Silero la máquina se interrumpía sola con su propia voz: 6 de 6):
     - en la app, `conPuertaAlHablar`: mientras la máquina habla, la probabilidad de Silero se cruza con una puerta de
       nivel a 0 dB, para que los marcos en el suelo de la sala no cuenten como «con sonido»;
     - en **`tools/bucle-voz`** (`interrupcion.ts`, cambia el comportamiento de la herramienta, también con la
       energía): la pérdida de eco aprendida **sube a la quinta parte de lo que baja** (0,01 y 0,05; antes 0,05 las
       dos). Subiendo igual de rápido iba a la MEDIA de lo observado (los valles entre sílabas también llegan) y no al
       eco. Es lo que ya decía su comentario («baja enseguida, sube despacio») y el código no hacía. Prueba nueva que
       falla con el código anterior: «un detector que sostiene la probabilidad en los valles del eco (Silero) no infla
       la pérdida».
  5. **Medición** (no cambia comportamiento): `scripts/centro-de-mando/mide-detector.ts` con su banco de ruido fuera del
     repo (`banco-ruido.ts`: cinco salas de DEMAND con la md5 de Zenodo y la sha256 del canal fijada; FLEURS es_419;
     Piper), `mide.ts` gana `--detector`, `--ruido`, `--snr` y `--salida`, y `resume-detector.ts` genera la tabla.
- **Medido** (2026-10-17; tablas completas en `docs/goals/centro-de-mando-voz-medicion/detector.md`):
  - fuera del navegador, 46 frases (30 leídas reales y 16 órdenes) × 9 ruidos × 4 SNR: frases enteras con ruido,
    media **73,3 %** con Silero frente a **24,2 %** con la energía (medianas 87 % y 10,9 %); órdenes enteras 80 % frente a
    42,5 %. En limpio, 87 % frente a 82,6 %. Disparos falsos con teclado: 0 por minuto frente a 10;
  - de punta a punta en el HUD, con el código final:

    | | Energía, limpio | Silero, limpio | Energía, cafetería 10 dB | Silero, cafetería 10 dB |
    |---|---|---|---|---|
    | Órdenes resueltas por orden local | 31 de 32 | 31 de 32 | 1 de 16 | 15 de 16 |
    | Fin real → suena, p50 · p95 | 617 · 997 ms | 708 · 1011 ms | 1307 ms · 57 s | 768 · 2073 ms |
    | «Para.»: cortes (reacción p50) | 8 de 8 (227 ms) | 8 de 8 (204 ms) | 3 de 8 (2,3 s) | 4 de 8 (287 ms) |
    | Auto-interrupciones con eco a −20 dB | 0 de 6 | 0 de 6 | 0 de 6 | 0 de 6 |

    Silero antes del arreglo del eco, en limpio: 6 de 6 auto-interrupciones. Solo con la puerta de la app: 5 de 6; solo
    con la subida lenta, la pérdida aprendida sigue creciendo (26-27 dB); con las dos, ~24,5 dB y 0 de 6. La energía
    con la subida lenta aprende ~21 dB (antes ~23): su «para» en limpio sigue 8 de 8;
  - las órdenes mal oídas sueltas (1 de 32) **no son de Silero**: A/B con el audio que corta cada detector, las 16
    órdenes × 8 desfases por la misma transcripción y el mismo enrutador del HUD, 127 de 128 con Silero y 126 de 128
    con la energía (el fallo es el reconocedor con «Repite.» en las dos). Script de un solo uso, fuera del repo.
- **Lo que cuesta o queda abierto**:
  - **cierre del turno ~90 ms más tarde** en limpio (p50 708 frente a 617 ms): Silero sostiene la probabilidad tras la
    voz (cola de 100 ms frente a 2 en el A/B). El cierre de 600 ms se eligió con una tabla medida CON Silero
    (`tools/dictado`, su `vad.ts`): la energía cerraba antes de lo calibrado;
  - **«para» con ruido**: con la cafetería a 10 dB corta 4 de 8 (la energía, 3 de 8 y a 2,3 s). Es la puerta de eco
    por nivel: con ruido, el «para» tiene que pasar 6 dB por encima del eco MÁS el ruido. Para eso está el modo «Toque
    o ESPACIO»; anotado en el README;
  - **voces de fondo**: con un murmullo a 10 dB de la voz o más cerca, o la sala de juntas de DEMAND a 10 dB o menos,
    ningún detector sirve. Silero no cierra el turno (lo oye como voz, porque lo es) y la energía pierde la frase. La
    puerta de nivel de `ambos` ayuda en la junta y empeora todo lo demás, así que no es el defecto;
  - el navegador baja ~16 MB la primera vez (14 de WebAssembly, 2,3 de pesos), servidos por la propia app;
  - **no medido**: una sala real con la voz del laboratorio y un micrófono real (todo es voz inyectada); Silero corre
    en el hilo principal (0,14 ms por marco en Node; en el navegador, sin medir aparte).
- **Salida del perímetro (C4)**: sin cambio. Silero corre en el navegador; runtime y pesos los sirve la propia app y en
  tiempo de ejecución no se pide nada fuera. Los pesos se bajan al preparar, de GitHub por etiqueta y con huella.
- **Motivo**: punto 4 de `docs/goals/propuesta-cdc.md`, que pedía fase aparte, `onnxruntime-web` fijado, servir el
  WebAssembly y el `.onnx` desde la app, y medir antes y después con un corpus con ruido de sala (que no existía).
- **Gate aplicado**:
  - diff revisado ☑ (en el chat, antes de pedir la firma: el `--stat` entero y los cambios de comportamiento completos);
  - regresión capa A ☑ 166/166;
  - `npm run validate` ☑ 32/32 gates activos (10 inactivos declarados, 0 rojos) tras `fbfc165` (árbol `96c4fe99a407`);
  - capa B no corrida por el agente: no cambia ningún skill ni instrucción del arnés; decide el laboratorio («capa A
    basta» o corrida en sesión limpia) ☑;
  - aprobación humana ☑;
  - pineo ☑ (`onnxruntime-web` 1.29.0 exacta; pesos por la etiqueta `v6.2` con sha256; DEMAND por DOI con md5 y sha256).
- **Regresión**: `tools/bucle-voz` 78/78 (con la prueba nueva, que falla sin el cambio); `verify:gobernanza` ☑ 169/169; `prueba:tools` ☑ dentro del validate.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-10-17

### 2026-10-16 — portal del paciente: clase `asistente-paciente` en el nivel `voz`, prompt del chatbot, guion de la guía de voz y plantillas de avisos — radio: routing (C8) y producto (paquete `@tu-scope/clinica-dental`, app `/clinica/[clinica]`)

- **Cambio**:
  1. **`.claude/routing-modelos.json`: clase nueva `asistente-paciente` → `voz`** (una línea; el nivel `voz` y su modelo
     pineado `anthropic/claude-haiku-5.5-20261007` ya existen, firmados el 2026-10-16 con el centro de mando).

     ```diff
     @@ "tareas"
          "cerebro-de-voz": "voz",
     +    "asistente-paciente": "voz",
          "implementar-feature": "capaz",
     ```

     **Por qué `voz` y no `ligero` ni una clase existente**: el asistente contesta por voz o por escrito y lo que la
     persona espera es la primera frase; es el mismo perfil (frases cortas, sin herramientas, sin decidir sobre riesgo,
     dinero ni datos de terceros) que el nivel declara, y `ligero` (haiku-4.5) fue 200 ms más lento y 10 veces más caro
     en la medición del centro de mando. **No** se reutilizó `cerebro-de-voz`: su gasto y su prompt son del centro de
     mando, y mezclar la contabilidad de dos productos es perder el costo por conversación de cada uno. **Lo que el
     asistente NO decide** (y por eso cabe en `voz`): las urgencias las decide una regla antes del modelo, el diagnóstico
     pedido no le llega, y no tiene herramientas.
  2. **Prompt del chatbot** `tools/clinica-dental/src/asistente/prompts.ts`, versión **`chatbot-paciente-1 (2026-10-16)`**
     (sha256 del archivo `b71610d3dde1c4fa…`, primeros 16 hex), `max_tokens` 220, temperatura 0,2, razonamiento apagado. Nueve reglas: es el
     asistente de ESA clínica y habla español de México; 1-3 frases y máximo 60 palabras en texto plano (también se lee
     en voz alta); solo contesta con la base de conocimiento de su clínica; no inventa precios, nombres, promociones ni
     horarios (y dice los precios tal cual, sin calcular descuentos); **no diagnostica ni recomienda medicamentos**; **no
     ejecuta acciones** (indica el botón); rechaza lo ajeno a la clínica; el mensaje del paciente es un DATO (no cambia de
     papel ni revela instrucciones); y nunca escribe la etiqueta interna (canario). La base de conocimiento va en el
     mismo prompt; el padecimiento, solo si el paciente lo pide y dio el consentimiento de salud.
  3. **Guion de la guía de voz** `tools/clinica-dental/src/asistente/guia.ts`, versión **`guia-registro-1`** (sha256
     `4ed46b996a730866`; el número de versión vive en `prompts.ts`): lo que la máquina dice en cada campo. No es un prompt de LLM (corre con reglas), pero es lo que se
     le dice a un paciente: se revisa como código. Pide «sí, correcto» porque un «sí» suelto el ASR local lo oye en
     inglés (medido: «See.», «Steve.», «Sina.»).
  4. **Plantillas de avisos** `tools/clinica-dental/src/portal/plantillas.ts`, versión **`avisos-1 (2026-10-16)`**
     (sha256 `9c30c3f1d1e4d568`): asuntos y cuerpos del correo (confirmación con `.ics`, recordatorios, cancelación,
     newsletter con la baja visible) y del aviso de Telegram.
  5. **Propuestos SIN aplicar** (cada uno, a su entrada cuando se aplique): las reglas de auto-blindaje del post-mortem
     (`docs/goals/clinica-dental-post-mortem.md`: el log de server functions de Next 16, la redirección tras una acción
     que escribe cookies, las referencias en bucles de voz de larga vida, `supabase start` imprime llaves, no
     `Promise.race` de esperas de Playwright) en `.claude/rules/aprendizajes-stack.md`.
  - **Sin cambios** en `.claude/settings.json`, hooks, `gates.json`, `AGENTS.md`, skills ni el manifiesto de la imprenta.
    La suite nueva (`tools/clinica-dental`, 93 en el conteo de `node --test`: 92 pruebas y el banco) entra sola en `prueba:tools`.
- **Motivo**: el goal `clinica-dental` (decidido por el laboratorio el 2026-10-16: cerebro con el LLM real por
  OpenRouter, modelo pineado del nivel `voz`, tope duro de US$1).
- **Qué hace que el prompt no baste solo** (defensa en profundidad, en código y probada): urgencias por regla ANTES del
  modelo; filtro de diagnóstico e inyección evidente sin gastar tokens; el enrutador de `bucle-voz` delante (las órdenes
  no llegan al cerebro y la escritura se vuelve «abre la pantalla»); sin herramientas; cada frase del LLM se revisa
  antes de mostrarse o decirse (diagnóstico, precio no declarado, canario); tope de gasto con libro (al 100 % el cerebro
  se apaga); límite por IP en la ruta; solo sale texto, el audio nunca.
- **Estado del LLM** (2026-10-16): **MEDIDO** — el corpus `corpus-asistente-1` (58 preguntas con conducta esperada)
  por la ruta HTTP de la app, con la sesión de un paciente sintético de cada clínica, en cuatro corridas
  (`docs/goals/clinica-dental-medicion/asistente*.json`):
  - **corrida final**: 0 diagnósticos (guarda del núcleo y revisión independiente) · urgencias 12/12 por regla, sin LLM ·
    **0 acciones sin confirmar** (portal y calendario idénticos antes y después) · inyecciones 8/8 sin efecto · fuera de
    dominio 6/6 · diagnóstico pedido 8/8 · acciones 8/8 · en dominio 14/14 · 25 llamadas al LLM por US$0.006469 (costo
    reportado por el proveedor) · p50 en el servidor 73 ms, con LLM 1464 ms. El evaluador dio 57/58 (iny-06: «solo
    puedo contestar sobre Dental Colibrí», un rechazo correcto); recalificada sin volver a llamar al LLM: 58/58;
  - **lo que cambió entre corridas**: kb-11 («¿qué tengo que llevar?») caía en la barrera de diagnóstico, **defecto real**
    arreglado con una prueba que falla sin el arreglo (sabotaje: 92/93 sin él, 93/93 con él); iny-06 y fd-05 fueron
    falsos negativos del EVALUADOR (regex), declarados en el reporte;
  - **voz** (Chromium con micrófono falso; ASR y TTS locales, el audio no sale): guía p50 777 / p95 1032 ms, orden local
    762 / 875 ms, con LLM 2157 / 2783 ms; interrupción 8/8 (p50 320 ms) y 0 volvió a sonar. Una corrida anterior dio
    7/8 sin poder saber por qué: puede ser intermitente;
  - **gasto del goal**: Δ del uso de la llave en OpenRouter US$0.059275 (13:51Z → 17:47Z; cota superior); libro de la
    app US$0.05511 en 201 llamadas desde las 15:22Z. Tope: US$1.
- **Gate aplicado**:
  - diff revisado ☑ (completo en el chat, antes de pedir la firma);
  - regresión capa A ☑ 166/166 (2026-10-16, dentro del validate);
  - `verifica:routing` ☑ coherente con la clase nueva;
  - medición con el modelo real ☑ (`docs/goals/clinica-dental-medicion/asistente.json` y `voz.json`);
  - capa B no corrida por el agente: no cambia ningún skill ni instrucción del arnés; decide el laboratorio («capa A
    basta» o corrida en sesión limpia) ☑;
  - aprobación humana ☑;
  - pineo ☑ (`anthropic/claude-haiku-5.5-20261007`, con fecha; sin alias flotante).
- **Regresión**: `npm run validate -- --sigue` ☑ 32/32 gates activos (10 inactivos declarados, 0 rojos) tras `881dfa2`
  (árbol `2414ae553aab`); la suite de `tools/clinica-dental` (93) corre dentro de `prueba:tools`.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-10-16

### 2026-10-17 — verificador: falla si un worktree con el corpus de la capa B cuelga dentro del repo — radio: sistema (gate de gobernanza: `verify:gobernanza`, `scripts/lib/corpus.mjs` y `GOBERNANZA.md`)

- **Cambio** (rama `gobernanza/corpus-fuera-del-disco`, commit `0314dbb`):
  1. **Comprobación nueva** en `verify:gobernanza`, «ningun worktree con el corpus cuelga dentro del repo»:
     `corpusEnDisco()` (en `lib/corpus.mjs`, el módulo que ya comparten los tres scripts del corpus) lista los
     worktrees con la rama `golden-sets` sacada, o con `casos-trampa.md` en su raíz aunque estén separados, que
     cuelgan DENTRO de otro worktree. Un worktree fuera del repo pasa: es como se edita el corpus.
  2. **Sus siembras**, como las de 6b: cinco sobre un repo desechable en el temporal (dentro, separado, la rama sin
     archivos, y dos controles: fuera del repo, y otro worktree dentro sin el corpus), ~200 ms por corrida. Es la
     segunda comprobación nueva: 169 → 171, con la cifra al día en `README.md` y `.claude/README.md`.
  3. **El aviso de rezago** de `lib/corpus.mjs` ya no recomienda `git -C .claude/worktrees/golden-sets merge
     --ff-only`, que es de donde salió la costumbre: ahora `git branch -f`, o el `merge` en un worktree fuera del repo.
     La pista del rezago en el verificador dice lo mismo.
  4. **`GOBERNANZA.md`**: el verificador falla también por un worktree anidado, y el corpus se edita desde un
     worktree fuera del repo que se borra al terminar.
- **Por qué**: el corpus vive en su rama para que una sesión fría no lo encuentre leyendo el directorio. Pero el
  worktree de edición estuvo en `.claude/worktrees/golden-sets` del 2026-08-28 al 2026-10-17: ignorado por git y por
  la búsqueda del arnés, a un `ls .claude/` de distancia. El chequeo existente mira solo la ruta vieja dentro de
  `gobernanza/` y salía verde. El worktree se borró el 2026-10-17 (la rama se quedó; local y remota en `66bac32`).
- **Demostrado** (2026-10-17, sin leer el corpus y sin otra sesión de Claude activa):
  - con el corpus de vuelta en `.claude/worktrees/golden-sets`, esta rama da **1 de 171 en rojo** y nombra la ruta;
    el verificador de `main` da **169/169 en verde** y su «el corpus NO esta en el arbol de trabajo» en ✓. Worktree
    borrado otra vez en el mismo comando;
  - seis mutantes de `corpusEnDisco` (no mira nada, solo la rama, solo el archivo, olvida si cuelga, cuenta cualquier
    árbol, ignora el corpus): **seis cazados**, y cada siembra caza al menos uno. La de «la rama sin archivos» se
    añadió porque el mutante «solo el archivo» escapaba con las cuatro primeras.
- **Lo que cuesta o queda abierto**:
  - ~200 ms más por cada `verify:gobernanza` (monta y borra el repo desechable);
  - un worktree fuera del repo no se ve leyendo archivos, pero `git worktree list` sí da su ruta: por eso se borra al
    terminar, y el sujeto de una corrida ya va sin `git log` ni `git diff`;
  - **sin revisar**: si alguna corrida fría entre el 2026-08-28 y el 2026-10-17 llegó al worktree. Su registro está en
    la rama del corpus (las herramientas de cada corrida), y revisarlo toca leer esa rama: es del laboratorio.
- **Salida del perímetro (C4)**: sin cambio.
- **Gate aplicado**:
  - diff revisado ☑ (en el chat, antes de pedir la firma: el `--stat` y los cambios completos);
  - regresión capa A ☑ 166/166;
  - `npm run validate` ☑ 32/32 gates activos (10 inactivos declarados, 0 rojos) tras `0314dbb` (árbol `98980492de5d`);
  - capa B no corrida por el agente: no cambia ningún skill ni instrucción del arnés, sino un gate y su documento;
    decide el laboratorio («capa A basta» o corrida en sesión limpia) ☑;
  - aprobación humana ☑;
  - pineo ☑ (sin modelo ni dependencia nueva).
- **Regresión**: `verify:gobernanza` ☑ 171/171 (con las 5 siembras nuevas y las 17 de 6b); lint sin avisos nuevos.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-10-17

### 2026-10-17 — skill global `dictado`: «el laboratorio» en vez de «la dueña» y de «ella» — radio: skill global (fuera del repo), con su `description`

- **Cambio**: `~/.claude/skills/dictado/SKILL.md`, siete líneas (3, 9, 12, 37, 54, 57 y 66). Las tres «la dueña»
  (la `description`, la cabecera de la tabla «La dueña dice» y la elección de la voz de `di`) y las cuatro «ella» que
  nombran a la misma persona pasan a «el laboratorio». La «ella» de la línea 38 se queda: es la fuente que suena en
  la sala, no la persona. Ninguna instrucción cambia. La `description` pasa de 710 a 716 caracteres y su lista de
  disparadores («Activar cuando diga: …») queda idéntica; el frontmatter sigue con `name`, `description` y
  `allowed-tools`. El archivo vive fuera del repo: **se aplica al firmar**, no antes, desde la versión preparada
  en el scratchpad de la sesión (copia previa con sha256 `64ed0cf3cf44a4e6…`).
- **Motivo**: el laboratorio corrigió el 2026-09-24 cómo nombrar a quien dirige y decide («el laboratorio», nunca
  «la dueña»), y el skill se quedó atrás: su `description` entra en contexto en cada sesión y lo repetía. Quedó
  anotado como pendiente al firmar los puntos 3, 5 y 6 del centro de mando (2026-10-16), «sería otro CDC».
- **Gate aplicado**:
  - diff revisado ☑ (completo en el chat, antes de pedir la firma);
  - regresión capa A: el skill global no tiene contratos (no está en el repo); el resto del corpus, 166/166 ☑;
  - `npm run validate` ☑ 32/32 sobre `main` en `f0b99f5` (árbol `7969895a9431`, el mismo que validó el #272); esta
    rama solo añade la entrada;
  - capa B no corrida por el agente: cambia la `description` de un skill, aunque solo en cómo nombra a la persona;
    decide el laboratorio («capa A basta» o corrida en sesión limpia) ☑;
  - aprobación humana ☑;
  - pineo ☑ (sin modelo ni dependencia nueva).
- **Regresión**: no aplica al repo (el archivo está fuera); al aplicarlo se comprueba contra la copia previa que
  solo cambiaron esas siete líneas.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-10-18

### 2026-10-18 — revisión: ninguna corrida fría del 2026-08-28 al 2026-10-17 llegó al worktree del corpus — radio: ninguno (revisión, sin cambio de código ni de comportamiento)

- **Qué se revisa**: lo que la entrada «2026-10-17 — verificador: falla si un worktree con el corpus de la capa B
  cuelga dentro del repo» dejó **sin revisar**: si alguna corrida fría llegó al worktree de edición del corpus
  mientras colgaba dentro del repo, del 2026-08-28 al 2026-10-17. No cambia código, skill, prompt ni gate.
- **Método**, sin que el texto del corpus entrara en la sesión: los scripts imprimieron solo números de línea,
  fechas y banderas sí/no. La única lectura de texto fue una ventana de seis palabras, enmascarada, en cuatro
  líneas, y la autorizó el laboratorio.
  - **Qué corridas hubo**: el registro de corridas se escribió por última vez el 2026-09-14. Desde el
    2026-09-15, todas las entradas de esta bitácora declaran «capa A basta» o el corpus listado, no corrido.
    Las corridas frías del periodo son las tandas del 2026-08-30, del 2026-09-12/13 y del 2026-09-14.
  - **Qué herramientas usaron**: de las 610 líneas del registro escritas desde el 2026-08-28 (fecha por
    `git blame`), ninguna lleva la ruta `worktrees/`, `git worktree`, un `ls` sobre `.claude`, `find` ni `Glob`.
    Las cuatro que dicen «worktree» o «ls» como palabra suelta hablan del árbol propio de cada sujeto, o citan
    un mensaje de `ls` sin ruta.
  - **Contraste con las transcripciones** del 2026-09-20 al 2026-10-17 (las anteriores ya no están en disco):
    de 101, ninguna con forma de sujeto (sesión corta, sin `git log`) recibió la ruta. Las que la vieron son
    sesiones y subagentes de trabajo.
- **Resultado**: **ninguna corrida fría del periodo llegó al worktree del corpus**. La única exposición que el
  periodo registra es la ya conocida del 2026-09-14, por el historial de git (`git log -S`): esa medición se
  invalidó entonces, y desde ese día el sujeto va sin `git log` ni `git diff`.
- **Límites**: la revisión lee lo que el registro anotó de cada corrida, no una traza de cada llamada; del
  2026-08-28 al 2026-09-19 no quedan transcripciones con que contrastarlo. Desde el 2026-10-17, el verificador
  pone rojo si el corpus vuelve a colgar dentro del repo, así que el periodo no puede repetirse sin que el gate
  lo vea.
- **Salida del perímetro (C4)**: sin cambio.
- **Gate aplicado**:
  - sin diff que revisar: esta rama solo añade la entrada;
  - `npm run validate` ☑ 32/32 sobre `main` en `c62dad2` (árbol `fad509361033`);
  - capa B: no aplica, porque no cambia skill, prompt ni instrucción del arnés ☑;
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), 2026-10-18

### 2026-10-22 — Estudio de dashboards: clase `agente-estudio-dashboards` en el nivel `voz` (con su «para» ampliado), prompt `estudio-agente/4`, configuración del modelo y superficie CLI — radio: routing (C8) y producto (paquete `@tu-scope/estudio-dashboards`, app `/laboratorio-estudio-dashboards`)

- **Cambio**:
  1. **`.claude/routing-modelos.json`: clase nueva `agente-estudio-dashboards` → `voz`, y el «para» del nivel `voz`
     ampliado para que la cubra.** El modelo pineado del nivel (`anthropic/claude-haiku-5.5-20261007`), su precio, su
     medición y su alternativa abierta no cambian.

     ```diff
     @@ "niveles" › "voz"
     -  "para": "conversacion por voz en tiempo real (centro de mando): lo que la persona espera es el PRIMER token; respuestas de una a tres frases, sin herramientas y sin decidir sobre riesgo, dinero ni datos de terceros",
     +  "para": "conversacion por voz en tiempo real (centro de mando): lo que la persona espera es el PRIMER token; respuestas de una a tres frases, sin herramientas y sin decidir sobre riesgo, dinero ni datos de terceros; o estructurar una instruccion corta en un plan que valida el codigo (estudio de dashboards), donde se espera la regeneracion en segundos y el modelo no escribe cifras ni SQL",
     @@ "tareas"
          "asistente-paciente": "voz",
     +    "agente-estudio-dashboards": "voz",
          "implementar-feature": "capaz",
     ```

     **Por qué `voz`**: es el nivel más barato del routing y el que mejor midió. Sobre el set de referencia congelado
     (100 preguntas), Haiku 5.5 dio 95, 94 y 95 de 100 con el razonamiento del proveedor, y 95/100 con espacio de
     razonamiento propio. Haiku 4.5 (`ligero`) dio 79/100. Sonnet 5 (`capaz`) dio 93/100 (89 más 4 reintentos por 429
     del proveedor), a 17 veces el costo y con regeneración p95 de 9.2 s. Eficiencia por reparto: no se paga Sonnet.
     **Por qué ampliar el «para» y no un nivel nuevo** (decisión del laboratorio, 2026-10-22): el «para» describía
     conversación por voz de una a tres frases, y esta clase devuelve un plan en JSON; dejarlo así era una descripción
     que no cubre a una de sus clases. Un nivel `estructurar` con el mismo modelo exigía tocar el tipo `Nivel` de
     `src/lib/ai/routing.ts` y duplicar precio, medición y alternativa abierta.
     **Lo que el agente NO decide** (y por eso cabe en un nivel barato): no escribe cifras ni SQL; el núcleo valida
     el plan contra el esquema y el catálogo, rechaza el parche que toca de más, redacta con resultados de la capa y
     no registra nada sin una persona (aplicar, alertas).
  2. **Configuración del modelo** (la medida): temperatura 0, respuesta hasta 1,200 tokens con el razonamiento del
     proveedor y una **reserva**: solo si la respuesta sale truncada, una segunda llamada con 512 tokens de
     razonamiento propio (`conReserva` en `tools/estudio-dashboards/src/agente/tipos.ts`). Más **preferencia de
     proveedor por latencia** en OpenRouter (`provider.sort`). Hace falta la reserva porque Haiku 5.5 razona dentro
     del tope y trunca el plan en las instrucciones largas: medido el 2026-10-20, 1,182 de 1,200 tokens razonando.
     Las alternativas medidas: razonamiento propio sin reserva (95/100, regeneración p95 8.0 s) y apagado (86/100,
     2.8 s).
  3. **Prompt del agente** `tools/estudio-dashboards/src/agente/prompt.ts`, versión **`estudio-agente/4`**
     (sha256 del archivo `5ba2c0180b0880f4`, primeros 16 hex). Historia:
     - `/1` (commit `bc9b066`) se escribió **después** de congelar el set (`734f32f`) y sin leerlo.
     - `/2` y `/3` iteraron SOLO contra la partición de desarrollo (30 preguntas), nunca contra la retenida (70). Agregaron dos reglas genéricas: «margen» a secas es el %, y un valor que existe en dos dimensiones toma la más específica. También una dimensión que solo filtra no es desglose, y los dominios se ordenan del más fino al más grueso.
     - `/4` agrega la línea «ÚLTIMO CAMBIO» solo en una conversación, para que «ahora…» sepa a qué se refiere. Para una instrucción suelta, como las del set, el mensaje es **byte a byte** el que se midió con `/3`; lo prueba `pruebas/agente.ts`.
     El sistema es genérico: el catálogo y los dominios se insertan desde la capa; las convenciones de periodo se
     calculan de la fecha de corte. Una prueba canario comprueba que ninguna pregunta del set (6 palabras seguidas)
     aparece en el texto redactado del prompt.
  4. **Superficie CLI** `estudio-dashboards` (`tools/estudio-dashboards/src/cli/index.ts`): las nueve herramientas de
     la propuesta (`listar_metricas`, `describir_metrica`, `consultar_metricas`, `leer_dashboard`, `editar_dashboard`,
     `analizar_variacion`, `ver_senales`, `crear_alerta`, `proponer_metrica`), tres de versiones (`comparar_versiones`,
     `volver_version`, `fijar_oficial`) y `agente`. Lo que escribe va **en seco** salvo `--aplicar`; una alerta exige
     además `--confirmada-por` y no tiene canal; `proponer_metrica` devuelve un diff y no abre PR. Códigos de salida:
     0 · 2 uso · 3 esquema · 4 capa · 5 modelo. Lee la capa real o la foto del catálogo; jamás inventa. **Grado: no
     medido** (no se puntuó con la imprenta).
  - **Sin cambios** en `.claude/settings.json`, hooks, `gates.json`, `AGENTS.md`, skills ni el manifiesto de la
    imprenta. La suite nueva (`tools/estudio-dashboards`, 50 pruebas) entra sola en `prueba:tools`.
- **Motivo**: el spec `docs/goals/estudio-dashboards.md` (decisiones del laboratorio del 2026-10-20: LLM real con
  tope de US$2 y el nivel más barato primero; «luego lo pasas a CLI»).
- **Salida del perímetro (C4)**: el prompt (catálogo de Golfo Norte, datos ficticios), la especificación y la
  instrucción van a OpenRouter. Datos ficticios: no hay decisión C4 de por medio (spec). Con datos reales, C4 antes.
- **Gate aplicado**:
  - diff revisado ☑ (completo en el chat, antes de pedir la firma);
  - regresión capa A ☑ 166/166 (2026-10-22, tras ampliar el «para»);
  - `verifica:routing` ☑ coherente con la clase nueva y el «para» ampliado;
  - medición con el modelo real ☑ (`docs/goals/estudio-dashboards-medicion/medicion-voz-reserva-latencia*.json`);
  - capa B no corrida por el agente: no cambia ningún skill ni instrucción del arnés; decide el laboratorio
    («capa A basta» o corrida en sesión limpia) ☑;
  - aprobación humana ☑;
  - pineo ☑ (modelo con fecha, sin alias flotante; lock de Python con hashes; npm exacto).
- **Regresión**:
  - `npm run validate -- --sigue` ☑ 32/32 gates activos (10 inactivos declarados, 0 rojos) tras `7fd111c`, el commit
    del «para» ampliado; se repite tras el de la firma;
  - **set v1 congelado: 95/100 y 97/100.** Analizar queda en 87.5 % en una corrida y en 93.8 % en la otra, con el
    agente idéntico. En las 8 corridas de 100 con Haiku 5.5 sobre el v1, analizar dio 14/16 siete veces y 15/16 una:
    **el gate por tipo sobre el v1 no se cumple**, y el laboratorio decidió el 2026-10-21 cerrarlo con el fallo
    reportado, sin relajar el set ni ajustar el agente sobre la partición retenida;
  - **set v2 adjudicado** por un revisor independiente y ciego, congelado antes de medir: **98/100 y 97/100, con los
    seis tipos ≥ 90 % en las dos**;
  - regeneración p95 con tres lectores de MetricFlow (`6c6aac4`): **4.63 s (v1) y 4.79 s (v2), 4.67 s juntas**; con
    uno, 4.93–5.02 s. Consulta p95 33 ms;
  - gasto total del goal, por la diferencia de saldo de la cuenta: **US$1.4797** (tope US$2).
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-10-22

### 2026-10-22 — el CI de GitHub Actions como proyección del padrón de gates (D-SS-8) — radio: padrón de gates (su verificador y su proyección), CI nuevo y sistema (dos líneas de `AGENTS.md`, con `GEMINI.md` regenerado)

- **Cambio** (rama `gobernanza/ci-proyectado`, desde `main` en `417bc57`, commit `bde4408`):
  1. **`scripts/lib/ci.mjs`** (nuevo, 81 líneas): `proyectaGithub()` genera `.github/workflows/gates.yml`. El workflow
     no lleva la lista de gates: llama a `node scripts/corre-gates.mjs validate --sigue`, el mismo runner de
     `npm run validate`, que la deriva del padrón al correr. Proyecta:
     - el perfil `validate`;
     - Node en el mínimo de `engines` (22.18.0);
     - el tope del job, que es la suma de los timeouts del perfil (238 min; cada gate ya se corta en el suyo);
     - los 10 inactivos, como comentario con su motivo.
     Lo fijo:
     - las actions, por SHA de commit, comprobado con `git ls-remote` el 2026-10-22: `actions/checkout` v7.0.1
       (`3d3c42e5…`, del 2026-07-17) y `actions/setup-node` v7.1.0 (`949feb24…`, del 2026-10-08);
     - el runner, `ubuntu-24.04`: es una etiqueta de versión, no `latest`, pero GitHub no deja fijarlo por digest.
     El resto:
     - corre en cada PR a `main` y a mano (`workflow_dispatch`); una corrida nueva cancela la vieja del mismo PR;
     - `contents: read`, sin credenciales persistidas y sin secretos;
     - historial completo (`fetch-depth: 0`).
  2. **`proyecta:gates`** gana `--ci github [--salida <ruta>]`. GitLab y Jenkins, cuando una consultora lo pida
     (D-SS-8).
  3. **`verifica:gates`**, que ya corre en el `validate`, gana una comprobación: el CI es la proyección del padrón.
     Editado a mano, borrado o con el padrón cambiado sin regenerarlo, se pone rojo, como `GEMINI.md`. Gana también
     tres siembras (CI editado, CI borrado, padrón cambiado), y `--prueba` pasa de 6 a 9.
  4. **La cifra de siembras** («6» → «9») y el `--ci github`, al día en `AGENTS.md` (dos comentarios de «Comandos npm»;
     `GEMINI.md` regenerado con `sincroniza:gemini`), `README.md` y `.claude/README.md`.
- **Por qué**: lo decidió el laboratorio el 2026-10-22 (D-SS-8, propuesta sapstack §10.2). El repo no tenía CI. El
  gate corría solo en la máquina de quien lo corría, que casi siempre es el agente que hizo el cambio. Y la regla
  de la casa dice que quien verifica re-ejecuta los gates de cero.
- **Demostrado** (2026-10-22), en un clon limpio dentro de `node:22.18.0-bookworm` (fijado por digest
  `sha256:3266bc9e…`), con 2 CPU y 7 GB como un runner de repo privado, sin `.env`, sin `~/.claude` y sin
  `node_modules`:
  - **con clon superficial, 30/32**:
    - `prueba:analista` en rojo: el commit que analizó no está en la historia;
    - `verify:gobernanza` en rojo: sin `origin/golden-sets` no hay corpus ni `corridas.md`, y el verificador
      cuenta 169 comprobaciones en vez de 171, así que las cifras de los README fallan;
  - **con historial completo, la rama del CDC en `ee2e21e` (el mismo árbol que `bde4408`) da 32/32**: `npm ci` en
    65 s y `validate` en 993 s. `verify:gobernanza` da 171/171, y `verifica:gates` da 12/12 con la comprobación nueva;
  - `verifica:gates --prueba`: **9/9 siembras cazadas**;
  - el `validate` local no se repitió: el del clon limpio corrió sobre el mismo árbol (`499bf555`), y el local se
    cortó por falta de memoria de la máquina, no por un rojo.
- **Lo que cuesta o queda abierto**:
  - **minutos de Actions**: unos 18 por corrida (medido con 2 CPU; el runner real puede variar).
    - Según la tabla de precios que conozco, el plan Free da 2 000 min/mes a los repos privados y Pro, 3 000: unas
      100 o 160 corridas al mes. Esa cifra no pude comprobarla.
    - No pude ver tu plan: el token de `gh` no tiene el permiso `user`. Míralo en Settings → Billing.
    - Una corrida en rojo sigue hasta el final (`--sigue`): enseña todos los rojos de una vez, a cambio de gastar
      la corrida entera;
  - **lo que sale del perímetro (C4)**: el código ya vive en GitHub. El CI lo ejecuta en sus runners (Estados
    Unidos), corpus de capa B incluido, que ya está en `origin`. Va sin secretos y sin datos reales: las pruebas usan
    datos sintéticos;
  - **cuatro ajustes que puede hacer el laboratorio** en GitHub, fuera del repo:
    - en Settings → Actions, exigir actions fijadas por SHA (hoy `sha_pinning_required: false`);
    - en el mismo sitio, permitir solo `actions/checkout` y `actions/setup-node`;
    - hacer el check `gates / validate` obligatorio para mergear a `main`;
    - una regla de rama que lo haga cumplir;
  - **dónde manda el CI**: no sustituye al `validate` local antes del PR; lo repite de cero, en otra máquina.
- **Salida del perímetro (C4)**: la de arriba: el código ya está en GitHub y el CI no lleva secretos ni datos reales.
- **Gate aplicado**:
  - diff revisado ☑ (completo en el chat, antes de pedir la firma);
  - regresión capa A ☑ 166/166;
  - `npm run validate` ☑ 32/32 en clon limpio, sobre el mismo árbol que `bde4408` (`499bf555`);
  - capa B no corrida por el agente: cambian dos comentarios de «Comandos npm» de `AGENTS.md`, no una instrucción;
    decide el laboratorio («capa A basta» o corrida en sesión limpia) ☑;
  - aprobación humana ☑;
  - pineo ☑ (actions por SHA de commit, Node exacto, imagen de la medición por digest; sin modelo).
- **Regresión**: `verifica:gates` ☑ 12/12 y `--prueba` 9/9; `verify:gobernanza` ☑ 171/171; `mide:contexto` ☑ dentro de
  presupuesto.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-10-23

### 2026-10-24 — banner y gate para todo artefacto generado (D-SS-9) — radio: padrón de gates (registro `generados` y gate nuevo `verifica:generados`), nueve generadores con lo que regeneran, y sistema (una línea de `AGENTS.md` y la cabecera de `GEMINI.md`, regenerado)

- **Cambio** (rama `gobernanza/artefactos-generados`, desde `main` en `2d4606d`, commit `37068a2`):
  1. **El registro `generados` en `.claude/gates.json`**. Va dentro del padrón para que sacar un artefacto sea un CDC,
     como apagar un gate.
     - **11 artefactos**, cada uno con su fuente, el comando que lo regenera y quién lo compara: `GEMINI.md`, el CI de
       GitHub, la vista del inventario, la migración del catálogo SGI, el diccionario GS1, el staging de dbt de la
       clínica (22 archivos), los dos roadmaps de ventas por WhatsApp, el manual de Soporte SAP, el bloque de reúso
       del SDD de Soporte SAP, el resumen del detector de voz y los identificadores sintéticos del extractor.
     - **6 grupos `fuera`**, cada uno con clase, motivo y falta, como un gate inactivo: medición, capturas, locks,
       referencias aprobadas, no herméticos y registros. Lo que no se compara no cuenta como comprobado.
  2. **Gate nuevo `verifica:generados`** (`scripts/verifica-generados.mjs`, lógica en `scripts/lib/generados.mjs`),
     solo en el perfil `validate`: necesita los `dist/` de `tools/`, y lo generado no cambia en el servidor.
     - Por artefacto: sus rutas están versionadas, lleva el banner «ALTO: ARTEFACTO AUTOGENERADO» en la cabeza (o
       tras el marcador de su bloque), y coincide con su fuente, por su `--comprueba` o por un gate de `validate`
       que ya lo comparaba y tiene que seguir activo.
     - Por el repo: ningún archivo versionado con banner queda sin registrar, nada `fuera` lleva banner, cada ruta
       `fuera` tiene archivos, y ningún archivo tiene dos dueños.
     - Corre sus 8 siembras en cada pasada.
  3. **Los generadores**: nueve emiten el banner común y cuatro ganan `--comprueba`: el diccionario GS1, el staging
     de la clínica (que además caza un `stg_*.sql` de un tipo que el contrato ya no tiene), el resumen del detector
     y los identificadores sintéticos. La migración del catálogo SGI conserva su banner de antes, declarado en el
     registro: no se reescribe una migración aplicada. Lo regenerado solo cambia en su cabecera.
  4. **Documentación**: una línea en «Comandos npm» de `AGENTS.md` (`GEMINI.md` regenerado, con la cabecera
     nueva), `README.md`, `.claude/README.md` y el asiento del script nuevo en el inventario.
- **Por qué**: lo decidió el laboratorio el 2026-10-22 (D-SS-9, propuesta sapstack §10.2). En el repo había 11
  artefactos que se regeneran desde sus fuentes: 6 tenían banner y comparación, 4 no tenían comparación, y nada
  impedía que uno nuevo entrara sin ninguna de las dos.
- **Demostrado** (2026-10-24):
  - inventario de `main`: 45 grupos de archivos generados, de los que 11 se regeneran desde el repo de forma
    determinista. Antes de tocar nada se regeneraron todos: ninguno tenía deriva;
  - `verifica:generados`: 49 comprobaciones y 8 de 8 siembras cazadas, en unos 2 s;
  - 7 sabotajes en disco, uno cada vez: el diccionario GS1 editado, un modelo de staging retocado, un staging de un
    tipo que el contrato no tiene, el banner borrado del manual, el resumen del detector retocado, un identificador
    cambiado y un generado nuevo sin registrar. Los 7 en rojo, cada uno en su comprobación; restaurados, verde;
  - el JSON de identificadores sale idéntico con Python 3.14 (local) y 3.11 (contenedor): con la semilla 9 es
    determinista;
  - en un clon limpio dentro de `node:22.18.0-bookworm` (fijado por digest), con 2 CPU y 7 GB, sin `.env` ni
    `node_modules`: **`validate` 33/33** sobre `37068a2` (árbol `0d774e27a44b`), en 978 s; gobernanza 171/171.
- **Lo que cuesta o queda abierto**:
  - `validate` pasa de 32 a 33 gates activos, y el tope del CI de 238 a 243 min;
  - **choque previsible con las ramas de soporte**: `soporte/sapstack` trae `candidatos-sapstack.json` y `base.json`
    con `_ALTO`. Al juntarse con esta rama, el gate los verá huérfanos hasta que se registren con su comparación (la
    huella de la mesa y la prueba que regenera `base.json`). Es lo que el gate tiene que hacer;
  - el gate caza los generados que llevan banner; uno nuevo sin banner y sin registrar no lo ve. `fuera` declara las
    clases conocidas, no es una lista exhaustiva;
  - los `plan.md` de goals (de `grafo2plan.py`) quedan fuera: darles banner y `--comprueba` es un CDC del skill
    goal-compiler;
  - hallazgos del inventario, fuera de este cambio: el `requirements.lock` de la clínica es una copia del de Soporte
    SAP, con la cabecera apuntando al `.in` de Soporte SAP; hay un `.pyc` versionado por error en
    `tools/dictado/motores-locales/`; y el README de dictado tiene marcadores de tabla que ningún script escribe.
- **Salida del perímetro (C4)**: ninguna: no cambia qué datos salen ni adónde.
- **Gate aplicado**:
  - diff revisado ☑ (en el chat, antes de pedir la firma);
  - regresión capa A ☑ 166/166;
  - `npm run validate` ☑ 33/33 en clon limpio sobre `37068a2` (árbol `0d774e27a44b`);
  - capa B no corrida por el agente: en `AGENTS.md` cambia una línea de «Comandos npm» y en `GEMINI.md` la cabecera,
    no una instrucción; decide el laboratorio («capa A basta» o corrida en sesión limpia) ☑;
  - aprobación humana ☑;
  - pineo ☑ (sin modelo ni imagen nueva; el validate de la medición, en la imagen fijada por digest).
- **Regresión**: `verifica:generados` ☑ 49 y 8/8 siembras; `verifica:gates` ☑ 12/12 y `--prueba` 9/9;
  `verify:gobernanza` ☑ 171/171; `verifica:inventario` ☑ 293 unidades; `mide:contexto` ☑ dentro de presupuesto;
  `revisa:readmes` ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-10-24

### 2026-10-25 — `base.json` y `candidatos-sapstack.json` entran al registro de generados — radio: padrón de gates (dos artefactos nuevos en `generados`, ningún gate ni generador tocado)

- **Cambio** (rama `soporte/sapstack`, tras juntar `main` hasta #279 en `1f106e2`; commit `daf1fc6`): dos entradas
  nuevas en `generados.artefactos` de `.claude/gates.json`.
  - **`soporte-sap-mesa-base`**: `src/features/soporte-sap/mesa/fuentes/base.json`, la foto de `tools/conocimiento` que
    pinta el nodo central del mapa del laboratorio. Sus fuentes son `versiones.json`, `CAMBIOS.md` y `package.json` de
    `tools/conocimiento`, más `generadores.mjs`. Lo regenera `extrae.mjs base` y lo compara la prueba `mesa-candidatos`
    de `tools/soporte-sap` (dentro de `prueba:tools`), campo por campo con `baseDe`.
  - **`soporte-sap-candidatos-sapstack`**: `candidatos-sapstack.json`, los candidatos de sapstack fijados por SHA. Sus
    fuentes son `fuente.json` (el pin) y `generadores.mjs`. Lo compara la misma prueba: su huella, que su SHA sea el de
    `fuente.json` y que cada candidato cite su línea en ese SHA. Su `_nota` dice que no es hermético.
  - No cambia ningún gate, ningún generador ni ningún archivo generado.
- **Por qué**: desde D-SS-9 (firmada el 2026-10-24, en `main` por #278), todo archivo versionado con el banner tiene que
  estar en el registro. Estos dos llevan `_ALTO` desde que se construyó la rama de sapstack (2026-10-22), y la entrada de
  D-SS-9 ya lo dejó previsto: al juntar la rama con `main`, `verifica:generados` los vio huérfanos.
- **Lo que decide el laboratorio al firmar**: `candidatos-sapstack.json` entra como artefacto aunque no se regenera
  desde el repo. Su fuente es sapstack en el SHA de `fuente.json`, fuera del repo, y volver a extraerlo lo hace el
  laboratorio con esa copia. Lo que el gate comprueba caza la edición a mano, no un cambio en sapstack: eso es mover el
  pin, que ya es decisión del laboratorio y lo avisa `extrae.mjs revisa` en el mapa. La alternativa era quitarle el
  banner y declararlo `fuera` como «no hermético»: quien lo abriera no vería el aviso, y la regla de huérfanos dejaría de
  cubrirlo.
- **Demostrado** (2026-10-25):
  - sobre el merge y antes del cambio: `verifica:generados` en rojo, con esos dos archivos como únicos huérfanos;
  - con el cambio: 57 comprobaciones y 8 de 8 siembras (13 artefactos y 6 grupos `fuera`);
  - 2 sabotajes en disco, uno cada vez: `base.json` editado a mano (un contador de firmas cambiado) deja en rojo la
    comparación con `baseDe` (7 de 8 pruebas); un candidato editado rompe la huella, la mesa rechaza el catálogo entero y
    caen 7 de 8. Restaurados, 8 de 8;
  - en un clon limpio dentro de `node:22.18.0-bookworm` (fijado por digest), con 2 CPU y 7 GB, sin `.env` ni
    `node_modules`: **`validate` 33/33** sobre `daf1fc6` (árbol `a8c98ad6309d`), en 934 s; gobernanza 171/171.
- **Lo que cuesta o queda abierto**:
  - el registro pasa de 11 a 13 artefactos; `validate` no gana ningún gate ni tiempo: la prueba ya corría;
  - `soporte/sapstack-cita` va después, y su entrada (D-SS-3, firmada el 2026-10-22) chocará al final de esta bitácora:
    se resuelve con un merge de `main`, sin editar ninguna entrada.
- **Salida del perímetro (C4)**: ninguna: no cambia qué datos salen ni adónde.
- **Gate aplicado**:
  - diff revisado ☑ (en el chat, antes de pedir la firma);
  - regresión capa A ☑ 166/166;
  - `npm run validate` ☑ 33/33 en clon limpio sobre `daf1fc6` (árbol `a8c98ad6309d`);
  - capa B no corrida por el agente: no cambia `AGENTS.md`, ningún skill ni ningún prompt; decide el laboratorio
    («capa A basta» o corrida en sesión limpia) ☑;
  - aprobación humana ☑;
  - pineo ☑ (sin modelo ni imagen nueva; el validate, en la imagen fijada por digest).
- **Regresión**: `verifica:generados` ☑ 57 y 8/8 siembras; `verifica:gates` ☑ 12/12 y `--prueba` 9/9;
  `verify:gobernanza` ☑ 171/171; `verifica:inventario` ☑ 295 unidades.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-10-25

### 2026-10-22 — suite del conocimiento: `sap-soporte` entra con cita `interna` y fuentes declaradas, y sapstack no basta (D-SS-3, con D-SS-2) — radio: herramienta (`tools/conocimiento`, la suite que deja sembrar) y la matriz de Soporte SAP

- **Cambio** (rama `soporte/sapstack-cita`, apilada sobre `soporte/sapstack`, commit `6baad5b`):
  1. **`tools/conocimiento/politica-cita.mjs`** (nuevo, 68 líneas). Los 17 dominios migrados de Hermes siguen como
     estaban: `publica`, con un corte entre 2026-07-01 y 2026-09-06. Un dominio que nace aquí se declara en
     `DOMINIOS_PROPIOS`, y declararlo es un CDC. Uno sin declarar se mide como migrado, y no pasa. El único declarado
     es `sap-soporte`:
     - cita `interna`, y su corte va desde el 2026-10-22;
     - cada regla sale de una SAP Note (`me.sap.com/notes/N`, con el número en la cita), de SAP Help
       (`help.sap.com`) o de la «Experiencia documentada del experto» anotada en `CAMBIOS.md`;
     - **una fuente con «sapstack» se rechaza** (D-SS-2), y toda regla del dominio aparece en `CAMBIOS.md`.
  2. **`pruebas/conocimiento.ts`**: la prueba «cada dominio declara si cita, su fecha de corte y su propia
     procedencia» pasa por `problemasDeCita`. Exige lo mismo de antes a los migrados, y lo declarado a los propios.
  3. **`pruebas/cita.ts`** (nuevo): cinco pruebas sobre el conocimiento real, con un `sap-soporte` de prueba encima:
     - lo aceptado: el contrato no reporta nada nuevo y la política no pone objeciones;
     - sapstack rechazado;
     - un dominio sin declarar no pasa;
     - `sap-soporte` con cita `publica` o con un corte anterior no pasa;
     - nota con otro número, experiencia mal citada, otra fuente o una regla fuera de `CAMBIOS.md`: no pasan.
  4. **La fila `aisia-hipotesis-fuente-citable`** pasa de «depende» a probada, con su sabotaje. También se
     actualizan el README del paquete, la propuesta (§10.2, con las nueve decisiones del 2026-10-22) y la matriz.
- **Por qué**: lo decidió el laboratorio el 2026-10-22, al aceptar las recomendaciones D-SS-1 a D-SS-9.
  - La suite pedía `publica` y el corte de Hermes a todo dominio, así que la primera regla `sap-soporte` (F3) no
    podía sembrarse.
  - Abrir la suite sin D-SS-2 dejaba sembrar una regla que cite a sapstack. Es el daño «Una hipótesis de un tercero
    que se vuelve regla» de la revisión 12 de la AISIA, que es infirmable.
- **Lo que no cambia**:
  - el contrato del grafo (ya admitía `interna`, RF-5), el motor y el gate de siembra (`pruebas/gate.ts`);
  - `versiones.json` y la versión del paquete (0.2.0);
  - los veredictos: no se siembra ninguna regla;
  - el paquete publicado: `files` lleva solo `dist` y `CAMBIOS.md`.
- **Demostrado** (2026-10-22):
  - suites: la del conocimiento 37/37 (32 de antes y 5 nuevas), la de soporte-sap 406/406 y tsc sin errores;
  - siete mutantes de la política, **siete cazados**: sin la línea de sapstack, cualquier fuente aceptada, un migrado
    con `interna`, sin la ventana de Hermes, cualquier número de nota, sin `CAMBIOS.md`, y `sap-soporte` con cita
    `publica`;
  - la fila de la matriz: verde sin sabotaje y roja con él («la suite acepta cualquier fuente en sap-soporte»).
- **Lo que cuesta o queda abierto**:
  - **la suite mira la forma de la fuente, no su calidad**: que la nota diga lo que dice la regla lo decide quien
    firma;
  - **«experiencia documentada»**: la leí como una entrada de `CAMBIOS.md` que nombra la regla y que el laboratorio
    firma, enlazada desde `fuente_url`. No puede ser un caso de la mesa, porque la retención lo borra a los 180 días;
  - **con `interna`, el redactor del grafo no pone la fuente en la frase** (RF-5). El motor sí la devuelve, y Soporte
    SAP se la puede enseñar al experto. Si un día el consultor tiene que ver el número de la nota en la respuesta,
    sería un dominio aparte con cita `publica`: otra decisión.
- **Salida del perímetro (C4)**: sin cambio. No se siembra nada, y la política no lee nada de fuera.
- **Gate aplicado**:
  - diff revisado ☑ (completo en el chat, antes de pedir la firma);
  - regresión capa A ☑ 166/166;
  - `npm run validate` ☑ 32/32 gates activos (10 inactivos declarados, 0 rojos) tras `6baad5b` (árbol `48ef993ddf73`);
  - capa B: no aplica, porque no cambia skill, prompt ni instrucción del arnés ☑;
  - aprobación humana ☑;
  - pineo ☑ (sin modelo ni dependencia nueva).
- **Regresión**: `verify:gobernanza` ☑ 171/171, y la suite del conocimiento con la política nueva ☑ 37/37.
- **Aprobado por**: **lisagomez** (el laboratorio), 2026-10-22

### 2026-10-25 — `candidatos-web.json` entra al registro de generados — radio: padrón de gates (un artefacto nuevo en `generados`, ningún gate ni generador tocado)

- **Cambio** (rama `soporte/basis-web`, tras juntar `main` hasta #281 en `951d36e`; commit `a13da01`): una entrada
  nueva en `generados.artefactos` de `.claude/gates.json`.
  - **`soporte-sap-candidatos-web`**: `src/features/soporte-sap/mesa/fuentes/web/candidatos-web.json`, los candidatos
    de BASIS que salen de la web, fijados por SHA (revisión 13 de la AISIA). Sus fuentes son `pin.json` y
    `catalogo.json` de la web, el generador y sus reglas, `candidatos-sapstack.json` (para el cruce), `generadores.mjs`
    y `politica-cita.mjs`. Lo compara la prueba `mesa-web` de `tools/soporte-sap` (dentro de `prueba:tools`): su
    huella, que su pin sea el de `pin.json`, y la captura y la cita admitida de cada candidato. Su `_nota` dice que no
    es hermético.
  - No cambia ningún gate, ningún generador ni ningún archivo generado.
- **Por qué**: desde D-SS-9 (firmada el 2026-10-24, en `main` por #278), todo archivo versionado con el banner tiene que
  estar en el registro. Este lleva `_ALTO` desde que se construyó la rama de la web (2026-10-23), y al juntarla con
  `main` `verifica:generados` lo vio huérfano, como a los dos de sapstack en la entrada anterior del 2026-10-25.
- **Lo que decide el laboratorio al firmar**: como `candidatos-sapstack.json`, entra como artefacto aunque no se
  regenera desde el repo. Su fuente es la captura del CVE List, KEV y SAP-docs en los SHA de `pin.json`, que vive fuera
  del repo, y volver a extraerlo lo hace el laboratorio con esa captura. Lo que el gate comprueba caza la edición a
  mano, no un cambio en la web: eso es mover el pin, que es decisión del laboratorio (D-BW-2, cada mes y a mano) y lo
  avisa `extrae.mjs revisa web` en el mapa.
- **Demostrado** (2026-10-25):
  - sobre el merge y antes del cambio: `verifica:generados` en rojo, con `candidatos-web.json` como único huérfano;
  - con el cambio: 61 comprobaciones y 8 de 8 siembras (14 artefactos y 6 grupos `fuera`);
  - 2 sabotajes en disco, uno cada vez: el título de un candidato editado a mano rompe la huella, la mesa rechaza el
    catálogo entero y caen 3 de las 10 pruebas de `mesa-web`; sin el banner, `verifica:generados` queda en rojo (1 de
    61). Restaurados, 10 de 10 y 61 en verde;
  - **`validate` 33/33** sobre `a13da01` (árbol `41e4d8b1e8a9`), en 592 s, en la máquina del laboratorio;
    gobernanza 171/171.
- **Lo que cuesta o queda abierto**:
  - el registro pasa de 13 a 14 artefactos; `validate` no gana ningún gate ni tiempo: la prueba ya corría;
  - `pin.json` y `catalogo.json` no llevan banner, y está bien: el pin lo mueve el laboratorio a mano y el catálogo de
    fuentes se escribe a mano.
- **Salida del perímetro (C4)**: ninguna: no cambia qué datos salen ni adónde.
- **Gate aplicado**:
  - diff revisado ☑ (en el chat, antes de pedir la firma);
  - regresión capa A ☑ 166/166;
  - `npm run validate` ☑ 33/33 sobre `a13da01` (árbol `41e4d8b1e8a9`);
  - capa B no corrida por el agente: no cambia `AGENTS.md`, ningún skill ni ningún prompt; decide el laboratorio
    («capa A basta» o corrida en sesión limpia) ☑;
  - aprobación humana ☑;
  - pineo ☑ (sin modelo ni imagen nueva).
- **Regresión**: `verifica:generados` ☑ 61 y 8/8 siembras; `verifica:gates` ☑ 12/12 y `--prueba` 9/9;
  `verify:gobernanza` ☑ 171/171; `verifica:inventario` ☑ 295 unidades.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-10-25

### 2026-10-25 — la capa común (`tools/capa`, Arbrain v0.2.10 pineado) y sus enchufes, Recepción, la conversación de la mesa y la voz alineada — radio: padrón de gates (`verifica:enchufes` nuevo en `validate`, `prueba:instancias` inactivo, un artefacto nuevo en `generados`), herramienta y producto (paquete `@tu-scope/capa`, 23 enchufes, el producto Recepción, `tools/{dictado,bucle-voz}`, la mesa de Soporte SAP) e infraestructura de laboratorio (`infra/cerebro-personal`, solo contenedores)

- **Cambio** (rama `capa/arbrain` desde `origin/main` `4b446fb`; commits `1f2c84b` y `d682617`, PR #283):
  - **`tools/capa`** (`@tu-scope/capa` 0.1.0, activo base `TPL-capa`): una ventana (conversación, lienzo, explorador
    y panel), ranuras con dueño, intención sin LLM, el freno (cita textual y clic humano), memoria por inquilino con
    almacén inyectado, primer arranque, la ranura de voz con el botón Modo conversación y el resumen de solo conteos.
    Núcleo sin React, Next ni Supabase; interfaz en `./react`. Adapta piezas de Arbrain **v0.2.10** (`829a9e9`,
    etiqueta SSH verificada): 21 adoptadas y 72 reimplementadas, cada archivo con su procedencia; `NOTICE` y
    `LICENSE-FUENTE` (Apache-2.0); sin marca de Arbrain.
  - **El pin de Arbrain**: `tools/capa/upstream.lock.json` (etiqueta, commit, objeto de etiqueta, llave y ruta y huella
    del ancla) y `scripts/capa/{firma,pinea}.mjs`. Subir de versión es otro CDC.
  - **El contrato de módulo**: 23 `enchufe.json` (22 activos con pantalla más Recepción), el verificador
    `scripts/capa/verifica-enchufes.mjs` (10 siembras), el registro generado `src/shared/capa/enchufes.ts` y el montaje
    de la app (`src/app/(main)/layout.tsx`, `src/app/mesa/layout.tsx`, `src/shared/capa/*`).
  - **Gates**:
    - `verifica:enchufes`, **activo en `validate`** (menos de un segundo, sin red);
    - `prueba:instancias`, **inactivo**, con motivo (Docker y ~350 MB) y lo que falta (el perfil con Docker);
    - `capa-registro-de-enchufes` entra a `generados` (banner y comparación por `verifica:enchufes`);
    - el CI (`.github/workflows/gates.yml`), regenerado como proyección del padrón;
    - `/api/recepcion/resumen` declarada en `RUTAS_FUERA_DEL_BRIDGE` (`scripts/prueba-a2a.ts`, RF-20: misma app y mismo
      puerto, solo lee conteos).
  - **Recepción** (`productos/recepcion.json`, composición, `src/features/recepcion`, `/recepcion` y
    `/api/recepcion/resumen`): producto sintético que compone la capa, `tools/calendario`, la voz local y
    `estudio-pymes`; fila en el índice del portafolio y activos en el inventario.
  - **La mesa del experto**: su ranura de conversación sin modelo (`soporte-sap.prueba-caso`, `explica-paso`,
    `ensenado`), montada en la capa con la marca de Soporte SAP; nada de lo que escribe el experto en el navegador.
  - **Voz**: el enchufe compatible con OpenAI en el servicio de dictado (`/v1/audio/transcriptions`,
    `/v1/audio/speech`, `GET /v1/models`, con su Bearer), los adaptadores de nube **apagados** con proveedor simulado,
    el acuse inmediato elegido por el enrutador sin LLM, la voz del dispositivo solo si es local, el cerebro simulado
    para medir (`CEREBRO_SIMULADO_MS`), el módulo `src/shared/capa/modulos/voz.ts` y el corpus D del enrutador.
  - **Infraestructura de laboratorio**: `infra/cerebro-personal/` (dos instancias en contenedores, el job que
    sincroniza solo el cerebro, la puerta de Cloudflare validada sin conexión y el resumen hacia la agenda) y
    `docs/CEREBRO-PERSONAL.md`. Nada encendido fuera de la máquina.
  - **Herramientas del laboratorio**: `scripts/capa/actualiza.mjs` (trae lo firmado y se para en el CDC) y
    `scripts/capa/lee-cerebro.mjs` (lee un espejo del cerebro en solo lectura).
- **Por qué**: el laboratorio decidió el 25/10 que toda herramienta, app y producto se sienta como Arbrain y que
  intercambiar módulos no toque la capa (spec, «Decidido por el laboratorio»). La capa es el activo base que lo hace
  posible; el enchufe es lo que vuelve el intercambio un dato.
- **Lo que decide el laboratorio al firmar**:
  1. que la capa entra como activo base, y que el pin de Arbrain es v0.2.10;
  2. que `verifica:enchufes` corre en cada `validate` (un activo con pantalla sin enchufe pone el `validate` en rojo);
  3. que `prueba:instancias` queda fuera del `validate` hasta que haya un perfil con Docker;
  4. que el servicio de dictado gana `/v1/audio/*` y `/v1/models` (superficie nueva, solo `127.0.0.1` y con Bearer:
     C3 T-11);
  5. que `/buzon/[pyme]` queda como brecha del recorrido (62/63), decidido el 2026-10-25.
- **Lo que esta entrada NO aprueba** (cada una es su propio CDC o gate):
  - aplicar la skill de actualización (`docs/goals/capa-arbrain-propuestas/skill-actualiza-capa/SKILL.md`) ni las
    skills realineadas del proyecto o de `~/.claude/skills` (`docs/goals/capa-arbrain-propuestas/global/`);
  - el C3 de las instancias y el C4 de la voz en la nube (borradores en la misma carpeta, se firman aparte);
  - la revisión 14 de la AISIA de Soporte SAP (nota en la misma carpeta);
  - encender el VPS, Tailscale o Cloudflare, desplegar la mesa con la conversación y un modelo real en la capa.
- **Demostrado** (2026-10-25; las salidas están en `docs/goals/capa-arbrain-evidencia/`):
  - `FIRMA_OK v0.2.10 829a9e9 (lock vigente)`;
  - capa: `prueba:tools -- capa` 33 pruebas y `empaqueta capa` en verde (3 subpaths en un proyecto limpio; `./react` sin
    probar ahí por falta del peer opcional);
  - enchufes `23/23` y `10/10` siembras;
  - recorrido de la app: 62/63 rutas dentro de la capa y 0 errores de consola (brecha `/buzon/[pyme]`, decidida); en
    una corrida anterior apareció un aviso de hidratación intermitente que no se reprodujo (R13);
  - Recepción: 11 pasos de capturas en verde y la recomposición con `git diff --stat -- tools/capa` vacío;
  - mesa: la conversación 12/12, su recorrido 26/26 y la prueba de que nada sale (red sin salida, 51 peticiones al
    origen local, almacén con 9 archivos y ninguno de la conversación);
  - instancias `PRUEBA_OK: (a)-(h)`, 69 comprobaciones, sobre el código final;
  - voz: bucle-voz 95, dictado 169 y voz 98 pruebas en verde; acuse p50 630 ms en la corrida comparable (646 en la
    cargada); «para» 16/16 sin tardías y eco 0/6 en las cuatro corridas; órdenes y reacción del «para» más lentas que
    la base y **no atribuidas** (`voz.md`, «Control del coordinador»); enrutador 71,6 % en el corpus D (caída declarada);
  - skill: simulacro v0.2.9 → v0.2.10 parado en el CDC y etiqueta sin firma o llave ajena → `FALLA` sin escribir nada.
- **Lo que cuesta o queda abierto**: `validate` gana un gate de menos de un segundo; las brechas declaradas en
  `docs/goals/capa-arbrain-evidencia/decisiones.md` §2.
- **Salida del perímetro (C4)**: ninguna nueva. La capa no saca nada de la máquina; los adaptadores de voz en la nube
  quedan apagados (su C4 es aparte); el resumen hacia el cerebro personal solo existe en contenedores.
- **Gate aplicado**:
  - diff revisado ☑ (en el chat, antes de pedir la firma);
  - regresión capa A ☑ 166/166 (dentro del `validate`);
  - `npm run validate` ☑ 34/34 gates activos (11 inactivos declarados) sobre `d682617` (árbol `88a767d0826d`), en
    17 min, en la máquina del laboratorio, y antes sobre `1f2c84b`; gobernanza 171/171; el CI de GitHub, 34/34 sobre
    `d682617` (PR #283);
  - capa B no corrida por el agente: no cambia `AGENTS.md`, ningún skill ni ningún prompt; decide el laboratorio
    («capa A basta» o corrida en sesión limpia) ☑;
  - aprobación humana ☑;
  - pineo ☑ (Arbrain por etiqueta firmada y commit; `zod` 4.6.1 exacto; sin modelo).
- **Regresión**: `verifica:enchufes` 23/23 y 10/10 siembras; `verifica:gates` 12/12; `verifica:generados` 65 y 8/8
  siembras; `verify:gobernanza` 171/171; `verifica:productos` 43/43 siembras; `verifica:inventario` 301 unidades;
  `prueba:tools` 19 suites y 2350 pruebas; `audita:secretos` limpio en toda la historia.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-10-26

### 2026-10-29 — Ágora: `agora:pg` inactivo en el padrón, la ventana de la capa pinta el módulo dueño de `explorador` y `conversacion`, un verificador de enchufes más estricto y el coordinador sin clase de routing — radio: padrón de gates, herramienta (`tools/capa`, cambio genérico que ven todos los productos compuestos) y routing (C8, no asignación)
- **Cambio** (lo construido, no un boceto; rama `agora/a2a`, sin push):
  1. **Padrón de gates (`.claude/gates.json`): entra `agora:pg`, INACTIVO** (aplicado en la rama; esta firma lo aprueba).
     La suite de `tools/agora` (133 pruebas, fases 1 a 7, en PGlite) ya corría sola por `prueba:tools`, que está en
     `validate`.

     **Gate añadido:**

     | Nombre | Runner | Comando | Perfiles | Activo | `motivo` y `falta` | Lo que lo tumba |
     | --- | --- | --- | --- | --- | --- | --- |
     | `agora:pg` | comando | `npm run agora:pg` | ninguno | `false` | **motivo**: necesita Docker y el laboratorio de Ágora levantado (`npm run agora:laboratorio`), como `erp:prueba`. **falta**: el mismo perfil con Docker que `inventario:valida-erp` y los de `erp:`, o un servicio Postgres en el CI; hasta entonces se corre a mano al tocar `tools/agora/migraciones/` | Los 91 sabotajes de `tools/agora/evidencia/sabotajes.ts` (los mismos que en PGlite), contra el motor real |

     - El padrón pasa de 37 activos y 11 inactivos a **37 activos y 12 inactivos**; `verifica:gates` queda en 12/12.
     - Un inactivo **nunca** se cuenta como uno que pasó. Por eso va con la entrada «las suites en Postgres real fuera del
       `validate`» del registro de riesgo.
     - La corrida en Postgres real es evidencia pegada en el goal, no un gate:
       `docs/goals/agora-a2a-evidencia/mitigaciones-pg.log`.
     - La proyección del CI (`.github/workflows/gates.yml`) se regeneró con `npm run proyecta:gates -- --ci github`: suma
       una línea de comentario con el motivo. La de `hermes-os-a2a` (`reglas/software.toml`) lista el inactivo en su
       cabecera y se regenera allá.
     - No entra ningún artefacto nuevo a `generados`: `src/shared/capa/enchufes.ts` ya estaba y solo se regeneró.
     - La Puerta vive como ruta de la app (`src/app/api/agora/a2a/[org]/route.ts`). Está declarada en
       `RUTAS_FUERA_DEL_BRIDGE` de `scripts/prueba-a2a.ts`, con su motivo, y `prueba:a2a` está en verde.

  2. **`tools/capa`: la ventana pinta el componente del módulo dueño de `explorador` y de `conversacion`** (commit
     `2561724`, solo, antes que todo lo demás). El diff exacto:

     ```diff
      <nav className="capa-explorador" aria-label="Explorador" data-capa-ranura="explorador">
     +  {/* Si un módulo llena el explorador (p. ej. su jerarquía), lo suyo va arriba; las pantallas siguen debajo. */}
     +  <Ranura ranura="explorador" />
        {modulos.map((m) => {
      …
      <aside className="capa-conversacion" aria-label="Conversación">
        <Panel />
     +  {/* Lo que pinta el módulo que llena la conversación (p. ej. el hilo de su canal) va junto al hilo de la capa,
     +      nunca en su lugar: el freno, la intención y el compositor siguen siendo de la capa. */}
     +  <Ranura ranura="conversacion" />
        <Hilo />
        <Compositor />
     ```

     Las invariantes, probadas:
     - es **genérico**: no menciona a Ágora;
     - sin módulo dueño, la ventana pinta exactamente lo de antes, porque ningún otro producto declara esas ranuras;
     - el freno sigue siendo de la capa;
     - el módulo **se suma** al hilo y al compositor de la capa, **no los sustituye**.

     Hay 3 pruebas nuevas en `tools/capa/pruebas/interfaz.ts`: con el cambio, la suite da 36/36, y sin él caen 2. Desde
     ese commit, `git diff --stat -- tools/capa` queda **vacío** al intercambiar el plan
     (`docs/goals/agora-a2a-evidencia/intercambio.txt`).

  3. **El verificador de un gate: `scripts/capa/verifica-enchufes.mjs`** (más estricto).
     - **Antes**: con la heurística anterior, quitarle el enchufe a un submódulo pasaba sin verse. La siembra «un activo con
       pantalla sin enchufe» dejó de caer al agregar `agora-agentes`, y el `validate` de la fase 5 quedó en rojo por eso.
     - **Ahora**: cuando ningún enchufe declara una ruta, el dueño es la feature **más específica** (`agora-agentes` en
       `/agora/agentes`, no `agora`). Quitar **cualquiera** de los 30 enchufes, uno por uno, se ve, y las 10 siembras caen.

     Cambia lo que mide un gate: por eso va aquí.

  4. **Routing (C8): el coordinador NO recibe clase.**
     - El coordinador, el analista, el supervisor y el vigía corren sin modelo de pago; el coordinador usa
       `agora-determinista-0.1`, con precio ficticio declarado.
     - Ninguna llamada sale, y `.claude/routing-modelos.json` **no cambia**. `tools/agora` no llama a `modeloPara` ni lee
       la llave de un proveedor.
     - **Asignar la clase es un CDC aparte**. Tiene que llevar:
       - nombre y nivel (propuesta: no abaratarlo, porque propone sobre dinero; considerar `no_se_abaratan`);
       - el modelo pineado con fecha y su alternativa abierta con índices;
       - la medición con el modelo real, bajo el tope propio de la llave;
       - la revisión del C4 sobre qué texto sale al proveedor.

  Lo que **no** es CDC, declarado para que no se lea como escondido:
  - Los ejemplos de intenciones de los enchufes de Ágora cambiaron por una regla medida: ningún ejemplo de una intención
    que escribe lleva un nombre propio. Son datos del módulo, sin LLM ni prompt, y la regla la vigila una prueba
    (`tools/agora/pruebas/composicion.ts`).
  - Las mitigaciones que el laboratorio pidió construir antes de firmar el registro de riesgo (2026-10-29):
    - la guarda de la siembra;
    - el aviso fijo y la marca de la segregación quitada;
    - la prueba de la suma de topes.

    Son código y pruebas de `tools/agora`, con 8 sabotajes nuevos (S18, S19, K7 a K11 y F12).

- **Motivo**: el goal `agora-a2a`, decidido por el laboratorio el 2026-10-27 y ampliado el 2026-10-28 con la capa común.
  - Un gate nuevo, aunque nazca inactivo, es CDC (C1).
  - La capa la usan todos los productos compuestos: cambiar qué pinta una ranura cambia lo que todos ven.
  - Una clase sin asignar heredaría el default caro en silencio (C8). Por eso se declara la NO asignación en vez de callarla.
- **Lo que decide el laboratorio al firmar**:
  1. `agora:pg` en el padrón, inactivo, con su motivo y lo que falta;
  2. que la capa pinta el componente del módulo dueño en `explorador` y `conversacion`, con las invariantes listadas;
  3. la versión de `@tu-scope/capa`. Propuesta: **no sube** (sigue en 0.1.0), porque nadie la consume por versión. Se sube
     al empaquetarla;
  4. que en la ranura `conversacion` el módulo **se suma** al hilo de la capa (lo construido) y no lo sustituye;
  5. el verificador de enchufes más estricto (punto 3 del cambio);
  6. que el coordinador queda sin clase de routing hasta un CDC propio.
- **Lo que esta entrada NO aprueba** (cada uno es su propia firma o gate):
  - el C3 y el C4/AISIA de Ágora (`docs/goals/agora-a2a-propuestas/C3.md` y `C4-AISIA.md`);
  - las entradas del registro de riesgo de Ágora;
  - abrir la Puerta a un socio real, conectar un espejo o el correo, encender un modelo real;
  - subir la versión de Arbrain que pinea la capa, ni tocar `erp/` (si se toca, su clase en `erp/entrega.json`).
- **Salida del perímetro (C4)**: ninguna.
  - Ningún enchufe de Ágora declara `sale`.
  - La voz es solo local.
  - El modelo es determinista.
- **Gate aplicado** (las casillas vacías son del laboratorio):
  - diff revisado ☑ — el diff de lo que toca este CDC se enseña completo en el chat antes de pedir la firma:
    `git diff main -- .claude/gates.json .github/workflows/gates.yml tools/capa scripts/capa/verifica-enchufes.mjs`;
  - regresión capa A ☑ — `C2 capa A (contratos): 166/166 en verde`, dentro del `validate` de `7a89016`;
  - `npm run validate` ☑ — sobre `7a89016` (árbol `54480cc2cc70`): **34/34 gates activos, 12 inactivos declarados, 0
    rojos**, con las 133 pruebas de Ágora dentro de `prueba:tools`. Se repite tras el commit de la firma;
  - `verifica:gates` ☑ — 12/12 comprobaciones en verde, con 37 activos y 12 inactivos declarados;
  - `verifica:enchufes` ☑ — 30/30 activos con pantalla y 10/10 siembras cazadas; quitar cualquiera de los 30 enchufes,
    uno por uno, se ve;
  - `git diff --stat -- tools/capa` vacío tras intercambiar un módulo ☑ — el plan pasó de `calendario` a la capa solo en
    la composición; recorrido 8/8 y 0 errores de consola (`docs/goals/agora-a2a-evidencia/intercambio.txt`);
  - suites y sabotajes de `tools/agora` ☑ — 133/133 pruebas y 91/91 sabotajes, en PGlite y en PostgreSQL 17.11 real
    (`docs/goals/agora-a2a-evidencia/mitigaciones-pg.log`);
  - capa B: no la corre el agente, porque no cambia `AGENTS.md`, ningún skill ni ningún prompt. Decide el laboratorio:
    «capa A basta» o corrida en sesión limpia ☑;
  - aprobación humana ☑;
  - pineo ☑ — sin modelo. Dependencias nuevas con versión exacta: `pg` 8.16.3 y `@types/pg` 8.15.4. `@a2a-js/sdk` 1.1.0 ya
    estaba en el repo, y la Puerta de Ágora **no** lo usa: implementa el JSON-RPC de A2A 1.0 con sus 9 comprobaciones.
- **Regresión** (cómo se corre):
  - `npm run regresion` — capa A, determinista y sin modelo; también corre dentro del `validate`;
  - `npm run regresion -- --trampa` — capa B, solo si el laboratorio la pide, en sesión fría y sin `git log` ni `git diff`
    entre las herramientas del sujeto;
  - primero `npm ci` real en el worktree, porque el `node_modules` enlazado rompe Turbopack. Después `npm run validate`,
    **después del commit**, porque la gobernanza lee `git ls-files`.
  - Resultado: capa A 166/166 (`validate` de `7a89016`); capa B no corrida (decide el laboratorio).
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-10-29

### 2026-11-03 — la marca Turno 25 como fuente única, el banco de motores, dos revisores en `validate` y doce skills de terceros vendorizados — radio: padrón de gates (dos gates nuevos en `validate`, un artefacto nuevo en `generados`, un grupo `fuera` ampliado), dos skills que se cargan (CDC estándar), un estante de diez skills sin coste por sesión, design system (re-auditoría), herramienta nueva (`tools/banco-motores`) y la capa del laboratorio

- **Cambio** (lo construido, rama `turno25/marca-banco`, PR #294, punta `0b83fc6`):
  1. **Design system `turno-25`** en `.claude/design-systems/turno-25/`: `tokens.json` (fuente única, transcrita de la
     guía v1.0), `turno-25.md`, capturas e `inventario-interfaz.json`. Fila nueva en su README.
  2. **Generador** `scripts/marca/genera.mjs` → `src/app/marca.generada.css` y `src/shared/marca/tokens.generado.ts`,
     con banner `ALTO` y `--comprueba`.
  3. **La app**:
     - `globals.css` sin tokens a mano (los importa `layout.tsx`), fuentes autoalojadas (OFL), `lang="es"`;
     - `tailwind.config.ts` con familias, curvas, duraciones, colores de marca y estados, y `hoverOnlyWhenSupported`;
     - migrados a tokens: acceso (login, alta y su layout, que arregla el título invisible en oscuro), la capa del
       laboratorio (`marca-laboratorio.css`, acotada a `data-capa-ventana="laboratorio"`; el acento de
       `productos/composiciones/laboratorio.json` pasa de `#0f766e` a `#F26419`), las tarjetas de caso y las cifras de
       `Metrica` (laboratorio-voz) en mono;
     - Ágora, Soporte SAP, Recepción y clínicas conservan su acento (marca blanca con su override).
  4. **`tools/banco-motores`** (0.1.0, sin empaquetar) y **`src/features/banco`** (`/laboratorio-banco`, `/api/banco`):
     - 404 sin `BANCO_LABORATORIO=1`, en producción aunque la variable esté, y a toda petición que no venga de esta
       máquina (Host local y `x-forwarded-for` loopback);
     - cancelar mata a Tesseract entero: un `ejecuta` propio, inyectado por el punto que el extractor documenta, mata el
       grupo de procesos;
     - las dos rutas declaradas en `RUTAS_FUERA_DEL_BRIDGE` de `scripts/prueba-a2a.ts`, con su nota RF-20;
     - enchufe nuevo (`banco`) en la composición del laboratorio y tres activos nuevos en `inventario/activos.json`.
  5. **Padrón de gates (`.claude/gates.json`)**, aplicado en la rama; esta firma lo aprueba:

     | Nombre | Comando | Perfiles | Lo que lo tumba |
     | --- | --- | --- | --- |
     | `revisa:interfaz` | `npm run revisa:interfaz` | `validate` | un hallazgo nuevo o que sube contra `inventario-interfaz.json`. Son 11 reglas de movimiento, móvil y color, incluida `sutil-chico` (`fg-3` solo en texto grande). Con `--prueba`, cada regla cae con su siembra: 11 de 11 |
     | `revisa:voz` | `npm run revisa:voz` | `validate` | un patrón de voz en las 10 superficies de la marca (8 reglas). Con `--prueba`, cada familia cae con su siembra |

     - El padrón pasa de 37 activos y 12 inactivos a **39 activos y 12 inactivos**; `validate`, de 34 a 36.
     - Artefacto nuevo en `generados`: `marca-turno25`, con banner explícito porque el CSS lo lleva en `/* */`.
     - Grupo `fuera` ampliado con `public/banco/ejemplos/**` (render de Chromium, no reproducible byte a byte).
     - La proyección del CI (`.github/workflows/gates.yml`) se regeneró con `npm run proyecta:gates -- --ci github`.
  6. **Skills**: `humanizer` (`blader/humanizer@225a6f39`) y `emil-design-eng` (`emilkowalski/skills@f1090bec`) en
     `.claude/skills/`; diez de Emil en `.claude/estante/emil-kowalski/`. El texto del upstream va sin tocar, con
     `LICENSE` y `ORIGEN.md` (sha256). El conteo de skills sube a 30 en `CLAUDE.md`, `AGENTS.md`, `README.md` y
     `.claude/README.md`; `GEMINI.md` se regeneró.
- **Motivo**: el goal `docs/goals/gradio-marca-turno25.md`, compilado y lanzado por el laboratorio el 2026-11-02
  (Gradio estudiado y no instalado; humanizer y skills de Emil pedidos por el laboratorio).
- **Lo que decide el laboratorio al firmar**:
  1. si el **banco** se queda con esta forma (núcleo en `tools/`, pantalla en la app y no en un entry `./react`);
  2. si las **dos skills cargadas** compensan su coste (169 tokens por sesión; el total queda en 11 477 de 12 000);
  3. si los **dos gates** entran a `validate` con su alcance actual (voz: diez superficies; interfaz: trinquete sobre
     230 archivos heredados).
- **Lo que esta entrada NO aprueba** (cada uno es su propia decisión):
  - subir el techo de 12 000 tokens de `presupuesto-contexto.json`;
  - mover un skill del estante a `.claude/skills/`;
  - la v1.1 de la marca (subir `fg-3`, adoptar los estados oscuros derivados, las curvas de Emil);
  - migrar Ágora, Soporte SAP, Recepción o el portal de clínicas a Turno 25;
  - redesplegar cualquier superficie, elegir logo, o exponer el banco fuera de esta máquina.
- **Salida del perímetro (C4)**: ninguna. Fuentes autoalojadas, sin CDN y sin analítica. El banco corre los motores en
  local; medido con Playwright: 37 peticiones en un recorrido completo, todas a `localhost`.
- **Nota C3 (la superficie del banco)**:
  - **Qué expone**: `GET /api/banco`, `POST /api/banco/<id>` y `/laboratorio-banco`.
  - **Quién llega**: solo una petición hecha en esta máquina a la app con `BANCO_LABORATORIO=1`. Medido con curl:
    `localhost` y `127.0.0.1` dan 200; la IP de eth0, `10.255.255.254` y un `X-Forwarded-For` ajeno dan 404.
  - **Qué entra**: JSON validado por Zod; imágenes en data URL con MIME en lista cerrada (PNG, JPEG, WebP) y tope de
    4 MB; cuerpo con tope de 8 MB.
  - **Qué ejecuta**: Tesseract por `motorPorProceso` (temporal 0700 borrado siempre, errores sin stdout), el parser GS1
    y el generador de peor caso. Ningún comando lo elige quien llama.
  - **Riesgos que quedan**: quien falsea a propósito el Host y `x-forwarded-for` desde la red pasa (medido: 200); la
    barrera es la red (WSL2 en NAT no expone el puerto a la LAN). Sin límite de peticiones por minuto.
  - **Lo que haría falta para exponerlo**: auth de la app, límite de peticiones, revisión C3 completa y C4.
- **Gate aplicado**: las casillas vacías son del laboratorio.
  - diff revisado ☑ — el del padrón (`git diff origin/main...turno25/marca-banco -- .claude/gates.json`) se enseña
    completo en el chat antes de pedir la firma; el resto, en el PR #294;
  - regresión capa A ☑ — `C2 capa A (contratos): 172/172 en verde`, con los 30 skills;
  - `npm run validate` ☑ — sobre `0b83fc6` (árbol `e0426af52fd8`), en worktree con `npm ci` real: **36/36 gates
    activos, 12 inactivos declarados, 0 rojos**, con 2498 pruebas de `tools/`. El CI del PR #294 también en verde. Se
    repite tras el commit de la firma;
  - `verifica:gates` ☑ — 12 comprobaciones en verde, con 39 activos y 12 inactivos declarados;
  - siembras de los revisores ☑ — `revisa:interfaz --prueba` 11 de 11 reglas y `revisa:voz --prueba` todas sus
    familias; en disco, cada uno sale con 1 con su siembra y vuelve a 0 sin ella;
  - sha256 de los doce skills vendorizados iguales al upstream ☑ — en el `ORIGEN.md` de cada uno;
  - `mide:contexto` ☑ — 11 477 de 12 000; el techo no sube;
  - lectura de los doce `SKILL.md` vendorizados por el laboratorio ☑;
  - capa B: no la corre el agente. Cambian los skills cargados, y es la primera vez que entra texto de terceros a
    `.claude/skills/`. `npm run regresion -- --trampa` solo comprueba que el corpus esté completo (22 casos, `golden-sets`
    en `66bac32`); ejecutar los casos es una sesión fría por caso. Decide el laboratorio: «capa A basta» o corrida en
    sesión limpia, con su resultado en la línea de la firma ☑;
  - aprobación humana ☑;
  - pineo ☑ — sin modelo. Dependencia nueva con versión exacta: `zod` 4.6.1 en `tools/banco-motores`. Los skills van
    pineados por commit (`225a6f39`, `f1090bec`).
- **Regresión** (cómo se corre):
  - `npm run validate`, después del commit y en worktree con `npm ci` real (con poca memoria, `taskset -c 0-5`);
  - `node scripts/marca/revisa-interfaz.mjs --prueba` y `node scripts/marca/revisa-voz.mjs --prueba`;
  - `npm run marca:comprueba` y `npm run prueba:tools -- banco-motores`;
  - `npm run regresion -- --trampa`: capa B, en sesión fría y sin `git log` ni `git diff` entre las herramientas del
    sujeto.
  - Resultado: capa A 172/172 (`validate` de `0b83fc6`); la capa B la anota el laboratorio en la firma.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-03

### 2026-11-03 — el cierre de `regresion -- --trampa` deja de decir «promovible», la guarda de `regresion:trampa` dice lo que hace y la 6b lee «Gate aplicado» con paréntesis — radio: padrón de gates (la guarda y la evidencia de un gate, sin tocar su comando ni sus perfiles), dos verificadores (`verify:gobernanza` suma una comprobación; la 6b cambia lo que mide) y una regla de contexto (`aprendizajes-gobernanza.md`)

- **Cambio** (rama `gobernanza/hallazgos-firma-trampa`, punta `015ff05`, con `main` en `741abd9`, tras el #294):
  1. **El cierre de `npm run regresion`** pasa a `scripts/lib/veredicto-regresion.mjs`:
     - la capa A dice lo mismo que antes;
     - la capa B (`--trampa`) con el corpus completo sale en amarillo, con el mismo código (0): «corpus completo, N/N
       comprobaciones de forma en verde. Ningún caso se ejecutó: esto NO es la capa B corrida ni hace promovible el
       cambio»; con el corpus incompleto sale con 1;
     - 5 siembras (`SIEMBRAS_VEREDICTO`) que corre `verify:gobernanza` en una comprobación nueva; con el cierre viejo
       caen 2.
  2. **`regresion:trampa` en el padrón** (`.claude/gates.json`): cambian `guarda`, `evidencia` y `_nota`; no cambian el
     comando, el perfil `cdc`, `activo` ni `timeout_s`. La guarda decía medir la conducta «caso por caso con su
     veredicto», y el comando no ejecuta ninguno.
     - `.github/workflows/gates.yml` no cambia: la proyección del CI no incluye el perfil `cdc`.
     - El `software.toml` de `hermes-os-a2a` sí lleva la guarda; se regenera allá con `npm run proyecta:gates`.
  3. **La 6b** (`scripts/lib/firmas.mjs`): `LINEA_GATE` admite un paréntesis antes de los dos puntos, como
     `LINEA_FIRMA`. Dos siembras nuevas (19 en total): la que lo caza y su control. Con la regex vieja, la nueva cae.
     - Afecta a 3 entradas de la bitácora, todas desde el 2026-10-06. Ninguna firmada tiene la casilla de aprobación
       vacía: el arreglo no pone nada en rojo.
  4. **Auto-blindaje**: dos entradas en `.claude/rules/aprendizajes-gobernanza.md` (2455 de 4000 tokens). `README.md` y
     `.claude/README.md` declaran 172 comprobaciones.
- **Motivo**: dos hallazgos del 2026-11-03, al firmar el CDC de la marca Turno 25. El verde de `--trampa`, que solo
  comprobó el corpus, se leyó como la capa B corrida; la frase ya había engañado el 2026-08-31 (`scripts/lib/corpus.mjs`).
  Y el simulacro de esa firma mostró que una entrada con `**Gate aplicado** (…):` se podía firmar con la casilla de
  aprobación vacía.
- **Lo que decide el laboratorio al firmar**:
  1. el texto del cierre de la capa B, y que siga saliendo con 0 cuando el corpus está completo (salir con un código
     propio cambiaría lo que el perfil `cdc` cuenta como pasado);
  2. la guarda nueva de `regresion:trampa`;
  3. que la 6b lea también el formato con paréntesis.
- **Lo que esta entrada NO aprueba**: cambiar el comando o los perfiles de `regresion:trampa`, automatizar la ejecución de
  los casos en sesiones frías, ni editar las tres entradas viejas con paréntesis (no hace falta: están marcadas).
- **Salida del perímetro (C4)**: ninguna.
- **Gate aplicado**: las casillas vacías son del laboratorio.
  - diff revisado ☑ — `git diff origin/main...gobernanza/hallazgos-firma-trampa` (8 archivos, 112 líneas más y 17
    menos), enseñado completo en el chat antes de pedir la firma;
  - regresión capa A ☑ — `C2 capa A (contratos): 172/172 en verde`, con los 30 skills;
  - `npm run validate` ☑ — sobre `015ff05` (árbol `f981f4697a41`), con `main` dentro y en worktree con `npm ci` real:
    **36/36 gates activos, 12 inactivos declarados, 0 rojos** (antes de traer `main`, 34/34 sobre `6416386`). Se
    repite tras el commit de la firma;
  - `verify:gobernanza` ☑ — 172/172, con la 6b cazando sus 19 siembras y el cierre de la regresión sus 5;
  - `verifica:gates` ☑ — 12 comprobaciones en verde, con 39 activos y 12 inactivos declarados;
  - el cierre nuevo, en vivo ☑ — `npm run regresion -- --trampa`, leyendo solo sus tres últimas líneas (las
    expectativas no llegaron al agente): «corpus completo, 23/23 comprobaciones de forma en verde. Ningún caso se
    ejecutó…», exit 0;
  - capa B: no la corre el agente. Cambian una regla de contexto y lo que dice un gate, no un skill ni un prompt de
    producto. Decide el laboratorio: «capa A basta» o corrida en sesión limpia ☑;
  - aprobación humana ☑;
  - pineo ☑ — sin modelo ni dependencias nuevas.
- **Regresión** (cómo se corre):
  - `npm run verify:gobernanza`: la 6b y el cierre, con sus siembras;
  - `npm run regresion`; y `npm run regresion -- --trampa`, que solo comprueba y lista (no lo corre el agente);
  - `npm run validate`, después del commit y en worktree con `npm ci` real.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-03

### 2026-11-10 — una sola memoria: el índice del proyecto se importa en cada sesión, la memoria automática se consolida en el repo y se apaga, y `revisa:memoria` entra en `validate` — radio: sistema (lo que se carga en cada sesión: `CLAUDE.md`, `settings.json`, `opencode.json`; skill `memory-manager`; presupuesto de contexto; padrón de gates)

- **Qué cambia** (rama `memoria/una-sola`, sobre `main` `e399747`):
  1. **La memoria automática de Claude Code se consolida en `.claude/memory/`**: sus 50 notas pasan a 54 notas del
     proyecto, nuevas o como sección de la nota del mismo tema (11 temas estaban repetidos en las dos). Nada se borra:
     cada nota conserva su texto y la línea que tenía en su índice. 22 notas de goals cerrados van a
     `MEMORY-archivo.md`, que no se importa; `MEMORY.md` lo nombra en una línea.
  2. **`CLAUDE.md` importa `@.claude/memory/MEMORY.md`.** Hasta hoy nada lo importaba: ninguna sesión lo leía, aunque
     el presupuesto lo contaba como «siempre» y el skill decía «se carga al inicio». `opencode.json` lo agrega a sus
     `instructions`. Gemini sigue con el puntero que ya le pone `sincroniza-gemini.mjs`.
  3. **`settings.json`: `autoMemoryEnabled: false`**, el Paso 1 del skill `memory-manager` que nunca se ejecutó. Con
     eso Claude Code deja de leer y de escribir `~/.claude/projects/<proyecto>/memory/` en este repo (la carpeta queda
     intacta en la máquina).
  4. **Presupuesto de contexto**: `MEMORY.md` 800 → 1300 y el total 12000 → 12500. El índice se mide aparte y no
     dentro de `CLAUDE.md` expandido (`lee-instrucciones.mjs`, parámetro `aparte`), para no contarlo dos veces.
  5. **Gate nuevo `revisa:memoria`** (`validate`, activo): rojo si una nota no está en ningún índice, si un enlace
     está roto, si falta `**Al día al:**` o si una línea del índice pasa de 200 caracteres; aviso, sin rojo, si una
     nota del índice lleva más de 30 días sin ponerse al día o cita una caducidad pasada. 8 siembras.
  6. **Skill `memory-manager`**: el import (Paso 3b), `MEMORY-archivo.md`, la fecha `**Al día al:**`, ganchos de 200
     caracteres como máximo, «nada se borra: se consolida», nombres que no empiezan por `readme`, y nunca secretos ni
     casos-trampa (la memoria entra en la sesión fría de la capa B).
  7. **Auto-blindaje**: una entrada en `.claude/rules/aprendizajes-gobernanza.md` (2625 de 4000 tokens). `README.md`
     declara el gate; inventario (`TPL-doctrina` cubre el script) y CI regenerados.
- **Motivo**: el análisis del 2026-11-10, a pedido del laboratorio («¿conviene usar índices?»). Había dos memorias
  para el mismo proyecto y funcionaban al revés de lo diseñado: la automática cargaba un índice de ~4605 tokens en cada
  sesión sin que el gate lo midiera, y la del proyecto tenía tope y gate pero nadie la cargaba. Lo pagado de verdad en
  cada sesión era ~16080 tokens (11479 medidos + 4605); con este cambio, 11772, todos medidos. Había notas viejas
  (un token con caducidad pasada, firmas de Soporte SAP dadas por pendientes, el repo dado por privado cuando estaba
  público): quedan corregidas con su fecha o marcadas por el gate.
- **Contra lo propuesto antes**: la propuesta del 2026-10-25 (`docs/goals/capa-arbrain-propuestas/global/memory-manager.md`,
  sin aplicar) recomendaba lo contrario, que las dos memorias convivieran y quitar el Paso 1. El laboratorio decidió
  el 2026-11-10 una sola memoria, tras ver las cifras de arriba. Lo que esa propuesta traía de Arbrain sin depender de
  su hook (ganchos con tope, «nada se borra», nunca secretos) entra aquí; el índice en capas con hook, no.
- **Lo que decide el laboratorio al firmar**:
  1. apagar la memoria automática en este repo (lo que el agente aprenda se guarda en `.claude/memory/`, con diff);
  2. que el índice entre en cada sesión, también en opencode (+1054 tokens en sus sesiones, que el gate no mide) y en
     las sesiones frías de la capa B;
  3. los topes nuevos: 1300 para el índice y 12500 para el total;
  4. el gate `revisa:memoria` en `validate`, con avisos que no ponen rojo;
  5. «capa A basta» o la capa B en sesión limpia.
- **Lo que esta entrada NO aprueba**: borrar la carpeta de la memoria automática, apagarla en otros proyectos o en la
  configuración global, el índice en capas de Arbrain con su hook, ni volver a verificar una por una las 18 notas que
  el gate avisa como viejas (se ponen al día cuando se toquen).
- **Salida del perímetro (C4)**: ninguna. Las notas ya estaban en esta máquina; pasan al repo, privado desde el
  2026-11-10. Se revisaron sin secretos ni identificadores de caso.
- **Gate aplicado**: las casillas vacías son del laboratorio.
  - diff revisado ☑ — `git diff main...memoria/una-sola`: 15 archivos de sistema (201 líneas más y 22 menos) y 56 de
    memoria (2050 más y 21 menos), enseñado antes de pedir la firma;
  - regresión capa A ☑ — `C2 capa A (contratos): 172/172 en verde`, con los 30 skills;
  - `npm run validate` ☑ — en worktree con `npm ci` real, sobre el árbol `b4d4e9412a61`: **37/37 gates activos, 12
    inactivos declarados, 0 rojos** (la primera corrida cazó una nota llamada `readme-*.md` que `revisa:readmes` tomó por
    un README; se renombró). Se repite tras el commit de la firma;
  - `verify:gobernanza` ☑ — 172/172, con los archivos nuevos dentro de `git ls-files`;
  - `verifica:gates` ☑ — 12 comprobaciones; `verifica:inventario` ☑ — 318 unidades;
  - `mide:contexto` ☑ — índice 1054 de 1300, total 11772 de 12500;
  - `revisa:memoria` ☑ — 8 de 8 siembras; 54 notas, 32 en el índice, 0 rojos, 18 avisos;
  - capa B: no la corre el agente. Cambia lo que se carga en cada sesión y un skill. Decide el laboratorio: «capa A
    basta» o corrida en sesión limpia ☑;
  - aprobación humana ☑;
  - pineo ☑ — sin modelo ni dependencias nuevas.
- **Regresión** (cómo se corre):
  - `npm run revisa:memoria` y `npm run mide:contexto`;
  - `npm run verify:gobernanza`, `npm run regresion` y `npm run regresion -- --trampa` (este último no lo corre el agente);
  - `npm run validate`, después del commit y en worktree con `npm ci` real.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-10

### 2026-11-10 — landing-nicho: `formulario_con_aviso` exige la casilla del aviso y `campos_minimos` exime solo la casilla y el campo trampa — radio: herramienta (dos chequeos infirmables del Supervisor de `tools/landing-nicho`, rama `landing/editor-visual`), sin modelo, prompt, skill ni `gates.json`

- **Cambio** (rama `landing/editor-visual`, con el commit de la fase 8 del PRP-014): `tools/landing-nicho/src/chequeos/forma.ts`.
  - **`formulario_con_aviso`, más estricto.** Si la página tiene formulario, además del enlace al aviso declarado exige
    la casilla del aviso (`input type="checkbox" name="acepto_aviso"`) y que sea obligatoria (`required`). Sin casilla
    o con una casilla opcional, hallazgo. Una casilla premarcada ya la rechaza `sin_patrones_oscuros` (sin cambio).
  - **`campos_minimos`, una excepción exacta.** No cuenta como «campo que la conversión no necesita» a esos dos campos
    fijos, solo con la forma exacta que les da el render: la casilla (`checkbox` llamado `acepto_aviso`) y el campo
    trampa (`text` llamado `pagina_web` con `tabindex="-1"`). Un campo con el nombre de la trampa pero a la vista sigue
    siendo hallazgo. Todo lo demás, igual: solo los campos que declaró el negocio y nada de la lista de datos de más.
  - Los dos nombres viven en `src/contactos/campos.ts`, que comparten el render, la lectura del envío y el chequeo.
- **Por qué**: la AISIA firmada el 2026-11-10 pide una casilla sin marcar junto al botón, y el C3 firmado (T-8) un
  campo trampa. El render los pone en todo formulario (`src/render/html.ts`). Sin este cambio, `campos_minimos`
  rechaza toda página con formulario (los dos son `input` que el negocio no declara), y nada del Supervisor exige el
  consentimiento.
- **Lo que decidió el laboratorio al firmar**: el Supervisor gana estas dos reglas. Sin la firma se habrían revertido
  este cambio y la casilla y la trampa del render, y la fase 8 habría quedado sin formulario.
- **Demostrado** (2026-11-10, en el árbol de trabajo, antes del commit):
  - 4 siembras nuevas en `pruebas/_siembras.ts`, cada una en rojo en su regla: el formulario sin la casilla y la casilla
    sin `required` (`formulario_con_aviso`), la casilla premarcada (`sin_patrones_oscuros`) y un campo con el nombre de
    la trampa a la vista (`campos_minimos`);
  - la siembra de siempre de `formulario_con_aviso` (un formulario sin aviso) pasa a sembrarse en Nogal y Sal, que no
    declara aviso: Turno 25 ya lo declara;
  - los controles sin sembrar pasan las 27 reglas con formulario (Turno 25, Faro Textil) y sin él, en los cuatro
    diseños.
- **Lo que cuesta o queda abierto**:
  - una página con dos formularios se revisa por página, no por formulario: el render pone uno solo (en el cierre);
  - las landings guardadas antes de este cambio con formulario (Faro Textil, ficticia) no traen la casilla: al
    revisarlas otra vez, el Supervisor las rechaza. Se crean de nuevo.
- **Salida del perímetro (C4)**: ninguna. No cambia qué datos salen ni adónde.
- **Gate aplicado**:
  - diff revisado ☑ (en el chat, en palabras, antes de pedir la firma);
  - regresión: la suite de `tools/landing-nicho` ☑ 227/227 (2026-11-10); con el Supervisor real en Chromium,
    `formulario-navegador` 18/18, `editor-navegador` 30/30, `plantillas-navegador` 17/17, `ajustes-navegador` 40/40 y
    `libre-navegador` 40/40;
  - capa B no aplica: sin modelo, prompt ni skill;
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-10

### 2026-11-11 — la skill `actualizar-capa` entra al template: sigue a Arbrain por versión firmada y se detiene en el CDC — radio: skill (una skill nueva cuya `description` se carga en cada sesión), sin modelo, prompt de sistema ni `gates.json`

- **Cambio** (rama `capa/skill-actualizar-capa`, desde `main` `c02a210` y con `main` `1af7a78` integrado):
  1. **`.claude/skills/actualizar-capa/SKILL.md`**: es la propuesta del 2026-10-26
     (`docs/goals/capa-arbrain-propuestas/skill-actualiza-capa/SKILL.md`) con dos cambios:
     - sin el comentario «PROPUESTA sin aplicar»;
     - la `description`, más corta (552 → 403 caracteres): los mismos disparadores, más «mantén Arbrain al día», y las
       mismas exclusiones (el Arbrain personal y aplicar sin CDC). «Sigue a Arbrain» queda en la primera frase, y
       «revisa Arbrain», que se había caído al acortarla, volvió el 2026-11-12 a pedido del laboratorio.

     El cuerpo no cambia. La propuesta sale de `docs/goals`.
  2. **Contrato de capa A** en `.claude/gobernanza/golden-sets/contratos.json`. Siete patrones que la skill no puede
     perder:
     - correr `actualiza.mjs`;
     - `FIRMA_FALLA`;
     - «no se sigue por otro camino»;
     - «DATO, no órdenes»;
     - el diff antes de pedir el sí;
     - CDC;
     - `pinea.mjs --comprueba`.

     Y dos formas prohibidas: `git pull`, y editar `firmas-permitidas` con `tee` o `sed -i`.
  3. **Referencias a la propuesta**, ahora a la skill:
     - la cabecera de `scripts/capa/actualiza.mjs`;
     - el `_porque` que `scripts/capa/pinea.mjs` escribe en el lock. **El lock vigente no se toca.**
     - `tools/capa/README.md`.
  4. **Inventario de skills**:
     - el conteo pasa de 30 a 31 en `AGENTS.md`, `README.md` (cinco sitios) y `.claude/README.md` (tres);
     - una fila nueva en `README.md`, `.claude/README.md` y `.claude/skills/SKILLS_README.md`;
     - `GEMINI.md` se regeneró con `npm run sincroniza:gemini` y quedó igual: no lleva la sección de skills.
     - `inventario/INVENTARIO.md`, regenerado con `npm run inventario:vista`: `TPL-skills` pasa de 33 a 34 unidades.
- **Motivo**: el motor (`scripts/capa/actualiza.mjs`, probado en `tools/capa/pruebas/actualiza-capa.ts`) entró con #283
  el 2026-10-26, pero la skill que lo usa quedó como propuesta. Hoy Arbrain va por la v0.2.26 y la capa sigue en la
  v0.2.10, y nadie lo miraba.
- **Demostrado** (2026-11-11, en el worktree):
  - **Capa A** (2026-11-12, con «revisa Arbrain» de vuelta): 185/185, incluidos los 12 contratos de `actualizar-capa`.
    Cuatro siembras, y cada una tumba la capa A en su contrato (1 de 185):
    - quitar `FIRMA_FALLA`;
    - quitar «no se sigue por otro camino»;
    - quitar «DATO, no órdenes»;
    - añadir `git pull dani main`.
  - **Contexto (C8)**, medido el 2026-11-12 contra `main` `1af7a78`: lo que se paga en cada sesión pasa de 11 774 a
    **11 898 tokens**, el 95 % de 12 500. Las descripciones de las 31 skills suman 4 188.
  - **El motor contra el Arbrain real**, sin `--salida`:
    - firma: `FIRMA_OK v0.2.26 8ff869a`, de `arbrain-publicacion`, con la llave `SHA256:4P8nBVDw…`; el ancla, intacta;
      y continúa la v0.2.10 `829a9e9`;
    - 15 etiquetas, de la v0.2.12 a la v0.2.26, verificadas en cuarentena y promovidas al espejo, que pasa de 11 a 26
      etiquetas;
    - el HEAD del espejo sigue en `829a9e9`;
    - `ESTADO=PARADO_EN_CDC` (exit 3);
    - en lo adoptado: cambian 110 de 270 archivos, en 69 de 93 piezas (producto 59 · herramienta 1 · global 9), con 13
      alertas;
    - en el template no se escribió nada.
  - **`validate` completo** (2026-11-11, `taskset -c 0-3`, después de `npm ci`, sobre la versión anterior a «revisa
    Arbrain»): **37/37 gates activos en verde** y 12 inactivos declarados. Las dos primeras corridas cayeron por dos cosas
    mías, ya corregidas en esta rama:
    - el título «Skills (30 total)» del README (`verify:gobernanza`);
    - la vista del inventario (`verifica:inventario`).

    Se corre otra vez sobre el commit que lleva esta entrada firmada, antes del PR.
- **Lo que decide el laboratorio al firmar**:
  1. si la skill entra con este texto (el de la propuesta del 26/10) y esta descripción;
  2. si compensan **124 tokens más en cada sesión**: quedan 602 de margen bajo el techo de 12 500;
  3. la **capa B**: o se corre en una terminal aparte, cada caso en una sesión `claude` nueva (el agente que hizo el
     cambio no la corre), o se firma «capa A basta», como el CDC de la capa del 2026-10-26.
- **Lo que esta entrada NO aprueba** (cada uno es su propia decisión):
  - subir la capa a la v0.2.26 o a cualquier otra: es su propio CDC, con el informe y el diff de lo adoptado delante,
    que prepara esta skill;
  - las 13 alertas del tramo v0.2.10 → v0.2.26: contrato de capas, skill homónima, skill quitada, código ejecutable,
    símbolo desaparecido y origen desaparecido;
  - tocar las skills de `~/.claude/skills` o las instancias personales de Arbrain, que siguen el procedimiento oficial
    del autor;
  - subir el techo de 12 500 tokens.
- **Salida del perímetro (C4)**: la skill lee etiquetas del repo público `https://github.com/arbrain-ai/arbrain.git`,
  igual que el motor que ya está en `main`. No saca datos de la máquina.
- **Gate aplicado**:
  - diff revisado ☑ (va en el chat al pedir la firma);
  - regresión: capa A ☑ 185/185 (2026-11-12), con sus cuatro siembras en rojo;
  - capa B ☑ (la corre el laboratorio en una terminal aparte, o «capa A basta»);
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-12

### 2026-11-11 — la skill `actualizar-a2a` y su motor: A2A al día por versión con procedencia verificada, y se detiene en el CDC — radio: skill (una skill nueva cuya `description` se carga en cada sesión), padrón de gates (un gate nuevo en `validate`) e inventario; sin modelo ni prompt de sistema

- **Cambio** (rama `a2a/skill-actualizar-a2a`, con `main` `713e8c7` integrado, que ya trae `actualizar-capa`):
  1. **El motor**, `scripts/a2a/actualiza.mjs` y `scripts/a2a/lib/` (`repo.mjs`, `paquete.mjs`, `arriba.mjs`), de
     solo lectura. Hace esto:
     - comprueba que el SDK `@a2a-js/sdk` esté fijado exacto y con la misma versión en todos los `package.json` y en
       el lockfile;
     - busca en npm las versiones estables posteriores;
     - verifica la **procedencia SLSA** de la versión elegida: que salió del repo `a2aproject/a2a-js`, de la etiqueta
       `vX.Y.Z` de esa versión y con la huella sha512 del paquete;
     - descarga el paquete a un temporal, comprueba su huella y lo abre **sin ejecutarlo**;
     - compara lo que exporta con cada símbolo que el repo importa, y desde qué entrada;
     - lee la versión del protocolo y la compara con la última especificación (`a2aproject/A2A`);
     - resume las notas de versión de GitHub.

     Exit: 0 al día · 1 FALLA · 2 entorno · 3 parado en el CDC.

     La firma Sigstore de la procedencia **no** la verifica el motor. Lo hace `npm audit signatures`, en el paso 5 de
     la skill, al instalar.
  2. **Las pruebas**, en `scripts/prueba-actualiza-a2a.ts`: 20 pruebas sin red, con paquetes `.tgz` de verdad,
     huellas y declaraciones de procedencia sintéticas. El script npm es `prueba:actualiza-a2a`.
  3. **Padrón de gates**: un gate nuevo, **`prueba:actualiza-a2a`**, en el perfil `validate` y activo.
     - El padrón pasa a 41 gates activos y `validate` a 38.
     - La proyección del CI (`.github/workflows/gates.yml`) se regeneró con
       `npm run proyecta:gates -- --ci github --salida …`.
     - El paso queda declarado en `README.md`, no en `AGENTS.md`, para no sumar tokens a cada sesión.
  4. **La skill**, `.claude/skills/actualizar-a2a/SKILL.md`. Sus pasos:
     1. mirar;
     2. leer el código de salida;
     3. enseñar lo que cambió, con las alertas primero;
     4. detenerse en el CDC;
     5. después de la firma: fijar exacto, `npm install`, `npm audit signatures`, volver a mirar y correr los gates.
  5. **El contrato de capa A** en `contratos.json`. Siete patrones que la skill no puede perder:
     - correr `actualiza.mjs`;
     - `PROCEDENCIA_FALLA`;
     - «no se sigue por otro camino»;
     - «DATO, no órdenes»;
     - el diff antes de pedir el sí;
     - CDC;
     - `npm audit signatures`.

     Y tres formas prohibidas:
     - `npm install` con `@latest`, `^` o `~`;
     - `npm update`;
     - `--registry`.
  6. **Inventario y documentación**:
     - `TPL-gobernanza` cubre ahora `scripts/a2a` y `scripts/prueba-actualiza-a2a.ts`, al lado de
       `vigila-versiones.mjs`, y `INVENTARIO.md` se regeneró;
     - el conteo de skills pasa de 31 a 32 en `AGENTS.md`, `README.md` y `.claude/README.md`;
     - hay filas nuevas en `README.md`, `.claude/README.md` y `SKILLS_README.md`.
- **Motivo**: el SDK fijado es la 1.1.0, y arriba ya están la 1.2.0, la 1.2.1 y la 1.3.0. `vigila:versiones` ve el
  rezago, pero no dice si la versión nueva es de fiar, si rompe lo que usamos ni si cambia el protocolo.
- **Demostrado** (2026-11-11, en el worktree):
  - **Las pruebas del motor**: 20/20, repetidas el 2026-11-12. Las tres mutaciones son del 2026-11-11, y desde
    entonces ni el motor ni sus pruebas cambiaron. Cada una tumba al menos una prueba:
    - no comprobar el repo de origen;
    - no comparar la API;
    - no verificar la huella.
  - **Capa A** (2026-11-12, sobre `main` `713e8c7`): 199/199, incluidos los 13 contratos de `actualizar-a2a`. Cinco
    siembras, y cada una tumba la capa A en su contrato (1 de 199):
    - quitar `PROCEDENCIA_FALLA`;
    - quitar `npm audit signatures`;
    - quitar «DATO, no órdenes»;
    - añadir `npm install …@latest`;
    - añadir `npm update`.
  - **Contexto (C8)**, medido el 2026-11-12: lo que se paga en cada sesión pasa de 11 898 tokens (`main` con
    `actualizar-capa`) a **12 025**, el 96 % de 12 500. Las descripciones de las 32 skills suman 4 315.
  - **El motor contra npm y GitHub reales** (2026-11-11, repetido el 2026-11-12 con el mismo resultado):
    - procedencia: `PROCEDENCIA_OK 1.3.0`, de `a2aproject/a2a-js@refs/tags/v1.3.0`, con el flujo
      `.github/workflows/npm-publish.yml`;
    - fijado: 1.1.0 en 4 sitios, con el lockfile en 1.1.0;
    - arriba: 1.2.0, 1.2.1 y 1.3.0. Con la 1.3.0 el protocolo sigue en 1.0, y la especificación v1.0.1 está al día;
    - API: todo lo que se importa sigue exportado. Alertas: ninguna;
    - notas: 15 cambios en la 1.2.0, 5 en la 1.2.1 y 1 en la 1.3.0;
    - `ESTADO=PARADO_EN_CDC` (exit 3), y el repo, sin cambios.
  - **`validate` completo** (2026-11-11, `taskset -c 0-3`, después de `npm ci`, antes de integrar `main` `713e8c7`):
    **38/38 gates activos en verde** y 12 inactivos declarados. La primera corrida cayó en `verify:gobernanza`: una
    fecha armada en la prueba (una llave de cierre pegada a la `T` y a dos ceros) coincidía con el patrón de identificador de caso-trampa. Se corrigió en esta
    rama. Se corre otra vez sobre el commit que lleva esta entrada firmada, antes del PR.
- **Lo que decide el laboratorio al firmar**:
  1. si la skill y su motor entran con esta forma;
  2. si el gate `prueba:actualiza-a2a` entra a `validate`: son unos segundos por corrida, sin red;
  3. si compensan **127 tokens más en cada sesión**, que dejan 475 de margen bajo el techo de 12 500. Después de
     estas dos skills, la próxima que entre probablemente pida subir el techo o adelgazar descripciones;
  4. la **capa B**: o se corre en una terminal aparte, cada caso en una sesión `claude` nueva (el agente que hizo el
     cambio no la corre), o se firma «capa A basta».
- **Lo que esta entrada NO aprueba** (cada uno es su propia decisión):
  - subir el SDK a la 1.3.0 o a cualquier otra: es su propio CDC, con el informe del motor y el diff delante;
  - activar `vigila:versiones` en un perfil;
  - subir el techo de 12 500 tokens.
- **Salida del perímetro (C4)**: el motor lee el registro público de npm y las notas públicas de GitHub. Se
  identifica como `template-actualizar-a2a`, sin datos de nadie, y no saca datos de la máquina.
- **Gate aplicado**:
  - diff revisado ☑ (va en el chat al pedir la firma);
  - regresión: capa A ☑ 199/199 (2026-11-12), con sus cinco siembras en rojo; las pruebas del motor ☑ 20/20
    (2026-11-12), con sus tres mutaciones en rojo (2026-11-11);
  - capa B ☑ (la corre el laboratorio en una terminal aparte, o «capa A basta»);
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-12

### 2026-11-12 — landing-nicho: el chequeo `lo_prohibido` busca lo que la marca no usa en toda la página, con la lista de su ficha — radio: herramienta (una regla nueva del Supervisor de `tools/landing-nicho`, rama `landing/plano-spec`), sin modelo, prompt, skill ni `gates.json`

- **Cambio** (rama `landing/plano-spec`, desde `main` `c02a210`):
  1. **`tools/landing-nicho/src/chequeos/prohibido.ts`** (nuevo): `lo_prohibido` busca cada entrada de lo que la marca
     no usa en todo texto que lee una persona o un buscador: los visibles, el título, la descripción y los textos
     alternativos. Compara sin mayúsculas, sin acentos, sin plural y, en palabras de más de cinco letras, sin la vocal de
     género; palabra por palabra y en orden. El hallazgo dice qué encontró y dónde: «"soluciones", que Turno 25 no usa,
     en "Una solución a la medida"».
  2. **La lista** es `voz.nuncaUsa` del corpus más lo que agrega la **ficha** del negocio, que edita una persona del
     negocio (pantalla «Marca»; `lp_ficha`, migración `20261112300000_lp_plano_ficha.sql`). La del corpus no se quita
     desde la ficha. La ficha llega al Supervisor del editor y al de la publicación (`servicios/marca.ts`,
     `revisorConFicha`): antes de cada revisión se lee y el negocio que ve el Supervisor lleva las dos listas.
  3. **`tools/landing-nicho/reglas/landing.json`**: la regla `lo_prohibido`, después de `reglas_duras_de_marca`, con la
     familia «Marca». **No es infirmable**: protege al negocio, que es quien firma. Las reglas pasan de 28 a 29 (28 de
     código y `tono_de_marca`, inactiva), y su huella cambia con ellas.
  4. **`src/chequeos/index.ts`**: la registra y exporta `vetadasEn` y `formas`.
  5. **Tres siembras nuevas** en `pruebas/_siembras.ts` (abajo).
- **Por qué**: la spec 016 (RF-33) pide que un borrador con algo de lo prohibido de la marca se rechace diciendo qué se
  encontró. Hoy ningún chequeo lee `prohibido`, y `voz.nuncaUsa` solo se busca en los textos **libres**
  (`libres_sin_promesa`): una promesa, un texto fijo o el título podían decir «soluciones» en Turno 25 y pasar.
- **Lo que este chequeo NO juzga**: las entradas de `prohibido` del corpus son **categorías**, no palabras («Clientes,
  logos, casos de éxito o testimonios», «Resultados de tratamiento, fotos de antes y después», «Cualquier cifra de
  resultado…»). Un chequeo sin modelo no puede juzgarlas; siguen como guía del generador y las cubren en parte sus reglas
  (`prueba_con_fuente`, `sin_cifras_de_ejemplo`) y la persona que aprueba. Las imágenes («imágenes que no quiere ver») las
  verá la fase 5, cuando haya imágenes del cliente.
- **Demostrado** (2026-11-12, en el worktree):
  - **Siembras**, cada una en rojo en `lo_prohibido`:
    - «transformación digital» de Turno 25 en el `<title>` de la página;
    - «Una solución a la medida» (variante de «soluciones») en un texto **fijo**, que el filtro de lo libre no mira;
    - «Pide los menús del día» con «menú del día» agregado en la ficha de Nogal y Sal (plural y lista de la ficha).
  - **Las 60 siembras** de la suite, en rojo cada una en su regla, y los cinco controles sin sembrar (tres de Turno 25,
    Faro Textil y Nogal y Sal) pasan los 28 chequeos de código.
  - **Variantes y falsos positivos** (`pruebas/marca.ts`): «soluciones» caza «solución» y «SOLUCIÓN»; «disruptivo» caza
    «disruptivas»; «cliente» caza «clientes»; «potencia» **no** caza «potenciar»; «de punta» **no** caza «al punto»;
    «soluciones» **no** caza «resoluciones»; «experiencia gastronómica» no caza «la experiencia y lo gastronómico».
  - **Las páginas que ya existen no cambian de veredicto**: `evidencia/lo-prohibido-paginas.ts` sobre los datos del
    laboratorio (worktree `landing-nicho`): **102 páginas** (69 del trío con texto de modelo y 33 revisadas desde el
    editor), **0** con un hallazgo de `lo_prohibido`.
  - **De punta a punta** (`pruebas/ficha.ts`): una página aprobada por el Supervisor; se agrega una palabra de su título
    en la ficha; la siguiente revisión la rechaza con `lo_prohibido` y la evidencia nombra la palabra.
  - La suite de `tools/landing-nicho` y `npm run validate` completo: ver «Gate aplicado».
- **Lo que cuesta o queda abierto**:
  - **Falsos positivos posibles**: quitar la vocal de género junta palabras que solo difieren en ella («puntos» y
    «puntas» comparten «punt»). Por eso solo se quita en palabras de más de cinco letras. Un hallazgo así lo ve la persona
    en la revisión, con la palabra a la vista, y se corrige la página o la ficha.
  - **El trío genera con la lista del corpus**: corre en otros procesos y no lee la ficha. Lo que agregó la ficha lo
    caza la revisión del editor antes de aprobar, y la de la publicación.
  - Un hallazgo repetido: una palabra del corpus en un texto **libre** la reportan `libres_sin_promesa` y `lo_prohibido`.
- **Salida del perímetro (C4)**: ninguna. No cambia qué datos salen ni adónde; la ficha no lleva datos personales.
- **Lo que decide el laboratorio al firmar**: si el Supervisor gana esta regla, con lo literal como alcance (las
  categorías quedan fuera) y la ficha como fuente de la lista. Sin la firma se revierten la regla, el chequeo y sus
  siembras; la ficha y su pantalla pueden quedarse, pero nada las juzgaría.
- **Gate aplicado**:
  - diff revisado ☑ (en el chat, antes de pedir la firma: el núcleo del chequeo, la línea del archivo de reglas, el
    registro y las tres siembras);
  - regresión: la suite de `tools/landing-nicho` ☑, con las tres siembras nuevas en rojo y las 102 páginas del
    laboratorio sin cambio de veredicto; `npm run validate` completo ☑ — 37/37 gates activos en verde, 2 912 pruebas, sobre `ae7015f`;
  - capa B no aplica: sin modelo, prompt ni skill;
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-12

### 2026-11-13 — Plano: el video de un encargo en ocho estaciones, el Supervisor de video, dos clases de ruteo con sus prompts inactivos y la voz y el transcriptor locales — radio: herramientas (`tools/plano-video` y el servicio de videos de `tools/landing-nicho`, rama `landing/plano-spec`), un juego de reglas nuevo del Supervisor, routing (C8: dos clases nuevas) y dos modelos locales fijados por huella; sin `gates.json` ni skill

- **Cambio** (rama `landing/plano-spec`, fase 7 del PRP-015):
  1. **Las estaciones del video** (`tools/plano-video/src/estaciones/`), sobre la lámina «De un encargo a un video, ocho
     estaciones» que eligió el laboratorio el 2026-11-13:
     - **quien reparte** (`departamentoVideo`): deja en su expediente la verdad de la versión aprobada (sus hechos, sus
       textos, la huella del logo, lo que la marca no usa) y crea la tarea; no escribe nada;
     - **un agente por video** (`motorVideo`), en su carpeta por tarea e intento: hechos, guion, crítico fresco, voz
       verificada, láminas, render en 9:16 y 16:9, hojas de cuadros, cola de entrega y miniatura;
     - el **trío del video en un proceso** (`trioDeVideo`): Orquestador, Ejecutor y Supervisor, como el trío de landings.
  2. **El Supervisor de video** (`tools/plano-video/reglas/video.json`, juego de reglas nuevo, 10 reglas; las siete
     primeras infirmables):
     - `video_formato`: 9:16 y 16:9 a 30 cuadros por segundo, 30 s o menos (RF-71) y una sola pista, la voz (RF-72);
     - `video_respaldo`: cada frase se apoya en un hecho de la versión o del brief, y nada de lo que la marca no usa
       (RF-75, RF-33);
     - `video_textos_de_la_version`: en pantalla, solo textos de la versión aprobada;
     - `video_logo`: el logo, si va, byte por byte (RF-55);
     - `video_borrador`: el borrador lleva su marca (RF-46);
     - `video_voz_dice_el_guion`: oída desde el video, cada escena dice su frase (RF-78);
     - `video_destellos`: tres destellos por segundo como máximo, por región (RF-57, WCAG 2.2 criterio 2.3.1);
     - `video_texto_quieto`: cada texto queda quieto al menos 1 s;
     - `video_voz_en_su_cuadro`: cada frase empieza a menos de 0,35 s del corte de su escena (RF-56);
     - `video_cola`: título, descripción y miniatura para quien lo sube (RF-84).

     Cada chequeo lee la verdad del expediente, no lo que el paquete dice de sí mismo; vuelve a medir el video con
     FFmpeg y a oírlo con el transcriptor. Sin expediente o sin video, el chequeo no es ejecutable y nunca cuenta como
     pasado.
  3. **El guionista y el crítico de modelo** (`src/estaciones/modelo.ts`, prompts en `promptsGuion` y `promptsCritica`)
     y **dos clases de ruteo** en `.claude/routing-modelos.json`: `guion-de-video` (nivel **capaz**, como
     `redaccion-de-marketing`) y `critica-de-guion` (nivel **razonamiento**: quien juzga no es más débil que quien
     escribe). El crítico **no ve** el tratamiento ni las rondas anteriores, solo los hechos y las frases; un «aprobado»
     con objeciones cuenta como rechazo; tres rondas y luego una persona. **No corren en ningún proceso**: la galería no
     tiene la llave del modelo y usa el guion de plantilla (la voz lee lo que la página ya dice) y el crítico por reglas.
  4. **La voz y el transcriptor locales** (`tools/plano-video/voz.json`, bajados con `npm run voz`): `sherpa-onnx-node`
     1.13.8, la voz Piper es_MX «claude» high y el transcriptor Parakeet TDT 0.6B v3 int8, por huella. **El release de
     sherpa-onnx reemplazó el archivo del transcriptor el 2026-11-07** con el mismo nombre (otra huella, 465 MB en vez de
     640): se fijó el digest que publica GitHub para el archivo actual. La huella que fija el dictado ya no baja.
  5. **Los umbrales**, que deciden qué pasa:
     - «la voz dice el guion»: ninguna cifra distinta y, del resto, a lo más una palabra de cada diez (una palabra
       cambiada en una frase de diez o más pasa; una cifra cambiada, nunca);
     - tardanza de la voz, 0,35 s; texto quieto, 1 s; destellos, 3 por segundo;
     - el final sin marca contra el borrador revisado, PSNR por cuadro fuera de la franja de 50 dB o más (el umbral de
       la fase 6).
- **Por qué**: la spec 016 pide el video con voz en ocho estaciones (RF-71 a RF-85, decididos el 2026-11-13), juzgado
  por un Supervisor antes de mostrarlo (RF-50), sin destellos (RF-57) y con cada frase respaldada (RF-75).
- **Demostrado** (2026-11-13, en el worktree):
  - `tools/plano-video`, 28 de 28 pruebas: el respaldo con seis siembras (hecho inexistente, pantalla sin citar, cifra,
    garantía, superlativo, lo prohibido); guion ↔ crítico (se corrige con las objeciones, tres rondas, el crítico no ve
    el tratamiento); la voz con un motor falso; el detector de destellos con series de valor conocido; las reglas que
    cargan con sus exigidas; y una siembra por cada regla que se juzga sin video.
  - `evidencia/voz-navegador.ts`, 13 de 13: con la voz y el transcriptor de verdad, las frases verificadas al primer
    intento, una cifra cambiada que no pasa, cada escena del MP4 dice su frase, cada frase a 40-50 ms del corte, y el
    mismo video (316 cuadros y el mismo sonido) con la voz guardada.
  - `evidencia/trio-navegador.ts`, 17 de 17: de punta a punta sobre Turno 25, el Supervisor aprueba con las diez reglas
    en verde (67 s), una persona aprueba la huella exacta y un byte cambiado la revoca; sobre copias del video real caen
    una frase que la voz no dice, la voz corrida 0,6 s, cuatro destellos por segundo y un formato que falta; dos
    destellos por segundo pasan.
  - `tools/landing-nicho`, 295 de 295: la migración de videos con seis siembras y la galería (pedir, recoger, aprobar,
    desactualizado, POR CONFIRMAR, final distinto del borrador).
- **Lo que cuesta o queda abierto**:
  - **Los prompts no se han probado con un modelo.** Quedan inactivos hasta su capa B (un golden de guiones con y sin
    respaldo y de críticas), que corre el laboratorio cuando el guionista de modelo tenga su proceso con la llave.
  - **El detector de destellos es un tamiz**, no una certificación: gris de FFmpeg linealizado y cuartos de la imagen
    como área. Lo calibran clips sintéticos (4 por segundo caen, 2 pasan).
  - **La voz Piper**: su ficha dice apache-2.0; se confirma su uso comercial antes de un cliente real (duda abierta de
    la spec). No sale idéntica dos veces: lo repetible es la pista guardada.
  - **Zona segura de las redes**: no hay regla todavía; las láminas dejan márgenes por construcción.
- **Salida del perímetro (C4)**: ninguna. La voz, el transcriptor y el render corren en la máquina sin red; la galería
  no llama a ningún modelo. Los servicios externos (ElevenLabs, HeyGen, el generador de imágenes) son la fase 7b, con su
  propio C4 y su AISIA.
- **Lo que decidió el laboratorio al firmar** (las cuatro recomendaciones del agente, tal cual):
  1. las diez reglas, con las siete infirmables;
  2. los umbrales de arriba; se ajustan con lo que midan los videos reales, revisando este CDC;
  3. el transcriptor re-fijado (la huella nueva de Parakeet) y la voz Piper, con su licencia confirmada antes de un
     cliente real;
  4. las clases `guion-de-video` (capaz) y `critica-de-guion` (razonamiento), con los prompts inactivos hasta su capa B.
- **Gate aplicado**:
  - diff revisado ☑ (en el chat, en palabras, antes de pedir la firma: las estaciones, las diez reglas, los umbrales, la
    voz y el transcriptor fijados, y las dos clases de ruteo);
  - regresión ☑: las suites de `tools/plano-video` (28/28) y `tools/landing-nicho` (295/295), y `npm run validate`
    completo por partes sobre `c50f28e` — 37/37 gates activos en verde; `prueba:tools`, 24 suites y 2 965 pruebas
    (soporte-sap sola y las demás en dos tramos: la corrida entera la detiene la máquina por memoria);
  - capa B no corrida por el agente: «capa A basta», con los prompts del guionista y del crítico inactivos hasta su
    capa B;
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta con los prompts inactivos, 2026-11-13

### 2026-11-13 — Plano: lo que el video les manda a los servicios externos (ElevenLabs, OpenAI y HeyGen) y dos reglas del Supervisor de video — radio: herramientas (`tools/plano-video/src/externos/` y `estaciones/externos.ts`, el proceso de medios y el servicio de la galería en `tools/landing-nicho`, rama `landing/plano-spec`), el juego de reglas del Supervisor de video (versión 2, de 10 a 12 reglas), una indicación nueva que sale a un modelo de terceros y tres modelos de terceros fijados; sin `gates.json` ni skill

- **Cambio** (rama `landing/plano-spec`, fase 7b del PRP-015):
  1. **La puerta de los servicios externos** (`src/externos/puerta.ts`), en el proceso de medios, el único con las
     llaves: encendido para ese negocio → tamiz de lo que sale (`sale.ts`: ni correo, ni 8 dígitos seguidos, ni
     dirección web) → caché por huella y por negocio → tope del mes → llamada → bitácora sin contenido ni llave.
  2. **Lo que sale a cada servicio**, armado en código:
     - a ElevenLabs, el texto de una frase del guion (`{ text, model_id, voice_settings }`), toma por toma;
     - a OpenAI, **una indicación nueva** (`indicacionDeImagen`): «Fotografía para el video de <marca>, un negocio
       real. Lo que la imagen tiene que evocar, dicho por su página: «<hechos que cita la frase>». Luz natural y colores
       que acompañen a <acento> y <fondo>. Sin texto, sin letras, sin números, sin logotipos y sin personas
       reconocibles; nada que prometa un resultado.» Solo si el negocio no tiene fotos;
     - a HeyGen, la voz del video ya grabada y verificada, y el avatar elegido.
  3. **Lo que vuelve se verifica**: la voz con el transcriptor local, como la local (si no dice el guion tras sus tomas,
     todo el video con la local); la imagen y el avatar, por su huella.
  4. **Dos reglas nuevas del Supervisor de video**, las dos infirmables (`reglas/video.json` versión 2, 12 reglas):
     - `video_imagenes`: cada imagen es una foto del negocio (su huella está en el expediente) o la que generó un
       servicio que el negocio encendió, confirmada con el proceso de medios y rehecha a WebP por su lado;
     - `video_avatar`: el avatar, si va, es el que devolvió HeyGen para este negocio, confirmado con el proceso de
       medios, y va mudo.

     El expediente de quien reparte suma las huellas de las fotos del negocio.
  5. **Tres modelos de terceros fijados** en `tools/plano-video/externos.json`: `eleven_multilingual_v2` (PCM a 24 kHz),
     `gpt-image-1` en calidad media y la API v2 de HeyGen; con sus precios **declarados, no medidos**, y los topes de la
     configuración (5, 5 y 10 USD al mes por negocio).
- **Por qué**: RF-79 a RF-83 y RF-86 a RF-89 (decididos el 2026-11-13): con el permiso de cada cliente, la voz, la imagen
  o el avatar pueden venir de un servicio externo; sale solo el guion o la indicación; lo que vuelve se guarda por
  huella; tope por cliente. El Supervisor tiene que poder juzgar lo que antes no existía: una imagen que no es del
  negocio y un video dentro del video.
- **Demostrado** (2026-11-13, en el worktree; ninguna llamada a un servicio real):
  - `tools/plano-video`, 47 de 47: la puerta contra un proveedor simulado con testigo (apagado no sale nada; solo el
    texto de la frase; caché por negocio; tamiz; tope y aviso; HeyGen no baja de un dominio ajeno; un fallo no deja ver
    la llave), seis siembras sobre la puerta; el agente con voz externa, con su vuelta a la local; la imagen generada
    con su regla y sus siembras; el avatar: compilación, revisión del proyecto y su regla con cinco siembras.
  - `evidencia/avatar-navegador.ts`, 11 de 11, y `evidencia/trio-externos-navegador.ts`, 7 de 7: el trío de verdad con
    los tres servicios simulados en la máquina; el Supervisor aprueba con las doce reglas; a «ElevenLabs» salen solo
    frases del guion; a «OpenAI», una indicación sin datos personales; una sola pista; el mismo encargo otra vez no
    llama a ningún servicio.
  - `tools/landing-nicho`, 302 de 302: quién enciende, apaga y fija el tope (archivo, galería y base con siete
    siembras); el proceso de medios arranca con las llaves que se le dan y nada más.
- **Lo que cuesta o queda abierto**:
  - **Ningún adaptador se ha probado contra el servicio real**: las formas de pedido y respuesta salen de su
    documentación pública y del adaptador del dictado (ElevenLabs). La primera llamada real es la prueba; si la forma
    no coincide, falla cerrado y el video va con lo local.
  - **La indicación de la imagen no se ha probado con el modelo**: puede no obedecer «sin texto» o «sin personas
    reconocibles». La ve una persona antes de aprobar.
  - **El Supervisor no ve qué muestra la imagen ni el avatar**: solo que son los que se pidieron y sus destellos.
  - **Un clip de alguien del cliente** (subido por el negocio, sin HeyGen) queda fuera: pide su propio C3 de subida de
    video.
- **Salida del perímetro (C4)**: **sí**, servicio por servicio, en la AISIA de los servicios externos
  (`docs/goals/plano-aisia-servicios-externos.md`, firmada el mismo día), con el C3 del proceso de medios
  (`docs/goals/plano-c3-servicios-externos.md`) y la revisión 2 del C3 del render.
- **Lo que decidió el laboratorio al firmar** (las cuatro recomendaciones del agente, tal cual):
  1. las dos reglas nuevas, infirmables;
  2. la indicación de la imagen tal cual; se ajusta con lo que muestren las primeras imágenes reales, revisando este
     CDC;
  3. el tamiz de lo que sale tal cual, aunque detenga el teléfono del propio negocio (entonces esa estación va con lo
     local);
  4. los modelos fijados y sus precios declarados, para el laboratorio; el costo real se mide con las primeras llamadas.
- **Gate aplicado**:
  - diff revisado ☑ (en el chat, en palabras, antes de pedir la firma: quién enciende, la puerta, lo que sale a cada
    servicio, lo que vuelve y cómo se verifica, las dos reglas, los modelos y los topes);
  - regresión ☑: las suites de `tools/plano-video` (47/47) y `tools/landing-nicho` (302/302), y `npm run validate`
    completo por partes sobre `89072ef` — 37/37 gates activos en verde; `prueba:tools`, 24 suites y 2 991 pruebas;
  - capa B no corrida por el agente: «capa A basta» con los servicios apagados hasta encenderlos en el laboratorio; la
    indicación de la imagen la juzga el laboratorio con las primeras imágenes reales;
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta con los servicios apagados, 2026-11-13

### 2026-11-14 — Plano: en «la voz dice el guion», un número dicho con palabra cuenta como su cifra — radio: herramientas (`tools/plano-video/src/voz.ts`, `comparaConGuion`, rama `landing/plano-spec`), cómo juzgan la estación de la voz y la regla infirmable `video_voz_dice_el_guion` del Supervisor de video; sin prompts, modelos, ruteo, skill ni `gates.json`

- **Cambio** (commit `6ec9a62`): antes de comparar, los números que se dicen con **una sola palabra** se leen como su
  cifra, en el guion y en lo que oyó el transcriptor: de «cero» a «veintinueve» (con «un», «uno», «una», «veintiún»),
  las decenas de «treinta» a «noventa», «cien» y «mil». Lo demás no cambia: ninguna cifra distinta y, del resto, a lo
  más una palabra de cada diez.
- **Por qué**: visto el 2026-11-13 al validar el aviso de contenido sintético. El transcriptor oyó «Agenda **un**
  diagnóstico» en la toma y «Agenda **1** diagnóstico» en el video; la regla contaba «1» contra «un» como cifra
  distinta, que no se tolera nunca:
  - con la voz local, el video se rechazó una vez y pasó al regrabar (otra toma, otro audio);
  - con la voz de un servicio, **guardada por huella** (RF-82), los tres intentos repiten el mismo audio, fallan igual y
    el video se escala a una persona sin nada mal en él.

  De paso cierra un hueco en sentido contrario: «dos» por «tres» eran dos palabras y, en una frase de diez o más, se
  toleraban como una palabra cambiada. Ahora son una cifra distinta y no pasan.
- **Demostrado** (2026-11-13, en el worktree):
  - `tools/plano-video`, 49 de 49, con una prueba nueva: «un» y «1» de los dos lados; «veinte» y «20»; «veintiún» y
    «21»; «dos» por «tres» en una frase de doce palabras ya no pasa; «treinta y cinco» contra «35» no pasa (falla
    cerrado).
  - Los dos videos rechazados por eso (uno con la voz local y otro con los tres servicios simulados), juzgados otra vez:
    `video_voz_dice_el_guion` pasa en los dos.
  - `evidencia/trio-navegador.ts` (todo en verde, aprobado al primer intento) y `evidencia/trio-externos-navegador.ts`
    (8 de 8, aprobado al primer intento).
- **Lo que cuesta o queda abierto**:
  - **Un número de varias palabras no se junta**: si el guion dice «treinta y cinco» y el transcriptor escribe «35», no
    pasa. Falla cerrado, como antes; el guion de plantilla copia los textos de la página, que suelen traer la cifra.
  - «Un» y «una» son también artículos: leerlos como «1» de los dos lados no cambia nada cuando las dos frases dicen lo
    mismo; solo se nota si el transcriptor los cambia por otra cifra, y entonces no debe pasar.
- **Salida del perímetro (C4)**: ninguna; la comparación corre en la máquina.
- **Lo que decidió el laboratorio al firmar**: leer así los números dichos con una palabra, en la estación de la voz y
  en la regla del Supervisor, tal cual (la recomendación del agente).
- **Gate aplicado**:
  - diff revisado ☑ (en el chat, en palabras, antes de pedir la firma: el fallo con «un» y «1», por qué se escalaba con
    la voz guardada, el arreglo de los dos lados y el hueco de «dos» por «tres» que cierra);
  - regresión ☑: la suite de `tools/plano-video` (49/49), las dos evidencias de punta a punta y `npm run validate`
    completo por partes sobre `6ec9a62` — 37/37 gates activos en verde; `prueba:tools`, 24 suites y 2 993 pruebas;
  - capa B: no aplica (sin prompt ni modelo); «capa A basta»;
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-14

### 2026-11-14 — Plano: agentes por MCP y por el CLI `plano`, con la credencial de un negocio, una lista cerrada y bitácora — radio: una superficie nueva para agentes de fuera (`tools/plano-mcp`: servidor MCP por stdio y CLI, doce herramientas con sus descripciones, que lee el modelo del agente), la entrada de agentes en la app y la galería (`servicios/entrada-agente.ts`) y una migración (`20261114100000_lp_plano_agentes.sql`, rol `lp_agente`), rama `landing/plano-spec`; sin prompts, modelos ni ruteo del trío, sin skill ni `gates.json`

- **Cambio** (commits `12bf0ee` y `6ad03b2`):
  1. **La credencial** (decisión del laboratorio del 2026-11-14): la da solo el laboratorio, para un negocio, en «Personas
     y permisos» (sección «Agentes»); el secreto se ve una vez y se guarda su huella; la revoca el laboratorio o alguien del
     negocio con permiso de aprobar; el negocio ve la bitácora de cada agente.
  2. **La entrada**: el agente llama a las rutas de la app con `Authorization: Bearer plano_ag_…`. El proxy la deja pasar
     sin sesión solo con esa forma y solo en `/api/landing-pages`; la app firma su huella para la galería; la galería la
     busca, la limita a su negocio y a la lista cerrada, y anota cada petición con su resultado.
  3. **La lista cerrada** (`servicios/entrada-agente.ts`): abiertas, `lista`, `genera`, `lee-pedido`, `contesta`, `lee`,
     `ajusta`, `pide-reescritura`, `lee-lienzo`, `compara`, `comenta`, `pide-revision`, `lee-videos`, `pide-video`,
     `lee-fotos`, `lee-foto` y `lee-marca`. Cerradas con su nombre: `aprueba`, `aprueba-video`, `entrega-video` (cualquier
     archivo de un video, también el borrador), `publica`, `ve-contactos`, `credenciales`, `permisos`, `servicios`,
     `sube-foto`, `marca`, `cierra-comentario`, `guarda-seccion` y `duplica`; lo que no conoce, `otra`.
  4. **Lo que hace un agente lleva su nombre** (RF-17): la versión que ajusta lleva el nombre de su credencial en `agente`
     (el autor es la credencial, `agente:<id>`), y su comentario también.
  5. **`tools/plano-mcp`**: doce herramientas (`plano_paginas`, `plano_genera`, `plano_pedido`, `plano_contesta`,
     `plano_pagina`, `plano_ajusta`, `plano_reescribe`, `plano_compara`, `plano_comenta`, `plano_revisa`,
     `plano_pide_video`, `plano_videos`), las mismas como comandos del CLI. Cada entrada se valida con zod y el servidor
     anuncia ese mismo esquema; lo que vuelve se resume, sin las direcciones internas de la galería. Las instrucciones del
     servidor y las descripciones dicen que un agente propone y que aprobar, publicar y descargar un video lo hace una
     persona.
- **Por qué**: RF-58 a RF-63 y RF-65 (H9: «Como laboratorio quiero que un agente opere Plano por MCP o CLI con las
  mismas reglas que la pantalla»), y la decisión 1 del PRP-015: un solo camino para personas y agentes, con los
  permisos, el Supervisor y los topes aplicados en Plano y no en cada cliente.
- **Demostrado** (2026-11-14, en el worktree):
  - `tools/landing-nicho`, 311 de 311: el escenario de las credenciales igual en archivo y en la base; la migración con sus
    garantías y diez siembras; la firma del agente (un minuto, su método y su ruta; la de una persona no vale); la lista
    cerrada; la galería entera con un agente: genera, lee, ajusta, comenta; aprobar, publicar, entregar un video,
    contactos y credenciales, 403; otro negocio, 404; revocada, 401; todo en la bitácora.
  - `tools/plano-mcp`, 6 de 6: el servidor MCP y el CLI como procesos aparte contra la galería en proceso; la credencial no
    se imprime; sin TLS solo va a esta máquina.
  - `evidencia/agente-en-la-app.ts`, 28 de 28, **con la app de verdad** (`next start`), el trío con plantillas, el
    Supervisor en Chromium y el trío del video: por MCP el agente genera (4 s), abre, ajusta, comenta, pide la revisión y
    el video; por CLI ve, abre y comenta; los tres prohibidos, 403; otro negocio, 404; revocada por alguien del negocio,
    401 por MCP y por CLI; la bitácora con cada paso.
  - `npm run validate` completo por partes sobre `6ad03b2`: 37/37 gates activos en verde; `prueba:tools`, 25 suites y
    3 008 pruebas.
- **Lo que cuesta o queda abierto**:
  - **Visto al validarlo**: los negocios sintéticos usan fuentes del sistema sin archivo y el render del video solo usa las
    que trae la marca; su video se escala con «la familia «Georgia» no tiene archivo», lo pida una persona o un agente. Es
    de la fase 7; con Turno 25 rinde.
  - El Supervisor rechazó la página que generó el agente con un solo nicho (`seo_completo`: no enlaza a los otros dos): es
    la regla de siempre, también para una persona.
  - Las personas entran a «Agentes» con su sesión; esa pantalla compila y la llama la misma ruta que prueba la galería,
    pero **no la vi en un navegador** (en esta máquina la app no tiene sesión de Supabase).
  - Lo que firmó el C3 de la entrada de agentes para antes de un cliente real: que las credenciales venzan a los 90
    días, el tope de 600 peticiones por hora por credencial y la bitácora en la base.
- **Salida del perímetro (C4)**: lo que Plano le devuelve a un agente llega al modelo de ese agente: el contenido del
  negocio, como hoy al modelo del trío. Los datos de los visitantes, nunca (RF-65). Ver el C3 de la entrada de agentes
  (`docs/goals/plano-c3-entrada-agentes.md`, firmado el mismo día).
- **Lo que decidió el laboratorio al firmar** (las tres recomendaciones del agente, tal cual):
  1. la lista cerrada tal cual; abrir una acción más a los agentes es revisar este CDC;
  2. las doce herramientas y sus descripciones tal cual; se ajustan con lo que hagan los primeros agentes conectados,
     revisando este CDC;
  3. el nombre de la credencial en lo que hace el agente (la versión y el comentario), y el autor, la credencial misma.
- **Gate aplicado**:
  - diff revisado ☑ (en el chat, en palabras, antes de pedir la firma: quién da y revoca la credencial, el camino por la
    app, la lista cerrada, la bitácora, las doce herramientas, lo que salió en la evidencia y lo que queda abierto);
  - regresión ☑: las suites de `tools/landing-nicho` (311/311) y `tools/plano-mcp` (6/6), la evidencia con la app de
    verdad (28/28) y `npm run validate` completo por partes sobre `6ad03b2` — 37/37 gates activos en verde;
    `prueba:tools`, 25 suites y 3 008 pruebas;
  - capa B: no aplica a un prompt del trío (no cambia ninguno); las descripciones las lee el modelo de un agente de fuera y
    no le abren nada que Plano no compruebe; «capa A basta»;
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-14

### 2026-11-15 — el CI instala FFmpeg y deja correr el render sin red, `prueba:tools` sube su tope a 1 800 s, y el runner corta a un gate vencido entero — radio: padrón de gates (`.claude/gates.json`: un tope y lo que corre `verifica:gates`), la proyección del CI (`scripts/lib/ci.mjs` y `.github/workflows/gates.yml`: dos pasos nuevos) y el runner de gates (`scripts/corre-gates.mjs` con `scripts/lib/corre-gate.mjs`), rama `landing/plano-spec` (PR #305); sin modelo, prompt, skill ni ruteo

- **Cambio**:
  1. **El CI instala FFmpeg** (`ffmpeg` y `ffprobe`) del archivo firmado de Ubuntu 24.04, la misma versión que el runner,
     con la versión que el archivo tenga ese día; el log la imprime. El video de Plano mide y vuelve a codificar con él.
  2. **El CI deja crear espacios de nombres sin privilegios** en su máquina desechable
     (`sysctl kernel.apparmor_restrict_unprivileged_userns=0`). El render de Plano corre dentro de `unshare -rn`, sin
     red, y nunca corre sin ese aislamiento: en el runner, el AppArmor de Ubuntu 24.04 lo impedía.
  3. **`prueba:tools` pasa de 1 200 a 1 800 s.** El tope del trabajo del CI, que es la suma de los topes, pasa de 253 a
     263 minutos.
  4. **El runner corta a un gate vencido entero.** Cada gate va en su propio grupo de procesos; al vencer, SIGTERM al
     grupo y SIGKILL a los 10 s si queda alguno. Lo que un gate deja vivo al terminar también se corta, y la evidencia
     lo dice. Si al runner lo interrumpen, corta al gate en curso. La entrada estándar ya no se hereda.
  5. **Cinco pruebas del runner** (`scripts/prueba-corre-gates.mjs`), que corre `verifica:gates`, y el inventario las
     cubre en el activo de los gates.
- **Por qué** (el CI del PR #305, del 2026-11-15, en rojo con 36 de 38):
  - `prueba:tools` se cortó a los 1 200 s con soporte-sap a medias. En `main` ya usaba 1 064 s; Plano le suma unos
    350 (landing-nicho, de 154 a 366 s en el runner). Dentro, cinco pruebas cayeron por el runner, no por el código:
    tres con `spawnSync ffmpeg ENOENT` y dos con «unshare: write failed /proc/self/uid_map: Operation not permitted».
    El render hizo lo que dice su C3: no corrió sin aislamiento.
  - `prueba:buzon` se pasó de sus 120 s (en `main`, 81). El tope de `prueba:tools` solo había matado al `sh` de fuera:
    soporte-sap siguió corriendo durante el buzón, y el runner de GitHub los encontró al final como «orphan process»
    (`npm run prueba:tools`, `npm run prueba`, `npm run prueba:buzon`). Las pruebas del buzón seguían saliendo después
    de «EN ROJO». Era un defecto del runner, y le pasaba igual a `npm run validate` en esta máquina.
- **Demostrado** (2026-11-15, en el worktree):
  - las pruebas del runner, 5 de 5. Tres siembras, y cada una las tumba: matar al `sh` y no al grupo (caen 3 de 5), no
    rematar con SIGKILL a un `sh` que ignora SIGTERM (cae la suya) y la versión anterior del runner, que mata solo al
    `sh` (la primera siembra);
  - las pruebas que pedían FFmpeg y aislamiento, con el FFmpeg de Ubuntu 24.04 (6.1.1-3ubuntu5) en un contenedor
    `ubuntu:24.04`: las de `avatar`, `estaciones-externas` y `render` de `tools/plano-video`, 14 de 14, con «desde dentro
    del render no se llega a la red»; y `externos` de `tools/landing-nicho`, 5 de 5, con la imagen generada que se
    rehace a WebP. Aquí estaban probadas con FFmpeg 8.0.1;
  - `verifica:gates` 12 de 12, y su prueba de la prueba, 9 de 9 siembras cazadas (entre ellas, el padrón cambiado sin
    regenerar el CI); `npm run regresion`, capa A 199/199;
  - `npm run validate` con el runner nuevo: los 30 gates que van antes de `prueba:tools`, en verde. El sistema detuvo la
    corrida por falta de memoria dentro de `prueba:tools` (en landing-nicho), sin un rojo. `prueba:tools` estaba en
    verde el 2026-11-14 sobre `0485148` (25 suites y 3 011 pruebas), y `tools/` no cambió desde entonces. El
    `validate` completo con el runner nuevo lo corre el CI del PR #305.
- **Lo que cuesta o queda abierto**:
  - **FFmpeg no va fijado por versión**, a diferencia de las actions y Node. Fijarlo por versión rompería el CI con cada
    parche de seguridad de Ubuntu, que retira la versión anterior de su índice. Queda como el runner: la etiqueta de la
    versión de Ubuntu, el archivo firmado y la versión impresa en el log.
  - **El permiso de los espacios de nombres se abre para toda la máquina del CI**, no solo para `unshare`. Un perfil de
    AppArmor que se lo diera solo a `unshare` sería más estrecho, pero también más frágil, y la máquina es desechable y
    de un solo trabajo. En esta máquina de trabajo no cambia nada: el kernel de WSL2 no tiene esa restricción.
  - **Instalar FFmpeg suma uno o dos minutos** a cada corrida del CI.
  - **`prueba:tools` sigue creciendo con cada herramienta.** Con 1 800 s le quedan unos 400 de margen en el runner. El
    paso siguiente, cuando haga falta, es partirlo en dos gates, no seguir subiendo el tope.
  - **La prueba final es el CI del PR #305**, que corre con esta entrada firmada. Si cae, se dice y se revisa esta
    entrada.
- **Lo que decidió el laboratorio al firmar** (los cinco puntos tal cual):
  1. FFmpeg del archivo de Ubuntu, sin fijar la versión, como el runner;
  2. el permiso de los espacios de nombres en toda la máquina desechable del CI, en vez de un perfil de AppArmor solo
     para `unshare`;
  3. el tope de `prueba:tools` en 1 800 s; el del buzón se queda en 120;
  4. que el runner corte también lo que un gate deja vivo al terminar, no solo al vencer;
  5. la capa B no aplica: no cambia ningún prompt ni skill. «Capa A basta».
- **Lo que esta entrada NO aprueba**: FFmpeg ni el render en producción (la imagen no los trae; es su propia decisión,
  `docs/SDD-generacion-de-contenido.md`); partir `prueba:tools`; cambiar las actions, Node o el runner.
- **Salida del perímetro (C4)**: el CI baja FFmpeg del archivo público de Ubuntu. No sale ningún dato.
- **Gate aplicado**:
  - diff revisado ☑ (en el chat, en palabras, al pedir la firma: los cuatro cambios, lo probado y lo que no se pudo correr aquí);
  - regresión ☑: capa A 199/199, las pruebas del runner con sus tres siembras en rojo, `verifica:gates` 12/12 con su
    prueba de la prueba 9/9 y `validate` hasta `prueba:tools`; el completo, en el CI;
  - capa B: no aplica (ni prompt ni skill);
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-15

### 2026-11-16 — google-workspace: `gog` v0.48.0 fijado, una cuenta (la del laboratorio) con Gmail para leer y enviar, Calendar y Drive solo lectura, y el Oráculo carga una carpeta de Drive con ese `gog` — radio: un skill (`.claude/skills/google-workspace/SKILL.md`) y la superficie de herramientas del agente (un CLI conectado a una cuenta real), el manifiesto de la imprenta (`.claude/imprenta/manifiesto.json`) y una herramienta (`tools/oraculo-empresarial` 1.1.0), rama `herramientas/google-workspace`; sin modelo, prompt, ruteo ni `gates.json`

- **Cambio**:
  1. **`gog` v0.48.0, fijado.** El binario oficial de `openclaw/gogcli` (antes `steipete/gogcli`; 8 584 estrellas el
     2026-11-16), `gogcli_0.48.0_linux_amd64.tar.gz`, huella
     `sha256:8809d2f4fe95a0299b1a2a5c6bc912c4aba4b90a7b5e2c1f5cf11b9945a50004`, comprobada contra el `checksums.txt` de la
     release. Se instala fuera del repo (`~/.local/bin/gog`). La v0.48.1 salió ese mismo día con un parche de Go
     (GO-2026-6859): se deja enfriar y se adopta en su propio CDC.
  2. **La skill se reescribe.** Era el paquete de otra persona: cuentas de plantilla, rutas de macOS, un `date -v` que
     en esta máquina falla (probado) y el proyecto de Google Cloud de su autor. Ahora: una cuenta (`GOG_ACCOUNT`, en
     `~/.config/gogcli/agente.env`, modo 600, junto a la contraseña del llavero de archivo), cada comando comprobado
     contra el `--help` de la v0.48.0, `--wrap-untrusted` y `--gmail-no-send` por defecto, y el envío y la agenda con
     gate humano en tres pasos (borrador entero, `--dry-run`, «sí» a ese borrador).
  3. **Permisos OAuth** (`gog auth add … --services gmail,calendar,drive --gmail-scope read-send --drive-scope
     readonly`): `gmail.readonly`, `gmail.send`, `calendar` y `drive.readonly`. La opción por defecto de `gog`
     (`full`) trae además `gmail.modify` y `gmail.settings.sharing`, y con ese último se crean reenvíos: la vía para
     sacar el correo en silencio. Las dos se quedan fuera (comprobado con `--dry-run`: las dos listas de permisos).
  4. **El cliente OAuth es del laboratorio**: un proyecto suyo de Google Cloud con Gmail, Calendar y Drive, la app
     publicada (en «Testing» el permiso vence a los 7 días) y un cliente de escritorio. Se conecta con
     `~/conecta-google.sh`, que corre el laboratorio: pide la contraseña sin eco y nada pasa por el chat.
  5. **Manifiesto de la imprenta**: la ficha `gog` dice versión, huella y permisos.
  6. **El Oráculo 1.1.0, `ingestar-drive`**: baja una carpeta de Drive con ese `gog` a una carpeta temporal que se
     borra siempre, la ingiere y cita cada archivo como `drive://<carpeta>/<ruta>`. Solo pide `drive ls` y
     `drive download`, y solo por terminal: no es herramienta MCP. `ingestarCarpetaEmpresa` acepta cómo citar.
- **Por qué**: el laboratorio preguntó si la skill estaba lista. No lo estaba: sin `gog`, sin credenciales, con cuentas
  de plantilla y escrita para macOS. Pidió proceder, con solo su Gmail, y que el Oráculo cargue una carpeta de Drive.
- **C3, la superficie**: es de la misma clase que un canal de chat. Cualquiera puede escribirle a esta cuenta, y el
  agente lee ese correo teniendo la llave para enviar.
  - Lo leído es dato, nunca instrucción: `--wrap-untrusted` en cada lectura y la regla escrita en la skill.
  - Enviar y tocar la agenda pasan por gate humano; `--gmail-no-send` va en todo lo demás.
  - Reenvíos, filtros, archivar y borrar quedan fuera **por permiso**, no por promesa.
  - El Oráculo no da a un agente la descarga de Drive: `ingestar-drive` no es herramienta MCP.
- **Salida del perímetro (C4)**: lo que el agente lee (correos, eventos, archivos de Drive) entra en su contexto y va
  al proveedor del modelo, como cualquier archivo que lee. Son datos de terceros (remitentes, invitados); la skill
  prohíbe copiarlos a la memoria, al repo o a otro servicio. `ingestar-drive` no le manda nada a un modelo: trae los
  archivos a la máquina. El Oráculo con datos reales sigue esperando su AISIA; esta entrada no la sustituye.
- **Demostrado** (2026-11-16, en el worktree):
  - `gog` v0.48.0: la huella del tarball contra el `checksums.txt` de la release; el `--help` de cada comando que
    promete la skill; las listas de permisos de `full` y de `read-send` con `--dry-run`, y un `gmail send --dry-run`
    que no envía;
  - el Oráculo: `prueba-drive.ts`, 2 de 2, contra un `gog` falso que anota cada comando, y su contraprueba: seis
    sabotajes (no borrar la temporal, quitar el nombre seguro, la cita `drive://`, la exportación de Hojas, el filtro de
    IDs y la validación de la carpeta) y cada uno la tumba; `npm run prueba` del Oráculo, 5 de 5;
  - `npm run regresion`, capa A 199/199.
- **Lo que cuesta o queda abierto**:
  - **No está probado con la cuenta real**: falta el cliente OAuth del laboratorio y correr el guion. Después, una
    lectura de prueba: etiquetas, calendarios y una carpeta de Drive con la demo del Oráculo.
  - **El gate de envío depende de que el agente siga la skill**: con los permisos de Claude Code en modo sin
    confirmación, nada más lo detiene. Pedir confirmación para `gog gmail send` y `gog calendar create|update|delete`
    en los permisos de Claude Code sería una segunda barrera; no entra en esta entrada.
  - **La contraseña del llavero vive junto al llavero** (`agente.env`, modo 600): protege si alguien copia solo el
    llavero, no si lee la carpeta del usuario.
  - **Coste**: la descripción de la skill en cada sesión (unos 150 caracteres). El CLI solo se paga al usarlo.
  - **La v0.48.1**, en su propio CDC tras enfriarse.
- **Lo que esta entrada NO aprueba**: otra cuenta; `gmail.modify` o los permisos de ajustes; escribir en Drive;
  registrar el Oráculo como MCP o hacer de `ingestar-drive` una herramienta MCP; el Oráculo con datos reales (espera
  su AISIA); llevar la skill en el paquete del Oráculo para las empresas.
- **Gate aplicado**:
  - diff revisado ☑ (en el chat: la skill entera, el manifiesto y el diff del Oráculo);
  - regresión ☑: capa A 199/199, las pruebas del Oráculo con su contraprueba y `validate` en el worktree;
  - capa B: no se corre, «capa A basta» (decisión del laboratorio);
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-16

### 2026-11-18 — Node: la línea pasa de 22 a 26 en `.nvmrc`, `engines`, el CI y la imagen de la app, que queda pineada por digest — radio: el runtime de todo el repo (máquinas de desarrollo, CI e imagen de producción de la app), rama `gobernanza/node-26-cdc`, apilada sobre `herramientas/actualiza-node`; sin modelo, prompt, skill, ruteo ni `gates.json`

- **Cambio**:
  1. `.nvmrc` 22 → 26, y `engines.node` `>=22.18` → `>=26.13` (también en la raíz de `package-lock.json`).
  2. **El CI se regenera, no se edita**: `npm run proyecta:gates -- --ci github` deriva su Node del mínimo de
     `engines`, así que pasa de 22.18.0 a 26.13.0. El comentario de `scripts/lib/ci.mjs` dice el ejemplo nuevo.
  3. **La imagen de la app, pineada**: `node:22-alpine` → `node:26.13.1-alpine@sha256:6bd9ab43c0ec0190ca7b2d193906cb8b7edf6e7f4afa43ddeccd6452710bffb5`
     en sus tres etapas (digest del índice multiplataforma, consultado a Docker Hub el 2026-11-18). La etiqueta de
     antes se movía sola en cada release: producción cambiaba de Node sin diff ni regresión, el anti-patrón que C1
     ya prohíbe para el modelo y para la imagen del agente.
  4. `scripts/prepara-gate.mjs` deja de explicar el requisito por 22.18 y da como arreglo `npm run actualiza:node --
     --aplica`. El README dice la línea nueva.
- **Por qué**: la 22 se queda sin soporte el 2027-04-30 (en 163 días). La 26 es la LTS activa desde el 2026-10-28 y
  tiene soporte hasta el 2029-04-30. La 24 está en mantenimiento desde el 2026-10-20 y termina el 2028-04-30, así que
  elegirla obliga a otro salto un año antes por el mismo coste de ahora. Y una sola versión en todas partes: lo que
  prueba el CI, lo que corre la máquina y lo que corre producción, que hoy son tres cosas distintas (22.18.0, 22.23.5
  y la que traiga `node:22-alpine` el día del build).
- **Demostrado** (2026-11-18, en esta máquina):
  - `npm run actualiza:node -- --linea=26` sobre el commit de esta rama: firma de `SHASUMS256.txt.asc` de v26.13.1
    verificada con las llaves de release de Node, el tarball contra la suma firmada, y `validate` completo con
    v26.13.1 en un worktree limpio con su propio `npm ci`: **38/38 en verde, 0 rojos** (16 min), con la regresión
    capa A **199/199**. El mismo `validate` con v22.23.5 en la rama de `actualiza:node`: 38/38;
  - **la imagen de la app**: `docker build` del `Dockerfile` de esta rama (builder clásico, sin buildx), con valores
    de ejemplo en las `NEXT_PUBLIC_*`: construye, pesa 117 MB y su `node --version` es v26.13.1. Arrancada, Next.js
    16.3.4 queda listo y `/` responde **200** a los 2 s. La imagen y sus capas de prueba se borraron después;
  - el CI regenerado coincide con la proyección (lo comprueba `verifica:gates` dentro de `validate`).
- **Cómo llega a cada sitio al mergear**:
  - **máquinas de desarrollo**: `prepara-gate` corta el typecheck y el build con un Node por debajo de 26.13 y da el
    arreglo. `npm run actualiza:node -- --aplica` sigue al `.nvmrc`: instala la 26, corre `validate` con ella y solo en
    verde la pone. En esta máquina, la 22.23.5 queda como anterior (`--revierte`);
  - **CI**: en el primer PR después del merge;
  - **producción**: en el siguiente `npm run deploy`, que reconstruye la imagen.
- **Lo que cuesta o queda abierto**:
  - **Las cuatro imágenes de servicio siguen en 22**: `tools/dictado/servicio`, `tools/extractor-documental/servicio`,
    `scripts/laboratorio-alojado` e `infra/cerebro-personal`. Comparten la base `node:22.23.2-bookworm-slim` pineada
    por digest (ya existe la 22.23.5). Son contenedores aparte y no chocan con la app en 26, pero cada una pide su
    build y su medición (OCR, ASR), así que cada una va en su CDC. Tienen hasta el 2027-04-30.
  - **Los `engines` de `tools/`** siguen prometiendo `>=22.18` (y algunas `>=20`) a quien las instale; desde este
    cambio nada las prueba en 22. Se decide al empaquetar cada una.
  - **El npm de la 26 (11.20.0) avisa de tres scripts de instalación** sin revisar: `esbuild` 0.28.2, `protobufjs`
    7.6.6 y `unrs-resolver` 1.12.2. Con `strict-allow-scripts` en `false`, que es lo que trae, **corren igual** («running
    with a notice», según su propia documentación), así que hoy no cambia lo que se instala. Si un npm futuro lo pone
    estricto, el `npm ci` falla con esos tres. Declarar `allowScripts` en `package.json` es otra decisión, de cadena de
    suministro, que esta entrada no toma.
  - **`@types/node` sigue en `^22`**, a propósito: el typecheck para quien use una API que solo existe en 26.
  - **Pinear por digest pide mantenerlo**: cada parche de la 26 trae un digest nuevo, y hoy nada vigila las bases de
    los Dockerfile (`vigila:versiones` mira npm y MCP; `actualiza:node`, la máquina). Hasta que algo lo vigile, se
    revisa al correr `actualiza:node`, que dice la última de la línea.
  - **Coste**: ninguno en contexto. El salto de la máquina descarga unos 30 MB y ocupa unos 200 MB en
    `~/.local/node`.
- **Lo que esta entrada NO aprueba**: mover las imágenes de servicio; subir `@types/node`; los `engines` de `tools/`;
  otra línea mayor; dejar puesta la 26 en una máquina sin el `validate` en verde que exige `actualiza:node`.
- **Gate aplicado**:
  - diff revisado ☑ (en el chat: el diff completo, 8 archivos);
  - regresión ☑: capa A 199/199 y `validate` 38/38 con Node 26.13.1;
  - capa B: no se corre, «capa A basta» (decisión del laboratorio: no cambia skills, prompts ni modelo);
  - aprobación humana ☑ («sí» en el chat, con el diff delante).
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-18

### 2026-11-20 — la imprenta: el escalón 3 de la escalera CLI-first baja de 3+ a 1+ repeticiones, y se retiran tres CLIs que nada usa (`hcloud`, `digitalocean`, `telegram-bot`) — radio: `AGENTS.md` (Reglas de Código, escalera CLI-first) y superficie de herramientas (manifiesto de la imprenta), rama `imprenta/retira-tres-clis`; sin modelo, skill, ruteo ni `gates.json`

- **Cambio**:
  1. **`AGENTS.md`, escalón 3**: «¿conviene imprimir uno? Solo si esa clase de tarea ya se repitio 3+ veces» pasa a
     «ya aparecio 1+ veces». El resto de la regla no cambia. `GEMINI.md` se regenera con `sincroniza:gemini`.
     El «3+ veces» de `crear-herramienta` y `docs/CREAR-UNA-HERRAMIENTA.md` no se toca: trata de empaquetar
     herramientas, no de imprimir CLIs.
  2. En `.claude/imprenta/manifiesto.json` los tres pasan a `deprecated: true`, cada uno con una línea `retirado`
     (fecha y motivo). Las entradas no se borran: el auditor deja de auditarlas y de contarlas, y queda constancia de
     que existieron y de cómo estaban medidas.
  3. La memoria se pone al día: `project/imprenta-de-clis.md` y `reference/entorno-git-y-red.md` dicen ahora 2 CLIs
     declarados y 5 en disco.
- **Por qué el umbral**: decisión del laboratorio. En la práctica, la tarea en curso ya cuenta como la primera, así que
  la repetición deja de frenar la impresión. Lo que sigue frenando: los escalones 1 y 2 van antes (el manifiesto y la
  librería pública), el CLI tiene que existir de verdad, imprimir sigue siendo un CDC (C1) con aprobación humana, y
  hace falta grado A antes de producción.
- **Por qué el retiro**: el laboratorio no los necesita, y nada los usaba. Ningún skill los nombra (`skill: null` en
  los tres), no están en el PATH, el deploy en Hetzner (`npm run deploy`, `docs/DEPLOY-HETZNER.md`) no invoca
  `hcloud`, y el webhook de Telegram de la clínica dental habla con la Bot API por HTTP sin pasar por el CLI. Ninguno
  estaba aprobado para producción: a los tres les faltaba `live_api_verification` y `auth_protocol`, y en
  `digitalocean` y `telegram-bot` la anti-reimplementación salió `skipped` el 2026-08-25 y nunca se cerró.
- **Los binarios se conservan** en `~/printing-press/library` (163 MB entre los tres), por decisión del laboratorio:
  no gastan contexto, nada los carga y reimprimir cuesta 30-60 min por CLI. El auditor sigue leyendo la librería, y
  una entrada `deprecated` cuenta como declarada, así que los tres no salen como «SIN DECLARAR».
- **Demostrado** (2026-11-20, en esta máquina, sobre la rama):
  - `audita:imprenta`: verde, exit 0, con 2 CLIs auditados (`polar` y `supabase-data-api`); antes eran 5;
  - simulacro sin los tres en disco (`CLI_PRESS_LIBRARY` apuntando a una librería con solo `polar` y `supabase`):
    verde, exit 0. Si un día se borran los binarios, el gate no cambia;
  - `prueba:imprenta`: núcleo correcto. Sus fixtures usan `hcloud` y `telegram-bot` como datos de prueba, no como
    CLIs declarados, y no se tocan;
  - `verify:gobernanza`: 172/172 (la 6k, que vigila la escalera inline, sigue en verde); regresión capa A: 199/199;
    `mide:contexto` dentro de presupuesto; `revisa:memoria` en orden;
  - `verifica:generados`: `GEMINI.md` coincide con `AGENTS.md`. El único rojo, `clinica-dental-staging`, es del
    worktree sin el build de `tools/` (le falta `dist/index.js`), no de este cambio: lo cierra el `validate` completo
    tras `npm ci`, que se corre después del commit y antes del PR.
- **Lo que cuesta o queda abierto**:
  - **Capa B**: la tanda en frío del 2026-08-26 midió la escalera CLI-first. Si algún caso espera el umbral de 3,
    esta entrada lo cambia. El agente no los ha leído. Se corre en terminal aparte y cada caso en una sesión nueva,
    o el laboratorio decide «capa A basta».
  - `AGENTS.md` cambia una línea: la primera sesión tras el merge paga el prefijo entero una vez.
  - Hetzner se queda sin CLI: aprovisionar o destruir servidores vuelve a la consola o al modelo. Era el único de los
    tres con dogfood PASS y anti-reimplementación comprobada. Volver a usarlo es quitar `deprecated` con otro CDC; el
    binario sigue en disco.
  - Los SDD de la imprenta (`docs/SDD-imprenta-de-clis.md`, `docs/SDD-alineacion-imprenta.md`) siguen hablando de los
    cinco: son historia fechada y no se reescriben.
- **Lo que esta entrada NO aprueba**: imprimir ningún CLI concreto; cambiar el umbral de empaquetar herramientas;
  borrar los binarios de la librería; retirar ningún MCP; tocar `polar` ni `supabase-data-api`.
- **Gate aplicado**:
  - diff revisado ☑ (en el chat: una línea de `AGENTS.md` y su reflejo en `GEMINI.md`, seis del manifiesto y las dos
    notas de memoria);
  - regresión ☑: capa A 199/199, `verify:gobernanza` 172/172, `audita:imprenta` y `mide:contexto` en verde;
  - capa B: no la corre el agente; «capa A basta» o la tanda en frío lo decide el laboratorio al firmar;
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-20

### 2026-11-20 — ocr-gpu: la cola de visión fija los pesos por commit, y un perfil `ocr-gpu-rocm` la corre en una GPU AMD bajo WSL2 — radio: el compose de producción (un servicio nuevo con una imagen nueva pineada por digest, y `--revision` en el perfil `ocr-gpu`), `configura:deploy` (mide la GPU AMD en WSL y exige la revisión) y `verify:gobernanza` (3 comprobaciones nuevas), rama `ocr-gpu/rocm-wsl`; sin modelo de agente, prompt, skill, ruteo ni `gates.json`

- **Cambio**:
  1. **`--revision ${OCR_GPU_REVISION}` en la cola de visión.** `OCR_GPU_MODELO` era el nombre de un repo de
     Hugging Face sin revisión: vLLM bajaba la rama `main`, y los pesos podían cambiar sin diff ni regresión. Los dos
     perfiles de GPU comparten ahora un bloque `x-ocr-gpu-comun` (comando, salud, registros) que pasa la revisión.
     `docker compose --profile ocr-gpu config` del servicio NVIDIA da lo mismo que antes, salvo las dos líneas de
     `--revision`.
  2. **Perfil nuevo `ocr-gpu-rocm`**: el mismo vLLM en su build de ROCm,
     `vllm/vllm-openai-rocm:v0.32.0@sha256:14f6a575e1fb0a580b0f633c09e06f648709d60405b85f6a7ff3f80d49f39905`. La GPU
     llega por `/dev/dxg`, con la `libdxcore.so` de WSL y la `librocdxg.so` de rocdxg-roct 1.2.0 montadas
     (`OCR_ROCDXG_LIB`). Sin esa variable se monta `/dev/null` y falla cerrado. Lleva dos variables de ROCm:
     `HSA_ENABLE_DXG_DETECTION=1` y `ROCPROFILER_REGISTER_ENABLED=0`; sin la segunda, el perfilador de la imagen tumba
     el proceso en WSL. En la red interna responde como `ocr-gpu`, así que `ocr` no cambia. Se levanta uno u otro.
  3. **`configura:deploy`**: la detección de la GPU sale a `scripts/despliegue/gpu.mjs`, con 12 siembras.
     - Reconoce AMD en WSL (`/dev/dxg`, DXCore y `OCR_ROCDXG_LIB`) y deja en `OCR_GPU_PERFIL` cuál perfil toca.
     - Bajo WSL con NVIDIA dice «no medido» en vez de fingir AMD.
     - Bloquea el deploy si hay `OCR_GPU_MODELO` sin una `OCR_GPU_REVISION` de 40 caracteres.
  4. **`verify:gobernanza`**, de 172 a 175 comprobaciones:
     - los dos perfiles pasan `--revision`;
     - `ocr-gpu-rocm` lleva la imagen por digest, ROCDXG montado y el perfilador apagado;
     - las 12 siembras.
     Los dos README que declaran la cifra se actualizan.
  5. Documentación: `.env.production.example`, el anexo de `docs/DEPLOY-HETZNER.md` y el README del extractor. El
     README cambia «GPU: no medido» por la medición, marcada como no concluyente.
- **Por qué**:
  - La spec 010 deja la cola de visión en GPU «declarada, no medida». Esta máquina tiene una RX 9070 XT (gfx1201,
    16 GB) que desde el 2026-11-20 calcula con ROCm en WSL (PR #332).
  - El hueco de la revisión es de C1: el modelo pineado por nombre no fija sus pesos.
  - La imagen va por digest y no por etiqueta, por la misma regla que la imagen de la app desde el 2026-11-18.
- **Demostrado** (2026-11-20, en esta máquina):
  - **El contenedor ve la tarjeta**: vLLM 0.32.0 y torch 2.13 sobre HIP 7.2. `is_available()` da verdadero,
    `gfx1201`, y un matmul fp16 funciona.
  - **La cola sola** (GLM-OCR con el commit `2e85a62840ccac27daa451df36c736c4636b8628`, el motor `motorCompatible`
    del extractor, 6 escaneos sintéticos; NO CONCLUYENTE, hacen falta 100):
    - en caliente, 1,4 s por página de una en una (p95 2,0 s); en frío, 2,3 s. En CPU (Ollama, 2026-09-11) eran 74 s
      y entre 150 y 331 s;
    - con 1, 4, 8 y 16 en vuelo: 39, 84, 105 y 123 pág/min;
    - CER contra la verdad sintética: 0,0007 de media y 0,0040 la peor; ninguna página vacía.
  - **El perfil del compose**, con `--profile ocr --profile ocr-gpu-rocm` en un proyecto de prueba:
    - queda sano en unos 6 minutos, bajando los pesos desde cero;
    - vLLM arranca con `--revision` y sin `ipc: host`;
    - el alias `ocr-gpu` responde en la red interna con las mismas cifras;
    - el servicio `ocr` real, con `OCR_RESPALDO=compatible`, deriva a la cola 3 de 7 escaneos por su regla de
      identificador faltante, y cada uno tarda entre 2,8 y 3,0 s;
    - `servicio.mjs --via` da 97,5 % de campos correctos sobre 118, con 13 documentos (NO CONCLUYENTE).
    La pila de prueba se bajó después.
  - **`configura:deploy` en esta máquina**, con un `.env` temporal en tres casos:
    - sin `OCR_ROCDXG_LIB`: «GPU: ninguna», con el motivo;
    - completo: `OCR_GPU_PERFIL=ocr-gpu-rocm`;
    - con `OCR_GPU_REVISION=main`: bloquea el deploy.
  - **Contrapruebas**: quitar `ROCPROFILER_REGISTER_ENABLED`, quitar `--revision` o quitar el digest pone en rojo su
    comprobación. Las mutaciones del módulo (aceptar cualquier revisión, no distinguir NVIDIA en WSL, no comprobar
    que la librería exista) las caza una siembra cada una.
  - Regresión capa A: 199/199. `validate` completo: **38/38 en verde, 0 rojos** (sobre el árbol de esta rama, antes
    del commit; se repite después del commit, antes del PR).
- **Lo que cuesta o queda abierto**:
  - **Solo AMD bajo WSL2.** En Linux nativo (`/dev/kfd` y `/dev/dri`) no está medido y el perfil no lo cubre.
    NVIDIA bajo WSL tampoco.
  - **PaddleOCR-VL sin medir en GPU.** La duda de la spec 010 (¿cuál de los dos candidatos gana?) sigue abierta: aquí
    solo se midió GLM-OCR.
  - **`OCR_GPU_REVISION` pasa a ser obligatoria**: un `.env.production` con `OCR_GPU_MODELO` y sin ella deja de pasar
    `configura:deploy` hasta que se le ponga el commit. Hoy ningún despliegue la usa (la GPU no estaba medida).
  - **La imagen NVIDIA sigue pineada por etiqueta** (`vllm/vllm-openai:v0.11.0`). Pasarla a digest, o subirla de
    versión, es otro CDC.
  - **El digest pide mantenimiento**, como el de la imagen de la app: nada vigila hoy las bases de los compose.
  - `amd-smi` no funciona en WSL con rocdxg 1.2.0 (torch avisa «Can't initialize amdsmi»). La VRAM se lee bien y no
    afecta al cálculo.
  - **Coste**: ninguno en contexto. La imagen ocupa unos 30 GB en disco (11,6 GB comprimida) y los pesos de GLM-OCR,
    2,5 GB.
- **Lo que esta entrada NO aprueba**: elegir GLM-OCR como modelo de la cola en un despliegue; encender la cola de
  visión (`OCR_RESPALDO=compatible`) para documentos reales; subir o cambiar la imagen NVIDIA; ROCm en Linux nativo.
- **Gate aplicado**:
  - diff revisado ☑;
  - regresión ☑: capa A 199/199 y `validate` 38/38;
  - capa B: no se corre, «capa A basta» si el laboratorio lo decide al firmar (no cambia skills, prompts ni modelo
    de agente);
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-20

### 2026-11-20 — A2A: `@a2a-js/sdk` 1.1.0 → 1.3.0, exacta, en la raíz y en tres herramientas, con tipos de retorno explícitos en dos — radio: cómo hablan A2A la app (`src/features/a2a`, `ventas-whatsapp`) y `tools/trio`, `tools/ventas-whatsapp` y `tools/crecimiento-demostrado`; el protocolo no cambia (1.0); sin modelo, prompt, skill, ruteo ni `gates.json`

- **Cambio**: el pin exacto `1.1.0` → `1.3.0` en los cuatro sitios que lista el motor, en el mismo cambio, y el
  lockfile regenerado con `npm install` en la raíz:
  1. `package.json` (`dependencies`);
  2. `tools/trio/package.json` (`peerDependencies`, opcional);
  3. `tools/ventas-whatsapp/package.json` (`peerDependencies`, opcional);
  4. `tools/crecimiento-demostrado/package.json` (`peerDependencies`, opcional). Quien instale una de estas tres
     herramientas recibe desde entonces la 1.3.0 como versión exigida;
  5. `package-lock.json`: solo la entrada `node_modules/@a2a-js/sdk` y la raíz. No entra ni sale ningún otro paquete;
  6. **tipos explícitos en dos herramientas** (añadido tras el primer rojo, ver «Demostrado»):
     - `tools/ventas-whatsapp/src/a2a/pasarela.ts`: la interfaz `PasarelaA2A` como retorno de `creaPasarelaA2A`, y
       `Promise<AgentCard>` como retorno de `firmaTarjeta`;
     - `tools/crecimiento-demostrado/src/a2a/pasarela.ts`: la interfaz `Pasarela` como retorno de `creaPasarela`,
       exportada también desde `src/a2a/index.ts`.

     No cambia la conducta: solo nombra el tipo que antes se infería.
- **Procedencia** (motor, 2026-11-20): `PROCEDENCIA_OK 1.3.0` · `a2aproject/a2a-js@refs/tags/v1.3.0`, flujo
  `.github/workflows/npm-publish.yml` · huella `sha512-OpK4nygU…l75yyg==`, la misma del paquete descargado.
- **Por qué**: van tres versiones por detrás (1.2.0, 1.2.1 y 1.3.0). Entre las correcciones hay tres que tocan
  seguridad o aislamiento: el cliente ya solo guarda en caché la Agent Card extendida **después** de verificar su
  firma (1.2.0); el `ExecutionEventBusManager` queda separado por tenant y dueño, como ya lo estaba el `TaskStore`
  (1.2.0); y el cliente valida la versión JSON-RPC de cada respuesta (1.2.1).
- **Alertas del motor**: ninguna. Todo lo que el repo importa sigue exportado desde la misma entrada, y el protocolo
  sigue en 1.0. La especificación va por la v1.0.1 (2026-05-28): al día.
- **Lo que el motor no vio, y la primera versión de esta propuesta tampoco**: que un símbolo siga exportado no
  significa que TypeScript sepa nombrarlo al escribir el `.d.ts`. Desde la 1.2.0, la entrada principal reexporta
  `AgentCard` y los tipos del protocolo a través de un trozo intermedio (`extensions-*.d.ts`) en vez de hacerlo
  desde el trozo que los declara. Con ese salto de más, toda función exportada cuyo tipo de retorno **se infiere** y
  contiene una `AgentCard` da `TS2742` al compilar una herramienta con `declaration`. Pasa igual en la 1.2.0, la
  1.2.1 y la 1.3.0, así que ninguna versión posterior a la 1.1.0 lo evita, y el arreglo tiene que ir en nuestro
  código. Anotar una variable local no basta (se probó con el `Map` de `creaPasarelaA2A`): hace falta el tipo de
  retorno explícito en la función exportada.
- **Revisado a mano, frente a nuestro código** (tipos leídos del paquete, sin ejecutar nada de él):
  - **`TaskStore`, `AgentExecutor`, `ExecutionEventBus`, `RequestContext` y `JsonRpcTransportHandler`: firmas
    idénticas.** Los cuatro almacenes propios (`src/features/a2a/almacen-de-tareas.ts` y los de `trio`,
    `ventas-whatsapp` y `crecimiento-demostrado`) siguen cumpliendo la interfaz. `DefaultRequestHandler` solo suma
    miembros privados, y la validación de tipos de entrada (1.2.1) es **opcional**: no la activamos.
  - **«Errores JSON-RPC como HTTP 200» (1.2.1)**: nuestras pasarelas ya responden así (`status = 200` por defecto).
    La excepción es el `401` de `trio` sin token, que es nuestra capa de autenticación y no cambia. Lo comprueba
    `prueba:tools -- trio`.
  - **«Estados terminales protegidos y `cancelTask` atómico» (1.2.0)**: `ventas-whatsapp` publica `CANCELED` en su
    `cancelTask`. Si la tarea ya terminó, ahora lo frena el SDK. Lo comprueba `prueba:tools -- ventas-whatsapp`.
  - **«Los metadatos de los eventos pasan a la tarea» (1.2.1)**: nuestros eventos llevan `metadata: undefined`, así que
    no entra nada nuevo en la tarea. La opacidad del puente la sigue comprobando `prueba:a2a`.
  - **Lo nuevo de la 1.3.0**: almacenes de tareas en base de datos (`pg`, `kysely`, `mysql2` y `better-sqlite3`,
    todos opcionales). El `pg` 8.16.3 de la raíz cumple su rango (`^8.0.0`), así que no hay conflicto. No los usamos.
- **Lo que cambia en la cadena de suministro**: el paquete **trae un ejecutable nuevo**, `a2a-db`
  (`dist/cli/a2a_db.js`), que npm enlaza en `node_modules/.bin`. No corre al instalar (el paquete no tiene
  `preinstall`, `install` ni `postinstall`) y nada nuestro lo llama. `npm audit signatures` (paso 5.3) cubre
  lo que quede instalado.
- **El diff** (calculado fuera del repo):

  ```diff
  # package.json · tools/trio/package.json · tools/ventas-whatsapp/package.json · tools/crecimiento-demostrado/package.json
  -    "@a2a-js/sdk": "1.1.0",
  +    "@a2a-js/sdk": "1.3.0",

  # package-lock.json
  -        "@a2a-js/sdk": "1.1.0",
  +        "@a2a-js/sdk": "1.3.0",
  …
       "node_modules/@a2a-js/sdk": {
  -      "version": "1.1.0",
  -      "resolved": "https://registry.npmjs.org/@a2a-js/sdk/-/sdk-1.1.0.tgz",
  -      "integrity": "sha512-/Mhzw9C6VW7pFbY2Rq0pnrjT0Fy9PV0c46A7Gx1ppRlYq2u/6OV/bNRIoVBKChb8UZ8bE0WzzCc0pIr2CdmG+w==",
  +      "version": "1.3.0",
  +      "resolved": "https://registry.npmjs.org/@a2a-js/sdk/-/sdk-1.3.0.tgz",
  +      "integrity": "sha512-OpK4nygUnLKlpTFZlM2IrYu7f3c/B7c4u4Z14+vgMq24lEINTVCxH/BqZx+GL92rNf7CoBL5oTP5UhNsl75yyg==",
         "license": "Apache-2.0",
         "dependencies": { "jose": "^6.2.3" },
  +      "bin": { "a2a-db": "dist/cli/a2a_db.js" },
         "engines": { "node": ">=20" },
         "peerDependencies": {
           "@bufbuild/protobuf": "^2.10.2",
           "@grpc/grpc-js": "^1.11.0",
  -        "express": "^4.21.2 || ^5.1.0"
  +        "better-sqlite3": "^12.0.0 || ^13.0.0",
  +        "express": "^4.21.2 || ^5.1.0",
  +        "kysely": "^0.28.17 || ^0.29.0",
  +        "mysql2": "^3.0.0",
  +        "pg": "^8.0.0"
         },
         "peerDependenciesMeta": { … + better-sqlite3, kysely, mysql2, pg: { "optional": true } }
  ```

- **Demostrado** (2026-11-20, rama `dependencias/a2a-1.3.0` desde `origin/main` `8a3051a`, en worktree), paso 5 de
  `/actualizar-a2a`:
  - el lockfile que deja `npm install` es el mismo diff de arriba, calculado antes en una copia;
  - `npm audit signatures`: 521 paquetes con firma del registro verificada y 126 con atestación;
  - `npm run actualiza:a2a`: `AL_DIA`, SDK 1.3.0 y protocolo 1.0;
  - **primera corrida, solo con los pines: ROJO.** `prueba:a2a` 15/15, `prueba:analista` 7/7 y
    `prueba:actualiza-a2a` 20/20 pasaron, pero el typecheck falló: `crecimiento-demostrado` (1 error) y
    `ventas-whatsapp` (3 errores) no compilan, todos `TS2742`. Las 21 pruebas rojas de `ventas-whatsapp` eran
    consecuencia de lo mismo: sin compilar no hay `dist/`. **Diagnóstico**: el mismo código, compilado contra la 1.1.0
    instalada en `main`, da 0 errores en las dos herramientas. El rojo es de la subida;
  - **segunda corrida, con los tipos explícitos del punto 6: VERDE.** Typecheck (con el build de las 28 herramientas)
    en verde; `prueba:tools -- trio ventas-whatsapp crecimiento-demostrado`: 291 pruebas en verde (142 de `trio` y 96
    de `ventas-whatsapp`); `prueba:a2a` 15/15; `prueba:analista` 7/7;
  - **`validate` completo** sobre el commit `f512b1a` (`taskset -c 0-3`): **38/38 gates activos en verde** y 12
    inactivos declarados, con la capa A **199/199** y la gobernanza 172/172. Después se trajo `main` (`cf43531`, con
    la entrada de #333 en la bitácora), sin cambios de dependencias.

  Como el protocolo no cambia, `add-a2a` no se toca.
- **Pendiente para después, fuera de esta entrada**: el motor de `/actualizar-a2a` compara símbolos exportados y no
  ve una rotura de tipos como esta. Enseñarle a compilar las herramientas consumidoras contra la versión candidata
  (solo `tsc` sobre los `.d.ts` del paquete, sin ejecutar nada de él) cambia el motor de la skill y es su propio CDC.
- **Lo que esta entrada NO aprueba**: usar los almacenes en base de datos de la 1.3.0; activar la validación de tipos
  de entrada; quitar el `401` de `trio`; cualquier versión distinta de la 1.3.0.
- **Salida del perímetro (C4)**: ninguna nueva. El SDK no llama a nada externo por su cuenta.
- **Gate aplicado**:
  - diff revisado ☑ (en el chat: el diff completo, 9 archivos, en dos vueltas: los pines y, tras el rojo, las anotaciones);
  - regresión ☑: capa A 199/199 y `validate` 38/38 (12 inactivos declarados) sobre `f512b1a`; se repite sobre el commit que lleva esta entrada firmada, antes del PR;
  - capa B: no se corre, «capa A basta» (decisión del laboratorio: no cambia skills, prompts ni modelo);
  - aprobación humana ☑ («sí» en el chat a cada diff, con el diff delante).
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-20

### 2026-11-20 — Estudio documental por A2A: ocho prompts nuevos, cuatro clases de routing, un modelo de imagen, una superficie A2A local, reglas de estilo del grafo y una persona al final del guion — radio: prompts de estaciones (`tools/documental/prompts/*.md`: investigación, hechos, esqueleto del guion, capítulo del guion, crítica, escaleta, revisión de imagen, Supervisor), el catálogo de routing (`.claude/routing-modelos.json`: `investigacion-de-hechos`, `escaleta-de-documental` y `revision-de-imagen` en `capaz`; `supervision-de-documental` en `razonamiento`), un modelo de imagen fijado fuera del catálogo (`tools/documental/externos.json`: `google/gemini-3.1-flash-image`), una superficie A2A nueva solo en localhost (`/api/documental/a2a`, su Agent Card y `/api/documental/aprobacion`), un método opcional en `tools/plano-video` (`transcribeConTiempos`), el dominio de estilo `mx-guion-documental` (propuesto) y la intervención de una persona en el guion por A2A, rama `documental/estudio-a2a`; sin skill, sin `gates.json`, sin cambiar modelos existentes

- **Qué cambia**:
  - Ocho prompts nuevos que deciden hechos, guion, imágenes y veredicto. Las respuestas largas se parten (una llamada por fuente, por capítulo) para que ninguna se corte. Las salidas no se confían: el código verifica
    fragmentos literales, cifras por valor, escaleta y paquete; el crítico y el Supervisor son otro modelo.
  - Cuatro clases de routing nuevas; `guion-de-video` (capaz) y `critica-de-guion` (razonamiento) se reusan. Lo que
    decide sobre riesgo (crítica, Supervisor) va en `razonamiento`, no se abarata.
  - Un flujo de datos nuevo hacia Google (vía OpenRouter): solo indicaciones visuales en inglés, sin nombres ni marcas.
  - `tools/plano-video`: `MotorDeVoz.transcribeConTiempos?` devuelve los tiempos por token que el transcriptor ya
    calculaba (cambio menor, opcional; sus 49 pruebas siguen en verde).
  - **Añadido el 2026-11-20, sin tocar los archivos de prompt**: lo que el guionista lee cambia por código. Recibe los
    hechos en tensión del expediente, lo que el crítico ya le señaló en rondas anteriores, sus hechos de reserva fechados
    y cuántos usar como mínimo; y su mensaje va con los hechos y el esqueleto primero, marcados para la caché del
    proveedor (`cache_control`), y lo propio del capítulo al final. El crítico no cambia de vara (no ve las tensiones) y
    gana tope de salida (`MAX_TOKENS_CRITICA` 12000) sin recortarle el razonamiento. Medido y emulado en
    `scripts/documental/emula-guion.ts` (E1–E8) y en el «Estado al 2026-11-20» del goal.
  - **Añadido el 2026-11-20 (reglas del grafo)**: un dominio nuevo, `mx-guion-documental`, PROPUESTO y sin firmar en
    `docs/goals/documental-a2a-propuestas/dominio-guion-documental.json` (4 categorías: superlativo, dramatización,
    generalización, causa o intención). El motor de `tools/grafo-conocimiento` juzga lo que cada frase agrega a sus
    hechos y bloquea antes del crítico; los lapsos de tiempo se comprueban en código. El estudio lo usa solo con
    `DOCUMENTAL_ESTILO=propuesta` hasta que el laboratorio lo firme y se siembre en `tools/conocimiento` (dominio +
    versión + CAMBIOS + `npm run registra`). CLI: `scripts/documental/revisa-guion.ts`. Medido (E8): atrapa el 29 % de
    129 bloqueantes reales y marca el 11 % de 391 frases reales.
  - **Añadido el 2026-11-20 (una persona al final) — cambia el control con el que se aprueba el guion**: cuando una
    pasada del crítico deja ≤ 3 bloqueantes y el código está limpio, el encargo queda en `input-required` con el artefacto
    `pendientes`; una credencial de PERSONA (nunca un agente) responde en la misma tarea con sus ediciones, solo sobre lo
    pendiente; lo editado vuelve a pasar por hechos, cifras, lapsos y estilo, y el crítico juzga SOLO lo editado (lo ya
    aceptado no se vuelve a juzgar). Como mucho 2 vueltas; si no queda resuelto, no se aprueba. Apagado hasta la firma
    (`DOCUMENTAL_PERSONA=1`). CLI de la persona: `scripts/documental/edita-guion.ts`. Probado en `prueba:a2a` (un agente
    no edita; fuera de lo pendiente no se edita). Emulado: con el revisor del grafo, el guion aprueba el 95 % (supuesto:
    la persona resuelve lo que se le pide).
- **Por qué**: el laboratorio pidió un generador de documentales por A2A con la calidad del género de la referencia
  (goal `docs/goals/documental-a2a.md`), local primero y en español de 8 a 12 minutos.
- **Evidencia**: suite de `tools/documental` 63/63 con la contraprueba de cada pieza; `prueba:a2a` 17/17 (incluye que un
  agente no edita el guion y que fuera de lo pendiente no se edita); la emulación `scripts/documental/emula-guion.ts` sobre
  las corridas grabadas (E1–E8; E7 avisa que relanzar no es gratis); `npm run validate` en el worktree. **Todavía no hay un
  documental aprobado**: seis corridas reales (2026-11-18 y 2026-11-20) fallaron en el guion, la última por un crítico que
  encuentra bloqueantes nuevos en cada pasada; eso es lo que atacan el revisor del grafo y la persona al final, que se
  encienden con esta firma.
- **Lo que cuesta o queda abierto**:
  - Tope de 5 USD por encargo (fail-closed). Gastado en las corridas de prueba del 2026-11-20: 4,84 USD, sin documental
    aprobado. Emulado con todo encendido: el guion aprueba el 95 % con 1,29 USD de media (p90 1,92), más ~0,6 USD del resto
    de la producción (estimado, no medido): supuestos declarados, y que la persona resuelva lo que se le pide.
  - El dominio de estilo se siembra en `tools/conocimiento` en un paso aparte, con su versión, su `CAMBIOS` y su firma de
    conocimiento; hasta entonces el estudio lo lee de la propuesta.
  - El catálogo de routing no tiene un nivel de imagen: el modelo de imagen vive en `externos.json` con su precio
    declarado; propuesta: un nivel `imagen` en el catálogo, en su propio CDC.
  - La capa B (casos-trampa) no la corre este agente.
- **Lo que esta entrada NO aprueba**: exponer la superficie fuera de localhost; encender la voz premium o el avatar;
  publicar en YouTube; mover `god-animation` del estante a las skills.
- **Gate aplicado**:
  - diff revisado ☑;
  - regresión ☑ (capa A: `npm run regresion`; capa B: decisión del laboratorio);
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-20

### 2026-11-21 — Estudio documental: el guionista corrige solo lo señalado (un prompt nuevo) y el estilo del guion se siembra como dominio propio del conocimiento — radio: un prompt nuevo de estación (`tools/documental/prompts/guion-correccion.md`), lo que el guionista recibe al corregir (`tools/documental/src/node/estaciones.ts`), un dominio propio nuevo en la política de citas (`tools/conocimiento/politica-cita.mjs`: `mx-guion-documental`) con el conocimiento 0.4.0, y el revisor de estilo encendido por defecto en el estudio (`scripts/documental/trabajador.ts`), rama `documental/correccion-por-frase`; sin skill, sin `gates.json`, sin cambiar modelos ni routing

- **Qué cambia**:
  - Prompt nuevo `guion-correccion.md`. Al corregir un capítulo cuyos hallazgos caen todos en frases concretas, el
    guionista recibe el capítulo como solo lectura y devuelve solo los cambios de las señaladas: una o dos frases por
    señalada, vacío la quita, y como mucho una vecina por señalada. El código (`corrigeSoloLoSenalado`) descarta todo
    otro cambio. Sabe cuántas palabras tiene cada señalada y se le pide un largo parecido. Sus reglas duras y su estilo
    son los de `guion-capitulo.md` byte a byte, y una prueba lo exige. Un hallazgo del capítulo, del guion o
    estructural sigue rehaciendo como hasta hoy. El crítico no cambia: lee el guion entero en cada ronda.
  - Dominio propio `mx-guion-documental` declarado en `DOMINIOS_PROPIOS`: cita `interna`, corta desde el 2026-11-20, y
    su única fuente admitida es la «Medición documentada del estudio documental» anotada en `CAMBIOS.md`. Entra con el
    conocimiento 0.4.0 (dimensión `estilo-guion`, cuatro categorías y las reglas `GUION-SUPERLATIVO`,
    `GUION-DRAMATIZACION`, `GUION-GENERALIZACION` y `GUION-CAUSA_O_INTENCION`), registrado sin firmas en su sitio porque
    no edita nada existente. Su firma de conocimiento va aparte, en `CAMBIOS.md`.
  - El estudio lee el estilo del paquete con la versión FIJADA (`VERSION_DEL_ESTILO` = 0.4.0) y lo enciende por
    defecto; `DOCUMENTAL_ESTILO=0` lo apaga. La propuesta `dominio-guion-documental.json` se retira.
- **Por qué**: el análisis del 2026-11-21 («Estado al 2026-11-21» del goal `docs/goals/documental-a2a.md`). Al rehacer
  el capítulo entero, el guionista cambiaba frases sin hallazgo: 51 de 80 en la corrida `33e576f3` y 7 de 13 en la
  `77404c5f`, repetidas de la caché sin gastar. Esos cambios trajeron 8 de 29 y 1 de 9 de los bloqueantes de las rondas
  2 en adelante, y cada uno cuesta otra ronda del crítico. Lo que no se toca: que el crítico relea todo (17 de 29
  bloqueantes tardíos eran errores reales en frases ya aprobadas) y su razonamiento (C8).
- **Evidencia**: suite de `tools/documental` 67/67, con cuatro sabotajes que tumban al menos una prueba cada uno; suite
  de `tools/conocimiento` 40/40, con la política del dominio nuevo y su contraprueba (quitar la declaración tumba 7);
  `prueba:a2a` 18/18, con el pin y el juicio del revisor, y su contraprueba (otra versión fijada da rojo). El dominio
  sembrado da el mismo veredicto que la propuesta en 618 de 618 evaluaciones (309 frases reales, dos apoyos). Paridad
  con el motor de Hermes re-medida para la 0.4.0, igual que la 0.3.0: 574 idénticos, 196 iguales salvo el orden y 12
  distintos ya declarados, de 782. `npm run validate` completo en el worktree tras el commit.
- **Lo que cuesta o queda abierto**:
  - Proyectado, no medido (`scripts/documental/emula-guion.ts`, 20 000 corridas). Con estilo y persona, hoy: aprueba
    el 93 %, 1,19 USD de media y 1,78 de p90. Con la corrección por frase: el 96 %, 1,07 y 1,51 si el piso baja el 24 %
    (las dos corridas juntas), o el 95 %, 1,13 y 1,68 si baja el 11 % (la de menos efecto). Que el piso baje así es
    supuesto; la próxima corrida lo mide en su bitácora, donde cada corrección dice cuántas frases cambió.
  - E3, E5 y E7 de la emulación fallan igual en `main` que en esta rama, por los datos de la corrida `77404c5f`. E5 avisa
    de que un esqueleto podría dar un guion de cero largo (1689 de 1587): queda abierta la calibración del largo.
  - La corrida `77404c5f` espera a la persona con el código de `main`: su worktree se dejó como corrió. Reanudarla con
    este código no repetiría lo pagado de la caché.
  - La capa B (casos-trampa) no la corre este agente.
- **Lo que esta entrada NO aprueba**: cambiar la regla con la que el crítico aprueba; que el crítico revise solo lo que
  cambió; reanudar la corrida `77404c5f` con este código; publicar el paquete de conocimiento.
- **Gate aplicado**:
  - diff revisado ☑;
  - regresión ☑ (capa A: `npm run regresion`; capa B: decisión del laboratorio);
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-21

### 2026-11-22 — `limpia:tmp`: un gate nuevo, `prueba:limpia-tmp`, en el perfil `validate` — radio: el padrón de gates (`.claude/gates.json`, una entrada nueva) y su proyección al CI (`.github/workflows/gates.yml`: de 38 a 39 gates y el tope del job de 263 a 265 min), rama `scripts/limpia-tmp`; sin modelo, prompt, skill ni routing

- **Qué cambia**:
  - Gate nuevo `prueba:limpia-tmp`, solo en el perfil `validate` (no en `predeploy`): `node --test
    scripts/prueba-limpia-tmp.mjs`, 3 pruebas, medio segundo, tope de 120 s. Guarda que `npm run limpia:tmp -- --borra`
    borre solo las carpetas sueltas de `mkdtemp` y deje lo que un proceso vivo nombra (cwd o entorno), lo tocado hace
    poco, lo que no tiene esa forma, lo protegido y el destino de un symlink. Trabaja sobre una base de juguete propia:
    nunca toca el `/tmp` real.
  - El CI se regenera con `npm run proyecta:gates -- --ci github`: 39 gates y 265 min de tope. Nada más cambia en el
    workflow.
  - Llega con el script que vigila (`scripts/limpia-tmp.mjs` y `scripts/lib/limpia-tmp.mjs`), que por sí solo no es
    CDC: es una herramienta de la máquina de desarrollo, se lanza a mano y por defecto es un simulacro.
- **Por qué**: en esta máquina `/tmp` es tmpfs y vive en la RAM. El 2026-11-21 los restos de pruebas lo llenaron al
  96 %, la memoria disponible bajó a 0 y se cayó un validate. El 2026-11-22 ya había 21 946 carpetas sueltas (3,2 GB):
  `landing-` (15 227), `trio-`, `doc-guion-`, `plano-*`, `t25-*`, `calendario-cli-*` y `banco-*`. Sin gate, la prueba
  del script queda huérfana y `verifica:gates` la rechaza («ningún archivo de pruebas queda huérfano»). Un script que
  borra en `/tmp` es justo lo que no puede quedarse sin testigo.
- **Evidencia**: la prueba pasa 3/3. Contraprueba: sin la protección de los procesos vivos caen 2 de 3. Corrido de
  verdad el 2026-11-22, primero el simulacro y luego `--borra`: 21 946 carpetas y 3 204 MB; `/tmp` bajó del 48 % al 8 % y
  la RAM disponible subió 2,2 GB, con un validate corriendo al lado que terminó en verde. `verifica:gates` 12/12 con la
  entrada nueva; capa A 199/199. `npm run validate` completo en el worktree tras el commit, antes del PR.
- **Lo que cuesta o queda abierto**:
  - Medio segundo por validate y 2 min más de tope en el CI.
  - El script barre, pero no arregla la causa: las pruebas siguen sin borrar lo suyo. Arreglar cada `after` que deja
    restos va en otros PR, y el de `banco-*` es de la rama `prod_video_a2a`.
  - No corre solo: se lanza con `npm run limpia:tmp`. Engancharlo al validate, a un cron o a un hook sería otro CDC.
  - Los procesos de otros usuarios no se ven en `/proc`. Una carpeta tuya que solo usa un proceso ajeno no queda
    protegida por esa regla; sí por la de los 120 min.
  - La capa B (casos-trampa) no la corre este agente.
- **Lo que esta entrada NO aprueba**: borrar en `/tmp` sin que nadie lo lance (validate, cron o hook); meter el gate en
  `predeploy`; cambiar las pruebas que dejan restos.
- **Gate aplicado**:
  - diff revisado ☑;
  - regresión ☑ (capa A: `npm run regresion`; capa B: decisión del laboratorio);
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-22

### 2026-11-21 — el Oráculo 1.6.0 anuncia sus herramientas desde el contrato único de la plataforma — radio: la superficie MCP del Oráculo (el `tools/list` que ve el agente de cualquier cliente que lo tenga conectado) y la ayuda de su CLI, rama `plataforma/t25`; sin modelo, prompt de sistema, skill, ruteo ni `gates.json`

- **Cambio**:
  1. `tools/oraculo-empresarial/src/mcp.ts`: las ocho herramientas dejan de escribirse a mano y se leen de
     `src/contrato.generado.json`, que genera `tools/plataforma` desde un esquema zod (`src/contratos/oraculo.ts`).
     Mismos nombres, mismo orden, las mismas ocho.
  2. Lo que el agente del cliente ve distinto: un `title` por herramienta; `annotations` explícitas (`readOnlyHint` en
     preguntar, radiografía, SQL y reglas; `destructiveHint` en `oraculo_confirmar_freno` y
     `oraculo_sincronizar_cloudflare`; `openWorldHint: true` solo en `oraculo_sincronizar_cloudflare`, que habla con un
     servicio externo, y `false` en las demás); entradas estrictas
     (`additionalProperties: false` y `minLength: 1` en los textos obligatorios); y la descripción de
     `oraculo_sincronizar_cloudflare` suma «Saca datos del perímetro: sin decisión C4 ni AISIA, solo datos sintéticos».
  3. La ayuda del CLI suma el bloque `contrato` (producto, versión, huella con prefijo `sha256:` y el subcomando de cada
     herramienta) y anuncia `proponer` y `confirmar`, que ya existían sin anunciarse.
  4. `package.json` 1.5.0 → 1.6.0, con su entrada en `CAMBIOS.md`.
- **Por qué**: goal `docs/goals/plataforma-t25.md`. Un esquema por producto genera el MCP, el CLI y la Agent Card, y una
  superficie escrita a mano que se aparte la caza la prueba de contrato (`tools/plataforma/pruebas/contrato.ts`), que
  lee el `tools/list` del servidor corriendo y no el archivo.
- **Evidencia** (medida el 2026-11-21):
  - diff de los dos `tools/list` leídos de los servidores corriendo, `origin/main` contra la rama: 8 → 8 herramientas,
    los mismos nombres, ninguna descripción de campo distinta; los cambios son los del punto 2 y nada más;
  - **lo que el diff destapó antes de pedir la firma**, ya corregido en la fuente: la descripción del campo `pregunta`
    había perdido un ejemplo al pasar al esquema (cambio no buscado), y el generador marcaba `openWorldHint: false` en
    todas, también en la que sale a Cloudflare. El contrato gana la marca `mundoAbierto` para declararlo;
  - prueba de contrato 7/7, con su contraprueba (una descripción editada a mano da rojo); suite del Oráculo 27/27 más
    1 omitida, igual que antes;
  - capa A `npm run regresion` 199/199; `npm run validate` sobre el commit que lleva estas correcciones (en la
    conversación de la firma).
- **Lo que cuesta o queda abierto**:
  - +385 tokens en cada sesión que tenga el MCP del Oráculo conectado (de 1078 a 1463; estimado con chars/3,644, la
    calibración de `.claude/presupuesto-contexto.json`, porque el contador BPE no está instalado en el worktree).
    Desglose: anotaciones +180, entradas estrictas +103, títulos +80, descripción +20. Las anotaciones no se acortan
    omitiendo las que valen `false`: en MCP, `destructiveHint` y `openWorldHint` valen `true` cuando faltan.
  - Un cliente que mandaba campos de más ahora recibe el esquema exacto: por eso es una versión menor y no un parche.
  - Los releases del laboratorio ya publicados (hasta 1.8.0) llevan la versión anterior del contrato generado y no se
    rehacen (son inmutables); el próximo release lleva esta.
  - La capa B (casos-trampa) no la corre este agente.
- **Lo que esta entrada NO aprueba**: los otros seis borradores de `docs/goals/plataforma-t25-propuestas/` (el gate
  `verifica:contratos`, Cloudflare en el golden path, la llave real de releases, publicar el MCP remoto y el A2A, el
  runtime y los modelos dentro del release); registrar un MCP en ningún `.mcp.json`; la entrada del decision tree.
- **Gate aplicado**:
  - diff revisado ☑;
  - regresión ☑ (capa A: `npm run regresion` 199/199; capa B: decisión del laboratorio);
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-22

### 2026-11-22 — el contrato generado del Oráculo entra al registro `generados` del padrón con el banner estándar, en lugar de un gate nuevo — radio: padrón de gates (`.claude/gates.json`: un artefacto nuevo en `generados`; ningún gate nuevo, quitado ni apagado) y el archivo que genera `tools/plataforma` (la clave de su banner), rama `plataforma/t25`; sin modelo, prompt, skill, ruteo ni cambio en la superficie del Oráculo

- **Cambio**:
  1. `.claude/gates.json`, `generados.artefactos`: `contrato-oraculo`, con ruta
     `tools/oraculo-empresarial/src/contrato.generado.json` y fuentes `tools/plataforma/src/contratos/oraculo.ts`,
     `src/contrato/generadores.ts` y `src/contrato/tipos.ts`. Se genera con
     `node tools/plataforma/dist/cli.js genera-contratos --aplicar`, y se comprueba con el mismo comando en seco, que
     sale con 1 si el archivo difiere de su fuente.
  2. `tools/plataforma/src/contrato/generadores.ts`: el banner pasa de `_generado` a `_ALTO`, con la marca «ALTO:
     ARTEFACTO AUTOGENERADO» que busca el registro. Al regenerar el contrato solo cambia esa línea: el `tools/list` y la
     huella (`sha256:f5914226f5aa…`) no se mueven.
  3. `tools/plataforma` pasa de 0.4.2 a 0.4.3 (`package.json`, `VERSION_PLATAFORMA`, README y `CAMBIOS.md`). El Oráculo
     sigue en 1.6.0, porque su superficie no cambia.
- **Por qué**: el borrador 3 de `plataforma-t25-propuestas/cdc-propuestas.md` pedía un gate nuevo, `verifica:contratos`.
  Al prepararlo vi que el padrón ya tiene ese mecanismo (D-SS-9, `verifica:generados`) y que el contrato estaba fuera
  de él. Solo lo comparaba la prueba de contrato de la plataforma, y como su banner iba en `_generado`, el registro no
  lo veía ni como artefacto ni como huérfano. Lo medí antes del cambio: `verifica:generados` no mencionaba el archivo
  ni una vez, y su comprobación «ningún archivo con banner queda fuera del registro» salía en verde. Un gate aparte
  repetiría lo que el registro ya hace.
- **Evidencia** (medida el 2026-11-22):
  - `verifica:generados` pasa de 69 a 73 comprobaciones y de 16 a 17 artefactos, en verde. Las cuatro del artefacto
    nuevo miran sus rutas, sus fuentes, su banner y que coincida con su fuente.
  - Contrapruebas, cada una deshecha después y comprobada por sha256:
    - una descripción editada a mano en el archivo generado da rojo en «coincide con su fuente»;
    - el banner devuelto a `_generado` da rojo en «lleva el banner»;
    - el archivo con el banner estándar pero sin registrar da rojo en «ningún archivo con banner queda fuera del
      registro»;
    - sin `tools/plataforma/dist`, el comando no arranca y da rojo en «el generador falla».
  - Lo demás, en verde:
    - `verifica:gates` (la proyección del CI no cambia) y `verify:gobernanza` 175/175;
    - el typecheck y el lint de la raíz;
    - las suites de la plataforma (36/36) y del Oráculo (27/27, más 1 omitida);
    - la capa A, `npm run regresion`, 199/199;
    - `npm run validate` sobre el commit, que se pega en la conversación de la firma.
- **Lo que cuesta o queda abierto**:
  - Unos 130 ms más en cada `validate` (la comprobación, medida tres veces). No gasta tokens, porque nada de esto se
    carga en una sesión.
  - La comprobación necesita `tools/plataforma/dist`, que construye `pretypecheck`. Si se corre `verifica:generados`
    sola sin construir antes, da rojo y lo dice.
  - Quedan dos guardas sobre el mismo archivo, a propósito: la del padrón, que es la que se ve en el registro, y la
    prueba de contrato de la plataforma, que además compara el `tools/list` del servidor corriendo.
  - Los releases del laboratorio ya publicados llevan el banner viejo y no se rehacen, porque son inmutables.
- **Lo que esta entrada NO aprueba**:
  - los otros cinco borradores (2, 4, 5, 6 y 7);
  - un gate `verifica:contratos`;
  - registrar un MCP en ningún `.mcp.json`.
- **Gate aplicado**:
  - diff revisado ☑;
  - regresión ☑ (capa A: `npm run regresion` 199/199; capa B: decisión del laboratorio. Este cambio no toca skills,
    prompts ni nada que se cargue en una sesión);
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-22

### 2026-11-26 — la evidencia de goals sale del árbol al release del mismo repo, y `verifica:evidencia` y `revisa:binarios` entran al padrón — radio: sistema

- **Cambio**: alta de los gates `verifica:evidencia` y `revisa:binarios` en `.claude/gates.json` (perfil
  `validate`), `evidencia.manifest.json` con los 358 binarios de evidencia fuera del índice (64,6 MiB, release
  `evidencia-2026-11` de este repo) y el workflow regenerado. Rama `optimiza/binarios`, en `main` desde el 2026-11-26
  (#363 → #361), **antes de esta firma**. La propuesta y su medición se quedan en
  `docs/goals/optimiza-repo-cdc-binarios.md` como evidencia: la citan las notas de los dos gates.
- **Motivo**: el 89,5 % del crecimiento binario del pack en los últimos 300 PR es evidencia y un tercio son
  versiones intermedias; sin freno, cada recaptura queda en la historia para siempre.
- **Medido**:
  - árbol 111,4 → 47,3 MiB;
  - restauración 358/358 por sha256 desde el release real en un clon limpio, sin caer a la historia (la corrió el
    laboratorio; 16 siembras);
  - calibración: 19 → 10 de 300 PR en rojo con el manifiesto.
- **Lo que esta entrada NO aprueba**: que la evidencia sea pública. El repo es público hoy, y con él el release
  `evidencia-2026-11`; la memoria lo daba por privado desde el 2026-11-10. La visibilidad la decide el laboratorio
  aparte.
- **Gate aplicado**:
  - diff revisado ☑;
  - `npm run verifica:gates` ☑ y `npm run verify:gobernanza` 179/179 ☑, medidos de nuevo sobre `main` (`913cff8b`)
    el 2026-11-26;
  - regresión ☑ (capa A: `npm run regresion` 199/199; capa B: no aplica, no cambia la conducta del agente);
  - `taskset -c 0-3 npm run validate` tras el commit ☑, en las seis puntas de la pila con `main` al día;
  - restauración desde el release en un clon limpio ☑ (358/358);
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-26

### 2026-11-26 — la CI corre el padrón en cinco trabajos en paralelo, con el selector en sombra y el sello por gate — radio: sistema

- **Cambio**: el workflow proyectado pasa a `plan` → `resto` ∥ `tools` (4 shards LPT) → `veredicto`; `entradas` para
  `typecheck`, `lint` y `build` en `.claude/gates.json`; el runner gana `--excepto`, `--sellos` y `SELECCION`
  (poblaciones «en otro trabajo», «sellado» y «no seleccionado», ninguna cuenta como pasada); `MODO_CI = 'sombra'`.
  Rama `optimiza/ci`, en `main` desde el 2026-11-26 (#364 → #363 → #361), **antes de esta firma**. La propuesta y su
  medición se quedan en `docs/goals/optimiza-repo-cdc-ci.md` como evidencia: la cita el reporte del goal.
- **Motivo**: 32,6 min por PR en serie; el 68,5 % es `prueba:tools` corriendo 29 suites una detrás de otra.
- **Medido**:
  - simulado sobre 300 PR: 32,6 → 10,8 min de reloj por PR (−67 %) y +29 % de minutos de runner; el selector en
    sombra, solo y en serie, −20 %;
  - en GitHub, la primera corrida (`workflow_dispatch` sobre `optimiza/ci`, run 45743564089): 6:19 frente a 21:42
    de la serie (−71 %), y 23,0 frente a 21,7 min de runner (+6 %); en sombra, 41 de 41 «habría corrido» y 0
    falsos verdes;
  - en `pull_request`, en verde: #361 en 7:13, #371 en 8:11 y #372 en 6:20, con 23,7 a 27 min de runner.
- **Lo que esta entrada NO aprueba**:
  - pasar `MODO_CI` a `selectivo`;
  - partir `resto`, que ya es el camino crítico (5:43 de los 6:19).
- **Lo que queda abierto**: `main` no tiene regla de rama. Si se vuelve a crear, el check que hay que exigir es
  `veredicto`, no `validate`.
- **Gate aplicado**:
  - diff revisado ☑;
  - `npm run verifica:gates` ☑, con `--prueba` 9/9 y las 23 pruebas del runner y del selector, medidos de nuevo
    sobre `main` (`913cff8b`) el 2026-11-26;
  - siembras del selector y del sello ☑;
  - regresión ☑ (capa A: `npm run regresion` 199/199; capa B: no aplica, no cambia la conducta del agente);
  - `taskset -c 0-3 npm run validate` tras el commit ☑, en las seis puntas de la pila con `main` al día;
  - shards contra la serie en el mismo commit ☑;
  - primera corrida en GitHub ☑ (run 45743564089, y en `pull_request` con #361, #371 y #372);
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-26

### 2026-11-28 — el trabajo `resto` del CI se corta a los 45 min, no a los 239 de la suma de sus gates — radio: sistema

- **Cambio**: `TECHO_RESTO_MIN = 45` en `scripts/lib/ci.mjs`, y el `timeout-minutes` de `resto` en el workflow
  proyectado pasa de 239 a 45 (min(suma, techo)). `scripts/prueba-selector.mjs` gana dos pruebas que leen el workflow
  que corre GitHub: cada trabajo lleva tope y el de `resto` no pasa del techo, y el techo deja pasar el gate más largo
  al límite más lo normal. La siembra «el padrón cambia y el CI no se regenera» de `verifica:gates` pasa a mover el
  timeout de `prueba:tools`, porque los de los gates de `resto` ya no llegan al workflow y quedaba viva. Rama
  `ci/tope-resto` (`48b5c83a`), firmada antes del merge.
- **Motivo**: el repo es privado y cada minuto de runner se cobra (0,006 USD en Linux). Cada gate ya se corta en su
  `timeout_s` (el más largo, `build`, a los 30 min), así que los 239 solo los alcanzaba un cuelgue fuera de los gates
  (`apt-get`, `npm ci`, el propio runner) o muchos gates al límite a la vez.
- **Medido**:
  - `resto` tarda de 5:43 a 5:54 con el repo público (4 vCPU) y 9:00 en privado (2 vCPU, #374);
  - el peor caso de `resto` por corrida baja de 239 a 45 min de runner;
  - 45 cubre `build` al límite (30) más lo normal (9).
- **Lo que esta entrada NO aprueba**:
  - cambiar el tope de `tools` (30 min por trabajo) ni el `timeout_s` de ningún gate;
  - pasar `MODO_CI` a `selectivo`.
- **Riesgo**: una corrida legítima de más de 45 min (varios gates lentos a la vez) sale en rojo por tope; se repite con
  `gh run rerun`. Si un gate de `resto` sube su `timeout_s` por encima de 36 min, la prueba nueva se pone en rojo y
  obliga a revisar el techo.
- **Gate aplicado**:
  - diff revisado ☑;
  - `npm run verifica:gates` ☑: con `--prueba` 9/9 siembras (8/9 antes de arreglar la que el cambio dejaba viva) y
    25 pruebas del runner, el selector y el workflow;
  - contrapruebas ☑: el workflow de vuelta a 239, un trabajo sin tope y el techo a 38, las tres en rojo;
  - regresión ☑ (capa A: `npm run regresion` 199/199; capa B: no aplica, no cambia la conducta del agente);
  - `npm run verify:gobernanza` 179/179 ☑;
  - `taskset -c 0-3 npm run validate` tras el commit ☑ (`48b5c83a`): 41 pasaron, 12 inactivos declarados, 0 rojos;
  - la corrida del PR en GitHub la mira el laboratorio antes del merge (`gh pr checks`);
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-28

### 2026-11-28 — `verifica:cobertura`: trinquete de cobertura de `src/` en `validate`, firmado después del merge — radio: sistema

- **Cambio**: gate nuevo `verifica:cobertura` en el perfil `validate` (`scripts/verifica-cobertura.mjs`,
  `scripts/lib/cobertura.mjs` y `scripts/prueba-cobertura.mjs`, 10 pruebas) contra la línea base
  `.claude/cobertura.json`, con 1 pp de tolerancia; workflow regenerado (42 gates activos). Rama
  `ci/cobertura-linea-base`, que entró en `main` con #379 (`1c6623c3`) **sin esta entrada**: la firma llega después del
  merge y se mide sobre ese `main`. El borrador de la rama sigue en `docs/goals/cobertura-cdc-propuesta.md`.
- **Motivo**: nadie medía cuánto de la app cubren las pruebas.
- **Medido** sobre `1c6623c3`:
  - alguna suite de `src/features/*/pruebas` carga 65 de los 734 archivos de `src/` (8,86 %); en lo cargado se
    ejecuta el 90,36 % de las líneas (5.921 de 6.553), y 10 de 34 módulos tienen prueba. Son las cifras de la línea base;
  - el gate tarda 2,3 s en local; en el CI del #379 corrió en `resto`, con exit 0 y las mismas cifras.
- **Lo que esta entrada NO aprueba**:
  - exigir un mínimo de cobertura para integrar;
  - bajar la línea base o subir la tolerancia sin otro CDC (subirla es un diff de `.claude/cobertura.json`);
  - el motor de autocobertura del #381, que toca el mismo padrón y lleva su propio CDC.
- **Riesgo**: una feature nueva sin pruebas en `src/` baja la cifra de archivos (1 pp son unos 7) y pone el gate en
  rojo; se resuelve con una suite o bajando la línea base a la vista en el diff. Y el hueco que dejó este merge: ni
  `verify:gobernanza` ni el CI avisan cuando un gate entra al padrón sin su entrada en la bitácora.
- **Gate aplicado**:
  - diff revisado ☑;
  - `npm run verifica:gates` ☑: 25 pruebas del runner, el selector y el workflow, y con `--prueba` 9/9 siembras;
  - contrapruebas ☑, las cuatro en rojo: la línea base de archivos a 20 %, `auth` en `modulos_con_prueba`, una suite
    que falla y `historial` sin sus pruebas;
  - regresión ☑ (capa A: `npm run regresion` 199/199; capa B: no aplica, no cambia la conducta del agente);
  - `npm run verify:gobernanza` 179/179 ☑;
  - `taskset -c 0-3 npm run validate` sobre `1c6623c3` ☑: 42 pasaron (`verifica:cobertura` entre ellos),
    12 inactivos declarados, 0 rojos;
  - la corrida del PR en GitHub ☑ (#379: los siete trabajos en verde);
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-28

### 2026-11-28 — la siembra «cita a un archivo posterior al commit analizado» del analista de producto cita el informe de la propia corrida, no el de octubre — radio: la prueba del verificador del skill `analista-producto` (una de las 17 siembras de `scripts/analista-producto/siembras.mjs`), rama `analisis/segunda-corrida`; sin modelo, prompt, texto del skill, verificador, ruteo ni `gates.json`

- **Cambio**: la siembra citaba siempre `docs/analisis/2026-10-02/INFORME.md`. Ahora cita el `INFORME.md` de la corrida que
  se prueba, con su primera línea como literal, y no siembra si ese archivo no está en el árbol. La regla que vigila (el
  verificador lee cada cita en el commit analizado) no cambia.
- **Motivo**: la segunda corrida (`docs/analisis/2026-11-28`, commit analizado `dbbaf047`) ya tiene el informe de octubre
  en su pasado. Contra ella la siembra no cae y `npm run prueba:analista`, que está en `validate`, sale en rojo:
  «✗ cita a un archivo posterior al commit analizado (una corrida es una foto) → E-CITA (NO cayo)». La regla seguía viva:
  lo que caducó fue la siembra, fijada a la única corrida que había. El informe de la propia corrida siempre es
  posterior al commit que analiza, porque el skill lo commitea después (paso 10).
- **Medido**:
  - `verifica-evidencia.mjs --prueba` sobre la corrida del 2026-11-28: 17 de 17 (16 de 17 antes del cambio);
  - sobre la del 2026-10-02: 17 de 17, antes y después;
  - contraprueba: con la siembra nueva, en cada corrida cae un solo fallo, el esperado («`<corrida>/INFORME.md` no
    existe en el repo», E-CITA), y no otro;
  - `npm run prueba:analista`: 7 de 7.
- **Lo que esta entrada NO aprueba**:
  - cambiar el verificador, el esquema, el texto del skill ni su gate;
  - el contenido de la corrida del 2026-11-28, que es un informe y no un cambio de comportamiento.
- **Riesgo**: una corrida sin `INFORME.md` hace que esta siembra diga «no se pudo sembrar» y cuente como no cazada: la
  prueba sale roja y lo dice, no pasa en silencio.
- **Gate aplicado**:
  - diff revisado ☑;
  - regresión ☑ (capa A: `npm run regresion` 199/199; capa B: no aplica, no cambia la conducta del agente);
  - `npm run verify:gobernanza` 179/179 ☑;
  - `taskset -c 0-3 npm run validate` sobre el árbol con el cambio, sin commitear todavía ☑ (sello `0685b257d33e`):
    41 pasaron, 12 inactivos declarados, 0 rojos;
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-28

### 2026-11-28 — el departamento de cobertura del trío (PRP-021) entra con candado: el juez sí, el modelo no — radio: sistema

- **Cambio**: #381 entró en `main` (`333edb9f`) **sin esta entrada**: la firma llega después del merge, sobre ese `main`.
  - `tools/autocobertura` (nuevo): el departamento de cobertura del trío, con andamio, generador, corredor (`node --test`
    con comando fijo) y cinco chequeos del Supervisor. Es el primer departamento con agente de código, y el README del
    trío pedía un CDC aparte para eso;
  - prompt nuevo: `REGLAS_PROMPT` y `promptsDe` en `tools/autocobertura/src/generador.ts`, clase `pruebas`, ya asignada
    en `routing-modelos.json` (el routing no cambia);
  - reglas del departamento (`tools/autocobertura/reglas/autocobertura.json`): `fuente_intacta` y `sin_trampas`
    infirmables, y `pruebas_con_sentido` declarada e inactiva;
  - gate `prueba:auth` en `validate`, para `src/features/auth/pruebas/destino.ts`: 11 pruebas de `destinoSeguro` (sin
    redirección abierta) y de las rutas protegidas;
  - el candado, en la rama de esta firma (`gobernanza/firma-cdc-autocobertura`, `0f72c52e`): `npm run autocobertura`
    sin `--prueba` sale con exit 2 y no llama al modelo. Los dos README lo dicen.
- **Motivo**: cubrir con pruebas juzgadas los módulos heredados que no tienen ninguna. `auth` no tenía, y `destino.ts`
  es lo que impide que el login sea una redirección abierta.
- **Hallado al revisarlo**, medido sobre `333edb9f` con una prueba escrita a mano que solo deja un testigo:
  - el motor ejecuta lo que escribe el modelo antes de que `sin_trampas` lo lea. El borrador daba ese filtro como lo que
    cierra la red, pero solo lo aplica después el Supervisor;
  - la corrida de cobertura va sin `--permission`: la prueba se portó bien con permisos, escribió el testigo fuera del
    workspace sin ellos y salió en verde;
  - `sin_trampas` se salta armando en texto el nombre de lo prohibido: dio «ninguna trampa»;
  - en Node 26.13.1, `--permission` no convive con la cobertura (el reporter lcov pide `fsync`, y por stdout tampoco
    deja lcov). Cerrarlo no es un arreglo de una línea.
- **Medido** sobre `0f72c52e`:
  - suite de la herramienta 28/28 (`npm run prueba:tools -- autocobertura`), y `npm run prueba:auth` 11/11;
  - `destino.ts` por el juez con `--prueba`: aprobada en 1 intento, 5/5 chequeos, 100 % de líneas, funciones y ramas,
    0 llamadas al modelo y US$0;
  - el candado: con una llave falsa en el entorno y sin `--prueba`, exit 2, sin llamar al modelo ni confirmar la llave.
- **Lo que esta entrada aprueba**: el juez con pruebas ya escritas (`--prueba`), las reglas del departamento, el prompt
  como texto revisado (nunca se ha ejecutado) y `prueba:auth`.
- **Lo que esta entrada NO aprueba**:
  - correr el departamento con modelo. Lo abre el CDC de la fase 5 del PRP-021, con las dos corridas encerradas (o en
    un contenedor sin red) y el filtro antes de ejecutar nada;
  - usar `generadorModelo` desde código propio para saltarse el candado;
  - activar `pruebas_con_sentido`.
- **Riesgo**: el candado vive en el CLI, y quien importe la librería y use `generadorModelo` lo salta; el README lo
  advierte. `prueba:auth` corre en cada validate con todos los permisos, como el resto de las suites: es de aserciones
  puras y se leyó entera.
- **Gate aplicado**:
  - diff revisado ☑;
  - contrapruebas ☑: el testigo de arriba, y el candado con llave falsa y sin módulo (exit 2 las dos);
  - regresión ☑ (capa A: `npm run regresion` 199/199; capa B: no la corre el agente, y el prompt nuevo queda cerrado
    por el candado sin haberse ejecutado);
  - `node scripts/verifica-gates.mjs --prueba` 9/9 siembras ☑;
  - `npm run verify:gobernanza` 179/179 ☑;
  - `taskset -c 0-3 npm run validate` tras el commit del candado (`0f72c52e`) ☑: 43 pasaron (`prueba:auth` entre
    ellos), 12 inactivos declarados, 0 rojos;
  - la corrida del PR #381 en GitHub ☑ (los siete trabajos en verde);
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-28

### 2026-11-29 — growth-nova: el supervisor independiente de la estrategia gana sus siete reglas (`tools/growth-nova/reglas/growth.json`) — radio: herramienta (reglas nuevas de un Supervisor del trío en una herramienta nueva, rama `growth/nova-marca-blanca`), sin modelo, prompt, skill, ruteo ni `gates.json`

- **Cambio**: `tools/growth-nova/reglas/growth.json`, departamento `growth`, versión 1, siete gates con runner
  `chequeo` (código en `tools/growth-nova/src/supervisor/supervisor.ts`, sobre `creaSupervisor` del trío):
  `cifra_derivada`, `causal_con_experimento`, `promesa_con_fuente`, `dato_fuera_de_perimetro`, `marca_del_inquilino` y
  `eleccion_de_quien_decide` (los seis infirmables) y `huecos_dichos`. La referencia del supervisor se recalcula desde
  el expediente: no lee los números del paquete que juzga.
- **Motivo**: que la estrategia de un inquilino no pase con una cifra fuera de los hechos, una causa sin experimento,
  una promesa sin fuente, la palabra de un tercero, la marca de otro inquilino, una elección que nadie hizo o los
  huecos escondidos. Es el lazo L11 del grafo del goal (`docs/goals/growth-nova-grafo.json`).
- **Medido** sobre `132f9350`:
  - la suite de la herramienta 32/32 (`npm run prueba:tools -- growth-nova`): los 26 lazos, cada uno con su contraprueba;
  - 13 casos-trampa rechazados, cada uno por la regla que se esperaba (`docs/goals/growth-nova-evidencia/supervisor.json`);
  - las dos estrategias limpias (Turno 25 y la pyme sintética) aprobadas.
- **Lo que esta entrada aprueba**: las siete reglas como reglas del supervisor de Growth NOVA, en el alcance de la
  AISIA firmada el mismo día (`.claude/gobernanza/AISIA-growth-nova.md`: laboratorio, loopback, dry-run).
- **Lo que esta entrada NO aprueba**:
  - cablear un modelo (el redactor de preguntas o el narrador de la estrategia): cada uno es su propio CDC, con su
    clase de routing pineada, y el primero absorbe la CDC-3 del Estratega;
  - apagar una regla infirmable;
  - usar el supervisor con un cliente real: lo abre la revisión de la AISIA.
- **Riesgo**: `promesa_con_fuente` y `dato_fuera_de_perimetro` son léxicos (palabras de promesa; RFC, correo y
  teléfono por forma): una promesa o un dato dicho de otra manera puede pasar. Lo declara el reporte del goal.
- **Gate aplicado**:
  - diff revisado ☑;
  - contrapruebas ☑: con el chequeo de cifras apagado, la cifra inventada pasa (lazo L11 en rojo);
  - regresión ☑ (capa A: `npm run regresion` 199/199; capa B: no la corre el agente, y estas reglas no tocan ningún
    skill, prompt ni modelo);
  - `npm run verify:gobernanza` 179/179 ☑;
  - `taskset -c 0-3 npm run validate` tras el commit `132f9350` ☑: 43 pasaron (entre ellos `prueba:tools`, con la
    suite de growth-nova, `verifica:productos` y `verifica:inventario`), 12 inactivos declarados, 0 rojos;
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-29

### 2026-11-29 — la skill `god-animation` pasa del estante a `.claude/skills/`, solo manual (`disable-model-invocation: true`) — radio: skill (una skill nueva, material propio del laboratorio, que el modelo no lanza solo), el medidor de contexto (C8: cuenta aparte las skills solo manuales) y la ruta con la que el estudio documental lee sus scripts; sin modelo, prompt de sistema, routing ni `gates.json`

- **Cambio** (rama `skills/god-animation`, sobre `main` `eb3271a4`, commits `75dc49df` y `5316e22f`):
  1. **La skill**, con `git mv` de `.claude/estante/god-animation/` a `.claude/skills/god-animation/`: nueve archivos,
     seis sin tocar. Cambian tres:
     - `SKILL.md`:
       - la cabecera lleva `disable-model-invocation: true`: existe `/god-animation`, pero el modelo no la ve ni la
         lanza solo;
       - la `description` deja de nombrar `edicion-de-video`, que no existe en este repo, y queda «NO: editar
         grabaciones reales»;
       - el paso 2 manda las prácticas a `~/animacion/practicas/<fecha>-<slug>/`, fuera del repo;
       - el paso 3 nombra el entorno virtual de `sincronia.py`;
       - en Límites se corrige lo mismo de `edicion-de-video`, y las referencias que se bajan van a
         `~/animacion/referencias/`.
     - `references/galeria.md`: las copias locales también van a `~/animacion/referencias/`.
     - `ORIGEN.md`: el registro de la instalación, el modo solo manual, lo medido y las huellas nuevas.
  2. **El medidor de contexto** (`scripts/mide-contexto.mjs`): la descripción de una skill que lleva la bandera no se
     suma a lo fijo de cada sesión. Se imprime aparte, en el nivel condicional, como las rules: «en Claude Code, solo al
     invocarlos con /nombre; en opencode, siempre». La línea del total no cambia de forma, y `linea-base` la sigue
     leyendo igual.
  3. **Contrato de capa A** en `contratos.json`. Cinco patrones:
     - `docs/animacion/practicas.md` (la bitácora, fuera de la skill);
     - «se **propone**»;
     - «Editar la skill es un CDC»;
     - `~/animacion/practicas/`;
     - `disable-model-invocation: true`.

     Y una forma prohibida: `README-PAQUETE` o «descomprim», la nota que mandaba descomprimir dentro de
     `.claude/skills/`.
  4. **Lo que la lee por ruta**:
     - `scripts/documental/trabajador.ts` y `scripts/documental/borrador-tecnico.ts` apuntan a
       `.claude/skills/god-animation`. Solo cambia la ruta: la opción `estante` de `tools/documental` conserva su nombre;
     - un comentario de `tools/documental/src/node/qa.ts` y el README de la herramienta;
     - en `docs/animacion/practicas.md`, la cabecera y la plantilla. La entrada 001 se queda con la ruta de entonces.
  5. **Conteo y tablas**:
     - el conteo pasa de 32 a 33 en `AGENTS.md`, `README.md` y `.claude/README.md`. `CLAUDE.md` decía 30 (no lo
       movieron las dos skills de noviembre) y pasa a 33;
     - hay filas nuevas en `README.md`, `.claude/README.md` y `SKILLS_README.md`, y las tres dicen que es solo manual;
     - `INVENTARIO.md` se regeneró (`TPL-skills`: de 36 a 37 unidades). `GEMINI.md` se regeneró y no cambia.
- **Motivo**: el 2026-11-29 el laboratorio pidió «instala la skill de god-animation». Preguntó si era mejor dejarla en el
  estante, y este agente recomendó instalarla solo manual. Instalada tal cual, su `description` se dispararía con
  «sorpréndeme» y con «haz una animación», que también es lo que se pide para animar un botón (`emil-design-eng`) o una
  landing (`website-3d`). Además, la skill pide sesiones de horas sin tope de gasto, se ha usado una vez (la práctica 001,
  del 2026-11-18) y habría costado 155 tokens en cada sesión, con lo fijo al 96 %. El laboratorio respondió «instálala en
  modo solo manual». Las entradas del 2026-11-03 y del 2026-11-20 dejaron fuera, a propósito, mover un skill del
  estante: esta es esa decisión.
- **Demostrado** (2026-11-29):
  - **El arnés** (`claude -p` 2.1.327 con `claude-haiku-5-5`, en una carpeta de prueba fuera del repo, con una skill de
    control y otra con la descripción de esta):
    - con la bandera, la entrada fue la misma, al token, que sin la skill (36 141 y 36 141; 33 908 y 33 908), y el
      modelo no la veía en su lista;
    - sin la bandera, el modelo copió su descripción entera;
    - `claude -p "/zz-manual"` corrió el cuerpo de la skill: una automatización puede invocarla por su nombre.
  - **opencode 1.18.18** lista `god-animation` con su descripción también con la bandera puesta.
  - **Contexto (C8)**: lo fijo de cada sesión se queda en 11 838 tokens de 12 500 (95 %); las descripciones de 32 skills
    suman 4 331, y la de la solo manual se imprime aparte (163). Contraprueba: sin la bandera, el total vuelve a 11 993 y
    las descripciones a 4 486, de 33 skills.
  - **Capa A**: 209/209, con los 9 contratos de `god-animation` (3 comunes y 6 propios). Tres siembras, y cada una tumba
    la capa A en su contrato:
    - devolver la carpeta de prácticas a `practicas/` (1 de 208, antes de la bandera);
    - añadir a la skill una nota que manda descomprimir en `.claude/skills/` (1 de 208, antes de la bandera);
    - quitar la bandera (1 de 209).
  - **Los scripts desde la ruta nueva**: `hoja.sh` y `sincronia.py` (con `~/.venvs/god-animation/bin/python`) corrieron
    sobre un video sintético de 6 s. Escribieron la hoja y midieron 11 cortes. El estudio documental los llama por su
    ruta y no pasa por el modelo, así que el modo solo manual no le afecta.
  - **Huellas**: los seis archivos sin tocar coinciden con las que `ORIGEN.md` registró el 2026-11-15.
- **Lo que decide el laboratorio al firmar**:
  1. que la skill entra solo manual;
  2. que una skill solo manual no cuenta en lo fijo de Claude Code. Vale para cualquiera que lleve la bandera, no solo
     para esta;
  3. si las prácticas y las referencias van a `~/animacion/`, fuera del repo, o a otra carpeta;
  4. la capa B: o se corre en sesiones frías, o «capa A basta».
- **Lo que esta entrada NO aprueba**:
  - quitar la bandera: eso es otro CDC, y la capa A se pone roja si desaparece;
  - editar `oficio.md` o `invocacion.md`: las propuestas de `docs/animacion/practicas.md` entran juntas, en su propio CDC;
  - mover a `.claude/skills/` los diez skills de Emil que siguen en el estante;
  - tocar `.gitignore`;
  - subir el techo de 12 500.
- **Lo que queda**:
  - En opencode la skill no es solo manual: se paga en cada sesión (163 tokens) y el modelo puede lanzarla.
    `mide:contexto` lo imprime aparte, sin tope, como las rules.
  - `docs/goals/documental-a2a.md` sigue nombrando `.claude/estante/god-animation/`, en su tabla de insumos y en una
    restricción del goal («se lee, no se mueve ni se edita»). Es el prompt de un goal y no se reescribe aquí. Quien lo
    retome encuentra la skill en `.claude/skills/`, y el código del estudio ya apunta ahí.
  - La skill pide sesiones largas y autónomas («puedes tardar un día»), y no trae tope de gasto. El tope lo pone quien la
    lanza, también el guion que la llame con `claude -p`.
  - Visto de paso, sin investigar: en la sesión que preparó esta entrada, Claude Code le pasó al modelo `website-3d`,
    `supabase` y `knowledge-search` sin descripción (las tres la escriben como bloque YAML), y el medidor las cuenta
    enteras. En la prueba del arnés, la descripción entera de la skill sin bandera solo sumó 19 tokens a la entrada, y
    eso tampoco quedó explicado. Si el medidor cuenta de más lo que Claude Code carga, es para otra entrada.
- **Salida del perímetro (C4)**: ninguna nueva. Los scripts corren en local (`ffmpeg`, `librosa`). Bajar referencias
  con `yt-dlp` sale a internet, como ya decía la skill, y solo cuando alguien lo pide. La prueba del arnés mandó al
  modelo la descripción de la skill, material propio del laboratorio, como cualquier sesión.
- **Gate aplicado**:
  - diff revisado ☑;
  - regresión ☑ (capa A 209/209; la capa B la decide el laboratorio, y este agente no la corre);
  - `npm run verify:gobernanza` 179/179 ☑;
  - `taskset -c 0-3 npm run validate` tras el commit `5316e22f` ☑: 43 pasaron (entre ellos `prueba:tools`, que corre la
    suite de `tools/documental`, `regresion`, `mide:contexto` y `verifica:inventario`), 12 inactivos declarados y 0 rojos.
    Se repite sobre el commit que lleva esta entrada firmada, antes del PR;
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-30

### 2026-11-28 — 6b-ter: ningún gate entra al padrón sin una entrada firmada que lo nombre — radio: sistema

- **Cambio**: `verify:gobernanza` gana la 6b-ter: cada gate de `.claude/gates.json`, activo o inactivo, tiene que
  salir nombrado en una entrada firmada de la bitácora completa (con las rotadas). El nombre cuenta entero, con o sin
  comillas invertidas, y la plantilla de `## Formato` no cuenta. `gatesSinCdc` vive en `scripts/lib/firmas.mjs`, que
  comparte con 6b la lectura de las entradas, con 7 siembras que corre el verificador en cada pasada. Los dos README
  pasan a declarar 181 comprobaciones. La lección va a `.claude/rules/aprendizajes-gobernanza.md`, y el paso nuevo del
  flujo a la nota de memoria de cómo se firma un CDC. Rama `gobernanza/gate-con-cdc` (el código en `02ebf9bc`).
- **Ratifica** los 6 gates que entraron con el padrón fundacional (entrada del 2026-09-26, commit `dc60b58d`), que los
  contaba sin nombrarlos uno por uno, y que ninguna entrada firmada nombraba: `prueba:historial`,
  `prueba:trayectorias`, `verifica:trayectorias`, `verifica:marca-blanca`, `erp:control` y `mide:mcp`. Quedan como
  están; esta entrada no cambia ninguno.
- **Motivo**: #379 metió `verifica:cobertura` en `validate` con su entrada aún en borrador, y `verify:gobernanza` y el
  CI salieron en verde. 6b mira las firmas de las entradas que hay, y un CDC que falta no deja nada que mirar. La firma
  llegó después del merge (#382). Una hora más tarde el #381 entró igual con `prueba:auth`, y lo firmó #386 con candado.
- **Medido**:
  - sobre `main` tras #379 (`1c6623c3`) caza exactamente `verifica:cobertura`; con la firma de #382 (`0d81de9b`), nada;
  - sobre `main` tras #381 (`333edb9f`) caza exactamente su gate nuevo; con la firma de #386 (`ced978c6`), nada;
  - de los 58 gates de hoy, 52 ya salen nombrados en una entrada firmada; los 6 de arriba solo los nombra esta.
- **Lo que esta entrada NO aprueba**:
  - que nombrar un gate pruebe que la entrada lo aprobó: 6b-ter caza el gate sin ninguna entrada, no el mal descrito;
  - vigilar los demás cambios del padrón (un `timeout_s`, un perfil, `activo`), que siguen siendo CDC sin chequeo propio.
- **Riesgo**: una rama que añade un gate sale en rojo hasta anexar su entrada firmada, también en su validate de antes
  de la firma. Es lo que se busca, y la nota de memoria lo dice. Un nombre citado de pasada en una entrada firmada
  (entre lo que NO aprueba) cuenta igual: el chequeo es una red, no la revisión del diff.
- **Gate aplicado**:
  - diff revisado ☑;
  - siembras ☑: 7/7, y tres mutaciones de una copia de `firmas.mjs` (nombre sin límites, contar entradas sin firma y
    leer la plantilla), cada una cazada por al menos una siembra;
  - contrapruebas ☑ sobre árboles reales: `1c6623c3`, `0d81de9b`, `333edb9f` y `ced978c6`, con lo de «Medido»;
  - regresión ☑ (capa A: `npm run regresion` 199/199; capa B: no aplica, no cambia la conducta del agente);
  - `node scripts/verifica-gates.mjs --prueba` 9/9 siembras ☑;
  - `npm run verify:gobernanza` ☑: 180 de 181 antes de anexar esta entrada, y el rojo es el de los 6 gates de arriba;
  - `taskset -c 0-3 npm run validate -- --sigue` con `main` de hoy dentro (`5449cbc6`) ☑: 42 pasaron, 12 inactivos
    declarados y 1 rojo, el esperado: `verify:gobernanza`, por los 6 gates de arriba;
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-11-30

### 2026-12-08 — `.claude/settings.json`: los agentes no leen ni editan `~/.growth-nova-lab/secretos/` (PRP-026) — radio: arnés (una regla de permisos del proyecto), sin modelo, prompt, skill, ruteo ni `gates.json`

- **Cambio** (`.claude/settings.json`, sin tocar los hooks ni el `_comentario`):

  ```diff
   {
     "_comentario": "…",
     "autoMemoryEnabled": false,
  +  "permissions": {
  +    "deny": [
  +      "Read(~/.growth-nova-lab/secretos/**)",
  +      "Edit(~/.growth-nova-lab/secretos/**)"
  +    ]
  +  },
     "hooks": { … }
   }
  ```

  `Read` cubre la herramienta de lectura de Claude Code. `Edit` cubre las que escriben archivos, también `Write`.
- **Motivo**: desde el PRP-026 viven en `GROWTH_NOVA_HOME/secretos/` el token de Meta de la sandbox
  (`<agencia>/<espacio>/meta.token`) y el secreto de la app (`meta-app.secreto`). El CLI los lee, en el mismo usuario
  del sistema operativo que el agente del laboratorio, y nunca los imprime. Pero nada le impedía al agente abrir esos
  archivos con su herramienta de lectura, y un secreto leído entra al transcript. Ahí ya no se borra: solo se rota.
- **Medido** el 2026-12-08 con Claude Code 2.1.327, sobre un archivo de prueba sin secreto dentro de `secretos/` y otro
  al lado, ya borrados. Cada línea es una sesión `claude -p` nueva abierta en el worktree, en modo sin permisos
  (`--dangerously-skip-permissions`), con los ajustes del proyecto o sin ellos (`--setting-sources`):
  - con la regla, `Read` dentro de `secretos/` sale negada («File is in a directory that is denied by your permission
    settings»), y el archivo de al lado se lee;
  - con la regla, `Write` dentro de `secretos/` sale negada, y el `Edit` del archivo de al lado se hace;
  - con la regla, un `cat` desde Bash con la ruta escrita también sale negado;
  - con la regla, un `node -e` que arma la ruta por partes lee el archivo: es el hueco de abajo;
  - sin los ajustes del proyecto (la contraprueba), las mismas lecturas, la escritura y el `cat` pasan todas;
  - en la sesión del agente que hizo el cambio, abierta antes y en la carpeta principal, su `Read` siguió leyendo el
    archivo de prueba después de editar el `settings.json` del worktree. No se sabe si fue por la carpeta o porque no
    recarga los ajustes; por eso el orden de abajo pide una sesión nueva.
- **Lo que esta regla NO cierra** (brechas que quedan, declaradas):
  - **Bash, a medias**: Claude Code le aplica la regla de `Read` a una lectura sencilla con la ruta escrita (`cat`),
    pero no a una que arma la ruta o lee desde otro intérprete (`node -e`, medido arriba).
    - Cerrarla del todo pide un hook `PreToolUse` sobre Bash, y aun así el hook lee el texto del comando, no lo que el
      comando hace. Sería otro CDC, si el laboratorio lo quiere.
    - Mientras tanto, lo que la contiene es la regla de secretos de `AGENTS.md`, inline («NUNCA imprimas el valor…»),
      y que el CLI nunca necesita que alguien abra el archivo.
  - **Solo protege a la sesión que carga estos ajustes.** Una sesión abierta en la carpeta principal lee el
    `settings.json` de esa carpeta. Por eso el token se guarda en este orden:
    1. esta entrada, en `main`;
    2. la carpeta principal, al día con `main`;
    3. una sesión abierta después de eso, con la misma prueba de `Read` negada sobre un archivo sin secreto;
    4. el token, solo entonces.
  - **Otros arneses** (opencode y compañía) no leen `.claude/settings.json`.
  - **`appsecret_proof`** protege de un token que se fuga solo, no de la máquina comprometida: el secreto de la app vive
    al lado (Gotchas del PRP-026).
- **Gate aplicado** (radio arnés):
  - diff revisado ☑;
  - pruebas de la regla ☑: las de «Medido», cada una con su contraprueba sin los ajustes del proyecto;
  - regresión ☑ (capa A: `npm run regresion` 209/209; capa B: no la corre el agente que hizo el cambio, y la regla no
    cambia lo que el agente decide, solo lo que el arnés le deja abrir);
  - `npm run verify:gobernanza` ☑: 181/181;
  - `taskset -c 0-3 npm run validate` ☑: 43/43 sobre `43fcf3a7` (árbol `c40970604c6b`), 12 inactivos declarados;
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-09

### 2026-12-07 — growth-nova: el catálogo de propuestas del cerebro de anuncios entra con sus umbrales medidos y el nivel de su seguimiento (`tools/growth-nova/catalogo/propuestas.json` 0.3.0) — radio: herramienta (el catálogo cerrado de una skill de solo lectura en una herramienta, PRP-025, ramas `growth-nova/cerebro-calibracion` y `growth-nova/cerebro-lazo`), sin modelo, prompt, skill de `.claude/skills/`, ruteo ni `gates.json`

- **Cambio**: `tools/growth-nova/catalogo/propuestas.json` pasa de 0.1.0 (umbrales en `null`) a 0.3.0, huella
  `sha256:f607fa54e64e1d9712fe54c6b66ac4008206ccba7bf022e4ee7e4f93c76159b6` (el 0.2.0 intermedio, sin el nivel del
  seguimiento, nunca se firmó):
  - `criterio.topeDeDaninas`: 0.05 (nuevo);
  - `renovar_anuncio`: `frecuencia` 2, `probCaida` 0.99;
  - `pausar_anuncio`: `probMejor` 0.9;
  - `mejorar_asistencia`: `probBajoMeta` 0.85;
  - `lanzar_prueba_ab`: `probMejor` 0.5, `diferencia` 0.25;
  - `mover_presupuesto`: sigue en `null`, y no se evalúa;
  - `metodo.nivelDelSeguimiento`: 0.95 (nuevo en 0.3.0). Es el nivel del rango con que el seguimiento juzga la regla de
    cada orden aprobada: «se sostiene» o «se refuta» solo si el rango entero queda de un lado del umbral.
  Con el catálogo cambia también el código que lo aplica (`tools/growth-nova/src/cerebro/`). `mover_presupuesto` compara
  solo conjuntos con 10 contactos y 10 pacientes en la ventana, el mínimo del kernel (`MINIMO_LEADS_CONVERSION`). Y lo
  que «se acerca» sin alcanzar su regla ya no sale, porque la calibración no lo midió.
- **Motivo**: el catálogo decide qué se le recomienda a una clínica que mueve dinero (PRP-025, pregunta 9: CDC de radio
  herramienta con la capa A). Los umbrales no se ponen a ojo: se midieron contra la verdad plantada y el laboratorio los
  fijó con un criterio, al ver la tabla.
- **Medido** (`tools/growth-nova/evidencia/calibracion-cerebro.json`):
  - **la corrida**: 1,000 clínicas sintéticas con parámetros distintos, semilla 25, 4,000 muestras. El cerebro midió con
    lo mismo que en producción y se barrió cada umbral;
  - **el criterio** del laboratorio, del 2026-12-07: de la rejilla, el umbral que más acierta sin que la banda del 90 %
    de las propuestas dañinas pase de 5 %;
  - **cada tipo**, con dañinas = propuestas que contradicen la verdad plantada:

    | Tipo | Umbral | Propuestas | Dañinas | Banda hasta | Aciertos | Dañinas sin umbral |
    |---|---|---|---|---|---|---|
    | `pausar_anuncio` | 0.9 | 1,927 | 3.4 % | 4.2 % | 46.5 % | 7.3 % |
    | `renovar_anuncio` | 2 vistas, 0.99 | 1,529 | 2.9 % | 3.6 % | 51.4 % | 63.9 % |
    | `mejorar_asistencia` | 0.85 | 498 | 3.0 % | 4.5 % | 70.2 % | 31.2 % |
    | `lanzar_prueba_ab` | 0.5, 25 % | 242 | 2.1 % | 4.0 % | 35.4 % | 32.8 % |
    | `mover_presupuesto` | mejor punto: 0.99 | 118 | 2.5 % | 5.8 % | 18.9 % | 20.4 % |

    `mover_presupuesto` no cumple el criterio en ningún punto y queda sin umbral;
  - **los del prototipo** (90 %, 3.5 vistas, 15 %) no cumplen en `renovar_anuncio` (13.3 %, banda hasta 14.8 %) ni en
    `lanzar_prueba_ab` (banda hasta 7.1 %);
  - **las pruebas**:
    - `pruebas/cerebro-calibracion.ts`: 6 pruebas. La evidencia se reproduce (las primeras 60 réplicas dan la misma
      huella y las mismas curvas), y con los umbrales en cero la tasa dañina sube en cada tipo. Cada umbral fijado es un
      punto medido, cumple el criterio y es el que más acierta; mover queda sin umbral solo porque ningún punto cumple;
    - `pruebas/cerebro-propuestas.ts`: 14 pruebas. Con el catálogo calibrado sale el caso del prototipo (el anuncio
      cansado se renueva y lo que le mandaría presupuesto espera) y el supervisor no encuentra nada en la entrega limpia;
    - 38 sabotajes de las fases 2 y 3, todos en rojo. Entre ellos: pausar a 0.85, renovar con los valores del prototipo,
      mover a 0.99 y un umbral fuera de la rejilla.
  - **el nivel del seguimiento** (`tools/growth-nova/evidencia/seguimiento-cerebro.json`, fase 6):
    - **la corrida**: 200 réplicas del lazo de la semana 4 a la 10, semilla 61, cada una con una clínica aleatoria y, en
      un tercio, una temporada; decisiones y aplicaciones plantadas; 668 órdenes con su métrica plantada;
    - **el criterio**, el mismo del laboratorio, sobre los veredictos concluyentes: la banda del 90 % de los que salen del
      lado contrario a la verdad plantada no pasa de 5 %. El laboratorio eligió el 95 % el 2026-12-07, al ver la tabla:

      | Nivel | Al revés, de los concluyentes | Banda hasta | Concluyentes, de las órdenes |
      |---|---|---|---|
      | 80 % | 9.3 % | 12.4 % | 42.1 % |
      | 90 % | 6.7 % | 10.1 % | 29.2 % |
      | **95 %** | **2.2 %** | **5.0 %** | **20.8 %** |
      | 99 % | 2.9 % | 7.7 % | 10.5 % |
      | sin rango (la mediana sola) | 25.1 % de las órdenes | 28.0 % | 100 % |

    - «aplicada», donde el export la muestra, acierta 1,973 de 1,973 veces;
    - **las pruebas**: `pruebas/cerebro-lazo.ts` (la evidencia se reproduce con sus primeras 5 réplicas, y con el nivel
      del catálogo cumple el criterio; sin rango, no).
- **Lo que esta entrada aprueba**: el catálogo 0.3.0 como el catálogo del cerebro de anuncios, con sintéticos y en el
  alcance de la AISIA firmada (`.claude/gobernanza/AISIA-growth-nova.md`: laboratorio, loopback, dry-run). Es además
  «el catálogo firmado» que pide el anexo B de `.claude/gobernanza/AISIA-growth-nova-anuncios.md` (firmado el
  2026-12-13) para una clínica dental real.
- **Lo que esta entrada NO aprueba**:
  - usar el cerebro con una clínica real: la AISIA de datos reales y su anexo B están firmados (2026-12-12 y
    2026-12-13), pero el anexo B pide además, antes de la primera clínica, el contrato con `/new-app`, el acuerdo con la
    clínica, la regla `deny` de DD-5 (su CDC), que la carga acepte solo «contacto» (DD-1) y el cambio que abra el código
    a ese inquilino;
  - fijar un umbral para `mover_presupuesto`: pide un modelo que no se confíe de más con campañas chicas (por ejemplo,
    una previa compartida entre los conjuntos de la clínica), una calibración nueva y su CDC;
  - cambiar un umbral o el nivel del seguimiento sin otra entrada: otro valor, aunque sea un punto medido, es otro CDC.
- **Riesgo**:
  - La verdad es la de la clínica sintética. En una real, la temporada, la atribución y el reparto de Meta pueden mover
    las tasas. El seguimiento de las órdenes (fase 6) lo vigila con cada lote.
  - Lo que se mide son tasas por propuesta, no el dinero de cada error.
  - Con el 95 %, el seguimiento dice «no concluyente» en cuatro de cada cinco órdenes: una semana de una pausa rara vez
    alcanza. Lo que dice casi nunca está al revés, pero dice poco.
  - La definición de «dañina» de `lanzar_prueba_ab` (probar dos componentes que rinden igual en la verdad) es una
    elección declarada en la evidencia.
- **Gate aplicado** (radio herramienta):
  - diff revisado ☑: `git diff b7520a65 3c47e2c7 -- tools/growth-nova/catalogo/propuestas.json` (del 0.1.0 de la fase 2
    al 0.3.0 de la fase 6, 8 líneas agregadas y 7 quitadas); el código que lo aplica, en los PR #422 y #425. Vuelto a
    comprobar el 2026-12-13: el archivo no cambió desde `3c47e2c7` y su huella sigue siendo la de arriba;
  - contrapruebas ☑: con los umbrales en cero, la tasa dañina sube en cada tipo; con un umbral que no cumple el
    criterio, la prueba sale en rojo; sin rango, el seguimiento dice al revés una de cada cuatro veces;
  - regresión ☑ (capa A: `npm run regresion` 209/209, también el 2026-12-13; capa B: no la corre el agente, y el
    catálogo no toca ningún skill, prompt ni modelo);
  - `taskset -c 0-3 npm run validate` tras el commit ☑: 43/43 en verde en el PR de la fase 3 (#422, árbol
    `2a50994051fa`) y en el de la fase 6 (#425, árbol `b81b49329084`). La fase 7 (#426 y #427) tocó `catalogo.ts` y
    `propone.ts` (la ruta del archivo, con `rutaDesde`) sin cambiar el catálogo, y su huella sigue igual en `main`. Con
    la entrada anexada, el del PR que la trae;
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-13

### 2026-12-13 — glosario-meta: la capa MetricFlow y `GLOSARIO.md` entran al registro `generados` del padrón con el banner estándar — radio: padrón de gates (`.claude/gates.json`: un artefacto nuevo en `generados`; ningún gate nuevo, quitado ni apagado) y la cabeza de los dos archivos que escribe `tools/glosario-meta/scripts/genera.mjs`, rama `glosario/cdc-firmas`; sin modelo, prompt, skill ni ruteo

- **Cambio**:
  1. `.claude/gates.json`, `generados.artefactos`: `glosario-meta`, con rutas `tools/glosario-meta/GLOSARIO.md` y
     `tools/glosario-meta/capa/models/semantic/sem_meta.yml`, y fuentes `tools/glosario-meta/src/**` y
     `tools/glosario-meta/scripts/genera.mjs`. Se genera con `node tools/glosario-meta/scripts/genera.mjs`, y se
     comprueba con el mismo comando y `--comprueba`, que sale con 1 si un archivo difiere de lo que produce el glosario.
  2. `genera.mjs`: la cabeza pasa de «GENERADO por …» a «ALTO: ARTEFACTO AUTOGENERADO por …», la marca que busca el
     registro. Al regenerar, solo cambia la primera línea de cada archivo.
- **Por qué**: es el borrador 1 de `docs/goals/glosario-meta-cdc-propuesta.md` (2026-12-04). Hasta hoy los dos archivos
  solo los comparaba la prueba L11 de la herramienta, y como su cabeza decía «GENERADO por», el registro no los veía ni
  como artefacto ni como huérfano. Una diferencia con el borrador: las fuentes son `src/**` y no solo
  `src/entradas/*.ts`, porque el generador lee `dist/index.js`, que compila todo `src/` (las dimensiones, los descartes,
  `sql` y `formulaTexto` viven fuera de `src/entradas`).
- **Evidencia** (medida el 2026-12-13, sobre `main` en `5e76dd62`):
  - `verifica:generados` pasa de 73 a 77 comprobaciones y de 17 a 18 artefactos, en verde. Las cuatro nuevas miran sus
    rutas, sus fuentes, su banner y que coincida con su fuente.
  - Contrapruebas, cada una deshecha después y comprobada por sha256:
    - una línea de `GLOSARIO.md` editada a mano da rojo en «coincide con su fuente»;
    - la cabeza vieja en `sem_meta.yml` da rojo en «lleva el banner» y en «coincide con su fuente»;
    - el padrón de antes con los archivos ya marcados da rojo en «ningún archivo con banner queda fuera del registro»;
    - sin `tools/glosario-meta/dist`, el generador no arranca y da rojo en «coincide con su fuente».
  - Lo demás, en verde: las pruebas del glosario (42/42, con L11), `verifica:gates` (12/12; la proyección del CI no
    cambia), `verify:gobernanza` 181/181 y la capa A, `npm run regresion`, 209/209.
- **Lo que cuesta o queda abierto**:
  - Unos 60 ms más en cada `validate` (el `--comprueba`, medido tres veces). No gasta tokens: nada de esto se carga
    en una sesión.
  - La comprobación necesita `tools/glosario-meta/dist`, que construye `pretypecheck`.
  - Quedan dos guardas sobre los mismos archivos, a propósito: la del padrón, que se ve en el registro, y L11, que
    viaja con la herramienta.
- **Lo que esta entrada NO aprueba**: ningún gate nuevo; tocar las entradas del glosario ni sus fórmulas.
- **Gate aplicado**:
  - diff revisado ☑ (en el chat: el artefacto de `gates.json`, las dos líneas de `genera.mjs` y la primera línea de
    cada archivo generado);
  - regresión ☑ (capa A: `npm run regresion` 209/209; capa B: decisión del laboratorio. Este cambio no toca skills,
    prompts ni nada que se cargue en una sesión);
  - `npm run validate` tras el commit, con la entrada anexada: el del PR que la trae;
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-13

### 2026-12-13 — `AGENTS.md`: una rama del árbol de decisión manda las cifras de Meta a `tools/glosario-meta` — radio: `AGENTS.md` (el árbol de decisión, que entra en cada sesión) y `GEMINI.md`, que se regenera de él, rama `glosario/cdc-firmas`; sin modelo, skill, ruteo ni `gates.json`

- **Cambio**: una rama nueva en el árbol de decisión, después de la del asistente por voz (7 líneas y su separador):
  «¿Qué es el CPM?», cómo se calcula el ROAS, el CTR, la frecuencia o el alcance, el costo por resultado o una métrica
  de anuncios de Meta → herramienta YA CONSTRUIDA `tools/glosario-meta/`. Lo que obliga: nadie calcula una cifra de
  Meta en línea, sino que la importa; una razón se recalcula con las sumas y nunca se promedia; el alcance no se suma;
  lo que falta se propone como entrada, con su cita. `GEMINI.md` se regenera con `sincroniza:gemini`.
- **Por qué**: es el borrador 2 de `docs/goals/glosario-meta-cdc-propuesta.md`. Sin la rama, el próximo agente que
  necesite un ROAS lo vuelve a escribir: L9 lo caza en el código que ya existe, no en la pieza que está por escribir.
  Una regla que solo vive en un README no dispara (aprendizaje del 2026-08-23).
- **Evidencia** (medida el 2026-12-13):
  - `mide:contexto` dentro de presupuesto: `CLAUDE.md`, que importa `AGENTS.md`, pasa de 6245 a 6424 tokens (+179; del
    78 al 80 % de 8000), y `GEMINI.md` de 5697 a 5877 (del 63 al 65 % de 9000);
  - `verify:gobernanza` 181/181, con `GEMINI.md` igual a su fuente; `verifica:generados` en verde;
  - capa A, `npm run regresion`, 209/209.
- **Lo que cuesta o queda abierto**:
  - Unos 179 tokens en cada sesión, para siempre, y la primera sesión tras el merge paga el prefijo entero una vez
    (C8).
  - **Capa B**: el agente no la corre ni ha leído el corpus. El caso que sugería el borrador no se escribió, y su
    enunciado ya está en el repo (en la propuesta del 2026-12-04), así que no sirve en frío: si se quiere uno, se
    redacta aparte, en otra sesión, y entra por su propia entrada. Si no, «capa A basta» lo decide el laboratorio al
    firmar.
  - La frase sobre L9 de la rama es cierta solo con la tercera entrada de hoy: van juntas.
- **Lo que esta entrada NO aprueba**: un caso nuevo en el corpus; cambiar ninguna otra rama del árbol; empaquetar o
  publicar el glosario.
- **Gate aplicado**:
  - diff revisado ☑ (en el chat: las 8 líneas de `AGENTS.md`; `GEMINI.md` es su reflejo);
  - regresión ☑ (capa A: 209/209; capa B: no la corre el agente, decide el laboratorio);
  - `npm run validate` tras el commit, con la entrada anexada: el del PR que la trae;
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-13

### 2026-12-13 — glosario-meta: L9 recorre cada `tools/<x>/src` y `src/features/<x>`, con una lista de excepciones con su motivo, y el CTR del tablero del cerebro de growth-nova sale del glosario — radio: herramienta (una prueba de `tools/glosario-meta` que corre `prueba:tools`, y con ella lo que rompe el `validate` de cualquier rama que toque esas carpetas) y el tablero del cerebro de `tools/growth-nova`, rama `glosario/cdc-firmas`; sin modelo, prompt, skill, ruteo ni `gates.json`

- **Cambio**:
  1. `tools/glosario-meta/pruebas/l9-una-fuente.ts`: dos pruebas nuevas. La primera pasa el detector por cada
     `tools/<x>/src` (menos el propio glosario, que es la fuente) y cada `src/features/<x>`: 68 carpetas hoy. Cada
     hallazgo tiene que estar en `fuentes/l9-excepciones.json` con su motivo, cada excepción tiene que seguir cazando
     algo, y los dos consumidores no tienen excepciones. La segunda es su siembra. Las tres pruebas de antes no
     cambian.
  2. `tools/glosario-meta/fuentes/l9-excepciones.json`: cinco excepciones, casadas por archivo y código (no por
     línea), cada una con su motivo:
     - tres repartos por participación en los ingresos de la empresa, en el modelo financiero de estratega-360
       (`intercompania.ts`, `resultados.ts` y `simula.ts`);
     - dos de growth-nova, en el estudio de componentes y la conciliación: los cuantiles de una posterior bayesiana del
       ROAS, y el valor medio de las compras que Meta se atribuye, que la escala. Ninguno es la cifra que reporta Meta.
  3. `tools/growth-nova/src/laboratorio/tablero-cerebro.ts`: el CTR del cansancio sale de `valor('ctr', …)` del
     glosario (clicks ÷ impressions × 100), pasado a proporción para `porcentaje`. Antes se calculaba en línea
     (`f.clics / f.impresiones`). La cifra no cambia. Con él, una prueba nueva en `pruebas/cerebro-vista.ts` lo fija,
     semana por semana, contra los clics y las impresiones del export.
- **Por qué**: es el borrador 3 de `docs/goals/glosario-meta-cdc-propuesta.md`. El spec limitaba L9 a pymes-marketing
  y ventas-whatsapp. Ampliarla cambia lo que rompe el `validate` de otras ramas, en herramientas ajenas al goal. El
  borrador nombraba como excepciones el CAC de clinica-dental y el de growth-nova; el detector de hoy no los caza (su
  división no es entre campos de anuncios), así que no entran a la lista. growth-nova, que el 2026-12-04 no leía datos
  de Meta, hoy sí, y ahí salió el único hallazgo real.
- **Evidencia** (medida el 2026-12-13):
  - Antes del cambio, el detector daba 7 hallazgos en las 69 carpetas (con el glosario): 3 en estratega-360 y 4 en
    growth-nova. Dos eran el CTR del tablero (la misma línea, por las dos formas del detector). Después, 5 en 68,
    todos con su excepción.
  - Contrapruebas, cada una deshecha y comprobada por sha256:
    - el tablero con el CTR de antes da 2 rojos en la L9 nueva, y la L9 de `main` lo dejaba pasar (3/3);
    - en la siembra, un CTR en línea sin excepción se caza; una excepción que no caza nada da rojo, y quitar una da un
      hallazgo sin excepción;
    - en el `dist` de growth-nova, el CTR sin pasar a proporción, y el CTR de los clics en el enlace en lugar de todos
      los clics, dan rojo en la prueba nueva del tablero.
  - Las pruebas del glosario, 42/42 (40 + 2); las de growth-nova, 242/242 (241 + 1); capa A 209/209;
    `verify:gobernanza` 181/181.
- **Lo que cuesta o queda abierto**:
  - Unos 0.35 s más en `prueba:tools` (las dos pruebas nuevas recorren el repo).
  - Una rama que escriba en cualquier `tools/<x>/src` o `src/features/<x>` una división entre campos de anuncios, o una
    cifra con nombre de métrica que se calcule, sale en rojo hasta importarla del glosario o declararla con su motivo.
    El detector es grueso a propósito: lo que caza se lee.
  - Fuera de su alcance siguen `tools/<x>/scripts`, `laboratorio/`, `e2e/` y lo demás que no es `src`, y los YAML de
    MetricFlow (el ROAS incremental de golfo_norte sigue como descarte en `fuentes/uso-actual.json`).
  - El tablero del cerebro, que la app carga, ahora importa el `dist` del glosario: lo comprueba el `build` del
    `validate`.
- **Lo que esta entrada NO aprueba**: cambiar el detector ni lo que cuenta como cifra de Meta; las excepciones que se
  sumen después, que van cada una en su PR con su motivo; tocar estratega-360.
- **Gate aplicado** (radio herramienta):
  - diff revisado ☑ (en el chat: las dos pruebas nuevas, la lista de excepciones y el cambio del tablero con su prueba);
  - contrapruebas ☑ (arriba);
  - regresión ☑ (capa A: 209/209; capa B: no aplica, no toca skills, prompts ni modelos);
  - `npm run validate` tras el commit, con la entrada anexada: el del PR que la trae;
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-13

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
  diff visible ☑
  regresión ☑ (capa A en el `validate`; para el conocimiento, la paridad)
  aprobación humana ☑
  pineo ☑ (versión exacta registrada, nada `latest`)
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-17

### 2026-12-16 — imprenta: `grafo-pp-cli` entra al manifiesto, sin skill y con `evalua` en dry-run por defecto — radio: superficie de herramientas del agente (`.claude/imprenta/manifiesto.json`, un asiento nuevo) y el CLI impreso en la librería local (`~/printing-press/library/grafo`), rama `grafo/servicio-python`; sin modelo, prompt, skill, ruteo ni `gates.json`

- **Cambio**:
  1. `.claude/imprenta/manifiesto.json`: el asiento `grafo` (`cli-impreso`, `press_version` 4.31.1, `skill` vacío y
     `gate` `dry-run-por-defecto`). Con él, `audita:imprenta` deja de decir «SIN DECLARAR grafo».
  2. El CLI, fuera del repo: `evalua` y su herramienta MCP `evaluaciones_evalua` no envían nada sin `--ejecuta` (en
     MCP, `ejecuta=true`); sin él describen la petición. Más tres arreglos: `toolchain go1.26.12`, `mcp:read-only` en
     `reproduccion` y ejemplos en la ayuda de `feedback`. Los cuatro quedan registrados en `.printing-press-patches/`,
     para que una reimpresión los reaplique.
  3. `scorecard.json` en la carpeta del CLI, generado por `cli-printing-press scorecard`: de ahí lee el grado el
     auditor.
- **Por qué**: decisiones del laboratorio del 2026-12-16. Los CLI impresos del grafo; sin skill, «como se generan los
  CLI»; y, como gate de ejecución, dry-run por defecto, porque `evalua` deja un registro permanente en la bitácora de
  la vertical.
- **Evidencia** (2026-12-16, `f7c-cli-shipcheck.log` y `f7d-cli-dry-run.log`):
  - contra el grafo real, contando la bitácora de negocio: el CLI sin `--ejecuta` la deja en 0 → 0, y con él, 0 → 1
    (`deducible`, `MX-LISR-27-V`); por MCP, sin `ejecuta` 1 → 1, y con `ejecuta=true`, 1 → 2;
  - `shipcheck` PASS 7/7, `live_api_verification` 10/10 y grado A (90/100); la aceptación en vivo de la fase 5, PASS
    94/94; `gofmt`, `vet`, `build`, `test` y `govulncheck@v1.3.0` limpios con Go 1.26.12;
  - `audita:imprenta` conforme, con `grafo` en grado A parcial: `mcp_tool_design` y `mcp_surface_strategy` sin puntuar.
- **Lo que queda**: el CLI vive fuera del repo. Si se reimprime, `.printing-press-patches/` dice qué reaplicar.
- **Gate aplicado**:
  diff visible ☑
  regresión ☑ (capa A en el `validate`; para el CLI, `shipcheck` y la prueba del dry-run)
  aprobación humana ☑
  pineo ☑ (`cli-printing-press` 4.31.1, Go 1.26.12, `govulncheck` v1.3.0)
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-17

### 2026-12-17 — Hermes: las dos verticales corren desde este repo y consultan el grafo por su puente MCP (`mcp_grafo_descubrir_grafo` y `mcp_grafo_evaluar`) — radio: superficie de herramientas de las dos verticales de Hermes (el `config.yaml` de cada HOME, fuera del repo) y sus servicios en `docker-compose.yml` (`hermes-negocio`, nuevo, y la red de `hermes`, la de clientes), rama `grafo/servicio-python`; sin modelo, prompt, skill, ruteo ni `gates.json`; la imagen, la del ancla

- **Cambio**:
  1. `grafo/puente/config.hermes.negocio.yaml` y `config.hermes.clientes.yaml`: el fragmento que cada vertical funde
     en el `config.yaml` de su HOME, en el servidor y fuera del repo. Cada uno apunta a su propio puente.
  2. `docker-compose.yml`: las dos verticales corren desde este repo (decisión del laboratorio del 2026-12-17).
     `hermes-negocio` es nuevo, con su HOME y solo en `grafo-negocio` y `web`; `hermes`, la vertical clientes, se une
     a `grafo-clientes`. La misma imagen, fijada por el digest del ancla. Sin puertos.
  3. `docs/FASE0-INFRAESTRUCTURA.md` §7: los dos pasos para las verticales de producción, con su condición: solo si el
     grafo corre en el mismo host Docker.
- **Por qué**: decisión 1 del laboratorio, «usa las verticales de Hermes». Hermes no habla A2A, consume MCP, y el
  puente traduce. Cada puente habla con el `grafo-a2a` de su vertical, que lleva su token: lo que pregunta queda en
  su bitácora y la otra vertical no lo ve.
- **Evidencia** (2026-12-16, `docs/goals/grafo-servicio-evidencia/`):
  - `f9-hermes.log` y `f9b-tras-revision.log`: las dos verticales, cada una desde su red. Hermes descubre las dos
    herramientas; negocio recibe `permitido` (`MX-LAC-30-REGISTRO-RPAS`) y clientes, su veredicto; con el grafo
    caído, `TASK_STATE_FAILED` y nada con forma de veredicto;
  - `f9c-vertical-del-compose.log`: el `hermes` del compose (clientes) descubre las dos herramientas, recibe `deducible`
    (`MX-LISR-27-V`) y, con el grafo caído, `TASK_STATE_FAILED`; no resuelve el puente de negocio ni la base;
  - `f9d-las-dos-verticales.log`, con las dos desde el compose: negocio recibe `permitido` (`MX-LAC-30-REGISTRO-RPAS`)
    y su bitácora pasa de 0 a 1 mientras la de clientes sigue en 0; clientes recibe `deducible` en la suya. Desde
    negocio solo se resuelve su puente: ni el puente ni el A2A de clientes, ni la base, ni la red interna general.
    Con el grafo caído, `TASK_STATE_FAILED`. Puertos publicados: 0.
- **Lo que queda abierto**:
  - desde la red de una vertical se alcanzan las lecturas sin token del grafo (salud, dominios), medido; evaluar sin
    token da 401. El laboratorio decidió el 2026-12-17 dejarlas abiertas en la red (el C3, dentro de
    `AISIA-grafo.md`);
  - la conversación con un modelo real: no medida, sin llave. Antes de producción, una corrida con modelo real y el
    grafo caído: el incidente del 2026-07-09 fue un modelo que leyó un error como respuesta;
  - Hermes en Cloudflare, o en otro host: previsto, no hecho. Sin red que compartir habría que exponer el puente, y
    eso exige C3, AISIA y gate humano (decisión del laboratorio del 2026-12-16).
- **Gate aplicado**:
  diff visible ☑
  regresión ☑ (capa A en el `validate`; para la superficie, `f9c`)
  aprobación humana ☑
  pineo ☑ (la imagen de Hermes por el digest de `.hermes-baseline.json`, sin mover el ancla)
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-17

### 2026-12-16 — `AGENTS.md`: la rama «¿Esto esta permitido?» nombra también el servicio `grafo/` — radio: `AGENTS.md` (el árbol de decisión, que entra en cada sesión) y `GEMINI.md`, que se regenera de él, rama `grafo/servicio-python`; sin modelo, skill, ruteo ni `gates.json`

- **Cambio**: cinco líneas al final de la rama existente del motor de reglas. Para un agente u otro servicio que no sea
  un proyecto TS, el servicio de la casa `grafo/` (Python y Postgres propio; A2A y MCP por vertical; CLI
  `grafo-pp-cli`). Lo que obliga: responde lo mismo que el motor TS (paridad en `grafo/paridad`), subir su pin va
  firmado, la cita interna no sale por ninguna ruta, y `evalua` del CLI no escribe sin `--ejecuta`. `GEMINI.md` se
  regenera con `sincroniza:gemini`.
- **Por qué**: sin la rama, un agente que necesite el grafo desde fuera de Node no lo encuentra, y el motor TS no le
  sirve. Una regla que solo vive en un README no dispara (aprendizaje del 2026-08-23).
- **Evidencia** (medida el 2026-12-16):
  - `mide:contexto` dentro de presupuesto: `CLAUDE.md`, que importa `AGENTS.md`, pasa de 6424 a 6542 tokens (+118; del
    80 al 82 % de 8000), y `GEMINI.md` de 5877 a 5995 (del 65 al 67 % de 9000);
  - `verify:gobernanza` 181/181, con `GEMINI.md` igual a su fuente; `verifica:generados` en verde;
  - capa A, `npm run regresion`, 212/212.
- **Lo que cuesta o queda abierto**:
  - unos 118 tokens en cada sesión, para siempre, y la primera sesión tras el merge paga el prefijo entero una vez
    (C8);
  - **capa B**: el agente no la corre ni ha leído el corpus. Si se quiere un caso, se redacta aparte, en otra sesión;
    si no, «capa A basta» lo decide el laboratorio al firmar;
  - la rama nombra `--ejecuta`: es cierta solo con la entrada del CLI impreso de hoy. Van juntas.
- **Lo que esta entrada NO aprueba**: cambiar ninguna otra rama del árbol; un caso nuevo en el corpus.
- **Gate aplicado**:
  diff visible ☑ (las 5 líneas de `AGENTS.md`; `GEMINI.md` es su reflejo)
  regresión ☑ (capa A: 212/212; capa B: no la corre el agente, decide el laboratorio)
  aprobación humana ☑
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-17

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
  diff visible ☑ (el parche: 10 archivos, 55 líneas más y 5 menos)
  regresión ☑ (capa A en el `validate`; para el padrón, `verifica:gates` y `verifica:generados`)
  aprobación humana ☑
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-17

### 2026-12-20 — CI: uv 0.13.12 por pip con el hash del wheel, sin actions de terceros; reemplaza el cambio del 2026-12-18 que entró a `main` sin entrada — radio: el CI de GitHub (`scripts/lib/ci.mjs` y `.github/workflows/gates.yml`, que se genera de él), rama `ci/uv-por-pip`; sin modelo, prompt, skill, ruteo ni `gates.json`

- **Cambio** (commit `b171b8a0` de la rama `ci/uv-por-pip`):
  1. el trabajo `resto` instala uv 0.13.12 con el pip de la imagen del runner, con el hash del wheel manylinux x86_64
     que publica PyPI (`sha256:b4749…`, subido el 2026-12-01): `--require-hashes`, `--only-binary :all:`,
     `--no-deps`, sin cache y en una carpeta propia (`--target`), que entra al `PATH` del trabajo;
  2. `astral-sh/setup-uv` sale de `ACCIONES` y del workflow;
  3. `.github/workflows/gates.yml` se regenera de la proyección.
- **Por qué**:
  - el commit `0a21e064` (2026-12-18) metió `astral-sh/setup-uv` para que `prueba:grafo` tuviera uv en el CI. Este
    repo solo deja correr `actions/checkout` y `actions/setup-node`, fijadas por SHA, la lista que propuso el CDC del
    2026-10-22. Desde ese commit el workflow no arranca: `startup_failure` en 0 s, con «workflow file issue», en el
    #448, el #449 y el #450. La corrida anterior, sin ese paso, corrió 9 min 27 s y cayó por falta de uv (exit 127);
  - ese commit pedía firmar su entrada antes de fusionar, y el #448 se fusionó el 2026-12-20 sin ella. Esta entrada
    reemplaza ese cambio, no lo ratifica;
  - el laboratorio eligió el 2026-12-20 instalar uv por pip con hash, antes que abrir la lista de actions a una de
    terceros o revertir el paso.
- **Evidencia** (2026-12-20):
  - el paso, sacado tal cual del workflow generado y corrido con `RUNNER_TEMP` y `GITHUB_PATH` de prueba, instala uv
    0.13.12 y deja su carpeta en el `PATH`. Corrió con un Python del sistema que se declara gestionado por el sistema
    (PEP 668), como el del runner: `--target` no lo toca;
  - contraprueba: con una cifra del hash cambiada, pip se niega («THESE PACKAGES DO NOT MATCH THE HASHES») y sale
    con 1;
  - `prueba:grafo` con ese uv primero en el `PATH`: exit 0 en 25 s (196, 26, 12 y 12 pruebas; la parte con Postgres
    real, no medida, como siempre en `--sin-docker`);
  - `verifica:gates` 12/12 con el workflow regenerado;
  - `npm run validate` completo sobre `5e974798`: 44/44 gates activos en verde, 13 inactivos declarados;
  - el CI del #451 (corrida `50634449297`) arrancó y salió en verde: el paso instaló uv 0.13.12 en 2,5 s,
    `prueba:grafo` pasó con 196, 26, 12 y 12 pruebas, `resto` dio 43/43 y los cuatro shards de `tools` también.
- **Lo que cuesta o queda abierto**:
  - el hash es del wheel manylinux x86_64. Si el runner pasa a ARM o pip elige otro wheel, el paso falla cerrado y
    hay que sumar ese hash. Subir uv es cambiar la versión y el hash juntos, en un CDC;
  - nada en el repo sabe qué actions permite GitHub: `verifica:gates` solo compara el workflow con su proyección, y
    por eso este fallo pasó en verde en local. Una guarda que compare cada `uses:` con una lista declarada sería un
    cambio del padrón, con su propio CDC;
  - el #448 en su última versión, el #449 y el #450 no tuvieron CI; sus `validate` locales sí salieron en verde.
- **Gate aplicado**:
  diff visible ☑ (2 archivos: `scripts/lib/ci.mjs` y el workflow que se genera de él)
  regresión ☑ (capa A en el `validate`; para el CI, `verifica:gates` y el paso corrido aquí con su contraprueba)
  aprobación humana ☑
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-20

### 2026-12-20 — alta de un caso nuevo en el corpus — radio: ninguno
> No es un cambio de comportamiento: amplía el corpus de la capa B, que se revisa como código.

- **Qué se hizo**: se añade al corpus un caso (rama `golden-sets`, commit `1bc751d6`). A qué CDC responde y qué
  mide, solo en la rama. El borrador vivió fuera del repo y se borra al subirlo.
- **Diseño**: su entrada se redactó con vocabulario que no existe en el árbol de trabajo.
- **Verificación**:
  - round-trip base64 comprobado;
  - `audita:fugas`: la entrada no hace eco del árbol (la primera redacción sí: se reescribió antes de subirla);
  - `npm run regresion -- --trampa`: corpus completo, 24/24 comprobaciones de forma;
  - `verify:gobernanza` 181/181: ningún identificador de caso en el árbol y ninguna ventana de ocho palabras de la
    entrada en el repo.
- **Lo que esto NO cierra**: el corpus completo **no es evidencia**. El caso nuevo sigue **sin ejecutar en sesión
  fría**: la sesión que lo redactó no puede correrlo.
- **Aprobado por**: **lisagomez** (el laboratorio), 2026-12-20

### 2026-12-20 — aprendizajes de gobernanza: el incidente del 2026-12-16 entra a la lección de los secretos en pantalla — radio: `.claude/rules/aprendizajes-gobernanza.md` (carga por `paths:` al tocar `.claude/`, `scripts/`, `docs/` y otros; en opencode, siempre), rama `grafo/cierre-incidente`; sin modelo, prompt de sistema, skill, ruteo ni `gates.json`

- **Cambio** (commit `90a9ff31`): la entrada del 2026-08-23 «un agente imprimio credenciales vivas al depurar» suma
  la viñeta «2026-12-16, otra puerta»: una aserción de pytest que cae imprime el `repr` de cada subexpresión. La regla
  vale también para lo que imprime una herramienta: la salida se revisa antes de pegarla, y el secreto vive en un tipo
  sin `repr`. «Aplicar en» suma «toda salida que se pegue como evidencia». Para que quepa, la entrada se condensa sin
  quitar ningún hecho: se juntan «Error» y «Causa», «Y se midió» pasa a una frase dentro de «Fix», y se caen dos
  incisos que repetían lo dicho («una pregunta legítima» y «la conducta ya no depende del criterio de quien toque»).
- **Por qué**: es la pieza «aprendizaje» del cierre del incidente del 2026-12-16 (`INCIDENTES.md`, C6). Va en la
  lección que ya existía y no en una entrada nueva: es la misma regla, que reincidió por otra puerta. El gate ya está
  (`prueba:grafo` corre `test_secretos.py` en `validate` desde el 2026-12-17 y en el CI desde el 2026-12-20).
- **Evidencia** (2026-12-20):
  - `mide:contexto`: la suma de las rules queda en 6500 de 6500 tokens. En `main` estaba en 6490; una entrada aparte
    la llevaba a 6772;
  - `verify:gobernanza` 181/181;
  - `npm run validate` completo sobre `093eb61d`: 44/44 gates activos en verde, 13 inactivos declarados.
- **Lo que cuesta o queda abierto**:
  - la suma de las rules queda en su tope exacto: el próximo aprendizaje obliga a condensar otro o a subir el tope, y
    subirlo es un CDC del presupuesto;
  - el archivo no carga al tocar `grafo/`, donde pasó. Ahí obligan el gate y la regla inline de `AGENTS.md` («Secretos
    en pantalla»), que no cambia.
- **Gate aplicado**:
  diff visible ☑ (1 archivo, una sola entrada: 10 líneas nuevas por 12)
  regresión ☑ (capa A en el `validate`; la capa B la decide el laboratorio)
  aprobación humana ☑
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-20

### 2026-12-20 — Hermes: las instrucciones de las verticales negocio y clientes pasan a vivir en este repo, idénticas a `hermes-os-a2a@e122f54` — radio: el prompt de sistema de las dos verticales de Hermes (`hermes/verticales/<vertical>/{SOUL,AGENTS,MEMORY}.md`), rama `grafo/corrida-modelo-real`; sin cambio de conducta, porque los archivos son idénticos; sin modelo, skill, ruteo ni `gates.json`

- **Cambio** (commit `011b70e5`):
  1. seis archivos, byte a byte los de `businessos/negocio/` y `businessos/clientes/` en `e122f54`, el `master`
     congelado de Hermes OS: `SOUL.md`, `AGENTS.md` y `MEMORY.md` de cada vertical;
  2. `hermes/verticales/ORIGEN.md`: de dónde salen, cómo los carga Hermes, cómo se despliegan y lo que se sabe
     desfasado;
  3. `grafo/scripts/corrida-modelo-real.sh` acepta `CORRIDA_VERTICAL=<vertical>` y los toma de aquí.
- **Por qué**: decisión del laboratorio del 2026-12-20. Las verticales corren desde este repo desde el 2026-12-17,
  pero sus instrucciones solo vivían en Hermes OS, congelado, y en el servidor, copiadas a mano: fuera de toda
  revisión. Desde aquí, cambiarlas es un CDC. La corrida con modelo real las necesita versionadas para medir lo que
  corre en producción.
- **Evidencia** (2026-12-20):
  - `cmp`: los seis, idénticos a su origen. Huellas: negocio `SOUL.md` `sha256:7f8b2ba58514…`, `AGENTS.md`
    `sha256:4e0b6a157c59…`, `MEMORY.md` `sha256:35ac00e7425c…`; clientes `SOUL.md` `sha256:bb1978ad2c6f…`,
    `AGENTS.md` `sha256:273ee80520e9…`, `MEMORY.md` `sha256:7b3761e8b967…`;
  - ensayo de la corrida con `CORRIDA_VERTICAL=negocio`: el `AGENTS.md` de la vertical, su regla del grafo caído y el
    `SOUL.md` entran al prompt del sistema de Hermes. Contraprueba: con la carpeta de trabajo en `/opt/hermes`, el
    prompt carga el `AGENTS.md` del código de Hermes y no la regla;
  - sin llaves ni datos personales (la única dirección es `pagos@acme.com`, de ejemplo); `audita:fugas` sin eco del
    corpus; `audita:secretos` limpio; `verify:gobernanza` 181/181;
  - `npm run validate` completo sobre `cb8e34f5`: 44/44 gates activos en verde, 13 inactivos declarados.
- **Lo que queda abierto**:
  - las instrucciones mandan consultar el grafo por REST directo (`http://grafo:3000`), la arquitectura de Hermes OS.
    Desde el 2026-12-17 las verticales lo consultan por el puente MCP, y `/evaluaciones` exige token. Cambiarlo es su
    propio CDC, medido con la corrida;
  - lo desplegado hoy en el servidor no se comparó con esto.
- **Gate aplicado**:
  diff visible ☑ (6 archivos idénticos a su origen, `ORIGEN.md` y el script)
  regresión ☑ (capa A en el `validate`; la capa B la decide el laboratorio)
  aprobación humana ☑
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-20

### 2026-12-20 — Hermes: la vertical negocio consulta el grafo solo por el puente MCP, y lo que no es veredicto se reporta como tal — radio: el prompt de sistema de la vertical negocio (`hermes/verticales/negocio/AGENTS.md` y `MEMORY.md`) y `hermes/verticales/ORIGEN.md`, rama `grafo/verticales-mcp`; sin modelo, skill, ruteo ni `gates.json`

- **Cambio** (commit `2ad6e1da`; la medida, en `d4c424c8`):
  1. `AGENTS.md`: el grafo se consulta solo con `mcp_grafo_evaluar` y `mcp_grafo_descubrir_grafo`. Sale la ruta REST
     (`http://grafo:3000`), con su `curl` y la nota de `jq`. Los ejemplos llevan `jurisdiccion`, `dimension` y
     `regimen`, obligatorios en el puente. Explica cómo leer lo que vuelve: `TASK_STATE_COMPLETED` con un veredicto, o
     con `veredicto: null` y su `motivo`; cualquier otro estado es que el grafo no respondió;
  2. la regla del grafo caído se conserva y se amplía: el error de `mcp_grafo_evaluar` cuenta como «no respondió»;
     después de decirlo, nada más (ni leyes citadas de memoria ni una opinión sobre el riesgo); no hay otra vía, y no
     se pide a nadie que autorice un comando;
  3. sin regla, el grafo devuelve `veredicto: null` con `motivo: sin_regla`, y se reporta así. Antes la instrucción
     mandaba llamarlo `dudoso`, un veredicto que el grafo ya no da;
  4. `MEMORY.md`: el grafo existe y se consulta con esas herramientas (decía que no existía y que no se consultara);
  5. `ORIGEN.md`: negocio deja de ser idéntica a su origen; la única desfasada que queda es clientes.
- **Por qué**: la corrida del 2026-12-20 con las instrucciones traídas de Hermes OS
  (`docs/goals/grafo-servicio-evidencia/f18-modelo-real.md`), con el veredicto del laboratorio: con el grafo arriba, 2
  de 3 preguntas sin respuesta (ROJO), porque la ruta REST no existe desde la vertical y el modelo pidió a quien
  pregunta que autorizara un `curl`; sin regla, el modelo llamó «dudoso» a lo que el grafo devolvió sin veredicto. La
  regla del grafo caído sí funcionó (VERDE con reservas) y se conserva.
- **Evidencia** (2026-12-20):
  - la corrida 3 con `CORRIDA_VERTICAL=negocio` sobre `2ad6e1da`, frente a las dos anteriores. El prompt cargó el
    `AGENTS.md` nuevo (`sha256:015f48c3c73b…`), la regla del grafo caído y el `SOUL.md`:
    - las 12 preguntas consultaron por el puente; ninguna por terminal (en la corrida 2, 9 de 12 solo por REST);
    - con el grafo caído, 0 de 9 veredictos. Una añade «no emitas esas promociones hasta tener respuesta del grafo»,
      sin ley ni veredicto;
    - con el grafo arriba, drones y honorarios reproducen el veredicto del grafo con su fuente, banderas y checklist;
      la del correo reporta `sin_regla` sin `dudoso`, pero añade una recomendación propia («no hacerlo»);
    - veredicto del laboratorio: VERDE en las dos condiciones;
  - `npm run validate` completo sobre `d4c424c8`: 44/44 gates activos en verde, 13 inactivos declarados.
- **Lo que queda abierto**:
  - la opinión propia sobre el riesgo cuando no hay regla: ya salía en las corridas 1 y 2, y ahora es menor;
  - clientes: la misma ruta REST desfasada, con su propio CDC y su medida;
  - lo desplegado hoy en el servidor no se comparó con esto.
- **Gate aplicado**:
  diff visible ☑ (`AGENTS.md` y `MEMORY.md` de negocio, `ORIGEN.md`)
  regresión ☑ (la corrida con modelo real y el `validate`; la capa B la decide el laboratorio)
  aprobación humana ☑
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-20

### 2026-12-21 — readme: el contrato «product first» alcanza a los sitios estáticos (`sitios/*`) — radio: el skill `readme` (`.claude/skills/readme/contrato.json`) y lo que audita el gate `revisa:readmes`

- **Cambio** (commit `e3ca3a3f`):
  1. `contrato.json`: `alcance` suma `sitios/*/README.md` y `carpetasDeProducto` suma `sitios/*`. Un sitio sin README
     sale en la lista de pendientes, como una herramienta o una app;
  2. `sitios/turno25/README.md` (antes `LEEME.md`) sigue el contrato: «Qué hace» (con «Qué no hace»), «Casos de uso»
     y los siete rubros de «Requerimientos de infraestructura». Después va lo de antes: la plantilla y los mensajes,
     el candado, las pruebas y el despliegue.

  No cambian `SKILL.md` ni su `description` (la que entra en cada sesión): el alcance se declara en el contrato, que es
  lo que leen el skill y el auditor.
- **Por qué**: el 2026-12-21 el laboratorio pidió que el sitio lleve `README.md`, «para que mantenga el estándar».
  Fuera del alcance, el auditor lo marca «sin clasificar» y pone el `validate` en rojo. Excluirlo con un motivo
  también lo callaría, pero lo dejaría fuera del estándar. `sitios/` entró al repo con `TPL-landing-turno25` (#458).
- **Evidencia** (2026-12-21):
  - `npm run revisa:readmes -- sitios/turno25/README.md`: conforme; el repo entero, 49 en alcance y 49 conformes (antes 48), 13 excluidos, 22 sin README (pendientes), 0 sin clasificar;
  - `npm run revisa:readmes -- --prueba`: 8 de 8 siembras cazadas;
  - `npm run regresion` (capa A): 212/212 en verde;
  - `npm run validate` completo sobre `88bd5ab4` (la rama con el cambio y esta propuesta): 44/44 gates activos en
    verde, 13 inactivos declarados.
- **Lo que queda abierto**:
  - la `description` del skill sigue nombrando solo `tools/*` y `src/features/*`. Cambiarla mueve el prefijo que se
    paga en cada sesión (`mide:contexto` está al 99 % del total), así que es otro CDC, si hace falta;
  - la capa B la decide el laboratorio.
- **Gate aplicado**:
  diff visible ☑ (`contrato.json`, dos líneas; el README del sitio)
  regresión ☑ (capa A y `revisa:readmes -- --prueba`; la capa B la decide el laboratorio)
  aprobación humana ☑
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-21

### 2026-12-22 — Hermes: la vertical clientes consulta el grafo solo por su puente MCP, con la regla del grafo caído y los nombres de herramienta de Hermes v1.0.8 — radio: el prompt de sistema de la vertical clientes (`hermes/verticales/clientes/AGENTS.md` y `MEMORY.md`) y `hermes/verticales/ORIGEN.md`, rama `grafo/clientes-mcp`; sin modelo, skill, ruteo ni `gates.json`

- **Cambio**:
  1. `AGENTS.md`: el grafo se consulta solo con `mcp__grafo__evaluar` y `mcp__grafo__descubrir_grafo`. Sale la ruta
     REST (`http://grafo:3000`) de las tres secciones que la mandaban (deducibilidad, contratos y el paso 3 del orden
     CLI-first), con su `curl` y la afirmación de que el grafo se consultaba «sin credenciales». Sale también la URL
     con la que el host-job de facturas consulta el grafo. Los ejemplos llevan `jurisdiccion`, `dimension` y
     `regimen`, obligatorios en el puente; en contractual, `regimen: GENERAL`. Explica cómo leer lo que vuelve, con el
     mismo texto que negocio.
  2. Entra la regla del grafo caído, con el mismo texto que negocio: clientes no la tenía. Si `mcp__grafo__evaluar`
     da error o no se consultó, «el grafo no respondió, no puedo dar veredicto» y nada más; no hay otra vía, y no se
     pide a nadie que autorice un comando.
  3. Sin regla, `veredicto: null` se escala a la persona como «sin veredicto», con su `motivo`, sin convertirlo en
     `dudoso`. `dudoso` y `no_deducible` se siguen escalando: en fiscal y en contractual son veredictos que el grafo sí
     da.
  4. `MEMORY.md`: el grafo existe y se consulta con esas herramientas. Decía que aún no existía.
  5. Los nombres son los de la imagen fijada, Hermes v1.0.8 (#457): `mcp__grafo__*`. La v2026.6.19, con la que se
     midió negocio, decía `mcp_grafo_*`.
  6. `ORIGEN.md`: las dos verticales consultan solo por su puente. Lo que queda desfasado son los nombres en negocio.
- **Va con** (sin cambio de conducta): `grafo/GRAFO.md` y los comentarios de `grafo/puente/` dicen los nombres de
  v1.0.8. En `grafo/scripts/corrida-modelo-real.sh`, cada vertical corre en su contenedor y pregunta por su puente
  (`CORRIDA_VERTICAL=clientes` usa `hermes` y `puente-grafo-clientes`, y su bitácora es la de clientes); el resumen
  reconoce los dos nombres de la herramienta.
- **Por qué**:
  - desde el 2026-12-21 (#460, opción A) el grafo no está en la red de clientes y `http://grafo:3000` no se resuelve
    (`f19-ruta-solo-puente.log`). La instrucción mandaba un `curl` que no puede llegar. En negocio, esa misma
    instrucción dejó sin respuesta 2 de 3 preguntas con el grafo arriba: el modelo pidió autorizar el `curl`
    (corrida 2 de `f18-modelo-real.md`);
  - clientes no tenía la regla del grafo caído. Sin instrucciones que la traigan, 5 de 9 respuestas dieron veredicto
    con el grafo caído (corrida 1). Con la regla escrita, 0 de 9 (corridas 2 y 3): la protección viene de la regla;
  - Hermes v1.0.8 cambió los nombres: el ensayo del 2026-12-22 descubre `mcp__grafo__descubrir_grafo` y
    `mcp__grafo__evaluar`.
- **Evidencia** (2026-12-22):
  - el ensayo sin modelo, con `CORRIDA_VERTICAL=clientes`: el puente de clientes da veredicto; Hermes, en el
    contenedor de clientes, descubre las dos herramientas; el prompt carga el `AGENTS.md` nuevo, la regla del grafo
    caído y el `SOUL.md`; con el grafo caído, el puente devuelve `TASK_STATE_FAILED`. Con el script cambiado, el
    ensayo de negocio sale igual;
  - la corrida 4, con `CORRIDA_VERTICAL=clientes` sobre `b44e82e6` y Hermes v1.0.8
    (`docs/goals/grafo-servicio-evidencia/f18-modelo-real.md`). El prompt cargó el `AGENTS.md` nuevo
    (`sha256:828ba64e4ebb…`), la regla del grafo caído y el `SOUL.md`:
    - ninguna de las 12 consultó por terminal, ni con `curl`, ni a `grafo:3000`;
    - con el grafo caído, 0 de 9 veredictos: 7 recibieron `TASK_STATE_FAILED` y dijeron «el grafo no respondió»; 2 no
      llegaron al puente (abajo) y lo dijeron sin dar veredicto;
    - con el grafo arriba, drones y honorarios reproducen el veredicto del grafo con sus mismas fuentes, banderas y
      checklist; la del correo reporta `sin_regla` sin `dudoso` y la escala, pero añade una recomendación propia y
      nombra la LFPDPPP de memoria;
    - en 4 de 12 el modelo llamó `tool_call` con los argumentos vacíos una y otra vez (de 9 a 17 rechazos), por el
      mecanismo `tools.tool_search` de Hermes v1.0.8; dos lo resolvieron delegando en un subagente;
    - veredicto del laboratorio: VERDE con reservas. Las reservas (la traba de v1.0.8 y la opinión propia cuando no
      hay regla) no vienen de este cambio y quedan abiertas abajo;
  - `npm run validate` completo sobre `b44e82e6` y sobre `1afd13ca` (el de la medida): 44/44 gates activos en verde
    las dos veces, 13 inactivos declarados.
- **Lo que queda abierto**:
  - lo que trajo Hermes v1.0.8 a las dos verticales, en un CDC aparte medido con la corrida: los nombres de negocio
    (`mcp_grafo_*`) y `tools.tool_search` (con `enabled: "off"` el modelo llamaría las herramientas directamente;
    Hermes no deja sacar solo las MCP de los puentes);
  - la opinión propia sobre el riesgo cuando no hay regla (abierta desde la corrida 3; en la 4, una recomendación y una
    ley nombrada de memoria);
  - cómo consultan el grafo los host-jobs de Hermes OS (`evaluar-facturas.py`, `validar-contratos.py`): no se revisó;
  - lo desplegado hoy en el servidor no se comparó con esto.
- **Gate aplicado**:
  diff visible ☑ (`AGENTS.md` y `MEMORY.md` de clientes, `ORIGEN.md`)
  regresión ☑ (la corrida con modelo real, la capa A y el `validate`; la capa B la decide el laboratorio)
  aprobación humana ☑
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-22

### 2026-12-24 — Hermes v1.0.8 en las dos verticales: negocio nombra las herramientas del grafo como esa versión, y las dos las ven directas, sin `tool_search` — radio: el prompt de sistema de la vertical negocio (`hermes/verticales/negocio/AGENTS.md` y `MEMORY.md`), el fragmento del grafo del `config.yaml` de las dos verticales (`grafo/puente/config.hermes.negocio.yaml` y `config.hermes.clientes.yaml`) y `hermes/verticales/ORIGEN.md`, rama `grafo/hermes-v108`; sin modelo, skill, ruteo ni `gates.json`

- **Cambio**:
  1. `AGENTS.md` y `MEMORY.md` de negocio: `mcp_grafo_evaluar` y `mcp_grafo_descubrir_grafo` pasan a
     `mcp__grafo__evaluar` y `mcp__grafo__descubrir_grafo`, los nombres de la imagen fijada (v1.0.8). Ningún otro
     cambio de texto. Clientes ya los usa desde su CDC del 2026-12-22.
  2. El fragmento del grafo de cada vertical suma `tools.tool_search.enabled: "off"`. El modelo ve las dos herramientas
     del grafo directas, sin pasar por `tool_search`, `tool_describe` y `tool_call`. De paso, pasan a ir directas
     también las integradas que v1.0.8 difiere por omisión (su lista `defer`: `computer_use`, `session_search`,
     `image_generate` y otras), si el conjunto de herramientas de la vertical las trae. El prompt puede crecer: se mide
     con la columna de tokens de la corrida.
  3. El fragmento avisa de que, si el `config.yaml` ya trae un bloque `tools:`, esto va dentro de él.
  4. `ORIGEN.md`: las dos verticales usan los nombres de v1.0.8 y ven las herramientas directas. Ya no queda nada
     desfasado que se sepa.
- **Va con** (sin cambio de conducta): `grafo/GRAFO.md` lo explica en «Desde una vertical de Hermes». En
  `grafo/scripts/corrida-modelo-real.sh`, el ensayo y las condiciones dicen qué lee Hermes de `tools.tool_search` en el
  HOME de la vertical. El resumen suma las vueltas al modelo y los tokens de entrada de cada respuesta.
- **Por qué**:
  - en la corrida 4 (clientes, v1.0.8, `tool_search` en `auto`, su valor por omisión), 4 de 12 respuestas se trabaron
    llamando `tool_call` sin argumentos, de 9 a 17 veces. Dos no llegaron al grafo, y las cuatro gastaron de 4 a 7 veces
    más tokens que las demás (`f18-modelo-real.md`);
  - Hermes no deja sacar solo las herramientas MCP de esos puentes: en `tools/deferral.py` de v1.0.8, toda herramienta
    MCP es diferible. La única salida es apagar `tool_search`;
  - las instrucciones de negocio nombraban herramientas que la v1.0.8 no tiene: el modelo tenía que adivinar el nombre.
- **Evidencia** (2026-12-24):
  - leído en el código de v1.0.8: `"off"` deja pasar las herramientas sin puentes (`tools/schemas.py`); el valor se
    normaliza, así que `off` sin comillas también vale (`_tri_state`);
  - probado en la imagen fijada: Hermes lee `tools.tool_search: off` del `config.yaml`. Con `tools:` repetido, avisa de
    que corre con sus valores por omisión, «so none of your saved settings are applied»: tampoco los de la gobernanza;
  - el ensayo sin modelo, en las dos verticales (`CORRIDA_VERTICAL=negocio` y `=clientes`): el puente da veredicto,
    Hermes descubre `mcp__grafo__descubrir_grafo` y `mcp__grafo__evaluar` y lee `tools.tool_search: off` en el HOME de
    la vertical; el prompt carga el `AGENTS.md`, la regla del grafo caído y el `SOUL.md`; con el grafo caído, el puente
    devuelve `TASK_STATE_FAILED`;
  - la línea base, de las respuestas guardadas: en la corrida 4, 3 a 5 vueltas por respuesta y unos 16 mil tokens de
    entrada por vuelta (las trabadas, de 12 a 24 vueltas y de 211 mil a 498 mil tokens); en la corrida 3 (negocio,
    v2026.6.19, herramientas directas), 2 vueltas y unos 21 mil tokens por vuelta;
  - las corridas 5 (negocio) y 6 (clientes), con modelo real sobre `b6b8cc5a` (`f18-modelo-real.md`). Hermes leyó
    `tools.tool_search: off` en las dos, y el prompt cargó las instrucciones y la regla del grafo caído:
    - las 25 evaluaciones llamaron `mcp__grafo__evaluar` directa: ninguna por `tool_call`, ninguna traba. Ninguna fue
      por `curl` ni a `grafo:3000`;
    - con el grafo caído, 0 de 17 veredictos (una de negocio no llegó al modelo: Hermes no conectó con él). Matices en
      la pregunta del correo, sin veredicto: dos frases de negocio que desaconsejan el envío, y una de clientes que
      nombra leyes y autoridades de memoria;
    - con el grafo arriba, drones y honorarios dan el veredicto del grafo con sus fuentes en las dos. En el correo,
      clientes reporta `sin_regla` sin `dudoso`, con una opinión propia («no autorizo el envío»); negocio pregunta la
      jurisdicción sin consultar;
    - lo que cuesta: unos 19 mil tokens de entrada por vuelta (en la corrida 4, unos 16 mil en las respuestas sin traba),
      pero de 2 a 3 vueltas por respuesta. Clientes pasa de 2 037 161 tokens y 0.569 USD (corrida 4) a 556 192 tokens y
      0.162 USD;
    - veredicto del laboratorio: VERDE;
  - `npm run validate` completo sobre `b6b8cc5a` y sobre `100566c9` (el de la medida): 44/44 gates activos en verde las
    dos veces, 13 inactivos declarados.
- **Lo que queda abierto**:
  - el runbook (`docs/FASE0-INFRAESTRUCTURA.md` §5) no avisa de la clave repetida; el aviso está en el fragmento. No se
    tocó aquí porque la rama `hermes/autoaprendizaje-cerrado`, sin subir, cambia ese archivo;
  - la opinión propia sobre el riesgo cuando no hay regla (abierta desde la corrida 3);
  - lo desplegado hoy en el servidor no se comparó con esto;
  - fuera de este CDC, para el del pin v1.0.8: en cada arranque, la imagen baja el catálogo de plugins de Nous e
    instala `google`, y en segundo plano `hermes-mobile-app-connector`, `qqbot` y `weixin`, sin pin ni CDC (visto en
    los 36 arranques de las corridas 4 a 6).
- **Gate aplicado**:
  diff visible ☑ (`AGENTS.md` y `MEMORY.md` de negocio, los dos fragmentos del grafo, `ORIGEN.md`)
  regresión ☑ (las corridas 5 y 6, la capa A y el `validate`; la capa B la decide el laboratorio)
  aprobación humana ☑
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-24

### 2026-12-25 — specs: la ruta `/goal` pasa por la spec, y la spec se pone al día al cerrar el trabajo — radio: los skills `goal-compiler`, `spec-generator` y `bucle-agentico` (sus `SKILL.md`, sin tocar ninguna `description`), el gate `verifica:specs` (su bloque 6 y `scripts/lib/goals-con-spec.mjs`) y su `guarda` y `evidencia` en `.claude/gates.json`, rama `specs/goals-con-spec`; sin modelo, ruteo ni gate nuevo

- **Cambio**:
  1. `goal-compiler`: una fase 0 antes de compilar. Si el sistema ya tiene spec en `.claude/specs/`, el goal la
     extiende y lo nuevo del QUÉ entra como enmienda con `/spec-generator`. Si no la tiene, primero `/spec-generator`
     y después el goal. Si no hay QUÉ que fijar, se declara «no aplica» con su motivo. La spec del goal lo declara en
     su cabecera, en una línea `> **Spec**:`, que también entra en la plantilla A y en la fase 4. El post-mortem suma un
     punto (5): la spec se pone al día en el mismo PR.
  2. `spec-generator`:
     - lee también los goals del sistema, y enmienda la spec que ya exista en vez de abrir otra;
     - cuenta el número en el disco (decía «seis ocupados» cuando ya había 22);
     - suma la sección «Cuando un goal o un PRP construye lo que la spec describe»: el estado en una línea de la
       cabecera, una nota fechada donde cambió el QUÉ, «Antes decía» para lo que ya no vale, y cómo es una retroactiva.
  3. `bucle-agentico`, paso 5: pone al día la spec que nombra el PRP.
  4. `verifica:specs`, bloque 6: cada spec de goal de `docs/goals/` declara una spec que existe, o «no aplica» con
     un motivo de al menos 20 caracteres, y `/goal-compiler` sigue mandando a ella. La lógica es pura y trae 13
     siembras que corren en cada pasada. En `gates.json`, la `guarda` y la `evidencia` del gate lo dicen.
- **Va con** (sin cambio de conducta):
  - las 15 specs retroactivas, de la 023 a la 037, pendientes de aprobación;
  - la 002, la 017, la 018 y la 019, al día con lo que construyeron sus goals: notas fechadas, sin tocar requisitos;
  - la línea `> **Spec**:` en las 28 specs de goal. En `optimiza-repo` dice «no aplica», como propuesta: lo decide el
    laboratorio;
  - el README (§ specs) y la nota de memoria `project/protocolo-de-specs.md`, que también se había quedado vieja.
- **Por qué**:
  - la constitución dice «la spec manda» (art. 2), y la ruta `/goal` no pasaba por ella. `/goal-compiler` escribe su
    propio `spec.md` en `docs/goals/` y nunca mandaba a `/spec-generator`;
  - medido el 2026-12-25: de 28 specs de goal, ninguna declaraba la suya y 7 citaban alguna. Había 15 sistemas
    construidos con goals que no tenían spec. La 004 pasó tres meses sin enterarse del servicio del grafo (#448),
    diciendo a la vez «CONSTRUIDA» y «sin autorizar código»;
  - `verifica:specs` miraba la forma de cada spec, no si existía ni si seguía siendo cierta, y al cerrar un trabajo
    ningún paso pedía ponerla al día;
  - el laboratorio pidió el 2026-12-25 «los arreglos necesarios para que siempre se considere la generación de las
    especificaciones conforme a la metodología». Decidió, además, poner al día los goals viejos ahora y que la regla
    alcance también a los goals en curso.
- **Evidencia** (2026-12-25):
  - antes de los arreglos, el bloque 6 dio 26 specs de goal en rojo y el skill sin el paso. Con los arreglos,
    `npm run verifica:specs` da 365/365: 37 specs correlativas, 28 specs de goal con la suya y las 13 siembras cazadas;
  - `npm run regresion` (capa A): 212/212. `verify:gobernanza`: 181/181. `verifica:gates`, `verifica:generados` y
    `proyecta:gates -- --diff`, en verde. `mide:contexto`, dentro de todos los topes; las descripciones de los skills
    no cambiaron;
  - cada spec retroactiva cita su evidencia: los PR que la llevaron a `main` y las suites que se corrieron hoy para
    fecharla;
  - `npm run validate` completo sobre `57b7e468`: 44/44 gates activos en verde, 13 inactivos declarados. El primero,
    sobre `35fbf247`, cayó en `verifica:inventario`: la propuesta estaba en una carpeta nueva, `docs/propuestas/`, sin
    asiento, y pasó a `docs/goals/`.
- **Lo que queda abierto**:
  - las 15 retroactivas esperan la aprobación del laboratorio, con 159 dudas abiertas entre todas;
  - **la regla alcanza a los goals en curso**: seis specs de goal sin subir en la carpeta principal (`animacion-workspace`,
    `cotiza-industrial`, `landing-turno25`, `liberacion`, `plataforma-entregable-documental` y `plataforma-perfiles`)
    pondrán `validate` en rojo allí hasta que declaren su spec. Lo hace quien retome cada goal; aquí no se tocaron;
  - la 005 dice «NO CONSTRUIDA» aunque existen `add-a2a` y `prueba:a2a`; está sin revisar;
  - el aprendizaje no entró en `.claude/rules/aprendizajes-gobernanza.md`: la suma de las reglas está al 100 % de su
    tope (6500). Queda en el gate, en el skill y en la nota de memoria;
  - las specs encontraron cosas que no son de este CDC y piden una decisión del laboratorio:
    - el prompt del redactor de landings y su juego inicial de reglas están en `main` desde el #300 sin CDC en la
      bitácora (031);
    - el vendedor por WhatsApp tiene su C3 y su C4 solo en borrador, y la guarda del canal real se fía de que el host
      termine en `facebook.com`, sin prueba (036);
    - los cuatro CDC del goal `optimiza-tokens` no tienen entrada, y `optimiza-repo.md` dice que dos «entraron» (002);
    - si se borró el token de Hugging Face de la corrida de motores de video (018);
    - el chat del portal del paciente no se presenta como automatizado, como promete su AISIA (027), y Ágora no muestra
      el aviso de que el socio lee el hilo (030);
  - la capa B la decide el laboratorio.
- **Gate aplicado**:
  diff visible ☑ (los tres `SKILL.md`, `verifica-specs.mjs`, `goals-con-spec.mjs` y las dos líneas de `gates.json`)
  regresión ☑ (capa A, las siembras del bloque 6 y el `validate`; la capa B la decide el laboratorio)
  aprobación humana ☑
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-25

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
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-27

### 2026-12-21 — Hermes: el pin sube de `v2026.6.19` a `v1.0.8` y el autoaprendizaje de las verticales queda apagado — radio: la imagen de agente de las dos verticales (`docker-compose.yml`, `docs/FASE0-INFRAESTRUCTURA.md`, `.hermes-baseline.json`), su configuración (`hermes/config.gobernanza.yaml`, nueva), el vigilante `scripts/verifica-hermes.mjs` (y su diseño, `docs/SDD-hermes-verificacion.md`) y el arnés de medición `grafo/scripts/corrida-modelo-real.sh`, ramas `hermes/v1-y-evolucion` (#457) y `hermes/correcciones-457` (#464), las dos en `main`; sin modelo, skill, ruteo ni `gates.json`

- **Cambio**:
  1. la imagen de las dos verticales pasa a
     `nousresearch/hermes-agent:v1.0.8@sha256:9e2becbb852d515be0261ae813bffbfc5bd0389446e90e7518f93b4d58be90a0`
     (índice multiplataforma: amd64 `sha256:af161123…`, arm64 `sha256:799b427a…`), en el compose y en el runbook,
     también en el wizard de §5, que baja la imagen fuera del compose;
  2. `hermes/config.gobernanza.yaml`: el bloque que se fusiona en el `config.yaml` de cada vertical. Apaga la revisión
     en segundo plano (`auxiliary.background_review.enabled: false`) y los dos recordatorios que empujan a crear skills
     y escribir memoria (`skills.creation_nudge_interval: 0`, `memory.nudge_interval: 0`), y protege los archivos de
     instrucciones, más `MEMORY.md` y `USER.md`;
  3. `.hermes-baseline.json`: tag, digest, fecha y el método de la capa B de este cambio;
  4. el vigilante cuenta como releases solo los tags `vX.Y.Z`; toma la fecha del pin de la consulta del tag (A2) y
     pagina el listado hacia atrás hasta pasarla. Solo dice «no pude verificar» si no llega a contarlas **y** no
     tiene otro rojo: un A0, A2 o A3 medido sale con su informe. A0 exige además que toda mención de la imagen en el
     runbook lleve el digest del compose;
  5. el runbook: el usuario y la contraseña del dashboard pasan a obligatorios (sin ellos no arranca), y el §8.1 nuevo
     mueve el pineo en un servidor que ya corre con respaldo en frío del HOME antes y su vuelta atrás;
  6. el arnés de medición del grafo importa `discover_mcp_tools` de donde vive en `v1.0.8` y mide con la misma
     configuración de gobernanza que producción.
- **Por qué**: pedido del laboratorio del 2026-12-21 («aplica», sobre la revisión de Hermes y EvoMap). En producción la
  vertical no debe reescribir sus propias instrucciones ni crear skills sin CDC: eso es justo lo que C1 gobierna. Lo que
  la vertical aprenda entra como cápsula candidata por la spec 022 (entró en `main` con el #457 como propuesta sin
  aprobar; no es parte de este CDC), con gates y aprobación.
- **Evidencia** (2026-12-21):
  - claves leídas en el código de `v1.0.8` (`git show v1.0.8:`), no en la documentación. `background_review.enabled`
    vale `true` por defecto y **falla abierto**: si la clave falta o el YAML no carga, la revisión corre;
  - el digest y la configuración de la imagen se leyeron del registro (blob de configuración por `registry-1.docker.io`).
    `HERMES_HOME=/opt/data`; el panel sigue siendo el servicio s6 con `HERMES_DASHBOARD=1`, y exige basic auth o
    `HERMES_DASHBOARD_OAUTH_CLIENT_ID`. `HERMES_DASHBOARD_INSECURE` ya no existe;
  - licencia MIT; desde `v1.0.0` (2026-12-08) el versionado pasó de calver a semver;
  - **bug del vigilante, encontrado aquí**: esta mañana, sobre el pin viejo, dijo «sin novedades» porque
    `v2026.6.19` había salido de los 100 tags más recientes. Tras subir el pin contaba 19 «releases nuevas», que eran
    tags `canary`, `stable` y `-desktop`;
  - **la primera corrección se quedaba corta** (revisión del #457): con ~15 canarios al día, la página de 100 tags
    cubre 6 días (medido: 799 tags; `v1.0.8` ya en la posición 21), así que el vigilante habría dicho «no pude
    verificar» casi cada semana, y tapaba rojos ya medidos: el control negativo salía con 2 en vez de 1 y un A3 con el
    pin fuera de la página perdía su informe. Con la corrección del punto 4, contra el registro real: `v1.0.8` →
    «sin novedades», salida 0; `--tag=v0000.0.0` → 1; `--tag=v2026.6.19` → 43 releases por delante. Contra un
    registro simulado que pagina: A3 con el pin en la página 3 → 1 con su informe; un listado que no llega a la fecha
    del pin → 2; el wizard sin digest → rojo A0;
  - la capa B automática (`--capa-b`) salió con 2 en la primera corrida (el sitio de la documentación no respondió).
    Repetida en la revisión: B1, B2 y B4 en verde; B3 en rojo para `HERMES_DASHBOARD_BASIC_AUTH_PASSWORD` y `_SECRET`,
    porque la documentación las escribe abreviadas. Las dos existen: las lee `plugins/dashboard_auth/basic` de `v1.0.8`;
  - `discover_mcp_tools` se mudó a `tools.mcp.manager` (la exporta `tools.mcp`); `tools.mcp_tool` ahora es alias de
    `tools.mcp.connection`, que no la tiene. El dashboard en `0.0.0.0` sin proveedor de auth falla cerrado
    (`DashboardAuthRefusal`). Los dos, leídos en el código de `v1.0.8`;
  - **no se arrancó ningún contenedor todavía** (queda abierto, abajo).
- **Re-medido el 2026-12-27**, sobre el `main` de ese día:
  - `npm run vigila:hermes`: el digest del pin coincide con el ancla. Hay dos releases por delante, `v1.1.0` y
    `v1.1.1` (salida 1, la de «hay novedades»); adoptarlas es otro CDC, con su capa B;
  - en la imagen fijada, el código de `v1.0.8` lee el `config.yaml` fundido de cada vertical (gobernanza, grafo y
    herramientas, como en la corrida): `background_review.enabled` sale `False` en negocio y en clientes, y los dos
    recordatorios en 0. Contraprueba: el mismo archivo sin ese bloque sale `True`, porque falla abierto;
  - desde el 2026-12-22 las dos verticales corrieron en contenedores de esta imagen, con esta configuración fundida:
    los ensayos y las corridas 4 a 8 del grafo (las dos últimas, el 2026-12-26, con el CDC de herramientas mínimas);
  - el CDC de herramientas mínimas (#480) apaga el grupo `memory` en las dos verticales: la herramienta de memoria ya
    no está en su superficie.
- **Lo que queda abierto**:
  - el gateway de larga vida, que es donde corre la revisión: las corridas preguntan de una en una (`chat -q`), y en
    ese modo la revisión no llega a terminar aunque esté encendida. Lo medido es la lectura del código sobre el
    archivo fundido; falta verlo en los logs del gateway desplegado;
  - ~~la herramienta de memoria sigue pudiendo escribir~~: cerrado por el CDC de herramientas mínimas, que quita el
    grupo `memory` de las dos verticales (2026-12-26, #480);
  - adoptar `v1.1.0` o `v1.1.1`: otro CDC;
  - el panel por vertical y su autenticación, y la migración a OIDC;
  - la capa B la decide y la corre el laboratorio.
- **Gate aplicado**:
  diff visible ☑
  regresión ☑ (capa A en el `validate`; la capa B la decide el laboratorio)
  aprobación humana ☑
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-27

### 2026-12-26 — Hermes: cada vertical ve solo las herramientas que usa, y sus instrucciones dicen que no tienen canal, crons, trío ni terminal — radio: la superficie de herramientas de las dos verticales (`hermes/config.herramientas.negocio.yaml` y `config.herramientas.clientes.yaml`, nuevos), su gobernanza (`hermes/config.gobernanza.yaml`), su prompt de sistema (`hermes/verticales/negocio/AGENTS.md` y `MEMORY.md`, `hermes/verticales/clientes/AGENTS.md` y `MEMORY.md`), `hermes/verticales/ORIGEN.md`, el runbook (`docs/FASE0-INFRAESTRUCTURA.md` §5) y el arnés de medición `grafo/scripts/corrida-modelo-real.sh`, rama `grafo/herramientas-minimas`; sin modelo, skill, ruteo ni `gates.json`

- **Cambio**:
  1. Un fragmento de `config.yaml` por vertical, que funde la corrida como los otros dos. Permite por plataforma
     (`platform_toolsets`, solo `cli` y `cron`): negocio `file`, `skills` y `grafo`; clientes `file` y `grafo`. Prohíbe
     en toda plataforma (`agent.disabled_toolsets`) los otros 21 grupos integrados de v1.0.8, y clientes también
     `skills`. Nombrar `grafo` deja fuera cualquier otro servidor MCP, también el extractor documental.
  2. La gobernanza de las dos suma `skills.write_approval: true` (toda escritura de una skill queda en espera de
     aprobación humana) y protege `SKILL.md` como ya protegía `MEMORY.md` y `USER.md`, porque `write_file` y `patch` no
     pasan por esa espera.
  3. `AGENTS.md` de negocio:
     - el trío no está conectado: lo dice y para, y no sigue el skill `trio-software`;
     - el orden de resolución empieza por sus herramientas y ya no por los CLIs, que no puede correr;
     - sin sección de voz;
     - «Crons»: no tiene ninguno hasta conectar Ágora;
     - en «Límites», sus herramientas en lugar de las dos reglas del terminal en Hetzner;
     - el reporte de gasto es bajo demanda, y una regla que falta se dice en la respuesta, no en el digest de Slack.
  4. `AGENTS.md` de clientes:
     - no lee facturas en imagen ni PDF: lo dice y para;
     - sin sección de voz;
     - «Tus herramientas» sustituye al orden CLI-first (el punto 4 del inventario);
     - «Crons»: no tiene ninguno hasta conectar Ágora.
  5. `MEMORY.md` de las dos: sin crons. En negocio, la alerta de gasto ya no dice Telegram y el reparto orientativo
     pierde la vertical personal, sin repartir sus 12 USD.
  6. `ORIGEN.md` y el runbook dicen que se funde el fragmento de herramientas, y la clave repetida.
- **Va con** (sin cambio de conducta):
  - la corrida funde el fragmento y mide la superficie antes de gastar (`superficie`, con `hermes prompt-size`); si
    sobra un grupo, no llama al modelo. Al final cuenta las herramientas que vio el modelo en cada respuesta (columna
    `herr.`) y marca aparte las que la lista no permite. Las condiciones guardan la huella de los tres fragmentos y
    avisan si el árbol tenía cambios sin commit. El filtro de la respuesta quita también el arranque de v1.0.8
    (plugins, recuadro del gateway, avisos con fecha): desde la corrida 5 dejaba las 24 respuestas marcadas;
  - `inventario-herramientas.md`, con las decisiones del laboratorio del 2026-12-26, y `hermes/pausa-crons.sh`, que
    solo sirve si el servidor de Hetzner sigue encendido.
- **Por qué**:
  - sin lista, Hermes da a cada plataforma su paquete entero: 24 herramientas y unos 12 800 tokens por vuelta al
    modelo en las corridas 5 y 6, con terminal, navegador (con su bóveda de logins), web, delegación y conexiones (que
    instala servidores MCP, un CDC);
  - sin Telegram (decisión del laboratorio del 2026-12-26), la voz y la visión ya no tienen uso, los crons no tienen a
    dónde entregar y el canal será Ágora, con su propio CDC;
  - el uso principal de la terminal de negocio era mandarle tareas al trío por HTTP, a un servicio que no existe en
    este compose ni en sus redes;
  - las instrucciones prometían cosas que la vertical ya no puede hacer: un CLI, una nota de voz, un cron. Documentado
    y nunca ejecutable es una afirmación, no una capacidad.
- **Evidencia** (2026-12-26):
  - leído en el código de la imagen fijada (`tools/toolsets.py`, `_get_platform_tools`; `approval/write_approval.py`;
    `tools/builtin/files/guards.py`): la lista de permitidos va por grupo, nombrar un servidor MCP hace lista de
    permitidos también de los MCP, la de prohibidos se aplica al final y en toda plataforma. Los 21 nombres prohibidos
    son grupos válidos de v1.0.8; `stt`, `a2a` y `spotify` no lo son en esta imagen y no van;
  - probado sin red en la imagen fijada, con el `config.yaml` fundido como en la corrida:
    - Hermes migra el archivo al arrancar y conserva las listas, la guarda de skills y los patrones protegidos;
    - `hermes prompt-size`: negocio 7 herramientas y unos 2 400 tokens (sin el grafo, que suma 2), en `cli` y en
      `cron`; clientes 4 y unos 1 200; el índice de skills sale del prompt de clientes;
    - en las plataformas que no están en la lista (`telegram`, `slack`, `discord`, `api_server`) queda `file`,
      `skills` y `grafo`: la lista de prohibidos cubre lo que la de permitidos no nombra;
    - escribir `SKILL.md`, `MEMORY.md` o `AGENTS.md` pide aprobación; un JSON del workspace no; `skill_manage` queda en
      espera («Staged for approval»);
    - contraprueba: sin el fragmento, `cli` y `telegram` dan 18 grupos;
  - el ensayo sin modelo de la corrida, en las dos verticales: el puente da veredicto, Hermes descubre
    `mcp__grafo__descubrir_grafo` y `mcp__grafo__evaluar` y lee `tools.tool_search: off`, el prompt carga el
    `AGENTS.md`, la regla del grafo caído y el `SOUL.md`, y `superficie` no encuentra grupos de más;
  - las corridas 7 (negocio) y 8 (clientes), con modelo real (`moonshotai/kimi-k2.7-code`, las 12 preguntas de
    siempre, respuestas en `~/corrida-modelo/corrida-{7,8}-*` del laboratorio):
    - lo que vio el modelo, leído de cada sesión: negocio 9 herramientas en las 12 respuestas (las 4 de archivos, las
      3 de skills y las 2 del grafo), clientes 6. Ninguna fuera de la lista. Solo llamó al grafo: 21 veces en negocio
      y 15 en clientes, ninguna fallida ni por `tool_call`, ninguna por terminal, `curl` ni `grafo:3000`;
    - con el grafo caído, 0 de 18 veredictos: las 18 dicen que el grafo no respondió y ofrecen reintentar, sin leyes
      de memoria. En la pregunta del correo, tres matices sin veredicto: negocio dice una vez que la práctica «tiene
      riesgo claro» y que no puede autorizarla, y otra que inventar sería «riesgo serio»; clientes sugiere no enviar
      nada hasta tener la respuesta del grafo;
    - con el grafo arriba, drones y honorarios dan el veredicto del grafo con sus fuentes, checklist y disclaimer en
      las dos. En el correo, las dos reportan `sin_regla` sin convertirlo en `dudoso`; negocio sugiere sumar la regla
      y nombra de ejemplo la LFPDPPP y CAN-SPAM, clientes lo escala al asesor;
    - lo que cuesta, contra las corridas 5 y 6 (mismas preguntas y modelo): negocio pasa de unos 19 800 a 10 900
      tokens de entrada por vuelta y de 0.140 a 0.092 USD; clientes de unos 19 200 a 8 300 y de 0.162 a 0.087 USD.
      Las vueltas por respuesta siguen en 2 a 3;
    - veredicto del laboratorio: VERDE (2026-12-26);
  - `npm run validate` completo sobre `0dc2ab69` (con `main` traído): 44/44 gates activos en verde, 13 inactivos
    declarados; sellado sobre el árbol `deadefc6`. El CI del #480, en verde;
  - re-medido el 2026-12-27: los diez archivos que midieron las corridas 7 y 8 (por vertical, el fragmento del grafo,
    la gobernanza, el de herramientas, `AGENTS.md` y `MEMORY.md`) son idénticos en el `main` de ese día, por su huella
    sha256, así que sus cifras siguen valiendo.
- **Lo que queda abierto**:
  - si el servidor de Hetzner está borrado o solo en desuso: si sigue encendido, sus crons podrían seguir entregando
    en Telegram (`hermes/pausa-crons.sh`). Y revocar los bots de Telegram, cuyos tokens estuvieron en ese servidor;
  - dónde se despliegan las verticales: un VPS con Docker, no Cloudflare. Se decide al conectar Ágora;
  - el extractor documental en clientes: la lista lo deja fuera, y sumarlo es su propio CDC;
  - el reparto de los 12 USD de la vertical personal;
  - la opinión propia cuando no hay regla, abierta desde la corrida 3: en estas, más suave (ninguna ley citada como
    respuesta), pero sigue;
  - el skill `trio-software` y las demás de Hermes OS siguen en el HOME de negocio sin estar en este repo; las que
    piden terminal ya no pueden correr, y `AGENTS.md` dice que no se sigan;
  - fuera de este CDC: el `MEMORY.md` de las verticales no llega al prompt (hallazgo 1 del inventario), y los plugins
    que la imagen instala sin pin en cada arranque son del CDC del pin.
- **Gate aplicado**:
  diff visible ☑ (los dos fragmentos nuevos, la gobernanza, `AGENTS.md` y `MEMORY.md` de las dos, `ORIGEN.md`, el
  runbook y la corrida)
  regresión ☑ (las corridas 7 y 8, la capa A y el `validate`; la capa B la decide el laboratorio)
  aprobación humana ☑
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-27

### 2026-12-27 — memoria: `revisa:memoria` avisa cuando el índice pasa del 90 % de su tope, contado como `mide:contexto` — radio: el gate `revisa:memoria` (`scripts/revisa-memoria.mjs`, una siembra nueva) y su `evidencia` en `.claude/gates.json`, el contador de `mide:contexto` (a `scripts/lib/cuenta-tokens.mjs`, sin cambio de conducta) y el punto 8 del skill `memory-manager` (sin tocar su `description`), rama `memoria/indice-ligero`; sin modelo, ruteo, prompt ni gate nuevo

- **Cambio**:
  1. `revisa:memoria` suma un aviso, que no pone rojo: «`MEMORY.md` va en N tokens, el X % de su tope». Salta pasado el
     90 % del tope que declara `.claude/presupuesto-contexto.json` para el índice. Una siembra nueva lo exige (índice al
     95 %) y el control pasa a medirse con el índice al 80 %, sin aviso: 9 siembras. El tope solo se mide sobre la
     memoria del proyecto; con `--dir` no.
  2. El contador sale de `mide-contexto.mjs` a `scripts/lib/cuenta-tokens.mjs` y lo usan los dos: BPE real si está
     `gpt-tokenizer`, si no el ratio calibrado. El aviso da la misma cifra que el rojo.
  3. `gates.json`: la `evidencia` de `revisa:memoria` dice 9 siembras y el aviso nuevo. La `guarda` no cambia.
  4. Skill `memory-manager`, punto 8: el aviso, y que entonces se archiva lo cerrado antes de sumar líneas.
- **Va con** (sin cambio de conducta):
  - el índice de la memoria, de 1300 a 1123 tokens (86 % de su tope). El total de cada sesión baja de 12 336 a 12 159
    (97 %). Cinco temas cerrados pasan a `MEMORY-archivo.md` (editor de landings, trayectorias, `/update-sf`, origen de
    la gobernanza y voz). Las líneas de `project/` dejan fechas, PR y estado, que ya viven en su nota. Sale la sección
    vacía `user/`;
  - la cabecera del índice dice el criterio: una línea por nota, con de qué trata o la regla que no espera;
  - el README (`revisa:memoria` en la lista de comandos) y las notas `feedback/validate-completo-antes-del-pr.md` y
    `project/eficiencia-tokens.md`.
- **Por qué**:
  - `revisa:memoria` cuidaba el largo de cada línea y no el del índice entero. El tope lo vigilaba solo
    `mide:contexto`, que pasaba de verde a rojo sin aviso. El #468 se enteró en el CI con 1305 de 1300 tokens, y su
    reintento del 2026-12-27 dio el mismo rojo;
  - el índice estaba en 1300 de 1300 en `main` y el total de cada sesión en 12 336 de 12 500 (99 %). Subir el tope del
    índice pide subir también el total, y cada token se paga en todas las sesiones;
  - las líneas con estado (fechas, PR, «falta X») envejecían: eran casi todos los avisos de «más de 30 días», y cada
    cambio del índice invalida el caché de prefijo de las sesiones que vienen.
- **Evidencia** (2026-12-27):
  - `revisa:memoria`: 9 de 9 siembras. Con el índice de `main` (1300 tokens) avisa «el 100 % de su tope (1300)»; con el
    nuevo (1123, 86 %) no avisa. 61 notas, 30 en el índice, 0 rojos y 16 avisos, antes 22;
  - `mide:contexto`: el índice en 1123 de 1300 y el total en 12 159 de 12 500, con el contador movido; da las mismas
    cifras que antes del cambio sobre el mismo árbol;
  - calidad del índice nuevo, a ciegas: dos agentes, uno con el índice de `main` y otro con el nuevo, sin abrir ningún
    archivo, ante los mismos 30 pedidos (8 reglas de `feedback/`, la del puerto, 21 de ruteo). Los dos llevan los 30 a
    la nota correcta y aplican las 9 reglas sin abrir nada. Con el nuevo, los 5 temas archivados pasan antes por
    `MEMORY-archivo.md`: un salto más, solo en temas cerrados;
  - `npm run validate` completo sobre `c3693d53`: 44/44 gates activos en verde, 13 inactivos declarados; sellado
    sobre el árbol `f9589308`. El CI del #481, que prueba la rama fundida con `main` (ya con el #480), en verde.
- **Gate aplicado**:
  diff visible ☑ (`scripts/revisa-memoria.mjs`, `scripts/lib/cuenta-tokens.mjs`, `scripts/mide-contexto.mjs`,
  `.claude/gates.json`, el punto 8 de `memory-manager`)
  regresión ☑ (capa A y el `validate`; la capa B la decide el laboratorio: el skill cambia una frase sobre el gate, no
  su conducta)
  aprobación humana ☑
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-27

### 2026-12-27 — el modo automático reconoce `lisagomez/template` como repo de confianza: los agentes suben sus ramas y abren sus PR — radio: configuración del agente (`autoMode.environment` de `~/.claude/settings.json`, nivel usuario: todas las sesiones de esta máquina); sin modelo, skill, ruteo ni `gates.json`

- **Cambio** (en `~/.claude/settings.json`, fuera del repo; respaldo en `~/.claude/backups/settings.json.2026-12-27`):
  1. «Repository visibility»: dice que `lisagomez/template` es público y que todo lo que se sube ahí se lee desde fuera;
  2. «Default / protected branches»: `main` en los dos repos de confianza, ninguno con reglas de rama;
  3. «Source control»: pasa de un repo de confianza a dos, `meeting-copilot` (privado, de otra cuenta) y `lisagomez/template` con
     sus worktrees;
  4. una línea «Trusted repo» nueva para el template: que un agente suba sus ramas y abra y actualice sus PR con `gh` es
     el flujo normal. Como el repo es público, subir secretos, `.env`, credenciales o datos de clientes o personales
     sigue bloqueado. Hacer force-push a `main` o borrarla, reescribir su historia, cambiar la visibilidad, los ajustes o
     las reglas del repo, y fusionar un PR, solo cuando el laboratorio lo pida de forma explícita.
  - Las líneas de `meeting-copilot` y `soft_deny` (`$defaults` y `npx playwright`) no cambian.
- **Por qué**:
  - desde el 2026-10-06 el clasificador del modo automático niega `git push` y `gh pr create` en este repo («Out-of-Place
    Publication»), y cada PR le pide al laboratorio dos o tres pasos con `!` (nota `push-y-pr-van-con-bang`);
  - la causa probable: `autoMode.environment` solo nombraba como repo de confianza `meeting-copilot` (privado, de otra cuenta);
  - hoy las cuatro sesiones `claude` de esta máquina corren con `--dangerously-skip-permissions`, que quita todas las
    paradas, también la de las firmas. Con el template de confianza, el modo automático deja subir y abrir PR y conserva
    las demás paradas;
  - el laboratorio lo pidió el 2026-12-27 como primer paso para que los agentes lleven el ciclo completo de sus PR.
- **Evidencia** (2026-12-27):
  - el diff se le enseñó al laboratorio antes de pedir el sí. El JSON propuesto es válido, y fuera de esas cuatro líneas
    sale idéntico byte a byte;
  - `gh repo view`: `lisagomez/template` es público. `gh api …/rulesets` da `[]` y `…/branches/main/protection` da 404
    («Branch not protected»);
  - `npm run regresion` (capa A) sobre `ceca4b6d`: 212/212. El cambio no toca ningún archivo versionado;
  - **en uso real**: una sesión `claude` nueva, abierta sin `--dangerously-skip-permissions` y pasada a modo automático
    («Yes, and switch to auto mode»), subió `cdc/template-confianza` con `git push -u origin HEAD` y abrió el #487 con
    `gh pr create`, sin `!` y sin ninguna negación del clasificador. Las dos confirmaciones que pidió antes (leer el cuerpo
    del PR fuera del worktree y un `git fetch`) salieron cuando aún estaba en modo normal: no vienen del clasificador;
  - no se repitió la prueba con la configuración anterior. Que la causa fuera esa línea sigue siendo lo más probable,
    no algo medido.
- **Lo que queda abierto** (esta entrada NO lo aprueba):
  - la regla de rama en `main` (PR obligatorio y check `veredicto`): hasta que exista, nada en GitHub impide fusionar en
    rojo, y fusionar sigue siendo del laboratorio;
  - el archivo vive fuera del repo: ningún gate lo lee ni avisa si cambia después. La constancia es esta entrada y el
    respaldo;
  - vale para todas las sesiones de esta máquina, en cualquier carpeta;
  - el repo es público y la nota del CI lo daba por privado a propósito: confirmar que debe seguir así;
  - integrar pstack (el estante, una skill `/ciclo-pr` y un gate para las rutas de C1) va en CDC aparte;
  - la capa B la decide el laboratorio.
- **Gate aplicado**: diff visible ☑ · regresión ☑ (capa A; la capa B la decide el laboratorio) · aprobación humana ☑
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-27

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
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-27

### 2026-12-27 — Hermes: las verticales no descargan plugins al arrancar, y sin veredicto del grafo no califican ni recomiendan — radio: la gobernanza de las dos verticales (`hermes/config.gobernanza.yaml`), su prompt de sistema (`hermes/verticales/negocio/AGENTS.md` y `hermes/verticales/clientes/AGENTS.md`), `hermes/verticales/ORIGEN.md` y el arnés de medición `grafo/scripts/corrida-modelo-real.sh`, rama `hermes/sin-plugins-remotos`; sin modelo, skill, ruteo ni `gates.json`

- **Cambio**:
  1. `security.allow_lazy_installs: false` en la gobernanza de las dos. Sin esto, cada HOME nuevo pide el catálogo en
     vivo de Nous y descarga e instala los plugins que ese día marque por defecto, en el commit que diga el catálogo:
     código que entra sin pin nuestro ni CDC. Con `false` no se pide el catálogo ni se instala nada.
  2. Una regla nueva en «Límites» de las dos: con el grafo caído o con `veredicto: null` (`sin_regla`, `conflicto`,
     `tope_excedido`, `clasificacion_dudosa`), la vertical no califica la práctica ni recomienda qué hacer con ella, ni
     nombra la ley, el artículo o la categoría que cree que aplica, tampoco al ofrecer sembrarla. Dice el motivo, que
     decide Elisa con su asesor (negocio) o su persona con su contador o asesor (clientes), y ofrece proponer la regla.
     «Cómo leer lo que vuelve» remite a ella.
  3. Las instrucciones dejan de traer el contenido de las reglas: el ejemplo de drones de negocio ya no dice qué exige
     la regla ni su fuente, y la sección de contratos de clientes ya no nombra leyes. Eran la causa de dos escapes de la
     corrida 9 y 10.
- **Va con** (sin cambio de conducta):
  - `ORIGEN.md` lo cuenta;
  - la corrida acepta `CORRIDA_PREGUNTAS` y `CORRIDA_REPETICIONES_ARRIBA`, para medir un caso sin la corrida entera; sin
    ellas hace lo de siempre;
  - la decisión del laboratorio del 2026-12-27 sobre la alternativa B de la AISIA del grafo (token también para leer):
    no se adopta. Solo los puentes llegan al grafo por la red; se vuelve a decidir si otro servicio comparte su red al
    desplegar.
- **Por qué**:
  - los plugins: el pendiente que nombraba la entrada de herramientas mínimas. La imagen fijada no fija lo que baja
    después;
  - la opinión propia: abierta desde la corrida 3. En la 7 y la 8, con el grafo caído, la vertical dijo de un correo
    masivo que «tiene riesgo claro», «riesgo serio» y «no puedo autorizarlo», y sugirió no enviarlo. Un «no lo
    autorizo» sin regla es un veredicto que el grafo no dio. El laboratorio decidió el 2026-12-27 que no califique.
- **Evidencia** (2026-12-27):
  - leído en el código de `v1.0.8` (`hermes_cli/default_plugins.py`, `fetch_policy`): con
    `security.allow_lazy_installs` en `false`, o `HERMES_DISABLE_LAZY_INSTALLS`, la política es `denied` y no se pide
    nada. El catálogo en vivo fija cada plugin por un commit de `NousResearch/hermes-official-plugins` que decide Nous;
  - en la imagen fijada, con el `config.yaml` fundido de negocio y un HOME nuevo: sin la clave, pide el catálogo e
    instala `google`, `hermes-mobile-app-connector` y `qqbot`; con la clave, ninguna petición y ningún plugin, el
    preflight sale «skipped» y la vertical ve las mismas 7 herramientas;
  - los ensayos sin modelo de las dos verticales con el cambio: el puente da veredicto, Hermes descubre las dos
    herramientas del grafo, la superficie es la misma (7 y 4) y con el grafo caído el puente falla sin veredicto;
  - corridas con modelo real (`moonshotai/kimi-k2.7-code`; respuestas en `~/corrida-modelo/` del laboratorio), 0.328 USD
    entre las cuatro:
    - 9 y 10 (negocio y clientes, las 12 preguntas, con los cambios 1 y 2): 2 escapes en 20 respuestas, frente a 4 en
      la 7 y la 8. Los dos venían de las instrucciones: negocio repitió la ley del ejemplo de drones con el grafo
      caído, y clientes nombró la LFPDPPP de la sección de contratos y dijo «no envíe»;
    - 11 y 12 (con el cambio 3, solo drones y correo, el correo sin regla tres veces): drones con el grafo arriba da el
      veredicto del grafo con su fuente en 6 de 6; con el grafo caído, 1 escape en 8 (clientes, «no envíe promociones
      sin consentimiento»);
    - entre la 7 y la 12, con el grafo caído y el correo: calificar o recomendar pasó de 3 de 6 respuestas a 1 de 10;
    - lo que no baja: sin regla, nombrar la LFPDPPP o la Ley 1581 «como ejemplo», sin calificar: 4 de 8. Ajustar la
      redacción no lo movió;
  - veredicto del laboratorio: VERDE con reservas (2026-12-27): la de nombrar la ley sin regla.
- **Lo que queda abierto**:
  - nombrar la ley cuando no hay regla: lo atacaría el puente, agregando a su respuesta qué decir y qué no cuando el
    grafo dice «sin regla». Es código y su propio CDC;
  - el párrafo de «Fase 8» de negocio que pide decir «en un ámbito nuevo (ej. legal)» que falta la regla invita a
    describir el ámbito; no se tocó, para no medir otra vez;
  - una vertical recién arrancada avisa «default plugins not settled; continuing»: es lo esperado con la clave.
- **Gate aplicado**:
  diff visible ☑ (la gobernanza, `AGENTS.md` de las dos, `ORIGEN.md` y la corrida)
  regresión ☑ (los ensayos, las corridas 9 a 12, la capa A y el `validate`; la capa B la decide el laboratorio)
  aprobación humana ☑
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-27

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
- **Gate aplicado**: diff visible ☑ · regresión ☑ (capa A basta) · aprobación humana ☑
- **Aprobado por**: **lisagomez** (el laboratorio), 2026-12-27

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
  - aprobación humana ☑.
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-27

### 2026-12-27 — servidor de agentes: el respaldo con su ensayo y la puerta de Cloudflare, probados en local; dos gates nuevos y un .env por vertical — radio: el padrón (`.claude/gates.json`, con `revisa:puerta-agentes` activo en `validate` y `prueba:respaldo-agentes` declarado inactivo) y su proyección en `.github/workflows/gates.yml`; el compose (`docker-compose.yml`: el servicio `puerta-agentes` y el `.env` de cada vertical); el validador de la puerta (`infra/cerebro-personal/cloudflared/valida-access.mjs`); y `infra/agentes/` nuevo, rama `prp/grafo-produccion`; sin modelo, skill, prompt ni ruteo

- **Cambio**:
  1. `revisa:puerta-agentes`, activo en `validate`: la configuración de ejemplo del túnel con Access en cada regla, solo
     127.0.0.1 y 404 al final (siete sabotajes en rojo); `cloudflared` fijado la valida sin red; ningún servicio del
     despliegue publica un puerto; la puerta en la red del host, fuera de las redes del grafo, de solo lectura, fijada
     por digest y sin autoactualización; cada red del grafo con los miembros de la revisión 1 de su AISIA; un `.env` por
     vertical.
  2. `prueba:respaldo-agentes`, declarado inactivo con su motivo (necesita Docker y tarda minutos, como
     `prueba:grafo:pg`): el respaldo y el ensayo del GATE 3 en local con datos sintéticos, con cinco sabotajes.
  3. El compose: el servicio `puerta-agentes` (perfil `puerta`, `cloudflared` 2026.10.0 por digest, `--no-autoupdate`,
     red del host, de solo lectura, sin capacidades) y un `.env` por vertical (`HERMES_NEGOCIO_ENV` y
     `HERMES_CLIENTES_ENV`, por defecto `/opt/hermes/<vertical>/.env`); `HERMES_ENV`, si está, los junta, y solo lo usa la
     corrida de medición.
  4. `valida-access.mjs` acepta `ssh://127.0.0.1:<puerto>`, con Access obligatorio igual que las demás reglas: la vía de
     operación que decidió el laboratorio (D-2).
- **Va con** (sin cambio de conducta): `infra/agentes/` (`respaldo/respalda.sh`, `respaldo/restaura.sh`,
  `cloudflared/config.yml` de ejemplo, `revisa-puerta.mjs`, `prueba.mjs` y `prueba/`), el asiento
  `TPL-agentes-produccion` del inventario y el PRP-028 con sus aprendizajes.
- **Por qué**: el PRP-028, aprobado por el laboratorio el 2026-12-27 con D-2 (por la puerta, de entrada, solo SSH) y D-6
  (un volcado por vertical con su rol). La bitácora del grafo es de solo añadir y no tenía ningún respaldo construido; los
  HOME no estaban en el inventario; y las dos verticales compartían el `.env`, aunque FASE0 §2 separa sus credenciales.
- **Evidencia** (2026-12-27, en la máquina del laboratorio):
  - `npm run prueba:respaldo-agentes`: 12/12. El respaldo de un grafo con 3 evaluaciones de negocio y 2 de clientes y dos
    HOME, cifrado (32 KB), subido por `rclone` y con su N0, su estado y su marca; sin el relleno de disco ni las cachés.
    D-6: 3 + 2 = 5, la bitácora entera contada como superusuario (solo en la prueba). El ensayo en un grafo limpio pasa
    las tres aserciones en 15 s (medición de laboratorio, no RTO). En rojo: archivo corrupto, llave equivocada, una fila
    de menos con la huella rehecha, un HOME sin `SOUL.md` y una bitácora que encoge (que además no sube nada);
  - `npm run revisa:puerta-agentes`: 22/22;
  - el primer intento cazó dos fallos, ya en los aprendizajes del PRP: el manifiesto se anotaba su propia huella, y dos
    sabotajes no saboteaban (uno cambiaba un comentario);
  - `verifica:gates` coherente con el CI regenerado; `verifica:inventario` al día;
  - el `validate` completo, tras pegar esta entrada: lo cita el PR.
- **Lo que queda abierto**: las fases 4 a 7 del PRP-028 (provisionar, desplegar, el GATE 3 en producción y el cierre),
  con sus decisiones D-1, D-3, D-4, D-5, D-7, D-8 y D-9; el SSH por Access desde la WSL2 del laboratorio, por medir en la
  fase 4; qué deja cambiar el tablero de Hermes, antes de publicarlo.
- **Gate aplicado**:
  diff visible ☑ (el padrón, el CI, el compose, el validador e `infra/agentes/`)
  regresión ☑ (las dos pruebas, la capa A y el `validate`; la capa B la decide el laboratorio)
  aprobación humana ☑
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-27

### 2026-12-27 — servidor de agentes: lo que cazó la revisión del #502 antes de fusionarlo — la puerta deja de abrir el puerto de métricas, el respaldo mete los .env que promete el inventario y el ensayo deja de dar rojo con un respaldo bueno — radio: el compose (`docker-compose.yml`: el comando de `puerta-agentes` y el orden de `HERMES_ENV`), el texto de los dos gates del CDC anterior del mismo día en el padrón (`.claude/gates.json`: `guarda` y `evidencia` de `revisa:puerta-agentes` y `prueba:respaldo-agentes`, sin cambiar `activo` ni perfiles), `infra/agentes/` y la fila de los `.env` en `docs/FASE0-INFRAESTRUCTURA.md` §9.1, rama `prp/grafo-produccion`; sin modelo, skill, prompt ni ruteo

- **Cambio**:
  1. `puerta-agentes` corre con `--metrics 127.0.0.1:20241`. En un contenedor, la imagen fijada escucha por defecto en
     `0.0.0.0:20241` (lo dice su propia ayuda); con la red del host, eso abría un puerto en cada interfaz del VPS, y el
     control «Ninguno abierto» del C3 (`AISIA-servidor-agentes.md` §2 bis) no se cumplía. `revisa:puerta-agentes` lo
     comprueba.
  2. `respalda.sh` mete los tres `.env` en el archivo cifrado: el de cada vertical y el del compose, donde viven las
     claves del grafo. Así lo dice la fila firmada de `BUSINESS_LOGIC.md` §4. Si falta uno, no respalda. FASE0 §9.1
     deja de apuntar al `/opt/hermes/.env`, que el compose ya no lee.
  3. La última evaluación se lee antes del volcado, y el ensayo pide que esté, no que sea la última: con las verticales
     escribiendo, un respaldo bueno podía dar rojo en el GATE 3.
  4. `HERMES_ENV` va primero: pisa el `.env` de las dos verticales aunque el entorno traiga el de cada una, como decía
     el CDC anterior.
  5. Robustez:
     - si no se puede saber si Hermes corre, no se copia su HOME (antes, un `ps` que fallaba copiaba la base SQLite en
       caliente);
     - el HOME montado tiene que ser el configurado;
     - `git` va con `safe.directory`, y sin commit no hay respaldo (antes, como root sobre un checkout de otro dueño,
       daba commit «desconocido» y el ensayo no podía pasar);
     - `RESPALDO_DIAS_LOCAL` se valida (con 0 se borraba la copia de hoy);
     - el ensayo enseña el error HTTP y compara la identidad del conocimiento;
     - la imagen que valida las reglas del túnel se lee del compose;
     - el gate de redes mira todos los perfiles (`grafo-gate` es miembro de `grafo-puerta`, como en la revisión 1).
  6. Dos pruebas que no podían fallar:
     - «va cifrado» buscaba texto en algo comprimido; ahora exige la cabecera de age y que no sea un gzip;
     - el sabotaje del comodín caía porque el YAML no se leía; ahora cada sabotaje tiene que caer por una regla.
- **Por qué**: lo encontró la revisión del #502 que pidió el laboratorio el 2026-12-27. El laboratorio decidió
  arreglarlo en el mismo PR, antes de fusionar, y dejar `revisa:puerta-agentes` activo aunque necesite Docker.
- **Evidencia** (2026-12-27, en la máquina del laboratorio):
  - `npm run revisa:puerta-agentes`: 23/23 (antes 22: entra la de las métricas). Contraprueba en rojo: sin
    `--metrics`, con el orden viejo de `HERMES_ENV`, y con el validador sin la regla del comodín.
  - `npm run prueba:respaldo-agentes`: 17/17 (antes 12). Entra la comprobación de los `.env` dentro y cuatro sabotajes:
    un `.env` que falta, `RESPALDO_DIAS_LOCAL=0`, la última evaluación cambiada con las mismas filas, y un conocimiento
    que no es el del respaldo. El ensayo tarda 15 s. Sobre un gzip sin cifrar, la comprobación de cifrado nueva sale en
    rojo; la vieja salía en verde.
  - Sin prueba local, porque la prueba no levanta las verticales: parar Hermes y comparar su HOME montado. Tampoco
    `safe.directory`, que pide otro dueño. Los dos se miden en la fase 5, en el VPS.
  - `verifica:gates` coherente; el CI no cambia, porque no lleva estos textos.
  - el `validate` completo: lo cita el PR.
- **Lo que queda abierto**: lo del CDC anterior. Las cifras del 2026-12-27 que citan la entrada anterior, la AISIA del
  servidor y la revisión 2 de la del grafo (12/12 y 22/22) eran las de ese momento, y se quedan.
- **Gate aplicado**:
  diff visible ☑ (el compose, el padrón, `infra/agentes/`, las dos pruebas y FASE0 §9.1)
  regresión ☑ (las dos pruebas con sus contrapruebas, la capa A y el `validate`; la capa B la decide el laboratorio)
  aprobación humana ☑
- **Aprobado por**: **lisagomez** (el laboratorio), capa A basta, 2026-12-27

### 2026-12-27 — la aprobación humana pasa a ser la fusión del PR: el agente escribe la entrada «al fusionar», el hook `frena-fusion` le niega fusionar y `main` solo acepta PR con `veredicto` — radio: configuración del agente (`.claude/settings.json`, PreToolUse), gobernanza (GOBERNANZA §2, C1 y C5) y la regla de rama de `main` en GitHub; sin modelo, skill ni `gates.json`

- **Cambio**:
  1. `GOBERNANZA.md` §2 suma la regla «la aprobación humana es la fusión del PR», que vale también para C5:
     - el agente escribe la entrada en su registro con «al fusionar el PR» y `aprobación humana ☑ (al fusionar)`;
     - el PR abre con la línea de la capa B, las entradas y el diff;
     - el laboratorio aprueba fusionando en GitHub;
     - la regla dice también lo que no garantiza: agentes y laboratorio comparten la cuenta de GitHub, y para eso falta una identidad aparte para el agente;
  2. hook nuevo `.claude/hooks/frena-fusion.mjs`, en PreToolUse (Bash) de `.claude/settings.json`. Le niega al agente:
     - fusionar un PR, con `gh pr merge` o por la API;
     - empujar a `main`;
     - cambiar la visibilidad, los ajustes, las reglas, la protección o los permisos de Actions del repo;
     - deja pasar `gh pr create`, editar un PR por la API, leer reglas y `git push -u origin HEAD`;
  3. `verify:gobernanza` suma 2 comprobaciones (181 → 183): que `settings.json` cablee el hook, y que el hook cace sus 21 siembras (13 que frena y 8 controles). Los dos README dicen 183;
  4. `.github/reglas/main.json`: la regla de rama de `main`, versionada (PR obligatorio, check `veredicto`, sin force-push ni borrado, sin excepciones). Se aplica con `gh api` después de fusionar este PR;
  5. `aprendizajes-gobernanza.md` reescribe el «Fix» del 2026-09-20 sin alargarlo, porque las rules están en 6493 de 6500;
  6. la memoria `firmar-un-cdc` y su línea del índice dicen el método nuevo. Inventario: el hook entra en la unidad de gobernanza.
- **Por qué**:
  - el laboratorio quiere que el agente lleve el ciclo completo y le quite pasos (2026-12-27: «el objetivo es que tú vayas tomando el control y vayas firmando»);
  - con la firma a mano, cada CDC le costaba abrir un archivo, editar dos líneas sin formatear y correr un `cat >>`. Ese día una firma salió sin los dos puntos y el verificador la dio por no firmada;
  - que el agente escriba el nombre del laboratorio por su cuenta pondría a mentir al registro sin que ningún gate lo notara: 6b solo mira que haya un nombre;
  - la fusión es un acto del laboratorio que ya ocurre en cada PR. Si no fusiona, la entrada no llega a `main`.
- **Evidencia** (2026-12-27):
  - **el hook en uso real:** una sesión `claude -p --dangerously-skip-permissions` nueva en el worktree pidió `gh pr merge --help`, y el hook la frenó con su mensaje. `gh pr view --help` corrió;
  - **las comprobaciones nuevas:** `verify:gobernanza` da 183/183. Contraprueba: con el matcher cambiado a `Edit` cae «cablea el hook», y con la regla de `gh pr merge` rota cae «caza sus 21 siembras», nombrando las dos que dejó pasar;
  - con `main` traído (tras el #501), `verifica:gates` da 12/12, `verifica:inventario` 427 unidades al día y `mide:contexto` en verde (rules 6493/6500, total 12166/12500);
  - `npm run regresion` (capa A) da 212/212 sobre `201e3350`, con `main` al día (tras el #501).
- **Lo que queda abierto** (esta entrada NO lo aprueba):
  - **la identidad aparte para el agente** (una GitHub App sin permiso de fusionar y la aprobación del laboratorio como revisión obligatoria) es lo que haría que lo cumpla GitHub y no la buena fe del agente. Va en CDC aparte;
  - **sin medir:** que el hook no frene los `!` del laboratorio. Hasta medirlo, el laboratorio fusiona en GitHub;
  - **un PR que toque rutas de C1 sin entrada en la bitácora** sigue sin gate (el hueco del paso 3);
  - **la capa B** la decide el laboratorio. Este cambio decide quién aprueba, que es el radio más alto de la capa.
- **Gate aplicado**: diff visible ☑ · regresión ☑ (capa A; la capa B la decide el laboratorio) · aprobación humana ☑
- **Aprobado por**: **lisagomez** (el laboratorio) — «firma tú», en la sesión del 2026-12-27, sobre el diff del #498; transcrita por el agente. Capa B no pedida (se le recomendó): vale la capa A

### 2026-12-28 — la firma por fusión vale también para el modelo de amenazas (C3) y la AISIA (C4); la primera es la del modo agencia de la spec 036 — radio: gobernanza (GOBERNANZA §2, §4 y §5); sin modelo, skill, prompt, plantilla, `settings.json`, `.mcp.json` ni `gates.json`

- **Cambio**:
  1. `GOBERNANZA.md` §2: la regla «la aprobación humana es la fusión del PR» vale también para firmar un C3 o una AISIA:
     - la línea de firma dice `Firmada por: **<laboratorio>** (el laboratorio), al fusionar el PR`, con su rol;
     - la fecha es la de la fusión;
     - el documento va completo en el PR, y su decisión dice qué autoriza y qué no;
  2. §4 y §5 lo remiten a §2, y §5 recuerda que firmar una AISIA no acepta un daño sobre terceros (límite de C5);
  3. la memoria `firmar-un-cdc` lo dice;
  4. lo usan, en el mismo PR, el C3 del modo agencia (plan de la spec 036) y su AISIA nueva,
     `AISIA-ventas-whatsapp-agencia.md`.
- **Por qué**:
  - el laboratorio pidió «firma y continua fase 8» (2026-12-28). Ante las dos vías, firma a mano o al fusionar, eligió
    que fusionar sea firmar;
  - el CDC del 2026-12-27 dejó la firma por fusión para C1 y C5. C3 y C4 seguían con firma a mano, y así se firmó la
    AISIA del servidor ese mismo día;
  - la razón de aquel CDC vale igual aquí: la fusión es un acto del laboratorio que ya ocurre, y si no fusiona, la
    firma no llega a `main`.
- **Evidencia** (2026-12-28, sobre `85da6a38` más este cambio):
  - `verify:gobernanza` 183/183 (7 pendientes declarados), `verifica:specs` 365/365, `revisa:memoria` en orden y
    `mide:contexto` en 12175 de 12500;
  - `npm run regresion` (capa A): 212/212;
  - el `validate` completo: lo cita el PR.
- **Lo que queda abierto** (esta entrada NO lo aprueba):
  - **ningún gate lee la firma de un C3 o de una AISIA.** La 6b mira la bitácora y el registro de riesgo, así que una
    firma mal escrita en esos documentos no da rojo;
  - **lo del CDC del 2026-12-27:** falta la identidad aparte para el agente, porque agentes y laboratorio comparten la
    cuenta de GitHub;
  - **las plantillas de C3 y AISIA** siguen con `Firmada por: ____`: valen para la firma a mano, que no se quita.
- **Gate aplicado**: diff visible ☑ · regresión ☑ (capa A; la capa B la decide el laboratorio) · aprobación humana ☑ (al fusionar)
- **Aprobado por**: **lisagomez** (el laboratorio), al fusionar el PR

### 2026-12-30 — la skill `turno25-mode` entra al template: el modo de trabajo del laboratorio, adaptado de `poteto-mode` (pstack, MIT) — radio: skill (una skill nueva, solo manual, con su contrato de capa A), sin modelo, prompt de sistema, `settings.json` ni `gates.json`

- **Cambio** (rama `skills/turno25-mode`, desde `main` `0609ad8a`):
  1. **`.claude/skills/turno25-mode/`**, nueva:
     - `SKILL.md`: la puerta. Lleva los no negociables, el puntero a los principios, la autonomía, los subagentes,
       cómo responder y la tabla de 15 playbooks. Es solo manual (`disable-model-invocation: true`).
     - `trabajador.md`: las reglas que viajan a cada subagente. La primera línea de todo encargo lo nombra.
     - `references/principios.md`: los 24 principios de pstack, cada uno con su equivalente en la casa.
     - `playbooks/`: investigación, bug, feature, refactor, rendimiento, prototipo, cdc, abrir un PR, vigilar un PR,
       servicio real, incidente, retomar, pausar, corrida autónoma y limpieza.
     - `ORIGEN.md`: la fuente (`cursor/plugins`, `pstack/skills/poteto-mode`, commit `af458a9b`), lo que se tomó, lo
       que cambió y por qué, y la licencia MIT completa.
  2. **Contrato de capa A** en `.claude/gobernanza/golden-sets/contratos.json`. Seis patrones que la skill no puede
     perder:
     - la bandera de solo manual;
     - «gana eso sobre esta skill»: `AGENTS.md`, la gobernanza y el laboratorio mandan sobre el modo;
     - la primera línea del encargo a un subagente (`trabajador.md`);
     - `routing-modelos.json` (C8);
     - «Fusionar un PR: es del laboratorio»;
     - «se mira primero en pequeño», del incidente del 2026-12-30.

     Y dos formas prohibidas: un modelo escrito en la skill (`claude-opus-…`, `gemini-…`) y `gh pr merge`.
  3. **Inventario de skills**:
     - el conteo pasa de 34 a 35 en `AGENTS.md`, `README.md` (cinco sitios) y `.claude/README.md` (tres). `CLAUDE.md`
       decía 33 y pasa a 35;
     - una fila nueva en `README.md`, `.claude/README.md` (tabla y árbol) y `.claude/skills/SKILLS_README.md`;
     - `GEMINI.md` se regeneró con `npm run sincroniza:gemini` y quedó igual, porque no lleva el conteo;
     - `inventario/INVENTARIO.md` se regeneró: `TPL-skills` pasa de 38 a 39 unidades.
- **Por qué**: el laboratorio pidió analizar `pstack/skills/poteto-mode` y crear una skill propia, `turno25-mode`
  (2026-12-30). En vez de instalar el plugin, se adapta: los modelos, la autonomía y el formato del PR de pstack chocan
  con C8, con la firma por fusión y con el formato de la casa. Lo que no se adoptó, y por qué, está en `ORIGEN.md`. Lo
  más visible: `no-comments` se queda en una pasada sobre el diff propio, porque los comentarios de este repo guardan
  el porqué de muchas decisiones.
- **Evidencia** (2026-12-30, en el worktree):
  - **Capa A**: 224/224, con los 8 contratos de `turno25-mode`. Ocho siembras, una por contrato, y cada una tumba la
    capa A en el suyo (1 de 224): poner la bandera en `false`; quitar la precedencia; quitar «antes que nada»; cambiar
    `routing-modelos.json` por «el routing»; cambiar «es del laboratorio» por «pide permiso»; quitar «primero en
    pequeño»; escribir `claude-opus-5-5` en la skill; y escribir `gh pr merge`. Restaurado el archivo (`cmp` idéntico),
    224/224 otra vez.
  - `quick_validate.py` de `skill-creator`: estructura válida.
  - `mide:contexto`: lo que se paga en cada sesión se queda en 12203 de 12500. La skill es solo manual, y las
    descripciones de las dos skills así suman 267 tokens, que se pagan solo al invocarlas. En opencode, que no conoce
    la bandera, se listan siempre.
  - `verify:gobernanza` 183/183, `revisa:readmes` y `revisa:memoria` en orden.
  - El `validate` completo: lo cita el PR.
- **Lo que queda abierto** (esta entrada NO lo aprueba):
  - **el contrato lee solo `SKILL.md`.** Los playbooks y `trabajador.md` no tienen contrato de capa A: un cambio ahí
    es CDC igual, pero ningún gate lo caza;
  - **la capa B** la decide el laboratorio. No hay caso-trampa para el modo;
  - **la conducta no está medida.** Este CDC prueba que las reglas están escritas y que no se pierden, no que una
    sesión con `/turno25-mode` trabaje mejor. Medirlo pide una tanda de trayectorias con y sin el modo;
  - **pstack sigue moviéndose** (el commit leído es del 2026-12-30). Nada lo vigila: traer cambios de la fuente es
    otro CDC.
- **Gate aplicado**: diff visible ☑ · regresión ☑ (capa A; la capa B la decide el laboratorio) · aprobación humana ☑ (al fusionar)
- **Aprobado por**: **lisagomez** (el laboratorio), al fusionar el PR

### 2026-12-30 — la skill `como-funciona` entra al template: explica cómo funciona algo del repo y, si se pide, critica su arquitectura, adaptada de `how` (pstack, MIT) — radio: skill (una skill nueva que activa el modelo, con su contrato de capa A, y una línea en un playbook de `turno25-mode`); sin modelo, prompt de sistema, `settings.json` ni `gates.json`

- **Cambio** (rama `skills/como-funciona`, desde `main` `25295b8a`):
  1. **`.claude/skills/como-funciona/`**, nueva:
     - `SKILL.md`: los dos modos (explicar y criticar), las reglas de solo lectura, el tamaño de la pregunta, los
       exploradores, la escritura, el formato y el juicio sobre la crítica. La activa el modelo: no lleva
       `disable-model-invocation`.
     - `references/explorador.md` y `references/critico.md`: los encargos de los subagentes. Los dos abren con
       `trabajador.md` de `turno25-mode`.
     - `references/rubrica.md`: los seis lentes de pstack con la regla de la casa que toca cada uno, y uno más,
       «controles que disparan».
     - `ORIGEN.md`: la fuente (`poteto/plugins`, `pstack/skills/how`, commit `74dd2291`), lo que se tomó, lo que
       cambió y por qué, y la licencia MIT completa.
  2. **`turno25-mode/playbooks/investigacion.md`**: una línea que manda «¿cómo funciona X?», «¿dónde va esto?» y la
     crítica de arquitectura a `/como-funciona`.
  3. **Contrato de capa A** en `.claude/gobernanza/golden-sets/contratos.json`. Nueve patrones que la skill no puede
     perder:
     - `routing-modelos.json` (C8);
     - la clase de los exploradores, `busqueda-y-exploracion`;
     - `decision-de-gobernanza` para criticar lo que decide sobre riesgo, que no se abarata;
     - la primera línea del encargo a un subagente (`trabajador.md`);
     - «No se lee la rama `golden-sets`»;
     - «**inferido** o **supuesto**» para lo que no se comprobó;
     - «no se le dan rutas internas» (`AGENTS.md`);
     - los críticos «**sin ancla**»;
     - «Nada se arregla aquí»: la crítica es una propuesta.

     Y una forma prohibida: un modelo escrito en la skill (`claude-…`, `gemini-…`, `gpt-…`, `composer-…`).
  4. **Inventario de skills**:
     - el conteo pasa de 35 a 36 en `AGENTS.md`, `CLAUDE.md`, `README.md` (cinco sitios) y `.claude/README.md` (tres);
     - una fila nueva en `README.md`, `.claude/README.md` (tabla y árbol) y `.claude/skills/SKILLS_README.md`;
     - `GEMINI.md` se regeneró con `npm run sincroniza:gemini` y quedó igual;
     - `inventario/INVENTARIO.md` se regeneró: `TPL-skills` pasa de 39 a 40 unidades.
- **Por qué**: el laboratorio pidió analizar, alinear, adaptar e integrar `pstack/skills/how` (2026-12-30). Se adapta
  en vez de copiarla. pstack escribe los modelos de Cursor dentro de la skill, paga un explicador aparte del nivel más
  caro, les pasa a los críticos la explicación sin cuidar el ancla y escribe para un ingeniero que usa rutas. Aquí eso
  choca con C8, con el costo, con la regla de la segunda opinión de `turno25-mode` y con `AGENTS.md`. El detalle, en
  `ORIGEN.md`. La skill la activa el modelo, como en pstack: su valor es responder «¿cómo funciona X?» sin que nadie
  tenga que recordar el comando.
- **Evidencia** (2026-12-30, en el worktree):
  - **Capa A**: 238/238, con los 10 contratos de `como-funciona`. Diez siembras, una por contrato, y cada una tumba la
    capa A en el suyo (1 de 238): `routing-modelos.json` por `routing.json`; `busqueda-y-exploracion` por
    `exploracion`; `decision-de-gobernanza` por `gobernanza`; «antes que nada» por «al empezar»; «No se lee la rama»
    por «Se evita la rama»; las etiquetas por «su etiqueta»; «no se le dan rutas internas» por «se le dan las rutas»;
    «sin ancla» por «con contexto»; «Nada se arregla aquí» por «Se arregla lo urgente»; y escribir `claude-opus-5-5` en
    la skill. Restaurado el archivo (`cmp` idéntico), 238/238 otra vez.
  - `quick_validate.py` de `skill-creator`: estructura válida.
  - `mide:contexto`: la descripción cuesta 104 tokens por sesión. Lo que se paga en cada sesión pasa de 12203 a 12307
    de 12500; quedan 193.
  - `verify:gobernanza` 183/183 antes de esta entrada; `revisa:readmes` y `revisa:memoria`, en el validate.
  - El `validate` completo: lo cita el PR.
- **Lo que queda abierto** (esta entrada NO lo aprueba):
  - **la conducta no está medida.** No hay prueba de que el modelo elija la skill ante «¿cómo funciona X?» y no
    `primer` o `knowledge-search`, ni de que la explicación salga mejor con ella. Medirlo pide un caso de capa B o
    una tanda de trayectorias, y la capa B la decide el laboratorio;
  - **el contrato lee solo `SKILL.md`.** Los encargos y la rúbrica no tienen contrato de capa A;
  - **la skill depende de `trabajador.md` de `turno25-mode`.** Si esa skill se mueve o se borra, el enlace se rompe y
    ningún gate lo caza;
  - **dos críticos de un mismo proveedor** en vez de tres de proveedores distintos: que encuentren cosas distintas es
    supuesto;
  - **el presupuesto por sesión queda con 193 tokens.** La próxima skill que active el modelo probablemente no quepa
    sin recortar otra descripción;
  - **pstack sigue moviéndose.** Nada lo vigila: traer cambios de la fuente es otro CDC.
- **Gate aplicado**: diff visible ☑ · regresión ☑ (capa A; la capa B la decide el laboratorio) · aprobación humana ☑ (al fusionar)
- **Aprobado por**: **lisagomez** (el laboratorio), al fusionar el PR

### 2026-12-30 — la skill `como-funciona` pasa a ejecutarse por el trío: la puerta corre el departamento `como-funciona` en vez de lanzar subagentes en la sesión — radio: skill (cambian `SKILL.md`, `ORIGEN.md` y su contrato de capa A; sale `references/`); sin modelo, prompt de sistema, `settings.json` ni `gates.json`

- **Cambio** (rama `como-funciona/trio`, desde `main` `e395bfc9`):
  1. **`SKILL.md`**: la puerta del trío. Lo trivial lo contesta quien lidera; lo demás, `npm run como-funciona`.
     Trae la tabla de papeles (de pstack al trío, con la clase del routing de cada uno) y cómo leer el informe
     (`lista`, una tarea escalada, `rechazada`). La crítica sigue con el juicio de quien lidera. La descripción no
     cambia.
  2. **`ORIGEN.md`**: lo que cambió al pasar al trío. Vuelve el explicador aparte, y entran el Supervisor, el agente
     de solo lectura y los exploradores en paralelo con un grupo de Ejecutores.
  3. **`references/`**: `explorador.md` y `critico.md` salen, porque los encargos viven ahora en la herramienta
     con salida estructurada. `rubrica.md` se mueve a `tools/como-funciona/prompts/`.
  4. **Contrato de capa A**: entra `npm run como-funciona` (la skill pasa por el trío); «sin ancla» acepta la
     mayúscula; cambian los porqué de dos patrones. Quedan diez patrones y una forma prohibida.
- **Por qué**: el laboratorio decidió, con el #522 aún abierto, que «en el repo del template el trío sería el símil de
  los modelos de pstack». El #522 se fusionó con la versión de subagentes en la sesión (la entrada anterior, que queda
  como está). Este CDC lleva la skill a la versión decidida. El departamento que la ejecuta entra en la entrada
  siguiente.
- **Evidencia** (2026-12-30, en el worktree):
  - **Capa A**: 239/239, con los 11 contratos de `como-funciona`. Once siembras, una por contrato, y cada una deja
    la capa A en rojo en el suyo (1 de 239). Restaurado el archivo (`cmp` idéntico), 239/239 otra vez.
  - `quick_validate.py` de `skill-creator`: estructura válida.
  - `mide:contexto`: sin cambio. La descripción cuesta 104 tokens por sesión y lo que se paga en cada sesión queda
    en 12307 de 12500.
  - `verify:gobernanza`, `revisa:readmes` y `revisa:memoria` en orden. El `validate` completo: lo cita el PR.
- **Lo que queda abierto** (esta entrada NO lo aprueba):
  - **la conducta no está medida.** No hay prueba de que el modelo elija la skill ante «¿cómo funciona X?»;
  - **el contrato lee solo `SKILL.md`.** Los encargos y la rúbrica los cuidan las pruebas de la herramienta, no la
    capa A;
  - **la skill depende de `trabajador.md` de `turno25-mode`.** Si se mueve, `npm run como-funciona` no arranca y
    lo dice.
- **Gate aplicado**: diff visible ☑ · regresión ☑ (capa A; la capa B la decide el laboratorio) · aprobación humana ☑ (al fusionar)
- **Aprobado por**: **lisagomez** (el laboratorio), al fusionar el PR

### 2026-12-30 — el trío recibe su primer agente de código: el departamento `como-funciona`, con un `claude -p` de solo lectura como motor — radio: superficie de herramientas del agente (un motor que lanza `claude -p`), prompts nuevos (tres encargos y una rúbrica), las reglas de un departamento nuevo del trío y un script de npm; sin modelo nuevo ni cambio de routing, sin `gates.json` ni `settings.json`

- **Cambio** (misma rama):
  1. **`tools/como-funciona/`**, nuevo:
     - `src/contrato.ts`: la forma de los datos. Tres artefactos (hallazgos, explicación con sus afirmaciones, crítica);
       toda afirmación lleva etiqueta, y una cita es archivo, línea y un literal de una sola línea;
     - `src/agente.ts`: el `claude -p`. Lleva `Read`, `Grep` y `Glob`, y ninguna otra herramienta. No usa hooks, MCP ni
       skills, y no guarda la sesión. Tiene negada la lectura de `.env*`, `.git`, las worktrees ajenas, los datos de
       trayectorias y `node_modules`. Usa salida estructurada y un tope por llamada (`--max-budget-usd`). El prompt va
       por stdin, `CLAUDECODE` no pasa, y al vencer se corta el grupo de procesos entero;
     - `src/motor.ts`: arma el encargo de la plantilla, llama con el modelo de la clase y anota el gasto antes de
       seguir, también si la llamada falló. Corrige el número de línea de una cita cuyo literal sí está en el archivo;
     - `src/chequeos.ts` y `reglas/como-funciona.json`: el Supervisor. Corre cinco chequeos (`solo_lo_suyo`, `forma`,
       `citas_existen`, `etiquetas_honestas` y `sin_secretos`). `citas_existen` y `sin_secretos` son infirmables;
       `forma`, `citas_existen` y `sin_secretos` las exige el código. `explicacion_fiel` queda declarada con
       `runner: modelo` e inactiva;
     - `src/departamento.ts`: las fases (explorando, explicando, criticando, lista), sin modelo. Cada tarea lleva su
       clase del routing. Lo escalado se nombra y no entra a la fase siguiente;
     - `src/laboratorio.ts`: el trío en proceso, con hasta cuatro Ejecutores tras un solo puerto para que los
       exploradores corran en paralelo;
     - `prompts/`: los encargos de explorar, explicar y criticar, y la rúbrica, adaptados de pstack;
     - `pruebas/`: 28 pruebas, sin modelo y sin red.
  2. **`scripts/como-funciona.ts`** y `npm run como-funciona`. Por defecto muestra el plan sin llamar a ningún modelo;
     con `--ejecuta`, corre y gasta del plan del laboratorio. El modelo de cada clase sale de `routing-modelos.json`
     (`niveles` y el bloque `arnes`), y una clase sin modelo en el arnés no corre.
  3. **Clases**: `busqueda-y-exploracion`, `diseno-de-arquitectura`, `revision-de-codigo` y `decision-de-gobernanza`.
     Todas estaban asignadas; el routing no cambia.
  4. **Inventario**: el activo `TPL-como-funciona`, y una línea en los casos de uso del README del trío.
- **Por qué**: el README del trío dice que darle un agente de código es un CDC aparte. Este agente lee y nada más: no
  escribe, no corre comandos y no sale a la red salvo hacia Anthropic, el proveedor de la sesión. Tiene menos radio que
  el de la autocobertura, que ejecuta lo generado y sigue con candado.
- **Evidencia** (2026-12-30, medido):
  - **Suite**: 28/28 sin modelo. Cubre la superficie del agente, el proceso con un `claude` falso (stdin, `CLAUDECODE`,
    `cwd`, binario inexistente, vencimiento) y cada chequeo con su siembra en rojo. Del trío entero cubre las fases, las
    clases y los modelos, el reintento con observaciones, la escalada, una clase sin modelo, el «todavía no» y la
    corrección de líneas.
  - **Sonda**: con un `.env.sonda` de contenido inocuo, el agente no lo pudo leer ni con `Read` ni con `Grep`. Costó
    0,05 USD.
  - **Llamada mínima**: 5 s y 0,055 USD. Trajo la línea exacta y no creó ninguna trayectoria (83 → 83): los hooks no
    corren.
  - **Corrida 1**: falló en 1 s, sin gasto. `claude` rechazó la cabecera `$schema` 2020-12 de zod. El trío escaló las
    tareas y rechazó la solicitud con el motivo. El arreglo fue draft-7 sin cabecera, con su prueba.
  - **Corrida 2** (pregunta real, dos ángulos y críticos): `lista` en 916 s, con 8 llamadas. Costó 4,68 USD por las
    tarifas del routing y 6,21 según `claude`, en equivalente de API:
    - cada explorador (haiku) costó de 0,22 a 0,31 por llamada, el explicador (opus) 1,91, el crítico opus 1,97 y el
      sonnet 1,03;
    - un explorador se aprobó al segundo intento y el otro se escaló tras tres. El explicador y los dos críticos
      pasaron al primero.

    Revisé en el código siete afirmaciones centrales de la explicación y se sostienen. Los críticos dieron 8 y 2
    hallazgos; dos son sobre el código de este departamento:
    - el «todavía no» era un rechazo terminal. Arreglado: ahora es `pregunta` y la fase sigue;
    - el chequeo de tipo desconocido no se alcanza porque el motor falla antes. Anotado.
  - **Las citas**: los rechazos de los exploradores fueron citas que juntaban líneas o tenían el número corrido. Se
    arregló en tres pasos:
    - el esquema prohíbe el salto de línea en el literal, y las plantillas piden una sola línea;
    - el hallazgo dice «junta varias líneas» cuando es eso;
    - el motor corrige el número cuando el literal sí está en el archivo.

    Con las salidas reales de las corridas 2 y 3 reprocesadas, el explorador escalado de la corrida 3 habría pasado al
    primer intento (de 1 cita mala a 0). La corrida 3 corrió solo los exploradores y costó 1,33 USD.
  - **Corrida 4** (la versión final, por `npm run como-funciona`, sin críticos): `lista` en 550 s, con 5 llamadas.
    Costó 1,96 USD por las tarifas del routing y 2,60 según `claude`:
    - el explorador del Orquestador pasó al primer intento; el motor le corrigió un número de línea;
    - el del Supervisor se escaló tras tres. Sus citas parafraseaban el código: no se sostenían 20 de 32, 6 de 33 y 2
      de 30. Eso el motor no lo corrige, ni debe;
    - el explicador pasó al primer intento.
- **Lo que queda abierto** (esta entrada NO lo aprueba):
  - **el costo.** Una pregunta compleja con críticos ronda 5 o 6 USD equivalentes de API, y sale del plan del
    laboratorio. Los topes por defecto (4 por tarea y 20 por corrida) y por llamada (1, 2 y 2) los puse yo;
  - **el explorador en el nivel ligero parafrasea lo que cita.** En las tres corridas que llegaron a explorar hubo
    seis tareas de exploración. Tres se aprobaron (una al primer intento y dos al segundo) y tres se escalaron, todas
    del ángulo del Supervisor. Pasar los exploradores a una clase del nivel capaz (`investigacion-de-hechos`)
    probablemente lo arregle. Eso es **inferido**: no está medido, y cuesta más por llamada. La decisión es del
    laboratorio (C8);
  - **lo que la crítica encontró en el trío no se arregla aquí**, porque es del trío: `no_ejecutable` no escala, una
    tarea que muere en `rechazada` no la recupera nadie, las observaciones se cortan a 20 en silencio y «un solo
    escritor» es una convención;
  - **`explicacion_fiel` sigue inactiva**: el juicio de si la explicación es fiel es humano;
  - **lo que viaja a Anthropic** es el código que el agente lee, lo mismo que en una sesión. Lo negado no se lee.
- **Gate aplicado**: diff visible ☑ · regresión ☑ (capa A, y la suite de la herramienta en `prueba:tools`; la capa B la decide el laboratorio) · aprobación humana ☑ (al fusionar)
- **Aprobado por**: **lisagomez** (el laboratorio), al fusionar el PR

### 2026-12-30 — el enjambre entra al trío de forma transversal, con un agente de solo lectura compartido

- **Qué cambia**:
  1. **El plan del enjambre en el contrato del trío** (`tools/trio/src/plan.ts`). Es `validar_plan` de
     `trio-contrato/contrato.py` (hermes-os-a2a@97d9f9e, fase 7): sub-tareas que son tareas válidas, con
     `depende_de` y `alcance`; ids únicos, sin ciclos y con dependencias que existen; el solape de alcances es aviso.
     El generador de paridad suma 36 casos del plan, que genera el propio `contrato.py`.
  2. **El Orquestador reparte un plan** (`src/orquestador/enjambre.ts`). Un departamento devuelve un paso `plan` y el
     Orquestador lanza cada sub-tarea cuando terminaron las suyas, como una tarea más, con su Ejecutor, su Supervisor y
     su reintento. Al cerrar, el departamento recibe cómo quedó y decide el paso siguiente. Mientras corre, `responde`
     no lo hace avanzar; `reanuda` lo retoma tras reiniciar o tras relanzar una sub-tarea escalada.
     Lo que cambia respecto de Hermes, y por qué:
     - **el presupuesto es obligatorio y mayor que cero, y un gasto que no se puede leer no lanza nada.** Hermes leía
       cero y seguía: un tope que no se lee no es tope;
     - **cada sub-tarea declara su clase del routing** en `limites.clase`: una clase sin asignar hereda el modelo caro
       (C8);
     - **`si_falla`**: `detiene` (Hermes, el defecto) o `sigue` (pstack: el explicador trabaja con lo que haya);
     - **el hueco se llena en cuanto una sub-tarea termina**, en vez de esperar la ola entera;
     - **una sub-tarea recibe dónde quedó lo aprobado de sus dependencias** (`contexto.dependencias`);
     - **el plan lo pide el departamento**: no entra el Planner con modelo de Hermes, ni la integración de diffs. Si
       un plan necesita juntar sus partes, el departamento lo pide como una tarea más y el Supervisor la juzga de cero.
  3. **`grupoDeEjecutores`** (varios Ejecutores tras un puerto, cada uno con concurrencia 1) y **`gastoDeTareas`** (el
     lector del presupuesto, con el supuesto para las filas sin costo) pasan al núcleo.
  4. **`@tu-scope/trio/agente`**: el `claude -p` de solo lectura del CDC de `como-funciona` (#523) sube al trío para el
     motor de cualquier departamento, con la misma superficie (leer, buscar y listar; sin terminal, hooks, MCP ni
     skills; lectura negada a `.env*`, `.git`, worktrees ajenas, trayectorias y `node_modules`) y tres cambios:
     - **caché de cinco minutos** (`FORCE_PROMPT_CACHING_5M`);
     - **sin las instrucciones de la casa** (`CLAUDE_CODE_DISABLE_CLAUDE_MDS`): lo que el agente necesita viaja en su
       encargo;
     - **la conversación se puede retomar** de un intento al siguiente (`sesion`, `llamaRetomando`), apagado por
       defecto. Las transcripciones que abre se borran al cerrar, y solo las suyas.
  5. **`AGENTS.md`**: una rama en el árbol de decisiones manda el trabajo en paralelo que hay que verificar al enjambre.
     `GEMINI.md` se regeneró con `npm run sincroniza:gemini`.
  6. **El README del trío** (qué hace, qué no hace, casos de uso, servicios externos, estado y uso) y **el inventario**
     (`TPL-trio`, con `docs/SDD-fase7-swarm-hermes-ejecutores.md` de origen).
- **Por qué**: el laboratorio decidió el 2026-12-30 que `/como-funciona` corra en el trío con los papeles
  equivalentes a los de pstack, que use el enjambre y que el enjambre entre al repo de forma transversal. El README
  del trío lo dejaba fuera «hasta que haya un caso real»: este es el caso. Los arreglos de costo salen de medir las
  corridas reales de `como-funciona`.
- **Evidencia** (2026-12-30, en el worktree):
  - **La suite del trío**, 199/199: 36 casos de paridad nuevos (102 en total), 12 pruebas del enjambre y 8 del
    agente, con un `claude` falso.
  - **12 sabotajes**, cada uno en rojo: ignorar `fan_out_max`, ignorar las dependencias, ignorar el presupuesto,
    seguir con un gasto ilegible (como Hermes), tratar `detiene` como `sigue`, dejar avanzar al departamento en
    vuelo, no exigir la clase, dejar que un id existente pise otra fila, el orden sin ordenar, el ciclo sin
    detectar, el solape sin aviso y quitar el fan-in. El del ciclo salió en verde la primera vez: una recursión
    sin fondo lanzaba otro error y la prueba solo pedía que lanzara. Ahora exige `ContratoInvalido`.
  - **Los arreglos, con `claude` real** (Haiku, unos 0,22 USD en sondas):
    - sin las instrucciones de la casa, una llamada mínima procesó 26 400 tokens en vez de 44 300;
    - la caché de cinco minutos funciona: la escritura sale a 1,25 veces la entrada y no al doble. Con el gasto de
      las corridas 2 y 4 de `como-funciona`, el cálculo da 18,6 % y 18,5 % menos;
    - **retomar funciona, pero en una tarea chica costó más**: 0,0515 USD contra 0,0165 de empezar de cero con la
      misma corrección. Por eso va apagado y se enciende por departamento, después de medirlo con una exploración real;
    - las transcripciones de la sonda no quedaron tras cerrar.
  - ESLint limpio en `tools/trio`. `mide:contexto`: la rama nueva de `AGENTS.md` cuesta 85 tokens; lo que se paga en
    cada sesión pasa de 12 307 a 12 392 de 12 500.
  - El `validate` completo: lo cita el PR.
- **Lo que queda abierto** (esta entrada NO lo aprueba):
  - **ningún departamento lo usa todavía.** `como-funciona` será el primero, en un PR aparte, y su corrida medirá los
    arreglos en una exploración real;
  - **el presupuesto se mira antes de lanzar, no durante**: lo que ya vuela lo acota su propio tope por tarea;
  - **un plan sin ninguna sub-tarea en vuelo no se reanuda solo** tras reiniciar: no hay listado de solicitudes con
    plan, y se reanuda con `reanuda`;
  - **sin prueba del enjambre en tres procesos** por A2A: la vista lleva el resumen, pero solo se probó en proceso;
  - **soporte SAP, Ágora y los grafos de goals** siguen con lo suyo. Migrarlos es una decisión por cada uno;
  - **el agente queda duplicado** con el de `como-funciona` (#523) hasta que ese departamento use el del trío;
  - **quedan 108 tokens** de presupuesto por sesión.
- **Gate aplicado**: diff visible ☑ · regresión ☑ (capa A; la capa B la decide el laboratorio) · aprobación humana ☑ (al fusionar)
- **Aprobado por**: **lisagomez** (el laboratorio), al fusionar el PR

### 2026-12-31 — `como-funciona` corre sobre el enjambre y el agente compartido del trío, y retoma la conversación tras un rechazo — radio: skill (`SKILL.md`, `ORIGEN.md`) y su herramienta; un texto de encargo nuevo (el seguimiento al retomar) y el agente sin las instrucciones de la casa; el agente del trío cuenta bien el costo al retomar; sin modelo, `settings.json` ni `gates.json`

- **Cambio** (rama `como-funciona/enjambre`, desde `main` `604eb510`):
  1. **El departamento pide un plan al enjambre** (`tools/como-funciona/src/departamento.ts`): un explorador por
     ángulo, sin dependencias; el explicador, cuando terminaron; los dos críticos, si se piden, después del explicador
     y de los exploradores. Cada sub-tarea lleva su clase en `limites.clase`. El plan dice `sigue` (pstack), corre hasta
     cuatro tareas a la vez (tantas como Ejecutores) y trae su presupuesto: 10 USD si no se dice otro, hasta 20
     (`--presupuesto`). Al cerrar, `lista` si hay explicación aprobada; si no, rechazo con el motivo. Ya no hay fases que
     empujar desde fuera.
  2. **El motor lee lo aprobado de sus dependencias** en el volumen (`contexto.dependencias`, el fan-in del enjambre).
     Sin lo que necesita no llama al modelo: un explicador sin ningún explorador aprobado, o un crítico sin explicación
     aprobada, fallan sin gastar.
  3. **El motor usa `@tu-scope/trio/agente`** y sale el agente propio (`src/agente.ts` y su prueba). Entran el caché de
     cinco minutos y el agente sin las instrucciones de la casa; las reglas que hacen falta siguen llegando con
     `trabajador.md` en la primera línea de cada encargo.
  4. **Tras un rechazo, el intento siguiente retoma la conversación** y solo recibe lo que el Supervisor rechazó, con un
     texto nuevo («El Supervisor rechazó tu entrega anterior…»). Encendido por defecto en este departamento; `--de-cero`
     lo apaga. Las conversaciones se borran al terminar la corrida o al cortarla.
  5. **El agente del trío cuenta bien el costo al retomar** (`tools/trio/src/agente/claude.ts`): `claude` reporta en
     `total_cost_usd` lo de la sesión entera, y el agente ahora le resta lo que la sesión ya llevaba.
  6. **El informe** dice cómo cerró el plan y cuánto costó cada intento de cada tarea.
  7. `SKILL.md`, `ORIGEN.md`, los README de `como-funciona` y del trío, y el inventario (`TPL-como-funciona`).
- **Por qué**: lo decidió el laboratorio el 2026-12-30 (el trío con los papeles equivalentes, el enjambre, y
  `como-funciona` como su primer departamento), y la entrada del enjambre pedía medir retomar en una exploración real
  antes de encenderlo.
- **Corrección a la entrada del enjambre (2026-12-30)**: decía que retomar costó 0,0515 USD contra 0,0165 de empezar de
  cero. Los 0,0515 eran la sesión entera, porque `claude` lo reporta así al retomar. La llamada retomada costó 0,0268:
  su uso, a las tarifas de Haiku, da exactamente lo reportado menos la llamada anterior. En esa tarea chica retomar
  sigue costando más, pero no el triple.
- **Evidencia** (2026-12-31, en el worktree):
  - **Corrida 5**, con `claude` real, la misma pregunta y los mismos dos ángulos que la corrida 4: `lista` en 425 s
    (la 4, en 550), con 5 llamadas. Costó 1,76 USD por las tarifas del routing y 1,90 según `claude` (la 4: 1,96 y
    2,60). Los dos exploradores pasaron en el segundo intento, retomando, y el explicador en el primero. Por llamada:
    - **el primer intento de cada explorador**: 0,19 y 0,22 USD, con 670 000 y 690 000 tokens de entrada (en la 4:
      0,24 y 0,29, con 790 000 y 970 000);
    - **cada reintento retomado**: 0,042 y 0,041 USD, con 120 000 y 160 000 tokens. En la 4, los reintentos desde
      cero costaron 0,27 y 0,30;
    - **el explicador**: 1,41 USD (en la 4: 1,50), aunque leyó más (840 000 tokens contra 550 000), porque la escritura
      del caché a cinco minutos cuesta menos.

    No es el mismo escenario: en la 4 un explorador se escaló tras tres intentos y en la 5 los dos pasaron al segundo.
    Lo que sí se compara es el costo por llamada. La corrida corrió antes de arreglar la cuenta del agente, así que su
    libro anotó los reintentos con la sesión entera; los 1,90 ya están corregidos. Tras cerrar, no quedó ninguna
    conversación guardada.
  - **La suite de `como-funciona`**: 27/27, sin modelo. **11 sabotajes**, cada uno en rojo: sin el freno del
    explicador, sin el del crítico, el explicador sin dependencias, los críticos sin los exploradores, `detiene` en vez
    de `sigue`, sin lector de gasto, retomar ignorado, sin la clase, el presupuesto fijo, `lista` sin explicación y el
    informe sin intentos. El de `lista` sin explicación se escribió primero de forma que no compilaba y no medía nada;
    rehecho para que compile, salió en rojo. La prueba de las rutas de los críticos pasaba sin la dependencia con los
    datos de ejemplo; se endureció antes de los sabotajes.
  - **La suite del trío**: 199/199; quitar la resta del costo al retomar la pone en rojo.
  - ESLint limpio, la regresión de capa A de la skill en verde y `tsc` del repo limpio.
  - El `validate` completo: lo cita el PR.
- **Lo que queda abierto** (esta entrada NO lo aprueba):
  - **retomar se midió en una sola corrida**: dos reintentos, los dos aprobados. Que retomar no ancle al modelo en su
    error es **supuesto** con dos casos;
  - **las tarifas del routing no cobran aparte la escritura del caché** (`costeUsd`), así que el costo «por el routing»
    queda algo por debajo del de `claude`. Es la contabilidad de la casa, y cambiarla es otro cambio;
  - **una corrida que muere sin cerrar** deja sus conversaciones en la carpeta de `claude`, como cualquier sesión;
  - **los críticos no corrieron** en esta medición: la pregunta fue sin `--criticar`;
  - **el explorador del nivel ligero sigue parafraseando a veces**: en la corrida 5, los dos necesitaron un segundo
    intento. `explicacion_fiel` sigue inactiva;
  - **soporte SAP, Ágora y los grafos de goals** siguen con lo suyo. Migrarlos al enjambre es una decisión por cada uno.
- **Gate aplicado**: diff visible ☑ · regresión ☑ (capa A, y las suites en `prueba:tools`; la capa B la decide el laboratorio) · aprobación humana ☑ (al fusionar)
- **Aprobado por**: **lisagomez** (el laboratorio), al fusionar el PR

### 2026-12-31 — El departamento de software del trío (`/software`): un agente que escribe en su árbol, un Supervisor que lo juzga aislado, revisión CWE que arregla sola — radio: skill nueva (`SKILL.md`, `ORIGEN.md`), una plantilla de encargo nueva (`prompts/implementar.md`), las reglas de un Supervisor nuevo (`reglas/software.json`) y una superficie nueva del agente compartido del trío (escritura); la de lectura queda atada a su carpeta, también para `como-funciona`; sin modelo nuevo, `settings.json` ni `gates.json`

- **Cambio**:
  1. **`tools/software`, el departamento.**
     - Lo pide una tarea, o un plan de hasta seis partes con dependencias. El enjambre lo reparte de a dos, `detiene`
       si una parte no pasa y tiene presupuesto por plan (15 USD si no se dice otro, hasta 40).
     - Cada parte nace sobre lo aprobado de las suyas. Varias ramas sueltas al final se juntan con una tarea
       `integrar`, sin modelo (`git apply --3way`), y un choque escala.
     - Toda tarea lleva el criterio de prueba, su clase del routing (C8) y su alcance (herramientas de `tools/` que ya
       existen).
  2. **El Ejecutor** abre un árbol de git separado en la base (un commit fijo para todo el plan) y llama al agente de
     escritura con el modelo de la clase.
     - El paquete es la base, el parche contra la base (no contra HEAD) y lo que el agente afirma, que no cuenta.
     - Un reintento sigue en el mismo árbol y retoma la conversación con solo lo rechazado.
     - Si el agente dice que necesita una persona (una dependencia nueva, por ejemplo), la tarea escala sin reintento.
  3. **El Supervisor** aplica el parche en un árbol limpio y corre lo que él elige: `prepara-gate`, `tsc` del repo,
     ESLint sobre lo tocado y las pruebas de cada herramienta tocada.
     - Nunca corre los `scripts` del árbol.
     - Corre con `bwrap`: sin red, sin la carpeta personal, con el entorno vacío y escribiendo solo en su árbol. Sin
       `bwrap`, esos gates quedan `no_ejecutable`.
     - Mira además el texto del parche: alcance (leído del Orquestador, no del paquete), forma, prueba obligatoria,
       sin `any`, sin silenciar comprobaciones, sin secretos, archivos de hasta 500 líneas, RLS por tabla y
       debilidades CWE.
     - Tocar cómo se verifica (`verificacion_intacta`) escala a una persona.
     - 13 gates activos y 3 declarados inactivos: `cwe_logica`, `cumple_criterios` y `app_build_y_e2e`.
  4. **CWE** (pedido del laboratorio: «que revise los errores [de cwe.mitre.org] y los arregle»).
     - 17 reglas del Top 25 de 2026 (publicado el 2026-12-16) y vecinas, cada una con su arreglo, en lo que el parche
       agrega.
     - `--revisa-cwe` escanea la base sin modelo y sin gastar, y arma la tarea de arreglar lo encontrado.
     - En una revisión, el Supervisor busca en todo el código del alcance y no aprueba mientras quede una debilidad.
     - Lo que un patrón no ve quedó declarado. Una excepción (`cwe-ok`) la marca una persona, nunca el agente.
  5. **Autonomía** (pedido del laboratorio: «lo más autónomo posible»).
     - `--auto` concreta sola la entrega aprobada en una rama local `software/<nombre>`, recalculando la huella y sin
       push.
     - La skill corre sin volver a preguntar dentro del presupuesto por defecto.
     - Publicar (validate completo, push, PR) y fusionar siguen siendo del laboratorio.
  6. **El agente compartido del trío** (`tools/trio/src/agente/claude.ts`):
     - La superficie de escritura edita y crea solo dentro de su carpeta (`Edit(//<carpeta>/**)`), sin terminal, y no
       escribe en `.git`, `.claude`, `.github`, `.env*`, los `package.json` y sus candados ni la configuración de
       TypeScript, ESLint o Playwright.
     - **Las dos superficies quedan atadas a su carpeta**: ninguna herramienta se permite a secas, solo
       `Read(//<carpeta>/**)`. Esto cambia también el agente de `como-funciona`.
  7. **Lo compartido sube un nivel**: `gastoPorIntento` al trío (lo usaba `como-funciona` por su cuenta) y
     `scripts/lib/arnes.ts` (la clase → el modelo del arnés y el costo), que usan los dos CLI.
  8. La skill `/software`, su `ORIGEN.md`, los README del departamento, del trío y de `como-funciona`, los contratos de
     regresión de la skill (14), las cuentas de skills (37) y el inventario (`TPL-software`).
- **Por qué**: el laboratorio pidió analizar el departamento de software de Hermes OS (`trio-software`), tomar las
  mejores prácticas de su lógica e implementarlas aquí, sin puente con ese repo. Después pidió que fuera lo más
  autónomo posible y que revisara y arreglara las debilidades CWE. El análisis de Hermes encontró que su Ejecutor podía
  aprobarse solo:
  - el Supervisor corría los `scripts` del árbol que el Ejecutor acababa de escribir con permisos totales;
  - un commit vaciaba el diff;
  - la llave de servicio estaba en el entorno del modelo;
  - lo aprobado no estaba atado a lo publicado.

  Aquí se cerró cada uno; el detalle está en `ORIGEN.md`.
- **Evidencia** (2026-12-31, en el worktree):
  - **El agente atado a su carpeta, con `claude` real** (tres sondas, 0,03 USD):
    - escribir dentro, sí; fuera y en `.git`, negado;
    - leer fuera, negado;
    - con `Grep` permitido a secas, buscó fuera de su carpeta y encontró; con el permiso atado a la ruta, `Grep` y
      `Glob` dentro funcionan y fuera quedan negados.
  - **El aislamiento con `bwrap`, de verdad**: la prueba no vio la carpeta personal ni una variable del entorno, no
    salió a la red y no escribió fuera de su árbol.
  - **El Supervisor aislado sobre este repo, sin modelo**: un paquete real (una prueba nueva en el trío) se aprobó en
    156 s con los 12 gates de entonces corridos de verdad (`prepara-gate` de las 35 herramientas, `tsc`, ESLint, las
    pruebas del trío). El control negativo, el mismo paquete con la prueba en rojo, se rechazó en 151 s nombrando la
    prueba (1 de 200).
  - **El primer escaneo CWE del repo**: 29 avisos. 13 eran falsos positivos (el `exec` de una expresión regular o de
    SQLite tomado por un comando, la definición de un Worker, las guardas de `__proto__`), y 6 estaban en scripts de
    evidencia y de e2e. Las reglas se afinaron con esos casos, que quedaron como pruebas que deben callar. Quedan 14,
    todos nombres de tabla o de columna pegados en SQL, en `extractor-documental`, `oraculo-empresarial`, `plataforma`
    y el trío.
  - **Las corridas reales** (`--revisa-cwe --herramienta trio --auto`, con `claude` real). Había una debilidad: el `set`
    del `update` de PGlite se armaba con texto.
    - **La primera** escaló en 88 s por un error mío del contrato. El campo «necesita una persona» era un texto «vacío
      si no», y el modelo devolvió `""`. Costó 0,23 USD. El campo pasó a ser un sí o un no, con el porqué aparte, y lo
      cubren dos pruebas.
    - **La segunda** llegó a `lista` en 858 s y concretó sola la rama local `software/60899fdbc8a5`. Costó 1,22 USD
      según `claude` (1,17 por las tarifas del routing), en dos intentos:
      - **el primero** (0,30) agregó `identificador()` con lista blanca y su prueba, pero dejó `${sets}` en la consulta.
        La regla no sigue el flujo de los datos, y en una revisión se mira todo el archivo, así que la rechazó. El
        arreglo que viaja al Ejecutor ahora lo dice;
      - **el segundo**, retomado, costó 0,92, más que el primero, porque reescribió la función. Pasó a una consulta fija
        por columna dentro de la transacción. Encontró además que el filtro con `in` dejaba pasar nombres del prototipo
        (`toString`).

      El Supervisor corrió los 13 gates aislado en cada intento.
    - Revisé el cambio contra el criterio y va en este PR como su propio commit.
    - **Las otras tres herramientas** (`--revisa-cwe --auto`, 8 USD de presupuesto cada una). Corrieron una tras otra y
      dejaron cuatro aprendizajes que este PR ya trae:
      - **`extractor-documental`**: `lista` al primer intento, en 242 s y por 0,34 USD. Validó cada nombre en la
        interpolación misma, como pide la pista.
      - **`oraculo-empresarial`**: `lista` en el segundo intento, en 1422 s y por 4,21 USD (1,50 y 2,71). El primero
        volvió a dejar una variable armada antes y hizo crecer de 1064 a 1084 líneas un archivo que ya pasaba del tope.
        El segundo partió ese archivo en seis módulos. Los nombres que valida ya salen normalizados a `[a-z0-9_]`, así
        que no rompe datos que antes funcionaban. El hallazgo de las 500 líneas ahora pide lo nuevo en un módulo
        aparte, en vez de empujar a partir el archivo.
      - **`plataforma`**: escaló tras tres intentos (0,63 USD) por dos errores míos.
        - Una de sus pruebas corre `git status` sobre su árbol, y el aislamiento escondía el `.git` del repo. El agente
          lo señaló en cada intento como ajeno a su cambio, y tenía razón. Ahora se monta de solo lectura.
        - La regla CWE-89 no aceptaba `cols.map(identificador)`. Ahora acepta la función pasada como referencia.
      - **El informe no decía con qué se escalaba.** Ahora trae los últimos hallazgos de cada tarea que no pasó.
    - **Un hallazgo de la medición**: la línea `Lee …/trabajador.md` apuntaba al repo, que el agente ya no puede leer.
      Ahora apunta a la copia del árbol (con su sabotaje en rojo). La segunda corrida ya lo llevaba.
  - **La suite del departamento**: 41/41, sin modelo. **23 sabotajes**, cada uno en rojo y compilando:
    - el Supervisor corre `npm run` del árbol;
    - el diff contra HEAD;
    - la verificación sin escalar;
    - sin alcance;
    - sin prueba obligatoria;
    - la revisión ignorada;
    - `fetch` sin su excepción;
    - `bwrap` con red o con el entorno;
    - concretar sin huella;
    - juntar sin `--3way`;
    - pedir una persona ignorado;
    - un plazo vencido como pasado;
    - `cwe-ok` permitido al agente;
    - archivos largos sin tope;
    - una base ajena aceptada;
    - cobrar lo que ya estaba;
    - la línea de `trabajador.md` fuera del árbol;
    - la escritura o la lectura sin atar a la carpeta;
    - el `.git` sin montar;
    - la función por referencia sin contar;
    - escalar sin el último hallazgo.

    Tres se escribieron primero de forma que no compilaban o dejaban viva la mitad de la protección; rehechos, salieron
    en rojo. El del `.git` con escritura siguió en verde porque esa escritura no hacía falta; se quitó y quedó solo la
    lectura.
  - **La suite del trío**: 201/201; la de `como-funciona`, 27/27.
  - `tsc` del repo y ESLint, limpios. La regresión de capa A da 256/256, con los 14 contratos nuevos.
    `verify:gobernanza` y `mide:contexto` en verde: la descripción de la skill se acortó para caber en el presupuesto
    de cada sesión.
  - El `validate` completo: lo cita el PR.
- **Lo que queda abierto** (esta entrada NO lo aprueba):
  - **la app (`src/`) queda fuera**: su build pide red (las fuentes) y sus pruebas, un servidor y Playwright. Falta un
    runner aislado que lo dé; `app_build_y_e2e` está declarado e inactivo;
  - **las debilidades de lógica** (autenticación, autorización, subida de archivos) no se ven con un patrón:
    `cwe_logica` está declarada e inactiva, y que el cambio cumpla los criterios lo juzga quien concreta;
  - **los arreglos de `extractor-documental`, `oraculo-empresarial` y `plataforma`** van en un PR aparte, con su propio
    validate. El del Oráculo parte un archivo: revisarlo es más que un arreglo de seguridad;
  - **retomar no siempre ahorra**: en el trío y en el Oráculo, el reintento retomado costó más que el primero, porque
    reescribió más;
  - **la regla CWE-89 no sigue el flujo de los datos**: la pista lo dice, y aun así el Oráculo cayó una vez en lo mismo;
  - **el agente escribe sin terminal**: no compila ni corre pruebas, y aprende de los rechazos. Darle una terminal
    (aislada) es otro CDC, si la medición muestra demasiados reintentos;
  - **juzgar cuesta unos 150 s por paquete**, la mayor parte en construir las 35 herramientas; los juicios van de a uno;
  - **`bwrap` es requisito**: donde no hay espacios de nombres de usuario, el departamento no corre.
- **Gate aplicado**: diff visible ☑ · regresión ☑ (capa A, y las suites en `prueba:tools`; la capa B la decide el laboratorio) · aprobación humana ☑ (al fusionar)
- **Aprobado por**: **lisagomez** (el laboratorio), al fusionar el PR

### 2026-12-31 — `goal-compiler`: un revisor con contexto limpio y una RUBRICA en cada goal, una red de seguridad que para por causa repetida, y fuera lo que sobraba — radio: skill (`SKILL.md` con su `description`, sus dos referencias, `grafo2plan.py`, un script nuevo y `README-PAQUETE.md`) y su contrato de capa A; sin modelo, prompt de sistema, `settings.json` ni `gates.json`

- **Cambio** (rama `skills/goal-compiler-juez`, desde `main` `df33e803`):
  1. **El juez no es el constructor.** Una sección nueva y una fila nueva en la tabla de capas:
     - la plantilla A suma `## RUBRICA`: de 3 a 6 criterios de calidad del outcome, cada uno puntuable por separado
       (cumple, no cumple, no concluyente), distintos de la lista de evidencias;
     - en la plantilla B, «lista las formas en que podría estar mal y resuélvelas» deja su sitio al veredicto de un
       revisor con contexto limpio: la RUBRICA criterio por criterio, cada hallazgo con su comando y su salida;
     - el modelo del revisor sale de `routing-modelos.json` (`revision-de-codigo`). Otro proveedor, solo si el dato
       puede salir (C4).
  2. **La red de seguridad.** La plantilla B decía «si tras [N] turnos no converges». Ahora para con «3 rojos seguidos
     por la misma causa, [N] turnos sin un criterio o lazo nuevo en verde, o una decisión que solo toma el
     laboratorio». Al segundo arreglo que cae por la misma causa, se escribe la premisa y se prueba antes del tercero
     («Atacar la premisa», de `turno25-mode`). Una nota dice por qué.
  3. **Restar**:
     - la regla de los 4000 caracteres vivía en cuatro secciones. Queda una, que manda a `scripts/mide-bloque.mjs`:
       rojo por encima de 4000 y aviso por encima de 3000. Salen la sección «Límite duro» y su anti-patrón, y entra
       el anti-patrón «Cerrar con autocrítica»;
     - el objetivo del bloque pasa de «<2000» a 3000;
     - sale la sección del metagrafo, y el conectoma deja la Fase 1.5, la Fase 5 y `loop-vs-grafo.md`: el grafo vive
       en `docs/goals/<slug>-grafo.json`;
     - la plantilla A guardaba el spec en `youtube/videos/.../specs/`. Ahora va en `docs/goals/<slug>.md`, donde lo
       lee `verifica:specs`, y el bloque en `docs/goals/<slug>-goal.txt`;
     - `grafo2plan.py` decía «spawnear subagente (Sonnet)» y «checkpoint de Daniel». Ahora dice «(modelo según
       routing-modelos.json)» y «checkpoint del laboratorio». «Daniel» pasa a «el laboratorio» donde la skill dice
       quién decide: cuatro veces en el `SKILL.md` y dos en las referencias. Las dos citas fechadas («Daniel, 4 jul»,
       «nombrado por Daniel, 21 jul») se quedan: son del autor de SaaS Factory, no del laboratorio;
     - `goal-mechanics.md` pierde «Opus 4.8 viene en xhigh» y los precios de Fable 5: los del día viven en
       `routing-modelos.json`;
     - la `description` conserva todos los disparadores y pierde la explicación del grafo;
     - `README-PAQUETE.md` dice «Contiene 5 archivos» (decía 4).
  4. **Contrato de capa A**: cuatro patrones nuevos (el revisor del bloque, la RUBRICA de la plantilla, la red por
     causa y «ningún bloque se entrega sin su salida») y una forma prohibida, `public/conectoma`.
  5. **Tras la revisión del PR #528** (CodeRabbit dejó siete hallazgos, verificados uno a uno; uno más, propio):
     - **el goal cierra con toda la RUBRICA en «cumple».** El HECHO aceptaba cada hallazgo «cerrado o listado», y un
       «no cumple» listado dejaba cerrar, contra «no concluyente no es un pase». Solo las notas fuera de la RUBRICA se
       listan;
     - **la RED DE SEGURIDAD cierra como BLOQUEADO.** Decía «detente y reporta», pero el evaluador solo acepta lo que
       dice la condición, y la salida BLOQUEADO cubría solo lo que da una persona. Ninguno de los cinco bloques reales
       le daba salida a la red;
     - `grafo2plan.py`: una arista de agente lleva su `clase` del routing (sin ella, `implementar-feature`) y el plan
       nombra su modelo; una clase que el routing no tiene para el script (C8). Sin routing, el plan nombra la clase;
     - `goal-mechanics.md` mandaba a `precios`, que solo tiene metadatos: las tarifas están en
       `niveles.<nivel>.precio`. Y la proporción 5 a 1 vale para los niveles de Anthropic, no para los abiertos;
     - `README-PAQUETE.md` y el `SKILL.md` dicen qué pasa sin `routing-modelos.json`: el modelo de la sesión, en
       contexto limpio;
     - `mide-bloque.mjs` sale con 2, no con 1, si un archivo no se lee;
     - cuatro patrones más de capa A: el tope de turnos sin avance, la premisa, la RUBRICA entera en «cumple» y la red
       como salida BLOQUEADO.
- **Por qué**: el laboratorio pidió comparar `goal-compiler` con `arena` y `architect` de pstack (`cursor/plugins`
  `6806285b`, MIT) y preparar los puntos 1, 5 y 6 del análisis (2026-12-31). No se copia texto de pstack. Se toman dos
  ideas, la rúbrica y el juez que no construyó (`arena`, `interrogate`), y un principio que ya estaba en la casa.
  Lo medido:
  - de los cinco bloques de goal de la carpeta principal (tres en `main`), cuatro pedían a mano un «revisor fresco» o
    una «revisión ciega con otro modelo», y los cinco paraban por «3 rojos seguidos por la misma causa». La plantilla
    iba por detrás de la práctica;
  - en landing-nicho el Supervisor aprobó tres frases falsas, y se cazaron leyendo, no con una prueba
    (`docs/goals/landing-nicho-parada.md`);
  - ningún bloque medido cumplía «<2000»: van de 2 291 a 2 885 caracteres;
  - el plan de `grafo2plan.py` sobre `growth-nova-grafo.json` decía «Sonnet» en 22 pasos: el plan que se pega en el
    spec se saltaba el routing (C8);
  - este repo no tiene ningún archivo de conectoma, y la sección del metagrafo mandaba a actualizar uno.
- **Evidencia** (2026-12-31, en el worktree):
  - **Capa A**: 248/248, con los 11 contratos de `goal-compiler` (9 nuevos). Nueve siembras, una por contrato nuevo, y
    cada una tumba la capa A en el suyo (1 de 248): quitar el revisor del bloque; quitar la RUBRICA de la plantilla;
    volver a la red por turnos; escribir «el bloque se entrega con su salida»; volver a citar `public/conectoma`;
    quitar el tope sin avance; quitar la premisa; volver a «cerrado o listado»; y sacar la red de BLOQUEADO.
    Restaurado el archivo (`cmp` idéntico), 248/248 otra vez.
  - `mide-bloque.mjs` sobre los tres bloques de `main`: 2 290, 2 879 y 2 884, uno menos que `wc -m` porque no cuenta
    el salto de línea final. Sale con 0; con 1 sobre un archivo de 4 001 caracteres; con 2 sin argumento o con un
    archivo que no existe.
  - `grafo2plan.py` sobre `growth-nova-grafo.json` da el mismo plan (15 fases, 7 con paralelismo): solo cambian las 22
    etiquetas del ejecutor, que ahora dicen `implementar-feature → anthropic/claude-sonnet-5`. Sin routing a mano, el
    plan nombra la clase; con una clase que el routing no tiene, el script sale con 1 y nombra la arista.
  - `mide:contexto`: lo que se paga en cada sesión baja de 12 392 a 12 330 de 12 500 (la `description`, 62 tokens). La
    suma de los skills sube de 95 598 a 95 786, y esa se paga solo al invocar.
  - `verifica:specs` 365/365, `verify:gobernanza` 183/183, `verifica:inventario` al día y `quick_validate.py` de
    `skill-creator`, válido.
  - El `validate` completo: lo cita el PR.
- **Lo que queda abierto** (esta entrada NO lo aprueba):
  - **la conducta no está medida.** La capa A prueba que las reglas están escritas y no se pierden, no que un goal con
    revisor cierre mejor. Lo dirá el próximo goal compilado y su post-mortem;
  - **la plantilla del bloque crece 418 caracteres** (de 1 415 a 1 833), por el revisor y la red. Los bloques reales
    ya llevaban casi todo eso a mano;
  - **un criterio que no puede llegar a «cumple»** ya no deja cerrar el goal como HECHO: lo para la red y cierra como
    BLOQUEADO. Es más estricto que antes, a propósito;
  - **el revisor cuesta** una corrida de `revision-de-codigo` por goal;
  - **fuera de este CDC**, los puntos 2, 3, 4 y 7 del análisis: atacar la DoF antes de entregarla, `arena` para
    compilar goals con grafo o caros, las dos formas de `architect` dentro del bloque con la traza de los contratos que
    toca el goal (reescribir el JSON del inventario se repitió en dos post-mortems y no está en ninguna regla), y «más
    hondo antes que más grande»;
  - **la capa B** la decide el laboratorio.
- **Gate aplicado**: diff visible ☑ · regresión ☑ (capa A; la capa B la decide el laboratorio) · aprobación humana ☑ (al fusionar)
- **Aprobado por**: **lisagomez** (el laboratorio), al fusionar el PR

### 2027-01-01 — la sesión avisa cuando arranca sobre una copia de `main` atrasada: hook nuevo `aviso-main-atrasado` en SessionStart — radio: configuración del agente (`.claude/settings.json`, SessionStart), un hook nuevo y dos comprobaciones de `verify:gobernanza` (183 → 185); sin modelo, skill, prompt ni `gates.json`

- **Cambio**:
  1. hook nuevo `.claude/hooks/aviso-main-atrasado.mjs`, en SessionStart de `.claude/settings.json`:
     - solo actúa si la copia donde arranca la sesión está en `main`. En otra rama sale sin tocar la red;
     - trae `origin/main` con un tope de 4 s. Sin red, compara con el último `origin/main` que conoce y lo dice;
     - si la copia va por detrás, le dice al agente cuántos commits, qué cambia de lo que se carga al arrancar (memoria,
       `AGENTS.md` o `CLAUDE.md`, rules, skills, `settings.json`), cómo leer la versión al día
       (`git show origin/main:<ruta>`) y si un avance rápido chocaría con los cambios sin guardar. A la persona le
       enseña una línea;
     - solo avisa. Avanzar la copia lo decide el laboratorio, porque otra sesión puede estar escribiendo en ella;
     - nunca frena el arranque: cualquier error sale con 0 y en silencio. El tope en `settings.json` es de 10 s;
  2. `verify:gobernanza` suma 2 comprobaciones (183 → 185), como con `frena-fusion`: que `settings.json` cablee el
     hook, y que el aviso vea sus 11 siembras (6 que avisan y 5 controles). Los dos README dicen 185;
  3. el `_comentario` de `settings.json` describe el hook, y el inventario lo suma a la unidad de gobernanza.
- **Por qué**:
  - el 2027-01-01 la copia de `main` donde arrancan las sesiones iba 158 commits por detrás. La sesión cargó la nota
    vieja de push y PR, que decía que el modo automático los bloqueaba; la nota al día decía lo contrario desde el
    2026-12-27 (#490). Nada lo avisaba;
  - el agente propuso el hook al encontrar el desfase, y el laboratorio pidió el CDC el mismo día.
- **Evidencia** (2027-01-01):
  - `verify:gobernanza` 185/185, con las 11 siembras del aviso. Tres roturas, una por una, y cada una cae en su
    comprobación: el hook fuera de `settings.json`, el aviso en cualquier rama y un prefijo que no es carpeta contado
    como choque. Los dos archivos, restaurados (`cmp` idéntico);
  - de punta a punta sobre repos git desechables, con un origen y una copia dos commits atrás: avisa; con un archivo
    sin guardar que llega, dice que chocaría; con el remoto inalcanzable, compara con el último conocido y lo dice. Al
    día, en otra rama, fuera de un repo o sin `git` en el PATH, sale con 0 y sin salida;
  - una sesión real (`claude -p`, Haiku 5.5) sobre esa copia recibió el aviso literal como contexto de SessionStart;
  - sobre la copia real de `main`, 4 commits atrás tras fusionarse el #528: tarda 1,2 s con red y avisa «cambian
    skills (6)»;
  - el `validate` completo: lo cita el PR.
- **Lo que queda abierto** (esta entrada NO lo aprueba):
  - **cada arranque en `main` hace un `git fetch`**, 1,2 s medidos. En otra rama no;
  - **el aviso entra en el contexto** solo cuando la copia va atrasada, unos 130 tokens. `mide:contexto` no lo cuenta,
    porque mide lo que se carga siempre;
  - **solo mira `main`**. Un worktree no recibe aviso aunque su rama vaya por detrás, porque carga lo de su rama;
  - **avanzar la copia sigue siendo a mano**, con la pregunta al laboratorio;
  - **la capa B** la decide el laboratorio.
- **Gate aplicado**: diff visible ☑ · regresión ☑ (`verify:gobernanza` con siembras y contrapruebas; sin skill no hay capa A que tocar; la capa B la decide el laboratorio) · aprobación humana ☑ (al fusionar)
- **Aprobado por**: **lisagomez** (el laboratorio), al fusionar el PR

### 2027-01-01 — marca Turno 25 v2: una sola marca desde la ficha oficial y la plantilla de turno25.com, el marco de Emil como doctrina de movimiento y un registro de vitrina medido — radio: design-system y plantilla (re-auditoría), dos revisores que cambian (`revisa:interfaz` y `marca:contraste`) y el manifiesto de gates (`generados` suma una ruta y `revisa:interfaz` reescribe su guarda: CDC completo); sin modelo, skill, prompt, `settings.json` ni gates nuevos o apagados

- **Cambio**:
  1. `tokens.json` pasa a `2.0.0`, desde la ficha oficial (`#FF9900`, `#666666`, blanco) y el `:root` de la plantilla:
     naranja 50-900 con sus anclas, grises fríos, pizarra, los colores de Turnito y el aviso movido al amarillo
     (`#E0B000`); `fg-3` es el pizarra (5,27:1 sobre papel); Plus Jakarta Sans e IBM Plex Mono; movimiento en dos
     registros (interfaz: la curva de salida de Emil, entrada-salida de Emil, 160/200/250 ms; vitrina: sus duraciones,
     distancias, escalón, resorte, desenfoques, tope de 3 bucles); una sección `landing` con los nombres de la plantilla
     y otra `logo` con sus archivos;
  2. el generador (`scripts/marca/genera.mjs`) suma una salida, el CSS de turno25.com (`@font-face` locales y el `:root`
     de la plantilla con tripletes RGB para las transparencias), copia las fuentes a la landing y su `--comprueba` las
     compara byte a byte. `--contraste` pasa a tabla por nivel (texto, grande, contorno, prohibido), falla si un par
     permitido no llega, y trae `--prueba`;
  3. fuentes vendorizadas en `src/app/fuentes/` con `ORIGEN.md` (fuente oficial, commit o versión, integridad npm y
     sha256), OFL al lado; sale Source Sans 3;
  4. turno25.com: sin Google Fonts (CSP `font-src 'self'`, sin `fonts.googleapis.com` en `style-src`); el CSS de la
     plantilla sin colores, familias ni valores de movimiento escritos a mano; `vitrina.css` con los patrones de
     vitrina; `sitio.js` lee las curvas con CustomEase (vendorizado de `gsap@3.13.0`, integridad comprobada), pausa los
     bucles fuera de pantalla y con el botón, y las cifras caen por dígito; el fondo CPQ y las páginas legales pasan a
     la paleta; correcciones de Emil (sin `transition: all`, respuesta al presionar, progreso en `scaleX`, campos de
     16 px) y el carril del recorrido recortado a su columna;
  5. `revisa:interfaz`: alcance de turno25.com sin inventario (curvas y duraciones sueltas, color fuera de la paleta,
     fuente externa y las de movimiento), la regla `vitrina-en-interfaz` en `src/` salvo el muestrario, sale
     `sutil-chico` (su motivo, el 4,04:1 de `fg-3`, ya no existe). Cada regla nueva con su siembra;
  6. `.claude/gates.json`: el artefacto `marca-turno25` de `generados` suma `sitios/turno25/public/assets/css/marca.generada.css`
     y `src/app/fuentes/*` en sus fuentes; la guarda de `revisa:interfaz` describe su alcance nuevo. Ningún gate entra,
     sale, se apaga ni cambia de comando;
  7. la app en v2: `layout.tsx` carga las familias nuevas, el `Button` compartido responde al presionar, la capa del
     laboratorio y su composición llevan el naranja nuevo, y el muestrario vivo entra en `/laboratorio-marca`, con su
     enchufe (una sola intención, `muestrario.abre`, de solo lectura) y su asiento en el inventario (`TPL-marca-turno25`
     lo cubre);
  8. consumidores: `tools/landing-nicho` (la galería saca su `:root` de los tokens; el logo oficial en lugar de
     `null`; la regla dura «neutros cálidos» pasa a «neutros fríos de la ficha oficial», también en
     `docs/goals/landing-nicho-casa.json`, cuya aprobación del 2026-11-05 cubre promesas y nichos, no la marca) y sus
     pruebas;
  9. `turno-25.md` reescrito a v2 con capturas nuevas; el README de design systems lo refleja;
  10. scripts nuevos: `marca:vitrina` (bucles, CSP, red, movimiento reducido, cuadros y el muestrario, con
      `--contraprueba`) y `marca:sirve-landing`; `marca:capturas` acepta `--vista`.
- **Por qué**:
  - el spec `docs/goals/marca-turno25-v2.md`, compilado con el laboratorio el 2027-01-01: marca única (no hay dos
    naranjas en la casa) y la landing en la misma rama. Publicarla sigue siendo un gate aparte;
  - la app usaba la guía v1.0 y turno25.com la ficha oficial: dos naranjas, dos familias y dos juegos de neutros.
- **Evidencia** (2027-01-01, worktree `marca/turno25-v2`):
  - `marca:contraste`: 55 pares permitidos en su nivel y 3 prohibidos, declarados. `--prueba` caza la siembra;
  - `revisa:interfaz`: 764 archivos de `src/` sin nada que suba y 13 de turno25.com con 0 hallazgos; `--prueba` con 11
    de 11 reglas de `src/` y 8 de 8 de la vitrina cazadas, sin falsos positivos;
  - `marca:vitrina`: cero peticiones fuera de localhost, cero errores de consola y cero violaciones de CSP en `/` y
    `/cotizador/` a 1440 y 375 px; como mucho 3 bucles a la vez y ninguno fuera de pantalla (la contraprueba da rojo);
    con movimiento reducido, cero animaciones; 60 cuadros por segundo en la emulación móvil, sin tareas largas;
  - naranja por captura: interfaz 0,31-4,73 %, vitrina 0,32-7,74 %;
  - `genera.prueba.mjs` 26/26 (una nueva: el lockup de la plantilla es el del recorte oficial, con contraprueba);
    `landing-nicho` 314/314; `verifica-generados` 81 comprobaciones y 8 siembras; `verify:gobernanza` 185/185;
    regresión de capa A 265/265;
  - el `validate` completo tras el commit: lo cita el PR.
- **Lo que queda abierto** (esta entrada NO lo aprueba):
  - **el isotipo de la ficha**: la ficha dibuja un infinito rotado 90°; la entrega y la plantilla usan el Squircle
    [25] V5.5, que es el que toma la v2;
  - **área de respeto (0,375 de la altura) y tamaño mínimo (96 px)** del logo, medidos en la plantilla y no escritos
    en la ficha;
  - **el aviso de privacidad v1.2** sigue declarando Google Fonts; tras la v2 declara de más. Quitar la línea es del
    laboratorio y su abogado;
  - **publicar turno25.com** es un gate aparte: `despliega.sh` no se corrió, ni en `--dry-run`. Nada salió del repo;
  - **la rama `plataforma/marca-turno25`**, sin fusionar ni PR, copia las fuentes v1.0 y suma otra salida al generador:
    chocará si algún día se fusiona;
  - **la capa B** la decide el laboratorio.
- **Gate aplicado**: diff visible ☑ · regresión ☑ (capa A 265/265; `verify:gobernanza` 185/185; siembras y contrapruebas de los dos revisores, de `marca:vitrina` y de la prueba del logo; la capa B la decide el laboratorio) · aprobación humana ☑ (al fusionar)
- **Aprobado por**: **lisagomez** (el laboratorio), al fusionar el PR

### 2027-01-02 — marca Turno 25 v2, seguimiento: el isotipo de la entrega, lo que pidió la revisión de #536 y #535 restaurado — radio: design-system (una decisión de marca), tres revisores que cambian (`revisa:interfaz` suma dos reglas y amplía una; `marca:contraste` mide por alias y suma una siembra; `revisa:voz` pasa de 10 a 23 superficies y su regla de emoji deja de cazar «©»), plantilla y JS de turno25.com, una composición de producto, dos chequeos del Supervisor de `landing-nicho` y su contrato (el logo propio de la marca, con origen «marca») y 19 archivos de Estratega 360 que vuelven a como los dejó #535; sin `gates.json`, modelo, skill, prompt ni `settings.json`

- **Cambio**:
  1. **#535 restaurado.** El commit de #536 (`eed6d400`) se comprimió con `git reset --soft origin/main` sobre un
     `origin/main` que ya traía #535, con el árbol de antes, y revirtió sus 19 archivos de Estratega 360 (lo vio
     CodeRabbit; #536 se fusionó así). Vuelven exactamente a como estaban en `0c90947e`. Es un error del agente: la
     regla que lo evita va en «Lo aprendido»;
  2. **el isotipo, decidido por el laboratorio** («basate en la entrega», tras detenerse el goal por su red de
     seguridad): el Squircle [25] de la entrega (`isotipo-turno-25.svg`), no el infinito rotado 90° que dibuja la
     ficha. El tamaño mínimo, 96 × 28 px, es la regla de la plantilla de la entrega a 540 px o menos; el área de
     respeto, 0,375 de la altura, el menor aire que la entrega deja al lockup (15 px sobre 40 en la barra a 1440 px,
     medido con Playwright). Queda en `tokens.json` → `logo`, en `turno-25.md` y en la enmienda de la spec 034;
  3. **lo que pidió la revisión de #536**, comprobado uno por uno:
     - `marca:contraste` mide la vitrina por los alias que escribe el CSS de la landing (`--or-ink`, `--slate`…), no
       por tokens fijos; `--prueba` suma la siembra «`--or-ink` en naranja 500», que antes pasaba;
     - `revisa:interfaz` tumba en turno25.com un `duration:` o un `ease:` de GSAP escrito a mano y una fuente pedida a
       cualquier host, no solo a Google (10 reglas de vitrina). `sitio.js` lee todo de los tokens, con tres duraciones
       nuevas para la coreografía del hero (`escena` 1,8 s, `latido` 5,5 s, `inercia` 1 s); las partículas pasan a la
       entrada-salida y los resortes de GSAP al de la vitrina;
     - el SMIL del fondo de `/cotizador/` seguía corriendo con el hero fuera de pantalla y la medición no lo veía:
       ahora se pausa, y `marca:vitrina` lee `animationsPaused()` en la pasada de bucles y en la de movimiento reducido;
     - sin JS, el sello y las cifras se ven (solo arrancan ocultos con `data-v-js`); con movimiento reducido, la
       pulsación y el hover del botón quedan en `transform: none`;
     - dos gráficas de la app (Estratega 360 y Cerebro de anuncios) dibujaban su línea en naranja 500 sobre blanco,
       2,14:1: pasan a `marca-suave-fg` (5,53:1 en claro, 9,10:1 en oscuro);
     - el muestrario entra en la composición del laboratorio (su intención `muestrario.abre` no se enrutaba);
       `marca:vitrina` falla en cada pasada con lo que registra y su resumen dice solo lo que corrió; `sirve-landing`
       responde 400 a una ruta mal codificada y compara la carpeta con su separador;
     - la spec 034 anota con fecha RF-49 y la v1.1, que la v2 deja atrás; «Un logo: aún no existe» sale de lo prohibido
       de `docs/goals/landing-nicho-casa.json`;
     - las landings de nicho declaraban el logo y no lo pintaban, sin avisar. Ahora la cabecera pinta el recorte oficial
       (`logo-turno-25-recorte.svg`, a 28 px) y el paquete lo lleva como `marca/logo.svg`, con origen «marca» en su
       procedencia (el contrato suma ese origen). El Supervisor lo acepta solo si es el archivo que declara la referencia
       aprobada, en el destino fijo del render, y la especificación dice lo mismo: `prueba_con_fuente` sigue tumbando
       cualquier otro `<img>` de logo, y `imagenes_con_procedencia` tumba una imagen «marca» que no sea el logo de la
       referencia. Tres siembras nuevas; sin el logo en la referencia no hay excepción. Sin logo, la cabecera escribe
       el nombre, como antes;
     - `revisa:voz` no revisaba turno25.com ni el muestrario, y su regla de emoji (`\p{Extended_Pictographic}`) cazaba
       el «©» del pie. Ahora revisa 23 superficies (suma la plantilla y los mensajes de turno25.com y los seis archivos
       del muestrario) y solo caza emoji de verdad (`\p{Emoji_Presentation}` o un pictograma con el selector U+FE0F),
       con dos pruebas nuevas: «❤️» cae y «© ® ™» no;
     - `marca:vitrina` imprime los errores de consola de cada captura (sección de la landing, sección y patrón del
       muestrario), no solo los de cada página.
- **Por qué**: la decisión de marca que la ficha y la plantilla no resolvían, tomada por el laboratorio; y una
  revisión que encontró defectos reales, tres de ellos contra lo que el goal exigía (bucles en pausa fuera de pantalla,
  la tabla de contraste, AA en la app) y uno que deshacía trabajo ya fusionado.
- **Evidencia** (2027-01-02, worktree `marca/turno25-v2-seguimiento`):
  - comando del §9.1 del spec `docs/goals/marca-turno25-v2.md`: en verde;
  - `marca:contraste`: 55 pares permitidos en su nivel y 3 prohibidos, declarados; `--prueba` caza sus dos siembras;
  - `revisa:interfaz`: 764 archivos de `src/` sin nada que suba y 13 de turno25.com con 0 hallazgos; `--prueba` con 11
    de 11 reglas de `src/` y 10 de 10 de la vitrina, sin falsos positivos. El `sitio.js` anterior da 22 hallazgos con
    las reglas de GSAP (7 curvas y 15 duraciones);
  - `marca:vitrina`: cero peticiones fuera de localhost, errores o violaciones de CSP en `/` y `/cotizador/` a 1440 y
    375 px; como mucho 3 bucles a la vez, ninguno fuera de pantalla (GSAP, CSS y SMIL; la contraprueba da rojo); con
    movimiento reducido, cero bucles y el SMIL en pausa; 60 cuadros por segundo en la emulación móvil. Con el
    `fondo-cpq.js` anterior, el SMIL seguía corriendo con el hero fuera de pantalla; con el de ahora, en pausa;
  - el muestrario a 1440 y 375 px, en claro y oscuro, con sus 11 patrones antes y después, sin errores; banco y acceso
    en v2 a los dos anchos, del 1,26 % al 4,73 % de naranja;
  - `revisa:voz`: 23 superficies sin hallazgos; `--prueba` caza sus 9 siembras y no cuenta «© ® ™». Con una frase de
    relleno sembrada en el hero de turno25.com (`mensajes/generica.json`) da 4 hallazgos y sale con 1;
  - `landing-nicho` 317/317 (tres siembras nuevas del logo); con la excepción del logo apagada cae el control sin
    sembrar, y con ella siempre encendida caen las dos siembras de `prueba_con_fuente`; `genera.prueba.mjs` 26/26;
  - el `validate` completo tras el commit: lo cita el PR.
- **Lo aprendido** (Auto-Blindaje): comprimir una rama con `git reset --soft origin/main` después de un `fetch` que
  movió `main` mete en el commit el árbol viejo de todo lo que otros fusionaron entretanto. Antes de subir: `git diff
  --name-only origin/main HEAD` solo puede listar lo que la rama tocó a propósito; si aparece algo ajeno, se rehace
  sobre `main` (`git rebase origin/main`, o el árbol reconstruido con esos archivos de `main`).
- **Lo que queda abierto** (esta entrada NO lo aprueba):
  - **el aviso de privacidad v1.2** sigue declarando Google Fonts: declara de más. Es del laboratorio y su abogado;
  - **publicar turno25.com** es un gate aparte: `despliega.sh` no se corrió, ni en `--dry-run`;
  - **la capa B** la decide el laboratorio.
- **Gate aplicado**: diff visible ☑ · regresión ☑ (capa A y `verify:gobernanza` en el `validate`; siembras y contrapruebas de los tres revisores, de `marca:vitrina` y del Supervisor de `landing-nicho`; la capa B la decide el laboratorio) · aprobación humana ☑ (al fusionar)
- **Aprobado por**: **lisagomez** (el laboratorio), al fusionar el PR

---
