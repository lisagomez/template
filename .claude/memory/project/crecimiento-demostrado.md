# Crecimiento demostrado: firmado y mergeado el 14/10 (#264)

**Al día al:** 2026-10-14

> Analítica de growth revenue con prueba (set theory + kernel LCF + A2A) construida el 2026-10-02 en el worktree crecimiento-demostrado, rama crecimiento/demostrado SIN push; validate 28/28; qué espera firma
>
> Su línea del índice decía: 02/10: worktree crecimiento-demostrado, rama en GitHub como respaldo (14/10, sin PR); sintéticas + sin LLM; validate 28/28, 19/19 trampas y siembras; faltan firma, AISIA, CDC de routing y de Lean

**2026-10-02:** el goal se compiló con `/goal-compiler` (spec en `docs/goals/crecimiento-demostrado.md`)
y se construyó en la misma sesión. Vive en el worktree `.claude/worktrees/crecimiento-demostrado`, rama
`crecimiento/demostrado`, commits `8a1067f` + `b5ed3f6`, **sin push, PR ni merge** (falta el sí del
laboratorio).

**Decisiones del laboratorio:** dos pymes **sintéticas** con la verdad plantada (Distribuidora
Sotavento B2B y Abarrotes La Esquina B2C) y **sin LLM real** (proponente simulado + adversarial; el
adaptador real dice «no medido»).

**Qué hay:**
- `tools/crecimiento-demostrado`: Γ con 12 invariantes, motor, kernel de 11 reglas y 2 teoremas,
  narración restringida, agentes, `./a2a`, laboratorio, `lean/`, y en `piloto/` el REPORTE y la
  propuesta de CDC;
- la app `/crecimiento` y `/laboratorio-crecimiento`, más `/api/crecimiento/a2a`;
- el contrato `src/features/crecimiento-demostrado/BUSINESS_LOGIC.md`, con la firma pendiente.

**Cifras:**
- 53 pruebas;
- 19/19 trampas;
- 12/12 sucios;
- puente = verdad en 60/60 filas;
- 19/19 siembras;
- replay idéntico entre procesos;
- validate 28/28.

**Entorno:** Lean 4.34.1 quedó instalado en `~/.local/lean/lean-4.34.1-linux` (fuera del repo). Las
capturas están en `.datos/capturas-crecimiento` del worktree, y el servidor de desarrollo se levantó
en el puerto 3017 (el 3000 es de otro).

**Why:** el laboratorio lo pidió como el copiloto analítico de PREGUNTA de ERP-8: propone, nunca
ejecuta (D-42, `sis_propuesta`).

**How to apply:** para seguir, faltan:
- la firma del contrato y de su AISIA (§6);
- CDC-1, las clases de routing `propuesta-de-derivacion` y `narracion-verificada`, para medir con un
  LLM real (antes, comprobar la llave y el saldo);
- CDC-2, el gate de Lean, inactivo con su motivo;
- que el extractor lea `CfdiRelacionados` e `InformacionGlobal`;
- una pyme real que declare sus SA.

Relacionado: [template-es-para-herramientas-reusables](../project/herramientas-empaquetadas.md), [erp-marca-blanca-y-lector](../project/erp-en-el-monorepo.md),
[validate-completo-antes-del-pr](../feedback/validate-completo-antes-del-pr.md), [rama-nueva-con-otra-sesion-activa](../feedback/rama-nueva-en-worktree.md).

**2026-10-14:** la rama se subió a GitHub solo como respaldo (sin PR; nada se mergea sin las firmas). Auditoría de credenciales limpia antes de subir.

**2026-10-14, paso 1 hecho:** mezcla con main (`f50c305`; conflictos solo en índice e inventario; fila entre Soporte SAP y el SGI, y el contrato en la lista §4), validate 32/32; contrato revisado contra main SIN cambios (A2A 503 sin llaves y el compose no se las da; `sis_propuesta` sigue solo en ERP-MAESTRO; Lean 4.34.1 comprueba hoy); fila nueva en `docs/REVISION-rutas-publicas.md` (`d3f8165`). Falta: decidir y firmar el CDC corto de los 3 prompts apagados (+ gate de Lean inactivo, opcional) y la firma del contrato (cubre la AISIA §6).

**2026-10-14, FIRMADO y PR #264 abierto:** CDC-0 firmado (3 prompts entran apagados + `prueba:lean-crecimiento` inactivo; capa A basta; `43cb40c`) y contrato firmado como hipótesis con su AISIA (`276edbf`). Corrección hallada: ninguna prueba compara el enunciado de Lean con el del kernel (la propuesta del 02/10 decía que sí). Validate 32/32 (10 inactivos). Sigue el CDC-1 (LLM real con medición y decisión C4), extractor `CfdiRelacionados`, `sis_propuesta` y pyme real.
**Mergeado el 2026-10-14 en `8934c16` (#264)**, sin dependencias nuevas.
Worktree y rama `crecimiento/demostrado` (local y GitHub) borrados el 14/10; las 12 capturas y su informe pasaron a `.datos/capturas-crecimiento` de la copia principal (fuera de git).
