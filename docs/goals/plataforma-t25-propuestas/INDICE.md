# Plataforma t25 — propuestas para el laboratorio (nada de lo que queda aquí está firmado)

Borradores que el goal `plataforma-t25` deja listos para decidir. Ninguno entra a un registro de gobernanza: las
entradas se pegan en `BITACORA-CDC.md`, `REGISTRO-RIESGO.md` o una AISIA solo cuando el laboratorio las firma, y en
ese momento se borra el borrador (aprendizaje del 2026-09-20: una entrada con «pendiente» dentro tumba el gate).

| Archivo | Qué decide el laboratorio |
|---|---|
| `cdc-propuestas.md` | Cinco cambios con su radio (dos ya firmados el 2026-11-22 y en `BITACORA-CDC.md`: el contrato del Oráculo y, reescrito, su registro en `generados`): la plataforma en el `validate` (cerrado sin entrada: no es CDC), Cloudflare en el golden path, la llave real de releases, publicar el MCP remoto y el A2A, el runtime y los modelos dentro del release |
| `c3-modelo-amenazas.md` | El modelo de amenazas de cada superficie nueva (MCP remoto, A2A, web, IdP, sync y registro, puerta, borde) |
| `aisia-modo-cloudflare.md` | La AISIA del modo `cloudflare` del Oráculo y del borde (Time Travel de 30 días, residencia, credencial de cuenta) |
| `aisia-plataforma-agentes.md` | La AISIA de lo que deciden los agentes de la plataforma sobre terceros (`agente_tablero`, `aplicar_solucion`) |
| `decision-tree.md` | La entrada propuesta para el decision tree de `AGENTS.md` (este goal no lo toca) |
| `regla-candidata-reconstruye-indice-1.md` | La primera regla candidata que sacó el grafo de soluciones (3 tenants verificados) |
| `riesgo-4-tareas-a2a.md` | La entrada de `REGISTRO-RIESGO.md` para aceptar las tareas A2A en memoria (vía b de la fase 10 del PRP-020, elegida el 2026-11-24), con la medida que la sostiene |
| `push-y-pr.md` | El texto del PR, para que el laboratorio lo abra (el push y el PR no los hace el agente) |
