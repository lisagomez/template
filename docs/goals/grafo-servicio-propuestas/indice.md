# Propuestas sin firmar del goal grafo-servicio

Nada de esto está en `BITACORA-CDC.md`, `REGISTRO-RIESGO.md` ni `gates.json`. Cada archivo es una entrada redactada
para que el laboratorio la lea, la corrija y, si la firma, la pegue en su registro y borre la propuesta. El agente no
firma nada.

El incidente de las claves de prueba ya no está aquí: el laboratorio dio el visto bueno el 2026-12-16 y entró
en `.claude/gobernanza/INCIDENTES.md`, **abierto**. Su cierre (caso C2, aprendizaje y gate) son CDC pendientes.

| Propuesta | Qué decide el laboratorio |
|---|---|
| `cdc-pin-y-generados.md` | El pin del grafo (0.2.0/17 → 0.4.0/19): redactada, simulada y lista para firmar |
| `cdc-gates-del-grafo.md` | `prueba:grafo` en validate, `prueba:grafo:pg` inactivo y el seed en generados (decisiones del 2026-12-17): medido con el parche aplicado, simulado y listo para firmar; el parche se aplica al anexar |
| `cdc-cli-impreso.md` | El asiento del CLI en el manifiesto, sin skill y con `evalua` en dry-run: aplicado, simulado y listo para firmar |
| `cdc-superficie-verticales.md` | Las dos herramientas MCP en las verticales (y la red de la vertical clientes del compose); Hermes en Cloudflare, previsto: aplicado, simulado y listo para firmar |
| `cdc-agents-md.md` | La rama del árbol de `AGENTS.md` que nombra el servicio (5 líneas, +118 tokens): aplicada, simulada y lista para firmar |
| ~~`cdc-documento-maestro.md`~~ | Retirada el 2026-12-17: el laboratorio decidió quedarse con `grafo/GRAFO.md`, como el ERP |
| `AISIA-grafo.md` | La AISIA del grafo con su C3 dentro (§2 bis): alcance solo sintéticos y las tres decisiones del C3, del laboratorio (2026-12-17). Se firma con su línea «Firmada por» y pasa a `.claude/gobernanza/` |
| `nota-constitucion.md` | La excepción del artículo 1, como la del ERP (decidido el 2026-12-17): lista para su línea «Firmada por»; al firmarse pasa a `grafo/docs/constitucion.md` |
| ~~`nota-identidad-hermes.md`~~ | Pasó a `grafo/docs/identidad.md` como referencia (2026-12-17): las verticales usan este grafo desde este repo |
| ~~`riesgo-migracion-superusuario.md`~~ | Retirada el 2026-12-17: el laboratorio eligió rediseñar en vez de aceptar el riesgo. La llave maestra solo está en la instalación (`f14-instalacion-sin-llave-maestra.log`) |
