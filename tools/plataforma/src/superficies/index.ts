/**
 * `./superficies`: los servidores que dan la cara al tenant, cada uno en `127.0.0.1` y con su prueba en
 * `pruebas/superficies.ts`. El IdP sintético (demuestra el flujo, no autentica a nadie), el MCP remoto OAuth 2.1, el
 * frente A2A con la sala de aprobación y la web BFF por rol. Subpath aparte: el núcleo no lo importa, y este importa el
 * `dist` de `tools/sala-a2a` y el SDK `@a2a-js/sdk` (peer opcional), así que solo carga dentro del monorepo.
 * Los ayudantes HTTP y el plan de una solución del grafo son internos y no salen de aquí.
 */
export { metadatos as metadatosIdp, servidorIdp } from './idp.js'
export type { Cliente, OpcionesIdp } from './idp.js'
export { metadatosRecurso, servidorMcpRemoto } from './mcp-remoto.js'
export type { DestinoTenant, OpcionesMcpRemoto } from './mcp-remoto.js'
export { servidorA2A, tarjeta } from './a2a.js'
export type { OpcionesA2A } from './a2a.js'
export { servidorWeb } from './web.js'
export type { OpcionesWeb } from './web.js'
