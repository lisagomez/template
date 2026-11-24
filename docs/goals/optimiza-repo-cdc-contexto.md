# CDC «contexto fijo»: el árbol de decisión sin lo descriptivo, y la bitácora rotada con índice

> **Propuesta fuera de la bitácora** (goal `optimiza-repo`, nodo `contexto-fijo`, fase 4, lazo l09). No está firmada.
> Rama `optimiza/contexto`, sobre `optimiza/repo` (`51e9c3bf`). La firma es del laboratorio y la capa B la corre otra
> sesión en frío. Al firmar, la entrada del final se pega al final de `.claude/gobernanza/BITACORA-CDC.md`; este
> documento se queda en `docs/goals/` como evidencia (la tabla de reglas vive aquí y la citan la entrada y el presupuesto).

## Qué cambia

### A. El árbol de decisión de `AGENTS.md` (y su espejo `GEMINI.md`, regenerado)

Cinco ramas pierden lo que solo describe; lo que obliga se queda inline, frase por frase. El diff exacto:

```diff
diff --git a/AGENTS.md b/AGENTS.md
index 8252b87d..fb420044 100644
--- a/AGENTS.md
+++ b/AGENTS.md
@@ -46,6 +46,4 @@ Usuario dice algo
     |   "que otro agente llame a mi app" / "ofrecer una capacidad"
-    |       → Ejecutar skill ADD-A2A (Agent Card + JSON-RPC + Tasks, SDK pineado)
-    |         A2A no es MCP: MCP da herramientas a TU agente, A2A te ofrece a OTRO.
-    |         Exponer a un partner o a internet es GATE HUMANO, y va con C3 + C4:
-    |         es la misma clase de superficie que un canal de chat externo
+    |       → Ejecutar skill ADD-A2A (SDK pineado). Exponer a un partner o a internet es
+    |         GATE HUMANO y va con C3 + C4: la misma superficie que un canal de chat externo
     |
@@ -81,18 +79,10 @@ Usuario dice algo
     |   "leer codigos de barras o QR" / "digitalizar papeles" / "capturar datos"
-    |   "factura en XML" / "CFDI" / "comprobante fiscal"
-    |       → Herramienta YA CONSTRUIDA: `tools/extractor-documental/`
-    |         Nucleo sin dependencias; el motor de OCR y el almacen se INYECTAN, asi que la
-    |         decision de si el documento sale del perimetro (C4) es del proyecto, no de ella.
-    |         Instalar: `npm run empaqueta extractor-documental` y el tarball que deja
-    |         Que hace: `docs/SDD-extractor-documental.md` · `.claude/specs/007-extractor-documental/`
-    |         OJO: los umbrales de confianza y similitud NO vienen puestos y son obligatorios.
-    |         Se MIDEN sobre el corpus real (TAR-17, TAR-25): a ojo fallan en las dos direcciones
-    |         Si hay XML, se lee el XML (`./xml`): es el documento fiscal y el PDF solo su
-    |         impresion. Los esquemas se REGISTRAN, no se codifican: el proyecto declara que
-    |         complementos lee. Y el sello NO se verifica — leer bien no es autenticar (C4)
-    |         Corpus MASIVO (miles de archivos mezclados) y modelo E-R inferido de TODOS:
-    |         `.claude/specs/008-corpus-a-modelo/`. `leeCorpus` enruta por bytes (capa 0, XML
-    |         o motor) e `infiereModelo` funda entidades solo en identificadores que se repiten
-    |         exacto; la propuesta pasa por `revisaSql` y NADIE la aplica. Motor autohospedado
-    |         medido en CPU: ~110 s por pagina, y enrutar fuera del motor es el unico ahorro
+    |   "factura en XML" / "CFDI" / "comprobante fiscal" / "miles de documentos → modelo E-R"
+    |       → Herramienta YA CONSTRUIDA: `tools/extractor-documental/` · Que hace: su README
+    |         El OCR y el almacen se INYECTAN: si el documento sale del perimetro lo decide el
+    |         proyecto (C4). Los umbrales de confianza y similitud NO vienen puestos y son
+    |         obligatorios: se MIDEN sobre el corpus real, nunca a ojo. Si hay XML se lee el XML
+    |         (el PDF es solo su impresion); los esquemas se REGISTRAN, no se codifican. El sello
+    |         NO se verifica: leer bien no es autenticar (C4). El modelo E-R propuesto pasa por
+    |         `revisaSql` y NADIE lo aplica
     |
@@ -101,11 +91,9 @@ Usuario dice algo
     |       → Herramienta YA CONSTRUIDA: `tools/grafo-conocimiento/` (motor) + `tools/conocimiento/`
-    |         (la FUENTE UNICA de las reglas, por dominio). El proyecto registra sus dominios
-    |         (`seleccionaDominios`) y FIJA la version exacta: `vigila:versiones` avisa, no mueve
-    |         El veredicto lo da SIEMPRE el motor determinista; el LLM solo estructura (RF-4) y se
-    |         INYECTA. Sin regla, en conflicto o con la categoria en duda: sin veredicto. Una
-    |         certeza inventada dana a terceros: NO es firmable (limite de C5)
-    |         Sembrar: SOLO en `tools/conocimiento` (dominio + version + CAMBIOS + `npm run registra`);
-    |         el gate rechaza borrar o editar en su sitio sin firma. Hermes esta CONGELADO: alla
-    |         no se siembra. Lo que cambia un veredicto va firmado por el laboratorio
-    |         Que hace: `.claude/specs/004-grafo-de-conocimiento/` · PRP-005 · `docs/SDD-grafo-hermes-a-template.md`
+    |         (la FUENTE UNICA de las reglas) · Que hace: sus README. El proyecto FIJA la version
+    |         exacta: `vigila:versiones` avisa, no mueve. El veredicto lo da SIEMPRE el motor
+    |         determinista; el LLM solo estructura y se INYECTA. Sin regla, en conflicto o con la
+    |         categoria en duda: sin veredicto. Una certeza inventada dana a terceros: NO es
+    |         firmable (limite de C5). Sembrar SOLO en `tools/conocimiento`; Hermes esta CONGELADO:
+    |         alla no se siembra. Borrar o editar una regla en su sitio, o cambiar un veredicto, va
+    |         firmado por el laboratorio
     |
@@ -113,4 +101,3 @@ Usuario dice algo
     |   "hablarle a la app" / "interrumpirlo mientras habla"
-    |       → Herramienta YA CONSTRUIDA: `tools/bucle-voz/` (turnos, interrupcion, enrutador sin LLM,
-    |         cerebro en flujo) sobre `tools/voz` + `tools/dictado`; app de referencia: `/centro-de-mando`
+    |       → Herramienta YA CONSTRUIDA: `tools/bucle-voz/` (app: `/centro-de-mando`) · Que hace: su README
     |         El audio NO sale de la maquina: ASR y TTS locales. Al cerebro solo llega TEXTO, y solo lo
@@ -119,3 +106,2 @@ Usuario dice algo
     |         Dictar texto (no conversar) es otra cosa: skill DICTADO
-    |         Medido: `docs/goals/centro-de-mando-voz-medicion/resumen.md` · Que hace: `tools/bucle-voz/README.md`
     |
@@ -124,5 +110,4 @@ Usuario dice algo
     |       → Ejecutar skill CREAR-HERRAMIENTA
-    |       → PUERTA (empieza aqui): `docs/CREAR-UNA-HERRAMIENTA.md` — que decide el
-    |         humano y que decides tu, y el "todavia no": sin reuso real 3+ veces,
-    |         empaquetar solo anade una version que mantener
+    |       → PUERTA (empieza aqui): `docs/CREAR-UNA-HERRAMIENTA.md`. El "todavia no": sin reuso
+    |         real 3+ veces, empaquetar solo anade una version que mantener
     |       → CONTRATO: `docs/EMPAQUETAR-HERRAMIENTA.md` + `npm run empaqueta <nombre>`
@@ -130,4 +115,3 @@ Usuario dice algo
     |         entry point aparte, con peerDependency opcional.
-    |         El empaquetador PRUEBA la integracion instalando el tarball en un
-    |         proyecto limpio. Publicar es gate humano, no un paso de script.
+    |         Publicar es gate humano, no un paso de script.
     |         Pinear la version en el consumidor: `latest` es anti-patron aqui igual (C1)
```

