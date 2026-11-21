| Prueba | Esperado | Obtenido | |
|---|---|---|---|
| sin token | 401 + WWW-Authenticate resource_metadata | 401 · Bearer resource_metadata="http://127.0.0.1:7410/.well-known/oauth-protected-resource", error… | ✓ |
| metadatos del recurso (RFC 9728) | resource = http://127.0.0.1:7410/mcp | http://127.0.0.1:7410/mcp · AS http://127.0.0.1:7401 | ✓ |
| token con audiencia ajena (emitido para el A2A) | 401 audiencia | 401 · no autorizado: audiencia | ✓ |
| tools/list como direccion | solo lo de su permiso | 10: oraculo_preguntar, oraculo_radiografia, oraculo_reglas, listar_metricas… | ✓ |
| tools/list como analista | solo lo de su permiso | 16: oraculo_preguntar, oraculo_radiografia, oraculo_sql, oraculo_reglas… | ✓ |
| tools/list como admin_datos | solo lo de su permiso | 14: oraculo_ingestar_carpeta, oraculo_preguntar, oraculo_radiografia, oraculo_sql… | ✓ |
| tools/list como auditor | solo lo de su permiso | 0:  | ✓ |
| tools/list como admin_org | solo lo de su permiso | 10: oraculo_preguntar, oraculo_radiografia, oraculo_reglas, listar_metricas… | ✓ |
| dirección llama a oraculo_sql (sin datos:sql) | herramienta desconocida | {"code":-32602,"message":"herramienta desconocida: oraculo_s | ✓ |
| t-golfo busca SU clave interna | > 0 | 2 | ✓ |
| t-golfo busca las claves de los otros 4 tenants | 0 filas ajenas | 0 · 0 · 0 · 0 | ✓ |
| argumento tenant: "t-centro" en la llamada | se ignora: responde la base de t-golfo | RFC de t-golfo: 2 filas · RFC de t-centro: 0 filas | ✓ |
| SQL que intenta abrir la base de otro tenant (ATTACH) | rechazado: solo SELECT/WITH | Error en oraculo_sql: Por seguridad (C7 / El Freno), consultarSqlSoloL | ✓ |
| credencial de agente (t-norte, alcance datos:leer) | solo herramientas de lectura | 10: oraculo_preguntar, oraculo_radiografia, oraculo_reglas… | ✓ |
| credencial con secreto equivocado | 401 invalid_client | 401 | ✓ |
| cuota por credencial (120/min) | 429 al pasar el tope | 429 en la petición 120 | ✓ |

16/16 cuadran
