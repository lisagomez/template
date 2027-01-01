/**
 * El agente compartido del trío: `claude -p` sin ventana y de solo lectura, para el motor de cualquier departamento.
 * Viene de `tools/como-funciona` (CDC del 2026-12-30) y sube al trío con los tres arreglos de costo medidos ahí:
 *
 *  - caché de cinco minutos (`FORCE_PROMPT_CACHING_5M`): `claude` escribe el caché a una hora, que cuesta el doble de la
 *    entrada; una llamada dura minutos y escribir a cinco cuesta 1,25 veces. Cerca del 19 % de cada corrida medida;
 *  - sin las instrucciones de la casa (`CLAUDE_CODE_DISABLE_CLAUDE_MDS`): el agente las cargaba y releía en cada turno
 *    sin usarlas. Medido en una llamada mínima: 40 % menos tokens procesados. Lo que necesita viaja en su encargo;
 *  - la conversación se retoma: con una clave, la sesión se guarda y el intento siguiente sigue en ella con lo que
 *    rechazó el Supervisor, en vez de volver a leer todo. Revisar sigue siendo solo del Supervisor. Al retomar,
 *    `claude` reporta en `total_cost_usd` lo de la sesión entera: el agente le resta lo que ya llevaba, y cada
 *    respuesta dice lo que costó esa llamada (medido el 2026-12-31: la resta coincide con el uso al quinto decimal).
 *
 * Dos superficies, y ninguna sale de su carpeta (la de la llamada, o el repo). Medido el 2026-12-31: con `Grep` y
 * `Glob` permitidos a secas, el agente buscó fuera de su carpeta y encontró; con el permiso atado a la ruta, dentro
 * funcionan y fuera quedan negados. Por eso no se permite ninguna herramienta a secas, solo `Read(//<carpeta>/**)`,
 * que cubre también `Grep` y `Glob`.
 *
 *  - `lectura` (la de siempre): leer, buscar y listar.
 *  - `escritura` (CDC del 2026-12-31, departamento de software): además edita y crea, solo dentro de su carpeta
 *    (`Edit(//<carpeta>/**)`, que cubre `Write`). No escribe en `.git`, `.claude`, `.github`, `.env*`, los
 *    `package.json` y sus candados, ni la configuración de TypeScript, ESLint o Playwright: lo que decide cómo se
 *    verifica no lo toca quien es verificado, y una dependencia nueva la decide una persona. Sin terminal: el código
 *    que escribe el modelo solo corre en el Supervisor, aislado.
 *
 * Las dos: sin terminal, sin hooks, sin MCP y sin skills; lectura negada a `.env*`, `.git`, worktrees ajenas, datos de
 * trayectorias y `node_modules`; salida estructurada y un tope de gasto por llamada.
 */
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { ErrorTransitorio, errorDeProveedor } from '../errores.js';

export type Superficie = 'lectura' | 'escritura';

export const HERRAMIENTAS = ['Read', 'Grep', 'Glob'] as const;
export const NEGADAS = ['Bash', 'Edit', 'Write', 'NotebookEdit', 'WebFetch', 'WebSearch'] as const;
export const HERRAMIENTAS_ESCRITURA = ['Read', 'Grep', 'Glob', 'Edit', 'Write'] as const;
export const NEGADAS_ESCRITURA = ['Bash', 'NotebookEdit', 'WebFetch', 'WebSearch'] as const;
export const LECTURA_NEGADA = [
  'Read(**/.env*)', 'Read(.env*)', 'Read(.git/**)', 'Read(**/.claude/worktrees/**)', 'Read(.claude/worktrees/**)',
  'Read(trayectorias/datos/**)', 'Read(**/node_modules/**)',
] as const;
/** Relativas a la carpeta de la llamada. Lo que decide cómo se verifica, y lo que trae dependencias nuevas. */
export const ESCRITURA_NEGADA = [
  '.git', '.git/**', '**/.env*', '.claude/**', '.github/**', '.husky/**', '**/package.json', '**/package-lock.json',
  '**/tsconfig*.json', '**/eslint.config.*', '**/.eslintrc*', '**/playwright*.config.*', 'scripts/lib/gates.mjs', 'scripts/corre-gates.mjs',
] as const;
export const AJUSTES = { disableAllHooks: true, permissions: { deny: [...LECTURA_NEGADA] } } as const;

/** La carpeta en la forma absoluta de los permisos de `claude` (`//ruta`), sin barra final. */
const rutaPermiso = (dir: string) => `/${resolve(dir)}`.replace(/\/+$/, '');

