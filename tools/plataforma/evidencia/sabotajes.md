| # | Control | Sabotaje | El control lo paró | Detalle |
|---|---|---|---|---|
| 1 | L1 contrato | descripción de oraculo_preguntar editada a mano en el tools/list | ✓ rojo | oraculo_preguntar.description |
| 2 | L3 firma | un byte de más en oraculo-1.6.0.tgz del registro | ✓ rojo | artefacto: oraculo-1.6.0.tgz no es el que fija el manifiesto firmado |
| 3 | L3 firma | release.json editado después de firmar | ✓ rojo | firma: la firma no corresponde al contenido |
| 4 | L3 firma | release firmado con una llave fuera del ancla | ✓ rojo | la llave que firmó no está en el ancla |
| 5 | L3 firma | canal que vuelve a una versión más vieja que la instalada | ✓ rojo | 1.0.0 no es posterior al instalado 1.1.0: nunca hacia atrás |
| 6 | L3 firma | puntero de canal congelado (caducado) | ✓ rojo | el puntero de estable caducó el 2026-11-20T12:54:31.347Z: un canal congelado no se sigue |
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
| 22 | L13 simulacro | un archivo cambiado en el respaldo restaurado | ✓ rojo | la huella del árbol cambia |
| 23 | Presupuesto | llamar al modelo sin fila de presupuesto | ✓ rojo | sin fila de presupuesto para t-x/agente: no se llama al modelo |
| 24 | Presupuesto | llamar con el presupuesto agotado | ✓ rojo | el presupuesto de t/a no alcanza |
| 25 | Error budget | estado de celda falsificado (sin firma) que dice «no congelada» | ✓ rojo | estado de celda sin firma válida (la firma no corresponde al contenido): ante la duda, congelada |
| 26 | C4 reporte | un motivo libre con la cifra de una dorada en el reporte saliente | ✓ rojo | el reporte lleva solo nombres de pasos |
| 27 | L8 MCP vivo | MCP remoto sin token | ✓ rojo | HTTP 401 |
| 28 | L8 MCP vivo | dirección llama a oraculo_sql | ✓ rojo | {"code":-32602,"message":"herramienta desconocida: oraculo_sql"} |
| 29 | L11 A2A vivo | A2A sin credencial | ✓ rojo | HTTP 401 |

29/29 sabotajes en rojo
