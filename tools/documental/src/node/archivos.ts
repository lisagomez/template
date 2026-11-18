/** Utilidades de disco y procesos de la capa Node: huellas, JSON atómico, WAV y comandos. */
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

export function huella(datos: Uint8Array | string): string {
  return `sha256:${createHash('sha256').update(datos).digest('hex')}`;
}

export async function huellaDeArchivo(ruta: string): Promise<string> {
  return huella(await readFile(ruta));
}

/** La carpeta de trabajo vive FUERA del repo: los MP4, WAV e imágenes no entran a git. */
export function carpetaDeTrabajo(env: NodeJS.ProcessEnv = process.env): string {
  return env.DOCUMENTAL_CARPETA || join(homedir(), '.documental');
}

export async function escribeJson(ruta: string, dato: unknown): Promise<void> {
  await mkdir(dirname(ruta), { recursive: true });
  const tmp = `${ruta}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmp, JSON.stringify(dato, null, 2));
  await rename(tmp, ruta);
}

export async function leeJson<T>(ruta: string): Promise<T> {
  return JSON.parse(await readFile(ruta, 'utf8')) as T;
}

export async function leeJsonSiExiste<T>(ruta: string): Promise<T | null> {
  try { return await leeJson<T>(ruta); } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null; throw e; }
}

/** WAV PCM16 (mono o estéreo intercalado) desde muestras en [-1, 1]. */
export function wav16(muestras: Float32Array, hz: number, canales = 1): Uint8Array {
  const datos = muestras.length * 2;
  const b = Buffer.alloc(44 + datos);
  b.write('RIFF', 0); b.writeUInt32LE(36 + datos, 4); b.write('WAVE', 8); b.write('fmt ', 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(canales, 22); b.writeUInt32LE(hz, 24);
  b.writeUInt32LE(hz * canales * 2, 28); b.writeUInt16LE(canales * 2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(datos, 40);
  for (let i = 0; i < muestras.length; i++) {
    const v = Math.max(-1, Math.min(1, muestras[i]!));
    b.writeInt16LE(Math.round(v < 0 ? v * 32768 : v * 32767), 44 + i * 2);
  }
  return new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
}

export interface Salida {
  readonly codigo: number;
  readonly stdout: string;
  readonly stderr: string;
}

/** Corre un comando y junta su salida; con tiempo máximo mata el grupo de procesos entero. */
export function corre(programa: string, args: readonly string[], o: { cwd?: string; maxMs?: number; entrada?: Uint8Array; env?: NodeJS.ProcessEnv } = {}): Promise<Salida> {
  return new Promise((ok, mal) => {
    const p = spawn(programa, args, { cwd: o.cwd, env: o.env ?? process.env, detached: true, stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '', stderr = '';
    p.stdout.on('data', (d: Buffer) => { stdout += d.toString(); });
    p.stderr.on('data', (d: Buffer) => { stderr += d.toString(); });
    const reloj = o.maxMs ? setTimeout(() => { try { process.kill(-p.pid!, 'SIGKILL'); } catch { /* ya salió */ } }, o.maxMs) : null;
    p.on('error', mal);
    p.on('close', (codigo) => { if (reloj) clearTimeout(reloj); ok({ codigo: codigo ?? -1, stdout, stderr }); });
    if (o.entrada) p.stdin.end(Buffer.from(o.entrada)); else p.stdin.end();
  });
}

export async function exige(programa: string, args: readonly string[], o: Parameters<typeof corre>[2] = {}): Promise<Salida> {
  const r = await corre(programa, args, o);
  if (r.codigo !== 0) throw new Error(`${programa} salió con ${r.codigo}: ${r.stderr.slice(-800)}`);
  return r;
}
