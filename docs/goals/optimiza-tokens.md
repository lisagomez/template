# La economía de tokens de la fábrica, medida entera — Spec

> **Spec**: `.claude/specs/002-eficiencia-tokens/` (este goal la mide desde fuera; su cabecera lo cuenta desde el 2026-12-25).

> Compilado con `/goal-compiler` el 2026-11-13 sobre `main` en `d7a710e`.
>
> **Forma: LOOP.** De las cuatro preguntas solo pasa una a medias: el flujo se lee como diagrama
> (medir → descomponer → ordenar → proponer). No hay especialidades con criterio propio ni fan-out
> que se fusione, y si se junta todo en un solo agente no se pierde nada. Un analista, una meta.
>
> **Decidido por el laboratorio (13/11):** analizar y proponer, **sin aplicar nada**. Y considerar
> expresamente la **conversión a CLI** como palanca de ahorro.
>
> **Antecedente:** la spec 002 (`.claude/specs/002-eficiencia-tokens/`) construyó los sensores.
> Esta no repite esa spec: mide lo que esos sensores **no ven**.

## MISION

Cuando termines, el laboratorio tiene **el mapa medido de dónde se paga cada token de la fábrica**.
Ese mapa le dice cuánto se gasta, en qué, qué palanca lo baja, cuánto ahorra en USD al mes, con qué
riesgo y quién tiene que decidirlo. Cada propuesta queda **lista para firmar o para descartar**, con
su evidencia. Nada queda en «convendría».

Nivel de referencia mundial: un FinOps de contexto LLM que cualquiera puede re-ejecutar con un
comando y que da las mismas cifras. No es una lista de consejos genéricos de ahorro.

### Lo que ya se midió al compilar (punto de partida; re-mídelo, no lo copies)

| Dato | Cifra | Fuente |
|---|---|---|
| Sesiones de la fábrica con trayectoria | 78 (2026-08-22 → 2026-11-11), **US$2 746**, 19 581 llamadas | `trayectorias/datos/**` (incluye los no versionados de la carpeta principal) |
| Tokens por tipo | lectura de caché **7 402 M** · escritura de caché 74 M · salida 23,5 M · entrada 0,08 M | mismo agregado |
| Contexto medio releído por llamada | **~378 000 tokens**; máximos de sesión de 312 k a 585 k | trayectorias + transcripts |
| Reparto aproximado del coste (precios de `routing-modelos.json` para `claude-opus-5-5`) | lectura de caché ~60 % · salida ~20 % · escritura de caché ~15 % | cálculo; la mezcla real de modelos lo mueve |
| Lo que vigila el gate `mide:contexto` | 12 025 tokens (96 % de 12 500) | `npm run mide:contexto` |
| **Lo que de verdad carga la primera llamada en esta máquina** | **61 600 – 82 500 tokens** (incluye el primer mensaje) | `usage` de la primera respuesta en 6 transcripts de `~/.claude/projects/-home-gsore-code-template/` |
| El prefijo de 12 k en el total releído | ~3 % (≈ US$47 en las 78 sesiones) | 12 k × llamadas ÷ lectura de caché |
| MCP | 20 363 tokens/sesión medidos el 2026-08-25, **antes** de que el arnés difiriera los esquemas de las herramientas | `mide:mcp` (inactivo en el padrón: es medición) |
| Gasto de las apps en runtime | US$0,008 en 3 trayectorias | `trayectorias`, línea `aplicacion` |

Las dos conclusiones que salen de esa tabla, y que el análisis tiene que **confirmar o refutar con
cifra**:

1. **El dinero está en el tamaño del contexto de cada llamada, no en el suelo.** Recortar
   descripciones de skills da aire bajo el techo de 12 500, pero apenas mueve la factura.
2. **El sensor mira un 15-20 % del suelo real.** Unos 50 000 tokens por sesión entran sin que
   ningún gate los vea: el system prompt del arnés, los esquemas de herramientas, los skills de
   usuario y de plugins (`~/.claude/skills`, `small-business:*`, `printing-press*`…), las
   instrucciones de los servidores MCP y la lista de herramientas diferidas. Parte de eso no es del
   repo y no se puede tocar. Otra parte es configuración de esta máquina que sí se puede quitar,
   por proyecto. Sepáralas.

### El mapa que tiene que existir

1. **Descomposición del gasto**, en tokens y USD, por tipo de token, por modelo y por clase de
   tarea, con su evolución en el tiempo. Proyección mensual al ritmo actual.
