# Estratega 360 de marca blanca, agent first — Spec

> **Spec**: `.claude/specs/017-estratega-360/` (la produjo este goal).

> Compilado el 2026-11-19 con `/goal-compiler`. Forma: **grafo** (17 artefactos, 31 aristas, 13 lazos). El plan de
> orquestación de abajo está compilado con `grafo2plan.py`, no improvisado. Topología en
> `docs/goals/estratega-360-grafo.json` (mismo directorio).
>
> Decisión del laboratorio de ese día: **las fórmulas de ingreso contratado y de cash inflow/outflow se toman en marca
> blanca, para que el agente determine la estrategia por caso de uso.** No son el modelo de un cliente: son el método
> que el Estratega aplica a cualquier caso.

## MISIÓN

Cuando termines existe **el mejor estratega de sociedades de marca blanca para empresas pequeñas en México**: un agente
que entrevista a cada parte de un negocio (socios, aliados, la holding), entiende **cómo gana y cómo cobra ese
negocio en particular**, y propone términos que cada parte puede defender en la mesa, con su razón en una frase y su
cifra medida. Un despacho, un consultor o una incubadora lo usan con su marca; ninguna marca del template, de Ceiba
ni de la red dental aparece en el núcleo.

Lo que cambia frente al prototipo del 28/10 es que **la estrategia ya no está escrita para un caso**: el agente la
determina. Ante un caso nuevo decide, con el método y no con intuición:

1. **Qué modalidades de ingreso tiene** (tabulador o convenio, cápita, privado con descuento, suscripción, setup o
   implementación, rev share, fee, comisión, anticipos, financiamiento al cliente) y a qué tarifa contratada se
   valoriza cada una.
2. **Cómo caminan sus tres relojes**: producción (lo que se entregó), devengo (el derecho de cobro a tarifa contratada)
   y caja (el dinero en banco, por fecha valor), con el puente entre ellos y la curva de cobranza de cada pagador.
3. **Qué estructura le conviene**: holding, operadoras, vehículos por vertical o unidad, JV, y qué flujos son
   intercompañía (regalías, fees, cuotas iniciales, fondos) para eliminarlos al consolidar.
4. **Qué términos equilibran a las partes**: participación por valor aportado ajustado al riesgo, retribución mensual,
   anual y de largo plazo, índice de equilibrio en la banda 0.85 a 1.15, y las palancas que lo mueven, cada una con su
   efecto sobre **todas** las partes.
5. **Su modelo NOVA** (Nicho, Oferta, Vehículo, Atención), su plan financiero mes a mes, su presupuesto, su política
   de dividendos y su lista de cumplimiento con fuente citada o «por sembrar».

Y el motor determinista pone **cada cifra**: el agente propone, el motor mide, la persona decide, nadie firma por
nadie. La prueba de que es marca blanca de verdad es que **tres casos distintos corren sobre el mismo núcleo** y el
tercero entra sin tocarlo.

### Los tres casos (todos ficticios, etiquetados como tales)

- **Grupo Ceiba 360** (el del paquete): verticales con MRR, setup, rev share de aliados y conversión a JV. Real hasta
  septiembre de 2026, plan hasta diciembre de 2031.
- **Una red dental sintética sin marca**, sacada de las fórmulas: HQ franquiciante, unidades, especialistas por
  honorario, aseguradoras con tabulador y cápita, pacientes privados, regalía del 6 % sobre cobros aplicados, fee
  tecnológico, cuota inicial, fondo de marketing restringido. Su golden es Zapopan, octubre de 2026.
- **Un tercer caso que nadie calibró**: lo eliges tú, con otra forma de ingreso y otra estructura (por ejemplo, un
  negocio con inventario donde pese el DIO, o servicios por proyecto con anticipos). Sirve para demostrar que la
  estrategia se determina y no se copia.

## EL MÉTODO (de las fórmulas, en marca blanca)

Fuentes: `/mnt/c/Users/gsore/Downloads/ingreso-contratado-formula.md` y
`/mnt/c/Users/gsore/Downloads/cash-inflow-outflow-formula.md`. Cópialas a `docs/goals/estratega-360-fuentes/` en el
primer commit. Lo esencial, generalizado:

