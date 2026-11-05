/**
 * Levanta los tres procesos de un departamento en esta máquina, con llaves y secretos de un solo uso
 * que viajan por el entorno y no se imprimen. Solo laboratorio: todo escucha en 127.0.0.1.
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { createServer } from 'node:net';
import { emiteToken } from './servicio.js';
import { creaClienteA2A, type ClienteA2A, type VistaTarea } from './cliente.js';
import { verificadorDe } from './proceso.js';

export const SKILLS_DE_AGENTE = ['pide', 'responde', 'traza'] as const;
export const SKILLS_DE_PERSONA = ['pide', 'responde', 'traza', 'aprueba', 'decide'] as const;

export const puertoLibre = () => new Promise<number>((ok) => {
  const s = createServer();
  s.listen(0, '127.0.0.1', () => { const { port } = s.address() as { port: number }; s.close(() => { ok(port); }); });
});

const llaves = () => {
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  return { publica: publicKey.export({ type: 'spki', format: 'pem' }).toString(), privada: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString() };
};

async function esperaSalud(url: string, p: ChildProcess): Promise<number> {
  for (let i = 0; i < 400; i += 1) {
    if (p.exitCode !== null) throw new Error(`el proceso de ${url} terminó con código ${p.exitCode}`);
    try {
      const r = await fetch(`${url}/salud`);
      if (r.ok) return ((await r.json()) as { pid: number }).pid;
    } catch { /* todavía no escucha */ }
    await new Promise((r) => { setTimeout(r, 100); });
  }
  throw new Error(`no levantó: ${url}`);
}

export type Rol = 'ejecutor' | 'supervisor' | 'orquestador';

export interface OpcionesLaboratorio {
  /** Ruta del script de cada rol. */
  readonly scripts: Readonly<Record<Rol, string>>;
  readonly env: Readonly<Record<string, string>>;
  /** A dónde va la salida de cada proceso. Por defecto, a un tubo que se descarta. */
  readonly salida?: 'ignore' | 'inherit' | 'pipe';
}

export interface Laboratorio {
  readonly env: Readonly<Record<string, string>>;
  readonly pids: Readonly<Record<Rol, number>>;
  readonly procesos: Readonly<Record<Rol, ChildProcess>>;
  readonly urls: Readonly<Record<Rol, string>>;
  cliente(o?: { persona?: boolean; secreto?: string; skills?: readonly string[] }): ClienteA2A;
  espera(inquilino: string, id: string, o?: { cliente?: ClienteA2A; maxMs?: number; alVer?: (v: VistaTarea) => void }): Promise<VistaTarea>;
  cierra(): void;
}

export async function levantaLaboratorio(o: OpcionesLaboratorio): Promise<Laboratorio> {
  const [pe, ps, po] = [await puertoLibre(), await puertoLibre(), await puertoLibre()];
  const urls = { ejecutor: `http://127.0.0.1:${pe}`, supervisor: `http://127.0.0.1:${ps}`, orquestador: `http://127.0.0.1:${po}` };
  const k = { ejecutor: llaves(), supervisor: llaves(), orquestador: llaves() };
  const publicas = JSON.stringify({ ejecutor: k.ejecutor.publica, supervisor: k.supervisor.publica, orquestador: k.orquestador.publica });
  const env = {
    TRIO_SECRETO_INTERNO: randomBytes(24).toString('hex'), TRIO_SECRETO_CLIENTES: randomBytes(24).toString('hex'), TRIO_PUBLICAS: publicas,
    TRIO_URL_EJECUTOR: urls.ejecutor, TRIO_URL_SUPERVISOR: urls.supervisor, TRIO_URL_ORQUESTADOR: urls.orquestador, ...o.env,
  };
  const uno = (n: Rol, puerto: number) => spawn(process.execPath, [o.scripts[n]], { env: { ...process.env, ...env, TRIO_BASE: urls[n], TRIO_PUERTO: String(puerto), TRIO_LLAVE: k[n].privada }, stdio: ['ignore', o.salida ?? 'pipe', o.salida ?? 'pipe'] });
  const procesos = { ejecutor: uno('ejecutor', pe), supervisor: uno('supervisor', ps), orquestador: uno('orquestador', po) };
  const cierra = () => { for (const p of Object.values(procesos)) p.kill('SIGKILL'); };
  const pids = await Promise.all([esperaSalud(urls.ejecutor, procesos.ejecutor), esperaSalud(urls.supervisor, procesos.supervisor), esperaSalud(urls.orquestador, procesos.orquestador)]).catch((e: unknown) => { cierra(); throw e; });
  const verificador = verificadorDe(JSON.parse(publicas) as Record<string, string>);
  const cliente: Laboratorio['cliente'] = (op = {}) => creaClienteA2A({
    urlTarjeta: `${urls.orquestador}/.well-known/agent-card.json`, verificador,
    token: (inq) => emiteToken(op.secreto ?? env.TRIO_SECRETO_CLIENTES, { tenant: inq, servicio: 'orquestador', skills: [...(op.skills ?? (op.persona ? SKILLS_DE_PERSONA : SKILLS_DE_AGENTE))], persona: op.persona === true, exp: Date.now() + 3_600_000 }),
  });
  const principal = cliente();
  return {
    env, pids: { ejecutor: pids[0], supervisor: pids[1], orquestador: pids[2] }, procesos, urls, cliente, cierra,
    async espera(inquilino, id, op = {}) {
      const c = op.cliente ?? principal;
      const limite = Date.now() + (op.maxMs ?? 60_000);
      for (;;) {
        const v = await c.lee(inquilino, id);
        op.alVer?.(v);
        if (v.estado !== 'trabajando') return v;
        if (Date.now() > limite) throw new Error('la solicitud no salió de trabajando en el plazo');
        await new Promise((r) => { setTimeout(r, 150); });
      }
    },
  };
}