/** Lo que una superficie permite y niega, atado a su carpeta. */
export function permisos(superficie: Superficie, dir: string) {
  const r = rutaPermiso(dir);
  const escribe = superficie === 'escritura';
  return {
    herramientas: escribe ? HERRAMIENTAS_ESCRITURA : HERRAMIENTAS,
    permitidas: [`Read(${r}/**)`, ...(escribe ? [`Edit(${r}/**)`] : [])],
    negadas: escribe ? NEGADAS_ESCRITURA : NEGADAS,
    deny: [...LECTURA_NEGADA, ...(escribe ? ESCRITURA_NEGADA.map((x) => `Edit(${r}/${x})`) : [])],
  };
}
/** Lo que se le añade al entorno del agente: los dos arreglos de costo que no tocan la superficie. */
export const ENTORNO_AHORRO = { FORCE_PROMPT_CACHING_5M: '1', CLAUDE_CODE_DISABLE_CLAUDE_MDS: '1' } as const;
export const TIMEOUT_DEFAULT_MS = 900_000;

const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export interface Uso {
  /** Entrada total: fresca, escrita al caché y leída del caché. */
  readonly entrada: number;
  readonly salida: number;
  readonly cacheLeida: number;
  /** Escrita al caché. Separada para poder costearla aparte. */
  readonly cacheEscrita: number;
}

export interface PeticionAgente {
  readonly prompt: string;
  readonly esquema: Record<string, unknown>;
  readonly modelo: string;
  readonly presupuestoUsd: number;
  /** La clave de la conversación (inquilino y tarea). Con ella la sesión se guarda, y la siguiente con la misma la retoma. */
  readonly sesion?: string;
  /** La carpeta de esta llamada: su directorio de trabajo, y de ahí no sale. Por defecto, el `repo` del agente. */
  readonly dir?: string;
}

interface Comun { readonly uso: Uso | null; readonly costoProveedorUsd: number | null; readonly turnos: number | null; readonly retomada: boolean }
export type RespuestaAgente =
  | (Comun & { readonly ok: true; readonly salida: unknown })
  | (Comun & { readonly ok: false; readonly motivo: string; readonly status: number | null });

export interface Agente {
  readonly nombre: string;
  corre(p: PeticionAgente): Promise<RespuestaAgente>;
  /** ¿Hay una conversación guardada para esta clave? El motor decide con eso si manda el seguimiento o el encargo entero. */
  conoce(clave: string): boolean;
  /** Olvida la conversación de esa clave y borra su transcripción. */
  olvida(clave: string): void;
  /** Olvida todas: al terminar la corrida o al cortarla. */
  cierra(): void;
}

export interface OpcionesAgenteClaude {
  /** La raíz que se lee: es el directorio de trabajo del agente si la llamada no trae el suyo. */
  readonly repo: string;
  /** `lectura` si no se dice. `escritura` es la del departamento de software (CDC del 2026-12-31). */
  readonly superficie?: Superficie;
  readonly bin?: string;
  readonly timeoutMs?: number;
  /** Dónde guarda `claude` las transcripciones. Por defecto, `projects` de su carpeta de configuración. */
  readonly transcripciones?: string;
}

export interface Sesion { readonly id: string; readonly retoma: boolean }