- **Ingreso contratado (IC)** = lo que el negocio tiene derecho a cobrar por lo que produjo, a tarifa contratada.
  `IC = producción bruta − ajustes contractuales`. El ajuste es contra-ingreso (NIF D-1, IFRS 15), no gasto. En SaaS
  «contracted revenue» suele ser CARR; el método distingue IC (devengo) de backlog contratado (RPO/CARR) y el agente
  dice cuál usa cada caso.
- **Cash inflow y outflow** por **actividad** (operación, inversión, financiamiento), en magnitudes positivas,
  `flujo_neto = inflow − outflow`, con dos lecturas: por periodo de caja (`fecha_valor`, manda para liquidez) y por
  cohorte de servicio (`fecha_servicio` del origen, mide la calidad de cobranza).
- **Puentes**: `cobros operativos = IC − castigos − ΔCxC + ΔAnticipos`;
  `pagos operativos = costos devengados − ΔCxP + ΔInventario + ΔPrepagos + impuestos pagados`;
  `FCO = EBITDA devengado − ΔCT − impuestos pagados`; `FCL del inversionista = FCO − CapEx de mantenimiento − servicio de
  deuda`; `COC = Σ 12 meses FCL ÷ efectivo invertido`; `CCC = DSO + DIO − DPO`.
- **Intercompañía**: `CI_red = CI_unidades + CI_HQ − intercompañía` (igual para CO). Lo que es outflow de la unidad e
  inflow de la holding se elimina al consolidar; el fondo restringido solo cuenta su gasto externo y su saldo ≥ 0.
- **Los cinco ajustes del prototipo dental, como reglas del método**: EBITDA devengado separado del flujo operativo
  (el margen divide entre IC); COC sobre FCL, con la versión sobre EBITDA conservada como `coc_ebitda` (proxy); la base
  de una regalía son los cobros aplicados a servicios, sin IVA ni anticipos no aplicados; las cuotas iniciales entran
  completas a caja y se difieren en devengo; la dimensión `vista` (gerencial o NIF) mueve los pagos de arrendamiento a
  financiamiento (NIF D-5, B-2).
- **IVA por figura**: servicios exentos (p. ej. art. 15 fr. XIV LIVA) frente a traslado del 16 % como flujo de paso.
  El agente determina la figura de cada entidad y la marca como dictamen pendiente del contador.

## LO QUE YA EXISTE (hechos verificados el 2026-11-19)

- **El paquete**: `/mnt/c/Users/gsore/Downloads/estratega-360/estratega-360/`. Su `README.md` dice dónde va cada pieza
  en el template; léelo primero. `motor/motor.js` (467 líneas) simula el grupo mes a mes y ya separa en parte devengo de
  caja (`ingresos` = MRR + setup; CxC = ingresos × DSO/30; CxP por DPO; la caja sale del puente). No vi clasificación por
  actividad, anticipos, eliminación intercompañía, FCL ni lectura por cohorte: **mídelo tú** (arista a4) antes de
  creerme. `web/src/app.js` tiene 775 líneas: al portarlo se parte (regla de 500).
- **Su verificación fue fuera del template** (2026-10-28): `dbt build` 93/93, `mf validate-configs`, `validaEnchufe` y
  `compone` en verde, prototipo sin errores en Chromium. Es punto de partida ámbar, no morado.
- **La spec del paquete se llama «016», pero la 016 ya existe**: `.claude/specs/016-plano-landings-agent-first`. La
  del Estratega va al siguiente número libre (hoy 017). Su estado es BORRADOR y lo sigue siendo.
- **La ruta con Claude del prototipo solo corre en el visor de claude.ai.** En el template el cerebro se inyecta por
  `.claude/routing-modelos.json` y se contabiliza en `src/lib/ai/contabilidad.ts`.
- **El dbt del paquete usa DuckDB e instala con `pip` sin lock.** Las capas semánticas del template
  (`tools/clinica-dental/semantica`, `tools/estudio-dashboards/semantica`) van con `requirements.lock` con hashes.
