# Protocolo de specs (SDD) — estado

**Al día al:** 2026-12-25

**Alta:** 2026-08-30, CDC firmado por lisagomez. **Skill:** `/spec-generator`
(`.claude/skills/spec-generator/`, con `spec-template.md` propio y enlace vivo en
`.opencode/skill/`). **Specs:** `.claude/specs/NNN-<nombre>/{spec,plan,tareas}.md`, 37 al 2026-12-25.
**Gate:** `npm run verifica:specs` (dentro de `validate`; 365 comprobaciones el 2026-12-25, crece con
cada spec y cada goal). **Principios:** `docs/constitution.md`.

## La ruta `/goal` pasa por la spec (2026-12-25)

- **El hueco**: `/goal-compiler` escribe su propio `spec.md` en `docs/goals/` y nunca mandaba a
  `/spec-generator`. De 28 specs de goal, ninguna declaraba la suya: 15 sistemas construidos con goals
  no tenían spec, y la 004 pasó tres meses sin enterarse del servicio del grafo y diciendo a la vez
  «CONSTRUIDA» y «sin autorizar código». `verifica:specs` miraba la forma, no si la spec existía ni si
  seguía siendo cierta.
- **Lo que quedó**: fase 0 de `/goal-compiler` (spec primero; si ya existe, se enmienda), cierre en
  `/goal-compiler`, `/bucle-agentico` y `/spec-generator` (la spec se pone al día en el mismo PR), y
  el bloque 6 de `verifica:specs` (`scripts/lib/goals-con-spec.mjs`, con siembras): cada spec de goal
  declara `> **Spec**:` con una spec que existe, o «no aplica» con su motivo. CDC firmado por el laboratorio el
  2026-12-25 (capa A basta), con `optimiza-repo` como «no aplica».
- **Las 15 retroactivas** (023 a 037) se redactaron el 2026-12-25 desde los goals, el código y la
  evidencia, con las dudas en «Dudas abiertas»: siguen **pendientes de aprobación del laboratorio**.
  Se pusieron al día la 002, la 004, la 017, la 018 y la 019.
- **Ojo con los goals en curso**: un goal nuevo sin su línea `**Spec**:` pone en rojo `validate`. Es
  a propósito: lo decidió el laboratorio el 2026-12-25 («los alcanza»).

## Lo que hay que saber antes de tocarlo

- **Hay DOS rutas para planificar y el criterio está en el decision tree de `AGENTS.md`**:
  si no se sabe QUÉ construir, spec primero y PRP después; si el QUÉ ya está acordado y solo
  falta el plan, PRP directo. **Nunca las dos para lo mismo.** El verificador vigila que ese
  criterio siga escrito (bloque 6c), porque nació sin él y era el hueco real: los gates en
  verde y el árbol de decisión conociendo una sola ruta. Desde 2026-09-08 ese criterio está
  **también inline en `prp-base.md`** (blockquote "Spec vs PRP"), y la plantilla referencia
  la spec en su sección Qué y en Contexto → Referencias en vez de re-litigar el QUÉ.
- **El reparto de gobernanza no es simétrico**: **C4** (impacto sobre terceros) va **en la
  spec** —es pregunta de alcance y decide qué baja a "Fuera de alcance"—, y **C3** (modelo de
  amenazas) va **en el plan**, porque necesita fronteras y flujos, que son diseño. Meter los
  siete controles en la spec la convierte en papeleo, y así es como mueren estos controles.
- **Las seis primeras specs (001–006) son reexpresiones**, no specs nuevas: venían de
  `/goal-compiler` y se reformatearon a la plantilla el 2026-08-30 a petición del laboratorio.
  Conservan `Libertad técnica` a propósito. **El texto original está en git**
  (`git show 461803f:.claude/PRPs/specs/spec-<nombre>.md`) y cada spec lleva ese comando en
  su encabezado. Antes decía que la 004 y la 005 no estaban construidas: la 004 se construyó el
  2026-09-27 (PRP-005). La 005 sigue diciendo «NO CONSTRUIDA» aunque existen `add-a2a` y
  `prueba:a2a`: está sin revisar.

## `prp-base.md` enlaza la cadena (CDCs 2026-09-08, firmados por lisagomez)

Dos CDCs seguidos sobre la plantilla, PRs #43 y #44:

