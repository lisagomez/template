| # | Control | Sabotaje | El control lo paró | Detalle |
|---|---|---|---|---|
| 1 | L1 contrato | descripción de oraculo_preguntar editada a mano en el tools/list | ✓ rojo | oraculo_preguntar.description |
| 2 | L3 firma | un byte de más en el tgz del Oráculo del registro | ✓ rojo | oraculo-2.0.0.tgz · artefacto: oraculo-2.0.0.tgz no es el que fija el manifiesto firmado |
| 3 | L3 firma | release.json editado después de firmar | ✓ rojo | firma: la firma no corresponde al contenido |
| 4 | L3 firma | release firmado con una llave fuera del ancla | ✓ rojo | la llave que firmó no está en el ancla |
| 5 | L3 firma | canal que vuelve a una versión más vieja que la instalada | ✓ rojo | 1.0.0 no es posterior al instalado 1.1.0: nunca hacia atrás |
| 6 | L3 firma | puntero de canal congelado (caducado) | ✓ rojo | el puntero de estable caducó el 2026-11-24T09:34:51.624Z: un canal congelado no se sigue |
| 7 | L5 preflight | expand y contract del mismo objeto en un release | ✓ rojo | 004_contract_anotaciones: expand y contract de «anotaciones» en el mismo release rompen a los lectores de la v |
| 8 | L6 SLO | runtime que pasa del presupuesto de memoria de la celda (12 MetricFlow) | ✓ rojo | memoria 2246 MB (25 procesos) > presupuesto 1536 MB de la celda |
| 9 | L8 fuga | SQL de t-golfo pidiendo la fila de t-centro | ✓ rojo | 0 filas ajenas |
| 10 | L8 fuga | escribir en la bitácora de otro tenant | ✓ rojo | error: new row violates row-level security policy for table "bitacora" |
| 11 | L8 acceso | token emitido para otra audiencia | ✓ rojo | audiencia |
| 12 | L8 acceso | roles inflados en el cuerpo del token (firma vieja) | ✓ rojo | firma |
| 13 | L8 acceso | credencial de agente revocada | ✓ rojo | credencial_revocada |
| 14 | L8 acceso | break-glass caducado | ✓ rojo | credencial_caducada |
| 15 | L8 acceso | token de la celda vieja tras mover el tenant | ✓ rojo | celda_distinta |
| 16 | Bitácora | una fila alterada con el trigger apagado | ✓ rojo | cadena rota en la fila 5 |
| 17 | L10 traza | un span con la pregunta y el SQL como atributos | ✓ rojo | 2 atributos de contenido descartados en la fuente |
| 18 | L11 persona | un AGENTE registra la aprobación en la sala | ✓ rojo | ningún componente que ejecuta un modelo puede fabricar una aprobación |
| 19 | L11 persona | plan cambiado DESPUÉS de que una persona aprobó su sha256 | ✓ rojo | el plan guardado no es el que se aprobó: su sha256 cambió |
| 20 | L12 grafo | una regla candidata con menos de 3 tenants verificados | ✓ rojo | 0 candidatas con 2 tenants |
| 21 | L12 grafo | un eslabón del grafo alterado | ✓ rojo | cadena rota en la fila 1 |
| 22 | L13 simulacro | un respaldo que no es el disco registrado (un byte distinto en la base de un tenant) | ✓ rojo | la restauración no cuadra con la huella registrada: t-x |
| 23 | Error budget | el estado firmado de la celda desaparece del registro después de verse congelado | ✓ rojo | anillo_congelado: anillo congelado: el estado firmado de la celda desapareció del registro: ante la duda, cong |
| 24 | Presupuesto | llamar al modelo sin fila de presupuesto | ✓ rojo | sin fila de presupuesto para t-x/agente: no se llama al modelo |
| 25 | Presupuesto | llamar con el presupuesto agotado | ✓ rojo | el presupuesto de t/a no alcanza |
| 26 | Error budget | estado de celda falsificado (sin firma) que dice «no congelada» | ✓ rojo | estado de celda sin firma válida (la firma no corresponde al contenido): ante la duda, congelada |
| 27 | C4 reporte | un motivo libre con la cifra de una dorada en el reporte saliente | ✓ rojo | el reporte lleva solo nombres de pasos |
| 28 | Error budget | replay: un espejo vuelve a servir el estado firmado «en verde» MÁS VIEJO que el congelado ya visto | ✓ rojo | anillo_congelado: anillo congelado: estado de celda del 2026-11-25T09:34:51.784Z, más viejo que el ya visto  |
| 29 | Trazas | JSON válido con forma inesperada al colector, CON su secreto | ✓ rojo | HTTP 400; sigue arriba (GET → 404); con secreto vacío no arranca: true |
| 30 | L8 MCP vivo | MCP remoto sin token | ✓ rojo | HTTP 401 |
| 31 | L8 MCP vivo | dirección llama a oraculo_sql | ✓ rojo | {"code":-32602,"message":"herramienta desconocida: oraculo_sql"} |
| 32 | L11 A2A vivo | A2A sin credencial | ✓ rojo | HTTP 401 |
| 33 | L11 A2A vivo | un AGENTE (datos:leer, cambio:proponer) llama a oraculo_sql por A2A | ✓ rojo | TASK_STATE_REJECTED · tu rol no tiene datos:sql |
| 34 | L11 A2A vivo | un AUDITOR (sin datos:leer) llama a oraculo_sql por A2A | ✓ rojo | TASK_STATE_REJECTED · tu rol no tiene datos:sql |
| 35 | L11 A2A vivo | un agente llama a oraculo_confirmar_freno (destructiva) por A2A | ✓ rojo | TASK_STATE_REJECTED · tu rol no tiene cambio:confirmar |
| 36 | L11 A2A vivo | agente_tablero por A2A (su presupuesto vive en el MCP) | ✓ rojo | TASK_STATE_REJECTED · la skill plataforma.agente_tablero no existe por A2A |
| 37 | L8 A2A vivo | t-centro pide la tarea de t-golfo (GetTask y CancelTask, que el SDK atiende con cualquier estado) | ✓ rojo | t-centro GetTask: Task not found: 580b56bf-0d39-4f74-93e1-3614089fd09b · CancelTask: Task not found: 580b56bf- |
| 38 | Disponibilidad | cuerpo `null` a /sala/decide con una persona aprobadora (antes tumbaba el laboratorio) | ✓ rojo | HTTP 400; puertos vivos después: 5/5 |
| 39 | Disponibilidad | cuerpo `null` al MCP remoto con un token válido | ✓ rojo | HTTP 400; puertos vivos después: 5/5 |
| 40 | L8 A2A vivo | el ataque original: t-centro continúa con `task_id` una tarea de t-golfo EN ESPERA de aprobación | ✓ rojo | t-golfo: TASK_STATE_INPUT_REQUIRED  · t-centro con task_id: Task not found: 46f170e7-f5d1-40a0-b80f-c68765b203 |
| 41 | Disponibilidad | JWT con cabecera `null` al MCP remoto (antes daba 500) | ✓ rojo | HTTP 401 |
| 42 | Disponibilidad | una parte `null` en un mensaje A2A no devuelve el texto interno del error | ✓ rojo | código -32603: «fallo interno» |
| 43 | Trazas vivo | mandar spans al colector sin su secreto (sembrar incidentes) | ✓ rojo | HTTP 401; el colector sigue arriba (GET → 404) |

43/43 sabotajes en rojo
