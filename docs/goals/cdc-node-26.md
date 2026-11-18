# Propuesta de CDC: la línea de Node pasa de 22 a 26

> **Estado (2026-11-18): firmada por el laboratorio (lisagomez), capa A basta.** La versión firmada es la entrada
> «2026-11-18 — Node: la línea pasa de 22 a 26…» de `.claude/gobernanza/BITACORA-CDC.md`. Este archivo ya no se borra.
>
> **Propuesta, no entrada de bitácora.** Se redacta fuera de `.claude/gobernanza/BITACORA-CDC.md` (una entrada sin
> firma tumba `verify:gobernanza`, aprendizaje del 2026-09-20). La firma la escribe el laboratorio: al firmar, la
> entrada de abajo se pega al final de la bitácora con las casillas marcadas y su línea «Aprobado por».

---

### 2026-11-18 — Node: la línea pasa de 22 a 26 en `.nvmrc`, `engines`, el CI y la imagen de la app, que queda pineada por digest — radio: el runtime de todo el repo (máquinas de desarrollo, CI e imagen de producción de la app), rama `gobernanza/node-26-cdc`, apilada sobre `herramientas/actualiza-node`; sin modelo, prompt, skill, ruteo ni `gates.json`

- **Cambio**:
  1. `.nvmrc` 22 → 26, y `engines.node` `>=22.18` → `>=26.13` (también en la raíz de `package-lock.json`).
  2. **El CI se regenera, no se edita**: `npm run proyecta:gates -- --ci github` deriva su Node del mínimo de
     `engines`, así que pasa de 22.18.0 a 26.13.0. El comentario de `scripts/lib/ci.mjs` dice el ejemplo nuevo.
  3. **La imagen de la app, pineada**: `node:22-alpine` → `node:26.13.1-alpine@sha256:6bd9ab43c0ec0190ca7b2d193906cb8b7edf6e7f4afa43ddeccd6452710bffb5`
     en sus tres etapas (digest del índice multiplataforma, consultado a Docker Hub el 2026-11-18). La etiqueta de
     antes se movía sola en cada release: producción cambiaba de Node sin diff ni regresión, el anti-patrón que C1
     ya prohíbe para el modelo y para la imagen del agente.
  4. `scripts/prepara-gate.mjs` deja de explicar el requisito por 22.18 y da como arreglo `npm run actualiza:node --
     --aplica`. El README dice la línea nueva.
- **Por qué**: la 22 se queda sin soporte el 2027-04-30 (en 163 días). La 26 es la LTS activa desde el 2026-10-28 y
  tiene soporte hasta el 2029-04-30. La 24 está en mantenimiento desde el 2026-10-20 y termina el 2028-04-30, así que
  elegirla obliga a otro salto un año antes por el mismo coste de ahora. Y una sola versión en todas partes: lo que
  prueba el CI, lo que corre la máquina y lo que corre producción, que hoy son tres cosas distintas (22.18.0, 22.23.5
  y la que traiga `node:22-alpine` el día del build).
- **Demostrado** (2026-11-18, en esta máquina):
  - `npm run actualiza:node -- --linea=26` sobre el commit de esta rama: firma de `SHASUMS256.txt.asc` de v26.13.1
    verificada con las llaves de release de Node, el tarball contra la suma firmada, y `validate` completo con
    v26.13.1 en un worktree limpio con su propio `npm ci`: **38/38 en verde, 0 rojos** (16 min), con la regresión
    capa A **199/199**. El mismo `validate` con v22.23.5 en la rama de `actualiza:node`: 38/38;
  - **la imagen de la app**: `docker build` del `Dockerfile` de esta rama (builder clásico, sin buildx), con valores
    de ejemplo en las `NEXT_PUBLIC_*`: construye, pesa 117 MB y su `node --version` es v26.13.1. Arrancada, Next.js
    16.3.4 queda listo y `/` responde **200** a los 2 s. La imagen y sus capas de prueba se borraron después;
  - el CI regenerado coincide con la proyección (lo comprueba `verifica:gates` dentro de `validate`).
- **Cómo llega a cada sitio al mergear**:
  - **máquinas de desarrollo**: `prepara-gate` corta el typecheck y el build con un Node por debajo de 26.13 y da el
    arreglo. `npm run actualiza:node -- --aplica` sigue al `.nvmrc`: instala la 26, corre `validate` con ella y solo en
    verde la pone. En esta máquina, la 22.23.5 queda como anterior (`--revierte`);
  - **CI**: en el primer PR después del merge;
  - **producción**: en el siguiente `npm run deploy`, que reconstruye la imagen.
- **Lo que cuesta o queda abierto**:
  - **Las cuatro imágenes de servicio siguen en 22**: `tools/dictado/servicio`, `tools/extractor-documental/servicio`,
    `scripts/laboratorio-alojado` e `infra/cerebro-personal`. Comparten la base `node:22.23.2-bookworm-slim` pineada
    por digest (ya existe la 22.23.5). Son contenedores aparte y no chocan con la app en 26, pero cada una pide su
    build y su medición (OCR, ASR), así que cada una va en su CDC. Tienen hasta el 2027-04-30.
  - **Los `engines` de `tools/`** siguen prometiendo `>=22.18` (y algunas `>=20`) a quien las instale; desde este
    cambio nada las prueba en 22. Se decide al empaquetar cada una.
  - **El npm de la 26 (11.20.0) avisa de tres scripts de instalación** sin revisar: `esbuild` 0.28.2, `protobufjs`
    7.6.6 y `unrs-resolver` 1.12.2. Con `strict-allow-scripts` en `false`, que es lo que trae, **corren igual** («running
    with a notice», según su propia documentación), así que hoy no cambia lo que se instala. Si un npm futuro lo pone
    estricto, el `npm ci` falla con esos tres. Declarar `allowScripts` en `package.json` es otra decisión, de cadena de
    suministro, que esta entrada no toma.
  - **`@types/node` sigue en `^22`**, a propósito: el typecheck para quien use una API que solo existe en 26.
  - **Pinear por digest pide mantenerlo**: cada parche de la 26 trae un digest nuevo, y hoy nada vigila las bases de
    los Dockerfile (`vigila:versiones` mira npm y MCP; `actualiza:node`, la máquina). Hasta que algo lo vigile, se
    revisa al correr `actualiza:node`, que dice la última de la línea.
  - **Coste**: ninguno en contexto. El salto de la máquina descarga unos 30 MB y ocupa unos 200 MB en
    `~/.local/node`.
- **Lo que esta entrada NO aprueba**: mover las imágenes de servicio; subir `@types/node`; los `engines` de `tools/`;
  otra línea mayor; dejar puesta la 26 en una máquina sin el `validate` en verde que exige `actualiza:node`.
- **Gate aplicado**:
  - diff revisado ☐ (en el chat: el diff completo, 8 archivos);
  - regresión ☐: capa A 199/199 y `validate` 38/38 con Node 26.13.1;
  - capa B: decide el laboratorio (no cambia skills, prompts ni modelo): «capa A basta» o sesiones frías aparte;
  - aprobación humana ☐.
