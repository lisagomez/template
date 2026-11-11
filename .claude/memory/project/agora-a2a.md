# Ágora A2A: mergeado en #287

**Al día al:** 2026-11-04

> 28/10: goal de Ágora CONSTRUIDO (fases 1–8) en el worktree agora, rama agora/a2a, sin push ni PR; validate 34/34; nada firmado; testigo del freno en la base; borradores de C3/C4/CDC/riesgos esperan al laboratorio
>
> Su línea del índice decía: 29/10: mitigaciones que faltaban construidas (`7a89016`), CDC + C3 + AISIA + 7 riesgos FIRMADOS (`64b38e3`), MERGEADO (`65072f1`, CI verde); worktree, rama local y contenedor borrados; el lab se levanta desde main; 03/11: trampas de fechas en sus pruebas (#293); 04/11: reloj fijo en el arnés de pruebas (#297)

Ágora: espacio de trabajo de equipo, agentes internos y de socios (buzón + tablero) con control financiero y contable
(centros de costo = jerarquía; presupuesto, comprometido, ejercido; Finanzas aprueba sobre umbral; Contabilidad acepta
la póliza PROPUESTA, Ágora nunca asienta), montado en `tools/capa` como producto compuesto. Compilado el 27/10,
ampliado con Arbrain el 28/10 y **construido el 28/10** con `/goal`.

Dónde quedó (28/10):
- (28/10) Worktree `.claude/worktrees/agora`, rama `agora/a2a`; hoy borrados, ver abajo.
- Núcleo `tools/agora` con 14 migraciones. 127 pruebas y 83 sabotajes, en PGlite (dentro de `validate`) y en
  PostgreSQL 17.11 (`npm run agora:pg`, Docker `agora-pg-lab`, fuera del padrón).
- Lo único que tocó `tools/capa` es el commit `2561724`; con él, el intercambio del plan deja la capa sin diff.
- Evidencia en `docs/goals/agora-a2a-evidencia/` y capturas en `docs/goals/agora-a2a-capturas/`.
- Reporte en `docs/goals/agora-a2a-decisiones.md` y riesgos en `docs/goals/agora-a2a-lo-que-podria-estar-mal.md`.

Lo que espera la firma del laboratorio (borradores en `docs/goals/agora-a2a-propuestas/`):
- El CDC: `agora:pg` propuesto inactivo, el cambio a la capa y el verificador de enchufes más estricto. Al coordinador
  no se le asigna clase de routing.
- El C3, el C4/AISIA (el Despacho Fiscal Sierra no recibe nada por defecto) y las entradas de riesgo.

Hallazgos que conviene recordar (detalle en el reporte):
- Dentro de una `security definer`, `confiable()` vale siempre «la base»: se decide con `rol_que_llama()`.
- Un `if` con null no rechaza.
- El testigo del freno vive en la base: la cita es de esta persona, sirve una vez y vence a los 15 min.
- El nombre de un socio en los ejemplos de una intención que escribe decide la acción. Regla y corpus 2: 74,2 % a ciegas.
- `scripts/capa/recorrido.ts` escribe por defecto en la evidencia de capa-arbrain: correrlo con `--capturas`.
- El verificador independiente hizo 4 pasadas (claims de persona, segregación lavada, firmas, claves y estado del grafo
  ocupados por otro autor, y un script que borró `agora-pg-lab` al importarse); la 4.ª no rompió nada. Siguen abiertos,
  declarados: el agente que no cita o cita otro mensaje del hilo (C5) y `SET ROLE` con SQL libre (B).

**29/10, preparando las firmas** (commit `7a89016`):
- Al confirmar una por una las mitigaciones del registro de riesgo, dos NO existían: la siembra decía «corre con
  `service_role`» (corre con la conexión dueña) y no tenía guarda; y la segregación quitada no dejaba ni aviso a Finanzas
  ni marca en la póliza. El laboratorio pidió construirlas antes de firmar: `agora.org.ficticia` +
  `agora_priv.guarda_siembra()` + `AGORA_LABORATORIO=1` en `siembra()` (S18, S19); aviso `segregacion_off` (K10, K11);
  `poliza_decision.sin_segregacion` (K7-K9); prueba de la suma de topes (F12). 133 pruebas y 91 sabotajes, PGlite y PG 17.11.
- Decisiones del laboratorio: Despacho Fiscal Sierra = (a) nada; socio por la Puerta = como máximo lo suyo (la Puerta hoy
  no devuelve ningún monto: SendMessage/GetTask/ListTasks); CDC «capa A basta».
- `agora:pg` aplicado inactivo en `.claude/gates.json` (37 activos, 12 inactivos) y `.github/workflows/gates.yml` regenerado.
- Borradores renombrados a `C3.md` y `C4-AISIA.md` (firma en la cabecera, sin pie). Lección: antes de confirmar «es lo
  construido» en una pregunta al laboratorio, mirarlo en el código (dije que la Puerta enseñaba montos y no).
- `scripts/agora/dev.mjs` decía «sin entorno» aunque lo hubiera (else mal anidado; arreglado) y el servidor cae en el primer
  puerto libre (3001 ese día), no siempre en 3021.

**29/10, FIRMADO y en PR #287** (`64b38e3`, validate 34/34 con 12 inactivos tras el commit de las firmas):
- El laboratorio firmó con `sed` de una línea sobre `~/propuesta-cdc.md`, `~/propuesta-riesgos.md` y los enlaces `~/c3`,
  `~/c4` (`sed -i --follow-symlinks`, o el enlace se rompe y el archivo no cambia); luego los dos `cat >>`. Ensayado antes
  en el scratchpad con `revisaFirmas` en memoria. Las propuestas se borraron; los temporales de `~` también.
- Push y PR los corrió el laboratorio con `! bash ~/pr-agora.sh` ANTES de que terminara el validate (salió verde después).
- **MERGEADO en #287 el 29/10 (`65072f1`)**, CI de GitHub en verde (12 min). Worktree `agora`, rama local y contenedor
  `agora-pg-lab` BORRADOS; la rama remota `agora/a2a` sigue. `main` local avanzado (los dos sueltos de `docs/goals/` eran
  el spec idéntico y el grafo viejo). El laboratorio se levanta ahora desde `main` con `npm run agora:laboratorio`.

**Why:** si el laboratorio vuelve a Ágora, se parte de esta rama y de estos borradores, no se reconstruye.

**How to apply:** el laboratorio lleva el lab con `npm run agora:laboratorio` y `npm run agora:dev`, en el puerto 3021.
Antes de cualquier merge, sus firmas. Relacionado: [capa-arbrain-goal](../project/capa-arbrain.md), [firma-cdc-la-escribe-el-laboratorio](../feedback/firmar-un-cdc.md), [push-y-pr-van-con-bang](../feedback/push-y-pr-van-con-bang.md).

**03/11 — trampas de fechas:** la siembra del laboratorio tiene el gasto fijo en octubre (`HOY_DEL_PROTOTIPO`) y los tipos
de cambio terminan el 28/10; desde el 1/11 y el 3/11 tres pruebas cayeron y `main` quedó en rojo. Arregladas solo en
pruebas en #293 (`gastaHoy`, `tipoDeCambioDeHoy`). Pueden quedar más; el arreglo de fondo (reloj fijo o siembra relativa)
y el gasto del mes en 0 que muestra el laboratorio desde noviembre los decide el laboratorio. Ver [turno25-marca-banco-goal](../project/turno25-marca-y-banco.md).

**04/11 — arreglo de fondo (#297, `dc1c3f0`):** PGlite toma la hora del `Date.now()` de Node, así que `pruebas/_reloj.ts`
lo desplaza al 2026-10-29 y avanza desde ahí; los parches del #293 se quitaron (135/135, 91 sabotajes cazados). No aplica
contra PostgreSQL real (`agora:pg`) ni al laboratorio de la app (sigue con el gasto del mes en 0).
