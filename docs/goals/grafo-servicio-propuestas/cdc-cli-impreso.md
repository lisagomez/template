# Propuesta de CDC: el CLI impreso del grafo

Propuesta sin firmar. Es la entrada tal como va en `~/propuesta-cdc.md`; al firmarla se anexa a `BITACORA-CDC.md` y se borra este archivo.

### 2026-12-16 — imprenta: `grafo-pp-cli` entra al manifiesto, sin skill y con `evalua` en dry-run por defecto — radio: superficie de herramientas del agente (`.claude/imprenta/manifiesto.json`, un asiento nuevo) y el CLI impreso en la librería local (`~/printing-press/library/grafo`), rama `grafo/servicio-python`; sin modelo, prompt, skill, ruteo ni `gates.json`

- **Cambio**:
  1. `.claude/imprenta/manifiesto.json`: el asiento `grafo` (`cli-impreso`, `press_version` 4.31.1, `skill` vacío y
     `gate` `dry-run-por-defecto`). Con él, `audita:imprenta` deja de decir «SIN DECLARAR grafo».
  2. El CLI, fuera del repo: `evalua` y su herramienta MCP `evaluaciones_evalua` no envían nada sin `--ejecuta` (en
     MCP, `ejecuta=true`); sin él describen la petición. Más tres arreglos: `toolchain go1.26.12`, `mcp:read-only` en
     `reproduccion` y ejemplos en la ayuda de `feedback`. Los cuatro quedan registrados en `.printing-press-patches/`,
     para que una reimpresión los reaplique.
  3. `scorecard.json` en la carpeta del CLI, generado por `cli-printing-press scorecard`: de ahí lee el grado el
     auditor.
- **Por qué**: decisiones del laboratorio del 2026-12-16. Los CLI impresos del grafo; sin skill, «como se generan los
  CLI»; y, como gate de ejecución, dry-run por defecto, porque `evalua` deja un registro permanente en la bitácora de
  la vertical.
- **Evidencia** (2026-12-16, `f7c-cli-shipcheck.log` y `f7d-cli-dry-run.log`):
  - contra el grafo real, contando la bitácora de negocio: el CLI sin `--ejecuta` la deja en 0 → 0, y con él, 0 → 1
    (`deducible`, `MX-LISR-27-V`); por MCP, sin `ejecuta` 1 → 1, y con `ejecuta=true`, 1 → 2;
  - `shipcheck` PASS 7/7, `live_api_verification` 10/10 y grado A (90/100); la aceptación en vivo de la fase 5, PASS
    94/94; `gofmt`, `vet`, `build`, `test` y `govulncheck@v1.3.0` limpios con Go 1.26.12;
  - `audita:imprenta` conforme, con `grafo` en grado A parcial: `mcp_tool_design` y `mcp_surface_strategy` sin puntuar.
- **Lo que queda**: el CLI vive fuera del repo. Si se reimprime, `.printing-press-patches/` dice qué reaplicar.
- **Gate aplicado**:
  diff visible ☐
  regresión ☐ (capa A en el `validate`; para el CLI, `shipcheck` y la prueba del dry-run)
  aprobación humana ☐
  pineo ☑ (`cli-printing-press` 4.31.1, Go 1.26.12, `govulncheck` v1.3.0)
- **Aprobado por**: pendiente
