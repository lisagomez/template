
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
  - diff revisado ☐;
  - regresión ☐ (capa A: `npm run regresion`; capa B: decisión del laboratorio);
  - aprobación humana ☐.
- **Aprobado por**: pendiente
