# Plan 017 — Estratega 360 de marca blanca

> **Estado: aprobado** por el laboratorio el 2026-11-19 (TAR-2), después de firmar la spec y con los requisitos no
> funcionales ya ligados a lo que los prueba. Describe lo que construyó el prototipo de laboratorio del goal
> `docs/goals/estratega-360.md` (2026-11-19), que el laboratorio adopta como plan definitivo.
>
> Diagnóstico de forma: **GRAFO** (`docs/goals/estratega-360-grafo.json`): los tres casos se calibran en paralelo
> sobre el mismo núcleo y convergen en el estratega y la capa semántica, y un revisor contable aparte re-deriva los
> golden. El plan por fases salió de `grafo2plan.py`.
>
> **Enmienda del 2026-11-24, escenarios y elección (RF-44 a RF-69, RNF-8 a RNF-10): aprobada** por el laboratorio el mismo día (TAR-22).
> Las filas y secciones marcadas «enmienda» se suman al plan aprobado; lo aprobado no cambia.
>
> **Al día el 2026-12-25.** Todos los módulos de la tabla existen en `main`; lo último entró el 2026-11-25 (#359, #360
> y #367), y el estado está en la cabecera de `spec.md`. Lo que este plan no cubrió: la memoria del inquilino (TAR-17)
> y el cerebro de lenguaje (TAR-16).

## Módulos y requisitos que cubren

| Módulo | Dónde | RF |
|---|---|---|
| Contrato del método (tres relojes, puentes, consolidación) | `tools/estratega-360/src/metodo/` | RF-28 a RF-31, RF-37 |
| Caso como configuración y su validación | `tools/estratega-360/src/caso.ts`, `laboratorio/casos/*.json` | RF-25, RF-26 |
| Motor por libro: líneas, cobranza por pagador, anticipos, inventario, partes, intercompañía, meses registrados, caja en centavos, balance | `tools/estratega-360/src/motor/` | RF-5, RF-6, RF-8, RF-9, RF-11, RF-14 a RF-16, RF-29, RF-32 a RF-36 |
| Lectura por parte e indicadores | `tools/estratega-360/src/terminos/lectura.ts` | RF-2, RF-6, RF-9, RF-15 |
| Rangos de las palancas: catálogo por giro y política, lo que estrecha el caso y supuestos del motor | `tools/estratega-360/src/rangos.ts`, `laboratorio/rangos.json` | RF-7, RF-39 |
| Estratega: diagnóstico, palancas, límites, cumplimiento, redacción inyectada | `tools/estratega-360/src/estrategia/` | RF-7, RF-12, RF-13, RF-17 a RF-19, RF-38 a RF-43 |
| Capa semántica (dbt + MetricFlow sobre DuckDB) | `tools/estratega-360/semantica/` | RF-20, RF-21, RF-30, RF-31, RNF-2, RNF-3 |
| Pantallas del laboratorio | `src/features/estratega-360/`, `src/app/(main)/laboratorio-estratega-360/` | RF-1 a RF-4, RF-10, RF-20 a RF-22, RF-27 |
| Capa: enchufe, composición y manifiesto | `src/features/estratega-360/enchufe.json`, `productos/composiciones/estratega-360.json`, `productos/estratega-360.json` | RF-23, RF-24, RF-27 |
| Enmienda · choques y términos por mes | `src/caso.ts` (choques dentro de cada escenario, `hasta` de la parte, `alternativa`), `src/motor/mundo.ts` (tramos por mes) y los módulos del motor que hoy eligen entre antes y después del corte | RF-45 a RF-47 |
| Enmienda · evaluación en todos los escenarios y las dos pérdidas | `src/estrategia/escenarios.ts` (nuevo) | RF-44, RF-48, RF-49 |
| Enmienda · elección: pesos, tope, dominancia, opciones y registro con cita | `src/estrategia/eleccion.ts` (nuevo) | RF-50 a RF-58 |
| Enmienda · cadena: eslabones futuros, lo que ganarían en otra parte, piso, techo y marca | `src/estrategia/cadena.ts` (nuevo), `src/rangos.ts` (referencias de mercado por giro) | RF-59 a RF-67 |
| Enmienda · búsqueda en todos los escenarios | `src/estrategia/palancas.ts` (`busca` con objetivo por escenarios y presupuesto en corridas) | RF-68, RF-69 |
| Enmienda · vista de escenarios | `src/features/estratega-360/components/vista-escenarios.tsx` (nueva) | RF-49, RF-53, RF-56, RF-65 |

La capa semántica no cambia con la enmienda: las pérdidas por escenario no son métricas del tablero con agente. Si el
laboratorio las quiere en el tablero, entran con RNF-2 en otra enmienda.

## Requisitos no funcionales y qué los prueba

| RNF | Qué lo prueba | Estado |
|---|---|---|
| RNF-1 · corrida < 50 ms | `pruebas/invariantes.ts`: la más rápida de 15 corridas por caso | Probado |
| RNF-2 · métricas en la capa semántica | `semantica/corre.mjs`: `mf validate-configs` contra el almacén | Probado |
| RNF-3 · paridad SQL = motor | `semantica/tests/assert_paridad_equilibrio.sql` y `assert_paridad_cap_table.sql` | Probado |
| RNF-4 · núcleo sin dependencias del template | `pruebas/nucleo.ts`: el grafo de `dist/` desde cada entrada de `exports`, el JS y los `.d.ts`, solo llega a `zod`; con siembras y contraprueba | Probado (2026-11-20) |
| RNF-5 · paridad con el 0.1.0 | `pruebas/paridad-ceiba.ts`: las seis corridas del paquete | Probado |
| RNF-6 · caja = suma de movimientos | `pruebas/invariantes.ts` (`saldoConcilia` = 0) y `semantica/tests/assert_saldo_caja.sql` | Probado |
| RNF-7 · estrategia determinista y < 10 s | `pruebas/estrategia.ts`: el determinismo; las corridas del motor de cada caso, contra las que caben en 10 s a su costo por corrida medido en la máquina del laboratorio (en todas partes, y es lo único que mira el CI); y, fuera del CI, el tiempo en CPU del hilo que determina. Medido el 2026-11-20 en Node 26: Ceiba 4.0 s (8.0 s antes de acelerar la búsqueda), red dental 4.0 s, taller 0.3 s. El 2027-01-01, en un núcleo y sin carga: Ceiba 3.4 s y 1 195 corridas, red dental 4.7 s y 732, taller 0.2 s y 66; ese mismo día, con el motor abaratado sin mover una cifra y las mismas corridas, Ceiba 2.2 s, red dental 2.7 s, taller 0.1 s. El CPU del hilo sí crece con la carga de la máquina cuando comparte núcleo físico: red dental, 6.0 s con la suite en cuatro CPUs lógicas y 10.2 s en el runner de GitHub. Desde el 2027-01-01 el CI vigila corridas (enmienda del laboratorio) | Probado (2026-11-20; en corridas desde 2027-01-01) |
| RNF-8 · probar las opciones en todos los escenarios < 10 s (enmienda) | `pruebas/escenarios.ts`: CPU del hilo con Ceiba, cuatro opciones en sus tres escenarios. Medido: 0.04 s | Probado (2026-11-24) |
| RNF-9 · búsqueda en todos los escenarios ≤ 60 s (enmienda) | `pruebas/escenarios.ts`: CPU del hilo con Ceiba, la estrategia en escenarios completa. Medido: 26.4 s y 7 266 corridas (tope 8 000) | Probado (2026-11-24) |
| RNF-10 · misma opción en cualquier máquina, también al cortarse (enmienda) | `pruebas/escenarios.ts`: dos corridas completas y dos con un presupuesto de 60 corridas que fuerza el corte; cada par da lo mismo | Probado (2026-11-24) |

Con los tramos por mes, RNF-1 (corrida < 50 ms) y RNF-5 (paridad con el 0.1.0) se vuelven a correr: un escenario sin
choques tiene que dar exactamente lo mismo que hoy.

> **Corrido otra vez el 2026-12-25**: la suite (`npm run prueba`, 72 de 72) tiene en verde las pruebas de RNF-1, RNF-4,
> RNF-5 y RNF-7 a RNF-10, y la parte de RNF-6 que mira el motor. RNF-2, RNF-3 y la parte en SQL de RNF-6 no se
> volvieron a correr: las huellas versionadas de las semillas son del 2026-11-24 y ya no coinciden con lo que genera
> el motor (Dudas abiertas de `spec.md`). Su «Probado» es de antes de #359, #360 y #367.

## Decisiones técnicas (aprobadas con el plan el 2026-11-19)

- **El motor se reescribió en TypeScript** en vez de portar `motor.js`: la marca blanca exige libros contables,
  pagadores, anticipos e intercompañía que el 0.1.0 no tenía. La paridad con el 0.1.0 la garantiza una prueba que corre
  los dos (RNF-5).
- **La caja se lleva en centavos enteros** y es la suma de sus movimientos: por eso el saldo concilia con tolerancia
  cero y las filas difieren del 0.1.0 en menos de un peso.
- **El estratega es una búsqueda determinista sobre el motor**, no un modelo de lenguaje: cada palanca es una corrida
  completa, y la regla «nadie paga la mejora de otro» (RF-39) es una restricción dura de la búsqueda.
- **Los rangos de las palancas son datos, no código** (decisión del laboratorio del 2026-11-20): un catálogo versionado
  que firma el laboratorio, que el núcleo recibe inyectado como las reglas. La búsqueda se mueve dentro del rango
  resuelto (caso, giro, política o motor) y la estrategia dice de dónde salió cada uno.
- **El fee de un aliado transversal va por el servicio que presta** (decisión del laboratorio del 2026-11-22): la
  parte declara su servicio (contable, marketing o TI) y su fee toma el rango de ese servicio. El contable va por
  empresa, y la parte dice cuántas lleva. Un rango por empresa sin ese dato no se aplica: vale el supuesto del motor, y
  la estrategia lo avisa. Sin servicio, el fee mensual genérico de siempre.
- **La capa semántica usa DuckDB** en un archivo (sin Docker), con el lock con hashes y el venv en
  `~/.cache/estratega-360-semantica/`, como `tools/estudio-dashboards`.
- **El cumplimiento lee `tools/conocimiento` por un puerto**; el núcleo no importa otra herramienta.

### Decisiones técnicas de la enmienda (aprobadas el 2026-11-24)

- **Un choque es un ajuste con fecha.** Hoy los términos cambian una sola vez, en el corte: antes se lee el caso sin
  ajustes y después el ajustado. Un choque generaliza eso: es una transformación del caso, con la misma forma que los
  ajustes, que vale desde su mes. El motor calcula los tramos una vez por corrida (el corte y cada mes de choque), y cada
  mes lee el suyo; así RNF-1 sigue en pie.
- **Cada tipo de RF-46 se traduce a algo que el motor ya entiende:**
  - Sale un eslabón: `hasta` de la parte, espejo del `desde` que ya existe.
  - Pide más margen: su término (fee, porcentaje, comisión o regalía) por (1 + tamaño).
  - Un pagador paga más tarde: su DSO más los días del choque.
  - Se va el cliente más grande: el segmento o pagador de más ingreso pierde su parte.
  - Sube el costo de adquisición: el multiplicador `cac` del mundo, que ya existe y hoy vale 1.
- **Los escenarios de hoy no cambian.** Un escenario sin choques corre igual que antes. La tabla del 2026-11-23 queda
  como golden antes de tocar el motor (TAR-23), junto a la paridad con el 0.1.0 (RNF-5).
- **Las dos pérdidas salen de lo que el motor ya mide, y no se suman:**
  - Equilibrio: la distancia de cada parte a la banda, la misma que usa la búsqueda.
  - Caja: el saldo del libro principal al final del horizonte, contra la mejor opción del mismo escenario.
- **La elección es una función pura sobre la tabla opción × escenario:**
  - Con pesos, gana la menor pérdida esperada de equilibrio, con el tope de caja y los pisos como restricciones duras.
  - Sin pesos, solo se recomienda por dominancia: igual o mejor en las dos pérdidas y en todos los escenarios.
  - Los empates los rompe el mejor peor escenario y después el orden de la búsqueda.
  - Los pesos se normalizan, y un escenario con peso cero no cuenta.
- **Las opciones candidatas** son cuatro, y se presentan las dos o tres mejores que sean distintas:
  - la inicial, sin palancas
  - la de la búsqueda en el base, que es la de hoy
  - la de la búsqueda en todos los escenarios
  - la que mejor aguanta el peor escenario
- **La búsqueda en todos los escenarios** es la misma búsqueda de palancas con otro objetivo:
  - Con pesos, la pérdida esperada.
  - Sin pesos, la pérdida del peor escenario. Es minimax y no necesita inventar pesos.
  - Cada evaluación corre el motor una vez por escenario con peso.
  - **El presupuesto se cuenta en corridas del motor, no en segundos.** Así un corte da lo mismo en cualquier máquina
    (RNF-10). El número se fija midiendo Ceiba para no pasar de 60 s (RNF-9).
- **El piso y el techo se encuentran por bisección** sobre la palanca propia del eslabón (su fee, comisión, rev share o
  regalía), dentro de su rango del catálogo y en el peor escenario con peso. Los dos son de margen: en lo que el eslabón
  paga (una regalía), el piso es el valor más alto y el techo el más bajo:
  - El piso es el valor más bajo con el que lo que recibe, a valor presente, iguala lo que ganaría en otra parte.
  - El techo es el más alto con el que el libro principal no baja de su caja mínima pactada (`cajaMinMeses` y
    `cajaMinOperativa`).
- **Lo que un eslabón ganaría en otra parte** se busca en este orden:
  1. Es un dato de la parte, con valor, unidad y fuente (`alternativa`).
  2. Si falta, se usa la referencia de mercado del catálogo por giro y tipo de eslabón, dicha como referencia. El
     catálogo gana una sección de referencias; como cambia su esquema, sale una versión nueva que firma el laboratorio.
     **La referencia va por hora de aporte** y se multiplica por las horas al mes del eslabón: un monto al mes por giro y
     tipo no escala. Si el eslabón todavía no pone su capital (entra, o abre su libro, después del corte), la referencia
     trae la tasa sin riesgo, y el capital vuelve en el último mes de su ventana. El ya invertido no cuenta: no se puede
     llevar a CETES (decidido por el laboratorio el 2026-11-24, TAR-30).
  3. Si no hay ninguna, el piso es desconocido.
- **El núcleo registra la cita textual, pero no la verifica.** Guarda la elección, y el levantamiento de una marca, con
  su cita, su autor y su huella. Verificar que quien cita es quien dice ser le toca a la capa, con la sesión y la huella
  de sala-a2a. Mientras no exista la memoria del inquilino (TAR-17), el registro vive en la página del laboratorio y
  levantar una marca pasa por gate humano.

### Lo que la construcción ajustó (confirmado por el laboratorio el 2026-11-24)

- **La pérdida de caja se mide con la caja neta de deuda puente** (caja − deuda del libro principal al final). La
  revolvente sostiene la caja mínima y lo que falta lo absorbe la deuda: con la caja sola, opciones distintas se veían
  iguales. La spec dice «caja del libro principal»; esto es una lectura de ella, no un cambio.
- **El techo se lee en la deuda puente**, por la misma razón: el valor más alto con el que la deuda máxima no crece más
  de un 25 % (la tolerancia que ya usa RF-39), en vez de «no bajar de la caja mínima pactada», que la revolvente
  siempre cumple.
- **`sale-aliado` modela la salida de un aliado vertical con segmento**: deja de originar su parte de los clientes nuevos
  y de cobrar. Para los demás eslabones, el motor no sabe qué se pierde con su salida; se usa `pide-margen`.
- **El piso de un eslabón no aplica en el escenario donde ese eslabón se va**: su salida es el choque.
- **La vista se calcula en el navegador, en un Web Worker**: con Ceiba son ~30 s de CPU, y en el servidor sería una ruta
  pública que cualquiera podría poner a calcular, o un minuto más de build.
- **La búsqueda rechaza pesos a medias**, igual que la elección: un peso faltante daba un objetivo NaN sin aviso.
- **Lección**: `tsc … | head` devuelve el código de salida de `head`; un commit pasó con dos errores de tipos. Se mide
  con la salida a un archivo o con `PIPESTATUS`.
- **Lo que arregló TAR-30 (2026-11-24)**: la primera referencia de mercado destapó dos errores de la cadena.
  - La palanca propia ordenaba por la posición en la lista de prioridad, y lo que no estaba en ella (posición −1) iba
    primero. A los franquiciatarios les tocaba su sueldo de director, que paga su propia unidad. A los verticales de
    Ceiba les tocaba el factor de JV. Ahora va al final.
  - El piso y el techo suponían que subir la palanca siempre le da más al eslabón. Con la regalía es al revés.
  - **Lección**: `indexOf` como clave de orden manda al principio lo que no encuentra. Una prioridad se ordena con lo
    ausente al final, explícito.
- **La entrada de una parte (2026-11-25)**: si el caso no trae el mes de entrada de una parte, entra cuando abre su
  libro (`entradaDe`, en el caso). Un mes propio anterior a la apertura vale: es quien trabaja en abrirlo. El motor
  ya no le pagaba nada a una parte antes de que su libro abriera. Pero su tiempo aportado (la lectura) y lo que ganaría
  en otra parte (la cadena) solo miraban el mes de la parte, y contaban desde el corte.
  - En la red dental, Norte abre en 2027-05 y ni su dueño ni sus especialistas traían mes propio. Contaban seis meses
    de más: su alternativa bajó de 3.01 a 2.78 millones en valor presente, y la de sus especialistas de 2.85 a 2.46.
  - La búsqueda propone otra cosa: 72 mil de sueldo para la directora de Centro, no 81 mil, y el multiplicador de IP
    en 1, no en 2.25. La tabla de TAR-23 de la red dental pasa de 3/6/2 a 2/7/2. Ceiba y el taller no cambian.
  - Ninguna recomendación cambia. Norte sigue bajo su piso en el conservador con todas las opciones.
  - **Lección**: una misma ventana se calculaba en tres lugares con dos reglas. El motor miraba el libro y la parte;
    la lectura y la cadena, solo la parte. Una ventana que usan varios cálculos se resuelve en una función y todos la
    llaman.

## Modelo de amenazas (control C3)

| Frontera | Amenaza | Control |
|---|---|---|
| Entrevista → caso | Una parte altera supuestos para subir su porcentaje | Cada supuesto lleva autor y versión; los términos solo cambian con firma (RF-23); el agente solo propone |
| Memoria del inquilino | Un aliado lee el plan de vida de otro | Memoria por inquilino y por parte (RF-3, RF-4); en la capa semántica solo se publica la cobertura |
| Tablero con agente | Una instrucción o una página intenta mover términos | El tablero solo edita la especificación de vista y se valida contra el catálogo (RF-20, RF-21); los términos no son editables por el agente |
| Cerebro de lenguaje (si se cablea) | Inyección que intenta cambiar una cifra o una palanca | El cerebro solo redacta; su texto pasa por el guardián de cifras (RF-41); la clase de routing y su prompt son CDC (C1) |
| Reglas citadas | Una regla editada fuera del registro cambia un veredicto | El conocimiento se fija por versión; nada se siembra desde el estratega |
| Datos de terceros | Datos reales de pacientes o clientes en un caso | Hoy todo es ficticio; un caso real exige AISIA del despacho y gate humano antes de cargarlo |
| Choques y pesos (enmienda) | Una parte siembra choques o pesos para que salga la opción que la favorece | Cada choque con su cita, autor y huella; los pesos son solo de quien decide y se muestran junto a la pérdida (RF-53); el piso de quien no está en la mesa es restricción dura y ningún peso lo compensa |
| Lo que gana un eslabón en otra parte (enmienda) | Quien decide lo subestima para bajar el piso del eslabón | Se exige fuente; sin ella, la referencia firmada del catálogo; sin ninguna, piso desconocido y nada se recomienda (RF-67) |
| Levantar una marca (enmienda) | Alguien cita en nombre del eslabón para quitarle la marca a una opción | La cita lleva la identidad que verifica la capa; mientras no la haya, gate humano |
| Búsqueda con presupuesto (enmienda) | Un caso con cientos de escenarios o choques agota el cómputo | Topes en el esquema (escenarios por caso y choques por escenario, fijados al medir RNF-9) y presupuesto en corridas; al cortarse, lo dice (RF-69) |

## Lo que firma el laboratorio, y cuándo

1. Esta spec (o sus cambios). **Firmada el 2026-11-19.**
2. El plan y las tareas, ya con la spec firmada. **Aprobados el 2026-11-19.**
3. El CDC del cerebro de lenguaje (clase de routing `agente-estratega` y su prompt), si se cablea. **Sin firmar ni
   cablear al 2026-12-25** (TAR-16).
4. Los rangos de las palancas por giro y su política, con fuente y fecha por rango, en `laboratorio/rangos.json`.
   **La 0.3.0 la firmó el laboratorio el 2026-11-25** (TAR-11).
5. La enmienda de escenarios de la spec. **Aprobada el 2026-11-24.**
6. El plan y las tareas de la enmienda. **Aprobados el 2026-11-24 (TAR-22).**
7. Las referencias de mercado de lo que gana un eslabón en otra parte, por giro y tipo de eslabón, con fuente y fecha,
   en una versión nueva del catálogo (TAR-30). **La 0.2.0 la firmó el laboratorio el 2026-11-24** (#359), con las del
   giro dental; los aliados transversales y verticales siguen sin referencia.