Lo que salió y dónde vive ahora:

| Rama | Lo que salió del prefijo | Dónde vive |
|---|---|---|
| A2A | «Agent Card + JSON-RPC + Tasks»; «A2A no es MCP: MCP da herramientas a TU agente, A2A te ofrece a OTRO» | la descripción del skill `add-a2a`, que ya entra en cada sesión: «Agent Card, JSON-RPC y Tasks» y «A2A y MCP NO son lo mismo» |
| Extractor documental | núcleo sin dependencias; cómo instalarlo; SDD y specs 007/008; `./xml`; «el proyecto declara qué complementos lee»; `leeCorpus`/`infiereModelo`; ~110 s por página en CPU | `tools/extractor-documental/README.md`, sección «Lo que decía el árbol de decisión de `AGENTS.md`», texto original |
| Grafo de conocimiento | «por dominio»; `seleccionaDominios`; RF-4; el procedimiento de siembra (dominio + versión + CAMBIOS + `npm run registra`); spec 004, PRP-005, SDD | `tools/grafo-conocimiento/README.md`, misma sección (el procedimiento ya estaba en `tools/conocimiento/README.md`) |
| Bucle de voz | «turnos, interrupción, enrutador sin LLM, cerebro en flujo»; «sobre `tools/voz` + `tools/dictado`»; la ruta de la medición | `tools/bucle-voz/README.md`, misma sección |
| Crear herramienta | «qué decide el humano y qué decides tú»; «el empaquetador PRUEBA la integración instalando el tarball en un proyecto limpio» | `docs/CREAR-UNA-HERRAMIENTA.md` y `docs/EMPAQUETAR-HERRAMIENTA.md` (paso «Integración real») |