- **Piezas que se importan, no se copian**: `tools/capa` (`validaEnchufe`, `compone`), `tools/estudio-dashboards`
  (formato `estudio.dashboard/1` de los tableros), `tools/grafo-conocimiento` + `tools/conocimiento` (reglas citadas),
  `productos/PLANTILLA.md` v4 con `npm run verifica:productos`, `inventario/activos.json` con
  `npm run inventario:vista`.
- **`tools/clinica-dental` no es la red dental de las fórmulas**: es un portal del paciente (registro, agenda,
  avisos). En el repo no hay rastro del prototipo dental de donde salió el IC de Zapopan; las fórmulas son la única
  fuente.
- **NOVA**: el paquete del laboratorio la define como Nicho, Oferta, Vehículo y **Atención**. El spec de growth-nova
  (sin commitear, en la carpeta principal) interpretó la A como **Adquisición**. Aquí manda la del paquete; la
  discrepancia se reporta al laboratorio, no se resuelve sola.

## DECISIONES YA TOMADAS (no se re-litigan)

- Marca blanca: el agente determina la estrategia por caso; las fórmulas son método, no un cliente (laboratorio,
  2026-11-19).
- Destinos del paquete: los de la tabla de su README, con la spec renumerada.
- La spec queda BORRADOR; el plan y las tareas definitivas se escriben después de que el laboratorio la firme. Lo que
  construyas aquí es el prototipo de laboratorio que la sustenta.

## GRAFO DEL SISTEMA

Topología completa en `docs/goals/estratega-360-grafo.json` (schema conectoma). Resumen:

- **Raíces**: el paquete (ámbar), las fórmulas (ámbar), las piezas del template (morado).
- **Primero el contrato**: el mapa de piezas y el **contrato del método** (tipos Zod + documento) se hacen antes que el
  núcleo. El núcleo implementa el contrato; los casos son configuración.
- **Fan-out**: los tres casos se calibran en paralelo sobre el mismo núcleo.
- **Fan-in**: el estratega y la semántica convergen sobre los tres casos; las pantallas, sobre semántica, estratega y
  cumplimiento.
- **Revisor dedicado**: un subagente que no escribió el núcleo re-deriva a mano los golden y coteja SQL contra motor.
  Es el lazo contra el auto-sello, y en finanzas es el que más importa.
- **Lazos** (L1 a L13): nada se reimplementa · identidades de cuentas · invariantes del motor · golden dental al peso
  · paridad de Ceiba con el 28/10 · marca blanca · el LLM no da cifras · dbt por caso · toda regla citada existe · sin
  auto-sello · vistas sin errores · la capa lo acepta · spec íntegra y sin firmar.

Al cerrar un lazo con evidencia, cambia su `estado` en el JSON (gris → ámbar al existir, → morado solo al estrenarse).
Si cierras algo y el mapa no cambió, no cerraste nada.

## PLAN DE ORQUESTACIÓN (compilado con `grafo2plan.py`, no improvisado)

> Derivado DETERMINISTA del grafo `estratega-360` por grafo2plan.py — no es juicio, es topología.
> Regla: dentro de una fase, grupos hacia artefactos DISTINTOS corren EN PARALELO;
> los gates de la fase se corren ANTES de avanzar a la siguiente.

### Fase 1 · ⚡ GRUPOS EN PARALELO

**→ produce `docs/goals/estratega-360-mapa.md: qué se porta, qué se importa, qué choca (spec 016 tomada, window.claude, DuckDB frente al lock del repo)`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **inventariar el paquete: qué hace cada pieza y dónde va en el template** (desde Paquete del laboratorio (Downloads/estratega-360): motor.js, supuestos, dbt (93 nodos), tableros, capa, spec borrador y web; verificado fuera del template el 2026-10-28)
- ◆ spawnear subagente (Sonnet) · **leer contratos de capa, estudio-dashboards, conocimiento y contabilidad; marcar lo que se importa** (desde Lo que ya existe en main: tools/capa, tools/estudio-dashboards, tools/grafo-conocimiento + tools/conocimiento, contabilidad y routing de modelos, productos/PLANTILLA.md, inventario)

