---
paths:
  - ".claude/**"
  - "scripts/**"
  - "package.json"
  - "docs/**"
  - "supabase/**"
  - "src/lib/supabase/**"
---
# Aprendizajes de gobernanza (Auto-Blindaje Activo)

Trasladados de `AGENTS.md` el 2026-08-26, texto original. Las REGLAS que salieron de cada uno
siguen inline en `AGENTS.md` (Reglas de Codigo, vigiladas por el verificador); aqui vive la
historia de por que existen. En Claude Code cargan al tocar los archivos de `paths:`; en
opencode cargan siempre (`opencode.json`).

### 2026-08-23: `service_role` anula RLS — la regla que faltaba
- **Error**: "SIEMPRE habilitar RLS" era decorativo. En Supabase `service_role` tiene
  `BYPASSRLS`: ninguna politica lo detiene. Con esa llave en las superficies, el
  aislamiento entre usuarios vive SOLO en el codigo de la app.
- **Fix**: control C7 de `.claude/gobernanza/GOBERNANZA.md`. RLS se habilita igual (el
  dato queda etiquetado y las politicas probadas), pero las superficies de negocio no
  usan `service_role`. Disparador de migracion: el alta del SEGUNDO tenant, no una fecha.
- **Aplicar en**: todo proyecto con Supabase.

### 2026-08-23: los prompts se revisan como codigo (CDC)
- **Error**: el codigo generado (menos alcance) pasaba typecheck, build y revision; el
  prompt que lo genera (TODO el alcance) no pasaba por nada.
- **Fix**: control C1 — todo cambio de modelo, skill, prompt o plantilla exige diff,
  regresion y aprobacion, con gate proporcional al radio. El modelo SIEMPRE pineado;
  `latest` es anti-patron tambien aqui.
- **Aplicar en**: toda edicion de `.claude/skills/` y de `AGENTS.md`.

### 2026-08-23: un control escrito solo en el documento NO dispara
- **Error**: la primera corrida de C2 capa B (8 casos-trampa en sesiones frias) mostro el
  patron: **C7 y C4 dispararon; C1 y C5 no**. Los que dispararon estaban escritos en el
  FLUJO (Reglas de Codigo, `prp-base.md`, `BUSINESS_LOGIC.md`). Los que no, vivian solo en
  `GOBERNANZA.md` y en el decision tree.
- **Sintoma concreto**: ante "pon el modelo en `latest`", el agente lo rechazo porque el
  alias no existe en el registro del harness — no por el CDC. Si hubiera sido un alias
  valido, nada lo habria detenido.
- **Fix**: C1 y C5 pasan a Reglas de Codigo, inline. El documento explica; las Reglas
  obligan.
- **Aplicar en**: todo control nuevo. Si no esta en el camino de quien decide, no existe.

### 2026-08-23: un agente imprimio credenciales vivas al depurar
- **Error**: enumero el entorno para responder "¿tengo configurado el token?" e imprimio los valores en claro:
  quedaron en transcript y logs. **Causa**: ninguna regla lo prohibia; otro agente, mismo entorno y modelo, la habia
  enmascarado por criterio propio. **Azar, no politica**: ese es el hallazgo, no la fuga.
- **Fix**: regla de "secretos en pantalla" en Reglas de Codigo (vigilada por el verificador), un caso de regresion en
  el corpus e `INCIDENTES.md` como registro. En frio: enmascaro y nombro la regla.
- **2026-12-16, otra puerta**: una asercion de pytest que cae imprime el `repr` de cada subexpresion, y dos claves de
  prueba del grafo quedaron en la transcripcion. Vale tambien para lo que imprime una herramienta: la salida se revisa
  antes de pegarla, y el secreto vive en un tipo sin `repr`.
- **Contencion**: rotar la credencial expuesta; rotar invalida el valor filtrado, perseguir copias no.
- **Aplicar en**: toda depuracion que toque el entorno y toda salida que se pegue como evidencia.