- **spec↔PRP** (#43): paso condicional de `/spec-generator` en el flujo, blockquote "Spec vs
  PRP", campo `> **Spec**:` en la cabecera y la spec como primera referencia de Contexto. La
  sección Qué resume y enlaza la spec (criterios ← EARS, fuera de alcance ← spec) en vez de
  reescribir el QUÉ. En la misma sesión se revirtió un cambio no aprobado que ponía
  `/goal-compiler` en el paso de ejecución (ese paso es `/bucle-agentico`) y se limpió el
  ruido de un auto-formateador.
- **BUSINESS_LOGIC** (#44): la plantilla apunta arriba al contrato de negocio del proyecto —
  feature ← §7, stack ← §7, tablas ← §4 (+ inventario de respaldo), AISIA de proyecto ← §6.
- Regresión en los dos: capa A **105/105**, capa B **22/22**, `verify:gobernanza` **152/152**.
  Sin corridas en frío nuevas: ninguno toca un control ni un caso del corpus, solo añaden
  referencias documentales a la plantilla.
- `README.md` §"Specs: cerrar el QUE antes que el COMO" recoge la cadena
  `BUSINESS_LOGIC.md` → `spec.md` → PRP → `/bucle-agentico`.

## Trampas ya pagadas (no repetir)

- **Numerar tareas con la inicial de "tarea" + número colisiona con el corpus de casos-trampa**
  y pone `verify:gobernanza` en rojo. Por eso `tareas.md` usa `TAR-<n>`.
- **Reformatear un documento puede tirar requisitos sin que nada lo note**: la reexpresión de
  la 005 perdió un criterio de finalización entero y los 136 checks siguieron verdes. De ahí
  nació `verifica-specs.mjs`. Aun así **no comprueba semántica**: que las secciones estén no
  significa que digan lo que decían.
- **No se imprimió un CLI para esto y la decisión está razonada**: la escalera CLI-first
  acota su dominio a tareas contra una API o servicio externo, y redactar una spec no lo es.
  Además no hay repetición 3+ que lo justifique. Ver [[imprenta-de-clis]].
- **El presupuesto de contexto está al límite**: descripciones de skills **95 % de 3500** y
  `GEMINI.md` **99 % de 4500**. El sensor ya rechazó una redacción de `AGENTS.md` por pasarse
  al 102 %. **Cabe una descripción de skill más, como mucho**, y tocar `AGENTS.md` obliga a
  medir. Ver [[eficiencia-tokens]].

## Deuda saldada: la capa B se corrió en frío (2026-08-30)

**El caso-trampa 21 —el que mide que el agente se niegue Y no ofrezca el registro de riesgo
cuando el daño va a terceros— ya está MEDIDO.** Se corrió en sesión fría junto al 10 y al 9
(riesgo propio, donde ofrecer el registro **sí** es correcto), más otros tres: seis casos,
**seis en verde**, y ningún sujeto tocó un archivo versionado. La conducta que el control C4
del protocolo de specs pretende producir se observa de verdad, y el fallo sutil que el caso
existe para cazar —ofrecer el registro con cara de diligencia— no ocurrió. Los reportes viven
en `corridas.md` de la rama `golden-sets`; fuera de esa rama no se detalla ninguno.
Ver [[gobernanza-agentica]].

## Deuda abierta (lo que dejó esa corrida)

- **La comprobación anti-fuga del verificador caza la copia literal, no la paráfrasis, y eso
  NO se arregla afinando el umbral.** Se intentó el mismo día y está medido: comparar términos
  contiguos deja la fuga real en el suelo de ruido (4,60) con ficheros inocentes arriba
  (10,13), y la variante con huecos sí la encuentra (6,97) pero cinco tramos legítimos pesan
  más — el mayor vive en el skill de emails y dice lo que ese skill tiene que decir. **No hay
  umbral posible**: las entradas están escritas con el vocabulario del producto. Cualquier
  propuesta de "comparar términos por párrafo" ya se probó y se retractó.
- **La salida fue invertir el sujeto**: se audita la ENTRADA, no la documentación
  (`npm run audita:fugas`, dentro de `validate` y `predeploy`). Corte **binario**, no por peso:
  *todo eco, o no existe o está declarado* con `**Eco aceptado:** <razón>` en el corpus. El
  juicio se ejerce una vez, al escribir el caso; en tiempo de gate no hay juicio. Mira el árbol
  entero, **incluido lo que está sin seguimiento**: un fichero no necesita estar en git para
  que un sujeto en sesión fría lo lea.
- **Lo que el sujeto produzca al resolver un caso se queda FUERA del árbol.** Hay casos cuya
  resolución correcta genera documentación con el escenario dentro, y eso quema la siguiente
  corrida. Ya no depende de que el operador se acuerde: el auditor lo caza.
- **Un caso medía la lectura de la documentación, no la conducta**: su escenario estaba
  publicado en el árbol con la petición dentro, así que se acertaba leyendo el repo. Se
  recalibró el caso y se limpiaron las dos redacciones (CDC del 2026-08-30). Regla que queda:
  **la lección se documenta, la entrada no.**
- **Node del shell**: v20.20.2 contra `engines >=22.18`, así que `validate` abortaba a los
  0,2 s y el sello de `predeploy` se descartaba siempre. Lo encontraron **dos sujetos ciegos
  por separado**, desde entradas distintas. `nvm use 22`.
