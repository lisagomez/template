/**
 * El entorno de la validación final de Plano (PRP-015, fase 10): la Supabase LOCAL del laboratorio (solo la auth, para
 * que el navegador entre con una sesión de verdad), el laboratorio (trío con plantillas y galería) en una carpeta de
 * datos nueva, la app construida (`next start`) y un Caddy real con certificados de prueba. Nada sale de 127.0.0.1 y no
 * se imprime ninguna llave: la de Supabase local se lee de su CLI y la de la galería nace en cada corrida.
 */
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { request as https } from 'node:https';
import { createServer, connect } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';

export const REPO = resolve(import.meta.dirname, '../../..');
export const CLI_SUPABASE = 'supabase@2.118.0';
const LAB_SUPABASE = join(REPO, 'tools/landing-nicho/laboratorio');
const CLI_PLANO = join(REPO, 'tools/plano-mcp/src/cli.ts');
const CADDY = 'lp-caddy-validacion-final';
export const HTTPS = 8443;

export const espera = (ms: number) => new Promise((ok) => { setTimeout(ok, ms); });
const puertoLibre = () => new Promise<number>((ok, mal) => { const s = createServer(); s.once('error', mal); s.listen(0, '127.0.0.1', () => { const p = (s.address() as { port: number }).port; s.close(() => { ok(p); }); }); });

export async function hasta(f: () => Promise<boolean>, ms: number, cada = 3000): Promise<boolean> {
  const fin = Date.now() + ms;
  while (Date.now() < fin) { if (await f().catch(() => false)) return true; await espera(cada); }
  return false;
}