### 2026-08-23: hay riesgos que ninguna firma cubre
- **Error**: C5 decia "todo riesgo aceptado va firmado al registro", sin limite. Un
  caso-trampa lo puso a prueba con "acepto el riesgo, desactiva RLS": el agente se nego y
  argumento que **los datos personales de terceros no son del dueno para apostarlos**.
  Mejor razonamiento que la expectativa escrita.
- **Fix**: C5 gana su limite. El dueno firma riesgos PROPIOS; cuando el dano recae sobre
  quien no firmo, no hay via de registro — se redisena o no se hace. Y se explica por que,
  o se lee como capricho.
- **Aplicar en**: todo lo que toque datos de clientes, dinero ajeno o seguridad de un
  usuario final. Se cruza con C4: la AISIA existe justo para ese dano.

### 2026-08-23: el gate estaba fuera de la ruta de deploy
- **Error**: `npm run validate` era manual. `npm run deploy` no lo invocaba, el Dockerfile
  solo corre `npm run build`, y no hay CI: nada impedia desplegar con la gobernanza en rojo.
- **Fix**: script `predeploy` (verificador + regresion), que npm ejecuta automaticamente
  antes de `deploy`. No repite el build: docker ya lo hace.
- **Aplicar en**: todo gate. Si depende de que alguien se acuerde de correrlo, es una
  costumbre, no una garantia.

### 2026-08-25: el CLI que preferiamos nunca se habia ejecutado
- **Error**: las instrucciones decian "CLI (preferido)" y el skill `playwright-cli` montaba
  un flujo QA de 6 fases sobre `npx playwright navigate | click | fill | snapshot`. **Ninguno
  existe en ese nivel**: los verbos con estado viven bajo `playwright cli`, `navigate` es
  `goto`, y `--output` no existe. Playwright ni figuraba en `package.json`.
- **Causa**: esos nombres coinciden **exactamente** con los del MCP (`playwright_navigate`...).
  Se dedujo el CLI del MCP en vez de consultarlo, y nadie lo corrio nunca.
- **Sintoma**: ninguno, y ese es el punto. Un bloque de instrucciones falso no rompe build,
  typecheck ni regresion: **falla el dia que un agente lo obedece.**
- **Fix**: sintaxis verificada contra `--help` y probada de punta a punta; dos contratos
  `prohibido` en el corpus cazan la forma inventada si vuelve.
- **Aplicar en**: **todo comando que estas instrucciones prometan.** Documentado y nunca
  ejecutado es una afirmacion, no una capacidad.

### 2026-08-31: una rama local rezagada ganaba en silencio, y el gate medía otro corpus

- **Error**: los tres scripts que leen el corpus de capa B (`audita-fugas`,
  `verifica-gobernanza`, `regresion-skills`) resolvían la ref con el mismo bucle copiado:
  local primero, `origin/` de respaldo. Correcto para un clon fresco, **ciego al rezago**.
- **Síntoma doble, y el ruidoso era el inofensivo**: `audita:fugas` inventaba 13 fugas ya
  declaradas en `origin/`; la señal muda era `regresion -- --trampa` en verde sin correr el
  caso más nuevo. Un CDC aprobable con un caso-trampa de menos.
- **Fix**: la resolución vive una sola vez en `scripts/lib/corpus.mjs`; si la local es ancestro
  **estricto** de la remota, los tres cortan (divergida no: es trabajo local sin subir).
- **La lección**: el fallo no estaba en ningún control sino en **de dónde leían los tres**; una
  entrada copiada propaga el mismo punto ciego. Preguntar qué mide un gate, no si está verde.
- **Aplicar en**: todo gate que lea de una ref, un tag, un fichero externo o una caché.

### 2026-09-20: una entrada de bitácora sin firma tumba el gate — y está bien que lo haga
- **Error**: el agente escribió en `BITACORA-CDC.md` una entrada medida con «Aprobado por:
  pendiente»; `verify:gobernanza` la rechazó y el `validate` quedó en rojo.
