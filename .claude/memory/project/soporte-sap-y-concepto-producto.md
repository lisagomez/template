# Soporte SAP y el concepto «producto»: en qué quedamos

**Al día al:** 2026-10-05

> **Corrección del 2026-11-10:** el índice de productos (`BUSINESS_LOGIC.md` raíz) dice «C3 v4 y AISIA v3 firmados por
> lisagomez el 2026-10-10»: lo que abajo dice que la AISIA y el C3 esperan al laboratorio quedó viejo. El resto, sin verificar.
>
> **Corrección del 2026-11-29:** «6 de los 8 productos sin manifiesto» también quedó viejo: hoy el índice tiene 16
> filas y `productos/` cinco manifiestos (estratega-360, growth-nova, recepcion, soporte-sap y ventas-whatsapp); el
> extractor sigue sin el suyo.

**Añadido:** 2026-10-04 · **Estado:** construido en laboratorio en la rama `soporte/sap`, mergeada en
`main` por el **PR #211** (2026-10-05). Los CDC de las corridas A y B están **firmados** (2026-10-04 y 2026-10-05, en la bitácora); la AISIA
  y el C3 del PRP-008 esperan al laboratorio.

Un solo goal en dos corridas (spec: `docs/goals/soporte-sap.md`):

- **A, el producto**: Soporte SAP de tres niveles (laboratorio → consultora → cliente), con datos sintéticos,
  un simulador en lugar de SAP y sin LLM. Informe: `docs/goals/soporte-sap-informe-a.md`.
- **B, el concepto** extraído de lo que se construyó: `productos/CONCEPTO.md`, la plantilla
  (`productos/PLANTILLA.md`, v2), dos manifiestos y el gate `verifica:productos`. Informe:
  `docs/goals/soporte-sap-informe-b.md`.

## Decisiones que no se deducen del código

- **Producto = fila del índice** (`BUSINESS_LOGIC.md` raíz). La clase `PRODUCTO` del inventario es una
  **pieza vendible** y **no se renombra**: el ERP la copia en un `check`. El campo `producto` del inventario
  es el **dueño**, uno por activo. Así el extractor es producto propio y componente de Soporte SAP a la vez.
- **El manifiesto es la fuente de la composición**, y el índice se verifica contra él. Se descartó ensanchar
  la fila con todos los activos: habría dos listas mantenidas a mano.
- **La regla de entrada a la plantilla**: entra lo que también tiene Soporte SAP o lo que la plantilla ya
  prometía. Lo que solo tiene otro producto va a su `noCupo`. Está **abierta** (B-3): la recomendación es
  «dos productos lo proponen, el tercero lo mete».
- **El reuso de composición no se compara entre productos**: depende de lo fino que esté partido el
  inventario. Soporte SAP da 50 % y el vendedor en WhatsApp 33.3 %, y eso no dice que uno reúse más.

## Lo que enseñó el segundo producto (el vendedor en WhatsApp)

- **La v1 de la plantilla le daba un verde hueco**: cuatro campos en null pasaban sin decir por qué, y no
  había dónde declarar que el texto de los clientes sale a Meta y al LLM. De ahí salieron en la v2 «un null
  no es un dato» y `terceros`.
- **Su agente manda la liga de pago bajo un umbral sin pasar por el dueño.** `aprueba: false` no lo
  distingue de un agente que solo propone. Se decide en su AISIA antes de beta (B-4).

## Lo que falta

- las firmas (arriba) y las D1–D15 de la spec;
- 6 de los 8 productos del índice sin manifiesto (sigue el extractor; el ERP al final);
- la v3 de la plantilla (`retencion` y `salida`: D8 y P-07);
- el post-mortem al grafo (`docs/grafos/soporte-sap.json`).

## Soporte SAP: corrida A terminada

> Venía de la memoria automática (al día al 2026-10-05). Su línea del índice decía: 04/10: en main por el PR #211 (05/10, 82311b2; worktree y ramas locales borrados); firmas: ver la bitácora; AISIA, C3 y D1–D15 abiertos; cómo regenerar la capa semántica y correr el laboratorio