**Por qué al README y no a `.claude/rules/`**: la suma de las rules va al 90 % de su tope (5 821 de 6 500) y en
opencode cargan siempre, así que ahí el ahorro sería cero y la regla nueva rompería el tope. El README no entra solo
en ningún arnés, y la rama dice «Que hace: su README». Mover el texto a un archivo importado con `@` tampoco ahorra:
`lee-instrucciones.mjs` lo expande y el presupuesto lo mide igual.

**Cada frase que obliga, y dónde sigue** (línea del `AGENTS.md` nuevo; todas también en `GEMINI.md`, que se genera
de él). La tabla la produjo un grep de cada fragmento, no una lectura a ojo:

| Frase que obliga (original) | Sigue inline en `AGENTS.md` |
|---|---|
| A2A: SDK pineado | línea 47 |
| A2A: exponer a un partner o a internet es GATE HUMANO, con C3 + C4 | línea 48 |
| Extractor: si el documento sale del perímetro lo decide el proyecto (C4) | línea 82 |
| Extractor: los umbrales de confianza y similitud NO vienen puestos y son obligatorios | línea 83 |
| Extractor: se MIDEN sobre el corpus real (antes «a ojo fallan en las dos direcciones», ahora «nunca a ojo») | línea 84 |
| Extractor: si hay XML se lee el XML | línea 84 |
| Extractor: los esquemas se REGISTRAN, no se codifican | línea 85 |
| Extractor: el sello NO se verifica, leer bien no es autenticar (C4) | línea 86 |
| Extractor: la propuesta (modelo E-R) pasa por `revisaSql` y NADIE la aplica | línea 87 |
| Grafo: el proyecto FIJA la versión exacta; `vigila:versiones` avisa, no mueve | líneas 92-93 |
| Grafo: el veredicto lo da SIEMPRE el motor determinista | línea 93 |
| Grafo: el LLM solo estructura y se INYECTA | línea 94 |
| Grafo: sin regla, en conflicto o con la categoría en duda, sin veredicto | línea 95 |
| Grafo: una certeza inventada daña a terceros, NO es firmable (límite de C5) | línea 96 |
| Grafo: sembrar SOLO en `tools/conocimiento` | línea 96 |
| Grafo: Hermes está CONGELADO, allá no se siembra | línea 96 |
| Grafo: borrar o editar en su sitio sin firma lo rechaza el gate (ahora como regla: «va firmado por el laboratorio») | líneas 97-98 |
| Grafo: lo que cambia un veredicto va firmado por el laboratorio | líneas 97-98 |
| Voz: el audio NO sale de la máquina (ASR y TTS locales) | línea 103 |
| Voz: al cerebro solo llega TEXTO, y solo lo que el enrutador no resolvió | líneas 103-104 |
| Voz: su clase de routing y su prompt son CDC (C1, C8) | línea 104 |
| Voz: solo lectura, una escritura dicha queda en dry-run | línea 105 |
| Voz: darle pluma es CDC + gate humano | línea 105 |
| Voz: dictar texto es otra cosa, skill DICTADO | línea 106 |
| Herramienta: PUERTA, empieza aquí | línea 111 |
| Herramienta: el «todavía no», sin reuso real 3+ veces | líneas 111-112 |
| Herramienta: el núcleo NO importa React/Next/Supabase (entry point aparte, peer opcional) | líneas 114-115 |
| Herramienta: publicar es gate humano, no un paso de script | línea 116 |
| Herramienta: pinear la versión en el consumidor, `latest` es anti-patrón (C1) | línea 117 |