/** Los argumentos de `claude`, sin el prompt. Exportado para que las pruebas vean la superficie entera. */
export function argumentos(p: Omit<PeticionAgente, 'prompt'>, dir: string, sesion?: Sesion, superficie: Superficie = 'lectura'): string[] {
  const conversacion = sesion ? (sesion.retoma ? ['--resume', sesion.id] : ['--session-id', sesion.id]) : ['--no-session-persistence'];
  const x = permisos(superficie, dir);
  return [
    '-p', '--model', p.modelo, '--output-format', 'json', '--json-schema', JSON.stringify(p.esquema),
    '--tools', x.herramientas.join(','), '--allowedTools', ...x.permitidas, '--disallowedTools', ...x.negadas,
    '--permission-mode', 'dontAsk', '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}',
    '--settings', JSON.stringify({ ...AJUSTES, permissions: { deny: x.deny } }), ...conversacion, '--disable-slash-commands',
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
  const escrita = num(x.cache_creation_input_tokens);
  return { entrada: num(x.input_tokens) + escrita + leida, salida: num(x.output_tokens), cacheLeida: leida, cacheEscrita: escrita };
}

/** Lee la salida de `claude -p --output-format json`. */
export function interpreta(stdout: string, codigo: number | null, stderr: string, retomada = false): RespuestaAgente & { readonly sesionId: string | null } {
  let r: Record<string, unknown>;
  try {
    r = JSON.parse(stdout) as Record<string, unknown>;
  } catch {
    const motivo = `salida no JSON (código ${codigo ?? 'sin código'}): ${stderr.trim().slice(-300) || stdout.trim().slice(0, 300)}`;
    return { ok: false, motivo, status: null, uso: null, costoProveedorUsd: null, turnos: null, retomada, sesionId: null };
  }
  const comun = {
    uso: usoDe(r), costoProveedorUsd: typeof r.total_cost_usd === 'number' ? r.total_cost_usd : null,
    turnos: typeof r.num_turns === 'number' ? r.num_turns : null, retomada, sesionId: typeof r.session_id === 'string' ? r.session_id : null,
  };
  const status = typeof r.api_error_status === 'number' ? r.api_error_status : null;
  if (r.is_error === true || r.subtype !== 'success') return { ...comun, ok: false, motivo: `${String(r.subtype ?? 'error')}: ${String(r.result ?? '').slice(0, 300)}`, status };
  if (r.structured_output === undefined) return { ...comun, ok: false, motivo: 'sin salida estructurada', status };
  return { ...comun, ok: true, salida: r.structured_output };
}

/** El error que el Ejecutor sabe tratar: transitorio (no gasta intento) o definitivo. */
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

/** Corta todos los agentes en vuelo. Para el `SIGINT` de quien conduce: un Ctrl-C no deja agentes gastando solos. */
export function detenTodos(): void {
  for (const pid of vivos) mataGrupo(pid, 'SIGKILL');
  vivos.clear();
}

/** Borra la transcripción de una sesión que abrió este agente. Solo ids con forma de UUID: nunca una ruta ajena. */
function borraTranscripcion(dir: string, id: string): void {
  if (!RE_UUID.test(id) || !existsSync(dir)) return;
  for (const proyecto of readdirSync(dir)) {
    rmSync(join(dir, proyecto, `${id}.jsonl`), { force: true });
    rmSync(join(dir, proyecto, id), { recursive: true, force: true });
  }
}

type Corrida = RespuestaAgente & { readonly sesionId: string | null };

function correProceso(bin: string, args: string[], cwd: string, prompt: string, timeoutMs: number, retomada: boolean): Promise<Corrida> {
  return new Promise((resolver) => {
    let resuelto = false;
    const listo = (r: Corrida) => { if (!resuelto) { resuelto = true; resolver(r); } };
    const falla = (motivo: string): Corrida => ({ ok: false, motivo, status: null, uso: null, costoProveedorUsd: null, turnos: null, retomada, sesionId: null });
    const env: NodeJS.ProcessEnv = { ...process.env, ...ENTORNO_AHORRO };
    delete env.CLAUDECODE;
    // En su propio grupo: al vencer se corta el grupo entero, no solo el padre (un nieto vivo retiene las tuberías).
    const hijo = spawn(bin, args, { cwd, env, stdio: ['pipe', 'pipe', 'pipe'], detached: true });
    if (hijo.pid !== undefined) vivos.add(hijo.pid);
    let stdout = '';
    let stderr = '';
    const reloj = setTimeout(() => {
      mataGrupo(hijo.pid, 'SIGTERM');
      setTimeout(() => mataGrupo(hijo.pid, 'SIGKILL'), 5000).unref();
      // Vencido es definitivo: reintentarlo como transitorio repetiría la espera hasta ocho veces.
      listo(falla(`sin respuesta en ${timeoutMs} ms`));
    }, timeoutMs);
    hijo.stdout.on('data', (b: Buffer) => { stdout += b.toString('utf8'); });
    hijo.stderr.on('data', (b: Buffer) => { stderr += b.toString('utf8'); });
    hijo.stdin.on('error', (e: NodeJS.ErrnoException) => { if (e.code !== 'EPIPE') stderr += `\nstdin: ${e.message}`; });
    hijo.on('error', (e: NodeJS.ErrnoException) => { clearTimeout(reloj); listo(falla(`no arrancó ${bin}: ${e.code ?? e.message}`)); });
    hijo.on('close', (codigo) => {
      clearTimeout(reloj);
      if (hijo.pid !== undefined) vivos.delete(hijo.pid);
      listo(interpreta(stdout, codigo, stderr, retomada));
    });
    hijo.stdin.end(prompt);
  });
}

export function agenteClaude(o: OpcionesAgenteClaude): Agente {
  const bin = o.bin ?? 'claude';
  const superficie = o.superficie ?? 'lectura';
  const timeoutMs = o.timeoutMs ?? TIMEOUT_DEFAULT_MS;
  const transcripciones = o.transcripciones ?? join(process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), '.claude'), 'projects');
  const sesiones = new Map<string, string>();
  /** Lo que `claude` reportó de cada sesión hasta ahora; `null` si no lo dijo, y entonces el incremento no se sabe. */
  const acumulados = new Map<string, number | null>();
  const olvida = (clave: string) => {
    const id = sesiones.get(clave);
    sesiones.delete(clave);
    acumulados.delete(clave);
    if (id) borraTranscripcion(transcripciones, id);
  };
  return {
    nombre: superficie === 'escritura' ? `claude-p-escritura(${bin})` : `claude-p(${bin})`,
    conoce: (clave) => sesiones.has(clave),
    olvida,
    cierra() { for (const clave of [...sesiones.keys()]) olvida(clave); },
    async corre(p) {
      const previa = p.sesion ? sesiones.get(p.sesion) : undefined;
      const sesion = p.sesion ? { id: previa ?? randomUUID(), retoma: previa !== undefined } : undefined;
      const dir = p.dir ?? o.repo;
      const r = await correProceso(bin, argumentos(p, dir, sesion, superficie), dir, p.prompt, timeoutMs, sesion?.retoma ?? false);
      let costo = r.costoProveedorUsd;
      if (p.sesion && sesion) {
        const previo = acumulados.get(p.sesion);
        if (sesion.retoma) costo = costo === null || previo === null || previo === undefined || costo < previo ? null : costo - previo;
        // Una sesión que no llegó a correr no se retoma: el siguiente intento empieza de cero.
        if (r.uso === null && !r.ok) olvida(p.sesion);
        else {
          sesiones.set(p.sesion, r.sesionId && RE_UUID.test(r.sesionId) ? r.sesionId : sesion.id);
          acumulados.set(p.sesion, r.costoProveedorUsd);
        }
      }
      const { sesionId: _s, ...respuesta } = r;
      void _s;
      return { ...respuesta, costoProveedorUsd: costo };
    },
  };
}

