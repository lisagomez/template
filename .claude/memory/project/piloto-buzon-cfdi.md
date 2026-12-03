# Piloto del buzón de CFDI: spec 015

**Al día al:** 2026-12-02

> Decisión del laboratorio 06/10 sobre la corrida del analista: piloto (P-03) con el buzón de CFDI (P-01) primero, P-02 después; spec 015 + plan aprobados, PR #218; construcción empieza en la fase 2
>
> Su línea del índice decía: 06/10 piloto primero (P-03+P-01), P-02 después; spec y plan aprobados, mergeados en #218 (07/10); fase 2 en #219, fase 3 en #220, fase 4 en #221, fase 5 en #222, fase 6 en #223, fases 2-8 en #219-#225 (07/10): construcción terminada; sigue el checkpoint del laboratorio (fase 9)

El 2026-10-06 el laboratorio eligió **piloto primero, P-02 después** sobre la primera corrida del analista. La
spec 015 (`.claude/specs/015-piloto-buzon-cfdi/`) y su plan quedaron **aprobados** ese día; PR #218 mergeado el
2026-10-07 (solo documentos, validate 30/30). La entrevista fijó: despacho por elegir, todo en su
infraestructura, consentimiento por pyme una por una, registro de tiempo por pyme sin persona, borrar todo menos
las cifras al cierre.

**Why:** el buzón del ERP (5B.2) no tiene código (D-03 bloquea) y su diseño choca con la spec (consulta el SAT,
pólizas automáticas, bitácora con quién); por eso el plan hace el buzón como feature de la app sobre el extractor,
con Supabase autohospedado en la máquina del despacho, y el piloto **no contabiliza**: confirma por CFDI y exporta.

**How to apply:** tras el merge del #218, la construcción va por fases con datos sintéticos desde la fase 2
(despliegue en el despacho); el gate `prueba:buzon` es un CDC propio (fase 8); nada real antes del checkpoint
humano (fase 9: despacho elegido, máquina medida, duda 1 —si el manual corre en doble— resuelta, acuerdo,
consentimiento, AISIA). Cinco dudas abiertas en la spec. Relacionado: [analista-producto-goal](../project/analista-de-producto.md).