**→ produce `Contrato del método financiero de marca blanca: modalidades de ingreso, tres relojes, CI/CO por actividad, puentes, intercompañía, vista gerencial/NIF, FCL y COC (tipos Zod + documento)`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **quitar la marca y generalizar: modalidades, relojes, puentes e intercompañía como contrato** (desde Las dos fórmulas de la red dental: ingreso contratado y cash inflow/outflow, tres relojes, puentes, intercompañía y el ejemplo de Zapopan oct-2026)
- ◆ spawnear subagente (Sonnet) · **medir qué hace hoy el motor con devengo y caja (CxC, CxP, EBITDA) y dónde mezcla relojes** (desde Paquete del laboratorio (Downloads/estratega-360): motor.js, supuestos, dbt (93 nodos), tableros, capa, spec borrador y web; verificado fuera del template el 2026-10-28)

**Gates al cerrar la fase:**
- ↻ nada se reimplementa [gris] — referencia: capa, estudio-dashboards, conocimiento y contabilidad se importan; cada pieza del paquete tiene fila con destino
- ↻ identidades de cuentas [gris] — referencia: cobros = IC − castigos − ΔCxC + ΔAnticipos; FCO = EBITDA devengado − ΔCT − impuestos pagados; CI_red = CI_unidades + CI_HQ − intercompañía; probadas con casos sembrados

### Fase 2 · ⚡ GRUPOS EN PARALELO

**→ produce `.claude/specs/017-estratega-360/spec.md: la spec del paquete con los RF nuevos en EARS (marca blanca, estrategia por caso, caja), en BORRADOR`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **renumerar y reubicar la spec del paquete** (desde docs/goals/estratega-360-mapa.md: qué se porta, qué se importa, qué choca (spec 016 tomada, window.claude, DuckDB frente al lock del repo))
- ◆ spawnear subagente (Sonnet) · **añadir los RF de caja, marca blanca y estrategia por caso en EARS, con su C4** (desde Contrato del método financiero de marca blanca: modalidades de ingreso, tres relojes, CI/CO por actividad, puentes, intercompañía, vista gerencial/NIF, FCL y COC (tipos Zod + documento))

**→ produce `tools/estratega-360/src: el motor generalizado; un caso es configuración, sin React, Next ni Supabase`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ subagente con scripts · **implementar el contrato del método con pruebas de identidad** (desde Contrato del método financiero de marca blanca: modalidades de ingreso, tres relojes, CI/CO por actividad, puentes, intercompañía, vista gerencial/NIF, FCL y COC (tipos Zod + documento))
- ◆ subagente con scripts · **portar el motor y sus invariantes (balance, meses reales fijos, banda de equilibrio)** (desde Paquete del laboratorio (Downloads/estratega-360): motor.js, supuestos, dbt (93 nodos), tableros, capa, spec borrador y web; verificado fuera del template el 2026-10-28)
- ◆ subagente con scripts · **respetar fronteras: núcleo puro, lo demás en entry points aparte** (desde docs/goals/estratega-360-mapa.md: qué se porta, qué se importa, qué choca (spec 016 tomada, window.claude, DuckDB frente al lock del repo))

**Gates al cerrar la fase:**
- ↻ invariantes del motor [gris] — referencia: activo = pasivo + capital cada mes de cada corrida; los meses reales no cambian con los términos; misma semilla, mismo resultado; corrida completa < 50 ms
- ↻ spec íntegra y sin firmar [gris] — referencia: npm run verifica:specs en verde; estado BORRADOR; C4 en la spec y C3 en el plan

### Fase 3 · ⚡ GRUPOS EN PARALELO

**→ produce `Caso Grupo Ceiba 360 (verticales con MRR, setup, rev share y JV) con su golden y cada delta contra el 28/10 explicado`**
- ◆ subagente con scripts · **configurar Ceiba y comparar contra los resultados del 28/10** (desde tools/estratega-360/src: el motor generalizado; un caso es configuración, sin React, Next ni Supabase)

