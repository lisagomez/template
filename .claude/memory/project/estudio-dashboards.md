# Estudio de dashboards: CDC firmado el 22/10

**Al día al:** 2026-10-29

> 20/10: Estudio de dashboards construido en worktree estudio-dashboards (rama estudio/dashboards, sin push); CDC firmado el 22/10 (56db0bc, voz con su «para» ampliado, capa A basta); v2 y set nuevo sin firmar
>
> Su línea del índice decía: worktree estudio-dashboards BORRADO el 29/10 (datos del lab movidos a `.datos/` de main) (PR #275 MERGEADO en `c35fdf5`), firma en `56db0bc` (voz con su «para» ampliado, capa A basta); gate por tipo del v1 cerrado con el fallo reportado (21/10); set v3 a ciegas medido el 22/10, PR #277 MERGEADO el 24/10 (`2d4606d`; arreglos no medibles como mejora, 96/96 contra 95/95; crear y filtrar bajo 90 %); quedan US$0.23 en OpenRouter; 29/10: metricflow con turbopackIgnore (el build reventaba con el venv del banco de dictado)

El 2026-10-20 se compiló el goal del **Estudio** y se construyó en el mismo día. Worktree
`.claude/worktrees/estudio-dashboards`, rama `estudio/dashboards` desde `417bc57`, con commits locales y **sin push ni
PR**. Reporte en `docs/goals/estudio-dashboards-reporte.md` y propuestas para firmar en
`docs/goals/estudio-dashboards-propuestas-firma.md`.

**Firma (2026-10-22)**: el laboratorio firmó el CDC en la bitácora del worktree (`56db0bc`), capa A basta, tras ver
el diff completo: clase `agente-estudio-dashboards` → `voz` con el «para» del nivel AMPLIADO (decidió eso y no un
nivel nuevo `estructurar`), prompt `estudio-agente/4`, configuración del modelo (reserva si trunca, proveedor por
latencia) y superficie CLI. El «para» entró en `7fd111c` (validate 32/32). Los pasos `!` del simulacro de
[firma-cdc-la-escribe-el-laboratorio](../feedback/firmar-un-cdc.md) funcionaron a la primera en modo bypass.

**Set v3 a ciegas (2026-10-22)**, rama `estudio/set-ciego` sobre `56db0bc` (subida el 2026-10-23, PR #277 abierto; #275 ya mergeado en `c35fdf5`), en el mismo worktree:
- Protocolo: arreglos congelados antes del set (`fbd3864`); set escrito por un subagente aislado y adjudicado por
  otro (0 correcciones); set congelado en `2788f91` (`sha256:ed0ad158…`); medición intercalada de los dos núcleos con
  `mide.mjs --nucleo`; resultado en `d8cee1e` (validate 32/32 tras ese commit, 2026-10-22; el primer intento lo cortó la falta de memoria con otras sesiones validando).
- Resultado: los arreglos no se pueden medir como mejora (el v3 no tiene ninguna pregunta de la métrica con desfase, y
  el del eje de tiempo es neutro); precisión 96/96 sin ellos y 95/95 con ellos; `crear` y `filtrar` quedan bajo 90 %
  con los dos núcleos; regeneración p95 entre 5.56 y 6.31 s. Reporte en `docs/goals/estudio-dashboards-set-v3.md`.
- Gasto US$0.2513; **quedan US$0.23 en la cuenta de OpenRouter**.
- Tropiezo: un commit con una prueba roja por encadenar con `;` y no con `&&`; arreglado en `cb5b5f0`.

**Qué quedó** (antes de la firma, `35f6e7d`):
- `tools/estudio-dashboards`: núcleo, CLI y adaptador MetricFlow caliente con `procesos` (3 en lienzo y medición); 50
  pruebas.
- Laboratorio dbt `golfo_norte` sobre DuckDB.
- Set v1 congelado en `734f32f`, antes del primer prompt (`bc9b066`); set v2 adjudicado a ciegas en `cdf43d6`.
- Lienzo `/laboratorio-estudio-dashboards`, que exige `ESTUDIO_LABORATORIO=1`.
- La historia de la rama se reescribió para anclar los sha256 (`audita:secretos`); hashes viejo → nuevo en el
  post-mortem del reporte.

**Medición** (Haiku 5.5, reserva si trunca, proveedor por latencia):
- Set v1: 95/100 y 97/100. Analizar dio 14/16 en 7 de 8 corridas y 15/16 en una, con el agente idéntico: el gate por
  tipo sobre el v1 pasa a veces, no siempre. **Decisión del laboratorio (2026-10-21): se cierra con el fallo
  reportado**, como prescribe el spec. No se relajó el v1 ni se tocó el agente.
- Set v2: 98/100 y 97/100, los seis tipos ≥ 90 % en las dos.
- Regeneración p95: 4.63 y 4.79 s con tres lectores (`6c6aac4`); antes 4.93–5.02 s. Lo que bajó fue el lado de datos.
- Gasto total US$1.4797 por saldo de la cuenta, que quedó en ~US$0.48.

**Why:** tercer uso de dbt + MetricFlow en el repo. El razonamiento oculto de Haiku 5.5 se come `max_tokens`, así
que el adaptador lo declara. Dos arreglos vistos en fallas de la partición retenida (q020/q027 dimensiones, q059
crecimiento) quedaron SIN aplicar a propósito: medirlos en la muestra que los motivó vacía el 90 %.

**How to apply:**
- Para reanudar: el validate se corre tras el último commit (ver [validate-completo-antes-del-pr](../feedback/validate-completo-antes-del-pr.md)). El lienzo pide
  `npm run dev` con `ESTUDIO_LABORATORIO=1` y la llave del `.env.local` del worktree.
- `mide.mjs` antepone el nivel y pospone `-v2` al `--nombre`: pasar solo el sufijo (sale `medicion-voz-<nombre>`).
- Firmas: [firma-cdc-la-escribe-el-laboratorio](../feedback/firmar-un-cdc.md).
- PR #275 abierto el 2026-10-22 (rama subida en `56db0bc`, validate 32/32 tras el commit de la firma); mergeado el 2026-10-22 (`c35fdf5`).
- Pendientes de decisión:
  - adoptar o no el set v2 (el gate del v1 ya se cerró con el fallo reportado);
  - adoptar o no los dos arreglos (rama `estudio/set-ciego`, no medibles como mejora);
  - resolver las tensiones del contrato que ya son fallos (gráfica que el esquema no tiene, `metricas` en
    `filtrar`, eje de tiempo) antes de otro set, y decidir entre más preguntas por tipo o un umbral con intervalo;
  - las tres tensiones del contrato que dejó el adjudicador.

**29/10:** el #277 estaba MERGEADO desde el 24/10 (`2d4606d`); esta memoria decía «falta el merge». Ese día, `next build`
en el checkout de main reventaba por `tools/estudio-dashboards/src/metricflow` (rutas dinámicas al venv en `spawn`/`existsSync`):
Turbopack las rastreaba hasta el venv del banco de `tools/dictado`. Arreglado con `/*turbopackIgnore: true*/` en la rama
`estudio/turbopack-venv`. Ojo al sabotear: `npm run build` corre `prebuild`, que recompila `dist` desde `src`; se sabotea la fuente.

**29/10, limpieza:** worktree `estudio-dashboards` y rama local `estudio/set-ciego` BORRADOS (la remota sigue). Antes se movió
`.datos/estudio-dashboards` (el zip `golfo_norte_dbt.zip` y sus 7 CSV, ÚNICA copia en disco, 30 MB) al checkout de main:
`~/code/template/.datos/estudio-dashboards`, ignorado por git, 7/7 CSV con su sha256 fijado en `laboratorio/datos.json`.
Lección: antes de borrar un worktree, `git status --ignored` y buscar datos fijados por hash que vivan fuera de git.
