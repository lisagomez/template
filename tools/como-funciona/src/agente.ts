/**
 * El agente del motor: `claude -p` sin ventana y de solo lectura. Es lo único de este departamento que llama a un
 * modelo, y lo hace con la superficie mínima:
 *
 *  - herramientas: leer, buscar y listar (`Read`, `Grep`, `Glob`). Sin terminal no corre nada, no escribe y no ve
 *    ramas de git: la rama `golden-sets` no existe para él;
 *  - lectura negada a los `.env*`, a `.git`, a las worktrees de otras sesiones y a los datos de trayectorias;
 *  - sin hooks (el que habla en voz alta y el que captura trayectorias no corren), sin MCP, sin skills y sin guardar
 *    la sesión;
 *  - salida estructurada contra el esquema del tipo de tarea, y un tope de gasto por llamada.
 *
 * El prompt va por stdin: el de explicar lleva los hallazgos y no cabe en un argumento.
 */
import { spawn } from 'node:child_process';
import { ErrorTransitorio, errorDeProveedor } from '../../trio/dist/index.js';

export const HERRAMIENTAS = ['Read', 'Grep', 'Glob'] as const;
export const NEGADAS = ['Bash', 'Edit', 'Write', 'NotebookEdit', 'WebFetch', 'WebSearch'] as const;
export const LECTURA_NEGADA = [
  'Read(**/.env*)', 'Read(.env*)', 'Read(.git/**)', 'Read(**/.claude/worktrees/**)', 'Read(.claude/worktrees/**)',
  'Read(trayectorias/datos/**)', 'Read(**/node_modules/**)',
] as const;
export const AJUSTES = { disableAllHooks: true, permissions: { deny: [...LECTURA_NEGADA] } } as const;
export const TIMEOUT_DEFAULT_MS = 900_000;

export interface Uso {
  /** Entrada total: fresca, escrita al cache y leída del cache. */
  readonly entrada: number;
  readonly salida: number;
  readonly cacheLeida: number;
}

export interface PeticionAgente {
  readonly prompt: string;
  readonly esquema: Record<string, unknown>;
  readonly modelo: string;
  readonly presupuestoUsd: number;
}

export type RespuestaAgente =
  | { readonly ok: true; readonly salida: unknown; readonly uso: Uso | null; readonly costoProveedorUsd: number | null; readonly turnos: number | null }
  | { readonly ok: false; readonly motivo: string; readonly status: number | null; readonly uso: Uso | null; readonly costoProveedorUsd: number | null };

export interface Agente {
  readonly nombre: string;
  corre(p: PeticionAgente): Promise<RespuestaAgente>;
}

export interface OpcionesAgenteClaude {
  /** La raíz del repo que se lee: es el directorio de trabajo del agente. */
  readonly repo: string;
  readonly bin?: string;
  readonly timeoutMs?: number;
}

/** Los argumentos de `claude`, sin el prompt. Exportado para que las pruebas vean la superficie entera. */
export function argumentos(p: PeticionAgente): string[] {
  return [
    '-p', '--model', p.modelo, '--output-format', 'json', '--json-schema', JSON.stringify(p.esquema),
    '--tools', HERRAMIENTAS.join(','), '--allowedTools', ...HERRAMIENTAS, '--disallowedTools', ...NEGADAS,
    '--permission-mode', 'dontAsk', '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}',
    '--settings', JSON.stringify(AJUSTES), '--no-session-persistence', '--disable-slash-commands',
    '--max-budget-usd', p.presupuestoUsd.toFixed(2),
  ];
}

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/** El uso de la salida JSON de `claude -p`. Sin `usage`, `null`: un hueco no es un cero. */
export function usoDe(r: Record<string, unknown>): Uso | null {
  const u = r.usage;
  if (!u || typeof u !== 'object') return null;
  const x = u as Record<string, unknown>;
  const leida = num(x.cache_read_input_tokens);
  return { entrada: num(x.input_tokens) + num(x.cache_creation_input_tokens) + leida, salida: num(x.output_tokens), cacheLeida: leida };
}

