# El grafo de Hermes traído a la casa — Spec del goal

> **Spec**: `.claude/specs/004-grafo-de-conocimiento/` (este goal la sirve a agentes y servicios; la cabecera de la 004 lo cuenta desde el 2026-12-25).

> Compilado el 2026-12-16 con `/goal-compiler` a partir de «revisa el grafo `businessos/grafo/README.md` e
> impleméntalo en este repo» y de cuatro decisiones del laboratorio de ese mismo día (abajo, literales).
> Forma: **GRAFO** (4 de 4 en el diagnóstico: especialidades separadas, paralelismo real, flujo legible como
> diagrama y un criterio distinto por nodo). Grafo: `docs/goals/grafo-servicio-grafo.json`. Plan compilado: al final.

## MISIÓN

Que la casa tenga **un solo cerebro regulatorio**, servido por el grafo que ya funcionó en Hermes y alimentado por
**todo** el conocimiento de la fuente única.

**Hoy**:
- La fuente ya es una. Desde el PR #325 de Hermes (2026-09-28), su `reglas.json` se genera de un recorte de la fuente
  única fijado en `businessos/grafo/seed/paquete/PIN.json`: `@tu-scope/conocimiento@0.2.0`, sus 17 dominios.
- Pero hay dos motores (el Python de Hermes y el TS de aquí) y el conocimiento llega a pedazos:
  - Hermes sirve 17 dominios;
  - aquí hay 19 y ningún servicio: nadie fuera de un proceso de Node puede preguntarle nada.
- El runtime de Hermes sigue sin el seed aplicado: la Fase 4 de su PRP está bloqueada mientras la red del servidor
  siga cortada.
- La salud del conocimiento nunca se portó aquí (riesgo 2 de la autocrítica del PRP-005).

Cuando termines, debe existir esto:

1. **El grafo de Hermes, en este repo, con su historia y limpio.** Entran:
   - el servicio (`grafo`);
   - el puente A2A (`grafo-a2a`) y la puerta pública (`grafo-gate`);
   - **el seed completo**: pin, recorte, generadores, gate de procedencia, esquema, SQL, huellas y medidor de
     diferencias;
   - el aviso de vigencias (`revisar-vigencias.py`).

   Se importa como se importó el ERP (PRP-004), no se reescribe desde cero. Limpiarlo es parte del trabajo.
2. **Todo el conocimiento: los 19 dominios** de la fuente única en 0.4.0 (104 reglas), nombrados uno por uno. Son los
   17 de Hermes y dos que Hermes nunca tuvo, los dos con cita `interna` y vocabulario propio:
   - `sap-soporte` (dimensión `soporte_sap`: `solucion_conocida` o `escalar_al_experto`);
   - `mx-guion-documental` (dimensión `estilo-guion`: `bloquea`).

   Para servirlos, el código de Hermes sube al contrato de aquí:
   - **vocabulario por dimensión** (RF-1): el `Estado` global de Hermes y su gate de procedencia rechazan esos
     veredictos;
   - **fallo tipado con `motivo`** (RF-6): en esas dimensiones no existe `dudoso`, así que el fail-safe no puede ser un
     veredicto;
   - **cita por dominio** (RF-5): Hermes cita siempre, y su puente A2A rechaza una respuesta sin fuentes.
3. **Fallo tipado de punta a punta.** Sin regla, en conflicto, sobre el tope, con el conocimiento inválido o con algo
   caído, la respuesta **no tiene forma de veredicto**. El incidente del 2026-07-09 (un bot de Hermes dijo «el grafo
   no está disponible» y, en el mismo mensaje, dio un «Veredicto: PERMITIDO» con checklist) se vuelve un caso de
   regresión que ya no puede pasar.
4. **Postgres propio** (no Supabase), el de Hermes, en un contenedor por digest. Guarda dos cosas, separadas:
   - **El conocimiento sembrado** desde el seed completo, por migración idempotente.
   - **La bitácora de evaluaciones**:
     - de solo añadir, **impuesto en la base**: el rol del servicio no puede actualizar ni borrar;
     - separada por vertical con un rol por vertical y RLS, para conservar la frontera de radio de daño entre
       `negocio` y `clientes` (`docs/FASE0-INFRAESTRUCTURA.md` §2);
     - cada evaluación guarda la identidad del conocimiento con que se calculó y se puede **reproducir**.

   Resembrar no toca la bitácora. En Hermes sí la tocaba: los dos viven en la misma base y un reseed real es recrear
   el volumen (lo dice su `db.py`), así que se borraban las evaluaciones.
5. **La salud del conocimiento**, portada de `e122f54` y no de `97d9f9e`. Hermes ya la tradujo al leer el paquete:
   - una regla cerrada no es un error;
   - el hueco real es `sin_reemplazo`, y solo eso alerta.

   El aviso llega a la vertical `negocio`.
6. **La cara A2A** (`grafo-a2a`): Agent Card y JSON-RPC, determinista, opaca, sin modelo y fail-closed.
7. **Las verticales de Hermes lo consultan.** Hermes no habla A2A, consume MCP. El puente MCP→A2A y su fragmento de
   config siguen el patrón del extractor (`puente-hermes` en `docker-compose.yml`, `hermes/config.extractor.yaml`).
   Una vertical real, en el contenedor pineado de `.hermes-baseline.json`, pregunta y recibe el veredicto.
8. **Los CLI impresos.** El del servicio sale de su OpenAPI vivo con Printing Press, puntuado y con dogfood.
9. **Código limpio y claro**, que un revisor que no lo escribió entienda sin preguntar.

El horizonte es este: el día que el laboratorio firme el paso a producción, las verticales consultan **un servicio
con todo el conocimiento de la casa**, con la misma respuesta que el motor TS. **Este goal construye y demuestra todo
hasta esa firma, sin cruzarla.**

## DECISIONES DEL LABORATORIO (2026-12-16, literales)

1. > «quiero que se guarde en cloudflare y no en supabase, que se desarrolle en este repositorio con el servicio de
   > Python, que se use el protocolo A2A, que el codigo sea limpio y claro y que se impriman los CLI y usa las
   > verticales de hermes»
2. > «considera el pin businessos/grafo/seed»
3. > «usa el seed completo y hermes» — confirmado como **«las dos cosas»**:
   > - traer el código y el seed completo de Hermes;
   > - servir los 19 dominios en 0.4.0.
4. > «Usa postgress» — dada después de compilar. **Sustituye a Cloudflare** en la decisión 1: el almacén es Postgres
   > y Cloudflare sale del goal. «No en Supabase» sigue en pie: es un Postgres propio.

