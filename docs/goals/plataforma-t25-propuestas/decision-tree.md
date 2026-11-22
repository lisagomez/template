# Entrada propuesta para el decision tree de `AGENTS.md` (no aplicada: este goal no toca `AGENTS.md`)

```
├── "Llevar un producto a clientes" / "release" / "actualizar a un cliente" / "multitenant" / "tenant"
|   "rollback" / "canal estable" / "preflight" / "en la red del cliente" / "MCP remoto con OAuth"
|       → Herramienta YA CONSTRUIDA (laboratorio): `tools/plataforma/` · Que hace: su README ·
|         recorrido medido: `docs/goals/plataforma-t25.md` + `tools/plataforma/evidencia/`
|         Un producto entra con su CONTRATO (zod → MCP, CLI, Agent Card): lo que no está en el contrato no existe
|         Un release sale FIRMADO; el tenant lo verifica contra su ancla, corre el preflight en sombra (doradas
|         contra un conteo directo) y aplica SOLO con la aprobación de su admin sobre ESE informe; el SLO revierte
|         Publicar el MCP remoto o el A2A, una cuenta de Cloudflare o la llave real de releases: CDC + C3 + C4
```

Va como CDC (C1) porque cambia el enrutado del agente; las reglas que lo hacen cumplir ya están en el código y en sus
pruebas, no solo aquí.