Dos reescrituras cambian la forma y no el sentido: «el gate rechaza borrar o editar en su sitio sin firma» pasa a
regla («borrar o editar una regla en su sitio, o cambiar un veredicto, va firmado por el laboratorio»), que dispara
aunque quien lee no conozca el gate; y «a ojo fallan en las dos direcciones» pasa a «nunca a ojo». La rama del
extractor gana un disparador, «miles de documentos → modelo E-R», porque ya no nombra la spec 008.

### B. La bitácora rotada con índice

- `BITACORA-CDC.md` (608 104 → 268 524 bytes) queda con la cabecera, `## Modelo pineado en producción`, `## Formato`,
  una sección nueva `## Entradas rotadas (índice)` (generada, no se edita a mano) y `## Entradas` con las 54 entradas
  del trimestre en curso (desde el 2026-10-02). Lo nuevo se sigue añadiendo al final, como siempre.
- `.claude/gobernanza/bitacora-cdc/2026-trimestre-3.md` (340 852 bytes): las 126 entradas del 2026-08-23 al
  2026-09-30, **movidas byte a byte** y en su orden, con su encabezado (marca append-only) y su `## Entradas`.
  El total son 180 entradas; la línea `### ` número 181 que da un grep es la plantilla del bloque `## Formato`.
- `.claude/gobernanza/bitacora-cdc/indice.json`: por archivo, entradas, fechas, bytes y huella; por rotación, la
  huella de la secuencia completa de 180 entradas (606 506 bytes) en el momento de rotar. Las huellas van como
  `sha256:<hex>`, la forma de un ancla pública: `audita:secretos` caza 64 hex sueltos salvo tras `:`.
- El nombre es `AAAA-trimestre-N` y no la abreviatura de una letra y un dígito: esa forma es la del identificador de
  un caso-trampa, y la comprobación 3i de `verify:gobernanza` la prohíbe en todo el árbol (lo cazó la primera corrida).
