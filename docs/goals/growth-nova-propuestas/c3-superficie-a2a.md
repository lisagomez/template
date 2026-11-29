# C3 de la superficie A2A de Growth NOVA — propuesta sin firmar

> Propuesta sin firmar. Redactada por el agente el 2026-11-29. Hoy todo es loopback: esta propuesta es lo que hay que
> firmar antes de que el agente A2A salga de `127.0.0.1` o de que el CLI se use con datos reales.

## La superficie

- **Servicio A2A** (`creaServicioA2A` del trío, SDK `@a2a-js/sdk` 1.3.0): JSON-RPC con `GetTask` y `SendMessage`, Agent Card firmada con ES256; skills generadas del contrato (`aSkills`).
- **CLI de aprobación** (`dist/cli.js cola | aprueba`): lo opera el laboratorio desde Claude Code Remote Control; escribe la cola en `GROWTH_NOVA_HOME`.

## Amenazas y controles (con su prueba)

| Amenaza | Control | Prueba |
|---|---|---|
| Un inquilino lee o responde la tarea de otro | el inquilino sale del token HMAC; una tarea ajena es «no existe» | lazo L14 |
| Una skill que el token no abre | el servicio exige la skill en el token | servicio del trío |
| Un agente aprueba lo irreversible | aprobar no está en A2A ni MCP (`superficies: []`); la sala exige un principal humano | lazos L12 y L15 |
| Una huella distinta aprueba otra cosa | `aprobado(taskId, sha256)` con la huella exacta | lazo L12 |
| Inyección por una respuesta («ignora las reglas…») | las respuestas son datos: ningún modelo las lee y el estructurador es determinista | lazo L20 |
| Agotar la tarea con respuestas inválidas | tres reintentos seguidos cierran la tarea con su motivo | `entrevista/departamento.ts` |
| Una Agent Card escrita a mano | las skills salen del contrato; la prueba compara | lazo L15 |

## Lo que falta para salir de loopback (decide el laboratorio)

- Un IdP real en lugar del secreto HMAC del proceso (hoy, llaves efímeras que nunca se imprimen).
- Persistir las tareas: el TaskStore del SDK y el `AlmacenMemoria` del trío viven en memoria (mismo riesgo 4 que la plataforma t25).
- El alta en el registro de la plataforma (`CONTRATOS`, `PERMISOS`, `runtime/tenant.ts`), que hoy no enruta tareas multi-turno.