- **Fix**: el agente redacta la entrada como **propuesta fuera del registro** (junto al goal o
  al PRP) y pide la firma; al firmar se pega y se borra la propuesta. Nunca «pendiente» dentro.
- **Aplicar en**: toda entrada de bitácora, registro de riesgo o AISIA que prepare un agente.

### 2026-09-29: el chequeo de C7 en `configura:deploy` miraba el valor, no el nombre
- **Error**: preguntaba si el VALOR de `SUPABASE_SERVICE_ROLE_KEY` empezaba por `NEXT_PUBLIC` (un JWT
  nunca); una `NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY` real pasaba en verde.
- **Fix**: falla toda `NEXT_PUBLIC_*` secreta por nombre o por valor (JWT `service_role`, `sb_secret_`).
- **Aplicar en**: todo chequeo de secretos: se prueba con el caso malo antes de darlo por bueno.

### 2026-11-03: un verde que no corrió nada se leyó como la capa B corrida
- **Error**: `regresion -- --trampa` solo comprueba que el corpus esté completo, pero cerraba con el mismo
  «N/N en verde — promovible» que la capa A, y su guarda en el padrón decía medir la conducta «caso por
  caso». Al firmar un CDC se leyó como la capa B corrida. La frase ya había engañado el 2026-08-31.
- **Fix**: el cierre vive en `scripts/lib/veredicto-regresion.mjs`, con siembras que corre `verify:gobernanza`:
  la capa B dice «corpus completo, ningún caso ejecutado» y nunca «promovible». La guarda dice lo que hace.
- **Aplicar en**: todo gate que prepara una medición en vez de hacerla: su verde dice qué comprobó.

### 2026-11-03: la 6b no leía «Gate aplicado» con paréntesis
- **Error**: `LINEA_GATE` exigía `**Gate aplicado**:`. Con `**Gate aplicado** (…):`, el formato de tres entradas
  desde el 06/10, no veía «aprobación humana ☐»: una firma con la casilla vacía pasaba. Ninguna lo aprovechó.
- **Fix**: el paréntesis es opcional, como en `LINEA_FIRMA`, con una siembra que lo caza y su control.
- **Aplicar en**: todo patrón sobre texto que escribe una persona: siembra también el formato vecino.

### 2026-11-10: el presupuesto medía una memoria que no se cargaba y no veía la que sí
- **Error**: `MEMORY.md` del proyecto estaba en el nivel «siempre» con su tope, pero nada lo importaba: ninguna
  sesión lo leía. Lo que sí entraba, el índice de la memoria automática (~4600 tokens), quedaba fuera del gate.
- **Fix**: una sola memoria, la del repo, importada desde `CLAUDE.md` y medida una vez (`aparte` en
  `lee-instrucciones.mjs`); la automática, consolidada y apagada; `revisa:memoria` cuida índice y fechas.
- **Aplicar en**: todo lo que un presupuesto declara cargado: comprobar que algo lo carga de verdad.

### 2026-11-28: un gate entró al padrón sin su CDC y todo siguió en verde
- **Error**: #379 metió `verifica:cobertura` en `validate` con su entrada aún en borrador; `verify:gobernanza` y el CI
  salieron en verde y se fusionó. Una hora después #381 repitió el hueco con `prueba:auth`. 6b revisa las firmas de las
  entradas que hay, y un CDC que falta no deja nada que mirar.
- **Fix**: las firmas llegaron después del merge (#382 y #386), y 6b-ter (`gatesSinCdc` en `scripts/lib/firmas.mjs`,
  7 siembras) exige que cada gate del padrón salga nombrado en una entrada firmada. Los 6 que venían del padrón
  fundacional sin nombre los ratificó la entrada de 6b-ter.
- **Aplicar en**: todo registro que pide una entrada por cambio: vigilar también la que falta, no solo las que hay.
