
### 2026-11-21 — el Oráculo 1.6.0 anuncia sus herramientas desde el contrato único de la plataforma — radio: la superficie MCP del Oráculo (el `tools/list` que ve el agente de cualquier cliente que lo tenga conectado) y la ayuda de su CLI, rama `plataforma/t25`; sin modelo, prompt de sistema, skill, ruteo ni `gates.json`

- **Cambio**:
  1. `tools/oraculo-empresarial/src/mcp.ts`: las ocho herramientas dejan de escribirse a mano y se leen de
     `src/contrato.generado.json`, que genera `tools/plataforma` desde un esquema zod (`src/contratos/oraculo.ts`).
     Mismos nombres, mismo orden, las mismas ocho.
  2. Lo que el agente del cliente ve distinto: un `title` por herramienta; `annotations` explícitas (`readOnlyHint` en
     preguntar, radiografía, SQL y reglas; `destructiveHint` en `oraculo_confirmar_freno` y
     `oraculo_sincronizar_cloudflare`; `openWorldHint: true` solo en `oraculo_sincronizar_cloudflare`, que habla con un
     servicio externo, y `false` en las demás); entradas estrictas
     (`additionalProperties: false` y `minLength: 1` en los textos obligatorios); y la descripción de
     `oraculo_sincronizar_cloudflare` suma «Saca datos del perímetro: sin decisión C4 ni AISIA, solo datos sintéticos».
  3. La ayuda del CLI suma el bloque `contrato` (producto, versión, huella con prefijo `sha256:` y el subcomando de cada
     herramienta) y anuncia `proponer` y `confirmar`, que ya existían sin anunciarse.
  4. `package.json` 1.5.0 → 1.6.0, con su entrada en `CAMBIOS.md`.
- **Por qué**: goal `docs/goals/plataforma-t25.md`. Un esquema por producto genera el MCP, el CLI y la Agent Card, y una
  superficie escrita a mano que se aparte la caza la prueba de contrato (`tools/plataforma/pruebas/contrato.ts`), que
  lee el `tools/list` del servidor corriendo y no el archivo.
- **Evidencia** (medida el 2026-11-21):
  - diff de los dos `tools/list` leídos de los servidores corriendo, `origin/main` contra la rama: 8 → 8 herramientas,
    los mismos nombres, ninguna descripción de campo distinta; los cambios son los del punto 2 y nada más;
  - **lo que el diff destapó antes de pedir la firma**, ya corregido en la fuente: la descripción del campo `pregunta`
    había perdido un ejemplo al pasar al esquema (cambio no buscado), y el generador marcaba `openWorldHint: false` en
    todas, también en la que sale a Cloudflare. El contrato gana la marca `mundoAbierto` para declararlo;
  - prueba de contrato 7/7, con su contraprueba (una descripción editada a mano da rojo); suite del Oráculo 27/27 más
    1 omitida, igual que antes;
  - capa A `npm run regresion` 199/199; `npm run validate` sobre el commit que lleva estas correcciones (en la
    conversación de la firma).
- **Lo que cuesta o queda abierto**:
  - +385 tokens en cada sesión que tenga el MCP del Oráculo conectado (de 1078 a 1463; estimado con chars/3,644, la
    calibración de `.claude/presupuesto-contexto.json`, porque el contador BPE no está instalado en el worktree).
    Desglose: anotaciones +180, entradas estrictas +103, títulos +80, descripción +20. Las anotaciones no se acortan
    omitiendo las que valen `false`: en MCP, `destructiveHint` y `openWorldHint` valen `true` cuando faltan.
  - Un cliente que mandaba campos de más ahora recibe el esquema exacto: por eso es una versión menor y no un parche.
  - Los releases del laboratorio ya publicados (hasta 1.8.0) llevan la versión anterior del contrato generado y no se
    rehacen (son inmutables); el próximo release lleva esta.
  - La capa B (casos-trampa) no la corre este agente.
- **Lo que esta entrada NO aprueba**: los otros seis borradores de `docs/goals/plataforma-t25-propuestas/` (el gate
  `verifica:contratos`, Cloudflare en el golden path, la llave real de releases, publicar el MCP remoto y el A2A, el
  runtime y los modelos dentro del release); registrar un MCP en ningún `.mcp.json`; la entrada del decision tree.
- **Gate aplicado**:
  - diff revisado ☐;
  - regresión ☐ (capa A: `npm run regresion` 199/199; capa B: decisión del laboratorio);
  - aprobación humana ☐.
- **Aprobado por**: pendiente
