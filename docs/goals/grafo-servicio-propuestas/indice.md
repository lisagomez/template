# Propuestas del goal grafo-servicio: firmadas

El laboratorio firmó el 2026-12-17 todo lo que quedaba aquí, el 2026-12-20 el CDC del CI, el 2026-12-21 la revisión 1
de la AISIA, el 2026-12-22 el CDC de la vertical clientes y el 2026-12-24 el de Hermes v1.0.8. Cada propuesta pasó a su
registro y su borrador se borró, salvo los dos que un registro firmado cita; el agente no firmó nada.

| Lo que se firmó | Dónde está ahora |
|---|---|
| El pin del grafo (0.2.0/17 → 0.4.0/19) | `.claude/gobernanza/BITACORA-CDC.md`, entrada del 2026-12-16 «grafo: el pin pasa a…» |
| El CLI impreso en el manifiesto, con `evalua` en dry-run | `BITACORA-CDC.md`, entrada del 2026-12-16 «imprenta: `grafo-pp-cli` entra…» |
| Las dos verticales de Hermes y su puente MCP | `BITACORA-CDC.md`, entrada del 2026-12-17 «Hermes: las dos verticales…» |
| La rama del árbol de `AGENTS.md` que nombra el servicio | `BITACORA-CDC.md`, entrada del 2026-12-16 «`AGENTS.md`: la rama…» |
| `prueba:grafo` en validate, `prueba:grafo:pg` inactivo y el seed en generados | `BITACORA-CDC.md`, entrada del 2026-12-17 «padrón: `prueba:grafo`…»; el parche se aplicó en el mismo commit |
| La AISIA del grafo, con su C3 dentro (§2 bis) | `.claude/gobernanza/AISIA-grafo.md` |
| La excepción del artículo 1, como la del ERP | `grafo/docs/constitucion.md` |
| uv en el CI por pip con el hash del wheel; reemplaza el paso de `astral-sh/setup-uv` del #448 | `BITACORA-CDC.md`, entrada del 2026-12-20 «CI: uv 0.13.12 por pip…» |
| El aprendizaje del incidente del 2026-12-16, en la lección de los secretos en pantalla | `BITACORA-CDC.md`, entrada del 2026-12-20 «aprendizajes de gobernanza: el incidente…» |
| Las instrucciones de las verticales de Hermes, en este repo (`hermes/verticales/`), idénticas a Hermes OS | `BITACORA-CDC.md`, entrada del 2026-12-20 «Hermes: las instrucciones de las verticales…» |
| La vertical negocio consulta el grafo solo por el puente MCP, medida con la corrida con modelo real | `BITACORA-CDC.md`, entrada del 2026-12-20 «Hermes: la vertical negocio consulta el grafo…» |
| Cada vertical alcanza solo su puente: el grafo sale de las redes de las verticales y de `interna` (opción A, medida en `f19-ruta-solo-puente.log`) | `.claude/gobernanza/AISIA-grafo.md`, revisión 1 (2026-12-21) |
| La vertical clientes consulta el grafo solo por su puente MCP, con los nombres de Hermes v1.0.8, medida con la corrida 4 | `BITACORA-CDC.md`, entrada del 2026-12-22 «Hermes: la vertical clientes consulta el grafo…» |
| Hermes v1.0.8 en las dos verticales: negocio con los nombres de esa versión y las herramientas del grafo directas, sin `tool_search`, medido con las corridas 5 y 6 | `BITACORA-CDC.md`, entrada del 2026-12-24 «Hermes v1.0.8 en las dos verticales…» |

Aquí quedan dos archivos porque un registro firmado los cita. `cdc-gates-del-grafo.patch` lo cita la entrada firmada del
padrón, y es el mismo diff que entró con ella. `red-solo-por-el-puente.md` lo cita la revisión 1 de la AISIA, y guarda
la alternativa B (exigir token también para leer), que quedó sin decidir.

El CDC de Hermes v1.0.8 depende del CDC del pin de Hermes a esa versión
(`docs/goals/hermes-v1-propuestas/cdc-hermes-v1.md`), que sigue sin firmar: sin aquel, este no se despliega.

Lo retirado antes de firmar: `cdc-documento-maestro.md` (el laboratorio se quedó con `grafo/GRAFO.md`, como el ERP) y
`riesgo-migracion-superusuario.md` (se rediseñó: la llave maestra solo está en la instalación). La nota de identidad de
Hermes pasó a `grafo/docs/identidad.md` como referencia.

El incidente de las claves de prueba (`.claude/gobernanza/INCIDENTES.md`, 2026-12-16) se cerró el 2026-12-20, con
su entrada de cierre en el mismo registro: el gate, el aprendizaje firmado y su caso de regresión corrido en frío.