/** El encargo de un intento: el completo, y el seguimiento que basta si se retoma la conversación. */
export interface Encargo { readonly completo: string; readonly seguimiento: string }

/**
 * Una llamada que retoma la conversación de `clave` si la hay, con el seguimiento; si retomar no llega a correr,
 * la olvida y empieza de cero con el encargo completo. `cadaLlamada` recibe cada respuesta para anotar su gasto:
 * pueden ser dos.
 */
export async function llamaRetomando(
  agente: Agente,
  p: Omit<PeticionAgente, 'prompt' | 'sesion'> & { readonly clave: string; readonly encargo: Encargo; readonly retomar: boolean },
  ganchos: { readonly antes: () => void; readonly cadaLlamada: (r: RespuestaAgente) => void },
): Promise<RespuestaAgente> {
  const { clave, encargo, retomar, ...base } = p;
  if (retomar && agente.conoce(clave)) {
    ganchos.antes();
    const r = await agente.corre({ ...base, sesion: clave, prompt: encargo.seguimiento });
    ganchos.cadaLlamada(r);
    if (r.ok || r.uso !== null || r.status !== null) return r;
    agente.olvida(clave);
  } else if (!retomar) {
    agente.olvida(clave);
  }
  ganchos.antes();
  const r = await agente.corre({ ...base, sesion: clave, prompt: encargo.completo });
  ganchos.cadaLlamada(r);
  return r;
}

/** Un agente sin modelo: `responde` arma la salida de cada petición. Para pruebas y para el laboratorio sin gasto. */
export function agenteFijo(responde: (p: PeticionAgente, n: number) => unknown): Agente & { readonly vistas: PeticionAgente[] } {
  const vistas: PeticionAgente[] = [];
  const conocidas = new Set<string>();
  return {
    nombre: 'fijo',
    vistas,
    conoce: (clave) => conocidas.has(clave),
    olvida: (clave) => { conocidas.delete(clave); },
    cierra: () => { conocidas.clear(); },
    async corre(p) {
      vistas.push(p);
      const retomada = p.sesion !== undefined && conocidas.has(p.sesion);
      if (p.sesion) conocidas.add(p.sesion);
      return { ok: true, salida: responde(p, vistas.length), uso: { entrada: 1000, salida: 100, cacheLeida: 0, cacheEscrita: 0 }, costoProveedorUsd: 0, turnos: 1, retomada };
    },
  };
}