/** Lee la salida de `claude -p --output-format json`. */
export function interpreta(stdout: string, codigo: number | null, stderr: string): RespuestaAgente {
  let r: Record<string, unknown>;
  try {
    r = JSON.parse(stdout) as Record<string, unknown>;
  } catch {
    return { ok: false, motivo: `salida no JSON (código ${codigo ?? 'sin código'}): ${stderr.trim().slice(-300) || stdout.trim().slice(0, 300)}`, status: null, uso: null, costoProveedorUsd: null };
  }
  const uso = usoDe(r);
  const costoProveedorUsd = typeof r.total_cost_usd === 'number' ? r.total_cost_usd : null;
  const status = typeof r.api_error_status === 'number' ? r.api_error_status : null;
  if (r.is_error === true || r.subtype !== 'success') {
    return { ok: false, motivo: `${String(r.subtype ?? 'error')}: ${String(r.result ?? '').slice(0, 300)}`, status, uso, costoProveedorUsd };
  }
  if (r.structured_output === undefined) return { ok: false, motivo: 'sin salida estructurada', status, uso, costoProveedorUsd };
  return { ok: true, salida: r.structured_output, uso, costoProveedorUsd, turnos: typeof r.num_turns === 'number' ? r.num_turns : null };
}

/** El error que el Ejecutor del trío sabe tratar: transitorio (no gasta intento) o definitivo. */
export function errorDe(r: Extract<RespuestaAgente, { ok: false }>): Error {
  if (r.status !== null) {
    const e = errorDeProveedor(r.status);
    if (e instanceof ErrorTransitorio) return e;
  }
  return new Error(`el agente falló: ${r.motivo}`);
}

/** Los grupos de procesos vivos: `detenTodos` los corta si quien conduce recibe una señal. */
const vivos = new Set<number>();

function mataGrupo(pid: number | undefined, senal: NodeJS.Signals): void {
  if (pid === undefined) return;
  try { process.kill(-pid, senal); } catch { /* el grupo ya no existe */ }
}

/** Corta todos los agentes en vuelo. Para el `SIGINT` del CLI: un Ctrl-C no deja agentes gastando solos. */
export function detenTodos(): void {
  for (const pid of vivos) mataGrupo(pid, 'SIGKILL');
  vivos.clear();
}

export function agenteClaude(o: OpcionesAgenteClaude): Agente {
  const bin = o.bin ?? 'claude';
  const timeoutMs = o.timeoutMs ?? TIMEOUT_DEFAULT_MS;
  return {
    nombre: `claude-p(${bin})`,
    corre(p) {
      return new Promise((resolver) => {
        let resuelto = false;
        const listo = (r: RespuestaAgente) => { if (!resuelto) { resuelto = true; resolver(r); } };
        const env = { ...process.env };
        delete env.CLAUDECODE;
        // En su propio grupo: al vencer se corta el grupo entero, no solo el padre (un nieto vivo retiene las tuberías).
        const hijo = spawn(bin, argumentos(p), { cwd: o.repo, env, stdio: ['pipe', 'pipe', 'pipe'], detached: true });
        if (hijo.pid !== undefined) vivos.add(hijo.pid);
        let stdout = '';
        let stderr = '';
        const reloj = setTimeout(() => {
          mataGrupo(hijo.pid, 'SIGTERM');
          setTimeout(() => mataGrupo(hijo.pid, 'SIGKILL'), 5000).unref();
          // Vencido es definitivo: reintentarlo como transitorio repetiría la espera hasta ocho veces.
          listo({ ok: false, motivo: `sin respuesta en ${timeoutMs} ms`, status: null, uso: null, costoProveedorUsd: null });
        }, timeoutMs);
        hijo.stdout.on('data', (b: Buffer) => { stdout += b.toString('utf8'); });
        hijo.stderr.on('data', (b: Buffer) => { stderr += b.toString('utf8'); });
        hijo.stdin.on('error', (e: NodeJS.ErrnoException) => { if (e.code !== 'EPIPE') stderr += `\nstdin: ${e.message}`; });
        hijo.on('error', (e: NodeJS.ErrnoException) => {
          clearTimeout(reloj);
          listo({ ok: false, motivo: `no arrancó ${bin}: ${e.code ?? e.message}`, status: null, uso: null, costoProveedorUsd: null });
        });
        hijo.on('close', (codigo) => {
          clearTimeout(reloj);
          if (hijo.pid !== undefined) vivos.delete(hijo.pid);
          listo(interpreta(stdout, codigo, stderr));
        });
        hijo.stdin.end(p.prompt);
      });
    },
  };
}

/** Un agente sin modelo: `responde` arma la salida de cada petición. Para pruebas y para el laboratorio sin gasto. */
export function agenteFijo(responde: (p: PeticionAgente, n: number) => unknown): Agente & { readonly vistas: PeticionAgente[] } {
  const vistas: PeticionAgente[] = [];
  return {
    nombre: 'fijo',
    vistas,
    async corre(p) {
      vistas.push(p);
      return { ok: true, salida: responde(p, vistas.length), uso: { entrada: 1000, salida: 100, cacheLeida: 0 }, costoProveedorUsd: 0, turnos: 1 };
    },
  };
}
