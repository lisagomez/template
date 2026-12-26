# Spec 002 — Eficiencia de tokens y frescura de versiones

> **Reexpresada al protocolo el 2026-08-30.** Derivada de la versión compilada por
> `/goal-compiler` el 2026-08-23 y **aprobada con CDC firmado**. El texto exacto que se
> firmó sigue recuperable:
> `git show 461803f:.claude/PRPs/specs/spec-eficiencia-tokens.md`
>
> Se conserva **Libertad técnica**, núcleo del diseño original.
>
> **Estado: construida (2026-08-26) y medida desde fuera el 2026-11-15, sin cambios en el sistema.** Los cinco
> incrementos, con CDC firmado, están en `plan.md` y `tareas.md`. El goal `optimiza-tokens` (`docs/goals/optimiza-tokens.md`,
> #306) midió este mismo sistema y propuso cuatro CDC, y al 2026-12-25 **ninguno está firmado ni aplicado** (abajo).
>
> **Lo que midió el goal `optimiza-tokens`** (compilado el 2026-11-13, en `main` desde el 2026-11-15). Es el mismo
> sistema, la economía de tokens de la fábrica, visto por donde estos sensores no miran: el goal se declara
> «antecedente» de esta spec y no la repite. Por decisión del laboratorio (13/11) solo analizó y propuso. La evidencia
> está en `docs/goals/optimiza-tokens-reporte.md` y `-decisiones.md`, y `node docs/goals/optimiza-tokens-mide.mjs`
> la re-ejecuta sobre la ventana 2026-10-18 → 2026-11-15 (agregados en `-medicion.json`):
> - la primera llamada carga **72 433 tokens de Claude**: arnés 35 424, máquina 19 248 y repo 17 761. `mide:contexto`
>   solo ve el repo, y en tokens o200k: 12 025 frente a 17 761 (×1,48), el 24,5 % del suelo real;
> - el texto del repo da **2,19–2,35 caracteres por token de Claude**, medido contra el `usage` en 2 966 intervalos;
>   el 3,644 del gate es de o200k;
> - el gasto de la ventana fue de US$937 en 28,5 días, más US$28 de subagentes en Sonnet 5.5 que el catálogo no sabe
>   costear. El dinero está en la longitud de sesión, no en el suelo: el suelo del repo pesa el 4,9 % del coste de
>   entrada, y el suelo entero, el 20,8 %;
> - las cuatro propuestas, fuera de la bitácora: `docs/goals/optimiza-tokens-cdc-1-compactacion.md` (compactar a
>   300 k, US$177–205/mes), `-cdc-2-precios.md` (escritura de caché a 1 h y Sonnet 5.5 y Haiku 5.5 en el bloque `arnes`,
>   que es de la spec 011), `-cdc-3-sensor.md` (`mide:tokens` como medición inactiva del padrón y la equivalencia en
>   tokens de Claude dentro de `calibracion`) y `-cdc-4-contexto-inline.md` (una regla inline para leer acotado y
>   delegar las rachas de exploración). Comprobado el 2026-12-25: ninguna tiene entrada en
>   `.claude/gobernanza/BITACORA-CDC.md` ni en `bitacora-cdc/`, y ninguno de sus diffs está en `.claude/settings.json`,
>   `.claude/routing-modelos.json`, `.claude/gates.json`, `.claude/presupuesto-contexto.json`, `package.json` ni
>   `AGENTS.md`.

## Contexto y objetivo

La fábrica era cara sin saberlo y vieja sin saberlo. Nadie había medido cuánto contexto
consumen las instrucciones, los skills y las salidas de herramientas; y el rezago de
versiones se descubría por accidente (once releases de retraso en la imagen del agente).
Son el mismo fallo con dos caras: **no hay sensor**.

El objetivo es que ambas cosas dejen de depender de que alguien se acuerde de mirar.

## Usuarios / actores

- **El laboratorio**, que paga la factura y decide cuándo mover un pineo.
- **El agente**, cuyo routing determina el coste de cada clase de tarea.
- **La app derivada**, que registra su propio gasto en runtime.
- **Otro arnés** (opencode), que debe poder conducir el mismo repo con los mismos gates.

## Historias de usuario

- H1: Como laboratorio quiero que engordar un skill un 40 % ponga el gate en rojo antes del merge,
  para no descubrir el coste en la factura.
- H2: Como laboratorio quiero saber cuánto llevamos gastando con cifra real y desglosada, para no
  decidir sobre estimaciones.
- H3: Como responsable quiero que el vigilante me avise del desfase pero **no actualice
  nada**, porque mover un pineo es una decisión con firma.

## Requisitos funcionales (criterios de aceptación en EARS)

- RF-1: EL SISTEMA medirá en tokens el coste de cada archivo que entra al contexto base,
  contra un presupuesto declarado.
- RF-2: SI un archivo supera su presupuesto, ENTONCES EL SISTEMA pondrá el gate en rojo
  antes del merge.
- RF-3: CUANDO se use una aproximación para contar tokens, EL SISTEMA declarará el método y
  su margen de error, demostrado contra un conteo real.

  > **Medido el 2026-11-15 (goal `optimiza-tokens`).** El conteo real contra el que se calibró es el tokenizador
  > o200k, y `calibracion.advertencia` de `.claude/presupuesto-contexto.json` lo declara. Contra el `usage` de Claude, el
  > mismo texto pesa ×1,48. RF-3 se cumple tal como está escrito, porque método y margen están declarados, pero la
  > cifra del gate no es la unidad de la factura. Declararlo en el presupuesto es el CDC-3, sin firmar.

- RF-4: EL SISTEMA asignará cada clase de tarea a un nivel de modelo, con precio y fecha de
  consulta citados.
- RF-5: SI una clase de tarea queda sin asignar, ENTONCES EL SISTEMA la rechazará en el
  gate, en vez de dejarla heredar el default caro en silencio.
- RF-6: CUANDO se realice una llamada al modelo, EL SISTEMA registrará fecha, feature,
  modelo, tokens de entrada y salida, y coste.
- RF-7: SI faltan los datos de uso de una llamada, ENTONCES EL SISTEMA guardará el coste
  como `null`, nunca como cero.
- RF-8: CUANDO el gasto alcance el 80 % del presupuesto, EL SISTEMA emitirá un aviso.
- RF-9: EL SISTEMA dejará la decisión de cortar al 100 % a la aplicación, no al módulo.
- RF-10: EL SISTEMA reportará el desfase de todo lo pineado, informando **cambios, no
  estado**.
- RF-11: SI el vigilante no puede verificar, ENTONCES EL SISTEMA devolverá exit `2` — "no
  pude mirar" no es "todo bien".
- RF-12: EL SISTEMA tratará `AGENTS.md` como fuente única, con `GEMINI.md` generado y
  verificado contra ella.
- RF-13: SI `GEMINI.md` se edita a mano, ENTONCES EL SISTEMA lo rechazará.
- RF-14: MIENTRAS el vigilante dependa de red, EL SISTEMA lo mantendrá fuera del gate
  principal.

## Requisitos no funcionales

- Ningún gate del boilerplate puede depender de red ni de un servidor permanente.
- **No inventar cifras**: sin medición, "desconocido".
- Secretos: jamás imprimir el valor de una variable de entorno; presencia enmascarada.
- **Eficiencia por reparto, no por recorte**: no bajar la calidad donde importa.

## Libertad técnica *(sección conservada del diseño original)*

Cómo medir tokens, cómo modelar el presupuesto, dónde vive la contabilidad y cómo se
estructura la portabilidad son decisiones de quien ejecuta.

Dos advertencias que no son de stack, son física del problema: **un contador que no se
calibra miente**, y **medir el contexto base no es medir la sesión** — hay que decir
explícitamente qué se mide y qué no.

> **Cuantificado el 2026-11-15 (goal `optimiza-tokens`).** Lo que mide RF-1 es el 24,5 % del suelo real, y el suelo
> entero, el 20,8 % del coste de entrada. Lo caro es la sesión: la salida del modelo y las salidas de herramientas, que
> se releen en cada llamada hasta compactar, suman el 70,5 % (39,9 y 30,6). El sensor no puede ver el arnés ni la
> máquina desde el repo, porque solo están en los transcripts locales. Por eso el CDC-3 lo propone como medición
> inactiva, no como gate.

## Casos límite

- Una llamada sin datos de uso: sumarla como cero da una factura que parece completa y no
  lo es.
- Cortar el servicio al 100 % para proteger la propia factura: es una decisión con víctima.
- El caché de prefijo: un archivo de instrucciones que cambia cada turno lo invalida y se
  paga entero. Lo estable arriba, lo volátil abajo.

  > **Medido el 2026-11-15 (goal `optimiza-tokens`).** El 99,0 % de la entrada se leyó de caché. Cargar herramientas
  > diferidas a mitad de sesión no lo invalidó ninguna vez, y con un TTL de 5 min la ventana habría costado US$427 más,
  > así que el TTL de 1 h se queda. `AGENTS.md` dice que leer del caché cuesta «la décima parte»: en Opus 5.5 y Sonnet
  > 5.5 es la vigésima. Corregirlo es parte del CDC-4, sin firmar.
- El ahorro de la carga condicional **no aplica en opencode**, que carga siempre: es un
  intercambio, no un ahorro gratis.

## Impacto sobre terceros (control C4)

| Parte afectada | Daño con el sistema funcionando bien | Qué lo mitiga |
|---|---|---|
| **Usuario final de la app derivada** | Cortar el servicio al llegar al 100 % del presupuesto le niega el servicio a alguien que no tiene culpa de la factura. **Es una decisión con víctima**, y el que la sufre no participó en fijar el tope | RF-9: el módulo avisa, **la app decide**. La decisión queda donde hay contexto para tomarla, no enterrada en una librería |
| Usuario final | Routing barato aplicado a una clase que sí necesitaba calidad: recibe peor respuesta **sin enterarse** de que se abarató | "Eficiencia por reparto, no por recorte". Lo que decide sobre riesgo no se abarata nunca |
| Quien lee las cifras | Sumar llamadas sin dato como cero da una factura que parece completa y no lo es: se decide sobre un número falso | RF-7: coste `null`, nunca cero |

**Límite de C5 aplicado**: negar servicio a un usuario final para proteger la propia factura
es daño sobre quien no firmó. Por eso el corte **no** se implementa en el módulo como
automatismo — se expone la decisión, no se toma por nadie.

## Fuera de alcance

- Provisionar cualquier servicio: es boilerplate.
- Actualizar pineos automáticamente. El vigilante avisa; mover el pineo lo decide una
  persona.

## Criterios de finalización

Tabla medida del contexto con método y margen · control negativo del gate (inflar → rojo →
revertir → verde) · mapa de routing sin clases sin asignar · aviso al 80 % disparado ·
vigilante con su exit `2` probado · portabilidad **medida**, no afirmada.

## Dudas abiertas

- [NECESITA ACLARACIÓN] La portabilidad está medida en documento, pero opencode no está
  instalado en esta máquina: el punto 7 de los criterios no se puede reproducir aquí.

  > **2026-12-25: esa razón ya no vale.** opencode 1.18.18 está instalado (`~/.opencode/bin/opencode --version`), y
  > se usó el 2026-11-29 para medir la skill `god-animation` (su entrada en `BITACORA-CDC.md`). El punto 7 ya se puede
  > repetir aquí, y no consta que se haya hecho (TAR-9).
- [NECESITA ACLARACIÓN: ¿se firman, se descartan o se aparcan las cuatro propuestas de CDC del goal
  `optimiza-tokens`? Al 2026-12-25 no hay ninguna decisión del laboratorio registrada.]
- [NECESITA ACLARACIÓN: `docs/goals/optimiza-repo.md`, en la fila «Contexto fijo» añadida el 2026-11-24, dice que
  «entraron los CDC-3 y CDC-4 de `optimiza-tokens`». Su propio `optimiza-repo-cdc-contexto.md` los llama borradores
  «por entrar», y ni la bitácora ni el código los tienen. ¿Se aplicaron en una rama sin fusionar o la frase se
  adelantó?]
- [NECESITA ACLARACIÓN: `mide:contexto` sigue imprimiendo 20 363 tokens para los MCP, de la medición del 2026-08-25
  sin carga diferida (`.claude/imprenta/medicion-mcp.json`). El goal midió 10 859 con carga diferida. ¿Se vuelve a
  medir el artefacto?]
