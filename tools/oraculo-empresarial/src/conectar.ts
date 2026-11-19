/**
 * `conectar [cliente]` (1.5.0): la configuración para que un cliente de LLM arranque el Oráculo como servidor MCP por
 * stdio, con las rutas absolutas de ESTA máquina. Solo la imprime: no escribe en la configuración de nadie (el
 * `instalar.sh` original reemplazaba las instrucciones del proyecto y registraba el MCP global; eso no se trajo).
 *
 * Se arranca con `node` y el lanzador, no con `npm run`: npm escribe su cabecera en la salida estándar, que en un
 * servidor MCP por stdio es el canal del protocolo. El `node` es el que corre ahora (ruta absoluta): una app de
 * escritorio no siempre hereda el `PATH` de la terminal, y con otro Node más viejo el Oráculo no arranca.
 *
 * El entorno lleva solo `ORACULO_HOME`, `ORACULO_MODO=local` y, si están, el inquilino y el RFC: ningún secreto (ni
 * los de `gog` ni los de Cloudflare) pasa a un archivo de configuración.
 */
import { join } from 'node:path';
import { RAIZ_HERRAMIENTA, raizDistribucion } from './casa.ts';

export const NOMBRE_DEL_SERVIDOR = 'oraculo-empresa';
export const CLIENTES = ['claude-desktop', 'claude-code', 'codex', 'gemini'] as const;
export type ClienteLlm = (typeof CLIENTES)[number];

export interface Arranque { comando: string; argumentos: string[]; entorno: Record<string, string> }
export interface ConfiguracionCliente { cliente: ClienteLlm; nombre: string; donde: string; formato: 'json' | 'toml'; texto: string }

/** Cómo se arranca el MCP en esta máquina: el lanzador de la distribución, o el CLI en el repo. */
export function arranqueDelMcp(casa: string, env: NodeJS.ProcessEnv = process.env): Arranque {
  const dist = raizDistribucion();
  const lanzador = dist ? join(dist, 'oraculo.mjs') : join(RAIZ_HERRAMIENTA, 'src', 'cli.ts');
  const entorno: Record<string, string> = { ORACULO_HOME: casa, ORACULO_MODO: 'local' };
  if (env.ORACULO_INQUILINO) entorno.ORACULO_INQUILINO = env.ORACULO_INQUILINO;
  if (env.ORACULO_RFC_EMPRESA) entorno.ORACULO_RFC_EMPRESA = env.ORACULO_RFC_EMPRESA;
  return { comando: process.execPath, argumentos: [lanzador, 'mcp'], entorno };
}

const json = (a: Arranque, extra: Record<string, unknown> = {}) =>
  JSON.stringify({ mcpServers: { [NOMBRE_DEL_SERVIDOR]: { command: a.comando, args: a.argumentos, env: a.entorno, ...extra } } }, null, 2);

// En TOML, una cadena básica escapa igual que en JSON (`\\`, `\"`): JSON.stringify sirve para las rutas de Windows.
const toml = (a: Arranque) => [
  `[mcp_servers.${NOMBRE_DEL_SERVIDOR}]`,
  `command = ${JSON.stringify(a.comando)}`,
  `args = [${a.argumentos.map((x) => JSON.stringify(x)).join(', ')}]`,
  `env = { ${Object.entries(a.entorno).map(([k, v]) => `${k} = ${JSON.stringify(v)}`).join(', ')} }`,
].join('\n');

export function configuracionPara(cliente: ClienteLlm, a: Arranque): ConfiguracionCliente {
  const base = { cliente, formato: 'json' as const };
  switch (cliente) {
    case 'claude-desktop':
      return { ...base, nombre: 'Claude (app de escritorio)', donde: 'claude_desktop_config.json (Ajustes → Desarrollador → Editar configuración; en macOS ~/Library/Application Support/Claude/, en Windows %APPDATA%\\Claude\\)', texto: json(a) };
    case 'claude-code':
      return { ...base, nombre: 'Claude Code', donde: '.mcp.json en la carpeta del proyecto donde se trabaje con la empresa', texto: json(a) };
    case 'codex':
      return { ...base, formato: 'toml', nombre: 'OpenAI Codex (CLI y extensión del IDE)', donde: '~/.codex/config.toml (o .codex/config.toml de un proyecto de confianza)', texto: toml(a) };
    case 'gemini':
      // trust: false — Gemini pide confirmación antes de cada herramienta: la persona ve qué consulta el agente.
      return { ...base, nombre: 'Gemini CLI', donde: '~/.gemini/settings.json (o .gemini/settings.json del proyecto)', texto: json(a, { timeout: 60000, trust: false }) };
  }
}

export const esCliente = (x: string): x is ClienteLlm => (CLIENTES as readonly string[]).includes(x);

/** El texto que imprime `conectar`: el aviso, y por cliente dónde va y qué se pega. */
export function textoParaConectar(clientes: readonly ClienteLlm[], a: Arranque): string {
  const aviso = [
    '# Oráculo Empresarial como servidor MCP',
    `# Datos en ${a.entorno.ORACULO_HOME}. Si el archivo ya tiene "mcpServers" (o [mcp_servers]), agrega solo «${NOMBRE_DEL_SERVIDOR}».`,
    '# Lo que el agente lee del Oráculo va al proveedor del modelo: con datos reales de una empresa, primero su AISIA firmada.',
  ];
  const bloques = clientes.map((c) => { const k = configuracionPara(c, a); return `\n## ${k.nombre}\n# Va en: ${k.donde}\n${k.texto}`; });
  return [...aviso, ...bloques].join('\n') + '\n';
}