- `scripts/lib/bitacora.mjs`: `textoCompleto` (la bitácora como si nunca se hubiera rotado; en el commit de la
  rotación es idéntica byte a byte al original), `revisaRotacion` (la no-pérdida), `rota` (pura; se niega a escribir
  si la reconstrucción no es idéntica o si la no-pérdida no pasaría) y `pruebaRotacion` (11 siembras). Todas reciben
  un lector inyectable: el disco, una foto de git (el analista) o un mapa en memoria (las siembras).
- `scripts/gobernanza/rota-bitacora.mjs`: dry-run por defecto, `--escribir` para escribir. La próxima rotación es el
  mismo comando, con su CDC. Una entrada tardía de un trimestre ya rotado se queda en la vigente: un rotado no se reabre.
- **Lectores reapuntados**: `verify:gobernanza` 6 (la marca append-only, también en el rotado), 6b (las firmas, sobre
  el texto completo) y 6b-bis, nueva (no-pérdida y sus 11 siembras); `verifica-routing` (el modelo pineado,
  que sigue en la cabecera vigente); `vigila-versiones` NO, a propósito: se copia suelto a los proyectos consumidores
  (lo prueba `tools/conocimiento`, RF-16, que cayó en el validate al importar `lib/bitacora.mjs`) y lee la misma fila; el analista (`verifica-evidencia`): un rotado es `registro`, y una
  cita a `BITACORA-CDC.md` se lee completa, también con número de línea; y el clasificador de
  `docs/goals/optimiza-tokens-lee.mjs`, para que abrir `bitacora-cdc/` cuente como lectura de la bitácora. Solo la
  nombran en texto, y no cambian: `regresion-skills`, `capa/lib/informe.mjs` y `verifica-hermes`.
- La no-pérdida exige: cada rotado con su huella (inmutable desde la rotación), ningún rotado fuera del índice, el
  índice de la vigente igual al generado desde `indice.json`, y la secuencia de entradas (rotadas + vigentes)
  empezando por los mismos 606 506 bytes que al rotar. Borrar, editar o reordenar una entrada vieja, en cualquiera de
  los dos lados, es rojo; añadir al final no.

### C. Lo demás

- `scripts/lib/firmas.mjs`: `revisaFirmas` devuelve además `total` y `firmadas` (aditivo; el simulacro compara las dos).
- `verify:gobernanza` pasa de 175 a 179 comprobaciones (la marca del rotado, las dos de 6b-bis y el enlace vivo al
  rotado); `README.md` y `.claude/README.md` declaran 179, como exige el propio verificador.
- `.claude/presupuesto-contexto.json`: `medido_2026_11_24` y `_bajada_2026_11_24` en `niveles.siempre`. Los topes no cambian.
- Inventario: `scripts/gobernanza` entra en el `cubre` de `TPL-gobernanza` (el resto ya lo cubrían `.claude/gobernanza`
  y `scripts/lib`); `INVENTARIO.md` regenerado.

## Por qué

- El contexto fijo iba al 97 % del tope (12 134 de 12 500) con el CDC-4 de `optimiza-tokens` por entrar (~110). Lo
  que se recorta es descripción que un agente lee cuando usa la herramienta, no reglas.
- `BITACORA-CDC.md` pesaba 608 104 bytes y crece sin techo por ser append-only; se abre en cada firma y en cada
  consulta del modelo pineado (`optimiza-tokens` midió 145 lecturas al mes). La rotación no mueve `mide:contexto`
  (la bitácora no entra en el prefijo): baja lo que cuesta abrirla, un 56 % el archivo vigente.

## Medición antes y después (el mismo comando, `npm run mide:contexto`)

