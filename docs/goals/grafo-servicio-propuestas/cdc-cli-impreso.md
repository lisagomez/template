# Propuesta de CDC: el CLI impreso del grafo

### 2026-12-16 — imprenta: `grafo-pp-cli` impreso desde el OpenAPI vivo — radio: superficie de herramientas del agente

- **Cambio propuesto** (nada aplicado en `.claude/`):
  - asiento en `.claude/imprenta/manifiesto.json`:
    ```json
    { "servicio": "grafo", "slug": "grafo", "skill": "grafo-cli", "estado": "cli-impreso",
      "fuente_de_verdad": "http://grafo:3000/openapi.json (grafo 3.0.0, 10 rutas, HTTPBearer)",
      "vertical": "negocio y clientes (cada una con su token: GRAFO_HTTPBEARER)",
      "gate": "evalua escribe en la bitácora de la vertical; el resto es de solo lectura (mcp:read-only)",
      "press_version": "cli-printing-press 4.31.1", "grado": "A (90/100)",
      "nota": "shipcheck PASS 7/7, live_api_verification 10/10; aceptación en vivo de la fase 5 PASS (94/94); ver f7c-cli-shipcheck.log" }
    ```
  - una skill `grafo-cli` (la `SKILL.md` que generó la imprenta en `~/printing-press/library/grafo/SKILL.md`, revisada).
- **Motivo**: el laboratorio pidió los CLI impresos (decisión 1). Imprimir un CLI cambia la superficie de herramientas del
  agente: es un CDC (C1), no una decisión del agente.
- **Medido** (`f7-cli.log`): scorecard **A, 90/100**; `verify` en modo **live** PASS contra el grafo; dogfood contra la API
  real (una evaluación interna sin fuente, una fiscal con fuente, 401 tipado sin token); `mcp:read-only` en cada comando
  de lectura y en `reproduccion`, que no escribe; `evalua` no, porque escribe en la bitácora.
- **Medido en vivo** (`f7c-cli-shipcheck.log`): `shipcheck` PASS 7/7, con `live_api_verification` 10/10. La matriz de la
  fase 5 (`dogfood --live --level full`) da PASS 94/94. El CLI se regeneró con su manifiesto (`run_id` del manuscrito),
  y `govulncheck@v1.3.0` sale limpio con Go 1.26.12.
- **Gate aplicado**: diff visible ☐ · regresión ☐ · aprobación humana ☐ · pineo ☑ (go 1.26.12 en el `go.mod`: corrige 3
  vulnerabilidades de la librería estándar que la imprenta halló en 1.26.11).
- **Aprobado por**:
