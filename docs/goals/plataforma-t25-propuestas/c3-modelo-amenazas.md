# Modelo de amenazas (C3) de las superficies nuevas — borrador, sin firma

Formato de `.claude/gobernanza/plantillas/modelo-amenazas.md`. «Demostrado» = hay un sabotaje en rojo
(`tools/plataforma/evidencia/sabotajes.md`) o una prueba viva (`evidencia/f2-mcp-remoto.md`, `f3-a2a-grafo.txt`).

## Activos
Datos del tenant (cifras, documentos, CFDI sintéticos), credenciales (tokens del IdP, secretos de agente, llave de
releases, llave de la Agent Card), la cadena de releases, la bitácora y el grafo, el presupuesto de LLM.

## Fronteras de confianza
Persona → web · agente del cliente → MCP remoto · agente partner → A2A · tenant en su red → puerta → registro ·
plataforma → runtime (HTTP interno) · runtime → OpenRouter (solo `agente_tablero`) · internet → borde (emulado y en
una cuenta real de Cloudflare).

| Superficie | Amenaza | Control | Estado |
|---|---|---|---|
| MCP remoto | token de otro recurso reusado aquí | audiencia = este servidor (RFC 8707) | demostrado (401 audiencia) |
| MCP remoto | tenant por argumento | el tenant sale del token; el runtime solo tiene su base | demostrado (RFC ajeno 0 filas) |
| MCP remoto | herramienta fuera del rol | `tools/list` y `tools/call` filtrados por permiso | demostrado |
| MCP remoto | abuso de volumen / costo | cuotas por credencial y tenant (429); presupuesto fail-closed | demostrado |
| MCP remoto | SQL que abre otra base (ATTACH) | el Oráculo solo admite SELECT/WITH | demostrado |
| A2A | agente que se aprueba solo | la sala solo acepta principal humano; el frente exige persona con `solucion:aplicar` | demostrado (403 y error de la sala) |
| A2A | plan cambiado tras aprobar | el sha256 se recalcula del plan guardado | demostrado |
| A2A | leer la tarea de otro tenant | dueño anotado ANTES de trabajar; sin dueño = no existe | demostrado (fue un hallazgo: la versión inicial lo dejaba pasar) |
| A2A | Agent Card falsificada | JWS ES256, llave en `/.well-known/jwks.json` | demostrado (alterada no verifica) |
| Web | robo de sesión / CSRF | cookie HttpOnly SameSite=Lax, token solo en servidor, csrf en POST, CSP | implementado; sin pentest |
| IdP | código interceptado | PKCE S256 obligatorio, código de un uso, redirect exacta | implementado; el IdP es sintético (sin contraseña): NO es para producción |
| Sync / registro | release o artefacto manipulado | manifiesto firmado + sha256 por artefacto + ancla fijada | demostrado |
| Sync / registro | canal congelado (freeze) o rollback | puntero firmado con caducidad; nunca hacia atrás | demostrado |
| Sync / registro | saltarse el error budget | estado de celda firmado; sin firma = congelada | demostrado |
| Puerta | exfiltración desde la red del tenant | redes `internal: true`; la puerta solo deja GET de releases/canales/celdas y POST de reportes, y registra lo negado | demostrado (L7) |
| Reporte del sync | cifras del tenant en el reporte | motivo saliente = nombres de pasos | demostrado (fue un hallazgo de F1) |
| Runtime interno | otro proceso local llama al runtime | secreto por arranque en `x-t25-interno`; bind a 127.0.0.1 | implementado |
| Trazas | contenido del negocio en spans | lista blanca en la fuente y en el colector | demostrado (0 de 557 spans) |
| Borde | tenant cruzado en D1/R2 | binding por token; prefijo R2 por tenant | D1: demostrado en emulación y en una cuenta real (2026-11-28); R2: solo emulado. El C3 completo del borde va en `.claude/gobernanza/AISIA-borde-cloudflare.md` (§2 bis) |

## Residuales que el laboratorio decide
- El IdP es sintético; producción exige OIDC/SAML del cliente y SCIM.
- Sin pentest ni escaneo de vulnerabilidades del SBOM (el SBOM existe; el escaneo no se corrió).
- La llave de releases vive en el disco del laboratorio (ver CDC 5).
- El borde se midió en una cuenta real el 2026-11-28, sin R2 (pide tarjeta). Su C3 va con la AISIA del borde
  (`.claude/gobernanza/AISIA-borde-cloudflare.md`, §2 bis), solo con sintéticos.
