/** Levanta los tres procesos de juguete con llaves y secretos de un solo uso. */
import { spawn, type ChildProcess } from 'node:child_process';
import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SKILLS_DE_AGENTE, SKILLS_DE_PERSONA, creaClienteA2A, emiteToken, verificadorDe, type ClienteA2A, type VistaTarea } from '../dist/a2a/index.js';

const SERVICIOS = fileURLToPath(new URL('./_servicios/', import.meta.url));

export const puertoLibre = () => new Promise<number>((ok) => {
  const s = createServer();
  s.listen(0, '127.0.0.1', () => { const { port } = s.address() as { port: number }; s.close(() => { ok(port); }); });
});

const llaves = () => {
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  return { publica: publicKey.export({ type: 'spki', format: 'pem' }).toString(), privada: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString() };
};

export const REGLAS_DEMO = { departamento: 'demo', version: '1', gates: [{ regla: 'saludo', runner: 'chequeo', chequeo: 'saludo' }, { regla: 'tono', runner: 'modelo', activo: false }] };

export const lanza = (nombre: string, env: Record<string, string>): ChildProcess => spawn(process.execPath, [join(SERVICIOS, `${nombre}.ts`)], { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });

async function esperaSalud(url: string): Promise<number> {
  for (let i = 0; i < 200; i += 1) {
    try {
      const r = await fetch(`${url}/salud`);
      if (r.ok) return ((await r.json()) as { pid: number }).pid;
    } catch { /* todavía no escucha */ }
    await new Promise((r) => { setTimeout(r, 100); });
  }
  throw new Error(`no levantó: ${url}`);
}

export interface Trio {
  readonly raiz: string; readonly env: Record<string, string>; readonly pids: Record<string, number>;
  readonly procesos: Record<string, ChildProcess>; readonly urls: Record<string, string>;
  cliente(o?: { persona?: boolean; secreto?: string; skills?: readonly string[] }): ClienteA2A;
  espera(inquilino: string, id: string, c?: ClienteA2A): Promise<VistaTarea>;
  cierra(): void;
}

export async function levantaTrio(extra: Record<string, string> = {}): Promise<Trio> {
  const raiz = mkdtempSync(join(tmpdir(), 'trio-3p-'));
  const [pe, ps, po] = [await puertoLibre(), await puertoLibre(), await puertoLibre()];
  const urls = { ejecutor: `http://127.0.0.1:${pe}`, supervisor: `http://127.0.0.1:${ps}`, orquestador: `http://127.0.0.1:${po}` };
  const k = { ejecutor: llaves(), supervisor: llaves(), orquestador: llaves() };
  mkdirSync(join(raiz, 'volumen'));
  mkdirSync(join(raiz, 'reglas'));
  writeFileSync(join(raiz, 'reglas', 'demo.json'), JSON.stringify(REGLAS_DEMO));
  const publicas = JSON.stringify({ ejecutor: k.ejecutor.publica, supervisor: k.supervisor.publica, orquestador: k.orquestador.publica });
  const env = {
    TRIO_SECRETO_INTERNO: randomBytes(24).toString('hex'), TRIO_SECRETO_CLIENTES: randomBytes(24).toString('hex'), TRIO_PUBLICAS: publicas,
    TRIO_VOLUMEN: join(raiz, 'volumen'), TRIO_DATOS: join(raiz, 'datos'), TRIO_REGLAS: join(raiz, 'reglas'),
    TRIO_URL_EJECUTOR: urls.ejecutor, TRIO_URL_SUPERVISOR: urls.supervisor, TRIO_URL_ORQUESTADOR: urls.orquestador, ...extra,
  };
  const uno = (n: 'ejecutor' | 'supervisor' | 'orquestador', puerto: number) => lanza(n, { ...env, TRIO_BASE: urls[n], TRIO_PUERTO: String(puerto), TRIO_LLAVE: k[n].privada });
  const procesos = { ejecutor: uno('ejecutor', pe), supervisor: uno('supervisor', ps), orquestador: uno('orquestador', po) };
  const pids = { ejecutor: await esperaSalud(urls.ejecutor), supervisor: await esperaSalud(urls.supervisor), orquestador: await esperaSalud(urls.orquestador) };
  const verificador = verificadorDe(JSON.parse(publicas) as Record<string, string>);
  const cliente: Trio['cliente'] = (o = {}) => creaClienteA2A({
    urlTarjeta: `${urls.orquestador}/.well-known/agent-card.json`, verificador,
    token: (inq) => emiteToken(o.secreto ?? env.TRIO_SECRETO_CLIENTES, { tenant: inq, servicio: 'orquestador', skills: [...(o.skills ?? (o.persona ? SKILLS_DE_PERSONA : SKILLS_DE_AGENTE))], persona: o.persona === true, exp: Date.now() + 600_000 }),
  });
  const principal = cliente();
  return {
    raiz, env, pids, procesos, urls, cliente,
    async espera(inquilino, id, c = principal) {
      for (let i = 0; i < 300; i += 1) {
        const v = await c.lee(inquilino, id);
        if (v.estado !== 'trabajando') return v;
        await new Promise((r) => { setTimeout(r, 100); });
      }
      throw new Error('la solicitud no salió de trabajando');
    },
    cierra() { for (const p of Object.values(procesos)) p.kill('SIGKILL'); },
  };
}
