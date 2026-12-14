# Plataforma t25 — propuestas para el laboratorio (nada de lo que queda aquí está firmado)

Borradores que el goal `plataforma-t25` deja listos para decidir. Ninguno entra a un registro de gobernanza: las
entradas se pegan en `BITACORA-CDC.md`, `REGISTRO-RIESGO.md` o una AISIA solo cuando el laboratorio las firma, y en
ese momento se borra el borrador (aprendizaje del 2026-09-20: una entrada con «pendiente» dentro tumba el gate).

| Archivo | Qué decide el laboratorio |
|---|---|
| `cdc-propuestas.md` | Cinco cambios con su radio (dos ya firmados el 2026-11-22 y en `BITACORA-CDC.md`: el contrato del Oráculo y, reescrito, su registro en `generados`): la plataforma en el `validate` (cerrado sin entrada: no es CDC), Cloudflare como borde (decidido con sintéticos el 2026-11-28; su AISIA, firmada, vive en `.claude/gobernanza/AISIA-borde-cloudflare.md`), la llave real de releases, publicar el MCP remoto y el A2A, el runtime y los modelos dentro del release |
| `c3-modelo-amenazas.md` | El modelo de amenazas de cada superficie nueva (MCP remoto, A2A, web, IdP, sync y registro, puerta). El del borde va firmado con su AISIA |
| `aisia-plataforma-agentes.md` | La AISIA de lo que deciden los agentes de la plataforma sobre terceros (`agente_tablero`, `aplicar_solucion`) |
| `decision-tree.md` | La entrada propuesta para el decision tree de `AGENTS.md` (este goal no lo toca) |
| `decision-tree-alta-cliente.md` | La entrada propuesta para el alta de un cliente por su contexto (skill `alta-cliente` + `derivaIndice`); este goal tampoco toca `AGENTS.md` |
| `regla-candidata-reconstruye-indice-1.md` | La primera regla candidata que sacó el grafo de soluciones (3 tenants verificados) |
| `push-y-pr.md` | El texto del PR, para que el laboratorio lo abra (el push y el PR no los hace el agente) |
