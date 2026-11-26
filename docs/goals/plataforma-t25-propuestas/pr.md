## Qué trae

`tools/plataforma` (0.4.3): la plataforma de producción de Turno 25 recorrida de punta a punta en el laboratorio, con
Estudio + Oráculo y cinco tenants sintéticos. Todo en `127.0.0.1`; nada publicado ni expuesto.

- **Contrato único**: un zod por producto → `tools/list`, `--help` y Agent Card. El Oráculo 1.6.0 lee su contrato
  generado (antes, MCP escrito a mano).
- **Releases firmados** (SSH; verificación SSHSIG en Node contra un ancla fijada), registro con canales firmados y
  caducidad, SBOM y procedencia; inmutables y solo con árbol limpio.
- **Agente de sync**: preflight en sombra (dbt, MetricFlow, diff semántico, doradas contra conteo directo, contrato,
  conducta), aprobación del admin sobre la huella del informe, SLO con tráfico y rollback automático.
- **F1** en su red (compose con redes internas y una puerta), **F2** pool con IdP, MCP remoto OAuth 2.1, web por rol,
  cuotas y presupuesto fail-closed, silo por LTS, **F3** A2A con sala de aprobación humana y grafo de soluciones.
- **OTel** de punta a punta sin contenido, **§8** borde emulado (D1 por binding), **§9** operación (error budget que
  congela el anillo, mover tenant, restaurar celda, salida de Cloudflare, baja con constancia).

## Evidencia

`tools/plataforma/evidencia/` y `docs/goals/plataforma-t25-reporte.md` (decisiones, hallazgos corregidos, cómo podría
estar mal). Sabotajes: 43/43 en rojo. Revisor fresco: «sin bloqueantes y sin menores abiertos».

## Lo que decide el laboratorio

`docs/goals/plataforma-t25-propuestas/`: C3 por superficie, dos AISIA, la entrada del decision tree y la primera regla
candidata del grafo, sin firmar. De los siete CDC, el laboratorio firmó dos el 2026-11-22 (van en `BITACORA-CDC.md`:
el contrato del Oráculo, y el registro de su contrato generado en `generados` del padrón), cerró uno sin entrada (la
plataforma en el `validate`, que no es CDC) y aplazó cuatro con su condición escrita (Cloudflare en el golden path,
la llave real de releases, publicar el MCP remoto y el A2A, y la guarda del runtime y los modelos en el release).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01Xr7JdYfvMTegWQtfdrpUuU