**Qué cambia frente a la opción D** (`docs/SDD-grafo-hermes-a-template.md` §6 y §9, firmada el 2026-09-26). D descartó:
- importar `businessos/grafo*` (opción A: «stack paralelo, doble fuente de verdad»);
- el runtime Python (API, Docker, Postgres).

Ahora el laboratorio quiere el servicio de Hermes importado aquí, con su seed y su Postgres. La doble fuente de verdad
no vuelve, porque el seed ya no es fuente: se **genera** del pin.

**Qué no cambia de D**:
- la fuente única sigue en `tools/conocimiento` y se siembra solo ahí;
- el motor TS sigue siendo la capacidad que instalan los derivados;
- toda divergencia entre motores se declara, nunca en silencio;
- Hermes sigue de solo lectura: importar es leer.

**La tensión con la constitución, dicha.** El artículo 1 prohíbe «un stack paralelo». El precedente que lo
reconcilia es el ERP (PRP-004): un **sistema de la casa**, importado con historial desde Hermes, en la raíz y no en
`tools/`, donde «Python se queda en Python». Este servicio entra por la misma puerta: opera la casa, sirve a sus
verticales y ningún derivado lo instala. La reconciliación se escribe como nota firmable. La firma es del
laboratorio, no del agente.

**La decisión 1 del pin de Hermes, y por qué aquí no aplica.** Hermes vendoriza solo sus dominios para no publicar
en un repo público lo que siembran otros proyectos. Este servicio vive en el repo privado y no escribe nada en Hermes,
así que servir los 19 no publica nada.

Lo que sí cambia es quién puede preguntar por `sap-soporte` y `mx-guion-documental` a través de las verticales. Lo
decide el C3, y su fuente nunca sale (cita `interna`).

## EL PIN (medido el 2026-12-16)

**Qué trae el seed de Hermes** (`hermes-os-a2a@e122f54`, PR #325). Es lo que se importa:
- `seed/paquete/PIN.json` lleva nombre, versión, `sha256_paquete`, dominios y `sha256_recorte`.
- `seed/paquete/recorte.json` es el recorte vendorizado; `DIFERENCIAS.json`, las diferencias medidas al subirlo.
- `desde_paquete.py` hace recorte → `reglas.json`, y `gen_seed_sql.py` hace gate de procedencia → `02-seed.sql`.
  Completan el seed `01-schema.sql` y `CONGELADO.sha256`, que fija lo generado.
- `actualiza_paquete.py` sube el pin: pasa el gate, mide con `diferencias.py` (784 casos) y regenera. No firma.
- En Hermes lo vigila el job `grafo-congelado` (`scripts/gate-pin-grafo.sh`): un pin nuevo exige entrada **firmada**.

**La identidad del conocimiento servido** es el contrato común con el #321, la cola del copiloto:
- su forma es `source_version = <nombre>@<versión> sha256:<huella del recorte>`;
- se calcula sobre lo cargado y va en `POST /evaluaciones` y en `/health`;
- si lo cargado mezcla más de una, es «mixta».

**Lo medido hoy**:

| Recorte | Dominios | Reglas | Huella del recorte |
|---|---|---|---|
| El de Hermes (`PIN.json`) | 17 | 99 | `sha256:73023d9638ea…` |
| Rehecho aquí en `f3f8c178` (último commit con 0.2.0) | 17 | 99 | **byte a byte el de Hermes**, `PIN.json` idéntico |
| 0.4.0, los 17 de Hermes | 17 | 99 | `sha256:185eb2f9…`: mismo contenido; solo cambia `version` |
| **0.4.0, los 19: el pin de este servicio** | 19 | 104 | `sha256:cfce5b5c0b0d…` (hoy idéntico al paquete) |

**Consecuencias**:
- **Las mismas respuestas en lo común.** En los 17 dominios comunes, el servicio responde con el mismo contenido que
  Hermes; solo cambian las divergencias de motor declaradas.
- **Las identidades no coinciden.** La huella depende del conjunto de dominios. El servicio dirá
  `@tu-scope/conocimiento@0.4.0 sha256:cfce5b5c…` y Hermes, `…@0.2.0 sha256:73023d…`. **No coincidirán ni aunque
  Hermes suba a 0.4.0**: con sus 17 daría `185eb2f9…`.
- **Quién lo nota.** Todo lo que compare identidades (la cola del #321, que lee a través de `grafo-gate` de Hermes)
  tiene que saber cuál espera de cada servicio. Reapuntarlo a este servicio queda **fuera**: es decisión del
  laboratorio. El goal lo deja escrito como nota para Hermes.
- **Subir el pin** (la versión 2027 que se prepara) no lo hace el agente. Va como propuesta, con diferencias medidas
  y firma, por el mismo mecanismo de `actualiza_paquete.py`.

## LO QUE YA EXISTE (la verdad que este goal no puede contradecir)

| Pieza | Dónde | Estado |
|---|---|---|
| Grafo de Hermes | `hermes-os-a2a@e122f54` (`master`, remoto). Léelo de un clon nuevo en tu scratchpad: `~/code/a2aboths` (`97d9f9e`) y `~/code/hermes-ref` (`1603bdd`) son **anteriores** al pin | **Solo lectura.** API: `/health`, `/salud-conocimiento`, `/reglas`, `/jurisdicciones`, `/categorias`, `/dimensiones`, `GET` y `POST /evaluaciones`. `grafo-a2a`: `a2a-sdk[http-server]==1.1.0`. `grafo-gate`: Bearer de ≥ 32 caracteres, solo `POST /evaluaciones`, fail-closed. Pruebas en `9edc6c1`: grafo 149, grafo-a2a 17, grafo-gate 10. PRP `prp-grafo-lee-paquete.md`: fases 1 y 2 hechas; la 3 (CDC) y la 4 (runtime, gate humano) pendientes |
| Huecos conocidos de Hermes | `docs/SDD-grafo-hermes-a-template.md` §3 y §5 | Vocabulario global; `dudoso` que mezcla cuatro motivos; regla rectora con empate por orden; cita siempre. `desde_paquete.py` ya no emite `_bajas` |
| Motor TS y contrato Zod | `tools/grafo-conocimiento` (0.6.0) | Construido (PRP-005). Lo que cierra frente a Hermes: fail-safe tipado (`motivo`), vocabulario por dimensión, cita por dominio, empates por clave, régimen obligatorio, `fecha_supuesta` |
| Corpus de paridad | `tools/grafo-conocimiento/pruebas/paridad/` | 782 casos con la salida exacta del motor de Hermes; `divergencias.json` declara lo distinto |
| Fuente única | `tools/conocimiento` (0.4.0; registradas 0.1.0–0.4.0) | 19 dominios. `politica-cita.mjs`: los 17 migrados citan `publica`; `sap-soporte` y `mx-guion-documental`, `interna`. `npm run recorta` exige la lista de dominios y se niega si el árbol no es una versión registrada |
| Importar con historial | PRP-004 (el ERP), `git-filter-repo` instalado | `git filter-repo --path … --path-rename …` sobre un clon desechable y merge de historias no relacionadas. Spec 014: el costeo atribuye por commits |
| Verticales | `docs/FASE0-INFRAESTRUCTURA.md` §2 | `negocio` decide sobre lo propio; `clientes`, sobre terceros (límite de C5). Contenedores y volúmenes separados |
| Puente de Hermes | `docker-compose.yml` (perfil `hermes`, `puente-hermes`), `hermes/config.extractor.yaml`, `docs/SDD-puente-a2a-extractor.md` | Hermes ve `mcp_<servidor>_<herramienta>`. Su imagen está pineada por digest y **nunca se arrancó aquí**; hoy hay Docker 29.1.3 |
| Postgres de Hermes | `businessos/grafo/db.py`, `seed/01-schema.sql` | Conocimiento y `evaluaciones` en la misma base; un reseed real es recrear el volumen. `db.py` es lazy: importarlo no abre conexiones (el OpenAPI se genera sin base). Conecta por `GRAFO_DATABASE_URL` con `psycopg` |
| Postgres en la casa | `erp/specs/esquema-marca-blanca.md` | El precedente de roles: `erp_lector` lee, no escribe y no tiene BYPASSRLS; RLS por `app.cliente_id`; las pruebas van contra un Postgres efímero en contenedor, nunca contra producción |
| Imprenta | `.claude/imprenta/manifiesto.json`, `~/printing-press/` | `cli-oficial` y `cli-impreso` con `vertical`, `gate`, `press_version` y `min_grade: A`. Go en `~/.local/go/bin/go` |
| A2A en el repo | `@a2a-js/sdk` 1.3.0, `scripts/prueba-a2a.ts` | Toda ruta de servidor nueva se declara en `RUTAS_FUERA_DEL_BRIDGE` o la prueba cae |
| Python en el repo | `erp/`, `tools/soporte-sap/semantica/` | Imagen por digest y `requirements.lock` con hashes |

## LIBERTAD TÉCNICA

**Lo que decidió el laboratorio, fijo**:
- Python;
- el código de Hermes como base: se importa, no se reescribe;
- el seed completo;
- los 19 dominios;
- Postgres propio para guardar (no Supabase);
- A2A.

**Tuyo**:
- cómo se importa (el precedente es con historial, como el ERP);
- dónde vive en el árbol: no en `tools/`, que es para paquetes npm instalables;
- cómo se separa el conocimiento de la bitácora (esquemas, bases o roles);
- cómo se migra el esquema sin recrear el volumen;
- cómo se levanta el Postgres efímero de las pruebas;
- hasta dónde llega la limpieza.

**Código limpio y claro** (lo pidió el laboratorio; vara de la casa):
- **Limpiar no es reescribir.** Ningún cambio de conducta entra sin declararse, y la paridad lo vigila.
- Funciones ≤ 50 líneas y archivos ≤ 500.
- Tipado estricto, sin `Any`.
- Entradas validadas en la frontera.
- Lint y formato en verde; sin código muerto.
- Un README product first (skill `readme`).
- **Nombres en inglés (artículo 8 de la constitución)**:
  - los nombres de campo de la API se quedan, porque `grafo-gate` y el validador del copiloto los leen;
  - los identificadores internos, decide y justifica: renombrar cuesta trazabilidad con la historia importada.

## INVESTIGA ANTES DE CONSTRUIR

Estudia 2-3 referencias de primer nivel y escribe qué adoptas de cada una. Sugerencias descartables:
- **OpenFisca**: reglas como código en Python, con parámetros fechados y una API web.
- **Open Policy Agent**: bitácora de decisiones con la revisión del bundle, que vuelve reproducible una decisión.
- **Catala**: ley como código, con citas.

Lee también, antes de tocar nada:
- todo `businessos/grafo`, `grafo-a2a` y `grafo-gate` de Hermes en `e122f54`, con sus pruebas, y `revisar-vigencias.py`;
- su PRP `prp-grafo-lee-paquete.md`, sobre todo «Identidad del conocimiento servido»;
- §3, §5 y §6 del SDD;
- la autocrítica del PRP-005;
- el PRP-004 (la importación del ERP);
- `docs/SDD-puente-a2a-extractor.md`.

Reafirma el objetivo en una línea antes de cada edición grande.

## GRAFO DEL SISTEMA

Fuente: `docs/goals/grafo-servicio-grafo.json`, con 24 nodos (artefactos), 48 aristas tipadas y 19 lazos.

**Estados honestos**:
- morado: solo lo validado;
- ámbar: lo que existe y nunca se estrenó (la imagen de Hermes, su Postgres, la imprenta);
- gris: lo que falta.

Al cerrar un nodo o un lazo, su `estado` cambia en el JSON **con la evidencia citada**. Si cierras algo y el mapa no
cambió, no cerraste nada.

Los agentes se derivan del grafo: dos solo coexisten si escriben artefactos disjuntos. El modelo de cada subagente
sale de `.claude/routing-modelos.json` (C8), y lo que decide sobre riesgo (revisor, propuestas, C3, AISIA) no se
abarata.

El revisor de la fase 9 es un subagente **fresco**. Ve el código, el diff de limpieza, el contrato y la evidencia,
pero no tu razonamiento.

**Las convergencias críticas**:
- la **importación** (fase 2): todo lo demás parte de ella, así que entra **en verde tal como llega**, antes de tocar
  nada;
- el **contrato** (fase 3), donde convergen la API de Hermes, el contrato Zod, la decisión y las referencias;
- el **servicio** (fase 6), donde convergen el motor, el almacén, la salud y el código importado.

## DEFINICIÓN DE HECHO (evidencia visible en la conversación)

El evaluador solo ve la conversación. Todo se **pega**: salida de comandos, conteos, fragmentos de respuesta.

1. **Validate**: `taskset -c 0-3 npm run validate` en verde en el worktree, **después del commit**, y `audita:secretos`
   también después del commit.
2. **Importado**:
   - las pruebas de Hermes, en verde aquí **tal como llegan**, con conteos pegados, antes de la limpieza;
   - `git log` de un archivo importado, con sus commits de Hermes.
3. **Pin y seed**:
   - `PIN.json` con los 19 dominios y `sha256:cfce5b5c…`; rehacerlo da lo mismo;
   - `reglas.json` y el SQL regenerados idénticos;
   - el gate de procedencia con vocabulario por dimensión;
   - contrapruebas en rojo: un veredicto ajeno y un generado editado a mano.
4. **Suite del servicio** en verde (pruebas, lint, formato y tipos), y cada guarda con su contraprueba en rojo:
   - recorte alterado → el servicio no arranca;
   - seed a medio aplicar → identidad «mixta»;
   - dominio interno → no expone su fuente por ninguna ruta;
   - Postgres o bitácora caídos → fallo tipado sin veredicto, y el veredicto no cambia;
   - entrada corrupta → fallo tipado sin veredicto.
5. **Paridad**, sobre el recorte de 19 dominios:
   - **0 diferencias no declaradas** frente a `@tu-scope/grafo-conocimiento`, incluidos el corpus de 782, casos de
     `soporte_sap` y `estilo-guion`, y casos propios del contrato;
   - en los 17 de Hermes, frente a su motor en `e122f54`, solo las divergencias declaradas.
6. **El servicio en vivo**, con `curl` o con el CLI:
   - una evaluación por cada una de las **7 dimensiones** (fiscal, contable, contractual, datos-personales,
     regulatorio, `soporte_sap` y `estilo-guion`): las públicas con fuente y las internas sin ella;
   - un «sin regla» y un conflicto, ambos sin veredicto;
   - la salud con su conteo independiente;
   - la identidad en `POST /evaluaciones` y `/health`;
   - el OpenAPI publicado.
7. **Postgres propio**, en un contenedor por digest y en loopback o en la red interna del compose:
   - el conocimiento sembrado por migración;
   - una evaluación guardada con su identidad y reproducida igual;
   - una actualización y un borrado de la bitácora, **rechazados por la base** con el rol del servicio;
   - resembrar sin perder la bitácora y sin recrear el volumen;
   - la separación por vertical (rol y RLS) con su contraprueba;
   - el rol del servicio, sin BYPASSRLS y sin ser dueño de las tablas;
   - **nada en Supabase ni en una base gestionada**.
8. **A2A**:
   - la Agent Card;
   - una tarea con veredicto de un dominio público y otra de uno interno;
   - con el servicio caído, la tarea en `failed`;
   - las pruebas de opacidad y `npm run prueba:a2a` en verde, con la superficie nueva declarada.
9. **Verticales**: el contenedor de Hermes pineado, con el fragmento de config, **descubre** las herramientas del
   grafo; se pegan la lista y la llamada.
   - Con el grafo arriba, una pregunta de `negocio` y una de `clientes` llegan con veredicto.
   - Con el grafo caído, nada con forma de veredicto.
   - La conversación con un modelo real solo si el laboratorio da la llave por terminal y cabe en el presupuesto.
     Si no, «no medido», que **nunca cuenta como pasado**.
10. **CLI impreso**:
    - generado desde el OpenAPI vivo;
    - grado de `printing-press-score` y dogfood pegados;
    - `readOnly` correcto en cada comando;
    - prueba de que llama a la API real.
11. **Revisor fresco**: hallazgos cerrados, o listados con su porqué.
12. **Propuestas sin firmar** en `docs/goals/grafo-servicio-propuestas/`:
    - CDC: los gates de generados y de huellas del seed, el asiento del manifiesto, la superficie de herramientas de
      las verticales y `AGENTS.md`;
    - la AISIA de la bitácora, que guarda preguntas que pueden traer datos de terceros;
    - el asiento de respaldo de la bitácora (`docs/FASE0-INFRAESTRUCTURA.md` §9.1), con RPO/RTO «desconocidos»
      hasta cerrar el GATE 3;
    - el C3 de las superficies HTTP y A2A, con quién puede preguntar por los dominios internos;
    - la nota de la constitución;
    - la nota de identidad para Hermes.
13. **Reporte final**:
    - decisiones y su porqué;
    - qué se limpió y qué se dejó;
    - lo que podría estar mal;
    - el grafo con estados actualizados;
    - el post-mortem;
    - cómo levantarlo con un comando.

## COMANDO DE VALIDACIÓN

En el primer checkpoint **declara** el comando del servicio: pruebas, lint, formato y tipos de Python en uno.
Córrelo tras cada cambio grande junto con `npm run prueba:a2a` y pega la salida. Al cerrar, `taskset -c 0-3 npm run
validate` completo en el worktree, después del commit (en worktree, `npm ci` antes).

## RESTRICCIONES REALES

**Dónde se trabaja**
- Worktree `.claude/worktrees/grafo-servicio`, rama `grafo/servicio-python`, creada desde `main`. La carpeta principal
  no se toca: otras sesiones escriben en ella. Ni `switch` ni `stash`.
- Sin push ni PR: los hace el laboratorio.
- Este spec, su grafo y el bloque del goal llegan a `main` con su propio PR (rama `goals/grafo-servicio`). Si el
  worktree sale de un `main` que aún no los tiene, cópialos de la carpeta principal a su `docs/goals/`. Trabaja sobre
  las copias del worktree: los estados del grafo se actualizan ahí y entran en el commit.

**El conocimiento**
- **Una sola fuente.** El seed se **genera** del recorte de los 19 dominios de una versión **registrada**, y se
  verifica por huellas. No se edita ni se siembra a mano.
- **El pin no lo sube el agente.** Subirlo va como propuesta firmable.
- Otra sesión prepara la versión 2027 en `.claude/worktrees/conocimiento-2027`: no la toques. Si algo pide sembrar,
  se detiene y se reporta.

**Hermes**
- Es de **solo lectura**: `~/code/a2aboths`, `~/code/hermes-ref` y el repo remoto.
- Importar es leer, desde un clon desechable en `e122f54`. Nada se escribe, empuja ni abre allí: ni push, ni PR,
  ni issue.

**El servicio**
- **No llama modelos.** Es determinista: sin clase de routing y sin gasto de tokens.
- Si alguna pieza lo necesitara, eso es un CDC: se detiene y se reporta.

**Postgres**
- **Propio y local**: un contenedor por digest, en loopback o en la red interna del compose. Ni Supabase (decisión 1)
  ni una base gestionada.
- **Solo datos sintéticos.** Guardar preguntas reales en la bitácora exige la AISIA firmada (C4).
- El servicio se conecta con un rol propio, **sin BYPASSRLS y sin ser dueño de las tablas** (C7). Las migraciones
  usan otro rol, declarado.
- Las preguntas de `clientes`, y las de `soporte_sap`, que pueden traer casos de clientes, pueden tocar a terceros.
  Ese daño no lo autoriza ninguna firma (límite de C5): se rediseña, no se acepta.

**Red y superficies**
- Puertos solo en loopback o en la red interna del compose; `grafo-gate`, también cerrado.
- Exponer cualquier superficie fuera es gate humano, con C3 y C4.
- No se conecta ningún canal de chat.

**Lo que firma el laboratorio**
- Todo CDC, la AISIA, el C3 y las notas van como **propuestas fuera del registro**, junto al goal.
- Nunca una entrada «pendiente» en `BITACORA-CDC.md`.
- Ningún gate nuevo en `.claude/gates.json` sin su CDC firmado, tampoco el de las huellas del seed ni el registro en
  `verifica:generados`.
- `AGENTS.md`, los skills y el manifiesto de la imprenta solo se tocan como propuesta.

**Cadena de suministro y secretos**
- Imagen base por digest y lock de Python con hashes.
- SDK A2A de Python en versión exacta y procedencia verificada.
- La imagen de Hermes, la de `.hermes-baseline.json`, sin cambiar el ancla.
- Nada `latest`.
- Ningún valor de secreto en pantalla, en disco ni en el chat. Si hace falta una llave, el laboratorio la da en una
  terminal aparte con `read -rsp`.

**Gasto**
- Modelo (subagentes y, si llega, la conversación de la vertical): ≤ US$15.
- Infraestructura: US$0; todo corre en local.

## FUERA DE ALCANCE (a propósito)

- **El explorador web del grafo** (la App C de Hermes y su `flujos-a2a`). Si el laboratorio lo quiere, es otro goal.
- **Desplegar a producción**: Hetzner, la base de producción y su respaldo probado (GATE 3), apagar el grafo de
  Hermes. Es la firma final.
- **Reapuntar `grafo-gate` de Hermes o la cola del copiloto (#321) a este servicio**: cambia la identidad que esperan.
- **Tocar el pin de Hermes.**
- **Sembrar o corregir reglas.** Incluye la contención de marcas y patentes: va con firma, en `tools/conocimiento`.
- **El parser de lenguaje natural.** Estructurar la pregunta es trabajo de la vertical o de `./lenguaje`. El servicio
  recibe conceptos.

## LO QUE PODRÍA ESTAR MAL (resuélvelo o déjalo dicho en el reporte)

- **Importar los huecos con el código.** El vocabulario global, el `dudoso` que mezcla cuatro motivos y el empate por
  orden (SDD §3 y §5) llegan con Hermes: cada uno se cierra o se declara, ninguno se queda callado.
- **Un fail-safe que es un veredicto.** En `soporte_sap` y `estilo-guion` no existe `dudoso`. Si el código importado
  sigue respondiendo `dudoso`, el gate o Pydantic lo rechaza, o peor: se lo inventa.
- **«Sin fuente» que se lee como fallo.** `grafo-a2a` y el validador del copiloto rechazan respuestas sin fuentes.
  Con dominios internos, «sin fuente por política» tiene que distinguirse de «sin fuente por error».
- **Un rol con más poder del que necesita.** Si el servicio se conecta como dueño de las tablas o con BYPASSRLS, ni
  los permisos ni RLS lo detienen (la lección de `service_role`, C7). El solo añadir y la separación por vertical
  tienen que vivir en la base, probados con ese rol y con contraprueba.
- **Resembrar que borra la bitácora**, la lección de Hermes, repetida si la bitácora sigue en la base del conocimiento
  o si resembrar sigue siendo recrear el volumen.
- **Una bitácora sin respaldo.** Es un dato que no se puede regenerar del pin. Lo que no esté en el inventario de
  respaldo no se respalda.
- **La bitácora guarda texto de preguntas**, que en `clientes` y `soporte_sap` pueden traer datos de terceros: qué se
  guarda, cuánto tiempo y si hace falta guardarlo.
- **Hex desnudo en la historia importada.** `CONGELADO.sha256` lleva huellas sin prefijo, el patrón que ya hizo
  saltar a `audita:secretos` en el PRP-005. Córrelo después del commit, antes de dar nada por cerrado.
- **Una prueba que importa lo que vigila** se pone verde sola: paridad y opacidad, por el camino del consumidor y con
  contraprueba.
- **Dos identidades vivas.** El servicio con 0.4.0 y 19 dominios, Hermes con 0.2.0 y 17. Lo que las compare tiene que
  saber cuál espera; si no, se pausa o registra mal.
- **Limpieza que cambia conducta en silencio.** Cada cambio de conducta va declarado, y la paridad lo vigila.
- **La vertical que interpreta el fallo como respuesta.** Controlas la forma de lo que recibe. Lo que su modelo haga
  con ella, sin modelo real, queda «no medido».
- **El CLI impreso que el dogfood no ejercita**: «sin grado» no es «aprobado».

## RED DE SEGURIDAD

Detente y reporta si:
- algo pide escribir en `tools/conocimiento`, en Hermes o en una base que no sea el Postgres local;
- las pruebas importadas no pasan tal como llegan;
- el pin no da `cfce5b5c…`, o algo pide subirlo;
- hay riesgo de que un dato real o un secreto quede en disco, en una captura o en el chat;
- la paridad diverge de forma que cambiaría un veredicto del motor TS (es decisión del laboratorio);
- hay tres rojos seguidos por la misma causa;
- pasan 40 turnos sin un lazo nuevo en verde;
- hace falta cualquier decisión del laboratorio.

## POST-MORTEM AL GRAFO

Al terminar, cada fricción, hueco o fallo se mapea a un elemento del grafo (¿qué arista era frágil?, ¿qué lazo
faltaba?) y se vuelve gate, regla o estado. Lo que funcionó se declara intocable. Va en el campo `postMortem` del
grafo y en el reporte.

---

## PLAN DE ORQUESTACIÓN (compilado)

> Derivado DETERMINISTA del grafo `grafo-servicio` por grafo2plan.py — no es juicio, es topología.
> Regla: dentro de una fase, grupos hacia artefactos DISTINTOS corren EN PARALELO;
> los gates de la fase se corren ANTES de avanzar a la siguiente.

### Fase 1 · ⚡ GRUPOS EN PARALELO

**→ produce `Estudio de 2-3 referencias de primer nivel (reglas como código servidas por API, bitácoras de decisión reproducibles) y qué se adopta de cada una`**
- ◆ spawnear subagente (modelo según routing-modelos.json) · **investigar referencias y decidir qué se adopta** (desde Spec del goal (docs/goals/grafo-servicio.md))

**→ produce `Decisiones del laboratorio del 2026-12-16 escritas (servicio y seed de Hermes en este repo, 19 dominios, Postgres, A2A, CLIs, verticales) y su reconciliación con la opción D, la constitución y la decisión 1 del pin de Hermes`**
- ◆ spawnear subagente (modelo según routing-modelos.json) · **escribir las decisiones y su reconciliación** (desde Spec del goal (docs/goals/grafo-servicio.md))

### Fase 2

**→ produce `El grafo de Hermes importado con su historial (grafo, grafo-a2a, grafo-gate, seed completo, revisar-vigencias) y sus pruebas en verde tal como llegan`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ subagente con scripts · **importar con historial, como el ERP, y correr sus pruebas tal como llegan** (desde El grafo de Hermes en e122f54 (remoto, solo lectura): grafo, grafo-a2a, grafo-gate, seed completo con su pin y revisar-vigencias.py)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **ubicarlo como sistema de la casa, fuera de tools/** (desde Decisiones del laboratorio del 2026-12-16 escritas (servicio y seed de Hermes en este repo, 19 dominios, Postgres, A2A, CLIs, verticales) y su reconciliación con la opción D, la constitución y la decisión 1 del pin de Hermes)

**Gates al cerrar la fase:**
- ↻ llega como estaba [gris] — referencia: antes de tocar nada, las pruebas de Hermes corren aquí en verde tal como llegan (en 9edc6c1: grafo 149, grafo-a2a 17, grafo-gate 10); git log de un archivo importado muestra sus commits de Hermes; audita:secretos limpio sobre la historia importada

### Fase 3 · ⚡ GRUPOS EN PARALELO

**→ produce `Pin del servicio: los 19 dominios en 0.4.0, nombrados uno por uno, con recorte y PIN.json de npm run recorta (recorte sha256:cfce5b5c…)`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ▸ correr script (determinista) · **npm run recorta con los 19 dominios nombrados** (desde @tu-scope/conocimiento 0.4.0: 19 dominios y 104 reglas, versión registrada; npm run recorta da recorte y PIN.json)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **apuntar seed/paquete a la fuente única de este repo** (desde El grafo de Hermes importado con su historial (grafo, grafo-a2a, grafo-gate, seed completo, revisar-vigencias) y sus pruebas en verde tal como llegan)

**→ produce `Contrato del servicio: la API de Hermes elevada al contrato Zod (vocabulario por dimensión, fallo tipado con motivo, cita por dominio), con la identidad del conocimiento y el OpenAPI`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **partir de la API de Hermes** (desde El grafo de Hermes importado con su historial (grafo, grafo-a2a, grafo-gate, seed completo, revisar-vigencias) y sus pruebas en verde tal como llegan)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **adoptar vocabulario por dimensión, motivo y cita por dominio** (desde @tu-scope/grafo-conocimiento: motor determinista, contrato Zod y corpus de paridad de 782 casos)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **respetar la frontera decidida** (desde Decisiones del laboratorio del 2026-12-16 escritas (servicio y seed de Hermes en este repo, 19 dominios, Postgres, A2A, CLIs, verticales) y su reconciliación con la opción D, la constitución y la decisión 1 del pin de Hermes)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **aplicar lo adoptado de las referencias** (desde Estudio de 2-3 referencias de primer nivel (reglas como código servidas por API, bitácoras de decisión reproducibles) y qué se adopta de cada una)

**Gates al cerrar la fase:**
- ↻ 19 dominios, nombrados y pineados [gris] — referencia: PIN.json de la versión registrada 0.4.0 con los 19 dominios uno por uno y recorte sha256:cfce5b5c…; rehacerlo da las mismas huellas; un dominio nuevo solo entra con la subida firmada del pin
- ↻ cita por dominio [gris] — referencia: sap-soporte y mx-guion-documental (interna) no exponen su fuente por ninguna ruta (evaluar, reglas, bitácora, A2A, CLI); los 17 públicos siempre la citan; contraprueba en rojo

### Fase 4 · ⚡ GRUPOS EN PARALELO

**→ produce `Motor de Hermes elevado al contrato: sirve soporte_sap y estilo-guion, en paridad con el motor TS`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **partir de evaluador.py** (desde El grafo de Hermes importado con su historial (grafo, grafo-a2a, grafo-gate, seed completo, revisar-vigencias) y sus pruebas en verde tal como llegan)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **elevar el motor al contrato** (desde Contrato del servicio: la API de Hermes elevada al contrato Zod (vocabulario por dimensión, fallo tipado con motivo, cita por dominio), con la identidad del conocimiento y el OpenAPI)
- ▸ correr script (determinista) · **correr el corpus de paridad en los dos motores** (desde @tu-scope/grafo-conocimiento: motor determinista, contrato Zod y corpus de paridad de 782 casos)
- ▸ correr script (determinista) · **paridad sobre el recorte de 19 dominios** (desde Pin del servicio: los 19 dominios en 0.4.0, nombrados uno por uno, con recorte y PIN.json de npm run recorta (recorte sha256:cfce5b5c…))

**→ produce `Seed completo regenerado del pin: reglas.json, gate de procedencia con vocabulario por dimensión, SQL del seed y sus huellas fijadas`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ▸ correr script (determinista) · **desde_paquete y gen_seed_sql sobre el recorte** (desde Pin del servicio: los 19 dominios en 0.4.0, nombrados uno por uno, con recorte y PIN.json de npm run recorta (recorte sha256:cfce5b5c…))
- ◆ spawnear subagente (modelo según routing-modelos.json) · **gate de procedencia con vocabulario por dimensión y el SQL del seed** (desde Contrato del servicio: la API de Hermes elevada al contrato Zod (vocabulario por dimensión, fallo tipado con motivo, cita por dominio), con la identidad del conocimiento y el OpenAPI)

**→ produce `Salud del conocimiento de e122f54 (sin_reemplazo) sobre los 19 dominios, y su aviso a negocio (revisar-vigencias)`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ▸ correr script (determinista) · **medir el recorte del pin** (desde Pin del servicio: los 19 dominios en 0.4.0, nombrados uno por uno, con recorte y PIN.json de npm run recorta (recorte sha256:cfce5b5c…))
- ◆ spawnear subagente (modelo según routing-modelos.json) · **salud_conocimiento y revisar-vigencias de e122f54** (desde El grafo de Hermes importado con su historial (grafo, grafo-a2a, grafo-gate, seed completo, revisar-vigencias) y sus pruebas en verde tal como llegan)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **dar forma a la salud en el contrato** (desde Contrato del servicio: la API de Hermes elevada al contrato Zod (vocabulario por dimensión, fallo tipado con motivo, cita por dominio), con la identidad del conocimiento y el OpenAPI)

**Gates al cerrar la fase:**
- ↻ vocabulario por dimensión [gris] — referencia: el gate de procedencia acepta solo el vocabulario de cada dimensión (solucion_conocida y escalar_al_experto en soporte_sap, bloquea en estilo-guion, deducible… en fiscal); un veredicto ajeno lo pone en rojo
- ↻ lo generado no se edita [gris] — referencia: reglas.json y el SQL coinciden byte a byte con lo que regenera el pin y sus huellas quedan fijadas; editarlos a mano pone rojo la comprobación
- ↻ dos motores, una respuesta [gris] — referencia: 0 diferencias no declaradas con @tu-scope/grafo-conocimiento sobre los 19 dominios (corpus de 782, casos de soporte_sap y estilo-guion, casos propios del contrato); en los 17 de Hermes, frente a su motor en e122f54, solo las divergencias declaradas
- ↻ la salud cuenta lo mismo por dos caminos [gris] — referencia: cifras sin cotejar, cerradas con su sin_reemplazo y cortes viejos coinciden con un conteo independiente sobre el mismo recorte; solo un hueco real alerta

### Fase 5

**→ produce `Postgres propio (contenedor por digest, no Supabase): el conocimiento sembrado por migración idempotente y la bitácora de solo añadir en un esquema aparte, separada por vertical con roles y RLS; resembrar no toca la bitácora`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ▸ correr script (determinista) · **sembrar Postgres por migración idempotente, en una transacción y sin recrear el volumen** (desde Seed completo regenerado del pin: reglas.json, gate de procedencia con vocabulario por dimensión, SQL del seed y sus huellas fijadas)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **partir del esquema de Hermes: separar conocimiento y bitácora, migraciones en vez de recrear el volumen, roles por vertical sin BYPASSRLS** (desde Postgres en la casa: db.py y 01-schema.sql de Hermes (conocimiento y evaluaciones en la misma base; resembrar es recrear el volumen) y el precedente del ERP (rol erp_lector sin BYPASSRLS, RLS por cliente, Postgres efímero en las pruebas))
- ◆ spawnear subagente (modelo según routing-modelos.json) · **bitácora de solo añadir, separada por vertical** (desde Contrato del servicio: la API de Hermes elevada al contrato Zod (vocabulario por dimensión, fallo tipado con motivo, cita por dominio), con la identidad del conocimiento y el OpenAPI)

**Gates al cerrar la fase:**
- ↻ el pasado se reproduce [gris] — referencia: re-ejecutar una evaluación guardada con la identidad que registra da la misma salida; actualizar o borrar una fila se rechaza; la base lo rechaza con el rol del servicio, no solo el código; probado contra un Postgres real y efímero, no contra un doble escrito a mano
- ↻ resembrar no borra la bitácora [gris] — referencia: resembrar el conocimiento (migración idempotente, sin recrear el volumen) deja intactas las evaluaciones (en Hermes, recrear el volumen las borraba); con su contraprueba
- ↻ radio de daño por vertical [gris] — referencia: lo que registra clientes no lo lee negocio y al revés, impuesto en la base (rol por vertical y RLS) y con su contraprueba; el servicio no se conecta como dueño de las tablas ni con BYPASSRLS (C7)
- ↻ nada sale del perímetro sin AISIA [gris] — referencia: solo el Postgres propio en loopback o en la red interna del compose, con datos sintéticos; nada en Supabase ni en una base gestionada; la AISIA queda redactada y sin firmar

### Fase 6

**→ produce `Servicio HTTP de Hermes, limpio: carga el conocimiento de Postgres con un rol sin BYPASSRLS, calcula su identidad y sirve el contrato; grafo-gate cerrado en loopback; imagen por digest, lock con hashes y perfil del compose`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **limpiar app.py, db.py y grafo-gate** (desde El grafo de Hermes importado con su historial (grafo, grafo-a2a, grafo-gate, seed completo, revisar-vigencias) y sus pruebas en verde tal como llegan)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **servir el motor** (desde Motor de Hermes elevado al contrato: sirve soporte_sap y estilo-guion, en paridad con el motor TS)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **cargar el conocimiento de Postgres y calcular su identidad; la caída de la bitácora no toca el veredicto** (desde Postgres propio (contenedor por digest, no Supabase): el conocimiento sembrado por migración idempotente y la bitácora de solo añadir en un esquema aparte, separada por vertical con roles y RLS; resembrar no toca la bitácora)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **servir la salud** (desde Salud del conocimiento de e122f54 (sin_reemplazo) sobre los 19 dominios, y su aviso a negocio (revisar-vigencias))

**Gates al cerrar la fase:**
- ↻ la identidad sale de lo cargado [gris] — referencia: se calcula sobre lo cargado en Postgres: «@tu-scope/conocimiento@0.4.0 sha256:cfce5b5c…»; un seed a medio aplicar da «mixta»; va en POST /evaluaciones y /health
- ↻ sin veredicto no hay respuesta [gris] — referencia: sin regla, conflicto, tope, conocimiento inválido, Postgres caído o bitácora caída dan un fallo tipado sin veredicto; en soporte_sap y estilo-guion no existe «dudoso»; cada caso con su contraprueba
- ↻ todo pineado [gris] — referencia: imagen base por digest, lock de Python con hashes, SDK A2A en versión exacta; nada con latest ni rangos

### Fase 7 · ⚡ GRUPOS EN PARALELO

**→ produce `grafo-a2a importado y elevado: Agent Card y JSON-RPC, determinista, opaco y fail-closed, con cita por dominio`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **poner el puente A2A sobre el servicio** (desde Servicio HTTP de Hermes, limpio: carga el conocimiento de Postgres con un rol sin BYPASSRLS, calcula su identidad y sirve el contrato; grafo-gate cerrado en loopback; imagen por digest, lock con hashes y perfil del compose)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **partir de grafo-a2a** (desde El grafo de Hermes importado con su historial (grafo, grafo-a2a, grafo-gate, seed completo, revisar-vigencias) y sus pruebas en verde tal como llegan)

**→ produce `CLI impreso desde el OpenAPI vivo, puntuado, con dogfood y su skill`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ subagente con scripts · **imprimir desde el OpenAPI vivo** (desde Servicio HTTP de Hermes, limpio: carga el conocimiento de Postgres con un rol sin BYPASSRLS, calcula su identidad y sirve el contrato; grafo-gate cerrado en loopback; imagen por digest, lock con hashes y perfil del compose)
- ▸ correr script (determinista) · **generar, puntuar y hacer dogfood** (desde Imprenta de CLIs: Printing Press local y manifiesto con estado, vertical, gate y grado)

**Gates al cerrar la fase:**
- ↻ opaco y determinista [gris] — referencia: las pruebas de opacidad de grafo-a2a siguen en verde; el servicio caído deja la tarea en failed; una respuesta de dominio interno sin fuente no se confunde con un fallo; npm run prueba:a2a en verde con la superficie nueva declarada
- ↻ grado medido o no medido [gris] — referencia: grado de printing-press-score y dogfood pegados; el CLI llama a la API real; readOnly correcto en cada comando; sin grado A no es apto para producción

### Fase 8

**→ produce `Puente MCP→A2A y fragmento de config para las verticales negocio y clientes`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **traducir herramientas MCP a JSON-RPC A2A** (desde grafo-a2a importado y elevado: Agent Card y JSON-RPC, determinista, opaco y fail-closed, con cita por dominio)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **seguir el patrón del puente del extractor** (desde Verticales de Hermes: imagen pineada por digest (.hermes-baseline.json), nunca arrancada aquí, y el patrón del puente MCP→A2A del extractor)

### Fase 9 · ⚡ GRUPOS EN PARALELO

**→ produce `Corrida extremo a extremo con el contenedor de Hermes pineado: la vertical pregunta y recibe veredicto (con fuente si es pública); con el grafo caído, nada con forma de veredicto`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ subagente con scripts · **preguntar desde la vertical** (desde Puente MCP→A2A y fragmento de config para las verticales negocio y clientes)
- ▸ correr script (determinista) · **levantar el contenedor pineado con el fragmento de config** (desde Verticales de Hermes: imagen pineada por digest (.hermes-baseline.json), nunca arrancada aquí, y el patrón del puente MCP→A2A del extractor)

**→ produce `Veredicto del revisor fresco: código limpio y claro, limpieza sin cambios de conducta sin declarar, y frontera de seguridad`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **revisar el servicio y su frontera** (desde Servicio HTTP de Hermes, limpio: carga el conocimiento de Postgres con un rol sin BYPASSRLS, calcula su identidad y sirve el contrato; grafo-gate cerrado en loopback; imagen por digest, lock con hashes y perfil del compose)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **revisar la cara A2A** (desde grafo-a2a importado y elevado: Agent Card y JSON-RPC, determinista, opaco y fail-closed, con cita por dominio)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **revisar el puente** (desde Puente MCP→A2A y fragmento de config para las verticales negocio y clientes)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **revisar el CLI** (desde CLI impreso desde el OpenAPI vivo, puntuado, con dogfood y su skill)

**→ produce `Propuestas sin firmar: CDC (gates de generados y huellas del seed, manifiesto, superficie de herramientas de Hermes, AGENTS.md), AISIA de la bitácora, asiento de respaldo de la bitácora, C3 de las superficies, nota de la constitución y nota de identidad para Hermes`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **redactar la AISIA de la bitácora y su asiento de respaldo** (desde Postgres propio (contenedor por digest, no Supabase): el conocimiento sembrado por migración idempotente y la bitácora de solo añadir en un esquema aparte, separada por vertical con roles y RLS; resembrar no toca la bitácora)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **redactar el CDC de los gates de generados y huellas** (desde Seed completo regenerado del pin: reglas.json, gate de procedencia con vocabulario por dimensión, SQL del seed y sus huellas fijadas)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **redactar el C3 de las superficies HTTP y A2A** (desde grafo-a2a importado y elevado: Agent Card y JSON-RPC, determinista, opaco y fail-closed, con cita por dominio)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **redactar el asiento del manifiesto y el CDC del CLI** (desde CLI impreso desde el OpenAPI vivo, puntuado, con dogfood y su skill)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **redactar el CDC de la superficie de herramientas de las verticales** (desde Puente MCP→A2A y fragmento de config para las verticales negocio y clientes)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **redactar la nota de la constitución** (desde Decisiones del laboratorio del 2026-12-16 escritas (servicio y seed de Hermes en este repo, 19 dominios, Postgres, A2A, CLIs, verticales) y su reconciliación con la opción D, la constitución y la decisión 1 del pin de Hermes)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **redactar la nota de identidad para Hermes y la subida futura del pin** (desde Pin del servicio: los 19 dominios en 0.4.0, nombrados uno por uno, con recorte y PIN.json de npm run recorta (recorte sha256:cfce5b5c…))

**Gates al cerrar la fase:**
- ↻ el incidente del 2026-07-09 no se repite [gris] — referencia: con el grafo caído, lo que recibe la vertical no tiene forma de veredicto; con el grafo arriba, el veredicto llega con su identidad y fecha de corte, y con fuente si el dominio es público
- ↻ código limpio y claro [gris] — referencia: lint, formato y tipado estricto en verde sobre lo importado; funciones ≤ 50 líneas y archivos ≤ 500; sin Any; ningún cambio de conducta de la limpieza sin declarar; hallazgos del revisor fresco cerrados o listados

### Fase 10

**→ produce `Reporte: decisiones, lo que podría estar mal, grafo actualizado y post-mortem`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **llevar la evidencia de la corrida** (desde Corrida extremo a extremo con el contenedor de Hermes pineado: la vertical pregunta y recibe veredicto (con fuente si es pública); con el grafo caído, nada con forma de veredicto)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **llevar los hallazgos cerrados o abiertos** (desde Veredicto del revisor fresco: código limpio y claro, limpieza sin cambios de conducta sin declarar, y frontera de seguridad)
- ◆ spawnear subagente (modelo según routing-modelos.json) · **listar lo que espera firma** (desde Propuestas sin firmar: CDC (gates de generados y huellas del seed, manifiesto, superficie de herramientas de Hermes, AGENTS.md), AISIA de la bitácora, asiento de respaldo de la bitácora, C3 de las superficies, nota de la constitución y nota de identidad para Hermes)

**Gates al cerrar la fase:**
- ↻ validate completo [gris] — referencia: taskset -c 0-3 npm run validate en verde en el worktree, después del commit; audita:secretos después del commit
