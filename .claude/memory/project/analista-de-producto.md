# Analista de producto: en qué quedamos

**Al día al:** 2026-10-06

**Añadido:** 2026-10-06 · **Estado:** construido el 2026-10-02 en la rama `paintpoints`, mergeada en `main` por el
**PR #214** (2026-10-06). CDC **firmado** el 2026-10-05 («capa A basta», en la bitácora).

`/analista-producto` lee el repo entero y responde dónde duele y qué producto lo resolvería, con cada dolor
citado. Diseño: `docs/SDD-analista-producto.md`; plan: `.claude/PRPs/PRP-009-analista-producto.md`.

## Decisiones que no se deducen del código

- **Contrato A2A sin servir.** La Card y las transiciones existen y se tipan con el SDK, pero ninguna ruta
  de `src/app` las expone. Servirlo sería otra superficie de entrada: pide su C3.
- **Una corrida es una foto.** `prueba:analista` la verifica contra **su** commit, no contra el árbol de
  hoy: si se cambia lo que una corrida citó, la corrida vieja sigue verde y la siguiente lo ve.
- **El gate va aplicado, no propuesto** (desviación del goal, declarada en la bitácora): `verifica:gates`
  pone en rojo un `prueba-*` que ningún gate corre, y renombrarlo para esquivarlo sería hacerle trampa.
- **Dolor sin cita = hipótesis**, y la importancia para el cliente queda en `null` mientras no se mida:
  el analista no la inventa.

- **Su PRP es el 009, y fue el 008.** Nació como PRP-008 el 2026-10-02 en su rama; Soporte SAP tomó el mismo
  número el 2026-10-04 en otra y entró antes en `main`. Se renumeró por CDC (2026-10-06). Los registros cerrados (goal compilado, propuesta del CDC, corrida
  del 02/10 y bitácora) siguen diciendo PRP-008: ahí no se reescribe la historia.

## Lo que dijo la primera corrida (`docs/analisis/2026-10-02/`)

El ranking pone arriba un producto **interno** (P-02, observatorio de costo) porque lo único medido es lo
que le duele a la fábrica. El informe recomienda un piloto externo (P-03) con el buzón de CFDI (P-01), y
P-02 en paralelo como vista sobre datos que ya existen. **La decisión es del laboratorio y sigue abierta.**

## Analista de producto: goal construido y CDC firmado

> Venía de la memoria automática (al día al 2026-10-06). Su línea del índice decía: 02/10 construido en worktree paintpoints; firmado 05/10 (capa A basta, `82c00cb`); mergeado en #214 (06/10); PRP 008→009 + memoria del proyecto mergeados en #215 (06/10); hueco 6b arreglado en #216

Goal `analista-producto` construido el 2026-10-02 en `.claude/worktrees/paintpoints` (rama `paintpoints`,
último commit `a44786e`, sin push ni PR). `validate` 29/29 tras el último commit. Primera corrida en
`docs/analisis/2026-10-02/`: el ranking pone arriba el observatorio de costo (P-02) porque lo único medido es
interno; el laboratorio decide entre piloto externo (P-03 + buzón de CFDI P-01) y abaratar la fábrica.

**Why:** pedido del laboratorio («planea el rol de A2A…»), con análisis + SDD + PRP-008 + skill + contrato A2A.

**How to apply:** CDC firmado por el laboratorio el 2026-10-05 («capa A basta», commit `82c00cb`); PR #214 MERGEADO el 2026-10-06 (`621b6ba`)
(merge de main en `5df3658`, validate 30/30, MERGEABLE). PRP-008 choca con el de Soporte SAP: renumerar es CDC propio, declarado en el PR. El hueco de la comprobación 6b quedó arreglado en el PR #216, mergeado el 2026-10-06. Dos lecciones ya
escritas en el PRP-008: el gate va aplicado en la rama (un `prueba-*` sin gate pone rojo `verifica:gates`) y una
corrida se verifica contra SU commit, no contra el árbol de hoy. Relacionado: [firma-cdc-la-escribe-el-laboratorio](../feedback/firmar-un-cdc.md),
[validate-en-worktree](../feedback/validate-en-worktree.md).

**2026-10-06, después del merge:** el PRP del analista pasó de 008 a 009 (Soporte SAP tomó el 008 el 04/10 y entró antes),
CDC firmado por el laboratorio («Firmo y basta la capa A», `79924a1`), junto con la memoria del proyecto en el **PR #215**
(validate 30/30, MERGEADO el 06/10, `fd4a33d`). Los registros cerrados siguen diciendo PRP-008. Índice de la
memoria del proyecto: 798 de 800 tokens; la próxima entrada tendrá que podar.
