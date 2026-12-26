# Glosario de Meta: en qué quedamos

**Al día al:** 2026-12-13

> 13/12: el laboratorio firmó los tres CDC del goal (tres entradas de la bitácora de ese día; la propuesta se borró):
> los dos generados llevan el banner del padrón y están en `generados` de `gates.json`; `AGENTS.md` tiene una rama hacia
> el glosario (+179 tokens por sesión); L9 recorre cada `tools/<x>/src` y `src/features/<x>`, con
> `fuentes/l9-excepciones.json` (5, cada una con su motivo, casadas por archivo y código). Al extenderla salió un CTR en
> línea en el tablero del cerebro de growth-nova, que ahora sale del glosario. Capa A basta en los tres.

> 05/12: entraron 9 reglas de medición (448 entradas, 628 citas en 115 páginas, todas literales): las 8 de la prueba
> A/B y `regla_atribucion_por_conjunto`, que vivían como copia en growth-nova. Lo pidió el laboratorio al aprobar el
> PRP-024: las citas de los análisis salen del glosario. Ojo: no pasaron por la revisión ciega de L6, solo por la
> verificación literal de L2. `verifica-citas --solo` se caía con una página nueva; arreglado.

> Goal construido el 2026-12-04 y en `main` desde el #402 (`88c78ee3`, CI `gates` en verde, árbol igual al validado
> en local); la rama `glosario/meta-formulas` se borró, remota y local.

`tools/glosario-meta` cierra el goal `docs/goals/glosario-meta.md`: 439 entradas con su definición citada (URL y fecha),
una fórmula que se ejecuta y su regla de agregación. pymes-marketing y ventas-whatsapp lo importan por
`../../../glosario-meta/dist` (con `peerDependency`) y el Estudio sirve su capa sintética con `ESTUDIO_CAPA=meta`.
El reporte, con el post-mortem, es `docs/goals/glosario-meta-reporte.md`.

**Lo que no se deduce del código:**
- La referencia de campos de Insights tiene una variante `.md` que se lee sin navegador (`…/insights.md`). El Centro
  de ayuda sí pide Playwright y esconde texto en acordeones (`[aria-expanded="false"]`).
- developers.facebook.com responde 400 a un User-Agent que no empiece por `Mozilla/5.0`.
- Una métrica `derived` de MetricFlow no protege la división (solo `ratio` lo hace): el generador escribe `nullif`.
- El costo por venta que valía el gasto entero no lo cazaron las pruebas del glosario, sino la foto ANTES de los
  consumidores (`pruebas/fijas/glosario-antes.json` en cada uno). Al tocar una fórmula, corren también esas suites.
- El dev server del Estudio bloquea la DuckDB de la capa: la prueba L8 construye en una base temporal (`--base`).

**Abierto (decide el laboratorio):**
- La tarjeta `tools/ventas-whatsapp/src/meta/tarifas.ts` ya usa el tope de 7 días de la FEP (13/12, rama
  `ventas-whatsapp/fep-7-dias`): el simulador la toma entera, así que si Meta la cierra antes el costo real sale mayor.
  Leer el fin real (`conversation.expiration_timestamp` del webhook «sent») en el canal real sigue pendiente.
- pymes-marketing, con una fila por periodo, dice «39 días sin resultados»: error previo, declarado y sin corregir.
- En la carpeta principal quedaron sin versionar copias de `docs/goals/glosario-meta*` (el grafo, viejo): se borran
  antes del `pull` o git se niega.

**Why:** retomar sin volver a leer el enlace de Meta ni repetir el error del valor de Meta tomado de un insumo.
**How to apply:** antes de tocar una fórmula, `npm --prefix tools/glosario-meta run prueba` (42 pruebas, 11 lazos; L8
necesita el entorno de MetricFlow del Estudio) y las suites de pymes-marketing, ventas-whatsapp y growth-nova. Si L9 caza
una cifra nueva fuera de los consumidores: se importa del glosario; si no es de Meta, se lee y va a la lista de excepciones. Las citas se
vuelven a comprobar a mano con `node tools/glosario-meta/scripts/verifica-citas.mjs` (lee la red; nunca en pruebas).