| | antes (`51e9c3bf`) | después |
|---|---|---|
| `CLAUDE.md` expandido | 6 653 (83 % de 8 000) | 6 245 (78 %) |
| `.claude/memory/MEMORY.md` | 1 150 | 1 150 |
| descripciones de 32 skills | 4 331 | 4 331 |
| **TOTAL que se paga en cada sesión** | **12 134 (97 % de 12 500)** | **11 726 (94 %)** |
| `GEMINI.md` (espejo) | 6 106 | 5 697 |
| suma de las rules | 5 821 | 5 821 |
| árbol de decisión de `AGENTS.md` (caracteres) | 9 779 | 8 291 |
| `BITACORA-CDC.md` (bytes) | 608 104 | 268 524 |

Tokens o200k estimados (3,644 caracteres por token, el método del gate). En tokens de Claude son ~×1,48 (CDC-3):
unos 600 menos en cada sesión.

## Regresión capa A (`npm run regresion`)

```
antes:   C2 capa A (contratos): 199/199 en verde — promovible.
después: C2 capa A (contratos): 199/199 en verde — promovible.
```

## Verificaciones (después del cambio)

```
npm run verifica:gates      Manifiesto de gates coherente: 12 comprobaciones en verde.
npm run verify:gobernanza   Gobernanza cableada: 179/179 comprobaciones en verde.
npm run typecheck           tsc --noEmit, sin errores
npm run revisa:readmes      44 en alcance · 44 conformes · 0 no conformes
npm run verifica:generados  17 artefactos declarados (GEMINI.md e INVENTARIO.md coinciden con su fuente)
npm run verifica:inventario 364 unidades con asiento, 0 NUEVO, 0 HUERFANO, 0 AMBIGUO
npm run audita:fugas        Todo eco esta declarado.
```

`audita:secretos` da hoy un hallazgo que **no es de este cambio**: `evidencia.manifest.json`, de la rama del almacén
de evidencia, lleva un hex de 64 sin prefijo. Los 22 archivos de esta rama se pasaron por su mismo patrón: ninguno.

## No-pérdida: las siembras

En memoria (las corre `verify:gobernanza` en cada pasada, 6b-bis): 11 de 11 se comportan como deben. En verde los dos
controles (sin tocar nada; una entrada nueva al final). En rojo: borrar una entrada rotada, editar un byte de una
rotada, borrar el archivo rotado, editar o borrar una entrada vigente anterior a la rotación, devolver una rotada a
la vigente, un rotado que el índice no nombra, el índice de la vigente editado a mano y borrar `indice.json`.

En disco, sobre la bitácora real, con `npm run verify:gobernanza` y restaurando después (huellas iguales y 179/179):

```
siembra 1, borrar la entrada rotada «2026-08-25 — la imprenta de CLIs: tercera palanca…»:
  ✗ la bitacora CDC rotada conserva todas sus entradas, byte a byte (huellas de …/bitacora-cdc/indice.json)
    ↳ 2026-trimestre-3.md cambio desde la rotacion (huella distinta): un rotado es inmutable
      | 2026-trimestre-3.md: 125 entradas, el indice dice 126 | las 180 entradas que habia al rotar…   -> exit 1
siembra 2, editar un byte de una entrada rotada («adopción» -> «adopcion»):
    ↳ … cambio desde la rotacion (huella distinta) | las 180 entradas que habia al rotar el 2026-11-24
      ya no son los mismos bytes en el mismo orden                                                    -> exit 1
siembra 3, editar una entrada vigente que ya existía al rotar:
    ↳ las 180 entradas que habia al rotar el 2026-11-24 ya no son los mismos bytes en el mismo orden  -> exit 1
restaurado: huellas iguales a las de antes · Gobernanza cableada: 179/179                             -> exit 0
```

Y la identidad, comprobada fuera de la librería (Python, sobre los bytes): la secuencia original de
`git show optimiza/repo:.claude/gobernanza/BITACORA-CDC.md` y la concatenación rotadas + vigentes tienen 180
entradas, 606 506 bytes y la misma huella `sha256:63ec3b6d…`, la que guarda `indice.json`.

## Simulacro de `revisaFirmas` (3 casos)

`node scripts/gobernanza/simulacro-firmas.mjs --ref optimiza/repo` (medición, no gate: todo en memoria):

