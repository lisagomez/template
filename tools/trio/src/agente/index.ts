/**
 * `@tu-scope/trio/agente`: el motor de agente compartido, aparte del núcleo para que el núcleo siga sin modelo.
 * Pide el CLI `claude` (Claude Code) con sesión iniciada; sin él, `corre` devuelve el ENOENT y no revienta.
 */
export * from './claude.js';
