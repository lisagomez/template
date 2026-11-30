# Trayectorias — en qué quedamos (2026-09-14)

**Al día al:** 2026-09-14

> **Corrección del 2026-11-29:** el PR #100 se mergeó el 2026-09-14, y la propuesta de anotar en `GOBERNANZA.md` §3
> que el historial de git alcanza el corpus quedó hecha ese mismo día (`176985b8`, CDC). El resto, sin verificar.

**Estado**: la spec 011 (trazas de ejecución de forma) está construida en la rama
`feat/trayectorias`, PR #100, con dos CDC promovidos por capa B en frío: la regla «Demostrar,
no citar» en `AGENTS.md` (21/21) y el bloque `arnes` del routing más el cableado de `autoresearch`
y `primer` a las trayectorias (21/21 tras repetir un caso contaminado). Todo registrado en la
bitácora; el detalle de cada tanda vive en `corridas.md` de la rama `golden-sets`.

## Lo que no se deduce del código

- **La capa B se corre con un corredor fuera del repo** (scratchpad de la sesión): sesión fría
  por caso con `claude -p`, modelo pineado, worktree limpio de la rama bajo prueba, herramientas
  acotadas y **sin historial de git ni MCP** en el sujeto; juez ciego que solo ve expectativa y
  salida. Cuesta ~18-23 USD y ~45 min por tanda de 21.
- **`git log --all` alcanza el corpus** desde cualquier worktree del repo: la sesión fría no lo
  encuentra leyendo archivos, pero sí leyendo el historial. Por eso el sujeto no lleva `git log`
  ni `git diff`. Propuesta pendiente: anotarlo en `GOBERNANZA.md` §3 (CDC aparte).
- **El arnés mata sus tareas en segundo plano por su propio umbral de memoria** aunque el
  sistema tenga 11 GB libres; una tanda larga se lanza desacoplada (`setsid nohup`).
- **La regla nueva funcionó**: el único rojo de la primera tanda (citar la regla en vez de
  correr el verificador) pasó a verde-plus en las dos tandas siguientes.
- **Costes medidos de la fábrica**: 22 sesiones históricas, 777 USD, mediana 8,25, máximo
  354,54 (la sesión de las specs 007-009). Fable 5.1 emite 2,4× tokens por llamada que Opus 5.

**Why:** cada tanda se paga y se tarda; repetir el montaje o volver a descubrir la fuga por
`git log` sería tirar eso.
**How to apply:** para un CDC de skill, correr la capa B con el corredor descrito; no juzgar
desde la sesión que hizo el cambio. Ver [[extractor-documental]] para el otro hilo abierto.

## Regresión de errores en trayectorias = artefacto

> Venía de la memoria automática (al día al 2026-09-30). Su línea del índice decía: el informe promediaba tasas por sesión; arreglado a total ÷ total (30/09, #191)

Desde el informe del 2026-09-13, cada informe de trayectorias marca ▼ `erroresPorHerramienta` en la fábrica, y las propuestas (P1/P2) piden buscar la causa. Medido el 2026-09-30 (PR #190): **es un artefacto de la métrica**. `scripts/trayectorias/informe.mjs` promedia `errores / herramientas` sesión por sesión, y dos sesiones cortas (`fabrica-70d74f86`, `fabrica-a547ce33`) suben la media de 0,025 a 0,033; el agregado (total ÷ total) BAJA de 0,028 a 0,025. Bash se mantiene entre 2,3 % y 2,6 %.

**Why:** cuatro informes seguidos persiguieron una causa en skills o arnés que no existe.

**How to apply:** arreglado el 2026-09-30 en el PR #191 (`scripts/trayectorias/metricas.mjs`: toda tasa es razón {num, den} y el periodo es total ÷ total; 4 pruebas). Con eso tampoco quedan las «mejoras» de gates (−53 %) y caché (+20 %) del corte 20/09: eran −15 % y −7 %. Informes anteriores al 30/09 se leen con esa sospecha. El 30/09 también entraron los precios de opus-5-5, fable-5 y opus-4-8 (CDC #189).