**Fase 2 (2026-10-07), mergeada en #219:** compose propio del despacho (Supabase autohospedado: db, auth, rest, storage;
Caddy única salida y pasarela; redes `frente` e `interna` sin salida), `configura:deploy` con `DESPLIEGUE=despacho`,
`scripts/despacho/llaves.mjs`; gate `prueba:buzon` adelantado de la fase 8 y su CDC firmado. Probado en vivo con
proyecto `despacho-prueba` (se borra al acabar). Sigue la fase 3 (migración del buzón y consentimiento por pyme).
**Fase 3 (2026-10-07):** migración propia del buzón (no la persistencia del extractor: `versiones_de_campo.autor` choca
con RF-21); RLS por miembros del despacho; 13 pruebas de comportamiento en PGlite + recorrido REST sobre el Supabase real.
Aviso en pantalla de TAR-6 → fase 4; RF-5 → fase 6. La `guarda` del gate se pone al día en un CDC al cerrar la fase 8.
**Fase 4 (2026-10-07):** feature `src/features/buzon-cfdi` con /buzon y /buzon/[pyme]; revisión propia (no TablaDeRevision:
marca por umbral) y selector simple (no ZonaDeIngesta: exigiría `dist` antes de next build); `/api/buzon` fuera de proxy.ts
(Next 16 corta a 10 MB sin error). Recorrido real: `scripts/buzon/recorrido.mjs` (cómo levantarlo en su cabecera; el extractor
necesita TESSERACT_CMD/LD_LIBRARY_PATH/TESSDATA_PREFIX de ~/.local/tesseract). Hallazgo: `identificadoresInvalidos` del
extractor se perdían (RFC con dígito mal) → ahora entran a revisión. Sigue la fase 5 (69-B).
**Fase 5 (2026-10-07):** listado 69-B importado a mano (fecha del propio listado, solo RFC+situación, todo o nada en
una RPC INVOKER). Decisión del laboratorio: todas las situaciones se ven; Presunto/Definitivo resaltados, Desvirtuado/
Sentencia Favorable sin alerta. Formato real medido (Latin-1, 14,234 filas, 82 RFC con varias situaciones, 91 de relleno);
pruebas con listado SINTÉTICO. Para correr el extractor en un worktree nuevo hace falta `npm run prepara:gate` (dist).
Sigue la fase 6 (medición).
**Fase 6 (2026-10-07):** buzon_horas por pyme/mes/fase sin persona; revocar borra también las horas (RF-5 por
construcción); cifras con seudónimo y guardián contra fugas en la salida. La migración redefine la función de retiro de la
fase 3: las siembras que tocan esa función van contra `20261007160000_buzon_medicion.sql`. Sigue la fase 7 (parar y cerrar).
**Fase 7 (2026-10-07):** piloto activo→parado→cerrado; cerrar borra todo con constancia. HALLAZGO: la API de Supabase
carga `pg_safeupdate` y rechaza DELETE/UPDATE sin WHERE incluso dentro de un SECURITY DEFINER (PGlite no la trae: las
pruebas pasaban y el recorrido falló) → `where true` + guarda en prueba:buzon. Sigue la fase 8 (CDC de la guarda del gate,
recorrido formal, inventario/contrato), luego el checkpoint humano (fase 9).
**Fase 8 (2026-10-07):** `npm run recorrido:buzon` (stack desechable, 29/29, borra todo); piloto en la fila del Extractor
del índice; CDC de la guarda de prueba:buzon firmado. Construcción terminada: siguen la fase 9 (checkpoint del laboratorio:
despacho, máquina medida, duda 1, acuerdo, consentimiento, AISIA) y la 10 (piloto real y cierre).
**Fase 8b (2026-12-01), mergeada en #394 (`a3370f74`):** la enmienda del 2026-11-28 (estatus ante el SAT y lista del
art. 49 Bis, camino a) del laboratorio: el buzón no consulta al SAT) quedó en main con su revisión: lectura paginada
(PostgREST corta en 1000 filas sin avisar y PGlite no; aprendizaje en el plan), RF-41 dentro de un mismo archivo, y los
colores nuevos a tokens. Los 17 heredados de `revision-documento.tsx` se quedan, por decisión del laboratorio el
2026-11-30. Recorrido 42/42 contra el stack real, validate 43/43; worktree y rama borrados. HALLAZGO del CI: esta rama y el
#392 subieron cada una el total de `inventario/INVENTARIO.md` de 381 a 382, git lo fusionó sin conflicto y el real era
383. Tras traer main, `npm run inventario:vista`. Sigue la fase 9 (checkpoint del laboratorio) y dos dudas nuevas de la
spec: si el SAT publica bajas del 49 Bis, y si el laboratorio recibe conteos de riesgo.
**Mercado (2026-11-30), mergeado en #391 (`30589615`):** el material de la segunda corrida del analista vive en
`docs/analisis/2026-11-28/mercado/`:
- el estudio de los tres nichos;
- el FODA del buzón para el despacho, del que salió la enmienda 8b;
- el guion de cinco entrevistas de media hora con socios de despacho. El guion es un borrador.

Para cerrar la fase 9, el laboratorio tiene que decidir:
- qué cinco despachos entrevista y si alguno es el candidato al piloto;
- el texto del consentimiento para grabar, y si lo revisa un abogado;
- dónde se guardan las transcripciones, siempre fuera del repo;
- si aprueba el guion tal cual o lo pasa antes por `/spec-generator` como protocolo de P-03.

Ningún abogado mexicano ha revisado la lectura legal del estudio ni la del FODA.