**→ produce `Red dental sintética sin marca (HQ franquiciante, unidades, especialistas, aseguradoras; tabulador, cápita y privado) con el golden de Zapopan al peso`**
- ◆ subagente con scripts · **configurar la red dental y reproducir Zapopan oct-2026** (desde tools/estratega-360/src: el motor generalizado; un caso es configuración, sin React, Next ni Supabase)

**→ produce `Un tercer caso que el núcleo no conoce, con otra forma de ingreso y otra estructura, que entra solo con configuración`**
- ◆ subagente con scripts · **dar de alta un caso nuevo sin tocar el núcleo** (desde tools/estratega-360/src: el motor generalizado; un caso es configuración, sin React, Next ni Supabase)

**Gates al cerrar la fase:**
- ↻ golden al peso [gris] — referencia: IC 866,162 → CI operativo 832,268 → EBITDA devengado 149,232 → FCO 116,732 → FCL 81,732; la fórmula vieja da 125,732 y el delta se explica
- ↻ paridad con el 28/10 [gris] — referencia: 10/10 en banda, puente 9.8 M, equilibrio nov-2027, ARR 107 M; o cada delta explicado por partida y por reloj
- ↻ marca blanca [gris] — referencia: el commit del tercer caso no toca tools/estratega-360/src; ni Ceiba, ni la red dental, ni su marca aparecen en el núcleo

### Fase 4 · ⚡ GRUPOS EN PARALELO

**→ produce `El agente: lee el caso, determina modalidades, estructura, relojes y palancas del catálogo, propone con razón en una frase; el motor pone cada cifra`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **determinar y proponer la estrategia de Ceiba** (desde Caso Grupo Ceiba 360 (verticales con MRR, setup, rev share y JV) con su golden y cada delta contra el 28/10 explicado)
- ◆ spawnear subagente (Sonnet) · **determinar y proponer la estrategia de la red dental** (desde Red dental sintética sin marca (HQ franquiciante, unidades, especialistas, aseguradoras; tabulador, cápita y privado) con el golden de Zapopan al peso)
- ◆ spawnear subagente (Sonnet) · **determinar y proponer la estrategia del tercer caso** (desde Un tercer caso que el núcleo no conoce, con otra forma de ingreso y otra estructura, que entra solo con configuración)

**→ produce `tools/estratega-360/semantica: dbt + MetricFlow genérico por caso, con métricas de caja y pruebas de puente`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ▸ correr script (determinista) · **generar seeds deterministas con huella** (desde Caso Grupo Ceiba 360 (verticales con MRR, setup, rev share y JV) con su golden y cada delta contra el 28/10 explicado)
- ▸ correr script (determinista) · **generar seeds deterministas con huella** (desde Red dental sintética sin marca (HQ franquiciante, unidades, especialistas, aseguradoras; tabulador, cápita y privado) con el golden de Zapopan al peso)
- ▸ correr script (determinista) · **generar seeds deterministas con huella** (desde Un tercer caso que el núcleo no conoce, con otra forma de ingreso y otra estructura, que entra solo con configuración)

**Gates al cerrar la fase:**
- ↻ el LLM no da cifras [gris] — referencia: toda cifra sale del motor; sin LLM la estrategia sale igual (determinista); una métrica fuera de catálogo no se sustituye
- ↻ dbt en verde por caso [gris] — referencia: saldo = inicial + CI − CO (tolerancia 0); puente de cobro ≤ 0.5 % del IC; puente de pago ≤ 1 %; intercompañía suma cero consolidada; SQL = motor; mf validate-configs

### Fase 5 · ⚡ GRUPOS EN PARALELO

**→ produce `Cruce de cada término con reglas citadas de tools/conocimiento; lo que no tiene regla queda «por sembrar» y como dictamen pendiente`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **cruzar cada término propuesto con reglas citadas** (desde El agente: lee el caso, determina modalidades, estructura, relojes y palancas del catálogo, propone con razón en una frase; el motor pone cada cifra)
- ▸ correr script (determinista) · **consultar el motor de reglas por dominio y versión fijada** (desde Lo que ya existe en main: tools/capa, tools/estudio-dashboards, tools/grafo-conocimiento + tools/conocimiento, contabilidad y routing de modelos, productos/PLANTILLA.md, inventario)