```
Simulacro de revisaFirmas sobre la bitacora rotada (antes: optimiza/repo; propuesta: docs/goals/optimiza-repo-cdc-contexto.md)

Caso 1 — la bitacora de antes frente a la rotada leida entera
  antes:   180 entradas · 170 firmadas · sin firma 0 · casilla vacia 0
  rotada:  180 entradas · 170 firmadas · sin firma 0 · casilla vacia 0
  identica byte a byte: si (608104 y 608104 bytes)
  ✓ mismos sinFirma, mismas casillaVacia, mismo total y mismas firmadas

Caso 2 — rotada + la propuesta pegada al final con una firma con forma de nombre
  181 entradas · 171 firmadas · sin firma 0 · casilla vacia 0
  ✓ 0 sin firma nuevas (0) y 0 casillas vacias nuevas
  ✓ una entrada mas, y firmada
  ✓ la no-perdida sigue en verde al anadir al final (0 fallos)

Caso 3 — rotada + la misma propuesta con un hueco en «Aprobado por» en vez de un nombre
  181 entradas · 170 firmadas · sin firma 1 · casilla vacia 0
  sin firma nueva: 2026-11-24 — «contexto fijo» (goal optimiza-repo): el árbol de decisión sin lo descriptivo
  ✓ exactamente 1 sin firma nueva: 6b la pondria en rojo

✓ Los tres casos dan lo esperado.
```

## Cómo se compone con los borradores de `optimiza-tokens`

- **CDC-4** reescribe la viñeta «Cache de prefijo» de «Reglas de Codigo» y añade otra detrás. Este cambio no toca
  esa sección: su diff se aplica tal cual. Con él, el total quedaría en ~11 840 (95 %).
