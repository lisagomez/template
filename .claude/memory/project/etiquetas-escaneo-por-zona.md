# Etiquetas: foto-caducidad y escaneo-por-zona

**Al día al:** 2026-09-28

> etiquetas GS1 — ramas foto-caducidad y escaneo-por-zona (worktree etiquetas-gs1): qué se construyó, qué decidió el laboratorio, qué quedó abierto y trampas de las capturas
>
> Su línea del índice decía: mergeado en #175 (28/09); almacenista cuenta a ciegas; GTIN anteriores se siguen leyendo (libro de asignaciones); capturas de zona antes del flujo 13

Se hizo en el worktree `.claude/worktrees/etiquetas-gs1` (borrado el 2026-09-28, todo en main). Dos goals seguidos; **mergeados a main en el PR #175 (2026-09-28, commit aa9592f)** a pedido del laboratorio, junto con `foto-caducidad` (nunca tuvo PR propio). Rama remota borrada, como es costumbre del repo:

- `foto-caducidad` (2026-09-27): foto del artículo + caducidad leída por foto (RapidOCR local). Decisión del laboratorio: **la lectura es propuesta; confirma quien registró**; lo pendiente se queda en recibo.
- `escaneo-por-zona` (desde foto-caducidad, commits e89fa90 spec · e2d385d núcleo · 165527e app · e747c0e arreglos de capturas, 2026-09-27; d173937 GTIN anteriores, 2026-09-28): «Escanear» por zona y rol, ronda del día cerrada por escaneos (`TAREA_CERRADA`), conteo cíclico por riesgo, pieza suelta → lote o `HALLAZGO`, cola sin señal (IndexedDB + `idCliente`), `/etiquetas/dia`. Decisión del laboratorio: **cuenta el almacenista a ciegas; el supervisor abre, concilia y autoriza**. ERP en `propuesta-pack-etiquetas-zona.sql`, pruebas (q)-(u), **no aplicado** (sigue siendo gate humano).

**Why:** el laboratorio quiere el día operado con el celular sin menús y la caducidad controlada dentro del trabajo diario.

**How to apply:**
- GTIN anteriores: el laboratorio decidió (2026-09-28) que se sigan leyendo; hecho en d173937 sobre el LIBRO DE ASIGNACIONES (`codigos-anteriores.ts`, vista `eti_codigo_anterior` en el ERP). Un código anterior no se da a otro artículo sin decisión humana. El caso real de las capturas es el flujo 30 (vínculo del ITF-14 de la leche), no el 14.
- Foto del inventario en la recepción (PR #177, 2026-09-28): cada RECIBIDO guarda `existencia: {antes, despues}` (lote y artículo, sin merma) y la PROYECCIÓN la comprueba; SDD §13.
- En la copia principal `validate` sale rojo en `prueba:tools` por salidas VIEJAS del corpus del extractor (`tools/extractor-documental/corpus/salida-*`, local, con documentos; no tocar sin permiso): validar en un worktree limpio.
- Web push de avisos: no hecho a propósito (C4); decisión aparte.
- Al integrar main, su prueba de opacidad A2A exige declarar toda ruta de servidor nueva en `RUTAS_FUERA_DEL_BRIDGE` (`scripts/prueba-a2a.ts`): una ruta nueva va ahí en el mismo cambio.
- Capturas: los flujos de zona (37-44) corren ANTES del 13 (reimportación). Para iterar sin la tanda entera (~25 min) sirve un arnés temporal que importe `flujosZona` y levante `next start` en otro puerto; no se commitea.
- La cámara falsa necesita esperar `videoWidth > 0` antes de «tomar foto».
- El corpus de fotos REALES del laboratorio (7 fotos + `esperado.json` + mediciones) vive en `/home/gsore/code/template/.datos/corpus-caducidades/`, fuera de git: no se sube nunca. El motor RapidOCR se reinstala con `bash tools/etiquetas-gs1/motores/instala-rapidocr.sh .datos/motores/rapidocr` (no se movió: un venv no se traslada). Ver [entorno-local-wsl-docker](../reference/entorno-git-y-red.md) (sin GPU).