**→ produce `Informe de un revisor que no escribió el núcleo: re-deriva a mano los puentes de los golden y lista discrepancias`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **revisor aparte re-deriva el golden de Ceiba** (desde Caso Grupo Ceiba 360 (verticales con MRR, setup, rev share y JV) con su golden y cada delta contra el 28/10 explicado)
- ◆ spawnear subagente (Sonnet) · **revisor aparte re-deriva Zapopan partida por partida** (desde Red dental sintética sin marca (HQ franquiciante, unidades, especialistas, aseguradoras; tabulador, cápita y privado) con el golden de Zapopan al peso)
- ◆ spawnear subagente (Sonnet) · **revisor aparte coteja SQL contra motor** (desde tools/estratega-360/semantica: dbt + MetricFlow genérico por caso, con métricas de caja y pruebas de puente)

**Gates al cerrar la fase:**
- ↻ toda regla citada existe [gris] — referencia: cada cita resuelve en tools/conocimiento con su versión; lo que no, «por sembrar»; nada se siembra
- ↻ sin auto-sello [gris] — referencia: el revisor no escribió el núcleo; cero discrepancias abiertas

### Fase 6

**→ produce `src/features/estratega-360 + su ruta: entrevista, términos, estructura, NOVA, plan financiero en tres relojes, cumplimiento y tablero con agente`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **tableros y vistas sobre métricas del catálogo** (desde tools/estratega-360/semantica: dbt + MetricFlow genérico por caso, con métricas de caja y pruebas de puente)
- ◆ spawnear subagente (Sonnet) · **propuesta por caso con razón y efecto sobre todas las partes** (desde El agente: lee el caso, determina modalidades, estructura, relojes y palancas del catálogo, propone con razón en una frase; el motor pone cada cifra)
- ◆ spawnear subagente (Sonnet) · **lista de cumplimiento con fuente o «por sembrar»** (desde Cruce de cada término con reglas citadas de tools/conocimiento; lo que no tiene regla queda «por sembrar» y como dictamen pendiente)

**Gates al cerrar la fase:**
- ↻ vistas sin errores [gris] — referencia: Playwright: cada vista sin errores de consola a 1360 px claro y 390 px oscuro

### Fase 7

**→ produce `enchufe.json, composición, productos/estratega-360.json e inventario/activos.json`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **declarar enchufe, composición y manifiesto** (desde src/features/estratega-360 + su ruta: entrevista, términos, estructura, NOVA, plan financiero en tres relojes, cumplimiento y tablero con agente)
- ◆ spawnear subagente (Sonnet) · **el manifiesto apunta a la spec y a las decisiones** (desde .claude/specs/017-estratega-360/spec.md: la spec del paquete con los RF nuevos en EARS (marca blanca, estrategia por caso, caja), en BORRADOR)

**Gates al cerrar la fase:**
- ↻ la capa lo acepta [gris] — referencia: validaEnchufe y compone en verde; npm run verifica:productos e inventario:vista en verde

### Fase 8

**→ produce `docs/goals/estratega-360-reporte.md + capturas + decisiones + lo que podría estar mal + propuestas de CDC fuera del registro`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **capturas con Playwright** (desde src/features/estratega-360 + su ruta: entrevista, términos, estructura, NOVA, plan financiero en tres relojes, cumplimiento y tablero con agente)
- ◆ spawnear subagente (Sonnet) · **discrepancias y su cierre** (desde Informe de un revisor que no escribió el núcleo: re-deriva a mano los puentes de los golden y lista discrepancias)
- ◆ spawnear subagente (Sonnet) · **salida de los verificadores** (desde enchufe.json, composición, productos/estratega-360.json e inventario/activos.json)

## LIBERTAD TÉCNICA