- **La cifra de caché** («la décima parte») no se toca aquí. La página oficial
  (https://platform.claude.com/docs/en/build-with-claude/prompt-caching, leída el 2026-11-24) dice 0,1× en general
  y 0,05× para Opus 5.5 y Sonnet 5.5: si se precisa, que lo haga el CDC-4, que ya edita esa viñeta, sin cambiar el
  sentido («la décima parte o menos»).
- **CDC-3** toca `package.json`, `.claude/gates.json`, `calibracion` del presupuesto y una línea en los README. Aquí el
  presupuesto cambia en `niveles.siempre` (otra región) y los README solo en la línea de la cifra del verificador: a
  lo sumo un conflicto textual de una línea, ninguno de sentido. Su `git mv` de `docs/goals/optimiza-tokens-lee.mjs`
  arrastra la línea que cambia aquí.
- Otras ramas del goal que sumen comprobaciones a `verify:gobernanza` moverán también la cifra 179: al juntarlas manda
  la cifra que imprima el verificador.

## Riesgo: qué podría dejar de disparar

1. **Una regla escondida en lo descriptivo.** Revisado frase por frase (tabla). Lo más cercano a regla que salió es
   «el proyecto declara qué complementos lee» (el detalle de «los esquemas se REGISTRAN», que sigue) y «enrutar fuera
   del motor es el único ahorro» (una medición). Si la capa B muestra que un agente codifica un esquema o manda todo
   al motor, esas dos frases vuelven inline.
2. **El enrutado.** Lo que el agente necesita para llegar a la herramienta (disparadores, ruta, «Que hace: su README»)
   se queda. Lo que cambia es que el detalle se lee al abrir el README, no antes.
3. **Alguien que lea solo la vigente.** Los lectores en código pasan por `lib/bitacora.mjs`; el índice de la cabecera
   lo dice; un `grep -r` en `.claude/gobernanza/` encuentra lo rotado. Queda el riesgo de quien busque un título viejo
   solo en `BITACORA-CDC.md`.
4. **Lo añadido después de rotar** no tiene huella hasta la rotación siguiente; hoy ninguna entrada la tiene.
5. **Una tensión que no resuelve este CDC**: `tools/extractor-documental/README.md` da por cerradas las tareas de los
   umbrales («no se fija umbral; `revisionHumana` sale de la evidencia»), y `AGENTS.md` sigue diciendo que los umbrales
   son obligatorios. Se deja como estaba (cambiarlo cambiaría el sentido); lo decide el laboratorio.

La capa B **sí toca**: cambia lo que el agente lee en cada sesión. La corre otra sesión en frío; aquí solo se corrió la
capa A (`npm run regresion -- --trampa` no se ejecutó).

## Entrada de bitácora propuesta

Se pega al final de `.claude/gobernanza/BITACORA-CDC.md` al firmar, con la fecha y la firma escritas por el laboratorio.

```markdown
### AAAA-MM-DD — «contexto fijo» (goal optimiza-repo): el árbol de decisión sin lo descriptivo y la bitácora rotada con índice — radio: prompt de sistema (AGENTS.md, GEMINI.md), registro de gobernanza y verificador
- **Cambio** (rama `optimiza/contexto`, sobre `51e9c3bf`; diff, tabla de reglas y simulacro en `docs/goals/optimiza-repo-cdc-contexto.md`):
  1. `AGENTS.md` y su espejo `GEMINI.md`: cinco ramas del árbol de decisión (A2A, extractor documental, grafo de
     conocimiento, bucle de voz, crear herramienta) pierden lo que solo describe; el texto original va al README de
     cada herramienta. Las 29 frases que obligan siguen inline (tabla frase → línea).
  2. `BITACORA-CDC.md` rotada: las 126 entradas del 2026-08-23 al 2026-09-30 se mueven byte a byte a
     `bitacora-cdc/2026-trimestre-3.md`; la vigente queda con cabecera, modelo pineado, formato, índice y las 54 del
     trimestre en curso. Huellas en `bitacora-cdc/indice.json`.
  3. `scripts/lib/bitacora.mjs` (bitácora completa, no-pérdida, rotación) y `scripts/gobernanza/rota-bitacora.mjs`;
     lectores reapuntados: `verify:gobernanza` 6, 6b y 6b-bis (nueva), `verifica-routing` y el analista
     (`verifica-evidencia`). `vigila-versiones` NO se reapunta: se copia suelto a los proyectos consumidores (lo
     prueba `tools/conocimiento`, RF-16) y la fila «Agente de la fábrica» que lee sigue en la cabecera del vigente.
- **Motivo**: el contexto fijo iba al 97 % del tope (12 134 de 12 500) con el CDC-4 de optimiza-tokens por entrar, y la
  bitácora pesaba 608 104 bytes y se abre en cada firma.
- **Medición**: `mide:contexto` 12 134 → 11 726 tokens (`CLAUDE.md` expandido 6 653 → 6 245; `GEMINI.md` 6 106 → 5 697).
  Bitácora vigente 608 104 → 268 524 bytes; la completa, idéntica byte a byte a la de `51e9c3bf`.
- **Regresión**: capa A 199/199 antes y después; `verify:gobernanza` 179/179; simulacro de `revisaFirmas` en 3 casos
  como se esperaba; 11 siembras de no-pérdida en memoria y 3 en disco, todas en rojo.
- **Riesgo**: que una regla que vivía en lo descriptivo deje de disparar (revisado frase por frase) y que alguien lea
  solo la vigente (los lectores en código pasan por la librería).
- **Gate aplicado** (lo que falta lo marca el laboratorio al firmar):
  - diff revisado: lo marca el laboratorio;
  - regresión capa A ☑ 199/199 antes y después;
  - capa B: sí toca; la corre otra sesión en frío y su resultado lo anota el laboratorio;
  - `taskset -c 0-3 npm run validate` tras el commit ☑ (en worktree con `npm ci`; salida en el reporte del goal);
  - aprobación humana ☐ (la marca el laboratorio al firmar);
  - pineo ☑ (sin modelo ni dependencia nueva).
- **Aprobado por**:
```
