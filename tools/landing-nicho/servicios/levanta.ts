/** Levanta los tres procesos del departamento. La llave llega por entorno solo al que la usa. */
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { leeExternos } from '../../plano-video/dist/index.js';
import { levantaLaboratorio, type Laboratorio } from '../../trio/dist/a2a/index.js';
import { DATOS, leeLlave, leeLlaves } from './comun.ts';

export interface OpcionesLevanta {
  readonly datos?: string;
  /** `plantillas` no gasta. Por defecto, modelo real. */
  readonly redactor?: 'modelo' | 'plantillas';
  readonly sitiosPermitidos?: readonly string[];
  readonly salida?: 'ignore' | 'inherit' | 'pipe';
}

const script = (n: string) => join(import.meta.dirname, `${n}.ts`);

export async function levantaLanding(o: OpcionesLevanta = {}): Promise<Laboratorio> {
  const llave = o.redactor === 'plantillas' ? null : leeLlave();
  if (o.redactor !== 'plantillas' && !llave) throw new Error('sin llave de OpenRouter: usa plantillas y dilo en la nota de la parada');
  return levantaLaboratorio({
    scripts: { ejecutor: script('ejecutor'), supervisor: script('supervisor'), orquestador: script('orquestador') },
    salida: o.salida ?? 'inherit',
    env: {
      LANDING_DATOS: o.datos ?? DATOS, LANDING_REDACTOR: o.redactor ?? 'modelo', LANDING_SITIOS_PERMITIDOS: (o.sitiosPermitidos ?? []).join(','),
      ...(llave ? { OPENROUTER_API_KEY: llave } : {}),
    },
  });
}

export interface ProcesoMedios {
  readonly base: string;
  readonly secreto: string;
  cierra(): void;
}

/**
 * Levanta el proceso de medios (fase 7b) con las llaves de los servicios externos que haya: solo ese proceso las recibe.
 * Se pide a propósito (`--medios`), nunca por defecto. Espera a que responda antes de devolverlo.
 */
export async function levantaMedios(o: {
  readonly datos?: string; readonly salida?: 'ignore' | 'inherit';
  /** Las llaves que recibe; por omisión, las del entorno o del `.env.local` (las pruebas le dan ninguna). */
  readonly llaves?: Readonly<Record<string, string>>;
} = {}): Promise<ProcesoMedios> {
  const config = leeExternos();
  const llaves = o.llaves ?? leeLlaves(Object.values(config.servicios).map((s) => s.llave));
  const puerto = await new Promise<number>((ok, mal) => {
    const s = createServer();
    s.once('error', mal);
    s.listen(0, '127.0.0.1', () => { const p = (s.address() as { port: number }).port; s.close(() => ok(p)); });
  });
  const secreto = randomBytes(32).toString('hex');
  const salida: 'ignore' | 'inherit' = o.salida ?? 'inherit';
  const env: NodeJS.ProcessEnv = { NODE_ENV: process.env.NODE_ENV ?? 'production', PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '', LANDING_DATOS: o.datos ?? DATOS, MEDIOS_PUERTO: String(puerto), MEDIOS_SECRETO: secreto, ...llaves };
  const hijo = spawn(process.execPath, [script('medios')], { stdio: ['ignore', salida, salida], env });
  const base = `http://127.0.0.1:${puerto}`;
  for (let i = 0; i < 100; i++) {
    const r = await fetch(`${base}/estado/laboratorio`, { headers: { authorization: `Bearer ${secreto}` } }).catch(() => null);
    if (r?.ok) return { base, secreto, cierra: () => { hijo.kill('SIGTERM'); } };
    if (hijo.exitCode !== null) break;
    await new Promise((ok) => setTimeout(ok, 100));
  }
  hijo.kill('SIGTERM');
  throw new Error('el proceso de medios no arrancó');
}