Tú eliges arquitectura, librerías, almacén de la semántica, forma del catálogo de estrategias y cómo se ve cada
pantalla. Lo del paquete y las fórmulas es punto de partida descartable salvo RESTRICCIONES. Si el motor merece
reescribirse en TypeScript, o el catálogo de estrategias merece ser un motor de reglas en vez de código, decídelo con
evidencia y escríbelo en el reporte de decisiones. Optimiza por el mejor resultado, no por el camino más corto.

## INVESTIGA ANTES DE CONSTRUIR

- 2-3 referencias de clase mundial de: modelado de cap tables y términos entre fundadores (p. ej. «slicing pie»,
  vesting, term sheets de SAPI), modelos financieros de tres estados con puente devengo-caja, y revenue cycle
  management con curvas de cobranza por pagador.
- El código real de `tools/capa`, `tools/estudio-dashboards` y `tools/grafo-conocimiento` antes de decidir cómo se
  enchufa el Estratega.
- Reafirma el objetivo en una línea antes de cada edición grande.

## DEFINICIÓN DE HECHO (evidencia visible en la conversación)

El evaluador solo ve esta conversación; no corre comandos ni abre archivos. Pega cada evidencia.

1. **Golden dental al peso**: la salida de la prueba que reproduce Zapopan oct-2026: IC 866,162 → castigos 10,394 →
   ΔCxC 41,500 → ΔAnticipos 18,000 → CI operativo 832,268 (96.1 %) → base de regalías 814,268 → EBITDA devengado
   149,232 (17.2 %) → FCO 116,732 (igual por método directo: 832,268 − 715,536) → FCL 81,732. Y la misma prueba con la
   fórmula vieja (cobrado − costo − opex) dando 125,732, con el delta explicado.
2. **Ceiba contra el 28/10**: tabla de antes y después (partes en banda, financiamiento puente máximo, mes de equilibrio,
   ARR a dic-2031, por términos iniciales y propuesta), y cada delta explicado por partida y por reloj. Si nada cambió,
   di por qué el método no lo movió.
3. **Marca blanca**: `git diff --stat` del commit que da de alta el tercer caso, sin archivos bajo
   `tools/estratega-360/src`; y un grep que muestre que ni Ceiba ni la red dental ni su marca aparecen en el núcleo.
4. **Estrategia por caso**: para cada uno de los tres casos, la propuesta del agente (modalidades, relojes,
   estructura, palancas, NOVA) con su razón en una frase y la cifra del motor, y la evidencia de que salen
   **distintas** porque los casos lo son. Más la misma corrida sin LLM dando la misma estrategia.
5. **Semántica**: `dbt build` y `mf validate-configs` en verde por caso, con las pruebas de saldo (tolerancia 0),
   puente de cobro (≤ 0.5 % del IC), puente de pago (≤ 1 %), intercompañía consolidada en cero, fondo ≥ 0, paridad SQL =
   motor, balance cuadrado y meses reales iguales entre corridas.
6. **Revisor contable**: su informe pegado, con cada discrepancia encontrada y cómo se cerró; cero abiertas.
7. **Capturas con Playwright** (1360 px claro y 390 px oscuro, sin errores de consola): entrevista de una parte con la
   cobertura de su plan de vida; plan financiero con los tres relojes y el puente; las propuestas de dos casos lado a
   lado; la estructura con los flujos intercompañía y su eliminación en el consolidado; una instrucción al tablero
   mostrando lo que entendió antes de aplicar; y una métrica fuera de catálogo rechazada.
8. **Capa y gobernanza**: `validaEnchufe` y `compone` en verde, `npm run verifica:productos`,
   `npm run verifica:specs` e `npm run inventario:vista` en verde.
9. **Cierre**: después del commit, `npm ci --no-audit --no-fund` y `taskset -c 0-3 npm run validate` en verde, con la
   salida pegada.
10. **Reporte** en `docs/goals/estratega-360-reporte.md`: decisiones de stack y por qué, la lista de las formas en que
    esto podría estar mal o incompleto (cada una resuelta o declarada), y las propuestas de CDC fuera del registro.

