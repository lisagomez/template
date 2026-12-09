# Descubrimiento: en qué quedamos

**Al día al:** 2026-11-30

> La app de entrevistas de descubrimiento con clientes (PRP-023): fase 1 hecha en la rama `descubrimiento/app`, sin
> PR; falta el `validate` completo, el recorrido en el navegador y la firma del CDC de su prueba.

**Dónde está:** rama `descubrimiento/app`, en el worktree `.claude/worktrees/descubrimiento` (con `npm ci` hecho). Tres
commits sobre `eb3271a4`: el PRP aprobado (`68cf24f7`), la fase 1 (`edfce5b3`) y la pantalla con los tokens de la marca
(`eb1f357c`). Sin push ni PR. El PRP, `.claude/PRPs/PRP-023-descubrimiento.md`, solo existe en esa rama.

**Lo que decidió el laboratorio el 2026-11-30:**
- Clientes reales desde la primera versión, detrás del gate A (C3 y AISIA firmados y el consentimiento con revisión
  legal). En el código lo cierra `CLIENTES_REALES = false`, con una prueba que exige la AISIA firmada para ponerlo en `true`.
- Guardado local por omisión; Cloudflare apagado hasta su AISIA.
- El flujo completo por fases, la conversación primero.
- El portal del cliente, como lo pidió: «que el cliente vaya grabando su experiencia directamente sin necesidad de que
  nosotros interactuemos; el A2A interactúa con él para identificar su necesidad y prioridad». Va con buzón cifrado
  (DP-7) y enlace más PIN por correo (DP-8), detrás del gate B.
- DP-6 por la alternativa: enmendar ya la spec 017 para que el Estratega acepte casos reales (fase 5b).
- Las demás decisiones, con la recomendación del PRP.

**Estado de la fase 1:**
- Verificada por partes en la rama: `prueba:descubrimiento` 15/15, typecheck, lint, `revisa:interfaz`, enchufes 34/34,
  `prueba:a2a` 18/18, `verifica:gates` e inventario.
- El primer `validate` completo cayó en `revisa:interfaz` (corregido en `eb1f357c`).
- El segundo lo mató el sistema por falta de memoria (0 GB libres de 15, con 15 sesiones de `claude` abiertas). No se
  relanzó: lo pide el laboratorio.
- La pantalla no se ha recorrido en el navegador.

**Abierto (decide el laboratorio):** firmar el CDC del alta de `prueba:descubrimiento` en `.claude/gates.json`. La propuesta
va fuera del registro, en `docs/goals/descubrimiento-propuestas/cdc-fase-1.md` (en la rama); se le enseñó el diff el 2026-11-30.

**Siguiente:**
1. Con memoria libre: `taskset -c 0-3 npm run validate` en el worktree.
2. El recorrido con un cliente sintético: `npm run dev` con un `DICTADO_MOVIL_TOKEN` de prueba y `DESCUBRIMIENTO_DATOS` en un
   temporal; no se copia el `.env.local` de main.
3. La fase 2, la guía: importar `tools/growth-nova/dist/expediente/campos.js` (solo depende de zod) y el banco del
   asesor de ventas.

Lo aprendido en la fase vive en el PRP (Aprendizajes y Gotchas): no se repite aquí.

**Why:** retomar mañana sin rehacer el mapa, sin perder las decisiones del laboratorio y sin creer que el `validate` pasó.
**How to apply:** al retomar, abrir el worktree, leer el PRP-023 y empezar por el paso 1 de «Siguiente»; antes de
abrir el PR, la firma del CDC y el `validate` en verde después del último commit.