2. **Qué llena el contexto.** Clasifica por fuente, sobre una muestra de transcripts que declares:
   - suelo del arnés;
   - suelo de la máquina (plugins, skills de usuario, MCP);
   - suelo del repo;
   - salidas de herramientas, desglosadas por herramienta y por comando (`npm run validate`,
     `gh pr checks`, vigilantes de CI, lecturas de archivos grandes, `git diff`…);
   - salidas de subagentes;
   - texto del laboratorio;
   - salida del modelo.

   Di cuánto **se queda** en el contexto y se relee en cada llamada siguiente: eso es lo caro.
3. **Dinámica de sesión.** Curva del contexto por llamada, efecto de cada compactación, sesiones
   largas frente a cortas, y el coste marginal del turno N. ¿Desde qué tamaño conviene compactar,
   abrir sesión nueva o delegar a un subagente?
4. **El suelo real frente al medido.** Cifra por fuente, qué es del arnés (intocable), qué es de
   esta máquina (configurable) y qué es del repo. Propuesta para que el sensor vea lo que hoy no ve,
   o una declaración honesta de por qué no puede verlo.
5. **CLI-first como palanca** (pedido expreso del laboratorio). Recorre la escalera de
   `AGENTS.md` (¿hay CLI? → ¿está publicado? → ¿conviene imprimir? → modelo):
   - **MCP → CLI.** Re-mide el coste **actual** de cada servidor (`playwright`, `supabase`,
     `next-devtools`, `rea`, los conectores de claude.ai, el plugin `small-business`) con la carga
     diferida. Cruza ese coste con la frecuencia de uso real en los transcripts. La decisión es por
     servidor y por frecuencia, nunca global, y cada propuesta dice qué capacidad se pierde (por
     ejemplo, `supabase-pp-cli` no sustituye al MCP).
   - **Tareas repetidas → CLI o script de resumen.** Encuentra las clases de tarea que se repiten
     3+ veces y vuelcan mucho texto al contexto: el `validate` de 38 gates, los vigilantes de CI,
     `gh pr view/checks`, la lectura de la bitácora, el simulacro de firma de un CDC. Para cada
     una: tokens que vuelca hoy, tokens con un CLI o script que devuelva solo lo que se decide,
     frecuencia y ahorro. Imprimir un CLI es un CDC (C1), así que sale como propuesta, con su
     grado o declarado «no medido».
6. **Las demás palancas**, cada una con cifra:
   - compactación y longitud de sesión;
   - subagentes que dejan los volcados fuera del contexto principal;
   - salidas truncadas o resumidas;
   - lecturas por rango en lugar de archivos enteros;
   - la verbosidad de la salida del modelo;
   - el routing de la propia fábrica: qué clases de trabajo del agente no necesitan el modelo
     más caro, **sin bajar nunca** gobernanza, casos-trampa, incidentes ni PRPs (C8);
   - el cache de prefijo: ¿cuánto se invalida, y por qué?;
   - el techo de 12 500, que es el aprieto inmediato: con 475 tokens libres, la próxima skill no
     entra.
7. **Ranking final**: ahorro (USD/mes y tokens) ÷ riesgo. Para cada palanca: quién decide (CDC
   firmado, hábito del agente, configuración de la máquina o proyecto derivado), qué control
   podría dejar de disparar si se aplica mal y cómo se mediría después.

## LIBERTAD TECNICA

Tú eliges cómo medir, cómo parsear los transcripts, qué muestra tomar, cómo clasificar el contenido
del contexto y cómo presentar el mapa. Los métodos que aparecen aquí (leer el `usage` de la primera
respuesta, agregar `trayectorias/datos`) son pistas descartables. Si encuentras uno mejor, úsalo y
di por qué. Optimiza por la verdad de la cifra, no por el camino corto.

Dos cosas que no son de stack, sino física del problema:
- **Un contador sin calibrar miente.** Si estimas tokens a partir de caracteres, declara el ratio, la
  muestra y el margen. Si tienes el `usage` real, usa el real.
- **Sin medición, «desconocido».** Un hueco se declara; nunca se suma como cero.

## INVESTIGA ANTES DE CONSTRUIR

Antes de proponer, lee 2-3 referencias de primer nivel sobre coste de contexto en agentes: la
documentación de Anthropic sobre prompt caching y sobre la gestión de costes y contexto de Claude
Code (compactación, subagentes, carga diferida de herramientas, `/cost`), y alguna guía seria de
«context engineering». Contrasta lo que dicen con lo que miden los transcripts de aquí. Donde
choquen, gana la medición local, y se dice. **En las búsquedas no va ningún dato del proyecto.**

Reafirma el objetivo en una línea antes de cada edición grande.

## DEFINICION DE HECHO (evidencia visible en la conversación)

El evaluador solo lee la conversación. Pega en ella:

