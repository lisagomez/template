# Cambios de la plataforma

## 0.4.2 — 2026-11-21 (al repetir los simulacros de §9 para el cierre)
- `mueveTenant` rechaza un origen y un destino que se pisan (la misma ruta, o una dentro de la otra): su primer paso
  borra el destino, así que borraba el tenant ANTES de copiarlo. Y si el tenant no estaba en la celda de origen, deshace
  la copia en vez de dejar el disco movido y el plano sin cambiar. Prueba con su contraprueba (sin la guarda: `ENOENT`,
  el directorio del tenant ya no existe).

## 0.4.1 — 2026-11-21 (segunda y tercera comprobación del revisor)
- Ningún manejador HTTP tumba el proceso (`aguanta`): en el laboratorio el IdP, el MCP, el A2A y la web comparten
  proceso, y un cuerpo `null` en `/sala/decide` los apagaba a los cuatro. JSON válido que no es objeto → 400.
- Un JWT con cabecera o claims que no son objeto es mal formado (401), no un 500.
- El A2A no devuelve el texto interno de una excepción (el SDK lo metía en el resultado): «fallo interno».
- La congelación también falla cerrada ante un `celda-vista.json` del formato anterior (sin `desde`) que decía
  congelada. Para salir de ahí, la plataforma publica un estado congelado nuevo y, después, el verde (README).
- El informe de preflight escribe una dorada DISTINTA con la precisión que haga visible la diferencia (pintaba
  «10.4541 | 10.4541 | ✗ DISTINTA»: el redondeo escondía 10.454084 contra 10.454098).
- Sabotajes 38 → 43: cuerpo `null` en la sala y en el MCP, el ataque original del dueño de tarea (exige «not found»),
  JWT con cabecera `null` y parte `null` en A2A.

## 0.4.0 — 2026-11-21 (revisor fresco del goal plataforma-t25)
- **A2A**: el permiso de cada herramienta se comprueba en el frente (antes el runtime confiaba en la superficie: un
  agente o un auditor llamaban a `oraculo_sql`, y `oraculo_confirmar_freno` era alcanzable). Una destructiva no la
  llama un agente: pide `aplicar_solucion` y espera a una persona. `agente_tablero` deja de ser skill A2A (solo MCP,
  donde vive su presupuesto): quitar una skill es un cambio mayor para un cliente A2A, de ahí 0.4.0.
- **A2A**: el dueño de cada tarea se exige en el almacén del SDK (con `task_id` un tenant tomaba la tarea de otro).
- El colector exige su secreto y responde 400 a un cuerpo inválido (antes, sembrar incidentes o tumbar el proceso).
- La congelación por error budget falla cerrada si el estado firmado de la celda, ya visto, desaparece.
- Los códigos de error se escriben `t25-…` (la gobernanza prohíbe «T» + dos dígitos en el árbol).

## 0.3.0 — 2026-11-21 (goal plataforma-t25)
- Operaciones de mantenimiento del runtime (lista cerrada) para los runbooks del grafo de soluciones.
- `aplicar_solucion`, solo A2A: el contrato declara `superficies`, así que el `tools/list` del MCP no cambia.

## 0.2.0 — 2026-11-21
- `agente_tablero` en el contrato de la plataforma, con el modelo pineado del release y presupuesto fail-closed.

## 0.1.0 — 2026-11-21
- Contrato único, plano de control, releases firmados, agente de sync con preflight en sombra y rollback por SLO,
  runtime por ranura, MCP por stdio, red del tenant (F1).