## COMANDO DE VALIDACIÓN

- **Antes del primer latido**: el worktree nace sin `node_modules`; corre `npm ci --no-audit --no-fund` una vez.
- **Latido**, tras cada cambio grande: `npm run typecheck && npm run lint && npm run prueba:tools`, más la suite
  propia de `tools/estratega-360` y el `dbt build` de su semántica. Declara el comando exacto en el primer checkpoint y
  pega su salida cada vez.
- **Cierre**: `npm ci --no-audit --no-fund` y luego `taskset -c 0-3 npm run validate` en el worktree, después del
  commit. Con 16 núcleos el validate se queda sin memoria; `0-3` es lo que terminó en verde. Un `node_modules` enlazado
  rompe el build de Turbopack: hace falta el `npm ci` real.

## RESTRICCIONES REALES

- **Dónde**: worktree `/home/gsore/code/template/.claude/worktrees/estratega_360`, rama `estratega_360` desde `main`
  (26afde8). Otras sesiones escriben en la carpeta principal: ahí no se hace switch, stash ni edición. Sin push ni PR:
  los abre el laboratorio.
- **Stack del repo** (Golden Path de `AGENTS.md`). El núcleo no importa React, Next ni Supabase. Zod en toda entrada,
  sin `any`, archivos ≤ 500 líneas y funciones ≤ 50. Dependencias pineadas con lock; nada en `latest`.
- **Datos**: todo es ficticio y se etiqueta así en cada vista. Ningún dato de una persona o negocio real. Las cifras
  de referencia (salario mínimo, UMA, tasa de Banxico, inflación, tope de la SAS) llevan fuente y fecha y son editables.
- **C4**: el plan de vida de una parte solo lo ve ella y quien autorice; las demás ven la cobertura agregada, nunca
  montos (RF-3, RF-4). Toda palanca muestra su efecto sobre todas las partes. Un daño a terceros no se autoriza con
  firma: se rediseña.
- **El LLM no da cifras ni veredictos**: toda cifra sale del motor; el cerebro se inyecta y, sin él, el sistema
  funciona determinista.
- **C1**: un prompt nuevo, una clase de routing, un skill o un modelo son CDC. Se dejan como **propuesta fuera del
  registro** junto al reporte; nunca se escribe «pendiente» en `BITACORA-CDC.md`. Modelos pineados.
- **Conocimiento**: no se siembra nada en `tools/conocimiento`; lo que no tenga regla queda «por sembrar» y como
  dictamen pendiente de abogado o contador.
- **Irreversibles**: nada se firma, envía ni publica (RF-23, RF-24). El term sheet es borrador. Sin recomendaciones de
  compra o venta de valores (LMV art. 225).
- **C7**: sin `service_role` en superficies de negocio. **Sin canales de chat externos.**
- **Secretos**: nunca se imprime un valor; presencia enmascarada.
- **Gasto de modelo**: ≤ US$10 en todo el goal, registrado en la contabilidad (una llamada sin datos de uso es `null`,
  no cero). Aviso al 80 %, alto al 100 %.
- **Inventario**: todo archivo nuevo con su asiento en `inventario/activos.json` y `npm run inventario:vista`.

## RED DE SEGURIDAD

Detente y reporta el bloqueo si: el latido sale en rojo 3 veces seguidas por la misma causa; pasan 40 turnos sin que
un lazo nuevo pase a verde; el golden dental no cuadra después de que el revisor re-derive las partidas (puede ser la
fuente, no el código: repórtalo con la partida); o llega una decisión que solo toma el laboratorio (firmar, exponer,
meter datos de un tercero real, sembrar una regla, gastar por encima del tope).

## AL TERMINAR: post-mortem al grafo

1. Retrospectivo del ejecutor: fricciones, huecos, fallas, qué funcionó.
2. Cada hallazgo mapeado a un nodo, arista o lazo del grafo.
3. Los hallazgos se vuelven gates, reglas o estados; se actualiza el JSON y, si aplica, la spec 017 y el skill del
   dominio.
4. Lo que funcionó se declara intocable.