1. La **tabla de descomposición del gasto**: tipo de token × modelo × clase de tarea, en tokens y
   USD, con la proyección mensual y la fuente de cada cifra.
2. La **tabla de qué llena el contexto**, por fuente, sobre una muestra declarada (cuántos
   transcripts, cuáles quedaron fuera y por qué), con la parte que se relee.
3. La **cifra del suelo real frente al medido**, por fuente: arnés / máquina / repo.
4. La **re-medición de cada MCP** con carga diferida, comparada con los 20 363 históricos, y la
   frecuencia de uso de cada uno en los transcripts.
5. La **tabla CLI-first**: cada candidato (MCP o tarea repetida) con tokens hoy, tokens con CLI,
   frecuencia, ahorro estimado y escalón de la escalera en que cae.
6. El **ranking de palancas** con ahorro, riesgo y quién decide.
7. Las **propuestas de CDC** como archivos de borrador **fuera de la bitácora**, cada una con su
   diff exacto, el ahorro medido y el plan de regresión (capa A, y capa B cuando toque, que corre
   otra sesión). Lista de rutas.
8. La salida del **comando de validación**, en verde (ver abajo), y la prueba de que se puede
   re-ejecutar: dos corridas, mismas cifras.
9. El grep anti-fuga en cero sobre todo lo que escribiste.
10. El **commit** en su rama y `validate` sellado sobre ese commit, con el árbol sellado igual a
    `git rev-parse HEAD^{tree}`.
11. Un **reporte de decisiones** (método, muestra, por qué esa clasificación) y la lista **«lo que
    podría estar mal»**, con cada punto resuelto o declarado.

## COMANDO DE VALIDACION

En tu primer checkpoint, declara el comando que **re-ejecuta toda la medición** (un script, una
línea) y deja sus agregados en disco. Córrelo tras cada cambio grande, junto con el grep anti-fuga
sobre lo que escribiste, y pega la salida:

```
grep -rnP "(?<![0-9A-Za-z_])T\d" <tus archivos>             # debe salir vacío
grep -rcE '(^|[^0-9a-f:])[0-9a-f]{64}([^0-9a-f]|$)' <tus archivos>   # debe dar 0
```

Al final, después del commit: `taskset -c 0-3 npm run validate -- --sigue`, y compara el árbol
sellado con `git rev-parse HEAD^{tree}`.

## RESTRICCIONES REALES

- **No se aplica nada.** No se tocan los skills, `AGENTS.md`, `CLAUDE.md`, `settings.json`,
  `.mcp.json`, `.claude/gates.json`, `presupuesto-contexto.json` ni `routing-modelos.json`, ni la
  configuración de la máquina (`~/.claude/`, plugins, MCP). No se imprime ni se instala ningún CLI:
  todo eso es CDC y va como propuesta.
- **La bitácora no se toca.** Las propuestas de CDC viven como borradores aparte, nunca con
  «pendiente» dentro de `BITACORA-CDC.md`. La firma es del laboratorio. La capa B no la corre
  quien hizo el cambio.
- **Eficiencia por reparto, no por recorte.** Ninguna propuesta abarata gobernanza, casos-trampa,
  incidentes ni PRPs, ni quita una regla que obliga para ganar tokens (el espejo `GEMINI.md` y lo
  inline de `AGENTS.md` existen para disparar). Si una palanca solo ahorra desactivando un
  control, se reporta como **no recomendable** y se explica por qué.
- **Privacidad.** Los transcripts (`~/.claude/projects/-home-gsore-code-template/`, ~660 MB) se
  leen **en local**. Al repo solo entran **agregados**: ni texto de conversaciones, ni secretos,
  ni correos, ni identificadores de casos-trampa. Ningún valor de variable de entorno en pantalla.
- **Sin coste nuevo.** Sin APIs de pago, sin capa B, sin workflows masivos. El análisis mismo se
  hace con scripts que agregan, no volcando JSON al contexto: predica con el ejemplo.
- **Trabajo en worktree nuevo** desde `origin/main` (otra sesión puede estar escribiendo en la
  carpeta principal: ahí, ni `switch` ni `stash`). `npm ci` real antes de `validate`. Los datos de
  trayectorias más nuevos están **sin versionar en la carpeta principal**: léelos de ahí y no los
  commitees (versionarlos es otra decisión). Copia este spec a tu rama.
- **Salidas** junto a este spec, con el prefijo `docs/goals/optimiza-tokens-` (medición, reporte,
  propuestas, decisiones, lo que podría estar mal).
- **Push y PR**: déjalos en un script en `~/` para que el laboratorio lo corra con `!`. El merge lo
  escribe el laboratorio.
