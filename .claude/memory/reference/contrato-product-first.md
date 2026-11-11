# README product first

**Al día al:** 2026-10-14

> Skill `readme` (README product first) — CDC firmado 2026-09-29 con capa A; mergeado 2026-09-30 (PR #181); gate `revisa:readmes` firmado 2026-09-30 (PR #192)
>
> Su línea del índice decía: skill `readme` firmado 29/09 (capa A), mergeado 30/09 (#181); gate `revisa:readmes` firmado y mergeado 30/09 (#192); prueba-tools ya cuenta TAP (PR #265, 14/10: 14 suites, 1925 pruebas)

El laboratorio pidió (2026-09-29) que todo README de `tools/*` y `src/features/*` abra con qué hace → casos de uso → requerimientos de infraestructura → lo demás. Hecho vía goal en el worktree `readme-product-first`: skill `readme` (`/readme nuevo|reestructura|revisa`), auditor `npm run revisa:readmes` y `npm run readme:no-perdida`, 13 README reestructurados sin pérdida, README nuevo de `src/features/etiquetas`. PR #181, **mergeado el 2026-09-30** (merge de main con conflicto solo de append en BITACORA-CDC e INVENTARIO regenerado; validate 27/27, capa A 146/146).

**Why:** que la primera pantalla diga qué resuelve y qué necesita para correr, y que no dependa de acordarse.

**How to apply:**
- El CDC del skill está firmado («firmo, los contratos automáticos bastan»; capa B no corrida, declarado).
- El gate `revisa:readmes` se firmó el 2026-09-30 (capa A basta), activo en `validate` (28 gates) y `revisa` dentro de `FORMA_DE_GATE`; mergeado en el PR #192. Las carpetas sin README son pendientes, no rojo.
- Pendientes: qué cadena real usa primero la app de etiquetas (README dice «pendiente»); 9 features sin README.
- Hallazgos sin arreglar: `scripts/prueba-tools.mjs` CUENTA mal la salida TAP («0 pruebas» en las 10 suites, «0 falladas de 0» al caer) pero SÍ se pone rojo por código de salida (siembra del 2026-10-02 en tools/reel); README de pymes-marketing dice 0.2.0 con paquete 0.3.0; `tools/grafo-conocimiento` con `zod ^4.4.3`.

Relacionado: [diff-antes-de-aprobar-un-cdc](../feedback/firmar-un-cdc.md), [etiquetas-escaneo-por-zona](../project/etiquetas-escaneo-por-zona.md)

**2026-10-14:** el conteo TAP de `prueba-tools.mjs` quedó arreglado en el PR #265 (lee `ℹ pass` y `# pass`, suma, y sin resumen dice «sin conteo»). Ojo: `npm run prueba:tools` suelto con `dist/` desfasados da rojo de entorno; `npm run prepara:gate` antes.
