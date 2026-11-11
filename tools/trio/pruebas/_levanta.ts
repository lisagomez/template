/** Levanta los tres procesos de juguete, sobre el laboratorio del paquete. */
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { levantaLaboratorio, type Laboratorio } from '../dist/a2a/index.js';

const SERVICIOS = fileURLToPath(new URL('./_servicios/', import.meta.url));
const script = (n: string) => join(SERVICIOS, `${n}.ts`);

export const REGLAS_DEMO = { departamento: 'demo', version: '1', gates: [{ regla: 'saludo', runner: 'chequeo', chequeo: 'saludo' }, { regla: 'tono', runner: 'modelo', activo: false }] };

export const lanza = (nombre: string, env: Record<string, string>): ChildProcess => spawn(process.execPath, [script(nombre)], { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });

export type Trio = Laboratorio & { readonly raiz: string; readonly env: Record<string, string> };

export async function levantaTrio(extra: Record<string, string> = {}): Promise<Trio> {
  const raiz = mkdtempSync(join(tmpdir(), 'trio-3p-'));
  mkdirSync(join(raiz, 'volumen'));
  mkdirSync(join(raiz, 'reglas'));
  writeFileSync(join(raiz, 'reglas', 'demo.json'), JSON.stringify(REGLAS_DEMO));
  const env = { TRIO_VOLUMEN: join(raiz, 'volumen'), TRIO_DATOS: join(raiz, 'datos'), TRIO_REGLAS: join(raiz, 'reglas'), ...extra };
  const lab = await levantaLaboratorio({ scripts: { ejecutor: script('ejecutor'), supervisor: script('supervisor'), orquestador: script('orquestador') }, env });
  return { ...lab, raiz, env: lab.env as Record<string, string> };
}