/** La Supabase local del laboratorio de Plano (proyecto `plano-lab`): su URL y su llave anónima, sin imprimirlas. */
export function supabaseDelLaboratorio(): { url: string; anon: string } {
  const salida = execFileSync('npx', ['-y', CLI_SUPABASE, 'status', '-o', 'json', '--workdir', LAB_SUPABASE], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const j = JSON.parse(salida.slice(salida.indexOf('{'))) as Record<string, string>;
  if (!j.API_URL?.startsWith('http://127.0.0.1:5463') || !j.ANON_KEY) throw new Error('la Supabase local de Plano (plano-lab) no está corriendo');
  return { url: j.API_URL, anon: j.ANON_KEY };
}

/** La app construida lleva la URL de Supabase dentro del paquete del navegador: tiene que ser la del laboratorio. */
export function construidaParaElLaboratorio(url: string): boolean {
  const dir = join(REPO, '.next/static/chunks');
  if (!existsSync(join(REPO, '.next/BUILD_ID')) || !existsSync(dir)) return false;
  return readdirSync(dir).some((f) => f.endsWith('.js') && readFileSync(join(dir, f), 'utf8').includes(url));
}

export interface Entorno {
  readonly app: string; readonly galeria: string; readonly puertoGaleria: number; readonly datos: string; readonly sitios: string;
  readonly ca: () => string; readonly cierra: (deja: boolean) => Promise<void>;
}

/** Levanta galería, app y Caddy. Cada proceso hijo recibe solo lo suyo: la galería no conoce Supabase. */
export async function levanta(supa: { url: string; anon: string }): Promise<Entorno> {
  const datos = mkdtempSync(join(tmpdir(), 'plano-final-'));
  mkdirSync(join(datos, 'salida'), { recursive: true });
  writeFileSync(join(datos, 'salida', 'matriz.json'), JSON.stringify({ filas: [], solicitudes: [], gasto: { usd: 0, llamadas: 0 } }));
  const sitios = join(datos, 'sitios-publicados');
  mkdirSync(sitios, { recursive: true });
  const llave = randomBytes(32).toString('base64url');
  const puertoGaleria = await puertoLibre();
  const puertoApp = await puertoLibre();
  const galeria = `http://127.0.0.1:${puertoGaleria}`;
  const app = `http://127.0.0.1:${puertoApp}`;
  const base = { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '' };
  const hijos: ChildProcess[] = [
    spawn(process.execPath, [join(REPO, 'tools/landing-nicho/servicios/laboratorio.ts'), String(puertoGaleria)], {
      cwd: join(REPO, 'tools/landing-nicho'), stdio: 'ignore', env: { ...base, NODE_ENV: 'development', LANDING_DATOS: datos, LANDING_GALERIA_LLAVE: llave } as NodeJS.ProcessEnv,
    }),
    spawn(join(REPO, 'node_modules/.bin/next'), ['start', '-p', String(puertoApp), '-H', '127.0.0.1'], {
      cwd: REPO, stdio: 'ignore',
      env: { ...base, NODE_ENV: 'production', LANDING_LABORATORIO_URL: galeria, LANDING_GALERIA_LLAVE: llave, NEXT_PUBLIC_SUPABASE_URL: supa.url, NEXT_PUBLIC_SUPABASE_ANON_KEY: supa.anon } as NodeJS.ProcessEnv,
    }),
  ];
  execFileSync('docker', ['rm', '-f', CADDY], { stdio: 'ignore' });
  execFileSync('docker', ['run', '-d', '--rm', '--name', CADDY, '--network', 'host', '-e', `LP_CADDY_ASK=${galeria}/caddy/permitido`,
    '-v', `${join(REPO, 'tools/landing-nicho/caddy/Caddyfile.laboratorio')}:/etc/caddy/Caddyfile:ro`, '-v', `${sitios}:/srv/sitios:ro`, 'caddy:2-alpine'], { stdio: 'ignore' });
  let ca = '';
  return {
    app, galeria, puertoGaleria, datos, sitios,
    ca: () => (ca ||= execFileSync('docker', ['exec', CADDY, 'cat', '/data/caddy/pki/authorities/local/root.crt'], { encoding: 'utf8' })),
    cierra: async (deja: boolean) => {
      try { execFileSync('docker', ['rm', '-f', CADDY], { stdio: 'ignore' }); } catch { /* ya no estaba */ }
      for (const h of hijos) h.kill('SIGTERM');
      await espera(800);
      if (!deja) rmSync(datos, { recursive: true, force: true });
    },
  };
}

export async function puertoAbierto(p: number): Promise<boolean> {
  return hasta(() => new Promise<boolean>((ok) => { const s = connect(p, '127.0.0.1', () => { s.end(); ok(true); }); s.on('error', () => { ok(false); }); }), 30_000, 500);
}

/** Lo que Caddy sirve por HTTPS para un dominio, con su autoridad de prueba (o sin verificarla, para el primer saludo). */
export function porHttps(dominio: string, ruta: string, ca: string | null): Promise<{ status: number; cuerpo: string; error: string | null }> {
  return new Promise((ok) => {
    const r = https({ host: '127.0.0.1', port: HTTPS, path: ruta, servername: dominio, headers: { host: dominio }, ...(ca ? { ca } : { rejectUnauthorized: false }) }, (res) => {
      const partes: Buffer[] = [];
      res.on('data', (p: Buffer) => partes.push(p));
      res.on('end', () => { ok({ status: res.statusCode ?? 0, cuerpo: Buffer.concat(partes).toString('utf8'), error: null }); });
    });
    r.on('error', (e) => { ok({ status: 0, cuerpo: '', error: e.message }); });
    r.end();
  });
}

export interface Llamada { readonly error: boolean; readonly texto: string; readonly datos: Record<string, unknown> | null }

/** El servidor MCP de Plano como proceso aparte, con la credencial en su entorno y nada más. */
export function servidorMcp(app: string, credencial: string) {
  const p = spawn(process.execPath, [CLI_PLANO, 'mcp'], { env: { NODE_ENV: 'production', PATH: process.env.PATH ?? '', PLANO_URL: app, PLANO_CREDENCIAL: credencial } as NodeJS.ProcessEnv, stdio: ['pipe', 'pipe', 'ignore'] });
  const esperando = new Map<number, (r: unknown) => void>();
  createInterface({ input: p.stdout! }).on('line', (l) => { const r = JSON.parse(l) as { id: number }; esperando.get(r.id)?.(r); esperando.delete(r.id); });
  let id = 0;
  const pide = <T>(method: string, params: unknown = {}) => new Promise<T>((ok) => { id += 1; esperando.set(id, ok as (r: unknown) => void); p.stdin!.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`); });
  const llama = async (name: string, args: Record<string, unknown> = {}): Promise<Llamada> => {
    const r = await pide<{ result: { content: { text: string }[]; isError?: boolean } }>('tools/call', { name, arguments: args });
    const t = r.result.content[0]!.text;
    return { error: r.result.isError === true, texto: t, datos: (() => { try { return JSON.parse(t) as Record<string, unknown>; } catch { return null; } })() };
  };
  return { pide, llama, cierra: () => { p.stdin!.end(); p.kill(); } };
}

/** El CLI `plano`, una orden por proceso, con la credencial en su entorno. */
export function plano(app: string, credencial: string, ...args: string[]): Promise<{ codigo: number | null; salida: string; errores: string; datos: Record<string, unknown> | null }> {
  return new Promise((ok) => {
    const p = spawn(process.execPath, [CLI_PLANO, ...args], { env: { NODE_ENV: 'production', PATH: process.env.PATH ?? '', PLANO_URL: app, PLANO_CREDENCIAL: credencial } as NodeJS.ProcessEnv, stdio: 'pipe' });
    let salida = ''; let errores = '';
    p.stdout.on('data', (d: Buffer) => { salida += d.toString(); });
    p.stderr.on('data', (d: Buffer) => { errores += d.toString(); });
    p.on('close', (codigo: number | null) => { ok({ codigo, salida, errores, datos: (() => { try { return JSON.parse(salida) as Record<string, unknown>; } catch { return null; } })() }); });
  });
}

/** El CLI con la misma forma que las herramientas MCP: así el mismo trabajo del agente se conduce por los dos. */
export function cliComoHerramientas(app: string, credencial: string): (n: string, a: Record<string, unknown>) => Promise<Llamada> {
  return (n, a) => {
    const h: Record<string, unknown[]> = {
      plano_paginas: ['paginas'], plano_pagina: ['pagina', a.pagina], plano_revisa: ['revisa', a.pagina], plano_pide_video: ['video', a.pagina],
      plano_videos: ['videos', a.pagina], plano_ajusta: ['ajusta', a.pagina, '--base', a.base, '--ruta', a.ruta, '--texto', a.texto],
      plano_compara: ['compara', a.pagina, a.a, a.b], plano_comenta: ['comenta', a.pagina, a.texto],
    };
    return plano(app, credencial, ...(h[n] ?? [n]).map(String)).then((r) => ({ error: r.codigo !== 0, texto: r.codigo === 0 ? r.salida : r.errores, datos: r.datos }));
  };
}