Corrida A del goal Soporte SAP (`docs/goals/soporte-sap.md`) cerrada el 2026-10-04 en el worktree
`.claude/worktrees/soporteSAP`, rama `soporte/sap` (fases 1–13; mergeada con la B en el PR #211, el 2026-10-05; el worktree y sus ramas locales se borraron ese día: todo vive en `main`). Informe:
`docs/goals/soporte-sap-informe-a.md`. El estado del CDC de la A no se apunta aquí: se lee en
`.claude/gobernanza/BITACORA-CDC.md` (la propuesta fuera del registro ya no existe en el repo).

Pendiente del laboratorio, según el informe: la AISIA (`docs/goals/soporte-sap-AISIA.md`) y el C3 del PRP-008; decidir D1–D15
(D10 antes que D12: Supabase no tiene región en México). La corrida B (extraer el concepto «producto» y su
plantilla) no se empezó; su bloque `/goal` se preparó el 04/10 y el spec ganó la sección «ARRANQUE DE LA
CORRIDA B» (los tres usos de «producto», candidatos a segundo producto, lecciones de la A), commiteada en `7b1ef3a` con
validate 28/28.

**Why:** el siguiente paso arranca de aquí y no de cero; la firma la escribe el laboratorio ([firma-cdc-la-escribe-el-laboratorio](../feedback/firmar-un-cdc.md)).

**How to apply:**
- La capa semántica se regenera con `node tools/soporte-sap/semantica/corre.mjs` (Docker + uv; venv en
  `~/.cache/soporte-sap-semantica/`). Importar `corre.mjs` lo EJECUTA: la constante de la imagen vive en `imagen.mjs`.
- `evidencia/estimado.ts` reescribe `medicion/estimado.json`: correrlo con las variables de Tesseract y la máquina
  quieta, o restaurar el archivo.
- La app de laboratorio: `SOPORTE_SAP_LABORATORIO=1` + variables de Tesseract y `npm run dev`; recorrido en
  `src/features/soporte-sap/pruebas/recorrido.mjs <url> <carpeta>`.
- Toda huella sha256 en un archivo versionado va como `sha256:<hex>` (si no, `audita:secretos` la marca).
- Matar `next dev` puede dejar `.next/dev/types/validator.ts` corrupto y el `typecheck` del validate cae: borrar `.next/dev` (ignorado, se regenera) antes de validar.
- Ver también [validate-completo-antes-del-pr](../feedback/validate-completo-antes-del-pr.md) y [entorno-local-wsl-docker](../reference/entorno-git-y-red.md).

## Soporte SAP: corrida B terminada

> Venía de la memoria automática (al día al 2026-10-05). Su línea del índice decía: 04/10: concepto «producto», plantilla v2 y verifica:productos (8e0989a, 29/29); firmas: ver la bitácora; decisión abierta B-3 (regla de entrada a la plantilla)

El 2026-10-04 terminó la corrida B de Soporte SAP en el worktree `soporteSAP` (rama `soporte/sap`). El PR #211 (rama `soporte/sap` → `main`) se mergeó el 2026-10-05 (merge `82311b2`), con el validate en 29/29 tras `4ce06ad`. Lo que quedó:
- el concepto en `productos/CONCEPTO.md`: fila del índice = producto, clase `PRODUCTO` = pieza vendible, campo `producto` = dueño;
- la plantilla v2 en `productos/PLANTILLA.md` y dos manifiestos, `soporte-sap` y `ventas-whatsapp`;
- el gate `verifica:productos`, dado de alta en el padrón.

**Why:** el estado de los CDC A y B no se apunta aquí: se lee en `.claude/gobernanza/BITACORA-CDC.md` (las propuestas fuera del registro ya no existen en el repo). La B depende de la A porque lee el campo `producto` que introduce la A. La AISIA y el C3 del PRP-008 siguen abiertos según el informe.

**How to apply:** si el laboratorio retoma el concepto, empieza por `docs/goals/soporte-sap-informe-b.md`. Su §7 tiene las decisiones abiertas B-1 a B-6. La más discutible es B-3, la regla de entrada a la plantilla: hoy solo entra lo que también tiene Soporte SAP; mi recomendación es «dos productos lo proponen, el tercero lo mete». El siguiente manifiesto recomendado es el del extractor (lado del dueño), con la v3 (`retencion` y `salida`, D8/P-07). Hallazgo para el vendedor en WhatsApp: manda la liga de pago bajo umbral sin pasar por el dueño (B-4, decidir en su AISIA). Relacionado: «soporte-sap-corrida-a» (en esta nota), [soporte-sap-goal](../project/soporte-sap-goal.md), [firma-cdc-la-escribe-el-laboratorio](../feedback/firmar-un-cdc.md), [ventas-ia-waba-goal](../project/ventas-whatsapp.md).
